import { describe, expect, it } from "vitest";
import { looksUnclear } from "@/lib/client/photo";
import { silenceWatcher } from "@/lib/client/recorder";
import { emptySaved, lastWeek, withPage, withResult } from "@/lib/client/store";
import { fixedClips } from "@/lib/fixed-clips";
import { HINTS } from "@/lib/hints";
import { LANGUAGES } from "@/lib/languages";
import { LIBRARY } from "@/lib/library";
import { parseLessonDraft, parseTeacherReply } from "@/lib/lesson-schema";
import { compareReading, soundsLike } from "@/lib/reading";
import { SAMPLES, sampleLesson } from "@/lib/samples";
import { finishPhrase, judge, nextQuestion, startSession } from "@/lib/session";
import { blocksToLines, hasEnoughText, splitSentences } from "@/lib/text";
import { PARENT_LANGS, type ParentLang } from "@/lib/types";
import { decideVerdict, isEmptyAnswer } from "@/lib/verdict";

describe("verdict", () => {
  it("commits only when Prism is confident", () => {
    expect(decideVerdict({ correct: 0.75, incorrect: 0.2, unclear: 0.05 }).verdict).toBe("correct");
    expect(decideVerdict({ correct: 0.1, incorrect: 0.8, unclear: 0.1 }).verdict).toBe("incorrect");
  });
  it("never calls a child wrong when unsure", () => {
    expect(decideVerdict({ correct: 0.01, incorrect: 0.74, unclear: 0.25 }).verdict).toBe("unclear");
    expect(decideVerdict({ correct: 0.5, incorrect: 0.5 }).verdict).toBe("unclear");
    expect(decideVerdict({}).verdict).toBe("unclear");
  });
  it("treats silence as empty but keeps short answers in any script", () => {
    for (const t of ["", "  ", "...", "।"]) expect(isEmptyAnswer(t)).toBe(true);
    for (const t of ["5", "आम", "ಮರ", "tree"]) expect(isEmptyAnswer(t)).toBe(false);
  });
});

describe("session", () => {
  it("allows one re-read and one re-explain, then shares the answer", () => {
    let r = judge(startSession(3), "unclear");
    expect(r.coaching).toBe("explain");
    r = judge(r.session, "incorrect");
    expect(r.coaching).toBe("reread");
    r = judge(r.session, "incorrect");
    expect(r.coaching).toBe("reveal");
    expect(r.session.outcomes).toEqual(["missed"]);
  });
  it("does not record an unclear answer as wrong", () => {
    const r = judge(judge(startSession(1), "unclear").session, "unclear");
    expect(r.session.outcomes).toEqual(["unclear"]);
  });
  it("counts a correct second try, and gives the next question fresh tries", () => {
    const s = judge(judge(startSession(2), "incorrect").session, "correct").session;
    expect(s.outcomes).toEqual(["understood"]);
    const next = nextQuestion(s)!;
    expect(next.index).toBe(1);
    expect(judge(next, "incorrect").coaching).toBe("reread");
    expect(nextQuestion(next)).toBeNull();
  });
  it("gives a clue before the re-read when there is one", () => {
    let r = judge(startSession(1), "incorrect", true);
    expect(r.coaching).toBe("hint");
    r = judge(r.session, "unclear", true);
    expect(r.coaching).toBe("explain");
    r = judge(r.session, "incorrect", true);
    expect(r.coaching).toBe("reread");
    expect(judge(r.session, "incorrect", true).coaching).toBe("reveal");
  });
  it("picks a kind closing line", () => {
    expect(finishPhrase(["understood", "understood"])).toBe("finishAll");
    expect(finishPhrase(["understood", "missed"])).toBe("finishSome");
    expect(finishPhrase(["unclear", "missed"])).toBe("finishNone");
  });
});

describe("page text", () => {
  it("orders blocks and drops page furniture and picture descriptions", () => {
    expect(blocksToLines([
      { text: "Second. Third!", layout_tag: "paragraph", reading_order: 2 },
      { text: "# Title", layout_tag: "section_title", reading_order: 1 },
      { text: "14", layout_tag: "Page Number", reading_order: 3 },
      { text: "A photo of a cat", layout_tag: "image", reading_order: 4 },
    ])).toEqual(["Title", "Second.", "Third!"]);
  });
  it("splits Hindi on the danda and joins wrapped lines", () => {
    expect(splitSentences("चिड़िया प्यासी\nथी। रानी आई।")).toEqual(["चिड़िया प्यासी थी।", "रानी आई।"]);
  });
  it("keeps poem lines apart and titles like Mr. together", () => {
    expect(splitSentences("Rain rain\ngo away")).toEqual(["Rain rain", "go away"]);
    expect(splitSentences("Mr. Rao smiled. He left.")).toEqual(["Mr. Rao smiled.", "He left."]);
  });
  it("rejects pages without enough text", () => {
    expect(hasEnoughText([])).toBe(false);
    expect(hasEnoughText(["Hi."])).toBe(false);
  });
});

describe("lesson draft", () => {
  const q = { question: "Who came?", expected_answer: "Ravi", evidence_line: 2, reveal: "Ravi came.", learned: "Your child understood who came." };
  const draft = (line: number) => JSON.stringify({ summary: "Ravi came home.", questions: [q, q, { ...q, evidence_line: line }] });
  it("accepts a good lesson, even in a code fence", () => {
    expect(parseLessonDraft(draft(3), 3)).not.toBeNull();
    expect(parseLessonDraft("```json\n" + draft(3) + "\n```", 3)).not.toBeNull();
  });
  it("rejects evidence lines that are not on the page, and broken JSON", () => {
    expect(parseLessonDraft(draft(4), 3)).toBeNull();
    expect(parseLessonDraft(draft(0), 3)).toBeNull();
    expect(parseLessonDraft("{", 3)).toBeNull();
  });
});

describe("samples and phrases", () => {
  it("are complete in every parent language", () => {
    for (const s of SAMPLES) {
      expect(s.answers).toHaveLength(3);
      for (const a of s.answers) expect(s.lines[a.evidenceLine - 1]).toBeTruthy();
      for (const l of ["hi-IN", "kn-IN", "en-IN"] as const) expect(s.spoken[l].questions).toHaveLength(3);
    }
  });
  it("have unique audio ids and text in the right script", () => {
    const clips = fixedClips();
    expect(new Set(clips.map((c) => c.id)).size).toBe(clips.length);
    const script: Record<ParentLang, RegExp> = {
      "hi-IN": /\p{Script=Devanagari}/u, "kn-IN": /\p{Script=Kannada}/u, "en-IN": /[a-z]/i,
      "bn-IN": /\p{Script=Bengali}/u, "gu-IN": /\p{Script=Gujarati}/u, "ml-IN": /\p{Script=Malayalam}/u,
      "mr-IN": /\p{Script=Devanagari}/u, "od-IN": /\p{Script=Oriya}/u, "pa-IN": /\p{Script=Gurmukhi}/u,
      "ta-IN": /\p{Script=Tamil}/u, "te-IN": /\p{Script=Telugu}/u,
    };
    for (const c of clips) expect(c.text).toMatch(script[c.lang]);
  });
});

describe("expanded library", () => {
  it("has six substantial original topics with five evidence-linked questions each", () => {
    expect(LIBRARY).toHaveLength(6);
    expect(new Set(LIBRARY.map((topic) => topic.id)).size).toBe(LIBRARY.length);
    for (const topic of LIBRARY) {
      expect(topic.lines).toHaveLength(topic.kind === "poem" ? 16 : 10);
      expect(topic.lines.join(" ").split(/\s+/).length).toBeGreaterThan(topic.kind === "poem" ? 70 : 180);
      expect(topic.questions).toHaveLength(5);
      for (const question of topic.questions) expect(topic.lines[question.evidenceLine - 1]).toBeTruthy();
    }
  });
  it("offers all eleven languages supported by the full Sarvam voice path", () => {
    expect(PARENT_LANGS).toHaveLength(11);
    expect(LANGUAGES.map((language) => language.code)).toEqual(PARENT_LANGS);
  });
});

describe("reading aloud", () => {
  const status = (line: string, heard: string) => compareReading(line, heard).status;
  it("forgives small mishearings, extra words and punctuation", () => {
    expect(status("Meera's red kite was stuck.", "um meeras red kite was was stuck")).toBe("good");
    expect(status("रानी ने पानी रखा।", "रानी ने पानी रखा")).toBe("good");
    expect(soundsLike("mango", "mengo")).toBe(true);
    expect(soundsLike("no", "go")).toBe(false);
  });
  it("points out skipped words in order, and does not judge silence", () => {
    const r = compareReading("She pulled the long string.", "she pulled");
    expect(r.status).toBe("again");
    expect(r.words.map((w) => w.read)).toEqual([true, true, false, false, false]);
    expect(status("She pulled.", "")).toBe("unheard");
    expect(status("one two three four", "four three two one")).toBe("again");
  });
});

describe("automatic stop", () => {
  const run = (levels: number[]) => { const w = silenceWatcher(1000); return levels.findIndex((l, i) => w(l, i * 100)); };
  it("waits for speech, then for quiet", () => {
    expect(run(Array(50).fill(0.001))).toBe(-1);
    expect(run([...Array(10).fill(0.2), ...Array(20).fill(0.001)])).toBe(19);
  });
  it("ignores a single click and leaves a noisy room to the parent's tap", () => {
    expect(run([0.3, ...Array(40).fill(0.001)])).toBe(-1);
    expect(run(Array(60).fill(0.2))).toBe(-1);
  });
});

describe("photo check", () => {
  const picture = (at: (x: number, y: number) => number) => Array.from({ length: 400 }, (_, i) => at(i % 20, Math.floor(i / 20)));
  it("accepts sharp print and questions dark or blurred photos", () => {
    expect(looksUnclear(picture((x) => x % 4 ? 240 : 30), 20)).toBe(false);
    expect(looksUnclear(picture((x) => x % 4 ? 50 : 10), 20)).toBe(true);
    expect(looksUnclear(picture((x) => 150 + x), 20)).toBe(true);
  });
});

describe("what the phone remembers", () => {
  const lesson = sampleLesson(SAMPLES[0], "en-IN");
  const done = (outcomes: ("understood" | "missed")[], l = lesson, from = emptySaved) =>
    withResult(from, "en-IN", l, { index: 2, total: outcomes.length, outcomes, tried: [] }, new Date(2026, 11, 28));
  it("keeps only missed questions for practice, and clears them once understood", () => {
    const first = done(["understood", "missed", "missed"]);
    expect(first.practice[0].lesson.questions).toEqual(lesson.questions.slice(1));
    const second = done(["understood", "missed"], first.practice[0].lesson, first);
    expect(second.practice[0].lesson.questions).toEqual([lesson.questions[2]]);
    expect(done(["understood"], second.practice[0].lesson, second).practice).toEqual([]);
    expect(second.days).toEqual(["2026-12-28"]);
  });
  it("does not forget earlier misses after a bonus round", () => {
    const first = done(["missed", "understood", "understood"]);
    const bonus = { ...lesson, questions: [{ ...lesson.questions[0], ask: { ...lesson.questions[0].ask, text: "New?" } }] };
    expect(done(["understood"], bonus, first).practice[0].lesson.questions).toEqual([lesson.questions[0]]);
  });
  it("shows the last seven days and keeps a few pages", () => {
    expect(lastWeek(["2026-12-28", "2026-12-26", "2026-12-01"], new Date(2026, 11, 28))).toEqual([false, false, false, false, true, false, true]);
    const many = Array.from({ length: 9 }, (_, i) => i).reduce((s, i) => withPage(s, "hi-IN", { ...lesson, id: `p${i}` }), emptySaved);
    expect(many.pages.map((x) => x.id)).toEqual(["p8", "p7", "p6", "p5", "p4", "p3"]);
  });
});

describe("hints and teacher replies", () => {
  it("has a hint for every library question that does not contain the answer", () => {
    for (const topic of LIBRARY) {
      expect(HINTS[topic.id]).toHaveLength(topic.questions.length);
      topic.questions.forEach((q, i) => expect(HINTS[topic.id][i].toLowerCase()).not.toContain(q.expected.toLowerCase()));
    }
  });
  it("reads the teacher's reply and rejects an empty answer", () => {
    expect(parseTeacherReply('{"on_page":true,"answer":"A seed."}')).toEqual({ answer: "A seed." });
    expect(parseTeacherReply('{"on_page":false,"answer":"I think so"}')).toEqual({ answer: null });
    expect(parseTeacherReply('{"on_page":true,"answer":""}')).toBeNull();
  });
});
