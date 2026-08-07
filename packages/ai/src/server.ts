import {
  convertToModelMessages,
  createUIMessageStreamResponse,
  streamText,
  toUIMessageStream,
  type UIMessage,
} from "ai";
import { getModel } from "./model";

export async function streamChat(options: {
  messages: UIMessage[];
  instructions?: string;
  model?: Parameters<typeof getModel>[0];
}) {
  const model = getModel(options.model);
  const result = streamText({
    model,
    instructions: options.instructions,
    messages: await convertToModelMessages(options.messages),
  });

  return createUIMessageStreamResponse({
    stream: toUIMessageStream({ stream: result.stream }),
  });
}
