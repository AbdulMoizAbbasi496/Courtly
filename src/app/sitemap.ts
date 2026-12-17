import type { MetadataRoute } from "next";
import { getLocations, getSitemapData, getSports } from "@/lib/data/catalog";
import { helpTopics } from "@/lib/help";
import { absoluteUrl } from "@/lib/site";

/** sitemap.xml: home, catalogue, every published court, venue, explore path and help topic. */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [{ courts, venues }, locations, sports] = await Promise.all([getSitemapData(), getLocations(), getSports()]);
  const explore = locations.flatMap((l) => [l.path, ...sports.map((s) => `${l.path}/${s.slug}`)]);
  return [
    { url: absoluteUrl("/"), changeFrequency: "daily", priority: 1 },
    { url: absoluteUrl("/courts"), changeFrequency: "hourly", priority: 0.9 },
    { url: absoluteUrl("/venues"), changeFrequency: "daily", priority: 0.7 },
    ...explore.map((p) => ({ url: absoluteUrl(`/explore/${p}`), changeFrequency: "daily" as const, priority: 0.6 })),
    ...venues.map((slug) => ({ url: absoluteUrl(`/venues/${slug}`), changeFrequency: "weekly" as const, priority: 0.7 })),
    ...courts.map((c) => ({ url: absoluteUrl(`/courts/${c.id}`), lastModified: new Date(c.updatedAt), changeFrequency: "daily" as const, priority: 0.8 })),
    ...helpTopics.map((t) => ({ url: absoluteUrl(`/help/${t.slug}`), changeFrequency: "monthly" as const, priority: 0.3 })),
  ];
}
