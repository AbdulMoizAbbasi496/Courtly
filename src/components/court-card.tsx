import Image from "next/image";
import Link from "next/link";
import type { CourtCard as CourtCardData } from "@/lib/data/catalog";
import { formatPrice, formatRating } from "@/lib/format";

// Sport colour bands stand in for photos until owners upload images (Step 11).
// Pure CSS: no image bytes, so the catalogue's LCP stays small.
export const SPORT_STYLES: Record<string, string> = {
  padel: "from-sky-500 to-blue-700",
  futsal: "from-emerald-500 to-green-700",
  cricket: "from-amber-400 to-orange-600",
  badminton: "from-fuchsia-500 to-purple-700",
};

export function SportBanner({ sportSlug, sportName, className = "" }: { sportSlug: string; sportName: string; className?: string }) {
  return (
    <div
      className={`flex items-end bg-gradient-to-br p-3 text-white ${SPORT_STYLES[sportSlug] ?? "from-zinc-500 to-zinc-700"} ${className}`}
    >
      <span className="text-sm font-semibold uppercase tracking-wide drop-shadow">{sportName}</span>
    </div>
  );
}

/** Server Component: one court in a grid. */
export function CourtCard({ court }: { court: CourtCardData }) {
  const rating = formatRating(court.avgRating);
  return (
    <li className="overflow-hidden rounded-lg border border-zinc-200 transition hover:border-brand hover:shadow-sm">
      <Link href={`/courts/${court.id}`} className="flex h-full flex-col">
        {court.imageUrl ? (
          <div className="relative aspect-[16/7] bg-zinc-100">
            <Image src={court.imageUrl} alt={`${court.title} at ${court.venueName}`} fill sizes="(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw" className="object-cover" />
          </div>
        ) : (
          <SportBanner sportSlug={court.sportSlug} sportName={court.sportName} className="aspect-[16/7]" />
        )}
        <div className="flex flex-1 flex-col gap-1 p-3">
          <h3 className="font-semibold">{court.title}</h3>
          <p className="text-sm text-zinc-600">
            {court.venueName} · {court.locationName}, {court.cityName}
          </p>
          <div className="mt-auto flex items-center justify-between pt-2 text-sm">
            <span className="font-semibold">
              {formatPrice(court.pricePaisa)}
              <span className="font-normal text-zinc-500"> / hour</span>
            </span>
            {rating ? (
              <span aria-label={`Rated ${rating} out of 5 from ${court.reviewCount} reviews`}>
                ★ {rating} <span className="text-zinc-500">({court.reviewCount})</span>
              </span>
            ) : (
              <span className="text-zinc-500">New</span>
            )}
          </div>
        </div>
      </Link>
    </li>
  );
}

export function CourtGrid({ courts }: { courts: CourtCardData[] }) {
  return (
    <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {courts.map((court) => (
        <CourtCard key={court.id} court={court} />
      ))}
    </ul>
  );
}
