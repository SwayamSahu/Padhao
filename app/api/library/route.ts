import { findLibraryTopic } from "@/lib/library";
import { localizedTopic } from "@/lib/server/localize";
import { overLimit } from "@/lib/server/limit";
import { fail, handle } from "@/lib/server/respond";
import { signedClip } from "@/lib/server/clip";
import { gradingParts, sign } from "@/lib/server/sign";
import { PARENT_LANGS, type Lesson, type ParentLang } from "@/lib/types";

export const maxDuration = 60;
const MAIN_QUESTIONS = 3;

export const POST = (req: Request) => handle(async () => {
  const body = await req.json().catch(() => null) as { id?: unknown; lang?: unknown } | null;
  const topic = typeof body?.id === "string" ? findLibraryTopic(body.id) : undefined;
  if (!topic || typeof body?.lang !== "string" || !PARENT_LANGS.some((code) => code === body.lang)) return fail("bad-request");
  if (overLimit(req, "library", 30)) return fail("busy");
  const lang = body.lang as ParentLang;
  const translated = await localizedTopic(topic, lang);
  const clip = (text: string) => signedClip(lang, text);
  const questions = topic.questions.map((original, index) => {
    const spoken = translated.questions[index];
    const grading = { lines: topic.lines, question: original.question, expected: original.expected };
    return {
      ask: clip(spoken.question), hint: clip(spoken.hint), reveal: clip(spoken.reveal), learned: clip(spoken.learned),
      evidenceLine: original.evidenceLine,
      grading: { kind: "page" as const, ...grading, sig: sign(...gradingParts(grading)) },
    };
  });
  return Response.json({
    title: translated.title,
    lines: translated.lines,
    lineClips: translated.lines.map(clip),
    bookLang: lang,
    summary: clip(translated.summary),
    questions: questions.slice(0, MAIN_QUESTIONS),
    bonus: questions.slice(MAIN_QUESTIONS),
  } satisfies Lesson);
});
