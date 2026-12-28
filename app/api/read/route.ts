import { compareReading } from "@/lib/reading";
import { isSupportedAudio, transcribe } from "@/lib/sarvam/saaras";
import { audioIsEmpty, audioTooBig, parseClip } from "@/lib/server/grading";
import { overLimit } from "@/lib/server/limit";
import { fail, handle } from "@/lib/server/respond";
import { splitSentences } from "@/lib/text";
import type { ReadingResult } from "@/lib/types";

export const maxDuration = 60;

/** Listens to the child read one sentence. Like answers, the recording is never stored. */
export const POST = (req: Request) => handle(async () => {
  const form = await req.formData().catch(() => null);
  const audio = form?.get("audio");
  if (!(audio instanceof File) || !isSupportedAudio(audio.type) || audioTooBig(audio)) return fail("bad-request");
  const line = parseClip(form?.get("line"));
  const sentence = line && splitSentences(line.text)[Number(form?.get("part"))];
  if (!line || !sentence) return fail("bad-request");
  if (overLimit(req, "read", 200)) return fail("busy");

  const transcript = audioIsEmpty(audio) ? "" : await transcribe(audio, line.lang);
  return Response.json(compareReading(sentence, transcript) satisfies ReadingResult);
});
