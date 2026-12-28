import type { ParentLang } from "../types";
import { sarvam, SarvamError } from "./http";

const VOICE: Record<ParentLang, string> = {
  "hi-IN": "ritu_hi_conversation",
  "kn-IN": "chaitra_kn_conversation",
  "en-IN": "simran_en_conversation",
  "bn-IN": "roopa_bn_conversational",
  "gu-IN": "pooja_gu_conversational",
  "ml-IN": "anagha_ml_companion",
  "mr-IN": "ishita_mr_conversational",
  "od-IN": "jyotirmayee_or_edtech",
  "pa-IN": "anand_pa_conversation",
  "ta-IN": "meenakshi_ta_narration",
  "te-IN": "kavitha_te_conversation",
};

/** Bulbul speaks to the parent, a little slower than normal. Returns MP3 bytes. */
export async function speak(text: string, lang: ParentLang): Promise<Buffer> {
  const res = await sarvam<{ audios: string[] }>("Bulbul", "/text-to-speech", {
    json: {
      text,
      language_code: lang,
      model: "bulbul:v4-flash",
      speaker: VOICE[lang],
      pace: 0.9,
      output_audio_codec: "mp3",
      speech_sample_rate: 24000,
    },
  });
  if (!res.audios?.[0]) throw new SarvamError("failed", "Bulbul", undefined, "no audio");
  return Buffer.from(res.audios[0], "base64");
}
