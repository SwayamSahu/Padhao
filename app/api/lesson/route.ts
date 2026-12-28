import { draftLesson } from "@/lib/sarvam/chat";
import { parseLines } from "@/lib/sarvam/document-ai";
import { translate } from "@/lib/sarvam/mayura";
import { isJobId } from "@/lib/server/job-id";
import { overLimit } from "@/lib/server/limit";
import { fail, handle } from "@/lib/server/respond";
import { signedClip } from "@/lib/server/clip";
import { gradingParts, sign } from "@/lib/server/sign";
import { hasEnoughText } from "@/lib/text";
import { BOOK_LANGS, PARENT_LANGS, type BookLang, type Clip, type Lesson, type ParentLang } from "@/lib/types";

export const maxDuration = 120;

export const POST = (req: Request) => handle(async () => {
  const body = await req.json().catch(() => null) as
    { jobId?: unknown; parentLang?: ParentLang; bookLang?: BookLang } | null;
  const { jobId, parentLang, bookLang } = body ?? {};
  if (!isJobId(jobId) || !parentLang || !PARENT_LANGS.includes(parentLang)
    || !bookLang || !BOOK_LANGS.includes(bookLang)) return fail("bad-request");
  if (overLimit(req, "lesson", 20)) return fail("busy");

  const lines = await parseLines(jobId);
  if (!hasEnoughText(lines)) return fail("no-text");
  const draft = await draftLesson(lines);

  const say = async (english: string): Promise<Clip> => signedClip(parentLang, await translate(english, parentLang));

  const [summary, ...questions] = await Promise.all([
    say(draft.summary),
    ...draft.questions.map(async (q) => {
      const [ask, reveal, learned, hint] = await Promise.all([
        say(q.question), say(q.reveal), say(q.learned), q.hint ? say(q.hint) : undefined,
      ]);
      const g = { lines, question: q.question, expected: q.expected_answer };
      return {
        ask, reveal, learned, ...(hint && { hint }),
        evidenceLine: q.evidence_line,
        grading: { kind: "page" as const, ...g, sig: sign(...gradingParts(g)) },
      };
    }),
  ]);
  return Response.json({
    lines, bookLang, summary, questions, lineClips: lines.map((line) => signedClip(bookLang, line)),
  } satisfies Lesson);
});
