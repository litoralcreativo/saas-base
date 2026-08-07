import { NextResponse } from "next/server";
import { requireUser } from "@saas/auth/server";
import { updateNotificationPreference } from "@saas/notifications";
import { NOTIFICATION_TYPES, type NotificationType } from "@saas/notifications";

export const runtime = "nodejs";

export async function POST(request: Request) {
  const session = await requireUser();
  const body = (await request.json()) as {
    type?: string;
    inApp?: boolean;
    email?: boolean;
  };

  if (!body.type || !NOTIFICATION_TYPES.includes(body.type as NotificationType)) {
    return NextResponse.json({ error: "Invalid notification type." }, { status: 400 });
  }

  if (body.inApp === undefined && body.email === undefined) {
    return NextResponse.json({ error: "Nothing to update." }, { status: 400 });
  }

  await updateNotificationPreference(session.user.id, body.type as NotificationType, {
    inApp: body.inApp,
    email: body.email,
  });

  return NextResponse.json({ ok: true });
}
