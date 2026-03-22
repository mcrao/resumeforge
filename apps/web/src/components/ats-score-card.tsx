"use client";

import { ATSScoreReport } from "@resumeforge/shared";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import { getScoreColor, getScoreBadgeColor } from "@/lib/utils";
import { TrendingUp, CheckCircle, AlertCircle } from "lucide-react";

interface ATSScoreCardProps {
  score: ATSScoreReport;
  compact?: boolean;
}

const DIMENSION_LABELS: Record<string, string> = {
  keywordMatch: "Keyword Match",
  formatting: "Formatting",
  quantification: "Quantification",
  completeness: "Completeness",
  readability: "Readability",
};

const DIMENSION_WEIGHTS: Record<string, string> = {
  keywordMatch: "30%",
  formatting: "20%",
  quantification: "20%",
  completeness: "15%",
  readability: "15%",
};

export function ATSScoreCard({ score, compact = false }: ATSScoreCardProps) {
  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle className="flex items-center gap-2 text-lg">
            <TrendingUp className="w-5 h-5 text-blue-600" />
            ATS Score
          </CardTitle>
          <div className={`text-3xl font-bold ${getScoreColor(score.overallScore)}`}>
            {score.overallScore}
            <span className="text-base font-normal text-slate-400">/100</span>
          </div>
        </div>
        <Badge className={`w-fit ${getScoreBadgeColor(score.overallScore)}`}>
          {score.overallScore >= 80
            ? "Excellent"
            : score.overallScore >= 60
            ? "Good"
            : "Needs Work"}
        </Badge>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Dimension breakdown */}
        {!compact && score.breakdown && (
          <div className="space-y-3">
            {Object.entries(score.breakdown).map(([key, value]) => (
              <div key={key}>
                <div className="flex items-center justify-between mb-1">
                  <span className="text-sm font-medium text-slate-700">
                    {DIMENSION_LABELS[key] ?? key}
                    <span className="text-xs font-normal text-slate-400 ml-1">
                      ({DIMENSION_WEIGHTS[key]})
                    </span>
                  </span>
                  <span className={`text-sm font-semibold ${getScoreColor(value as number)}`}>
                    {value as number}
                  </span>
                </div>
                <Progress value={value as number} className="h-1.5" />
              </div>
            ))}
          </div>
        )}

        {/* Top Issues */}
        {score.topIssues && score.topIssues.length > 0 && (
          <div>
            <h4 className="text-sm font-semibold text-slate-900 mb-2 flex items-center gap-1">
              <AlertCircle className="w-4 h-4 text-amber-500" />
              Top Issues
            </h4>
            <ul className="space-y-1">
              {score.topIssues.slice(0, compact ? 3 : 5).map((issue, i) => (
                <li key={i} className="text-sm text-slate-600 flex items-start gap-2">
                  <span className="text-amber-500 mt-0.5">•</span>
                  {issue}
                </li>
              ))}
            </ul>
          </div>
        )}

        {/* Suggestions */}
        {!compact && score.suggestions && score.suggestions.length > 0 && (
          <div>
            <h4 className="text-sm font-semibold text-slate-900 mb-2 flex items-center gap-1">
              <CheckCircle className="w-4 h-4 text-green-500" />
              Suggestions
            </h4>
            <ul className="space-y-1">
              {score.suggestions.map((s, i) => (
                <li key={i} className="text-sm text-slate-600 flex items-start gap-2">
                  <span className="text-green-500 mt-0.5">✓</span>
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
