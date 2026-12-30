import {
  formattingLocale,
  type Locale,
  createTranslator,
  resolveLocale,
  pageAlternates,
  localizedPath,
} from '@/lib/i18n';
import type { Metadata } from 'next';
import Image from 'next/image';
import Link from 'next/link';
import { notFound, redirect } from 'next/navigation';
import { ULKOMAAT_ENABLED } from '@/lib/features';
import { getPost, posts } from '@/content/ulkomaat';

export const dynamicParams = false;

export function generateStaticParams() {
  return posts.map((post) => ({ slug: post.slug }));
}

export async function generateMetadata(
  props: PageProps<'/[lang]/ulkomaat/[slug]'>,
): Promise<Metadata> {
  const { lang, slug } = await props.params;
  const locale = resolveLocale(lang);
  const t = createTranslator(locale);
  const post = getPost(slug);

  if (!post) return {};

  const url = `/ulkomaat/${slug}`;
  const ogImage = post.mainImage?.og;

  return {
    title: `${t(post.title)} | MP-Logistiikka`,
    description: t(post.excerpt),
    alternates: pageAlternates(locale, url),
    openGraph: {
      title: t(post.title),
      description: t(post.excerpt),
      url: localizedPath(locale, url),
      locale: locale === 'en' ? 'en_GB' : 'fi_FI',
      type: 'article',
      publishedTime: post.publishedAt ?? undefined,
      images: ogImage ? [{ url: ogImage, width: 1200, height: 630 }] : undefined,
    },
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

export default async function BlogPostPage(props: PageProps<'/[lang]/ulkomaat/[slug]'>) {
  const { lang, slug } = await props.params;
  const locale = resolveLocale(lang);
  // Vanha artikkeli pysyy piilossa (lib/features.ts): vanhat linkit ohjataan etusivulle.
  if (!ULKOMAAT_ENABLED) redirect(localizedPath(locale, '/'));
  const t = createTranslator(locale);
  const post = getPost(slug);

  if (!post) notFound();

  return (
    <div className="blog-scroll">
      <article className="blog-article">
        <Link href={localizedPath(locale, '/ulkomaat')} className="blog-back">
          {t('← Takaisin Ulkomaat-sivulle')}
        </Link>

        <p className="blog-card-meta">
          {formatDate(locale, post.publishedAt)}
          {post.author?.name ? ` · ${post.author.name}` : ''}
        </p>
        <h1 className="blog-title">{t(post.title)}</h1>
        {post.excerpt && <p className="blog-lead">{t(post.excerpt)}</p>}

        {post.categories && post.categories.length > 0 && (
          <ul className="blog-tags">
            {post.categories.map((cat) => (
              <li key={cat.id} className="blog-tag">
                {t(cat.title)}
              </li>
            ))}
          </ul>
        )}

        {post.mainImage?.hero && (
          <Image
            src={post.mainImage.hero}
            alt={t(post.mainImage.alt ?? '')}
            width={1200}
            height={675}
            preload
            sizes="(max-width: 767px) 100vw, 860px"
            className="blog-hero-img"
          />
        )}

        <div className="blog-body">
          <post.Body locale={locale} />
        </div>
      </article>
    </div>
  );
}
