import { NextRequest, NextResponse } from "next/server";
import { FreshJobsResult, JobFreshness } from "@resumeforge/shared";

const FRESHNESS_PARAMS: Record<JobFreshness, string> = {
  "1hr": "r3600",
  "2hr": "r7200",
  "24hr": "r86400",
};

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const title = searchParams.get("title");
  const location = searchParams.get("location");
  const freshness = (searchParams.get("freshness") ?? "24hr") as JobFreshness;

  if (!title) {
    return NextResponse.json(
      { error: "title parameter is required" },
      { status: 400 }
    );
  }

  const tprParam = FRESHNESS_PARAMS[freshness] ?? "r86400";

  // Build LinkedIn search URL with recency filter
  const params = new URLSearchParams({
    keywords: title,
    f_TPR: tprParam,
    sortBy: "DD", // Date — newest first
  });

  if (location) {
    params.set("location", location);
  }

  const linkedinUrl = `https://www.linkedin.com/jobs/search/?${params.toString()}`;

  const result: FreshJobsResult = {
    linkedinUrl,
    searchTitle: title,
    location: location ?? undefined,
    freshness,
  };

  return NextResponse.json({ success: true, data: result });
}
