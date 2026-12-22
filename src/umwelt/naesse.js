// Örtliche Nässe, Matsch und Pfützen (Mega-Auftrag N2): eine Rechnung für das Spiel (Bewegung, Spuren, Klang) und
// für den Boden- und Wegeshader (src/welt/boden.js). Grundlage sind die Werte des Wetters aus Stufe 2 (Bodennässe und
// Matsch wachsen mit dem Regen und trocknen nach Zeit, Sonne und Wind) und die Felder des Geländes (Mulde, Pfützenfeld;
// src/welt/gelaende.js). Stellschrauben: CONFIG.naesse.
import { CONFIG } from '../config.js';

const klemme = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const glatt = (a, b, x) => { const t = klemme((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const f = (x) => Number(x).toFixed(4);

// Nässe und Matsch an einer Stelle (0 … 1) aus den Werten des Wetters, dem Untergrund und der Mulde (−1 … 1)
export function nassLokal(bodenNass, art, mulde) {
  const C = CONFIG.naesse;
  return klemme(bodenNass * (C.nassFaktor[art] ?? 1) * (1 + C.mulde * mulde));
}
export function matschLokal(matsch, art, mulde) {
  const C = CONFIG.naesse;
  return klemme(matsch * (C.matschFaktor[art] ?? 0) * (1 + C.mulde * mulde));
}
// Schwelle im Pfützenfeld: sinkt mit der Nässe (die Pfützen wachsen mit der Regendauer), bei Starkregen auf Wegen weiter
export function pfuetzeSchwelle(nass, stark = 0, weg = 0) {
  const P = CONFIG.naesse.pfuetze;
  return 1 - klemme((nass - P.ab) / (1 - P.ab)) * P.reichweite - P.starkregen * stark * weg;
}
export const pfuetzeAnteil = (feld, schwelle) => glatt(schwelle, schwelle + CONFIG.naesse.pfuetze.rand, feld);
export const pfuetzeTiefe = (feld, schwelle) => Math.max(0, feld - schwelle) * CONFIG.naesse.pfuetze.tiefe;
// Starkregen 0 … 1 aus dem Regenfall des Wetters
export const starkregen = (regenfall) => glatt(0.7, 1, regenfall);

// Dieselben Formeln für die Shader (Konstanten aus der Konfiguration eingesetzt). Erwartet die Uniformen uBodenNass,
// uBodenMatsch, uBodenStark (src/welt/boden.js).
export function naesseGlsl() {
  const C = CONFIG.naesse, P = C.pfuetze, N = C.nassFaktor, M = C.matschFaktor;
  return /* glsl */ `
// (Mega-Auftrag N2, src/umwelt/naesse.js) örtliche Nässe, Matsch und Pfützen
float naesseLokal(float faktor, float mulde) { return clamp(uBodenNass * faktor * (1.0 + ${f(C.mulde)} * mulde), 0.0, 1.0); }
float matschLokal(float faktor, float mulde) { return clamp(uBodenMatsch * faktor * (1.0 + ${f(C.mulde)} * mulde), 0.0, 1.0); }
float pfuetzeSchwelle(float nass, float weg) { return 1.0 - clamp((nass - ${f(P.ab)}) / ${f(1 - P.ab)}, 0.0, 1.0) * ${f(P.reichweite)} - ${f(P.starkregen)} * uBodenStark * weg; }
float pfuetzeAnteil(float feld, float schwelle) { return smoothstep(schwelle, schwelle + ${f(P.rand)}, feld); }
#define NASS_GRAS ${f(N.gras)}
#define NASS_WALD ${f(N.waldboden)}
#define NASS_WEG ${f(N.weg)}
#define NASS_HOF ${f(N.hof)}
#define NASS_UFER ${f(N.ufer)}
#define NASS_SAND ${f(N.sand)}
#define NASS_FELS ${f(N.fels)}
#define MATSCH_GRAS ${f(M.gras)}
#define MATSCH_WALD ${f(M.waldboden)}
#define MATSCH_WEG ${f(M.weg)}
#define MATSCH_HOF ${f(M.hof)}
#define MATSCH_UFER ${f(M.ufer)}
`;
}

// Zustand an einer Stelle für das Spiel: Untergrund (ohne Wetter), Mulde, Pfützenfeld, Nässe, Nässe der Oberfläche (film,
// für die Haftung), Matsch, Pfütze (Anteil, Tiefe in m). gelaende: { grunduntergrund, nassFeld }, w: Zustand des Wetters
const FELD = { mulde: 0, feld: 0 };
export function bodenBei(gelaende, w, x, z, aus = {}) {
  const art = gelaende.grunduntergrund(x, z);
  gelaende.nassFeld(x, z, FELD);
  const weg = art === 'weg' || art === 'hof' ? 1 : 0;
  aus.art = art; aus.mulde = FELD.mulde; aus.feld = FELD.feld;
  aus.nass = nassLokal(w.bodenNass || 0, art, FELD.mulde);
  // (Nässe der Oberfläche für die Haftung: bei Regen auch auf Kuppen nass, darum ohne Mulde)
  aus.film = nassLokal(w.bodenNass || 0, art, 0);
  aus.matsch = matschLokal(w.matsch || 0, art, FELD.mulde);
  const hart = art === 'fels' || art === 'wasser' || art === 'eis';
  const s = pfuetzeSchwelle(aus.nass, starkregen(w.regenfall || 0), weg);
  aus.pfuetze = hart || (w.schneedecke || 0) > 0.3 ? 0 : pfuetzeAnteil(FELD.feld, s);
  aus.tiefe = aus.pfuetze > 0 ? pfuetzeTiefe(FELD.feld, s) : 0;
  return aus;
}

// Nässe stuft die vorhandenen Untergrundwerte ein (N2.2 d, keine zweite Regel daneben): Matsch nach dem Matsch an der
// Stelle (CONFIG.naesse.stufen.matsch: ab … voll), tiefere Pfützen wie Flachwasser nach ihrer Tiefe; flache Pfützen
// verlangsamen nicht. Liefert { werte, anteil } für CONFIG.untergrund oder null (dann gilt der Untergrund wie bisher).
export function stufeNass(untergrund, nb) {
  if (!nb || !nb.art || untergrund === 'flachwasser' || untergrund === 'schnee' || untergrund === 'eis') return null;
  const C = CONFIG.naesse, U = CONFIG.untergrund;
  // (eine Pfütze auf Matsch bremst wie der Matsch darunter, mindestens wie Flachwasser ihrer Tiefe: der stärkere Wert gilt)
  let wahl = null, staerkste = 0;
  if (nb.tiefe > C.pfuetze.flach) { const a = Math.min(1, nb.tiefe / CONFIG.wasser.schwimmTiefe); wahl = { werte: U.arten.flachwasser, anteil: a }; staerkste = U.arten.flachwasser.widerstand * a; }
  if (untergrund === 'matsch' || CONFIG.umwelt.matschBoden.includes(untergrund)) {
    const a = glatt(C.stufen.matsch[0], C.stufen.matsch[1], nb.matsch);
    if (a > 0.001 && U.arten.matsch.widerstand * a > staerkste) wahl = { werte: U.arten.matsch, anteil: a };
  }
  return wahl;
}

