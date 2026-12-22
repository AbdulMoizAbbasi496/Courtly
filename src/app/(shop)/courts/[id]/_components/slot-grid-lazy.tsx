"use client";

import dynamic from "next/dynamic";

/**
 * Loads the slot grid (SWR, booking form: the largest client bundle in the
 * app) after the page is interactive. The grid never had server-rendered
 * slots, only a skeleton, so the visitor sees the same thing sooner.
 * Client Component because next/dynamic only allows ssr: false here.
 */
export const SlotGridLazy = dynamic(() => import("./slot-grid").then((m) => m.SlotGrid), {
  ssr: false,
  loading: () => (
    <section aria-label="Available slots" className="flex flex-col gap-4">
      <h2 className="text-xl font-semibold">Available slots</h2>
      <div role="status" className="grid grid-cols-3 gap-2 sm:grid-cols-6">
        <span className="sr-only">Loading slots</span>
        {Array.from({ length: 12 }, (_, i) => (
          <div key={i} className="h-14 animate-pulse rounded-md bg-zinc-200" />
        ))}
      </div>
    </section>
  ),
});
