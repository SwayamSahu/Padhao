/** Languages the parent can be coached in. To add one, see README. */
export const PARENT_LANGS = ["hi-IN", "kn-IN", "en-IN"] as const;
export type ParentLang = (typeof PARENT_LANGS)[number];

/** Languages (scripts) of the book page. */
export const BOOK_LANGS = ["en-IN", "hi-IN", "kn-IN"] as const;
export type BookLang = (typeof BOOK_LANGS)[number];

/** One thing the phone says. `id` marks fixed audio, `sig` proves we wrote the text. */
export type Clip = { text: string; lang: ParentLang; id?: string; sig?: string };

/** What the server needs to judge an answer. Signed, so it can't be swapped. */
export type Grading =
  | { kind: "sample"; sampleId: string; index: number }
  | { kind: "page"; lines: string[]; question: string; expected: string; sig: string };

export type LessonQuestion = {
  ask: Clip;
  reveal: Clip;
  learned: Clip;
  /** 1-based index into Lesson.lines */
  evidenceLine: number;
  grading: Grading;
};

export type Lesson = {
  lines: string[];
  bookLang: BookLang;
  summary: Clip;
  questions: LessonQuestion[];
};

export type Verdict = "correct" | "incorrect" | "unclear";
export type AnswerResult = { verdict: Verdict; transcript: string; probability: number };

export type ErrorKind =
  | "config" | "auth" | "credits" | "busy" | "failed" | "no-text" | "bad-request";
