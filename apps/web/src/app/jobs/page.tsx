import { DashboardNav } from "@/components/dashboard-nav";
import { FreshJobsFinder } from "@/components/fresh-jobs-finder";

export default function JobsPage() {
  return (
    <div className="flex min-h-screen bg-slate-50">
      <DashboardNav />
      <main className="flex-1 overflow-auto p-8">
        <div className="max-w-3xl mx-auto">
          <div className="mb-8">
            <h1 className="text-3xl font-bold text-slate-900">Fresh Jobs Feed</h1>
            <p className="text-slate-600 mt-1">
              Surface jobs posted in the last hour — apply before hundreds of others do.
            </p>
          </div>
          <FreshJobsFinder />
        </div>
      </main>
    </div>
  );
}
