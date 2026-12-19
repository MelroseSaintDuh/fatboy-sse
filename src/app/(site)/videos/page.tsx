import type { Metadata } from "next";
import Link from "next/link";
import { VideoFacade } from "@/components/site/VideoFacade";
import { VideoLibrary } from "@/components/site/VideoLibrary";
import { ArrowUpRightIcon } from "@/components/ui/Icons";
import { getSiteSettings, getVideos } from "@/lib/repository";
import { buildPageMetadata } from "@/lib/seo";
import { formatDate } from "@/lib/format";
import { VIDEO_CATEGORY_LABEL, YOUTUBE_CHANNEL_URL } from "@/lib/constants";

export async function generateMetadata(): Promise<Metadata> {
  return buildPageMetadata("/videos");
}

export default async function VideosPage() {
  const [videos, settings] = await Promise.all([getVideos(), getSiteSettings()]);
  const featured = videos.find((v) => v.youtube_id === settings.featuredVideoId) ?? videos.find((v) => v.featured) ?? videos[0] ?? null;
  const collections = new Set(videos.map((v) => v.collection).filter(Boolean));

  return (
    <>
      <header className="page-intro page-intro--ink">
        <div className="wrap">
          <p className="index"><span>CH. 24</span> Video &amp; media</p>
          <h1 className="page-intro__title">The tape <em>library.</em></h1>
          <p className="page-intro__lead">
            Official music videos, freestyles, performances, interviews and the comedy clips that built the following. Every tape opens from
            the official FATBOY SSE YouTube channel or the original publisher&apos;s channel.
          </p>
          <p className="page-intro__meta">
            <span>{videos.length} videos indexed</span>
            <span>{collections.size} collections</span>
            <span>Source: official YouTube channels</span>
          </p>
        </div>
        <span className="page-intro__line" aria-hidden="true">Tape library · Press play to load</span>
      </header>

      <section className="chapter chapter--ink chapter--flush-top" aria-label="Video library">
        <div className="wrap">
          {featured && (
            <div className="video-spotlight">
              <div className="video-spotlight__player">
                <VideoFacade youtubeId={featured.youtube_id} title={featured.title} thumbnailUrl={featured.thumbnail_url} priority />
              </div>
              <div className="video-spotlight__copy">
                <span className="mono video-spotlight__label"><i className="tally" aria-hidden="true" /> Featured tape · {VIDEO_CATEGORY_LABEL[featured.category]}</span>
                <h2>{featured.title.replace(/\s+/g, " ").trim()}</h2>
                <p>{featured.description}</p>
                <p className="mono video-spotlight__meta">{formatDate(featured.published_at) || "Official upload"} · {featured.source_name}</p>
                <div className="video-spotlight__actions">
                  <Link href={`/videos/${featured.slug}`} className="btn btn--lime">Open this tape</Link>
                  {featured.source_url && <a href={featured.source_url} target="_blank" rel="noopener noreferrer" className="btn btn--ghost-light">YouTube <ArrowUpRightIcon width={15} height={15} /></a>}
                  <a href={YOUTUBE_CHANNEL_URL} target="_blank" rel="noopener noreferrer" className="section-link section-link--light">Subscribe on YouTube</a>
                </div>
              </div>
            </div>
          )}

          <VideoLibrary videos={videos} />

          <div className="library-foot">
            <p className="mono">About these embeds</p>
            <p>
              Videos on the FATBOY SSE channel are embedded from YouTube with privacy-enhanced mode. The interview from Respect My Blueprint
              Podcast stays credited to its original publisher. Thumbnails load first; the YouTube player loads only after you press play.
              No auto-playing video, no tracking pixels from this site.
            </p>
          </div>
        </div>
      </section>
    </>
  );
}
