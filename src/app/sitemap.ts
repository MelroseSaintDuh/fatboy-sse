import type { MetadataRoute } from "next";
import { getPublicReleases, getVideos } from "@/lib/repository";
import { getSiteUrl } from "@/lib/format";

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = getSiteUrl();
  const [releases, videos] = await Promise.all([getPublicReleases(), getVideos()]);
  const now = new Date();
  const staticPaths: Array<[string, MetadataRoute.Sitemap[number]["changeFrequency"], number]> = [
    ["/", "daily", 1], ["/music", "weekly", 0.9], ["/videos", "weekly", 0.9], ["/social", "daily", 0.7],
    ["/events", "daily", 0.7], ["/story", "monthly", 0.7], ["/press", "monthly", 0.6], ["/booking", "monthly", 0.8], ["/privacy", "yearly", 0.3],
  ];
  return [
    ...staticPaths.map(([path, changeFrequency, priority]) => ({ url: `${base}${path === "/" ? "" : path}`, lastModified: now, changeFrequency, priority })),
    ...releases.map((r) => ({ url: `${base}/music/${r.slug}`, lastModified: new Date(r.updated_at || now), changeFrequency: "monthly" as const, priority: r.featured ? 0.8 : 0.6 })),
    ...videos.map((v) => ({ url: `${base}/videos/${v.slug}`, lastModified: new Date(v.updated_at || now), changeFrequency: "monthly" as const, priority: v.featured ? 0.8 : 0.5 })),
  ];
}
