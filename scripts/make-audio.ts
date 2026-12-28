/**
 * Records lines with Bulbul ahead of time, so they start instantly and cost nothing to replay.
 *   npm run audio                       language names, fixed phrases and short stories
 *   npm run audio -- hi-IN ta-IN        also menus and full library lessons in these languages
 *   npm run audio -- hi-IN --dry        count the work, no paid calls
 * Run `npm run translate` for a language first. Safe to re-run: finished lines are skipped.
 */
import { readFile, writeFile } from "node:fs/promises";
import { fixedClips } from "../lib/fixed-clips";
import saved from "../lib/generated/audio.json";
import { LIBRARY } from "../lib/library";
import { isBaseLang } from "../lib/phrases";
import { speak } from "../lib/sarvam/bulbul";
import { audioName } from "../lib/server/clip";
import { localeSources, localeText, localizedTopic, topicSources } from "../lib/server/localize";
import { recall } from "../lib/server/memory";
import type { ParentLang } from "../lib/types";
import { chosenLanguages } from "./languages-arg";

const DIR = "public/audio";
const { languages, named, dry } = chosenLanguages();
const manifest: Record<string, string> = JSON.parse(await readFile(`${DIR}/manifest.json`, "utf8").catch(() => "{}"));
const recorded = new Set<string>(saved as string[]);

type Job = { file: string; text: string; lang: ParentLang; done: () => Promise<void> };
const jobs = new Map<string, Job>();
for (const clip of fixedClips()) {
  if (manifest[clip.id!] === clip.text) continue;
  jobs.set(clip.id!, { file: clip.id!, text: clip.text, lang: clip.lang, done: async () => {
    manifest[clip.id!] = clip.text;
    await writeFile(`${DIR}/manifest.json`, `${JSON.stringify(manifest, null, 1)}\n`);
  } });
}

for (const lang of named ? languages : []) {
  const missing = [...localeSources(lang), ...LIBRARY.flatMap(topicSources)].filter((s) => lang !== "en-IN" && !recall(lang, s.kind, s.text));
  if (missing.length) {
    console.error(`${lang}: ${missing.length} texts are not translated yet. Run: npm run translate -- ${lang}`);
    process.exit(1);
  }
  const topics = await Promise.all(LIBRARY.map((topic) => localizedTopic(topic, lang)));
  const texts = [
    // Hindi, Kannada and English phrases are already among the fixed lines.
    ...(isBaseLang(lang) ? [] : Object.values((await localeText(lang)).phrases)),
    ...topics.flatMap((t) => [t.summary, ...t.lines, ...t.questions.flatMap((q) => [q.question, q.hint, q.reveal, q.learned])]),
  ];
  for (const text of texts) {
    const file = audioName(lang, text);
    if (!recorded.has(file)) jobs.set(file, { file, text, lang, done: async () => {
      recorded.add(file);
      await writeFile("lib/generated/audio.json", `${JSON.stringify([...recorded].sort(), null, 1)}\n`);
    } });
  }
}

const chars = [...jobs.values()].reduce((n, j) => n + j.text.length, 0);
console.log(`${jobs.size} lines to record, about ₹${Math.ceil((chars / 1000) * 2)} at ₹2 per 1,000 characters.`);
let n = 0;
for (const job of dry ? [] : jobs.values()) {
  await writeFile(`${DIR}/${job.file}.mp3`, await speak(job.text, job.lang));
  await job.done();
  console.log(`${++n}/${jobs.size} ${job.file}`);
}
