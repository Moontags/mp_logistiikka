import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import UlkomaatForm from '@/components/UlkomaatForm';
import { resolveLocale, type LocaleParams } from '@/lib/i18n';
import { isUlkomaatVisible, ulkomaatConfig } from '@/lib/ulkomaat-config';

// Palvelusivu on vain suomeksi: /en/ulkomaat antaa aina 404:n.
// Tuotannossa sivu antaa 404:n, kunnes lib/ulkomaat-config.ts:ssä on published: true.
// Paikallisesti ja Vercelin preview-ympäristössä sivu näkyy, ja siinä on noindex.
function available(lang: string) {
  return resolveLocale(lang) === 'fi' && isUlkomaatVisible();
}

export async function generateMetadata({ params }: LocaleParams): Promise<Metadata> {
  if (!available((await params).lang)) notFound();
  const title = 'Moottoripyörän kuljetus Suomesta Eurooppaan | MP-Logistiikka';
  const description =
    'Pakkaamme moottoripyöräsi konttiin ja järjestämme rahdin Suomesta Eurooppaan. Lennä perille ja säästä ajopäivät. Pyydä tarjous.';
  return {
    title,
    description,
    alternates: { canonical: '/ulkomaat' },
    openGraph: { title, description, url: '/ulkomaat', locale: 'fi_FI', type: 'website' },
    robots: ulkomaatConfig.published
      ? { index: true, follow: true }
      : { index: false, follow: false },
  };
}

export default async function UlkomaatPage({ params }: LocaleParams) {
  if (!available((await params).lang)) notFound();
  const config = ulkomaatConfig;

  return (
    <section className="group-transport-page" aria-labelledby="ulkomaat-title">
      <div className="group-transport-inner">
        <header className="group-transport-header">
          <p className="group-transport-eyebrow">Ulkomaat</p>
          <h1 id="ulkomaat-title" className="group-transport-title">
            Moottoripyörä Suomesta Eurooppaan
          </h1>
          <p className="group-transport-lead">
            Lennä perille ja säästä ajopäivät lomaan. Pakkaamme pyöräsi tukevaan konttiin ja
            järjestämme rahdin Suomesta määränpäähän. Valmistamme kuljetuskontin itse.
          </p>
        </header>

        <div className="calc-grid group-transport-header ulkomaat-intro">
          {/* Ilman reunusta (ei calc-result-luokkaa); välit: .ulkomaat-intro globals.css:ssä. */}
          <section className="group-transport-info" aria-labelledby="sopiiko-title">
            <h2 id="sopiiko-title" style={{ marginBottom: '1rem' }}>
              Palvelu sopii sinulle, jos
            </h2>
            <ul>
              <li>haluat käyttää lomapäivät ajamiseen kohteessa etkä siirtymiin.</li>
              <li>haluat lentää perille ja aloittaa reissun levänneenä.</li>
              <li>haluat säästää pyörää ja renkaita tuhansilta siirtymäkilometreiltä.</li>
              <li>lähetät arvokkaan pyörän ja haluat sen matkaavan suojassa.</li>
              <li>haluat, että pakkaus ja rahti hoituvat puolestasi.</li>
            </ul>
          </section>
          <section className="group-transport-info" aria-labelledby="toimii-title">
            <h2 id="toimii-title" style={{ marginBottom: '1rem' }}>
              Näin se toimii
            </h2>
            <ol>
              <li>Lähetä pyörän malli, määränpää ja toivottu ajankohta.</li>
              <li>Saat kiinteän hinnan ja arvioidun toimitusajan.</li>
              <li>Vahvistat tilauksen {config.depositPercent} %:n ennakkomaksulla.</li>
              <li>Loppusumma maksetaan ennen lähtöä.</li>
              <li>Pakkaamme pyörän ja lähetämme sen sovitusti.</li>
            </ol>
          </section>
        </div>

        <div id="tarjous" className="group-transport-header">
          <p className="group-transport-eyebrow">Tarjouspyyntö</p>
          <h2 className="group-transport-title">Pyydä tarjous</h2>
        </div>
        <UlkomaatForm>
          <aside className="calc-result group-transport-info" aria-labelledby="hyva-tietaa-title">
            <h2 id="hyva-tietaa-title" style={{ marginBottom: '1rem' }}>
              Hyvä tietää
            </h2>
            <ul>
              <li>Kuljetamme vain Suomesta ulkomaille, emme ulkomailta Suomeen.</li>
              <li>Tällä hetkellä kuljetamme näihin maihin: {config.countries.join(', ')}.</li>
              <li>Tankki tyhjennetään ja akku kytketään irti ennen pakkausta.</li>
              <li>
                Yli {config.maxWeightKg} kg:n pyörien kuljetukset arvioimme tapauskohtaisesti.
              </li>
            </ul>
          </aside>
        </UlkomaatForm>
      </div>
    </section>
  );
}
