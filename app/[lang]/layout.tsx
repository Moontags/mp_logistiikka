import { createTranslator, resolveLocale, type LocaleParams } from '@/lib/i18n';
import { LocaleProvider } from '@/lib/locale-context';
import type { Metadata } from 'next';
import { Barlow_Condensed, Barlow } from 'next/font/google';
import Script from 'next/script';
import Nav from '@/components/Nav';
import Footer from '@/components/Footer';
import '../globals.css';

const barlowCondensed = Barlow_Condensed({
  weight: ['400', '600', '700', '800'],
  subsets: ['latin'],
  variable: '--font-barlow-condensed',
  display: 'swap',
  preload: false,
});

const barlow = Barlow({
  weight: ['400', '500', '600'],
  subsets: ['latin'],
  variable: '--font-barlow',
  display: 'swap',
  preload: false,
});

export async function generateMetadata({ params }: LocaleParams): Promise<Metadata> {
  const locale = resolveLocale((await params).lang);
  const t = createTranslator(locale);
  return {
    title: t('Moottoripyöräkuljetukset ja -siirrot koko Suomeen | MP-Logistiikka'),
    description: t(
      'Turvallinen ja vakuutettu moottoripyörän kuljetus ovelta ovelle. Pyydä tarjous tai laske hinta siirrolle heti. Palvelemme alueilla Helsinki, Vantaa, Espoo, Tampere, Hämeenlinna, Lahti ja koko Suomessa.',
    ),
    keywords: t(
      'moottoripyöräkuljetus, moottoripyörän siirto hinta, mp kuljetus, mp noutopalvelu, ajoneuvokuljetus, Riihimäki, Helsinki, Vantaa, Espoo, Tampere, Hämeenlinna, Lahti, Mikkeli, moottoripyörän hinauskuljetus',
    ),
    authors: [{ name: 'MP-Logistiikka' }],
    metadataBase: new URL('https://www.mp-logistiikka.fi'),
    openGraph: {
      title: t('MP-Logistiikka – Turvalliset moottoripyöräsiirrot ympäri Suomen'),
      description: t(
        'Vakuutettu ja luotettava moottoripyöräkuljetus. Katso hinta ja tilaa siirto!',
      ),
      siteName: 'MP-Logistiikka',
      images: [{ url: '/og-image.jpg', width: 1200, height: 630 }],
      locale: locale === 'en' ? 'en_GB' : 'fi_FI',
      type: 'website',
    },
    robots: { index: true, follow: true },
  };
}

export function generateStaticParams() {
  return [{ lang: 'fi' }, { lang: 'en' }];
}

export const dynamicParams = false;

export default async function RootLayout({
  children,
  params,
}: Readonly<{
  children: React.ReactNode;
}> &
  LocaleParams) {
  const locale = resolveLocale((await params).lang);
  return (
    <html lang={locale} className={`${barlowCondensed.variable} ${barlow.variable}`}>
      <body className="page-body">
        <LocaleProvider locale={locale}>
          <Nav />
          <div className="page-wrapper">
            <main className="page-main">{children}</main>
            <Footer locale={locale} />
          </div>
          <Script
            src={`https://maps.googleapis.com/maps/api/js?key=${process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY}&libraries=places&language=${locale}&region=FI&loading=async`}
            strategy="afterInteractive"
          />
        </LocaleProvider>
      </body>
    </html>
  );
}
