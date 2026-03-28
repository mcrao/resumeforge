import { NextRequest, NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { db, schema } from "@/lib/db";
import { eq } from "drizzle-orm";
import { getLatexSource } from "@/lib/latex/templates";
import { compileLaTeX } from "@/lib/latex/compiler";
import { uploadFile, getPdfKey, getTexKey, getSignedDownloadUrl } from "@/lib/storage";
import { ResumeSchema } from "@resumeforge/shared";

export async function POST(request: NextRequest) {
  try {
    const { userId } = await auth();
    if (!userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json();
    const { transformId, template = "classic", resumeData } = body as {
      transformId: string;
      template?: string;
      resumeData?: ResumeSchema; // editor passes current in-memory state
    };

    if (!transformId) {
      return NextResponse.json(
        { error: "transformId is required" },
        { status: 400 }
      );
    }

    // Load transform to verify ownership
    const [transform] = await db
      .select()
      .from(schema.transforms)
      .where(eq(schema.transforms.id, transformId))
      .limit(1);

    if (!transform || transform.userId !== userId) {
      return NextResponse.json(
        { error: "Transform not found" },
        { status: 404 }
      );
    }

    // If no inline resumeData, check cache (only valid if data hasn't been edited)
    if (!resumeData && transform.alignedPdfUrl) {
      try {
        const signedUrl = await getSignedDownloadUrl(transform.alignedPdfUrl, 3600);
        return NextResponse.json({ success: true, data: { pdfUrl: signedUrl, cached: true } });
      } catch {
        // Fall through to regenerate
      }
    }

    // Use caller-supplied resume state (editor) or fall back to DB
    const alignedResume: ResumeSchema =
      resumeData ?? (transform.alignedResumeJson as unknown as ResumeSchema);

    if (!alignedResume) {
      return NextResponse.json(
        { error: "Transform not ready — alignment not complete" },
        { status: 409 }
      );
    }

    // Generate LaTeX source
    const texSource = getLatexSource(alignedResume, template);

    // Upload .tex source to R2
    const texKey = getTexKey(userId, transformId);
    try {
      await uploadFile({
        key: texKey,
        body: Buffer.from(texSource, "utf-8"),
        contentType: "text/x-tex",
      });
      await db
        .update(schema.transforms)
        .set({ texSourceUrl: texKey })
        .where(eq(schema.transforms.id, transformId));
    } catch {
      console.warn("Failed to store .tex source");
    }

    // Compile to PDF
    const { pdfBuffer, success, errorMessage } = await compileLaTeX(texSource);

    if (!success || pdfBuffer.length === 0) {
      await db
        .update(schema.transforms)
        .set({ status: "failed", errorMessage: errorMessage ?? "Compilation failed" })
        .where(eq(schema.transforms.id, transformId));

      return NextResponse.json(
        { error: "PDF compilation failed", details: errorMessage },
        { status: 500 }
      );
    }

    // Upload PDF to R2
    const pdfKey = getPdfKey(userId, transformId);
    await uploadFile({
      key: pdfKey,
      body: pdfBuffer,
      contentType: "application/pdf",
    });

    // Get signed URL
    const signedUrl = await getSignedDownloadUrl(pdfKey, 3600);

    // Update transform record
    await db
      .update(schema.transforms)
      .set({
        alignedPdfUrl: pdfKey,
        status: "completed",
        completedAt: new Date(),
        templateUsed: template,
      })
      .where(eq(schema.transforms.id, transformId));

    return NextResponse.json({
      success: true,
      data: { pdfUrl: signedUrl, texKey, cached: false },
    });
  } catch (error) {
    console.error("Render error:", error);
    return NextResponse.json(
      { error: "Failed to render resume" },
      { status: 500 }
    );
  }
}
