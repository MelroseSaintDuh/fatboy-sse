import type { Metadata, Viewport } from "next";
import { Anton, Archivo, Geist } from "next/font/google";
import { getSeoSettings, getSiteSettings } from "@/lib/repository";
import { getSiteUrl } from "@/lib/format";
import "./globals.css";
import "./mobile-titles.css";
import "./live.css";

// Font faces set --ff-* on <html>; globals.css maps those to the --font-* design tokens.
// Keeping the names separate avoids a self-referencing custom property that falls back to Times.
// Archivo (wide variable axis) carries display, Geist carries body and labels.
// No wdth axis: the reference loads Archivo as a weight-only variable font, so
// font-stretch values in its CSS are ignored there and must be ignored here too.
const display = Archivo({ subsets: ["latin"], variable: "--ff-display", display: "swap" });
const body = Geist({ subsets: ["latin"], variable: "--ff-body", display: "swap" });
const mono = Geist({ subsets: ["latin"], variable: "--ff-mono", display: "swap" });
const tall = Anton({ subsets: ["latin"], weight: "400", variable: "--ff-anton", display: "swap" });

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
    manifest: "/manifest.webmanifest",
    icons: {
      icon: [
        { url: "/favicon.ico", sizes: "16x16 32x32 48x48", type: "image/x-icon" },
        { url: "/icon.svg", type: "image/svg+xml" },
        { url: "/icon-192.png", sizes: "192x192", type: "image/png" },
        { url: "/icon-512.png", sizes: "512x512", type: "image/png" },
      ],
      apple: [{ url: "/apple-touch-icon.png", sizes: "180x180", type: "image/png" }],
    },
    robots: { index: true, follow: true },
    formatDetection: { telephone: false, address: false, email: false },
  };
}

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#111111",
  colorScheme: "dark",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  const base = getSiteUrl();
  const organizationJsonLd = {
    "@context": "https://schema.org",
    "@type": "Organization",
    name: "Fatboy SSE",
    url: base,
    logo: {
      "@type": "ImageObject",
      url: `${base}/icon-512.png`,
      width: 512,
      height: 512,
    },
    image: `${base}/icon-512.png`,
  };
  return (
    <html lang="en" className={`${display.variable} ${body.variable} ${mono.variable} ${tall.variable}`}>
      <body>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(organizationJsonLd).replace(/</g, "\\u003c") }}
        />
        {children}
      </body>
    </html>
  );
}
