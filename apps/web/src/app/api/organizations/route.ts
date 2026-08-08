import { NextResponse } from "next/server";
import { requireUser } from "@saas/auth/server";
import { createOrganization, listOrganizations, listUserInvitations } from "@saas/organizations";

export const runtime = "nodejs";

export async function GET() {
  const session = await requireUser();
  try {
    const [organizations, invitations] = await Promise.all([
      listOrganizations(),
      listUserInvitations(),
    ]);
    return NextResponse.json({
      organizations,
      invitations,
      activeOrganizationId: session.session.activeOrganizationId ?? null,
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Could not list organizations.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function POST(request: Request) {
  await requireUser();
  const body = (await request.json()) as { name?: string; slug?: string };
  if (!body.name || !body.slug) {
    return NextResponse.json({ error: "Missing name or slug." }, { status: 400 });
  }

  try {
    const organization = await createOrganization({ name: body.name, slug: body.slug });
    return NextResponse.json({ organization }, { status: 201 });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Could not create organization.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
