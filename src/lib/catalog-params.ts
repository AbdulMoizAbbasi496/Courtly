// Parses and validates the catalogue's URL query string. Pure function, no
// I/O, so it is safe on server and client and easy to unit-test.
import { rupeesToPaisa } from "@/lib/format";

export const SORTS = {
  recommended: "Recommended",
  price_asc: "Price: low to high",
  price_desc: "Price: high to low",
  rating: "Top rated",
  newest: "Newest",
} as const;
export type Sort = keyof typeof SORTS;

export const PAGE_SIZE = 12;
const SLUG = /^[a-z0-9-]{1,40}$/;

export type CourtFilters = {
  q: string;
  sport: string | null;
  city: string | null;
  area: string | null;
  minPaisa: number | null;
  maxPaisa: number | null;
  sort: Sort;
  page: number;
};

type RawParams = Record<string, string | string[] | undefined>;

const first = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);

export function parseCourtFilters(params: RawParams): CourtFilters {
  const q = (first(params.q) ?? "").trim().slice(0, 80);
  const slug = (key: string) => {
    const v = first(params[key])?.toLowerCase();
    return v && SLUG.test(v) ? v : null;
  };
  const sortParam = first(params.sort);
  const sort: Sort = sortParam && sortParam in SORTS ? (sortParam as Sort) : "recommended";
  const pageNum = Number(first(params.page));
  const page = Number.isInteger(pageNum) && pageNum >= 1 && pageNum <= 1000 ? pageNum : 1;

  let minPaisa = rupeesToPaisa(first(params.min));
  let maxPaisa = rupeesToPaisa(first(params.max));
  if (minPaisa !== null && maxPaisa !== null && minPaisa > maxPaisa) {
    [minPaisa, maxPaisa] = [maxPaisa, minPaisa];
  }

  const city = slug("city");
  return {
    q,
    sport: slug("sport"),
    city,
    area: city ? slug("area") : null, // an area only makes sense inside a city
    minPaisa,
    maxPaisa,
    sort,
    page,
  };
}

/** Builds a /courts URL from filters, dropping defaults so URLs stay short. */
export function courtsUrl(filters: Partial<CourtFilters>): string {
  const p = new URLSearchParams();
  if (filters.q) p.set("q", filters.q);
  if (filters.sport) p.set("sport", filters.sport);
  if (filters.city) p.set("city", filters.city);
  if (filters.area) p.set("area", filters.area);
  if (filters.minPaisa != null) p.set("min", String(filters.minPaisa / 100));
  if (filters.maxPaisa != null) p.set("max", String(filters.maxPaisa / 100));
  if (filters.sort && filters.sort !== "recommended") p.set("sort", filters.sort);
  if (filters.page && filters.page > 1) p.set("page", String(filters.page));
  const qs = p.toString();
  return qs ? `/courts?${qs}` : "/courts";
}
