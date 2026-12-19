import Link from "next/link";
import type { NavItem, SiteSettings } from "@/lib/types";

export function SiteFooter({ footerNav, primaryNav, settings }: { footerNav: NavItem[]; primaryNav: NavItem[]; settings: SiteSettings }) {
  const year = new Date().getFullYear();
  return (
    <footer className="site-footer">
      <div className="site-footer__inner">
        <div className="site-footer__top">
          <div className="site-footer__brand">
            <span className="mono site-footer__kicker"><i className="tally" aria-hidden="true" /> End of broadcast</span>
            <p className="site-footer__wordmark">FATBOY<br />SSE<span>.</span></p>
            <p className="site-footer__line">{settings.tagline}</p>
          </div>
          <div className="site-footer__cols">
            <div>
              <p className="mono site-footer__col-title">Programme guide</p>
              <ul>
                {primaryNav.map((n) => (
                  <li key={n.id}><Link href={n.href}>{n.label}</Link></li>
                ))}
                <li><Link href="/events">Dates &amp; news</Link></li>
              </ul>
            </div>
            <div>
              <p className="mono site-footer__col-title">Official channels</p>
              <ul>
                {footerNav.filter((n) => n.is_external).map((n) => (
                  <li key={n.id}><a href={n.href} target="_blank" rel="noopener noreferrer">{n.label} ↗</a></li>
                ))}
                {footerNav.filter((n) => !n.is_external).map((n) => (
                  <li key={n.id}><Link href={n.href}>{n.label}</Link></li>
                ))}
              </ul>
            </div>
            <div>
              <p className="mono site-footer__col-title">Business</p>
              <ul>
                <li><Link href="/booking">Booking inquiries</Link></li>
                <li><Link href="/press">Press room</Link></li>
                <li><Link href="/story">Career timeline</Link></li>
                <li><a href="/api/press/bio" download>Working bio (.txt)</a></li>
              </ul>
            </div>
          </div>
        </div>

        <div className="site-footer__transmission">
          <p className="mono">Transmission notes</p>
          <p>
            Catalogue data comes from Apple Music. Videos come from the official FATBOY SSE YouTube channel and linked publishers.
            Press links go to the original outlets. Previews are official 30-second Apple Music clips. Nothing on this site is a live
            feed unless it says so. Booking inquiries are requests only and are not confirmed until the team says so in writing.
          </p>
        </div>

        <div className="site-footer__bottom">
          <span className="mono">© {year} Fatboy SSE. All rights reserved.</span>
          <span className="mono">Irvington, NJ · Channel 24 · <Link href="/privacy">Privacy</Link> · <Link href="/admin/login">Team sign-in</Link></span>
        </div>
      </div>
    </footer>
  );
}
