import type { MetadataRoute } from 'next';

import { localizedPath } from '@/lib/i18n';
import { posts } from '@/content/ulkomaat';
import { ULKOMAAT_ENABLED, YHTEISKULJETUS_ENABLED } from '@/lib/features';
import { ulkomaatConfig } from '@/lib/ulkomaat-config';

const BASE_URL = 'https://www.mp-logistiikka.fi';

const allStaticRoutes: MetadataRoute.Sitemap = [
  { url: BASE_URL, changeFrequency: 'weekly', priority: 1 },
  { url: `${BASE_URL}/hinnasto`, changeFrequency: 'monthly', priority: 0.9 },
  { url: `${BASE_URL}/tilauslomake`, changeFrequency: 'monthly', priority: 0.9 },
  { url: `${BASE_URL}/palvelut`, changeFrequency: 'monthly', priority: 0.8 },
  { url: `${BASE_URL}/yhteiskuljetus`, changeFrequency: 'monthly', priority: 0.7 },
  { url: `${BASE_URL}/ulkomaat`, changeFrequency: 'weekly', priority: 0.8 },
  { url: `${BASE_URL}/ulkomaat/hinnoittelu`, changeFrequency: 'weekly', priority: 0.8 },
  { url: `${BASE_URL}/kuvat`, changeFrequency: 'monthly', priority: 0.6 },
  { url: `${BASE_URL}/yhteystiedot`, changeFrequency: 'yearly', priority: 0.6 },
  { url: `${BASE_URL}/sopimusehdot`, changeFrequency: 'yearly', priority: 0.3 },
];

/** Sivut, jotka ovat olemassa vain suomeksi: ei englanninkielistä osoitetta eikä hreflang-viittausta. */
const FINNISH_ONLY_PATHS = new Set(['/ulkomaat']);

const staticRoutes = allStaticRoutes.filter((route) => {
  const path = new URL(route.url).pathname;
  if (!YHTEISKULJETUS_ENABLED && path.startsWith('/yhteiskuljetus')) return false;
  // Uusi palvelusivu: mukana vain julkaistuna (lib/ulkomaat-config.ts).
  if (path === '/ulkomaat') return ulkomaatConfig.published;
  // Vanhat alasivut: lib/features.ts.
  if (!ULKOMAAT_ENABLED && path.startsWith('/ulkomaat/')) return false;
  return true;
});

export default function sitemap(): MetadataRoute.Sitemap {
  const postRoutes: MetadataRoute.Sitemap = (ULKOMAAT_ENABLED ? posts : [])
    .filter((post) => post.slug)
    .map((post) => ({
      url: `${BASE_URL}/ulkomaat/${post.slug}`,
      lastModified: new Date(post.updatedAt),
      changeFrequency: 'monthly',
      priority: 0.6,
    }));

  return [...staticRoutes, ...postRoutes].flatMap((route) => {
    const path = new URL(route.url).pathname;
    if (FINNISH_ONLY_PATHS.has(path)) return [route];
    const en = BASE_URL + localizedPath('en', path);
    const alternates = {
      languages: { fi: route.url, en, 'x-default': route.url },
    };
    return [
      { ...route, alternates },
      { ...route, url: en, alternates },
    ];
  });
}
