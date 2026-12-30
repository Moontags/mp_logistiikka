import { ulkomaatConfig, type UlkomaatConfig } from '../ulkomaat-config';

/** Kenttien enimmäispituudet. Samat rajat lomakkeessa (maxLength) ja palvelimella. */
export const ULKOMAAT_LIMITS = {
  name: 100,
  email: 254,
  phone: 30,
  bike: 120,
  year: 4,
  weight: 4,
  wideGear: 200,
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

/** Lomakkeen kentät sellaisina kuin selain ne lähettää. */
export type UlkomaatInput = {
  name: string;
  email: string;
  phone: string;
  bike: string;
  year: string;
  weight: string;
  wideGear: string;
  country: string;
  city: string;
  timing: string;
  timingType: string;
  recipient: string;
  bikeCount: string;
  notes: string;
  budgetOk: boolean;
};
export type UlkomaatField = keyof UlkomaatInput;
export type UlkomaatErrors = Partial<Record<UlkomaatField, string>>;

/** Tarkistettu tarjouspyyntö. */
export type UlkomaatRequest = {
  name: string;
  email: string;
  phone: string;
  bike: string;
  year: number | null;
  weightKg: number | null;
  wideGear: string;
  country: string;
  city: string;
  timing: string;
  timingType: keyof typeof TIMING_TYPES;
  recipient: keyof typeof RECIPIENT_TYPES;
  bikeCount: number;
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

  const read = (key: UlkomaatField, max: number, required: boolean, multiline = false) => {
    const value = raw[key];
    if (value === undefined && !required) return '';
    if (typeof value !== 'string') {
      errors[key] = value === undefined ? 'Täytä tämä kenttä.' : 'Tarkista kentän arvo.';
      return '';
    }
    const cleaned = value.trim().normalize('NFC');
    if (value.length > max) errors[key] = `Kirjoita enintään ${max} merkkiä.`;
    else if ((multiline ? multiLineControls : singleLineControls).test(value))
      errors[key] = 'Kentässä on kiellettyjä merkkejä.';
    else if (required && !cleaned) errors[key] = 'Täytä tämä kenttä.';
    return cleaned;
  };

  const name = read('name', ULKOMAAT_LIMITS.name, true);
  if (!errors.name && name.length < 2) errors.name = 'Kirjoita nimesi.';

  const email = read('email', ULKOMAAT_LIMITS.email, true).toLowerCase();
  if (!errors.email && !emailPattern.test(email)) errors.email = 'Tarkista sähköpostiosoite.';

  const phone = read('phone', ULKOMAAT_LIMITS.phone, true);
  const phoneDigits = phone.replace(/\D/g, '').length;
  if (!errors.phone && (!/^\+?[\d ()-]+$/.test(phone) || phoneDigits < 6 || phoneDigits > 15))
    errors.phone = 'Tarkista puhelinnumero.';

  const bike = read('bike', ULKOMAAT_LIMITS.bike, true);
  if (!errors.bike && bike.length < 2) errors.bike = 'Kirjoita pyörän merkki ja malli.';

  const yearText = read('year', ULKOMAAT_LIMITS.year, false);
  let year: number | null = null;
  if (!errors.year && yearText) {
    const latest = now.getFullYear() + 1;
    year = /^\d{4}$/.test(yearText) ? Number(yearText) : NaN;
    if (!Number.isInteger(year) || year < 1900 || year > latest) {
      errors.year = `Kirjoita vuosimalli neljällä numerolla (1900–${latest}).`;
      year = null;
    }
  }

  const weightText = read('weight', ULKOMAAT_LIMITS.weight, false);
  let weightKg: number | null = null;
  if (!errors.weight && weightText) {
    weightKg = /^\d{1,4}$/.test(weightText) ? Number(weightText) : NaN;
    if (!Number.isInteger(weightKg) || weightKg < 30 || weightKg > 2000) {
      errors.weight = 'Kirjoita paino kokonaislukuna kilogrammoina (30–2000).';
      weightKg = null;
    }
  }

  const wideGear = read('wideGear', ULKOMAAT_LIMITS.wideGear, false);

  const country = read('country', ULKOMAAT_LIMITS.country, true);
  if (!errors.country && !config.countries.includes(country)) errors.country = 'Valitse määrämaa.';

  const city = read('city', ULKOMAAT_LIMITS.city, true);
  if (!errors.city && (city.length < 2 || !cityPattern.test(city)))
    errors.city = 'Kirjoita kaupunki tai postinumero.';

  const timing = read('timing', ULKOMAAT_LIMITS.timing, true);
  if (!errors.timing && timing.length < 2) errors.timing = 'Kerro toivottu ajankohta.';

  const timingType = raw.timingType;
  if (typeof timingType !== 'string' || !Object.hasOwn(TIMING_TYPES, timingType))
    errors.timingType = 'Valitse, tarkoittaako ajankohta lähtöä vai perilläoloa.';

  const recipient = raw.recipient;
  if (typeof recipient !== 'string' || !Object.hasOwn(RECIPIENT_TYPES, recipient))
    errors.recipient = 'Valitse vastaanottaja.';

  const bikeCountText = typeof raw.bikeCount === 'string' ? raw.bikeCount.trim() : '';
  const bikeCount = /^\d$/.test(bikeCountText) ? Number(bikeCountText) : NaN;
  if (!(bikeCount >= 1 && bikeCount <= MAX_BIKES))
    errors.bikeCount = `Valitse pyörien määrä (1–${MAX_BIKES}).`;

  const notes = read('notes', ULKOMAAT_LIMITS.notes, false, true);

  if (raw.budgetOk !== true) errors.budgetOk = 'Vahvista, että hinta sopii budjettiisi.';

  if (Object.keys(errors).length) return { errors };
  return {
    data: {
      name,
      email,
      phone,
      bike,
      year,
      weightKg,
      wideGear,
      country,
      city,
      timing,
      timingType: timingType as UlkomaatRequest['timingType'],
      recipient: recipient as UlkomaatRequest['recipient'],
      bikeCount,
      notes,
      budgetOk: true,
    },
  };
}
