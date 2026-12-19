import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { TrackList } from "@/components/site/TrackList";
import { PlayReleaseButton } from "@/components/site/PlayReleaseButton";
import { ArrowRightIcon, ArrowUpRightIcon } from "@/components/ui/Icons";
import { getPublicReleases, getReleaseBySlug, getSeoSettings } from "@/lib/repository";
import { RELEASE_KIND_LABEL } from "@/lib/constants";
import { formatDate, getSiteUrl } from "@/lib/format";

export const dynamic = "force-dynamic";

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const release = await getReleaseBySlug(slug);
  if (!release) return { title: "Release not found" };
  const seo = await getSeoSettings();
  const year = release.release_date ? release.release_date.slice(0, 4) : "";
  const kind = RELEASE_KIND_LABEL[release.kind] || release.kind;
  const title = `${release.title} — ${kind}${year ? ` (${year})` : ""}`;
  const description = (release.description || `Listen to ${release.title} by Fatboy SSE. Tracklist, official streaming links and previews from the Apple Music catalogue.`).slice(0, 158);
  const url = `${getSiteUrl()}/music/${release.slug}`;
  const image = release.artwork_url || seo.ogImageUrl;
  return {
    title,
    description,
    alternates: { canonical: url },
    openGraph: { type: "music.album", title: `${release.title} — Fatboy SSE`, description, url, images: image ? [{ url: image, alt: release.artwork_alt || `Cover art for ${release.title}` }] : undefined },
    twitter: { card: "summary_large_image", title: `${release.title} — Fatboy SSE`, description, images: image ? [image] : undefined },
  };
}

const LINK_LABELS: Record<string, string> = {
  apple_music: "Apple Music",
  spotify: "Spotify",
  youtube: "YouTube",
  amazon_music: "Amazon Music",
  soundcloud: "SoundCloud",
  tidal: "TIDAL",
  audiomack: "Audiomack",
  deezer: "Deezer",
  other: "Official link",
};
const LINK_ORDER = ["apple_music", "spotify", "youtube", "amazon_music", "soundcloud", "tidal", "audiomack", "deezer", "other"];

export default async function ReleasePage({ params }: Props) {
  const { slug } = await params;
  const release = await getReleaseBySlug(slug);
  if (!release) notFound();

  const all = await getPublicReleases();
  const related = all
    .filter((r) => r.id !== release.id && (r.kind === release.kind || r.featured))
    .slice(0, 4);

  const links = Object.entries(release.streaming_links || {})
    .filter(([, url]) => typeof url === "string" && /^https?:\/\//.test(url))
    .sort(([a], [b]) => (LINK_ORDER.indexOf(a) === -1 ? 99 : LINK_ORDER.indexOf(a)) - (LINK_ORDER.indexOf(b) === -1 ? 99 : LINK_ORDER.indexOf(b)));
  const kindLabel = RELEASE_KIND_LABEL[release.kind] || release.kind;
  const url = `${getSiteUrl()}/music/${release.slug}`;

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "MusicAlbum",
    name: release.title,
    url,
    byArtist: { "@type": "MusicGroup", name: "Fatboy SSE", url: getSiteUrl() },
    ...(release.release_date ? { datePublished: release.release_date } : {}),
    ...(release.artwork_url ? { image: release.artwork_url } : {}),
    ...(release.description ? { description: release.description } : {}),
    ...(release.tracks.length > 0
      ? {
          numTracks: release.tracks.length,
          track: release.tracks.map((t, i) => ({ "@type": "MusicRecording", name: t.title, position: t.position || i + 1, ...(t.duration_ms ? { duration: `PT${Math.round(t.duration_ms / 1000)}S` } : {}) })),
        }
      : {}),
  };

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />

      <header className="release-hero">
        <div className="wrap">
          <nav className="crumbs" aria-label="Breadcrumb">
            <Link href="/">Home</Link><span aria-hidden="true">/</span><Link href="/music">Music</Link><span aria-hidden="true">/</span><span aria-current="page">{release.title}</span>
          </nav>
          <div className="release-hero__grid">
            {release.artwork_url ? (
              <div className="release-hero__art">
                <Image src={release.artwork_url} alt={release.artwork_alt || `Cover art for ${release.title} by Fatboy SSE`} width={1000} height={1000} sizes="(max-width: 760px) 300px, 400px" priority />
              </div>
            ) : (
              <div className="release-hero__art release-hero__art--empty" aria-hidden="true">SSE</div>
            )}
            <div>
              <p className="release-hero__kicker">{kindLabel} · {formatDate(release.release_date) || "Release date not listed"}</p>
              <h1 className="release-hero__title">{release.title}</h1>
              <p className="release-hero__desc">
                {release.description || "This release is listed in the official Fatboy SSE catalogue on Apple Music. Open the official player for the full record, or play the previews below."}
              </p>
              <div className="release-hero__facts">
                <span className="fact">{release.tracks.length} {release.tracks.length === 1 ? "track" : "tracks"}</span>
                {release.label && <span className="fact">{release.label}</span>}
                {release.featured && <span className="fact">Featured release</span>}
                <span className="fact">Apple Music catalogue</span>
              </div>
              <div className="release-hero__actions" style={{ display: "flex", flexWrap: "wrap", gap: 10, marginTop: 22 }}>
                <PlayReleaseButton releaseSlug={release.slug} label="Play official preview" />
                <Link href="/music" className="btn btn--ghost-light"><ArrowRightIcon width={16} height={16} style={{ transform: "rotate(180deg)" }} /> All releases</Link>
              </div>
            </div>
          </div>
        </div>
      </header>

      <section className="release-body" aria-label="Tracklist and official links">
        <div className="wrap">
          <div className="release-body__grid">
            <div>
              <TrackList release={release} />
              <div className="release-note">
                <strong>About this page.</strong> Track titles, durations, release dates and artwork come from the official Apple Music catalogue.
                Previews are authorised 30-second clips supplied by Apple. This site does not host or redistribute full songs. If a player is
                unavailable in your region, use the official links in the panel.
              </div>
            </div>
            <aside className="listen-card" aria-label="Official streaming links">
              <span className="mono">Hear the full record</span>
              <h2>Listen on the<br />official services.</h2>
              <ul className="stream-list">
                {links.map(([key, href]) => (
                  <li key={key}>
                    <a className="stream-link" href={href} target="_blank" rel="noopener noreferrer">
                      {LINK_LABELS[key] || key}
                      <span className="mono">Open <ArrowUpRightIcon width={13} height={13} style={{ display: "inline", verticalAlign: "-2px" }} /></span>
                    </a>
                  </li>
                ))}
                {links.length === 0 && <li className="release-note" style={{ color: "#b7c2c6" }}>No official streaming links are stored for this release yet.</li>}
              </ul>
              {release.embed_url && (
                <>
                  <div className="embed-wrap">
                    <iframe
                      src={release.embed_url}
                      title={`Official Apple Music player for ${release.title}`}
                      loading="lazy"
                      allow="autoplay *; encrypted-media *; fullscreen *; clipboard-write"
                      sandbox="allow-forms allow-popups allow-same-origin allow-scripts allow-top-navigation-by-user-activation"
                    />
                  </div>
                  <p className="embed-note">Official Apple Music embed. If it does not load or is unavailable in your region, open the Apple Music link above.</p>
                </>
              )}
              {release.copyright && <p className="embed-note">{release.copyright}</p>}
            </aside>
          </div>

          {related.length > 0 && (
            <div className="related">
              <div className="section-head">
                <div>
                  <p className="index"><span>More</span> From the catalogue</p>
                  <h2 className="display section-title" style={{ fontSize: "clamp(2.2rem, 4.2vw, 4rem)" }}>Keep listening</h2>
                </div>
              </div>
              <div className="release-grid">
                {related.map((r) => (
                  <article key={r.id} className="release-card">
                    <Link href={`/music/${r.slug}`} className="release-card__art">
                      {r.artwork_url ? <Image src={r.artwork_url} alt={r.artwork_alt || `Cover art for ${r.title}`} fill sizes="(max-width: 760px) 50vw, 25vw" className="release-card__img" /> : <span className="release-card__noart" aria-hidden="true">SSE</span>}
                      <span className="mono release-card__tag">{RELEASE_KIND_LABEL[r.kind] || r.kind}</span>
                    </Link>
                    <div className="release-card__body">
                      <h3><Link href={`/music/${r.slug}`}>{r.title}</Link></h3>
                      <p className="mono release-card__meta">{r.release_date?.slice(0, 4) || "Date TBC"} · {r.track_count ?? 0} tracks</p>
                      <PlayReleaseButton releaseSlug={r.slug} compact />
                    </div>
                  </article>
                ))}
              </div>
            </div>
          )}
        </div>
      </section>
    </>
  );
}
