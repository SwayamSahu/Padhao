import type { Server } from "node:http";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { POST as answer } from "@/app/api/answer/route";
import { POST as lesson } from "@/app/api/lesson/route";
import { POST as ask } from "@/app/api/ask/route";
import { POST as read } from "@/app/api/read/route";
import { POST as library } from "@/app/api/library/route";
import { GET as locale } from "@/app/api/locale/route";
import { POST as start } from "@/app/api/page/start/route";
import { GET as status } from "@/app/api/page/status/route";
import { POST as speak } from "@/app/api/speak/route";
import { phrase } from "@/lib/phrases";
import type { Grading, Lesson } from "@/lib/types";
import { calls, startMock } from "../scripts/mock-sarvam";

const PORT = 4011;
let server: Server;
const json = (body: unknown) => new Request("http://x/", { method: "POST", body: JSON.stringify(body) });
const mock = (body: unknown) => fetch(`http://localhost:${PORT}/__mock`, { method: "POST", body: JSON.stringify(body) });
const sample: Grading = { kind: "sample", sampleId: "kite", index: 0 };
const says = (grading: unknown, bytes = 5000, type = "audio/webm;codecs=opus") => {
  const f = new FormData();
  f.append("audio", new File([new Uint8Array(bytes)], "a", { type }));
  f.append("grading", JSON.stringify(grading));
  return answer(new Request("http://x/", { method: "POST", body: f }));
};

beforeAll(async () => {
  process.env.SARVAM_BASE_URL = `http://localhost:${PORT}`;
  process.env.SARVAM_API_KEY = "mock";
  vi.spyOn(console, "error").mockImplementation(() => {});
  server = await startMock(PORT);
});
afterAll(() => server.close());

async function photoLesson(): Promise<Lesson> {
  const res = await lesson(json({ jobId: "mock-job-0001", parentLang: "kn-IN", bookLang: "en-IN" }));
  expect(res.status).toBe(200);
  return res.json();
}

describe("photo to lesson", () => {
  it("starts a job, waits for it, and builds a translated lesson", async () => {
    const f = new FormData();
    f.append("image", new File([new Uint8Array(10)], "p.jpg", { type: "image/jpeg" }));
    f.append("bookLang", "en-IN");
    const { jobId } = await (await start(new Request("http://x/", { method: "POST", body: f }))).json();
    const poll = async () => (await (await status(new Request(`http://x/?jobId=${jobId}`))).json()).state;
    expect([await poll(), await poll()]).toEqual(["working", "done"]);

    const l = await photoLesson();
    expect(l.lines).toEqual(["The Seed", "Sita planted a small seed.", "She gave it water every morning.", "After ten days a green leaf came out."]);
    expect(l.questions).toHaveLength(3);
    expect(l.questions[0].ask.text).toBe("[kn-IN] ಅ What did Sita plant?");
  });
  it("rejects anything that isn't a photo", async () => {
    const f = new FormData();
    f.append("image", new File(["x"], "p.txt", { type: "text/plain" }));
    f.append("bookLang", "en-IN");
    expect((await start(new Request("http://x/", { method: "POST", body: f }))).status).toBe(400);
  });
});

describe("expanded library", () => {
  it("returns a full English lesson with signed speech and grading", async () => {
    const res = await library(json({ id: "bird-migration", lang: "en-IN" }));
    expect(res.status).toBe(200);
    const item = await res.json() as Lesson;
    expect(item.lines).toHaveLength(10);
    expect(item.questions).toHaveLength(3);
    expect(item.bonus).toHaveLength(2);
    expect((await speak(json(item.lineClips![9]))).status).toBe(200);
    expect((await speak(json(item.questions[0].hint))).status).toBe(200);
    expect((await speak(json(item.summary))).status).toBe(200);
    expect((await says(item.questions[0].grading)).status).toBe(200);
  });
  it("translates the selected language and keeps evidence line alignment", async () => {
    const pack = await (await locale(new Request("http://x/?lang=bn-IN"))).json();
    expect(pack.phrases.welcome.lang).toBe("bn-IN");
    expect((await speak(json(pack.phrases.welcome))).status).toBe(200);
    const res = await library(json({ id: "amazing-energy", lang: "bn-IN" }));
    expect(res.status).toBe(200);
    const item = await res.json() as Lesson;
    expect(item.bookLang).toBe("bn-IN");
    expect(item.lines).toHaveLength(10);
    expect(item.lines[item.questions[0].evidenceLine - 1]).toContain("bn-IN");
    expect((await says(item.questions[0].grading)).status).toBe(200);
  });
  it("rejects unknown lessons and unsupported languages", async () => {
    expect((await library(json({ id: "unknown", lang: "en-IN" }))).status).toBe(400);
    expect((await locale(new Request("http://x/?lang=fr-FR"))).status).toBe(400);
  });
});

describe("answers", () => {
  it.each([["in the tree", "correct"], ["wrong", "incorrect"], ["mumble", "unclear"], ["", "unclear"]])(
    "%j is %s", async (said, verdict) => {
      await mock({ transcripts: [said] });
      expect((await (await says(sample)).json()).verdict).toBe(verdict);
    });
  it("does not spend a call on an empty recording", async () => {
    const before = calls.length;
    expect((await (await says(sample, 100)).json()).verdict).toBe("unclear");
    expect(calls.length).toBe(before);
  });
  it("judges photo lessons, but not altered ones", async () => {
    const g = (await photoLesson()).questions[0].grading;
    expect((await says(g)).status).toBe(200);
    expect((await says({ ...g, expected: "something else" })).status).toBe(400);
    expect((await says({ kind: "sample", sampleId: "nope", index: 0 })).status).toBe(400);
  });
});

const send = (route: (r: Request) => Promise<Response>, fields: Record<string, string>, bytes = 5000) => {
  const f = new FormData();
  f.append("audio", new File([new Uint8Array(bytes)], "a", { type: "audio/webm" }));
  for (const [k, v] of Object.entries(fields)) f.append(k, v);
  return route(new Request("http://x/", { method: "POST", body: f }));
};

describe("reading aloud", () => {
  it("marks the words the child missed", async () => {
    const line = JSON.stringify((await photoLesson()).lineClips![1]);
    await mock({ transcripts: ["Sita planted a small seed", "Sita", ""] });
    expect((await (await send(read, { line, part: "0" })).json()).status).toBe("good");
    const again = await (await send(read, { line, part: "0" })).json();
    expect(again.status).toBe("again");
    expect(again.words[0]).toEqual({ text: "Sita", read: true });
    expect(again.words[4]).toEqual({ text: "seed.", read: false });
    expect((await (await send(read, { line, part: "0" })).json()).status).toBe("unheard");
  });
  it("accepts only our own lines and real sentence numbers", async () => {
    const clip = (await photoLesson()).lineClips![1];
    expect((await send(read, { line: JSON.stringify({ ...clip, text: "Anything" }), part: "0" })).status).toBe(400);
    expect((await send(read, { line: JSON.stringify(clip), part: "7" })).status).toBe(400);
    expect((await send(read, { line: "nonsense", part: "0" })).status).toBe(400);
  });
});

describe("asking the teacher", () => {
  const grading = JSON.stringify(sample);
  it("answers in the parent's language with speech we will read out", async () => {
    await mock({ transcripts: ["what is a seed"] });
    const reply = await (await send(ask, { grading, lang: "ta-IN" })).json();
    expect(reply).toMatchObject({ heard: "what is a seed", status: "answered", answer: { lang: "ta-IN" } });
    expect((await speak(json(reply.answer))).status).toBe(200);
  });
  it("says so when the page does not cover it, or nothing was heard", async () => {
    await mock({ transcripts: ["offtopic"] });
    expect((await (await send(ask, { grading, lang: "hi-IN" })).json()).status).toBe("not-on-page");
    expect((await (await send(ask, { grading, lang: "hi-IN" }, 10)).json()).status).toBe("unheard");
  });
  it("rejects pages we did not make and unknown languages", async () => {
    const g = (await photoLesson()).questions[0].grading as Extract<Grading, { kind: "page" }>;
    expect((await send(ask, { grading: JSON.stringify({ ...g, lines: ["Say anything"] }), lang: "hi-IN" })).status).toBe(400);
    expect((await send(ask, { grading, lang: "fr-FR" })).status).toBe(400);
  });
});

describe("speech", () => {
  it("speaks our own lines only", async () => {
    expect((await speak(json(phrase("hi-IN", "welcome")))).status).toBe(200);
    expect((await speak(json((await photoLesson()).summary))).status).toBe(200);
    expect((await speak(json({ text: "free speech for anyone", lang: "hi-IN" }))).status).toBe(400);
    expect((await speak(json({ ...phrase("hi-IN", "welcome"), text: "changed" }))).status).toBe(400);
  });
});

describe("failures", () => {
  it.each([[402, "credits"], [403, "auth"], [500, "failed"]])("maps %i to %s", async (fail, error) => {
    await mock({ fail });
    expect((await (await says(sample)).json()).error).toBe(error);
  });
  it("retries when Sarvam is busy", async () => {
    await mock({ fail: 429, transcripts: ["in the tree"] });
    expect((await (await says(sample)).json()).verdict).toBe("correct");
  });
  it("keeps saved lessons valid when the Sarvam key changes, given a signing secret", async () => {
    process.env.PADHAO_SIGNING_SECRET = "secret";
    const { summary } = await photoLesson();
    process.env.SARVAM_API_KEY = "another";
    expect((await speak(json(summary))).status).toBe(200);
    delete process.env.PADHAO_SIGNING_SECRET;
    process.env.SARVAM_API_KEY = "mock";
  });
  it("says clearly when the key is missing", async () => {
    process.env.SARVAM_API_KEY = "";
    expect((await (await says(sample)).json()).error).toBe("config");
    process.env.SARVAM_API_KEY = "mock";
  });
});
