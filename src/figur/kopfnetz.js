// Grundnetz des Kopfes aus den gemeinfreien Daten von MakeHuman (CC0 1.0, Nachweis in quellen/nachweise/figuren.json; erzeugt
// von werkzeuge/figuren/kopf-makehuman.mjs). Die Datei enthält die linke Hälfte in vier Feinheiten, dazu Formziele
// (Regler und Gesichtstypen des Baukastens, Frau, Alter, Kind) und Regungen (Lidschluss, Mund, Lächeln, Brauen).
// Hier werden sie gemischt, gespiegelt und auf Körpergröße gebracht; Augen, Brauen, Bart und Farben setzt gesicht.js.
import daten from '../../public/medien/modelle/kopf-makehuman.json';
import { hyp3 } from '../kern/mathe.js';

const STUFEN = ['hoch', 'mittel', 'niedrig', 'einfach'];
const lies = (Art, text) => { const b = atob(text), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return new Art(u.buffer); };
let D = null;
function lade() {
  if (D) return D;
  const e = daten.einheit;
  D = { ecken: Float64Array.from(lies(Int16Array, daten.ecken), (v) => v * e), auge: daten.auge, marken: daten.marken, wimper: daten.wimper, bis: daten.bis, formen: {}, netze: daten.netze.map((t) => lies(Uint16Array, t)),
    offen: lies(Uint8Array, daten.offen), lippe: lies(Uint8Array, daten.lippe), ohr: lies(Uint8Array, daten.ohr), nt: daten.huelle.nt, np: daten.huelle.np, huelle: Float64Array.from(lies(Int16Array, daten.huelle.r), (v) => v * e) };
  for (const [k, f] of Object.entries(daten.formen)) D.formen[k] = { i: lies(Uint16Array, f.i), d: Float64Array.from(lies(Int16Array, f.d), (v) => v * e), auge: f.auge, h: f.h ? Float64Array.from(lies(Int16Array, f.h), (v) => v * e) : null };
  // Verschiebung der Landmarken je Form (für die Regler)
  for (const f of Object.values(D.formen)) { f.marke = {}; for (const [m, k] of Object.entries(D.marken)) { const j = f.i.indexOf(k); f.marke[m] = j < 0 ? [0, 0, 0] : [f.d[j * 3], f.d[j * 3 + 1], f.d[j * 3 + 2]]; } }
  return D;
}

// Maße des Gesichts (Anteil der Körpergröße): m(marke) → [x, y, z], a: Auge [x, y, z, Halbmesser]
const MASSE = {
  augenAbstand: (m, a) => 2 * a[0], augenGroesse: (m, a) => a[3], nasenLaenge: (m) => m('wurzel')[1] - m('spitze')[1], nasenBreite: (m) => 2 * m('fluegel')[0],
  nasenTiefe: (m) => m('spitze')[2] - m('basis')[2], mundBreite: (m) => 2 * m('winkel')[0], kinnBreite: (m) => 2 * m('kinnSeite')[0],
};
// gewichte: { Formname: Anteil }; faktoren: { Maß: gewünschter Faktor }, erreicht über die Formen „Maß+“ und „Maß-“
function mische(gewichte, faktoren) {
  const { formen, ecken, marken, auge } = lade(), g = {};
  for (const [k, w] of Object.entries(gewichte)) if (w && formen[k]) g[k] = w;
  const marke = (m) => { const o = marken[m] * 3, p = [ecken[o], ecken[o + 1], ecken[o + 2]]; for (const [k, w] of Object.entries(g)) for (let q = 0; q < 3; q++) p[q] += formen[k].marke[m][q] * w; return p; };
  const augen = () => { const a = auge.slice(); for (const [k, w] of Object.entries(g)) for (let q = 0; q < 4; q++) a[q] += formen[k].auge[q] * w; return a; };
  for (const [mass, f] of Object.entries(faktoren)) {
    if (Math.abs(f - 1) < 1e-4) continue;
    const k = `${mass}${f > 1 ? '+' : '-'}`, vor = MASSE[mass](marke, augen());
    g[k] = 1; const voll = MASSE[mass](marke, augen());
    g[k] = Math.max(0, Math.min(2.2, (vor * (f - 1)) / (voll - vor || 1e9)));
  }
  return { g, marke, auge: augen(), mass: (k) => MASSE[k](marke, augen()) };
}

// Kopf einer Figur. o: { stufe, H, gewichte, faktoren, streck: [x, y, z] }. Längen in Metern.
// Rückgabe: { anzahl, pos, index, seite (Ecke der Hälfte je Ecke), spiegel, offen, lippe, ohr, auge: { x, y, z, r }, marken, wimper (Wurzelecken je Seite, von innen nach außen), regung(name), huelle }
export function kopfNetz(o) {
  const L = lade(), s = Math.max(0, STUFEN.indexOf(o.stufe)), n = L.bis[s], M = mische(o.gewichte || {}, o.faktoren || {}), sk = o.streck.map((v) => v * o.H);
  const h = L.ecken.slice(0, n * 3);
  for (const [k, w] of Object.entries(M.g)) { const f = L.formen[k]; for (let j = 0; j < f.i.length; j++) { const i = f.i[j]; if (i >= n) continue; h[i * 3] += f.d[j * 3] * w; h[i * 3 + 1] += f.d[j * 3 + 1] * w; h[i * 3 + 2] += f.d[j * 3 + 2] * w; } }
  // Spiegeln: Ecken der Mitte gehören beiden Hälften
  const gegen = new Int32Array(n), seite = []; let zahl = n;
  for (let i = 0; i < n; i++) seite.push(i);
  for (let i = 0; i < n; i++) if (L.ecken[i * 3] === 0) gegen[i] = i; else { gegen[i] = zahl++; seite.push(i); }
  const pos = new Float32Array(zahl * 3);
  for (let i = 0; i < n; i++) {
    const x = Math.max(0, h[i * 3]) * sk[0], y = h[i * 3 + 1] * sk[1], z = h[i * 3 + 2] * sk[2], j = gegen[i];
    pos[i * 3] = x; pos[i * 3 + 1] = y; pos[i * 3 + 2] = z;
    if (j !== i) { pos[j * 3] = -x; pos[j * 3 + 1] = y; pos[j * 3 + 2] = z; }
  }
  const N = L.netze[s], index = new Uint16Array(N.length * 2);
  for (let k = 0; k < N.length; k += 3) { index[k] = N[k]; index[k + 1] = N[k + 1]; index[k + 2] = N[k + 2]; const q = N.length + k; index[q] = gegen[N[k]]; index[q + 1] = gegen[N[k + 2]]; index[q + 2] = gegen[N[k + 1]]; }
  const teil = (a) => Float32Array.from(seite, (i) => a[i] / 255);
  // Verschiebung einer Regung je Ecke (m)
  const regung = (name) => { const f = L.formen[name], a = new Float32Array(zahl * 3); for (let j = 0; j < f.i.length; j++) { const i = f.i[j]; if (i >= n) continue; for (const [e, v] of gegen[i] === i ? [[i, 0]] : [[i, 1], [gegen[i], -1]]) { a[e * 3] = v * f.d[j * 3] * sk[0]; a[e * 3 + 1] = f.d[j * 3 + 1] * sk[1]; a[e * 3 + 2] = f.d[j * 3 + 2] * sk[2]; } } return a; };
  // Hülle des Schädels: Abstand von der Mitte in Richtung (ux, uy, uz), ohne Ohren
  const R = L.huelle.slice(); for (const [k, w] of Object.entries(M.g)) { const t = L.formen[k].h; if (t) for (let i = 0; i < R.length; i++) R[i] += t[i] * w; }
  const huelle = (ux, uy, uz) => {
    const x = Math.abs(ux) / sk[0], y = uy / sk[1], z = uz / sk[2], l = hyp3(x, y, z) || 1, a = (Math.acos(Math.max(-1, Math.min(1, y / l))) / Math.PI) * L.nt, b = (Math.atan2(x, z) / Math.PI) * L.np;
    const i = Math.min(L.nt - 1, Math.floor(a)), j = Math.min(L.np - 1, Math.floor(b)), u = a - i, v = b - j, k = i * (L.np + 1) + j;
    return ((R[k] * (1 - v) + R[k + 1] * v) * (1 - u) + (R[k + L.np + 1] * (1 - v) + R[k + L.np + 2] * v) * u) / l;
  };
  const marken = {}; for (const m of Object.keys(L.marken)) { const p = M.marke(m); marken[m] = { x: p[0] * sk[0], y: p[1] * sk[1], z: p[2] * sk[2] }; }
  return { anzahl: zahl, pos, index, seite, gegen, offen: teil(L.offen), lippe: teil(L.lippe), ohr: teil(L.ohr), auge: { x: M.auge[0] * sk[0], y: M.auge[1] * sk[1], z: M.auge[2] * sk[2], r: M.auge[3] * o.H }, marken, lidEcke: L.marken.lid, wimper: [L.wimper, L.wimper.map((i) => gegen[i])], regung, huelle, gewichte: M.g };
}
