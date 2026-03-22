import { NextRequest, NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { db, schema } from "@/lib/db";
import { eq } from "drizzle-orm";
import { alignResumeToJD } from "@/lib/llm/jd-aligner";
import { getOrCreateDbUser, hasTransformsRemaining, consumeTransform } from "@/lib/auth";
import { md5Hash, generateId } from "@/lib/utils";
import { ResumeSchema } from "@resumeforge/shared";

export async function POST(request: NextRequest) {
  try {
    const { userId } = await auth();
    if (!userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    await getOrCreateDbUser();

    const body = await request.json();
    const { resumeId, jdText, template = "classic" } = body;

    if (!resumeId || !jdText) {
      return NextResponse.json(
        { error: "resumeId and jdText are required" },
        { status: 400 }
      );
    }

    // Check transform credits
    const hasCredits = await hasTransformsRemaining(userId);
    if (!hasCredits) {
      return NextResponse.json(
        {
          error: "No transforms remaining",
          code: "NO_TRANSFORMS",
        },
        { status: 402 }
      );
    }

    // Load resume from DB
    const [resume] = await db
      .select()
      .from(schema.resumes)
      .where(eq(schema.resumes.id, resumeId))
      .limit(1);

    if (!resume || resume.userId !== userId) {
      return NextResponse.json({ error: "Resume not found" }, { status: 404 });
    }

    const jdHash = md5Hash(jdText.trim());

    // Check cache: same resume + JD within 24hrs
    const recentTransform = await db
      .select()
      .from(schema.transforms)
      .where(eq(schema.transforms.jdTextHash, jdHash))
      .limit(1);

    const cachedTransform = recentTransform.find(
      (t) =>
        t.resumeId === resumeId &&
        t.status === "completed" &&
        t.createdAt &&
        Date.now() - new Date(t.createdAt).getTime() < 24 * 60 * 60 * 1000
    );

    if (cachedTransform) {
      return NextResponse.json({
        success: true,
        data: {
          transformId: cachedTransform.id,
          alignedResume: cachedTransform.alignedResumeJson,
          atsScore: cachedTransform.atsBreakdownJson,
          skillsGap: cachedTransform.skillsGap,
          aiSuggestedItems: cachedTransform.aiSuggestedItems,
          pdfUrl: cachedTransform.alignedPdfUrl,
          cached: true,
        },
      });
    }

    // Consume 1 transform
    await consumeTransform(userId);

    // Create transform record
    const transformId = generateId();
    await db.insert(schema.transforms).values({
      id: transformId,
      userId,
      resumeId,
      jdText: jdText.slice(0, 10000),
      jdTextHash: jdHash,
      templateUsed: template,
      status: "aligning",
    });

    // Run alignment
    const parsedResume = resume.parsedJson as unknown as ResumeSchema;
    const alignmentResult = await alignResumeToJD(parsedResume, jdText);

    // Update transform with results
    await db
      .update(schema.transforms)
      .set({
        alignedResumeJson: alignmentResult.alignedResume as unknown as Record<string, unknown>,
        atsScore: alignmentResult.atsScore.overallScore,
        atsBreakdownJson: {
          ...alignmentResult.atsScore,
        } as unknown as Record<string, unknown>,
        skillsGap: alignmentResult.skillsGap as unknown as string[],
        aiSuggestedItems: alignmentResult.aiSuggestedQuantifications as unknown as string[],
        status: "rendering",
      })
      .where(eq(schema.transforms.id, transformId));

    return NextResponse.json({
      success: true,
      data: {
        transformId,
        alignedResume: alignmentResult.alignedResume,
        atsScore: alignmentResult.atsScore,
        skillsGap: alignmentResult.skillsGap,
        aiSuggestedItems: alignmentResult.aiSuggestedQuantifications,
        cached: false,
      },
    });
  } catch (error) {
    console.error("Alignment error:", error);
    return NextResponse.json(
      { error: "Failed to align resume" },
      { status: 500 }
    );
  }
}
