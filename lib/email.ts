import nodemailer from 'nodemailer';
import { KUNTORAPORTTI_ENABLED } from './features';
import { escapeHtml } from './group-transport/email';

export interface OrderEmailData {
  name: string;
  email: string;
  phone: string;
  origin: string;
  destination: string;
  date: string;
  bikeType: string;
  notes?: string;
  estimatedPrice?: number | string;
  kuntoraportti?: string;
  /** 'order' = vahvistettu tilaus laskurin kautta, 'quote' = tarjouspyyntö. */
  mode?: 'quote' | 'order';
}

const bikeLabels: Record<string, string> = {
  scooter: 'Mopo/Skootteri',
  standard: 'Vakio',
  large: 'Iso / Strike',
};

function createTransporter(timeouts: { connectionTimeout?: number; greetingTimeout?: number; socketTimeout?: number } = {}) {
  return nodemailer.createTransport({
    host: process.env.SMTP_HOST || 'posti.zoner.fi',
    port: Number(process.env.SMTP_PORT) || 465,
    secure: true,
    auth: {
      user: process.env.SMTP_USER,
      pass: process.env.SMTP_PASS,
    },
    // Palvelimen varmenne tarkistetaan (Node.js:n oletus): varmenteen on oltava voimassa ja
    // vastattava SMTP_HOST-palvelinnimeä.
    ...timeouts,
  });
}

/** Viestien osoitteet. */
const ORDER_FROM_ADDRESS = 'info@mp-logistiikka.fi';
const ORDER_TO_ADDRESS = 'info@mp-logistiikka.fi';

/**
 * Muodostaa tilauksen tai tarjouspyynnön viestit (yritykselle ja asiakkaalle) lähettämättä niitä.
 * Asiakkaan syöte käsitellään HTML:ssä turvallisesti (escapeHtml); viestien teksti on ennallaan.
 */
export function orderEmails(
  data: OrderEmailData,
  timestamp = new Date().toLocaleString('fi-FI', { timeZone: 'Europe/Helsinki' }),
) {
  const { name, email, origin, destination, date, estimatedPrice, kuntoraportti, mode } = data;
  const isOrder = mode === 'order';
  const bikeLabel = bikeLabels[data.bikeType] ?? data.bikeType;
  const fromAddress = ORDER_FROM_ADDRESS;
  const toAddress = ORDER_TO_ADDRESS;
  const e = {
    name: escapeHtml(name),
    email: escapeHtml(email),
    phone: escapeHtml(data.phone),
    origin: escapeHtml(origin),
    destination: escapeHtml(destination),
    date: escapeHtml(date),
    bikeLabel: escapeHtml(bikeLabel),
    notes: data.notes ? escapeHtml(data.notes) : '',
    kuntoraportti: kuntoraportti ? escapeHtml(kuntoraportti) : '',
    estimatedPrice:
      estimatedPrice === undefined || estimatedPrice === '' ? '' : escapeHtml(String(estimatedPrice)),
    timestamp: escapeHtml(timestamp),
  };

  // Internal notification to business
  const business = {
    from: `"MP-Logistiikka ${isOrder ? 'tilaukset' : 'tarjouspyynnöt'}" <${fromAddress}>`,
    to: toAddress,
    // Reply goes to the customer, not back into this same inbox.
    replyTo: { name, address: email },
    subject: `🏍️ ${isOrder ? 'Uusi tilaus' : 'Uusi tarjouspyyntö'}: ${origin} → ${destination} (${date})`,
    html: `
      <div style="font-family:sans-serif;max-width:600px;margin:0 auto">
        <h2 style="color:#E85D1A">${isOrder ? 'Uusi kuljetustilaus' : 'Uusi tarjouspyyntö'} – MP-Logistiikka</h2>
        <table style="border-collapse:collapse;width:100%;margin-top:1rem">
          <tr style="background:#f9f9f9">
            <td style="padding:10px 12px;border:1px solid #ddd;font-weight:600;width:40%">Asiakas</td>
            <td style="padding:10px 12px;border:1px solid #ddd">${e.name}</td>
          </tr>
          <tr>
            <td style="padding:10px 12px;border:1px solid #ddd;font-weight:600">Sähköposti</td>
            <td style="padding:10px 12px;border:1px solid #ddd"><a href="mailto:${e.email}">${e.email}</a></td>
          </tr>
          <tr style="background:#f9f9f9">
            <td style="padding:10px 12px;border:1px solid #ddd;font-weight:600">Puhelin</td>
            <td style="padding:10px 12px;border:1px solid #ddd"><a href="tel:${e.phone}">${e.phone}</a></td>
          </tr>
          <tr>
            <td style="padding:10px 12px;border:1px solid #ddd;font-weight:600">Reitti</td>
            <td style="padding:10px 12px;border:1px solid #ddd">${e.origin} → ${e.destination}</td>
          </tr>
          <tr style="background:#f9f9f9">
            <td style="padding:10px 12px;border:1px solid #ddd;font-weight:600">Kuljetuspäivä</td>
            <td style="padding:10px 12px;border:1px solid #ddd">${e.date}</td>
          </tr>
          <tr>
            <td style="padding:10px 12px;border:1px solid #ddd;font-weight:600">Pyörätyyppi</td>
            <td style="padding:10px 12px;border:1px solid #ddd">${e.bikeLabel}</td>
          </tr>
          <tr style="background:#f9f9f9">
            <td style="padding:10px 12px;border:1px solid #ddd;font-weight:600">Arvioitu hinta</td>
            <td style="padding:10px 12px;border:1px solid #ddd;color:#E85D1A;font-size:1.2em"><strong>${e.estimatedPrice ? `${e.estimatedPrice} €` : '–'}</strong></td>
          </tr>
          ${KUNTORAPORTTI_ENABLED ? `
          <tr>
            <td style="padding:10px 12px;border:1px solid #ddd;font-weight:600">Kuntoraportti</td>
            <td style="padding:10px 12px;border:1px solid #ddd">${e.kuntoraportti || '–'}</td>
          </tr>` : ''}
          <tr style="background:#f9f9f9">
            <td style="padding:10px 12px;border:1px solid #ddd;font-weight:600">Lisätiedot</td>
            <td style="padding:10px 12px;border:1px solid #ddd">${e.notes || '–'}</td>
          </tr>
        </table>
        <p style="margin-top:1.5rem;padding:12px;background:#fff8f0;border-left:3px solid #E85D1A;font-size:0.9em">
          Vastaa tähän sähköpostiin suoraan – reply-to on asetettu asiakkaan osoitteeseen.
        </p>
        <p style="color:#999;font-size:0.8em;margin-top:1rem">${isOrder ? 'Tilaus' : 'Tarjouspyyntö'} saapui mp-logistiikka.fi-sivustolta ${e.timestamp}<br>MP-Logistiikka · Y-tunnus: 3163260-9</p>
      </div>
    `,
  };

  // Confirmation email to customer
  const customer = {
    from: `"MP-Logistiikka" <${fromAddress}>`,
    to: email,
    bcc: toAddress,
    subject: isOrder
      ? 'Tilausvahvistus – MP-Logistiikka 🏍️'
      : 'Tarjouspyyntö vastaanotettu – MP-Logistiikka 🏍️',
    html: `
      <div style="font-family:sans-serif;max-width:600px;margin:0 auto">
        <h2 style="color:#E85D1A">${isOrder ? 'Kiitos tilauksestasi!' : 'Kiitos tarjouspyynnöstäsi!'}</h2>
        <p>Hei ${e.name},</p>
        <p>${
          isOrder
            ? 'Olemme vastaanottaneet kuljetustilauksesi. Otamme sinuun yhteyttä pian vahvistaaksemme kuljetuksen.'
            : 'Olemme vastaanottaneet tarjouspyyntösi. Otamme sinuun yhteyttä pian ja lähetämme tarjouksen kuljetuksesta.'
        }</p>
        <div style="background:#f9f9f9;border-radius:6px;padding:1.25rem;margin:1.5rem 0">
          <p style="margin:0 0 0.5rem"><strong>Reitti:</strong> ${e.origin} → ${e.destination}</p>
          <p style="margin:0 0 0.5rem"><strong>Toivottu päivä:</strong> ${e.date}</p>
          <p style="margin:0 0 0.5rem"><strong>Pyörätyyppi:</strong> ${e.bikeLabel}</p>
          ${KUNTORAPORTTI_ENABLED && kuntoraportti ? `<p style="margin:0 0 0.5rem"><strong>Kuntoraportti:</strong> ${e.kuntoraportti}</p>` : ''}
          ${e.estimatedPrice ? `<p style="margin:0;color:#E85D1A;font-size:1.1em"><strong>Arvioitu hinta: ${e.estimatedPrice} €</strong></p>` : ''}
        </div>
        <p>Jos sinulla on kysyttävää, vastaa tähän sähköpostiin tai ota yhteyttä:</p>
        <p>Voit myös soittaa suoraan: <a href="tel:+358503547763">+358 50 354 7763</a></p>
        <p style="margin-top:2rem">Terveisin,<br><strong>MP-Logistiikka</strong></p>
        <hr style="border:none;border-top:1px solid #eee;margin:2rem 0">
        <p style="color:#999;font-size:0.8em">MP-Logistiikka · Riihimäki · mp-logistiikka.fi · Y-tunnus: 3163260-9</p>
      </div>
    `,
  };

  return { business, customer };
}

/**
 * Lähettää tilauksen tai tarjouspyynnön. Yrityksen viestin on mentävä perille: jos se
 * epäonnistuu, heitetään virhe eikä asiakkaalle lähetetä kuittausta. Jos vain asiakkaan
 * kuittaus epäonnistuu, pyyntö on jo yrityksellä: virhe kirjataan lokiin ilman
 * henkilötietoja eikä lähetystä hylätä.
 */
export async function sendOrderEmail(data: OrderEmailData): Promise<{ customerConfirmed: boolean }> {
  const transporter = createTransporter();

  try {
    await transporter.verify();
  } catch (error) {
    console.error('SMTP connection error:', error);
    throw new Error('Email service configuration error');
  }

  const { business, customer } = orderEmails(data);

  try {
    await transporter.sendMail(business);
    console.log('[email] Internal notification sent');
  } catch (error) {
    console.error('[email] Internal notification FAILED', (error as { code?: string })?.code ?? '');
    throw error;
  }

  try {
    await transporter.sendMail(customer);
    console.log('[email] Customer confirmation sent');
    return { customerConfirmed: true };
  } catch (error) {
    console.error('[email] Customer confirmation FAILED', (error as { code?: string })?.code ?? '');
    return { customerConfirmed: false };
  }
}

/** Separate business-only notification; the existing order flow stays unchanged. */
export async function sendGroupTransportEmail(
  data: import('./group-transport/validation').Registration,
  id: string,
) {
  const { groupTransportEmail } = await import('./group-transport/email');
  // Limit failures without changing the transport settings used by order emails.
  const transporter = createTransporter({
    connectionTimeout: 10000,
    greetingTimeout: 10000,
    socketTimeout: 20000,
  });
  try {
    const result = await transporter.sendMail(groupTransportEmail(data, id));
    if (!result.accepted?.includes('info@mp-logistiikka.fi'))
      throw Object.assign(new Error('Recipient was not accepted'), { responseCode: 550 });
  } finally {
    transporter.close();
  }
}
