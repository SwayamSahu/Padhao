import type { LanguageCode } from "../languages";
import saved from "../generated/translations.json";

export type TextKind = "coaching" | "lesson";
type Memory = Partial<Record<LanguageCode, Partial<Record<TextKind, Record<string, string>>>>>;

/**
 * Translations made ahead of time by `npm run translate`, looked up by their English
 * source. Changing the English therefore asks for a new translation automatically.
 * Tests use a stand-in for Sarvam, so they never see the saved text.
 */
export const memory: Memory = process.env.SARVAM_BASE_URL ? {} : structuredClone(saved) as Memory;

export const recall = (language: LanguageCode, kind: TextKind, english: string): string | undefined =>
  memory[language]?.[kind]?.[english];

export function remember(language: LanguageCode, kind: TextKind, english: string, translated: string) {
  ((memory[language] ??= {})[kind] ??= {})[english] = translated;
}
