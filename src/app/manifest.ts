import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Fatboy SSE",
    short_name: "Fatboy SSE",
    description: "Official digital headquarters for Fatboy SSE — music, videos, comedy, press and booking.",
    start_url: "/",
    display: "standalone",
    background_color: "#0C1113",
    theme_color: "#0C1113",
    icons: [
      { src: "/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/icon-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
