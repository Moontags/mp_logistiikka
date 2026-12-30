import { hasCity } from '../address';
import { createTranslator, type Locale } from '../i18n';
import { isBikeType, type BikeType } from '../pricing';

/** Kenttien enimmäispituudet. Samat rajat lomakkeessa (maxLength) ja palvelimella. */
export const ORDER_LIMITS = {
  name: 100,
  email: 254,
  phone: 30,
  origin: 300,
  destination: 300,
  notes: 2000,
  kuntoraportti: 100,
} as const;

/** Arvioitu hinta on selaimelta tuleva luku; hyväksytään vain järkevä summa. */
export const MAX_ESTIMATED_PRICE = 20000;

export type OrderRequest = {
  name: string;
  email: string;
  phone: string;
  origin: string;
  destination: string;
  date: string;
  bikeType: BikeType;
  notes: string;
  estimatedPrice?: number;
  kuntoraportti?: string;
  mode: 'quote' | 'order';
};
export type OrderField = keyof OrderRequest;
export type OrderErrors = Partial<Record<OrderField, string>>;

const singleLineControls = /[\u0000-\u001f\u007f]/;
const multiLineControls = /[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/;
// Ei välilyöntejä, rivinvaihtoja, pilkkuja eikä otsakkeisiin kelpaavia erikoismerkkejä.
const emailPattern = /^[^\s@<>(),:;\\"]+@[a-z0-9](?:[a-z0-9.-]*[a-z0-9])?\.[a-z]{2,63}$/i;

/** Päivämäärä Suomen ajassa (YYYY-MM-DD), vaikka palvelin toimisi UTC-ajassa. */
export function todayInFinland(now = new Date()) {
  return new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Helsinki' }).format(now);
}

function isoDate(value: string): Date | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return null;
  const date = new Date(`${value}T00:00:00Z`);
  return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value ? date : null;
}

export function validateOrder(
  input: unknown,
  now = new Date(),
  locale: Locale = 'fi',
): { data: OrderRequest; errors?: never } | { data?: never; errors: OrderErrors } {
  const t = createTranslator(locale);
  const raw =
    input && typeof input === 'object' && !Array.isArray(input)
      ? (input as Record<string, unknown>)
      : {};
  const errors: OrderErrors = {};

  const read = (key: OrderField, max: number, required: boolean, multiline = false) => {
    const value = raw[key];
    if ((value === undefined || value === null) && !required) return '';
    if (typeof value !== 'string') {
      errors[key] = t('Täytä tämä kenttä.');
      return '';
    }
    const cleaned = value.trim().normalize('NFC');
    if (value.length > max) errors[key] = t('Kirjoita enintään {0} merkkiä.', max);
    else if ((multiline ? multiLineControls : singleLineControls).test(value))
      errors[key] = t('Kentässä on kiellettyjä merkkejä.');
    else if (required && !cleaned) errors[key] = t('Täytä tämä kenttä.');
    return cleaned;
  };

  const name = read('name', ORDER_LIMITS.name, true);
  if (!errors.name && name.length < 2) errors.name = t('Kirjoita nimesi.');

  const email = read('email', ORDER_LIMITS.email, true).toLowerCase();
  if (!errors.email && !emailPattern.test(email))
    errors.email = t('Tarkista sähköpostiosoite (esim. nimi@esimerkki.fi).');

  const phone = read('phone', ORDER_LIMITS.phone, true);
  const digits = phone.replace(/\D/g, '').length;
  if (!errors.phone && (!/^\+?[\d ()-]+$/.test(phone) || digits < 6 || digits > 15))
    errors.phone = t('Tarkista puhelinnumero (vain numeroita, esim. 050 354 7763).');

  const origin = read('origin', ORDER_LIMITS.origin, true);
  if (!errors.origin && !hasCity(origin))
    errors.origin = t('Lisää myös kaupunki (esim. Kadunnimi 5, Helsinki)');

  const destination = read('destination', ORDER_LIMITS.destination, true);
  if (!errors.destination && !hasCity(destination))
    errors.destination = t('Lisää myös kaupunki (esim. Kadunnimi 5, Helsinki)');

  const date = read('date', 10, true);
  if (!errors.date) {
    const day = isoDate(date);
    const today = isoDate(todayInFinland(now))!;
    const latest = new Date(today);
    latest.setUTCFullYear(latest.getUTCFullYear() + 2);
    if (!day || day < today || day > latest)
      errors.date = t(
        'Valitse kuljetuspäivä tänään tai myöhemmin (enintään kaksi vuotta eteenpäin).',
      );
  }

  if (!isBikeType(raw.bikeType)) errors.bikeType = t('Valitse pyörätyyppi.');

  const notes = read('notes', ORDER_LIMITS.notes, false, true);

  // Puuttuva tila = tarjouspyyntö, kuten ennenkin.
  const mode = raw.mode === undefined ? 'quote' : raw.mode;
  if (mode !== 'quote' && mode !== 'order')
    errors.mode = t('Lomakkeen tila on virheellinen. Lataa sivu uudelleen.');

  let estimatedPrice: number | undefined;
  const price = raw.estimatedPrice;
  if (price !== undefined && price !== null && price !== '') {
    const value = typeof price === 'number' ? price : Number(String(price).trim());
    if (
      (typeof price !== 'number' && typeof price !== 'string') ||
      !Number.isFinite(value) ||
      value <= 0 ||
      value > MAX_ESTIMATED_PRICE ||
      Math.round(value * 100) !== value * 100
    )
      errors.estimatedPrice = t('Hinta-arvio on virheellinen. Laske hinta uudelleen laskurilla.');
    else estimatedPrice = value;
  }

  const kuntoraportti = read('kuntoraportti', ORDER_LIMITS.kuntoraportti, false);

  if (Object.keys(errors).length) return { errors };
  return {
    data: {
      name,
      email,
      phone,
      origin,
      destination,
      date,
      bikeType: raw.bikeType as BikeType,
      notes,
      estimatedPrice,
      kuntoraportti: kuntoraportti || undefined,
      mode: mode as OrderRequest['mode'],
    },
  };
}
