import { NextResponse } from "next/server";
import { requireUser } from "@saas/auth/server";
import { consumeUsage, LimitExceededError } from "@saas/billing";

export const runtime = "nodejs";

export async function POST(request: Request) {
  const session = await requireUser();
  const body = (await request.json()) as { key?: string; amount?: number };
  const key = body.key;
  const amount = body.amount ?? 1;

  if (!key || typeof key !== "string") {
    return NextResponse.json({ error: "Missing or invalid usage key." }, { status: 400 });
  }

  try {
    const usage = await consumeUsage(session.user.id, key, amount);
    return NextResponse.json({ usage });
  } catch (error) {
    if (error instanceof LimitExceededError) {
      return NextResponse.json({ error: "limit_exceeded", usage: error.usage }, { status: 402 });
    }
    const message = error instanceof Error ? error.message : "Consume failed";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
