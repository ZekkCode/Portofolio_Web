import type { NextConfig } from "next";

const isProd = process.env.NODE_ENV === "production";

const cspDirectives = [
  "default-src 'self'",
  // In production, 'unsafe-eval' is eliminated. Only allowed in dev for Turbopack/Webpack HMR.
  // Allowed script sources: 'self', inline hydration, and Cloudflare Turnstile challenge script
  `script-src 'self' 'unsafe-inline' https://challenges.cloudflare.com${isProd ? "" : " 'unsafe-eval'"}`,
  // Self-hosted fonts via next/font/google; removed external fonts.googleapis.com.
  "style-src 'self' 'unsafe-inline'",
  // Fonts are bundled locally into /_next/static/media/ ('self') and data:
  "font-src 'self' data:",
  // Audio / media assets served locally ('self')
  "media-src 'self' blob:",
  // Allowed image sources: local, data URI, blob (Three.js/PDF), Supabase storage, Cloudflare R2, Workers CDN, ZekkTech Blog, GitHub, Custom Domains
  "img-src 'self' data: blob: https://*.supabase.co https://*.r2.cloudflarestorage.com https://*.cloudflare.com https://*.r2.dev https://*.workers.dev https://zekktech.biz.id https://raw.githubusercontent.com https://avatars.githubusercontent.com https://zakariamp.id https://*.zakariamp.id https://zakariamp.my.id https://*.zakariamp.my.id https://zakariamp.vercel.app",
  // Allowed API & WebSocket connections: Supabase REST/Realtime, Cloudflare R2, Workers CDN, Turnstile, ZekkTech Blog, Vercel Insights, Custom Domains
  "connect-src 'self' https://*.supabase.co wss://*.supabase.co https://*.r2.cloudflarestorage.com https://*.cloudflare.com https://challenges.cloudflare.com https://*.r2.dev https://*.workers.dev https://zekktech.biz.id https://vitals.vercel-insights.com https://zakariamp.id https://*.zakariamp.id https://zakariamp.my.id https://*.zakariamp.my.id https://zakariamp.vercel.app",
  // Allow embedded Cloudflare Turnstile challenge frames
  "frame-src 'self' https://challenges.cloudflare.com",
  "frame-ancestors 'self'",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  ...(isProd ? ["upgrade-insecure-requests"] : []),
].join("; ");

const baseSecurityHeaders = [
  { key: "Strict-Transport-Security", value: "max-age=31536000; includeSubDomains; preload" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "SAMEORIGIN" },
  { key: "Cross-Origin-Opener-Policy", value: "same-origin-allow-popups" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "X-DNS-Prefetch-Control", value: "on" },
  {
    key: "Permissions-Policy",
    value: "camera=(), microphone=(), geolocation=()",
  },
];

const cspHeaderEntry = [{ key: "Content-Security-Policy", value: cspDirectives }];

const nextConfig: NextConfig = {
  poweredByHeader: false,
  typescript: {
    ignoreBuildErrors: false,
  },
  compress: true,
  async rewrites() {
    return [
      {
        source: "/:key([a-zA-Z0-9_-]{8,128})\\.txt",
        destination: "/api/indexnow?key=:key",
      },
      {
        source: "/sertifikasi",
        destination: "/certificates",
      },
      {
        source: "/proyek",
        destination: "/projects",
      },
      {
        source: "/portofolio",
        destination: "/projects",
      },
      {
        source: "/resume",
        destination: "/cv",
      },
    ];
  },
  images: {
    unoptimized: true,
    formats: ["image/avif", "image/webp"],
    remotePatterns: [
      {
        protocol: "https",
        hostname: "**.workers.dev",
      },
      {
        protocol: "https",
        hostname: "**.r2.dev",
      },
      {
        protocol: "https",
        hostname: "zekktech.biz.id",
      },
      {
        protocol: "https",
        hostname: "raw.githubusercontent.com",
      },
      {
        protocol: "https",
        hostname: "avatars.githubusercontent.com",
      },
      {
        protocol: "https",
        hostname: "**.supabase.co",
      },
      {
        protocol: "https",
        hostname: "zakariamp.id",
      },
      {
        protocol: "https",
        hostname: "**.zakariamp.id",
      },
      {
        protocol: "https",
        hostname: "zakariamp.my.id",
      },
      {
        protocol: "https",
        hostname: "**.zakariamp.my.id",
      },
      {
        protocol: "https",
        hostname: "zakariamp.vercel.app",
      },
    ],
  },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: baseSecurityHeaders,
      },
      // Terapkan CSP halaman utama ke semua rute kecuali /api/r2-file (yang menyetel sandbox CSP ketat per tipe berkas)
      {
        source: "/((?!api/r2-file).*)",
        headers: cspHeaderEntry,
      },
      {
        source: "/robots.txt",
        headers: [
          { key: "Content-Type", value: "text/plain" },
          { key: "Cache-Control", value: "public, max-age=86400, stale-while-revalidate=86400" },
        ],
      },
      {
        source: "/sitemap.xml",
        headers: [
          { key: "Content-Type", value: "application/xml; charset=utf-8" },
          { key: "Cache-Control", value: "public, max-age=3600, s-maxage=3600, stale-while-revalidate=86400" },
        ],
      },
      {
        source: "/profile.webp",
        headers: [
          { key: "Cache-Control", value: "public, max-age=31536000, immutable" },
        ],
      },
      {
        source: "/icons/:path*",
        headers: [
          { key: "Cache-Control", value: "public, max-age=31536000, immutable" },
        ],
      },
      {
        source: "/images/:path*",
        headers: [
          { key: "Cache-Control", value: "public, max-age=31536000, immutable" },
        ],
      },
      {
        source: "/favicon.ico",
        headers: [
          { key: "Cache-Control", value: "public, max-age=31536000, immutable" },
        ],
      },
      {
        source: "/pets/:path*",
        headers: [
          { key: "Cache-Control", value: "public, max-age=31536000, immutable" },
        ],
      },
      {
        source: "/cv-page-1.png",
        headers: [
          { key: "Cache-Control", value: "public, max-age=31536000, immutable" },
        ],
      },
      {
        source: "/cv-page-2.png",
        headers: [
          { key: "Cache-Control", value: "public, max-age=31536000, immutable" },
        ],
      },
      {
        source: "/cv-page-3.png",
        headers: [
          { key: "Cache-Control", value: "public, max-age=31536000, immutable" },
        ],
      },
      {
        source: "/cv-page-4.png",
        headers: [
          { key: "Cache-Control", value: "public, max-age=31536000, immutable" },
        ],
      },
      {
        source: "/cv-thumb-:page.webp",
        headers: [
          { key: "Cache-Control", value: "public, max-age=31536000, immutable" },
        ],
      },
      {
        source: "/card-front-lcp.webp",
        headers: [
          { key: "Cache-Control", value: "public, max-age=31536000, immutable" },
        ],
      },
      {
        source: "/card-back-lcp.webp",
        headers: [
          { key: "Cache-Control", value: "public, max-age=31536000, immutable" },
        ],
      },
      {
        source: "/card-front-v2.webp",
        headers: [
          { key: "Cache-Control", value: "public, max-age=31536000, immutable" },
        ],
      },
      {
        source: "/card-back-v2.webp",
        headers: [
          { key: "Cache-Control", value: "public, max-age=31536000, immutable" },
        ],
      },
      {
        source: "/card-front.webp",
        headers: [
          { key: "Cache-Control", value: "public, max-age=31536000, immutable" },
        ],
      },
      {
        source: "/card-back.webp",
        headers: [
          { key: "Cache-Control", value: "public, max-age=31536000, immutable" },
        ],
      },
      {
        source: "/cv-ats-zakariamp-2025.pdf",
        headers: [
          { key: "Cache-Control", value: "public, max-age=86400, stale-while-revalidate=604800" },
        ],
      },
      {
        source: "/sounds/:path*",
        headers: [
          { key: "Cache-Control", value: "public, max-age=31536000, immutable" },
        ],
      },
      {
        source: "/certificates/:path*",
        headers: [
          { key: "Cache-Control", value: "public, max-age=31536000, immutable" },
        ],
      },
    ];
  },
};

export default nextConfig;
