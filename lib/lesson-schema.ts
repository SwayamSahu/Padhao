import { z } from "zod";

const sentence = z.string().trim().min(3).max(400);

const draft = z.object({
  summary: z.string().trim().min(10).max(700),
  questions: z.array(z.object({
    question: sentence,
    expected_answer: sentence.min(1),
    evidence_line: z.number().int().min(1),
    hint: sentence.optional(),
    reveal: sentence,
    learned: sentence,
  })).length(3),
});
export type LessonDraft = z.infer<typeof draft>;

/** Validates 105B's lesson, including that every question points at a real line. */
export function parseLessonDraft(raw: string, lineCount: number): LessonDraft | null {
  let json: unknown;
  try {
    json = JSON.parse(raw.replace(/^\s*```(?:json)?|```\s*$/g, ""));
  } catch {
    return null;
  }
  const result = draft.safeParse(json);
  if (!result.success) return null;
  return result.data.questions.every((q) => q.evidence_line <= lineCount) ? result.data : null;
}

const reply = z.object({ on_page: z.boolean(), answer: z.string().trim().max(600) });

/** Validates a teacher answer. `answer` is null when the page does not cover the question. */
export function parseTeacherReply(raw: string): { answer: string | null } | null {
  let json: unknown;
  try { json = JSON.parse(raw.replace(/^\s*```(?:json)?|```\s*$/g, "")); } catch { return null; }
  const { data } = reply.safeParse(json);
  if (!data || (data.on_page && !data.answer)) return null;
  return { answer: data.on_page ? data.answer : null };
}

const str = { type: "string" } as const;
/** The same shape, in the JSON Schema form the chat API enforces. */
export const lessonJsonSchema = {
  type: "object",
  additionalProperties: false,
  required: ["summary", "questions"],
  properties: {
    summary: str,
    questions: {
      type: "array", minItems: 3, maxItems: 3,
      items: {
        type: "object",
        additionalProperties: false,
        required: ["question", "expected_answer", "evidence_line", "hint", "reveal", "learned"],
        properties: {
          question: str, expected_answer: str, evidence_line: { type: "integer" }, hint: str, reveal: str, learned: str,
        },
      },
    },
  },
};

export const teacherJsonSchema = {
  type: "object",
  additionalProperties: false,
  required: ["on_page", "answer"],
  properties: { on_page: { type: "boolean" }, answer: str },
};
