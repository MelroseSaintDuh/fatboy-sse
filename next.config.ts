import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  images: {
    remotePatterns: [
      { protocol: "https", hostname: "i.ytimg.com", pathname: "/vi/**" },
      { protocol: "https", hostname: "is1-ssl.mzstatic.com", pathname: "/image/thumb/**" },
      { protocol: "https", hostname: "res.cloudinary.com", pathname: "/saintscloud/**" },
    ],
    formats: ["image/avif", "image/webp"],
  },
  poweredByHeader: false,
  experimental: {
    // Only needed when a trusted reverse proxy rewrites the forwarded host (preview proxies).
    // On Vercel the origin and forwarded host already match, so this stays empty there.
    serverActions: {
      allowedOrigins: (process.env.SERVER_ACTION_ALLOWED_ORIGINS || "").split(",").map((s) => s.trim()).filter(Boolean),
    },
  },
  async headers() {
    return [
      {
        source: "/(.*)",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "X-Frame-Options", value: "SAMEORIGIN" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
          { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains; preload" },
        ],
      },
    ];
  },
};

export default nextConfig;
