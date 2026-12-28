export const isJobId = (v: unknown): v is string => typeof v === "string" && /^[\w-]{8,128}$/.test(v);
