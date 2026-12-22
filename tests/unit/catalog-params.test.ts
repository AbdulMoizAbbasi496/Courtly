import { describe, expect, it } from "vitest";
import { courtsUrl, decodeCursor, encodeCursor, parseCourtFilters } from "@/lib/catalog-params";

describe("parseCourtFilters", () => {
  it("applies defaults", () => {
    expect(parseCourtFilters({})).toEqual({
      q: "", sport: null, city: null, area: null, minPaisa: null, maxPaisa: null, sort: "recommended", page: 1, after: null,
    });
  });
  it("rejects invalid values instead of passing them to SQL", () => {
    const f = parseCourtFilters({ sport: "padel'; drop table", sort: "evil", page: "-3", min: "abc" });
    expect(f.sport).toBeNull();
    expect(f.sort).toBe("recommended");
    expect(f.page).toBe(1);
    expect(f.minPaisa).toBeNull();
  });
  it("ignores an area without a city and swaps min/max", () => {
    expect(parseCourtFilters({ area: "dha" }).area).toBeNull();
    const f = parseCourtFilters({ min: "5000", max: "1000" });
    expect([f.minPaisa, f.maxPaisa]).toEqual([100000, 500000]);
  });
  it("round-trips through courtsUrl", () => {
    const url = courtsUrl(parseCourtFilters({ q: "padel", city: "lahore", sort: "price_asc", page: "2" }));
    expect(url).toBe("/courts?q=padel&city=lahore&sort=price_asc&page=2");
  });
});

describe("keyset cursor", () => {
  it("round-trips and stays URL-safe", () => {
    const token = encodeCursor({ sort: "newest", keys: ["2026-12-16 10:20:30.123456+00"], id: 42 });
    expect(token).toMatch(/^[\w-]+$/);
    expect(decodeCursor(token, "newest")).toEqual({ sort: "newest", keys: ["2026-12-16 10:20:30.123456+00"], id: 42 });
  });
  it("rejects a cursor made for another sort, and forged values", () => {
    const token = encodeCursor({ sort: "price_asc", keys: [450000], id: 7 });
    expect(decodeCursor(token, "price_desc")).toBeNull();
    expect(decodeCursor("not-a-cursor", "price_asc")).toBeNull();
    const forged = encodeCursor({ sort: "newest", keys: ["now(); drop table users"], id: 1 });
    expect(decodeCursor(forged, "newest")).toBeNull();
    expect(parseCourtFilters({ sort: "newest", after: forged }).after).toBeNull();
  });
});
