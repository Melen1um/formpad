import type { NextConfig } from "next";

// Cache Components are off on purpose: every creator page is per-user and
// dynamic, and the previous rendering model keeps session reads simple.
// See specs/001-mvp/plan.md, section 1.
const nextConfig: NextConfig = {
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
        // Public forms may be embedded on other sites.
        source: "/f/:path*",
        headers: [...base, { key: "Content-Security-Policy", value: "frame-ancestors *" }],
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
