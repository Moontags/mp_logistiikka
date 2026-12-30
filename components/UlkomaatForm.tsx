'use client';

import Link from 'next/link';
import { Fragment, useEffect, useRef, useState, type ReactNode } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import { formatPriceEur, ulkomaatConfig } from '@/lib/ulkomaat-config';
import {
  MAX_BIKES,
  RECIPIENT_TYPES,
  TIMING_TYPES,
  ULKOMAAT_LIMITS,
  isOverWeight,
  parseBikeCount,
  validateUlkomaat,
  type UlkomaatErrors,
  type UlkomaatInput,
} from '@/lib/ulkomaat/validation';

const config = ulkomaatConfig;

/** Ulkomaankuljetuksen tarjouslomake. Ulkoasu ja suojaukset kuten yhteiskuljetuksen lomakkeessa. */
export default function UlkomaatForm({ children }: { children?: ReactNode }) {
  const { register, control, handleSubmit } = useForm<UlkomaatInput>({
    defaultValues: {
      name: '',
      email: '',
      phone: '',
      bikes: Array.from({ length: MAX_BIKES }, () => ({ bike: '', year: '', weight: '' })),
      country: config.countries.length === 1 ? config.countries[0] : '',
      city: '',
      timing: '',
      timingType: '',
      recipient: '',
      bikeCount: '1',
      notes: '',
      budgetOk: false,
    },
  });
  // Näytettävien pyörälohkojen määrä seuraa valintaa "Pyörien määrä".
  const bikeCount = parseBikeCount(useWatch({ control, name: 'bikeCount' })) ?? 1;
  const bikes = useWatch({ control, name: 'bikes' });
  const timingType = useWatch({ control, name: 'timingType' });
  const recipient = useWatch({ control, name: 'recipient' });
  const [errors, setErrors] = useState<UlkomaatErrors>({});
  const [serverError, setServerError] = useState('');
  const [busy, setBusy] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const sendingRef = useRef(false);
  const formRef = useRef<HTMLFormElement>(null);
  const trapRef = useRef<HTMLInputElement>(null);
  const successRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (submitted) successRef.current?.focus();
  }, [submitted]);

  // Kohdistus ensimmäiseen virheelliseen kenttään sivun järjestyksessä.
  const focusFirst = (fields: UlkomaatErrors) => {
    const elements = Array.from(formRef.current?.elements ?? []) as HTMLElement[];
    elements
      .find((element) => {
        const name = element.getAttribute('name');
        return name !== null && name in fields;
      })
      ?.focus();
  };

  const submit = async (input: UlkomaatInput) => {
    if (sendingRef.current) return;
    const validated = validateUlkomaat(input);
    if (validated.errors) {
      setErrors(validated.errors);
      focusFirst(validated.errors);
      return;
    }
    setErrors({});
    setServerError('');
    sendingRef.current = true;
    setBusy(true);
    try {
      const response = await fetch('/api/ulkomaat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...input, website: trapRef.current?.value ?? '' }),
      });
      const body = await response.json().catch(() => ({}));
      if (!response.ok || body.success !== true) {
        if (body.fields) {
          setErrors(body.fields);
          focusFirst(body.fields);
        }
        setServerError(
          typeof body.error === 'string'
            ? body.error
            : 'Tarjouspyynnön lähetys epäonnistui. Yritä uudelleen tai soita 050 354 7763.',
        );
        return;
      }
      setSubmitted(true);
    } catch {
      setServerError(
        'Lähetyksen onnistumista ei voitu varmistaa. Soita 050 354 7763 ennen uudelleenlähetystä.',
      );
    } finally {
      sendingRef.current = false;
      setBusy(false);
    }
  };

  // Kentän nimi (esim. bikes.0.bike) -> HTML-tunniste (ulkomaat-bikes-0-bike).
  const idFor = (field: string) => `ulkomaat-${field.replace(/\./g, '-')}`;
  function error(field: string) {
    return errors[field] ? (
      <p id={`${idFor(field)}-error`} className="error-text" role="alert">
        {errors[field]}
      </p>
    ) : null;
  }
  function a11y(field: string, extra?: string) {
    const ids = [errors[field] ? `${idFor(field)}-error` : '', extra ?? ''].filter(Boolean);
    return {
      'aria-invalid': Boolean(errors[field]),
      'aria-describedby': ids.length ? ids.join(' ') : undefined,
    };
  }

  const price = config.priceFromEur === null ? 'vahvistetaan' : formatPriceEur(config.priceFromEur);

  const success = (
    <div className="group-transport-success" role="status" tabIndex={-1} ref={successRef}>
      <h2>Tarjouspyyntö vastaanotettu</h2>
      <p>
        Kiitos! Lähetimme vahvistuksen sähköpostiisi. Saat meiltä kiinteän hinnan ja arvioidun
        toimitusajan.
      </p>
      <p>Tarjouspyyntö ei ole vielä tilaus.</p>
      <p>
        Kysyttävää? Soita <a href="tel:+358503547763">050 354 7763</a>.
      </p>
    </div>
  );

  return (
    <form
      className="group-transport-form"
      ref={formRef}
      onSubmit={(event) => void handleSubmit(submit)(event)}
      noValidate
      aria-label="Ulkomaankuljetuksen tarjouspyyntö"
      aria-busy={busy}
    >
      <p className="group-transport-required">Tähdellä (*) merkityt tiedot ovat pakollisia.</p>
      <div className="calc-grid group-transport-grid">
        <div className="calc-form group-transport-route">
          <fieldset disabled={busy || submitted} className="group-transport-fields">
            <div className="form-group">
              <label htmlFor="ulkomaat-bikeCount">Pyörien määrä *</label>
              <select
                id="ulkomaat-bikeCount"
                required
                {...register('bikeCount')}
                {...a11y('bikeCount')}
              >
                {Array.from({ length: MAX_BIKES }, (_, index) => (
                  <option key={index + 1} value={String(index + 1)}>
                    {index + 1}
                  </option>
                ))}
              </select>
              {error('bikeCount')}
            </div>
            {Array.from({ length: bikeCount }, (_, index) => {
              const bikeField = `bikes.${index}.bike` as const;
              const yearField = `bikes.${index}.year` as const;
              const weightField = `bikes.${index}.weight` as const;
              const overWeight = isOverWeight(bikes?.[index]?.weight);
              const noteId = `${idFor(weightField)}-note`;
              const fields = (
                <>
                  <div className="form-group">
                    <label htmlFor={idFor(bikeField)}>Pyörän merkki ja malli *</label>
                    <input
                      id={idFor(bikeField)}
                      type="text"
                      placeholder="esim. BMW R 1250 GS"
                      maxLength={ULKOMAAT_LIMITS.bike}
                      required
                      {...register(bikeField)}
                      {...a11y(bikeField)}
                    />
                    {error(bikeField)}
                  </div>
                  <div className="group-transport-date-grid">
                    <div className="form-group">
                      <label htmlFor={idFor(yearField)}>Vuosimalli</label>
                      <input
                        id={idFor(yearField)}
                        type="text"
                        inputMode="numeric"
                        pattern="[0-9]*"
                        placeholder="esim. 2021"
                        maxLength={ULKOMAAT_LIMITS.year}
                        {...register(yearField)}
                        {...a11y(yearField)}
                      />
                      {error(yearField)}
                    </div>
                    <div className="form-group">
                      <label htmlFor={idFor(weightField)}>Paino (kg)</label>
                      <input
                        id={idFor(weightField)}
                        type="text"
                        inputMode="numeric"
                        pattern="[0-9]*"
                        placeholder="esim. 250"
                        maxLength={ULKOMAAT_LIMITS.weight}
                        {...register(weightField)}
                        {...a11y(weightField, overWeight ? noteId : undefined)}
                      />
                      {error(weightField)}
                    </div>
                    {overWeight && (
                      <p id={noteId} className="group-transport-help" role="status">
                        Tarkistamme ensin, voimmeko kuljettaa pyörän.
                      </p>
                    )}
                  </div>
                </>
              );
              // Yksi pyörä: kentät suoraan. Useampi: jokainen omana ryhmänään otsikolla.
              return bikeCount > 1 ? (
                <fieldset key={index} className="group-transport-fields">
                  <legend className="group-transport-eyebrow">Pyörä {index + 1}</legend>
                  {fields}
                </fieldset>
              ) : (
                <Fragment key={index}>{fields}</Fragment>
              );
            })}
            <div className="form-group">
              <label htmlFor="ulkomaat-country">Määrämaa *</label>
              <select id="ulkomaat-country" required {...register('country')} {...a11y('country')}>
                {config.countries.length > 1 && <option value="">Valitse maa</option>}
                {config.countries.map((country) => (
                  <option key={country} value={country}>
                    {country}
                  </option>
                ))}
              </select>
              {error('country')}
            </div>
            <div className="form-group">
              <label htmlFor="ulkomaat-city">Kaupunki tai postinumero *</label>
              <input
                id="ulkomaat-city"
                type="text"
                placeholder="esim. München"
                maxLength={ULKOMAAT_LIMITS.city}
                required
                {...register('city')}
                {...a11y('city')}
              />
              {error('city')}
            </div>
            <fieldset className="form-group group-transport-choice" {...a11y('recipient')}>
              <legend>Vastaanottaja *</legend>
              {Object.entries(RECIPIENT_TYPES).map(([value, label]) => (
                <label key={value} className={`radio-opt${recipient === value ? ' active' : ''}`}>
                  <input type="radio" value={value} {...register('recipient')} />
                  <span>{label}</span>
                </label>
              ))}
              {error('recipient')}
            </fieldset>
          </fieldset>
        </div>
        <div className="calc-form group-transport-contact">
          {submitted ? (
            success
          ) : (
            <>
              <fieldset disabled={busy} className="group-transport-fields">
                <div className="form-group">
                  <label htmlFor="ulkomaat-timing">Toivottu ajankohta *</label>
                  <input
                    id="ulkomaat-timing"
                    type="text"
                    placeholder="esim. toukokuun alku 2027"
                    maxLength={ULKOMAAT_LIMITS.timing}
                    required
                    {...register('timing')}
                    {...a11y('timing')}
                  />
                  {error('timing')}
                </div>
                <fieldset className="form-group group-transport-choice" {...a11y('timingType')}>
                  <legend>Ajankohta tarkoittaa *</legend>
                  {Object.entries(TIMING_TYPES).map(([value, label]) => (
                    <label
                      key={value}
                      className={`radio-opt${timingType === value ? ' active' : ''}`}
                    >
                      <input type="radio" value={value} {...register('timingType')} />
                      <span>{label}</span>
                    </label>
                  ))}
                  {error('timingType')}
                </fieldset>
                <div className="form-group">
                  <label htmlFor="ulkomaat-name">Nimi *</label>
                  <input
                    id="ulkomaat-name"
                    type="text"
                    autoComplete="name"
                    maxLength={ULKOMAAT_LIMITS.name}
                    required
                    {...register('name')}
                    {...a11y('name')}
                  />
                  {error('name')}
                </div>
                <div className="form-group">
                  <label htmlFor="ulkomaat-email">Sähköposti *</label>
                  <input
                    id="ulkomaat-email"
                    type="email"
                    autoComplete="email"
                    maxLength={ULKOMAAT_LIMITS.email}
                    required
                    {...register('email')}
                    {...a11y('email')}
                  />
                  {error('email')}
                </div>
                <div className="form-group">
                  <label htmlFor="ulkomaat-phone">Puhelin *</label>
                  <input
                    id="ulkomaat-phone"
                    type="tel"
                    autoComplete="tel"
                    maxLength={ULKOMAAT_LIMITS.phone}
                    required
                    {...register('phone')}
                    {...a11y('phone')}
                  />
                  {error('phone')}
                </div>
                <div className="form-group">
                  <label htmlFor="ulkomaat-notes">Lisätiedot</label>
                  <textarea
                    id="ulkomaat-notes"
                    rows={4}
                    maxLength={ULKOMAAT_LIMITS.notes}
                    placeholder="Esimerkiksi aikataulun joustovara tai pyörää koskevat lisätiedot."
                    {...register('notes')}
                    {...a11y('notes')}
                  />
                  {error('notes')}
                </div>
                {/* Ei form-group-kääreessä: muuten teksti perisi kenttäotsikon versaalityylin. */}
                <label htmlFor="ulkomaat-budgetOk" className="radio-opt">
                  <input
                    id="ulkomaat-budgetOk"
                    type="checkbox"
                    required
                    {...register('budgetOk')}
                    {...a11y('budgetOk')}
                  />
                  <span>Hinta alkaen {price} suuntaansa sopii budjettiini *</span>
                </label>
                {error('budgetOk')}
              </fieldset>
              <p className="group-transport-help">
                Yhteystietoja käytetään tämän tarjouspyynnön käsittelyyn. Tietoja ei julkaista
                sivustolla.
                {/* Julkaisun este: tietosuojaseloste puuttuu (lib/ulkomaat-config.ts privacyPolicyPath). */}
                {config.privacyPolicyPath && (
                  <>
                    {' '}
                    <Link href={config.privacyPolicyPath} className="group-transport-link">
                      Tietosuojaseloste
                    </Link>
                  </>
                )}
              </p>
              <p className="group-transport-help">
                Tarjouspyyntö ei ole vielä tilaus. Tilaus vahvistetaan {config.depositPercent} %:n
                ennakkomaksulla.
              </p>
              {serverError && (
                <p className="error-text" role="alert">
                  {serverError}
                </p>
              )}
              <button type="submit" className="btn-primary" disabled={busy}>
                {busy ? 'Lähetetään…' : 'Lähetä tarjouspyyntö →'}
              </button>
            </>
          )}
        </div>
        {children}
      </div>
      <div className="group-transport-trap" aria-hidden="true">
        <label htmlFor="ulkomaat-website">Verkkosivu</label>
        <input
          ref={trapRef}
          id="ulkomaat-website"
          name="website"
          type="text"
          tabIndex={-1}
          autoComplete="off"
        />
      </div>
    </form>
  );
}
