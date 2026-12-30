"use client";

import { useEffect, useState } from "react";

const MENU = [
  ["Music", "#stream"],
  ["Video", "#video"],
  ["Book", "#book"],
  ["Merch", "#merch"],
  ["Story", "#press"],
  ["Backstage", "#join"],
];

/**
 * Wires motion and small behaviours onto the home page's static reference markup:
 * navbar state, sound toggle, mobile menu, hero signature draw, peek player,
 * tip note, backstage note and the green confetti in the reel/catalogue zone.
 * All motion is skipped when the visitor prefers reduced motion.
 */
export function HomeEffects() {
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const cleanups: Array<() => void> = [];

    // Navbar solid state on scroll
    const nav = document.querySelector<HTMLElement>("nav.navbar");
    const onScroll = () => {
      if (!nav) return;
      const y = window.scrollY;
      nav.classList.toggle("navbar--solid", y > 30);
      nav.classList.toggle("navbar--scrolled", y > 30);
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    cleanups.push(() => window.removeEventListener("scroll", onScroll));

    const menuBtn = nav?.querySelector<HTMLButtonElement>(".navbar-menu-btn");
    if (menuBtn) {
      const onClick = () => setMenuOpen(true);
      menuBtn.addEventListener("click", onClick);
      cleanups.push(() => menuBtn.removeEventListener("click", onClick));
    }

    // Sound toggle controls the hero video audio
    const mute = nav?.querySelector<HTMLButtonElement>(".navbar-mute:not(.navbar-menu-btn)");
    const video = document.querySelector<HTMLVideoElement>(".hero-bg-video");
    if (mute && video) {
      const onClick = () => {
        video.muted = !video.muted;
        mute.setAttribute("aria-pressed", String(!video.muted));
        mute.setAttribute("aria-label", video.muted ? "Unmute background music" : "Mute background music");
      };
      mute.addEventListener("click", onClick);
      cleanups.push(() => mute.removeEventListener("click", onClick));
    }

    // Hero signature strokes draw in (final state is inline in the markup)
    if (!reduce) {
      document.querySelectorAll<SVGPathElement>(".hero-wordmark path").forEach((p, i) => {
        const len = parseFloat(p.style.strokeDasharray || "1200");
        p.animate(
          [
            { fillOpacity: 0, strokeDashoffset: len },
            { fillOpacity: 1, strokeDashoffset: 0 },
          ],
          { duration: 1500, delay: 120 * i, easing: "cubic-bezier(.22,.8,.3,1)", fill: "backwards" }
        );
      });

      // Confetti in the reel + catalogue zone (fixed overlay, shown only there)
      const host = document.querySelector<HTMLElement>(".reel-banner");
      const stream = document.querySelector<HTMLElement>("#stream");
      if (host && stream) {
        const layer = document.createElement("div");
        layer.className = "fbs-confetti";
        layer.setAttribute("aria-hidden", "true");
        const colors = ["#3ddc84", "#3ddc84", "#3ddc84", "#f5f5f5", "#14713c"];
        for (let i = 0; i < 46; i++) {
          const bit = document.createElement("i");
          bit.style.left = `${(i * 37) % 100}%`;
          bit.style.background = colors[i % colors.length];
          bit.style.width = `${6 + (i % 4) * 2}px`;
          bit.style.height = `${8 + (i % 3) * 3}px`;
          bit.style.animationDuration = `${5 + (i % 7)}s`;
          bit.style.animationDelay = `${-(i % 9)}s`;
          bit.style.setProperty("--dx", `${((i * 53) % 160) - 80}px`);
          bit.style.setProperty("--rot", `${360 + (i % 5) * 180}deg`);
          layer.appendChild(bit);
        }
        document.body.appendChild(layer);
        const onConfettiScroll = () => {
          const top = host.getBoundingClientRect().top + window.scrollY;
          const bottom = stream.getBoundingClientRect().bottom + window.scrollY;
          const show = window.scrollY + window.innerHeight > top && window.scrollY < bottom;
          layer.style.display = show ? "block" : "none";
        };
        onConfettiScroll();
        window.addEventListener("scroll", onConfettiScroll, { passive: true });
        cleanups.push(() => {
          window.removeEventListener("scroll", onConfettiScroll);
          layer.remove();
        });
      }

      // Photo grid: light scroll-driven drift of the collage
      const pgrid = document.querySelector<HTMLElement>("#video");
      const collage = pgrid?.querySelector<HTMLElement>(".pgrid-collage");
      if (pgrid && collage) {
        const onP = () => {
          const r = pgrid.getBoundingClientRect();
          const total = r.height - window.innerHeight;
          if (total <= 0) return;
          const prog = Math.min(1, Math.max(0, -r.top / total));
          const collapse = pgrid.querySelector<HTMLElement>(".pgrid-sticky");
          if (collapse) collapse.style.setProperty("--pgrid-progress", String(prog));
        };
        onP();
        window.addEventListener("scroll", onP, { passive: true });
        cleanups.push(() => window.removeEventListener("scroll", onP));
      }
    }

    // Merch: intro fades, garment rail slides in, CTA appears while the stage is pinned
    const merch = document.querySelector<HTMLElement>(".merch-reveal-track");
    if (merch && !reduce) {
      const intro = merch.querySelector<HTMLElement>(".merch-stage-intro");
      const content = merch.querySelector<HTMLElement>(".merch-stage-content");
      const rail = merch.querySelector<HTMLElement>(".merch-stage-rail");
      const cta = merch.querySelector<HTMLElement>(".merch-cta-block");
      const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
      const onMerch = () => {
        const r = merch.getBoundingClientRect();
        const total = r.height - window.innerHeight;
        if (total <= 0) return;
        const p = clamp01(-r.top / total);
        if (intro) {
          intro.style.opacity = String(clamp01(1 - p * 3.2));
          intro.style.transform = `translateY(${-p * 140}px)`;
        }
        if (content) content.style.opacity = String(clamp01((p - 0.16) / 0.18));
        const railP = clamp01((p - 0.24) / 0.5);
        if (rail) rail.style.transform = `translate(${55 - railP * 83}%, 0)`;
        if (cta) {
          cta.style.opacity = String(clamp01((p - 0.62) / 0.2));
          cta.style.transform = `translateY(${(1 - clamp01((p - 0.62) / 0.2)) * 26}px)`;
        }
      };
      onMerch();
      window.addEventListener("scroll", onMerch, { passive: true });
      window.addEventListener("resize", onMerch);
      cleanups.push(() => {
        window.removeEventListener("scroll", onMerch);
        window.removeEventListener("resize", onMerch);
      });
    }

    // Peek player open/close
    const frame = document.querySelector<HTMLElement>(".peek-frame");
    const bar = frame?.querySelector<HTMLButtonElement>(".peek-bar");
    const panel = frame?.querySelector<HTMLElement>(".peek-panel");
    const audio = frame?.querySelector<HTMLAudioElement>("audio");
    if (frame && bar && panel) {
      const onClick = () => {
        const open = frame.hasAttribute("data-open");
        if (open) {
          frame.removeAttribute("data-open");
          bar.setAttribute("aria-expanded", "false");
          panel.setAttribute("inert", "");
          panel.setAttribute("aria-hidden", "true");
          audio?.pause();
        } else {
          frame.setAttribute("data-open", "");
          bar.setAttribute("aria-expanded", "true");
          panel.removeAttribute("inert");
          panel.removeAttribute("aria-hidden");
          if (audio) {
            audio.preload = "auto";
            audio.play().catch(() => undefined);
          }
        }
      };
      bar.addEventListener("click", onClick);
      cleanups.push(() => bar.removeEventListener("click", onClick));
      // close when a button with "Close" label is clicked
      panel.querySelectorAll<HTMLButtonElement>("button").forEach((b) => {
        const label = (b.getAttribute("aria-label") || "").toLowerCase();
        if (label.includes("close")) {
          const close = () => bar.click();
          b.addEventListener("click", close);
          cleanups.push(() => b.removeEventListener("click", close));
        }
      });
    }

    // Tip button: honest note, no fake checkout
    const tipBtn = document.querySelector<HTMLButtonElement>(".tip-btn");
    const tipText = document.querySelector<HTMLElement>(".tip-text");
    if (tipBtn && tipText) {
      const onClick = () => {
        if (tipText.querySelector(".fbs-tip-note")) return;
        const p = document.createElement("p");
        p.className = "fbs-tip-note";
        p.textContent = "Tips are not open yet. Send a booking request and the team will reply by email.";
        tipText.appendChild(p);
      };
      tipBtn.addEventListener("click", onClick);
      cleanups.push(() => tipBtn.removeEventListener("click", onClick));
    }

    // Backstage email form: honest note, no fake success
    const fanForm = document.querySelector<HTMLFormElement>(".fan-form");
    if (fanForm) {
      const onSubmit = (e: Event) => {
        e.preventDefault();
        if (fanForm.querySelector(".fbs-tip-note")) return;
        const p = document.createElement("p");
        p.className = "fbs-tip-note";
        p.style.color = "#111";
        p.setAttribute("role", "status");
        p.textContent = "The email list is not connected yet. Follow on Instagram or SoundCloud for drops.";
        fanForm.appendChild(p);
      };
      fanForm.addEventListener("submit", onSubmit);
      cleanups.push(() => fanForm.removeEventListener("submit", onSubmit));
    }

    return () => cleanups.forEach((fn) => fn());
  }, []);

  if (!menuOpen) return null;
  return (
    <div className="fbs-menu" role="dialog" aria-modal="true" aria-label="Menu">
      <button type="button" className="fbs-menu-close" onClick={() => setMenuOpen(false)}>Close</button>
      {MENU.map(([label, href]) => (
        <a key={href} href={href} onClick={() => setMenuOpen(false)}>{label}</a>
      ))}
    </div>
  );
}
