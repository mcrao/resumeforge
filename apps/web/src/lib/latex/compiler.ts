import { execFile } from "child_process";
import { promisify } from "util";
import { writeFile, readFile, rm } from "fs/promises";
import { mkdtemp } from "fs/promises";
import { join } from "path";
import { tmpdir } from "os";

const execFileAsync = promisify(execFile);

interface CompileResult {
  pdfBuffer: Buffer;
  success: boolean;
  errorMessage?: string;
}

// Try pdflatex installed locally (available on macOS with MacTeX / on CI)
async function compileWithLocalPdflatex(texSource: string): Promise<CompileResult> {
  const candidates = [
    "/Library/TeX/texbin/pdflatex", // macOS MacTeX
    "/usr/bin/pdflatex",             // Linux
    "/usr/local/bin/pdflatex",
    "pdflatex",                      // on PATH
  ];

  let pdflatexPath: string | null = null;
  for (const candidate of candidates) {
    try {
      await execFileAsync(candidate, ["--version"]);
      pdflatexPath = candidate;
      break;
    } catch {
      // not found, try next
    }
  }

  if (!pdflatexPath) {
    return { pdfBuffer: Buffer.alloc(0), success: false, errorMessage: "pdflatex not found" };
  }

  const tmpDir = await mkdtemp(join(tmpdir(), "resumeforge-"));
  const texPath = join(tmpDir, "resume.tex");
  const pdfPath = join(tmpDir, "resume.pdf");

  try {
    await writeFile(texPath, texSource, "utf-8");

    // Run pdflatex (non-interactive, halt on error)
    const { stderr } = await execFileAsync(
      pdflatexPath,
      ["-interaction=nonstopmode", "-halt-on-error", "-output-directory", tmpDir, texPath],
      { timeout: 30_000 }
    ).catch((e) => ({ stderr: e.stderr ?? e.message ?? "" }));

    // Check if PDF was produced
    try {
      const pdfBuffer = await readFile(pdfPath);
      return { pdfBuffer, success: true };
    } catch {
      // PDF wasn't created — extract the relevant error from stderr
      const errorLines = (stderr as string)
        .split("\n")
        .filter((l) => l.startsWith("!") || l.includes("Error"))
        .slice(0, 5)
        .join(" ");
      return {
        pdfBuffer: Buffer.alloc(0),
        success: false,
        errorMessage: errorLines || "pdflatex compilation failed",
      };
    }
  } finally {
    await rm(tmpDir, { recursive: true, force: true });
  }
}

// Call the remote Fly.io / Docker LaTeX service
async function compileWithHttpService(
  texSource: string,
  serviceUrl: string,
  serviceSecret?: string
): Promise<CompileResult> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 30_000);

  try {
    const response = await fetch(`${serviceUrl}/compile`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        ...(serviceSecret ? { Authorization: `Bearer ${serviceSecret}` } : {}),
      },
      body: JSON.stringify({ tex: texSource }),
      signal: controller.signal,
    });

    if (!response.ok) {
      const errorText = await response.text();
      return {
        pdfBuffer: Buffer.alloc(0),
        success: false,
        errorMessage: `LaTeX service ${response.status}: ${errorText.slice(0, 300)}`,
      };
    }

    const arrayBuffer = await response.arrayBuffer();
    return { pdfBuffer: Buffer.from(arrayBuffer), success: true };
  } catch (error) {
    return {
      pdfBuffer: Buffer.alloc(0),
      success: false,
      errorMessage: error instanceof Error ? error.message : "Service unreachable",
    };
  } finally {
    clearTimeout(timeout);
  }
}

export async function compileLaTeX(texSource: string): Promise<CompileResult> {
  const serviceUrl = process.env.LATEX_SERVICE_URL;
  const serviceSecret = process.env.LATEX_SERVICE_SECRET;

  // If the service URL points to a real remote host (not localhost), try it first
  const isRemoteService =
    serviceUrl && !serviceUrl.includes("localhost") && !serviceUrl.includes("127.0.0.1");

  if (isRemoteService) {
    const result = await compileWithHttpService(texSource, serviceUrl!, serviceSecret);
    if (result.success) return result;
    // Fall through to local pdflatex on failure
  }

  // Fall back to (or primary-use) local pdflatex
  const localResult = await compileWithLocalPdflatex(texSource);
  if (localResult.success) return localResult;

  // If both failed, try the HTTP service one more time (localhost dev service)
  if (serviceUrl && !isRemoteService) {
    const httpResult = await compileWithHttpService(texSource, serviceUrl, serviceSecret);
    if (httpResult.success) return httpResult;
  }

  return {
    pdfBuffer: Buffer.alloc(0),
    success: false,
    errorMessage:
      localResult.errorMessage ??
      "PDF generation failed. Install MacTeX (macOS) or texlive (Linux) to compile locally.",
  };
}
