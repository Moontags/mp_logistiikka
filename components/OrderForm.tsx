'use client';

import { localizedPath } from '@/lib/i18n';

import { useLocale } from '@/lib/locale-context';

import { useState, useEffect, useRef } from 'react';
import FullPriceList from './FullPriceList';
import styles from './OrderForm.module.css';
import { useForm } from 'react-hook-form';
import { BikeType, PRICING, eurShort } from '@/lib/pricing';
import { hasCity } from '@/lib/address';
import { KUNTORAPORTTI_ENABLED } from '@/lib/features';
import { ORDER_LIMITS, todayInFinland, type OrderErrors } from '@/lib/order/validation';

interface FormData {
  name: string;
  email: string;
  phone: string;
  origin: string;
  destination: string;
  date: string;
  bikeType: BikeType;
  notes: string;
}

type KuntoraporttiStatus = 'included' | 'yes' | 'no';

interface Props {
  prefillOrigin?: string;
  prefillDestination?: string;
  prefillBikeType?: BikeType;
  prefillPrice?: number;
  /** 'order' = tullaan laskurin "Tilaa tämä kuljetus" -napista, 'quote' = headerin tarjouspyynnöstä. */
  mode?: 'quote' | 'order';
}

const kuntoraporttiLabels: Record<KuntoraporttiStatus, string> = {
  included: 'Kyllä (ilmainen, sisältyy kuljetukseen)',
  yes: `Kyllä (${eurShort(PRICING.KUNTORAPORTTI_FEE)} €)`,
  no: 'Ei',
};

export default function OrderForm({
  prefillOrigin,
  prefillDestination,
  prefillBikeType,
  prefillPrice,
  mode = 'quote',
}: Props) {
  const { locale, t } = useLocale();
  const isOrder = mode === 'order';
  const [submitted, setSubmitted] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const heavyBikeNotice = t(
    'Kuljetamme pyöriä noin 300 kg:n omapainoon asti. Erittäin raskaita malleja, kuten Honda Gold Wing, Harley-Davidsonin isot matkapyörät (esim. Electra Glide, Road Glide, Street Glide), BMW K 1600 GT/GTL, Indian Roadmaster ja Chieftain, Kawasaki Vulcan 1700 Voyager ja Triumph Rocket 3, ei voi tilata suoraan laskurin kautta. Kysythän niistä ensin meiltä, niin tarkistamme kuljetuksen mahdollisuuden.',
  );
  const bikeLabels: Record<BikeType, string> = {
    scooter: t('Mopo / Skootteri'),
    standard: t('Perus / Vakio'),
    large: t('Iso / Strike'),
  };
  const [serverError, setServerError] = useState('');
  const [showPriceList, setShowPriceList] = useState(false);
  const priceDialog = useRef<HTMLDialogElement>(null);
  // Ansakenttä roskapostia vastaan (piilotettu, ihminen ei täytä sitä).
  const trapRef = useRef<HTMLInputElement>(null);
  const [kuntoraportti, setKuntoraportti] = useState(false);

  useEffect(() => {
    if (!showPriceList) return;
    const dialog = priceDialog.current;
    dialog?.showModal();
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      dialog?.close();
      document.body.style.overflow = previousOverflow;
    };
  }, [showPriceList]);

  // Kuntoraportti sisältyy ilmaiseksi kun kuljetus ylittää PRICING.KUNTORAPORTTI_FREE_FROM.
  const krFree = prefillPrice !== undefined && prefillPrice >= PRICING.KUNTORAPORTTI_FREE_FROM;
  const krStatus: KuntoraporttiStatus = krFree ? 'included' : kuntoraportti ? 'yes' : 'no';

  // Tämä päivä Suomen ajassa (sama sääntö kuin palvelimella).
  const today = todayInFinland();

  const {
    register,
    handleSubmit,
    reset,
    setValue,
    setError,
    formState: { errors },
  } = useForm<FormData>({
    defaultValues: {
      bikeType: prefillBikeType || 'standard',
      origin: prefillOrigin || '',
      destination: prefillDestination || '',
    },
  });

  useEffect(() => {
    if (prefillOrigin) setValue('origin', prefillOrigin);
    if (prefillDestination) setValue('destination', prefillDestination);
    if (prefillBikeType) setValue('bikeType', prefillBikeType);
  }, [prefillOrigin, prefillDestination, prefillBikeType, setValue]);

  const onSubmit = async (data: FormData) => {
    setSubmitting(true);
    setServerError('');
    try {
      const res = await fetch('/api/order', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...data,
          estimatedPrice: prefillPrice ?? '',
          kuntoraportti: KUNTORAPORTTI_ENABLED ? kuntoraporttiLabels[krStatus] : undefined,
          mode,
          locale,
          website: trapRef.current?.value ?? '',
        }),
      });
      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        const fields: OrderErrors =
          body && typeof body.fields === 'object' && body.fields ? body.fields : {};
        // Kentät, joilla on oma virherivi lomakkeessa: virhe näytetään kentän vieressä.
        const shown = ['name', 'phone', 'email', 'date', 'origin', 'destination'] as const;
        let focused = false;
        for (const field of shown) {
          const message = fields[field];
          if (!message) continue;
          setError(field, { type: 'server', message }, { shouldFocus: !focused });
          focused = true;
        }
        // Muut kentät (pyörätyyppi, lisätiedot, hinta-arvio, tila) kootaan yleiseen virheeseen.
        const fieldLabels: Partial<Record<keyof OrderErrors, string>> = {
          bikeType: t('Pyörätyyppi'),
          notes: t('Lisätiedot'),
          estimatedPrice: t('Hinta-arvio'),
          mode: t('Lomake'),
          kuntoraportti: t('Kuntoraportti'),
        };
        const other = (Object.keys(fieldLabels) as (keyof OrderErrors)[])
          .filter((field) => fields[field])
          .map((field) => `${fieldLabels[field]}: ${fields[field]}`);
        if (typeof body.error === 'string') {
          setServerError([body.error, ...other].join(' '));
          return;
        }
        throw new Error(t('Lähetys epäonnistui'));
      }
      setSubmitted(true);
      reset();
    } catch {
      setServerError(t('Lähetys epäonnistui. Yritä uudelleen tai ota yhteyttä sähköpostitse.'));
    } finally {
      setSubmitting(false);
    }
  };

  const inputStyle = (hasError: boolean) => ({
    width: '100%',
    background: 'var(--surface2)',
    border: `1px solid ${hasError ? 'rgba(220,38,38,0.6)' : 'var(--border)'}`,
    borderRadius: '4px',
    padding: '0.5rem 0.75rem',
    color: 'var(--text)',
    fontFamily: 'var(--font-barlow)',
    fontSize: 'var(--order-input-size, 0.95rem)',
  });

  const labelStyle = {
    display: 'block' as const,
    fontFamily: 'var(--font-barlow)',
    fontWeight: 600,
    fontSize: '0.75rem',
    letterSpacing: '0.08em',
    textTransform: 'uppercase' as const,
    color: 'var(--muted)',
    marginBottom: '0.3rem',
  };

  const fieldStyle = { marginBottom: '0.75rem' };

  const errorStyle = {
    fontFamily: 'var(--font-barlow)',
    fontSize: '0.8rem',
    color: '#fca5a5',
    marginTop: '0.3rem',
  };

  if (submitted) {
    return (
      <section
        id="tilauslomake"
        style={{
          background: 'transparent',
          padding: '5rem 1.5rem',
          borderTop: '1px solid var(--border)',
        }}
      >
        <div style={{ maxWidth: '640px', margin: '0 auto', textAlign: 'center' }}>
          <div
            style={{
              background: 'rgba(34,197,94,0.1)',
              border: '1px solid rgba(34,197,94,0.3)',
              borderRadius: '8px',
              padding: '3rem 2rem',
            }}
          >
            <p style={{ fontSize: '3rem', margin: '0 0 1rem' }}>✓</p>
            <h3
              style={{
                fontFamily: 'var(--font-barlow-condensed)',
                fontWeight: 700,
                fontSize: '1.75rem',
                color: '#86efac',
                margin: '0 0 0.75rem',
              }}
            >
              {isOrder ? t('Tilaus vastaanotettu!') : t('Tarjouspyyntö vastaanotettu!')}
            </h3>
            <p
              style={{
                fontFamily: 'var(--font-barlow)',
                color: 'var(--muted)',
                margin: 0,
                lineHeight: 1.6,
              }}
            >
              {isOrder
                ? t('Kiitos tilauksestasi! Vahvistamme kuljetuksen sähköpostiisi pian.')
                : t('Kiitos tarjouspyynnöstäsi! Lähetämme tarjouksen sähköpostiisi pian.')}
            </p>
          </div>
        </div>
      </section>
    );
  }

  return (
    <section
      id="tilauslomake"
      style={{
        background: 'transparent',
        padding: '1.75rem 1.5rem',
        borderTop: '1px solid var(--border)',
      }}
    >
      <div style={{ maxWidth: '1200px', margin: '0 auto' }}>
        {/* Header */}
        <div style={{ marginBottom: '1.25rem' }}>
          <p
            style={{
              fontFamily: 'var(--font-barlow)',
              fontSize: '0.75rem',
              fontWeight: 600,
              letterSpacing: '0.15em',
              textTransform: 'uppercase',
              color: 'var(--orange)',
              marginBottom: '0.25rem',
            }}
          >
            {t('Kuljetustiedot')}
          </p>
          <h2
            style={{
              fontFamily: 'var(--font-barlow-condensed)',
              fontWeight: 800,
              fontSize: 'clamp(1.5rem, 3vw, 2.25rem)',
              textTransform: 'uppercase',
              letterSpacing: '-0.01em',
              margin: 0,
            }}
          >
            {isOrder ? t('Vahvista tilaus') : t('Pyydä tarjous')}
          </h2>
        </div>

        <form onSubmit={(event) => void handleSubmit(onSubmit)(event)} noValidate>
          <div
            className={styles.quoteGrid}
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))',
              gap: '1.5rem',
              alignItems: 'start',
              marginBottom: '1rem',
            }}
          >
            {/* Left – required fields */}
            <div
              className={`${styles.formCard} ${isOrder ? styles.orderCard : styles.leftColumn}`}
              style={{
                background: 'transparent',
              }}
            >
              {/* Name + Phone */}
              <div className="form-row-2">
                <div>
                  <label htmlFor="order-name" style={labelStyle}>
                    {t('Nimi *')}
                  </label>
                  <input
                    type="text"
                    id="order-name"
                    autoComplete="name"
                    aria-invalid={!!errors.name}
                    aria-describedby={errors.name ? 'order-name-error' : undefined}
                    maxLength={ORDER_LIMITS.name}
                    {...register('name', { required: t('Nimi on pakollinen') })}
                    placeholder={t('Etunimi Sukunimi')}
                    style={inputStyle(!!errors.name)}
                  />
                  {errors.name && (
                    <p id="order-name-error" role="alert" style={errorStyle}>
                      {errors.name.message}
                    </p>
                  )}
                </div>
                <div>
                  <label htmlFor="order-phone" style={labelStyle}>
                    {t('Puhelin *')}
                  </label>
                  <input
                    type="tel"
                    id="order-phone"
                    autoComplete="tel"
                    aria-invalid={!!errors.phone}
                    aria-describedby={errors.phone ? 'order-phone-error' : undefined}
                    maxLength={ORDER_LIMITS.phone}
                    {...register('phone', { required: t('Puhelinnumero on pakollinen') })}
                    placeholder="050 354 7763"
                    style={inputStyle(!!errors.phone)}
                  />
                  {errors.phone && (
                    <p id="order-phone-error" role="alert" style={errorStyle}>
                      {errors.phone.message}
                    </p>
                  )}
                </div>
              </div>

              {/* Email + Date */}
              <div className="form-row-2">
                <div>
                  <label htmlFor="order-email" style={labelStyle}>
                    {t('Sähköposti *')}
                  </label>
                  <input
                    type="email"
                    id="order-email"
                    autoComplete="email"
                    aria-invalid={!!errors.email}
                    aria-describedby={errors.email ? 'order-email-error' : undefined}
                    maxLength={ORDER_LIMITS.email}
                    {...register('email', {
                      required: t('Sähköposti on pakollinen'),
                      pattern: {
                        value: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
                        message: t('Tarkista sähköpostiosoite'),
                      },
                    })}
                    placeholder={t('sinä@esimerkki.fi')}
                    style={inputStyle(!!errors.email)}
                  />
                  {errors.email && (
                    <p id="order-email-error" role="alert" style={errorStyle}>
                      {errors.email.message}
                    </p>
                  )}
                </div>
                <div>
                  <label htmlFor="order-date" style={labelStyle}>
                    {t('Kuljetuspäivä *')}
                  </label>
                  <input
                    type="date"
                    id="order-date"
                    aria-invalid={!!errors.date}
                    aria-describedby={errors.date ? 'order-date-error' : undefined}
                    {...register('date', { required: t('Päivämäärä on pakollinen') })}
                    min={today}
                    style={{ ...inputStyle(!!errors.date), colorScheme: 'dark' }}
                  />
                  {errors.date && (
                    <p id="order-date-error" role="alert" style={errorStyle}>
                      {errors.date.message}
                    </p>
                  )}
                </div>
              </div>

              {/* Origin + Destination */}
              <div className="form-row-2">
                <div>
                  <label htmlFor="order-origin" style={labelStyle}>
                    {t('Lähtöosoite *')}
                  </label>
                  <input
                    type="text"
                    id="order-origin"
                    autoComplete="section-pickup street-address"
                    aria-invalid={!!errors.origin}
                    aria-describedby={errors.origin ? 'order-origin-error' : undefined}
                    maxLength={ORDER_LIMITS.origin}
                    {...register('origin', {
                      required: t('Lähtöosoite on pakollinen'),
                      validate: (v) =>
                        hasCity(v) || t('Lisää myös kaupunki (esim. Kadunnimi 5, Helsinki)'),
                    })}
                    placeholder={t('Kadunnimi 5, Kaupunki')}
                    style={inputStyle(!!errors.origin)}
                  />
                  {errors.origin && (
                    <p id="order-origin-error" role="alert" style={errorStyle}>
                      {errors.origin.message}
                    </p>
                  )}
                </div>
                <div>
                  <label htmlFor="order-destination" style={labelStyle}>
                    {t('Määränpää *')}
                  </label>
                  <input
                    type="text"
                    id="order-destination"
                    autoComplete="section-delivery street-address"
                    aria-invalid={!!errors.destination}
                    aria-describedby={errors.destination ? 'order-destination-error' : undefined}
                    maxLength={ORDER_LIMITS.destination}
                    {...register('destination', {
                      required: t('Määränpää on pakollinen'),
                      validate: (v) =>
                        hasCity(v) || t('Lisää myös kaupunki (esim. Kadunnimi 5, Helsinki)'),
                    })}
                    placeholder={t('Kadunnimi 5, Kaupunki')}
                    style={inputStyle(!!errors.destination)}
                  />
                  {errors.destination && (
                    <p id="order-destination-error" role="alert" style={errorStyle}>
                      {errors.destination.message}
                    </p>
                  )}
                </div>
              </div>

              {/* Bike type */}
              <div style={isOrder ? { marginBottom: '0.25rem' } : fieldStyle}>
                <label id="order-bike-type-label" style={labelStyle}>
                  {t('Pyörätyyppi *')}
                </label>
                <div
                  role="radiogroup"
                  aria-labelledby="order-bike-type-label"
                  style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}
                >
                  {(Object.entries(bikeLabels) as [BikeType, string][]).map(([val, label]) => (
                    <label
                      key={val}
                      style={{
                        flex: '1 1 auto',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '0.5rem',
                        padding: '0.4rem 0.625rem',
                        background: 'transparent',
                        border: '1px solid var(--border)',
                        borderRadius: '4px',
                        cursor: 'pointer',
                        fontSize: '0.875rem',
                      }}
                    >
                      <input
                        type="radio"
                        value={val}
                        {...register('bikeType', { required: true })}
                        style={{
                          accentColor: 'var(--orange)',
                          width: '14px',
                          height: '14px',
                          flexShrink: 0,
                        }}
                      />
                      <span
                        style={{
                          fontFamily: 'var(--font-barlow)',
                          color: 'var(--text)',
                          whiteSpace: 'nowrap',
                        }}
                      >
                        {label}
                      </span>
                    </label>
                  ))}
                </div>
                {isOrder && (
                  <p className={styles.transportNotice}>
                    <span>{heavyBikeNotice}</span>
                    <a href={localizedPath(locale, '/yhteystiedot')}>
                      {t('Ota yhteyttä ennen tilaamista →')}
                    </a>
                  </p>
                )}
              </div>

              {mode === 'quote' && (
                <p
                  style={{
                    margin: '0 0 1.25rem',
                    color: '#c4c1ba',
                    fontSize: '0.875rem',
                    lineHeight: 1.65,
                  }}
                >
                  {heavyBikeNotice}
                </p>
              )}

              {/* Kuntoraportti */}
              {KUNTORAPORTTI_ENABLED && (
                <div style={fieldStyle}>
                  <label style={labelStyle}>{t('Kuntoraportti')}</label>
                  {krFree ? (
                    <div
                      style={{
                        padding: '0.4rem 0.625rem',
                        background: 'transparent',
                        border: '1px solid rgba(34,197,94,0.3)',
                        borderRadius: '4px',
                        fontFamily: 'var(--font-barlow)',
                        fontSize: '0.875rem',
                        color: '#86efac',
                      }}
                    >
                      {t('Sisältyy kuljetukseen ✓')}
                    </div>
                  ) : (
                    <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
                      {(
                        [
                          [false, t('Ei')],
                          [true, t('Kyllä')],
                        ] as [boolean, string][]
                      ).map(([val, label]) => (
                        <label
                          key={label}
                          style={{
                            flex: '1 1 auto',
                            display: 'flex',
                            alignItems: 'center',
                            gap: '0.5rem',
                            padding: '0.4rem 0.625rem',
                            background: 'transparent',
                            border: '1px solid var(--border)',
                            borderRadius: '4px',
                            cursor: 'pointer',
                            fontSize: '0.875rem',
                          }}
                        >
                          <input
                            type="radio"
                            name="kuntoraportti"
                            checked={kuntoraportti === val}
                            onChange={() => setKuntoraportti(val)}
                            style={{
                              accentColor: 'var(--orange)',
                              width: '14px',
                              height: '14px',
                              flexShrink: 0,
                            }}
                          />
                          <span
                            style={{
                              fontFamily: 'var(--font-barlow)',
                              color: 'var(--text)',
                              whiteSpace: 'nowrap',
                            }}
                          >
                            {label}
                            {val && (
                              <span
                                style={{ color: 'var(--orange)', fontWeight: 600 }}
                              >{` +${eurShort(PRICING.KUNTORAPORTTI_FEE)} €`}</span>
                            )}
                          </span>
                        </label>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* Estimated price */}
              {prefillPrice !== undefined && prefillPrice > 0 && (
                <div
                  className={isOrder ? styles.priceSummary : undefined}
                  style={{ ...fieldStyle, marginBottom: 0 }}
                >
                  <label htmlFor="transport-price" style={labelStyle}>
                    {t('Kuljetuksen hinta')}
                  </label>
                  <input
                    id="transport-price"
                    className={isOrder ? styles.priceValue : undefined}
                    type="text"
                    readOnly
                    value={t('{0} €', prefillPrice.toFixed(2))}
                    style={{
                      ...inputStyle(false),
                      background: 'transparent',
                      color: 'var(--orange)',
                      fontWeight: 700,
                      fontFamily: 'var(--font-barlow-condensed)',
                      fontSize: isOrder ? '1.5rem' : '1.1rem',
                      cursor: 'default',
                    }}
                  />
                </div>
              )}
              {!isOrder && (
                <button
                  type="button"
                  className={`${styles.priceLink} ${styles.desktopPriceLink}`}
                  onClick={() => setShowPriceList(true)}
                >
                  {t('Näytä hinnasto')}
                </button>
              )}
            </div>

            {/* Right – steps + notes + submit */}
            <div
              className={isOrder ? styles.orderRight : styles.rightColumn}
              style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}
            >
              {/* Miten se toimii? */}
              <div
                style={{
                  background: 'transparent',
                  border: '1px solid var(--border)',
                  borderRadius: '8px',
                  padding: '1.25rem',
                }}
              >
                <h3
                  style={{
                    fontFamily: 'var(--font-barlow-condensed)',
                    fontWeight: 700,
                    fontSize: '1.1rem',
                    textTransform: 'uppercase',
                    margin: '0 0 0.875rem',
                  }}
                >
                  {t('Miten se toimii?')}
                </h3>
                {[
                  {
                    n: '1',
                    title: t('Täytä lomake'),
                    desc: t('Syötä yhteystietosi ja reitin tiedot.'),
                  },
                  {
                    n: '2',
                    title: t('Vahvistus'),
                    desc: t('Soitamme tai vahvistamme sähköpostitse.'),
                  },
                  {
                    n: '3',
                    title: t('Kuljetus'),
                    desc: t('Noudamme pyörän ja toimitamme sen turvallisesti.'),
                  },
                  {
                    n: '4',
                    title: t('Maksu'),
                    desc: t('Kortti, MobilePay tai lasku kuljetuksen jälkeen.'),
                  },
                ].map((step) => (
                  <div
                    key={step.n}
                    style={{
                      display: 'flex',
                      gap: '0.75rem',
                      marginBottom: '0.625rem',
                      alignItems: 'flex-start',
                    }}
                  >
                    <div
                      style={{
                        minWidth: '26px',
                        height: '26px',
                        background: 'var(--orange-dim)',
                        border: '1px solid rgba(232,93,26,0.3)',
                        borderRadius: '50%',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        fontFamily: 'var(--font-barlow-condensed)',
                        fontWeight: 700,
                        color: 'var(--orange)',
                        fontSize: '0.8rem',
                        flexShrink: 0,
                      }}
                    >
                      {step.n}
                    </div>
                    <div>
                      <p
                        style={{
                          fontFamily: 'var(--font-barlow)',
                          fontWeight: 600,
                          color: 'var(--text)',
                          margin: '0 0 0.1rem',
                          fontSize: '0.875rem',
                        }}
                      >
                        {step.title}
                      </p>
                      <p
                        style={{
                          fontFamily: 'var(--font-barlow)',
                          color: 'var(--muted)',
                          margin: 0,
                          fontSize: '0.8rem',
                          lineHeight: 1.4,
                        }}
                      >
                        {step.desc}
                      </p>
                    </div>
                  </div>
                ))}
              </div>

              {/* Notes + submit */}
              <div
                className={`${styles.formCard}${isOrder ? ` ${styles.orderNotes}` : ''}`}
                style={{
                  background: 'transparent',
                }}
              >
                <div style={fieldStyle}>
                  <label htmlFor="order-notes" style={labelStyle}>
                    {t('Lisätiedot')}
                  </label>
                  <textarea
                    id="order-notes"
                    maxLength={ORDER_LIMITS.notes}
                    {...register('notes')}
                    placeholder={t('Pyörän merkki/malli, erityisohjeet ja kellonaikatoiveet')}
                    rows={3}
                    style={{ ...inputStyle(false), resize: 'vertical', minHeight: '68px' }}
                  />
                </div>

                {serverError && (
                  <p
                    style={{
                      background: 'rgba(220,38,38,0.1)',
                      border: '1px solid rgba(220,38,38,0.3)',
                      borderRadius: '4px',
                      padding: '0.5rem 0.875rem',
                      color: '#fca5a5',
                      fontFamily: 'var(--font-barlow)',
                      fontSize: '0.875rem',
                      marginBottom: '0.75rem',
                    }}
                  >
                    {serverError}
                  </p>
                )}

                <button
                  type="submit"
                  className={isOrder ? styles.orderSubmit : undefined}
                  disabled={submitting}
                  style={{
                    width: '100%',
                    background: 'var(--orange)',
                    color: '#fff',
                    border: 'none',
                    borderRadius: '4px',
                    padding: '0.75rem 1.5rem',
                    fontFamily: 'var(--font-barlow-condensed)',
                    fontWeight: 700,
                    fontSize: '1.1rem',
                    letterSpacing: '0.06em',
                    textTransform: 'uppercase',
                    cursor: submitting ? 'wait' : 'pointer',
                    opacity: submitting ? 0.7 : 1,
                    transition: 'background 0.2s',
                    minHeight: '44px',
                  }}
                  onMouseOver={(e) => {
                    if (!submitting)
                      (e.currentTarget as HTMLButtonElement).style.background =
                        'var(--orange-light)';
                  }}
                  onMouseOut={(e) => {
                    (e.currentTarget as HTMLButtonElement).style.background = 'var(--orange)';
                  }}
                >
                  {submitting
                    ? t('Lähetetään...')
                    : isOrder
                      ? t('Lähetä tilaus')
                      : t('Lähetä tarjous')}
                </button>
                {!isOrder && (
                  <button
                    type="button"
                    className={`${styles.priceLink} ${styles.mobilePriceLink}`}
                    onClick={() => setShowPriceList(true)}
                  >
                    {t('Näytä hinnasto')}
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* Full-width below grid – contact */}
          {showPriceList && (
            <dialog
              ref={priceDialog}
              className={styles.priceDialog}
              aria-labelledby="price-dialog-title"
              onClose={() => setShowPriceList(false)}
              onClick={(event) => {
                if (event.target === event.currentTarget) setShowPriceList(false);
              }}
            >
              <div className={styles.priceDialogBody}>
                <div className={styles.priceDialogHeader}>
                  <h2 id="price-dialog-title">{t('Hinnasto')}</h2>
                  <button type="button" autoFocus onClick={() => setShowPriceList(false)}>
                    {t('Sulje ✕')}
                  </button>
                </div>
                <FullPriceList leadLink={null} initiallyOpen />
              </div>
            </dialog>
          )}
          <div
            style={{
              background: 'transparent',
              border: '1px solid rgba(232,93,26,0.25)',
              borderRadius: '8px',
              padding: '1rem 1.5rem',
              display: 'flex',
              alignItems: 'center',
              gap: '2rem',
              flexWrap: 'wrap',
            }}
          >
            <p
              style={{
                fontFamily: 'var(--font-barlow)',
                fontWeight: 600,
                color: 'var(--text)',
                margin: 0,
                fontSize: '0.875rem',
              }}
            >
              {t('Epäselvää? Soita suoraan.')}
            </p>
            <a
              href="tel:+358503547763"
              style={{
                fontFamily: 'var(--font-barlow-condensed)',
                fontWeight: 800,
                fontSize: '1.35rem',
                color: 'var(--orange)',
                textDecoration: 'none',
              }}
            >
              050 354 7763
            </a>
            <a
              href="mailto:info@mp-logistiikka.fi"
              style={{
                fontFamily: 'var(--font-barlow)',
                fontWeight: 500,
                fontSize: '0.95rem',
                color: 'var(--muted)',
                textDecoration: 'none',
              }}
            >
              info@mp-logistiikka.fi
            </a>
            <p
              style={{
                fontFamily: 'var(--font-barlow)',
                color: 'var(--muted)',
                margin: 0,
                fontSize: '0.8rem',
              }}
            >
              {t('Ma–La klo 8–18')}
            </p>
          </div>
          <div className="group-transport-trap" aria-hidden="true">
            <label htmlFor="order-website">{t('Verkkosivu')}</label>
            <input
              ref={trapRef}
              id="order-website"
              name="website"
              type="text"
              tabIndex={-1}
              autoComplete="off"
            />
          </div>
        </form>
      </div>
    </section>
  );
}
