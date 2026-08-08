import { NextResponse } from "next/server";
import { requireUser } from "@saas/auth/server";
import { getUsageForKeys, getUserPlan } from "@saas/billing";

export const runtime = "nodejs";

export async function GET(request: Request) {
  const session = await requireUser();
  const url = new URL(request.url);
  const keysParam = url.searchParams.get("keys");
  const keys = keysParam
    ? keysParam
        .split(",")
        .map((key) => key.trim())
        .filter(Boolean)
    : Object.keys((await getUserPlan(session.user.id)).limits);

  const usage = await getUsageForKeys(session.user.id, keys);
  return NextResponse.json({ usage });
}
