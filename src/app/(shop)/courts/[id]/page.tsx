import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { SportBanner } from "@/components/court-card";
import { DetailSkeleton } from "@/components/skeletons";
import { getCourt, getCourtReviews, getPopularCourtIds } from "@/lib/data/catalog";
import { formatDate, formatPrice, formatRating } from "@/lib/format";
import { parseId } from "@/lib/ids";
import { absoluteUrl } from "@/lib/site";
import { SlotGridLazy } from "./_components/slot-grid-lazy";
import { FavouriteButton, ReviewForm } from "./_components/court-actions";
import { getSession } from "@/lib/auth";
import { getReviewEligibility, isFavourite } from "@/lib/data/player";

/**
 * Court details. Three rendering strategies on one page:
 * 1. Court info: getCourt() is "use cache" (cacheLife hours) tagged
 *    "court:<id>", refreshed on demand when the owner edits the court (ISR
 *    + on-demand revalidation).
 * 2. Slot grid: client-side rendering with SWR polling (live data).
 * 3. Reviews: streamed at request time inside their own <Suspense>, so the
 *    rest of the page is shown first.
 */
export async function generateMetadata(props: PageProps<"/courts/[id]">): Promise<Metadata> {
  const id = parseId((await props.params).id);
  const court = id === null ? null : await getCourt(id);
  if (!court) return { title: "Court not found", robots: { index: false } };
  const title = `${court.title} at ${court.venueName}, ${court.locationName}`;
  const description = `Book ${court.sportName.toLowerCase()} at ${court.venueName}, ${court.locationName}, ${court.cityName}. From ${formatPrice(court.pricePaisa)} per hour. See live slots and book online.`;
  return {
    title,
    description,
    alternates: { canonical: `/courts/${court.id}` },
    openGraph: { images: "/opengraph-image", title, description, url: `/courts/${court.id}`, type: "website" },
  };
}

/**
 * Pre-builds the most reviewed courts, so their HTML (metadata included) is
 * complete in the first response. Other courts are rendered on their first
 * visit and then served from the cache.
 */
export async function generateStaticParams() {
  return (await getPopularCourtIds()).map((id) => ({ id: String(id) }));
}

export default function CourtPage(props: PageProps<"/courts/[id]">) {
  return (
    <Suspense fallback={<DetailSkeleton />}>
      <CourtDetails params={props.params} />
    </Suspense>
  );
}

async function CourtDetails({ params }: Pick<PageProps<"/courts/[id]">, "params">) {
  const courtId = parseId((await params).id);
  if (courtId === null) notFound();
  const court = await getCourt(courtId);
  if (!court) notFound();

  const rating = formatRating(court.avgRating);
  const [citySlug, areaSlug] = court.locationPath.split("/");
  const hours = (h: number) => (h === 24 ? "midnight" : `${h % 12 || 12} ${h < 12 ? "am" : "pm"}`);

  return (
    <article className="flex flex-col gap-8">
      <script
        type="application/ld+json"
        // JSON-LD for rich results; "<" escaped so data cannot close the script tag.
        dangerouslySetInnerHTML={{
          __html: JSON.stringify({
            "@context": "https://schema.org",
            "@type": "SportsActivityLocation",
            name: `${court.title} - ${court.venueName}`,
            description: court.description,
            url: absoluteUrl(`/courts/${court.id}`),
            sport: court.sportName,
            address: { "@type": "PostalAddress", streetAddress: court.venueAddress, addressLocality: court.cityName, addressCountry: "PK" },
            ...(court.venuePhone && { telephone: court.venuePhone }),
            priceRange: formatPrice(court.pricePaisa),
            ...(court.avgRating != null && {
              aggregateRating: { "@type": "AggregateRating", ratingValue: Number(court.avgRating.toFixed(1)), reviewCount: court.reviewCount },
            }),
          }).replace(/</g, "\\u003c"),
        }}
      />
      <nav aria-label="Breadcrumb" className="text-sm text-zinc-600">
        <ol className="flex flex-wrap gap-1">
          <li>
            <Link href={`/explore/${citySlug}`} className="hover:underline">
              {court.cityName}
            </Link>{" "}
            /
          </li>
          <li>
            <Link href={`/explore/${citySlug}/${areaSlug}`} className="hover:underline">
              {court.locationName}
            </Link>{" "}
            /
          </li>
          <li>
            <Link href={`/venues/${court.venueSlug}`} className="hover:underline">
              {court.venueName}
            </Link>
          </li>
        </ol>
      </nav>

      <div className="grid gap-6 md:grid-cols-[3fr_2fr]">
        {court.images.length > 0 ? (
          <div className="flex flex-col gap-2">
            <div className="relative aspect-video overflow-hidden rounded-lg bg-zinc-100">
              {/* LCP image: loaded eagerly with high priority */}
              <Image src={court.images[0].url} alt={court.title} fill priority sizes="(min-width: 768px) 60vw, 100vw" className="object-cover" />
            </div>
            {court.images.length > 1 && (
              <ul className="grid grid-cols-4 gap-2">
                {court.images.slice(1).map((img) => (
                  <li key={img.position} className="relative aspect-video overflow-hidden rounded-md bg-zinc-100">
                    <Image src={img.url} alt="" fill sizes="15vw" className="object-cover" />
                  </li>
                ))}
              </ul>
            )}
          </div>
        ) : (
          <SportBanner sportSlug={court.sportSlug} sportName={court.sportName} className="aspect-video rounded-lg" />
        )}
        <div className="flex flex-col gap-3">
          <div className="flex items-start justify-between gap-3">
            <h1 className="text-3xl font-bold tracking-tight">{court.title}</h1>
            <Suspense fallback={null}>
              <Favourite courtId={court.id} />
            </Suspense>
          </div>
          <p className="text-zinc-600">
            <Link href={`/venues/${court.venueSlug}`} className="font-medium text-foreground hover:underline">
              {court.venueName}
            </Link>{" "}
            · {court.locationName}, {court.cityName}
          </p>
          <p className="text-2xl font-semibold">
            {formatPrice(court.pricePaisa)}
            <span className="text-base font-normal text-zinc-500"> / hour off-peak</span>
          </p>
          <p className="text-sm text-zinc-600">
            {rating ? `★ ${rating} from ${court.reviewCount} reviews` : "No reviews yet"}
          </p>
          <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-sm">
            <dt className="text-zinc-500">Surface</dt>
            <dd className="capitalize">{court.surface ?? "—"}</dd>
            <dt className="text-zinc-500">Setting</dt>
            <dd>{court.indoor ? "Indoor" : "Outdoor"}</dd>
            <dt className="text-zinc-500">Slot length</dt>
            <dd>{court.slotMinutes} minutes</dd>
            <dt className="text-zinc-500">Hours</dt>
            <dd>
              {hours(court.opensAt)} – {hours(court.closesAt)} (weekends from 9 am)
            </dd>
            <dt className="text-zinc-500">Address</dt>
            <dd>{court.venueAddress}</dd>
          </dl>
          <p className="text-sm text-zinc-700">{court.description}</p>
          <p className="text-xs text-zinc-500">Peak hours (after 7 pm and weekends) cost 20% more.</p>
        </div>
      </div>

      <SlotGridLazy courtId={court.id} />

      <Suspense fallback={<ReviewsSkeleton />}>
        <Reviews courtId={court.id} />
      </Suspense>
    </article>
  );
}

/** Per-user: reads the session cookie, so it streams separately. */
async function Favourite({ courtId }: { courtId: number }) {
  const session = await getSession();
  if (!session || session.role !== "player") return null;
  return <FavouriteButton courtId={courtId} saved={await isFavourite(session.userId, courtId)} />;
}

async function ReviewBox({ courtId }: { courtId: number }) {
  const session = await getSession();
  if (!session || session.role !== "player") return null;
  const eligibility = await getReviewEligibility(session.userId, courtId);
  if (!eligibility?.played) return <p className="text-sm text-zinc-500">You can review this court after you have played here.</p>;
  return <ReviewForm courtId={courtId} rating={eligibility.rating} body={eligibility.body} />;
}

async function Reviews({ courtId }: { courtId: number }) {
  await connection(); // explicitly request-time: never prerendered or cached
  const reviews = await getCourtReviews(courtId);
  return (
    <section aria-labelledby="reviews-heading" className="flex flex-col gap-3">
      <h2 id="reviews-heading" className="text-xl font-semibold">
        Reviews
      </h2>
      <Suspense fallback={null}>
        <ReviewBox courtId={courtId} />
      </Suspense>
      {reviews.length === 0 ? (
        <p className="text-sm text-zinc-600">No reviews yet. Play here and be the first.</p>
      ) : (
        <ul className="flex flex-col divide-y divide-zinc-200 rounded-lg border border-zinc-200">
          {reviews.map((r) => (
            <li key={r.id} className="flex flex-col gap-1 p-3">
              <p className="text-sm">
                <span aria-label={`${r.rating} out of 5`}>{"★".repeat(r.rating)}{"☆".repeat(5 - r.rating)}</span>{" "}
                <span className="font-medium">{r.author}</span>{" "}
                <span className="text-zinc-500">· {formatDate(r.createdAt)}</span>
              </p>
              <p className="text-sm text-zinc-700">{r.body}</p>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

function ReviewsSkeleton() {
  return (
    <div role="status" className="flex flex-col gap-2">
      <span className="sr-only">Loading reviews</span>
      <div className="h-6 w-28 animate-pulse rounded-md bg-zinc-200" />
      <div className="h-16 animate-pulse rounded-md bg-zinc-200" />
      <div className="h-16 animate-pulse rounded-md bg-zinc-200" />
    </div>
  );
}
