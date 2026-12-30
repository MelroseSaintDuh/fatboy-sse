import type { Metadata } from "next";
import { HOME_SECTIONS } from "@/content/homeSections";
import { BookingDeal } from "@/components/site/BookingDeal";
import { HomeEffects } from "@/components/site/HomeEffects";
import { buildPageMetadata } from "@/lib/seo";

export async function generateMetadata(): Promise<Metadata> {
  return buildPageMetadata("/");
}

function Raw({ html }: { html: string }) {
  return <div dangerouslySetInnerHTML={{ __html: html }} />;
}

const NAV_LINKS: Array<[string, string]> = [
  ["MUSIC", "#stream"],
  ["VIDEO", "#video"],
  ["BOOK", "#book"],
  ["MERCH", "#merch"],
  ["STORY", "#press"],
];

export default function HomePage() {
  const s = HOME_SECTIONS;
  return (
    <div className="fbs-home">
      {/* Reference stylesheet (layout, type, motion) loaded only on the home page. */}
      <link rel="stylesheet" href="/reference.css" precedence="default" />
      <link rel="preload" href="/fonts/BrigendExpanded.otf" as="font" type="font/otf" crossOrigin="anonymous" />

      <div className="fbs-topbar" aria-hidden="true">
        <b>FATBOY SSE</b> · IRVINGTON, NJ · OFFICIAL HOME
      </div>

      <div className="scroll-progress-track" aria-hidden="true">
        <div className="scroll-progress-bar"></div>
      </div>

      <nav className="navbar" aria-label="Main navigation">
        <a href="#hero" className="navbar-logo" aria-label="Fatboy SSE home">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/brand/fbs-stamp.svg" alt="Fatboy SSE" className="navbar-logo-img fbs-stamp" />
        </a>
        <ul className="navbar-links" role="list">
          {NAV_LINKS.map(([label, href]) => (
            <li key={href}>
              <a href={href} className="navbar-link">{label}</a>
            </li>
          ))}
        </ul>
        <div className="navbar-right">
          <a href="#book" className="navbar-cta">GET A FEATURE</a>
          <button type="button" className="navbar-mute" aria-pressed="false" aria-label="Unmute background music">
            <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M11 4.702a.705.705 0 0 0-1.203-.498L6.413 7.587A1.4 1.4 0 0 1 5.416 8H3a1 1 0 0 0-1 1v6a1 1 0 0 0 1 1h2.416a1.4 1.4 0 0 1 .997.413l3.383 3.384A.705.705 0 0 0 11 19.298z"></path>
              <path d="M16 9a5 5 0 0 1 0 6"></path>
              <path d="M19.364 18.364a9 9 0 0 0 0-12.728"></path>
            </svg>
          </button>
          <button type="button" className="navbar-mute navbar-menu-btn" aria-label="Open menu">
            <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M4 5h16"></path><path d="M4 12h16"></path><path d="M4 19h16"></path>
            </svg>
          </button>
        </div>
      </nav>

        <Raw html={s.hero} />
        <Raw html={s.pgrid} />
        <Raw html={s.reel} />
        <Raw html={s.stream} />
        <Raw html={s.peek} />
        <Raw html={s.tip} />
        <BookingDeal />
        <Raw html={s.merch} />
        <Raw html={s.press} />
        <Raw html={s.join} />

      <Raw html={s.footer} />
      <HomeEffects />
    </div>
  );
}
