import type { NextRequest } from "next/server";
import { bookableDates, getCourtSlots } from "@/lib/data/slots";
import { parseDateParam } from "@/lib/format";
import { parseId } from "@/lib/ids";
import { withLogging } from "@/lib/log";

/**
 * GET /api/courts/:id/slots?date=YYYY-MM-DD
 *
 * Live availability for the court page's slot grid (polled by SWR).
 * Request-time and uncached (Cache-Control: no-store): it reads the query
 * string and must always show the current state of each slot.
 * Without ?date it answers for today (Karachi time).
 */
export const GET = withLogging("/api/courts/[id]/slots", async (request: NextRequest, ctx: RouteContext<"/api/courts/[id]/slots">) => {
  const courtId = parseId((await ctx.params).id);
  if (courtId === null) {
    return Response.json({ error: "Invalid court id" }, { status: 400 });
  }

  const dates = bookableDates();
  const requested = request.nextUrl.searchParams.get("date");
  const date = requested === null ? dates[0] : parseDateParam(requested);
  if (date === null || !dates.includes(date)) {
    return Response.json({ error: "Date must be within the next 7 days (YYYY-MM-DD)", dates }, { status: 400 });
  }

  const slots = await getCourtSlots(courtId, date);
  return Response.json(
    { courtId, date, dates, slots, fetchedAt: new Date().toISOString() },
    { headers: { "Cache-Control": "no-store" } },
  );
});
