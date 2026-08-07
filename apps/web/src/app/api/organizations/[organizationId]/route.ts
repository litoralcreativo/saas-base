import { NextResponse } from "next/server";
import { requireUser } from "@saas/auth/server";
import {
  deleteOrganization,
  getOrganization,
  listInvitations,
  listMembers,
  updateOrganization,
} from "@saas/organizations";

export const runtime = "nodejs";

type Params = Promise<{ organizationId: string }>;

export async function GET(_request: Request, { params }: { params: Params }) {
  await requireUser();
  const { organizationId } = await params;
  const [organization, members, invitations] = await Promise.all([
    getOrganization(organizationId),
    listMembers(organizationId),
    listInvitations(organizationId),
  ]);
  return NextResponse.json({ organization, members, invitations });
}

export async function PATCH(request: Request, { params }: { params: Params }) {
  await requireUser();
  const { organizationId } = await params;
  const body = (await request.json()) as { name?: string };
  if (!body.name) {
    return NextResponse.json({ error: "Missing name." }, { status: 400 });
  }

  try {
    const organization = await updateOrganization(organizationId, { name: body.name });
    return NextResponse.json({ organization });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Could not update organization.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}

export async function DELETE(_request: Request, { params }: { params: Params }) {
  await requireUser();
  const { organizationId } = await params;
  await deleteOrganization(organizationId);
  return NextResponse.json({ ok: true });
}
