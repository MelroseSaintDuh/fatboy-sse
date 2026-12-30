import Image from "next/image";
import Link from "next/link";
import type { Metadata } from "next";
import { Hero } from "@/components/site/Hero";
import { VideoFacade } from "@/components/site/VideoFacade";
import { PlayReleaseButton } from "@/components/site/PlayReleaseButton";
import { SocialGrid } from "@/components/site/SocialGrid";
import { ArrowRightIcon, ArrowUpRightIcon } from "@/components/ui/Icons";
import {
  getAnnouncements, getFeaturedReleases, getPublicReleases, getSiteSettings, getSocialPosts, getVideos,
} from "@/lib/repository";
import { buildPageMetadata } from "@/lib/seo";
import { formatDate, formatYear } from "@/lib/format";
import { BOOKING_CATEGORIES, RELEASE_KIND_LABEL, VIDEO_CATEGORY_LABEL } from "@/lib/constants";

export async function generateMetadata(): Promise<Metadata> {
  return buildPageMetadata("/");
}

const GRID_IDS = ["PymSDa6bwkk", "XNPODndPqzQ", "no6b9HxpzoY", "23k9Q0fiNiA", "XPtKRsbu0-w", "eE3tn7bWXX8", "qRJkA0Sm88c", "Jp8jqGQGWCk", "rwbTy2rqVp0"];

export default async function HomePage() {
  const [settings, featured, allReleases, videos, socialPosts, announcements] = await Promise.all([
    getSiteSettings(), getFeaturedReleases(4), getPublicReleases(), getVideos(), getSocialPosts(), getAnnouncements(),
  ]);

  const slides = settings.heroSlides;
  const featuredRelease = featured[0] ?? allReleases[0] ?? null;
  const showcase = [...featured, ...allReleases.filter((r) => r.artwork_url && !featured.some((f) => f.id === r.id))].slice(0, 6);
  const latestVideo = videos.find((v) => v.youtube_id === "PymSDa6bwkk") ?? videos[0] ?? null;
  const gridVideos = GRID_IDS.map((id) => videos.find((v) => v.youtube_id === id)).filter(Boolean).slice(0, 9);
  const extraGrid = videos.filter((v) => v.thumbnail_url && !gridVideos.some((g) => g?.id === v.id));
  while (gridVideos.length < 9 && extraGrid.length) gridVideos.push(extraGrid.shift()!);
  const reelPhoto = slides[1]?.image || slides[0]?.image || "";
  const bookPhoto = slides[2]?.image || slides[0]?.image || "";
  const epkPhoto = slides[0]?.image || "";
  const pinned = announcements[0] ?? null;

  const socials = settings.socialLinks;
  const streamNames = ["Spotify", "Apple Music", "SoundCloud", "YouTube"];
  const streamLinks = streamNames
    .map((name) => socials.find((s) => s.platform.toLowerCase() === name.toLowerCase()))
    .filter(Boolean)
    .map((s) => ({ name: s!.platform, url: s!.url }));

  return (
    <>
      <Hero
        slides={slides}
        kicker={settings.heroKicker}
        line={settings.heroLine}
        featuredRelease={featuredRelease ? { slug: featuredRelease.slug, title: featuredRelease.title, kindLabel: RELEASE_KIND_LABEL[featuredRelease.kind] || featuredRelease.kind, year: formatYear(featuredRelease.release_date) } : null}
        featuredVideo={latestVideo ? { slug: latestVideo.slug, title: latestVideo.title } : null}
      />

      {/* Photo wall — static strips, no moving text */}
      <section className="photo-section" aria-label="Fatboy SSE in the videos">
        <div className="strip" aria-hidden="true">
          <div className="strip__row">
            {Array.from({ length: 6 }).map((_, i) => (
              <span key={i}>FATBOY SSE <i>•</i> RAP ON ONE SIDE <i>•</i> COMEDY ON THE OTHER <i>•</i> IRVINGTON, NJ <i>•</i></span>
            ))}
          </div>
        </div>
        <div className="photo-grid">
          {gridVideos.map((v) => v && (
            <Link key={v.id} href={`/videos/${v.slug}`} className="photo-grid__cell" aria-label={`Watch ${v.title.replace(/\s+/g, " ").trim()}`}>
              <Image src={v.thumbnail_url || `https://i.ytimg.com/vi/${v.youtube_id}/hqdefault.jpg`} alt="" fill sizes="(max-width: 760px) 100vw, 33vw" className="photo-grid__img" />
            </Link>
          ))}
        </div>
        <div className="strip" aria-hidden="true">
          <div className="strip__row">
            {Array.from({ length: 6 }).map((_, i) => (
              <span key={i}>FATBOY SSE <i>•</i> NEW VIDEOS <i>•</i> OFFICIAL CHANNEL <i>•</i> PRESS PLAY <i>•</i></span>
            ))}
          </div>
        </div>
      </section>

      {/* Reel 01 — stream banner */}
      <section className="reel" aria-labelledby="reel-title">
        <div className="reel__copy">
          <div className="reel__meta">
            <span className="mono">Now Streaming</span>
            <span className="mono">Reel 01</span>
          </div>
          <p className="kicker mono">A FATBOY SSE Production</p>
          <h2 id="reel-title" className="reel__title">FATBOY SSE<br /><span className="outline-green">STREAM IT.</span></h2>
          <p className="reel__lead">Choose your favorite streaming platform.</p>
          <div className="reel__platforms">
            {streamLinks.map((s) => (
              <a key={s.name} href={s.url} target="_blank" rel="noopener noreferrer" className="pill-link">
                {s.name} <ArrowUpRightIcon width={13} height={13} />
              </a>
            ))}
          </div>
          <div className="reel__actions">
            <Link href="/music" className="btn btn--lime">Pick your player <ArrowRightIcon width={16} height={16} /></Link>
            <Link href="/videos" className="btn btn--ghost">Watch the videos</Link>
          </div>
        </div>
        <div className="reel__photo">
          {reelPhoto && <Image src={reelPhoto} alt="Fatboy SSE official video still" fill sizes="(max-width: 900px) 100vw, 46vw" className="reel__img" />}
        </div>
        <div className="strip strip--green reel__belt" aria-hidden="true">
          <div className="strip__row">
            {Array.from({ length: 6 }).map((_, i) => (
              <span key={i}>EVERY STATION <i>•</i> FULL CATALOG <i>•</i> PRESS PLAY <i>•</i> NOW STREAMING <i>•</i></span>
            ))}
          </div>
        </div>
      </section>

      {/* The catalogue — pick your player */}
      <section className="stream" id="stream" aria-labelledby="stream-title">
        <div className="wrap">
          <div className="stream__head">
            <p className="kicker mono">The Catalogue</p>
            <h2 id="stream-title" className="stream__title">Pick your <span className="outline-green">player</span></h2>
            <p className="stream__sub">Albums, mixtapes and singles from the official Apple Music catalogue. Tap a disc to preview a track.</p>
          </div>
          <div className="disc-row">
            {showcase.map((r) => (
              <article key={r.id} className="disc-card">
                <Link href={`/music/${r.slug}`} className="disc-card__art" aria-label={`Open ${r.title}`}>
                  {r.artwork_url ? (
                    <Image src={r.artwork_url} alt={r.artwork_alt || `Cover art for ${r.title}`} fill sizes="(max-width: 640px) 56vw, 240px" className="disc-card__img" />
                  ) : (
                    <span className="disc-card__noart" aria-hidden="true">SSE</span>
                  )}
                </Link>
                <h3 className="disc-card__title"><Link href={`/music/${r.slug}`}>{r.title}</Link></h3>
                <p className="disc-card__meta mono">{RELEASE_KIND_LABEL[r.kind] || r.kind} · {formatYear(r.release_date) || "Date TBC"}</p>
                <PlayReleaseButton releaseSlug={r.slug} compact />
              </article>
            ))}
          </div>
          <div className="stream__foot">
            <p className="mono">Showing {showcase.length} of {allReleases.length} releases</p>
            <Link href="/music" className="btn btn--ghost">Browse all releases <ArrowRightIcon width={16} height={16} /></Link>
          </div>
        </div>
      </section>

      {/* New sneak peek — latest video */}
      {latestVideo && (
        <section className="peek" id="peek" aria-labelledby="peek-title">
          <div className="wrap">
            <div className="peek__card">
              <div className="peek__media">
                <VideoFacade youtubeId={latestVideo.youtube_id} title={latestVideo.title} thumbnailUrl={latestVideo.thumbnail_url} />
              </div>
              <div className="peek__copy">
                <p className="kicker mono">New sneak peek</p>
                <h2 id="peek-title">{latestVideo.title.replace(/\s+/g, " ").trim()}</h2>
                <p className="peek__desc">{latestVideo.description}</p>
                <p className="peek__meta mono">{VIDEO_CATEGORY_LABEL[latestVideo.category] || latestVideo.category} · {formatDate(latestVideo.published_at) || "Official upload"}</p>
                <div className="peek__actions">
                  <Link href={`/videos/${latestVideo.slug}`} className="btn btn--lime">Open this tape</Link>
                  {latestVideo.source_url && (
                    <a href={latestVideo.source_url} target="_blank" rel="noopener noreferrer" className="btn btn--ghost">YouTube <ArrowUpRightIcon width={15} height={15} /></a>
                  )}
                </div>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* The Wire — curated social links */}
      <section className="chapter wire-home" id="wire" aria-labelledby="wire-title">
        <div className="wrap">
          <div className="section-head">
            <div>
              <p className="kicker mono">The Wire</p>
              <h2 id="wire-title" className="display section-title">Straight from <span className="outline-green">the source.</span></h2>
            </div>
            <Link href="/social" className="section-link">All channels <ArrowRightIcon width={16} height={16} /></Link>
          </div>
          <SocialGrid posts={socialPosts} socials={socials} />
        </div>
      </section>

      {/* Work with Fatboy SSE — green booking block */}
      <section className="book" id="book" aria-labelledby="book-title">
        <div className="wrap book__grid">
          <div className="book__copy">
            <p className="kicker kicker--ink mono">Work with</p>
            <h2 id="book-title" className="book__title">WORK WITH<br /><span className="outline-ink">FATBOY SSE</span></h2>
            <p className="book__lead">Send Fatboy your song, your date or your idea.<br />If he likes it, he&apos;s on it.</p>
            <ol className="book__steps">
              <li><span>1</span><p>You send the request.</p></li>
              <li><span>2</span><p>The team reads it and replies.</p></li>
              <li><span>3</span><p>Nothing is booked until both sides agree in writing.</p></li>
            </ol>
          </div>
          <div className="book__side">
            {bookPhoto && (
              <figure className="book__photo">
                <Image src={bookPhoto} alt="Fatboy SSE on set" fill sizes="(max-width: 900px) 100vw, 40vw" className="book__img" />
              </figure>
            )}
            <div className="book__panel">
              <p className="mono">Booking desk</p>
              <p className="book__panel-lead">{settings.bookingIntro}</p>
              <ul className="book__cats">
                {BOOKING_CATEGORIES.slice(0, 8).map((c) => (
                  <li key={c.value}>{c.label}</li>
                ))}
              </ul>
              <div className="book__actions">
                <Link href="/booking" className="btn btn--dark">Book a show <ArrowRightIcon width={16} height={16} /></Link>
                <Link href="/events" className="btn btn--outline-ink">See the dates</Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Electronic press kit — story */}
      <section className="epk" id="story" aria-labelledby="story-title">
        <div className="wrap">
          <p className="kicker mono">Electronic Press Kit</p>
          <div className="epk__grid">
            <figure className="epk__photo">
              {epkPhoto && <Image src={epkPhoto} alt="Fatboy SSE" fill sizes="(max-width: 900px) 100vw, 38vw" className="epk__img" />}
              <figcaption className="mono">Fatboy SSE, Irvington</figcaption>
            </figure>
            <div className="epk__copy">
              <p className="mono epk__eyebrow">For press &amp; media</p>
              <h2 id="story-title" className="epk__title">FATBOY<br /><span className="outline-green">SSE</span></h2>
              <p className="mono epk__hq">Irvington, NJ</p>
              <p className="epk__bio">{settings.bioShort}</p>
              <dl className="epk__stats">
                <div><dt className="mono">Releases indexed</dt><dd>{allReleases.length}</dd></div>
                <div><dt className="mono">Videos &amp; clips</dt><dd>{videos.length}</dd></div>
                <div><dt className="mono">Home city</dt><dd className="epk__stat-word">Irvington, NJ</dd></div>
              </dl>
              {pinned && (
                <Link href="/events" className="epk__notice">
                  <span className="mono">Latest bulletin · {formatDate(pinned.published_at)}</span>
                  <strong>{pinned.title}</strong>
                </Link>
              )}
              <p className="mono epk__stream-label">Stream</p>
              <div className="epk__platforms">
                {streamLinks.map((s) => (
                  <a key={s.name} href={s.url} target="_blank" rel="noopener noreferrer" className="pill-link pill-link--dark">
                    {s.name}
                  </a>
                ))}
              </div>
              <div className="epk__actions">
                <Link href="/story" className="btn btn--lime">Read the full story <ArrowRightIcon width={16} height={16} /></Link>
                <Link href="/press" className="btn btn--ghost">Press room</Link>
              </div>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
