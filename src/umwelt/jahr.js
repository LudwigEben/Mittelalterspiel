// Jahreslauf: Jahreszeit, Laub, Grundtemperatur. Die Jahreszeiten sind gerafft und laufen mit der
// Spielzeit (CONFIG.jahr.jahreszeitStunden). Die Tageslänge folgt dem Jahresanteil (siehe tageslauf.js).
import { CONFIG } from '../config.js';
import { glattstufe } from '../kern/rauschen.js';

export const JAHRESZEITEN = { fruehling: 'Frühling', sommer: 'Sommer', herbst: 'Herbst', winter: 'Winter' };
const FOLGE = ['fruehling', 'sommer', 'herbst', 'winter'];

export function erzeugeJahr(tageslauf) {
  const J = CONFIG.jahr, G = J.grenzen;
  const w = { anteil: 0, jahreszeit: 'fruehling', name: 'Frühling', fortschritt: 0, laub: 1, herbst: 0, gruen: 1, tempBasis: 10, jahr: 1 };

  function jahreszeitBei(f) {
    return f >= G.winter || f < G.fruehling ? 'winter' : f < G.sommer ? 'fruehling' : f < G.herbst ? 'sommer' : 'herbst';
  }
  function berechne() {
    const f = tageslauf.jahresanteil();
    w.anteil = f;
    w.jahreszeit = jahreszeitBei(f);
    w.name = JAHRESZEITEN[w.jahreszeit];
    const beginn = G[w.jahreszeit], seit = ((f - beginn) % 1 + 1) % 1;
    w.fortschritt = seit / 0.25;
    w.jahr = 1 + Math.floor((J.startAnteil + (tageslauf.zustand.stunden - CONFIG.zeit.startStunde + (tageslauf.zustand.versatz || 0)) / (4 * J.jahreszeitStunden)));
    // Laub: treibt im Frühling aus, färbt sich im Herbst und fällt bis zum Winter
    const austrieb = glattstufe(G.fruehling + 0.02, G.fruehling + 0.12, f);
    const fall = glattstufe(G.herbst + 0.12, G.winter - 0.01, f);
    w.laub = f < G.fruehling || f >= G.winter ? 0 : austrieb * (1 - fall);
    w.herbst = glattstufe(G.herbst - 0.01, G.herbst + 0.12, f) * (f < G.winter ? 1 : 0);
    // Grün der Wiesen: frisch im Frühling, satt im Sommer, fahl im Herbst und Winter
    w.gruen = f < G.fruehling || f >= G.winter ? 0.25 : Math.min(glattstufe(G.fruehling, G.fruehling + 0.1, f), 1 - 0.75 * glattstufe(G.herbst + 0.05, G.winter, f));
    w.tempBasis = J.tempMittel + J.tempHub * Math.cos(2 * Math.PI * (f - J.tempWaermster));
    w.sommerlich = 0.5 + 0.5 * Math.cos(2 * Math.PI * (f - J.tempWaermster));   // 0 tiefer Winter … 1 Hochsommer
    return w;
  }
  berechne();

  // Stunden bis zum Beginn der nächsten Jahreszeit (für den Zeitraffer und zum Testen)
  function stundenBisWechsel() {
    const f = w.anteil, i = FOLGE.indexOf(w.jahreszeit), naechste = G[FOLGE[(i + 1) % 4]];
    return ((((naechste - f) % 1) + 1) % 1) * 4 * J.jahreszeitStunden;
  }

  return { werte: w, aktualisiere: berechne, stundenBisWechsel, jahreszeitBei };
}
