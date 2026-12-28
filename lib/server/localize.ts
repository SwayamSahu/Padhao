import type { LanguageCode } from "../languages";
import { LIBRARY, type LibraryTopic } from "../library";
import { PHRASES, type PhraseKey } from "../phrases";
import { translate } from "../sarvam/mayura";
import { translateLessonText } from "../sarvam/translate";
import { SarvamError } from "../sarvam/http";
import { HINTS } from "../hints";
import { recall, remember, type TextKind } from "./memory";

export const UI_LABELS = {
  lessons: "Lessons and poems",
  shortStories: "Short stories",
  photo: "Photograph a page",
  lesson: "Lesson",
  story: "Story",
  poem: "Poem",
  evs: "EVS",
  science: "Science",
  social: "Social Studies",
  languageArts: "Language Arts",
  myPages: "My pages",
  continueLesson: "Continue the lesson",
  practise: "Practise again",
} as const;

type Labels = Record<keyof typeof UI_LABELS, string>;
export type LocaleText = {
  phrases: Record<PhraseKey, string>;
  titles: Record<string, string>;
  labels: Labels;
};
export type LocalizedTopic = {
  title: string;
  summary: string;
  lines: string[];
  questions: { question: string; hint: string; reveal: string; learned: string }[];
};

const localeCache = new Map<LanguageCode, Promise<LocaleText>>();
const topicCache = new Map<string, Promise<LocalizedTopic>>();

function cached<K, V>(cache: Map<K, Promise<V>>, key: K, work: () => Promise<V>): Promise<V> {
  let value = cache.get(key);
  if (!value) {
    value = work().catch((error) => { cache.delete(key); throw error; });
    cache.set(key, value);
  }
  return value;
}

/** Translate evidence lines separately so their indexes stay stable. */
async function translateMany(texts: string[], language: LanguageCode, kind: TextKind = "coaching"): Promise<string[]> {
  if (language === "en-IN") return texts;
  const result = new Array<string>(texts.length);
  let next = 0;
  const worker = async () => {
    for (;;) {
      const index = next++;
      if (index >= texts.length) return;
      const known = recall(language, kind, texts[index]);
      if (known) { result[index] = known; continue; }
      if (texts[index].length > (kind === "lesson" ? 2000 : 1000)) {
        throw new SarvamError("failed", "Translation", undefined, "lesson line too long");
      }
      const value = kind === "lesson" ? await translateLessonText(texts[index], language) : await translate(texts[index], language);
      if (!value) throw new SarvamError("failed", "Translation", undefined, "empty translation");
      remember(language, kind, texts[index], value);
      result[index] = value;
    }
  };
  await Promise.all(Array.from({ length: Math.min(6, texts.length) }, worker));
  return result;
}

const nativeScript: Record<Exclude<LanguageCode, "en-IN">, RegExp> = {
  "hi-IN": /\p{Script=Devanagari}/u,
  "kn-IN": /\p{Script=Kannada}/u,
  "bn-IN": /\p{Script=Bengali}/u,
  "gu-IN": /\p{Script=Gujarati}/u,
  "ml-IN": /\p{Script=Malayalam}/u,
  "mr-IN": /\p{Script=Devanagari}/u,
  "od-IN": /\p{Script=Oriya}/u,
  "pa-IN": /\p{Script=Gurmukhi}/u,
  "ta-IN": /\p{Script=Tamil}/u,
  "te-IN": /\p{Script=Telugu}/u,
};

function checkScript(texts: string[], language: LanguageCode) {
  if (language === "en-IN") return;
  const matching = texts.filter((text) => nativeScript[language].test(text)).length;
  if (matching < Math.ceil(texts.length * 0.75)) {
    throw new SarvamError("failed", "Mayura", undefined, "translation has wrong script");
  }
}

type Source = { kind: TextKind; text: string };
const phraseKeys = Object.keys(PHRASES["en-IN"]) as PhraseKey[];
const labelKeys = Object.keys(UI_LABELS) as (keyof Labels)[];
const authored = (language: LanguageCode) => language === "hi-IN" || language === "kn-IN" ? PHRASES[language] : null;

/** Every English text behind a language's menus, for translating ahead of time. */
export const localeSources = (language: LanguageCode): Source[] => [
  ...(authored(language) ? [] : phraseKeys.map((key): Source => ({ kind: "coaching", text: PHRASES["en-IN"][key] }))),
  ...[...LIBRARY.map((item) => item.title), ...labelKeys.map((key) => UI_LABELS[key])].map((text): Source => ({ kind: "lesson", text })),
];
export const topicSources = (topic: LibraryTopic): Source[] =>
  [topic.title, topic.summary, ...topic.lines, ...topic.questions.flatMap((q, i) => [q.question, HINTS[topic.id][i], q.reveal, q.learned])]
    .map((text) => ({ kind: "lesson", text }));

/** Translate the menu once per server process. Existing Hindi/Kannada phrases remain authored. */
export function localeText(language: LanguageCode): Promise<LocaleText> {
  return cached(localeCache, language, async () => {
    const base = authored(language);
    const titleKeys = LIBRARY.map((item) => item.id);
    const phraseSource = base ? [] : phraseKeys.map((key) => PHRASES["en-IN"][key]);
    const [phraseValuesList, menuValues] = await Promise.all([
      translateMany(phraseSource, language),
      translateMany([...LIBRARY.map((item) => item.title), ...labelKeys.map((key) => UI_LABELS[key])], language, "lesson"),
    ]);
    const phraseValues = base ?? Object.fromEntries(phraseKeys.map((key, index) => [key, phraseValuesList[index]])) as Record<PhraseKey, string>;
    if (!base) checkScript([phraseValues.welcome, phraseValues.letters, phraseValues.readFirst], language);
    const labelsStart = titleKeys.length;
    return {
      phrases: phraseValues,
      titles: Object.fromEntries(titleKeys.map((key, index) => [key, menuValues[index]])),
      labels: Object.fromEntries(labelKeys.map((key, index) => [key, menuValues[labelsStart + index]])) as Labels,
    };
  });
}

/** Translate each full passage line independently so evidence indexes still point to the right text. */
export function localizedTopic(topic: LibraryTopic, language: LanguageCode): Promise<LocalizedTopic> {
  return cached(topicCache, `${topic.id}:${language}`, async () => {
    const original = {
      title: topic.title, summary: topic.summary, lines: topic.lines,
      questions: topic.questions.map(({ question, reveal, learned }, i) => ({ question, hint: HINTS[topic.id][i], reveal, learned })),
    };
    if (language === "en-IN") return original;
    const source = [topic.title, topic.summary, ...topic.lines,
      ...original.questions.flatMap((item) => [item.question, item.hint, item.reveal, item.learned])];
    const values = await translateMany(source, language, "lesson");
    const lines = values.slice(2, 2 + topic.lines.length);
    checkScript([values[1], ...lines], language);
    const questionStart = 2 + topic.lines.length;
    return {
      title: values[0], summary: values[1], lines,
      questions: topic.questions.map((_, index) => ({
        question: values[questionStart + index * 4],
        hint: values[questionStart + index * 4 + 1],
        reveal: values[questionStart + index * 4 + 2],
        learned: values[questionStart + index * 4 + 3],
      })),
    };
  });
}
