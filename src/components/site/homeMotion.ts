"use client";

import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import Lenis from "lenis";
import { CATALOGUE } from "@/content/catalogue";
import { BOX_SVG } from "./boxSvg";
import { firePeekConfetti } from "./confetti";
import { initMerchRail } from "./merchRail";

gsap.registerPlugin(ScrollTrigger);

type Cleanup = () => void;

const q = <T extends Element = HTMLElement>(sel: string, root: ParentNode = document) => root.querySelector<T>(sel);
const qa = <T extends Element = HTMLElement>(sel: string, root: ParentNode = document) => Array.from(root.querySelectorAll<T>(sel));
const clamp = (v: number, min: number, max: number) => Math.min(max, Math.max(min, v));
const finePointer = () => window.matchMedia("(hover: hover) and (pointer: fine)").matches;

const PLAY_SVG =
  '<svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M5 5a2 2 0 0 1 3.008-1.728l11.997 6.998a2 2 0 0 1 .003 3.458l-12 7A2 2 0 0 1 5 19z"></path></svg>';
const PAUSE_SVG =
  '<svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><rect x="14" y="3" width="5" height="18" rx="1"></rect><rect x="5" y="3" width="5" height="18" rx="1"></rect></svg>';

/* ------------------------------------------------------------------ */
/* Catalogue / disc arc                                                */
/* ------------------------------------------------------------------ */

type Platform = { key: string; name: string; href: string; icon: string };

const PLATFORMS: Platform[] = [
  {
    key: "soundcloud",
    name: "SoundCloud",
    href: "https://soundcloud.com/fatboysse",
    icon: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" aria-hidden="true"><path d="M1 14.5v3M3.5 12.5v5M6 11v6.5M8.5 10v7.5M11 8.5v9h8.5a3.5 3.5 0 0 0 0-7 5.5 5.5 0 0 0-8.5-2z"></path></svg>',
  },
  {
    key: "spotify",
    name: "Spotify",
    href: "https://open.spotify.com/artist/3z2IySIVkUy23tiLxLy4Wh",
    icon: '<svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zm4.4 14.4a.7.7 0 0 1-1 .2c-2.6-1.6-5.9-2-9.8-1.1a.7.7 0 1 1-.3-1.4c4.3-1 7.9-.6 10.8 1.2.4.2.5.7.3 1.1zm1.2-2.7a.9.9 0 0 1-1.2.3c-3-1.9-7.6-2.4-11.1-1.3a.9.9 0 1 1-.5-1.7c4-1.2 9-.7 12.5 1.5.4.3.5.8.3 1.2zm.1-2.9C14.1 8.6 8.3 8.4 5 9.4a1.1 1.1 0 1 1-.6-2.1c3.8-1.1 10.2-.9 14.2 1.4a1.1 1.1 0 0 1-1.1 1.9z"></path></svg>',
  },
  {
    key: "apple",
    name: "Apple Music",
    href: "https://music.apple.com/us/artist/fatboy-sse/1102463810",
    icon: '<svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M16.4 3.2c.2 1.6-.5 3.1-1.4 4.2-.9 1-2.2 1.8-3.5 1.7-.2-1.4.5-2.9 1.4-3.9.9-1 2.3-1.8 3.5-2zm2.9 12.6c-.5 1.2-.8 1.8-1.5 2.9-1 1.5-2.4 3.4-4.1 3.4-1.5 0-1.9-1-4-1s-2.5 1-4 1c-1.7 0-3-1.7-4-3.2C.6 15.4.3 10.6 2.1 8.1c1.1-1.6 2.8-2.5 4.4-2.5 1.6 0 2.6 1 4 1 1.3 0 2.2-1 4.1-1 1.5 0 3.1.8 4.2 2.2-3.7 2-3.1 7.2.5 8z"></path></svg>',
  },
  {
    key: "youtube",
    name: "YouTube",
    href: "https://www.youtube.com/@fatboysseyoutube",
    icon: '<svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M23 7.5a3 3 0 0 0-2.1-2.1C19 4.9 12 4.9 12 4.9s-7 0-8.9.5A3 3 0 0 0 1 7.5 31 31 0 0 0 .5 12 31 31 0 0 0 1 16.5a3 3 0 0 0 2.1 2.1c1.9.5 8.9.5 8.9.5s7 0 8.9-.5a3 3 0 0 0 2.1-2.1A31 31 0 0 0 23.5 12 31 31 0 0 0 23 7.5zM9.75 15.02V8.98L15.5 12l-5.75 3.02z"></path></svg>',
  },
  {
    key: "audiomack",
    name: "Audiomack",
    href: "https://audiomack.com/fatboysse",
    icon: '<svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><rect x="2" y="9" width="2.4" height="6" rx="1"></rect><rect x="6" y="6" width="2.4" height="12" rx="1"></rect><rect x="10" y="3" width="2.4" height="18" rx="1"></rect><rect x="14" y="7" width="2.4" height="10" rx="1"></rect><rect x="18" y="10" width="2.4" height="4" rx="1"></rect></svg>',
  },
  {
    key: "tidal",
    name: "Tidal",
    href: "https://tidal.com/browse/artist/1102463810",
    icon: '<svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M6 4l4 4-4 4-4-4zM18 4l4 4-4 4-4-4zM12 10l4 4-4 4-4-4z"></path></svg>',
  },
];

/* ------------------------------------------------------------------ */

let homeLenis: Lenis | null = null;

export function setHomeScrollLocked(locked: boolean) {
  if (homeLenis) {
    if (locked) homeLenis.stop();
    else homeLenis.start();
  }
  document.body.style.overflow = locked ? "hidden" : "";
}

export function initHomeMotion(): Cleanup {
  const cleanups: Cleanup[] = [];
  const mm = window.matchMedia("(prefers-reduced-motion: reduce)");
  const reduce = mm.matches;

  /* ---------- Navbar, scroll progress, anchor scrolling ---------- */
  const nav = q<HTMLElement>("nav.navbar");
  const progressBar = q<HTMLElement>(".scroll-progress-bar");
  let lastY = window.scrollY;
  let lenis: Lenis | null = null;
  let docMax = 0;
  let vw = window.innerWidth;
  let vh = window.innerHeight;
  let navSolid = false;
  let navScrolled = false;
  let navHidden = false;
  let progress = -1;

  // Measurements are cached and only refreshed on resize / ScrollTrigger refresh.
  const measureViewport = () => {
    vw = window.innerWidth;
    vh = window.innerHeight;
    docMax = Math.max(0, document.documentElement.scrollHeight - vh);
  };
  const onResize = () => measureViewport();
  if (progressBar) progressBar.style.transformOrigin = "0 50%";

  const onScroll = () => {
    const y = window.scrollY;
    if (nav) {
      const solid = y > 80;
      const scrolled = y > 4;
      if (solid !== navSolid) {
        nav.classList.toggle("navbar--solid", solid);
        navSolid = solid;
      }
      if (scrolled !== navScrolled) {
        nav.classList.toggle("navbar--scrolled", scrolled);
        navScrolled = scrolled;
      }
      let hidden = navHidden;
      if (y < lastY - 4 || y < 0.6 * vh) hidden = false;
      else if (vw > 640 && y > 0.6 * vh && y > lastY + 4) hidden = true;
      if (hidden !== navHidden) {
        nav.classList.toggle("navbar--hidden", hidden);
        navHidden = hidden;
      }
    }
    if (progressBar) {
      const next = docMax > 0 ? clamp(y / docMax, 0, 1) : 0;
      if (next !== progress) {
        progress = next;
        progressBar.style.transform = `scaleX(${next.toFixed(4)})`;
      }
    }
    lastY = y;
  };
  measureViewport();
  onScroll();
  window.addEventListener("scroll", onScroll, { passive: true });
  window.addEventListener("resize", onResize, { passive: true });
  cleanups.push(() => {
    window.removeEventListener("scroll", onScroll);
    window.removeEventListener("resize", onResize);
  });

  const scrollToId = (id: string) => {
    const el = document.getElementById(id);
    if (!el) return;
    if (lenis) lenis.scrollTo(el, { offset: -64, duration: 1.2 });
    else el.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" });
  };

  if (!reduce) {
    lenis = new Lenis({ duration: 1.05, smoothWheel: true, touchMultiplier: 1.4 });
    homeLenis = lenis;
    const raf = (time: number) => lenis?.raf(time * 1000);
    gsap.ticker.add(raf);
    gsap.ticker.lagSmoothing(0);
    lenis.on("scroll", () => ScrollTrigger.update());
    cleanups.push(() => {
      gsap.ticker.remove(raf);
      if (homeLenis === lenis) homeLenis = null;
      lenis?.destroy();
      lenis = null;
    });
  }

  // Smooth anchor navigation for in-page links
  const onAnchorClick = (e: MouseEvent) => {
    const a = (e.target as Element | null)?.closest?.("a[href^='#']") as HTMLAnchorElement | null;
    if (!a) return;
    const id = a.getAttribute("href")?.slice(1);
    if (!id) return;
    const el = document.getElementById(id);
    if (!el) return;
    e.preventDefault();
    scrollToId(id);
    history.replaceState(null, "", `#${id}`);
  };
  document.addEventListener("click", onAnchorClick);
  cleanups.push(() => document.removeEventListener("click", onAnchorClick));

  ScrollTrigger.addEventListener("refresh", measureViewport);
  cleanups.push(() => ScrollTrigger.removeEventListener("refresh", measureViewport));

  cleanups.push(
    () =>
      void mm.addEventListener("change", () => {
        // preferences that flip after load need a reload to fully re-init
        window.location.reload();
      })
  );

  /* ---------- Custom cursor ---------- */
  if (!reduce && finePointer()) {
    const dot = document.createElement("div");
    const ring = document.createElement("div");
    dot.className = "cursor-dot";
    ring.className = "cursor-ring";
    dot.setAttribute("aria-hidden", "true");
    ring.setAttribute("aria-hidden", "true");
    document.body.append(dot, ring);
    document.body.style.setProperty("cursor", "none", "important");

    let mx = window.innerWidth / 2;
    let my = window.innerHeight / 2;
    let rx = mx;
    let ry = my;
    let raf = 0;
    const render = () => {
      rx += (mx - rx) * 0.12;
      ry += (my - ry) * 0.12;
      ring.style.transform = `translate3d(${rx}px, ${ry}px, 0)`;
      if (Math.abs(mx - rx) > 0.2 || Math.abs(my - ry) > 0.2) raf = requestAnimationFrame(render);
      else raf = 0;
    };
    const wake = () => {
      if (!raf) raf = requestAnimationFrame(render);
    };
    const onMove = (e: PointerEvent) => {
      mx = e.clientX;
      my = e.clientY;
      dot.style.transform = `translate3d(${mx}px, ${my}px, 0)`;
      const hot = (e.target as Element | null)?.closest?.("a, button, [role='button'], .stream-tab, input, .dcc-slide");
      ring.classList.toggle("cursor-ring--hover", Boolean(hot));
      wake();
    };
    window.addEventListener("pointermove", onMove, { passive: true });
    cleanups.push(() => {
      window.removeEventListener("pointermove", onMove);
      cancelAnimationFrame(raf);
      dot.remove();
      ring.remove();
      document.body.style.removeProperty("cursor");
    });
  }

  /* ---------- Magnetic hover ---------- */
  if (!reduce && finePointer()) {
    const targets = qa<HTMLElement>(
      ".navbar-cta, .tip-btn, .fan-submit-btn, .merch-shop-btn, .merch-notify-all-btn, .epk-kit-btn, .stream-platform-arrow"
    );
    targets.forEach((el) => {
      const xTo = gsap.quickTo(el, "x", { duration: 0.45, ease: "power3.out" });
      const yTo = gsap.quickTo(el, "y", { duration: 0.45, ease: "power3.out" });
      const move = (e: PointerEvent) => {
        const r = el.getBoundingClientRect();
        const dx = e.clientX - (r.left + r.width / 2);
        const dy = e.clientY - (r.top + r.height / 2);
        xTo(dx * 0.28);
        yTo(dy * 0.34);
      };
      const leave = () => {
        xTo(0);
        yTo(0);
      };
      el.addEventListener("pointermove", move);
      el.addEventListener("pointerleave", leave);
      cleanups.push(() => {
        el.removeEventListener("pointermove", move);
        el.removeEventListener("pointerleave", leave);
      });
    });
  }

  /* ---------- IDLE: hero bg parallax (reference scrub 1.5) ---------- */
  if (!reduce) {
    const hero = q<HTMLElement>(".hero-section");
    const heroVideo = q<HTMLElement>(".hero-bg-video");
    const heroContent = q<HTMLElement>(".hero-signature-center");
    const ctx = gsap.context(() => {
      if (hero && heroVideo) {
        gsap.to(heroVideo, {
          scale: 1.5,
          ease: "none",
          scrollTrigger: { trigger: hero, start: "top top", end: "bottom top", scrub: 1.5 },
        });
      }
      if (hero && heroContent) {
        gsap.to(heroContent, {
          opacity: 0,
          y: -25,
          ease: "none",
          scrollTrigger: { trigger: hero, start: "35% top", end: "75% top", scrub: 1 },
        });
      }
    });
    cleanups.push(() => ctx.revert());
  }

  /* ---------- 1. Photo grid: pinned zoom choreography + video ---------- */
  const pgrid = q<HTMLElement>("#video");
  const collage = q<HTMLElement>(".pgrid-collage", pgrid ?? document);
  const pgridVideo = q<HTMLVideoElement>(".pgrid-video-cell video", pgrid ?? document);
  if (pgrid && pgridVideo) {
    const src = "/assets/video/featured-video.mp4";
    // Warm the video and collage photos ahead of the pin so nothing decodes mid-scroll.
    let videoStarted = false;
    const collageImgs = collage ? Array.from(collage.querySelectorAll<HTMLImageElement>(".pgrid-cell-img")) : [];
    const warmPgrid = () => {
      pgridVideo.preload = "auto";
      try {
        pgridVideo.load();
      } catch {
        /* ignore */
      }
      if (!reduce) {
        pgridVideo.muted = true;
        pgridVideo.playsInline = true;
        // Start muted playback early to decode the first frame; pause and rewind
        // before the reference trigger so the visible start timing is unchanged.
        void pgridVideo
          .play()
          .then(() => {
            if (videoStarted) return;
            pgridVideo.pause();
            try {
              pgridVideo.currentTime = 0;
            } catch {
              /* ignore */
            }
          })
          .catch(() => undefined);
      }
      collageImgs.forEach((img) => {
        const p = img.decode?.();
        if (p) p.catch(() => undefined);
      });
    };
    warmPgrid();
    if (reduce) {
      pgridVideo.src = src;
      pgridVideo.muted = true;
      pgridVideo.loop = true;
      pgridVideo.playsInline = true;
      pgridVideo.addEventListener("pointerenter", () => void pgridVideo.play().catch(() => undefined));
      cleanups.push(() => pgridVideo.pause());
    } else {
      gsap.set(pgridVideo, { opacity: 1 });
      const startVideo = () => {
        videoStarted = true;
        if (!pgridVideo.getAttribute("src")) pgridVideo.src = src;
        pgridVideo.muted = true;
        pgridVideo.playsInline = true;
        void pgridVideo.play().catch(() => undefined);
      };
      const ctx = gsap.context(() => {
        ScrollTrigger.create({
          trigger: pgrid,
          start: "top 60%",
          once: true,
          onEnter: startVideo,
        });
        const strips = [
          q<HTMLElement>(".pgrid-strip--top", pgrid),
          q<HTMLElement>(".pgrid-strip--bottom", pgrid),
        ].filter(Boolean) as HTMLElement[];
        let tl: gsap.core.Timeline | null = null;
        const build = () => {
          tl?.kill();
          const h = window.innerHeight;
          const total = pgrid.offsetHeight - h;
          const l = total > h ? (total - h) / total : 1;
          tl = gsap.timeline({
            scrollTrigger: { trigger: pgrid, start: "top top", end: "bottom bottom", scrub: 1.2, invalidateOnRefresh: true },
          });
          tl.to({}, { duration: 0.1 * l });
          if (collage) tl.to(collage, { scale: 3.05, ease: "power2.inOut", duration: 0.78 * l }, 0.1 * l);
          tl.to(strips, { opacity: 0, duration: 0.08 * l, ease: "power2.in" }, 0.1 * l);
          tl.to({}, { duration: Math.max(0.01, 1 - 0.88 * l) }, 0.88 * l);
        };
        build();
        ScrollTrigger.addEventListener("refreshInit", build);
        cleanups.push(() => ScrollTrigger.removeEventListener("refreshInit", build));
      });
      cleanups.push(() => {
        ctx.revert();
        pgridVideo.pause();
      });
    }
  }

  /* ---------- 2. Merch: box drop, scrub timeline, rail carousel ---------- */
  const merch = q<HTMLElement>(".merch-section");
  const track = q<HTMLElement>(".merch-reveal-track");
  if (merch && track) {
    // Box drop once when the merch section enters
    if (!reduce) {
      const dropTrigger = ScrollTrigger.create({
        trigger: merch,
        start: "top 92%",
        once: true,
        onEnter: () => {
          const r = merch.getBoundingClientRect();
          if (r.top < 0 || r.top > window.innerHeight) return;
          const box = document.createElement("div");
          box.className = "box-drop";
          box.setAttribute("aria-hidden", "true");
          box.innerHTML = BOX_SVG;
          document.body.appendChild(box);
          const iw = window.innerWidth;
          const ih = window.innerHeight;
          const w = Math.min(Math.max(0.34 * iw, 190), 320);
          const o = Math.random() > 0.5 ? -1 : 1;
          const n = iw / 2 - w / 2 + o * iw * 0.12;
          gsap.set(box, { width: w, x: n, y: -(0.95 * w), rotation: -14 * o, transformOrigin: "50% 50%" });
          gsap
            .timeline({ onComplete: () => box.remove() })
            .to(box, { y: ih + 0.4 * w, duration: 2.3, ease: "power1.in" }, 0)
            .to(box, { x: n - o * iw * 0.18, duration: 2.3, ease: "sine.inOut" }, 0)
            .to(box, { rotation: 230 * o, duration: 2.3, ease: "power1.inOut" }, 0);
        },
      });
      cleanups.push(() => dropTrigger.kill());
    }

    const stage = q<HTMLElement>(".merch-stage", merch);
    const rail = q<HTMLElement>(".merch-stage-rail", merch);
    const intro = q<HTMLElement>(".merch-stage-intro", merch);
    const cta = q<HTMLElement>(".merch-cta-block", merch);
    const word = q<HTMLElement>(".merch-stage-word", merch);
    const sigPaths = qa<SVGPathElement>(".merch-stage-signature path", merch);
    let railTl: gsap.core.Timeline | null = null;

    // Reference clothing-rail physics + product detail modal
    initMerchRail({
      merch,
      reduce,
      cleanups,
      onModalChange: (open) => {
        document.documentElement.classList.toggle("rail-open", open);
        if (!lenis) return;
        if (open) lenis.stop();
        else lenis.start();
      },
    });

    if (!reduce && stage && rail && intro && cta && word) {
      const ctx = gsap.context(() => {
        // Signature strokes draw in, then fill, then intro slides out and rail comes in
        sigPaths.forEach((p) => {
          let len = 1200;
          try {
            len = p.getTotalLength();
          } catch {
            len = 1200;
          }
          gsap.set(p, { strokeDasharray: len, strokeDashoffset: len + 1, fillOpacity: 0 });
        });
        gsap.set(rail, { opacity: 0, x: Math.round(0.55 * rail.clientWidth) });
        gsap.set(cta, { opacity: 0, y: 16 });
        gsap.set(intro, { opacity: 1, x: 0 });
        gsap.set(word, { scale: 1 });

        const n = sigPaths.length;
        const c = 0.3 * (n - 1) + 1;
        railTl = gsap.timeline({
          scrollTrigger: { trigger: track, start: "top top", end: "bottom bottom", scrub: 1, invalidateOnRefresh: true },
        });
        if (n) railTl.to(sigPaths, { strokeDashoffset: 0, duration: 1, ease: "power2.inOut", stagger: 0.3 }, 0);
        railTl.to(sigPaths, { fillOpacity: 1, duration: 0.8, stagger: 0.05, ease: "none" }, Math.max(0, c - 0.3));
        railTl.to(word, { scale: 1.04, duration: 0.8, ease: "power2.out" }, Math.max(0, c - 0.3));
        railTl.to({}, { duration: 0.7 });
        railTl.to(intro, { opacity: 0, x: "-130%", duration: 0.9, ease: "power2.in" });
        railTl.to(rail, { opacity: 1, x: 0, duration: 1.2, ease: "power3.out" });
        railTl.to(cta, { opacity: 1, y: 0, duration: 0.6, ease: "power3.out" }, "-=0.3");
        railTl.to({}, { duration: 2.6 });
      });
      cleanups.push(() => {
        railTl?.kill();
        ctx.revert();
      });
    } else if (reduce) {
      if (rail) {
        rail.style.opacity = "1";
        rail.style.transform = "none";
      }
      if (intro) intro.style.display = "none";
      if (cta) {
        cta.style.opacity = "1";
        cta.style.transform = "none";
      }
    }

    // CTA actions: join-list scrolls to #join; shop shows an honest note when no store is connected
    const notify = q<HTMLElement>(".merch-notify-all-btn", merch);
    if (notify) {
      const onClick = () => scrollToId("join");
      notify.addEventListener("click", onClick);
      cleanups.push(() => notify.removeEventListener("click", onClick));
    }
    const shop = q<HTMLElement>(".merch-shop-btn", merch);
    if (shop) {
      const onClick = (e: MouseEvent) => {
        if (shop.tagName === "A" && shop.getAttribute("href")) return;
        e.preventDefault();
        const row = shop.closest(".merch-cta-row");
        if (!row || row.querySelector(".fbs-tip-note")) return;
        const p = document.createElement("p");
        p.className = "fbs-tip-note";
        p.setAttribute("role", "status");
        p.textContent = "The merch store is not connected yet. Join the list and the team will write when the drop opens.";
        row.appendChild(p);
      };
      shop.addEventListener("click", onClick);
      cleanups.push(() => shop.removeEventListener("click", onClick));
    }
  }

  /* ---------- Stream: disc arc physics + audio + platforms + filters ---------- */
  initStream(cleanups, reduce);

  /* ---------- 4b. Peek panel: play, skip, seek, volume ---------- */
  initPeek(cleanups, reduce);

  /* ---------- 3. Fan pass: swing, drag, flip + reveal ---------- */
  initFanPass(cleanups, reduce);

  /* ---------- 5. EPK: tilt, reveal, counters ---------- */
  initEpk(cleanups, reduce);

  return () => {
    cleanups.forEach((fn) => {
      try {
        fn();
      } catch {
        /* ignore */
      }
    });
    ScrollTrigger.getAll().forEach((t) => t.kill());
  };
}

/* ================================================================== */
/* Stream                                                              */
/* ================================================================== */

function initStream(cleanups: Cleanup[], reduce: boolean) {
  const root = q<HTMLElement>(".dcc-root");
  const section = q<HTMLElement>("#stream");
  if (!root || !section) return;
  const allSlides = qa<HTMLElement>(".dcc-slide", root);
  if (!allSlides.length) return;

  const audio = q<HTMLAudioElement>("audio", section);
  const titleEl = q<HTMLElement>(".stream-meta-title", section);
  const tagEl = q<HTMLElement>(".stream-meta-tag", section);
  const srEl = q<HTMLElement>(".dcc-sr", root);
  const npBar = q<HTMLElement>(".now-playing-bar", section);
  const npTitle = q<HTMLElement>(".now-playing-title", section);
  const npSub = q<HTMLElement>(".now-playing-sub", section);
  const npArt = q<HTMLImageElement>(".now-playing-art", section);
  const npOpen = q<HTMLAnchorElement>(".now-playing-open", section);
  const npOpenLabel = q<HTMLElement>(".now-playing-open-label", section);
  const npRange = q<HTMLInputElement>(".now-playing-progress input[type=range]", section);
  const npTimeCurrent = q<HTMLElement>(".now-playing-progress span", section);
  const npTimeTotal = qa<HTMLElement>(".now-playing-progress span", section)[1] ?? null;
  const npToggle = q<HTMLButtonElement>(".now-playing-toggle", section);
  const npHandle = q<HTMLButtonElement>(".now-playing-handle", section);
  const npClose = q<HTMLButtonElement>(".now-playing-close", section);

  const typeLabel = (t: string) => (t === "album" ? "Album" : t === "ep" ? "EP" : "Single");
  const tagFor = (i: number) => {
    const r = CATALOGUE[i];
    if (!r) return "";
    return `${typeLabel(r.type)} · ${r.year} · ${r.tracks} ${r.tracks === 1 ? "track" : "tracks"}`;
  };
  const fmt = (s: number) => {
    if (!Number.isFinite(s) || s < 0) s = 0;
    const m = Math.floor(s / 60);
    return `${m}:${String(Math.floor(s % 60)).padStart(2, "0")}`;
  };

  // slide index -> catalogue index (set by the filter)
  let order: number[] = allSlides.map((_, i) => i);
  let target = 0;
  let a = 0;
  let va = 0;
  let b = 0;
  let vb = 0;
  let playing = false;
  let activeIndex = 0;
  let platformIdx = 0;
  let shuffle = false;
  let rafId = 0;
  let lastT = 0;
  let filterType = "all";
  let query = "";

  const renderPlatform = () => {
    const p = PLATFORMS[platformIdx];
    const cur = q<HTMLElement>(".stream-platform-current", section);
    if (cur) {
      const iconSpan = cur.querySelector<HTMLElement>("[role='img']");
      if (iconSpan) {
        iconSpan.setAttribute("aria-label", p.name);
        const inner = iconSpan.querySelector<HTMLElement>("span.relative");
        if (inner) inner.innerHTML = p.icon;
      }
      const name = cur.querySelector<HTMLElement>(".stream-platform-name");
      if (name) name.textContent = p.name;
      if (!reduce) {
        const beam = cur.closest<HTMLElement>(".stream-platform-beam");
        if (beam) gsap.fromTo(beam, { opacity: 0.35 }, { opacity: 1, duration: 0.45, ease: "power2.out" });
      }
    }
    if (npOpen && npOpenLabel) {
      npOpenLabel.textContent = `Listen on ${p.name}`;
      npOpen.href = p.href;
      const r = CATALOGUE[activeIndex];
      npOpen.setAttribute("aria-label", `Listen to ${r?.title ?? "this release"} on ${p.name}`);
    }
  };

  const setPlayUI = () => {
    root.toggleAttribute("data-playing", playing);
    const btn = q<HTMLButtonElement>(".stream-meta-controls button[aria-label='Play'], .stream-meta-controls button[aria-label='Pause']", section);
    if (btn) {
      btn.setAttribute("aria-label", playing ? "Pause" : "Play");
      const inner = btn.querySelector<HTMLElement>("span.relative") ?? btn;
      inner.innerHTML = playing ? PAUSE_SVG : PLAY_SVG;
    }
    if (npToggle) {
      npToggle.setAttribute("aria-label", playing ? "Pause" : "Play");
      npToggle.innerHTML = playing ? PAUSE_SVG : PLAY_SVG;
    }
  };

  const setActive = (catIdx: number, autoplay = false) => {
    activeIndex = catIdx;
    const r = CATALOGUE[catIdx];
    if (!r) return;
    const pos = order.indexOf(catIdx);
    allSlides.forEach((s) => {
      const idx = Number(s.dataset.cat ?? -1);
      if (idx === catIdx) {
        s.setAttribute("aria-current", "true");
        s.setAttribute("data-active", "");
        s.tabIndex = 0;
      } else {
        s.removeAttribute("aria-current");
        s.removeAttribute("data-active");
        s.tabIndex = -1;
      }
    });
    if (titleEl) titleEl.textContent = r.title;
    if (tagEl) tagEl.textContent = tagFor(catIdx);
    if (srEl) srEl.textContent = `Release ${Math.max(0, pos) + 1} of ${order.length}: ${r.title}`;
    if (npTitle) npTitle.textContent = r.title;
    if (npSub) npSub.textContent = `${typeLabel(r.type)} · ${r.year} · 30-second preview`;
    if (npArt) {
      npArt.src = r.art;
      npArt.alt = r.title;
    }
    if (npRange) npRange.setAttribute("aria-label", `Seek in ${r.title}`);
    if (npOpen) {
      npOpen.href = PLATFORMS[platformIdx].href;
      npOpen.setAttribute("aria-label", `Listen to ${r.title} on ${PLATFORMS[platformIdx].name}`);
    }
    if (audio) {
      if (autoplay || playing) {
        audio.preload = "auto";
        audio.src = r.preview;
        audio.load();
        void audio.play().catch(() => {
          playing = false;
          setPlayUI();
        });
      } else {
        // Only swap the source when nothing is playing, to keep the current preview loaded
        if (audio.paused) audio.src = r.preview;
      }
    }
  };

  const visibleSlides = () => order.map((catIdx) => allSlides[catIdx]).filter(Boolean) as HTMLElement[];
  const slidePos = (slide: HTMLElement) => order.indexOf(Number(slide.dataset.cat ?? -1));

  const layout = () => {
    const slides = visibleSlides();
    const n = slides.length;
    slides.forEach((el) => {
      const i = slidePos(el);
      if (i < 0) return;
      // wrap around the catalogue like the reference (last releases sit left of the first)
      const wrap = (d: number) => {
        if (n <= 1) return d;
        let w = ((d % n) + n) % n;
        if (w > n / 2) w -= n;
        return w;
      };
      const r = wrap(i - target);
      const s = wrap(i - a);
      const abs = Math.abs(s);
      const x = r * 1.02;
      const y = -r * 0.24;
      const z = Math.min(abs, 2.2) * 0.42;
      const yaw = 22 + s * -10;
      const roll = s * 110;
      const glint = 3 * yaw + 40 * x;
      const zi = 100 + Math.round(10 * s);
      const opacity = s < -2.5 ? Math.max(0, 1 - (-s - 2.5) / 1.2) : 1;
      const hidden = r < -4 || r > 2.8 || n === 0;
      el.style.transform = `translate3d(calc(${x.toFixed(3)} * var(--dcc-s)), calc(${y.toFixed(3)} * var(--dcc-s)), calc(${z.toFixed(3)} * var(--dcc-s))) rotateZ(-6deg) rotateY(${yaw.toFixed(2)}deg) rotateX(8deg)`;
      el.style.zIndex = String(zi);
      el.style.opacity = String(opacity);
      el.style.visibility = hidden ? "hidden" : "visible";
      el.style.pointerEvents = hidden ? "none" : "auto";
      el.style.setProperty("--dcc-roll", `${roll.toFixed(2)}deg`);
      el.style.setProperty("--dcc-glint", `${glint.toFixed(2)}deg`);
    });
    // lagging tilt layer follows a little behind
    root.style.setProperty("--dcc-a", String(a));
  };

  const stepSpring = (dt: number) => {
    const omega = (Math.PI * 2) / 0.9;
    const slideF = 1 - 0.22 / 2;
    const zeta = clamp(1 - slideF * 0.72, 0.25, 0.9);
    const ka = omega * omega;
    const ca = 2 * zeta * omega;
    va += (-ka * (a - target) - ca * va) * dt;
    a += va * dt;
    const ob = omega * 1.05;
    const kb = ob * ob;
    const cb = 2 * (zeta + 0.05) * ob;
    vb += (-kb * (b - a) - cb * vb) * dt;
    b += vb * dt;
  };

  const loop = (t: number) => {
    if (!lastT) lastT = t;
    const dt = Math.min(0.032, (t - lastT) / 1000);
    lastT = t;
    if (reduce) {
      a = target;
      b = target;
      va = vb = 0;
    } else {
      stepSpring(dt);
      if (Math.abs(a - target) < 0.001 && Math.abs(va) < 0.001) {
        a = target;
        va = 0;
      }
    }
    layout();
    const settled = reduce || (Math.abs(a - target) < 0.002 && Math.abs(va) < 0.002 && Math.abs(b - a) < 0.002);
    if (settled) {
      a = target;
      b = target;
      va = vb = 0;
      layout();
      rafId = 0;
      lastT = 0;
      return;
    }
    rafId = requestAnimationFrame(loop);
  };
  const wake = () => {
    if (!rafId) {
      lastT = 0;
      rafId = requestAnimationFrame(loop);
    }
  };

  const select = (pos: number, opts: { play?: boolean; immediate?: boolean } = {}) => {
    const n = order.length;
    if (!n) return;
    const next = clamp(pos, 0, n - 1);
    const changed = next !== target;
    target = next;
    if (opts.immediate || reduce) {
      a = target;
      b = target;
      va = vb = 0;
      layout();
    } else {
      wake();
    }
    if (changed || opts.play) {
      const catIdx = order[target];
      setActive(catIdx, Boolean(opts.play && playing) || Boolean(opts.play));
    } else if (opts.play) {
      setActive(order[target], true);
    }
  };

  const togglePlay = () => {
    if (!audio) return;
    if (playing && !audio.paused) {
      audio.pause();
      return;
    }
    const r = CATALOGUE[activeIndex];
    if (audio.src !== r?.preview) audio.src = r?.preview ?? "";
    audio.preload = "auto";
    audio.play().catch(() => {
      playing = false;
      setPlayUI();
    });
  };

  // audio event wiring
  if (audio) {
    const onPlay = () => {
      playing = true;
      setPlayUI();
    };
    const onPause = () => {
      playing = false;
      setPlayUI();
    };
    const onMeta = () => {
      if (npRange) {
        npRange.max = String(audio.duration || 1);
        npRange.disabled = !Number.isFinite(audio.duration);
      }
    };
    const onTime = () => {
      if (npRange && document.activeElement !== npRange) npRange.value = String(audio.currentTime || 0);
      if (npRange) npRange.setAttribute("aria-valuetext", `${fmt(audio.currentTime)} of ${fmt(audio.duration)}`);
      if (npTimeCurrent) npTimeCurrent.textContent = fmt(audio.currentTime);
      if (npTimeTotal && Number.isFinite(audio.duration)) {
        const total = fmt(audio.duration);
        if (npTimeTotal.textContent !== total) npTimeTotal.textContent = total;
      }
    };
    const onEnded = () => {
      playing = false;
      setPlayUI();
    };
    audio.addEventListener("play", onPlay);
    audio.addEventListener("pause", onPause);
    audio.addEventListener("loadedmetadata", onMeta);
    audio.addEventListener("timeupdate", onTime);
    audio.addEventListener("ended", onEnded);
    cleanups.push(() => {
      audio.removeEventListener("play", onPlay);
      audio.removeEventListener("pause", onPause);
      audio.removeEventListener("loadedmetadata", onMeta);
      audio.removeEventListener("timeupdate", onTime);
      audio.removeEventListener("ended", onEnded);
      audio.pause();
    });
    if (npRange) {
      const onSeek = () => {
        if (Number.isFinite(audio.duration)) audio.currentTime = Number(npRange.value);
      };
      npRange.addEventListener("input", onSeek);
      cleanups.push(() => npRange.removeEventListener("input", onSeek));
    }
  }

  /* transport buttons */
  const controls = q<HTMLElement>(".stream-meta-controls", section);
  if (controls) {
    const next = () => {
      if (!order.length) return;
      const n = order.length;
      const pos = shuffle ? Math.floor(Math.random() * n) : target + 1;
      if (pos >= n) select(0);
      else select(pos);
      if (playing || !audio?.paused) {
        const r = CATALOGUE[order[clamp(pos >= n ? 0 : pos, 0, n - 1)]];
        if (audio && r) {
          audio.src = r.preview;
          audio.load();
          void audio.play().catch(() => undefined);
        }
      }
    };
    const prev = () => {
      if (!order.length) return;
      select(target - 1);
      if (playing) {
        const r = CATALOGUE[order[clamp(target, 0, order.length - 1)]];
        if (audio && r) {
          audio.src = r.preview;
          audio.load();
          void audio.play().catch(() => undefined);
        }
      }
    };
    const onClick = (e: MouseEvent) => {
      const btn = (e.target as Element | null)?.closest?.("button") as HTMLButtonElement | null;
      if (!btn || !controls.contains(btn)) return;
      const label = btn.getAttribute("aria-label") || "";
      if (label === "Play" || label === "Pause") togglePlay();
      else if (label === "Shuffle") {
        shuffle = !shuffle;
        btn.setAttribute("aria-pressed", String(shuffle));
        btn.style.color = shuffle ? "var(--orange)" : "";
        if (shuffle) next();
      } else if (label === "Previous") prev();
      else if (label === "Skip to next" || label === "Next") next();
    };
    controls.addEventListener("click", onClick);
    cleanups.push(() => controls.removeEventListener("click", onClick));
  }

  /* now-playing bar */
  if (npHandle && npBar) {
    const toggleBar = (open: boolean) => {
      npBar.classList.toggle("now-playing-bar--collapsed", !open);
      npHandle.setAttribute("aria-expanded", String(open));
      npHandle.setAttribute("aria-label", open ? "Hide player" : "Show player");
      const body = q<HTMLElement>(".now-playing-body", npBar);
      if (body) {
        if (open) body.removeAttribute("inert");
        else body.setAttribute("inert", "");
      }
    };
    const onHandle = () => toggleBar(npBar.classList.contains("now-playing-bar--collapsed"));
    npHandle.addEventListener("click", onHandle);
    cleanups.push(() => npHandle.removeEventListener("click", onHandle));
    if (npClose) {
      const onClose = () => toggleBar(false);
      npClose.addEventListener("click", onClose);
      cleanups.push(() => npClose.removeEventListener("click", onClose));
    }
    if (npToggle) {
      const onNpToggle = () => togglePlay();
      npToggle.addEventListener("click", onNpToggle);
      cleanups.push(() => npToggle.removeEventListener("click", onNpToggle));
    }
  }

  /* platforms */
  const platformSwitch = q<HTMLElement>(".stream-platform-switch", section);
  if (platformSwitch) {
    const onClick = (e: MouseEvent) => {
      const btn = (e.target as Element | null)?.closest?.("button") as HTMLButtonElement | null;
      if (!btn) return;
      const label = btn.getAttribute("aria-label") || "";
      if (label === "Next platform") platformIdx = (platformIdx + 1) % PLATFORMS.length;
      else if (label === "Previous platform") platformIdx = (platformIdx - 1 + PLATFORMS.length) % PLATFORMS.length;
      else return;
      renderPlatform();
    };
    platformSwitch.addEventListener("click", onClick);
    cleanups.push(() => platformSwitch.removeEventListener("click", onClick));
  }

  /* tabs + search filter */
  const applyFilter = () => {
    const ql = query.trim().toLowerCase();
    order = [];
    let firstCat = -1;
    CATALOGUE.forEach((r, i) => {
      const slide = allSlides[i];
      let okType = true;
      if (filterType === "albums") okType = r.type === "album";
      else if (filterType === "eps") okType = r.type === "ep";
      else if (filterType === "singles") okType = r.type === "single";
      const okQuery = !ql || r.title.toLowerCase().includes(ql) || r.year.toString().includes(ql);
      const show = okType && okQuery;
      if (show) {
        order.push(i);
        if (firstCat < 0 && i === activeIndex) firstCat = order.length - 1;
      }
      if (slide) {
        slide.style.display = show ? "" : "none";
      }
    });
    allSlides.forEach((s, i) => {
      const pos = order.indexOf(i);
      if (pos >= 0) s.setAttribute("aria-label", `${pos + 1} of ${order.length}: ${CATALOGUE[i].title}`);
    });
    const keep = order.indexOf(activeIndex);
    target = keep >= 0 ? keep : 0;
    a = target;
    b = target;
    va = vb = 0;
    layout();
    if (order.length) {
      const cat = order[target];
      const r = CATALOGUE[cat];
      if (titleEl && r) titleEl.textContent = r.title;
      if (tagEl) tagEl.textContent = tagFor(cat);
      if (srEl && r) srEl.textContent = `Release ${target + 1} of ${order.length}: ${r.title}`;
      if (cat !== activeIndex) setActive(cat, false);
    } else {
      if (titleEl) titleEl.textContent = "No releases found";
      if (tagEl) tagEl.textContent = "Try another search";
      if (srEl) srEl.textContent = "No releases found";
      if (npTitle) npTitle.textContent = "Nothing playing";
    }
  };

  const tabs = qa<HTMLButtonElement>(".stream-tab", section);
  tabs.forEach((tab) => {
    const onClick = () => {
      tabs.forEach((t) => t.classList.remove("stream-tab--active"));
      tab.classList.add("stream-tab--active");
      filterType = (tab.textContent || "ALL").trim().toLowerCase();
      applyFilter();
    };
    tab.addEventListener("click", onClick);
    cleanups.push(() => tab.removeEventListener("click", onClick));
  });
  const searchInput = q<HTMLInputElement>(".stream-search-input", section);
  if (searchInput) {
    const onInput = () => {
      query = searchInput.value;
      applyFilter();
    };
    searchInput.addEventListener("input", onInput);
    cleanups.push(() => searchInput.removeEventListener("input", onInput));
  }

  /* slide clicks (tap to play), drag, wheel, keys */
  let dragged = false;
  let dragStartX = 0;
  let dragStartA = 0;
  let dragLastX = 0;
  let dragLastT = 0;
  let dragVel = 0;
  let pointerDown = false;
  const n = () => Math.max(1, order.length);

  const onPointerDown = (e: PointerEvent) => {
    if (e.button !== 0 && e.pointerType === "mouse") return;
    pointerDown = true;
    dragged = false;
    dragStartX = e.clientX;
    dragLastX = e.clientX;
    dragLastT = performance.now();
    dragStartA = a;
    dragVel = 0;
  };
  const onPointerMove = (e: PointerEvent) => {
    if (!pointerDown) return;
    const dx = e.clientX - dragStartX;
    if (Math.abs(dx) > 6) {
      if (!dragged) {
        dragged = true;
        try {
          root.setPointerCapture(e.pointerId);
        } catch {
          /* ignore */
        }
      }
    }
    const now = performance.now();
    const dt = Math.max(1, now - dragLastT);
    dragVel = ((e.clientX - dragLastX) / dt) * 1000;
    dragLastX = e.clientX;
    dragLastT = now;
    a = clamp(dragStartA - dx / (root.clientWidth * 0.42), -0.6, n() - 1 + 0.6);
    b = a;
    va = 0;
    vb = 0;
    layout();
  };
  const onPointerUp = (e: PointerEvent) => {
    if (!pointerDown) return;
    pointerDown = false;
    try {
      root.releasePointerCapture?.(e.pointerId);
    } catch {
      /* ignore */
    }
    if (dragged) {
      const pos = clamp(Math.round(a - dragVel * 0.0004), 0, n() - 1);
      select(pos);
    }
  };
  const onClick = (e: MouseEvent) => {
    if (dragged) {
      dragged = false;
      return;
    }
    let slide = (e.target as Element | null)?.closest?.(".dcc-slide") as HTMLElement | null;
    if (!slide) {
      const hit = document.elementFromPoint(e.clientX, e.clientY);
      slide = (hit?.closest?.(".dcc-slide") as HTMLElement | null) ?? null;
    }
    if (!slide || !root.contains(slide)) return;
    const pos = slidePos(slide);
    if (pos < 0) return;
    select(pos, { play: true });
  };
  let wheelLock = 0;
  const onWheel = (e: WheelEvent) => {
    if (Math.abs(e.deltaX) < 12) return;
    e.preventDefault();
    const now = performance.now();
    if (now < wheelLock) return;
    wheelLock = now + 320;
    select(target + (e.deltaX > 0 ? 1 : -1));
  };
  const onKey = (e: KeyboardEvent) => {
    let pos: number | null = null;
    if (e.key === "ArrowRight" || e.key === "ArrowDown") pos = target + 1;
    else if (e.key === "ArrowLeft" || e.key === "ArrowUp") pos = target - 1;
    else if (e.key === "Home") pos = 0;
    else if (e.key === "End") pos = n() - 1;
    else if (e.key === " " || e.key === "Enter") {
      if ((e.target as HTMLElement).closest?.(".dcc-slide")) return;
      e.preventDefault();
      select(target, { play: true });
      return;
    }
    if (pos === null) return;
    e.preventDefault();
    select(pos);
  };

  root.setAttribute("tabindex", root.getAttribute("tabindex") ?? "0");
  root.addEventListener("pointerdown", onPointerDown);
  root.addEventListener("pointermove", onPointerMove);
  root.addEventListener("pointerup", onPointerUp);
  root.addEventListener("pointercancel", onPointerUp);
  root.addEventListener("click", onClick);
  root.addEventListener("wheel", onWheel, { passive: false });
  root.addEventListener("keydown", onKey);
  cleanups.push(() => {
    root.removeEventListener("pointerdown", onPointerDown);
    root.removeEventListener("pointermove", onPointerMove);
    root.removeEventListener("pointerup", onPointerUp);
    root.removeEventListener("pointercancel", onPointerUp);
    root.removeEventListener("click", onClick);
    root.removeEventListener("wheel", onWheel);
    root.removeEventListener("keydown", onKey);
    if (rafId) cancelAnimationFrame(rafId);
  });

  // initial state
  allSlides.forEach((s, i) => {
    s.dataset.cat = String(i);
    s.setAttribute("aria-label", `${i + 1} of ${allSlides.length}: ${CATALOGUE[i]?.title ?? ""}`);
    s.style.transition = "none";
  });
  target = 0;
  a = 0;
  b = 0;
  layout();
  setActive(0, false);
  setPlayUI();
  renderPlatform();
}

/* ================================================================== */
/* Peek panel                                                          */
/* ================================================================== */

function initPeek(cleanups: Cleanup[], reduce: boolean) {
  const frame = q<HTMLElement>(".peek-frame");
  if (!frame) return;
  const bar = q<HTMLButtonElement>(".peek-bar", frame);
  const panel = q<HTMLElement>(".peek-panel", frame);
  const audio = q<HTMLAudioElement>("audio", frame);
  const range = q<HTMLInputElement>(".peek-range:not(.peek-range--vol)", frame);
  const vol = q<HTMLInputElement>(".peek-range--vol", frame);
  const times = qa<HTMLElement>(".peek-times span", frame);
  const playBtn = q<HTMLButtonElement>(".peek-play", frame);

  const fmt = (s: number) => {
    if (!Number.isFinite(s) || s < 0) s = 0;
    return `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;
  };
  const syncPlay = () => {
    const isPlaying = Boolean(audio && !audio.paused);
    const btn = qa<HTMLButtonElement>(".peek-buttons button", panel ?? frame).find((b) => /^(play|pause)/i.test(b.getAttribute("aria-label") || ""));
    if (btn) {
      btn.setAttribute("aria-label", isPlaying ? "Pause" : "Play");
      const sp = btn.querySelector<HTMLElement>("span");
      // icon is an svg sibling of the small text span; swap first svg
      const svg = btn.querySelector<SVGElement>("svg");
      if (svg) {
        const holder = document.createElement("span");
        holder.innerHTML = isPlaying
          ? '<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><rect x="14" y="3" width="5" height="18" rx="1"></rect><rect x="5" y="3" width="5" height="18" rx="1"></rect></svg>'
          : '<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M5 5a2 2 0 0 1 3.008-1.728l11.997 6.998a2 2 0 0 1 .003 3.458l-12 7A2 2 0 0 1 5 19z"></path></svg>';
        svg.replaceWith(holder.firstElementChild as SVGElement);
      }
      if (sp) sp.textContent = isPlaying ? "" : "";
    }
    frame?.querySelector<HTMLElement>(".peek-player")?.toggleAttribute("data-playing", isPlaying);
    void playBtn;
  };
  const syncRange = () => {
    if (!audio) return;
    if (range) {
      const max = Number.isFinite(audio.duration) && audio.duration > 0 ? audio.duration : 60;
      if (document.activeElement !== range || audio.paused) range.value = String(audio.currentTime || 0);
      range.max = String(max);
      range.setAttribute("aria-valuetext", `${fmt(audio.currentTime)} of ${fmt(max)}`);
    }
    if (times[0]) times[0].textContent = fmt(audio.currentTime);
    if (times[1]) times[1].textContent = fmt(audio.duration || 60);
  };
  const skipBy = (delta: number) => {
    if (!audio) return;
    const max = Number.isFinite(audio.duration) && audio.duration > 0 ? audio.duration : 60;
    audio.currentTime = clamp((audio.currentTime || 0) + delta, 0, max);
    syncRange();
  };

  if (bar && panel) {
    const cta = bar.querySelector<HTMLElement>(".peek-cta");
    const ctaClosedHtml = cta?.innerHTML ?? "";
    const CHEVRON_UP =
      '<svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m18 15-6-6-6 6"></path></svg>';
    const setOpen = (open: boolean, x?: number, y?: number) => {
      if (cta) cta.innerHTML = open ? CHEVRON_UP : ctaClosedHtml;
      if (open) {
        frame.setAttribute("data-open", "");
        bar.setAttribute("aria-expanded", "true");
        panel.removeAttribute("inert");
        panel.removeAttribute("aria-hidden");
        if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
          panel.style.height = "auto";
        } else {
          panel.style.height = "0px";
          gsap.to(panel, { height: "auto", duration: 0.55, ease: "power3.out" });
        }
        if (audio) {
          audio.preload = "auto";
          audio.muted = false;
          void audio.play().catch(() => undefined);
        }
        if (!reduce) {
          const r = bar.getBoundingClientRect();
          const px = x ?? r.left + r.width / 2;
          const py = y ?? r.top + r.height / 2;
          gsap.delayedCall(0.06, () => firePeekConfetti(px, py));
        }
      } else {
        frame.removeAttribute("data-open");
        bar.setAttribute("aria-expanded", "false");
        panel.setAttribute("inert", "");
        panel.setAttribute("aria-hidden", "true");
        if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
          panel.style.height = "0px";
        } else {
          gsap.killTweensOf(panel);
          gsap.to(panel, { height: 0, duration: 0.4, ease: "power3.inOut" });
        }
        audio?.pause();
      }
    };
    const onBar = (e: MouseEvent) => {
      const opening = !frame.hasAttribute("data-open");
      const fromClick = e.detail > 0 && e.clientX > 0;
      setOpen(opening, fromClick ? e.clientX : undefined, fromClick ? e.clientY : undefined);
    };
    bar.addEventListener("click", onBar);
    cleanups.push(() => bar.removeEventListener("click", onBar));

    const onPanelClick = (e: MouseEvent) => {
      const btn = (e.target as Element | null)?.closest?.("button") as HTMLButtonElement | null;
      if (!btn || !panel.contains(btn) || btn === bar) return;
      const label = btn.getAttribute("aria-label") || "";
      if (label === "Back 10 seconds") skipBy(-10);
      else if (label === "Forward 10 seconds") skipBy(10);
      else if (/^(Play|Pause)( preview)?$/.test(label)) {
        if (!audio) return;
        if (audio.paused) void audio.play().catch(() => undefined);
        else audio.pause();
      } else if (label.toLowerCase().includes("close")) {
        setOpen(false);
      }
    };
    panel.addEventListener("click", onPanelClick);
    cleanups.push(() => panel.removeEventListener("click", onPanelClick));
  }

  if (audio) {
    const onPlay = () => syncPlay();
    const onPause = () => {
      syncPlay();
      syncRange();
    };
    const onMeta = () => syncRange();
    const onTime = () => syncRange();
    const onEnd = () => {
      syncPlay();
      syncRange();
    };
    audio.addEventListener("play", onPlay);
    audio.addEventListener("pause", onPause);
    audio.addEventListener("loadedmetadata", onMeta);
    audio.addEventListener("timeupdate", onTime);
    audio.addEventListener("ended", onEnd);
    cleanups.push(() => {
      audio.removeEventListener("play", onPlay);
      audio.removeEventListener("pause", onPause);
      audio.removeEventListener("loadedmetadata", onMeta);
      audio.removeEventListener("timeupdate", onTime);
      audio.removeEventListener("ended", onEnd);
      audio.pause();
    });
  }
  if (range) {
    const onSeek = () => {
      if (!audio) return;
      audio.currentTime = Number(range.value);
      syncRange();
    };
    range.addEventListener("input", onSeek);
    range.addEventListener("change", onSeek);
    cleanups.push(() => {
      range.removeEventListener("input", onSeek);
      range.removeEventListener("change", onSeek);
    });
  }
  if (vol && audio) {
    const onVol = () => {
      if (audio) audio.volume = clamp(Number(vol.value), 0, 1);
    };
    vol.addEventListener("input", onVol);
    cleanups.push(() => vol.removeEventListener("input", onVol));
  }
  syncRange();
}

/* ================================================================== */
/* Fan pass badge                                                      */
/* ================================================================== */

function initFanPass(cleanups: Cleanup[], reduce: boolean) {
  const section = q<HTMLElement>("#join");
  if (!section) return;
  const lanyard = q<HTMLElement>(".fan-lanyard", section);
  const inner = q<HTMLElement>(".fan-inner", section);
  const wrap = q<HTMLElement>("[role='button']", section);

  // entrance reveal (reference: lanyard from y -50, children from y 36, stagger .12)
  if (reduce) {
    if (lanyard) lanyard.style.opacity = "1";
  } else {
    const kids = inner ? (Array.from(inner.children) as HTMLElement[]) : [];
    const ctx = gsap.context(() => {
      if (lanyard) {
        gsap.fromTo(
          lanyard,
          { opacity: 0, y: -50 },
          { opacity: 1, y: 0, duration: 0.9, ease: "power3.out", scrollTrigger: { trigger: section, start: "top 65%", once: true } }
        );
      }
      if (kids.length) {
        gsap.fromTo(
          kids,
          { opacity: 0, y: 36 },
          { opacity: 1, y: 0, duration: 0.7, ease: "power3.out", stagger: 0.12, scrollTrigger: { trigger: section, start: "top 65%", once: true } }
        );
      }
    });
    cleanups.push(() => ctx.revert());
  }

  if (!wrap) return;
  const turn = wrap.querySelector<HTMLElement>('div[style*="preserve-3d"]');
  const holder = wrap.parentElement;
  if (!turn || !holder) return;

  // parse resting values from the reference markup
  const styleStr = wrap.getAttribute("style") || "";
  const wm = styleStr.match(/width:\s*([\d.]+)px/);
  const baseMatch = (turn.style.transform || "").match(/rotateY\(([-\d.]+)rad\)/);
  const baseY = baseMatch ? parseFloat(baseMatch[1]) : -0.0576;
  const holderW = holder.clientWidth || 460;
  const holderH = holder.clientHeight || 660;
  const narrow = holderW <= 420;
  const cardW = narrow ? 165 : wm ? parseFloat(wm[1]) : 260;
  const cardH = Math.round((cardW * 425) / 260);
  const x0 = (holderW - cardW) / 2;
  const y0 = holderH * 0.322;

  let flipped = false;
  let rot = 0;
  let rotVel = 0;
  let rotTarget = 0;
  let yRot = baseY;
  let yTarget = baseY;
  let yVel = 0;
  let dragging = false;
  let startX = 0;
  let startRot = 0;
  let moved = 0;
  let lastX = 0;
  let lastT = 0;
  let swingVel = 0;
  let raf = 0;
  let hoverOffset = 0;
  let visible = section.getBoundingClientRect().top < window.innerHeight;

  const canvas = holder.querySelector("canvas");
  const drawLanyard = (rotArg: number, t: number) => {
    if (!canvas) return;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const W = holderW;
    const H = holderH;
    if (canvas.width !== Math.round(W * dpr) || canvas.height !== Math.round(H * dpr)) {
      canvas.width = Math.round(W * dpr);
      canvas.height = Math.round(H * dpr);
    }
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, W, H);
    const pivotX = x0 + cardW / 2;
    const pivotY = y0;
    const anchorY = pivotY - 58;
    const sway = Math.sin(rotArg) * 62 + rotArg * 40 + (reduce ? 0 : Math.sin(t * 0.0007) * 5);
    const topCx = W / 2 + sway;
    const halfTop = Math.max(14, cardW * 0.1);
    const drawStrap = (tx: number, side: number) => {
      const cpX = (tx + pivotX) / 2 + side * 4;
      const cpY = (anchorY + 6) * 0.55;
      const ax = pivotX + side * 1.5;
      ctx.save();
      ctx.strokeStyle = "#0d0d0d";
      ctx.lineWidth = 10;
      ctx.lineCap = "butt";
      ctx.beginPath();
      ctx.moveTo(tx, -8);
      ctx.quadraticCurveTo(cpX, cpY, ax, anchorY);
      ctx.stroke();
      ctx.strokeStyle = "rgba(255,255,255,.13)";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(tx - 3, -8);
      ctx.quadraticCurveTo(cpX - 3, cpY, ax - 3, anchorY);
      ctx.stroke();
      ctx.fillStyle = "rgba(245,245,245,.88)";
      ctx.font = "700 7px Inter, Arial, sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      const segs = 14;
      for (let k = 0; k < segs; k++) {
        const tt = 0.06 + 0.88 * (k / (segs - 1));
        const px = (1 - tt) * (1 - tt) * tx + 2 * (1 - tt) * tt * cpX + tt * tt * ax;
        const py = (1 - tt) * (1 - tt) * -8 + 2 * (1 - tt) * tt * cpY + tt * tt * anchorY;
        const dx = 2 * (1 - tt) * (cpX - tx) + 2 * tt * (ax - cpX);
        const dy = 2 * (1 - tt) * (cpY + 8) + 2 * tt * (anchorY - cpY);
        ctx.save();
        ctx.translate(px, py);
        ctx.rotate(Math.atan2(dy, dx) - Math.PI / 2);
        ctx.fillText(k % 2 ? "SSE" : "FATBOY", 0, 0);
        ctx.restore();
      }
      ctx.restore();
    };
    drawStrap(topCx - halfTop, -1);
    drawStrap(topCx + halfTop, 1);
    // metal clasp between the strap ends and the badge clip
    ctx.save();
    const cw = 20;
    const ch = 38;
    const top = anchorY;
    const g = ctx.createLinearGradient(pivotX - cw / 2, 0, pivotX + cw / 2, 0);
    g.addColorStop(0, "#8f8f8f");
    g.addColorStop(0.35, "#f2f2f2");
    g.addColorStop(0.6, "#b9b9b9");
    g.addColorStop(1, "#7c7c7c");
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.roundRect(pivotX - cw / 2, top, cw, ch, 5);
    ctx.fill();
    ctx.strokeStyle = "rgba(0,0,0,.4)";
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.fillStyle = "rgba(20,20,20,.6)";
    ctx.beginPath();
    ctx.roundRect(pivotX - 4, top + 12, 8, 15, 3);
    ctx.fill();
    ctx.restore();
  };

  let lastWrapTransform = "";
  let lastTurnTransform = "";
  let lastDim = "";
  let lastShine = "";
  wrap.style.width = `${cardW}px`;
  wrap.style.height = `${cardH}px`;
  const render = (extraRot = 0, t = 0) => {
    const eff = rot + extraRot;
    const wrapTransform = `translate3d(${x0.toFixed(2)}px, ${y0.toFixed(2)}px, 0px) rotate(${eff.toFixed(4)}rad)`;
    if (wrapTransform !== lastWrapTransform) {
      wrap.style.transform = wrapTransform;
      lastWrapTransform = wrapTransform;
    }
    const turnTransform = `perspective(1100px) rotateY(${yRot.toFixed(4)}rad)`;
    if (turnTransform !== lastTurnTransform) {
      turn.style.transform = turnTransform;
      lastTurnTransform = turnTransform;
    }
    const dim = clamp(Math.abs(Math.sin(yRot)), 0, 1) * 0.22;
    const shine = 50 + Math.sin(yRot) * 38;
    const dimStr = dim.toFixed(3);
    const shineStr = `${shine.toFixed(1)}%`;
    if (dimStr !== lastDim) {
      turn.style.setProperty("--lyd-dim", dimStr);
      lastDim = dimStr;
    }
    if (shineStr !== lastShine) {
      turn.style.setProperty("--lyd-shine", shineStr);
      lastShine = shineStr;
    }
    drawLanyard(eff, t);
  };

  const tick = (t: number) => {
    const dt = Math.min(0.032, lastT ? (t - lastT) / 1000 : 0.016);
    lastT = t;
    if (!dragging) {
      const k = 55;
      const c = 6.5;
      rotVel += (-k * (rot - rotTarget) - c * rotVel) * dt;
      rot += rotVel * dt;
      if (Math.abs(rot - rotTarget) < 0.001 && Math.abs(rotVel) < 0.01) {
        rot = rotTarget;
        rotVel = 0;
      }
    }
    const ky = 90;
    const cy = 15;
    yVel += (-ky * (yRot - yTarget) - cy * yVel) * dt;
    yRot += yVel * dt;
    if (Math.abs(yRot - yTarget) < 0.0005 && Math.abs(yVel) < 0.005) {
      yRot = yTarget;
      yVel = 0;
    }
    const settled = !dragging && Math.abs(rot - rotTarget) < 0.002 && Math.abs(yRot - yTarget) < 0.002;
    const idleSway = reduce ? 0 : Math.sin(t * 0.0012) * 0.04;
    // settle to rest, then keep a light idle sway only while the section is on screen
    const extra = settled ? idleSway : 0;
    if (settled && !reduce) rot = 0;
    render(extra, t);
    if (dragging || !settled || (visible && !reduce)) {
      raf = requestAnimationFrame(tick);
    } else {
      raf = 0;
      lastT = 0;
    }
  };
  const wake = () => {
    if (!raf) {
      lastT = 0;
      raf = requestAnimationFrame(tick);
    }
  };

  const flip = () => {
    flipped = !flipped;
    wrap.setAttribute("aria-pressed", String(flipped));
    yTarget = baseY + (flipped ? Math.PI : 0) + hoverOffset;
    yVel += 2.2 * (flipped ? 1 : -1);
    rotVel += 0.9 * (flipped ? 1 : -1);
    wake();
  };

  const onDown = (e: PointerEvent) => {
    if (e.button !== 0 && e.pointerType === "mouse") return;
    dragging = true;
    startX = e.clientX;
    lastX = e.clientX;
    lastT = performance.now();
    startRot = rot;
    moved = 0;
    swingVel = 0;
    wrap.style.cursor = "grabbing";
    try {
      wrap.setPointerCapture(e.pointerId);
    } catch {
      /* ignore */
    }
    wake();
  };
  const onMove = (e: PointerEvent) => {
    if (dragging) {
      const now = performance.now();
      const dt = Math.max(1, now - lastT);
      const dx = e.clientX - startX;
      moved = Math.max(moved, Math.abs(dx));
      swingVel = ((e.clientX - lastX) / dt) * 1000;
      lastX = e.clientX;
      lastT = now;
      rot = clamp(startRot + dx * 0.0042, -0.62, 0.62);
      yTarget = baseY + (flipped ? Math.PI : 0) + clamp(dx * -0.0018, -0.35, 0.35);
      yVel = 0;
      render();
      return;
    }
    // hover tilt
    const r = holder.getBoundingClientRect();
    const nx = clamp(((e.clientX - r.left) / r.width) * 2 - 1, -1, 1);
    hoverOffset = nx * 0.16;
    yTarget = baseY + (flipped ? Math.PI : 0) + hoverOffset;
    wake();
  };
  const onUp = (e: PointerEvent) => {
    if (!dragging) return;
    dragging = false;
    try {
      wrap.releasePointerCapture(e.pointerId);
    } catch {
      /* ignore */
    }
    wrap.style.cursor = "grab";
    if (moved < 6) {
      rotVel = 0;
      rotTarget = 0;
      rot = 0;
      flip();
    } else {
      rotTarget = 0;
      rotVel = clamp(swingVel * 0.004, -4, 4);
      hoverOffset = 0;
      yTarget = baseY + (flipped ? Math.PI : 0);
    }
    wake();
  };
  const onLeave = () => {
    if (dragging) return;
    hoverOffset = 0;
    yTarget = baseY + (flipped ? Math.PI : 0);
    wake();
  };
  const onKey = (e: KeyboardEvent) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      flip();
    }
  };

  wrap.addEventListener("pointerdown", onDown);
  wrap.addEventListener("pointermove", onMove);
  wrap.addEventListener("pointerup", onUp);
  wrap.addEventListener("pointercancel", onUp);
  wrap.addEventListener("pointerleave", onLeave);
  wrap.addEventListener("keydown", onKey);
  cleanups.push(() => {
    wrap.removeEventListener("pointerdown", onDown);
    wrap.removeEventListener("pointermove", onMove);
    wrap.removeEventListener("pointerup", onUp);
    wrap.removeEventListener("pointercancel", onUp);
    wrap.removeEventListener("pointerleave", onLeave);
    wrap.removeEventListener("keydown", onKey);
    if (raf) cancelAnimationFrame(raf);
  });

  if (reduce) {
    rot = 0;
    rotTarget = 0;
    yRot = baseY;
    yTarget = baseY;
    hoverOffset = 0;
    render();
    const onReduceMove = (e: PointerEvent) => {
      if (dragging) return;
      const r = holder.getBoundingClientRect();
      const nx = clamp(((e.clientX - r.left) / r.width) * 2 - 1, -1, 1);
      hoverOffset = nx * 0.16;
      yTarget = baseY + (flipped ? Math.PI : 0) + hoverOffset;
      yRot = yTarget;
      render();
    };
    wrap.addEventListener("pointermove", onReduceMove);
    cleanups.push(() => wrap.removeEventListener("pointermove", onReduceMove));
  } else {
    const st = ScrollTrigger.create({
      trigger: section,
      start: "top bottom",
      end: "bottom top",
      onToggle: (self) => {
        visible = self.isActive;
        if (visible) wake();
      },
    });
    cleanups.push(() => st.kill());
  }
  render();
}

/* ================================================================== */
/* EPK: reveals, photo tilt, counters                                  */
/* ================================================================== */

function initEpk(cleanups: Cleanup[], reduce: boolean) {
  const section = q<HTMLElement>(".epk-section");
  if (!section) return;

  if (!reduce) {
    const kids = [".epk-header", ".epk-figure", ".epk-article", ".epk-stats", ".epk-actions", ".epk-video-row"]
      .map((s) => q<HTMLElement>(s, section))
      .filter(Boolean) as HTMLElement[];
    const ctx = gsap.context(() => {
      gsap.fromTo(
        kids,
        { opacity: 0, y: 30, scale: 0.98 },
        {
          opacity: 1,
          y: 0,
          scale: 1,
          duration: 0.7,
          ease: "power3.out",
          stagger: 0.1,
          scrollTrigger: { trigger: section, start: "top 72%", once: true },
        }
      );
    });
    cleanups.push(() => ctx.revert());
  }

  // counters for the stat values (11+, 50 ...)
  const stats = qa<HTMLElement>(".epk-stat-value", section);
  stats.forEach((el) => {
    const raw = (el.textContent || "").trim();
    const m = raw.match(/^(\D*)(\d+)(\D*)$/);
    if (!m) return;
    const [, pre, numStr, post] = m;
    const end = Number(numStr);
    if (reduce) return;
    const obj = { v: 0 };
    const ctx = gsap.context(() => {
      gsap.to(obj, {
        v: end,
        duration: 1.4,
        ease: "power2.out",
        scrollTrigger: { trigger: section, start: "top 72%", once: true },
        onUpdate: () => {
          el.textContent = `${pre}${Math.round(obj.v)}${post}`;
        },
        onComplete: () => {
          el.textContent = raw;
        },
      });
    });
    cleanups.push(() => ctx.revert());
  });

  // photo tilt (reference: --tilt-x = -(7 * i)deg, --tilt-y = 9 * s deg)
  const figure = q<HTMLElement>(".epk-figure", section);
  if (figure && !reduce) {
    const onMove = (e: PointerEvent) => {
      const r = figure.parentElement?.getBoundingClientRect() ?? figure.getBoundingClientRect();
      const s = clamp(((e.clientX - r.left) / r.width) * 2 - 1, -1, 1);
      const i = clamp(((e.clientY - r.top) / r.height) * 2 - 1, -1, 1);
      figure.style.setProperty("--tilt-x", `${(-7 * i).toFixed(2)}deg`);
      figure.style.setProperty("--tilt-y", `${(9 * s).toFixed(2)}deg`);
    };
    const onLeave = () => {
      figure.style.setProperty("--tilt-x", "0deg");
      figure.style.setProperty("--tilt-y", "0deg");
    };
    figure.addEventListener("pointermove", onMove);
    figure.addEventListener("pointerleave", onLeave);
    cleanups.push(() => {
      figure.removeEventListener("pointermove", onMove);
      figure.removeEventListener("pointerleave", onLeave);
    });
  }
}

/* ================================================================== */
/* Offscreen CSS animation pause (keeps look, frees paint when unseen)  */
/* ================================================================== */

export function initOffscreenAnimationPause(): Cleanup {
  const targets = Array.from(document.querySelectorAll<HTMLElement>("section, footer, .fbs-confetti"));
  if (!targets.length || typeof IntersectionObserver === "undefined") return () => undefined;
  const io = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        entry.target.classList.toggle("fbs-anim-paused", !entry.isIntersecting);
      }
    },
    { rootMargin: "0px" }
  );
  targets.forEach((el) => io.observe(el));
  return () => {
    io.disconnect();
    targets.forEach((el) => el.classList.remove("fbs-anim-paused"));
  };
}
