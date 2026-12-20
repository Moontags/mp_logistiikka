import { createTranslator, type Locale, localizedPath } from '@/lib/i18n';
import { YHTEISKULJETUS_ENABLED } from '@/lib/features';
import Link from 'next/link';

export default function Footer({ locale }: { locale: Locale }) {
  const t = createTranslator(locale);
  return (
    <footer className="site-footer">
      <div className="footer-inner">
        <div className="footer-brand">
          <span className="footer-copy">
            © {new Date().getFullYear()}{' '}
            {t('MP-Logistiikka · Y-tunnus: 3163260-9 · Kuljetukset Suomessa ja EU-alueella')}
          </span>
        </div>
        <div className="footer-links">
          <a href="tel:+358503547763">050 354 7763</a>
          <a href="mailto:info@mp-logistiikka.fi">info@mp-logistiikka.fi</a>
          <Link href={localizedPath(locale, '/sopimusehdot')}>{t('Sopimusehdot')}</Link>
          {YHTEISKULJETUS_ENABLED && (
            <Link href={localizedPath(locale, '/yhteiskuljetus')}>{t('Yhteiskuljetus')}</Link>
          )}
        </div>
      </div>
    </footer>
  );
}
