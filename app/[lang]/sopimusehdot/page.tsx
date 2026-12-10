import { createTranslator, resolveLocale, pageAlternates, type LocaleParams } from '@/lib/i18n';
import type { Metadata } from 'next';
import {
  PRICING,
  tierSummary,
  positioningFreeKm,
  positioningTierSummary,
  startingPrice,
  eurShort,
} from '@/lib/pricing';
import { KUNTORAPORTTI_ENABLED } from '@/lib/features';

export async function generateMetadata({ params }: LocaleParams): Promise<Metadata> {
  const locale = resolveLocale((await params).lang);
  const t = createTranslator(locale);
  return {
    title: t('Sopimusehdot | MP-Logistiikka'),
    description: t(
      'MP-Logistiikan sopimusehdot moottoripyörä-, skootteri- ja mopokuljetuksille. Voimassa 1.8.2026 alkaen.',
    ),
    alternates: pageAlternates(locale, 'https://www.mp-logistiikka.fi/sopimusehdot'),
    robots: { index: true, follow: true },
  };
}

type Section = {
  n: number;
  title: string;
  body?: string[];
  list?: { label?: string; text: string }[];
  note?: string;
};

export default async function SopimusehdotPage({ params }: LocaleParams) {
  const locale = resolveLocale((await params).lang);
  const t = createTranslator(locale);
  const sections: Section[] = [
    {
      n: 1,
      title: t('Yritys ja yhteystiedot'),
      list: [
        { label: t('Yrityksen nimi'), text: 'MP-Logistiikka (Mediasata)' },
        { label: t('Y-tunnus'), text: '3163260-9' },
        { label: t('Osoite'), text: 'Riihimäki' },
        { label: t('Puhelin'), text: '050 354 7763' },
        { label: t('Sähköposti'), text: 'info@mp-logistiikka.fi' },
      ],
    },
    {
      n: 2,
      title: t('Tuotteet, palvelut ja hinnat'),
      body: [
        t(
          'Verkkosivuilla esitetään myytävät palvelut ja niiden hinnat ennen tilauksen vahvistamista. Kuljetuksen lopullinen hinta muodostuu pyörätyypistä, kuljetusmatkasta, osoitteista sekä mahdollisista lisäpalveluista. Hinnat ilmoitetaan euroina ja ne sisältävät arvonlisäveron, ellei toisin ilmoiteta.',
        ),
      ],
      list: [
        {
          label: t('Mopo / Skootteri'),
          text: t('alkaen {0} €', eurShort(startingPrice('scooter'))),
        },
        {
          label: t('Perus / Vakio'),
          text: t(
            '(tavallinen moottoripyörä): alkaen {0} €. Perusmaksu sisältää ensimmäiset {1} km, minkä jälkeen kilometrihinta laskutetaan portaittain ja laskee matkan pidentyessä: {2}. Jokainen porras laskutetaan vain siihen osuvilta kilometreiltä. Mikäli nouto- tai jättöpaikka sijaitsee yli {3} km:n päässä Riihimäeltä, veloitetaan lisäksi positiointimaksu ylimenevältä osalta. Positiointi hinnoitellaan samaan tapaan portaittain: {4}. Nouto ja jättö arvioidaan erikseen omista etäisyyksistään.',
            PRICING.BASE_FEE,
            PRICING.BASE_KM_INCLUDED,
            tierSummary(locale),
            positioningFreeKm(),
            positioningTierSummary(locale),
          ),
        },
        {
          label: t('Iso / Strike'),
          text: t(
            '(isot chopper- ja matkapyörät, ≥250 kg tai ≥1000 cm³): alkaen {0} €',
            eurShort(startingPrice('large')),
          ),
        },
        ...(KUNTORAPORTTI_ENABLED
          ? [
              {
                label: t('Kuntoraportti'),
                text: t(
                  '(lisäpalvelu): {0} €, veloituksetta kuljetuksissa joiden hinta ylittää {1} €',
                  eurShort(PRICING.KUNTORAPORTTI_FEE),
                  eurShort(PRICING.KUNTORAPORTTI_FREE_FROM),
                ),
              },
            ]
          : []),
      ],
      note: t(
        'Tarkka hinta-arvio lasketaan sivuston hintalaskurilla reitin ja pyörätyypin perusteella ja esitetään tilaajalle ennen tilauksen vahvistamista.',
      ),
    },
    {
      n: 3,
      title: t('Sovellettavuus'),
      body: [
        t(
          'Näitä ehtoja sovelletaan yksityiseen tarkoitukseen tilatussa kuljetuspalvelussa. Kuluttajaa kutsutaan näissä määräyksissä tilaajaksi ja palveluntarjoajaa (MP-Logistiikka) kuljetuspalveluyritykseksi.',
        ),
        t(
          'MP-Logistiikka on vastuussa palvelun suorittamisesta kokonaisuudessaan myös silloin, kun se käyttää alihankkijoita.',
        ),
      ],
    },
    {
      n: 4,
      title: t('Sopimuksen syntyminen'),
      body: [
        t(
          'Sopimus syntyy, kun tilaaja hyväksyy MP-Logistiikan verkkosivuston, tilauslomakkeen tai sähköpostin kautta annetun tarjouksen ja yritys vahvistaa sopimuksen syntymisen tilausvahvistuksella.',
        ),
      ],
    },
    {
      n: 5,
      title: t('Toimeksiannon kattavuus'),
      body: [
        t(
          'Toimeksianto käsittää moottoripyörän, skootterin tai mopon noudon sovitusta lähtöosoitteesta, ammattimaisen sidonnan, kuljetuksen ja luovutuksen sovittuun vastaanotto-osoitteeseen. Mikäli ei ole erikseen sovittu, toimeksianto EI sisällä:',
        ),
      ],
      list: [
        { text: t('Ajoneuvon huolto-, korjaus- tai kunnostustöitä.') },
        { text: t('Rekisteröinti-, katsastus- tai vakuutusasioiden hoitamista.') },
        { text: t('Ajoneuvon tankkausta, akun latausta tai käynnistysapua.') },
        { text: t('Avainten kopiointia tai valmistusta.') },
        { text: t('Ajoneuvon säilytystä sovitun kuljetusajankohdan ulkopuolella.') },
        {
          text: t('Irtaimiston (esim. laukkujen, varusteiden) kuljetusta, ellei erikseen sovittu.'),
        },
      ],
    },
    {
      n: 6,
      title: t('Tilaajan velvollisuudet ja ilmoitusvelvollisuus'),
      body: [t('Tilaajan on ilmoitettava kaikki merkittävät seikat, kuten:')],
      list: [
        { text: t('Ajoneuvon merkki, malli, paino ja mitat.') },
        {
          text: t(
            'Ajoneuvon kunto, mahdolliset vauriot, vuodot tai puuttuvat osat ennen kuljetusta.',
          ),
        },
        {
          text: t(
            'Nouto- ja toimitusosoitteen sisäänajomahdollisuudet (esim. pihatila, kulkuesteet).',
          ),
        },
        {
          text: t(
            'Avainten, asiakirjojen ja mahdollisten lisävarusteiden toimittaminen noudon yhteydessä.',
          ),
        },
        { text: t('Yhteyshenkilön tavoitettavuus noudon ja toimituksen ajankohtina.') },
      ],
      note: KUNTORAPORTTI_ENABLED
        ? t(
            'Huom: Ajoneuvon kunto dokumentoidaan valokuvin noudon yhteydessä. Tilaaja voi tilata erillisen kuntoraportin, joka dokumentoi ajoneuvon senhetkisen kunnon ennen kuljetusta.',
          )
        : t('Huom: Ajoneuvon kunto dokumentoidaan valokuvin noudon yhteydessä.'),
    },
    {
      n: 7,
      title: t('MP-Logistiikan velvollisuudet'),
      body: [
        t(
          'MP-Logistiikka suorittaa työn ammattitaidolla, sitoo ajoneuvon asianmukaisesti liinoin ja pehmustein sekä noudattaa salassapitovelvollisuutta. Yrityksellä on:',
        ),
      ],
      list: [
        { text: t('Tiekuljetussopimuslain (TKSL) mukainen tiekuljetusvakuutus.') },
        {
          text: t(
            'Tavaraliikenteen vastuuvakuutus, joka kattaa kuljetettavalle ajoneuvolle sekä kolmannelle osapuolelle aiheutuneita vahinkoja vakuutusehtojen mukaisesti.',
          ),
        },
      ],
    },
    {
      n: 8,
      title: t('Maksua koskevat ehdot'),
      body: [
        t(
          'Maksut suoritetaan ensisijaisesti MP-Logistiikan verkkosivuston kautta (verkkopankki/korttimaksu, jos saatavilla). Maksu veloitetaan tilauksen yhteydessä tai viimeistään ennen kuljetuksen suorittamista, ellei erikseen kirjallisesti sovita laskutuksesta. Hinnat sisältävät arvonlisäveron ja mahdolliset erikseen ilmoitetut kulut. Yrityksellä on oikeus tarkistaa luottotiedot ja vaatia vakuutta maksuhäiriömerkintätapauksissa. Viivästyskorko peritään korkolain mukaisesti.',
        ),
      ],
    },
    {
      n: 9,
      title: t('Toimitusaika'),
      body: [
        t(
          'Kuljetus toteutetaan asiakkaan kanssa sovittuna ajankohtana tilausvahvistuksen mukaisesti. Arvioitu nouto- ja toimitusaika ilmoitetaan ennen tilauksen vahvistamista. Mahdollisista viivästyksistä ilmoitetaan asiakkaalle viipymättä. Toivottu kuljetuspäivä on alustava, kunnes MP-Logistiikka vahvistaa sen kirjallisesti.',
        ),
      ],
    },
    {
      n: 10,
      title: t('Kuluttajan oikeus peruuttaa sopimus'),
      body: [
        t(
          'Kuluttajalla on etämyynnissä kuluttajansuojalain mukainen oikeus peruuttaa sopimus 14 päivän kuluessa, ellei palvelun luonteesta johdu poikkeusta. Jos palvelun suorittaminen on aloitettu asiakkaan nimenomaisesta pyynnöstä ennen peruutusajan päättymistä, asiakkaalta voidaan periä korvaus jo suoritetusta työstä. Jos palvelu on kokonaan suoritettu asiakkaan etukäteisellä suostumuksella ennen peruutusajan päättymistä, peruuttamisoikeus voi kuluttajansuojalain mukaan poistua.',
        ),
      ],
    },
    {
      n: 11,
      title: t('Palautusta koskevat ehdot'),
      body: [
        t(
          'Kuljetuspalvelu on palvelutuote, johon ei sovelleta tavaran palautusta vastaavaa palautusmenettelyä. Jos tilaus peruutetaan ennen kuljetuksen alkamista tai jos asiakas on oikeutettu hyvitykseen, maksu palautetaan samalle maksutavalle ilman aiheetonta viivytystä.',
        ),
      ],
    },
    {
      n: 12,
      title: t('Tilausten muuttaminen ja peruuttaminen'),
      list: [
        { label: t('Yli 2 arkipäivää ennen sovittua noutoa'), text: t('Peruutus on maksuton.') },
        {
          label: t('Alle 2 arkipäivää ennen sovittua noutoa'),
          text: t(
            'Yrityksellä on oikeus veloittaa 30 % sovitusta kokonaishinnasta korvauksena varatusta kapasiteetista.',
          ),
        },
        {
          label: t('Ajoneuvo on jo noudettu tai kuljetus on alkanut'),
          text: t('Veloitetaan sovittu kokonaishinta täysimääräisenä.'),
        },
      ],
      note: t('Korvaus lasketaan aina tilausvahvistuksessa sovitusta kokonaishinnasta.'),
    },
    {
      n: 13,
      title: t('Korvausvelvollisuus ja vastuurajat'),
      body: [
        t(
          'MP-Logistiikan korvausvastuu kuljetuksen aikana ajoneuvolle aiheutuneista vahingoista määräytyy yrityksen tavaraliikenteen vastuuvakuutuksen ehtojen mukaisesti, ja korvaus perustuu ajoneuvon käypään arvoon vahinkohetkellä. Korvaus ei koske tunnearvoa tai välillisiä vahinkoja (esim. sijaisajoneuvon kustannukset, ansionmenetys). Vastuu ei kata vahinkoja, jotka johtuvat:',
        ),
      ],
      list: [
        {
          text: t(
            'Ajoneuvon ennalta olemassa olevista vioista tai puutteellisesta kunnosta, joita tilaaja ei ole ilmoittanut.',
          ),
        },
        {
          text: t(
            'Irrallisista tai puutteellisesti kiinnitetyistä lisävarusteista, joita ei ole sovittu kuljetettavaksi.',
          ),
        },
        { text: t('Ajoneuvon rakenteellisista heikkouksista tai aiemmista korjauksista.') },
      ],
    },
    {
      n: 14,
      title: t('Valitusten käsittely'),
      body: [
        t(
          'Ajoneuvon kunto valokuvataan noudon ja luovutuksen yhteydessä. Näkyvistä vahingoista on ilmoitettava heti luovutuksen yhteydessä. Muista vahingoista on ilmoitettava kirjallisesti 14 vuorokauden kuluessa. Valitukset käsitellään ilman aiheetonta viivytystä, ja asiakkaalle vastataan viimeistään 14 päivän kuluessa valituksen vastaanottamisesta.',
        ),
        t('Reklamaatiot ja valitukset: info@mp-logistiikka.fi, puh. 050 354 7763.'),
      ],
    },
    {
      n: 15,
      title: t('Riitojen ratkaisu'),
      body: [
        t(
          'Riidat pyritään ratkaisemaan ensisijaisesti neuvottelemalla. Kuluttaja voi kääntyä kuluttajaneuvonnan puoleen tai viedä asian kuluttajariitalautakuntaan. Oikeuspaikkana on vastaajan tai tilaajan kotipaikan käräjäoikeus.',
        ),
      ],
    },
  ];
  return (
    <div className="legal-scroll">
      <section className="legal-page" aria-labelledby="legal-title">
        <div className="legal-inner">
          <p className="legal-eyebrow">{t('Sopimusehdot')}</p>
          <h1 id="legal-title" className="legal-title">
            {t('Sopimusehdot')}
          </h1>
          <p className="legal-meta">
            {t('Voimassa 1.8.2026 alkaen · MP-Logistiikka · www.mp-logistiikka.fi')}
          </p>

          <p className="legal-intro">
            {t(
              'Nämä sopimusehdot kuvaavat myynnin, maksamisen ja palvelun ehdot MP-Logistiikan kuljetuspalveluissa. Sisältö ei ole oikeudellista neuvontaa eikä tyhjentävä kuvaus kaikista osapuolia koskevista velvoitteista.',
            )}
          </p>

          <div className="legal-area">
            <h2 className="legal-area-title">{t('Kuljetusalue')}</h2>
            <p>
              {t('Teemme moottoripyörä-, skootteri- ja mopokuljetuksia koko Suomessa sekä')}{' '}
              <strong>{t('EU-alueella')}</strong>
              {t(
                '. EU-kuljetukset hinnoitellaan aina erikseen reitin ja aikataulun perusteella – pyydä tarjous puhelimitse tai sähköpostilla.',
              )}
            </p>
          </div>

          <a
            className="legal-pdf"
            href="/images/mp_logistiikka_sopimusehdot.pdf"
            target="_blank"
            rel="noopener noreferrer"
          >
            {t('Lataa sopimusehdot PDF-muodossa')}
          </a>

          {sections.map((s) => (
            <article key={s.n} className="legal-section">
              <h2 className="legal-section-title">
                <span className="legal-num">{s.n}.</span> {s.title}
              </h2>

              {s.body?.map((p) => (
                <p key={p}>{p}</p>
              ))}

              {s.list && (
                <ul className="legal-list">
                  {s.list.map((item) => (
                    <li key={(item.label ?? '') + item.text}>
                      {item.label && <strong>{item.label}:</strong>} {item.text}
                    </li>
                  ))}
                </ul>
              )}

              {s.note && <p className="legal-note">{s.note}</p>}
            </article>
          ))}

          <p className="legal-copy">
            {t('© 2026 MP-Logistiikka (Mediasata) · Kaikki oikeudet pidätetään.')}
          </p>
        </div>
      </section>
    </div>
  );
}
