import { auth, currentUser } from "@clerk/nextjs/server";
import { db, schema } from "@/lib/db";
import { eq } from "drizzle-orm";

// Get or create user in our DB from Clerk auth
export async function getOrCreateDbUser() {
  const { userId } = await auth();
  if (!userId) return null;

  const clerkUser = await currentUser();
  if (!clerkUser) return null;

  const email = clerkUser.emailAddresses[0]?.emailAddress ?? "";

  // Check if user exists
  const existing = await db
    .select()
    .from(schema.users)
    .where(eq(schema.users.id, userId))
    .limit(1);

  if (existing.length > 0) return existing[0];

  // Create new user with 5 free transforms
  const [newUser] = await db
    .insert(schema.users)
    .values({
      id: userId,
      email,
      name: `${clerkUser.firstName ?? ""} ${clerkUser.lastName ?? ""}`.trim() || null,
      subscriptionTier: "free",
      transformsRemaining: 5,
      atsScoresUsedToday: 0,
      atsScoresResetAt: new Date(),
    })
    .onConflictDoUpdate({
      target: schema.users.id,
      set: { email, updatedAt: new Date() },
    })
    .returning();

  return newUser;
}

// Check if user can use ATS score (free: 1/day)
export async function canUseAtsScore(userId: string): Promise<boolean> {
  const [user] = await db
    .select()
    .from(schema.users)
    .where(eq(schema.users.id, userId))
    .limit(1);

  if (!user) return false;
  if (user.subscriptionTier !== "free") return true;

  // Check if reset needed (new day)
  const now = new Date();
  const resetAt = user.atsScoresResetAt ?? new Date(0);
  const sameDay =
    resetAt.getFullYear() === now.getFullYear() &&
    resetAt.getMonth() === now.getMonth() &&
    resetAt.getDate() === now.getDate();

  if (!sameDay) {
    // Reset counter
    await db
      .update(schema.users)
      .set({ atsScoresUsedToday: 0, atsScoresResetAt: now })
      .where(eq(schema.users.id, userId));
    return true;
  }

  return (user.atsScoresUsedToday ?? 0) < 1;
}

// Check if user has transforms remaining
export async function hasTransformsRemaining(userId: string): Promise<boolean> {
  const [user] = await db
    .select()
    .from(schema.users)
    .where(eq(schema.users.id, userId))
    .limit(1);

  return (user?.transformsRemaining ?? 0) > 0;
}

// Consume 1 transform credit
export async function consumeTransform(userId: string): Promise<boolean> {
  const [user] = await db
    .select()
    .from(schema.users)
    .where(eq(schema.users.id, userId))
    .limit(1);

  if (!user || user.transformsRemaining <= 0) return false;

  await db
    .update(schema.users)
    .set({ transformsRemaining: user.transformsRemaining - 1 })
    .where(eq(schema.users.id, userId));

  return true;
}
