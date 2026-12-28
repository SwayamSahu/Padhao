export type ParseBlock = { text?: string | null; layout_tag?: string | null; reading_order?: number | null };

/** Page furniture and picture descriptions aren't part of the story. */
const SKIP = /^(header|footer|footnote|page-?number|folio|image|photograph|chart|diagram|advertisement|signature)$/;

const MAX_LINES = 60;
const MAX_CHARS = 6000;

/** Document AI blocks -> clean sentences, in reading order. */
export function blocksToLines(blocks: ParseBlock[]): string[] {
  const lines = [...blocks]
    .sort((a, b) => (a.reading_order ?? 0) - (b.reading_order ?? 0))
    .filter((b) => !SKIP.test((b.layout_tag ?? "").toLowerCase().replace(/[_\s]+/g, "-")))
    .flatMap((b) => splitSentences(clean(b.text ?? "")));

  const kept: string[] = [];
  let chars = 0;
  for (const line of lines) {
    chars += line.length;
    if (kept.length >= MAX_LINES || chars > MAX_CHARS) break;
    kept.push(line);
  }
  return kept;
}

function clean(text: string): string {
  return text
    .replace(/<br\s*\/?>|<\/(p|tr|li|div)>/gi, "\n")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/g, " ").replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, "&")
    .replace(/^\s*(#{1,6}|[-*•])\s+/gm, "")
    .replace(/[*_]{2,}/g, "");
}

export function splitSentences(text: string): string[] {
  return text.split(/\n\s*\n/).flatMap((para) => {
    // A poem or list has line breaks but no full stops, so keep its own lines.
    const pieces = /[.!?।॥]/.test(para)
      ? para.replace(/\s*\n\s*/g, " ").split(/(?<=[.!?।॥]["'”’]?)\s+/)
      : para.split("\n");
    const out: string[] = [];
    for (const raw of pieces) {
      const piece = raw.replace(/\s+/g, " ").trim();
      if (!/[\p{L}\p{N}]/u.test(piece)) continue;
      // Glue "Mr." and "Dr." back onto the sentence they start.
      const prev = out.at(-1);
      if (prev && /(^|\s)(Mr|Mrs|Ms|Dr|St)\.$/.test(prev)) out[out.length - 1] = `${prev} ${piece}`;
      else out.push(piece);
    }
    return out;
  });
}

/** Enough text to ask three questions about? */
export const hasEnoughText = (lines: string[]) => lines.join(" ").length >= 40;
