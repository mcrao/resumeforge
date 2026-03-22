// LaTeX compilation client — calls the Fly.io Tectonic microservice

interface CompileResult {
  pdfBuffer: Buffer;
  success: boolean;
  errorMessage?: string;
}

export async function compileLaTeX(texSource: string): Promise<CompileResult> {
  const serviceUrl = process.env.LATEX_SERVICE_URL;
  const serviceSecret = process.env.LATEX_SERVICE_SECRET;

  if (!serviceUrl) {
    throw new Error("LATEX_SERVICE_URL environment variable is required");
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 30_000); // 30s timeout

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
        errorMessage: `LaTeX service error: ${response.status} — ${errorText.slice(0, 500)}`,
      };
    }

    const arrayBuffer = await response.arrayBuffer();
    return {
      pdfBuffer: Buffer.from(arrayBuffer),
      success: true,
    };
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "LaTeX compilation failed";
    return {
      pdfBuffer: Buffer.alloc(0),
      success: false,
      errorMessage: message,
    };
  } finally {
    clearTimeout(timeout);
  }
}
