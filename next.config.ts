import type { NextConfig } from "next";

// Cache Components are off on purpose: every creator page is per-user and
// dynamic, and the previous rendering model keeps session reads simple.
// See specs/001-mvp/plan.md, section 1.
const nextConfig: NextConfig = {
  // Pages loaded ahead of a click stay fresh for half a minute instead of five.
  experimental: { staleTimes: { static: 30 } },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  async headers() {
    const base = [
      { key: "X-Content-Type-Options", value: "nosniff" },
      { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
    ];
    return [
      {
        // Public forms may be embedded anywhere, including a local HTML file, so no
        // frame-ancestors here: "frame-ancestors *" would block file:// pages.
        source: "/f/:path*",
        headers: base,
      },
      {
        // Everything else must not be framed.
        source: "/((?!f/).*)",
        headers: [
          ...base,
          { key: "Content-Security-Policy", value: "frame-ancestors 'none'" },
          { key: "X-Frame-Options", value: "DENY" },
        ],
      },
    ];
  },
};

export default nextConfig;
