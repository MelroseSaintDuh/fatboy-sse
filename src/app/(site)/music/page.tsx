import type { Metadata } from "next";
import Link from "next/link";
import { MusicLibrary } from "@/components/site/MusicLibrary";
import { getPublicReleases, getSiteSettings } from "@/lib/repository";
import { buildPageMetadata } from "@/lib/seo";

export async function generateMetadata(): Promise<Metadata> {
  return buildPageMetadata("/music");
}

export default async function MusicPage() {
  const [releases, settings] = await Promise.all([getPublicReleases(), getSiteSettings()]);
  const albums = releases.filter((r) => r.kind === "album" || r.kind === "mixtape").length;

  return (
    <>
      <header className="page-intro page-intro--ink">
        <div className="wrap">
          <p className="index"><span>CH. 24</span> Music</p>
          <h1 className="page-intro__title">The <em>catalogue.</em></h1>
          <p className="page-intro__lead">
            Albums, mixtapes, singles, collaborations and featured appearances. Every entry is listed from the official Apple Music catalogue.
            Play 30-second official previews here, then open the full record on the streaming service.
          </p>
          <p className="page-intro__meta">
            <span>{releases.length} releases indexed</span>
            <span>{albums} albums &amp; mixtapes</span>
            <span>Source: Apple Music</span>
          </p>
        </div>
        <span className="page-intro__line" aria-hidden="true">Now showing · Side A / Side B</span>
      </header>

      <section className="chapter chapter--chalk chapter--flush-top" aria-label="Discography">
        <div className="wrap">
          <MusicLibrary releases={releases} />
          <div className="music-note">
            <p className="mono">A note on this catalogue</p>
            <p>
              Featured appearances and collaborations credit the lead artist in the release title. New releases come from the team&apos;s admin
              roster and the Apple Music catalogue; if a release is missing, the team can add it in seconds without touching code.
              Audio previews are 30-second promotional clips supplied by Apple Music; full songs are never hosted here. See something out of date?{" "}
              <Link href="/press">Use the press room</Link> or the <Link href="/booking">booking desk</Link> to reach the team.
            </p>
          </div>
        </div>
      </section>
    </>
  );
}
