import { NextRequest, NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { getStripe, STRIPE_PRICES } from "@/lib/stripe";
import { getOrCreateDbUser } from "@/lib/auth";
import { db, schema } from "@/lib/db";
import { eq } from "drizzle-orm";

export async function POST(request: NextRequest) {
  try {
    const { userId } = await auth();
    if (!userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const user = await getOrCreateDbUser();
    if (!user) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }

    const body = await request.json();
    const { plan } = body;

    const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000";
    const stripe = getStripe();

    // Get or create Stripe customer
    let customerId: string | undefined;
    const [subscription] = await db
      .select()
      .from(schema.subscriptions)
      .where(eq(schema.subscriptions.userId, userId))
      .limit(1);

    customerId = subscription?.stripeCustomerId ?? undefined;

    if (!customerId) {
      const customer = await stripe.customers.create({
        email: user.email,
        name: user.name ?? undefined,
        metadata: { userId },
      });
      customerId = customer.id;
    }

    // Determine price and mode
    let priceId: string;
    let mode: "payment" | "subscription";

    switch (plan) {
      case "transform_5":
        priceId = STRIPE_PRICES.TRANSFORM_PACK_5;
        mode = "payment";
        break;
      case "transform_15":
        priceId = STRIPE_PRICES.TRANSFORM_PACK_15;
        mode = "payment";
        break;
      case "pulse_monthly":
        priceId = STRIPE_PRICES.PULSE_MONTHLY;
        mode = "subscription";
        break;
      case "pulse_annual":
        priceId = STRIPE_PRICES.PULSE_ANNUAL;
        mode = "subscription";
        break;
      default:
        return NextResponse.json({ error: "Invalid plan" }, { status: 400 });
    }

    if (!priceId) {
      return NextResponse.json(
        { error: "Price not configured for this plan" },
        { status: 500 }
      );
    }

    const session = await stripe.checkout.sessions.create({
      customer: customerId,
      mode,
      line_items: [{ price: priceId, quantity: 1 }],
      success_url: `${appUrl}/dashboard?checkout=success&plan=${plan}`,
      cancel_url: `${appUrl}/pricing?checkout=cancelled`,
      metadata: { userId, plan },
    });

    return NextResponse.json({ success: true, data: { url: session.url } });
  } catch (error) {
    console.error("Checkout error:", error);
    return NextResponse.json(
      { error: "Failed to create checkout session" },
      { status: 500 }
    );
  }
}
