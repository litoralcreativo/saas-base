import { NextResponse } from "next/server";
import { requireUser } from "@saas/auth/server";
import { addCredits, getUsage } from "@saas/billing";

export const runtime = "nodejs";

export async function POST(request: Request) {
  const session = await requireUser();
  const body = (await request.json()) as { key?: string; amount?: number };
  const key = body.key;
  const amount = body.amount;

  if (!key || typeof key !== "string" || !Number.isInteger(amount) || (amount ?? 0) <= 0) {
    return NextResponse.json(
      { error: "A positive integer amount and a valid key are required." },
      { status: 400 },
    );
  }

  try {
    await addCredits(session.user.id, key, amount!);
    const usage = await getUsage(session.user.id, key);
    return NextResponse.json({ usage });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Top-up failed";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
