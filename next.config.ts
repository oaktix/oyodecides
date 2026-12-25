import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Compression & Cache optimizations to conserve origin resources & reduce egress
  compress: true,
  poweredByHeader: false,

  // Old LGA links (?electionId= or ?election=) go to the dedicated LGA results pages
  async redirects() {
    return ['electionId', 'election'].map((key) => ({
      source: '/results',
      has: [
        {
          type: 'query' as const,
          key,
          value: '(?<lgaElection>elec-oyo-lg-(?:ibadan-north|saki-east)-2027)',
        },
      ],
      destination: '/results/lga/:lgaElection',
      permanent: false,
    }));
  },

  async headers() {
    return [
      {
        // SSE live-feed: no-cache, keep connection open for streaming
        source: '/api/results/live-feed',
        headers: [
          {
            key: 'Cache-Control',
            value: 'no-cache, no-transform',
          },
          {
            key: 'Connection',
            value: 'keep-alive',
          },
          {
            key: 'X-Accel-Buffering',
            value: 'no',
          },
        ],
      },
      {
        // Static assets: immutable long-term cache
        source: '/(.*)\\.(ico|png|jpg|jpeg|webp|svg|css|js|woff|woff2)',
        headers: [
          {
            key: 'Cache-Control',
            value: 'public, max-age=31536000, immutable',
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
