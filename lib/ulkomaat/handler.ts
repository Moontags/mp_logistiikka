import 'server-only';
import { randomUUID } from 'node:crypto';
import { clientRateKey, createRateLimiter, sameOrigin } from '../group-transport/security';
import { readSubmission } from '../group-transport/request';
import { isUlkomaatVisible, ulkomaatConfig, type UlkomaatConfig } from '../ulkomaat-config';
import { ulkomaatBusinessEmail, ulkomaatCustomerEmail, type MailMessage } from './email';
import { validateUlkomaat } from './validation';

export type SendUlkomaat = (
  business: MailMessage,
  customer: MailMessage,
) => Promise<{ customerConfirmed: boolean }>;

function response(data: object, status: number, headers?: Record<string, string>) {
  return Response.json(data, { status, headers: { 'Cache-Control': 'no-store', ...headers } });
}

/**
 * Tarjouspyynnön käsittelijä. Lähetystapa ja ympäristö annetaan parametreina, jotta testit
 * voivat korvata sähköpostin lähetyksen eikä oikeita viestejä lähde.
 */
export function createUlkomaatHandler({
  send,
  config = ulkomaatConfig,
  env = process.env,
  allow = createRateLimiter(),
}: {
  send: SendUlkomaat;
  config?: UlkomaatConfig;
  env?: Record<string, string | undefined>;
  allow?: (key: string) => boolean;
}) {
  return async function POST(request: Request) {
    if (!isUlkomaatVisible(config, env))
      return response({ error: 'Palvelu ei ole käytössä.' }, 404);
    if (!sameOrigin(request)) return response({ error: 'Virheellinen lähetyksen alkuperä.' }, 403);
    let body: Record<string, unknown>;
    try {
      const input = await readSubmission(request);
      if (!input || typeof input !== 'object' || Array.isArray(input)) throw new Error('json');
      body = input as Record<string, unknown>;
    } catch (error) {
      return response(
        { error: 'Virheellinen lomakepyyntö.' },
        error instanceof RangeError ? 413 : 400,
      );
    }
    if (typeof body.website !== 'string' || body.website !== '')
      return response({ error: 'Lähetys hylättiin.' }, 400);
    const validated = validateUlkomaat(body, new Date(), config);
    if (validated.errors)
      return response({ error: 'Tarkista lomakkeen tiedot.', fields: validated.errors }, 400);
    try {
      if (!allow(clientRateKey(request)))
        return response(
          { error: 'Liian monta lähetysyritystä. Yritä myöhemmin tai soita 050 354 7763.' },
          429,
          { 'Retry-After': '3600' },
        );
      const id = randomUUID();
      await send(
        ulkomaatBusinessEmail(validated.data, id, config),
        ulkomaatCustomerEmail(validated.data, id),
      );
      return response({ success: true }, 200);
    } catch (error) {
      const smtp = error as { responseCode?: number; code?: string } | null;
      const rejected = typeof smtp?.responseCode === 'number' && smtp.responseCode >= 400;
      // Kuten yhteiskuljetuksessa: uudelleenlähetystä ehdotetaan vain, kun viesti ei varmasti lähtenyt.
      const beforeMessage = ['EDNS', 'EAUTH'].includes(smtp?.code ?? '');
      console.error('[ulkomaat] SMTP submission failed');
      return response(
        {
          error:
            rejected || beforeMessage
              ? 'Tarjouspyynnön lähetys epäonnistui. Yritä uudelleen tai soita 050 354 7763.'
              : 'Lähetyksen onnistumista ei voitu varmistaa. Soita 050 354 7763 ennen uudelleenlähetystä.',
        },
        503,
      );
    }
  };
}
