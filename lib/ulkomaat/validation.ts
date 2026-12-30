import { ulkomaatConfig, type UlkomaatConfig } from '../ulkomaat-config';

/** Kenttien enimmäispituudet. Samat rajat lomakkeessa (maxLength) ja palvelimella. */
export const ULKOMAAT_LIMITS = {
  name: 100,
  email: 254,
  phone: 30,
  bike: 120,
  year: 4,
  weight: 4,
  country: 60,
  city: 100,
  timing: 100,
  notes: 2000,
} as const;

export const MAX_BIKES = 4;

export const TIMING_TYPES = {
  departure: 'Lähtö Suomesta',
  arrival: 'Perillä viimeistään',
} as const;

export const RECIPIENT_TYPES = {
  company: 'Yritys',
  private: 'Yksityishenkilö',
} as const;

/** Yhden pyörän kentät sellaisina kuin selain ne lähettää. */
export type BikeInput = { bike: string; year: string; weight: string };

/** Lomakkeen kentät sellaisina kuin selain ne lähettää. */
export type UlkomaatInput = {
  name: string;
  email: string;
  phone: string;
  bikeCount: string;
  /** Pyörät järjestyksessä. Vain bikeCount ensimmäistä käsitellään. */
  bikes: BikeInput[];
  country: string;
  city: string;
  timing: string;
  timingType: string;
  recipient: string;
  notes: string;
  budgetOk: boolean;
};

/**
 * Virheet kentän nimen mukaan. Pyöräkohtaiset kentät ovat muotoa `bikes.0.bike`,
 * `bikes.1.weight` jne. (sama kuin lomakkeen kentän name-attribuutti).
 */
export type UlkomaatErrors = Record<string, string>;

/** Tarkistettu pyörä. */
export type Bike = { bike: string; year: number | null; weightKg: number | null };

/** Tarkistettu tarjouspyyntö. */
export type UlkomaatRequest = {
  name: string;
  email: string;
  phone: string;
  bikes: Bike[];
  country: string;
  city: string;
  timing: string;
  timingType: keyof typeof TIMING_TYPES;
  recipient: keyof typeof RECIPIENT_TYPES;
  notes: string;
  budgetOk: true;
};

const singleLineControls = /[\u0000-\u001f\u007f]/;
const multiLineControls = /[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/;
const emailPattern = /^[^\s@<>(),:;\\"]+@[a-z0-9](?:[a-z0-9.-]*[a-z0-9])?\.[a-z]{2,63}$/i;
const cityPattern = /^[\p{L}\p{M}\d][\p{L}\p{M}\d .’'()-]*$/u;

/** Yli painorajan menevä pyörä: näytetään huomautus, lähetystä ei estetä. */
export function isOverWeight(weight: unknown, config: UlkomaatConfig = ulkomaatConfig) {
  const kg = typeof weight === 'number' ? weight : Number(String(weight ?? '').trim());
  return Number.isFinite(kg) && kg > config.maxWeightKg;
}

/** Pyörien määrä 1–4 merkkijonosta, muuten null. */
export function parseBikeCount(value: unknown): number | null {
  const text = typeof value === 'string' ? value.trim() : '';
  const count = /^\d$/.test(text) ? Number(text) : NaN;
  return count >= 1 && count <= MAX_BIKES ? count : null;
}

export function validateUlkomaat(
  input: unknown,
  now = new Date(),
  config: UlkomaatConfig = ulkomaatConfig,
): { data: UlkomaatRequest; errors?: never } | { data?: never; errors: UlkomaatErrors } {
  const raw =
    input && typeof input === 'object' && !Array.isArray(input)
      ? (input as Record<string, unknown>)
      : {};
  const errors: UlkomaatErrors = {};

  const read = (
    source: Record<string, unknown>,
    key: string,
    errorKey: string,
    max: number,
    required: boolean,
    multiline = false,
  ) => {
    const value = source[key];
    if (value === undefined && !required) return '';
    if (typeof value !== 'string') {
      errors[errorKey] = value === undefined ? 'Täytä tämä kenttä.' : 'Tarkista kentän arvo.';
      return '';
    }
    const cleaned = value.trim().normalize('NFC');
    if (value.length > max) errors[errorKey] = `Kirjoita enintään ${max} merkkiä.`;
    else if ((multiline ? multiLineControls : singleLineControls).test(value))
      errors[errorKey] = 'Kentässä on kiellettyjä merkkejä.';
    else if (required && !cleaned) errors[errorKey] = 'Täytä tämä kenttä.';
    return cleaned;
  };
  const field = (key: string, max: number, required: boolean, multiline = false) =>
    read(raw, key, key, max, required, multiline);

  const name = field('name', ULKOMAAT_LIMITS.name, true);
  if (!errors.name && name.length < 2) errors.name = 'Kirjoita nimesi.';

  const email = field('email', ULKOMAAT_LIMITS.email, true).toLowerCase();
  if (!errors.email && !emailPattern.test(email)) errors.email = 'Tarkista sähköpostiosoite.';

  const phone = field('phone', ULKOMAAT_LIMITS.phone, true);
  const phoneDigits = phone.replace(/\D/g, '').length;
  if (!errors.phone && (!/^\+?[\d ()-]+$/.test(phone) || phoneDigits < 6 || phoneDigits > 15))
    errors.phone = 'Tarkista puhelinnumero.';

  // Pyörät: määrä 1–4 ja jokaiselle omat tiedot. Ylimääräiset rivit (määrää pienennetty) ohitetaan.
  const bikeCount = parseBikeCount(raw.bikeCount);
  if (bikeCount === null) errors.bikeCount = `Valitse pyörien määrä (1–${MAX_BIKES}).`;
  const rawBikes = Array.isArray(raw.bikes) ? raw.bikes : [];
  const bikes: Bike[] = [];
  const latestYear = now.getFullYear() + 1;
  for (let index = 0; index < (bikeCount ?? 0); index++) {
    const entry = rawBikes[index];
    const source =
      entry && typeof entry === 'object' && !Array.isArray(entry)
        ? (entry as Record<string, unknown>)
        : {};
    const key = (name: string) => `bikes.${index}.${name}`;

    const bike = read(source, 'bike', key('bike'), ULKOMAAT_LIMITS.bike, true);
    if (!errors[key('bike')] && bike.length < 2)
      errors[key('bike')] = 'Kirjoita pyörän merkki ja malli.';

    const yearText = read(source, 'year', key('year'), ULKOMAAT_LIMITS.year, false);
    let year: number | null = null;
    if (!errors[key('year')] && yearText) {
      const value = /^\d{4}$/.test(yearText) ? Number(yearText) : NaN;
      if (!Number.isInteger(value) || value < 1900 || value > latestYear)
        errors[key('year')] = `Kirjoita vuosimalli neljällä numerolla (1900–${latestYear}).`;
      else year = value;
    }

    const weightText = read(source, 'weight', key('weight'), ULKOMAAT_LIMITS.weight, false);
    let weightKg: number | null = null;
    if (!errors[key('weight')] && weightText) {
      const value = /^\d{1,4}$/.test(weightText) ? Number(weightText) : NaN;
      if (!Number.isInteger(value) || value < 30 || value > 2000)
        errors[key('weight')] = 'Kirjoita paino kokonaislukuna kilogrammoina (30–2000).';
      else weightKg = value;
    }

    bikes.push({ bike, year, weightKg });
  }

  const country = field('country', ULKOMAAT_LIMITS.country, true);
  if (!errors.country && !config.countries.includes(country)) errors.country = 'Valitse määrämaa.';

  const city = field('city', ULKOMAAT_LIMITS.city, true);
  if (!errors.city && (city.length < 2 || !cityPattern.test(city)))
    errors.city = 'Kirjoita kaupunki tai postinumero.';

  const timing = field('timing', ULKOMAAT_LIMITS.timing, true);
  if (!errors.timing && timing.length < 2) errors.timing = 'Kerro toivottu ajankohta.';

  const timingType = raw.timingType;
  if (typeof timingType !== 'string' || !Object.hasOwn(TIMING_TYPES, timingType))
    errors.timingType = 'Valitse, tarkoittaako ajankohta lähtöä vai perilläoloa.';

  const recipient = raw.recipient;
  if (typeof recipient !== 'string' || !Object.hasOwn(RECIPIENT_TYPES, recipient))
    errors.recipient = 'Valitse vastaanottaja.';

  const notes = field('notes', ULKOMAAT_LIMITS.notes, false, true);

  if (raw.budgetOk !== true) errors.budgetOk = 'Vahvista, että hinta sopii budjettiisi.';

  if (Object.keys(errors).length) return { errors };
  return {
    data: {
      name,
      email,
      phone,
      bikes,
      country,
      city,
      timing,
      timingType: timingType as UlkomaatRequest['timingType'],
      recipient: recipient as UlkomaatRequest['recipient'],
      notes,
      budgetOk: true,
    },
  };
}
