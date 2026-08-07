import { NextResponse } from "next/server";
import { requireUser } from "@saas/auth/server";
import { createCheckoutSession } from "@saas/billing";
import type { PlanId, PlanInterval } from "@saas/billing";

export const runtime = "nodejs";

export async function POST(request: Request) {
  const session = await requireUser();

  const body = (await request.json()) as { planId?: PlanId; interval?: PlanInterval };
  const planId = body.planId;
  const interval = body.interval;

  if (!planId || !interval) {
    return NextResponse.json({ error: "Missing planId or interval." }, { status: 400 });
  }

  try {
    const url = await createCheckoutSession({
      userId: session.user.id,
      email: session.user.email,
      planId,
      interval,
    });
    return NextResponse.json({ url });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Checkout failed";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
