import { createTranslator, resolveLocale, pageAlternates, type LocaleParams } from '@/lib/i18n';
import type { Metadata } from 'next';
import Hero from '@/components/Hero';

export async function generateMetadata({ params }: LocaleParams): Promise<Metadata> {
  const locale = resolveLocale((await params).lang);
  const t = createTranslator(locale);
  return {
    title: t('Moottoripyörän kuljetus Suomessa | MP-Logistiikka'),
    description: t(
      'Tarvitsetko moottoripyörän kuljetusta? Laske hinta, pyydä tarjous tai ilmoittaudu yhteiskuljetukseen.',
    ),
    alternates: pageAlternates(locale, '/'),
  };
}

export default async function Home({ params }: LocaleParams) {
  const locale = resolveLocale((await params).lang);
  return <Hero locale={locale} />;
}
