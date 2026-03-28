import { ResumeSchema, ATSScoreReport, ATSScoreBreakdown } from "@resumeforge/shared";

/**
 * Deterministic, rule-based ATS scorer.
 *
 * Mirrors the real ATS pipeline architecture:
 *   40% Keyword Match       — JD keyword overlap w/ synonym expansion
 *   30% Semantic Match      — broader relevance via synonym + n-gram similarity
 *   20% Experience Match    — years of exp + role title relevance
 *   10% Education Match     — degree field alignment
 *
 * Additional informational signals (not weighted in overall score):
 *   quantificationScore — % bullets with measurable outcomes
 *   formattingScore     — structural completeness
 */

// ─── Stopwords ────────────────────────────────────────────────────────────────
const STOPWORDS = new Set([
  "a","an","the","and","or","but","in","on","at","to","for","of","with","by",
  "from","up","about","into","during","is","are","was","were","be","been",
  "have","has","had","do","does","did","will","would","could","should","may",
  "might","can","that","this","these","those","it","its","we","our","you",
  "your","they","their","as","so","if","not","also","who","which","what",
  "when","where","how","all","any","both","each","more","most","other","some",
  "such","than","then","too","very","just","over","after","before","between",
]);

// ─── Tech synonym table ───────────────────────────────────────────────────────
// maps abbreviation / common variant → list of related terms the scorer treats as equivalent
const SYNONYMS: Record<string, string[]> = {
  "ml":             ["machine learning", "deep learning", "ai"],
  "ai":             ["artificial intelligence", "machine learning", "ml"],
  "dl":             ["deep learning", "neural network", "machine learning"],
  "nlp":            ["natural language processing", "text analytics", "large language model"],
  "llm":            ["large language model", "gpt", "generative ai", "chatgpt", "nlp"],
  "genai":          ["generative ai", "llm", "large language model"],
  "rag":            ["retrieval augmented generation", "vector search", "embedding"],
  "cv":             ["computer vision", "image recognition", "object detection"],
  "sql":            ["database", "query", "rdbms", "postgres", "mysql", "mssql"],
  "nosql":          ["mongodb", "cassandra", "dynamodb", "document database"],
  "spark":          ["pyspark", "apache spark", "distributed computing"],
  "pyspark":        ["spark", "apache spark"],
  "aws":            ["amazon web services", "cloud", "s3", "ec2", "lambda", "glue"],
  "azure":          ["microsoft azure", "cloud", "azure databricks", "adls"],
  "gcp":            ["google cloud", "bigquery", "cloud"],
  "databricks":     ["azure databricks", "spark", "lakehouse"],
  "airflow":        ["apache airflow", "orchestration", "workflow", "dag"],
  "kafka":          ["apache kafka", "streaming", "event streaming", "pubsub"],
  "docker":         ["container", "containerization", "kubernetes", "k8s"],
  "kubernetes":     ["k8s", "container orchestration", "docker"],
  "python":         ["py", "pandas", "numpy", "scikit", "sklearn"],
  "ml engineer":    ["machine learning engineer", "mlops", "ml platform"],
  "data engineer":  ["data engineering", "etl", "pipeline", "data platform"],
  "data scientist": ["data science", "statistician", "ml researcher"],
  "tableau":        ["data visualization", "bi", "business intelligence", "power bi"],
  "xgboost":        ["gradient boosting", "gbm", "lightgbm", "catboost"],
  "bert":           ["transformer", "language model", "nlp", "embedding"],
  "langchain":      ["llm framework", "agent", "rag", "llm", "generative ai"],
  "etl":            ["extract transform load", "data pipeline", "data integration"],
};

// Expand a single keyword: returns the keyword itself plus all synonyms
function expandKeyword(kw: string): string[] {
  const key = kw.toLowerCase().trim();
  const extras = SYNONYMS[key] ?? [];
  return [key, ...extras];
}

// ─── Tokenisation ─────────────────────────────────────────────────────────────
function tokenize(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9+#.\s/-]/g, " ")
    .split(/\s+/)
    .filter((w) => w.length > 1 && !STOPWORDS.has(w));
}

// Build bigrams from a token list
function bigrams(tokens: string[]): string[] {
  const result: string[] = [];
  for (let i = 0; i < tokens.length - 1; i++) {
    result.push(`${tokens[i]} ${tokens[i + 1]}`);
  }
  return result;
}

// ─── Keyword Match (40%) ──────────────────────────────────────────────────────
function scoreKeywordMatch(
  resume: ResumeSchema,
  jdText?: string
): { score: number; found: string[]; missing: string[] } {
  if (!jdText) return { score: 60, found: [], missing: [] };

  const jdTokens = tokenize(jdText);
  const jdBigrams = bigrams(jdTokens);
  const allJdTerms = [...jdTokens, ...jdBigrams];

  // Frequency-weighted top JD keywords
  const freq: Record<string, number> = {};
  for (const t of allJdTerms) freq[t] = (freq[t] ?? 0) + 1;
  const topKeywords = Object.entries(freq)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 50)
    .map(([w]) => w);

  // Build resume text pool (tokens + bigrams + synonyms)
  const resumeText = [
    resume.summary ?? "",
    ...(resume.experience?.flatMap((e) => [e.title, e.company, ...e.bullets]) ?? []),
    ...(resume.skills?.technical ?? []),
    ...(resume.skills?.tools ?? []),
    ...(resume.skills?.soft ?? []),
    ...(resume.skills?.categories?.flatMap((c) => c.skills) ?? []),
  ].join(" ");

  const resumeTokenSet = new Set([
    ...tokenize(resumeText),
    ...bigrams(tokenize(resumeText)),
  ]);

  const found: string[] = [];
  const missing: string[] = [];

  for (const kw of topKeywords) {
    // Direct match or synonym match
    const matched =
      resumeTokenSet.has(kw) ||
      expandKeyword(kw).some((syn) => resumeTokenSet.has(syn));

    if (matched) found.push(kw);
    else missing.push(kw);
  }

  const score = Math.round((found.length / topKeywords.length) * 100);
  return { score: Math.min(100, score), found, missing };
}

// ─── Semantic Match (30%) ─────────────────────────────────────────────────────
// Rule-based semantic similarity via synonym-expanded overlap ratio
function scoreSemanticMatch(resume: ResumeSchema, jdText?: string): number {
  if (!jdText) return 65;

  const jdWords = new Set(tokenize(jdText).flatMap(expandKeyword));

  const resumeWords = new Set(
    [
      resume.summary ?? "",
      ...(resume.experience?.flatMap((e) => [...e.bullets, e.title]) ?? []),
      ...(resume.skills?.technical ?? []),
      ...(resume.skills?.tools ?? []),
      ...(resume.skills?.categories?.flatMap((c) => c.skills) ?? []),
    ]
      .join(" ")
      .split(/\s+/)
      .flatMap((w) => expandKeyword(w.toLowerCase().replace(/[^a-z0-9]/g, "")))
      .filter((w) => w.length > 2 && !STOPWORDS.has(w))
  );

  const intersection = [...jdWords].filter((w) => resumeWords.has(w)).length;
  const union = new Set([...jdWords, ...resumeWords]).size;

  // Jaccard-like similarity, scaled to 0-100
  const jaccard = union > 0 ? intersection / union : 0;
  // Jaccard is typically low (0.1-0.3 = good), so scale: 0.3 → 100, 0 → 0
  return Math.round(Math.min(1, jaccard / 0.3) * 100);
}

// ─── Experience Match (20%) ───────────────────────────────────────────────────

function extractRequiredYears(jdText: string): number | null {
  const patterns = [
    /(\d+)\s*\+\s*years?\s*(?:of\s*)?(?:professional\s*)?(?:experience|exp)\b/i,
    /minimum\s*(?:of\s*)?(\d+)\s*years?/i,
    /at\s*least\s*(\d+)\s*years?/i,
    /(\d+)\s*to\s*\d+\s*years?\s*(?:of\s*)?(?:experience|exp)\b/i,
    /(\d+)\s*years?\s*(?:of\s*)?(?:relevant|related)?\s*(?:experience|exp)\b/i,
  ];
  for (const p of patterns) {
    const m = jdText.match(p);
    if (m) return parseInt(m[1]);
  }
  return null;
}

const MONTH_MAP: Record<string, number> = {
  jan:1, feb:2, mar:3, apr:4, may:5, jun:6,
  jul:7, aug:8, sep:9, oct:10, nov:11, dec:12,
  january:1, february:2, march:3, april:4, june:6, july:7,
  august:8, september:9, october:10, november:11, december:12,
};

function parseDate(raw: string): Date | null {
  const s = raw.trim().toLowerCase();
  if (s === "present" || s === "current" || s === "now") return new Date();

  // "Jan 2020" or "January 2020"
  const m1 = s.match(/([a-z]+)\s+(\d{4})/);
  if (m1 && MONTH_MAP[m1[1]]) return new Date(parseInt(m1[2]), MONTH_MAP[m1[1]] - 1);

  // "2020"
  if (/^\d{4}$/.test(s)) return new Date(parseInt(s), 0);

  // "2020-01"
  const m2 = s.match(/(\d{4})[/-](\d{1,2})/);
  if (m2) return new Date(parseInt(m2[1]), parseInt(m2[2]) - 1);

  return null;
}

function calcCandidateYears(experience: ResumeSchema["experience"]): number {
  let totalMs = 0;
  for (const exp of experience ?? []) {
    const parts = exp.dates.split(/[-–—to]+/).map((p) => p.trim());
    const start = parseDate(parts[0]);
    const end = parts[1] ? parseDate(parts[1]) : new Date();
    if (start && end && end > start) {
      totalMs += end.getTime() - start.getTime();
    }
  }
  return totalMs / (1000 * 60 * 60 * 24 * 365.25);
}

function extractJdTitle(jdText: string): string {
  // First non-empty line is usually the job title
  const lines = jdText.split("\n").map((l) => l.trim()).filter(Boolean);
  return lines[0] ?? "";
}

function titleOverlapScore(candidateTitles: string[], jdTitle: string): number {
  if (!jdTitle) return 60;
  const normalize = (t: string) => t.toLowerCase().replace(/[^a-z\s]/g, "").split(/\s+/);
  const jdToks = new Set(normalize(jdTitle));
  let best = 0;
  for (const title of candidateTitles) {
    const toks = normalize(title);
    const overlap = toks.filter((t) => jdToks.has(t)).length;
    best = Math.max(best, overlap / Math.max(jdToks.size, toks.length));
  }
  return Math.round(best * 100);
}

function scoreExperienceMatch(
  resume: ResumeSchema,
  jdText?: string
): { score: number; gapYears: number } {
  const requiredYears = jdText ? extractRequiredYears(jdText) : null;
  const candidateYears = calcCandidateYears(resume.experience);
  const candidateTitles = resume.experience?.map((e) => e.title) ?? [];

  let yearsScore = 80; // neutral if JD doesn't specify
  let gapYears = 0;

  if (requiredYears !== null) {
    const ratio = Math.min(candidateYears / requiredYears, 1.2);
    yearsScore = Math.round(Math.min(ratio / 1.2, 1) * 100);
    gapYears = Math.max(0, requiredYears - candidateYears);
  }

  const jdTitle = jdText ? extractJdTitle(jdText) : "";
  const titleScore = titleOverlapScore(candidateTitles, jdTitle);

  // 60% years, 40% title
  const score = Math.round(yearsScore * 0.6 + titleScore * 0.4);
  return { score: Math.min(100, score), gapYears };
}

// ─── Education Match (10%) ────────────────────────────────────────────────────

// Common degree-field keywords that signal relevance
const RELEVANT_FIELDS = [
  "computer science", "software engineering", "data science", "information technology",
  "statistics", "mathematics", "engineering", "information systems", "machine learning",
  "artificial intelligence", "analytics", "electrical engineering", "physics",
];

function scoreEducationMatch(resume: ResumeSchema, jdText?: string): number {
  if (!resume.education?.length) return 40;

  // Check degree field against JD
  const eduText = resume.education.map((e) => `${e.degree} ${e.field}`).join(" ").toLowerCase();
  const relevantFields = RELEVANT_FIELDS.filter((f) => {
    const fWords = f.split(" ");
    return fWords.every((w) => eduText.includes(w));
  });

  const fieldScore = relevantFields.length > 0 ? 90 : 60;

  // Bonus for advanced degree
  const hasAdvanced = /master|msc|ms\b|phd|doctorate|mba/i.test(eduText);
  const degreeBonus = hasAdvanced ? 10 : 0;

  // Certification bonus
  const certCount = resume.certifications?.length ?? 0;
  const certBonus = Math.min(certCount * 5, 15);

  return Math.min(100, fieldScore + degreeBonus + certBonus);
}

// ─── Informational signals (not weighted) ────────────────────────────────────

const QUANT_PATTERN =
  /\d+%|\$\d+|\d+x|\d+\s*(users|customers|hours|days|weeks|months|years|projects|teams|people|employees|million|billion|k\b)/i;

function scoreQuantification(resume: ResumeSchema): number {
  if (!resume.experience?.length) return 0;
  let total = 0, quantified = 0;
  for (const exp of resume.experience) {
    for (const b of exp.bullets) {
      total++;
      if (QUANT_PATTERN.test(b)) quantified++;
    }
  }
  return total === 0 ? 0 : Math.round((quantified / total) * 100);
}

function scoreFormatting(resume: ResumeSchema): number {
  let score = 100;
  if (!resume.contact?.name) score -= 20;
  if (!resume.contact?.email) score -= 15;
  if (!resume.experience?.length) score -= 20;
  if (!resume.education?.length) score -= 10;
  return Math.max(0, score);
}

// ─── Issues & suggestions ─────────────────────────────────────────────────────

function buildIssues(
  breakdown: ATSScoreBreakdown,
  missing: string[],
  quantScore: number,
  gapYears: number
): { topIssues: string[]; suggestions: string[] } {
  const issues: string[] = [];
  const suggestions: string[] = [];

  if (breakdown.keywordMatch < 55) {
    issues.push("Low keyword overlap with the job description");
    suggestions.push(
      missing.length
        ? `Add these JD keywords to your resume: ${missing.slice(0, 6).join(", ")}`
        : "Mirror the job description language in your experience bullets"
    );
  }
  if (breakdown.semanticMatch < 50) {
    issues.push("Resume context doesn't closely match the JD's focus area");
    suggestions.push(
      "Use the JD's terminology — especially in the Skills and Experience sections"
    );
  }
  if (gapYears > 0) {
    issues.push(`JD requires ${Math.ceil(gapYears)} more year(s) of experience than your resume shows`);
    suggestions.push(
      "Ensure all relevant experience (internships, freelance, projects) is listed with full date ranges"
    );
  }
  if (breakdown.experienceMatch < 50) {
    issues.push("Job title mismatch — your titles don't closely match the JD's target role");
    suggestions.push("Align your most recent title language closer to the JD's role name where honest");
  }
  if (quantScore < 40) {
    issues.push("Most bullets lack quantified outcomes");
    suggestions.push("Add numbers, percentages, or dollar amounts to at least 50% of your bullets");
  }
  if (breakdown.educationMatch < 60) {
    issues.push("Degree field is not clearly aligned with the JD's requirements");
    suggestions.push("Highlight relevant coursework, projects, or certifications in your education section");
  }

  if (issues.length === 0) {
    suggestions.push("Strong match! Keep your resume keywords aligned with each specific JD you apply to.");
  }

  return { topIssues: issues.slice(0, 5), suggestions: suggestions.slice(0, 5) };
}

// ─── Public API ───────────────────────────────────────────────────────────────

export async function scoreResumeAgainstJD(
  resume: ResumeSchema,
  jdText?: string
): Promise<ATSScoreReport> {
  const { score: keywordMatch, found: keywordsFound, missing: keywordsMissing } =
    scoreKeywordMatch(resume, jdText);

  const semanticMatch = scoreSemanticMatch(resume, jdText);
  const { score: experienceMatch, gapYears } = scoreExperienceMatch(resume, jdText);
  const educationMatch = scoreEducationMatch(resume, jdText);

  const breakdown: ATSScoreBreakdown = {
    keywordMatch,
    semanticMatch,
    experienceMatch,
    educationMatch,
  };

  // Weighted overall: KW 40%, Semantic 30%, Exp 20%, Edu 10%
  const overallScore = Math.round(
    keywordMatch * 0.4 +
    semanticMatch * 0.3 +
    experienceMatch * 0.2 +
    educationMatch * 0.1
  );

  const quantificationScore = scoreQuantification(resume);
  const formattingScore = scoreFormatting(resume);

  const { topIssues, suggestions } = buildIssues(
    breakdown,
    keywordsMissing,
    quantificationScore,
    gapYears
  );

  return {
    overallScore,
    breakdown,
    topIssues,
    suggestions,
    keywordsFound,
    keywordsMissing,
    quantificationScore,
    formattingScore,
    experienceGapYears: gapYears > 0 ? gapYears : undefined,
  };
}
