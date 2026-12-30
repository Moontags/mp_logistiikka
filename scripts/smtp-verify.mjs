// Tarkistaa SMTP-yhteyden ja palvelimen varmenteen lähettämättä viestejä.
// Käyttö projektin juuresta: node --env-file=.env.local scripts/smtp-verify.mjs
// Tulostaa palvelinnimen, portin ja tuloksen. Salasanaa ei tulosteta.
import nodemailer from 'nodemailer';

const host = process.env.SMTP_HOST || 'posti.zoner.fi';
const port = Number(process.env.SMTP_PORT) || 465;
const secret = process.env.SMTP_PASS;
const redact = (text) => (secret ? String(text).split(secret).join('***') : String(text));

console.log(`Palvelin: ${host}:${port} (TLS, varmenne tarkistetaan)`);
console.log(`Käyttäjätunnus asetettu: ${process.env.SMTP_USER ? 'kyllä' : 'ei'}`);
console.log(`Salasana asetettu: ${secret ? 'kyllä' : 'ei'}`);

// Samat asetukset kuin lib/email.ts:n createTransporter-funktiossa.
const transporter = nodemailer.createTransport({
  host,
  port,
  secure: true,
  auth: { user: process.env.SMTP_USER, pass: secret },
  connectionTimeout: 10000,
  greetingTimeout: 10000,
  socketTimeout: 20000,
});

try {
  // verify() avaa yhteyden, tarkistaa varmenteen ja kirjautuu, mutta ei lähetä viestiä.
  await transporter.verify();
  console.log('OK: yhteys, varmenne ja kirjautuminen toimivat.');
} catch (error) {
  console.error(`VIRHE (${error.code ?? 'tuntematon'}): ${redact(error.message)}`);
  if (/certificate|altnames|self.signed/i.test(error.message))
    console.error(
      'Varmenne ei kelpaa tälle palvelinnimelle. Tarkista SMTP_HOST (Zonerin ohjeen mukainen nimi).',
    );
  process.exitCode = 1;
} finally {
  transporter.close();
}
