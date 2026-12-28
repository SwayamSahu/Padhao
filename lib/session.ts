import type { Verdict } from "./types";

export type Outcome = "understood" | "missed" | "unclear";

/** What the phone tells the parent to do after an answer. */
export type Coaching = "praise" | "reread" | "explain" | "reveal";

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
 * One re-read if the answer was wrong, one re-explain if it was unclear.
 * The second time the same thing happens, the phone shares the answer and moves on.
 */
export function judge(s: Session, verdict: Verdict): { session: Session; coaching: Coaching } {
  if (verdict === "correct") return { session: settle(s, "understood"), coaching: "praise" };
  if (!s.tried.includes(verdict)) {
    return {
      session: { ...s, tried: [...s.tried, verdict] },
      coaching: verdict === "incorrect" ? "reread" : "explain",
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
