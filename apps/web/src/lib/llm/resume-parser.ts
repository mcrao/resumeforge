import { ResumeSchema } from "@resumeforge/shared";
import { callLLM, parseJsonResponse, MODELS } from "./client";

const RESUME_PARSE_SYSTEM = `You are an expert resume parser. Extract structured JSON from the provided resume text.
Return ONLY valid JSON matching the schema below. No preamble, no explanation, no markdown wrapping.

Schema:
{
  "contact": {
    "name": "string",
    "email": "string",
    "phone": "string (optional)",
    "linkedin": "string (optional — just the path, e.g. 'linkedin.com/in/username')",
    "github": "string (optional — just the path, e.g. 'github.com/username')",
    "location": "string (optional)",
    "website": "string (optional — personal site URL)"
  },
  "summary": "string (executive summary/objective — use empty string if absent)",
  "experience": [
    {
      "company": "string (exact company name as written — never substitute or anonymize)",
      "title": "string",
      "dates": "string (e.g. 'Jan 2020 – Present')",
      "location": "string (optional)",
      "bullets": ["string (each bullet as a complete sentence)"]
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
    "technical": ["string (ML, AI, programming languages, frameworks)"],
    "tools": ["string (cloud platforms, databases, DevOps, BI tools)"],
    "soft": ["string (leadership, communication, management skills)"],
    "categories": [
      {
        "name": "string (section heading as it appears in the resume, e.g. 'AI/ML', 'Data Engineering', 'Leadership')",
        "skills": ["string"]
      }
    ]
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
      "description": "string (one concise sentence describing what was built and the impact)",
      "technologies": ["string"],
      "url": "string (optional)",
      "dates": "string (optional)"
    }
  ],
  "languages": ["string (spoken/written languages other than English, if present)"]
}

Rules:
- Preserve ALL factual information exactly as stated — never paraphrase or anonymize company names
- If skills are grouped into named categories in the resume, populate 'categories' with those exact groupings
- If skills are not categorized, still populate 'technical', 'tools', 'soft' arrays and leave 'categories' as []
- If a field is truly absent, use empty string "" or empty array []
- Extract github URL if present in contact section or anywhere visible
- Do NOT fabricate any information not present in the resume`;

export async function parseResumeText(resumeText: string): Promise<{
  resume: ResumeSchema;
  confidence: number;
}> {
  const truncated =
    resumeText.length > 24000 ? resumeText.slice(0, 24000) : resumeText;

  const response = await callLLM({
    model: MODELS.HAIKU,
    system: RESUME_PARSE_SYSTEM,
    prompt: `Parse this resume into structured JSON:\n\n${truncated}`,
    maxTokens: 3000,
  });

  const resume = parseJsonResponse<ResumeSchema>(response);

  // Ensure required arrays exist
  if (!resume.experience) resume.experience = [];
  if (!resume.education) resume.education = [];
  if (!resume.skills) resume.skills = { technical: [], tools: [], soft: [] };
  if (!resume.skills.technical) resume.skills.technical = [];
  if (!resume.skills.tools) resume.skills.tools = [];
  if (!resume.skills.soft) resume.skills.soft = [];

  // Calculate confidence
  let confidence = 100;
  if (!resume.contact?.name) confidence -= 20;
  if (!resume.contact?.email) confidence -= 15;
  if (!resume.experience?.length) confidence -= 25;
  if (!resume.skills?.technical?.length && !resume.skills?.tools?.length)
    confidence -= 10;

  return { resume, confidence: Math.max(0, confidence) };
}
