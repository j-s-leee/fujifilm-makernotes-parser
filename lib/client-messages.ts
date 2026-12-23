import type { AbstractIntlMessages } from "next-intl";

/** Namespaces only server components read; no need to send them to browsers. */
const SERVER_ONLY = new Set([
  "metadata",
  "extract",
  "search",
  "changelog",
  "guide",
  "recipeBrowse",
]);

export function toClientMessages(
  messages: AbstractIntlMessages,
): AbstractIntlMessages {
  return Object.fromEntries(
    Object.entries(messages).filter(([namespace]) => !SERVER_ONLY.has(namespace)),
  );
}
