"use client";

import { useState } from "react";
import { Sparkles, Loader2, Check, Undo2, ChevronDown, ChevronUp } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { ResumeSchema } from "@resumeforge/shared";
import { SectionId } from "./types";
import { SectionContent } from "./resume-canvas";

const SECTION_LABELS: Record<SectionId, string> = {
  experience: "Work Experience",
  education: "Education",
  skills: "Skills",
  projects: "Projects",
  summary: "Summary",
  certifications: "Certifications",
  languages: "Languages",
};

// Sections that can be AI-regenerated
const REGENERABLE = new Set<SectionId>(["experience", "skills", "projects", "summary"]);

interface SectionBlockProps {
  sectionId: SectionId;
  resume: ResumeSchema;
  transformId: string;
  jdText: string;
  onResumeChange: (patch: Partial<ResumeSchema>) => void;
}

export function SectionBlock({
  sectionId,
  resume,
  transformId,
  jdText,
  onResumeChange,
}: SectionBlockProps) {
  const [isHovered, setIsHovered] = useState(false);
  const [regenerating, setRegenerating] = useState(false);
  const [regenError, setRegenError] = useState<string | null>(null);
  const [pendingRegen, setPendingRegen] = useState<Partial<ResumeSchema> | null>(null);
  const [collapsed, setCollapsed] = useState(false);

  const handleRegenerate = async () => {
    setRegenerating(true);
    setRegenError(null);
    setPendingRegen(null);

    try {
      const res = await fetch("/api/resume/section", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ section: sectionId, resumeData: resume, jdText, transformId }),
      });
      const data = await res.json();
      if (!data.success) throw new Error(data.error ?? "Regeneration failed");

      // Merge proposed update with current resume for preview
      const proposed = data.data.updatedSection as Partial<ResumeSchema>;
      setPendingRegen(proposed);
    } catch (err) {
      setRegenError(err instanceof Error ? err.message : "Failed to regenerate section");
    } finally {
      setRegenerating(false);
    }
  };

  const acceptRegen = () => {
    if (pendingRegen) {
      onResumeChange(pendingRegen);
    }
    setPendingRegen(null);
  };

  const undoRegen = () => {
    setPendingRegen(null);
  };

  // Show pending regen preview if there's one
  const displayResume = pendingRegen ? { ...resume, ...pendingRegen } : resume;

  return (
    <div
      className={cn(
        "group/section relative rounded-xl border transition-all duration-200",
        pendingRegen
          ? "border-emerald-300 bg-emerald-50/30"
          : "border-slate-200 bg-white hover:border-blue-200 hover:shadow-sm"
      )}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
    >
      {/* Section header */}
      <div className="flex items-center justify-between px-5 py-3 border-b border-slate-100">
        <button
          onClick={() => setCollapsed((c) => !c)}
          className="flex items-center gap-2 text-left"
        >
          <h3 className="text-sm font-bold text-slate-800 uppercase tracking-wide">
            {SECTION_LABELS[sectionId]}
          </h3>
          {collapsed ? (
            <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
          ) : (
            <ChevronUp className="w-3.5 h-3.5 text-slate-400" />
          )}
        </button>

        {/* Action buttons */}
        <div
          className={cn(
            "flex items-center gap-2 transition-opacity",
            isHovered || pendingRegen ? "opacity-100" : "opacity-0"
          )}
        >
          {pendingRegen ? (
            <>
              <Button size="sm" variant="outline" className="h-7 text-xs border-emerald-400 text-emerald-700 hover:bg-emerald-100" onClick={acceptRegen}>
                <Check className="w-3 h-3" /> Accept
              </Button>
              <Button size="sm" variant="ghost" className="h-7 text-xs text-slate-500" onClick={undoRegen}>
                <Undo2 className="w-3 h-3" /> Undo
              </Button>
            </>
          ) : regenerating ? (
            <div className="flex items-center gap-1.5 text-xs text-blue-600 px-2">
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
              Regenerating…
            </div>
          ) : REGENERABLE.has(sectionId) ? (
            <Button
              size="sm"
              variant="outline"
              className="h-7 text-xs border-blue-300 text-blue-700 hover:bg-blue-50"
              onClick={handleRegenerate}
            >
              <Sparkles className="w-3 h-3" /> Regenerate with AI
            </Button>
          ) : null}
        </div>
      </div>

      {/* Section content */}
      {!collapsed && (
        <div className="px-5 py-4 relative">
          {/* Pending regen banner */}
          {pendingRegen && (
            <div className="mb-3 flex items-center gap-2 text-xs text-emerald-700 bg-emerald-100 rounded-md px-3 py-1.5">
              <Sparkles className="w-3.5 h-3.5" />
              AI has updated this section. Review the changes below, then Accept or Undo.
            </div>
          )}

          <SectionContent
            sectionId={sectionId}
            resume={displayResume}
            onResumeChange={(patch) => {
              // If editing while pending regen, merge into the pending state
              if (pendingRegen) {
                setPendingRegen({ ...pendingRegen, ...patch });
              } else {
                onResumeChange(patch);
              }
            }}
          />

          {/* Regen error */}
          {regenError && (
            <p className="mt-2 text-xs text-red-600">{regenError}</p>
          )}

          {/* Loading overlay */}
          {regenerating && (
            <div className="absolute inset-0 bg-white/70 rounded-xl flex items-center justify-center">
              <div className="flex flex-col items-center gap-2 text-blue-600">
                <Loader2 className="w-6 h-6 animate-spin" />
                <span className="text-xs">Aligning with JD…</span>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
