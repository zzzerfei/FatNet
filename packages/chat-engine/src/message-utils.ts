import type { FormattedMessage } from "./types";

export function formatMessage(
  content: string,
  role: "system" | "user" | "assistant" | "tool",
): FormattedMessage {
  return { role, content };
}

export function buildConversationTitle(firstMessage: string): string {
  const maxLength = 30;
  const cleaned = firstMessage.replace(/\s+/g, " ").trim();
  if (cleaned.length <= maxLength) {
    return cleaned;
  }
  return cleaned.slice(0, maxLength) + "...";
}