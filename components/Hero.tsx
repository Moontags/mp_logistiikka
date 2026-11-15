import styles from './Hero.module.css';

export default function Hero() {
  return (
    <section id="top" className={`hero-section ${styles.hero}`}>
      <div className={styles.overlay} aria-hidden="true" />
      <div className="hero-content">
        <div className={styles.content}>
          <h1 className={styles.heading}>
            Luotettavat
            <br />
            <span className={styles.headingLine}>
              Moottoripyörä<span className={styles.accent}>siirrot</span>
            </span>
          </h1>
          <p className={styles.lead}>
            Tarjoamme kuljetuksia yli 20 vuoden kokemuksella. Toimitamme moottoripyöriä kaikkialle
            Suomeen ja myös EU-alueelle nopeasti, turvallisesti ja sovitusti.
          </p>
          <div className={styles.actions}>
            <a href="/hinnasto" className={`${styles.button} ${styles.primary}`}>
              Laske hinta ↓
            </a>
            <a href="/yhteystiedot" className={`${styles.button} ${styles.secondary}`}>
              Ota yhteyttä
            </a>
          </div>
          <ul className={styles.trust} aria-label="Palvelumme edut">
            {['Helppo varaus', 'Nopea toimitus', 'Varma sidonta', 'Vakuutettu kuljetus'].map(
              (badge) => (
                <li key={badge} className={styles.badge}>
                  <span className={styles.check} aria-hidden="true">
                    ✓
                  </span>
                  {badge}
                </li>
              ),
            )}
          </ul>
        </div>
      </div>
    </section>
  );
}
