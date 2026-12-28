import { LANGUAGES } from "./languages";
import { languageNameClip } from "./names";
import { phrase, phraseKeys, type BaseLang } from "./phrases";
import { SAMPLES, sampleLesson } from "./samples";
import type { Clip, Lesson } from "./types";

const BASE_LANGS: BaseLang[] = ["hi-IN", "kn-IN", "en-IN"];

export const lessonClips = (l: Lesson): Clip[] =>
  [l.summary, ...l.questions.flatMap((q) => [q.ask, ...(q.hint ? [q.hint] : []), q.reveal, q.learned])];

/** Every line whose words never change, so its audio can be made once and shipped. */
export const fixedClips = (): Clip[] => [
  ...LANGUAGES.map((l) => languageNameClip(l.code)),
  ...SAMPLES.flatMap((s) => sampleLesson(s, "en-IN").lineClips ?? []),
  ...BASE_LANGS.flatMap((lang) => [
    ...phraseKeys.map((k) => phrase(lang, k)),
    ...SAMPLES.flatMap((s) => lessonClips(sampleLesson(s, lang))),
  ]),
];
