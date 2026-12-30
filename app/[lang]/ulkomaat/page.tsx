import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import UlkomaatForm from '@/components/UlkomaatForm';
import { resolveLocale, type LocaleParams } from '@/lib/i18n';
import { formatPriceEur, isUlkomaatVisible, ulkomaatConfig } from '@/lib/ulkomaat-config';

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
    'Pakkaamme moottoripyöräsi puukonttiin ja järjestämme rahdin Suomesta Eurooppaan. Lennä perille ja säästä ajopäivät. Pyydä tarjous.';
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
  const price =
    config.priceFromEur === null
      ? 'Hinta vahvistetaan'
      : `Alkaen ${formatPriceEur(config.priceFromEur)} / pyörä, yksi suunta (sis. alv)`;

  return (
    <section className="group-transport-page" aria-labelledby="ulkomaat-title">
      <div className="group-transport-inner">
        <header className="group-transport-header">
          <p className="group-transport-eyebrow">Ulkomaat</p>
          <h1 id="ulkomaat-title" className="group-transport-title">
            Moottoripyörä Suomesta Eurooppaan puukontissa
          </h1>
          <p className="group-transport-lead">
            Lennä perille ja säästä ajopäivät lomaan. Pakkaamme pyöräsi tukevaan puukonttiin ja
            järjestämme rahdin Suomesta määränpäähän.
          </p>
          <p className="group-transport-lead">
            <strong>{price}</strong>
          </p>
          <p className="group-transport-lead">
            <a href="#tarjous" className="btn-primary">
              Pyydä tarjous
            </a>
          </p>
        </header>

        <div className="calc-grid group-transport-header">
          <section className="calc-result group-transport-info" aria-labelledby="sopiiko-title">
            <h2 id="sopiiko-title">Sopiiko palvelu sinulle?</h2>
            <p>
              Tämä ei ole halvin tapa viedä pyörä Eurooppaan. Jos sinulla on aikaa, lautta ja oma
              ajo tulevat usein edullisemmaksi.
            </p>
            <p>Palvelu sopii sinulle, jos:</p>
            <ul>
              <li>arvostat aikaasi</li>
              <li>et halua ajaa siirtymiä</li>
              <li>lähetät arvokkaan pyörän</li>
            </ul>
          </section>
          <section className="calc-result group-transport-info" aria-labelledby="toimii-title">
            <h2 id="toimii-title">Näin se toimii</h2>
            <ol>
              <li>Lähetä pyörän malli, määränpää ja toivottu ajankohta.</li>
              <li>Saat kiinteän hinnan ja arvioidun toimitusajan.</li>
              <li>
                Vahvistat tilauksen {config.depositPercent} %:n ennakkomaksulla. Loppusumma
                maksetaan ennen lähtöä.
              </li>
              <li>Pakkaamme pyörän, ja se lähtee matkaan.</li>
            </ol>
          </section>
        </div>

        <div id="tarjous" className="group-transport-header">
          <p className="group-transport-eyebrow">Tarjouspyyntö</p>
          <h2 className="group-transport-title">Pyydä tarjous</h2>
        </div>
        <UlkomaatForm>
          <aside className="calc-result group-transport-info" aria-labelledby="hyva-tietaa-title">
            <h2 id="hyva-tietaa-title">Hyvä tietää</h2>
            <ul>
              <li>Kuljetamme vain Suomesta ulkomaille, emme ulkomailta Suomeen.</li>
              <li>Tällä hetkellä kuljetamme näihin maihin: {config.countries.join(', ')}.</li>
              <li>Tankki tyhjennetään ja akku kytketään irti ennen pakkausta.</li>
              <li>Yli {config.maxWeightKg} kg:n pyöristä pyydä ensin arvio.</li>
              <li>Nouto kotoa tai liikkeestä hinnoitellaan erikseen.</li>
            </ul>
          </aside>
        </UlkomaatForm>
      </div>
    </section>
  );
}
