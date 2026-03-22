"use client";

import { useState, useCallback } from "react";
import { useDropzone } from "react-dropzone";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { ATSScoreCard } from "@/components/ats-score-card";
import {
  Upload,
  FileText,
  Loader2,
  CheckCircle,
  Download,
  AlertCircle,
  Sparkles,
  Info,
  RefreshCw,
  Pencil,
  Check,
  X,
} from "lucide-react";
import { cn, validateResumeFile, ACCEPTED_RESUME_TYPES } from "@/lib/utils";
import { ATSScoreReport, ResumeSchema } from "@resumeforge/shared";

type Step = "upload" | "aligning" | "result" | "error";

interface TransformResult {
  transformId: string;
  alignedResume: ResumeSchema;
  atsScore: ATSScoreReport;
  skillsGap: string[];
  aiSuggestedItems: string[]; // "exp_0_bullet_2" format
}

// Parse which bullets are AI-suggested and return editable list
interface SuggestedBullet {
  key: string; // "exp_0_bullet_2"
  expIndex: number;
  bulletIndex: number;
  company: string;
  original: string; // full text including [AI-SUGGESTED]
  edited: string;   // user's current edit
  confirmed: boolean;
}

function extractSuggestedBullets(
  resume: ResumeSchema,
  aiSuggestedItems: string[]
): SuggestedBullet[] {
  const bullets: SuggestedBullet[] = [];
  for (const key of aiSuggestedItems) {
    const match = key.match(/^exp_(\d+)_bullet_(\d+)$/);
    if (!match) continue;
    const expIdx = parseInt(match[1]);
    const bulletIdx = parseInt(match[2]);
    const exp = resume.experience?.[expIdx];
    const bullet = exp?.bullets?.[bulletIdx];
    if (!exp || !bullet) continue;
    bullets.push({
      key,
      expIndex: expIdx,
      bulletIndex: bulletIdx,
      company: exp.company,
      original: bullet,
      edited: bullet,
      confirmed: false,
    });
  }
  return bullets;
}

const STEP_MESSAGES: Record<string, string> = {
  parsing: "Parsing your resume...",
  aligning: "Aligning to job description...",
  rendering: "Generating PDF...",
};

export function TransformFlow() {
  const [step, setStep] = useState<Step>("upload");
  const [resumeFile, setResumeFile] = useState<File | null>(null);
  const [jdText, setJdText] = useState("");
  const [template, setTemplate] = useState<"classic" | "compact">("classic");
  const [progressMessage, setProgressMessage] = useState("");
  const [progress, setProgress] = useState(0);
  const [result, setResult] = useState<TransformResult | null>(null);
  const [pdfUrl, setPdfUrl] = useState<string | null>(null);
  const [pdfGenerating, setPdfGenerating] = useState(false);
  const [pdfError, setPdfError] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  // AI-suggestion review state
  const [suggestedBullets, setSuggestedBullets] = useState<SuggestedBullet[]>([]);
  const [editingKey, setEditingKey] = useState<string | null>(null);

  const onDrop = useCallback((acceptedFiles: File[]) => {
    const file = acceptedFiles[0];
    if (!file) return;
    const err = validateResumeFile(file);
    if (err) { setError(err); return; }
    setResumeFile(file);
    setError(null);
  }, []);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: ACCEPTED_RESUME_TYPES,
    maxFiles: 1,
  });

  // Generate / re-generate PDF
  const generatePdf = useCallback(async (transformId: string) => {
    setPdfGenerating(true);
    setPdfError(null);
    try {
      const res = await fetch("/api/resume/render", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ transformId, template }),
      });
      const data = await res.json();
      if (data.success && data.data.pdfUrl) {
        setPdfUrl(data.data.pdfUrl);
      } else {
        setPdfError(data.error ?? "PDF generation failed. Check that the LaTeX service is running.");
      }
    } catch {
      setPdfError("Could not reach the PDF service. Please try again.");
    } finally {
      setPdfGenerating(false);
    }
  }, [template]);

  const handleTransform = async () => {
    if (!resumeFile || !jdText.trim()) return;

    setStep("aligning");
    setError(null);
    setPdfUrl(null);
    setPdfError(null);
    setProgress(10);
    setProgressMessage(STEP_MESSAGES.parsing);

    try {
      // Step 1: Parse resume
      const formData = new FormData();
      formData.append("file", resumeFile);
      const parseRes = await fetch("/api/resume/parse", { method: "POST", body: formData });
      const parseData = await parseRes.json();
      if (!parseData.success) throw new Error(parseData.error ?? "Failed to parse resume");

      setProgress(35);
      setProgressMessage(STEP_MESSAGES.aligning);

      // Step 2: Align to JD
      const alignRes = await fetch("/api/resume/align", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ resumeId: parseData.data.resumeId, jdText, template }),
      });
      const alignData = await alignRes.json();

      if (!alignData.success) {
        if (alignData.code === "NO_TRANSFORMS") throw new Error("no_transforms");
        throw new Error(alignData.error ?? "Failed to align resume");
      }

      const transformResult: TransformResult = {
        transformId: alignData.data.transformId,
        alignedResume: alignData.data.alignedResume,
        atsScore: alignData.data.atsScore,
        skillsGap: alignData.data.skillsGap ?? [],
        aiSuggestedItems: alignData.data.aiSuggestedItems ?? [],
      };

      setResult(transformResult);
      setSuggestedBullets(
        extractSuggestedBullets(alignData.data.alignedResume, alignData.data.aiSuggestedItems ?? [])
      );
      setStep("result");

      // Step 3: Generate PDF in background (non-blocking)
      setProgress(70);
      setProgressMessage(STEP_MESSAGES.rendering);
      generatePdf(alignData.data.transformId);

    } catch (err) {
      const message = err instanceof Error ? err.message : "Something went wrong";
      setError(message === "no_transforms"
        ? "You have no Transforms remaining. Please upgrade your plan to continue."
        : message);
      setStep("error");
    }
  };

  // Suggestion review handlers
  const updateBulletEdit = (key: string, value: string) => {
    setSuggestedBullets((prev) =>
      prev.map((b) => (b.key === key ? { ...b, edited: value } : b))
    );
  };

  const confirmBullet = (key: string) => {
    setSuggestedBullets((prev) =>
      prev.map((b) => (b.key === key ? { ...b, confirmed: true } : b))
    );
    setEditingKey(null);
  };

  const removeSuggestion = (key: string) => {
    setSuggestedBullets((prev) =>
      prev.map((b) =>
        b.key === key
          ? { ...b, edited: b.original.replace(/\[AI-SUGGESTED\]/g, "").trim(), confirmed: true }
          : b
      )
    );
    setEditingKey(null);
  };

  const allConfirmed = suggestedBullets.every((b) => b.confirmed);
  const pendingCount = suggestedBullets.filter((b) => !b.confirmed).length;

  // ── Loading ───────────────────────────────────────────────────────────────
  if (step === "aligning") {
    return (
      <Card className="max-w-xl mx-auto">
        <CardContent className="pt-8 pb-8 text-center">
          <Loader2 className="w-12 h-12 text-blue-600 animate-spin mx-auto mb-4" />
          <h3 className="text-lg font-semibold text-slate-900 mb-2">Forging your resume...</h3>
          <p className="text-sm text-slate-600 mb-6">{progressMessage}</p>
          <Progress value={progress} className="h-2" />
          <p className="text-xs text-slate-400 mt-2">{progress}%</p>
        </CardContent>
      </Card>
    );
  }

  // ── Error ─────────────────────────────────────────────────────────────────
  if (step === "error") {
    return (
      <Card className="max-w-xl mx-auto border-red-200">
        <CardContent className="pt-8 pb-8 text-center">
          <AlertCircle className="w-12 h-12 text-red-500 mx-auto mb-4" />
          <h3 className="text-lg font-semibold text-slate-900 mb-2">Something went wrong</h3>
          <p className="text-sm text-slate-600 mb-6">{error}</p>
          <div className="flex gap-3 justify-center">
            <Button variant="outline" onClick={() => { setStep("upload"); setError(null); }}>
              Try Again
            </Button>
            {error?.includes("no Transforms") && (
              <Button asChild><a href="/pricing">Upgrade Plan</a></Button>
            )}
          </div>
        </CardContent>
      </Card>
    );
  }

  // ── Result ────────────────────────────────────────────────────────────────
  if (step === "result" && result) {
    return (
      <div className="space-y-6">

        {/* ── Download banner ── */}
        <div className={cn(
          "flex items-center gap-4 p-4 rounded-lg border",
          pdfUrl
            ? "bg-green-50 border-green-200"
            : pdfError
            ? "bg-amber-50 border-amber-200"
            : "bg-blue-50 border-blue-200"
        )}>
          {pdfUrl ? (
            <CheckCircle className="w-6 h-6 text-green-600 flex-shrink-0" />
          ) : pdfGenerating ? (
            <Loader2 className="w-6 h-6 text-blue-500 flex-shrink-0 animate-spin" />
          ) : (
            <AlertCircle className="w-6 h-6 text-amber-500 flex-shrink-0" />
          )}

          <div className="flex-1 min-w-0">
            {pdfUrl ? (
              <>
                <p className="font-semibold text-green-900">Transform Complete!</p>
                <p className="text-sm text-green-700">Your optimised resume PDF is ready.</p>
              </>
            ) : pdfGenerating ? (
              <>
                <p className="font-semibold text-blue-900">Generating PDF…</p>
                <p className="text-sm text-blue-700">Compiling your LaTeX resume. This takes a few seconds.</p>
              </>
            ) : (
              <>
                <p className="font-semibold text-amber-900">PDF generation failed</p>
                <p className="text-sm text-amber-700 truncate">
                  {pdfError ?? "The LaTeX service is unavailable."}
                </p>
              </>
            )}
          </div>

          <div className="flex gap-2 flex-shrink-0">
            {pdfUrl ? (
              <Button asChild size="lg">
                <a href={pdfUrl} target="_blank" rel="noopener noreferrer" download>
                  <Download className="w-4 h-4" />
                  Download PDF
                </a>
              </Button>
            ) : !pdfGenerating ? (
              <Button
                size="lg"
                variant="outline"
                onClick={() => generatePdf(result.transformId)}
              >
                <RefreshCw className="w-4 h-4" />
                Retry PDF
              </Button>
            ) : null}
          </div>
        </div>

        {/* ── AI-Suggested review panel ── */}
        {suggestedBullets.length > 0 && (
          <Card className={cn(
            "border-2",
            allConfirmed ? "border-green-300 bg-green-50" : "border-amber-300 bg-amber-50"
          )}>
            <CardHeader className="pb-3">
              <CardTitle className="flex items-center gap-2 text-base">
                {allConfirmed ? (
                  <CheckCircle className="w-5 h-5 text-green-600" />
                ) : (
                  <Info className="w-5 h-5 text-amber-600" />
                )}
                {allConfirmed
                  ? "All AI suggestions reviewed ✓"
                  : `Review AI-Suggested Bullets (${pendingCount} remaining)`}
              </CardTitle>
              {!allConfirmed && (
                <p className="text-sm text-amber-700 mt-1">
                  Claude added quantified outcomes to the bullets below — marked{" "}
                  <span className="font-bold text-amber-800">[AI-SUGGESTED]</span>.
                  Edit each one to match your real experience, then confirm. These will
                  appear in your final PDF.
                </p>
              )}
            </CardHeader>
            <CardContent className="space-y-4">
              {suggestedBullets.map((bullet) => {
                const isEditing = editingKey === bullet.key;
                const markerStart = bullet.edited.indexOf("[AI-SUGGESTED]");

                return (
                  <div
                    key={bullet.key}
                    className={cn(
                      "rounded-lg border p-4 bg-white transition-all",
                      bullet.confirmed
                        ? "border-green-200 opacity-70"
                        : "border-amber-200"
                    )}
                  >
                    <div className="flex items-start justify-between gap-3 mb-2">
                      <span className="text-xs font-medium text-slate-500 bg-slate-100 rounded px-2 py-0.5">
                        {bullet.company}
                      </span>
                      {bullet.confirmed && (
                        <Badge variant="success" className="text-xs">Confirmed</Badge>
                      )}
                    </div>

                    {isEditing ? (
                      <div className="space-y-2">
                        <Textarea
                          className="text-sm min-h-[80px] font-mono"
                          value={bullet.edited}
                          onChange={(e) => updateBulletEdit(bullet.key, e.target.value)}
                          autoFocus
                        />
                        <p className="text-xs text-slate-500">
                          Tip: Remove or replace the <code>[AI-SUGGESTED]</code> text with your real numbers.
                        </p>
                        <div className="flex gap-2">
                          <Button size="sm" onClick={() => confirmBullet(bullet.key)}>
                            <Check className="w-3 h-3" /> Confirm
                          </Button>
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => removeSuggestion(bullet.key)}
                          >
                            <X className="w-3 h-3" /> Remove suggestion
                          </Button>
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => setEditingKey(null)}
                          >
                            Cancel
                          </Button>
                        </div>
                      </div>
                    ) : (
                      <div className="space-y-2">
                        <p className="text-sm text-slate-800 leading-relaxed">
                          {markerStart >= 0 ? (
                            <>
                              {bullet.edited.slice(0, markerStart)}
                              <span className="bg-amber-200 text-amber-900 font-semibold rounded px-1">
                                {bullet.edited.slice(markerStart)}
                              </span>
                            </>
                          ) : (
                            bullet.edited
                          )}
                        </p>
                        {!bullet.confirmed && (
                          <Button
                            size="sm"
                            variant="outline"
                            className="border-amber-300 text-amber-800 hover:bg-amber-100"
                            onClick={() => setEditingKey(bullet.key)}
                          >
                            <Pencil className="w-3 h-3" /> Edit & Confirm
                          </Button>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}

              {!allConfirmed && (
                <Button
                  className="w-full"
                  variant="outline"
                  onClick={() =>
                    setSuggestedBullets((prev) =>
                      prev.map((b) => ({ ...b, confirmed: true }))
                    )
                  }
                >
                  <Check className="w-4 h-4" />
                  Accept all as-is
                </Button>
              )}
            </CardContent>
          </Card>
        )}

        {/* ── ATS Score + Skills Gap ── */}
        <div className="grid lg:grid-cols-2 gap-6">
          {result.atsScore && <ATSScoreCard score={result.atsScore} />}

          {result.skillsGap.length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Skills to Highlight</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-sm text-slate-600 mb-3">
                  These skills appear in the JD but weren&apos;t prominent in your resume.
                  Consider adding them if you have relevant experience:
                </p>
                <div className="flex flex-wrap gap-2">
                  {result.skillsGap.map((skill) => (
                    <Badge key={skill} variant="outline" className="text-xs">
                      {skill}
                    </Badge>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}
        </div>

        {/* ── Footer actions ── */}
        <div className="flex gap-3">
          <Button
            variant="outline"
            onClick={() => {
              setStep("upload");
              setResult(null);
              setPdfUrl(null);
              setPdfError(null);
              setResumeFile(null);
              setJdText("");
              setSuggestedBullets([]);
            }}
          >
            New Transform
          </Button>
          {pdfUrl && (
            <Button asChild>
              <a href={pdfUrl} target="_blank" rel="noopener noreferrer" download>
                <Download className="w-4 h-4" />
                Download PDF
              </a>
            </Button>
          )}
        </div>
      </div>
    );
  }

  // ── Upload step ───────────────────────────────────────────────────────────
  return (
    <div className="grid lg:grid-cols-2 gap-6">
      {/* Resume Upload */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-lg">
            <FileText className="w-5 h-5 text-blue-600" />
            1. Upload Resume
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div
            {...getRootProps()}
            className={cn(
              "border-2 border-dashed rounded-lg p-8 text-center cursor-pointer transition-colors",
              isDragActive
                ? "border-blue-500 bg-blue-50"
                : resumeFile
                ? "border-green-400 bg-green-50"
                : "border-slate-200 hover:border-blue-300 hover:bg-slate-50"
            )}
          >
            <input {...getInputProps()} />
            {resumeFile ? (
              <div>
                <CheckCircle className="w-10 h-10 text-green-500 mx-auto mb-2" />
                <p className="font-medium text-slate-900">{resumeFile.name}</p>
                <p className="text-xs text-slate-500 mt-1">
                  {(resumeFile.size / 1024).toFixed(0)} KB · Click to change
                </p>
              </div>
            ) : (
              <div>
                <Upload className="w-10 h-10 text-slate-400 mx-auto mb-2" />
                <p className="font-medium text-slate-700">
                  {isDragActive ? "Drop it here!" : "Drag & drop your resume"}
                </p>
                <p className="text-sm text-slate-500 mt-1">or click to browse</p>
                <p className="text-xs text-slate-400 mt-2">PDF, DOCX, DOC · Max 10MB</p>
              </div>
            )}
          </div>

          {/* Template selector */}
          <div>
            <p className="text-sm font-medium text-slate-700 mb-2">PDF Template</p>
            <div className="grid grid-cols-2 gap-2">
              {(["classic", "compact"] as const).map((t) => (
                <button
                  key={t}
                  onClick={() => setTemplate(t)}
                  className={cn(
                    "p-3 border rounded-lg text-sm font-medium text-left transition-colors capitalize",
                    template === t
                      ? "border-blue-500 bg-blue-50 text-blue-700"
                      : "border-slate-200 hover:border-slate-300"
                  )}
                >
                  {t}
                  <span className="block text-xs font-normal text-slate-500">
                    {t === "classic" ? "Single column, ATS-safe" : "Compact, fits 1 page"}
                  </span>
                </button>
              ))}
            </div>
          </div>

          {error && (
            <p className="text-sm text-red-600 flex items-center gap-1">
              <AlertCircle className="w-4 h-4" /> {error}
            </p>
          )}
        </CardContent>
      </Card>

      {/* JD Input */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-lg">
            <Sparkles className="w-5 h-5 text-blue-600" />
            2. Paste Job Description
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <Textarea
            placeholder="Paste the full job description here. Include requirements, responsibilities, and preferred qualifications for best results..."
            className="min-h-[280px] resize-none"
            value={jdText}
            onChange={(e) => setJdText(e.target.value)}
          />
          <div className="flex items-center justify-between">
            <span className="text-xs text-slate-400">{jdText.length} characters</span>
            <Button
              onClick={handleTransform}
              disabled={!resumeFile || jdText.trim().length < 50}
              size="lg"
            >
              <Sparkles className="w-4 h-4" />
              Align & Generate PDF
            </Button>
          </div>
          {(!resumeFile || jdText.trim().length < 50) && (
            <p className="text-xs text-slate-400">
              {!resumeFile
                ? "Upload a resume to continue"
                : "Paste at least 50 characters of job description"}
            </p>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
