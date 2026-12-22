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

// Aufnäher auf einer Röhre (Etappe F4): Rechtecke in Bogenlänge und Höhe ({ a0: Winkel der Mitte, s0, s1: Bogenlänge
// links/rechts der Mitte, y0, y1 }) als dünne Flächen, die genau den Facetten der mit rohr(ringe, n, opts) gebauten
// Röhre folgen und um abstand davor liegen. So hängt ein Kreuz am Stoff, statt starr davor zu schweben.
export function aufnaeher(ringe, n, opts, rechtecke, abstand, teilung = 0.03) {
  const { faltenZahl = 8, bogen = null } = opts || {}, a0 = bogen ? bogen[0] : -Math.PI, a1 = bogen ? bogen[1] : Math.PI;
  const ecke = (i, j) => {
    const r = ringe[i], rz = r.rz ?? r.rx, a = a0 + (j / n) * (a1 - a0), fa = 1 + (r.falten || 0) * Math.sin(a * faltenZahl + (r.phase || 0));
    return new THREE.Vector3((r.x || 0) + Math.sin(a) * r.rx * fa, r.y, (r.z || 0) + Math.cos(a) * rz * fa);
  };
  // Punkt der Facette bei Winkel a und Höhe y (die Ringe steigen im Bereich des Aufnähers an)
  const facette = (a, y) => {
    let i = 0;
    while (i < ringe.length - 2 && !(y >= Math.min(ringe[i].y, ringe[i + 1].y) && y <= Math.max(ringe[i].y, ringe[i + 1].y))) i++;
    const v = THREE.MathUtils.clamp((y - ringe[i].y) / (ringe[i + 1].y - ringe[i].y || 1), 0, 1);
    let w = (((a - a0) % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
    const ja = THREE.MathUtils.clamp(w / ((a1 - a0) / n), 0, n - 1e-6), j = Math.floor(ja), u = ja - j;
    const A = ecke(i, j), B = ecke(i, j + 1), C = ecke(i + 1, j), D = ecke(i + 1, j + 1);
    let P, e1, e2;
    if (u + v <= 1) { P = A.clone().addScaledVector(B.clone().sub(A), u).addScaledVector(C.clone().sub(A), v); e1 = B.clone().sub(A); e2 = C.clone().sub(A); }
    else { P = D.clone().addScaledVector(C.clone().sub(D), 1 - u).addScaledVector(B.clone().sub(D), 1 - v); e1 = D.clone().sub(C); e2 = D.clone().sub(B); }
    const nrm = new THREE.Vector3().crossVectors(e1, e2).normalize();
    // (nach außen: weg von der Mitte der Röhre)
    if (nrm.x * (P.x - (ringe[i].x || 0)) + nrm.z * (P.z - (ringe[i].z || 0)) < 0) nrm.negate();
    return P.addScaledVector(nrm, abstand);
  };
  const teile = [];
  for (const q of rechtecke) {
    const nS = Math.max(1, Math.ceil((q.s1 - q.s0) / teilung)), nY = Math.max(1, Math.ceil((q.y1 - q.y0) / teilung));
    const pos = [], idx = [];
    for (let iy = 0; iy <= nY; iy++) for (let is = 0; is <= nS; is++) {
      const y = q.y1 + ((q.y0 - q.y1) * iy) / nY, sBog = q.s0 + ((q.s1 - q.s0) * is) / nS;
      // Winkel aus der Bogenlänge auf dem Ring in dieser Höhe (Mittel aus den Halbachsen)
      let k = 0; while (k < ringe.length - 2 && !(y >= Math.min(ringe[k].y, ringe[k + 1].y) && y <= Math.max(ringe[k].y, ringe[k + 1].y))) k++;
      const t = THREE.MathUtils.clamp((y - ringe[k].y) / (ringe[k + 1].y - ringe[k].y || 1), 0, 1);
      const p = facette(q.a0 + sBog / Math.max(0.01, bogenMass(ringe[k], ringe[k + 1], t, q.a0)), y);
      pos.push(p.x, p.y, p.z);
    }
    for (let iy = 0; iy < nY; iy++) for (let is = 0; is < nS; is++) { const a = iy * (nS + 1) + is, b = a + 1, c = a + nS + 1, d = c + 1; idx.push(a, c, b, b, c, d); }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(new Array((pos.length / 3) * 2).fill(0), 2));
    g.setIndex(idx); g.computeVertexNormals();
    teile.push(g);
  }
  return teile;
}
// Bogenlänge je Winkel auf dem Ring zwischen r0 und r1 an der Stelle t, in Richtung a (Ellipse: vorn zählt rx)
function bogenMass(r0, r1, t, a) {
  const rx = r0.rx + (r1.rx - r0.rx) * t, rz = (r0.rz ?? r0.rx) + ((r1.rz ?? r1.rx) - (r0.rz ?? r0.rx)) * t;
  return hyp(rx * Math.cos(a), rz * Math.sin(a));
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
  // Kettengeflecht (Etappe F4): Ringe im 4-in-1-Geflecht als Höhenfeld (helle Drahtringe, dunkle Lücken), dazu eine
  // Normalenkarte (kettenNormale). Eine Kachel trägt 8 × 16 Ringe; bei 7 cm Kachellänge misst ein Ring etwa 1 cm.
  kette: (x, y) => 92 + 150 * kettenHoehe(x, y) + 26 * kettenLicht(x, y),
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
// Höhe des Ringgeflechts (0 … 1) an einem Bildpunkt der 64er-Kachel: Reihen im Abstand von 4 Punkten, jede zweite um
// einen halben Ring versetzt; die Ringe sind leicht gekippt (flacher als breit) und überlappen, die untere Reihe liegt oben
function kettenHoehe(x, y) {
  let h = 0;
  for (let r = -2; r <= 17; r++) {
    const cy = r * 4 + 2;
    if (Math.abs(y - cy) > 6) continue;
    for (let c = -1; c <= 8; c++) {
      const cx = c * 8 + (((r % 2) + 2) % 2) * 4 + 4, d = hyp(x - cx, (y - cy) * 1.45);
      const t = 1 - ((d - 3.1) / 1.05) ** 2;
      if (t > 0) h = Math.max(h, t * (0.9 + 0.1 * (((r % 16) + 16) % 16) / 16));
    }
  }
  return h;
}
// Licht von links oben auf das Geflecht (Glanzandeutung ohne Glanzmaterial)
function kettenLicht(x, y) { return (kettenHoehe(x - 0.7, y - 0.7) - kettenHoehe(x + 0.7, y + 0.7)) * 1.6; }
// Normalenkarte des Geflechts (der Punkt links oben bleibt flach: Dort liegt HAUT_UV)
const normalen = new Map();
function kettenNormale() {
  if (normalen.has('kette')) return normalen.get('kette');
  const N = 64, c = document.createElement('canvas'); c.width = c.height = N;
  const k = c.getContext('2d'), bild = k.createImageData(N, N), H = (x, y) => kettenHoehe(((x % N) + N) % N, ((y % N) + N) % N);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    let nx = -(H(x + 1, y) - H(x - 1, y)) * 1.4, ny = (H(x, y + 1) - H(x, y - 1)) * 1.4, nz = 1;
    if (x === 0 && y === 0) { nx = 0; ny = 0; }
    const l = hyp3(nx, ny, nz), i = (y * N + x) * 4;
    bild.data[i] = Math.round((nx / l * 0.5 + 0.5) * 255); bild.data[i + 1] = Math.round((ny / l * 0.5 + 0.5) * 255); bild.data[i + 2] = Math.round((nz / l * 0.5 + 0.5) * 255); bild.data[i + 3] = 255;
  }
  k.putImageData(bild, 0, 0);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.NoColorSpace; t.anisotropy = 2;
  normalen.set('kette', t);
  return t;
}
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
  if (art === 'kette') { m.normalMap = stoffAn ? kettenNormale() : null; m.normalScale.set(0.9, 0.9); }
  return m;
}
export function vergissMaterial(m) { lebend.delete(m); }
export function setzeStoff(an) {
  if (an === stoffAn) return;
  stoffAn = an;
  for (const m of lebend) { m.map = an ? stoffKachel(m.userData.stoff) : null; if (m.userData.stoff === 'kette') m.normalMap = an ? kettenNormale() : null; m.needsUpdate = true; }
  // Abgeschaltet belegen die Kacheln keinen Grafikspeicher (beim Einschalten werden sie neu übertragen)
  if (!an) { for (const t of kacheln.values()) t.dispose(); for (const t of normalen.values()) t.dispose(); }
}
export const stoffZustand = () => ({ an: stoffAn, materialien: lebend.size, kacheln: kacheln.size });
