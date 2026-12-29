import { parseStatus } from "@/lib/sarvam/document-ai";
import { overLimit } from "@/lib/server/limit";
import { fail, handle } from "@/lib/server/respond";
import { isJobId } from "@/lib/server/job-id";

export const GET = (req: Request) => handle(async () => {
  const jobId = new URL(req.url).searchParams.get("jobId");
  if (!isJobId(jobId)) return fail("bad-request");
  if (overLimit(req, "page-status", 1800)) return fail("busy");
  return Response.json({ state: await parseStatus(jobId) });
});
