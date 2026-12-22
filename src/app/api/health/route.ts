import { sql } from "drizzle-orm";
import { connection } from "next/server";
import { db } from "@/db";
import { withLogging } from "@/lib/log";

/**
 * GET /api/health: uptime monitors call this. Checks the database round trip.
 * 200 { ok: true, dbMs } when healthy, 503 when the database is unreachable.
 */
export const GET = withLogging("/api/health", async () => {
  await connection(); // always run at request time
  const started = performance.now();
  try {
    await db.execute(sql`select 1`);
    return Response.json(
      { ok: true, dbMs: Math.round(performance.now() - started), time: new Date().toISOString() },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch {
    return Response.json({ ok: false }, { status: 503, headers: { "Cache-Control": "no-store" } });
  }
});
