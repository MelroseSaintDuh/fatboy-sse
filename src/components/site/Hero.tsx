"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { motion, useReducedMotion, useScroll, useTransform } from "motion/react";
import type { HeroSlide } from "@/lib/types";
import { cn } from "@/lib/format";
import { ArrowRightIcon, ArrowUpRightIcon, PlayIcon } from "@/components/ui/Icons";

interface HeroProps {
  slides: HeroSlide[];
  kicker: string;
  line: string;
  featuredRelease?: { slug: string; title: string; kindLabel: string; year: string } | null;
  featuredVideo?: { slug: string; title: string } | null;
}

export function Hero({ slides, kicker, line, featuredRelease, featuredVideo }: HeroProps) {
  const safeSlides = slides.length > 0 ? slides : [{ image: "", alt: "", kicker: "FATBOY SSE", line }];
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const reduce = useReducedMotion();
  const ref = useRef<HTMLElement | null>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end start"] });
  const stageY = useTransform(scrollYProgress, [0, 1], ["0%", "14%"]);
  const contentY = useTransform(scrollYProgress, [0, 1], ["0%", "-8%"]);

  useEffect(() => {
    if (reduce || paused || safeSlides.length < 2) return;
    const id = window.setInterval(() => setIndex((i) => (i + 1) % safeSlides.length), 6500);
    return () => window.clearInterval(id);
  }, [reduce, paused, safeSlides.length]);

  const active = safeSlides[index] ?? safeSlides[0];

  return (
    <section
      ref={ref}
      className="hero"
      aria-label="Fatboy SSE — on air"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
    >
      <motion.div className="hero__stage" style={reduce ? undefined : { y: stageY }}>
        {safeSlides.map((s, i) => (
          <div key={`${s.image}-${i}`} className={cn("hero__slide", i === index && "is-active")} aria-hidden={i !== index}>
            {s.image && (
              <Image
                src={s.image}
                alt={s.alt || "Fatboy SSE official video still"}
                fill
                priority={i === 0}
                fetchPriority={i === 0 ? "high" : "auto"}
                sizes="100vw"
                className="hero__img"
              />
            )}
          </div>
        ))}
        <div className="hero__scrim" aria-hidden="true" />
        <div className="hero__grid" aria-hidden="true" />
      </motion.div>

      <div className="hero__bug mono"><i className="tally" aria-hidden="true" /> On air <span>·</span> CH. 24</div>
      <p className="hero__rail mono" aria-hidden="true"><span>Irvington, NJ</span><span>Est. 1993</span><span>Official HQ</span></p>

      <motion.div className="hero__content" style={reduce ? undefined : { y: contentY }}>
        <p className="hero__kicker mono"><span className="cue-dot" aria-hidden="true" /> {kicker}</p>
        <h1 className="hero__title">
          <span className="hero__line">
            <motion.span
              className="hero__word"
              initial={reduce ? false : { y: "108%" }}
              animate={{ y: "0%" }}
              transition={{ duration: 0.85, ease: [0.16, 1, 0.3, 1], delay: 0.12 }}
            >
              FATBOY
            </motion.span>
          </span>
          <span className="hero__line hero__line--two">
            <span className="hero__clip">
              <motion.span
                className="hero__word hero__word--outline"
                initial={reduce ? false : { y: "108%" }}
                animate={{ y: "0%" }}
                transition={{ duration: 0.85, ease: [0.16, 1, 0.3, 1], delay: 0.24 }}
              >
                SSE<span className="hero__word-dot">.</span>
              </motion.span>
            </span>
            <motion.span
              className="hero__tag"
              initial={reduce ? false : { opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1], delay: 0.7 }}
            >
              <span className="mono">Rap on one side.</span>
              <span className="mono">Comedy on the other.</span>
            </motion.span>
          </span>
        </h1>

        <motion.div
          className="hero__lower"
          initial={reduce ? false : { opacity: 0, y: 22 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1], delay: 0.82 }}
        >
          <div className="hero__still">
            <span className="mono">Still {String(index + 1).padStart(2, "0")} / {String(safeSlides.length).padStart(2, "0")} — {active.kicker}</span>
            <p>{active.line}</p>
          </div>
          <div className="hero__actions">
            {featuredRelease && (
              <Link href={`/music/${featuredRelease.slug}`} className="btn btn--lime">
                <PlayIcon width={16} height={16} /> New: {featuredRelease.title}
              </Link>
            )}
            {featuredVideo && (
              <Link href={`/videos/${featuredVideo.slug}`} className="btn btn--ghost-light">
                Watch the video <ArrowUpRightIcon width={16} height={16} />
              </Link>
            )}
            <Link href="/booking" className="hero__text-link">
              Book Fatboy SSE <ArrowRightIcon width={18} height={18} />
            </Link>
          </div>
        </motion.div>
      </motion.div>

      {safeSlides.length > 1 && (
        <div className="hero__dots" role="tablist" aria-label="Hero stills">
          {safeSlides.map((s, i) => (
            <button
              key={i}
              type="button"
              role="tab"
              aria-selected={i === index}
              aria-label={`Show still ${String(i + 1).padStart(2, "0")}: ${s.kicker}`}
              className={cn("hero__dot", i === index && "is-active")}
              onClick={() => setIndex(i)}
            >
              <span className="mono">{String(i + 1).padStart(2, "0")}</span>
              <i aria-hidden="true" />
            </button>
          ))}
        </div>
      )}
      <div className="hero__scroll mono" aria-hidden="true">Scroll <span /></div>
    </section>
  );
}
