import { describe, expect, it } from "vitest";
import { courtsUrl, parseCourtFilters } from "@/lib/catalog-params";

describe("parseCourtFilters", () => {
  it("applies defaults", () => {
    expect(parseCourtFilters({})).toEqual({
      q: "", sport: null, city: null, area: null, minPaisa: null, maxPaisa: null, sort: "recommended", page: 1,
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
