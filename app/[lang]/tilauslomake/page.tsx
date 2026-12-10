import { createTranslator, resolveLocale, pageAlternates, type LocaleParams } from '@/lib/i18n';
import type { Metadata } from 'next';
import { Suspense } from 'react';
import TilausContent from './TilausContent';

export async function generateMetadata({ params }: LocaleParams): Promise<Metadata> {
  const locale = resolveLocale((await params).lang);
  const t = createTranslator(locale);
  return {
    title: t('Pyydä tarjous moottoripyörän kuljetuksesta | MP-Logistiikka'),
    description: t(
      'Kerro nouto- ja toimituspaikka sekä kuljetettavan moottoripyörän tiedot ja pyydä tarjous.',
    ),
    alternates: pageAlternates(locale, '/tilauslomake'),
  };
}

export default function TilauslomakePage() {
  return (
    <Suspense>
      <TilausContent />
    </Suspense>
  );
}
