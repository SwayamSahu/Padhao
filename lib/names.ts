import { LANGUAGES, type LanguageCode } from "./languages";
import type { Clip } from "./types";

/** Each language says its own name, so nobody has to read to find theirs. */
export const languageNameClip = (code: LanguageCode): Clip => ({
  id: `${code}-name`, lang: code, text: LANGUAGES.find((l) => l.code === code)!.name,
});
