import Stripe from "stripe";

let _stripe: Stripe | null = null;

export function getStripe(): Stripe {
  if (_stripe) return _stripe;
  const secretKey = process.env.STRIPE_SECRET_KEY;
  if (!secretKey) {
    throw new Error(
      "STRIPE_SECRET_KEY is not set. Configure it in your environment to use billing.",
    );
  }
  _stripe = new Stripe(secretKey, {
    apiVersion: "2025-08-27.basil",
    typescript: true,
  });
  return _stripe;
}
