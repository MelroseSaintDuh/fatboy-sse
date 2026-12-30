import Image from "next/image";
import type { HeroSlide } from "@/lib/types";
import { ArrowRightIcon } from "@/components/ui/Icons";

interface HeroProps {
  slides: HeroSlide[];
  kicker: string;
  line: string;
  featuredRelease?: { slug: string; title: string; kindLabel: string; year: string } | null;
  featuredVideo?: { slug: string; title: string } | null;
}

export function Hero({ slides, kicker, line }: HeroProps) {
  const first = slides[0] ?? { image: "", alt: "", kicker: "FATBOY SSE", line };
  const instagram = "https://www.instagram.com/fatboy/";

  return (
    <section className="hero" id="hero" aria-label="Fatboy SSE">
      <div className="hero__bg" aria-hidden="true">
        {first.image && (
          <Image
            src={first.image}
            alt=""
            fill
            priority
            fetchPriority="high"
            sizes="100vw"
            className="hero__img"
          />
        )}
      </div>
      <div className="hero__shade" aria-hidden="true" />

      <div className="hero__center">
        <h1 className="hero__title">FATBOY SSE</h1>
        <a href="#stream" className="hero__explore">
          Explore Fatboy SSE <ArrowRightIcon width={16} height={16} />
        </a>
        <p className="hero__kicker mono">{kicker}</p>
      </div>

      <a className="hero__social" href={instagram} target="_blank" rel="noopener noreferrer" aria-label="Fatboy SSE on Instagram">
        <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
          <rect x="3.5" y="3.5" width="17" height="17" rx="4.5" />
          <circle cx="12" cy="12" r="4" />
          <circle cx="17.2" cy="6.8" r="1" fill="currentColor" stroke="none" />
        </svg>
      </a>

      <a className="hero__scroll" href="#stream" aria-label="Scroll to the music">
        <span aria-hidden="true" />
        <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><path d="m6 15 6-6 6 6" /></svg>
      </a>
    </section>
  );
}
