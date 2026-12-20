'use client';

import { localizedPath } from '@/lib/i18n';
import { YHTEISKULJETUS_ENABLED } from '@/lib/features';

import { useLocale } from '@/lib/locale-context';

import { useEffect, useRef, useState } from 'react';
import { calculatePrice, BikeType, PRICING, eur, eurShort, BIKE_OPTIONS } from '@/lib/pricing';
import { hasCity } from '@/lib/address';
import AddressAutocomplete from '@/components/AddressAutocomplete';
import FullPriceList from '@/components/FullPriceList';
import { townFromAddress } from '@/lib/group-transport/validation';

export default function Calculator() {
  const { locale, t } = useLocale();
  // AddressAutocomplete keeps these in sync with the full formatted address
  // (street, postal code, city) of the picked suggestion.
  const [origin, setOrigin] = useState('');
  const [destination, setDestination] = useState('');
  const [addressRevision, setAddressRevision] = useState(0);

  const [bikeType, setBikeType] = useState<BikeType>('standard');
  const [result, setResult] = useState<{
    km: number;
    duration: string;
    origin: string;
    destination: string;
    positioningToPickupKm: number;
    positioningFromDeliveryKm: number;
  } | null>(null);
  const price = result
    ? calculatePrice(result.km, bikeType, {
        toPickupKm: result.positioningToPickupKm,
        fromDeliveryKm: result.positioningFromDeliveryKm,
      })
    : null;
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const formatPrice = (value: number) => t('{0} €', eur(value, locale));
  const kokonaishinta = price ? price.total : 0;

  const requestRef = useRef(0);
  const controllerRef = useRef<AbortController | null>(null);

  // Typing and selecting both lead to a quote; no selection is required.
  useEffect(() => {
    const timer = setTimeout(() => {
      if (origin.trim() && destination.trim()) void handleCalculate();
    }, 800);
    return () => clearTimeout(timer);
    // Calculation uses the current field values; bike type only changes pricing.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [origin, destination, addressRevision]);

  function updateAddress(setter: (value: string) => void, value: string) {
    requestRef.current++;
    controllerRef.current?.abort();
    setLoading(false);
    setResult(null);
    setError(null);
    setter(value);
    setAddressRevision((revision) => revision + 1);
  }

  async function handleCalculate() {
    controllerRef.current?.abort();
    const requestId = ++requestRef.current;
    const controller = new AbortController();
    controllerRef.current = controller;
    const originValue = origin.trim();
    const destinationValue = destination.trim();
    if (!originValue || !destinationValue) {
      setError(t('Syötä sekä lähtöpaikka että määränpää.'));
      return;
    }
    if (originValue.toLowerCase() === destinationValue.toLowerCase()) {
      setError(t('Lähtöpaikka ja määränpää ovat samat.'));
      return;
    }
    // Hinta-arvioon riittää paikkakunta – tarkkaa osoitetta kysytään vasta
    // tilauslomakkeella. Tämä torjuu vain katuosoitteen ilman paikkakuntaa,
    // jonka Google geokoodaisi arvaamalla väärään kuntaan.
    if (!hasCity(originValue) || !hasCity(destinationValue)) {
      setError(t('Kerro myös paikkakunta – pelkkä kaupunki riittää (esim. Tampere).'));
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(
        `/api/distance?origin=${encodeURIComponent(originValue)}&destination=${encodeURIComponent(destinationValue)}`,
        { signal: AbortSignal.any([controller.signal, AbortSignal.timeout(30_000)]) },
      );
      const data = await res.json();
      if (requestId !== requestRef.current) return;
      if (!res.ok)
        throw new Error(typeof data.error === 'string' ? t(data.error) : t('Reittiä ei löytynyt.'));
      setResult({
        km: data.km,
        duration: locale === 'en' ? data.duration.replace(/(\d) t\b/, '$1 h') : data.duration,
        origin: data.origin,
        destination: data.destination,
        positioningToPickupKm: data.positioningToPickupKm ?? 0,
        positioningFromDeliveryKm: data.positioningFromDeliveryKm ?? 0,
      });
    } catch (error) {
      if (requestId !== requestRef.current || controller.signal.aborted) return;
      setResult(null);
      setError(
        error instanceof Error && error.name !== 'TimeoutError' && error.name !== 'TypeError'
          ? error.message
          : t('Reittipalvelu ei vastaa juuri nyt. Yritä uudelleen.'),
      );
    } finally {
      if (requestId === requestRef.current) setLoading(false);
    }
  }

  return (
    <section
      id="hinnasto"
      style={{
        background: 'transparent',
        paddingBottom: '2.5rem',
        paddingLeft: '1.5rem',
        paddingRight: '1.5rem',
        borderTop: '1px solid var(--border)',
      }}
    >
      <div className="calculator-layout" style={{ maxWidth: '1200px', margin: '0 auto' }}>
        <div className="calculator-heading">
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
            {t('Laske kuljetuksen hinta')}
          </h2>
          <p
            style={{
              color: 'var(--muted)',
              marginTop: '0.75rem',
              fontFamily: 'var(--font-barlow)',
              fontSize: '1rem',
            }}
          >
            {t(
              'Hinta määräytyy matkan pituuden, nouto-/jättöpaikan sijainnin ja pyörätyypin mukaan. Peruspyörän hinta alkaen {0} € (sis. ALV).',
              PRICING.BASE_FEE,
            )}
          </p>
        </div>

        <div className="calc-grid">
          {/* Vasen puoli */}
          <div className="calc-form">
            <AddressAutocomplete
              label={t('Lähtöpaikka')}
              value={origin}
              onChange={(value) => updateAddress(setOrigin, value)}
              onSubmit={() => void handleCalculate()}
              placeholder={t('esim. Riihimäki')}
            />
            <AddressAutocomplete
              label={t('Määränpää')}
              value={destination}
              onChange={(value) => updateAddress(setDestination, value)}
              onSubmit={() => void handleCalculate()}
              placeholder={t('esim. Helsinki')}
            />

            <div className="form-group">
              <label>{t('Pyörätyyppi')}</label>
              {BIKE_OPTIONS.map(({ value: val, label, description }) => {
                const adjustment = PRICING.TYPE_EXTRA[val];
                const price = `${adjustment < 0 ? '−' : '+'}${t('{0} €', eurShort(Math.abs(adjustment), locale))}`;
                return (
                  <label
                    key={val}
                    className={`radio-opt${bikeType === val ? ' active' : ''}`}
                    onClick={() => setBikeType(val)}
                  >
                    <input
                      type="radio"
                      name="bikeType"
                      value={val}
                      readOnly
                      checked={bikeType === val}
                    />
                    <span>
                      {t(label)}
                      {description && (
                        <span
                          className="bike-type-description"
                          style={{ fontSize: '0.78rem', color: 'var(--muted)', fontWeight: 400 }}
                        >
                          {t(description)}
                        </span>
                      )}
                    </span>
                    <span className="price-tag-small">{price}</span>
                  </label>
                );
              })}
            </div>

            <button onClick={handleCalculate} disabled={loading} className="btn-primary">
              {loading ? t('Lasketaan...') : t('Laske hinta')}
            </button>
          </div>

          {/* Oikea puoli – näyttää aina saman rakenteen */}
          <div className="calc-result" aria-live="polite" aria-busy={loading}>
            <div className="km-block">
              <span className="km-number">{result ? `${result.km} km` : '0 km'}</span>
              <span className="km-meta">
                {result
                  ? `${result.origin} → ${result.destination} · ${result.duration}`
                  : t('Syötä reitti laskeaksesi etäisyyden')}
              </span>
            </div>

            <div className="total-price">{formatPrice(kokonaishinta)}</div>
            <p className="total-label">{t('Arvioitu kokonaishinta (sis. ALV)')}</p>

            <div className="breakdown">
              {/* Yksi rivi = yksi luku. Portaiden erittely on tarkoituksella piilossa –
                  se on hinnastossa ja sopimusehdoissa, ei asiakkaan tarjousnäkymässä. */}
              <div className="breakdown-row">
                <span>{t('Perusmaksu (sis. {0} km)', PRICING.BASE_KM_INCLUDED)}</span>
                <span>{formatPrice(price?.baseFee ?? 0)}</span>
              </div>
              <div className="breakdown-row">
                <span>{t('Lisäkilometrit ({0} km)', price ? price.billableKm : 0)}</span>
                <span>{formatPrice(price?.kmFee ?? 0)}</span>
              </div>
              {/* Positiointi vain kun sitä laskutetaan – ei turhaa 0 €-riviä lähikeikoille. */}
              {price && price.positioning.fee > 0 && (
                <div className="breakdown-row">
                  <span>{t('Positiointi (noutoon ja jätöstä)')}</span>
                  <span>{formatPrice(price.positioning.fee)}</span>
                </div>
              )}
              <div className="breakdown-row">
                <span>{t('Pyörätyyppi')}</span>
                <span>
                  {(price?.typeExtra ?? 0) >= 0 ? '+' : '−'}
                  {formatPrice(Math.abs(price?.typeExtra ?? 0))}
                </span>
              </div>
              <div className="breakdown-row total-row">
                <span>{t('Yhteensä (sis. ALV)')}</span>
                <span>{formatPrice(kokonaishinta)}</span>
              </div>
            </div>

            {loading && (
              <div className="loading-overlay">
                <div className="spinner" />
                <span>{t('Haetaan reittiä...')}</span>
              </div>
            )}

            {error && !loading && (
              <p className="error-text" role="alert">
                {error}
                <br />
                <a href="tel:+358503547763">{t('Soita 050 354 7763')}</a>
                {YHTEISKULJETUS_ENABLED && (
                  <>
                    {' '}
                    {t('tai')}{' '}
                    <a href={localizedPath(locale, '/yhteiskuljetus')}>
                      {t('tee ennakkoilmoitus')}
                    </a>
                  </>
                )}
                .
              </p>
            )}

            <a
              href={
                result && price
                  ? localizedPath(
                      locale,
                      `/tilauslomake?origin=${encodeURIComponent(result.origin)}&destination=${encodeURIComponent(result.destination)}&bikeType=${bikeType}&price=${kokonaishinta.toFixed(2)}`,
                    )
                  : undefined
              }
              className={`btn-primary btn-order${!result ? ' btn-disabled' : ''}`}
              onClick={!result ? (e) => e.preventDefault() : undefined}
              aria-disabled={!result}
            >
              {t('Tilaa tämä kuljetus')}
            </a>
          </div>
        </div>
        <div className="calculator-actions">
          <FullPriceList
            leadLink={
              YHTEISKULJETUS_ENABLED && (
                <a
                  href={
                    result
                      ? localizedPath(
                          locale,
                          `/yhteiskuljetus?${new URLSearchParams({ origin: townFromAddress(result.origin), destination: townFromAddress(result.destination), bikeType }).toString()}`,
                        )
                      : localizedPath(locale, '/yhteiskuljetus')
                  }
                  className="group-transport-link"
                >
                  {t('Ei kiire? Ilmoita ennakkoon')}
                </a>
              )
            }
          />
        </div>
      </div>
    </section>
  );
}
