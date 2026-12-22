import type { NextRequest } from "next/server";
import { parseCourtFilters } from "@/lib/catalog-params";
import { searchCourts } from "@/lib/data/catalog";
import { withLogging } from "@/lib/log";

/**
 * GET /api/courts?q=&sport=&city=&area=&min=&max=&sort=&cursor=
 * Public JSON search API (for a mobile app or partners). Same validation
 * and the same cached query as the /courts page, so both stay consistent.
 * Keyset pagination: pass the previous response's nextCursor as ?cursor=.
 * CDN caching: 60 s fresh, then stale-while-revalidate for 5 minutes.
 */
export const GET = withLogging("/api/courts", async (request: NextRequest) => {
  const filters = parseCourtFilters(Object.fromEntries(request.nextUrl.searchParams));
  const cursor = request.nextUrl.searchParams.get("cursor") ?? request.nextUrl.searchParams.get("after");
  if (cursor && !filters.after) {
    return Response.json({ error: "Invalid cursor for this sort order" }, { status: 400 });
  }
  const result = await searchCourts(filters);
  return Response.json(
    { filters, ...result },
    { headers: { "Cache-Control": "public, s-maxage=60, stale-while-revalidate=300" } },
  );
});
