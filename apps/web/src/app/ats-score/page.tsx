import { DashboardNav } from "@/components/dashboard-nav";
import { ATSScorerWidget } from "@/components/ats-scorer-widget";

export default function ATSScorePage() {
  return (
    <div className="flex min-h-screen bg-slate-50">
      <DashboardNav />
      <main className="flex-1 overflow-auto p-8">
        <div className="max-w-3xl mx-auto">
          <div className="mb-8">
            <h1 className="text-3xl font-bold text-slate-900">ATS Scorer</h1>
            <p className="text-slate-600 mt-1">
              Get an instant ATS compatibility score for your resume. Free: 1 score per day.
            </p>
          </div>
          <ATSScorerWidget />
        </div>
      </main>
    </div>
  );
}
