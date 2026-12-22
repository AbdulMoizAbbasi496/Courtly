import Link from "next/link";
import { courtsUrl, SORTS, type CourtFilters } from "@/lib/catalog-params";
import type { LocationNode } from "@/lib/data/catalog";

/**
 * Catalogue filters as a plain GET form (Server Component): works without
 * JavaScript, and every filter combination is a shareable, crawlable URL.
 * Submitting resets to page 1 because "page" is not a field.
 */
export function CourtFiltersForm({
  filters,
  sports,
  locations,
}: {
  filters: CourtFilters;
  sports: { slug: string; name: string }[];
  locations: LocationNode[];
}) {
  const cities = locations.filter((l) => l.depth === 0);
  const city = cities.find((c) => c.slug === filters.city);
  const areas = city ? locations.filter((l) => l.parentId === city.id) : [];
  const field = "rounded-md border border-zinc-300 bg-white px-2 py-1.5 text-sm";

  return (
    <form action="/courts" className="flex flex-wrap items-end gap-3 rounded-lg border border-zinc-200 p-3">
      {filters.q && <input type="hidden" name="q" value={filters.q} />}
      <label className="flex flex-col gap-1 text-xs font-medium text-zinc-600">
        Sport
        <select name="sport" defaultValue={filters.sport ?? ""} className={field}>
          <option value="">All sports</option>
          {sports.map((s) => (
            <option key={s.slug} value={s.slug}>
              {s.name}
            </option>
          ))}
        </select>
      </label>
      <label className="flex flex-col gap-1 text-xs font-medium text-zinc-600">
        City
        <select name="city" defaultValue={filters.city ?? ""} className={field}>
          <option value="">All cities</option>
          {cities.map((c) => (
            <option key={c.slug} value={c.slug}>
              {c.name}
            </option>
          ))}
        </select>
      </label>
      {areas.length > 0 && (
        <label className="flex flex-col gap-1 text-xs font-medium text-zinc-600">
          Area
          <select name="area" defaultValue={filters.area ?? ""} className={field}>
            <option value="">All of {city?.name}</option>
            {areas.map((a) => (
              <option key={a.slug} value={a.slug}>
                {a.name}
              </option>
            ))}
          </select>
        </label>
      )}
      <label className="flex flex-col gap-1 text-xs font-medium text-zinc-600">
        Min Rs
        <input
          name="min"
          type="number"
          inputMode="numeric"
          min={0}
          step={100}
          defaultValue={filters.minPaisa != null ? filters.minPaisa / 100 : ""}
          className={`${field} w-24`}
        />
      </label>
      <label className="flex flex-col gap-1 text-xs font-medium text-zinc-600">
        Max Rs
        <input
          name="max"
          type="number"
          inputMode="numeric"
          min={0}
          step={100}
          defaultValue={filters.maxPaisa != null ? filters.maxPaisa / 100 : ""}
          className={`${field} w-24`}
        />
      </label>
      <label className="flex flex-col gap-1 text-xs font-medium text-zinc-600">
        Sort
        <select name="sort" defaultValue={filters.sort} className={field}>
          {Object.entries(SORTS).map(([value, label]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </select>
      </label>
      <button type="submit" className="rounded-md bg-brand px-4 py-1.5 text-sm font-medium text-brand-foreground hover:bg-emerald-800">
        Apply
      </button>
      <Link href={courtsUrl({ q: filters.q })} className="py-1.5 text-sm text-zinc-600 underline-offset-2 hover:underline">
        Clear filters
      </Link>
    </form>
  );
}

/** Next uses the keyset cursor; Previous is a numbered page (the browser's Back button also works). */
export function Pagination({ filters, pageCount, nextCursor }: { filters: CourtFilters; pageCount: number; nextCursor: string | null }) {
  if (pageCount <= 1) return null;
  const { page } = filters;
  const link = "rounded-md border border-zinc-300 px-3 py-1.5 text-sm hover:border-brand";
  return (
    <nav aria-label="Pagination" className="flex items-center justify-center gap-3">
      {page > 1 ? (
        <Link href={courtsUrl({ ...filters, page: page - 1, after: null })} className={link} rel="prev">
          ← Previous
        </Link>
      ) : (
        <span className={`${link} pointer-events-none opacity-40`} aria-disabled="true">
          ← Previous
        </span>
      )}
      <span className="text-sm text-zinc-600">
        Page {page} of {pageCount}
      </span>
      {nextCursor ? (
        <Link href={courtsUrl({ ...filters, page: page + 1, after: nextCursor })} className={link} rel="next">
          Next →
        </Link>
      ) : (
        <span className={`${link} pointer-events-none opacity-40`} aria-disabled="true">
          Next →
        </span>
      )}
    </nav>
  );
}
