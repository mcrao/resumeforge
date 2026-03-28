import { ResumeSchema } from "@resumeforge/shared";

// ─── Escape LaTeX special characters ─────────────────────────────────────────
// IMPORTANT: [AI-SUGGESTED] markers are STRIPPED here — they must never appear in the PDF.
function escapeLatex(text: string): string {
  if (!text) return "";
  return text
    .replace(/\[AI-SUGGESTED\]/g, "")   // strip AI markers first
    .replace(/\\/g, "\\textbackslash{}")
    .replace(/&/g, "\\&")
    .replace(/%/g, "\\%")
    .replace(/\$/g, "\\$")
    .replace(/#/g, "\\#")
    .replace(/_/g, "\\_")
    .replace(/\{/g, "\\{")
    .replace(/\}/g, "\\}")
    .replace(/~/g, "\\textasciitilde{}")
    .replace(/\^/g, "\\textasciicircum{}")
    .trim();
}

// ─── Contact header line with FontAwesome5 icons ──────────────────────────────
function buildContactLine(contact: ResumeSchema["contact"]): string {
  const parts: string[] = [];

  if (contact?.email) {
    parts.push(`\\faEnvelope\\ \\href{mailto:${escapeLatex(contact.email)}}{${escapeLatex(contact.email)}}`);
  }
  if (contact?.phone) {
    parts.push(`\\faPhone\\ ${escapeLatex(contact.phone)}`);
  }
  if (contact?.linkedin) {
    const raw = contact.linkedin.replace(/^https?:\/\//, "");
    const display = raw.replace(/^www\./, "");
    parts.push(`\\faLinkedin\\ \\href{https://${escapeLatex(raw)}}{${escapeLatex(display)}}`);
  }
  if (contact?.website) {
    const raw = contact.website.replace(/^https?:\/\//, "");
    parts.push(`\\faGlobe\\ \\href{https://${escapeLatex(raw)}}{${escapeLatex(raw)}}`);
  }
  if (contact?.github) {
    const raw = contact.github.replace(/^https?:\/\//, "");
    const display = raw.replace(/^www\./, "");
    parts.push(`\\faGithub\\ \\href{https://${escapeLatex(raw)}}{${escapeLatex(display)}}`);
  }

  return parts.join(" \\quad\\textbar\\quad ");
}

// ─── Skills section ───────────────────────────────────────────────────────────
function buildSkillsSection(skills: ResumeSchema["skills"]): string {
  if (!skills) return "";

  // Prefer named categories if the parser extracted them
  const cats = skills.categories?.filter((c) => c.skills.length > 0);

  if (cats && cats.length > 0) {
    return cats
      .map((c) => `\\textbf{${escapeLatex(c.name)}:} ${c.skills.map(escapeLatex).join(", ")}`)
      .join(" \\\\\n    ");
  }

  // Fallback: use the three flat arrays with sensible default labels
  const rows: string[] = [];
  if (skills.technical?.length) {
    rows.push(`\\textbf{Technical:} ${skills.technical.map(escapeLatex).join(", ")}`);
  }
  if (skills.tools?.length) {
    rows.push(`\\textbf{Tools \\& Platforms:} ${skills.tools.map(escapeLatex).join(", ")}`);
  }
  if (skills.soft?.length) {
    rows.push(`\\textbf{Leadership \\& Soft Skills:} ${skills.soft.map(escapeLatex).join(", ")}`);
  }
  return rows.join(" \\\\\n    ");
}

// ─── Experience section ───────────────────────────────────────────────────────
function buildExperienceSection(
  experience: ResumeSchema["experience"],
  maxBullets: number
): string {
  if (!experience?.length) return "";

  return experience
    .map((exp) => {
      const bullets = (exp.bullets ?? [])
        .slice(0, maxBullets)
        .map((b) => `    \\item \\small ${escapeLatex(b)}`)
        .join("\n");

      return `
  \\noindent\\textbf{${escapeLatex(exp.company)}} $|$ \\textit{${escapeLatex(exp.title)}}\\hfill\\textit{\\small ${escapeLatex(exp.dates)}}
  \\begin{itemize}[noitemsep, topsep=2pt, leftmargin=12pt, rightmargin=0pt]
${bullets}
  \\end{itemize}\\vspace{2pt}`;
    })
    .join("\n");
}

// ─── Education section ────────────────────────────────────────────────────────
function buildEducationSection(education: ResumeSchema["education"]): string {
  if (!education?.length) return "";

  return education
    .map((edu) => {
      const degreeField = [escapeLatex(edu.degree), escapeLatex(edu.field)]
        .filter(Boolean)
        .join(", ");
      const gpa = edu.gpa ? `\\textit{GPA: ${escapeLatex(edu.gpa)}}` : "";

      return `
  \\noindent\\textbf{${escapeLatex(edu.school)}}\\hfill\\textit{\\small ${escapeLatex(edu.dates)}}\\\\
  \\textit{${degreeField}}${gpa ? `\\hfill ${gpa}` : ""}\\vspace{2pt}`;
    })
    .join("\n");
}

// ─── Projects section ─────────────────────────────────────────────────────────
function buildProjectsSection(projects: ResumeSchema["projects"]): string {
  if (!projects?.length) return "";

  return projects
    .map((proj) => {
      const techStr = proj.technologies?.length
        ? ` $|$ \\textit{${proj.technologies.map(escapeLatex).join(", ")}}`
        : "";
      const repoLink = proj.url
        ? `\\hfill\\href{${escapeLatex(proj.url)}}{\\faGithub\\ Repo}`
        : "";

      return `
  \\noindent\\textbf{${escapeLatex(proj.name)}}${techStr}${repoLink}
  \\begin{itemize}[noitemsep, topsep=1pt, leftmargin=12pt, rightmargin=0pt]
    \\item \\small ${escapeLatex(proj.description)}
  \\end{itemize}\\vspace{2pt}`;
    })
    .join("\n");
}

// ─── LaTeX preamble ───────────────────────────────────────────────────────────
function buildPreamble(fontSize: "10pt" | "11pt", marginIn: string): string {
  return `\\documentclass[letterpaper,${fontSize}]{article}

\\usepackage[margin=${marginIn}, top=0.45in, bottom=0.4in]{geometry}
\\usepackage{fontawesome5}
\\usepackage[T1]{fontenc}
\\usepackage{lmodern}
\\usepackage[hidelinks]{hyperref}
\\usepackage{enumitem}
\\usepackage{titlesec}
\\usepackage{microtype}

\\pagestyle{empty}
\\setlength{\\parindent}{0pt}

% Section headers: bold small-caps with horizontal rule
\\titleformat{\\section}{\\large\\bfseries\\scshape}{}{0em}{}[\\titlerule]
\\titlespacing{\\section}{0pt}{8pt}{4pt}`;
}

// ─── Master template builder ──────────────────────────────────────────────────
function buildTemplate(
  resume: ResumeSchema,
  opts: { fontSize: "10pt" | "11pt"; marginIn: string; maxBullets: number; includeSummary: boolean }
): string {
  const { fontSize, marginIn, maxBullets, includeSummary } = opts;
  const { contact, summary, experience, education, skills, projects, certifications, languages } = resume;

  const skillsContent = buildSkillsSection(skills);
  const expContent = buildExperienceSection(experience, maxBullets);
  const eduContent = buildEducationSection(education);
  const projContent = buildProjectsSection(projects);

  const certsSection =
    certifications?.length
      ? `
\\section{Certifications}
  \\begin{itemize}[noitemsep, topsep=2pt, leftmargin=12pt]
${certifications.map((c) => `    \\item \\small ${escapeLatex(c.name)}${c.issuer ? ` -- ${escapeLatex(c.issuer)}` : ""}${c.date ? ` (${escapeLatex(c.date)})` : ""}`).join("\n")}
  \\end{itemize}`
      : "";

  const langSection =
    languages?.length
      ? `
\\section{Languages}
  \\noindent ${languages.map(escapeLatex).join(", ")}`
      : "";

  const summarySection =
    includeSummary && summary
      ? `
\\section{Summary}
  \\noindent\\small ${escapeLatex(summary)}`
      : "";

  return `%% ResumeForge — Professional Template
${buildPreamble(fontSize, marginIn)}

\\begin{document}

%% ── Header ──────────────────────────────────────────────────────────────────
\\begin{center}
  {\\Huge\\bfseries\\scshape ${escapeLatex(contact?.name ?? "")}}\\\\[4pt]
  \\small ${buildContactLine(contact)}
\\end{center}
${summarySection}

\\section{Education}
${eduContent}

\\section{Skills}
  \\noindent\\small
    ${skillsContent}

\\section{Work Experience}
${expContent}
${projContent ? `
\\section{Projects}
${projContent}` : ""}
${certsSection}
${langSection}

\\end{document}
`;
}

// ─── Public API ───────────────────────────────────────────────────────────────

/** Classic single-column template — full content, justified text */
export function generateClassicTemplate(resume: ResumeSchema): string {
  return buildTemplate(resume, {
    fontSize: "11pt",
    marginIn: "0.5in",
    maxBullets: 5,
    includeSummary: false, // summary section dropped — content is in bullets
  });
}

/** Compact template — aggressively fits 1 page */
export function generateCompactTemplate(resume: ResumeSchema): string {
  return buildTemplate(resume, {
    fontSize: "10pt",
    marginIn: "0.45in",
    maxBullets: 3,
    includeSummary: false,
  });
}

export function getLatexSource(resume: ResumeSchema, template: string): string {
  switch (template) {
    case "compact":
      return generateCompactTemplate(resume);
    case "modern":
    case "classic":
    default:
      return generateClassicTemplate(resume);
  }
}
