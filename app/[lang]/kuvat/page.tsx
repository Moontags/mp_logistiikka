import { createTranslator, resolveLocale, pageAlternates, type LocaleParams } from '@/lib/i18n';
import type { Metadata } from 'next';
import Gallery from '@/components/Gallery';

export async function generateMetadata({ params }: LocaleParams): Promise<Metadata> {
  const locale = resolveLocale((await params).lang);
  const t = createTranslator(locale);
  return {
    title: t('Kuvia moottoripyöräkuljetuksista | MP-Logistiikka'),
    description: t('Katso kuvia MP-Logistiikan kuljetuskalustosta ja moottoripyöräkuljetuksista.'),
    alternates: pageAlternates(locale, '/kuvat'),
  };
}

export default function KuvatPage() {
  return <Gallery />;
}
