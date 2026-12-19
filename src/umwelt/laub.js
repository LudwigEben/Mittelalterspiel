// Herbstlaub (Mega-Auftrag N1): ein gemeinsames Modell je Laubbaum für die Krone (src/welt/baeume.js), die fallenden
// Blätter (Erweiterung „feinheiten“) und die Laubschicht am Boden (Erweiterung „laubschicht“, Boden-Shader).
// - Die Krone färbt sich im ersten Teil des Herbsts und verliert danach Karte für Karte ihr Laub; jeder Baum mit
//   eigenem Zufallswert h (als Attribut an die Grafikkarte, so rechnen Krone und CPU gleich). Am Herbstende ist jeder
//   Laubbaum kahl.
// - Was die Krone verliert, liegt am Boden: Krone + Boden = 1 im Herbst. Im Winter deckt der Schnee die Schicht, im
//   Frühling taut sie nass heraus und vergeht bis zum Sommerbeginn, während der Baum wieder austreibt.
// Stellschrauben: CONFIG.laub (src/config/laub.js); Jahreszeiten: CONFIG.jahr.grenzen.
import * as THREE from 'three';
import { CONFIG } from '../config.js';
import { BAUMARTEN } from '../daten/baeume.js';

const klemme = (v, a, b) => Math.max(a, Math.min(b, v));
const glatt = (a, b, x) => { const t = klemme((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };

// Zufallswert 0 … 1 je Baum aus seinem Standort (ganzzahlig gerechnet: auf jedem Gerät gleich)
export function baumHash(x, z) {
  let h = Math.imul(Math.round(x * 10), 73856093) ^ Math.imul(Math.round(z * 10), 19349663);
  h = Math.imul(h ^ (h >>> 13), 0x5bd1e995); h ^= h >>> 15; h = Math.imul(h, 0x27d4eb2d); h ^= h >>> 16;
  return (h >>> 0) / 4294967296;
}
export const hashVon = (b) => (b.laubHash !== undefined ? b.laubHash : (b.laubHash = baumHash(b.x, b.z)));

// Kahlheit (NATUR.uKahl) und Herbstfärbung (NATUR.uHerbst) aus dem Jahreslauf (jahr.werte)
export function naturWerte(j) {
  const G = CONFIG.jahr.grenzen, L = CONFIG.laub, f = j.anteil;
  const imHerbst = f >= G.herbst && f < G.winter, imWinter = f >= G.winter || f < G.fruehling;
  const herbst = imHerbst ? glatt(G.herbst + L.faerbenAb, G.herbst + L.faerbenBis, f) : 0;
  const kahl = imHerbst ? glatt(G.herbst + L.fallenAb, G.winter + L.fallenBis, f) : imWinter ? 1 : 1 - Math.min(1, j.laub * 1.4);
  // Knospen: im Frühling am kahlen Gezweig, bevor die Blätter kommen
  const knospen = f >= G.fruehling && f < G.sommer ? klemme(kahl * 2, 0, 1) * glatt(G.fruehling, G.fruehling + 0.03, f) : 0;
  return { herbst, kahl, knospen };
}

// Anteil der Laubkarten, die einem Baum mit Zufallswert h bei Kahlheit k fehlen (wie im Shader der Krone)
export const fallAnteil = (k, h) => klemme(k * 1.35 - h * 0.35, 0, 1);
// Färbung 0 (grün) … 1 (Herbstfarbe) wie im Shader der Krone
export const faerbung = (herbst, h, verzug) => glatt(verzug + h * 0.35, verzug + h * 0.35 + 0.45, herbst);

// Laubmenge eines Baums an der Krone (0 … 1); Nadelbäume behalten ihr Grün
export function krone(b, natur) {
  const A = BAUMARTEN[b.sorte];
  if (!A || A.nadel) return 1;
  return 1 - fallAnteil(natur.kahl, hashVon(b));
}
// Laubmenge am Boden unter einem Baum (0 … 1): im Herbst das, was die Krone verloren hat, im Winter alles, im Frühling
// vergehend, im Sommer nichts
export function boden(b, natur, j) {
  const A = BAUMARTEN[b.sorte];
  if (!A || A.nadel) return 0;
  const G = CONFIG.jahr.grenzen, L = CONFIG.laub, f = j.anteil;
  if (f >= G.herbst && f < G.winter) return fallAnteil(natur.kahl, hashVon(b));
  if (f >= G.winter || f < G.fruehling) return 1;
  return 1 - glatt(G.fruehling + L.vergehtAb, G.fruehling + L.vergehtBis, f);
}
// Halbmesser der Laubschicht (m): nach dem Halbmesser der Krone
export const schichtRadius = (b) => { const A = BAUMARTEN[b.sorte]; return (A && A.kroneR ? A.kroneR : 3) * b.groesse * CONFIG.laub.schichtRadius; };

// Farben (linear): Sommerlaub der Art, Herbstfarbe (r: Zufall des Blatts) und Farbe, die die Krone gerade trägt
const SOMMER = new THREE.Color(0x40682a), HELL = 0.3 * SOMMER.r + 0.55 * SOMMER.g + 0.15 * SOMMER.b, T1 = new THREE.Color(), T2 = new THREE.Color(), T3 = new THREE.Color();
export function herbstFarbe(A, r, aus = new THREE.Color()) {
  T1.set(A.herbst ? A.herbst[0] : 0xb08030); T2.set(A.herbst ? A.herbst[1] : 0x805020);
  const s = glatt(0.25, 0.75, r);
  return aus.copy(T1).lerp(T2, s).multiplyScalar(0.3 + HELL * 6);
}
export function sommerFarbe(A, aus = new THREE.Color()) {
  const t = A.laubTon || [1, 1, 1];
  return aus.setRGB(SOMMER.r * t[0], SOMMER.g * t[1], SOMMER.b * t[2], THREE.LinearSRGBColorSpace);
}
// Farbe eines Blatts der Krone (Zufall r) beim Stand natur: grün bis Herbstfarbe, wie im Shader der Krone
export function blattFarbe(b, natur, r, aus = new THREE.Color()) {
  const A = BAUMARTEN[b.sorte];
  if (!A) return aus.setRGB(0.3, 0.3, 0.2);
  const w = faerbung(natur.herbst, hashVon(b), A.herbstVerzug || 0);
  sommerFarbe(A, aus);
  return aus.lerp(herbstFarbe(A, r, T3), w);
}
