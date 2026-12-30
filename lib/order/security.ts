import 'server-only';

/** Tuotannon osoitteet: www:llä ja ilman. */
export const PRODUCTION_ORIGINS = ['https://www.mp-logistiikka.fi', 'https://mp-logistiikka.fi'];

/**
 * Alkuperän tarkistus tarjous- ja tilauslomakkeelle. Hyväksyy saman alkuperän kuin pyyntö,
 * tuotannon osoitteet www:llä ja ilman sekä Vercelin preview- ja haaraosoitteet.
 */
export function allowedOrigin(
  request: Request,
  env: Record<string, string | undefined> = process.env,
): boolean {
  if (request.headers.get('sec-fetch-site') === 'cross-site') return false;
  const origin = request.headers.get('origin');
  if (!origin) return false;
  if (origin === new URL(request.url).origin) return true;
  if (PRODUCTION_ORIGINS.includes(origin)) return true;
  return [env.VERCEL_URL, env.VERCEL_BRANCH_URL]
    .filter((host): host is string => Boolean(host))
    .some((host) => origin === `https://${host}`);
}
