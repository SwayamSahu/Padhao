import type { Verdict } from "./types";

/** Below this, the app never commits to "correct" or "not quite". Tune with real answers. */
export const MIN_PROBABILITY = 0.75;

/** Turns Prism's probabilities into what the parent is told. When in doubt: "unclear". */
export function decideVerdict(probabilities: Record<string, number>): {
  verdict: Verdict;
  probability: number;
} {
  const correct = probabilities.correct ?? 0;
  const incorrect = probabilities.incorrect ?? 0;
  if (correct >= MIN_PROBABILITY) return { verdict: "correct", probability: correct };
  if (incorrect >= MIN_PROBABILITY) return { verdict: "incorrect", probability: incorrect };
  return { verdict: "unclear", probability: Math.max(correct, incorrect) };
}

/** True when there is nothing worth judging: silence, noise, punctuation. */
export function isEmptyAnswer(transcript: string): boolean {
  return !/[\p{L}\p{N}]/u.test(transcript);
}
