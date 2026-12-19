"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import type { NavItem, SocialLink } from "@/lib/types";
import { cn } from "@/lib/format";
import { ArrowUpRightIcon, CloseIcon } from "@/components/ui/Icons";

export function SiteHeader({ nav, socials }: { nav: NavItem[]; socials: SocialLink[] }) {
  const pathname = usePathname();
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);
  const [menuPath, setMenuPath] = useState(pathname);
  const firstLinkRef = useRef<HTMLAnchorElement | null>(null);
  const isHome = pathname === "/";

  // Close the mobile menu whenever the route changes (including back/forward).
  if (menuPath !== pathname) {
    setMenuPath(pathname);
    setOpen(false);
  }

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 36);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    if (!open) return;
    firstLinkRef.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
    };
  }, [open]);

  const solid = scrolled || open || !isHome;
  const desktopNav = nav.filter((n) => !(n.href === "/booking"));
  const bookItem = nav.find((n) => n.href === "/booking");

  return (
    <header className={cn("site-header", solid && "is-solid", open && "is-open")}>
      <div className="site-header__inner">
        <Link href="/" className="brand">
          <span className="brand__mark" aria-hidden="true"><span>FB</span><span>SSE</span></span>
          <span className="brand__text">
            <strong>Fatboy SSE</strong>
            <span className="mono">CH. 24 · HQ</span>
          </span>
        </Link>

        <nav className="site-nav" aria-label="Primary">
          {desktopNav.map((item) => (
            <Link
              key={item.id}
              href={item.href}
              className={cn("site-nav__link", pathname === item.href || (item.href !== "/" && pathname.startsWith(item.href + "/")) ? "is-active" : "")}
              {...(item.is_external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
            >
              {item.label}
            </Link>
          ))}
          <Link href={bookItem?.href || "/booking"} className="btn btn--cobalt site-nav__cta">
            Book now <ArrowUpRightIcon width={16} height={16} />
          </Link>
        </nav>

        <button
          type="button"
          className="menu-toggle"
          aria-expanded={open}
          aria-controls="mobile-menu"
          aria-label={open ? "Close menu" : "Open menu"}
          onClick={() => setOpen((v) => !v)}
        >
          <span className="mono">{open ? "Close" : "Menu"}</span>
          {open ? <CloseIcon /> : <span className="menu-toggle__bars" aria-hidden="true"><i /><i /></span>}
        </button>
      </div>

      {open && (
        <div className="mobile-menu" id="mobile-menu">
          <div className="mobile-menu__inner">
            <p className="mono mobile-menu__kicker">Tonight&apos;s schedule</p>
            <nav aria-label="Mobile primary">
              <ol className="mobile-menu__list">
                {nav.map((item, i) => (
                  <li key={item.id}>
                    <Link
                      href={item.href}
                      ref={i === 0 ? firstLinkRef : undefined}
                      className="mobile-menu__link"
                      onClick={() => setOpen(false)}
                      {...(item.is_external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
                    >
                      <span className="mono">{String(i + 1).padStart(2, "0")}</span>
                      <strong>{item.label}</strong>
                      <ArrowUpRightIcon />
                    </Link>
                  </li>
                ))}
              </ol>
            </nav>
            <div className="mobile-menu__foot">
              <p className="mono">Follow the channel</p>
              <div className="mobile-menu__socials">
                {socials.slice(0, 5).map((s) => (
                  <a key={s.url} href={s.url} target="_blank" rel="noopener noreferrer">{s.platform}</a>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </header>
  );
}
