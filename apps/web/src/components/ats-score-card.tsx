"use client";

import { ATSScoreReport } from "@resumeforge/shared";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import { getScoreColor, getScoreBadgeColor } from "@/lib/utils";
import { TrendingUp, CheckCircle, AlertCircle, Info } from "lucide-react";

interface ATSScoreCardProps {
  score: ATSScoreReport;
  compact?: boolean;
}

const DIMENSION_LABELS: Record<string, string> = {
  keywordMatch:    "Keyword Relevance",
  semanticMatch:   "Semantic Alignment",
  experienceMatch: "Experience Fit",
  educationMatch:  "Education Fit",
};

const DIMENSION_WEIGHTS: Record<string, string> = {
  keywordMatch:    "40%",
  semanticMatch:   "30%",
  experienceMatch: "20%",
  educationMatch:  "10%",
};

const DIMENSION_TOOLTIPS: Record<string, string> = {
  keywordMatch:    "JD keyword overlap with synonym expansion",
  semanticMatch:   "Broader contextual alignment with the JD",
  experienceMatch: "Years of experience + role title match",
  educationMatch:  "Degree field relevance + certifications",
};

export function ATSScoreCard({ score, compact = false }: ATSScoreCardProps) {
  const scoreLabel =
    score.overallScore >= 80 ? "Excellent" :
    score.overallScore >= 65 ? "Good" :
    score.overallScore >= 50 ? "Fair" : "Needs Work";

  return (
    <Card>
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <CardTitle className="flex items-center gap-2 text-base">
            <TrendingUp className="w-4 h-4 text-blue-600" />
            ATS Score
          </CardTitle>
          <div className={`text-3xl font-bold ${getScoreColor(score.overallScore)}`}>
            {score.overallScore}
            <span className="text-sm font-normal text-slate-400">/100</span>
          </div>
        </div>
        <Badge className={`w-fit text-xs ${getScoreBadgeColor(score.overallScore)}`}>
          {scoreLabel}
        </Badge>
        {score.experienceGapYears && score.experienceGapYears > 0 && (
          <p className="text-xs text-amber-600 flex items-center gap-1 mt-1">
            <AlertCircle className="w-3 h-3" />
            {Math.ceil(score.experienceGapYears)}yr experience gap vs JD requirement
          </p>
        )}
      </CardHeader>

      <CardContent className="space-y-4">
        {/* Primary breakdown */}
        {score.breakdown && (
          <div className="space-y-2.5">
            {Object.entries(score.breakdown).map(([key, value]) => (
              <div key={key}>
                <div className="flex items-center justify-between mb-1">
                  <div className="flex items-center gap-1">
                    <span className="text-xs font-medium text-slate-700">
                      {DIMENSION_LABELS[key] ?? key}
                    </span>
                    <span className="text-xs font-normal text-slate-400">
                      ({DIMENSION_WEIGHTS[key] ?? ""})
                    </span>
                    {!compact && DIMENSION_TOOLTIPS[key] && (
                      <span
                        title={DIMENSION_TOOLTIPS[key]}
                        className="text-slate-300 cursor-help"
                      >
                        <Info className="w-3 h-3" />
                      </span>
                    )}
                  </div>
                  <span className={`text-xs font-semibold ${getScoreColor(value as number)}`}>
                    {value as number}
                  </span>
                </div>
                <Progress value={value as number} className="h-1.5" />
              </div>
            ))}
          </div>
        )}

        {/* Informational signals */}
        {!compact && (score.quantificationScore !== undefined || score.formattingScore !== undefined) && (
          <div className="border-t pt-3 space-y-2">
            <p className="text-xs text-slate-400 font-medium">Quality Signals</p>
            {score.quantificationScore !== undefined && (
              <div className="flex items-center justify-between text-xs">
                <span className="text-slate-600">Bullet quantification</span>
                <span className={getScoreColor(score.quantificationScore)}>
                  {score.quantificationScore}%
                </span>
              </div>
            )}
            {score.formattingScore !== undefined && (
              <div className="flex items-center justify-between text-xs">
                <span className="text-slate-600">Structural completeness</span>
                <span className={getScoreColor(score.formattingScore)}>
                  {score.formattingScore}%
                </span>
              </div>
            )}
          </div>
        )}

        {/* Top issues */}
        {score.topIssues?.length > 0 && (
          <div className="border-t pt-3">
            <h4 className="text-xs font-semibold text-slate-800 mb-1.5 flex items-center gap-1">
              <AlertCircle className="w-3.5 h-3.5 text-amber-500" /> Top Issues
            </h4>
            <ul className="space-y-1">
              {score.topIssues.slice(0, compact ? 3 : 5).map((issue, i) => (
                <li key={i} className="text-xs text-slate-600 flex items-start gap-1.5">
                  <span className="text-amber-400 mt-0.5 flex-shrink-0">•</span>
                  {issue}
                </li>
              ))}
            </ul>
          </div>
        )}

        {/* Suggestions */}
        {!compact && score.suggestions?.length > 0 && (
          <div className="border-t pt-3">
            <h4 className="text-xs font-semibold text-slate-800 mb-1.5 flex items-center gap-1">
              <CheckCircle className="w-3.5 h-3.5 text-green-500" /> Suggestions
            </h4>
            <ul className="space-y-1">
              {score.suggestions.map((s, i) => (
                <li key={i} className="text-xs text-slate-600 flex items-start gap-1.5">
                  <span className="text-green-400 mt-0.5 flex-shrink-0">✓</span>
                  {s}
                </li>
              ))}
            </ul>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
