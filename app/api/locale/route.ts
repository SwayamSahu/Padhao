import { localeText } from "@/lib/server/localize";
import { overLimit } from "@/lib/server/limit";
import { fail, handle } from "@/lib/server/respond";
import { sign, speechParts } from "@/lib/server/sign";
import { PARENT_LANGS, type Clip, type LocalePack, type ParentLang } from "@/lib/types";

export const maxDuration = 60;

export const GET = (req: Request) => handle(async () => {
  const language = new URL(req.url).searchParams.get("lang");
  if (!language || !PARENT_LANGS.some((code) => code === language)) return fail("bad-request");
  if (overLimit(req, "locale", 30)) return fail("busy");
  const lang = language as ParentLang;
  const { phrases, titles, labels } = await localeText(lang);
  const clips = Object.fromEntries(Object.entries(phrases).map(([key, text]) => [
    key, { text, lang, sig: sign(...speechParts(lang, text)) } satisfies Clip,
  ])) as LocalePack["phrases"];
  return Response.json({ phrases: clips, titles, labels } satisfies LocalePack);
});
