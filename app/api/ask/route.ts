import { answerFromPage } from "@/lib/sarvam/chat";
import { translate } from "@/lib/sarvam/mayura";
import { isSupportedAudio, transcribe } from "@/lib/sarvam/saaras";
import { signedClip } from "@/lib/server/clip";
import { audioIsEmpty, audioTooBig, resolveGrading } from "@/lib/server/grading";
import { overLimit } from "@/lib/server/limit";
import { fail, handle } from "@/lib/server/respond";
import { PARENT_LANGS, type TeacherAnswer } from "@/lib/types";
import { isEmptyAnswer } from "@/lib/verdict";

export const maxDuration = 90;

/** A spoken question about the page, answered from that page in the parent's language. */
export const POST = (req: Request) => handle(async () => {
  const form = await req.formData().catch(() => null);
  const audio = form?.get("audio");
  const lang = PARENT_LANGS.find((code) => code === form?.get("lang"));
  if (!(audio instanceof File) || !isSupportedAudio(audio.type) || audioTooBig(audio) || !lang) return fail("bad-request");
  // Any signed question carries its whole page, which proves the page is ours.
  const page = resolveGrading(form?.get("grading"));
  if (!page) return fail("bad-request");
  if (overLimit(req, "ask", 40)) return fail("busy");

  const heard = audioIsEmpty(audio) ? "" : await transcribe(audio);
  if (isEmptyAnswer(heard)) return Response.json({ heard: "", status: "unheard" } satisfies TeacherAnswer);
  const english = await answerFromPage(page.lines, heard);
  if (!english) return Response.json({ heard, status: "not-on-page" } satisfies TeacherAnswer);
  const answer = signedClip(lang, await translate(english, lang));
  return Response.json({ heard, status: "answered", answer } satisfies TeacherAnswer);
});
