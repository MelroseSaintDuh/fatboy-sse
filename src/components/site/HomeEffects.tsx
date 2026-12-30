"use client";

import { useEffect, useState } from "react";
import { initHomeMotion, initOffscreenAnimationPause } from "./homeMotion";

const MENU = [
  ["Music", "#stream"],
  ["Video", "#video"],
  ["Book", "#book"],
  ["Merch", "#merch"],
  ["Story", "#press"],
  ["Backstage", "#join"],
];

/**
 * Wires the home page's interactive layer onto the static reference markup.
 * Motion (GSAP ScrollTrigger + Lenis + custom cursor) lives in homeMotion.ts.
 * This file keeps the React menu, sound toggle, hero signature draw and the
 * honest booking notes for tip / fan email.
 */
export function HomeEffects() {
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const cleanups: Array<() => void> = [];

    // Reference motion layer (skipped internally under reduced motion)
    cleanups.push(initHomeMotion());

    // Mobile menu button
    const nav = document.querySelector<HTMLElement>("nav.navbar");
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
        let confTop = 0;
        let confBottom = 0;
        let confVh = window.innerHeight;
        let confShown: boolean | null = null;
        const measureConfetti = () => {
          confTop = host.getBoundingClientRect().top + window.scrollY;
          confBottom = stream.getBoundingClientRect().bottom + window.scrollY;
          confVh = window.innerHeight;
        };
        const onConfettiScroll = () => {
          const show = window.scrollY + confVh > confTop && window.scrollY < confBottom;
          if (show !== confShown) {
            confShown = show;
            layer.style.display = show ? "block" : "none";
          }
        };
        measureConfetti();
        onConfettiScroll();
        window.addEventListener("scroll", onConfettiScroll, { passive: true });
        window.addEventListener("resize", measureConfetti, { passive: true });
        cleanups.push(() => {
          window.removeEventListener("scroll", onConfettiScroll);
          window.removeEventListener("resize", measureConfetti);
          layer.remove();
        });
      }
    }

    // Tip button: honest note, no fake checkout
    const tipBtn = document.querySelector<HTMLButtonElement>(".tip-btn");
    const tipText = document.querySelector<HTMLElement>(".tip-text");
    if (tipBtn && tipText) {
      const onClick = () => {
        if (tipText.querySelector(".fbs-tip-note")) return;
        const p = document.createElement("p");
        p.className = "fbs-tip-note";
        p.setAttribute("role", "status");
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

    cleanups.push(initOffscreenAnimationPause());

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
