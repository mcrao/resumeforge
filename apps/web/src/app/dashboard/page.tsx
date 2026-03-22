import { auth, currentUser } from "@clerk/nextjs/server";
import { db, schema } from "@/lib/db";
import { eq, desc } from "drizzle-orm";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { CreditsDisplay } from "@/components/credits-display";
import { Zap, Target, ArrowRight, FileText, TrendingUp } from "lucide-react";
import { getOrCreateDbUser } from "@/lib/auth";
import { formatDate, getScoreBadgeColor } from "@/lib/utils";

export default async function DashboardPage() {
  const { userId } = await auth();
  if (!userId) return null;

  const user = await getOrCreateDbUser();
  const clerkUser = await currentUser();

  // Recent transforms
  const recentTransforms = await db
    .select()
    .from(schema.transforms)
    .where(eq(schema.transforms.userId, userId))
    .orderBy(desc(schema.transforms.createdAt))
    .limit(5);

  // Recent ATS scores
  const recentScores = await db
    .select()
    .from(schema.atsScores)
    .where(eq(schema.atsScores.userId, userId))
    .orderBy(desc(schema.atsScores.createdAt))
    .limit(3);

  const firstName = clerkUser?.firstName ?? "there";

  return (
    <div className="p-8 max-w-6xl mx-auto">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-slate-900">
          Welcome back, {firstName}!
        </h1>
        <p className="text-slate-600 mt-1">Ready to forge your next application?</p>
      </div>

      {/* Credits + Quick Actions */}
      <div className="grid md:grid-cols-3 gap-4 mb-8">
        <div className="md:col-span-1">
          <CreditsDisplay />
        </div>
        <div className="md:col-span-2 flex gap-3">
          <Button asChild className="flex-1">
            <Link href="/transform">
              <Zap className="w-4 h-4" />
              New Transform
            </Link>
          </Button>
          <Button variant="outline" asChild className="flex-1">
            <Link href="/ats-score">
              <Target className="w-4 h-4" />
              Score Resume
            </Link>
          </Button>
        </div>
      </div>

      {/* Stats */}
      <div className="grid sm:grid-cols-3 gap-4 mb-8">
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-blue-100 rounded-lg flex items-center justify-center">
                <Zap className="w-5 h-5 text-blue-600" />
              </div>
              <div>
                <div className="text-2xl font-bold text-slate-900">
                  {user?.transformsRemaining ?? 0}
                </div>
                <div className="text-sm text-slate-500">Transforms Remaining</div>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-green-100 rounded-lg flex items-center justify-center">
                <FileText className="w-5 h-5 text-green-600" />
              </div>
              <div>
                <div className="text-2xl font-bold text-slate-900">
                  {recentTransforms.length}
                </div>
                <div className="text-sm text-slate-500">Transforms Run</div>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-purple-100 rounded-lg flex items-center justify-center">
                <TrendingUp className="w-5 h-5 text-purple-600" />
              </div>
              <div>
                <div className="text-2xl font-bold text-slate-900">
                  {recentScores[0]?.overallScore ?? "—"}
                </div>
                <div className="text-sm text-slate-500">Latest ATS Score</div>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Recent Transforms */}
      <div className="grid lg:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle className="text-lg">Recent Transforms</CardTitle>
              <Button variant="ghost" size="sm" asChild>
                <Link href="/transform">New <ArrowRight className="w-3 h-3" /></Link>
              </Button>
            </div>
            <CardDescription>Your recent resume alignment jobs</CardDescription>
          </CardHeader>
          <CardContent>
            {recentTransforms.length === 0 ? (
              <div className="text-center py-8">
                <Zap className="w-8 h-8 text-slate-300 mx-auto mb-2" />
                <p className="text-sm text-slate-500">No transforms yet.</p>
                <Button size="sm" className="mt-3" asChild>
                  <Link href="/transform">Create your first Transform</Link>
                </Button>
              </div>
            ) : (
              <ul className="space-y-3">
                {recentTransforms.map((t) => (
                  <li
                    key={t.id}
                    className="flex items-center justify-between p-3 bg-slate-50 rounded-lg"
                  >
                    <div>
                      <div className="text-sm font-medium text-slate-900">
                        Transform #{t.id.slice(-6)}
                      </div>
                      <div className="text-xs text-slate-500">
                        {formatDate(t.createdAt)}
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      {t.atsScore && (
                        <Badge className={getScoreBadgeColor(t.atsScore)}>
                          {t.atsScore}
                        </Badge>
                      )}
                      <Badge
                        variant={t.status === "completed" ? "success" : "secondary"}
                      >
                        {t.status}
                      </Badge>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>

        {/* ATS Score History */}
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle className="text-lg">ATS Score History</CardTitle>
              <Button variant="ghost" size="sm" asChild>
                <Link href="/ats-score">Score Now <ArrowRight className="w-3 h-3" /></Link>
              </Button>
            </div>
            <CardDescription>Track your resume quality over time</CardDescription>
          </CardHeader>
          <CardContent>
            {recentScores.length === 0 ? (
              <div className="text-center py-8">
                <Target className="w-8 h-8 text-slate-300 mx-auto mb-2" />
                <p className="text-sm text-slate-500">No scores yet.</p>
                <Button size="sm" variant="outline" className="mt-3" asChild>
                  <Link href="/ats-score">Score your resume free</Link>
                </Button>
              </div>
            ) : (
              <ul className="space-y-3">
                {recentScores.map((s) => (
                  <li
                    key={s.id}
                    className="flex items-center justify-between p-3 bg-slate-50 rounded-lg"
                  >
                    <div>
                      <div className="text-sm font-medium text-slate-900">
                        ATS Score
                      </div>
                      <div className="text-xs text-slate-500">
                        {formatDate(s.createdAt)}
                      </div>
                    </div>
                    <Badge className={getScoreBadgeColor(s.overallScore)}>
                      {s.overallScore}/100
                    </Badge>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Upgrade CTA for free users */}
      {user?.subscriptionTier === "free" && (user?.transformsRemaining ?? 0) <= 1 && (
        <Card className="mt-6 border-blue-200 bg-blue-50">
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="font-semibold text-blue-900">
                  Running low on Transforms!
                </h3>
                <p className="text-sm text-blue-700 mt-1">
                  Get 5 more for $9 or go Pulse for unlimited access.
                </p>
              </div>
              <Button asChild>
                <Link href="/pricing">Upgrade Now</Link>
              </Button>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
