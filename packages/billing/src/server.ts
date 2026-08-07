import { prisma } from "@saas/db";
import { getStripe } from "./stripe";
import { getPlan, type PlanId, type PlanInterval } from "./plans";

const APP_URL = process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000";

export async function getOrCreateCustomer(
  userId: string,
  email: string,
): Promise<{ id: string; stripeCustomerId: string }> {
  const existing = await prisma.customer.findUnique({ where: { userId } });
  if (existing?.stripeCustomerId) {
    return { id: existing.id, stripeCustomerId: existing.stripeCustomerId };
  }

  const stripe = getStripe();
  const customer = await stripe.customers.create({ email, metadata: { userId } });

  const saved = await prisma.customer.upsert({
    where: { userId },
    create: {
      id: crypto.randomUUID(),
      userId,
      stripeCustomerId: customer.id,
    },
    update: { stripeCustomerId: customer.id },
  });

  return { id: saved.id, stripeCustomerId: customer.id };
}

export async function createCheckoutSession(options: {
  userId: string;
  email: string;
  planId: PlanId;
  interval: PlanInterval;
}): Promise<string> {
  const plan = getPlan(options.planId);
  const priceId = plan.stripePriceId[options.interval];

  if (!priceId) {
    throw new Error(
      `Plan "${plan.id}" has no Stripe price for the "${options.interval}" interval.`,
    );
  }

  const { stripeCustomerId } = await getOrCreateCustomer(options.userId, options.email);

  const stripe = getStripe();
  const session = await stripe.checkout.sessions.create({
    mode: "subscription",
    customer: stripeCustomerId,
    line_items: [{ price: priceId, quantity: 1 }],
    allow_promotion_codes: true,
    billing_address_collection: "auto",
    success_url: `${APP_URL}/dashboard/billing?checkout=success`,
    cancel_url: `${APP_URL}/pricing?checkout=cancelled`,
    client_reference_id: options.userId,
    metadata: { planId: options.planId, interval: options.interval },
    subscription_data: { metadata: { planId: options.planId, interval: options.interval } },
  });

  if (!session.url) {
    throw new Error("Stripe checkout session returned no URL.");
  }

  return session.url;
}

export async function createBillingPortalSession(stripeCustomerId: string): Promise<string> {
  const stripe = getStripe();
  const session = await stripe.billingPortal.sessions.create({
    customer: stripeCustomerId,
    return_url: `${APP_URL}/dashboard/billing`,
  });

  return session.url;
}

export async function getUserStripeCustomerId(userId: string): Promise<string | null> {
  const customer = await prisma.customer.findUnique({ where: { userId } });
  return customer?.stripeCustomerId ?? null;
}
