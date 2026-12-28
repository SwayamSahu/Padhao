import type { ParentLang } from "../types";
import { sarvam } from "./http";

/** Mayura puts a line into the parent's everyday spoken language. */
export async function translate(text: string, target: ParentLang): Promise<string> {
  if (target === "en-IN") return text;
  const res = await sarvam<{ translated_text: string }>("Mayura", "/translate", {
    json: {
      input: text.slice(0, 1000),
      source_language_code: "en-IN",
      target_language_code: target,
      model: "mayura:v1",
      mode: "modern-colloquial",
    },
  });
  return res.translated_text.trim();
}
