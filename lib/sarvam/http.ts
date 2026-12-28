import type { ErrorKind } from "../types";

export class SarvamError extends Error {
  constructor(readonly kind: ErrorKind, readonly product: string, readonly status?: number, detail = "") {
    super(`${product}: ${kind}${status ? ` (${status})` : ""}${detail ? ` ${detail}` : ""}`);
  }
}

// The override exists only so tests can point at scripts/mock-sarvam.ts.
const baseUrl = () => process.env.SARVAM_BASE_URL || "https://api.sarvam.ai";

export function apiKey(): string {
  const key = process.env.SARVAM_API_KEY?.trim();
  if (!key) throw new SarvamError("config", "Sarvam");
  return key;
}

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

const kindFor = (status: number): ErrorKind =>
  status === 401 || status === 403 ? "auth"
  : status === 402 ? "credits"
  : status === 429 || status === 503 ? "busy"
  : "failed";

/**
 * One call to Sarvam. Retries only when the request was turned away (429/503),
 * so nothing is billed twice. Errors carry the API's message, never the user's input.
 */
export async function sarvam<T>(
  product: string,
  path: string,
  init: { method?: "GET" | "POST"; json?: unknown; form?: () => FormData },
  timeoutMs = 20_000,
): Promise<T> {
  const headers: Record<string, string> = { "api-subscription-key": apiKey() };
  if (init.json !== undefined) headers["Content-Type"] = "application/json";

  for (let attempt = 0; ; attempt++) {
    let res: Response;
    try {
      res = await fetch(baseUrl() + path, {
        method: init.method ?? "POST",
        headers,
        body: init.form ? init.form() : init.json !== undefined ? JSON.stringify(init.json) : undefined,
        signal: AbortSignal.timeout(timeoutMs),
        cache: "no-store",
      });
      if (res.ok) return (await res.json()) as T;
    } catch (e) {
      throw new SarvamError("failed", product, undefined, e instanceof Error ? e.name : "");
    }
    const kind = kindFor(res.status);
    if (kind === "busy" && attempt < 2) {
      await wait(700 * 2 ** attempt);
      continue;
    }
    const body = await res.json().catch(() => null) as { error?: { code?: string; param?: string } } | null;
    throw new SarvamError(kind, product, res.status, [body?.error?.code, body?.error?.param].filter(Boolean).join(" "));
  }
}
