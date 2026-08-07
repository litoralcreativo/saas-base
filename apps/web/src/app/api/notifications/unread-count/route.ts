import { NextResponse } from "next/server";
import { requireUser } from "@saas/auth/server";
import { getUnreadCount } from "@saas/notifications";

export const runtime = "nodejs";

export async function GET() {
  const session = await requireUser();
  const count = await getUnreadCount(session.user.id);
  return NextResponse.json({ count });
}
