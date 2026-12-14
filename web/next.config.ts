import type { NextConfig } from "next";

// Uygulama tamamen kullanıcıya özel (oturum, panel) olduğu için Cache Components kapalı:
// sayfalar istek anında render edilir. Bkz. node_modules/next/dist/docs/app/guides/caching-without-cache-components.md
const nextConfig: NextConfig = {
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  poweredByHeader: false,
  async headers() {
    return [
      {
        source: "/(.*)",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "X-Frame-Options", value: "DENY" },
        ],
      },
    ];
  },
};

export default nextConfig;
