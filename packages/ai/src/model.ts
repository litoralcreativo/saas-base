import { createAnthropic } from "@ai-sdk/anthropic";
import { createOpenAI } from "@ai-sdk/openai";
import { createOpenAICompatible } from "@ai-sdk/openai-compatible";
import type { LanguageModel } from "ai";

export type AiProvider = "openai" | "openai-compatible" | "anthropic";

export function getModel(options?: {
  provider?: AiProvider;
  model?: string;
  apiKey?: string;
  baseURL?: string;
}): LanguageModel {
  const provider = (options?.provider ?? process.env.AI_PROVIDER ?? "openai") as AiProvider;
  const model = options?.model ?? process.env.AI_MODEL ?? "gpt-4o-mini";
  const apiKey = options?.apiKey ?? process.env.AI_API_KEY;
  const baseURL = options?.baseURL ?? process.env.AI_BASE_URL;

  switch (provider) {
    case "anthropic": {
      const anthropic = createAnthropic({ apiKey, baseURL });
      return anthropic(model);
    }
    case "openai": {
      const openai = createOpenAI({ apiKey, baseURL });
      return openai(model);
    }
    case "openai-compatible":
    default: {
      const openaiCompatible = createOpenAICompatible({
        name: "openai-compatible",
        apiKey,
        baseURL: baseURL ?? "https://api.openai.com/v1",
      });
      return openaiCompatible(model);
    }
  }
}
