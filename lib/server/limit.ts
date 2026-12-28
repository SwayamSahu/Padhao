const HOUR = 60 * 60 * 1000;
const scale = () => Math.max(1, Number(process.env.RATE_LIMIT_SCALE) || 1);
const seen = new Map<string, { count: number; resetAt: number }>();

/**
 * Per-visitor hourly cap to protect credits. Kept in memory, so on Vercel it
 * applies per running instance: a speed bump, not a hard budget.
 * Everyone on one Wi-Fi shares an address, so raise RATE_LIMIT_SCALE for a live event.
 */
export function overLimit(req: Request, action: string, perHour: number): boolean {
  const now = Date.now();
  if (seen.size > 5000) for (const [k, v] of seen) if (v.resetAt < now) seen.delete(k);
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0].trim() ?? "local";
  const key = `${action}:${ip}`;
  const entry = seen.get(key);
  if (!entry || entry.resetAt < now) {
    seen.set(key, { count: 1, resetAt: now + HOUR });
    return false;
  }
  return ++entry.count > perHour * scale();
}
