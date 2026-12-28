import { SarvamError } from "../sarvam/http";
import type { ErrorKind } from "../types";

const STATUS: Record<ErrorKind, number> = {
  "bad-request": 400, "no-text": 422, busy: 429, config: 503, auth: 503, credits: 503, failed: 502,
};

export const fail = (kind: ErrorKind) => Response.json({ error: kind }, { status: STATUS[kind] });

/** Maps errors to a safe code. Logs the product and status only, never text or audio. */
export async function handle(work: () => Promise<Response>): Promise<Response> {
  try {
    return await work();
  } catch (e) {
    if (e instanceof SarvamError) {
      console.error(e.message);
      return fail(e.kind);
    }
    console.error("Unexpected error:", e instanceof Error ? e.name : typeof e);
    return fail("failed");
  }
}
