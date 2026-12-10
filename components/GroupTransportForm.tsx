'use client';

import { useLocale } from '@/lib/locale-context';

import { useEffect, useRef, useState, type ReactNode } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import { BIKE_OPTIONS, type BikeType } from '@/lib/pricing';
import {
  FIELD_LIMITS,
  todayInFinland,
  validateRegistration,
  type FieldErrors,
  type Registration,
  type RegistrationField,
} from '@/lib/group-transport/validation';

type Prefill = { origin: string; destination: string; bikeType: BikeType };

export default function GroupTransportForm({
  prefill,
  children,
}: {
  prefill: Prefill;
  children?: ReactNode;
}) {
  const { locale, t } = useLocale();
  const { register, control, handleSubmit } = useForm<Registration>({
    defaultValues: {
      ...prefill,
      timeframeType: 'week',
      week: '',
      startDate: '',
      endDate: '',
      name: '',
      email: '',
      phone: '',
      notes: '',
    },
    shouldUnregister: true,
  });
  const bikeType = useWatch({ control, name: 'bikeType' });
  const timeframeType = useWatch({ control, name: 'timeframeType' });
  const [errors, setErrors] = useState<FieldErrors>({});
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

  const submit = async (input: Registration) => {
    if (sendingRef.current) return;
    const validated = validateRegistration(input, undefined, locale);
    if (validated.errors) {
      setErrors(validated.errors);
      const first = Object.keys(validated.errors)[0];
      formRef.current?.querySelector<HTMLElement>(`[name="${first}"]`)?.focus();
      return;
    }
    setErrors({});
    setServerError('');
    sendingRef.current = true;
    setBusy(true);
    try {
      const response = await fetch('/api/yhteiskuljetus', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...validated.data,
          website: trapRef.current?.value ?? '',
        }),
      });
      const body = await response.json();
      if (!response.ok || body.success !== true) {
        if (body.fields) setErrors(body.fields);
        setServerError(
          typeof body.error === 'string'
            ? t(body.error)
            : t('Ilmoituksen lähetys epäonnistui. Yritä uudelleen tai soita 050 354 7763.'),
        );
        return;
      }
      setSubmitted(true);
    } catch {
      setServerError(
        t(
          'Lähetyksen onnistumista ei voitu varmistaa. Soita 050 354 7763 ennen uudelleenlähetystä.',
        ),
      );
    } finally {
      sendingRef.current = false;
      setBusy(false);
    }
  };

  function error(field: RegistrationField) {
    return errors[field] ? (
      <p id={`group-${field}-error`} className="error-text" role="alert">
        {t(errors[field])}
      </p>
    ) : null;
  }
  function accessibility(field: RegistrationField) {
    return {
      'aria-invalid': Boolean(errors[field]),
      'aria-describedby': errors[field] ? `group-${field}-error` : undefined,
    };
  }

  const success = (
    <div className="group-transport-success" role="status" tabIndex={-1} ref={successRef}>
      <h2>{t('Ennakkoilmoitus vastaanotettu')}</h2>
      <p>
        {t(
          'Kiitos! Ennakkoilmoituksesi on lähetetty meille sähköpostitse. Otamme yhteyttä, kun reitille voidaan suunnitella sopiva yhteiskuljetus.',
        )}
      </p>
      <p>
        {t(
          'Tämä ei ole sitova kuljetustilaus. Toteutuminen, aikataulu ja hinta vahvistetaan erikseen.',
        )}
      </p>
      <p>
        {t('Jos kuljetuksella on kiire, soita')} <a href="tel:+358503547763">050 354 7763</a>.
      </p>
    </div>
  );

  return (
    <form
      className="group-transport-form"
      ref={formRef}
      onSubmit={(event) => void handleSubmit(submit)(event)}
      noValidate
      aria-label={t('Yhteiskuljetuksen ennakkoilmoitus')}
      aria-busy={busy}
    >
      <p className="group-transport-required">
        {t('Tähdellä (*) merkityt tiedot ovat pakollisia.')}
      </p>
      <div className="calc-grid group-transport-grid">
        <div className="calc-form group-transport-route">
          <fieldset disabled={busy || submitted} className="group-transport-fields">
            <div className="form-group">
              <label htmlFor="group-origin">{t('Lähtöpaikkakunta *')}</label>
              <input
                id="group-origin"
                type="text"
                placeholder={t('esim. Riihimäki')}
                maxLength={FIELD_LIMITS.town}
                required
                {...register('origin')}
                {...accessibility('origin')}
              />
              {error('origin')}
            </div>
            <div className="form-group">
              <label htmlFor="group-destination">{t('Määränpää *')}</label>
              <input
                id="group-destination"
                type="text"
                placeholder={t('esim. Oulu')}
                maxLength={FIELD_LIMITS.town}
                required
                {...register('destination')}
                {...accessibility('destination')}
              />
              {error('destination')}
            </div>
            <fieldset className="form-group group-transport-choice">
              <legend>{t('Pyörätyyppi *')}</legend>
              {BIKE_OPTIONS.map((option) => (
                <label
                  key={option.value}
                  className={`radio-opt${bikeType === option.value ? ' active' : ''}`}
                >
                  <input
                    type="radio"
                    value={option.value}
                    {...register('bikeType')}
                    {...accessibility('bikeType')}
                  />
                  <span>
                    {t(option.label)}
                    {option.description && (
                      <span className="bike-type-description">{t(option.description)}</span>
                    )}
                  </span>
                </label>
              ))}
              {error('bikeType')}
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
                  <label htmlFor="group-timeframe">
                    {t('Toivottu kuljetusviikko tai aikaväli *')}
                  </label>
                  <select id="group-timeframe" {...register('timeframeType')}>
                    <option value="week">{t('Kuljetusviikko')}</option>
                    <option value="interval">{t('Päivämääräväli')}</option>
                  </select>
                </div>
                {timeframeType === 'interval' ? (
                  <div className="group-transport-date-grid">
                    <div className="form-group">
                      <label htmlFor="group-startDate">{t('Alkaen *')}</label>
                      <input
                        id="group-startDate"
                        type="date"
                        min={todayInFinland()}
                        required
                        {...register('startDate')}
                        {...accessibility('startDate')}
                      />
                      {error('startDate')}
                    </div>
                    <div className="form-group">
                      <label htmlFor="group-endDate">{t('Viimeistään *')}</label>
                      <input
                        id="group-endDate"
                        type="date"
                        min={todayInFinland()}
                        required
                        {...register('endDate')}
                        {...accessibility('endDate')}
                      />
                      {error('endDate')}
                    </div>
                    <p className="group-transport-help">
                      {t('Aikaväli voi olla enintään 90 päivää.')}
                    </p>
                  </div>
                ) : (
                  <div className="form-group">
                    <label htmlFor="group-week">{t('Kuljetusviikko *')}</label>
                    <input
                      id="group-week"
                      type="week"
                      placeholder="2026-W45"
                      required
                      {...register('week')}
                      {...accessibility('week')}
                    />
                    <p className="group-transport-help">
                      {t(
                        'Esimerkiksi 2026-W45 tarkoittaa viikkoa 45 vuonna 2026. Valitse nykyinen tai tuleva viikko.',
                      )}
                    </p>
                    {error('week')}
                  </div>
                )}
                <div className="form-group">
                  <label htmlFor="group-name">{t('Nimi *')}</label>
                  <input
                    id="group-name"
                    type="text"
                    autoComplete="name"
                    maxLength={FIELD_LIMITS.name}
                    required
                    {...register('name')}
                    {...accessibility('name')}
                  />
                  {error('name')}
                </div>
                <div className="form-group">
                  <label htmlFor="group-email">{t('Sähköposti *')}</label>
                  <input
                    id="group-email"
                    type="email"
                    autoComplete="email"
                    maxLength={FIELD_LIMITS.email}
                    required
                    {...register('email')}
                    {...accessibility('email')}
                  />
                  {error('email')}
                </div>
                <div className="form-group">
                  <label htmlFor="group-phone">{t('Puhelin *')}</label>
                  <input
                    id="group-phone"
                    type="tel"
                    autoComplete="tel"
                    maxLength={FIELD_LIMITS.phone}
                    required
                    {...register('phone')}
                    {...accessibility('phone')}
                  />
                  {error('phone')}
                </div>
                <div className="form-group">
                  <label htmlFor="group-notes">{t('Lisätiedot (vapaaehtoinen)')}</label>
                  <textarea
                    id="group-notes"
                    rows={4}
                    maxLength={FIELD_LIMITS.notes}
                    placeholder={t(
                      'Esimerkiksi aikataulun joustovara tai pyörää koskevat lisätiedot.',
                    )}
                    {...register('notes')}
                    {...accessibility('notes')}
                  />
                  {error('notes')}
                </div>
              </fieldset>
              <p className="group-transport-help">
                {t(
                  'Yhteystietoja käytetään tämän kuljetusilmoituksen käsittelyyn. Tietoja ei julkaista sivustolla.',
                )}
              </p>
              <p className="group-transport-help">
                {t(
                  'Ennakkoilmoitus ei ole sitova tilaus. Toteutuminen, aikataulu ja hinta vahvistetaan erikseen.',
                )}
              </p>
              {serverError && (
                <p className="error-text" role="alert">
                  {serverError}
                </p>
              )}
              <button type="submit" className="btn-primary" disabled={busy}>
                {busy ? t('Lähetetään…') : t('Lähetä ennakkoilmoitus →')}
              </button>
            </>
          )}
        </div>
        {children}
      </div>
      <div className="group-transport-trap" aria-hidden="true">
        <label htmlFor="group-website">{t('Verkkosivu')}</label>
        <input
          ref={trapRef}
          id="group-website"
          name="website"
          type="text"
          tabIndex={-1}
          autoComplete="off"
        />
      </div>
    </form>
  );
}
