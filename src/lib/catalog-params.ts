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
  /** Keyset cursor: "start after this court". Null = page 1, or an OFFSET jump to ?page=N. */
  after: string | null;
};

/**
 * Keyset cursor = the sort values and id of the last court on the page, as
 * base64url JSON. It carries the sort it was made for, so a cursor can never
 * be applied to a different order.
 */
export type Cursor = { sort: Sort; keys: (string | number)[]; id: number };

// Expected type of each sort key; anything else is rejected before it reaches SQL.
const CURSOR_KEYS: Record<Sort, ("number" | "string")[]> = {
  recommended: ["number"],
  price_asc: ["number"],
  price_desc: ["number"],
  rating: ["number", "number"],
  newest: ["string"],
};
const TIMESTAMP = /^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}(\.\d{1,6})?[+-]\d{2}(:\d{2})?$/;

export function encodeCursor(c: Cursor): string {
  return btoa(JSON.stringify([c.sort, c.id, ...c.keys])).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

export function decodeCursor(token: string | null | undefined, sort: Sort): Cursor | null {
  if (!token || token.length > 200) return null;
  try {
    const [cursorSort, id, ...keys] = JSON.parse(atob(token.replace(/-/g, "+").replace(/_/g, "/"))) as unknown[];
    const types = CURSOR_KEYS[sort];
    const valid =
      cursorSort === sort &&
      Number.isSafeInteger(id) &&
      (id as number) > 0 &&
      keys.length === types.length &&
      keys.every((k, i) => typeof k === types[i] && (typeof k !== "string" || TIMESTAMP.test(k)));
    return valid ? { sort, id: id as number, keys: keys as (string | number)[] } : null;
  } catch {
    return null;
  }
}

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
    after: decodeCursor(first(params.after) ?? first(params.cursor), sort) ? (first(params.after) ?? first(params.cursor))! : null,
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
  if (filters.after) p.set("after", filters.after);
  const qs = p.toString();
  return qs ? `/courts?${qs}` : "/courts";
}
