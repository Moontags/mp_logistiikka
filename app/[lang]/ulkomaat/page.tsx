import {
  formattingLocale,
  type Locale,
  createTranslator,
  resolveLocale,
  pageAlternates,
  type LocaleParams,
  localizedPath,
} from '@/lib/i18n';
import type { Metadata } from 'next';
import Image from 'next/image';
import Link from 'next/link';

import { posts } from '@/content/ulkomaat';

export async function generateMetadata({ params }: LocaleParams): Promise<Metadata> {
  const locale = resolveLocale((await params).lang);
  const t = createTranslator(locale);
  return {
    title: t('Ulkomaat | MP-Logistiikka'),
    description: t(
      'Ulkomaat kokoaa yhteen hinnoittelun sekä vinkit ja uutiset moottoripyörien kuljetuksesta, säilytyksestä ja kausihuollosta.',
    ),
    alternates: pageAlternates(locale, 'https://www.mp-logistiikka.fi/ulkomaat'),
    robots: { index: true, follow: true },
  };
}

function formatDate(locale: Locale, value?: string | null) {
  if (!value) return '';
  return new Date(value).toLocaleDateString(formattingLocale(locale), {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
}

export default async function UlkomaatPage({ params }: LocaleParams) {
  const locale = resolveLocale((await params).lang);
  const t = createTranslator(locale);
  return (
    <div className="blog-scroll">
      <section className="blog-page" aria-labelledby="ulkomaat-title">
        <p className="blog-eyebrow">{t('Ulkomaat')}</p>
        <h1 id="ulkomaat-title" className="blog-title">
          {t('Tietoa kuljetuksista')}
        </h1>
        <p className="blog-lead">{t('Täältä löydät kuljetuksen hinnoittelun')}</p>

        <p className="blog-lead">
          {t(
            'Jos et itse ehdi ajaa pyörää kohteeseen, voimme myös ajaa sen puolestasi – kysy ajopalvelusta tarjouksen yhteydessä (hintaan lisätään lentolipun hinta noutopaikkaan).',
          )}
        </p>

        <Link href={localizedPath(locale, '/ulkomaat/hinnoittelu')} className="info-card">
          <p className="info-card-eyebrow">{t('Hinnoittelu')}</p>
          <h2 className="info-card-title">{t('Näin kuljetuksen hinta ulkomaille muodostuu')}</h2>
          <p className="info-card-text">
            {t('Lauttamaksu varustamon hinnaston mukaan sekä itse kuljetuspalvelu.')}
          </p>
          <span className="info-card-cta">{t('Katso hinnoittelu →')}</span>
        </Link>

        <h2 id="articles-title" className="blog-section-title">
          {t('Ajankohtaista')}
        </h2>

        {posts.length === 0 ? (
          <p className="blog-empty">{t('Ei vielä julkaistuja artikkeleita.')}</p>
        ) : (
          <ul className="blog-grid" aria-labelledby="articles-title">
            {posts.map((post) => (
              <li key={post.slug} className="blog-card">
                <Link
                  href={localizedPath(locale, `/ulkomaat/${post.slug}`)}
                  className="blog-card-link"
                >
                  {post.mainImage && (
                    <Image
                      src={post.mainImage.card}
                      alt={t(post.mainImage.alt ?? '')}
                      width={800}
                      height={450}
                      sizes="(max-width: 767px) 100vw, 360px"
                      className="blog-card-img"
                    />
                  )}
                  <div className="blog-card-body">
                    <p className="blog-card-meta">
                      {formatDate(locale, post.publishedAt)}
                      {post.author?.name ? ` · ${post.author.name}` : ''}
                    </p>
                    <h3 className="blog-card-title">{t(post.title)}</h3>
                    {post.excerpt && <p className="blog-card-excerpt">{t(post.excerpt)}</p>}
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
