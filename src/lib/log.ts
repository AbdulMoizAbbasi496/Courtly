/**
 * Structured logging (M4.4): one JSON object per line, so Vercel's log search
 * can filter by field (event, route, status, durationMs). Never log secrets,
 * passwords, cookies or email addresses.
 */
import type { NextRequest } from "next/server";

type Fields = Record<string, string | number | boolean | null | undefined>;
type Level = "info" | "warn" | "error";

export function log(level: Level, event: string, fields: Fields = {}) {
  console[level](JSON.stringify({ level, event, ...fields }));
}

const SLOW_MS = 1000;

/** Wraps a Route Handler: logs method, route, status and duration, and turns a crash into a JSON 500. */
export function withLogging<A extends unknown[]>(route: string, handler: (req: NextRequest, ...args: A) => Promise<Response>) {
  return async (req: NextRequest, ...args: A): Promise<Response> => {
    const requestId = req.headers.get("x-vercel-id") ?? undefined;
    const started = performance.now();
    const base = () => ({ method: req.method, route, durationMs: Math.round(performance.now() - started), requestId });
    try {
      const res = await handler(req, ...args);
      const fields = { ...base(), status: res.status };
      log(res.status >= 500 ? "error" : fields.durationMs > SLOW_MS ? "warn" : "info", "request", fields);
      return res;
    } catch (err) {
      log("error", "request", { ...base(), status: 500, error: err instanceof Error ? err.message : "unknown" });
      return Response.json({ error: "Something went wrong" }, { status: 500 });
    }
  };
}
