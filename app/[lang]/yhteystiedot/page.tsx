import { createTranslator, resolveLocale, pageAlternates, type LocaleParams } from '@/lib/i18n';
import type { Metadata } from 'next';
import Contact from '@/components/Contact';

export async function generateMetadata({ params }: LocaleParams): Promise<Metadata> {
  const locale = resolveLocale((await params).lang);
  const t = createTranslator(locale);
  return {
    title: t('Yhteystiedot | MP-Logistiikka'),
    description: t(
      'Ota yhteyttä MP-Logistiikkaan, kun tarvitset moottoripyörän kuljetusta Suomessa tai Euroopassa.',
    ),
    alternates: pageAlternates(locale, '/yhteystiedot'),
  };
}

export default async function YhteystiedotPage({ params }: LocaleParams) {
  const locale = resolveLocale((await params).lang);
  return <Contact locale={locale} />;
}
