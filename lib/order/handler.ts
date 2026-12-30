import 'server-only';
import { clientRateKey, createRateLimiter } from '../group-transport/security';
import { readSubmission } from '../group-transport/request';
import type { OrderEmailData } from '../email';
import { allowedOrigin } from './security';
import { validateOrder } from './validation';

export type SendOrder = (data: OrderEmailData) => Promise<{ customerConfirmed: boolean }>;

function response(data: object, status: number, headers?: Record<string, string>) {
  return Response.json(data, { status, headers: { 'Cache-Control': 'no-store', ...headers } });
}

/**
 * Tilaus- ja tarjouslomakkeen (/api/order) käsittelijä. Lähetystapa, ympäristö ja lähetysraja
 * annetaan parametreina, jotta testit voivat korvata sähköpostin lähetyksen.
 */
export function createOrderHandler({
  send,
  env = process.env,
  allow = createRateLimiter(),
  now = () => new Date(),
}: {
  send: SendOrder;
  env?: Record<string, string | undefined>;
  allow?: (key: string) => boolean;
  now?: () => Date;
}) {
  return async function POST(request: Request) {
    if (!allowedOrigin(request, env))
      return response({ error: 'Virheellinen lähetyksen alkuperä. Lataa sivu uudelleen.' }, 403);

    let body: Record<string, unknown>;
    try {
      const input = await readSubmission(request);
      if (!input || typeof input !== 'object' || Array.isArray(input)) throw new Error('json');
      body = input as Record<string, unknown>;
    } catch (error) {
      return response({ error: 'Virheellinen pyyntö' }, error instanceof RangeError ? 413 : 400);
    }

    // Ansakenttä: puuttuva hyväksytään (vanha, välimuistissa oleva sivu), täytetty hylätään.
    if (body.website !== undefined && body.website !== '')
      return response({ error: 'Lähetys hylättiin.' }, 400);

    const locale = body.locale === 'en' ? 'en' : 'fi';
    const validated = validateOrder(body, now(), locale);
    if (validated.errors)
      return response(
        {
          error: locale === 'en' ? 'Please check the form details.' : 'Tarkista lomakkeen tiedot.',
          fields: validated.errors,
        },
        400,
      );

    let allowed = true;
    try {
      allowed = allow(clientRateKey(request));
    } catch {
      // Ilman luotettavaa IP-osoitetta ei rajoiteta: oikea tilaus ei saa kadota.
      console.error('[order] Rate limit key unavailable');
    }
    if (!allowed)
      return response(
        {
          error:
            locale === 'en'
              ? 'Too many attempts. Try again later or call +358 50 354 7763.'
              : 'Liian monta lähetysyritystä. Yritä myöhemmin tai soita 050 354 7763.',
        },
        429,
        { 'Retry-After': '3600' },
      );

    try {
      const { data } = validated;
      await send({
        ...data,
        notes: data.notes || undefined,
        estimatedPrice: data.estimatedPrice,
      });
      return response({ success: true }, 200);
    } catch {
      console.error('[order] Business notification failed');
      return response(
        {
          error: 'Sähköpostin lähetys epäonnistui. Yritä uudelleen tai soita suoraan.',
        },
        500,
      );
    }
  };
}
