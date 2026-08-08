import { NextResponse } from "next/server";
import { headers } from "next/headers";
import { auth, requireUser } from "@saas/auth";

export const runtime = "nodejs";

export async function POST(request: Request) {
  await requireUser();
  const body = (await request.json()) as { name?: string; image?: string };

  const name = body.name?.trim();
  const image = body.image?.trim() || undefined;

  if (!name) {
    return NextResponse.json({ error: "Name is required." }, { status: 400 });
  }

  try {
    await auth.api.updateUser({
      headers: await headers(),
      body: { name, ...(image ? { image } : {}) },
    });

    return NextResponse.json({ ok: true });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Could not update profile.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
