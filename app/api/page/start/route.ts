import { startParse } from "@/lib/sarvam/document-ai";
import { overLimit } from "@/lib/server/limit";
import { fail, handle } from "@/lib/server/respond";
import { BOOK_LANGS, type BookLang } from "@/lib/types";

export const maxDuration = 60;
const MAX_BYTES = 4 * 1024 * 1024;

export const POST = (req: Request) => handle(async () => {
  const form = await req.formData().catch(() => null);
  const image = form?.get("image");
  const bookLang = form?.get("bookLang") as BookLang;
  if (!(image instanceof File) || !["image/jpeg", "image/png"].includes(image.type)
    || image.size === 0 || image.size > MAX_BYTES || !BOOK_LANGS.includes(bookLang)) {
    return fail("bad-request");
  }
  if (overLimit(req, "page", 20)) return fail("busy");
  return Response.json({ jobId: await startParse(image, bookLang) });
});
