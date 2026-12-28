import type { Verdict } from "./types";

export type Outcome = "understood" | "missed" | "unclear";

/** What the phone tells the parent to do after an answer. */
export type Coaching = "praise" | "hint" | "reread" | "explain" | "reveal";

export type Session = {
  index: number;
  total: number;
  outcomes: Outcome[];
  /** Verdicts already used up on the current question. */
  tried: Verdict[];
};

export const startSession = (total: number): Session => ({
  index: 0, total, outcomes: [], tried: [],
});

/**
 * A wrong answer gets a clue (when there is one), then a re-read. An unclear one gets
 * a re-explain. After that the phone shares the answer and moves on.
 */
export function judge(s: Session, verdict: Verdict, hasHint = false): { session: Session; coaching: Coaching } {
  if (verdict === "correct") return { session: settle(s, "understood"), coaching: "praise" };
  const before = s.tried.filter((v) => v === verdict).length;
  const hinting = hasHint && verdict === "incorrect";
  if (before < (hinting ? 2 : 1)) {
    return {
      session: { ...s, tried: [...s.tried, verdict] },
      coaching: verdict !== "incorrect" ? "explain" : hinting && before === 0 ? "hint" : "reread",
    };
  }
  return { session: settle(s, verdict === "incorrect" ? "missed" : "unclear"), coaching: "reveal" };
}

const settle = (s: Session, outcome: Outcome): Session => ({
  ...s, outcomes: [...s.outcomes, outcome], tried: [],
});

/** Moves on after a settled question. Returns null when all questions are done. */
export function nextQuestion(s: Session): Session | null {
  return s.index + 1 < s.total ? { ...s, index: s.index + 1, tried: [] } : null;
}

export function finishPhrase(outcomes: Outcome[]): "finishAll" | "finishSome" | "finishNone" {
  const n = outcomes.filter((o) => o === "understood").length;
  if (n === outcomes.length) return "finishAll";
  return n > 0 ? "finishSome" : "finishNone";
}
