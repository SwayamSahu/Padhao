import type { ParentLang } from "../types";
import { sarvam } from "./http";

/** Formal translation for the child's reading material, preserving meaning over conversational style. */
export async function translateLessonText(text: string, target: ParentLang): Promise<string> {
  if (target === "en-IN") return text;
  const res = await sarvam<{ translated_text: string }>("Sarvam Translate", "/translate", {
    json: {
      input: text,
      source_language_code: "en-IN",
      target_language_code: target,
      model: "sarvam-translate:v1",
    },
  });
  return res.translated_text.trim();
}
