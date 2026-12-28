/**
 * Records every fixed line (phrases + sample stories) with Bulbul into public/audio,
 * so samples start instantly and cost no speech credits. Run once with a real key:
 *   npm run audio
 * Safe to re-run: lines that haven't changed are skipped.
 */
import { readFile, writeFile } from "node:fs/promises";
import { fixedClips } from "../lib/fixed-clips";
import { speak } from "../lib/sarvam/bulbul";

const DIR = "public/audio";
const manifest: Record<string, string> = JSON.parse(await readFile(`${DIR}/manifest.json`, "utf8").catch(() => "{}"));
const todo = fixedClips().filter((c) => manifest[c.id!] !== c.text);
const chars = todo.reduce((n, c) => n + c.text.length, 0);
console.log(`${todo.length} lines to record, about ₹${Math.ceil((chars / 1000) * 2)} at ₹2 per 1,000 characters.`);

for (const [i, clip] of todo.entries()) {
  await writeFile(`${DIR}/${clip.id}.mp3`, await speak(clip.text, clip.lang));
  manifest[clip.id!] = clip.text;
  await writeFile(`${DIR}/manifest.json`, JSON.stringify(manifest, null, 1));
  console.log(`${i + 1}/${todo.length} ${clip.id}`);
}
