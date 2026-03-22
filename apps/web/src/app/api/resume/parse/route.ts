import { NextRequest, NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { db, schema } from "@/lib/db";
import { uploadFile, getResumeKey } from "@/lib/storage";
import { parseResumeText } from "@/lib/llm/resume-parser";
import { getOrCreateDbUser } from "@/lib/auth";
import { generateId } from "@/lib/utils";

const MAX_FILE_SIZE = 10 * 1024 * 1024; // 10MB

const ACCEPTED_TYPES: Record<string, string> = {
  "application/pdf": "pdf",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document": "docx",
  "application/msword": "doc",
};

async function extractTextFromPdf(buffer: Buffer): Promise<string> {
  // pdf-parse is a serverExternalPackage — use require to avoid ESM/CJS issues
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const pdfParse = require("pdf-parse") as (buf: Buffer) => Promise<{ text: string }>;
  const data = await pdfParse(buffer);
  const text = data.text?.trim();
  if (!text || text.length < 50) {
    throw new Error(
      "Could not extract readable text from this PDF. The file may be scanned or image-based. Try copy-pasting your resume text instead."
    );
  }
  return text;
}

async function extractTextFromDocx(buffer: Buffer): Promise<string> {
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const mammoth = require("mammoth") as {
    extractRawText: (opts: { buffer: Buffer }) => Promise<{ value: string }>;
  };
  const result = await mammoth.extractRawText({ buffer });
  const text = result.value?.trim();
  if (!text || text.length < 50) {
    throw new Error("Could not extract readable text from Word document.");
  }
  return text;
}

export async function POST(request: NextRequest) {
  try {
    const { userId } = await auth();
    if (!userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    await getOrCreateDbUser();

    const formData = await request.formData();
    const file = formData.get("file") as File | null;
    const rawText = formData.get("text") as string | null;

    if (!file && !rawText) {
      return NextResponse.json({ error: "No file or text provided" }, { status: 400 });
    }

    if (file) {
      // Size check
      if (file.size > MAX_FILE_SIZE) {
        return NextResponse.json(
          { error: "File too large. Maximum 10MB." },
          { status: 400 }
        );
      }

      // Type check — PDF and DOCX/DOC only
      const fileExt = ACCEPTED_TYPES[file.type];
      if (!fileExt) {
        return NextResponse.json(
          { error: "Invalid file type. Please upload a PDF or Word document (.docx, .doc)." },
          { status: 400 }
        );
      }

      const fileBuffer = Buffer.from(await file.arrayBuffer());

      // Extract text from the file
      let resumeText: string;
      try {
        if (file.type === "application/pdf") {
          resumeText = await extractTextFromPdf(fileBuffer);
        } else {
          // DOCX or DOC
          resumeText = await extractTextFromDocx(fileBuffer);
        }
      } catch (extractErr) {
        const message = extractErr instanceof Error ? extractErr.message : "Text extraction failed";
        return NextResponse.json({ error: message }, { status: 422 });
      }

      // Upload original file to R2 (non-fatal if R2 not configured)
      const resumeId = generateId();
      const storageKey = getResumeKey(userId, resumeId, file.name);
      try {
        await uploadFile({ key: storageKey, body: fileBuffer, contentType: file.type });
      } catch {
        console.warn("R2 upload failed, continuing without file storage");
      }

      // Parse extracted text with Claude
      const { resume, confidence } = await parseResumeText(resumeText);

      const [dbResume] = await db
        .insert(schema.resumes)
        .values({
          id: resumeId,
          userId,
          originalFileUrl: storageKey,
          parsedJson: resume as unknown as Record<string, unknown>,
          originalFilename: file.name,
          fileFormat: fileExt,
          parseConfidence: confidence,
        })
        .returning();

      return NextResponse.json({
        success: true,
        data: { resumeId: dbResume.id, resume, confidence },
      });
    } else {
      // Plain text paste
      const text = rawText!.trim();
      if (text.length < 50) {
        return NextResponse.json(
          { error: "Pasted text is too short to be a resume." },
          { status: 400 }
        );
      }

      const resumeId = generateId();
      const { resume, confidence } = await parseResumeText(text);

      const [dbResume] = await db
        .insert(schema.resumes)
        .values({
          id: resumeId,
          userId,
          parsedJson: resume as unknown as Record<string, unknown>,
          fileFormat: "txt",
          parseConfidence: confidence,
        })
        .returning();

      return NextResponse.json({
        success: true,
        data: { resumeId: dbResume.id, resume, confidence },
      });
    }
  } catch (error) {
    console.error("Resume parse error:", error);
    return NextResponse.json({ error: "Failed to parse resume" }, { status: 500 });
  }
}
