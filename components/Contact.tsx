import { createTranslator, type Locale } from '@/lib/i18n';
export default function Contact({ locale }: { locale: Locale }) {
  const t = createTranslator(locale);
  return (
    <section
      id="yhteystiedot"
      className="page-section"
      style={{
        background: 'transparent',
        paddingLeft: '1.5rem',
        paddingRight: '1.5rem',
        borderTop: '1px solid var(--border)',
      }}
    >
      <div style={{ maxWidth: '1200px', margin: '0 auto' }}>
        <div style={{ marginBottom: 'clamp(1.5rem, 4vw, 3rem)' }}>
          <p
            style={{
              fontFamily: 'var(--font-barlow)',
              fontSize: '0.8rem',
              fontWeight: 600,
              letterSpacing: '0.15em',
              textTransform: 'uppercase',
              color: 'var(--orange)',
              marginBottom: '0.5rem',
            }}
          >
            {t('Yhteystiedot')}
          </p>
          <h2
            style={{
              fontFamily: 'var(--font-barlow-condensed)',
              fontWeight: 800,
              fontSize: 'clamp(2rem, 5vw, 3.5rem)',
              textTransform: 'uppercase',
              letterSpacing: '-0.01em',
              margin: 0,
            }}
          >
            {t('Ota yhteyttä')}
          </h2>
        </div>

        <div className="contact-grid">
          <div className="contact-card">
            <div className="contact-card-icon">📞</div>
            <p className="contact-card-label">{t('Puhelin')}</p>
            <a
              href="tel:+358503547763"
              style={{
                fontFamily: 'var(--font-barlow-condensed)',
                fontWeight: 800,
                fontSize: 'clamp(1.25rem, 4vw, 1.75rem)',
                color: 'var(--orange)',
                textDecoration: 'none',
                display: 'block',
                marginBottom: '0.25rem',
              }}
            >
              050 354 7763
            </a>
            <p className="contact-card-sub">{t('Ma–La klo 8–18')}</p>
          </div>

          <div className="contact-card">
            <div className="contact-card-icon">✉️</div>
            <p className="contact-card-label">{t('Sähköposti')}</p>
            <a
              href="mailto:info@mp-logistiikka.fi"
              style={{
                fontFamily: 'var(--font-barlow)',
                fontWeight: 600,
                fontSize: '1rem',
                color: 'var(--orange)',
                textDecoration: 'none',
                wordBreak: 'break-all',
                display: 'block',
                marginBottom: '0.25rem',
              }}
            >
              info@mp-logistiikka.fi
            </a>
            <p className="contact-card-sub">{t('Vastaamme saman päivän aikana')}</p>
          </div>

          <div className="contact-card">
            <div className="contact-card-icon">📍</div>
            <p className="contact-card-label">{t('Toimipiste')}</p>
            <p className="contact-card-value">Riihimäki</p>
            <p className="contact-card-sub">{t('Palvelemme koko Suomea')}</p>
          </div>

          <div className="contact-card-highlight">
            <div className="contact-card-icon">💳</div>
            <p className="contact-card-label">{t('Maksu')}</p>
            <p className="contact-card-value">{t('Kortti, MobilePay tai Lasku')}</p>
            <p className="contact-card-sub">{t('Maksu kuljetuksen jälkeen')}</p>
          </div>
        </div>
      </div>
    </section>
  );
}
