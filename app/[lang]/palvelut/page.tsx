import { createTranslator, resolveLocale, pageAlternates, type LocaleParams } from '@/lib/i18n';
import type { Metadata } from 'next';
import Features from '@/components/Features';

export async function generateMetadata({ params }: LocaleParams): Promise<Metadata> {
  const locale = resolveLocale((await params).lang);
  const t = createTranslator(locale);
  return {
    title: t('Moottoripyöräkuljetusten palvelut | MP-Logistiikka'),
    description: t(
      'Tutustu MP-Logistiikan moottoripyöräkuljetuksiin Suomessa.',
    ),
    alternates: pageAlternates(locale, '/palvelut'),
  };
}

export default async function PalvelutPage({ params }: LocaleParams) {
  const locale = resolveLocale((await params).lang);
  return <Features locale={locale} />;
}
