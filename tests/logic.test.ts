import { describe, expect, it } from "vitest";
import { fixedClips } from "@/lib/fixed-clips";
import { LANGUAGES } from "@/lib/languages";
import { LIBRARY } from "@/lib/library";
import { parseLessonDraft } from "@/lib/lesson-schema";
import { SAMPLES } from "@/lib/samples";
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
