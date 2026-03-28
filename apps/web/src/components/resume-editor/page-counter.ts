import { ResumeSchema } from "@resumeforge/shared";
import { SectionConfig } from "./types";

/** Heuristic: estimate how many typeset pages the current resume will produce */
export function estimatePageCount(
  resume: ResumeSchema,
  sections: SectionConfig[],
  template: "classic" | "compact"
): number {
  // Approximate typeset lines available per page
  const linesPerPage = template === "compact" ? 55 : 48;

  let lines = 3; // header: name row + contact row + gap

  const enabled = new Set(sections.filter((s) => s.enabled).map((s) => s.id));

  if (enabled.has("experience") && resume.experience?.length) {
    lines += 2; // section heading + rule
    for (const exp of resume.experience) {
      lines += 1.5; // company | title row
      lines += (exp.bullets?.length ?? 0) * 1.4; // each bullet ~1.4 lines (wrapping)
      lines += 0.6; // spacing below entry
    }
  }

  if (enabled.has("education") && resume.education?.length) {
    lines += 2;
    lines += resume.education.length * 2.5;
  }

  if (enabled.has("skills") && resume.skills) {
    lines += 2;
    const cats = resume.skills.categories?.filter((c) => c.skills.length > 0);
    const rows = cats?.length
      ? cats.length
      : [resume.skills.technical, resume.skills.tools, resume.skills.soft].filter(
          (a) => a?.length > 0
        ).length;
    lines += rows * 1.3;
  }

  if (enabled.has("projects") && resume.projects?.length) {
    lines += 2;
    lines += resume.projects.length * 3;
  }

  if (enabled.has("summary") && resume.summary) {
    lines += 2;
    lines += Math.ceil(resume.summary.length / 90) * 1.2;
  }

  if (enabled.has("certifications") && resume.certifications?.length) {
    lines += 2;
    lines += resume.certifications.length * 1.2;
  }

  if (enabled.has("languages") && resume.languages?.length) {
    lines += 2;
    lines += 1;
  }

  return Math.max(0.3, lines / linesPerPage);
}

export function pageCountLabel(count: number): { label: string; ok: boolean } {
  if (count <= 1.05) return { label: "~1 page", ok: true };
  if (count <= 1.25) return { label: "~1.1 pages", ok: false };
  if (count <= 1.6) return { label: "~1.5 pages", ok: false };
  if (count <= 2.1) return { label: "~2 pages", ok: false };
  return { label: `~${count.toFixed(1)} pages`, ok: false };
}
