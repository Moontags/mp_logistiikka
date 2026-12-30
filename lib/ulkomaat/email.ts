import { escapeHtml } from '../group-transport/email';
import { formatPriceEur, ulkomaatConfig, type UlkomaatConfig } from '../ulkomaat-config';
import {
  RECIPIENT_TYPES,
  TIMING_TYPES,
  isOverWeight,
  type Bike,
  type UlkomaatRequest,
} from './validation';

const BUSINESS_ADDRESS = 'info@mp-logistiikka.fi';

export type MailMessage = {
  from: string;
  to: string | { name: string; address: string };
  replyTo?: { name: string; address: string };
  messageId: string;
  subject: string;
  text: string;
  html: string;
};

function priceText(config: UlkomaatConfig) {
  return config.priceFromEur === null
    ? 'Hinta vahvistetaan'
    : `Alkaen ${formatPriceEur(config.priceFromEur)} / pyörä, yksi suunta (sis. alv)`;
}

/** Yksi pyörä yhdelle riville: "BMW R 1250 GS, vuosimalli 2021, 249 kg". */
export function bikeLine(bike: Bike, config: UlkomaatConfig = ulkomaatConfig) {
  const parts = [bike.bike];
  if (bike.year !== null) parts.push(`vuosimalli ${bike.year}`);
  if (bike.weightKg !== null)
    parts.push(
      `${bike.weightKg} kg${isOverWeight(bike.weightKg, config) ? ` (yli ${config.maxWeightKg} kg: tarkista ensin, voidaanko kuljettaa)` : ''}`,
    );
  return parts.join(', ');
}

function bikeRows(data: UlkomaatRequest, config: UlkomaatConfig): [string, string][] {
  return data.bikes.map((bike, index) => [
    data.bikes.length > 1 ? `Pyörä ${index + 1}` : 'Pyörä',
    bikeLine(bike, config),
  ]);
}

/** Aiheeseen ensimmäinen pyörä ja muiden määrä: "BMW R 1250 GS + 2 muuta". */
function bikeSummary(data: UlkomaatRequest) {
  const others = data.bikes.length - 1;
  return others > 0 ? `${data.bikes[0].bike} + ${others} muuta` : data.bikes[0].bike;
}

function rows(data: UlkomaatRequest, config: UlkomaatConfig): [string, string][] {
  return [
    ['Nimi', data.name],
    ['Sähköposti', data.email],
    ['Puhelin', data.phone],
    ['Pyörien määrä', String(data.bikes.length)],
    ...bikeRows(data, config),
    ['Määrämaa', data.country],
    ['Kaupunki tai postinumero', data.city],
    ['Toivottu ajankohta', data.timing],
    ['Ajankohta tarkoittaa', TIMING_TYPES[data.timingType]],
    ['Vastaanottaja', RECIPIENT_TYPES[data.recipient]],
    ['Lisätiedot', data.notes || '–'],
    ['Hinta sopii budjettiin', `Kyllä (${priceText(config)})`],
  ];
}

function table(list: [string, string][]) {
  return `<table style="border-collapse:collapse;width:100%;margin-top:1rem">${list
    .map(
      ([label, value]) =>
        `<tr><th style="padding:8px 12px;border:1px solid #ddd;text-align:left;vertical-align:top;width:40%">${escapeHtml(label)}</th><td style="padding:8px 12px;border:1px solid #ddd;white-space:pre-wrap">${escapeHtml(value)}</td></tr>`,
    )
    .join('')}</table>`;
}

const plain = (list: [string, string][]) =>
  list.map(([label, value]) => `${label}: ${value}`).join('\n');

/** Ilmoitus yritykselle. Vastaus menee suoraan asiakkaalle (replyTo). */
export function ulkomaatBusinessEmail(
  data: UlkomaatRequest,
  id: string,
  config: UlkomaatConfig = ulkomaatConfig,
): MailMessage {
  const list = rows(data, config);
  const intro = 'Uusi tarjouspyyntö ulkomaankuljetuksesta (konttikuljetus Suomesta Eurooppaan).';
  return {
    from: `"MP-Logistiikka ulkomaankuljetukset" <${BUSINESS_ADDRESS}>`,
    to: BUSINESS_ADDRESS,
    replyTo: { name: data.name, address: data.email },
    messageId: `<ulkomaat-${id}@mp-logistiikka.fi>`,
    subject: `Ulkomaankuljetus: ${bikeSummary(data)} → ${data.city}, ${data.country}`,
    text: `${intro}\n\n${plain(list)}\n\nPyynnön tunnus: ${id}\nVastaa tähän viestiin asiakkaalle.`,
    html: `<div style="font-family:sans-serif;max-width:600px"><h2 style="color:#E85D1A">Ulkomaankuljetuksen tarjouspyyntö</h2><p>${escapeHtml(intro)}</p>${table(list)}<p style="margin-top:1rem">Pyynnön tunnus: ${escapeHtml(id)}</p><p>Vastaa tähän viestiin asiakkaalle.</p></div>`,
  };
}

/** Kuittaus asiakkaalle: lyhyt yhteenveto ja tieto, ettei pyyntö ole vielä tilaus. */
export function ulkomaatCustomerEmail(data: UlkomaatRequest, id: string): MailMessage {
  const summary: [string, string][] = [
    ...data.bikes.map((bike, index): [string, string] => [
      data.bikes.length > 1 ? `Pyörä ${index + 1}` : 'Pyörä',
      bike.bike,
    ]),
    ['Määränpää', `${data.city}, ${data.country}`],
    ['Toivottu ajankohta', `${data.timing} (${TIMING_TYPES[data.timingType].toLowerCase()})`],
  ];
  const lines = [
    `Hei ${data.name},`,
    'kiitos tarjouspyynnöstäsi! Olemme vastaanottaneet sen ja lähetämme sinulle kiinteän hinnan ja arvioidun toimitusajan.',
    'Tämä pyyntö ei ole vielä tilaus. Tilaus vahvistetaan vasta, kun olet hyväksynyt tarjouksen ja maksanut ennakkomaksun.',
  ];
  const contact = 'Jos sinulla on kysyttävää, vastaa tähän viestiin tai soita 050 354 7763.';
  return {
    from: `"MP-Logistiikka" <${BUSINESS_ADDRESS}>`,
    to: { name: data.name, address: data.email },
    replyTo: { name: 'MP-Logistiikka', address: BUSINESS_ADDRESS },
    messageId: `<ulkomaat-${id}-kuittaus@mp-logistiikka.fi>`,
    subject: 'Tarjouspyyntö vastaanotettu – MP-Logistiikka',
    text: `${lines.join('\n\n')}\n\n${plain(summary)}\n\n${contact}\n\nTerveisin,\nMP-Logistiikka\nmp-logistiikka.fi · Y-tunnus: 3163260-9`,
    html: `<div style="font-family:sans-serif;max-width:600px">${lines.map((line) => `<p>${escapeHtml(line)}</p>`).join('')}${table(summary)}<p style="margin-top:1rem">${escapeHtml(contact)}</p><p>Terveisin,<br><strong>MP-Logistiikka</strong></p><p style="color:#999;font-size:0.8em">MP-Logistiikka · Riihimäki · mp-logistiikka.fi · Y-tunnus: 3163260-9</p></div>`,
  };
}
