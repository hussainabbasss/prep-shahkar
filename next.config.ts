import type { NextConfig } from "next";

const securityHeaders = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=()" },
  { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains" },
  { key: "Content-Security-Policy", value: "frame-ancestors 'none'; base-uri 'self'; form-action 'self'; object-src 'none'" },
  // The dev site must not show up in Google.
  ...(process.env.BRANCH === "dev" ? [{ key: "X-Robots-Tag", value: "noindex, nofollow" }] : []),
];

const nextConfig: NextConfig = {
  // The e2e suite builds into its own folder so it never clobbers a running `npm run dev` (.next).
  distDir: process.env.NEXT_DIST_DIR || ".next",
  // Payment screenshots (max 5 MB) are sent through server actions; the default limit is 1 MB.
  experimental: { serverActions: { bodySizeLimit: "6mb" } },
  // The PDF export reads its fonts from disk, so they have to ship with that route.
  serverExternalPackages: ["pdfkit", "svg-to-pdfkit", "mathjax-full"],
  outputFileTracingIncludes: { "/app/pdf/[attemptId]": ["./lib/pdf/fonts/*.ttf"] },
  poweredByHeader: false,
  headers: async () => [{ source: "/:path*", headers: securityHeaders }],
};

export default nextConfig;
