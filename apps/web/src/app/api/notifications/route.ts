import { NextResponse } from "next/server";
import { requireUser } from "@saas/auth/server";
import { getNotifications } from "@saas/notifications";

export const runtime = "nodejs";

export async function GET(request: Request) {
  const session = await requireUser();
  const url = new URL(request.url);
  const limit = Number.parseInt(url.searchParams.get("limit") ?? "50", 10);

  const notifications = await getNotifications(session.user.id, limit);
  return NextResponse.json({ notifications });
}
