import { LANGUAGES, type LanguageCode } from "./languages";
import type { PhraseKey } from "./phrases";

/** Languages supported by every service in the voice coaching path. */
export const PARENT_LANGS: LanguageCode[] = LANGUAGES.map(({ code }) => code);
export type ParentLang = LanguageCode;

/** Languages (scripts) of the book page. */
export const BOOK_LANGS: LanguageCode[] = [...PARENT_LANGS];
export type BookLang = LanguageCode;

/** One thing the phone says. `id` marks fixed audio, `sig` proves we wrote the text. */
export type Clip = { text: string; lang: ParentLang; id?: string; sig?: string; /** Recorded ahead of time. */ src?: string };
export type LocalePack = {
  phrases: Record<PhraseKey, Clip>;
  titles: Record<string, string>;
  labels: Record<string, string>;
};

/** What the server needs to judge an answer. Signed, so it can't be swapped. */
export type Grading =
  | { kind: "sample"; sampleId: string; index: number }
  | { kind: "page"; lines: string[]; question: string; expected: string; sig: string };

export type LessonQuestion = {
  ask: Clip;
  /** A clue that does not give the answer away. */
  hint?: Clip;
  reveal: Clip;
  learned: Clip;
  /** 1-based index into Lesson.lines */
  evidenceLine: number;
  grading: Grading;
};

export type Lesson = {
  /** Set on the phone, so a lesson can be found again. */
  id?: string;
  title?: string;
  lines: string[];
  /** The same lines, ready to be read aloud in the book's language. */
  lineClips?: Clip[];
  bookLang: BookLang;
  summary: Clip;
  questions: LessonQuestion[];
  /** More questions, offered once the main ones are done. */
  bonus?: LessonQuestion[];
};

export type Verdict = "correct" | "incorrect" | "unclear";
export type AnswerResult = { verdict: Verdict; transcript: string; probability: number };
export type ReadingResult = { status: "good" | "again" | "unheard"; words: { text: string; read: boolean }[] };
export type TeacherAnswer = { heard: string; status: "answered" | "not-on-page" | "unheard"; answer?: Clip };

export type ErrorKind =
  | "config" | "auth" | "credits" | "busy" | "failed" | "no-text" | "bad-request";
