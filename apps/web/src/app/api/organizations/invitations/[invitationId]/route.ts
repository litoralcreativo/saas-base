import { NextResponse } from "next/server";
import { requireUser } from "@saas/auth/server";
import {
  acceptInvitation,
  cancelInvitation,
  notifyMember,
  rejectInvitation,
} from "@saas/organizations";

export const runtime = "nodejs";

type Params = Promise<{ invitationId: string }>;

export async function DELETE(_request: Request, { params }: { params: Params }) {
  await requireUser();
  const { invitationId } = await params;
  await cancelInvitation(invitationId);
  return NextResponse.json({ ok: true });
}

export async function POST(request: Request, { params }: { params: Params }) {
  const session = await requireUser();
  const { invitationId } = await params;
  const body = (await request.json()) as { action?: "accept" | "reject" };

  if (body.action === "reject") {
    await rejectInvitation(invitationId);
    return NextResponse.json({ ok: true });
  }

  try {
    const result = await acceptInvitation(invitationId);
    const invitation = result.invitation;
    if (invitation?.inviterId && invitation.inviterId !== session.user.id) {
      await notifyMember(invitation.inviterId, {
        title: `${session.user.name ?? "Someone"} accepted your invitation`,
        body: `They joined your organization.`,
        href: `/dashboard/teams/${invitation.organizationId}`,
      });
    }
    return NextResponse.json({ ok: true });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Could not accept invitation.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
