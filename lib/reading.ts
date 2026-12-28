import type { ReadingResult } from "./types";

/** Speech recognition mishears children, so most of a sentence is enough. */
export const GOOD_READING = 0.7;

const normal = (word: string) => word.normalize("NFKC").toLowerCase().replace(/[^\p{L}\p{M}\p{N}]/gu, "");

function distance(a: string[], b: string[]): number {
  let row = b.map((_, i) => i + 1);
  row.unshift(0);
  for (let i = 1; i <= a.length; i++) {
    const next = [i];
    for (let j = 1; j <= b.length; j++) {
      next[j] = Math.min(next[j - 1] + 1, row[j] + 1, row[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    }
    row = next;
  }
  return row[b.length];
}

/** Close enough to be the same word: about one letter in three may differ. */
export function soundsLike(a: string, b: string): boolean {
  if (a === b) return true;
  const [x, y] = [[...a], [...b]];
  return distance(x, y) <= Math.floor(Math.max(x.length, y.length) / 3);
}

/** Lines up what was heard with the sentence, in order, and marks each printed word. */
export function compareReading(sentence: string, transcript: string): ReadingResult {
  const words = sentence.split(/\s+/).filter(Boolean);
  const wanted = words.map(normal);
  const heard = transcript.split(/\s+/).map(normal).filter(Boolean);
  // Longest common subsequence, so repeated or extra words do no harm.
  const best = Array.from({ length: wanted.length + 1 }, () => new Array<number>(heard.length + 1).fill(0));
  const same = wanted.map((w) => heard.map((h) => w !== "" && soundsLike(w, h)));
  for (let i = wanted.length - 1; i >= 0; i--) {
    for (let j = heard.length - 1; j >= 0; j--) {
      best[i][j] = same[i][j] ? best[i + 1][j + 1] + 1 : Math.max(best[i + 1][j], best[i][j + 1]);
    }
  }
  const matched = wanted.map((w) => w === "");
  for (let i = 0, j = 0; i < wanted.length && j < heard.length;) {
    if (same[i][j]) { matched[i] = true; i++; j++; }
    else if (best[i + 1][j] >= best[i][j + 1]) i++;
    else j++;
  }
  const total = wanted.filter(Boolean).length;
  const read = wanted.filter((w, i) => w && matched[i]).length;
  return {
    status: heard.length === 0 ? "unheard" : read >= total * GOOD_READING ? "good" : "again",
    words: words.map((text, i) => ({ text, read: matched[i] })),
  };
}
