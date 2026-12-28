import { z } from "zod";
import { findSample } from "@/lib/samples";
import { judgeAnswer } from "@/lib/sarvam/prism";
import { isSupportedAudio, transcribe } from "@/lib/sarvam/saaras";
import { overLimit } from "@/lib/server/limit";
import { fail, handle } from "@/lib/server/respond";
import { gradingParts, verify } from "@/lib/server/sign";
import type { AnswerResult } from "@/lib/types";
import { decideVerdict, isEmptyAnswer } from "@/lib/verdict";

export const maxDuration = 60;
const MAX_BYTES = 4 * 1024 * 1024;

const gradingSchema = z.discriminatedUnion("kind", [
  z.object({ kind: z.literal("sample"), sampleId: z.string(), index: z.number().int().min(0) }),
  z.object({
    kind: z.literal("page"), lines: z.array(z.string()).max(60),
    question: z.string(), expected: z.string(), sig: z.string(),
  }),
]);

function resolveGrading(raw: unknown) {
  let json: unknown;
  try { json = JSON.parse(String(raw)); } catch { return null; }
  const { data: g } = gradingSchema.safeParse(json);
  if (!g) return null;
  if (g.kind === "page") return verify(g.sig, ...gradingParts(g)) ? g : null;
  const sample = findSample(g.sampleId);
  const answer = sample?.answers[g.index];
  return sample && answer ? { lines: sample.lines, ...answer } : null;
}

/** The child's voice exists only in this request's memory. It is never written or logged. */
export const POST = (req: Request) => handle(async () => {
  const form = await req.formData().catch(() => null);
  const audio = form?.get("audio");
  if (!(audio instanceof File) || !isSupportedAudio(audio.type) || audio.size > MAX_BYTES) return fail("bad-request");
  const grading = resolveGrading(form?.get("grading"));
  if (!grading) return fail("bad-request");
  if (overLimit(req, "answer", 90)) return fail("busy");

  const transcript = audio.size < 1000 ? "" : await transcribe(audio);
  if (isEmptyAnswer(transcript)) {
    return Response.json({ verdict: "unclear", transcript: "", probability: 0 } satisfies AnswerResult);
  }
  const probabilities = await judgeAnswer({ ...grading, transcript });
  return Response.json({ ...decideVerdict(probabilities), transcript } satisfies AnswerResult);
});
