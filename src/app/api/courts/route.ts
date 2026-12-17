import type { NextRequest } from "next/server";
import { parseCourtFilters } from "@/lib/catalog-params";
import { searchCourts } from "@/lib/data/catalog";

/**
 * GET /api/courts?q=&sport=&city=&area=&min=&max=&sort=&page=
 * Public JSON search API (for a mobile app or partners). Same validation
 * and the same cached query as the /courts page, so both stay consistent.
 * CDN caching: 60 s fresh, then stale-while-revalidate for 5 minutes.
 */
export async function GET(request: NextRequest) {
  const filters = parseCourtFilters(Object.fromEntries(request.nextUrl.searchParams));
  const result = await searchCourts(filters);
  return Response.json(
    { filters, ...result },
    { headers: { "Cache-Control": "public, s-maxage=60, stale-while-revalidate=300" } },
  );
}
