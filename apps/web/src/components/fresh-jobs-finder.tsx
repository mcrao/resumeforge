"use client";

import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Zap, ExternalLink, Info, Clock } from "lucide-react";
import { JobFreshness } from "@resumeforge/shared";

const FRESHNESS_LABELS: Record<JobFreshness, string> = {
  "1hr": "Last 1 Hour",
  "2hr": "Last 2 Hours",
  "24hr": "Last 24 Hours",
};

export function FreshJobsFinder() {
  const [title, setTitle] = useState("");
  const [location, setLocation] = useState("");
  const [freshness, setFreshness] = useState<JobFreshness>("1hr");
  const [linkedinUrl, setLinkedinUrl] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleSearch = async () => {
    if (!title.trim()) return;
    setLoading(true);
    try {
      const params = new URLSearchParams({ title, freshness });
      if (location.trim()) params.set("location", location);
      const res = await fetch(`/api/jobs?${params}`);
      const data = await res.json();
      if (data.success) {
        setLinkedinUrl(data.data.linkedinUrl);
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Zap className="w-5 h-5 text-blue-600" />
            Find Fresh Jobs
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid sm:grid-cols-2 gap-3">
            <div>
              <label className="text-sm font-medium text-slate-700 mb-1 block">
                Job Title / Keywords
              </label>
              <Input
                placeholder="e.g. Software Engineer, Product Manager"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && handleSearch()}
              />
            </div>
            <div>
              <label className="text-sm font-medium text-slate-700 mb-1 block">
                Location (optional)
              </label>
              <Input
                placeholder="e.g. San Francisco, Remote"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
              />
            </div>
          </div>

          {/* Freshness selector */}
          <div>
            <label className="text-sm font-medium text-slate-700 mb-2 block">
              Posted Within
            </label>
            <div className="flex gap-2">
              {(["1hr", "2hr", "24hr"] as JobFreshness[]).map((f) => (
                <button
                  key={f}
                  onClick={() => setFreshness(f)}
                  className={`px-4 py-2 rounded-md text-sm font-medium border transition-colors ${
                    freshness === f
                      ? "bg-blue-600 text-white border-blue-600"
                      : "bg-white text-slate-600 border-slate-200 hover:border-blue-300"
                  }`}
                >
                  <Clock className="w-3 h-3 inline mr-1" />
                  {FRESHNESS_LABELS[f]}
                </button>
              ))}
            </div>
          </div>

          <Button
            onClick={handleSearch}
            disabled={!title.trim() || loading}
            className="w-full"
          >
            <Zap className="w-4 h-4" />
            {loading ? "Building URL..." : "Find Fresh Jobs"}
          </Button>
        </CardContent>
      </Card>

      {/* Result */}
      {linkedinUrl && (
        <Card className="border-green-200 bg-green-50">
          <CardContent className="pt-6">
            <div className="flex items-start gap-3">
              <div className="w-8 h-8 bg-green-100 rounded-full flex items-center justify-center flex-shrink-0">
                <Zap className="w-4 h-4 text-green-600" />
              </div>
              <div className="flex-1">
                <h3 className="font-semibold text-green-900 mb-1">
                  Fresh jobs search ready!
                </h3>
                <p className="text-sm text-green-700 mb-3">
                  Showing <strong>{title}</strong> jobs posted in the{" "}
                  <strong>{FRESHNESS_LABELS[freshness].toLowerCase()}</strong>
                  {location ? ` near ${location}` : ""}.
                </p>
                <div className="flex items-center gap-3 flex-wrap">
                  <Button asChild>
                    <a
                      href={linkedinUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      <ExternalLink className="w-4 h-4" />
                      Open in LinkedIn
                    </a>
                  </Button>
                  <Badge variant="success">
                    Filtered to {FRESHNESS_LABELS[freshness]}
                  </Badge>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* How it works */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base flex items-center gap-2">
            <Info className="w-4 h-4 text-blue-600" />
            How This Works
          </CardTitle>
        </CardHeader>
        <CardContent>
          <ul className="space-y-2 text-sm text-slate-600">
            <li className="flex items-start gap-2">
              <span className="text-blue-600 font-bold">1.</span>
              We build a LinkedIn search URL using LinkedIn&apos;s time-posted filter
              (<code className="bg-slate-100 px-1 rounded text-xs">f_TPR=r3600</code> for 1 hour).
            </li>
            <li className="flex items-start gap-2">
              <span className="text-blue-600 font-bold">2.</span>
              Click &ldquo;Open in LinkedIn&rdquo; — you&apos;ll see only jobs posted in your chosen timeframe.
            </li>
            <li className="flex items-start gap-2">
              <span className="text-blue-600 font-bold">3.</span>
              Apply immediately — you&apos;re competing with far fewer applicants on fresh listings.
            </li>
            <li className="flex items-start gap-2">
              <span className="text-blue-600 font-bold">4.</span>
              Found a role you like? Copy the job description and run a Transform to
              create a perfectly aligned resume.
            </li>
          </ul>
        </CardContent>
      </Card>
    </div>
  );
}
