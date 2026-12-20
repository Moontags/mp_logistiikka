'use client';

import { type Locale, type Translator, localizedPath } from '@/lib/i18n';
import { ULKOMAAT_ENABLED, YHTEISKULJETUS_ENABLED } from '@/lib/features';

import { useLocale } from '@/lib/locale-context';

import { useEffect, useRef, useState, type ReactNode } from 'react';
import Link from 'next/link';
import {
  PRICING,
  BIKE_OPTIONS,
  calculatePrice,
  eur,
  eurShort,
  positioningFreeKm,
} from '@/lib/pricing';
import styles from './FullPriceList.module.css';

function zones(
  tiers: readonly { readonly upToKm: number | null; readonly perKm: number }[],
  startKm: number,
  t: Translator,
  locale: Locale,
) {
  return tiers.map((tier, index) => {
    const from = index === 0 ? startKm : (tiers[index - 1].upToKm ?? startKm);
    const range = tier.upToKm === null ? t('yli {0} km', from) : `${from + 1}–${tier.upToKm} km`;
    return (
      <li key={range}>
        {range}: {t('{0} €/km', eur(tier.perKm, locale))}
      </li>
    );
  });
}

export default function FullPriceList({
  leadLink,
  initiallyOpen = false,
}: {
  leadLink: ReactNode;
  initiallyOpen?: boolean;
}) {
  const { locale, t } = useLocale();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [isOpen, setIsOpen] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    const dialog = dialogRef.current;
    dialog?.showModal();
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      dialog?.close();
      document.body.style.overflow = previousOverflow;
    };
  }, [isOpen]);

  const content = (
    <div className={`calc-form ${styles.content}`}>
      <section>
        <h3>{t('Perushinnoittelu')}</h3>
        <ul>
          <li>
            {t(
              'Perusmaksu {0} €, sisältää ensimmäiset {1} km',
              eurShort(PRICING.BASE_FEE, locale),
              PRICING.BASE_KM_INCLUDED,
            )}
          </li>
          {zones(PRICING.KM_TIERS, PRICING.BASE_KM_INCLUDED, t, locale)}
        </ul>
      </section>
      <section>
        <h3>{t('Pyörätyyppi')}</h3>
        <ul>
          {BIKE_OPTIONS.map(({ value, label, description }) => {
            const extra = PRICING.TYPE_EXTRA[value];
            return (
              <li key={value}>
                {value === 'scooter' ? t('Mopo / Skootteri') : t(label)}
                {description ? ` (${t(description)})` : ''} {extra < 0 ? '−' : '+'}
                {t('{0} €', eurShort(Math.abs(extra), locale))}
              </li>
            );
          })}
        </ul>
      </section>
      <section>
        <h3>{t('Siirtymä noutoon / jätöstä')}</h3>
        <p>
          {t('Jos nouto- tai jättöpaikka on yli')} {positioningFreeKm()}{' '}
          {t('km päässä, siirtymästä veloitetaan:')}
        </p>
        <ul>
          {zones(
            PRICING.POSITIONING_TIERS.filter((tier) => tier.perKm > 0),
            positioningFreeKm(),
            t,
            locale,
          )}
        </ul>
      </section>
      <section>
        <h3>{t('Esimerkkihintoja')}</h3>
        <ul>
          {[40, 100, 200, 400, 600].map((km) => (
            <li key={km}>
              {km} km = {t('{0} €', eur(calculatePrice(km, 'standard').total, locale))}
            </li>
          ))}
        </ul>
      </section>
      <section className={styles.more}>
        <h3>{t('Muuta')}</h3>
        <ul>
          <li>
            {t(
              'Ajopalvelu: kuljettajamme voi ajaa pyörän perille – usein trailerikuljetusta edullisempi.',
            )}
          </li>
          {YHTEISKULJETUS_ENABLED && (
            <li>
              {t(
                'Yhdistetyt kuljetukset: kun reitti ja ajankohta ilmoitetaan etukäteen, voimme yhdistää kuljetuksia ja hinta laskee.',
              )}
            </li>
          )}
          <li>{t('Kuljetamme myös mopot, mopoautot, mönkijät ja moottorikelkat.')}</li>
          {ULKOMAAT_ENABLED && (
            <li>
              <Link href={localizedPath(locale, '/ulkomaat/hinnoittelu')}>
                {t('Ulkomaan kuljetusten hinnoittelu →')}
              </Link>
            </li>
          )}
          <li>
            {t('Yritysasiakkaille ja toistuville kuljetuksille voimme sopia B2B-hinnoittelun.')}
          </li>
          <li>{t('Hinnat sisältävät alv:n.')}</li>
          <li>{t('Kaikki kuljetukset ovat vakuutettuja.')}</li>
        </ul>
      </section>
    </div>
  );

  if (initiallyOpen) return content;

  return (
    <div id="hinnasto-tarkemmin" className={styles.actions}>
      {leadLink && <div className={styles.leadLink}>{leadLink}</div>}
      <button type="button" className={styles.summary} onClick={() => setIsOpen(true)}>
        {t('Näytä hinnasto')}
      </button>
      <dialog
        ref={dialogRef}
        className={styles.dialog}
        aria-label={t('Hinnasto')}
        onClose={() => setIsOpen(false)}
        onClick={(event) => {
          if (event.target === event.currentTarget) setIsOpen(false);
        }}
      >
        <div className={styles.dialogBody}>
          <div className={styles.dialogHeader}>
            <h2>{t('Hinnasto')}</h2>
            <button type="button" autoFocus onClick={() => setIsOpen(false)}>
              {t('Sulje ✕')}
            </button>
          </div>
          {content}
        </div>
      </dialog>
    </div>
  );
}
