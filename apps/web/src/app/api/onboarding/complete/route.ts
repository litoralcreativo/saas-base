import { NextResponse } from "next/server";
import { headers } from "next/headers";
import { auth, requireUser } from "@saas/auth";
import { prisma } from "@saas/db";
import { createOrganization } from "@saas/organizations";

export const runtime = "nodejs";

function slugify(value: string) {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

export async function POST(request: Request) {
  const session = await requireUser();
  const body = (await request.json()) as {
    name?: string;
    image?: string;
    organizationName?: string;
  };

  const name = body.name?.trim();
  const image = body.image?.trim() || undefined;
  const organizationName = body.organizationName?.trim();

  try {
    if (name) {
      await auth.api.updateUser({
        headers: await headers(),
        body: { name, ...(image ? { image } : {}) },
      });
    }

    if (organizationName) {
      await createOrganization({ name: organizationName, slug: slugify(organizationName) });
    }

    await prisma.user.update({
      where: { id: session.user.id },
      data: { onboardingCompleted: true },
    });

    return NextResponse.json({ ok: true });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Could not complete onboarding.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
