import { z } from "zod";
import { fixedClips } from "../fixed-clips";
import { findSample } from "../samples";
import { PARENT_LANGS, type Clip } from "../types";
import { gradingParts, speechParts, verify } from "./sign";

const gradingSchema = z.discriminatedUnion("kind", [
  z.object({ kind: z.literal("sample"), sampleId: z.string(), index: z.number().int().min(0) }),
  z.object({
    kind: z.literal("page"), lines: z.array(z.string()).max(60),
    question: z.string(), expected: z.string(), sig: z.string().length(43),
  }),
]);

function parse(raw: unknown): unknown {
  try { return JSON.parse(String(raw)); } catch { return null; }
}

/** The page, question and answer behind a request, or null if we did not write them. */
export function resolveGrading(raw: unknown) {
  const { data: g } = gradingSchema.safeParse(parse(raw));
  if (!g) return null;
  if (g.kind === "page") return verify(g.sig, ...gradingParts(g)) ? g : null;
  const sample = findSample(g.sampleId);
  const answer = sample?.answers[g.index];
  return sample && answer ? { lines: sample.lines, ...answer } : null;
}

const fixed = new Map(fixedClips().map((c) => [c.id, c]));

/** True only for lines this app wrote, so nobody can spend our credits on their own text. */
export function isOurClip(clip: Clip | null): clip is Clip {
  if (!clip || typeof clip.text !== "string" || clip.text.length > 2500 || !PARENT_LANGS.includes(clip.lang)) return false;
  const known = clip.id !== undefined ? fixed.get(clip.id) : undefined;
  return (known?.text === clip.text && known.lang === clip.lang)
    || (typeof clip.sig === "string" && verify(clip.sig, ...speechParts(clip.lang, clip.text)));
}

export const parseClip = (raw: unknown): Clip | null => {
  const clip = parse(raw) as Clip | null;
  return isOurClip(clip) ? clip : null;
};

const MAX_AUDIO_BYTES = 4 * 1024 * 1024;
export const audioTooBig = (audio: Blob) => audio.size > MAX_AUDIO_BYTES;
/** Too small to hold a word, so not worth a paid call. */
export const audioIsEmpty = (audio: Blob) => audio.size < 1000;
