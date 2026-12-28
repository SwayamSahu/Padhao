import type { ParentLang } from "../types";
import { sarvam } from "./http";

const EXT: Record<string, string> = {
  "audio/webm": "webm", "audio/mp4": "m4a", "audio/ogg": "ogg", "audio/wav": "wav", "audio/mpeg": "mp3",
};
export const audioType = (type: string) => type.split(";")[0].trim().toLowerCase();
export const isSupportedAudio = (type: string) => audioType(type) in EXT;

/** Saaras writes down what was said. Without a language it is detected, so any home language works. */
export async function transcribe(audio: Blob, language: ParentLang | "unknown" = "unknown"): Promise<string> {
  const type = audioType(audio.type);
  const bytes = await audio.arrayBuffer();
  const res = await sarvam<{ transcript?: string | null }>("Saaras", "/speech-to-text", {
    form: () => {
      const form = new FormData();
      form.append("file", new Blob([bytes], { type }), `answer.${EXT[type] ?? "webm"}`);
      form.append("model", "saaras:v4");
      form.append("mode", "transcribe");
      form.append("language_code", language);
      return form;
    },
  });
  return (res.transcript ?? "").trim();
}
