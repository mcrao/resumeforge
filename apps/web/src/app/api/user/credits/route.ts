import { NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { db, schema } from "@/lib/db";
import { eq } from "drizzle-orm";
import { getOrCreateDbUser } from "@/lib/auth";

export async function GET() {
  try {
    const { userId } = await auth();
    if (!userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const user = await getOrCreateDbUser();
    if (!user) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }

    // Check if ATS reset needed
    const now = new Date();
    const resetAt = user.atsScoresResetAt ?? new Date(0);
    const sameDay =
      resetAt.getFullYear() === now.getFullYear() &&
      resetAt.getMonth() === now.getMonth() &&
      resetAt.getDate() === now.getDate();

    const atsUsedToday = sameDay ? (user.atsScoresUsedToday ?? 0) : 0;
    const canAtsScore =
      user.subscriptionTier !== "free" || atsUsedToday < 1;

    // Get subscription info
    const [subscription] = await db
      .select()
      .from(schema.subscriptions)
      .where(eq(schema.subscriptions.userId, userId))
      .limit(1);

    return NextResponse.json({
      success: true,
      data: {
        transformsRemaining: user.transformsRemaining,
        subscriptionTier: user.subscriptionTier,
        atsScoresUsedToday: atsUsedToday,
        canAtsScore,
        subscription: subscription
          ? {
              tier: subscription.tier,
              status: subscription.status,
              currentPeriodEnd: subscription.currentPeriodEnd,
              cancelAtPeriodEnd: subscription.cancelAtPeriodEnd,
            }
          : null,
      },
    });
  } catch (error) {
    console.error("Credits fetch error:", error);
    return NextResponse.json(
      { error: "Failed to fetch credits" },
      { status: 500 }
    );
  }
}
