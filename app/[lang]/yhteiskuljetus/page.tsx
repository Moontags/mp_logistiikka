import {
  createTranslator,
  resolveLocale,
  pageAlternates,
  type LocaleParams,
  localizedPath,
} from '@/lib/i18n';
import type { Metadata } from 'next';
import Link from 'next/link';
import { Suspense } from 'react';
import GroupTransportContent from './GroupTransportContent';

export async function generateMetadata({ params }: LocaleParams): Promise<Metadata> {
  const locale = resolveLocale((await params).lang);
  const t = createTranslator(locale);
  return {
    title: t('Yhteiskuljetuksen ennakkoilmoitus | MP-Logistiikka'),
    description: t(
      'Ilmoita tuleva moottoripyöräkuljetus ennakkoon. Joustava aikataulu helpottaa kuljetusten yhdistämistä. Toteutuminen, aikataulu ja hinta vahvistetaan erikseen.',
    ),
    alternates: pageAlternates(locale, 'https://www.mp-logistiikka.fi/yhteiskuljetus'),
  };
}

export default async function GroupTransportPage({ params }: LocaleParams) {
  const locale = resolveLocale((await params).lang);
  const t = createTranslator(locale);
  return (
    <section className="group-transport-page" aria-labelledby="group-transport-title">
      <div className="group-transport-inner">
        <div className="group-transport-header">
          <p className="group-transport-eyebrow">{t('Yhteiskuljetus')}</p>
          <h1 id="group-transport-title" className="group-transport-title">
            {t('Ilmoita tuleva kuljetus ennakkoon')}
          </h1>
          <p className="group-transport-lead">
            {t(
              'Joustava aikataulu helpottaa kuljetusten yhdistämistä. Kerro reitti ja toivottu ajankohta, niin voimme huomioida kuljetuksesi suunnittelussa.',
            )}
          </p>
        </div>
        <Suspense
          fallback={
            <div className="calc-form" role="status">
              {t('Ladataan lomaketta…')}
            </div>
          }
        >
          <GroupTransportContent>
            <aside className="calc-result group-transport-info" aria-labelledby="group-how-title">
              <h2 id="group-how-title">{t('Näin ennakkoilmoitus toimii')}</h2>
              <ol>
                <li>{t('Ilmoita reitti ja sinulle sopiva kuljetusviikko tai aikaväli.')}</li>
                <li>
                  {t(
                    'Selvitämme, voidaanko kuljetus yhdistää muihin samalla suunnalla tehtäviin kuljetuksiin.',
                  )}
                </li>
                <li>{t('Vahvistamme toteutumisen, aikataulun ja hinnan kanssasi erikseen.')}</li>
              </ol>
              <p>
                {t(
                  'Yhdistäminen voi pienentää kuljetuskustannuksia. Ennakkoilmoitus ei takaa kuljetusta tai tiettyä alennusta.',
                )}
              </p>
              <p>
                <strong>{t('Kyseessä on ennakkoilmoitus, ei sitova kuljetustilaus.')}</strong>
              </p>
              <p>
                {t('Kiireellinen kuljetus?')}{' '}
                <a href={localizedPath(locale, '/hinnasto')}>{t('Laske kuljetuksen hinta')}</a>{' '}
                {t('tai soita')} <a href="tel:+358503547763">050 354 7763</a>.
              </p>
              <Link
                href={localizedPath(locale, '/hinnasto')}
                className="btn-primary group-transport-home"
              >
                {t('Laske kuljetuksen hinta →')}
              </Link>
            </aside>
          </GroupTransportContent>
        </Suspense>
      </div>
    </section>
  );
}
