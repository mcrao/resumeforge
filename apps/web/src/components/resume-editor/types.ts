import { ResumeSchema } from "@resumeforge/shared";

export type SectionId =
  | "experience"
  | "education"
  | "skills"
  | "projects"
  | "summary"
  | "certifications"
  | "languages";

export interface SectionConfig {
  id: SectionId;
  label: string;
  enabled: boolean;
  required: boolean; // required sections can't be disabled
}

export const DEFAULT_SECTIONS: SectionConfig[] = [
  { id: "experience", label: "Work Experience", enabled: true, required: true },
  { id: "education", label: "Education", enabled: true, required: true },
  { id: "skills", label: "Skills", enabled: true, required: true },
  { id: "projects", label: "Projects", enabled: true, required: false },
  { id: "summary", label: "Summary", enabled: false, required: false },
  { id: "certifications", label: "Certifications", enabled: false, required: false },
  { id: "languages", label: "Languages", enabled: false, required: false },
];

/** Returns DEFAULT_SECTIONS but enables optional sections that exist in the resume */
export function buildInitialSections(resume: ResumeSchema): SectionConfig[] {
  return DEFAULT_SECTIONS.map((s) => {
    if (s.required) return s;
    const hasContent =
      s.id === "projects"
        ? (resume.projects?.length ?? 0) > 0
        : s.id === "certifications"
        ? (resume.certifications?.length ?? 0) > 0
        : s.id === "languages"
        ? (resume.languages?.length ?? 0) > 0
        : s.id === "summary"
        ? Boolean(resume.summary)
        : false;
    return { ...s, enabled: hasContent };
  });
}
