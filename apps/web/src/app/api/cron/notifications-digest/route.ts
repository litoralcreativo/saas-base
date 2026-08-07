import { NextResponse } from "next/server";
import { sendDigestsForAll } from "@saas/notifications";

export const runtime = "nodejs";

export async function GET(request: Request) {
  const secret = request.headers.get("x-cron-secret");
  if (secret !== process.env.CRON_SECRET) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const sent = await sendDigestsForAll();
  return NextResponse.json({ sent });
}
