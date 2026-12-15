import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // ...existing settings stay here
  async headers() {
    return [
      {
        // Staging must never appear in search results.
        source: "/:path*",
        has: [{ type: "host", value: "dev.commonlocal.au" }],
        headers: [{ key: "X-Robots-Tag", value: "noindex" }],
      },
    ];
  },
};

export default nextConfig;
