"use client";

import { useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { ResumeSchema } from "@resumeforge/shared";
import { SectionId } from "./types";

// ─── Inline editable text ─────────────────────────────────────────────────────

function InlineText({
  value,
  onSave,
  className,
  multiline = false,
  placeholder,
}: {
  value: string;
  onSave: (v: string) => void;
  className?: string;
  multiline?: boolean;
  placeholder?: string;
}) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(value);

  const save = () => {
    setEditing(false);
    if (draft.trim() !== value) onSave(draft.trim());
  };

  if (editing) {
    return multiline ? (
      <textarea
        autoFocus
        value={draft}
        onChange={(e) => setDraft(e.target.value)}
        onBlur={save}
        onKeyDown={(e) => {
          if (e.key === "Escape") { setDraft(value); setEditing(false); }
        }}
        className={cn(
          "w-full resize-none border border-blue-400 rounded px-1.5 py-1 text-sm focus:outline-none focus:ring-2 focus:ring-blue-300",
          className
        )}
        rows={Math.max(2, Math.ceil(value.length / 80))}
      />
    ) : (
      <input
        autoFocus
        value={draft}
        onChange={(e) => setDraft(e.target.value)}
        onBlur={save}
        onKeyDown={(e) => {
          if (e.key === "Enter") save();
          if (e.key === "Escape") { setDraft(value); setEditing(false); }
        }}
        className={cn(
          "border border-blue-400 rounded px-1.5 py-0.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-300 w-full",
          className
        )}
      />
    );
  }

  return (
    <span
      onClick={() => { setDraft(value); setEditing(true); }}
      className={cn("cursor-text hover:bg-blue-50 hover:rounded px-0.5 transition-colors", className)}
      title="Click to edit"
    >
      {value || <span className="text-slate-400 italic">{placeholder ?? "Click to edit"}</span>}
    </span>
  );
}

// ─── Skill chip with delete ───────────────────────────────────────────────────

function SkillChip({ skill, onRemove }: { skill: string; onRemove: () => void }) {
  return (
    <span className="group inline-flex items-center gap-1 bg-slate-100 text-slate-700 text-xs px-2 py-0.5 rounded-full">
      {skill}
      <button
        onClick={onRemove}
        className="text-slate-400 hover:text-red-500 opacity-0 group-hover:opacity-100 transition-opacity"
      >
        ×
      </button>
    </span>
  );
}

// ─── Experience ───────────────────────────────────────────────────────────────

function ExperienceSection({
  experience,
  onUpdate,
}: {
  experience: ResumeSchema["experience"];
  onUpdate: (exp: ResumeSchema["experience"]) => void;
}) {
  const updateEntry = (idx: number, patch: Partial<ResumeSchema["experience"][0]>) => {
    const next = experience.map((e, i) => (i === idx ? { ...e, ...patch } : e));
    onUpdate(next);
  };

  const updateBullet = (expIdx: number, bulletIdx: number, text: string) => {
    const next = experience.map((e, i) => {
      if (i !== expIdx) return e;
      return { ...e, bullets: e.bullets.map((b, bi) => (bi === bulletIdx ? text : b)) };
    });
    onUpdate(next);
  };

  const removeBullet = (expIdx: number, bulletIdx: number) => {
    if (experience[expIdx].bullets.length <= 1) return;
    const next = experience.map((e, i) =>
      i !== expIdx ? e : { ...e, bullets: e.bullets.filter((_, bi) => bi !== bulletIdx) }
    );
    onUpdate(next);
  };

  const addBullet = (expIdx: number) => {
    if (experience[expIdx].bullets.length >= 5) return;
    const next = experience.map((e, i) =>
      i !== expIdx ? e : { ...e, bullets: [...e.bullets, "New achievement"] }
    );
    onUpdate(next);
  };

  return (
    <div className="space-y-4">
      {experience.map((exp, expIdx) => (
        <div key={expIdx} className="space-y-1.5">
          <div className="flex items-baseline justify-between gap-2">
            <div className="font-semibold text-slate-900 text-sm flex items-center gap-1">
              <InlineText value={exp.company} onSave={(v) => updateEntry(expIdx, { company: v })} />
              <span className="text-slate-400 font-normal mx-1">|</span>
              <InlineText
                value={exp.title}
                onSave={(v) => updateEntry(expIdx, { title: v })}
                className="italic"
              />
            </div>
            <span className="text-xs text-slate-500 flex-shrink-0">
              <InlineText value={exp.dates} onSave={(v) => updateEntry(expIdx, { dates: v })} />
            </span>
          </div>

          <ul className="space-y-1.5 ml-3">
            {exp.bullets.map((bullet, bulletIdx) => {
              const hasAiMarker = bullet.includes("[AI-SUGGESTED]");
              const displayText = bullet.replace(/\[AI-SUGGESTED\]/g, "").trim();
              return (
                <li key={bulletIdx} className="flex items-start gap-1.5 group/bullet">
                  <span className="text-slate-400 mt-1 text-xs flex-shrink-0">•</span>
                  <div className="flex-1 min-w-0">
                    {hasAiMarker && (
                      <Badge variant="outline" className="text-xs text-amber-700 border-amber-300 bg-amber-50 mb-0.5 mr-1">
                        AI-suggested
                      </Badge>
                    )}
                    <InlineText
                      value={displayText}
                      onSave={(v) => updateBullet(expIdx, bulletIdx, v)}
                      multiline
                      className="text-sm text-slate-700 leading-relaxed"
                    />
                  </div>
                  <button
                    onClick={() => removeBullet(expIdx, bulletIdx)}
                    className="opacity-0 group-hover/bullet:opacity-100 transition-opacity flex-shrink-0 mt-0.5 text-slate-300 hover:text-red-400"
                    title="Remove bullet"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </li>
              );
            })}
          </ul>

          {exp.bullets.length < 5 && (
            <button
              onClick={() => addBullet(expIdx)}
              className="flex items-center gap-1 text-xs text-slate-400 hover:text-blue-600 ml-3 mt-1 transition-colors"
            >
              <Plus className="w-3 h-3" /> Add bullet
            </button>
          )}
        </div>
      ))}
    </div>
  );
}

// ─── Education ────────────────────────────────────────────────────────────────

function EducationSection({ education }: { education: ResumeSchema["education"] }) {
  return (
    <div className="space-y-3">
      {education.map((edu, i) => (
        <div key={i} className="flex items-baseline justify-between gap-2">
          <div>
            <div className="font-semibold text-sm text-slate-900">{edu.school}</div>
            <div className="text-sm text-slate-600 italic">
              {[edu.degree, edu.field].filter(Boolean).join(", ")}
              {edu.gpa && <span className="ml-2 not-italic text-slate-500">GPA: {edu.gpa}</span>}
            </div>
          </div>
          <span className="text-xs text-slate-500 flex-shrink-0">{edu.dates}</span>
        </div>
      ))}
    </div>
  );
}

// ─── Skills ───────────────────────────────────────────────────────────────────

function SkillsSection({
  skills,
  onUpdate,
}: {
  skills: ResumeSchema["skills"];
  onUpdate: (s: ResumeSchema["skills"]) => void;
}) {
  const [newSkill, setNewSkill] = useState<Record<string, string>>({});

  const cats = skills.categories?.filter((c) => c.skills.length > 0);

  const removeSkill = (catName: string, skill: string) => {
    if (cats) {
      onUpdate({
        ...skills,
        categories: cats.map((c) =>
          c.name === catName ? { ...c, skills: c.skills.filter((s) => s !== skill) } : c
        ),
      });
    }
  };

  const addSkill = (catName: string) => {
    const val = (newSkill[catName] ?? "").trim();
    if (!val) return;
    if (cats) {
      onUpdate({
        ...skills,
        categories: cats.map((c) =>
          c.name === catName ? { ...c, skills: [...c.skills, val] } : c
        ),
      });
    }
    setNewSkill((prev) => ({ ...prev, [catName]: "" }));
  };

  if (cats && cats.length > 0) {
    return (
      <div className="space-y-2">
        {cats.map((cat) => (
          <div key={cat.name} className="flex gap-2 flex-wrap items-start">
            <span className="text-sm font-semibold text-slate-700 flex-shrink-0 w-28 pt-0.5">
              {cat.name}:
            </span>
            <div className="flex flex-wrap gap-1.5 flex-1">
              {cat.skills.map((skill) => (
                <SkillChip key={skill} skill={skill} onRemove={() => removeSkill(cat.name, skill)} />
              ))}
              <div className="flex items-center gap-1">
                <input
                  value={newSkill[cat.name] ?? ""}
                  onChange={(e) => setNewSkill((prev) => ({ ...prev, [cat.name]: e.target.value }))}
                  onKeyDown={(e) => e.key === "Enter" && addSkill(cat.name)}
                  placeholder="+ Add skill"
                  className="text-xs border-0 border-b border-dashed border-slate-300 focus:outline-none focus:border-blue-400 w-20 py-0.5 bg-transparent placeholder-slate-400"
                />
              </div>
            </div>
          </div>
        ))}
      </div>
    );
  }

  // Fallback: flat display
  const allSkills = [
    ...(skills.technical ?? []),
    ...(skills.tools ?? []),
    ...(skills.soft ?? []),
  ];
  return (
    <div className="flex flex-wrap gap-1.5">
      {allSkills.map((s, i) => (
        <span key={i} className="bg-slate-100 text-slate-700 text-xs px-2 py-0.5 rounded-full">
          {s}
        </span>
      ))}
    </div>
  );
}

// ─── Projects ─────────────────────────────────────────────────────────────────

function ProjectsSection({
  projects,
  onUpdate,
}: {
  projects: NonNullable<ResumeSchema["projects"]>;
  onUpdate: (p: NonNullable<ResumeSchema["projects"]>) => void;
}) {
  return (
    <div className="space-y-3">
      {projects.map((proj, i) => (
        <div key={i} className="space-y-1">
          <div className="flex items-baseline justify-between gap-2">
            <div className="font-semibold text-sm text-slate-900 flex items-center gap-1 flex-wrap">
              {proj.name}
              {proj.technologies?.length ? (
                <span className="font-normal text-slate-500">
                  | <span className="italic text-xs">{proj.technologies.join(", ")}</span>
                </span>
              ) : null}
            </div>
            {proj.url && (
              <a
                href={proj.url}
                target="_blank"
                rel="noopener noreferrer"
                className="text-xs text-blue-600 hover:underline flex-shrink-0"
              >
                Repo ↗
              </a>
            )}
          </div>
          <div className="flex items-start gap-1.5 ml-3">
            <span className="text-slate-400 mt-1 text-xs">•</span>
            <InlineText
              value={proj.description}
              onSave={(v) =>
                onUpdate(projects.map((p, pi) => (pi === i ? { ...p, description: v } : p)))
              }
              multiline
              className="text-sm text-slate-700"
            />
          </div>
        </div>
      ))}
    </div>
  );
}

// ─── Summary ─────────────────────────────────────────────────────────────────

function SummarySection({
  summary,
  onUpdate,
}: {
  summary: string;
  onUpdate: (v: string) => void;
}) {
  return (
    <InlineText
      value={summary}
      onSave={onUpdate}
      multiline
      className="text-sm text-slate-700 leading-relaxed"
      placeholder="Click to edit your summary..."
    />
  );
}

// ─── Certifications ───────────────────────────────────────────────────────────

function CertificationsSection({
  certifications,
}: {
  certifications: NonNullable<ResumeSchema["certifications"]>;
}) {
  return (
    <ul className="space-y-1">
      {certifications.map((cert, i) => (
        <li key={i} className="text-sm text-slate-700">
          <span className="font-medium">{cert.name}</span>
          {cert.issuer && <span className="text-slate-500"> — {cert.issuer}</span>}
          {cert.date && <span className="text-slate-400 text-xs ml-1">({cert.date})</span>}
        </li>
      ))}
    </ul>
  );
}

// ─── Public section renderer ──────────────────────────────────────────────────

interface SectionContentProps {
  sectionId: SectionId;
  resume: ResumeSchema;
  onResumeChange: (patch: Partial<ResumeSchema>) => void;
}

export function SectionContent({ sectionId, resume, onResumeChange }: SectionContentProps) {
  switch (sectionId) {
    case "experience":
      return (
        <ExperienceSection
          experience={resume.experience ?? []}
          onUpdate={(exp) => onResumeChange({ experience: exp })}
        />
      );
    case "education":
      return <EducationSection education={resume.education ?? []} />;
    case "skills":
      return (
        <SkillsSection
          skills={resume.skills}
          onUpdate={(skills) => onResumeChange({ skills })}
        />
      );
    case "projects":
      return resume.projects?.length ? (
        <ProjectsSection
          projects={resume.projects}
          onUpdate={(projects) => onResumeChange({ projects })}
        />
      ) : (
        <p className="text-sm text-slate-400 italic">No projects found in your resume.</p>
      );
    case "summary":
      return (
        <SummarySection
          summary={resume.summary ?? ""}
          onUpdate={(summary) => onResumeChange({ summary })}
        />
      );
    case "certifications":
      return resume.certifications?.length ? (
        <CertificationsSection certifications={resume.certifications} />
      ) : (
        <p className="text-sm text-slate-400 italic">No certifications found.</p>
      );
    case "languages":
      return (
        <p className="text-sm text-slate-700">
          {resume.languages?.join(", ") ?? "No languages listed."}
        </p>
      );
    default:
      return null;
  }
}
