import { NextResponse } from "next/server";
import { requireUser } from "@saas/auth/server";
import { getUserByEmail, inviteMember, notifyMember, type OrgRole } from "@saas/organizations";

export const runtime = "nodejs";

type Params = Promise<{ organizationId: string }>;

export async function POST(request: Request, { params }: { params: Params }) {
  const session = await requireUser();
  const { organizationId } = await params;
  const body = (await request.json()) as { email?: string; role?: string };

  if (!body.email || !body.role) {
    return NextResponse.json({ error: "Missing email or role." }, { status: 400 });
  }

  try {
    const invitation = await inviteMember(organizationId, body.email, body.role as OrgRole);
    const invited = await getUserByEmail(body.email);
    if (invited && invited.id !== session.user.id) {
      await notifyMember(invited.id, {
        title: `You've been invited to a new team`,
        body: "Accept or decline the invitation from your dashboard.",
        href: "/dashboard/teams",
      });
    }
    return NextResponse.json({ invitation });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Could not invite member.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
