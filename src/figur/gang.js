// Gemeinsamer Gang (Mega-Auftrag 5.2): Takt, Kopf, Armschwung und Drehung von Becken und Schultern, genutzt von der
// Spielfigur (src/figur/beine.js) und den Dorfbewohnern (src/dorf/bewegung.js). phase: 0 … 1 je Doppelschritt,
// Aufsetzen des rechten Fußes bei 0, des linken bei 0,5. gang: 0 … 1 (wie weit die Figur im Gang ist).
import { CONFIG } from '../config.js';

const mische = (a, b, t) => a + (b - a) * t;

// Kopf im Takt der Schritte: nick (rad, positiv: Kinn nach vorn und unten), hub (m, positiv: Kopf tiefer). Der Kopf
// folgt dem Aufsetzen um verzug; Werte je [Schleichen bzw. Gehen, Laufen, Sprint] aus K (Standard: Spielfigur)
export function kopfImGang(phase, gang, laufAnteil = 0, sprintAnteil = 0, K = CONFIG.figurdetail.bewegung.kopf, aus = {}) {
  const takt = Math.cos(4 * Math.PI * (phase - K.verzug));
  aus.nick = gang * mische(mische(K.nicken[0], K.nicken[1], laufAnteil), K.nicken[2], sprintAnteil) * takt;
  aus.hub = gang * mische(mische(K.hub[0], K.hub[1], laufAnteil), K.hub[2], sprintAnteil) * takt;
  return aus;
}

// Drehung von Becken und Schultergürtel um die Hochachse (Etappe F5): Das Becken folgt dem vorschwingenden Bein, die
// Schultern drehen gegenläufig mit den Armen. Liefert die Zielwerte (rad) für becken und schultern
export function rumpfImGang(phase, gang, laufAnteil = 0, sprintAnteil = 0, aus = {}) {
  const FB = CONFIG.figurdetail.bewegung, sP = Math.sin(2 * Math.PI * phase);
  const ampB = mische(FB.becken[0], FB.becken[1], laufAnteil) + FB.becken[2] * sprintAnteil;
  const ampS = mische(FB.schultern[0], FB.schultern[1], laufAnteil) + FB.schultern[2] * sprintAnteil;
  aus.becken = -ampB * sP * gang;
  aus.schultern = ampS * sP * gang;
  return aus;
}

// Armschwung gegen das Bein derselben Seite (seite +1 links, −1 rechts wie bei der Spielfigur): Winkel der Schulter um
// die Querachse, positiv nach vorn
export const armImGang = (phase, seite, amp) => seite * Math.sin(2 * Math.PI * phase) * amp;

// Beinwinkel beim Gehen nach der Recherche (experiment/notizen/figur-recherche.md, Abschnitt 1): Hüfte etwa 25° gebeugt
// beim Aufsetzen, etwa 10° gestreckt beim Abstoßen; Knie 5–10° beim Aufsetzen, 15–20° in der Belastung, etwa 60° im
// Schwung. ph: 0 … 1 für dieses Bein (Aufsetzen bei 0). Liefert { huefte, knie } (rad, Beugung positiv)
const glocke = (x, m, b) => { let d = x - m; d -= Math.round(d); return Math.exp(-(d / b) * (d / b)); };
export function beinImGang(ph, aus = {}) {
  aus.huefte = 0.135 + 0.3 * Math.cos(2 * Math.PI * (ph - 0.02));
  aus.knie = 0.09 + 0.22 * glocke(ph, 0.13, 0.07) + 0.95 * glocke(ph, 0.72, 0.12);
  return aus;
}
