import { ResumeSchema } from "@resumeforge/shared";
import { callLLM, parseJsonResponse, MODELS } from "./client";

const RESUME_PARSE_SYSTEM = `You are an expert resume parser. Extract structured JSON from the provided resume text.
Return ONLY valid JSON matching the ResumeSchema. No preamble, no explanation, no markdown wrapping.

Schema:
{
  "contact": {
    "name": "string",
    "email": "string",
    "phone": "string (optional)",
    "linkedin": "string (optional)",
    "location": "string (optional)",
    "website": "string (optional)"
  },
  "summary": "string (executive summary/objective, or empty string if absent)",
  "experience": [
    {
      "company": "string",
      "title": "string",
      "dates": "string (e.g. 'Jan 2020 – Present')",
      "location": "string (optional)",
      "bullets": ["string"]
    }
  ],
  "education": [
    {
      "school": "string",
      "degree": "string",
      "field": "string",
      "dates": "string",
      "gpa": "string (optional)"
    }
  ],
  "skills": {
    "technical": ["string"],
    "soft": ["string"],
    "tools": ["string"]
  },
  "certifications": [
    {
      "name": "string",
      "issuer": "string (optional)",
      "date": "string (optional)"
    }
  ],
  "projects": [
    {
      "name": "string",
      "description": "string",
      "technologies": ["string"],
      "url": "string (optional)",
      "dates": "string (optional)"
    }
  ]
}

Rules:
- Preserve ALL factual information exactly as stated
- Infer missing fields from context only when highly confident
- If a field is truly absent, use empty string or empty array
- Do NOT add information that isn't in the resume`;

export async function parseResumeText(resumeText: string): Promise<{
  resume: ResumeSchema;
  confidence: number;
}> {
  // Truncate if too long (>6000 tokens estimate ~24000 chars)
  const truncated =
    resumeText.length > 24000 ? resumeText.slice(0, 24000) : resumeText;

  const response = await callLLM({
    model: MODELS.HAIKU,
    system: RESUME_PARSE_SYSTEM,
    prompt: `Parse this resume into structured JSON:\n\n${truncated}`,
    maxTokens: 3000,
  });

  const resume = parseJsonResponse<ResumeSchema>(response);

  // Calculate confidence: penalize missing critical fields
  let confidence = 100;
  if (!resume.contact?.name) confidence -= 20;
  if (!resume.contact?.email) confidence -= 15;
  if (!resume.experience?.length) confidence -= 25;
  if (!resume.skills?.technical?.length && !resume.skills?.tools?.length)
    confidence -= 10;

  return { resume, confidence: Math.max(0, confidence) };
}
