import { ResumeSchema, AlignmentResult, ExperienceItem } from "@resumeforge/shared";
import { callLLM, parseJsonResponse, MODELS } from "./client";

const JD_ALIGNMENT_SYSTEM = `You are an expert resume writer and career coach. Your task is to re-write a candidate's resume experience bullets to align with a specific job description.

CRITICAL RULES:
1. PRESERVE FACTUAL ACCURACY — only reframe existing experience, never fabricate roles, companies, or skills the candidate does not have
2. PRESERVE company names, titles, and dates exactly as provided — do NOT change or invent them
3. Each experience entry must have EXACTLY 2–3 bullets (no more, no fewer)
4. ADD quantified outcomes if missing, but mark them exactly as [AI-SUGGESTED] inline in the bullet text
5. Use keywords from the JD naturally and contextually — not keyword stuffing
6. Start every bullet with a strong past-tense action verb (Led, Built, Designed, Increased, Reduced, etc.)
7. Mirror the seniority level of the JD in tone and scope
8. Keep each bullet concise — one achievement per bullet, max 30 words
9. Return ONLY valid JSON, no preamble

Output format:
{
  "alignedExperience": [
    {
      "company": "string — COPY EXACTLY from input, do not change",
      "title": "string — COPY EXACTLY from input, do not change",
      "dates": "string — COPY EXACTLY from input, do not change",
      "location": "string — COPY EXACTLY from input, do not change",
      "bullets": ["string — 2 to 3 bullets only, may contain [AI-SUGGESTED] markers"]
    }
  ],
  "alignedSummary": "string — rewritten to match JD, or empty string if original had none",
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

Re-write the experience bullets to align with the job description. Follow all rules strictly.
Each entry must have EXACTLY 2–3 bullets. Preserve company/title/dates exactly.`;

  const response = await callLLM({
    model: MODELS.SONNET,
    system: JD_ALIGNMENT_SYSTEM,
    prompt,
    maxTokens: 4096,
  });

  const result = parseJsonResponse<{
    alignedExperience: ExperienceItem[];
    alignedSummary: string;
    skillsGap: string[];
    aiSuggestedCount: number;
    keywordsAdded: string[];
  }>(response);

  // Merge aligned bullets with original metadata (company/title/dates/location)
  // to guarantee the LLM never silently changes factual fields
  const mergedExperience: ExperienceItem[] = (resume.experience ?? []).map(
    (original, idx) => {
      const aligned = result.alignedExperience?.[idx];
      const rawBullets = aligned?.bullets ?? original.bullets;

      // Enforce 2–3 bullets
      const bullets = rawBullets.slice(0, 3).length >= 2
        ? rawBullets.slice(0, 3)
        : [...rawBullets.slice(0, 3), ...original.bullets].slice(0, 3);

      return {
        company: original.company,   // always from original
        title: original.title,       // always from original
        dates: original.dates,       // always from original
        location: original.location, // always from original
        bullets,
      };
    }
  );

  const alignedResume: ResumeSchema = {
    ...resume,
    // Only include summary if the original had one (non-empty)
    summary: resume.summary ? (result.alignedSummary || resume.summary) : undefined,
    experience: mergedExperience,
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

  // Score a clean copy (strip [AI-SUGGESTED] markers so they don't affect scoring)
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
