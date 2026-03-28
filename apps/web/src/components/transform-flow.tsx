"use client";

import { useState, useCallback } from "react";
import { useDropzone } from "react-dropzone";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Progress } from "@/components/ui/progress";
import {
  Upload,
  FileText,
  Loader2,
  CheckCircle,
  AlertCircle,
  Sparkles,
} from "lucide-react";
import { cn, validateResumeFile, ACCEPTED_RESUME_TYPES } from "@/lib/utils";
import { ATSScoreReport, ResumeSchema } from "@resumeforge/shared";
import { ResumeEditor } from "@/components/resume-editor/editor";

type Step = "upload" | "aligning" | "editor" | "error";

interface AlignmentResult {
  transformId: string;
  alignedResume: ResumeSchema;
  atsScore: ATSScoreReport;
  skillsGap: string[];
}

const STEP_MESSAGES: Record<string, string> = {
  parsing: "Parsing your resume…",
  aligning: "Aligning to job description…",
};

export function TransformFlow() {
  const [step, setStep] = useState<Step>("upload");
  const [resumeFile, setResumeFile] = useState<File | null>(null);
  const [jdText, setJdText] = useState("");
  const [template, setTemplate] = useState<"classic" | "compact">("classic");
  const [progressMessage, setProgressMessage] = useState("");
  const [progress, setProgress] = useState(0);
  const [alignmentResult, setAlignmentResult] = useState<AlignmentResult | null>(null);
  const [error, setError] = useState<string | null>(null);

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

  const handleTransform = async () => {
    if (!resumeFile || !jdText.trim()) return;

    setStep("aligning");
    setError(null);
    setProgress(10);
    setProgressMessage(STEP_MESSAGES.parsing);

    try {
      // Step 1: Parse resume
      const formData = new FormData();
      formData.append("file", resumeFile);
      const parseRes = await fetch("/api/resume/parse", { method: "POST", body: formData });
      const parseData = await parseRes.json();
      if (!parseData.success) throw new Error(parseData.error ?? "Failed to parse resume");

      setProgress(40);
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

      setProgress(100);
      setAlignmentResult({
        transformId: alignData.data.transformId,
        alignedResume: alignData.data.alignedResume,
        atsScore: alignData.data.atsScore,
        skillsGap: alignData.data.skillsGap ?? [],
      });
      setStep("editor");
    } catch (err) {
      const message = err instanceof Error ? err.message : "Something went wrong";
      setError(
        message === "no_transforms"
          ? "You have no Transforms remaining. Please upgrade your plan to continue."
          : message
      );
      setStep("error");
    }
  };

  const handleBack = () => {
    setStep("upload");
    setAlignmentResult(null);
    setResumeFile(null);
    setJdText("");
    setError(null);
  };

  // ── Loading ──────────────────────────────────────────────────────────────
  if (step === "aligning") {
    return (
      <Card className="max-w-xl mx-auto">
        <CardContent className="pt-8 pb-8 text-center">
          <Loader2 className="w-12 h-12 text-blue-600 animate-spin mx-auto mb-4" />
          <h3 className="text-lg font-semibold text-slate-900 mb-2">Forging your resume…</h3>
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
            <Button variant="outline" onClick={handleBack}>Try Again</Button>
            {error?.includes("no Transforms") && (
              <Button asChild><a href="/pricing">Upgrade Plan</a></Button>
            )}
          </div>
        </CardContent>
      </Card>
    );
  }

  // ── Editor ────────────────────────────────────────────────────────────────
  if (step === "editor" && alignmentResult) {
    return (
      <ResumeEditor
        transformId={alignmentResult.transformId}
        initialResume={alignmentResult.alignedResume}
        initialAtsScore={alignmentResult.atsScore}
        skillsGap={alignmentResult.skillsGap}
        jdText={jdText}
        template={template}
        onBack={handleBack}
      />
    );
  }

  // ── Upload ────────────────────────────────────────────────────────────────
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
                    {t === "classic" ? "Standard, ATS-safe" : "Compact, fits 1 page"}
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
            placeholder="Paste the full job description here. Include requirements, responsibilities, and preferred qualifications for best results…"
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
              Align & Open Editor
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
