import type { Metadata } from "next";
import { getPageSeo, getSeoSettings } from "./repository";
import { getSiteUrl } from "./format";

export async function buildPageMetadata(path: string, override?: { title?: string; description?: string; image?: string | null }): Promise<Metadata> {
  const [seo, page] = await Promise.all([getSeoSettings(), getPageSeo(path)]);
  const title = override?.title ?? page.title ?? seo.defaultTitle;
  const description = override?.description ?? page.description ?? seo.defaultDescription;
  const image = override?.image ?? page.og_image_url ?? seo.ogImageUrl;
  const url = `${getSiteUrl()}${path === "/" ? "" : path}`;
  return {
    title: path === "/" ? { absolute: title } : title,
    description,
    keywords: (page.keywords || seo.keywords || "").split(",").map((s) => s.trim()).filter(Boolean),
    alternates: { canonical: url },
    robots: page.noindex ? { index: false, follow: false } : undefined,
    openGraph: {
      type: "website",
      siteName: "Fatboy SSE",
      title,
      description,
      url,
      images: image ? [{ url: image, width: 1200, height: 630, alt: "Fatboy SSE" }] : undefined,
    },
    twitter: { card: "summary_large_image", title, description, images: image ? [image] : undefined },
  };
}
