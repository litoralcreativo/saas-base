import { NextResponse } from "next/server";
import { headers } from "next/headers";
import { auth, requireUser } from "@saas/auth";

export const runtime = "nodejs";

export async function POST(request: Request) {
  await requireUser();
  const body = (await request.json()) as {
    currentPassword?: string;
    newPassword?: string;
  };

  const currentPassword = body.currentPassword;
  const newPassword = body.newPassword;

  if (!currentPassword || !newPassword) {
    return NextResponse.json({ error: "Current and new password are required." }, { status: 400 });
  }

  if (newPassword.length < 8) {
    return NextResponse.json({ error: "Password must be at least 8 characters." }, { status: 400 });
  }

  try {
    await auth.api.changePassword({
      headers: await headers(),
      body: { currentPassword, newPassword, revokeOtherSessions: true },
    });

    return NextResponse.json({ ok: true });
  } catch (error) {
    const message =
      error instanceof Error && error.message ? error.message : "Could not change password.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
