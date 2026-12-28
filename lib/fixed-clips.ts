import { phrase, phraseKeys } from "./phrases";
import { SAMPLES, sampleLesson } from "./samples";
import { PARENT_LANGS, type Clip, type Lesson } from "./types";

export const lessonClips = (l: Lesson): Clip[] =>
  [l.summary, ...l.questions.flatMap((q) => [q.ask, q.reveal, q.learned])];

/** Every line whose words never change, so its audio can be made once and shipped. */
export const fixedClips = (): Clip[] =>
  PARENT_LANGS.flatMap((lang) => [
    ...phraseKeys.map((k) => phrase(lang, k)),
    ...SAMPLES.flatMap((s) => lessonClips(sampleLesson(s, lang))),
  ]);
