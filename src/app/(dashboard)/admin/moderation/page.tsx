import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { DashboardSkeleton } from "@/components/skeletons";
import { EmptyState, PageHeading } from "@/components/ui";
import { requireSession } from "@/lib/auth";
import { getModerationQueue } from "@/lib/data/admin";
import { formatDate } from "@/lib/format";
import { removeListing, removeReview } from "../actions";

export const metadata: Metadata = { title: "Moderation" };

export default function ModerationPage(props: PageProps<"/admin/moderation">) {
  return (
    <Suspense fallback={<DashboardSkeleton />}>
      <Moderation searchParams={props.searchParams} />
    </Suspense>
  );
}

async function Moderation({ searchParams }: Pick<PageProps<"/admin/moderation">, "searchParams">) {
  await requireSession(["admin"], "/admin/moderation");
  const { q } = await searchParams;
  const query = typeof q === "string" ? q.trim().slice(0, 80) : "";
  const { listings, reviews } = await getModerationQueue(query);
  const remove = "text-sm text-red-700 hover:underline";

  return (
    <div className="flex flex-col gap-8">
      <PageHeading title="Moderation" />

      <section aria-labelledby="listings-heading" className="flex flex-col gap-3">
        <h2 id="listings-heading" className="text-lg font-semibold">Published listings</h2>
        <form className="flex gap-2">
          <label className="flex-1">
            <span className="sr-only">Search listings</span>
            <input name="q" type="search" defaultValue={query} placeholder="Court or venue name" className="w-full rounded-md border border-zinc-300 px-3 py-1.5 text-sm" />
          </label>
          <button type="submit" className="rounded-md bg-brand px-4 py-1.5 text-sm font-medium text-brand-foreground">Search</button>
        </form>
        {listings.length === 0 ? (
          <EmptyState>No published listings match.</EmptyState>
        ) : (
          <ul className="divide-y divide-zinc-200 rounded-lg border border-zinc-200">
            {listings.map((c) => (
              <li key={c.id} className="flex items-center justify-between gap-3 p-3 text-sm">
                <span>
                  <Link href={`/courts/${c.id}`} className="font-medium hover:underline">{c.title}</Link>
                  <span className="block text-xs text-zinc-600">{c.venue}, {c.city}</span>
                </span>
                <form action={removeListing.bind(null, c.id)}>
                  <button type="submit" className={remove} aria-label={`Unpublish ${c.title} at ${c.venue}`}>Unpublish</button>
                </form>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section aria-labelledby="reviews-heading" className="flex flex-col gap-3">
        <h2 id="reviews-heading" className="text-lg font-semibold">Latest reviews</h2>
        {reviews.length === 0 ? (
          <EmptyState>No reviews yet.</EmptyState>
        ) : (
          <ul className="divide-y divide-zinc-200 rounded-lg border border-zinc-200">
            {reviews.map((r) => (
              <li key={r.id} className="flex items-start justify-between gap-3 p-3 text-sm">
                <span>
                  <span className="font-medium">{r.rating}/5 · {r.author}</span>{" "}
                  <span className="text-zinc-600">on <Link href={`/courts/${r.courtId}`} className="underline">{r.title}</Link>, {formatDate(r.createdAt)}</span>
                  <span className="block text-zinc-700">{r.body}</span>
                </span>
                <form action={removeReview.bind(null, r.id)}>
                  <button type="submit" className={remove} aria-label={`Delete review by ${r.author}`}>Delete</button>
                </form>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
