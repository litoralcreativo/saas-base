import { NextResponse } from "next/server";
import { requireUser } from "@saas/auth/server";
import { markNotificationsRead } from "@saas/notifications";

export const runtime = "nodejs";

export async function POST(request: Request) {
  const session = await requireUser();
  const body = (await request.json()) as { ids?: string[] };

  await markNotificationsRead(session.user.id, body.ids);
  return NextResponse.json({ ok: true });
}
