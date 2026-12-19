import Image from "next/image";
import Link from "next/link";
import type { Metadata } from "next";
import { Hero } from "@/components/site/Hero";
import { Reveal } from "@/components/site/Reveal";
import { VideoFacade } from "@/components/site/VideoFacade";
import { PlayReleaseButton } from "@/components/site/PlayReleaseButton";
import { SocialGrid } from "@/components/site/SocialGrid";
import { ArrowRightIcon, ArrowUpRightIcon, PlayIcon } from "@/components/ui/Icons";
import {
  getAnnouncements, getFeaturedReleases, getPortfolioItems, getPublicReleases, getSiteSettings, getSocialPosts, getVideos,
} from "@/lib/repository";
import { buildPageMetadata } from "@/lib/seo";
import { formatDate, formatYear } from "@/lib/format";
import { CATEGORY_LABEL, RELEASE_KIND_LABEL, VIDEO_CATEGORY_LABEL } from "@/lib/constants";

export async function generateMetadata(): Promise<Metadata> {
  return buildPageMetadata("/");
}

export default async function HomePage() {
  const [settings, featured, allReleases, videos, socialPosts, announcements, portfolio] = await Promise.all([
    getSiteSettings(), getFeaturedReleases(4), getPublicReleases(), getVideos(), getSocialPosts(), getAnnouncements(), getPortfolioItems(),
  ]);

  const featuredRelease = featured[0] ?? allReleases[0] ?? null;
  const otherFeatured = featured.slice(1).length > 0 ? featured.slice(1) : allReleases.slice(1, 4);
  const featuredVideo = videos.find((v) => v.youtube_id === settings.featuredVideoId) ?? videos.find((v) => v.featured) ?? videos[0] ?? null;
  const sideVideos = videos.filter((v) => v.id !== featuredVideo?.id).slice(0, 3);
  const pinned = announcements[0] ?? null;
  const milestones = portfolio.slice(0, 4);
  const storyPhoto = settings.heroSlides[2]?.image || settings.heroSlides[0]?.image;

  const heroFeatured = featuredRelease
    ? { slug: featuredRelease.slug, title: featuredRelease.title, kindLabel: RELEASE_KIND_LABEL[featuredRelease.kind] || featuredRelease.kind, year: formatYear(featuredRelease.release_date) }
    : null;

  return (
    <>
      <Hero
        slides={settings.heroSlides}
        kicker={settings.heroKicker}
        line={settings.heroLine}
        featuredRelease={heroFeatured}
        featuredVideo={featuredVideo ? { slug: featuredVideo.slug, title: featuredVideo.title } : null}
      />

      {/* 01 — opening statement */}
      <section className="chapter chapter--chalk home-lead" aria-labelledby="lead-title">
        <div className="wrap home-lead__grid">
          <Reveal className="home-lead__copy">
            <p className="index mono"><span>01</span> Now transmitting</p>
            <h2 id="lead-title" className="display home-lead__title">Loud talk.<br />Real records.<br /><span className="ink-cobalt">No intermission.</span></h2>
          </Reveal>
          <Reveal className="home-lead__side" delay={0.08}>
            <p className="home-lead__para">{settings.bioShort}</p>
            {pinned && (
              <Link href="/events" className="home-lead__notice">
                <span className="mono"><i className="cue-dot" aria-hidden="true" /> Latest bulletin · {formatDate(pinned.published_at)}</span>
                <strong>{pinned.title}</strong>
                <span className="home-lead__notice-link">Read the update <ArrowRightIcon width={16} height={16} /></span>
              </Link>
            )}
            <dl className="stat-row">
              <div><dt className="mono">Releases indexed</dt><dd>{allReleases.length}</dd></div>
              <div><dt className="mono">Videos &amp; clips</dt><dd>{videos.length}</dd></div>
              <div><dt className="mono">Home city</dt><dd className="stat-row__word">Irvington, NJ</dd></div>
            </dl>
          </Reveal>
        </div>
      </section>

      {/* 02 — featured music */}
      <section className="chapter chapter--chalk chapter--flush-top home-music" aria-labelledby="music-title">
        <div className="wrap">
          <div className="section-head">
            <div>
              <p className="index mono"><span>02</span> On the record</p>
              <h2 id="music-title" className="display section-title">The catalogue</h2>
            </div>
            <Link href="/music" className="section-link">All {allReleases.length} releases <ArrowRightIcon width={18} height={18} /></Link>
          </div>

          {featuredRelease && (
            <div className="home-feature">
              <Reveal className="home-feature__art">
                <Link href={`/music/${featuredRelease.slug}`}>
                  {featuredRelease.artwork_url ? (
                    <Image src={featuredRelease.artwork_url} alt={featuredRelease.artwork_alt || `Cover art for ${featuredRelease.title}`} width={1000} height={1000} sizes="(max-width: 900px) 92vw, 46vw" className="home-feature__img" priority={false} />
                  ) : (
                    <span className="home-feature__noart">SSE</span>
                  )}
                </Link>
                <span className="mono home-feature__stamp">Latest in the index</span>
              </Reveal>
              <Reveal className="home-feature__info" delay={0.08}>
                <p className="mono home-feature__meta">
                  {RELEASE_KIND_LABEL[featuredRelease.kind] || featuredRelease.kind} · {formatDate(featuredRelease.release_date)} {featuredRelease.label ? `· ${featuredRelease.label}` : ""}
                </p>
                <h3 className="display home-feature__title">{featuredRelease.title}</h3>
                <p className="home-feature__desc">
                  {featuredRelease.description || "An official Fatboy SSE release from the Apple Music catalogue. Open the release for the tracklist, credits and streaming links."}
                </p>
                <div className="home-feature__actions">
                  <PlayReleaseButton releaseSlug={featuredRelease.slug} label="Play official preview" />
                  <Link href={`/music/${featuredRelease.slug}`} className="btn btn--ghost-ink">Tracklist &amp; links <ArrowRightIcon width={16} height={16} /></Link>
                </div>
                <ul className="home-feature__rows">
                  {otherFeatured.map((r) => (
                    <li key={r.id}>
                      <Link href={`/music/${r.slug}`} className="home-feature__row">
                        {r.artwork_url ? <Image src={r.artwork_url} alt="" width={56} height={56} className="home-feature__thumb" /> : <span className="home-feature__thumb home-feature__thumb--empty" />}
                        <span className="home-feature__row-text"><strong>{r.title}</strong><span className="mono">{RELEASE_KIND_LABEL[r.kind]} · {formatYear(r.release_date)}</span></span>
                        <ArrowUpRightIcon width={18} height={18} />
                      </Link>
                    </li>
                  ))}
                </ul>
              </Reveal>
            </div>
          )}
        </div>
      </section>

      {/* 03 — video */}
      <section className="chapter chapter--ink home-video" aria-labelledby="video-title">
        <div className="wrap">
          <div className="section-head section-head--dark">
            <div>
              <p className="index mono"><span>03</span> Must-see TV</p>
              <h2 id="video-title" className="display section-title">Press play.<br />Lose the plot.</h2>
            </div>
            <Link href="/videos" className="section-link section-link--light">All {videos.length} videos <ArrowRightIcon width={18} height={18} /></Link>
          </div>
          {featuredVideo && (
            <div className="home-video__grid">
              <Reveal className="home-video__main">
                <VideoFacade youtubeId={featuredVideo.youtube_id} title={featuredVideo.title} thumbnailUrl={featuredVideo.thumbnail_url} priority />
                <div className="home-video__caption">
                  <span className="mono"><i className="tally" aria-hidden="true" /> Featured tape · {VIDEO_CATEGORY_LABEL[featuredVideo.category]}</span>
                  <h3>{featuredVideo.title.replace(/\s+/g, " ").trim()}</h3>
                  <p>{featuredVideo.description}</p>
                </div>
              </Reveal>
              <div className="home-video__side">
                {sideVideos.map((v, i) => (
                  <Reveal key={v.id} className="home-video__item" delay={0.06 * i}>
                    <Link href={`/videos/${v.slug}`} className="home-video__thumb" aria-label={`Open ${v.title}`}>
                      {v.thumbnail_url && <Image src={v.thumbnail_url} alt="" fill sizes="160px" className="home-video__thumb-img" />}
                      <span className="home-video__thumb-play" aria-hidden="true"><PlayIcon width={16} height={16} /></span>
                    </Link>
                    <div>
                      <span className="mono">{VIDEO_CATEGORY_LABEL[v.category]} · {v.published_at ? formatDate(v.published_at) : "Official upload"}</span>
                      <h3><Link href={`/videos/${v.slug}`}>{v.title.replace(/\s+/g, " ").trim()}</Link></h3>
                    </div>
                  </Reveal>
                ))}
                <Reveal className="home-video__callout" delay={0.2}>
                  <p className="mono">Two lanes, one channel</p>
                  <p>Music videos, freestyles and the comedy clips that built the following. Every video opens from its official source.</p>
                  <Link href="/videos" className="section-link section-link--light">Browse the tape library <ArrowRightIcon width={18} height={18} /></Link>
                </Reveal>
              </div>
            </div>
          )}
        </div>
      </section>

      {/* 04 — social wire */}
      <section className="chapter chapter--chalk home-wire" aria-labelledby="wire-title">
        <div className="wrap">
          <div className="section-head">
            <div>
              <p className="index mono"><span>04</span> The wire</p>
              <h2 id="wire-title" className="display section-title">On the timeline</h2>
            </div>
            <Link href="/social" className="section-link">Open the wire <ArrowRightIcon width={18} height={18} /></Link>
          </div>
          <Reveal>
            <SocialGrid posts={socialPosts.slice(0, 6)} socials={settings.socialLinks} />
          </Reveal>
        </div>
      </section>

      {/* 05 — story */}
      <section className="chapter chapter--ink home-story" aria-labelledby="story-title">
        <div className="wrap home-story__grid">
          <Reveal className="home-story__copy">
            <p className="index mono"><span>05</span> The story so far</p>
            <h2 id="story-title" className="display section-title">Comedian.<br />Rapper.<br /><span className="ink-lime">Same guy.</span></h2>
            <p className="home-story__para">
              Fatboy SSE came up in Irvington, New Jersey, making people laugh. The skits built the audience. The records — from
              <em> Boobie From The Block</em> to <em>TYRIQ</em> and <em>Good Hearts Never Die</em> — kept them.
            </p>
            <div className="home-story__actions">
              <Link href="/story" className="btn btn--lime">Read the full story <ArrowRightIcon width={16} height={16} /></Link>
              <Link href="/press" className="btn btn--ghost-light">Press room <ArrowUpRightIcon width={16} height={16} /></Link>
            </div>
          </Reveal>
          <Reveal className="home-story__visual" delay={0.08}>
            {storyPhoto && (
              <figure>
                <Image src={storyPhoto} alt="Fatboy SSE with his crew in the official OUUWEEE video" width={1280} height={720} sizes="(max-width: 900px) 92vw, 44vw" className="home-story__img" />
                <figcaption className="mono">Still from the official “OUUWEEE” video · FATBOY SSE channel</figcaption>
              </figure>
            )}
            <ol className="milestone-list">
              {milestones.map((m) => (
                <li key={m.id}>
                  <span className="mono milestone-list__year">{m.date_label || m.year}</span>
                  <div><strong>{m.title}</strong><span className="mono">{CATEGORY_LABEL[m.category] || m.category}</span></div>
                </li>
              ))}
            </ol>
          </Reveal>
        </div>
      </section>

      {/* 06 — booking */}
      <section className="chapter chapter--cobalt home-book" aria-labelledby="book-title">
        <div className="wrap home-book__grid">
          <Reveal>
            <p className="index mono index--light"><span>06</span> Booking desk</p>
            <h2 id="book-title" className="display home-book__title">Put him<br />on the bill.</h2>
          </Reveal>
          <Reveal className="home-book__side" delay={0.08}>
            <p className="home-book__lead">Club nights. Hosting. Festivals. Brand campaigns. Interviews. If it needs a room-stopping entrance, start here.</p>
            <ul className="home-book__cats">
              {["Club shows", "Hosting", "Concerts", "Festivals", "Private events", "Brand partnerships", "Sponsorships", "Interviews", "Media", "Acting / entertainment"].map((c, i) => (
                <li key={c}><span className="mono">{String(i + 1).padStart(2, "0")}</span>{c}</li>
              ))}
            </ul>
            <div className="home-book__actions">
              <Link href="/booking" className="btn btn--lime btn--big">Start a booking inquiry <ArrowRightIcon width={18} height={18} /></Link>
              <p className="mono">Inquiries are reviewed by the team. A form is never a confirmed booking.</p>
            </div>
          </Reveal>
        </div>
      </section>
    </>
  );
}
