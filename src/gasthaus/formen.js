// Kleine Formen des Gasthauses (Nebenzweig gasthaus): Fässer, Gefäße, Möbelteile. Alle Formen entstehen im eigenen
// Koordinatensystem (Boden bei y = 0, Mitte bei x = z = 0) und werden vom Bau gedreht und versetzt.
import * as THREE from 'three';

const P = Math.PI;
export const box = (sx, sy, sz, x = 0, y = 0, z = 0, ry = 0, seg = [1, 1, 1]) => {
  const q = new THREE.BoxGeometry(sx, sy, sz, seg[0], seg[1], seg[2]);
  if (ry) q.rotateY(ry);
  return q.translate(x, y, z);
};
export const walze = (r0, r1, h, x = 0, y = 0, z = 0, n = 8, offen = false) => new THREE.CylinderGeometry(r0, r1, h, n, 1, offen).translate(x, y, z);
export const kugel = (r, x = 0, y = 0, z = 0, sx = 1, sy = 1, sz = 1, b = 8, h = 6) => new THREE.SphereGeometry(r, b, h).scale(sx, sy, sz).translate(x, y, z);
const v2 = (pkte) => pkte.map(([r, y]) => new THREE.Vector2(r, y));
export const drehkoerper = (pkte, n = 10) => new THREE.LatheGeometry(v2(pkte), n);

// Fass: bauchiger Körper aus Dauben (Profil), Böden, Reifen aus Holz (gebundene Ruten). r: Radius an den Böden,
// bauch: Zuschlag in der Mitte, h: Höhe. Liefert { koerper, reifen, boden } (für unterschiedliche Lagen)
export function fass(r = 0.27, bauch = 0.06, h = 0.82, n = 12) {
  const R = (y) => r + bauch * Math.sin(P * y / h);
  const pkte = [];
  for (let i = 0; i <= 8; i++) { const y = (h * i) / 8; pkte.push([R(y), y]); }
  const koerper = drehkoerper(pkte, n);
  const reifen = [];
  for (const a of [0.07, 0.17, 0.83, 0.93]) reifen.push(walze(R(a * h) + 0.008, R(a * h) + 0.008, 0.045, 0, a * h, 0, n, true));
  const boden = [walze(r - 0.012, r - 0.012, 0.012, 0, h - 0.035, 0, n), walze(r - 0.012, r - 0.012, 0.012, 0, 0.035, 0, n)];
  return { koerper, reifen, boden, R };
}

// Krug aus Irdenware: Standboden, Bauch, Hals mit Lippe, Henkel. h: Gesamthöhe
export function krug(h = 0.24) {
  const s = h / 0.24;
  const pkte = [[0.0, 0], [0.05, 0], [0.058, 0.01], [0.082, 0.07], [0.086, 0.11], [0.075, 0.16], [0.05, 0.2], [0.045, 0.225], [0.05, 0.24], [0.043, 0.24]].map(([r, y]) => [r * s, y * s]);
  const leib = drehkoerper(pkte, 10);
  const henkel = new THREE.TorusGeometry(0.05 * s, 0.011 * s, 4, 8, P).rotateZ(-P / 2).translate(0.075 * s, 0.155 * s, 0);
  return [leib, henkel];
}
// Becher aus Irdenware (leicht bauchig) oder Holz (gerade Dauben)
export function becher(h = 0.11, holz = false) {
  const s = h / 0.11;
  const pkte = holz
    ? [[0, 0], [0.034, 0], [0.036, 0.005], [0.04, 0.11], [0.034, 0.11], [0.032, 0.012], [0, 0.012]]
    : [[0, 0], [0.028, 0], [0.032, 0.012], [0.04, 0.05], [0.038, 0.09], [0.041, 0.11], [0.034, 0.11], [0.032, 0.09], [0.033, 0.05], [0, 0.015]];
  return drehkoerper(pkte.map(([r, y]) => [r * s, y * s]), 9);
}
// Rippenbecher aus Waldglas: Fuß, konische Wandung mit Rippen (für das durchscheinende Material)
export function rippenbecher(h = 0.12) {
  const teile = [drehkoerper([[0, 0], [0.032, 0], [0.034, 0.006], [0.026, 0.014], [0.03, 0.03], [0.042, h], [0.039, h], [0.027, 0.032], [0, 0.03]], 12)];
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * 2 * P;
    teile.push(new THREE.CylinderGeometry(0.0045, 0.0035, h * 0.62, 4).rotateX(-0.12).translate(0, h * 0.5, 0.034).rotateY(a));
  }
  return teile;
}
// Trinkhorn mit Fuß aus Holz
export function trinkhorn() {
  const pkte = [];
  for (let i = 0; i <= 8; i++) { const t = i / 8; pkte.push([0.006 + 0.034 * t * t, t * 0.26]); }
  const horn = drehkoerper(pkte, 8).rotateZ(1.1).translate(0.06, 0.03, 0);
  return [horn, walze(0.02, 0.026, 0.03, -0.02, 0.015, 0, 7)];
}
// Gedrechselte Holzschale
export const schale = (r = 0.085) => drehkoerper([[0, 0], [r * 0.55, 0], [r * 0.62, 0.008], [r, r * 0.42], [r * 0.93, r * 0.45], [r * 0.56, r * 0.12], [0, r * 0.1]], 10);
// Holzlöffel: Laffe und Stiel (liegt entlang x)
export const loeffel = () => [kugel(0.022, 0, 0.008, 0, 1.3, 0.35, 0.9, 7, 4), box(0.15, 0.008, 0.011, 0.085, 0.01, 0)];
// Brotlaib, Käselaib mit Anschnitt
export const brot = (r = 0.12) => kugel(r, 0, r * 0.4, 0, 1, 0.55, 0.8, 9, 6);
export const kaese = () => new THREE.CylinderGeometry(0.1, 0.1, 0.07, 10, 1, false, 0.4, 2 * P - 0.8).translate(0, 0.035, 0);
// Holzteller (Brettchen)
export const brettchen = () => box(0.24, 0.015, 0.17, 0, 0.0075, 0);
// Talglicht auf einem eisernen Halter (Dorn auf einem Teller); die Flamme liefert der Bau getrennt
export const talglicht = () => [walze(0.045, 0.05, 0.012, 0, 0.006, 0, 8), walze(0.006, 0.006, 0.06, 0, 0.04, 0, 5), walze(0.017, 0.019, 0.085, 0, 0.11, 0, 7)];
// Tonlampe (flache Schale mit Schnauze), Docht oben
export const tonlampe = () => [drehkoerper([[0, 0], [0.045, 0], [0.055, 0.02], [0.052, 0.035], [0.02, 0.04], [0, 0.04]], 9), box(0.05, 0.022, 0.03, 0.055, 0.022, 0)];
// Messer (liegt entlang x)
export const messer = () => [box(0.14, 0.008, 0.024, 0.07, 0.004, 0), box(0.09, 0.016, 0.02, -0.045, 0.008, 0)];
// Sack aus grobem Leinen
export const sack = (h = 0.62) => drehkoerper([[0, 0], [0.2, 0.01], [0.25, 0.12], [0.24, h * 0.62], [0.17, h * 0.86], [0.07, h * 0.94], [0.05, h], [0, h]], 9);
// Korb aus Weidengeflecht
export const korb = () => drehkoerper([[0, 0], [0.17, 0], [0.2, 0.05], [0.23, 0.3], [0.215, 0.3], [0.185, 0.06], [0, 0.03]], 12);
// Schinken (geräuchert, hängt an der Spitze)
export const schinken = () => kugel(0.12, 0, -0.2, 0, 0.75, 1.35, 0.6, 8, 6);
export const wurst = (l = 0.32) => new THREE.CylinderGeometry(0.022, 0.022, l, 6).translate(0, -l / 2, 0);
// Kessel (Bronze oder Eisen) mit Bügel
export function kessel(r = 0.22) {
  return [new THREE.SphereGeometry(r, 10, 7, 0, 2 * P, P * 0.3, P * 0.7).translate(0, r * 0.85, 0), new THREE.TorusGeometry(r * 0.9, 0.008, 4, 12, P).translate(0, r * 1.55, 0)];
}
// Kugeltopf aus Irdenware
export const kugeltopf = (r = 0.12) => [kugel(r, 0, r * 0.85, 0, 1, 0.92, 1, 9, 7), walze(r * 0.72, r * 0.6, 0.035, 0, r * 1.78, 0, 9)];
// Reisigbesen (steht an der Wand)
export const besen = () => [walze(0.015, 0.017, 1.3, 0, 0.75, 0, 5), new THREE.ConeGeometry(0.1, 0.38, 7, 1, true).rotateX(P).translate(0, 0.19, 0)];
// Eimer aus Dauben mit Bügel
export const eimer = () => [walze(0.15, 0.12, 0.26, 0, 0.13, 0, 9), new THREE.TorusGeometry(0.15, 0.007, 4, 10, P).translate(0, 0.27, 0)];
// Kranz aus Zweigen (Hauszeichen): Ring und Laubbüschel
export function kranz(r = 0.26) {
  const teile = [new THREE.TorusGeometry(r, 0.035, 5, 14)];
  for (let i = 0; i < 14; i++) {
    const a = (i / 14) * 2 * P;
    teile.push(new THREE.SphereGeometry(0.06, 5, 4).scale(1.5, 0.9, 0.7).rotateZ(a + 0.5).translate(Math.cos(a) * r, Math.sin(a) * r, (i % 2 ? 0.02 : -0.02)));
  }
  return teile;
}
