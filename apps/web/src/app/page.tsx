import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  FileText,
  Target,
  Zap,
  Users,
  TrendingUp,
  CheckCircle,
  ArrowRight,
  Star,
} from "lucide-react";

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-gradient-to-b from-slate-50 to-white">
      {/* Nav */}
      <nav className="border-b bg-white/80 backdrop-blur-sm sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex items-center justify-between h-16">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 bg-blue-600 rounded-lg flex items-center justify-center">
              <FileText className="w-5 h-5 text-white" />
            </div>
            <span className="font-bold text-xl text-slate-900">ResumeForge</span>
          </div>
          <div className="hidden md:flex items-center gap-6 text-sm text-slate-600">
            <Link href="/pricing" className="hover:text-slate-900 transition-colors">Pricing</Link>
            <Link href="/dashboard" className="hover:text-slate-900 transition-colors">Dashboard</Link>
          </div>
          <div className="flex items-center gap-3">
            <Button variant="ghost" asChild size="sm">
              <Link href="/sign-in">Sign In</Link>
            </Button>
            <Button asChild size="sm">
              <Link href="/sign-up">Get Started Free</Link>
            </Button>
          </div>
        </div>
      </nav>

      {/* Hero */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-20 pb-16 text-center">
        <Badge variant="secondary" className="mb-4 text-blue-700 bg-blue-50 border-blue-200">
          AI-Powered Resume Intelligence
        </Badge>
        <h1 className="text-5xl md:text-6xl font-extrabold text-slate-900 tracking-tight mb-6">
          Your resume, tailored to{" "}
          <span className="text-blue-600">every job</span>
          <br />in minutes
        </h1>
        <p className="text-xl text-slate-600 max-w-2xl mx-auto mb-8">
          Upload your resume, paste a job description, and get a professionally typeset,
          ATS-optimized PDF that directly mirrors the language and priorities of the job post.
        </p>
        <div className="flex flex-col sm:flex-row gap-4 justify-center">
          <Button size="xl" asChild>
            <Link href="/sign-up">
              Start for Free <ArrowRight className="w-5 h-5" />
            </Link>
          </Button>
          <Button size="xl" variant="outline" asChild>
            <Link href="/ats-score">
              Score My Resume Free
            </Link>
          </Button>
        </div>
        <p className="text-sm text-slate-500 mt-4">
          5 free Resume Transforms · No credit card required
        </p>
      </section>

      {/* Stats */}
      <section className="border-y bg-white py-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-2 md:grid-cols-4 gap-8 text-center">
          {[
            { stat: "59%", label: "of resumes never reach a human recruiter" },
            { stat: "44%", label: "of applicants get zero interviews/month" },
            { stat: "< 8s", label: "to generate a LaTeX-rendered PDF" },
            { stat: "ATS-safe", label: "templates pass all major ATS systems" },
          ].map(({ stat, label }) => (
            <div key={stat}>
              <div className="text-3xl font-bold text-blue-600 mb-1">{stat}</div>
              <div className="text-sm text-slate-600">{label}</div>
            </div>
          ))}
        </div>
      </section>

      {/* Features */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20">
        <div className="text-center mb-12">
          <h2 className="text-4xl font-bold text-slate-900 mb-4">
            Everything you need to land the interview
          </h2>
          <p className="text-lg text-slate-600 max-w-2xl mx-auto">
            ResumeForge is not just a resume builder. It&apos;s a complete job
            application intelligence platform.
          </p>
        </div>
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
          {[
            {
              icon: Target,
              title: "JD Alignment Engine",
              desc: "AI rewrites your bullets to match keywords, seniority level, and priorities of the job description.",
              badge: "Core Feature",
            },
            {
              icon: FileText,
              title: "LaTeX PDF Generation",
              desc: "Professional, print-ready PDFs using 3 ATS-safe templates. Download the .tex source for full customization.",
              badge: "ATS-Safe",
            },
            {
              icon: TrendingUp,
              title: "ATS Score Engine",
              desc: "Get a 0–100 score across 5 dimensions: keyword match, formatting, quantification, completeness, and readability.",
              badge: "Free 1/day",
            },
            {
              icon: Zap,
              title: "Fresh Jobs Feed",
              desc: "Surface jobs posted in the last hour using LinkedIn's recency filter. First-mover advantage guaranteed.",
              badge: "Always Free",
            },
            {
              icon: Users,
              title: "Recruiter Finder",
              desc: "Get 10 talent acquisition contacts at any company with pre-drafted LinkedIn outreach messages.",
              badge: "Pulse Tier",
            },
            {
              icon: CheckCircle,
              title: "AI Transparency",
              desc: "Every AI-suggested quantification is clearly flagged. You confirm or edit before downloading. No fabrication.",
              badge: "Ethics First",
            },
          ].map(({ icon: Icon, title, desc, badge }) => (
            <Card key={title} className="hover:shadow-md transition-shadow">
              <CardHeader>
                <div className="flex items-center justify-between mb-2">
                  <div className="w-10 h-10 bg-blue-100 rounded-lg flex items-center justify-center">
                    <Icon className="w-5 h-5 text-blue-600" />
                  </div>
                  <Badge variant="secondary" className="text-xs">{badge}</Badge>
                </div>
                <CardTitle className="text-lg">{title}</CardTitle>
              </CardHeader>
              <CardContent>
                <CardDescription className="text-sm leading-relaxed">{desc}</CardDescription>
              </CardContent>
            </Card>
          ))}
        </div>
      </section>

      {/* How it works */}
      <section className="bg-slate-50 py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-12">
            <h2 className="text-4xl font-bold text-slate-900 mb-4">
              From upload to offer-ready in 3 steps
            </h2>
          </div>
          <div className="grid md:grid-cols-3 gap-8">
            {[
              {
                step: "01",
                title: "Upload Your Resume",
                desc: "PDF, DOCX, or paste text. Our AI extracts and structures your experience, skills, and education.",
              },
              {
                step: "02",
                title: "Paste the Job Description",
                desc: "Our alignment engine rewrites your bullets to mirror the JD&apos;s keywords, tone, and priorities.",
              },
              {
                step: "03",
                title: "Download Your PDF",
                desc: "A professionally typeset LaTeX PDF — ATS-safe, quantified, and ready to submit.",
              },
            ].map(({ step, title, desc }) => (
              <div key={step} className="text-center">
                <div className="w-16 h-16 bg-blue-600 text-white rounded-2xl flex items-center justify-center text-2xl font-bold mx-auto mb-4">
                  {step}
                </div>
                <h3 className="text-xl font-semibold text-slate-900 mb-2">{title}</h3>
                <p className="text-slate-600">{desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Pricing teaser */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20 text-center">
        <h2 className="text-4xl font-bold text-slate-900 mb-4">
          Pay only for the value you get
        </h2>
        <p className="text-lg text-slate-600 mb-8 max-w-xl mx-auto">
          Our Credit Pulse model means you only spend a Transform when you&apos;re ready to apply.
          Start free, buy when you need more.
        </p>
        <div className="grid sm:grid-cols-3 gap-6 max-w-3xl mx-auto mb-10">
          {[
            { name: "Spark", price: "Free", desc: "5 lifetime Transforms + 1 ATS score/day" },
            { name: "Transform Pack", price: "$9", desc: "5 Transforms, no expiry. Pay as you go." },
            { name: "Pulse", price: "$19/mo", desc: "30 Transforms + unlimited ATS + Recruiter Finder", highlight: true },
          ].map(({ name, price, desc, highlight }) => (
            <Card
              key={name}
              className={highlight ? "border-blue-500 shadow-md ring-1 ring-blue-500" : ""}
            >
              <CardHeader className="pb-2">
                {highlight && (
                  <Badge className="w-fit mb-1 bg-blue-600">Most Popular</Badge>
                )}
                <CardTitle className="text-lg">{name}</CardTitle>
                <div className="text-3xl font-bold text-slate-900">{price}</div>
              </CardHeader>
              <CardContent>
                <p className="text-sm text-slate-600">{desc}</p>
              </CardContent>
            </Card>
          ))}
        </div>
        <Button size="xl" asChild>
          <Link href="/pricing">See All Plans <ArrowRight className="w-5 h-5" /></Link>
        </Button>
      </section>

      {/* Social proof */}
      <section className="bg-blue-600 py-16 text-white text-center">
        <div className="max-w-3xl mx-auto px-4">
          <div className="flex justify-center gap-1 mb-4">
            {[...Array(5)].map((_, i) => (
              <Star key={i} className="w-6 h-6 fill-yellow-400 text-yellow-400" />
            ))}
          </div>
          <blockquote className="text-2xl font-medium mb-4">
            &ldquo;I went from zero callbacks to 3 interviews in my first week using ResumeForge.
            The JD alignment is uncanny — it&apos;s like the recruiter wrote my resume.&rdquo;
          </blockquote>
          <p className="text-blue-200">— Beta user, Software Engineer</p>
        </div>
      </section>

      {/* CTA */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20 text-center">
        <h2 className="text-4xl font-bold text-slate-900 mb-4">
          Ready to forge your next opportunity?
        </h2>
        <p className="text-lg text-slate-600 mb-8">
          Join thousands of job seekers who get more interviews with ResumeForge.
        </p>
        <Button size="xl" asChild>
          <Link href="/sign-up">
            Start Free — 5 Transforms Included <ArrowRight className="w-5 h-5" />
          </Link>
        </Button>
      </section>

      {/* Footer */}
      <footer className="border-t bg-slate-900 text-slate-400 py-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid md:grid-cols-4 gap-8">
            <div>
              <div className="flex items-center gap-2 mb-4">
                <div className="w-7 h-7 bg-blue-600 rounded-lg flex items-center justify-center">
                  <FileText className="w-4 h-4 text-white" />
                </div>
                <span className="font-bold text-white">ResumeForge</span>
              </div>
              <p className="text-sm">AI-powered resume intelligence platform.</p>
            </div>
            <div>
              <h4 className="font-semibold text-white mb-3">Product</h4>
              <ul className="space-y-2 text-sm">
                <li><Link href="/dashboard" className="hover:text-white transition-colors">Dashboard</Link></li>
                <li><Link href="/ats-score" className="hover:text-white transition-colors">ATS Scorer</Link></li>
                <li><Link href="/jobs" className="hover:text-white transition-colors">Fresh Jobs</Link></li>
                <li><Link href="/pricing" className="hover:text-white transition-colors">Pricing</Link></li>
              </ul>
            </div>
            <div>
              <h4 className="font-semibold text-white mb-3">Legal</h4>
              <ul className="space-y-2 text-sm">
                <li><Link href="/privacy" className="hover:text-white transition-colors">Privacy Policy</Link></li>
                <li><Link href="/terms" className="hover:text-white transition-colors">Terms of Service</Link></li>
              </ul>
            </div>
            <div>
              <h4 className="font-semibold text-white mb-3">Company</h4>
              <ul className="space-y-2 text-sm">
                <li><a href="mailto:hello@resumeforge.ai" className="hover:text-white transition-colors">Contact</a></li>
              </ul>
            </div>
          </div>
          <div className="border-t border-slate-800 mt-8 pt-8 text-sm text-center">
            © {new Date().getFullYear()} ResumeForge. All rights reserved. Resumes are never used to train AI models.
          </div>
        </div>
      </footer>
    </div>
  );
}
