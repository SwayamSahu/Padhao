import type { AnswerResult, BookLang, Clip, ErrorKind, Grading, Lesson, LocalePack, ParentLang, ReadingResult, TeacherAnswer } from "../types";

/** What can go wrong as seen from the phone: a server reply, or no connection at all. */
export type Trouble = ErrorKind | "offline";
/** Steps of reading a photographed page, shown while the parent waits. */
export type Stage = 0 | 1 | 2;

export class ApiError extends Error {
  constructor(readonly kind: Trouble) { super(kind); }
}

async function call(path: string, init?: RequestInit): Promise<Response> {
  const res = await fetch(path, init).catch(() => { throw new ApiError("offline"); });
  if (res.ok) return res;
  const body = await res.json().catch(() => null) as { error?: ErrorKind } | null;
  throw new ApiError(body?.error ?? "failed");
}

const post = (body: unknown): RequestInit => ({
  method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body),
});

export const getLocale = async (lang: ParentLang): Promise<LocalePack> =>
  (await call(`/api/locale?lang=${encodeURIComponent(lang)}`)).json();

export const getLibraryLesson = async (id: string, lang: ParentLang): Promise<Lesson> =>
  (await call("/api/library", post({ id, lang }))).json();

/** Phone photos are huge. Shrink to what OCR needs, and well under the upload limit. */
async function shrink(photo: File): Promise<Blob> {
  const bitmap = await createImageBitmap(photo, { imageOrientation: "from-image" }).catch(() => null);
  if (!bitmap) return photo;
  const scale = Math.min(1, 2000 / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  canvas.getContext("2d")!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  return new Promise((resolve) => canvas.toBlob((b) => resolve(b ?? photo), "image/jpeg", 0.85));
}

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** Photo -> lesson. Document AI is a background job, so poll until the page is read. */
export async function makeLesson(
  photo: File, bookLang: BookLang, parentLang: ParentLang, cancelled: () => boolean,
  onStage: (stage: Stage) => void = () => {},
): Promise<Lesson> {
  onStage(0);
  const form = new FormData();
  form.append("image", await shrink(photo), "page.jpg");
  form.append("bookLang", bookLang);
  const { jobId } = await (await call("/api/page/start", { method: "POST", body: form })).json();

  onStage(1);
  for (const deadline = Date.now() + 150_000; ;) {
    await wait(2000);
    if (cancelled()) throw new ApiError("failed");
    const { state } = await (await call(`/api/page/status?jobId=${encodeURIComponent(jobId)}`)).json();
    if (state === "done") break;
    if (state === "failed") throw new ApiError("no-text");
    if (Date.now() > deadline) throw new ApiError("failed");
  }
  onStage(2);
  return (await call("/api/lesson", post({ jobId, bookLang, parentLang }))).json();
}

export async function checkAnswer(audio: Blob, grading: Grading): Promise<AnswerResult> {
  const form = new FormData();
  form.append("audio", audio, "answer");
  form.append("grading", JSON.stringify(grading));
  return (await call("/api/answer", { method: "POST", body: form })).json();
}

/** Checks one sentence the child read aloud. `part` is its place within the line. */
export async function checkReading(audio: Blob, line: Clip, part: number): Promise<ReadingResult> {
  const form = new FormData();
  form.append("audio", audio, "reading");
  form.append("line", JSON.stringify(line));
  form.append("part", String(part));
  return (await call("/api/read", { method: "POST", body: form })).json();
}

/** Any question of the lesson carries its whole page, so one is enough to ask about it. */
export async function askTeacher(audio: Blob, grading: Grading, lang: ParentLang): Promise<TeacherAnswer> {
  const form = new FormData();
  form.append("audio", audio, "question");
  form.append("grading", JSON.stringify(grading));
  form.append("lang", lang);
  return (await call("/api/ask", { method: "POST", body: form })).json();
}

export const fetchSpeech = async (clip: unknown): Promise<Blob> => (await call("/api/speak", post(clip))).blob();
