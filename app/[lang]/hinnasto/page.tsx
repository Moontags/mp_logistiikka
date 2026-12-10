import { createTranslator, resolveLocale, pageAlternates, type LocaleParams } from '@/lib/i18n';
import type { Metadata } from 'next';
import Calculator from '@/components/Calculator';
import styles from './page.module.css';

export async function generateMetadata({ params }: LocaleParams): Promise<Metadata> {
  const locale = resolveLocale((await params).lang);
  const t = createTranslator(locale);
  return {
    title: t('Moottoripyörän kuljetushinta ja laskuri | MP-Logistiikka'),
    description: t(
      'Laske moottoripyöräsi kuljetushinta nouto- ja toimituspaikan mukaan. Katso hinnasto ja esimerkkihinnat.',
    ),
    alternates: pageAlternates(locale, '/hinnasto'),
  };
}

export default function HinnastoPage() {
  return (
    <div className={styles.scroll}>
      <Calculator />
    </div>
  );
}
