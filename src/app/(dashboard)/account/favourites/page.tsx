import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { toggleFavourite } from "@/app/actions/player";
import { DashboardSkeleton } from "@/components/skeletons";
import { EmptyState, PageHeading } from "@/components/ui";
import { requireSession } from "@/lib/auth";
import { getFavourites } from "@/lib/data/player";
import { formatPrice } from "@/lib/format";

export const metadata: Metadata = { title: "Favourites" };

export default function FavouritesPage() {
  return (
    <Suspense fallback={<DashboardSkeleton />}>
      <Favourites />
    </Suspense>
  );
}

async function Favourites() {
  const session = await requireSession(undefined, "/account/favourites");
  const courts = await getFavourites(session.userId);
  return (
    <div className="flex flex-col gap-6">
      <PageHeading title="Favourites" />
      {courts.length === 0 ? (
        <EmptyState>No saved courts yet. Tap ♡ Save on any court.</EmptyState>
      ) : (
        <ul className="grid gap-3 sm:grid-cols-2">
          {courts.map((c) => (
            <li key={c.id} className="flex items-center justify-between gap-3 rounded-lg border border-zinc-200 p-4">
              <Link href={`/courts/${c.id}`} className="hover:underline">
                <span className="font-medium">{c.title}</span>
                <span className="block text-sm text-zinc-600">
                  {c.venueName} · {c.locationName} · {formatPrice(c.pricePaisa)}
                </span>
              </Link>
              <form action={toggleFavourite.bind(null, c.id)}>
                <button type="submit" className="text-sm text-red-700 hover:underline">
                  Remove
                </button>
              </form>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
