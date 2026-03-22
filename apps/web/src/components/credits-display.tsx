"use client";

import { useEffect, useState } from "react";
import { Zap } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { UserCredits } from "@resumeforge/shared";

export function CreditsDisplay() {
  const [credits, setCredits] = useState<UserCredits | null>(null);

  useEffect(() => {
    fetch("/api/user/credits")
      .then((r) => r.json())
      .then((d) => d.success && setCredits(d.data))
      .catch(() => null);
  }, []);

  if (!credits) return null;

  const tierLabels: Record<string, string> = {
    free: "Spark",
    pulse_monthly: "Pulse Monthly",
    pulse_annual: "Pulse Annual",
    pay_per_use: "Pay-as-you-go",
  };

  return (
    <div className="flex items-center gap-3 p-4 bg-slate-50 rounded-lg border">
      <div className="flex items-center gap-2">
        <Zap className="w-4 h-4 text-blue-600" />
        <span className="text-sm font-medium text-slate-900">
          {credits.transformsRemaining} Transform{credits.transformsRemaining !== 1 ? "s" : ""} left
        </span>
      </div>
      <Badge variant="secondary" className="text-xs">
        {tierLabels[credits.subscriptionTier] ?? credits.subscriptionTier}
      </Badge>
    </div>
  );
}
