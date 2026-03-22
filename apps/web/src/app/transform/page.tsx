import { DashboardNav } from "@/components/dashboard-nav";
import { TransformFlow } from "@/components/transform-flow";

export default function TransformPage() {
  return (
    <div className="flex min-h-screen bg-slate-50">
      <DashboardNav />
      <main className="flex-1 overflow-auto p-8">
        <div className="max-w-6xl mx-auto">
          <div className="mb-8">
            <h1 className="text-3xl font-bold text-slate-900">New Transform</h1>
            <p className="text-slate-600 mt-1">
              Upload your resume and paste a job description to generate an optimized PDF.
            </p>
          </div>
          <TransformFlow />
        </div>
      </main>
    </div>
  );
}
