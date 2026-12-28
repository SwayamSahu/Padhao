/**
 * Tries all six Sarvam products for real with your key: npm run check
 * Costs about ₹1. Reads the test page, makes a lesson, speaks it, listens back, judges it.
 */
import { readFile } from "node:fs/promises";
import { speak } from "../lib/sarvam/bulbul";
import { draftLesson } from "../lib/sarvam/chat";
import { parseLines, parseStatus, startParse } from "../lib/sarvam/document-ai";
import { translate } from "../lib/sarvam/mayura";
import { judgeAnswer } from "../lib/sarvam/prism";
import { transcribe } from "../lib/sarvam/saaras";
import { SAMPLES } from "../lib/samples";
import { decideVerdict } from "../lib/verdict";

let failed = false;
async function step<T>(name: string, work: () => Promise<T>, show: (r: T) => string): Promise<T | undefined> {
  const t = Date.now();
  try {
    const r = await work();
    console.log(`PASS  ${name} (${((Date.now() - t) / 1000).toFixed(1)}s)  ${show(r)}`);
    return r;
  } catch (e) {
    failed = true;
    console.log(`FAIL  ${name}  ${e instanceof Error ? e.message : e}`);
  }
}

const kite = SAMPLES[0];
const lines = await step("Document AI", async () => {
  const job = await startParse(new Blob([await readFile("tests/fixtures/page.png")], { type: "image/png" }), "en-IN");
  for (let i = 0; i < 60; i++) {
    const s = await parseStatus(job);
    if (s === "done") return parseLines(job);
    if (s === "failed") throw new Error("job failed");
    await new Promise((r) => setTimeout(r, 2000));
  }
  throw new Error("took over 2 minutes");
}, (l) => `${l.length} lines, first: "${l[0]}"`);

const draft = await step("Sarvam 105B", () => draftLesson(lines?.length ? lines : kite.lines), (d) => d.questions.map((q) => q.question).join(" | "));
await step("Mayura", () => translate(draft?.questions[0].question ?? "Where was the kite stuck?", "hi-IN"), String);
const audio = await step("Bulbul", () => speak("The kite was stuck in a mango tree.", "en-IN"), (b) => `${b.length} bytes`);
const heard = audio && await step("Saaras", () => transcribe(new Blob([new Uint8Array(audio)], { type: "audio/mpeg" })), (t) => `"${t}"`);

const { question, expected } = kite.answers[0];
for (const [said, want] of [[heard || "in the mango tree", "correct"], ["आम के पेड़ में", "correct"], ["on the roof of the school", "incorrect"], ["umm the uh", "unclear"]]) {
  await step("Prism", async () => decideVerdict(await judgeAnswer({ lines: kite.lines, question, expected, transcript: said })), (v) => {
    if (v.verdict !== want) failed = true;
    return `"${said}" -> ${v.verdict} (${Math.round(v.probability * 100)}%)${v.verdict === want ? "" : `  EXPECTED ${want}`}`;
  });
}
console.log(failed ? "\nSome checks failed." : "\nAll six products work.");
process.exit(failed ? 1 : 0);
