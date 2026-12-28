import { createHmac, timingSafeEqual } from "node:crypto";
import { apiKey } from "../sarvam/http";

/**
 * Lessons live in the browser, not a database. Signing them means the public
 * site can't be used to speak or judge arbitrary text on our Sarvam credits.
 */
export const sign = (...parts: string[]): string =>
  createHmac("sha256", `padhao:${apiKey()}`).update(JSON.stringify(parts)).digest("base64url");

export function verify(sig: string, ...parts: string[]): boolean {
  const a = Buffer.from(sig);
  const b = Buffer.from(sign(...parts));
  return a.length === b.length && timingSafeEqual(a, b);
}

export const speechParts = (lang: string, text: string) => ["speak", lang, text];
export const gradingParts = (g: { lines: string[]; question: string; expected: string }) =>
  ["grade", g.question, g.expected, ...g.lines];
