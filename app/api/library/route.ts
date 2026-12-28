import { findLibraryTopic } from "@/lib/library";
import { localizedTopic } from "@/lib/server/localize";
import { overLimit } from "@/lib/server/limit";
import { fail, handle } from "@/lib/server/respond";
import { gradingParts, sign, speechParts } from "@/lib/server/sign";
import { PARENT_LANGS, type Clip, type Lesson, type ParentLang } from "@/lib/types";

export const maxDuration = 60;

export const POST = (req: Request) => handle(async () => {
  const body = await req.json().catch(() => null) as { id?: unknown; lang?: unknown } | null;
  const topic = typeof body?.id === "string" ? findLibraryTopic(body.id) : undefined;
  if (!topic || typeof body?.lang !== "string" || !PARENT_LANGS.some((code) => code === body.lang)) return fail("bad-request");
  if (overLimit(req, "library", 30)) return fail("busy");
  const lang = body.lang as ParentLang;
  const translated = await localizedTopic(topic, lang);
  const clip = (text: string): Clip => ({ text, lang, sig: sign(...speechParts(lang, text)) });
  const questions = topic.questions.slice(0, 3).map((original, index) => {
    const spoken = translated.questions[index];
    const grading = { lines: topic.lines, question: original.question, expected: original.expected };
    return {
      ask: clip(spoken.question), reveal: clip(spoken.reveal), learned: clip(spoken.learned),
      evidenceLine: original.evidenceLine,
      grading: { kind: "page" as const, ...grading, sig: sign(...gradingParts(grading)) },
    };
  });
  return Response.json({
    title: translated.title,
    lines: translated.lines,
    bookLang: lang,
    summary: clip(translated.summary),
    questions,
  } satisfies Lesson);
});
