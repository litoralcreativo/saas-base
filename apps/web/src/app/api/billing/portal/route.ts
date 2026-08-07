import { NextResponse } from "next/server";
import { requireUser } from "@saas/auth/server";
import { createBillingPortalSession, getUserStripeCustomerId } from "@saas/billing";

export const runtime = "nodejs";

export async function POST() {
  const session = await requireUser();

  const stripeCustomerId = await getUserStripeCustomerId(session.user.id);
  if (!stripeCustomerId) {
    return NextResponse.json(
      { error: "No billing customer found for this account." },
      { status: 404 },
    );
  }

  try {
    const url = await createBillingPortalSession(stripeCustomerId);
    return NextResponse.json({ url });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Could not open billing portal";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
