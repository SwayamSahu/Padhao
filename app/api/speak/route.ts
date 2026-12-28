import { speak } from "@/lib/sarvam/bulbul";
import { isOurClip } from "@/lib/server/grading";
import { overLimit } from "@/lib/server/limit";
import { fail, handle } from "@/lib/server/respond";
import type { Clip } from "@/lib/types";

export const maxDuration = 30;

export const POST = (req: Request) => handle(async () => {
  const clip = await req.json().catch(() => null) as Clip | null;
  if (!isOurClip(clip)) return fail("bad-request");
  if (overLimit(req, "speak", 400)) return fail("busy");

  const audio = await speak(clip.text, clip.lang);
  return new Response(new Uint8Array(audio), { headers: { "Content-Type": "audio/mpeg", "Cache-Control": "no-store" } });
});
