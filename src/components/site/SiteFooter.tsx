import Link from "next/link";
import type { NavItem, SiteSettings } from "@/lib/types";

export function SiteFooter({ footerNav, primaryNav, settings }: { footerNav: NavItem[]; primaryNav: NavItem[]; settings: SiteSettings }) {
  const year = new Date().getFullYear();
  return (
    <footer className="site-footer">
      <div className="site-footer__inner">
        <div className="site-footer__top">
          <div className="site-footer__brand">
            <Link href="/" className="brand">
              <span className="brand__mark" aria-hidden="true"><span>FB</span><span>SSE</span></span>
              <span className="brand__text"><strong>FATBOY SSE</strong><span className="mono">Irvington, NJ</span></span>
            </Link>
            <p className="site-footer__line">{settings.tagline}</p>
          </div>
          <div className="site-footer__cols">
            <div>
              <p className="site-footer__col-title">Music</p>
              <ul>
                {primaryNav.filter((n) => !n.is_external && n.href !== "/booking").map((n) => (
                  <li key={n.id}><Link href={n.href}>{n.label}</Link></li>
                ))}
                <li><Link href="/events">Dates &amp; news</Link></li>
              </ul>
            </div>
            <div>
              <p className="site-footer__col-title">Connect</p>
              <ul>
                {footerNav.filter((n) => n.is_external).map((n) => (
                  <li key={n.id}><a href={n.href} target="_blank" rel="noopener noreferrer">{n.label}</a></li>
                ))}
                {footerNav.filter((n) => !n.is_external).map((n) => (
                  <li key={n.id}><Link href={n.href}>{n.label}</Link></li>
                ))}
              </ul>
            </div>
            <div>
              <p className="site-footer__col-title">Business</p>
              <ul>
                <li><Link href="/booking">Book Fatboy SSE</Link></li>
                <li><Link href="/press">Press / EPK</Link></li>
                <li><a href="/api/press/bio" download>Working bio (.txt)</a></li>
              </ul>
            </div>
          </div>
        </div>

        <div className="site-footer__bottom">
          <span className="mono">© {year} Fatboy SSE. All rights reserved.</span>
          <span className="mono site-footer__meta">
            Irvington, NJ · <Link href="/privacy">Privacy</Link> · <Link href="/admin/login">Team sign-in</Link>
          </span>
          <a className="mono site-footer__top-link" href="#main">Back to top ↑</a>
        </div>
      </div>
    </footer>
  );
}
