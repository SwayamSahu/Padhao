import { PARENT_LANGS, type ParentLang } from "../lib/types";

/** Reads `--dry` and language codes from the command line. */
export function chosenLanguages(): { languages: ParentLang[]; named: boolean; dry: boolean } {
  const args = process.argv.slice(2);
  const codes = args.filter((a) => !a.startsWith("--"));
  const unknown = codes.find((c) => !PARENT_LANGS.some((l) => l === c));
  if (unknown) {
    console.error(`Unknown language ${unknown}. Use: ${PARENT_LANGS.join(" ")}`);
    process.exit(1);
  }
  return { languages: codes.length ? codes as ParentLang[] : PARENT_LANGS, named: codes.length > 0, dry: args.includes("--dry") };
}
