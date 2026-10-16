import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Compression & Cache optimizations to conserve origin resources & reduce egress
  compress: true,
  poweredByHeader: false,

  async headers() {
    return [
      {
        source: '/api/:path*',
        headers: [
          {
            key: 'Cache-Control',
            value: 'no-store, max-age=0',
          },
        ],
      },
    ];
  },

  images: {
    formats: ['image/avif', 'image/webp'],
    minimumCacheTTL: 86400, // 24 hours
  },
};

export default nextConfig;
