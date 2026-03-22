import { ResumeSchema, ATSScoreReport, ATSScoreBreakdown } from "@resumeforge/shared";
import { callLLM, parseJsonResponse, MODELS } from "./client";

const ATS_SCORE_SYSTEM = `You are an expert ATS (Applicant Tracking System) evaluator. Analyze a resume and return a detailed scoring report.

Return ONLY valid JSON in this exact format:
{
  "keywordMatch": number (0-100),
  "formatting": number (0-100),
  "quantification": number (0-100),
  "completeness": number (0-100),
  "readability": number (0-100),
  "keywordsFound": ["string"],
  "keywordsMissing": ["string"],
  "topIssues": ["string — max 5 specific actionable issues"],
  "suggestions": ["string — max 5 specific improvements"]
}

Scoring criteria:
- keywordMatch: How well resume keywords align with the JD (or general ATS keyword corpus if no JD)
- formatting: ATS-parseable structure, standard headings, no problematic elements
- quantification: % of experience bullets with at least one measurable outcome
- completeness: Presence of key sections, contact info, dates, titles
- readability: Action verbs, sentence clarity, active voice, not overly verbose`;

// Rule-based scoring helpers (fallback / supplemental)
function scoreFormatting(resume: ResumeSchema): number {
  let score = 100;
  if (!resume.contact?.name) score -= 20;
  if (!resume.contact?.email) score -= 15;
  if (!resume.experience?.length) score -= 20;
  if (!resume.education?.length) score -= 10;
  return Math.max(0, score);
}

function scoreQuantification(resume: ResumeSchema): number {
  if (!resume.experience?.length) return 0;
  let totalBullets = 0;
  let quantifiedBullets = 0;
  const quantPattern = /\d+%|\$\d+|\d+x|\d+\s*(users|customers|hours|days|weeks|months|years|projects|teams|people|employees|million|billion|k\b)/i;

  for (const exp of resume.experience) {
    for (const bullet of exp.bullets) {
      totalBullets++;
      if (quantPattern.test(bullet)) quantifiedBullets++;
    }
  }

  if (totalBullets === 0) return 0;
  return Math.round((quantifiedBullets / totalBullets) * 100);
}

function scoreCompleteness(resume: ResumeSchema): number {
  let score = 0;
  if (resume.contact?.name) score += 20;
  if (resume.contact?.email) score += 20;
  if (resume.experience?.length) score += 25;
  if (resume.education?.length) score += 15;
  if (resume.skills?.technical?.length || resume.skills?.tools?.length) score += 20;
  return score;
}

export async function scoreResumeAgainstJD(
  resume: ResumeSchema,
  jdText?: string
): Promise<ATSScoreReport> {
  const resumeText = JSON.stringify(resume, null, 2).slice(0, 6000);
  const jdSection = jdText
    ? `\nJOB DESCRIPTION:\n${jdText.slice(0, 4000)}\n`
    : "\n(No job description provided — use general ATS best practices)\n";

  let llmResult: Partial<ATSScoreBreakdown & {
    keywordsFound: string[];
    keywordsMissing: string[];
    topIssues: string[];
    suggestions: string[];
  }> = {};

  try {
    const response = await callLLM({
      model: MODELS.HAIKU,
      system: ATS_SCORE_SYSTEM,
      prompt: `${jdSection}\nRESUME:\n${resumeText}\n\nScore this resume.`,
      maxTokens: 1500,
    });

    llmResult = parseJsonResponse(response);
  } catch {
    // Fall back to rule-based scoring if LLM fails
    llmResult = {
      formatting: scoreFormatting(resume),
      quantification: scoreQuantification(resume),
      completeness: scoreCompleteness(resume),
      keywordMatch: 50,
      readability: 60,
      keywordsFound: [],
      keywordsMissing: [],
      topIssues: ["Add quantified outcomes to experience bullets"],
      suggestions: ["Include specific metrics and numbers in your experience"],
    };
  }

  const breakdown: ATSScoreBreakdown = {
    keywordMatch: Math.min(100, Math.max(0, llmResult.keywordMatch ?? 50)),
    formatting: Math.min(100, Math.max(0, llmResult.formatting ?? scoreFormatting(resume))),
    quantification: Math.min(100, Math.max(0, llmResult.quantification ?? scoreQuantification(resume))),
    completeness: Math.min(100, Math.max(0, llmResult.completeness ?? scoreCompleteness(resume))),
    readability: Math.min(100, Math.max(0, llmResult.readability ?? 60)),
  };

  // Weighted overall score: KW 30%, Format 20%, Quant 20%, Complete 15%, Read 15%
  const overallScore = Math.round(
    breakdown.keywordMatch * 0.3 +
    breakdown.formatting * 0.2 +
    breakdown.quantification * 0.2 +
    breakdown.completeness * 0.15 +
    breakdown.readability * 0.15
  );

  return {
    overallScore,
    breakdown,
    topIssues: llmResult.topIssues ?? [],
    suggestions: llmResult.suggestions ?? [],
    keywordsFound: llmResult.keywordsFound ?? [],
    keywordsMissing: llmResult.keywordsMissing ?? [],
  };
}
