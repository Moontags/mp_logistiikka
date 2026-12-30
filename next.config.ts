import type { NextConfig } from 'next';
import { ulkomaatConfig } from './lib/ulkomaat-config';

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
    // Kun uusi /ulkomaat-sivu ei ole julkaistu, se antaa tuotannossa 404:n. Vanhat osoitteet
    // ohjataan silloin väliaikaisesti (307) etusivulle, jotta ne eivät päädy 404-sivulle.
    // Säännöt ovat ennen pysyviä ohjauksia, koska `:slug*` osuu myös pelkkään perusosoitteeseen.
    const unpublishedUlkomaat = ulkomaatConfig.published
      ? []
      : ['/blogi', '/lauttahinnat', '/kuljetustieto'].map((source) => ({
          source,
          destination: '/',
          permanent: false,
        }));
    return [
      ...unpublishedUlkomaat,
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
