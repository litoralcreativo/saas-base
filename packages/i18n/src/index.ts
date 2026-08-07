import { routing } from "./routing";
import type { Locale } from "./routing";

export type Messages = {
  [key: string]: unknown;
};

export async function loadMessages(locale: Locale): Promise<Messages> {
  return (await import(`./messages/${locale}.json`)).default as Messages;
}

export { routing };
export * from "./navigation";
