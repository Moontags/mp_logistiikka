import test from 'node:test';
import assert from 'node:assert/strict';
import { validateOrder, todayInFinland, type OrderRequest } from '../lib/order/validation';
import { allowedOrigin } from '../lib/order/security';
import { createOrderHandler, type SendOrder } from '../lib/order/handler';
import { orderEmails, type OrderEmailData } from '../lib/email';

// 30.12.2026 klo 23.30 UTC = 31.12.2026 klo 1.30 Suomen aikaa.
const lateUtc = new Date('2026-12-30T23:30:00Z');
const now = new Date('2026-12-30T10:00:00Z');

const valid = {
  name: 'Äijä Öhman',
  email: 'test@example.invalid',
  phone: '+358 40 1234567',
  origin: 'Kauppakatu 5, Riihimäki',
  destination: 'Hämeenkatu 1, Tampere',
  date: '2027-01-15',
  bikeType: 'standard',
  notes: '',
  estimatedPrice: 193.4,
  mode: 'order',
  website: '',
};

function request(data: unknown, origin: string | null = 'https://www.mp-logistiikka.fi') {
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  if (origin) headers.Origin = origin;
  return new Request('https://www.mp-logistiikka.fi/api/order', {
    method: 'POST',
    headers,
    body: JSON.stringify(data),
  });
}

function fakeSend(result: 'ok' | 'fail' = 'ok') {
  const sent: OrderEmailData[] = [];
  const send: SendOrder = async (data) => {
    if (result === 'fail') throw Object.assign(new Error('rejected'), { responseCode: 550 });
    sent.push(data);
    return { customerConfirmed: true };
  };
  return { send, sent };
}

const handler = (send: SendOrder, allow = () => true) =>
  createOrderHandler({ send, env: {}, allow, now: () => now });

test('tänään lasketaan Suomen ajassa', () => {
  assert.equal(todayInFinland(lateUtc), '2026-12-31');
  // UTC:ssä on vielä 30.12., mutta Suomessa 31.12.: 30.12. on menneisyyttä.
  assert(validateOrder({ ...valid, date: '2026-12-30' }, lateUtc).errors?.date);
  assert(validateOrder({ ...valid, date: '2026-12-31' }, lateUtc).data);
});

test('validointi hyväksyy ääkköset, heittomerkit ja &-merkin', () => {
  const result = validateOrder(
    {
      ...valid,
      name: "Åke O'Brien & Pöllö",
      origin: 'Kaarle XII:n katu 1, Hämeenlinna',
      notes: "Pyörä on Moto Guzzi & 'vähän' raskas.\nSoita ennen.",
    },
    now,
  );
  assert(result.data, JSON.stringify(result.errors));
  assert.equal(result.data.name, "Åke O'Brien & Pöllö");
  assert.equal(result.data.mode, 'order');
  assert.equal(result.data.estimatedPrice, 193.4);
});

test('validointi kertoo, mikä kenttä korjataan', () => {
  const cases: [Partial<typeof valid> | Record<string, unknown>, keyof OrderRequest][] = [
    [{ name: '' }, 'name'],
    [{ name: 'x'.repeat(101) }, 'name'],
    [{ email: 'test@example.invalid\r\nBcc:other@example.invalid' }, 'email'],
    [{ email: 'a@example.invalid,b@example.invalid' }, 'email'],
    [{ phone: 'abc123' }, 'phone'],
    [{ origin: 'Kirkkokatu 5' }, 'origin'],
    [{ destination: 'x'.repeat(301) }, 'destination'],
    [{ date: '2026-12-29' }, 'date'],
    [{ date: '2026-02-30' }, 'date'],
    [{ date: '2030-01-01' }, 'date'],
    [{ bikeType: 'tank' }, 'bikeType'],
    [{ notes: 'x'.repeat(2001) }, 'notes'],
    [{ estimatedPrice: -5 }, 'estimatedPrice'],
    [{ estimatedPrice: 999999 }, 'estimatedPrice'],
    [{ estimatedPrice: 'kallis' }, 'estimatedPrice'],
    [{ mode: 'admin' }, 'mode'],
    [{ name: 'Testi\u0000' }, 'name'],
  ];
  for (const [patch, field] of cases) {
    const result = validateOrder({ ...valid, ...patch }, now);
    assert(result.errors?.[field], `${JSON.stringify(patch)} -> ${field}`);
  }
  const missing = validateOrder({}, now);
  for (const field of ['name', 'email', 'phone', 'origin', 'destination', 'date', 'bikeType'])
    assert(missing.errors?.[field as keyof OrderRequest], field);
  // Englanninkielinen lomake saa englanninkieliset virheet.
  assert.equal(
    validateOrder({ ...valid, name: '' }, now, 'en').errors?.name,
    'Please fill in this field.',
  );
});

test('tarjouspyyntö ilman hintaa ja tilaa toimii kuten ennen', () => {
  const result = validateOrder({ ...valid, mode: undefined, estimatedPrice: '' }, now);
  assert(result.data);
  assert.equal(result.data.mode, 'quote');
  assert.equal(result.data.estimatedPrice, undefined);
});

test('alkuperä: tuotanto www:llä ja ilman sekä Vercelin preview', () => {
  const make = (origin: string | null, url = 'https://www.mp-logistiikka.fi/api/order') =>
    new Request(url, { method: 'POST', headers: origin ? { Origin: origin } : {} });
  const env = {
    VERCEL_URL: 'mp-logistiikka-abc123-jari.vercel.app',
    VERCEL_BRANCH_URL: 'mp-logistiikka-git-tarjouslomake-suojaus-jari.vercel.app',
  };
  assert(allowedOrigin(make('https://www.mp-logistiikka.fi'), env));
  assert(allowedOrigin(make('https://mp-logistiikka.fi'), env));
  // Lomake apex-osoitteessa, palvelin näkee www-osoitteen (tai päinvastoin).
  assert(
    allowedOrigin(
      make('https://www.mp-logistiikka.fi', 'https://mp-logistiikka.fi/api/order'),
      env,
    ),
  );
  assert(
    allowedOrigin(make(`https://${env.VERCEL_URL}`, `https://${env.VERCEL_URL}/api/order`), env),
  );
  assert(
    allowedOrigin(
      make(`https://${env.VERCEL_BRANCH_URL}`, `https://${env.VERCEL_URL}/api/order`),
      env,
    ),
  );
  assert(allowedOrigin(make('http://localhost:3000', 'http://localhost:3000/api/order'), env));
  assert(!allowedOrigin(make('https://evil.invalid'), env));
  assert(!allowedOrigin(make('https://mp-logistiikka.fi.evil.invalid'), env));
  assert(!allowedOrigin(make('https://other-project.vercel.app'), env));
  assert(!allowedOrigin(make(null), env));
});

test('API: onnistunut tilaus ja tarjouspyyntö', async () => {
  const { send, sent } = fakeSend();
  const POST = handler(send);
  const order = await POST(request(valid));
  assert.equal(order.status, 200);
  assert.deepEqual(await order.json(), { success: true });
  assert.equal(sent[0].mode, 'order');
  assert.equal(sent[0].estimatedPrice, 193.4);
  const quote = await POST(request({ ...valid, mode: 'quote', estimatedPrice: '' }));
  assert.equal(quote.status, 200);
  assert.equal(sent[1].mode, 'quote');
  assert.equal(sent.length, 2);
});

test('API: ansakenttä – puuttuva hyväksytään, täytetty hylätään', async () => {
  const { send, sent } = fakeSend();
  const POST = handler(send);
  const { website: _website, ...withoutTrap } = valid;
  void _website;
  assert.equal((await POST(request(withoutTrap))).status, 200);
  assert.equal((await POST(request({ ...valid, website: 'http://spam.invalid' }))).status, 400);
  assert.equal(sent.length, 1);
});

test('API: alkuperä, koko, kenttävirheet ja lähetysraja', async () => {
  const { send, sent } = fakeSend();
  assert.equal((await handler(send)(request(valid, 'https://evil.invalid'))).status, 403);
  assert.equal((await handler(send)(request(valid, null))).status, 403);
  assert.equal((await handler(send)(request({ ...valid, notes: 'x'.repeat(17000) }))).status, 413);
  const invalid = await handler(send)(request({ ...valid, email: 'bad', phone: 'x' }));
  assert.equal(invalid.status, 400);
  const body = await invalid.json();
  assert.equal(body.error, 'Tarkista lomakkeen tiedot.');
  assert.ok(body.fields.email);
  assert.ok(body.fields.phone);
  let calls = 0;
  const limited = handler(send, () => ++calls <= 1);
  assert.equal((await limited(request(valid))).status, 200);
  assert.equal((await limited(request(valid))).status, 429);
  assert.equal(sent.length, 1);
});

test('API: yrityksen viestin epäonnistuminen näkyy asiakkaalle virheenä', async () => {
  const res = await handler(fakeSend('fail').send)(request(valid));
  assert.equal(res.status, 500);
  assert.match((await res.json()).error, /epäonnistui/);
});

test('sähköposti: syöte käsitellään turvallisesti, replyTo asiakkaalle, teksti ennallaan', () => {
  const data: OrderEmailData = {
    name: "Åke O'Brien & <b>Pöllö</b>",
    email: 'test@example.invalid',
    phone: '040 1234567',
    origin: 'Kauppakatu 5, Riihimäki',
    destination: 'Hämeenkatu 1, Tampere',
    date: '2027-01-15',
    bikeType: 'standard',
    notes: '<script>alert(1)</script> & "lainaus"',
    estimatedPrice: 193.4,
    mode: 'order',
  };
  const { business, customer } = orderEmails(data, '30.12.2026 klo 15.00.00');
  for (const html of [business.html, customer.html]) {
    assert(!html.includes('<script>'));
    assert(!html.includes('<b>Pöllö</b>'));
    assert(html.includes('Åke O&#39;Brien &amp; &lt;b&gt;Pöllö&lt;/b&gt;'));
  }
  assert(business.html.includes('&lt;script&gt;alert(1)&lt;/script&gt; &amp; &quot;lainaus&quot;'));
  assert.deepEqual(business.replyTo, { name: data.name, address: data.email });
  assert.equal(business.to, 'info@mp-logistiikka.fi');
  assert.equal(customer.to, data.email);
  assert.equal(
    business.subject,
    '🏍️ Uusi tilaus: Kauppakatu 5, Riihimäki → Hämeenkatu 1, Tampere (2027-01-15)',
  );
  assert.equal(customer.subject, 'Tilausvahvistus – MP-Logistiikka 🏍️');
  assert(business.html.includes('<strong>193.4 €</strong>'));
  assert(business.html.includes('reply-to on asetettu asiakkaan osoitteeseen'));
  assert(customer.html.includes('Olemme vastaanottaneet kuljetustilauksesi.'));
});
