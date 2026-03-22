"use client";

import { useState, useCallback } from "react";
import { useDropzone } from "react-dropzone";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { ATSScoreCard } from "@/components/ats-score-card";
import { Upload, Loader2, Target, AlertCircle, CheckCircle } from "lucide-react";
import { cn, validateResumeFile, ACCEPTED_RESUME_TYPES } from "@/lib/utils";
import { ATSScoreReport } from "@resumeforge/shared";

export function ATSScorerWidget() {
  const [resumeText, setResumeText] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [loading, setLoading] = useState(false);
  const [scoreReport, setScoreReport] = useState<ATSScoreReport | null>(null);
  const [error, setError] = useState<string | null>(null);

  const onDrop = useCallback((acceptedFiles: File[]) => {
    const f = acceptedFiles[0];
    if (!f) return;
    const err = validateResumeFile(f);
    if (err) { setError(err); return; }
    setFile(f);
    setError(null);
  }, []);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: ACCEPTED_RESUME_TYPES,
    maxFiles: 1,
  });

  const handleScore = async () => {
    if (!file && !resumeText.trim()) return;
    setLoading(true);
    setError(null);
    setScoreReport(null);

    try {
      let resumeJson: unknown = null;

      if (file) {
        // Parse first
        const formData = new FormData();
        formData.append("file", file);
        const parseRes = await fetch("/api/resume/parse", {
          method: "POST",
          body: formData,
        });
        const parseData = await parseRes.json();
        if (!parseData.success) throw new Error(parseData.error);
        resumeJson = parseData.data.resume;
      }

      const scoreRes = await fetch("/api/ats", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(resumeJson ? { resumeJson } : { resumeJson: resumeText }),
      });

      const scoreData = await scoreRes.json();

      if (!scoreData.success) {
        if (scoreRes.status === 429) {
          throw new Error("You've used your free ATS score for today. Come back tomorrow, or upgrade to Pulse for unlimited scoring.");
        }
        throw new Error(scoreData.error ?? "Scoring failed");
      }

      setScoreReport(scoreData.data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Target className="w-5 h-5 text-blue-600" />
            Upload or Paste Your Resume
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {/* File drop */}
          <div
            {...getRootProps()}
            className={cn(
              "border-2 border-dashed rounded-lg p-6 text-center cursor-pointer transition-colors",
              isDragActive
                ? "border-blue-500 bg-blue-50"
                : file
                ? "border-green-400 bg-green-50"
                : "border-slate-200 hover:border-blue-300"
            )}
          >
            <input {...getInputProps()} />
            {file ? (
              <div>
                <CheckCircle className="w-8 h-8 text-green-500 mx-auto mb-1" />
                <p className="text-sm font-medium">{file.name}</p>
                <p className="text-xs text-slate-400">Click to replace</p>
              </div>
            ) : (
              <div>
                <Upload className="w-8 h-8 text-slate-400 mx-auto mb-1" />
                <p className="text-sm font-medium text-slate-700">
                  {isDragActive ? "Drop here" : "Drop resume or click to browse"}
                </p>
                <p className="text-xs text-slate-400">PDF, DOCX, DOC</p>
              </div>
            )}
          </div>

          <div className="text-center text-xs text-slate-400">— or paste text below —</div>

          <Textarea
            placeholder="Paste your resume text here..."
            value={resumeText}
            onChange={(e) => setResumeText(e.target.value)}
            className="min-h-[140px] resize-none"
            disabled={!!file}
          />

          {error && (
            <div className="flex items-start gap-2 p-3 bg-red-50 border border-red-200 rounded-lg">
              <AlertCircle className="w-4 h-4 text-red-500 mt-0.5 flex-shrink-0" />
              <p className="text-sm text-red-700">{error}</p>
            </div>
          )}

          <div className="flex items-center justify-between">
            <p className="text-xs text-slate-400">
              Free tier: 1 score per day. No job description comparison.
            </p>
            <Button
              onClick={handleScore}
              disabled={(!file && !resumeText.trim()) || loading}
            >
              {loading ? (
                <><Loader2 className="w-4 h-4 animate-spin" />Scoring...</>
              ) : (
                <><Target className="w-4 h-4" />Score Resume</>
              )}
            </Button>
          </div>
        </CardContent>
      </Card>

      {scoreReport && (
        <div>
          <ATSScoreCard score={scoreReport} />
          <div className="mt-4 p-4 bg-blue-50 border border-blue-200 rounded-lg">
            <p className="text-sm text-blue-800">
              <strong>Want a higher score?</strong> Use a Transform to align your resume to a
              specific job description — this usually boosts scores by 20–30 points.
            </p>
            <Button size="sm" className="mt-2" asChild>
              <a href="/transform">Run a Transform →</a>
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
