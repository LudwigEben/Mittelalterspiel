// Gestalt der Figuren (Experiment, Etappe E10): Bausteine für Spielfigur, Pferd und Dorfbewohner.
// Körperteile entstehen als glatte Röhren aus Ringen (rohr) und aus verformten Grundkörpern; je Gelenk werden sie zu
// einem Netz zusammengefasst (fuege). Verschiedene Farben in einem Netz kommen aus Eckfarben, die das Verhältnis zur
// Grundfarbe des Materials angeben (faerbe): So bleibt material.color die Farbe des Kleidungsstücks, und ein Netz
// ist ein Zeichenaufruf. Stoffstruktur (Wolle, Leinen, Leder, Kettengeflecht, Steppung, Haar, Fell) sind kleine,
// prozedural erzeugte Kacheln; auf der Stufe „einfach“ sind sie abgeschaltet (setzeStoff).
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { hyp, hyp3 } from '../kern/mathe.js';

const F1 = new THREE.Color(), F2 = new THREE.Color();
// Verhältnis Zielfarbe : Grundfarbe (im linearen Farbraum, darf über 1 liegen)
export function verhaeltnis(hex, basis, hell = 1) {
  if (hex === null || hex === undefined || hex === basis) return [hell, hell, hell];
  F1.setHex(hex); F2.setHex(basis);
  return [hell * F1.r / Math.max(0.004, F2.r), hell * F1.g / Math.max(0.004, F2.g), hell * F1.b / Math.max(0.004, F2.b)];
}
// Färbt eine ganze Geometrie: hex = Zielfarbe, basis = Farbe des Materials, hell = zusätzlicher Faktor
export function faerbe(geo, hex = null, basis = null, hell = 1) {
  const n = geo.attributes.position.count, a = new Float32Array(n * 3), [r, g, b] = verhaeltnis(hex, basis, hell);
  for (let i = 0; i < n; i++) { a[i * 3] = r; a[i * 3 + 1] = g; a[i * 3 + 2] = b; }
  geo.setAttribute('color', new THREE.BufferAttribute(a, 3));
  return geo;
}
// Kachelung der Textur auf einem Grundkörper (UV-Werte strecken)
export function kachel(geo, su, sv = su) {
  const uv = geo.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * su, uv.getY(i) * sv);
  return geo;
}
// Verformt die Ecken einer Geometrie: fn(v) ändert den Vektor; die Normalen werden neu berechnet
const V = new THREE.Vector3();
export function forme(geo, fn) {
  const p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) { V.fromBufferAttribute(p, i); fn(V); p.setXYZ(i, V.x, V.y, V.z); }
  geo.computeVertexNormals();
  glaetteNaht(geo);
  return geo;
}
// Gleiche Orte bekommen gleiche Normalen (Nähte von Kugeln und Röhren bleiben unsichtbar)
function glaetteNaht(geo) {
  const p = geo.attributes.position, n = geo.attributes.normal, orte = new Map();
  for (let i = 0; i < p.count; i++) {
    const k = `${Math.round(p.getX(i) * 2e4)},${Math.round(p.getY(i) * 2e4)},${Math.round(p.getZ(i) * 2e4)}`;
    let e = orte.get(k);
    if (!e) orte.set(k, e = { x: 0, y: 0, z: 0, i: [] });
    e.x += n.getX(i); e.y += n.getY(i); e.z += n.getZ(i); e.i.push(i);
  }
  for (const e of orte.values()) {
    if (e.i.length < 2) continue;
    const l = hyp3(e.x, e.y, e.z) || 1;
    for (const i of e.i) n.setXYZ(i, e.x / l, e.y / l, e.z / l);
  }
}

// Röhre aus Ringen. Ring: { y, rx, rz (sonst rx), x, z (Mitte), falten (Anteil), f (Helligkeit), farbe (Hex) }.
// Winkel 0 zeigt nach vorn (+Z); die Naht liegt hinten. bogen: [von, bis] um die Rückseite herum (für Umhänge),
// deckelA/deckelE schließen Anfang und Ende, basis = Farbe des Materials, kachelM = Länge einer Texturkachel (m).
export function rohr(ringe, n = 12, { deckelA = false, deckelE = false, faltenZahl = 8, bogen = null, basis = null, kachelM = 0.07, achse = 'y' } = {}) {
  const offen = !!bogen, a0 = bogen ? bogen[0] : -Math.PI, a1 = bogen ? bogen[1] : Math.PI;
  const pos = [], farbe = [], uv = [], index = [];
  let umfang = 0, weg = 0;
  for (const r of ringe) umfang = Math.max(umfang, Math.PI * (r.rx + (r.rz ?? r.rx)) * (a1 - a0) / (2 * Math.PI));
  const uW = Math.max(1, Math.round(umfang / kachelM));
  ringe.forEach((r, i) => {
    const rz = r.rz ?? r.rx, v = ringe[i - 1];
    if (v) weg += hyp3(r.y - v.y, r.rx - v.rx, (r.z || 0) - (v.z || 0));
    const [fr, fg, fb] = verhaeltnis(r.farbe, basis, r.f ?? 1);
    for (let j = 0; j <= n; j++) {
      const a = a0 + (j / n) * (a1 - a0), fa = 1 + (r.falten || 0) * Math.sin(a * faltenZahl + (r.phase || 0));
      pos.push((r.x || 0) + Math.sin(a) * r.rx * fa, r.y, (r.z || 0) + Math.cos(a) * rz * fa);
      farbe.push(fr, fg, fb); uv.push((j / n) * uW, weg / kachelM);
    }
  });
  const m = n + 1;
  for (let i = 0; i < ringe.length - 1; i++) for (let j = 0; j < n; j++) {
    const a = i * m + j, b = a + 1, c = a + m, d = c + 1;
    index.push(a, b, c, b, d, c);
  }
  const deckel = (i, vorn) => {
    const r = ringe[i], mitte = pos.length / 3, [fr, fg, fb] = verhaeltnis(r.deckelFarbe ?? r.farbe, basis, r.f ?? 1);
    pos.push(r.x || 0, r.y + (r.deckelHub || 0), r.z || 0); farbe.push(fr, fg, fb); uv.push(0.5, weg / kachelM);
    for (let j = 0; j < n; j++) { const a = i * m + j; if (vorn) index.push(mitte, a + 1, a); else index.push(mitte, a, a + 1); }
  };
  if (deckelA) deckel(0, true);
  if (deckelE) deckel(ringe.length - 1, false);
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(farbe, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geo.setIndex(index);
  geo.computeVertexNormals();
  // Außenseite bestimmen: Zeigt die Normale in der Mitte der Röhre nach innen, wird die Drehrichtung umgekehrt
  const im = Math.floor(ringe.length / 2) * m + Math.floor(n / 4), rm = ringe[Math.floor(ringe.length / 2)];
  const nx = geo.attributes.normal.getX(im), nz = geo.attributes.normal.getZ(im);
  if (nx * (pos[im * 3] - (rm.x || 0)) + nz * (pos[im * 3 + 2] - (rm.z || 0)) < 0) {
    for (let i = 0; i < index.length; i += 3) { const t = index[i + 1]; index[i + 1] = index[i + 2]; index[i + 2] = t; }
    geo.setIndex(index); geo.computeVertexNormals();
  }
  if (!offen) glaetteNaht(geo);
  if (achse === 'z') geo.rotateX(Math.PI / 2);      // Ringe entlang +Z statt +Y
  return geo;
}

// Fasst Geometrien zu einem Netz zusammen (fehlende Eckfarben werden weiß, fehlende Indizes ergänzt)
export function fuege(teile) {
  const liste = teile.filter(Boolean).map((g) => {
    if (!g.attributes.color) faerbe(g);
    if (!g.index) g.setIndex([...Array(g.attributes.position.count).keys()]);
    for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'uv', 'color'].includes(k)) g.deleteAttribute(k);
    return g;
  });
  const aus = liste.length === 1 ? liste[0] : mergeGeometries(liste);
  if (liste.length > 1) for (const g of liste) g.dispose();
  return aus;
}

// Grundkörper mit Farbe (kurz)
export const kugel = (r, sx = 1, sy = 1, sz = 1, b = 10, h = 8) => new THREE.SphereGeometry(r, b, h).scale(sx, sy, sz);
export const quader = (x, y, z) => new THREE.BoxGeometry(x, y, z);
export const walze = (r0, r1, h, n = 8) => new THREE.CylinderGeometry(r0, r1, h, n);

// ---------- Stoffstruktur ----------
const kacheln = new Map(), lebend = new Set();
let stoffAn = true;
function zufall(saat) { let s = saat; return () => { s = (s * 16807) % 2147483647; return s / 2147483647; }; }
const MUSTER = {
  // Wolle: Köpergrat (feine Schräglinien) mit unruhigem Faden
  wolle: (x, y, z) => 232 + 14 * Math.sin((x + y) * Math.PI / 2) + (z() - 0.5) * 18,
  // Leinen: Leinwandbindung (Schachbrett aus Kette und Schuss)
  leinen: (x, y, z) => 234 + 13 * Math.sign(Math.sin((x + 0.5) * Math.PI / 2) * Math.sin((y + 0.5) * Math.PI / 2)) + (z() - 0.5) * 16,
  // Leder: glatt mit schwacher Narbung
  leder: (x, y, z) => 240 + 7 * Math.sin(x * 0.7 + Math.sin(y * 0.5) * 2) + (z() - 0.5) * 14,
  // Kettengeflecht: Reihen kleiner Ringe, jede zweite Reihe versetzt
  kette: (x, y) => { const reihe = Math.floor(y / 4), u = ((x + (reihe % 2) * 4) % 8) - 3.5, v = (y % 4) - 1.5, d = hyp(u * 0.62, v * 1.25); return d > 1.35 && d < 2.6 ? 255 : 132; },
  // Steppung des Gambesons: senkrechte Wülste
  steppung: (x, y, z) => 186 + 62 * Math.sin(Math.PI * ((x % 16) + 0.5) / 16) ** 0.6 + (z() - 0.5) * 12,
  // Haar: Strähnen (senkrechte Streifen)
  haar: (x, y, z, sp) => 170 + 80 * sp[x] + (z() - 0.5) * 18,
  // Fell: kurzes, glattes Haar
  fell: (x, y, z, sp) => 232 + 20 * sp[(x + (y >> 3)) % 64] + (z() - 0.5) * 12,
  // Stroh: Flechtwerk in waagrechten Bahnen
  stroh: (x, y, z) => 205 + 40 * Math.abs(Math.sin((y + (Math.floor(x / 4) % 2) * 4) * Math.PI / 8)) + (z() - 0.5) * 16,
};
// Haut in Netzen mit Stoffmaterial (Hände am Unterarm, Etappe F3): Ihre Ecken zeigen auf den weißen Punkt links oben
// jeder Kachel (Mitte des Bildpunkts; die Kachel wird beim Hochladen gespiegelt), so färbt die Stoffstruktur sie nicht
export const HAUT_UV = [0.5 / 64, 1 - 0.5 / 64];
function stoffKachel(art) {
  if (kacheln.has(art)) return kacheln.get(art);
  const N = 64, c = document.createElement('canvas'); c.width = c.height = N;
  const k = c.getContext('2d'), bild = k.createImageData(N, N), z = zufall(art.length * 7919 + 13), sp = Array.from({ length: N }, () => z());
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const w = x === 0 && y === 0 ? 255 : Math.max(0, Math.min(255, MUSTER[art](x, y, z, sp))), i = (y * N + x) * 4;
    bild.data[i] = bild.data[i + 1] = bild.data[i + 2] = w; bild.data[i + 3] = 255;
  }
  k.putImageData(bild, 0, 0);
  const t = new THREE.CanvasTexture(c);
  // (ohne Farbraum: Die Grauwerte sind unmittelbar der Faktor auf die Stofffarbe)
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.NoColorSpace; t.anisotropy = 2;
  kacheln.set(art, t);
  return t;
}
// Material mit Stoffstruktur; die Kachel wird je Grafikstufe zu- oder abgeschaltet
export function stoffMaterial(hex, art = null, extra = {}) {
  const m = new THREE.MeshLambertMaterial({ color: hex, vertexColors: true, ...extra });
  m.userData.stoff = art && MUSTER[art] ? art : null;
  if (m.userData.stoff) { m.map = stoffAn ? stoffKachel(m.userData.stoff) : null; lebend.add(m); }
  return m;
}
export function vergissMaterial(m) { lebend.delete(m); }
export function setzeStoff(an) {
  if (an === stoffAn) return;
  stoffAn = an;
  for (const m of lebend) { m.map = an ? stoffKachel(m.userData.stoff) : null; m.needsUpdate = true; }
  // Abgeschaltet belegen die Kacheln keinen Grafikspeicher (beim Einschalten werden sie neu übertragen)
  if (!an) for (const t of kacheln.values()) t.dispose();
}
export const stoffZustand = () => ({ an: stoffAn, materialien: lebend.size, kacheln: kacheln.size });
