import type { NextRequest } from "next/server";
import { parseId } from "@/lib/ids";
import { log, withLogging } from "@/lib/log";

/** POST /api/courts/:id/view: page-view beacon sent by CourtViewTracker. Stores nothing personal. */
export const POST = withLogging("/api/courts/[id]/view", async (_req: NextRequest, ctx: RouteContext<"/api/courts/[id]/view">) => {
  const courtId = parseId((await ctx.params).id);
  if (courtId === null) return Response.json({ error: "Invalid court id" }, { status: 400 });
  log("info", "court_view", { courtId });
  return new Response(null, { status: 204 });
});
