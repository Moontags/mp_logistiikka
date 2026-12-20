import { createTranslator, type Locale, localizedPath } from '@/lib/i18n';
import styles from './Hero.module.css';
import HeroGallery from './HeroGallery';
import SeasonGreeting from './SeasonGreeting';

export default function Hero({ locale }: { locale: Locale }) {
  const t = createTranslator(locale);
  return (
    <section id="top" className={`hero-section ${styles.hero}`}>
      <div className={styles.overlay} aria-hidden="true" />
      <div className={`hero-content ${styles.layout}`}>
        <div className={styles.content}>
          <h1 className={styles.heading}>
            {t('Luotettavat')}
            <br />
            <span className={styles.headingLine}>
              {t('Moottoripyörä')}
              {/* Pitkä yhdyssana saa katketa vain tästä kohdasta, ei kesken sanaa. */}
              {locale === 'en' ? ' ' : <wbr />}
              <span className={styles.accent}>{t('siirrot')}</span>
            </span>
          </h1>
          <p className={styles.lead}>
            {t(
              'Tarjoamme kuljetuksia yli 20 vuoden kokemuksella. Toimitamme moottoripyöriä kaikkialle Suomeen ja myös EU-alueelle nopeasti, turvallisesti ja sovitusti.',
            )}
          </p>
          <SeasonGreeting
            className={styles.greeting}
            text={t(
              'Kiitos asiakkaille ja yhteistyökumppaneille kuluneesta vuodesta!\nHyvää joulua ja onnellista uutta vuotta!',
            )}
          />
          <div className={styles.actions}>
            <a
              href={localizedPath(locale, '/hinnasto')}
              className={`${styles.button} ${styles.primary}`}
            >
              {t('Laske hinta')}
            </a>
            <a
              href={localizedPath(locale, '/yhteystiedot')}
              className={`${styles.button} ${styles.secondary}`}
            >
              {t('Ota yhteyttä')}
            </a>
          </div>
          <ul className={styles.trust} aria-label={t('Palvelumme edut')}>
            {[
              t('Helppo varaus'),
              t('Nopea toimitus'),
              t('Varma sidonta'),
              t('Vakuutettu kuljetus'),
            ].map((badge) => (
              <li key={badge} className={styles.badge}>
                <span className={styles.check} aria-hidden="true">
                  ✓
                </span>
                {badge}
              </li>
            ))}
          </ul>
        </div>
        <HeroGallery />
      </div>
    </section>
  );
}
