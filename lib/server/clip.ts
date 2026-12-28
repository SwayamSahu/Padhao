import { createHash } from "node:crypto";
import recorded from "../generated/audio.json";
import type { Clip, ParentLang } from "../types";
import { sign, speechParts } from "./sign";

const ready = new Set<string>(process.env.SARVAM_BASE_URL ? [] : recorded as string[]);

/** Named after its words, so changed text can never play an old recording. */
export const audioName = (lang: ParentLang, text: string) =>
  `${lang}-${createHash("sha256").update(text).digest("hex").slice(0, 16)}`;

/** A line we wrote, with its recording when `npm run audio` has made one. */
export function signedClip(lang: ParentLang, text: string): Clip {
  const name = audioName(lang, text);
  return { text, lang, sig: sign(...speechParts(lang, text)), ...(ready.has(name) && { src: `/audio/${name}.mp3` }) };
}
