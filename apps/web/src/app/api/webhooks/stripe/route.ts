import { NextRequest, NextResponse } from "next/server";
import { getStripe, PACK_CREDITS, SUBSCRIPTION_MONTHLY_CREDITS } from "@/lib/stripe";
import { db, schema } from "@/lib/db";
import { eq, sql } from "drizzle-orm";
import { generateId } from "@/lib/utils";
import Stripe from "stripe";

export async function POST(request: NextRequest) {
  const body = await request.text();
  const signature = request.headers.get("stripe-signature");

  if (!signature) {
    return NextResponse.json({ error: "No signature" }, { status: 400 });
  }

  const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET;
  if (!webhookSecret) {
    return NextResponse.json(
      { error: "Webhook secret not configured" },
      { status: 500 }
    );
  }

  let event: Stripe.Event;
  try {
    const stripe = getStripe();
    event = stripe.webhooks.constructEvent(body, signature, webhookSecret);
  } catch {
    return NextResponse.json({ error: "Invalid signature" }, { status: 400 });
  }

  try {
    switch (event.type) {
      case "checkout.session.completed": {
        const session = event.data.object as Stripe.Checkout.Session;
        const userId = session.metadata?.userId;
        const plan = session.metadata?.plan;

        if (!userId || !plan) break;

        if (session.mode === "payment") {
          // One-time transform pack purchase
          const credits = PACK_CREDITS[plan] ?? 0;
          if (credits > 0) {
            // Add credits to user
            await db
              .update(schema.users)
              .set({
                transformsRemaining: sql`${schema.users.transformsRemaining} + ${credits}`,
              })
              .where(eq(schema.users.id, userId));

            // Record pack purchase
            await db.insert(schema.transformPacks).values({
              id: generateId(),
              userId,
              stripePaymentId: session.payment_intent as string,
              creditsPurchased: credits,
              creditsUsed: 0,
            });
          }
        } else if (session.mode === "subscription") {
          // Subscription started — grant monthly transforms
          const tier =
            plan === "pulse_annual" ? "pulse_annual" : "pulse_monthly";

          await db
            .update(schema.users)
            .set({
              subscriptionTier: tier,
              transformsRemaining: sql`${schema.users.transformsRemaining} + ${SUBSCRIPTION_MONTHLY_CREDITS}`,
            })
            .where(eq(schema.users.id, userId));
        }
        break;
      }

      case "customer.subscription.updated":
      case "customer.subscription.deleted": {
        const sub = event.data.object as Stripe.Subscription;
        const customerId =
          typeof sub.customer === "string" ? sub.customer : sub.customer?.id;

        // Find user by customer ID
        const [dbSub] = await db
          .select()
          .from(schema.subscriptions)
          .where(eq(schema.subscriptions.stripeCustomerId, customerId ?? ""))
          .limit(1);

        if (!dbSub) break;

        const status = sub.status;
        const isActive = status === "active" || status === "trialing";

        await db
          .update(schema.subscriptions)
          .set({
            status,
            currentPeriodEnd: new Date(sub.current_period_end * 1000),
            cancelAtPeriodEnd: sub.cancel_at_period_end,
            updatedAt: new Date(),
          })
          .where(eq(schema.subscriptions.stripeSubscriptionId, sub.id));

        if (!isActive) {
          // Downgrade to free on cancellation
          await db
            .update(schema.users)
            .set({ subscriptionTier: "free" })
            .where(eq(schema.users.id, dbSub.userId));
        }
        break;
      }

      case "invoice.payment_succeeded": {
        // Monthly renewal — top up transforms
        const invoice = event.data.object as Stripe.Invoice;
        if (invoice.billing_reason !== "subscription_cycle") break;

        const customerId =
          typeof invoice.customer === "string"
            ? invoice.customer
            : invoice.customer?.id;

        const [dbSub] = await db
          .select()
          .from(schema.subscriptions)
          .where(eq(schema.subscriptions.stripeCustomerId, customerId ?? ""))
          .limit(1);

        if (!dbSub) break;

        await db
          .update(schema.users)
          .set({
            transformsRemaining: SUBSCRIPTION_MONTHLY_CREDITS, // Reset to 30
          })
          .where(eq(schema.users.id, dbSub.userId));
        break;
      }
    }

    return NextResponse.json({ received: true });
  } catch (error) {
    console.error("Webhook processing error:", error);
    return NextResponse.json(
      { error: "Webhook processing failed" },
      { status: 500 }
    );
  }
}
