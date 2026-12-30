"use client";

import { useEffect, useRef, useState } from "react";
import { initHomeMotion, initOffscreenAnimationPause, setHomeScrollLocked } from "./homeMotion";

const MENU: Array<[string, string]> = [
  ["MUSIC", "#stream"],
  ["VIDEO", "#video"],
  ["BOOK", "#book"],
  ["MERCH", "#merch"],
  ["STORY", "#press"],
];

const SOCIALS = [
  ["Instagram", "https://www.instagram.com/fatboy/"],
  ["SoundCloud", "https://soundcloud.com/fatboysse"],
  ["Spotify", "https://open.spotify.com/artist/3z2IySIVkUy23tiLxLy4Wh"],
  ["Apple Music", "https://music.apple.com/us/artist/fatboy-sse/1102463810"],
];

/**
 * Wires the home page's interactive layer onto the static reference markup.
 * Motion (GSAP ScrollTrigger + Lenis + custom cursor) lives in homeMotion.ts.
 * This file keeps the React menu, sound toggle, hero signature draw and the
 * honest booking notes for tip / fan email.
 */
export function HomeEffects() {
  const [menuOpen, setMenuOpen] = useState(false);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const closingRef = useRef(false);
  const closeTimerRef = useRef<number | null>(null);
  const closeAfterRef = useRef<(() => void) | null>(null);

  const finishClose = () => {
    const dialog = dialogRef.current;
    if (closeTimerRef.current !== null) {
      window.clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }
    closingRef.current = false;
    if (dialog) {
      dialog.classList.remove("is-closing");
      if (dialog.open) dialog.close();
    }
    setMenuOpen(false);
    setHomeScrollLocked(false);
    const after = closeAfterRef.current;
    closeAfterRef.current = null;
    const trigger = document.querySelector<HTMLButtonElement>(".navbar-menu-btn");
    trigger?.focus({ preventScroll: true });
    after?.();
  };

  const requestClose = (after?: () => void) => {
    const dialog = dialogRef.current;
    if (!dialog || !dialog.open || closingRef.current) return;
    closeAfterRef.current = after ?? null;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      finishClose();
      return;
    }
    closingRef.current = true;
    dialog.classList.add("is-closing");
    closeTimerRef.current = window.setTimeout(finishClose, 260);
  };

  useEffect(() => {
    if (!menuOpen) return;
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (!dialog.open) dialog.showModal();
    setHomeScrollLocked(true);
    const closeBtn = dialog.querySelector<HTMLButtonElement>(".nav-menu-close");
    closeBtn?.focus({ preventScroll: true });
    return () => {
      if (closeTimerRef.current !== null) {
        window.clearTimeout(closeTimerRef.current);
        closeTimerRef.current = null;
      }
      closingRef.current = false;
      dialog.classList.remove("is-closing");
      if (dialog.open) dialog.close();
      setHomeScrollLocked(false);
    };
  }, [menuOpen]);

  const onDialogKeyDown = (e: React.KeyboardEvent<HTMLDialogElement>) => {
    if (e.key === "Escape") {
      e.preventDefault();
      requestClose();
      return;
    }
    if (e.key !== "Tab") return;
    const dialog = dialogRef.current;
    if (!dialog) return;
    const items = Array.from(
      dialog.querySelectorAll<HTMLElement>(".nav-menu-close, a[href]")
    ).filter((el) => el.getClientRects().length > 0);
    if (!items.length) return;
    const first = items[0];
    const last = items[items.length - 1];
    const active = document.activeElement;
    if (e.shiftKey && (active === first || !dialog.contains(active))) {
      e.preventDefault();
      last.focus();
    } else if (!e.shiftKey && (active === last || !dialog.contains(active))) {
      e.preventDefault();
      first.focus();
    }
  };

  const onMenuLinkClick = (e: React.MouseEvent<HTMLAnchorElement>, href: string) => {
    if (!href.startsWith("#")) return;
    e.preventDefault();
    e.stopPropagation();
    requestClose(() => {
      const tmp = document.createElement("a");
      tmp.href = href;
      tmp.style.display = "none";
      document.body.appendChild(tmp);
      tmp.click();
      tmp.remove();
    });
  };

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

  return (
    <dialog
      ref={dialogRef}
      className="nav-menu"
      aria-label="Menu"
      onCancel={(e) => {
        e.preventDefault();
        requestClose();
      }}
      onKeyDown={onDialogKeyDown}
    >
      <button
        type="button"
        className="nav-menu-close"
        aria-label="Close menu"
        onClick={() => requestClose()}
      >
        <svg xmlns="http://www.w3.org/2000/svg" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="lucide lucide-x" aria-hidden="true">
          <path d="M18 6 6 18"></path>
          <path d="m6 6 12 12"></path>
        </svg>
      </button>
      <ul className="nav-menu-links" role="list">
        {MENU.map(([label, href]) => (
          <li key={href}>
            <a href={href} onClick={(e) => onMenuLinkClick(e, href)}>{label}</a>
          </li>
        ))}
      </ul>
      <a href="#book" className="nav-menu-cta" onClick={(e) => onMenuLinkClick(e, "#book")}>GET A FEATURE</a>
      <div className="nav-menu-socials">
        {SOCIALS.map(([label, href]) => (
          <a key={href} href={href} target="_blank" rel="noopener noreferrer">{label}</a>
        ))}
      </div>
    </dialog>
  );
}
