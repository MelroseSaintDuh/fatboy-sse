import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { VideoFacade } from "@/components/site/VideoFacade";
import { ArrowRightIcon, ArrowUpRightIcon } from "@/components/ui/Icons";
import { getSeoSettings, getVideoBySlug, getVideos } from "@/lib/repository";
import { VIDEO_CATEGORY_LABEL } from "@/lib/constants";
import { formatDate, getSiteUrl } from "@/lib/format";

export const dynamic = "force-dynamic";
type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const video = await getVideoBySlug(slug);
  if (!video) return { title: "Video not found" };
  const seo = await getSeoSettings();
  const cleanTitle = video.title.replace(/\s+/g, " ").trim();
  const description = (video.description || `Watch ${cleanTitle} on Fatboy SSE HQ.`).slice(0, 158);
  const url = `${getSiteUrl()}/videos/${video.slug}`;
  const image = video.thumbnail_url || seo.ogImageUrl;
  return {
    title: `${cleanTitle} — ${VIDEO_CATEGORY_LABEL[video.category] || "Video"}`,
    description,
    alternates: { canonical: url },
    openGraph: { type: "video.other", title: cleanTitle, description, url, images: image ? [{ url: image, alt: cleanTitle }] : undefined },
    twitter: { card: "summary_large_image", title: cleanTitle, description, images: image ? [image] : undefined },
  };
}

export default async function VideoPage({ params }: Props) {
  const { slug } = await params;
  const video = await getVideoBySlug(slug);
  if (!video) notFound();
  const all = await getVideos();
  const related = all.filter((v) => v.id !== video.id && (v.category === video.category || v.collection === video.collection)).slice(0, 3);
  const fallbackRelated = all.filter((v) => v.id !== video.id).slice(0, 3);
  const shown = related.length > 0 ? related : fallbackRelated;
  const cleanTitle = video.title.replace(/\s+/g, " ").trim();
  const url = `${getSiteUrl()}/videos/${video.slug}`;

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "VideoObject",
    name: cleanTitle,
    description: video.description || cleanTitle,
    thumbnailUrl: [video.thumbnail_url || `https://i.ytimg.com/vi/${video.youtube_id}/hqdefault.jpg`],
    ...(video.published_at ? { uploadDate: new Date(video.published_at).toISOString() } : {}),
    embedUrl: `https://www.youtube-nocookie.com/embed/${video.youtube_id}`,
    url,
    publisher: { "@type": "Organization", name: "Fatboy SSE", url: getSiteUrl() },
  };

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
      <section className="watch">
        <div className="wrap">
          <nav className="crumbs" aria-label="Breadcrumb">
            <Link href="/">Home</Link><span aria-hidden="true">/</span><Link href="/videos">Videos</Link><span aria-hidden="true">/</span><span aria-current="page">{VIDEO_CATEGORY_LABEL[video.category] || "Video"}</span>
          </nav>
          <div className="watch__head">
            <p className="watch__kicker">
              <span>{VIDEO_CATEGORY_LABEL[video.category] || video.category}{video.collection ? ` · ${video.collection}` : ""}</span>
              <span>{formatDate(video.published_at) || "Official upload"}</span>
            </p>
            <h1 className="watch__title">{cleanTitle}</h1>
          </div>
          <div className="watch__frame">
            <VideoFacade youtubeId={video.youtube_id} title={cleanTitle} thumbnailUrl={video.thumbnail_url} priority />
          </div>
          <div className="watch__foot">
            <p className="watch__desc">
              <strong>About this tape</strong>
              {video.description || "Official upload from the original publisher. Press play above to load the video from YouTube."}
            </p>
            <div className="watch__source">
              {video.source_url && (
                <a href={video.source_url} target="_blank" rel="noopener noreferrer" className="btn btn--lime">
                  Open on {video.source_name?.includes("Podcast") ? "YouTube (publisher)" : "YouTube"} <ArrowUpRightIcon width={15} height={15} />
                </a>
              )}
              <Link href="/videos" className="btn btn--ghost-light"><ArrowRightIcon width={16} height={16} style={{ transform: "rotate(180deg)" }} /> Back to all videos</Link>
            </div>
          </div>
          <p className="mono" style={{ marginTop: 20, fontSize: 9.5, letterSpacing: "0.08em", textTransform: "uppercase", color: "var(--chalk-muted)" }}>
            Source: {video.source_name || "YouTube"} · Embedded from the original upload
          </p>
        </div>
      </section>

      {shown.length > 0 && (
        <section className="chapter chapter--chalk chapter--tight" aria-label="Related videos">
          <div className="wrap">
            <div className="section-head">
              <div>
                <p className="index"><span>Next</span> Keep watching</p>
                <h2 className="display section-title" style={{ fontSize: "clamp(2.2rem, 4.4vw, 4.2rem)" }}>More from the channel</h2>
              </div>
              <Link href="/videos" className="section-link">All videos <ArrowRightIcon width={18} height={18} /></Link>
            </div>
            <div className="video-grid">
              {shown.map((v) => (
                <article key={v.id} className="video-card">
                  <VideoFacade youtubeId={v.youtube_id} title={v.title} thumbnailUrl={v.thumbnail_url} />
                  <div className="video-card__meta"><span className="mono video-card__cat">{VIDEO_CATEGORY_LABEL[v.category] || v.category}</span><span className="mono video-card__date">{formatDate(v.published_at) || "Official upload"}</span></div>
                  <h3 className="video-card__title"><Link href={`/videos/${v.slug}`} style={{ textDecoration: "none" }}>{v.title.replace(/\s+/g, " ").trim()}</Link></h3>
                </article>
              ))}
            </div>
          </div>
        </section>
      )}
    </>
  );
}
