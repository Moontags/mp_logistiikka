/**
 * /ulkomaat-palvelusivun (moottoripyörän konttikuljetus Suomesta Eurooppaan) asetukset.
 *
 * Tiedostoa luetaan myös next.config.ts:stä, joten siinä ei saa käyttää `@/`-polkuja
 * eikä palvelinkohtaisia tuonteja.
 */
export type UlkomaatConfig = {
  /** true vasta, kun Jari antaa luvan. false: tuotanto antaa 404:n, sivu ei ole navissa eikä sivukartassa. */
  published: boolean;
  /** Hinta alkaen, sis. alv, yksi suunta, euroina. null = ei vielä päätetty. */
  priceFromEur: number | null;
  /** Määrämaat, joihin kuljetetaan. Näkyvät tekstissä ja lomakkeen valinnassa. */
  countries: readonly string[];
  /** Tätä painavammista pyöristä pyydetään ensin arvio. */
  maxWeightKg: number;
  /** Ennakkomaksu prosentteina tilausvahvistuksen yhteydessä. */
  depositPercent: number;
  /**
   * Sivuston tietosuojaselosteen polku, esim. '/tietosuoja'. null = selostetta ei vielä ole.
   * Julkaisun este: sivua ei voi julkaista ilman selostetta.
   */
  privacyPolicyPath: string | null;
};

export const ulkomaatConfig: UlkomaatConfig = {
  published: false, // true vasta, kun Jari antaa luvan
  priceFromEur: null, // sis. alv, yksi suunta
  countries: ['Saksa', 'Espanja', 'Italia', 'Itävalta'],
  maxWeightKg: 300,
  depositPercent: 40,
  privacyPolicyPath: null,
};

/** Palauttaa julkaisun esteet. Tyhjä lista = sivun voi julkaista. */
export function publishBlockers(config: UlkomaatConfig = ulkomaatConfig): string[] {
  const blockers: string[] = [];
  if (
    config.priceFromEur === null ||
    !Number.isFinite(config.priceFromEur) ||
    config.priceFromEur <= 0
  )
    blockers.push('priceFromEur puuttuu (aseta hinta euroina, sis. alv, yksi suunta)');
  if (!config.privacyPolicyPath)
    blockers.push('privacyPolicyPath puuttuu (sivustolla ei ole vielä tietosuojaselostetta)');
  if (config.countries.length === 0) blockers.push('countries on tyhjä');
  return blockers;
}

/** Kaataa buildin selkeään virheeseen, jos sivu on merkitty julkaistuksi ilman pakollisia tietoja. */
export function assertPublishable(config: UlkomaatConfig = ulkomaatConfig) {
  if (!config.published) return;
  const blockers = publishBlockers(config);
  if (blockers.length)
    throw new Error(
      `[ulkomaat-config] published: true, mutta sivua ei voi julkaista: ${blockers.join('; ')}. ` +
        'Korjaa lib/ulkomaat-config.ts tai aseta published: false.',
    );
}

assertPublishable();

/** Näkyykö sivu tässä ympäristössä. Tuotannossa vain julkaistuna; paikallisesti ja previewssa aina. */
export function isUlkomaatVisible(
  config: UlkomaatConfig = ulkomaatConfig,
  env: Record<string, string | undefined> = process.env,
) {
  return config.published || env.VERCEL_ENV !== 'production';
}

/** Suomalainen euromuotoilu: 1990 -> "1 990 €" (sitovat välilyönnit). */
export function formatPriceEur(value: number) {
  const amount = new Intl.NumberFormat('fi-FI', { maximumFractionDigits: 2 }).format(value);
  return `${amount}\u00a0€`;
}
