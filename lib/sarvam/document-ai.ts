import type { BookLang } from "../types";
import { blocksToLines, type ParseBlock } from "../text";
import { sarvam } from "./http";

/** Starts reading a page. Document AI is async: poll with `parseStatus`. */
export async function startParse(image: Blob, language: BookLang): Promise<string> {
  const { job_id } = await sarvam<{ job_id: string }>("Document AI", "/doc-ai/v1/job/parse", {
    form: () => {
      const form = new FormData();
      form.append("file", image, image.type === "image/png" ? "page.png" : "page.jpg");
      form.append("language", language);
      form.append("output_format", "md");
      return form;
    },
  }, 30_000);
  return job_id;
}

export type JobState = "working" | "done" | "failed";

export async function parseStatus(jobId: string): Promise<JobState> {
  const { status } = await sarvam<{ status: string }>(
    "Document AI", `/doc-ai/v1/job/${encodeURIComponent(jobId)}/status`, { method: "GET" });
  if (status === "completed" || status === "partially_completed") return "done";
  return status === "failed" || status === "rejected" ? "failed" : "working";
}

export async function parseLines(jobId: string): Promise<string[]> {
  const result = await sarvam<{ documents?: { pages?: { blocks?: ParseBlock[] }[] }[] }>(
    "Document AI", `/doc-ai/v1/job/${encodeURIComponent(jobId)}/results`, { method: "GET" });
  return (result.documents ?? []).flatMap((d) => d.pages ?? []).flatMap((p) => blocksToLines(p.blocks ?? []));
}
