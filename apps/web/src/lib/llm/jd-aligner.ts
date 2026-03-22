import { ResumeSchema, AlignmentResult } from "@resumeforge/shared";
import { callLLM, parseJsonResponse, MODELS } from "./client";

const JD_ALIGNMENT_SYSTEM = `You are an expert resume writer and career coach. Your task is to re-write a candidate's resume experience bullets to align with a specific job description.

CRITICAL RULES:
1. PRESERVE FACTUAL ACCURACY — only reframe existing experience, never fabricate roles, companies, or skills the candidate does not have
2. ADD quantified outcomes if missing, but mark them exactly as [AI-SUGGESTED] inline in the bullet text
3. Use keywords from the JD naturally and contextually — not keyword stuffing
4. Start every bullet with a strong action verb (Led, Built, Designed, Increased, Reduced, etc.)
5. Mirror the seniority level of the JD in tone and scope
6. Return ONLY valid JSON, no preamble

Output format:
{
  "alignedExperience": [
    {
      "company": "string",
      "title": "string",
      "dates": "string",
      "location": "string (optional)",
      "bullets": ["string — may contain [AI-SUGGESTED] markers"]
    }
  ],
  "alignedSummary": "string — rewritten to match JD",
  "skillsGap": ["string — skills in JD absent from resume"],
  "aiSuggestedCount": number,
  "keywordsAdded": ["string"]
}`;

export async function alignResumeToJD(
  resume: ResumeSchema,
  jdText: string
): Promise<AlignmentResult> {
  const prompt = `
JOB DESCRIPTION:
${jdText.slice(0, 8000)}

CANDIDATE RESUME (JSON):
${JSON.stringify(resume, null, 2).slice(0, 6000)}

Re-write the experience bullets to align with the job description. Follow all rules strictly.`;

  const response = await callLLM({
    model: MODELS.SONNET, // Use Sonnet for highest quality alignment
    system: JD_ALIGNMENT_SYSTEM,
    prompt,
    maxTokens: 4096,
  });

  const result = parseJsonResponse<{
    alignedExperience: ResumeSchema["experience"];
    alignedSummary: string;
    skillsGap: string[];
    aiSuggestedCount: number;
    keywordsAdded: string[];
  }>(response);

  // Build aligned resume by merging changes
  const alignedResume: ResumeSchema = {
    ...resume,
    summary: result.alignedSummary || resume.summary,
    experience: result.alignedExperience || resume.experience,
  };

  // Find bullets with [AI-SUGGESTED] markers
  const aiSuggestedItems: string[] = [];
  alignedResume.experience.forEach((exp, expIdx) => {
    exp.bullets.forEach((bullet, bulletIdx) => {
      if (bullet.includes("[AI-SUGGESTED]")) {
        aiSuggestedItems.push(`exp_${expIdx}_bullet_${bulletIdx}`);
      }
    });
  });

  // Score a clean copy (strip [AI-SUGGESTED] markers so they don't penalise readability)
  const resumeForScoring: ResumeSchema = {
    ...alignedResume,
    experience: alignedResume.experience.map((exp) => ({
      ...exp,
      bullets: exp.bullets.map((b) => b.replace(/\[AI-SUGGESTED\]/g, "").trim()),
    })),
  };
  const { scoreResumeAgainstJD } = await import("./ats-scorer");
  const atsScore = await scoreResumeAgainstJD(resumeForScoring, jdText);

  return {
    alignedResume,
    atsScore,
    aiSuggestedQuantifications: aiSuggestedItems,
    skillsGap: result.skillsGap || [],
  };
}
