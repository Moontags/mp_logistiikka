/**
 * Ominaisuusliput. Piilottavat keskeneräiset palvelut käyttöliittymästä
 * poistamatta niiden koodia.
 */

/**
 * Kuntoraportti-lisäpalvelu. Kun false, kuntoraporttia ei näytetä missään
 * (navigaatio, tilauslomake, sopimusehdot) eikä sitä lähetetä sähköposteissa.
 * Aseta true kun palvelu otetaan käyttöön.
 */
export const KUNTORAPORTTI_ENABLED = false;

/**
 * Vanhat ulkomaan kuljetusten alasivut (/ulkomaat/hinnoittelu ja artikkelit).
 * Kun false, sivut ohjataan etusivulle ja linkit piilotetaan hinnastosta ja sivukartasta.
 * Uuden /ulkomaat-palvelusivun näkyvyys on tiedostossa lib/ulkomaat-config.ts.
 * Piilotettu 12/2026: ei toteutuneita kuljetuksia, tarjousten teko vie aikaa.
 */
export const ULKOMAAT_ENABLED = false;

/**
 * Yhteiskuljetuksen ennakkoilmoitus (/yhteiskuljetus ja /api/yhteiskuljetus).
 * Kun false, sivu ohjataan etusivulle, lomakkeen API palauttaa 404 ja linkit
 * piilotetaan navigaatiosta, footerista, etusivulta ja laskurista.
 * Piilotettu 12/2026 samasta syystä kuin ulkomaat.
 */
export const YHTEISKULJETUS_ENABLED = false;
