import { ResumeSchema } from "@resumeforge/shared";

// Escape LaTeX special characters
function escapeLatex(text: string): string {
  if (!text) return "";
  return text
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
    .replace(/\[AI-SUGGESTED\]/g, "\\textbf{[AI-SUGGESTED]}");
}

// Classic single-column ATS-safe template
export function generateClassicTemplate(resume: ResumeSchema): string {
  const { contact, summary, experience, education, skills, certifications, projects } = resume;

  const skillsList = [
    ...(skills?.technical ?? []),
    ...(skills?.tools ?? []),
    ...(skills?.soft ?? []),
  ]
    .filter(Boolean)
    .map(escapeLatex)
    .join(", ");

  const experienceSection = (experience ?? [])
    .map(
      (exp) => `
  \\resumeSubheading
    {${escapeLatex(exp.title)}}{${escapeLatex(exp.dates)}}
    {${escapeLatex(exp.company)}}{${escapeLatex(exp.location ?? "")}}
  \\resumeItemListStart
${(exp.bullets ?? []).map((b) => `    \\resumeItem{${escapeLatex(b)}}`).join("\n")}
  \\resumeItemListEnd`
    )
    .join("\n");

  const educationSection = (education ?? [])
    .map(
      (edu) => `
  \\resumeSubheading
    {${escapeLatex(edu.school)}}{${escapeLatex(edu.dates)}}
    {${escapeLatex(edu.degree)}${edu.field ? `, ${escapeLatex(edu.field)}` : ""}}{${edu.gpa ? `GPA: ${escapeLatex(edu.gpa)}` : ""}}`
    )
    .join("\n");

  const projectsSection = (projects ?? []).length
    ? `
\\section{Projects}
  \\resumeSubHeadingListStart
${(projects ?? [])
  .map(
    (proj) => `
  \\resumeProjectHeading
    {\\textbf{${escapeLatex(proj.name)}}${proj.technologies?.length ? ` $|$ \\emph{${escapeLatex(proj.technologies.join(", "))}}` : ""}}{${escapeLatex(proj.dates ?? "")}}
  \\resumeItemListStart
    \\resumeItem{${escapeLatex(proj.description)}}
  \\resumeItemListEnd`
  )
  .join("\n")}
  \\resumeSubHeadingListEnd`
    : "";

  const certsSection = (certifications ?? []).length
    ? `
\\section{Certifications}
  \\resumeItemListStart
${(certifications ?? []).map((c) => `    \\resumeItem{${escapeLatex(c.name)}${c.issuer ? ` -- ${escapeLatex(c.issuer)}` : ""}${c.date ? ` (${escapeLatex(c.date)})` : ""}}`).join("\n")}
  \\resumeItemListEnd`
    : "";

  const contactLine = [
    contact?.email ? `\\href{mailto:${escapeLatex(contact.email)}}{${escapeLatex(contact.email)}}` : null,
    contact?.phone ? escapeLatex(contact.phone) : null,
    contact?.linkedin ? `\\href{https://${escapeLatex(contact.linkedin)}}{${escapeLatex(contact.linkedin)}}` : null,
    contact?.location ? escapeLatex(contact.location) : null,
    contact?.website ? `\\href{${escapeLatex(contact.website)}}{${escapeLatex(contact.website)}}` : null,
  ]
    .filter(Boolean)
    .join(" $|$ ");

  return `%% ResumeForge — Classic Template (ATS-Safe)
\\documentclass[letterpaper,11pt]{article}

\\usepackage{latexsym}
\\usepackage[empty]{fullpage}
\\usepackage{titlesec}
\\usepackage{marvosym}
\\usepackage[usenames,dvipsnames]{color}
\\usepackage{verbatim}
\\usepackage{enumitem}
\\usepackage[hidelinks]{hyperref}
\\usepackage{fancyhdr}
\\usepackage[english]{babel}
\\usepackage{tabularx}
\\usepackage{microtype}

\\pagestyle{fancy}
\\fancyhf{}
\\fancyfoot{}
\\renewcommand{\\headrulewidth}{0pt}
\\renewcommand{\\footrulewidth}{0pt}

% Adjust margins
\\addtolength{\\oddsidemargin}{-0.5in}
\\addtolength{\\evensidemargin}{-0.5in}
\\addtolength{\\textwidth}{1in}
\\addtolength{\\topmargin}{-.5in}
\\addtolength{\\textheight}{1.0in}

\\urlstyle{same}
\\raggedbottom
\\raggedright
\\setlength{\\tabcolsep}{0in}

% Section formatting
\\titleformat{\\section}{
  \\vspace{-4pt}\\scshape\\raggedright\\large
}{}{0em}{}[\\color{black}\\titlerule \\vspace{-5pt}]

% Custom commands
\\newcommand{\\resumeItem}[1]{
  \\item\\small{
    {#1 \\vspace{-2pt}}
  }
}

\\newcommand{\\resumeSubheading}[4]{
  \\vspace{-2pt}\\item
    \\begin{tabular*}{0.97\\textwidth}[t]{l@{\\extracolsep{\\fill}}r}
      \\textbf{#1} & #2 \\\\
      \\textit{\\small#3} & \\textit{\\small #4} \\\\
    \\end{tabular*}\\vspace{-7pt}
}

\\newcommand{\\resumeProjectHeading}[2]{
    \\item
    \\begin{tabular*}{0.97\\textwidth}{l@{\\extracolsep{\\fill}}r}
      \\small#1 & #2 \\\\
    \\end{tabular*}\\vspace{-7pt}
}

\\newcommand{\\resumeSubHeadingListStart}{\\begin{itemize}[leftmargin=0.15in, label={}]}
\\newcommand{\\resumeSubHeadingListEnd}{\\end{itemize}}
\\newcommand{\\resumeItemListStart}{\\begin{itemize}}
\\newcommand{\\resumeItemListEnd}{\\end{itemize}\\vspace{-5pt}}

\\begin{document}

%% Header
\\begin{center}
  \\textbf{\\Huge \\scshape ${escapeLatex(contact?.name ?? "")}} \\\\[1pt]
  \\small ${contactLine}
\\end{center}

${summary ? `\\section{Summary}
${escapeLatex(summary)}` : ""}

\\section{Experience}
  \\resumeSubHeadingListStart
${experienceSection}
  \\resumeSubHeadingListEnd

\\section{Education}
  \\resumeSubHeadingListStart
${educationSection}
  \\resumeSubHeadingListEnd

${skillsList ? `\\section{Technical Skills}
  \\begin{itemize}[leftmargin=0.15in, label={}]
    \\small{\\item{${skillsList}}}
  \\end{itemize}` : ""}

${projectsSection}
${certsSection}

\\end{document}
`;
}

// Compact template (same structure, smaller font/margins for 1-page)
export function generateCompactTemplate(resume: ResumeSchema): string {
  // Reuse classic but with font size 10pt hint in preamble
  return generateClassicTemplate(resume).replace(
    "\\documentclass[letterpaper,11pt]{article}",
    "\\documentclass[letterpaper,10pt]{article}"
  );
}

// Export template selector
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
