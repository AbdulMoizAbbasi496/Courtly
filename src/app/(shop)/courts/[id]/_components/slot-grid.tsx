"use client";

import Link from "next/link";
import { useState } from "react";
import useSWR from "swr";
import { formatDate, formatPrice, formatTime } from "@/lib/format";

type Slot = { id: number; startsAt: string; endsAt: string; pricePaisa: number; state: "available" | "booked" | "blocked" | "past" };
type SlotsResponse = { courtId: number; date: string; dates: string[]; slots: Slot[]; fetchedAt: string };

async function fetcher(url: string): Promise<SlotsResponse> {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Could not load slots (${res.status})`);
  return res.json();
}

/**
 * Live slot grid (client-side rendering). Availability changes with every
 * booking, so it is never part of the cached court page: SWR fetches it
 * from /api/courts/:id/slots, re-polls every 15 s and on window focus,
 * and keeps showing the previous day's grid while the next one loads.
 */
export function SlotGrid({ courtId }: { courtId: number }) {
  // null = "today" as decided by the server (avoids a client/server clock mismatch).
  const [date, setDate] = useState<string | null>(null);
  const [selected, setSelected] = useState<number[]>([]);
  const url = `/api/courts/${courtId}/slots${date ? `?date=${date}` : ""}`;
  const { data, error, isLoading, isValidating, mutate } = useSWR(url, fetcher, {
    refreshInterval: 15_000,
    revalidateOnFocus: true,
    keepPreviousData: true,
  });

  // A slot someone else just booked drops out of the selection on the next poll.
  const available = new Set(data?.slots.filter((s) => s.state === "available").map((s) => s.id));
  const chosen = selected.filter((id) => available.has(id));
  const total = data?.slots.filter((s) => chosen.includes(s.id)).reduce((sum, s) => sum + s.pricePaisa, 0) ?? 0;

  function pickDate(next: string) {
    setDate(next);
    setSelected([]);
  }

  function toggle(id: number) {
    setSelected((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  }

  return (
    <section aria-labelledby="slots-heading" className="flex flex-col gap-4">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 id="slots-heading" className="text-xl font-semibold">
          Available slots
        </h2>
        <span className="text-xs text-zinc-500" aria-live="polite">
          {isValidating && data ? "Refreshing…" : data ? `Updated ${formatTime(data.fetchedAt)}` : null}
        </span>
      </div>

      {data && (
        <div role="tablist" aria-label="Choose a day" className="flex gap-2 overflow-x-auto pb-1">
          {data.dates.map((d) => (
            <button
              key={d}
              type="button"
              role="tab"
              aria-selected={d === data.date}
              onClick={() => pickDate(d)}
              className={`shrink-0 rounded-md border px-3 py-1.5 text-sm ${
                d === data.date ? "border-brand bg-brand text-brand-foreground" : "border-zinc-300 hover:border-brand"
              }`}
            >
              {formatDate(`${d}T12:00:00+05:00`)}
            </button>
          ))}
        </div>
      )}

      {error && !data ? (
        <div role="alert" className="flex items-center gap-3 rounded-md border border-red-200 bg-red-50 p-3 text-sm text-red-800">
          Could not load slots.
          <button type="button" onClick={() => mutate()} className="font-medium underline">
            Try again
          </button>
        </div>
      ) : isLoading && !data ? (
        <div role="status" className="grid grid-cols-3 gap-2 sm:grid-cols-6">
          <span className="sr-only">Loading slots</span>
          {Array.from({ length: 12 }, (_, i) => (
            <div key={i} className="h-14 animate-pulse rounded-md bg-zinc-200" />
          ))}
        </div>
      ) : data && data.slots.length === 0 ? (
        <p className="rounded-md border border-dashed border-zinc-300 p-6 text-center text-sm text-zinc-600">
          No slots on this day.
        </p>
      ) : (
        data && (
          <ul className="grid grid-cols-3 gap-2 sm:grid-cols-6">
            {data.slots.map((slot) => {
              const isOpen = slot.state === "available";
              const isChosen = chosen.includes(slot.id);
              return (
                <li key={slot.id}>
                  <button
                    type="button"
                    disabled={!isOpen}
                    aria-pressed={isOpen ? isChosen : undefined}
                    onClick={() => toggle(slot.id)}
                    className={`flex h-14 w-full flex-col items-center justify-center rounded-md border text-sm ${
                      isChosen
                        ? "border-brand bg-brand text-brand-foreground"
                        : isOpen
                          ? "border-zinc-300 hover:border-brand"
                          : "cursor-not-allowed border-zinc-200 bg-zinc-100 text-zinc-400 line-through"
                    }`}
                  >
                    <span className="font-medium">{formatTime(slot.startsAt)}</span>
                    <span className="text-xs">
                      {isOpen ? formatPrice(slot.pricePaisa) : slot.state === "past" ? "Past" : "Booked"}
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        )
      )}

      <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-zinc-200 p-3">
        <p className="text-sm" aria-live="polite">
          {chosen.length === 0 ? (
            <span className="text-zinc-600">Pick one or more slots.</span>
          ) : (
            <>
              {chosen.length} {chosen.length === 1 ? "slot" : "slots"} · <strong>{formatPrice(total)}</strong>
            </>
          )}
        </p>
        {/* Booking itself (Server Action + atomic transaction) arrives in Steps 9-10. */}
        <Link
          href={`/login?next=/courts/${courtId}`}
          aria-disabled={chosen.length === 0}
          className={`rounded-md bg-brand px-4 py-2 text-sm font-medium text-brand-foreground hover:bg-emerald-800 ${
            chosen.length === 0 ? "pointer-events-none opacity-50" : ""
          }`}
        >
          Continue to book
        </Link>
      </div>
    </section>
  );
}
