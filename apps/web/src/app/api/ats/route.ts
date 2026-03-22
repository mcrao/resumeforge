import { NextRequest, NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { db, schema } from "@/lib/db";
import { eq } from "drizzle-orm";
import { scoreResumeAgainstJD } from "@/lib/llm/ats-scorer";
import { getOrCreateDbUser, canUseAtsScore } from "@/lib/auth";
import { generateId } from "@/lib/utils";
import { ResumeSchema } from "@resumeforge/shared";

export async function POST(request: NextRequest) {
  try {
    // ATS scoring is partially public (1/day free)
    const { userId } = await auth();

    const body = await request.json();
    const { resumeJson, resumeId, jdText } = body;

    if (!resumeJson && !resumeId) {
      return NextResponse.json(
        { error: "resumeJson or resumeId is required" },
        { status: 400 }
      );
    }

    let resume: ResumeSchema | null = resumeJson ?? null;
    let dbResumeId: string | undefined = resumeId;

    // Load from DB if resumeId provided
    if (resumeId && userId) {
      const [dbResume] = await db
        .select()
        .from(schema.resumes)
        .where(eq(schema.resumes.id, resumeId))
        .limit(1);

      if (dbResume && dbResume.userId === userId) {
        resume = dbResume.parsedJson as unknown as ResumeSchema;
        dbResumeId = dbResume.id;
      }
    }

    if (!resume) {
      return NextResponse.json(
        { error: "Resume not found or access denied" },
        { status: 404 }
      );
    }

    // Rate limiting for free users
    if (userId) {
      await getOrCreateDbUser();
      const canScore = await canUseAtsScore(userId);

      if (!canScore) {
        return NextResponse.json(
          {
            error: "Daily ATS score limit reached (1/day on free tier)",
            code: "ATS_LIMIT_REACHED",
          },
          { status: 429 }
        );
      }

      // Increment counter
      const [user] = await db
        .select()
        .from(schema.users)
        .where(eq(schema.users.id, userId))
        .limit(1);

      if (user) {
        await db
          .update(schema.users)
          .set({ atsScoresUsedToday: (user.atsScoresUsedToday ?? 0) + 1 })
          .where(eq(schema.users.id, userId));
      }
    }

    // Run scoring
    const isPaidUser = false; // TODO: check subscription tier
    const scoreReport = await scoreResumeAgainstJD(
      resume,
      isPaidUser ? jdText : undefined // Free users don't get JD comparison
    );

    // Store score in DB
    if (userId) {
      const scoreId = generateId();
      await db.insert(schema.atsScores).values({
        id: scoreId,
        userId,
        resumeId: dbResumeId,
        overallScore: scoreReport.overallScore,
        breakdownJson: scoreReport.breakdown as unknown as Record<string, unknown>,
        topIssues: scoreReport.topIssues as unknown as string[],
        suggestions: scoreReport.suggestions as unknown as string[],
        isPaidScore: isPaidUser,
      });
    }

    return NextResponse.json({
      success: true,
      data: scoreReport,
    });
  } catch (error) {
    console.error("ATS score error:", error);
    return NextResponse.json(
      { error: "Failed to score resume" },
      { status: 500 }
    );
  }
}
