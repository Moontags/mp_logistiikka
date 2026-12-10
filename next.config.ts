import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  devIndicators: false,
  images: {
    formats: ['image/avif', 'image/webp'],
    deviceSizes: [390, 768, 1024, 1280, 1920],
    imageSizes: [64, 128, 256, 384],
    minimumCacheTTL: 60 * 60 * 24 * 30,
  },
  async rewrites() {
    return [
      { source: '/', destination: '/fi' },
      {
        source:
          '/:page(hinnasto|kuvat|palvelut|sopimusehdot|tilauslomake|yhteiskuljetus|yhteystiedot)',
        destination: '/fi/:page',
      },
      { source: '/ulkomaat/:slug*', destination: '/fi/ulkomaat/:slug*' },
    ];
  },
  // `permanent: true` emits 308 — the method-preserving equivalent of a 301, treated the
  // same way by search engines.
  async redirects() {
    return [
      { source: '/fi', destination: '/', permanent: true },
      { source: '/fi/:path*', destination: '/:path*', permanent: true },
      { source: '/blogi', destination: '/ulkomaat', permanent: true },
      { source: '/blogi/:slug*', destination: '/ulkomaat/:slug*', permanent: true },
      { source: '/lauttahinnat', destination: '/ulkomaat/hinnoittelu', permanent: true },
      // `/kuljetustieto` was renamed to `/ulkomaat`; the sub-path rule also covers
      // `/kuljetustieto/hinnoittelu` and every post slug.
      { source: '/kuljetustieto', destination: '/ulkomaat', permanent: true },
      { source: '/kuljetustieto/:slug*', destination: '/ulkomaat/:slug*', permanent: true },
    ];
  },
};

export default nextConfig;
