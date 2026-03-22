import Stripe from "stripe";

let _stripe: Stripe | null = null;

export function getStripe(): Stripe {
  if (!_stripe) {
    const secretKey = process.env.STRIPE_SECRET_KEY;
    if (!secretKey) throw new Error("STRIPE_SECRET_KEY is required");
    _stripe = new Stripe(secretKey, { apiVersion: "2025-02-24.acacia" });
  }
  return _stripe;
}

// Product / price IDs from env
export const STRIPE_PRICES = {
  TRANSFORM_PACK_5: process.env.STRIPE_PRICE_TRANSFORM_5 ?? "",
  TRANSFORM_PACK_15: process.env.STRIPE_PRICE_TRANSFORM_15 ?? "",
  PULSE_MONTHLY: process.env.STRIPE_PRICE_PULSE_MONTHLY ?? "",
  PULSE_ANNUAL: process.env.STRIPE_PRICE_PULSE_ANNUAL ?? "",
} as const;

// Credits granted per product
export const PACK_CREDITS: Record<string, number> = {
  [process.env.STRIPE_PRICE_TRANSFORM_5 ?? "transform_5"]: 5,
  [process.env.STRIPE_PRICE_TRANSFORM_15 ?? "transform_15"]: 15,
};

export const SUBSCRIPTION_MONTHLY_CREDITS = 30;
export const SUBSCRIPTION_ANNUAL_CREDITS = 30; // Same per month
