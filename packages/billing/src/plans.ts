import { prisma } from "@saas/db";

export type PlanId = "free" | "pro" | "business";
export type PlanInterval = "monthly" | "yearly";

export interface Plan {
  id: PlanId;
  name: string;
  description: string;
  /** Price in cents (USD) for display. `null` = not purchasable. */
  amount: Record<PlanInterval, number | null>;
  stripePriceId: Record<PlanInterval, string | null>;
  features: string[];
  limits: Record<string, number>;
}

export const plans: Plan[] = [
  {
    id: "free",
    name: "Free",
    description: "Start building today",
    amount: { monthly: 0, yearly: 0 },
    stripePriceId: { monthly: null, yearly: null },
    features: ["1 project", "Community support"],
    limits: { projects: 1, aiCredits: 0, seats: 1 },
  },
  {
    id: "pro",
    name: "Pro",
    description: "For individuals and small teams",
    amount: { monthly: 1900, yearly: 18200 },
    stripePriceId: {
      monthly: process.env.STRIPE_PRICE_PRO_MONTHLY ?? null,
      yearly: process.env.STRIPE_PRICE_PRO_YEARLY ?? null,
    },
    features: ["Up to 5 projects", "100 AI credits / month", "API access", "Email support"],
    limits: { projects: 5, aiCredits: 100, seats: 3 },
  },
  {
    id: "business",
    name: "Business",
    description: "For growing teams",
    amount: { monthly: 4900, yearly: 47000 },
    stripePriceId: {
      monthly: process.env.STRIPE_PRICE_BUSINESS_MONTHLY ?? null,
      yearly: process.env.STRIPE_PRICE_BUSINESS_YEARLY ?? null,
    },
    features: [
      "Unlimited projects",
      "Unlimited AI",
      "API access",
      "Teams & collaboration",
      "Priority support",
    ],
    limits: { projects: -1, aiCredits: -1, seats: 20 },
  },
];

export function getPlan(planId: string | null | undefined): Plan {
  return plans.find((plan) => plan.id === planId) ?? plans[0]!;
}

export function getPlanByStripePrice(priceId: string | null | undefined): Plan | null {
  if (!priceId) return null;
  for (const plan of plans) {
    if (plan.stripePriceId.monthly === priceId || plan.stripePriceId.yearly === priceId) {
      return plan;
    }
  }
  return null;
}

export async function getUserPlan(userId: string): Promise<Plan> {
  const subscription = await prisma.subscription.findFirst({
    where: {
      userId,
      status: { in: ["active", "trialing"] },
    },
    orderBy: { createdAt: "desc" },
  });
  return getPlan(subscription?.plan);
}

export async function getUserLimits(userId: string): Promise<Record<string, number>> {
  const plan = await getUserPlan(userId);
  return plan.limits;
}

export async function getUserBilling(userId: string) {
  const subscription = await prisma.subscription.findFirst({
    where: { userId },
    orderBy: { createdAt: "desc" },
  });
  return {
    plan: getPlan(subscription?.plan),
    subscription,
  };
}
