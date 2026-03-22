"use client";

import { useState } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { CheckCircle, FileText, ArrowLeft, Loader2 } from "lucide-react";
import { useRouter } from "next/navigation";

const plans = [
  {
    id: "free",
    name: "Spark",
    price: "$0",
    period: "forever",
    description: "Perfect for evaluating the platform",
    badge: null,
    features: [
      "5 lifetime Resume Transforms",
      "1 ATS score per day",
      "LinkedIn URL recency filter",
      "Recruiter search URL builder",
      "Classic & Compact PDF templates",
    ],
    cta: "Get Started Free",
    href: "/sign-up",
    highlight: false,
    stripe: null,
  },
  {
    id: "transform_5",
    name: "Transform Pack",
    price: "$9",
    period: "one-time",
    description: "5 Transforms, no expiry. Pay as you go.",
    badge: null,
    features: [
      "5 Resume Transforms (never expire)",
      "1 ATS score per day",
      "LinkedIn URL recency filter",
      "Classic & Compact PDF templates",
    ],
    cta: "Buy 5 Transforms",
    href: null,
    highlight: false,
    stripe: "transform_5",
  },
  {
    id: "transform_15",
    name: "Transform Pack",
    price: "$19",
    period: "one-time",
    description: "15 Transforms, no expiry. Best value pack.",
    badge: "Best Value",
    features: [
      "15 Resume Transforms (never expire)",
      "1 ATS score per day",
      "LinkedIn URL recency filter",
      "Classic & Compact PDF templates",
    ],
    cta: "Buy 15 Transforms",
    href: null,
    highlight: false,
    stripe: "transform_15",
  },
  {
    id: "pulse_monthly",
    name: "Pulse Monthly",
    price: "$19",
    period: "per month",
    description: "For active job seekers applying 5–20 roles/week",
    badge: "Most Popular",
    features: [
      "30 Transforms per month",
      "Unlimited ATS scoring",
      "Full JD comparison in ATS score",
      "Recruiter Finder (10 leads/day)",
      ".tex source download",
      "All 3 PDF templates",
      "Priority support",
    ],
    cta: "Start Pulse Monthly",
    href: null,
    highlight: true,
    stripe: "pulse_monthly",
  },
  {
    id: "pulse_annual",
    name: "Pulse Annual",
    price: "$149",
    period: "per year",
    description: "Serious job hunters — save 35% vs monthly",
    badge: "Save 35%",
    features: [
      "Everything in Pulse Monthly",
      "30 Transforms/month (360/year)",
      "Resume version history",
      "Interview prep module",
      "Priority queue processing",
    ],
    cta: "Start Pulse Annual",
    href: null,
    highlight: false,
    stripe: "pulse_annual",
  },
];

export default function PricingPage() {
  const [loadingPlan, setLoadingPlan] = useState<string | null>(null);
  const router = useRouter();

  const handleCheckout = async (plan: string) => {
    setLoadingPlan(plan);
    try {
      const res = await fetch("/api/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ plan }),
      });
      const data = await res.json();
      if (res.status === 401) {
        router.push(`/sign-in?redirect_url=/pricing`);
        return;
      }
      if (data.success && data.data.url) {
        window.location.href = data.data.url;
      }
    } finally {
      setLoadingPlan(null);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50">
      <nav className="border-b bg-white px-6 py-4">
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2">
            <div className="w-7 h-7 bg-blue-600 rounded-lg flex items-center justify-center">
              <FileText className="w-4 h-4 text-white" />
            </div>
            <span className="font-bold text-lg text-slate-900">ResumeForge</span>
          </Link>
          <Button variant="ghost" size="sm" asChild>
            <Link href="/dashboard">
              <ArrowLeft className="w-4 h-4" />
              Dashboard
            </Link>
          </Button>
        </div>
      </nav>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="text-center mb-12">
          <h1 className="text-4xl font-bold text-slate-900 mb-4">
            Credit Pulse Pricing
          </h1>
          <p className="text-lg text-slate-600 max-w-2xl mx-auto">
            Pay for what you use. Each Transform = one complete JD-aligned resume generation.
            ATS scoring is always free (1/day) or unlimited with Pulse.
          </p>
        </div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-4">
          {plans.map((plan) => (
            <Card
              key={plan.id}
              className={
                plan.highlight
                  ? "border-blue-500 ring-1 ring-blue-500 shadow-lg"
                  : ""
              }
            >
              <CardHeader className="pb-3">
                {plan.badge && (
                  <Badge
                    className={`w-fit mb-1 ${
                      plan.highlight ? "bg-blue-600" : ""
                    }`}
                  >
                    {plan.badge}
                  </Badge>
                )}
                <CardTitle className="text-lg">{plan.name}</CardTitle>
                <div className="flex items-baseline gap-1">
                  <span className="text-3xl font-bold text-slate-900">
                    {plan.price}
                  </span>
                  <span className="text-sm text-slate-500">{plan.period}</span>
                </div>
                <CardDescription className="text-xs">{plan.description}</CardDescription>
              </CardHeader>
              <CardContent className="pb-4">
                <ul className="space-y-2">
                  {plan.features.map((f) => (
                    <li key={f} className="flex items-start gap-2 text-sm">
                      <CheckCircle className="w-4 h-4 text-green-500 flex-shrink-0 mt-0.5" />
                      <span className="text-slate-700">{f}</span>
                    </li>
                  ))}
                </ul>
              </CardContent>
              <CardFooter>
                {plan.href ? (
                  <Button
                    className="w-full"
                    variant={plan.highlight ? "default" : "outline"}
                    asChild
                  >
                    <Link href={plan.href}>{plan.cta}</Link>
                  </Button>
                ) : (
                  <Button
                    className="w-full"
                    variant={plan.highlight ? "default" : "outline"}
                    disabled={loadingPlan === plan.stripe}
                    onClick={() => plan.stripe && handleCheckout(plan.stripe)}
                  >
                    {loadingPlan === plan.stripe ? (
                      <><Loader2 className="w-4 h-4 animate-spin" />Processing...</>
                    ) : (
                      plan.cta
                    )}
                  </Button>
                )}
              </CardFooter>
            </Card>
          ))}
        </div>

        {/* Job Landed guarantee */}
        <div className="mt-12 text-center">
          <div className="inline-block bg-green-50 border border-green-200 rounded-xl px-8 py-6 max-w-xl">
            <h3 className="text-lg font-semibold text-green-900 mb-2">
              The Job Landed Guarantee
            </h3>
            <p className="text-sm text-green-700">
              Land a job within 90 days of using ResumeForge? Tell us and we&apos;ll give you
              a free month of Pulse. We win when you win.
            </p>
          </div>
        </div>

        {/* FAQ */}
        <div className="mt-16 max-w-2xl mx-auto">
          <h2 className="text-2xl font-bold text-slate-900 mb-6 text-center">FAQ</h2>
          <div className="space-y-4">
            {[
              {
                q: "What is a Transform?",
                a: "1 Transform = 1 complete run of the pipeline: resume ingestion + JD alignment + LaTeX PDF generation. Re-running the same resume against the same JD within 24 hours uses the cached result (no extra Transform consumed).",
              },
              {
                q: "Do Transform credits expire?",
                a: "Pay-as-you-go Transform packs never expire. Monthly Pulse Transforms reset each billing cycle.",
              },
              {
                q: "Is my resume data private?",
                a: "Yes. Your resume is never used to train AI models, never sold, and never shared. You can delete all your data at any time from your account settings.",
              },
              {
                q: "What file formats do you support?",
                a: "PDF, DOCX, DOC, and TXT. Max file size 10MB.",
              },
              {
                q: "Can I cancel my Pulse subscription?",
                a: "Yes, cancel any time. You keep access until the end of the billing period.",
              },
            ].map(({ q, a }) => (
              <div
                key={q}
                className="border rounded-lg p-4 bg-white"
              >
                <h4 className="font-semibold text-slate-900 mb-1">{q}</h4>
                <p className="text-sm text-slate-600">{a}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
