import type { Metadata, Viewport } from "next";
import { Bowlby_One, Instrument_Sans, DM_Mono } from "next/font/google";
import { getSeoSettings, getSiteSettings } from "@/lib/repository";
import { getSiteUrl } from "@/lib/format";
import "./globals.css";
import "./mobile-titles.css";
import "./live.css";

// Font faces set --ff-* on <html>; globals.css maps those to the --font-* design tokens.
// Keeping the names separate avoids a self-referencing custom property that falls back to Times.
const display = Bowlby_One({ weight: "400", subsets: ["latin"], variable: "--ff-display", display: "swap" });
const body = Instrument_Sans({ subsets: ["latin"], variable: "--ff-body", display: "swap" });
const mono = DM_Mono({ weight: ["400", "500"], subsets: ["latin"], variable: "--ff-mono", display: "swap" });

export async function generateMetadata(): Promise<Metadata> {
  const [seo, site] = await Promise.all([getSeoSettings(), getSiteSettings()]);
  const base = getSiteUrl();
  return {
    metadataBase: new URL(base),
    title: { default: seo.defaultTitle, template: seo.titleTemplate || "%s | Fatboy SSE" },
    description: seo.defaultDescription,
    applicationName: "Fatboy SSE HQ",
    keywords: seo.keywords.split(",").map((s) => s.trim()).filter(Boolean),
    authors: [{ name: "Fatboy SSE" }],
    creator: "Fatboy SSE",
    openGraph: {
      type: "website",
      siteName: site.name,
      title: seo.defaultTitle,
      description: seo.defaultDescription,
      url: base,
      images: [{ url: seo.ogImageUrl, width: 1200, height: 630, alt: "Fatboy SSE — Official Digital Headquarters" }],
    },
    twitter: { card: "summary_large_image", title: seo.defaultTitle, description: seo.defaultDescription },
    icons: { icon: "/icon.svg", apple: "/icon.svg" },
    robots: { index: true, follow: true },
    formatDetection: { telephone: false, address: false, email: false },
  };
}

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#0C1113",
  colorScheme: "light",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${display.variable} ${body.variable} ${mono.variable}`}>
      <body>{children}</body>
    </html>
  );
}
