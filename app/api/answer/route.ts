import { judgeAnswer } from "@/lib/sarvam/prism";
import { isSupportedAudio, transcribe } from "@/lib/sarvam/saaras";
import { audioIsEmpty, audioTooBig, resolveGrading } from "@/lib/server/grading";
import { overLimit } from "@/lib/server/limit";
import { fail, handle } from "@/lib/server/respond";
import type { AnswerResult } from "@/lib/types";
import { decideVerdict, isEmptyAnswer } from "@/lib/verdict";

export const maxDuration = 60;

/** The child's voice exists only in this request's memory. It is never written or logged. */
export const POST = (req: Request) => handle(async () => {
  const form = await req.formData().catch(() => null);
  const audio = form?.get("audio");
  if (!(audio instanceof File) || !isSupportedAudio(audio.type) || audioTooBig(audio)) return fail("bad-request");
  const grading = resolveGrading(form?.get("grading"));
  if (!grading) return fail("bad-request");
  if (overLimit(req, "answer", 90)) return fail("busy");

  const transcript = audioIsEmpty(audio) ? "" : await transcribe(audio);
  if (isEmptyAnswer(transcript)) {
    return Response.json({ verdict: "unclear", transcript: "", probability: 0 } satisfies AnswerResult);
  }
  const probabilities = await judgeAnswer({ ...grading, transcript });
  return Response.json({ ...decideVerdict(probabilities), transcript } satisfies AnswerResult);
});
