import { NextRequest, NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { db, schema } from "@/lib/db";
import { eq } from "drizzle-orm";
import { regenerateSection } from "@/lib/llm/section-regenerator";
import { ResumeSchema } from "@resumeforge/shared";
import type { SectionId } from "@/components/resume-editor/types";

const REGENERABLE: SectionId[] = ["experience", "skills", "projects", "summary"];

export async function POST(request: NextRequest) {
  try {
    const { userId } = await auth();
    if (!userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json();
    const { section, resumeData, jdText, transformId } = body as {
      section: SectionId;
      resumeData: ResumeSchema;
      jdText: string;
      transformId: string;
    };

    if (!section || !resumeData || !jdText || !transformId) {
      return NextResponse.json({ error: "section, resumeData, jdText and transformId are required" }, { status: 400 });
    }

    if (!REGENERABLE.includes(section)) {
      return NextResponse.json(
        { error: `Section '${section}' cannot be regenerated` },
        { status: 400 }
      );
    }

    // Verify user owns this transform
    const [transform] = await db
      .select({ userId: schema.transforms.userId, jdText: schema.transforms.jdText })
      .from(schema.transforms)
      .where(eq(schema.transforms.id, transformId))
      .limit(1);

    if (!transform || transform.userId !== userId) {
      return NextResponse.json({ error: "Transform not found" }, { status: 404 });
    }

    // Use the stored JD if caller didn't provide one
    const effectiveJd = jdText || transform.jdText || "";

    const updatedSection = await regenerateSection(section, resumeData, effectiveJd);

    return NextResponse.json({ success: true, data: { updatedSection } });
  } catch (error) {
    console.error("Section regeneration error:", error);
    return NextResponse.json({ error: "Failed to regenerate section" }, { status: 500 });
  }
}
