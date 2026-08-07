import { NextResponse } from "next/server";
import { requireUser } from "@saas/auth/server";
import { setActiveOrganization } from "@saas/organizations";

export const runtime = "nodejs";

type Params = Promise<{ organizationId: string }>;

export async function POST(_request: Request, { params }: { params: Params }) {
  await requireUser();
  const { organizationId } = await params;
  await setActiveOrganization(organizationId);
  return NextResponse.json({ ok: true });
}
