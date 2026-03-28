"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import { Download, Loader2, AlertCircle, CheckCircle, RefreshCw, ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ATSScoreCard } from "@/components/ats-score-card";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { ResumeSchema, ATSScoreReport } from "@resumeforge/shared";
import { SectionConfig, SectionId, buildInitialSections } from "./types";
import { SectionSidebar } from "./section-sidebar";
import { SectionBlock } from "./section-block";

interface ResumeEditorProps {
  transformId: string;
  initialResume: ResumeSchema;
  initialAtsScore: ATSScoreReport;
  skillsGap: string[];
  jdText: string;
  template: "classic" | "compact";
  onBack: () => void;
}

type PdfStatus = "idle" | "generating" | "ready" | "failed";

export function ResumeEditor({
  transformId,
  initialResume,
  initialAtsScore,
  skillsGap,
  jdText,
  template,
  onBack,
}: ResumeEditorProps) {
  const [resume, setResume] = useState<ResumeSchema>(initialResume);
  const [sections, setSections] = useState<SectionConfig[]>(() =>
    buildInitialSections(initialResume)
  );
  const [atsScore, setAtsScore] = useState<ATSScoreReport>(initialAtsScore);
  const [pdfStatus, setPdfStatus] = useState<PdfStatus>("idle");
  const [pdfUrl, setPdfUrl] = useState<string | null>(null);
  const [pdfError, setPdfError] = useState<string | null>(null);

  const scoreDebounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Recalculate ATS score whenever resume changes (debounced 600ms)
  useEffect(() => {
    if (scoreDebounceRef.current) clearTimeout(scoreDebounceRef.current);
    scoreDebounceRef.current = setTimeout(async () => {
      try {
        const { scoreResumeAgainstJD } = await import("@/lib/llm/ats-scorer");
        const newScore = await scoreResumeAgainstJD(resume, jdText);
        setAtsScore(newScore);
      } catch {
        // ignore — keep last score
      }
    }, 600);
    return () => {
      if (scoreDebounceRef.current) clearTimeout(scoreDebounceRef.current);
    };
  }, [resume, jdText]);

  const patchResume = useCallback((patch: Partial<ResumeSchema>) => {
    setResume((prev) => ({ ...prev, ...patch }));
    // Invalidate cached PDF when content changes
    setPdfUrl(null);
    setPdfStatus("idle");
  }, []);

  const generatePdf = useCallback(async () => {
    setPdfStatus("generating");
    setPdfError(null);
    try {
      const res = await fetch("/api/resume/render", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ transformId, template, resumeData: resume }),
      });
      const data = await res.json();
      if (data.success && data.data?.pdfUrl) {
        setPdfUrl(data.data.pdfUrl);
        setPdfStatus("ready");
      } else {
        setPdfError(data.error ?? "PDF generation failed");
        setPdfStatus("failed");
      }
    } catch {
      setPdfError("Could not reach the PDF service.");
      setPdfStatus("failed");
    }
  }, [transformId, template, resume]);

  const enabledSections = sections.filter((s) => s.enabled);

  return (
    <div className="flex gap-5 min-h-[calc(100vh-160px)]">

      {/* ── Left sidebar: section picker ──────────────────────────────────── */}
      <aside className="flex-shrink-0">
        <SectionSidebar
          sections={sections}
          resume={resume}
          template={template}
          onSectionsChange={setSections}
        />
      </aside>

      {/* ── Center: resume canvas ──────────────────────────────────────────── */}
      <div className="flex-1 min-w-0 flex flex-col gap-3">

        {/* Toolbar */}
        <div className="flex items-center justify-between gap-3 pb-1">
          <div className="flex items-center gap-2">
            <Button variant="ghost" size="sm" onClick={onBack} className="text-slate-500 h-8">
              <ArrowLeft className="w-3.5 h-3.5" /> Back
            </Button>
            <span className="text-sm text-slate-400">|</span>
            <div className="flex items-center gap-2">
              <span className="text-sm font-semibold text-slate-700">Resume Editor</span>
              <Badge variant="outline" className="text-xs capitalize">{template}</Badge>
            </div>
          </div>

          {/* PDF action */}
          <div className="flex items-center gap-2">
            {pdfStatus === "ready" && pdfUrl && (
              <Button asChild size="sm" variant="outline" className="h-8 border-green-300 text-green-700 hover:bg-green-50">
                <a href={pdfUrl} target="_blank" rel="noopener noreferrer" download>
                  <CheckCircle className="w-3.5 h-3.5" /> PDF Ready
                </a>
              </Button>
            )}
            {pdfStatus === "failed" && (
              <span className="flex items-center gap-1 text-xs text-red-600">
                <AlertCircle className="w-3.5 h-3.5" /> {pdfError}
              </span>
            )}
            <Button
              size="sm"
              onClick={generatePdf}
              disabled={pdfStatus === "generating"}
              className="h-8"
            >
              {pdfStatus === "generating" ? (
                <><Loader2 className="w-3.5 h-3.5 animate-spin" /> Compiling…</>
              ) : pdfStatus === "ready" ? (
                <><RefreshCw className="w-3.5 h-3.5" /> Recompile</>
              ) : (
                <><Download className="w-3.5 h-3.5" /> Download PDF</>
              )}
            </Button>
          </div>
        </div>

        {/* Help text */}
        <p className="text-xs text-slate-400">
          Click any text to edit inline • Hover a section for AI Regenerate • Reorder sections in the sidebar
        </p>

        {/* Section blocks */}
        {enabledSections.map((sec) => (
          <SectionBlock
            key={sec.id}
            sectionId={sec.id as SectionId}
            resume={resume}
            transformId={transformId}
            jdText={jdText}
            onResumeChange={patchResume}
          />
        ))}

        {enabledSections.length === 0 && (
          <div className="text-center py-16 text-slate-400 text-sm">
            Enable sections in the sidebar to start editing.
          </div>
        )}
      </div>

      {/* ── Right panel: ATS score ─────────────────────────────────────────── */}
      <aside className="w-72 flex-shrink-0 flex flex-col gap-4">
        <ATSScoreCard score={atsScore} />

        {/* Skills gap */}
        {skillsGap.length > 0 && (
          <div className="rounded-xl border border-slate-200 bg-white p-4">
            <h4 className="text-sm font-semibold text-slate-800 mb-2">Skills Gap</h4>
            <p className="text-xs text-slate-500 mb-2">
              JD keywords absent from your resume:
            </p>
            <div className="flex flex-wrap gap-1.5">
              {skillsGap.slice(0, 12).map((skill) => (
                <Badge key={skill} variant="outline" className="text-xs text-slate-600">
                  {skill}
                </Badge>
              ))}
            </div>
          </div>
        )}
      </aside>
    </div>
  );
}
