// Tiere (Experiment, Etappe E6): einfache Gestalten aus eigener Geometrie. Jede Art ist ein einziges Netz mit
// Eckenfarben; Beine, Kopf, Schwanz und Flügel bewegen sich im Shader um ihr Gelenk. So lassen sich viele Tiere
// einer Art als Instanzen mit einem Zeichenaufruf darstellen (je Instanz: Lage, Farbton und vier Bewegungswerte).
// Blickrichtung +Z, Boden bei y = 0, Maße in Metern.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { hyp } from '../kern/mathe.js';

// Kennzahl des Körperteils im Attribut „teil“ (z): 0 Rumpf, 1 Bein, 2 Kopf und Hals, 3 Schwanz, 4 Flügel
const RUMPF = 0, BEIN = 1, KOPF = 2, SCHWANZ = 3, FLUEGEL = 4;

// --- Bausteine: Jede Form bekommt Farbe und Gelenk (Drehpunkt y/z, Art, Versatz der Phase bzw. Gewicht) ---
function fertig(geo, farbe, teil = [0, 0, RUMPF, 0]) {
  geo.deleteAttribute('uv');
  const n = geo.attributes.position.count, f = new Float32Array(n * 3), t = new Float32Array(n * 4), c = new THREE.Color(farbe);
  for (let i = 0; i < n; i++) { f[i * 3] = c.r; f[i * 3 + 1] = c.g; f[i * 3 + 2] = c.b; t.set(teil, i * 4); }
  geo.setAttribute('color', new THREE.BufferAttribute(f, 3));
  geo.setAttribute('teil', new THREE.BufferAttribute(t, 4));
  return geo;
}
// Ellipsoid um (x, y, z)
function kugel(rx, ry, rz, x, y, z, farbe, teil, seg = 8) {
  return fertig(new THREE.SphereGeometry(1, seg, Math.max(4, seg - 2)).scale(rx, ry, rz).translate(x, y, z), farbe, teil);
}
// Stab von a nach b mit den Radien ra und rb (Beine, Hals, Schwanz, Schnabel)
const hoch = new THREE.Vector3(0, 1, 0), v = new THREE.Vector3(), q = new THREE.Quaternion();
function stab(a, b, ra, rb, farbe, teil, seg = 6) {
  v.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
  const l = v.length(), geo = new THREE.CylinderGeometry(rb, ra, l, seg, 1);
  q.setFromUnitVectors(hoch, v.normalize());
  geo.applyQuaternion(q).translate((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2);
  return fertig(geo, farbe, teil);
}
// Flaches Dreiecksblatt (Ohr, Kamm, Flügel, Schwanzfedern) aus drei Punkten, beidseitig sichtbar
function blatt(p0, p1, p2, farbe, teil) {
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array([...p0, ...p1, ...p2, ...p0, ...p2, ...p1]), 3));
  geo.setIndex([0, 1, 2, 3, 4, 5]);
  geo.computeVertexNormals();
  geo.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(12), 2));
  return fertig(geo, farbe, teil);
}
function verbinde(teile) {
  const geo = mergeGeometries(teile);
  for (const t of teile) t.dispose();
  geo.computeBoundingSphere();
  return geo;
}

// Schlauch durch Ringe in der Mittelebene des Tiers: Jeder Ring hat Mittelpunkt (y, z), halbe Breite rx (seitlich)
// und halbe Höhe ry (quer zur Laufrichtung des Schlauchs) sowie eine Farbe (unten: Farbe der Unterseite).
// So entstehen Rumpf, Hals mit Kopf, Beine und Schwanz mit weichen Übergängen statt aus einzelnen Kugeln.
function schlauch(ringe, seg, teil = [0, 0, RUMPF, 0], x0 = 0, rauh = 0) {
  const n = ringe.length, pos = [], farbe = [], idx = [], c = new THREE.Color(), cu = new THREE.Color();
  let saat = 7 + n * 13 + seg;
  const zufall = () => { saat = (saat * 16807) % 2147483647; return saat / 2147483647 - 0.5; };
  for (let i = 0; i < n; i++) {
    const r = ringe[i], a = ringe[Math.max(0, i - 1)], b = ringe[Math.min(n - 1, i + 1)];
    let ty = b.y - a.y, tz = b.z - a.z; const l = hyp(ty, tz) || 1; ty /= l; tz /= l;
    c.set(r.farbe); cu.set(r.unten ?? r.farbe);
    for (let j = 0; j < seg; j++) {
      const w = (j / seg) * Math.PI * 2, co = Math.cos(w), si = Math.sin(w), k = 1 + (rauh ? zufall() * rauh : 0);
      // (Querachse: die Tangente in der Mittelebene um 90° gedreht)
      pos.push(x0 + r.rx * co * k, r.y + tz * r.ry * si * k, r.z - ty * r.ry * si * k);
      // unten: wohin die Querachse nach unten zeigt (beim Rumpf die Bauchseite)
      // (dazu eine leichte Abdunklung nach unten: Die Form bleibt auch im flachen Mittagslicht lesbar)
      const f = (tz * si < -0.35) ? cu : c, hell = 0.86 + 0.14 * tz * si;
      farbe.push(f.r * hell, f.g * hell, f.b * hell);
    }
  }
  for (let i = 0; i < n - 1; i++) for (let j = 0; j < seg; j++) {
    const a = i * seg + j, b = i * seg + (j + 1) % seg, d = a + seg, e = b + seg;
    idx.push(a, b, d, b, e, d);
  }
  // Enden schließen
  for (const [i, dreh] of [[0, false], [n - 1, true]]) {
    const r = ringe[i], m = pos.length / 3;
    pos.push(x0, r.y, r.z); c.set(r.farbe); farbe.push(c.r, c.g, c.b);
    for (let j = 0; j < seg; j++) { const a = i * seg + j, b = i * seg + (j + 1) % seg; if (dreh) idx.push(m, a, b); else idx.push(m, b, a); }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(pos), 3));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  geo.setAttribute('color', new THREE.BufferAttribute(new Float32Array(farbe), 3));
  const t = new Float32Array((pos.length / 3) * 4);
  for (let i = 0; i < pos.length / 3; i++) t.set(teil, i * 4);
  geo.setAttribute('teil', new THREE.BufferAttribute(t, 4));
  return geo;
}

// --- Vierbeiner nach Maßen (siehe src/daten/tiere.js, Abschnitt „gestalt“) ---
// m: schulter (Rückenhöhe), laenge, breite, tiefe (Rumpfhöhe), hals [Länge, Winkel über der Waagrechten, Radius],
// kopf [Länge, Breite, Höhe], kopfWinkel, schnauze (Anteil), ohr [Länge, Breite, Winkel], bein [Radius oben, unten],
// schwanz [Länge, Radius, Winkel, Quaste], horn, geweih, wolle, taille, farben { fell, bauch, bein, kopf, huf, … }
export function baueVierbeiner(m) {
  const F = m.farben, teile = [], S = m.schulter, L = m.laenge, B = m.breite, T = m.tiefe, wolle = m.wolle || 0;
  const vorn = L / 2, hinten = -L / 2, ym = S - T / 2, taille = m.taille ?? 0.95, kr = m.kruppe ?? 0, bauch = F.bauch ?? F.fell;
  // Rumpf: von der Kruppe über Bauch und Brust bis zum Bug
  const profil = [[0, 0.28, 0.3, 0.16 + kr], [0.07, 0.74, 0.78, 0.05 + kr], [0.2, 1, 1, 0.01 + kr], [0.36, 0.98, 0.98 * taille, 0.02 * (1 - taille) * 6 + kr * 0.5],
    [0.52, 0.96 * taille + 0.04, 0.94 * taille, 0.03 * (1 - taille) * 6], [0.7, 1, 1.04, -0.02], [0.85, 0.92, 1.0, -0.01], [0.95, 0.7, 0.8, 0.03], [1, 0.32, 0.4, 0.08]];
  teile.push(schlauch(profil.map(([u, wb, wh, dy]) => ({ y: ym + T * dy, z: hinten + L * u, rx: B / 2 * wb + wolle * Math.min(1, wb * 1.2), ry: T / 2 * wh + wolle * Math.min(1, wh * 1.2), farbe: F.fell, unten: bauch })), 10, undefined, 0, wolle ? 0.09 : 0));
  // Beine: vorn links/rechts, hinten links/rechts; Gangfolge über den Versatz der Phase
  const bx = B * 0.31, [r0, r1] = m.bein, hy = S - T * 0.62, folge = m.gangfolge || [0, Math.PI, Math.PI * 1.5, Math.PI * 0.5];
  const beinZ = [vorn - L * 0.17, vorn - L * 0.17, hinten + L * 0.15, hinten + L * 0.15], dick = m.hinterbein || 1, beinF = F.bein || F.fell, huf = F.huf || beinF;
  for (let i = 0; i < 4; i++) {
    const x = (i % 2 ? -1 : 1) * bx, z0 = beinZ[i], teil = [hy, z0, BEIN, folge[i]], h = i >= 2, d = h ? dick : 1, rm = (r0 + r1) / 2;
    // (Hinterbein: Keule, Knie nach vorn, Sprunggelenk nach hinten; Vorderbein fast gerade)
    teile.push(schlauch([
      { y: hy + T * 0.2, z: z0 + (h ? -r0 : r0 * 0.5), rx: r0 * 1.3 * d, ry: r0 * 2.6 * d, farbe: F.fell },
      { y: hy, z: z0 + (h ? r0 * 0.6 : 0), rx: r0 * 1.35 * d, ry: r0 * (h ? 2.4 : 1.8) * d, farbe: F.fell },
      { y: hy * 0.72, z: z0 + (h ? r0 * 1.2 * d : 0), rx: r0 * 1.05, ry: r0 * (h ? 1.5 * d : 1.25), farbe: F.fell },
      { y: hy * 0.46, z: z0 + (h ? -r0 * 1.5 * d : r0 * 0.3), rx: rm * 0.95, ry: rm * 1.05, farbe: beinF },
      { y: hy * 0.14, z: z0 + (h ? -r0 * 0.4 : 0), rx: r1 * 0.95, ry: r1, farbe: beinF },
      { y: hy * 0.07, z: z0 + r1 * 0.3, rx: r1 * 1.2, ry: r1 * 1.35, farbe: huf },
      { y: 0, z: z0 + r1 * 0.5, rx: r1 * 1.3, ry: r1 * 1.5, farbe: huf },
    ], 6, teil, x));
  }
  // Hals und Kopf als ein Schlauch; sie drehen sich gemeinsam um den Halsansatz
  const [hl, hw, hr] = m.hals, [kl, kb, kh] = m.kopf, kw = m.kopfWinkel ?? -0.35, sn = m.schnauze ?? 0.6;
  const ha = { y: S - T * 0.36, z: vorn - L * 0.13 }, kt = [ha.y, ha.z, KOPF, 1], hc = Math.cos(hw), hs = Math.sin(hw), kc = Math.cos(kw), ks = Math.sin(kw);
  const he = { y: ha.y + hs * hl, z: ha.z + hc * hl }, halsF = F.hals || F.fell, kopfF = F.kopf || F.fell, hwo = wolle * 0.7;
  // (ein flach getragener Hals darf am Ansatz nicht über den Widerrist ragen)
  const hoechst = (S - ha.y) / Math.max(0.35, hc);
  const kp = (u, hoch_ = 0) => ({ y: he.y + ks * kl * u + kc * hoch_, z: he.z + kc * kl * u - ks * hoch_ });
  teile.push(schlauch([
    { ...ha, y: ha.y - hs * hr, z: ha.z - hc * hr * 2, rx: hr * 1.5 + hwo, ry: Math.min(hr * 1.9, hoechst * 0.9) + hwo, farbe: halsF },
    { y: ha.y + hs * hl * 0.25, z: ha.z + hc * hl * 0.25, rx: hr * 1.3 + hwo, ry: Math.min(hr * 1.6, hoechst * 1.1) + hwo, farbe: halsF },
    { y: ha.y + hs * hl * 0.65, z: ha.z + hc * hl * 0.65, rx: hr * 1.0 + hwo * 0.6, ry: hr * 1.2 + hwo * 0.6, farbe: halsF },
    { ...kp(-0.06, kh * 0.04), rx: kb * 0.4, ry: kh * 0.44, farbe: kopfF },
    { ...kp(0.2, kh * 0.06), rx: kb * 0.5, ry: kh * 0.5, farbe: kopfF },
    { ...kp(0.5), rx: kb * 0.44, ry: kh * 0.42, farbe: kopfF },
    { ...kp(0.8, -kh * 0.03), rx: kb * 0.5 * sn, ry: kh * 0.42 * sn, farbe: kopfF },
    { ...kp(0.97, -kh * 0.04), rx: kb * 0.44 * sn, ry: kh * 0.36 * sn, farbe: F.nase || kopfF },
    { ...kp(1.02, -kh * 0.04), rx: kb * 0.2 * sn, ry: kh * 0.16 * sn, farbe: F.nase || kopfF },
  ], 8, kt));
  const km = kp(0.2, kh * 0.06);
  for (const s of [1, -1]) teile.push(kugel(kb * 0.07, kb * 0.075, kb * 0.085, s * kb * 0.43, kp(0.33, kh * 0.2).y, kp(0.33, kh * 0.2).z, 0x18140f, kt, 5));
  if (m.ohr) {
    const [ol, ob, oa = 0.9] = m.ohr, o0 = kp(0.02, kh * 0.4);
    for (const s of [1, -1]) {
      const o = [s * kb * 0.36, o0.y, o0.z];
      teile.push(blatt([o[0] - s * ob * 0.2, o[1], o[2] + ob * 0.5], [o[0] + s * ob * 0.2, o[1] - ob * 0.2, o[2] - ob * 0.5], [o[0] + s * Math.cos(oa) * ol, o[1] + Math.sin(oa) * ol, o[2] - ol * 0.2], F.ohr || kopfF, kt));
    }
  }
  if (m.horn) {
    const [l, r, w] = m.horn, o0 = kp(0.0, kh * 0.42);
    for (const s of [1, -1]) {
      const o = [s * kb * 0.3, o0.y, o0.z], mi = [o[0] + s * l * 0.6 * Math.cos(w), o[1] + l * 0.6 * Math.sin(w), o[2]];
      teile.push(stab(o, mi, r, r * 0.7, F.horn, kt, 5));
      teile.push(stab(mi, [mi[0] + s * l * 0.15, mi[1] + l * 0.42, mi[2] + l * 0.12], r * 0.7, r * 0.12, F.horn, kt, 5));
    }
  }
  if (m.geweih) {
    // Stange mit drei Sprossen je Seite
    const l = m.geweih, o0 = kp(0.0, kh * 0.45);
    for (const s of [1, -1]) {
      const o = [s * kb * 0.25, o0.y, o0.z], sp = [o[0] + s * l * 0.42, o[1] + l * 0.95, o[2] - l * 0.35];
      teile.push(stab(o, sp, 0.022, 0.01, F.horn, kt, 5));
      for (const [u, ll] of [[0.12, 0.4], [0.45, 0.36], [0.75, 0.28]]) {
        const p = [o[0] + (sp[0] - o[0]) * u, o[1] + (sp[1] - o[1]) * u, o[2] + (sp[2] - o[2]) * u];
        teile.push(stab(p, [p[0] + s * l * 0.08, p[1] + l * ll * 0.75, p[2] + l * ll * 0.8], 0.016, 0.006, F.horn, kt, 4));
      }
    }
  }
  if (m.schwanz) {
    const [sl, sr, sw, quaste] = m.schwanz, a = { y: ym + T * (0.3 + kr), z: hinten + L * 0.04 }, sc = Math.cos(sw), ss = Math.sin(sw), st = [a.y, a.z, SCHWANZ, 1], sf = F.schwanz || F.fell;
    const sp = (u) => ({ y: a.y + ss * sl * u, z: a.z - sc * sl * u });
    const buschig = quaste && sr > 0.04;      // (Fuchs: buschige Lunte mit heller Spitze)
    teile.push(schlauch([
      { ...sp(-0.05), rx: sr * 0.9, ry: sr * 0.9, farbe: sf }, { ...sp(0.3), rx: sr * (buschig ? 1.25 : 0.8), ry: sr * (buschig ? 1.25 : 0.8), farbe: sf },
      { ...sp(0.7), rx: sr * (buschig ? 1.3 : 0.55), ry: sr * (buschig ? 1.3 : 0.55), farbe: sf }, { ...sp(0.9), rx: sr * (buschig ? 0.9 : 0.45), ry: sr * (buschig ? 0.9 : 0.45), farbe: buschig ? (F.quaste || sf) : sf },
      { ...sp(1), rx: sr * 0.2, ry: sr * 0.2, farbe: buschig ? (F.quaste || sf) : sf },
    ], 6, st));
    if (quaste && !buschig) teile.push(kugel(sr * 1.6, sr * 3, sr * 1.6, 0, sp(1).y, sp(1).z, F.quaste || sf, st, 5));
  }
  void km;
  return verbinde(teile);
}

// --- Huhn (Landhuhn, klein und schlank): Rumpf, Hals mit Kopf, Kamm, Schwanzfedern, zwei Beine ---
export function baueHuhn(m) {
  const F = m.farben, teile = [], g = m.groesse || 1, kt = [0.2 * g, 0.07 * g, KOPF, 1];
  teile.push(kugel(0.085 * g, 0.095 * g, 0.14 * g, 0, 0.23 * g, 0, F.fell, undefined, 8));
  teile.push(kugel(0.07 * g, 0.075 * g, 0.1 * g, 0, 0.2 * g, 0.03 * g, F.bauch || F.fell, undefined, 6));
  teile.push(stab([0, 0.24 * g, 0.08 * g], [0, 0.37 * g, 0.14 * g], 0.05 * g, 0.03 * g, F.fell, kt, 6));
  teile.push(kugel(0.034 * g, 0.036 * g, 0.042 * g, 0, 0.385 * g, 0.15 * g, F.kopf || F.fell, kt, 6));
  teile.push(stab([0, 0.38 * g, 0.18 * g], [0, 0.37 * g, 0.225 * g], 0.013 * g, 0.002, F.schnabel, kt, 4));
  const kamm = (m.kamm || 1) * g;
  teile.push(blatt([0, 0.41 * g, 0.185 * g], [0, 0.41 * g, 0.115 * g], [0, 0.41 * g + 0.035 * kamm, 0.15 * g], F.kamm, kt));
  teile.push(blatt([0, 0.365 * g, 0.185 * g], [0, 0.35 * g, 0.165 * g], [0, 0.365 * g - 0.03 * kamm, 0.18 * g], F.kamm, kt));
  // Schwanz: drei aufgestellte Federn, beim Hahn länger
  const sl = (m.schwanz || 0.13) * g, st = [0.26 * g, -0.11 * g, SCHWANZ, 0.5];
  for (const [dx, dy] of [[0, 1], [0.035, 0.8], [-0.035, 0.8]]) teile.push(blatt([dx * g * 0.3, 0.24 * g, -0.1 * g], [dx * g * 0.3, 0.3 * g, -0.08 * g], [dx * g, 0.27 * g + sl * dy, -0.12 * g - sl * 0.75], F.schwanz || F.fell, st));
  // Flügel angelegt
  for (const s of [1, -1]) teile.push(kugel(0.02 * g, 0.06 * g, 0.1 * g, s * 0.08 * g, 0.24 * g, -0.01 * g, F.fluegel || F.fell, undefined, 6));
  for (let i = 0; i < 2; i++) {
    const x = (i ? -1 : 1) * 0.04 * g, teil = [0.15 * g, 0, BEIN, i * Math.PI];
    teile.push(stab([x, 0.16 * g, 0], [x, 0.012, 0], 0.011 * g, 0.008 * g, F.bein, teil, 4));
    teile.push(blatt([x - 0.03 * g, 0.006, 0.05 * g], [x + 0.03 * g, 0.006, 0.05 * g], [x, 0.012, -0.03 * g], F.bein, teil));
  }
  return verbinde(teile);
}

// --- Stockente, schwimmend (y = 0 ist die Wasserlinie): Rumpf, Hals, Kopf, Schnabel, Bürzel ---
export function baueEnte(m) {
  const F = m.farben, teile = [], kt = [0.06, 0.12, KOPF, 1];
  teile.push(kugel(0.1, 0.085, 0.2, 0, 0.035, 0, F.fell, undefined, 8));
  teile.push(kugel(0.085, 0.06, 0.13, 0, 0.03, 0.09, F.brust || F.fell, undefined, 7));
  teile.push(blatt([0.05, 0.08, -0.14], [-0.05, 0.08, -0.14], [0, 0.13, -0.27], F.schwanz || F.fell, [0.08, -0.14, SCHWANZ, 0.6]));
  teile.push(stab([0, 0.07, 0.13], [0, 0.19, 0.17], 0.042, 0.03, F.hals || F.kopf, kt, 6));
  teile.push(kugel(0.04, 0.042, 0.05, 0, 0.21, 0.18, F.kopf, kt, 7));
  teile.push(stab([0, 0.2, 0.21], [0, 0.185, 0.275], 0.02, 0.012, F.schnabel, kt, 4));
  for (const s of [1, -1]) teile.push(kugel(0.03, 0.055, 0.15, s * 0.085, 0.07, -0.03, F.fluegel || F.fell, undefined, 6));
  return verbinde(teile);
}

// --- Vogel im Flug (von unten gesehen): Rumpf, zwei Flügel aus je zwei Blättern, Schwanz. Spannweite 1 m ---
export function baueVogel() {
  const teile = [], f = 0xffffff;
  teile.push(kugel(0.045, 0.04, 0.2, 0, 0, 0, f, undefined, 6));
  teile.push(blatt([0.03, 0, -0.14], [-0.03, 0, -0.14], [0, 0, -0.33], f));
  teile.push(blatt([0.06, 0, -0.3], [-0.06, 0, -0.3], [0, 0, -0.14], f));
  for (const s of [1, -1]) {
    const t = [0, s * 0.04, FLUEGEL, 0];
    teile.push(blatt([s * 0.04, 0, 0.12], [s * 0.04, 0, -0.08], [s * 0.3, 0, 0.02], f, t));
    teile.push(blatt([s * 0.04, 0, 0.12], [s * 0.3, 0, 0.02], [s * 0.28, 0, 0.13], f, t));
    teile.push(blatt([s * 0.28, 0, 0.13], [s * 0.3, 0, 0.02], [s * 0.5, 0, -0.03], f, t));
  }
  return verbinde(teile);
}

// --- Shader: Drehung der Körperteile um ihr Gelenk. gang = (Phase, Ausschlag der Beine bzw. Flügel, Kopfwinkel,
//     Schwanzwinkel); bei Flügeln ist gang.z die Grundstellung (V-Haltung im Gleitflug) ---
const KOPFTEIL = /* glsl */`
attribute vec4 teil;
attribute vec4 gang;
vec3 tierDreh(vec3 p, float punkt) {
  float art = teil.z;
  if (art < 0.5) return p;
  if (art < 2.5) {
    // (negativer Ausschlag: Das Tier liegt, alle Beine sind nach vorn eingeschlagen)
    float w = art < 1.5 ? (gang.y < 0.0 ? gang.y : gang.y * sin(gang.x + teil.w)) : gang.z * teil.w;
    float c = cos(w), s = sin(w);
    vec2 g = teil.xy * punkt, d = p.yz - g;
    p.yz = g + vec2(c * d.x - s * d.y, s * d.x + c * d.y);
  } else if (art < 3.5) {
    float w = gang.w * teil.w, c = cos(w), s = sin(w), dz = p.z - teil.y * punkt;
    float x = c * p.x + s * dz;
    p.z = teil.y * punkt - s * p.x + c * dz; p.x = x;
  } else {
    float w = sign(teil.y) * (gang.y * sin(gang.x) + gang.z), c = cos(w), s = sin(w);
    vec2 g = vec2(teil.y, teil.x) * punkt, d = p.xy - g;
    p.xy = g + vec2(c * d.x - s * d.y, s * d.x + c * d.y);
  }
  return p;
}
`;
function haenge(shader) {
  shader.vertexShader = shader.vertexShader
    .replace('#include <common>', `#include <common>\n${KOPFTEIL}`)
    .replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\nobjectNormal = tierDreh(objectNormal, 0.0);')
    .replace('#include <begin_vertex>', '#include <begin_vertex>\ntransformed = tierDreh(transformed, 1.0);');
}
export function tierMaterial(optionen = {}) {
  const mat = new THREE.MeshLambertMaterial({ vertexColors: true, ...optionen });
  mat.onBeforeCompile = haenge;
  mat.customProgramCacheKey = () => 'tier';
  return mat;
}
export function tierTiefenMaterial() {
  const mat = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking });
  mat.onBeforeCompile = haenge;
  mat.customProgramCacheKey = () => 'tiertiefe';
  return mat;
}

// Instanzen einer Art: ein Netz, je Tier eine Matrix, ein Farbton und die vier Bewegungswerte
export function erzeugeHerde(geo, anzahl, { schatten = false, beidseitig = false } = {}) {
  const g = geo.clone();
  const gang = new THREE.InstancedBufferAttribute(new Float32Array(anzahl * 4), 4);
  gang.setUsage(THREE.DynamicDrawUsage);
  g.setAttribute('gang', gang);
  const netz = new THREE.InstancedMesh(g, tierMaterial(beidseitig ? { side: THREE.DoubleSide } : {}), anzahl);
  netz.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  // (die Hüllkugel der Instanzen führt der Aufrufer je Bild nach: computeBoundingSphere)
  netz.count = 0;
  netz.castShadow = schatten; netz.receiveShadow = false;
  if (schatten) netz.customDepthMaterial = tierTiefenMaterial();
  return { netz, gang };
}
