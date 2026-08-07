import { requireUser } from "@saas/auth/server";
import { streamChat } from "@saas/ai/server";
import type { UIMessage } from "ai";

export const runtime = "nodejs";
export const maxDuration = 30;

export async function POST(request: Request) {
  await requireUser();

  const { messages } = (await request.json()) as { messages: UIMessage[] };
  if (!Array.isArray(messages) || messages.length === 0) {
    return Response.json({ error: "Messages are required." }, { status: 400 });
  }

  return streamChat({
    instructions: "You are a helpful assistant for users of this SaaS app.",
    messages,
  });
}
