import {
  formattingLocale,
  createTranslator,
  resolveLocale,
  pageAlternates,
  type LocaleParams,
  localizedPath,
} from '@/lib/i18n';
import type { Metadata } from 'next';
import Image from 'next/image';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { ULKOMAAT_ENABLED } from '@/lib/features';

import {
  entryLabel,
  entryNote,
  formatDuration,
  formatEur,
  groupByVehicle,
  hasSplitPricing,
} from '@/lib/ferryPricing';
import { ferryRoutes as routes } from '@/content/ulkomaat';

export async function generateMetadata({ params }: LocaleParams): Promise<Metadata> {
  const locale = resolveLocale((await params).lang);
  const t = createTranslator(locale);
  return {
    title: t('Hinnoittelu ja lauttamaksut | MP-Logistiikka'),
    description: t(
      'Näin kuljetuksen hinta ulkomaille muodostuu: läpinäkyvä lauttamaksu varustamon hinnaston mukaan sekä itse kuljetuspalvelu. Katso ajoneuvokohtaiset lauttahinnat.',
    ),
    alternates: pageAlternates(locale, 'https://www.mp-logistiikka.fi/ulkomaat/hinnoittelu'),
    robots: { index: true, follow: true },
  };
}

export default async function HinnoitteluPage({ params }: LocaleParams) {
  const locale = resolveLocale((await params).lang);
  // Vanha alasivu pysyy piilossa (lib/features.ts): vanhat linkit ohjataan etusivulle.
  if (!ULKOMAAT_ENABLED) redirect(localizedPath(locale, '/'));
  const t = createTranslator(locale);
  const INCLUDED_SERVICES = [
    {
      title: t('Nouto ja toimitus sovittuun osoitteeseen'),
      text: t(
        'Haemme ajoneuvon sovitusta osoitteesta ja toimitamme sen perille — et tarvitse omaa peräkärryä.',
      ),
    },
    {
      title: t('Ajoneuvon lastaus ja sidonta'),
      text: t('Lastaus sekä ammattimainen sidonta liinoilla 4 pisteestä ja pehmusteilla.'),
    },
    {
      title: t('Suljettu kuljetustila'),
      text: t(
        'Ajoneuvo kulkee suljetussa umpikorissa suojassa säältä, tienpölyltä ja katseilta koko matkan ajan.',
      ),
    },
    {
      title: t('Kuljetusvakuutus'),
      text: t(
        'Kuljetukset hoidetaan voimassa olevan kuljetusvakuutuksen turvin. Vakuutusturva on 50 000 € kertavahinkoa kohden, ja kuhunkin kuljetukseen sovellettava kattavuus vahvistetaan tarjouksessa ja sopimusehdoissa.',
      ),
    },
    {
      title: t('Kuljettajan työaika koko matkan ajalta'),
      text: t('Hintaan sisältyy kuljettajan työaika koko matkan ajalta, lauttaosuudet ja ajoaika.'),
    },
  ];
  return (
    <div className="legal-scroll">
      <section className="legal-page" aria-labelledby="pricing-title">
        <div className="legal-inner">
          <Link href={localizedPath(locale, '/ulkomaat')} className="blog-back">
            {t('← Takaisin Ulkomaat-sivulle')}
          </Link>

          <p className="legal-eyebrow">{t('Hinnoittelu')}</p>
          <h1 id="pricing-title" className="legal-title">
            {t('Näin kuljetuksen hinta ulkomaille muodostuu')}
          </h1>

          <p className="legal-intro">
            {t(
              'Kuljetuksen hinta rakentuu kahdesta osasta: varustamon perimästä lauttamaksusta ja itse kuljetuspalvelusta.',
            )}
          </p>

          {/* ── Ferry costs (local content) ── */}
          <section className="legal-section" aria-labelledby="ferry-title">
            <h2 id="ferry-title" className="legal-section-title">
              {t('Lauttamaksut reiteittäin')}
            </h2>

            {routes.length === 0 ? (
              <p className="legal-copy">
                {t(
                  'Lauttahinnastoa päivitetään parhaillaan. Pyydä ajantasainen hinta tarjouksella.',
                )}
              </p>
            ) : (
              <div className="ferry-grid">
                {routes.map((route) => {
                  const pricing = route.vehiclePricing ?? [];
                  const groups = groupByVehicle(pricing);
                  const isSplitPriced = hasSplitPricing(groups);

                  return (
                    <article key={route.id} className="ferry-card">
                      <header className="ferry-card-head">
                        <h3 className="ferry-route">{route.routeName}</h3>
                        <p className="ferry-meta">
                          {[
                            route.operator,
                            typeof route.crossingDurationHours === 'number'
                              ? t('Ylitys {0}', formatDuration(route.crossingDurationHours))
                              : null,
                          ]
                            .filter(Boolean)
                            .join(' · ')}
                        </p>
                      </header>

                      {route.image && (
                        <Image
                          src={route.image.card}
                          alt={t(route.image.alt ?? '')}
                          width={800}
                          height={450}
                          sizes="(max-width: 767px) 100vw, 360px"
                          className="ferry-card-img"
                        />
                      )}

                      {isSplitPriced && (
                        <p className="ferry-split-note">
                          {t(
                            'Tällä reitillä on erilliset hinnat meno- ja paluusuunnalle. Suunta on merkitty kunkin hinnan kohdalle.',
                          )}
                        </p>
                      )}

                      {groups.length === 0 ? (
                        <p className="ferry-empty">{t('Hinnat tarjouksen mukaan.')}</p>
                      ) : (
                        <ul className="ferry-price-list">
                          {groups.map((group) =>
                            group.entries.map((entry) => {
                              const label = entryLabel(entry, group.entries.length);
                              const note = entryNote(entry, group.entries.length);

                              return (
                                <li key={entry._key} className="ferry-price-row">
                                  <span className="ferry-vehicle">
                                    {t(group.label)}
                                    {label && (
                                      <span className="ferry-direction">{t(label.trim())}</span>
                                    )}
                                    {note && (
                                      <span className="ferry-row-note">{t(note.trim())}</span>
                                    )}
                                  </span>
                                  <span className="ferry-price">
                                    {typeof entry.priceEur === 'number'
                                      ? formatEur(entry.priceEur, formattingLocale(locale))
                                      : t('Tarjouksen mukaan')}
                                    <span className="ferry-cabin">
                                      {entry.includesCabin ? t('sis. hytin') : t('ei hyttiä')}
                                    </span>
                                  </span>
                                </li>
                              );
                            }),
                          )}
                        </ul>
                      )}

                      {groups.some(
                        (group) => group.entries.length === 1 && group.entries[0].notes,
                      ) && (
                        <ul className="ferry-notes">
                          {groups
                            .filter((group) => group.entries.length === 1 && group.entries[0].notes)
                            .map((group) => (
                              <li key={group.type}>
                                <strong>{t(group.label)}:</strong>{' '}
                                {t(group.entries[0].notes?.trim() ?? '')}
                              </li>
                            ))}
                        </ul>
                      )}
                    </article>
                  );
                })}
              </div>
            )}

            <p className="legal-note">
              {t(
                'Lauttamaksut ovat varustamojen ilmoittamia hintoja ja voivat muuttua ilman ennakkoilmoitusta. Sesonkiaikoina ja tietyillä lähdöillä hinta voi poiketa taulukosta. Vahvistamme voimassa olevan lauttamaksun aina tarjouksessa.',
              )}
            </p>
          </section>

          {/* ── What the transport service includes (static) ── */}
          <section className="legal-section" aria-labelledby="included-title">
            <h2 id="included-title" className="legal-section-title">
              {t('Kuljetuspalveluun sisältyy')}
            </h2>

            <ul className="legal-list included-list">
              {INCLUDED_SERVICES.map((item) => (
                <li key={item.title}>
                  <strong>{item.title}</strong>
                  <span>{item.text}</span>
                </li>
              ))}
            </ul>
          </section>

          {/* ── Alternative: driving service (static) ── */}
          <section className="legal-section" aria-labelledby="ajopalvelu-title">
            <h2 id="ajopalvelu-title" className="legal-section-title">
              {t('Vaihtoehto: ajopalvelu')}
            </h2>

            <p className="legal-note">
              {t(
                'Trailerikuljetuksen sijaan voimme joissain tapauksissa myös ajaa pyörän perille – kuljettajallamme on A-luokan ajokortti. Tämä voi olla edullisempi ratkaisu, jos noutopaikka on kaukana tai reitti sopii ajettavaksi. Hintaan lisätään lentolipun hinta noutopaikkaan; muuten hinta vaihtelee kausittain, joten kysy mahdollisuutta ja hintaa tarjouksen yhteydessä.',
              )}
            </p>
          </section>

          <div className="legal-area">
            <h2 className="legal-area-title">{t('Pyydä tarjous')}</h2>
            <p>
              {t(
                'Kokonaishinta muodostuu reitistä, ajoneuvotyypistä, kuljetuksen kestosta ja lauttaosuudesta. Kerro lähtö- ja kohdeosoite, niin saat meiltä tarjouksen.',
              )}
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}
