import { NextResponse } from "next/server";
import { requireUser } from "@saas/auth/server";
import { notifyMember, removeMember, updateMemberRole, type OrgRole } from "@saas/organizations";

export const runtime = "nodejs";

type Params = Promise<{ organizationId: string; memberId: string }>;

export async function PATCH(request: Request, { params }: { params: Params }) {
  await requireUser();
  const { organizationId, memberId } = await params;
  const body = (await request.json()) as { role?: string };

  if (!body.role) {
    return NextResponse.json({ error: "Missing role." }, { status: 400 });
  }

  try {
    const member = await updateMemberRole(organizationId, memberId, body.role as OrgRole);
    await notifyMember(member.userId, {
      title: `Your role changed`,
      body: `You are now a ${body.role} in this organization.`,
      href: `/dashboard/teams/${organizationId}`,
    });
    return NextResponse.json({ member });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Could not update member role.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}

export async function DELETE(_request: Request, { params }: { params: Params }) {
  await requireUser();
  const { organizationId, memberId } = await params;

  try {
    const member = await removeMember(organizationId, memberId);
    await notifyMember(member.member?.userId ?? memberId, {
      title: `You were removed from a team`,
      body: "Your access to this organization has been revoked.",
      href: "/dashboard/teams",
    });
    return NextResponse.json({ ok: true });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Could not remove member.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
