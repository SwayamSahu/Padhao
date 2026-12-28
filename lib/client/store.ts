import type { Session } from "../session";
import type { BookLang, Lesson, LessonQuestion, ParentLang } from "../types";

/**
 * What this phone remembers. Lesson text and results only: never a recording, a photo,
 * a transcript or a child's name. Items carry an id and a time so they could sync later.
 */
export type Saved = {
  v: 1;
  lang?: ParentLang;
  bookLang?: BookLang;
  /** The lesson that was open last, to continue after a refresh or a phone call. */
  active?: { lang: ParentLang; lesson: Lesson; session: Session; at: number };
  /** Photographed pages, newest first. */
  pages: { id: string; lang: ParentLang; lesson: Lesson; at: number }[];
  /** Lessons with questions the child has not understood yet, newest first. */
  practice: { id: string; lang: ParentLang; lesson: Lesson; at: number }[];
  /** Days (YYYY-MM-DD, local time) on which a lesson was finished. */
  days: string[];
};

const KEY = "padhao";
const MAX_PAGES = 6;
const MAX_PRACTICE = 4;
export const emptySaved: Saved = { v: 1, pages: [], practice: [], days: [] };

export function loadSaved(): Saved {
  try {
    const found = JSON.parse(localStorage.getItem(KEY) ?? "null") as Saved | null;
    if (found?.v === 1 && Array.isArray(found.pages) && Array.isArray(found.practice) && Array.isArray(found.days)) return found;
  } catch { /* Private browsing or damaged data: start fresh. */ }
  return emptySaved;
}

/** Storage can be full or blocked. The lesson must carry on regardless. */
export function writeSaved(saved: Saved) {
  try { localStorage.setItem(KEY, JSON.stringify(saved)); } catch { /* Not remembered this time. */ }
}

export const dayKey = (date: Date) =>
  `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;

/** The last seven days, oldest first, and whether a lesson was finished on each. */
export function lastWeek(days: string[], today = new Date()): boolean[] {
  return Array.from({ length: 7 }, (_, i) =>
    days.includes(dayKey(new Date(today.getFullYear(), today.getMonth(), today.getDate() - 6 + i))));
}

export function withPage(saved: Saved, lang: ParentLang, lesson: Lesson): Saved {
  const page = { id: lesson.id!, lang, lesson, at: Date.now() };
  return { ...saved, pages: [page, ...saved.pages.filter((p) => p.id !== page.id)].slice(0, MAX_PAGES) };
}

/** Records a finished round: tonight counts, and missed questions wait for next time. */
export function withResult(saved: Saved, lang: ParentLang, lesson: Lesson, session: Session, now = new Date()): Saved {
  const same = (p: { id: string; lang: ParentLang }) => p.id === lesson.id && p.lang === lang;
  const asked = new Set(lesson.questions.map((q) => q.ask.text));
  const missed: LessonQuestion[] = [
    ...(saved.practice.find(same)?.lesson.questions ?? []).filter((q) => !asked.has(q.ask.text)),
    ...lesson.questions.filter((_, i) => session.outcomes[i] !== "understood"),
  ];
  const others = saved.practice.filter((p) => !same(p));
  const today = dayKey(now);
  return {
    ...saved,
    active: undefined,
    days: [...saved.days.filter((d) => d !== today), today].slice(-60),
    practice: missed.length && lesson.id
      ? [{ id: lesson.id, lang, at: now.getTime(), lesson: { ...lesson, questions: missed, bonus: undefined } }, ...others].slice(0, MAX_PRACTICE)
      : others,
  };
}
