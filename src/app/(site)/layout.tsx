import { MusicPlayerProvider } from "@/components/site/Player";
import { SiteHeader } from "@/components/site/SiteHeader";
import { SiteFooter } from "@/components/site/SiteFooter";
import { LiveRefresher } from "@/components/site/LiveRefresher";
import { getNavigation, getPlayerTracks, getSiteSettings } from "@/lib/repository";

export const dynamic = "force-dynamic";

export default async function SiteLayout({ children }: { children: React.ReactNode }) {
  const [primaryNav, footerNav, settings, playerTracks] = await Promise.all([
    getNavigation("primary"),
    getNavigation("footer"),
    getSiteSettings(),
    getPlayerTracks(),
  ]);

  return (
    <MusicPlayerProvider tracks={playerTracks}>
      <a className="skip-link" href="#main">Skip to content</a>
      <div className="site-shell">
        <SiteHeader nav={primaryNav} socials={settings.socialLinks} />
        <main id="main" tabIndex={-1}>{children}</main>
        <SiteFooter footerNav={footerNav} primaryNav={primaryNav} settings={settings} />
      </div>
      <LiveRefresher />
    </MusicPlayerProvider>
  );
}
