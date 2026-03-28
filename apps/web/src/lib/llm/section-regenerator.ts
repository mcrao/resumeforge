import { ResumeSchema, ExperienceItem } from "@resumeforge/shared";
import { callLLM, parseJsonResponse, MODELS } from "./client";
import type { SectionId } from "@/components/resume-editor/types";

// ─── Experience ───────────────────────────────────────────────────────────────

const EXP_SYSTEM = `You are an expert resume writer. Re-write the experience bullets of a resume to better align with a job description.

Rules:
1. Preserve company, title, dates, and location EXACTLY as given
2. Produce EXACTLY 2–3 bullets per experience entry — no more, no fewer
3. Start each bullet with a strong past-tense action verb
4. Keep each bullet under 30 words
5. Use JD keywords naturally (no stuffing)
6. Mark AI-suggested quantifications as [AI-SUGGESTED] inline
7. Return ONLY valid JSON

Output:
{
  "experience": [
    {
      "company": "string — unchanged",
      "title": "string — unchanged",
      "dates": "string — unchanged",
      "location": "string — unchanged",
      "bullets": ["string"]
    }
  ]
}`;

async function regenerateExperience(
  resume: ResumeSchema,
  jdText: string
): Promise<Pick<ResumeSchema, "experience">> {
  const response = await callLLM({
    model: MODELS.SONNET,
    system: EXP_SYSTEM,
    prompt: `JOB DESCRIPTION:\n${jdText.slice(0, 6000)}\n\nEXPERIENCE:\n${JSON.stringify(
      resume.experience,
      null,
      2
    ).slice(0, 4000)}\n\nRe-write the bullets.`,
    maxTokens: 3000,
  });

  const result = parseJsonResponse<{ experience: ExperienceItem[] }>(response);

  // Merge: preserve original metadata, only use new bullets
  const merged = (resume.experience ?? []).map((orig, i) => {
    const regen = result.experience?.[i];
    const bullets = (regen?.bullets ?? orig.bullets).slice(0, 3);
    return { ...orig, bullets };
  });

  return { experience: merged };
}

// ─── Skills ───────────────────────────────────────────────────────────────────

const SKILLS_SYSTEM = `You are an expert resume writer. Update the skills section to better reflect the keywords in a job description.

Rules:
1. Keep all existing skills the candidate actually has
2. Reorder categories so most relevant to JD comes first
3. Add JD-relevant skills the candidate demonstrably has (inferred from their experience)
4. Preserve existing category structure if present
5. Return ONLY valid JSON

Output:
{
  "skills": {
    "technical": ["string"],
    "tools": ["string"],
    "soft": ["string"],
    "categories": [{ "name": "string", "skills": ["string"] }]
  }
}`;

async function regenerateSkills(
  resume: ResumeSchema,
  jdText: string
): Promise<Pick<ResumeSchema, "skills">> {
  const response = await callLLM({
    model: MODELS.HAIKU,
    system: SKILLS_SYSTEM,
    prompt: `JOB DESCRIPTION:\n${jdText.slice(0, 4000)}\n\nCURRENT SKILLS:\n${JSON.stringify(
      resume.skills,
      null,
      2
    )}\n\nUpdate skills to align with JD.`,
    maxTokens: 1000,
  });

  const result = parseJsonResponse<{ skills: ResumeSchema["skills"] }>(response);
  return { skills: result.skills ?? resume.skills };
}

// ─── Projects ────────────────────────────────────────────────────────────────

const PROJ_SYSTEM = `You are an expert resume writer. Re-write project descriptions to better align with a job description.

Rules:
1. Preserve project names, technologies, and URLs exactly
2. Rewrite descriptions to emphasize JD-relevant impact
3. Keep each description under 40 words, starting with an action verb
4. Return ONLY valid JSON

Output:
{
  "projects": [
    {
      "name": "string — unchanged",
      "description": "string — rewritten",
      "technologies": ["string — unchanged"],
      "url": "string — unchanged"
    }
  ]
}`;

async function regenerateProjects(
  resume: ResumeSchema,
  jdText: string
): Promise<Pick<ResumeSchema, "projects">> {
  const response = await callLLM({
    model: MODELS.HAIKU,
    system: PROJ_SYSTEM,
    prompt: `JOB DESCRIPTION:\n${jdText.slice(0, 4000)}\n\nPROJECTS:\n${JSON.stringify(
      resume.projects,
      null,
      2
    )}\n\nRe-write project descriptions.`,
    maxTokens: 1000,
  });

  const result = parseJsonResponse<{ projects: ResumeSchema["projects"] }>(response);

  // Preserve original metadata
  const merged = (resume.projects ?? []).map((orig, i) => ({
    ...orig,
    description: result.projects?.[i]?.description ?? orig.description,
  }));

  return { projects: merged };
}

// ─── Summary ─────────────────────────────────────────────────────────────────

const SUMMARY_SYSTEM = `You are an expert resume writer. Rewrite the professional summary to match a job description.

Rules:
1. 3-4 sentences max
2. Mirror the seniority and keywords of the JD
3. Highlight the candidate's most relevant strengths
4. Return ONLY valid JSON: { "summary": "string" }`;

async function regenerateSummary(
  resume: ResumeSchema,
  jdText: string
): Promise<Pick<ResumeSchema, "summary">> {
  const response = await callLLM({
    model: MODELS.HAIKU,
    system: SUMMARY_SYSTEM,
    prompt: `JOB DESCRIPTION:\n${jdText.slice(0, 4000)}\n\nCURRENT SUMMARY:\n${
      resume.summary ?? "(none)"
    }\n\nEXPERIENCE (for context):\n${JSON.stringify(
      resume.experience?.slice(0, 2),
      null,
      2
    )}\n\nRewrite summary.`,
    maxTokens: 400,
  });

  const result = parseJsonResponse<{ summary: string }>(response);
  return { summary: result.summary ?? resume.summary };
}

// ─── Public dispatcher ────────────────────────────────────────────────────────

export async function regenerateSection(
  section: SectionId,
  resume: ResumeSchema,
  jdText: string
): Promise<Partial<ResumeSchema>> {
  switch (section) {
    case "experience":
      return regenerateExperience(resume, jdText);
    case "skills":
      return regenerateSkills(resume, jdText);
    case "projects":
      return regenerateProjects(resume, jdText);
    case "summary":
      return regenerateSummary(resume, jdText);
    default:
      return {}; // education, certs, languages not regenerated
  }
}
