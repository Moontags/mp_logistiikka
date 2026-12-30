import test from 'node:test';
import assert from 'node:assert/strict';
import {
  assertPublishable,
  formatPriceEur,
  isUlkomaatVisible,
  publishBlockers,
  ulkomaatConfig,
  type UlkomaatConfig,
} from '../lib/ulkomaat-config';
import { isOverWeight, validateUlkomaat, type UlkomaatInput } from '../lib/ulkomaat/validation';
import {
  ulkomaatBusinessEmail,
  ulkomaatCustomerEmail,
  type MailMessage,
} from '../lib/ulkomaat/email';
import { createUlkomaatHandler, type SendUlkomaat } from '../lib/ulkomaat/handler';

const now = new Date('2026-12-30T10:00:00Z');
const config: UlkomaatConfig = { ...ulkomaatConfig, published: false, priceFromEur: null };
const ready: UlkomaatConfig = {
  ...ulkomaatConfig,
  published: true,
  priceFromEur: 1990,
  privacyPolicyPath: '/tietosuoja',
};

const valid: UlkomaatInput = {
  name: 'Testiasiakas',
  email: 'test@example.invalid',
  phone: '+358 40 1234567',
  bikes: [{ bike: 'BMW R 1250 GS', year: '2021', weight: '249' }],
  country: 'Saksa',
  city: 'München',
  timing: 'Toukokuun alku 2027',
  timingType: 'departure',
  recipient: 'private',
  bikeCount: '1',
  notes: '',
  budgetOk: true,
};

test('hinta muotoillaan suomalaisittain', () => {
  assert.equal(formatPriceEur(1990), '1\u00a0990\u00a0€');
  assert.equal(formatPriceEur(890), '890\u00a0€');
});

test('julkaisu vaatii hinnan ja tietosuojaselosteen, ja build kaatuu selkeään virheeseen', () => {
  assert.doesNotThrow(() => assertPublishable(config));
  assert.throws(() => assertPublishable({ ...ready, priceFromEur: null }), /priceFromEur puuttuu/);
  assert.throws(
    () => assertPublishable({ ...ready, privacyPolicyPath: null }),
    /tietosuojaselostetta/,
  );
  assert.doesNotThrow(() => assertPublishable(ready));
  assert.deepEqual(publishBlockers(ready), []);
  // Nykyiset asetukset: julkaisematon, joten esteet eivät kaada buildia.
  assert.equal(ulkomaatConfig.published, false);
});

test('julkaisematon sivu näkyy vain paikallisesti ja previewssa', () => {
  assert.equal(isUlkomaatVisible(config, { VERCEL_ENV: 'production' }), false);
  assert.equal(isUlkomaatVisible(config, { VERCEL_ENV: 'preview' }), true);
  assert.equal(isUlkomaatVisible(config, {}), true);
  assert.equal(isUlkomaatVisible(ready, { VERCEL_ENV: 'production' }), true);
});

test('validointi hyväksyy kelvollisen pyynnön ja hylkää puuttuvat ja virheelliset kentät', () => {
  const ok = validateUlkomaat({ ...valid, email: ' TEST@example.invalid ' }, now, config);
  assert(ok.data);
  assert.equal(ok.data.email, 'test@example.invalid');
  assert.deepEqual(ok.data.bikes, [{ bike: 'BMW R 1250 GS', year: 2021, weightKg: 249 }]);

  const optionalEmpty = validateUlkomaat(
    { ...valid, bikes: [{ bike: 'BMW R 1250 GS', year: '', weight: '' }] },
    now,
    config,
  );
  assert(optionalEmpty.data);
  assert.deepEqual(optionalEmpty.data.bikes[0], {
    bike: 'BMW R 1250 GS',
    year: null,
    weightKg: null,
  });

  for (const country of ['Saksa', 'Espanja', 'Italia', 'Itävalta'])
    assert(validateUlkomaat({ ...valid, country }, now, config).data, country);

  const missing = validateUlkomaat({ website: '' }, now, config);
  assert(missing.errors);
  for (const field of [
    'name',
    'email',
    'phone',
    'country',
    'city',
    'timing',
    'timingType',
    'recipient',
    'bikeCount',
    'budgetOk',
  ])
    assert(field in missing.errors, field);

  for (const patch of [
    { email: 'test@example.invalid\r\nBcc:other@example.invalid' },
    { phone: 'abc123' },
    { country: 'Ranska' },
    { bikeCount: '5' },
    { bikeCount: '0' },
    { bikes: [{ ...valid.bikes[0], year: '1899' }] },
    { bikes: [{ ...valid.bikes[0], year: '2029' }] },
    { bikes: [{ ...valid.bikes[0], weight: '12.5' }] },
    { bikes: 'BMW' },
    { bikeCount: '2' },
    { timingType: 'joskus' },
    { recipient: 'muu' },
    { budgetOk: false },
    { budgetOk: 'true' },
    { bikes: [{ ...valid.bikes[0], bike: 'x'.repeat(121) }] },
    { notes: 'x'.repeat(2001) },
    { city: 'München\nBcc: x' },
  ])
    assert(validateUlkomaat({ ...valid, ...patch }, now, config).errors, JSON.stringify(patch));
});

test('yli painorajan menevä pyörä ei estä lähetystä', () => {
  assert.equal(isOverWeight('301', config), true);
  assert.equal(isOverWeight('300', config), false);
  assert.equal(isOverWeight('', config), false);
  const heavy = validateUlkomaat(
    { ...valid, bikes: [{ ...valid.bikes[0], weight: '380' }] },
    now,
    config,
  );
  assert(heavy.data);
  assert(ulkomaatBusinessEmail(heavy.data, 'id', config).text.includes('yli 300 kg'));
});

test('useampi pyörä: omat tiedot jokaiselle, virheet pyöräkohtaisesti', () => {
  const three = {
    ...valid,
    bikeCount: '3',
    bikes: [
      { bike: 'BMW R 1250 GS', year: '2021', weight: '249' },
      { bike: 'KTM 890 Adventure', year: '', weight: '210' },
      { bike: 'Harley-Davidson Road Glide', year: '2019', weight: '380' },
      // Ylimääräinen rivi (määrää pienennetty lomakkeella) ohitetaan.
      { bike: 'Vanha rivi', year: 'x', weight: 'y' },
    ],
  };
  const result = validateUlkomaat(three, now, config);
  assert(result.data, JSON.stringify(result.errors));
  assert.equal(result.data.bikes.length, 3);
  assert.equal(result.data.bikes[1].year, null);

  const business = ulkomaatBusinessEmail(result.data, 'id', config);
  assert.equal(business.subject, 'Ulkomaankuljetus: BMW R 1250 GS + 2 muuta → München, Saksa');
  assert(business.text.includes('Pyörien määrä: 3'));
  assert(business.text.includes('Pyörä 1: BMW R 1250 GS, vuosimalli 2021, 249 kg'));
  assert(business.text.includes('Pyörä 2: KTM 890 Adventure, 210 kg'));
  assert(
    business.text.includes(
      'Pyörä 3: Harley-Davidson Road Glide, vuosimalli 2019, 380 kg (yli 300 kg',
    ),
  );
  const customer = ulkomaatCustomerEmail(result.data, 'id');
  assert(customer.text.includes('Pyörä 3: Harley-Davidson Road Glide'));
  assert(!customer.text.includes('yli 300 kg'));

  const missingSecond = validateUlkomaat(
    { ...three, bikes: [three.bikes[0], { bike: '', year: '20', weight: '' }, three.bikes[2]] },
    now,
    config,
  );
  assert(missingSecond.errors);
  assert.deepEqual(Object.keys(missingSecond.errors).sort(), ['bikes.1.bike', 'bikes.1.year']);
});

test('sähköposti: aihe, replyTo asiakkaalle, syöte käsitellään turvallisesti', () => {
  const result = validateUlkomaat(
    { ...valid, notes: '<script>bad()</script> <img src=x onerror=alert(1)>' },
    now,
    config,
  );
  assert(result.data);
  const business = ulkomaatBusinessEmail(result.data, 'test-id', config);
  assert.equal(business.to, 'info@mp-logistiikka.fi');
  assert.deepEqual(business.replyTo, { name: valid.name, address: valid.email });
  assert.equal(business.subject, 'Ulkomaankuljetus: BMW R 1250 GS → München, Saksa');
  assert(!business.html.includes('<script>'));
  assert(!business.html.includes('<img'));
  assert(business.html.includes('&lt;script&gt;'));
  for (const label of ['Pyörä', 'Vastaanottaja', 'Ajankohta tarkoittaa', 'Pyörien määrä'])
    assert(business.text.includes(label), label);

  const customer = ulkomaatCustomerEmail(result.data, 'test-id');
  assert.deepEqual(customer.to, { name: valid.name, address: valid.email });
  assert(customer.text.includes('ei ole vielä tilaus'));
  assert(!customer.html.includes('<script>'));
});

function request(data: unknown, origin = 'https://example.invalid') {
  return new Request('https://example.invalid/api/ulkomaat', {
    method: 'POST',
    headers: { Origin: origin, 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
}

function fakeSend(result: 'ok' | 'reject' | 'unknown' = 'ok') {
  const sent: MailMessage[] = [];
  const send: SendUlkomaat = async (business, customer) => {
    if (result === 'reject') throw Object.assign(new Error('rejected'), { responseCode: 550 });
    if (result === 'unknown') throw Object.assign(new Error('lost'), { code: 'ECONNECTION' });
    sent.push(business, customer);
    return { customerConfirmed: true };
  };
  return { send, sent };
}

test('API: tuotannossa 404, kun sivua ei ole julkaistu', async () => {
  const { send, sent } = fakeSend();
  const POST = createUlkomaatHandler({ send, config, env: { VERCEL_ENV: 'production' } });
  assert.equal((await POST(request({ ...valid, website: '' }))).status, 404);
  assert.equal(sent.length, 0);
});

test('API: suojaukset, virheet kentittäin ja onnistunut lähetys ilman oikeaa sähköpostia', async () => {
  const { send, sent } = fakeSend();
  const POST = createUlkomaatHandler({ send, config, env: { VERCEL_ENV: 'preview' } });
  assert.equal(
    (await POST(request({ ...valid, website: '' }, 'https://evil.invalid'))).status,
    403,
  );
  assert.equal((await POST(request({ ...valid, website: 'bot' }))).status, 400);
  assert.equal(
    (await POST(request({ ...valid, notes: 'x'.repeat(18000), website: '' }))).status,
    413,
  );
  const invalid = await POST(request({ ...valid, email: 'bad', website: '' }));
  assert.equal(invalid.status, 400);
  assert.ok((await invalid.json()).fields.email);
  assert.equal(sent.length, 0);

  const ok = await POST(request({ ...valid, website: '' }));
  assert.equal(ok.status, 200);
  assert.deepEqual(await ok.json(), { success: true });
  assert.equal(sent.length, 2);
  assert.equal(sent[0].to, 'info@mp-logistiikka.fi');
});

test('API: sähköpostivirhe palauttaa 503 ja ohjeen soittaa', async () => {
  for (const kind of ['reject', 'unknown'] as const) {
    const POST = createUlkomaatHandler({ send: fakeSend(kind).send, config, env: {} });
    const res = await POST(request({ ...valid, website: '' }));
    assert.equal(res.status, 503);
    assert.match((await res.json()).error, /050 354 7763/);
  }
});

test('API: lähetysraja', async () => {
  let calls = 0;
  const POST = createUlkomaatHandler({
    send: fakeSend().send,
    config,
    env: {},
    allow: () => ++calls <= 1,
  });
  assert.equal((await POST(request({ ...valid, website: '' }))).status, 200);
  assert.equal((await POST(request({ ...valid, website: '' }))).status, 429);
});
