import type { MetadataRoute } from 'next';

import { localizedPath } from '@/lib/i18n';
import { posts } from '@/content/ulkomaat';

const BASE_URL = 'https://www.mp-logistiikka.fi';

const staticRoutes: MetadataRoute.Sitemap = [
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

export default function sitemap(): MetadataRoute.Sitemap {
  const postRoutes: MetadataRoute.Sitemap = posts
    .filter((post) => post.slug)
    .map((post) => ({
      url: `${BASE_URL}/ulkomaat/${post.slug}`,
      lastModified: new Date(post.updatedAt),
      changeFrequency: 'monthly',
      priority: 0.6,
    }));

  return [...staticRoutes, ...postRoutes].flatMap((route) => {
    const path = new URL(route.url).pathname;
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
