/**
 * A stand-in for api.sarvam.ai, for tests and for trying the screens without a key.
 * It enforces the documented request formats, but its answers are canned.
 *
 *   npm run mock
 *   SARVAM_BASE_URL=http://localhost:4010 SARVAM_API_KEY=mock npm run dev
 *
 * POST /__mock {"transcripts": [...], "fail": 402} queues what the "child" says next
 * and/or makes the next API call fail. A transcript containing "wrong" is judged
 * incorrect, "mumble" uncertain, and anything else correct.
 */
import { createServer } from "node:http";

type State = { transcripts: string[]; failNext: number; polls: number };
export const calls: string[] = [];

const PAGE = {
  documents: [{ pages: [{ blocks: [
    { text: "12", layout_tag: "page-number", reading_order: 9 },
    { text: "Sita planted a small seed. She gave it water\nevery morning.", layout_tag: "paragraph", reading_order: 2 },
    { text: "The Seed", layout_tag: "section-title", reading_order: 1 },
    { text: "A girl in a garden", layout_tag: "image", reading_order: 3 },
    { text: "After ten days a green leaf came out.", layout_tag: "paragraph", reading_order: 4 },
  ] }] }],
};
const LESSON = {
  summary: "Sita planted a seed and watered it every day. Soon a green leaf came out.",
  questions: [
    { question: "What did Sita plant?", expected_answer: "A small seed", evidence_line: 2, hint: "It is very tiny.", reveal: "Sita planted a small seed.", learned: "Your child understood what Sita planted." },
    { question: "When did Sita water the seed?", expected_answer: "Every morning", evidence_line: 3, hint: "Think about when you wake up.", reveal: "Sita watered it every morning.", learned: "Your child understood when Sita watered it." },
    { question: "What came out after ten days?", expected_answer: "A green leaf", evidence_line: 4, hint: "Look at the colour of plants.", reveal: "A green leaf came out.", learned: "Your child understood what grew." },
  ],
};

/** 0.15 s quiet tone, so the player has something real to play. */
function tone(): string {
  const n = 1200;
  const b = Buffer.alloc(44 + n * 2);
  b.write("RIFF"); b.writeUInt32LE(36 + n * 2, 4); b.write("WAVEfmt ", 8);
  b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(1, 22);
  b.writeUInt32LE(8000, 24); b.writeUInt32LE(16000, 28); b.writeUInt16LE(2, 32); b.writeUInt16LE(16, 34);
  b.write("data", 36); b.writeUInt32LE(n * 2, 40);
  for (let i = 0; i < n; i++) b.writeInt16LE(Math.round(1500 * Math.sin(i / 3)), 44 + i * 2);
  return b.toString("base64");
}

type Reply = { status?: number; body: unknown };
const bad = (message: string): Reply => ({ status: 400, body: { error: { message, code: "invalid_request_error" } } });

async function route(req: Request, state: State): Promise<Reply> {
  const { pathname } = new URL(req.url);
  if (pathname === "/__mock") {
    const { transcripts: t = [], fail } = await req.json() as { transcripts?: string[]; fail?: number };
    state.transcripts.push(...t);
    if (fail !== undefined) state.failNext = fail;
    return { body: { ok: true } };
  }
  calls.push(`${req.method} ${pathname}`);
  if (!req.headers.get("api-subscription-key")) return { status: 403, body: { error: { code: "invalid_api_key_error" } } };
  if (state.failNext) {
    const status = state.failNext;
    state.failNext = 0;
    return { status, body: { error: { code: "mock_failure" } } };
  }

  if (pathname === "/doc-ai/v1/job/parse") {
    const f = await req.formData();
    if (!(f.get("file") instanceof File)) return bad("file");
    if (!String(f.get("language")).endsWith("-IN") || f.get("output_format") !== "md") return bad("options");
    state.polls = 0;
    return { body: { job_id: "mock-job-0001", status: "pending" } };
  }
  if (pathname.endsWith("/status")) return { body: { status: ++state.polls > 1 ? "completed" : "running" } };
  if (pathname.endsWith("/results")) return { body: PAGE };
  if (pathname === "/speech-to-text") {
    const f = await req.formData();
    const file = f.get("file");
    if (!(file instanceof File) || file.type.includes(";") || f.get("model") !== "saaras:v4") return bad("audio");
    return { body: { transcript: state.transcripts.shift() ?? "in the mango tree", language_code: "en-IN" } };
  }

  const b = await req.json() as any;
  if (pathname === "/v2/chat/completions") {
    if (b.model !== "sarvam-105b" || !b.max_tokens || !b.response_format?.json_schema?.strict) return bad("chat");
    const teacher = !String(b.messages[1].content).includes("offtopic")
      ? { on_page: true, answer: "A seed is a tiny thing that grows into a plant." } : { on_page: false, answer: "" };
    const content = JSON.stringify(b.response_format.json_schema.name === "teacher" ? teacher : LESSON);
    return { body: { choices: [{ message: { content } }] } };
  }
  if (pathname === "/translate") {
    if (!b.input || !["mayura:v1", "sarvam-translate:v1"].includes(b.model)
      || b.input.length > (b.model === "mayura:v1" ? 1000 : 2000)
      || (b.model === "mayura:v1" && b.output_script !== "fully-native")) return bad("translate");
    const script: Record<string, string> = {
      "hi-IN": "अ", "kn-IN": "ಅ", "bn-IN": "অ", "gu-IN": "અ", "ml-IN": "അ",
      "mr-IN": "अ", "od-IN": "ଅ", "pa-IN": "ਅ", "ta-IN": "அ", "te-IN": "అ",
    };
    return { body: { translated_text: `[${b.target_language_code}] ${script[b.target_language_code] ?? ""} ${b.input}` } };
  }
  if (pathname === "/text-to-speech") {
    if (b.model !== "bulbul:v4-flash" || !b.language_code || !b.speaker?.includes("_") || b.text.length > 2500) return bad("tts");
    return { body: { audios: [tone()] } };
  }
  if (pathname === "/v2/systemone") {
    if (b.model !== "sarvam-prism" || b.questions?.verdict?.type !== "choice" || "temperature" in b) return bad("prism");
    const said: string = b.state.child_spoken_answer;
    const probabilities = said.includes("wrong") ? { correct: 0.04, incorrect: 0.91, unclear: 0.05 }
      : said.includes("mumble") ? { correct: 0.3, incorrect: 0.45, unclear: 0.25 }
      : { correct: 0.95, incorrect: 0.02, unclear: 0.03 };
    return { body: { answers: { verdict: { type: "choice", choice: "x", confidence: 0.9, probabilities } } } };
  }
  return { status: 404, body: { error: { code: "not_found_error" } } };
}

export function startMock(port: number) {
  const state: State = { transcripts: [], failNext: 0, polls: 0 };
  return new Promise<ReturnType<typeof createServer>>((resolve) => {
    const server = createServer(async (req, res) => {
      const chunks: Buffer[] = [];
      for await (const c of req) chunks.push(c as Buffer);
      const request = new Request(`http://localhost:${port}${req.url}`, {
        method: req.method,
        headers: req.headers as Record<string, string>,
        body: chunks.length ? Buffer.concat(chunks) : undefined,
      });
      const { status = 200, body } = await route(request, state).catch((e): Reply => ({ status: 500, body: { error: { code: String(e) } } }));
      res.writeHead(status, { "Content-Type": "application/json" }).end(JSON.stringify(body));
    }).listen(port, () => resolve(server));
  });
}

if (process.argv[1]?.endsWith("mock-sarvam.ts")) {
  void startMock(4010).then(() => console.log("Mock Sarvam on http://localhost:4010"));
}
