import { fixedClips } from "@/lib/fixed-clips";
import { speak } from "@/lib/sarvam/bulbul";
import { overLimit } from "@/lib/server/limit";
import { fail, handle } from "@/lib/server/respond";
import { speechParts, verify } from "@/lib/server/sign";
import { PARENT_LANGS, type Clip } from "@/lib/types";

export const maxDuration = 30;
const fixed = new Map(fixedClips().map((c) => [c.id, c.text]));

export const POST = (req: Request) => handle(async () => {
  const clip = await req.json().catch(() => null) as Clip | null;
  if (!clip || typeof clip.text !== "string" || clip.text.length > 2500 || !PARENT_LANGS.includes(clip.lang)) {
    return fail("bad-request");
  }
  const ours = (clip.id !== undefined && fixed.get(clip.id) === clip.text && clip.id.startsWith(clip.lang))
    || (typeof clip.sig === "string" && verify(clip.sig, ...speechParts(clip.lang, clip.text)));
  if (!ours) return fail("bad-request");
  if (overLimit(req, "speak", 400)) return fail("busy");

  const audio = await speak(clip.text, clip.lang);
  return new Response(new Uint8Array(audio), { headers: { "Content-Type": "audio/mpeg", "Cache-Control": "no-store" } });
});
