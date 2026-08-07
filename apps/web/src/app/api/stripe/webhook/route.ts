import { handleWebhook } from "@saas/billing/webhooks";

export const runtime = "nodejs";

export async function POST(request: Request) {
  return handleWebhook(request);
}
