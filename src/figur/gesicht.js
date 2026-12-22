// Gesicht und Haare der Spielfigur (Experiment, Etappe F2).
// Der Kopf ist ein Gitter mit dichter Gesichtspartie; Brauenbögen, Augenhöhlen, Wangenknochen, Mundpartie, Kiefer und
// Kinn sind Wölbungen dieser Fläche. Augen (Augapfel mit Iris und Pupille, Ober- und Unterlid mit Lidkante und
// Augenwinkeln), Brauen, Nase (Rücken, Spitze, Flügel, Nasenlöcher), Lippen (mit Lippenrinne und Mundwinkeln) und
// Ohren (mit Ohrmuschel) sind eigene kleine Gitter, deren Ränder unter der Haut liegen; alles bildet ein Netz.
// Das Haar besteht aus spitz zulaufenden Büscheln über einer Kappe, ebenfalls in einem Netz. Die Feinheit richtet
// sich nach der Grafikstufe (CONFIG.figurdetail). Maße als Anteile der Körpergröße H.
import * as THREE from 'three';
import { CONFIG } from '../config.js';
import { hyp, hyp3 } from '../kern/mathe.js';
import { fuege, verhaeltnis, kachel, forme, kugel, rohr } from './gestalt.js';

const weich = (t) => { const x = Math.max(0, Math.min(1, t)); return x * x * (3 - 2 * x); };
const mische = (a, b, t) => a + (b - a) * t;
const klemme = (v, a, b) => Math.max(a, Math.min(b, v));
const g2 = (dx, dy, sx, sy) => Math.exp(-((dx / sx) ** 2) - ((dy / sy) ** 2));
const mischeF = (a, b, t) => [mische(a[0], b[0], t), mische(a[1], b[1], t), mische(a[2], b[2], t)];
const malF = (a, k) => [a[0] * k, a[1] * k, a[2] * k];
const EINS = [1, 1, 1];
// Zufall mit fester Saat: Das Haar sieht nach jedem Neubau gleich aus
function zufall(saat) { let s = (saat % 2147483646) + 1; return () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; }; }

// Gitter aus Zeilen von Punkten { x, y, z, f: Farbverhältnis, u, v }. Laufen die Zeilen vom Betrachter aus abwärts
// und die Spalten nach rechts, zeigen die Dreiecke zu ihm (sonst richtet richte() sie um). ring: Spalten im Kreis.
export function gitter(zeilen, ring = false) {
  const nI = zeilen.length, nJ = zeilen[0].length, n = nI * nJ;
  const pos = new Float32Array(n * 3), col = new Float32Array(n * 3), uv = new Float32Array(n * 2), idx = [];
  let k = 0;
  for (const z of zeilen) for (const p of z) {
    pos[k * 3] = p.x; pos[k * 3 + 1] = p.y; pos[k * 3 + 2] = p.z;
    const f = p.f || EINS;
    col[k * 3] = f[0]; col[k * 3 + 1] = f[1]; col[k * 3 + 2] = f[2];
    uv[k * 2] = p.u ?? 0; uv[k * 2 + 1] = p.v ?? 0;
    k++;
  }
  const jMax = ring ? nJ : nJ - 1;
  for (let i = 0; i < nI - 1; i++) for (let j = 0; j < jMax; j++) {
    const a = i * nJ + j, b = i * nJ + ((j + 1) % nJ), c = a + nJ, d = b + nJ;
    idx.push(a, c, b, b, c, d);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  return geo;
}
// Normalen neu, gleiche Orte mit gleicher Normale (Pole, doppelte Farbreihen)
const glatt = (geo) => forme(geo, () => {});
// Dreht den Umlaufsinn um, wenn die Normale an Ecke i nicht in Richtung (sx, sy, sz) zeigt
function richte(geo, i, sx, sy, sz) {
  const n = geo.attributes.normal;
  if (n.getX(i) * sx + n.getY(i) * sy + n.getZ(i) * sz >= 0) return geo;
  const idx = geo.index.array;
  for (let k = 0; k < idx.length; k += 3) { const t = idx[k + 1]; idx[k + 1] = idx[k + 2]; idx[k + 2] = t; }
  geo.index.needsUpdate = true;
  return glatt(geo);
}

// ---------------------------------------------------------------------------------------------------------------
// Kopf mit Gesicht. o: { H, gesicht (GESICHTER), m (Merkmale mit Reglern), HAUT, HAAR, AUGE, stufe }
// Rückgabe: { geo, lider: { anzahl, setze(t, ziel) }, masse, marken, flaeche(x, y) }
export function baueKopf(o) {
  const { H, gesicht: G, m, HAUT, HAAR } = o;
  const C = CONFIG.figurdetail, A = C.kopf[o.stufe] || C.kopf.mittel, RG = C.regler;
  const regel = (k) => 1 + RG[k] * klemme(Number(m[k]) || 0, -1, 1);
  const [kb, kh, kt] = G.kopf, [nb, nl, nv] = G.nase, kinn = G.kinn;
  const R = 0.062 * H, Rh = R * kh, Rt = R * kt;
  const kinnBr = regel('kinnBreite'), schmaler = (0.3 - 0.17 * kinn) * (2 - kinnBr);
  const F = (hex, hell = 1) => verhaeltnis(hex, HAUT, hell);

  // --- Landmarken (Ursprung Kopfmitte, vorn = +Z): Augen auf halber Kopfhöhe, Abstand der Augen etwa eine
  // Augenbreite, Nasenboden und Mund nach den Gesichtsdritteln, Nasenflügel so breit wie der Augenabstand innen ---
  const yA = 0.02 * Rh;                                              // Augenmitte
  const xA = 0.0205 * H * (kb / 0.92) * regel('augenAbstand');      // halber Abstand der Augenmitten
  const re = 0.0084 * H * regel('augenGroesse');                     // Halbmesser des Augapfels
  const yR = yA + 0.07 * Rh;                                         // Nasenwurzel
  const yC = -0.955 * Rh;                                            // Kinn (vorn unten)
  const lf = (1 + 0.6 * (nl - 1)) * regel('nasenLaenge');           // Länge der Nase (Faktor)
  const yN = Math.max(yR - 0.495 * Rh * lf, yC + 0.4 * Rh);         // Nasenboden
  const yM = Math.max(yN - 0.18 * Rh, yC + 0.25 * Rh);              // Mundspalte
  const mw = 0.0148 * H * Math.sqrt(kb / 0.92) * regel('mundBreite'); // halbe Mundbreite
  const nbF = (1 + 0.55 * (nb - 1)) * regel('nasenBreite');         // Breite der Nase (Faktor)
  const nvF = nv * (1 + 0.35 * (lf - 1));                            // Vorsprung der Nase (Faktor)
  const ag = regel('augenGroesse');

  // Grundfläche (Figurenwerkstatt W5): je Höhe ein elliptischer Schnitt. Seine Breite und Tiefe folgen Superellipsen: der
  // Schädel oben voll, die Wangen bis zum Kieferwinkel breit, das Kinn vorn auf Höhe des Mundes (eine Kugel wich dort zurück),
  // der Nacken schmal. Werte 0 … 1 (Anteil der halben Breite bzw. Tiefe)
  const FO = C.kopfform, bogen = (t, p) => Math.max(0, 1 - Math.min(1, Math.abs(t)) ** p) ** (1 / p);
  const breiteBei = (y) => (y >= 0 ? bogen(y / Rh, FO.scheitel) : bogen(y / Rh, FO.wange + FO.kieferKinn * kinn) * (1 - schmaler * weich(-y / Rh)));
  const vornBei = (y) => 0.96 * (y >= 0 ? bogen(y / Rh, FO.stirn) : bogen(y / Rh, FO.profil) * (1 - 0.1 * (1 - 0.8 * kinn) * weich(-y / Rh)));
  const hintenBei = (y) => FO.hinten * (y >= 0 ? bogen(y / Rh, FO.scheitel) : bogen(y / Rh, 2) * (1 - 0.24 * weich(-y / Rh)));
  const basisZ = (y, x = 0) => Rt * vornBei(y) * Math.sqrt(Math.max(0.02, 1 - (x / (R * kb * Math.max(0.05, breiteBei(y)))) ** 2));
  // Punkt eines Ellipsoids mit den Halbachsen (R·kb, Rh, Rt) auf die Grundfläche bringen (x und z)
  const aufForm = (v) => {
    const k = Math.sqrt(Math.max(1e-6, 1 - (v.y / Rh) ** 2));
    v.x *= breiteBei(v.y) / k; v.z *= (v.z < 0 ? hintenBei(v.y) : vornBei(v.y)) / k;
    return v;
  };
  // Abstand der Grundfläche von der Kopfmitte in Richtung (ux, uy, uz) (für das Haar)
  const huelle = (ux, uy, uz) => {
    let a = 0, b = 1.6 * Math.max(R, Rh, Rt);
    for (let i = 0; i < 18; i++) {
      const q = (a + b) / 2, y = q * uy, w = Math.abs(y) < Rh ? breiteBei(y) * R * kb : 0, d = Math.abs(y) < Rh ? (uz < 0 ? hintenBei(y) : vornBei(y)) * Rt : 0;
      if (w > 1e-6 && d > 1e-6 && ((q * ux) / w) ** 2 + ((q * uz) / d) ** 2 < 1) a = q; else b = q;
    }
    return a;
  };
  // Wölbungen der Gesichtsfläche (Höhe über der Grundfläche, waagrecht nach außen)
  const brauenHub = 0.0026 * H * (0.55 + 0.45 * G.brauen), wangenHub = 0.0022 * H * (0.85 + 0.35 * kinn);
  const fuelle = 0.0024 * H * klemme((kb - 0.81) / 0.07, 0, 1), kinnHub = 0.0036 * H * (0.65 + 0.5 * kinn);
  const kinnB = 0.0112 * H * kinnBr * (0.8 + 0.3 * kinn), kiefer = 0.0034 * H * Math.max(0, kinn - 0.3) * kinnBr;
  const mundB = 0.0185 * H * (0.7 + 0.3 * mw / (0.0148 * H));
  function woelbung(x, y, z) {
    let d = 0;
    const f = weich((z / Rt - 0.12) / 0.4);
    if (f > 0) {
      const ax = Math.abs(x);
      d = brauenHub * g2(ax - xA * 0.92, y - (yA + 0.0098 * H), 0.0135 * H, 0.0043 * H)               // Brauenbögen
        + 0.0013 * H * g2(x, y - (yA + 0.0062 * H), 0.0068 * H, 0.0055 * H)                           // Glabella
        // Augenhöhlen: unter den Brauen und zur Nase hin tiefer (sonst deckte die Haut den inneren Augenwinkel zu)
        - 0.0034 * H * g2(ax - xA, y - (yA + 0.0035 * H), 0.0118 * H * ag, 0.0075 * H * ag) - 0.0042 * H * g2(ax - (xA - 0.0068 * H * ag), y - (yA + 0.0006 * H), 0.0052 * H * ag, 0.0062 * H * ag)
        + wangenHub * g2(ax - (xA + 0.0065 * H), y - (yA - 0.0165 * H), 0.0125 * H, 0.0068 * H)      // Wangenknochen
        + fuelle * g2(ax - (xA + 0.003 * H), y - (yM + 0.006 * H), 0.014 * H, 0.012 * H)             // volle Wangen
        + 0.0028 * H * g2(x, y - (yM + 0.0018 * H), mundB, 0.0135 * H)                                 // Mundpartie
        - 0.0012 * H * g2(x, y - (yM - 0.0108 * H), 0.0105 * H, 0.0026 * H)                           // Kinn-Lippen-Furche
        + kinnHub * g2(x, y - (yC + 0.0102 * H), kinnB, 0.0084 * H)                                   // Kinn
        - 0.001 * H * g2(ax - mw * 1.06, y - yM, 0.003 * H, 0.0032 * H);                              // Mundwinkel
      d *= f;
    }
    if (kiefer > 0) {                                                                                    // Kieferwinkel
      const jy = -0.62 * Rh, jx = R * kb * breiteBei(jy), jz = -0.04 * Rt;
      d += kiefer * Math.exp(-(((Math.abs(x) - jx) ** 2 + (y - jy) ** 2 + (z - jz) ** 2) / (0.0125 * H) ** 2));
    }
    return d;
  }
  // Gesichtsfläche: Tiefe an der Stelle (x, y) samt Wölbungen
  const flaeche = (x, y) => { const z0 = basisZ(y, x), r = hyp(x, z0) || 1; return z0 + (woelbung(x, y, z0) * z0) / r; };

  // --- Schädel: Spalten dicht im Gesicht, weit am Hinterkopf; Zeilen weit am Scheitel, dicht von den Brauen bis zum
  // Kinn. Das Gitter wird gemerkt: zKopf gibt die Tiefe der tatsächlichen (facettierten) Fläche, an der die Ränder
  // der Gesichtsteile entlanglaufen (sonst schnitten sie die Facetten zackig) ---
  let kg = null;
  function schaedel() {
    const sp = [], ze = [], fv = 1.2;
    for (let j = 0; j < A.vorn; j++) sp.push(-fv + (2 * fv * j) / A.vorn);
    for (let j = 0; j < A.hinten; j++) sp.push(fv + ((2 * Math.PI - 2 * fv) * j) / A.hinten);
    const band = (von, bis, n, mitEnde) => { for (let i = 0; i < n + (mitEnde ? 1 : 0); i++) ze.push(von + ((bis - von) * i) / n); };
    band(0, 0.95, A.scheitel); band(0.95, 1.25, A.stirn); band(1.25, 2.75, A.gesicht); band(2.75, Math.PI, A.unten, true);
    const zeilen = ze.map((th) => sp.map((ph) => {
      const y = Rh * Math.cos(th);
      let x = R * kb * breiteBei(y) * Math.sin(ph), z = Rt * Math.cos(ph) * (Math.cos(ph) < 0 ? hintenBei(y) : vornBei(y));
      const r = hyp(x, z);
      if (r > 1e-7) { const d = woelbung(x, y, z); x += (x / r) * d; z += (z / r) * d; }
      // Farbe: rosige Wangen, Schatten in den Augenhöhlen, unter dem Kiefer etwas dunkler
      const vorn = weich((z / Rt - 0.1) / 0.4), ax = Math.abs(x);
      const ros = vorn * (0.55 * g2(ax - (xA + 0.005 * H), y - (yA - 0.021 * H), 0.012 * H, 0.0105 * H) + 0.3 * g2(x, y - yM, mw * 1.5, 0.009 * H));
      const hell = 1 - vorn * 0.1 * g2(ax - xA, y - (yA + 0.001 * H), 0.0105 * H, 0.0078 * H) - 0.1 * weich((-y / Rh - 0.8) / 0.2);
      return { x, y, z, f: [mische(1, 1.06, ros) * hell, mische(1, 0.9, ros) * hell, mische(1, 0.88, ros) * hell] };
    }));
    const geo = glatt(gitter(zeilen, true)), nn = geo.attributes.normal, nJ = sp.length;
    kg = { ys: zeilen.map((r) => r[0].y), X: zeilen.map((r) => r.map((p) => p.x)), Z: zeilen.map((r) => r.map((p) => p.z)), jBis: A.vorn,
      N: zeilen.map((r, i) => r.map((_, j) => [nn.getX(i * nJ + j), nn.getY(i * nJ + j), nn.getZ(i * nJ + j)])) };
    return geo;
  }
  // Tiefe und Normale der facettierten Kopffläche vorn an der Stelle (x, y)
  function kopfBei(x, y) {
    const { ys, X, Z, N, jBis } = kg;
    let i = 1;
    while (i < ys.length - 2 && ys[i + 1] > y) i++;
    const y0 = ys[i], y1 = ys[i + 1], tau = klemme((y0 - y) / (y0 - y1 || 1), 0, 1);
    const X0 = X[i], X1 = X[i + 1], xb = (jj) => mische(X0[jj], X1[jj], tau);
    let j = 0;
    while (j < jBis - 1 && xb(j + 1) <= x) j++;
    const a = [X0[j], y0, i, j], b = [X0[j + 1], y0, i, j + 1], c = [X1[j], y1, i + 1, j], d = [X1[j + 1], y1, i + 1, j + 1];
    const [p, q, r] = (b[0] - c[0]) * (y - c[1]) - (b[1] - c[1]) * (x - c[0]) > 0 ? [a, c, b] : [b, c, d];
    const det = (q[1] - r[1]) * (p[0] - r[0]) + (r[0] - q[0]) * (p[1] - r[1]);
    if (Math.abs(det) < 1e-12) return { z: flaeche(x, y), nx: 0, ny: 0, nz: 1 };
    const l1 = ((q[1] - r[1]) * (x - r[0]) + (r[0] - q[0]) * (y - r[1])) / det, l2 = ((r[1] - p[1]) * (x - r[0]) + (p[0] - r[0]) * (y - r[1])) / det, l3 = 1 - l1 - l2;
    const w = (e, k) => N[e[2]][e[3]][k];
    let nx = l1 * w(p, 0) + l2 * w(q, 0) + l3 * w(r, 0), ny = l1 * w(p, 1) + l2 * w(q, 1) + l3 * w(r, 1), nz = l1 * w(p, 2) + l2 * w(q, 2) + l3 * w(r, 2);
    const l = hyp3(nx, ny, nz) || 1;
    return { z: l1 * Z[p[2]][p[3]] + l2 * Z[q[2]][q[3]] + l3 * Z[r[2]][r[3]], nx: nx / l, ny: ny / l, nz: nz / l };
  }
  const zKopf = (x, y) => kopfBei(x, y).z;
  // Normalen am Rand eines Gesichtsteils wie die der Kopffläche (w = 0), innen die eigenen (w = 1): Sonst zeichnete
  // sich der Rand im Licht ab, auch wo er bündig liegt
  function angleiche(geo, zeilen) {
    const n = geo.attributes.normal;
    let k = 0;
    for (const z of zeilen) for (const p of z) {
      const w = p.w ?? 1;
      if (w < 1) {
        const h = kopfBei(p.x, p.y);
        const nx = mische(h.nx, n.getX(k), w), ny = mische(h.ny, n.getY(k), w), nz = mische(h.nz, n.getZ(k), w), l = hyp3(nx, ny, nz) || 1;
        n.setXYZ(k, nx / l, ny / l, nz / l);
      }
      k++;
    }
    return geo;
  }
  // Tiefe für ein Gesichtsteil: am Rand (w = 0) die facettierte Fläche, innen (w = 1) die glatte
  const zTeil = (x, y, w) => mische(zKopf(x, y), flaeche(x, y), klemme(w, 0, 1));
  const schaedelGeo = schaedel();

  // --- Augen: Augapfel (Pupille, Iris mit dunklem Rand, Weiß), Ober- und Unterlid als Schalen um den Augapfel ---
  const ez = basisZ(yA, xA) - 0.0012 * H - re;                      // Mitte des Augapfels (Tiefe)
  const IRIS = F(o.auge), IRIS_H = F(new THREE.Color(o.auge).lerp(new THREE.Color(0x7a5c3a), 0.35).getHex()), IRIS_D = F(o.auge, 0.6);
  const PUPILLE = F(0x0a0807), WEISS = F(0xe4ded2), WEISS_D = F(0xb9a99a), GLANZ = F(0xffffff, 1.5), V3 = (x, y, z) => new THREE.Vector3(x, y, z);
  function augapfel(s) {
    const ex = s * xA, n = A.auge;
    const ringe = [[0, PUPILLE], [0.155, PUPILLE], [0.155, IRIS_H], [0.42, IRIS_D], [0.44, WEISS], [0.8, WEISS], [1.55, WEISS_D]];
    if (n >= 10) ringe.splice(3, 0, [0.3, IRIS]);
    const zeilen = ringe.map(([a, f]) => Array.from({ length: n }, (_, j) => {
      const b = (j / n) * Math.PI * 2;
      return { x: ex + re * Math.sin(a) * Math.cos(b), y: yA + re * Math.sin(a) * Math.sin(b), z: ez + re * Math.cos(a), f };
    }));
    return glatt(gitter(zeilen, true));
  }
  // Glanzpunkt auf der Hornhaut: bleibt beim Blicken stehen, wie ein Spiegelbild des Himmels (auf beiden Augen gleich)
  function glanz(s) {
    const c = V3(-0.17, 0.2, 1).normalize(), a = V3(1, 0, 0).cross(c).normalize(), b = c.clone().cross(a), n = 6, rg = 0.075;
    const zeile = (k) => Array.from({ length: n }, (_, j) => { const w = (j / n) * Math.PI * 2, p = c.clone().addScaledVector(a, k * rg * Math.cos(w)).addScaledVector(b, k * rg * Math.sin(w)).normalize(); return { x: s * xA + p.x * re * 1.012, y: yA + p.y * re * 1.012, z: ez + p.z * re * 1.012, f: GLANZ }; });
    return richte(glatt(gitter([zeile(0), zeile(1)], true)), n, 0, 0, 1);
  }
  // Lidkanten: q = −1 innerer Augenwinkel (zur Nase), +1 äußerer; außen liegt der Winkel etwas höher
  const U_C = 1.12, U_MAX = 1.5, LID_AUS = 0.1, V_OBEN = 1.3, V_UNTEN = -0.95;
  const lidRand = (q, oben) => {
    const vc = mische(-0.07, 0.05, (klemme(q, -1, 1) + 1) / 2);
    if (Math.abs(q) >= 1) return vc;
    const q0 = oben ? -0.12 : 0.15, tt = q >= q0 ? (q - q0) / (1 - q0) : (q - q0) / (1 + q0);
    const b = Math.cos((Math.PI / 2) * tt) ** (oben ? 0.85 : 1.15);
    return oben ? vc + (0.4 - vc) * b : vc + (-0.39 - vc) * b;
  };
  const WIMPER = mischeF(F(0x1a1410), F(HAAR), 0.25), KARUNKEL = F(0xbf7d72), FEUCHT = F(HAUT, 0.8);
  const versenke = (p) => { const zs = zKopf(p.x, p.y) - 0.0005 * H; if (p.z > zs) p.z = zs; return p; };
  // t: Lidschluss (0 offen … 1 geschlossen; nur das Oberlid bewegt sich)
  // hebt: Verschiebung der Lidkante mit dem Blick (rad)
  function lidZeilen(s, oben, t, hebt = 0) {
    const n = A.auge, ex = s * xA;
    const us = Array.from({ length: n + 1 }, (_, j) => -U_MAX + (2 * U_MAX * j) / n);
    const punkt = (u0, v, r) => { const u = u0 + s * LID_AUS; return { x: ex + r * Math.cos(v) * Math.sin(u), y: yA + r * Math.sin(v), z: ez + r * Math.cos(v) * Math.cos(u) }; };
    const qVon = (u) => (s * u) / U_C;
    const kante = (u) => { const q = qVon(u), vo = lidRand(q, true), vu = lidRand(q, false); return oben ? mische(vo + hebt * Math.sqrt(Math.max(0, 1 - Math.min(1, Math.abs(q)))), vu + 0.03, t) : vu; };
    const zeilen = [];
    if (oben) {
      for (const a of [0, 0.42, 0.78, 1]) zeilen.push(us.map((u) => {
        const p = punkt(u, mische(V_OBEN, kante(u), a), re * mische(1.12, 1.065, a));
        if (a === 0 || Math.abs(u) > U_C * 1.25) versenke(p);
        p.f = F(HAUT, a === 1 ? 0.78 : a > 0.7 ? 0.9 : a > 0.4 ? 0.84 : 0.8);    // (Lidfalte dunkler)
        return p;
      }));
      zeilen.push(us.map((u) => ({ ...punkt(u, kante(u), re * 0.985), f: WIMPER })));
    } else {
      zeilen.push(us.map((u) => ({ ...punkt(u, kante(u), re * 0.985), f: qVon(u) < -0.8 ? KARUNKEL : FEUCHT })));
      for (const a of [1, 0.5, 0]) zeilen.push(us.map((u) => {
        const p = punkt(u, mische(V_UNTEN, kante(u), a), re * mische(1.05, 1.055, a));
        if (a === 0 || Math.abs(u) > U_C * 1.25) versenke(p);
        p.f = a === 1 ? (qVon(u) < -0.85 ? KARUNKEL : F(HAUT, 0.88)) : F(HAUT, a > 0 ? 0.9 : 0.94);
        return p;
      }));
    }
    return zeilen;
  }
  const lidGeo = (oben, t) => fuege([gitter(lidZeilen(1, oben, t)), gitter(lidZeilen(-1, oben, t))]);
  const oberlid = lidGeo(true, 0);
  oberlid.computeVertexNormals();
  const nOberlid = oberlid.attributes.position.count;
  const lidHilfe = oberlid.clone();     // (für das Blinzeln: hier werden die neuen Lagen berechnet)

  // --- Brauen: schmal zulaufendes Band auf dem Brauenbogen, dazu einzelne Härchen (höhere Stufen) ---
  const BRAUE = F(new THREE.Color(HAAR).multiplyScalar(0.8).getHex());
  function braue(s) {
    const [nG, nHaar] = A.braue, pkt = [];
    for (let k = 0; k <= nG; k++) {
      const q = k / nG, x = s * (xA - 0.95 * re + q * 2.35 * re);
      const bogen = q < 0.58 ? Math.sin((Math.PI / 2) * (q / 0.58)) : 1 - 0.9 * ((q - 0.58) / 0.42) ** 1.6;
      const yc = yA + 0.0108 * H + 0.0026 * H * bogen;
      const w = 0.004 * H * (0.6 + 0.4 * G.brauen) * (1 - 0.72 * q ** 1.1) * (0.35 + 0.65 * weich(q / 0.2)) + 0.0006 * H;
      const f = mischeF(F(HAUT, 0.92), BRAUE, 0.3 + 0.7 * weich(q / 0.22) - 0.4 * weich((q - 0.85) / 0.15));
      pkt.push({ x, yc, w, f, q });
    }
    const reihe = s < 0 ? [...pkt].reverse() : pkt;
    const zeile = (dy, hub) => reihe.map((p) => { const y = p.yc + dy * p.w; return { x: p.x, y, z: zKopf(p.x, y) + hub, f: p.f, w: 0.35 }; });
    const zz = [zeile(0.5, 0.00035 * H), zeile(0, 0.0009 * H), zeile(-0.5, 0.00035 * H)];
    const teile = [angleiche(glatt(gitter(zz)), zz)];
    if (nHaar > 0) {
      const pos = [], col = [], r = zufall(17 + (s > 0 ? 1 : 2));
      for (let k = 0; k < nHaar; k++) {
        const q = 0.12 + 0.88 * (k + 0.3 + 0.4 * r()) / nHaar, i = Math.min(nG - 1, Math.floor(q * nG)), a = q * nG - i;
        const p0 = pkt[i], p1 = pkt[i + 1];
        const bx = mische(p0.x, p1.x, a), by = mische(p0.yc, p1.yc, a) - 0.15 * mische(p0.w, p1.w, a);
        let dx = s * mische(0.25, 1, weich(q / 0.5)), dy = mische(1, 0.3, weich(q / 0.5));
        const l = hyp(dx, dy); dx /= l; dy /= l;
        const lang = 0.0042 * H * (0.8 + 0.4 * r()) * (1 - 0.4 * q), b = 0.0006 * H;
        let e = [[bx - dy * b, by + dx * b], [bx + dy * b, by - dx * b], [bx + dx * lang, by + dy * lang]];
        if ((e[1][0] - e[0][0]) * (e[2][1] - e[0][1]) - (e[1][1] - e[0][1]) * (e[2][0] - e[0][0]) < 0) e = [e[1], e[0], e[2]];
        for (const [x, y] of e) { pos.push(x, y, zKopf(x, y) + 0.0012 * H); col.push(...BRAUE); }
      }
      const h = new THREE.BufferGeometry();
      h.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      h.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
      h.setAttribute('uv', new THREE.Float32BufferAttribute(new Array((pos.length / 3) * 2).fill(0), 2));
      h.computeVertexNormals();
      teile.push(h);
    }
    return teile;
  }

  // --- Nase: schmaler Rücken mit abfallenden Seiten, runde Spitze, Flügel; darunter der Nasenboden mit den Löchern.
  // Die Seiten laufen unter die Haut aus (am Rand gilt die facettierte Fläche des Kopfes) ---
  const nasenBreite = 2 * (0.0062 + 0.0038) * H * nbF;
  function nase() {
    const [S, K] = A.nase;
    const P = 0.0118 * H * nvF, yTu = yN + 0.0022 * H;
    const xa = 0.0062 * H * nbF, wa = 0.0038 * H * nbF, ha = 0.0052 * H * Math.sqrt(nvF);
    // Halbbreite des Rückens samt Seitenwänden: an der Wurzel breit, in der Mitte schmal, an der Spitze rund
    const ws = (t) => (t < 0.4 ? mische(0.0064, 0.0056, weich(t / 0.4)) : mische(0.0056, 0.0074, weich((t - 0.4) / 0.45))) * H * Math.sqrt(nbF);
    const hd = (t) => { const u = Math.min(1, t / 0.82); return t <= 0.82 ? P * u * (0.85 + 0.15 * u) * weich(t / 0.3) : P * (1 - 0.3 * ((t - 0.82) / 0.18) ** 2); };
    const quer = (q) => (Math.abs(q) >= 1 ? 0 : (1 - q * q) ** 1.5);
    const W = (t) => Math.max(ws(t), (xa + wa) * weich((t - 0.45) / 0.35)) + 0.0012 * H;
    const hoehe = (t, x) => Math.max(hd(t) * quer(x / ws(t)), t > 0.45 ? ha * weich((t - 0.5) / 0.38) * quer((Math.abs(x) - xa) / wa) : 0);
    const ss = Array.from({ length: S + 1 }, (_, j) => -1 + (2 * j) / S);
    const HAUT_U = F(HAUT, 0.9), LOCH = mischeF(F(HAUT, 0.9), F(0x4a2c26), 0.7);
    const zeilen = [];
    for (let k = 0; k <= K; k++) {
      const t = k / K, y = mische(yR, yTu, t), w = W(t);
      zeilen.push(ss.map((s) => {
        const x = s * w, innen = k === 0 ? 0 : 1 - weich((Math.abs(s) - 0.6) / 0.4);
        const h = k === 0 ? -0.0006 * H : hoehe(t, x) - 0.0006 * H * weich((Math.abs(s) - 0.75) / 0.25);
        return { x, y, z: zTeil(x, y, innen) + h, f: EINS, w: (1 - weich((Math.abs(s) - 0.5) / 0.5)) * weich(t / 0.3) };
      }));
    }
    const vorne = zeilen[K];
    for (let f = 1; f <= 3; f++) {
      const fr = f / 3;
      zeilen.push(ss.map((s, j) => {
        const p = vorne[j], x = p.x * (1 - 0.12 * fr), y = mische(yTu, yN, fr ** 0.8) - 0.0004 * H * Math.sin(Math.PI * fr);
        const z = mische(p.z, zKopf(x, y) - 0.0006 * H, fr ** 0.9);
        const lx = (Math.abs(x) - 0.004 * H * nbF) / (0.0024 * H * nbF), ly = (fr - 0.55) / 0.3;
        return { x, y, z, f: lx * lx + ly * ly < 1 && f < 3 ? LOCH : HAUT_U, w: f === 3 ? 0 : 1 };
      }));
    }
    return angleiche(glatt(gitter(zeilen)), zeilen);
  }

  // --- Mund: Ober- und Unterlippe mit Amorbogen, Mundspalte, Mundwinkeln; darüber die Lippenrinne ---
  const LIPPE_O = [0.82, 0.62, 0.62], LIPPE_U = [0.92, 0.72, 0.71], SPALTE = [0.36, 0.22, 0.22];
  const ho = (x) => { const q = Math.min(1, Math.abs(x) / mw); return 0.0039 * H * Math.sqrt(1 - q * q) * (1 - 0.12 * Math.exp(-((x / (0.13 * mw)) ** 2))); };
  const hu = (x) => 0.005 * H * Math.max(0, 1 - (x / mw) ** 2) ** 0.6;
  function mund() {
    const [nS, fein] = A.mund, sink = 0.0006 * H;
    const xs = Array.from({ length: nS + 1 }, (_, j) => mw * 1.12 * (-1 + (2 * j) / nS));
    const lp = (x) => Math.max(0, 1 - (x / mw) ** 2) ** 0.55;
    const lippe = (k) => (x) => k * lp(x) - sink * (1 - lp(x));
    const rinne = (x) => 0.00028 * H * (Math.exp(-(((Math.abs(x) - 0.0031 * H) / (0.0015 * H)) ** 2)) - 0.3 * Math.exp(-((x / (0.0012 * H)) ** 2))) + 0.0002 * H - (sink + 0.0002 * H) * weich((Math.abs(x) - 0.005 * H) / (0.002 * H));
    const yTop = yN - 0.0012 * H;
    // innen: Anteil der glatten Fläche (am Rand des Gitters die facettierte)
    const innenX = (x) => 1 - weich((Math.abs(x) - 0.8 * mw) / (0.32 * mw));
    const zeile = (yF, hubF, f, rand = false, innen = innenX) => xs.map((x) => { const y = yF(x), w = rand ? 0 : innen(x); return { x, y, z: zTeil(x, y, w) + hubF(x), f: typeof f === 'function' ? f(x) : f, w: innen === innenRinne ? 0.35 * w : w }; });
    const innenRinne = (x) => 1 - weich((Math.abs(x) - 0.004 * H) / (0.003 * H));
    const zeilen = [
      zeile(() => yTop, () => -sink, EINS, true),
      ...(fein ? [zeile((x) => mische(yTop, yM + ho(x), 0.4), rinne, EINS, false, innenRinne)] : []),
      zeile((x) => mische(yTop, yM + ho(x), 0.78), rinne, EINS, false, innenRinne),
      zeile((x) => yM + ho(x), lippe(0.0014 * H), malF(EINS, 1.03)),          // Lippenrand (Haut)
      zeile((x) => yM + ho(x), lippe(0.0014 * H), LIPPE_O),                    // Lippenrand (Lippe)
      zeile((x) => yM + 0.5 * ho(x), lippe(0.0024 * H), LIPPE_O),
      ...(fein ? [zeile((x) => yM + 0.12 * ho(x), lippe(0.0024 * H), malF(LIPPE_O, 0.85))] : []),
      zeile(() => yM, lippe(0.0005 * H), SPALTE),
      ...(fein ? [zeile((x) => yM - 0.12 * hu(x), lippe(0.0026 * H), malF(LIPPE_U, 0.88))] : []),
      zeile((x) => yM - 0.5 * hu(x), lippe(0.0027 * H), LIPPE_U),
      zeile((x) => yM - hu(x), lippe(0.0013 * H), LIPPE_U),
      zeile((x) => yM - hu(x), lippe(0.0013 * H), EINS),
      zeile((x) => yM - hu(x) - 0.0035 * H, () => -sink, EINS, true),
    ];
    return angleiche(glatt(gitter(zeilen)), zeilen);
  }

  // --- Ohren: Umriss oben breit, unten das Ohrläppchen; Krempe (Helix), Gegenleiste, Ohrmuschel, Rückseite ---
  function ohr(s) {
    const [n, fein] = A.ohr;
    const yTop = yA + 0.0086 * H, yBot = yN - 0.0012 * H, Hh = (yTop - yBot) / 2, W = 0.55 * Hh, yO = (yTop + yBot) / 2, zO = -0.065 * Rt;
    const xS = R * kb * breiteBei(yO) * Math.sqrt(Math.max(0.05, 1 - (zO / (Rt * hintenBei(yO))) ** 2));
    const O = new THREE.Vector3(s * (xS + 0.0008 * H), yO, zO);
    const psi = 0.32, en = new THREE.Vector3(s * Math.cos(psi), 0, Math.sin(psi));
    const ev = new THREE.Vector3(0, Math.cos(0.18), -Math.sin(0.18)); ev.addScaledVector(en, -ev.dot(en)).normalize();
    const ea = new THREE.Vector3().crossVectors(ev, en).normalize(); if (ea.z < 0) ea.negate();
    // Ringe [Anteil zum Rand, Höhe über der Ebene (× H), Helligkeit]: Vorderseite von der Muschel zum Rand, dann die
    // Rückseite zurück zum Kopf
    const vorn = fein
      ? [[0, -0.0026, 0.62], [0.32, -0.0011, 0.82], [0.55, 0.0009, 1], [0.74, -0.0001, 0.9], [0.9, 0.0019, 1.02], [1, 0.0006, 1]]
      : [[0, -0.0022, 0.66], [0.4, -0.0004, 0.9], [0.78, 0.0015, 1.02], [1, 0.0006, 1]];
    const hinten = fein ? [[0.97, -0.0022, 0.95], [0.82, -0.0068, 0.9]] : [[0.85, -0.0062, 0.9]];
    const ringe = [...vorn.map((x) => [...x, true]), ...hinten.map((x) => [...x, false])];
    const c = [0.28 * W, -0.12 * Hh], P = new THREE.Vector3();
    const zeilen = ringe.map(([r, h0, hell, istVorn], i) => Array.from({ length: n }, (_, j) => {
      const b = (j / n) * Math.PI * 2, bw = Math.atan2(Math.sin(b), Math.cos(b));
      const ua = W * Math.cos(b) * (0.84 + 0.16 * Math.sin(b)), ub = Hh * Math.sin(b);
      let h = h0 * H;
      if (istVorn && r >= 0.5) h = mische(h, -0.0024 * H, weich(1 - Math.abs(bw)));                     // vorn angewachsen
      if (fein && i === 2) {
        if (!(bw > 0.9 || bw < -2.4)) h = -0.0003 * H;                                                  // Gegenleiste oben/hinten
        h += 0.0011 * H * Math.exp(-(((bw + 0.3) / 0.35) ** 2));                                         // Ecke vor der Muschel
      }
      if (istVorn && r >= 0.3 && bw > -2.3 && bw < -0.9) h = 0.0005 * H;                                 // Ohrläppchen
      P.copy(O).addScaledVector(ea, c[0] + r * (ua - c[0])).addScaledVector(ev, c[1] + r * (ub - c[1])).addScaledVector(en, h);
      const rand = istVorn && r > 0.85;
      return { x: P.x, y: P.y, z: P.z, f: rand ? [1.04 * hell, 0.95 * hell, 0.94 * hell] : [hell, hell, hell] };
    }));
    const geo = glatt(gitter(zeilen, true));
    return richte(geo, n * 1 + 2, en.x, en.y, en.z);
  }

  // --- Bart in der Haarfarbe (im Netz des Kopfes) ---
  const bart = [], marken = ['nase', 'auge', 'braue', 'lippen', 'ohrmuschel', 'brauenbogen', 'wangenknochen'];
  const BART = F(HAAR);
  if (m.bart === 'schnurrbart' || m.bart === 'vollbart') {
    const yS = mische(yN, yM + ho(0), 0.55);
    for (const s of [1, -1]) {
      const g = kugel(1, 0.0108 * H * Math.sqrt(mw / (0.0148 * H)), 0.0025 * H, 0.0034 * H, 8, 5).rotateZ(-s * 0.3);
      g.translate(s * 0.0082 * H, yS, flaeche(s * 0.0082 * H, yS) + 0.0017 * H);
      bart.push(faerbeG(g, BART));
    }
    marken.push('bart-schnurrbart');
  }
  // Bart als Fläche auf der Haut (Figurenwerkstatt W5): Spalten nach der Richtung φ (bis ±phMax), Zeilen von der Oberkante
  // oben(φ) bis unter den Kiefer; am Rand dünn und zur Hautfarbe hin aufgehellt, zum Kinn dicker; lang: Spitze unter dem Kinn
  function bartFlaeche(phMax, nS, nZ, oben, dicke, lang) {
    const zeilen = Array.from({ length: nZ + 1 }, (_, i) => Array.from({ length: nS + 1 }, (_, j) => {
      const ph = -phMax + (2 * phMax * j) / nS, q = i / nZ, y0 = oben(Math.abs(ph)), y = mische(y0, -0.985 * Rh, q ** 0.85), vz = Math.cos(ph);
      const v = { x: R * kb * breiteBei(y) * Math.sin(ph), y, z: Rt * vz * (vz < 0 ? hintenBei(y) : vornBei(y)) };
      const l = hyp(v.x, v.z) || 1, seite = weich((phMax - Math.abs(ph)) / 0.3), voll = weich(q / 0.3) * seite;
      const d = woelbung(v.x, v.y, v.z) + mische(-0.0004 * H, dicke * (0.85 + 0.15 * Math.cos(j * 2.4 + i)), voll);
      v.x += (v.x / l) * d; v.z += (v.z / l) * d;
      const vorn = Math.exp(-((ph / 0.5) ** 2)); v.y -= lang * vorn * weich((q - 0.55) / 0.45) + 0.4 * dicke * weich((q - 0.6) / 0.4) * seite;
      return { ...v, f: mischeF(mischeF(EINS, BART, 0.6), malF(BART, 0.9 + 0.16 * ((j * 7 + i * 3) % 5) / 4), voll) };
    }));
    return richte(glatt(gitter(zeilen)), (nZ >> 1) * (nS + 1) + (nS >> 1), 0, 0, 1);
  }
  const unterLippe = yM - hu(0) - 0.0025 * H;
  if (m.bart === 'kinnbart') { bart.push(bartFlaeche(0.62, 10, 6, (a) => unterLippe - 0.004 * H - 0.004 * H * a, 0.0034 * H, 0.012 * H)); marken.push('bart-kinn'); }
  if (m.bart === 'vollbart') {
    // Oberkante: vom Haar an der Schläfe die Wange hinab zum Mundwinkel, unter der Unterlippe hindurch
    const kante = [[0, unterLippe], [0.3, yM - 0.001 * H], [0.5, yM + 0.007 * H], [0.95, yM + 0.012 * H], [1.3, yA - 0.012 * H], [1.5, yA + 0.004 * H], [1.8, yA - 0.02 * H], [2.1, yM]];
    const oben = (a) => { let i = 0; while (i < kante.length - 2 && a > kante[i + 1][0]) i++; return mische(kante[i][1], kante[i + 1][1], weich((a - kante[i][0]) / (kante[i + 1][0] - kante[i][0]))); };
    bart.push(bartFlaeche(1.95, 24, 7, oben, 0.0042 * H, 0.007 * H)); marken.push('bart-voll');
  }
  function faerbeG(g, f) {
    const n = g.attributes.position.count, a = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { a[i * 3] = f[0]; a[i * 3 + 1] = f[1]; a[i * 3 + 2] = f[2]; }
    g.setAttribute('color', new THREE.BufferAttribute(a, 3));
    return g;
  }

  // Hals
  const hals = rohr([{ y: -0.126 * H, rx: 0.031 * H, z: -0.008 * H }, { y: -0.085 * H, rx: 0.0275 * H, rz: 0.03 * H, z: -0.006 * H }, { y: -0.04 * H, rx: 0.03 * H, z: -0.004 * H }], 10);

  // Oberlider und Augäpfel stehen am Anfang des Netzes (Blinzeln und Blick ändern nur diesen Teil des Puffers)
  const aepfel = fuege([augapfel(1), augapfel(-1)]), nAuge = aepfel.attributes.position.count / 2, beweglich = (nOberlid + 2 * nAuge) * 3;
  const augenRuhe = { p: aepfel.attributes.position.array.slice(), n: aepfel.attributes.normal.array.slice() };
  const geo = fuege([oberlid, aepfel, schaedelGeo, hals, glanz(1), glanz(-1), lidGeo(false, 0), ...braue(1), ...braue(-1), nase(), mund(), ohr(1), ohr(-1), ...bart]);
  const lider = {
    anzahl: nOberlid,
    mitte: 4 * (A.auge + 1) + A.auge / 2,     // Ecke in der Mitte der Lidkante (linkes Auge)
    // t: 0 offen … 1 geschlossen; ziel: Geometrie des Kopfes
    setze(t, ziel) {
      lidT = klemme(t, 0, 1);
      const p = lidHilfe.attributes.position.array;
      let k = 0;
      for (const s of [1, -1]) for (const z of lidZeilen(s, true, lidT, lidHebt)) for (const q of z) { p[k++] = q.x; p[k++] = q.y; p[k++] = q.z; }
      lidHilfe.computeVertexNormals();
      ziel.attributes.position.array.set(p, 0); ziel.attributes.normal.array.set(lidHilfe.attributes.normal.array, 0);
      melde(ziel);
    },
  };
  let lidT = 0, lidHebt = 0;
  function melde(ziel) {
    for (const a of [ziel.attributes.position, ziel.attributes.normal]) { a.clearUpdateRanges(); a.addUpdateRange(0, beweglich); a.needsUpdate = true; }
  }
  // Blick (Figurenwerkstatt W5): dreht die Augäpfel um ihre Mitte (rad; gier nach links, also +x, nick nach oben); das
  // Oberlid folgt dem senkrechten Blick
  const augen = {
    setze(gier, nick, ziel) {
      const cg = Math.cos(gier), sg = Math.sin(gier), cn = Math.cos(nick), sn = Math.sin(nick), P = ziel.attributes.position.array, N = ziel.attributes.normal.array;
      for (let e = 0, i = 0; e < 2; e++) {
        const ex = (e ? -1 : 1) * xA;
        for (let k = 0; k < nAuge; k++, i++) for (const [q, aus, mx, my, mz] of [[augenRuhe.p, P, ex, yA, ez], [augenRuhe.n, N, 0, 0, 0]]) {
          const x = q[i * 3] - mx, y0 = q[i * 3 + 1] - my, z0 = q[i * 3 + 2] - mz, y = y0 * cn + z0 * sn, z = z0 * cn - y0 * sn, o = (nOberlid + i) * 3;
          aus[o] = mx + x * cg + z * sg; aus[o + 1] = my + y; aus[o + 2] = mz + z * cg - x * sg;
        }
      }
      lidHebt = klemme(nick * 0.75, -0.35, 0.2);
      lider.setze(lidT, ziel);
    },
  };
  const masse = {
    augenAbstand: 2 * xA, augenRadius: re, nasenLaenge: yR - yN, nasenBreite, mundBreite: 2 * mw, kinnBreite: 2 * kinnB,
    augenHoehe: yA, nasenboden: yN, mund: yM, kinn: yC,
  };
  return { geo, lider, augen, masse, marken, flaeche, huelle };
}

// ---------------------------------------------------------------------------------------------------------------
// Haar: Kappe als Grundfläche, bei kinn- und schulterlangem Haar ein Vorhang, bei Stirnfransen ein Saum; darüber
// spitz zulaufende Büschel, die vom Wirbel aus in Richtung der Frisur liegen. o: { H, gesicht, m, HAAR, stufe, helm,
// flaeche (Gesichtsfläche aus baueKopf) }. Rückgabe: { geo, bueschel, marken }
export function baueHaar(o) {
  const { H, gesicht: G, m } = o;
  // (ohneBueschel: nur Kappe und Vorhang, für die mittlere Entfernung der Bewohner; Mega-Auftrag 9.4)
  const C = CONFIG.figurdetail, nMax = o.ohneBueschel ? 0 : C.bueschel[o.stufe] ?? C.bueschel.mittel, L = C.bueschelGlieder[o.stufe] ?? 3;
  const [kb, kh, kt] = G.kopf;
  const gewellt = m.haarstil === 'gewellt', pony = m.haarstil === 'pony', helm = !!o.helm;
  const hx = kb / 0.92, voll = helm ? 1 : 1.05;
  const marken = [];
  // Kappe: nach hinten gekippt, damit die Stirn frei bleibt und der Nacken bedeckt ist
  const sk = [0.95 * hx * voll, ((1.1 * kh) / 1.12) * voll, 1.04 * kt * voll], rk = 0.066 * H, ty = 0.008 * H, tz = -0.005 * H;
  const welle = (x, y, z) => (gewellt ? 1 + 0.04 * Math.sin(7 * Math.atan2(x, z)) * Math.sin(y / (0.0105 * H)) : 1);
  // (Mega-Auftrag N3: Tonsur des Pfarrers: kreisrund geschoren am Wirbel, Winkel thT vom Wirbel)
  const thT = m.tonsur ? 0.36 : 0;
  if (thT) marken.push('tonsur');
  const ck = Math.cos(0.52), sn = Math.sin(0.52), HF = C.haarform;
  // Haaransatz (Figurenwerkstatt W5): Winkel vom Wirbel je Richtung φ (0 vorn): Stirn, Geheimratsecken, Schläfe, Nacken
  const ansatz = (ph) => {
    const a = Math.abs(Math.atan2(Math.sin(ph), Math.cos(ph))), P = HF.ansatz;
    let i = 0; while (i < P.length - 2 && a > P[i + 1][0]) i++;
    return mische(P[i][1], P[i + 1][1], weich((a - P[i][0]) / (P[i + 1][0] - P[i][0])));
  };
  // Punkt im Haar (Winkel θ vom Wirbel, φ = 0 vorn): Dicke des Haars über dem Schädel, am Ansatz auslaufend, dazu ab
  const dick0 = HF.dicke[helm ? 0 : 1] * H, dickR = HF.dickeRand * H;
  const kappe = (th, ph, ab = 0) => {
    const ux = Math.sin(th) * Math.sin(ph), uy = Math.cos(th), uz = Math.sin(th) * Math.cos(ph);
    const y2 = uy * ck + uz * sn, z2 = -uy * sn + uz * ck;
    let nx = ux / sk[0], ny = y2 / sk[1], nz = z2 / sk[2];
    const l = hyp3(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l;
    const q = th / ansatz(ph), r0 = o.huelle(ux, y2, z2) + mische(dick0, dickR, weich((q - 0.55) / 0.45)) + (o.stufe === 'einfach' ? 0.0035 * H : 0);      // (grobe Netze: mehr Abstand)
    const w = welle(ux * r0, y2 * r0, z2 * r0);
    return { x: ux * r0 * w + nx * ab, y: y2 * r0 * w + ny * ab, z: z2 * r0 * w + nz * ab, nx, ny, nz };
  };
  // Kappe: Gitter vom Wirbel bis zum Haaransatz, der Rand liegt an der Haut
  const [kZ, kS] = o.stufe === 'hoch' ? [8, 20] : o.stufe === 'einfach' ? [4, 14] : [6, 16], zeilenK = Array.from({ length: kZ + 1 }, (_, i) => Array.from({ length: kS + 1 }, (_, j) => {
    const ph = -Math.PI + (2 * Math.PI * j) / kS, th = mische(thT, ansatz(ph), i / kZ), p = kappe(th, ph), f = 0.8 + 0.12 * weich(1 - i / kZ);
    return { x: p.x, y: p.y, z: p.z, f: [f, f, f], u: (j / kS) * 7, v: (i / kZ) * 2 };
  }));
  const teile = [richte(glatt(gitter(zeilenK)), (kZ >> 1) * (kS + 1) + kS / 2, 0, 0.6, 0.8)];
  const lang = m.haarlaenge === 'lang' ? 0.17 * H : m.haarlaenge === 'mittel' ? 0.1 * H : 0;
  // Vorhang: Haar fällt hinten und seitlich herab (kinnlang bzw. schulterlang)
  let vorhang = null;
  if (lang > 0) {
    const fa = gewellt ? 0.13 : 0.05, a = Math.PI * 0.36;
    vorhang = [
      { y: 0.034 * H, rx: 0.06 * H * hx, rz: 0.062 * H * kt, z: -0.004 * H },
      { y: -0.002 * H, rx: 0.07 * H * hx, rz: 0.072 * H * kt, z: -0.004 * H, falten: fa * 0.3 },
      { y: 0.012 * H - lang * 0.55, rx: 0.07 * H * hx, rz: 0.068 * H * kt, z: -0.007 * H, falten: fa * 0.7 },
      { y: 0.012 * H - lang, rx: (lang > 0.12 * H ? 0.074 : 0.066) * H * hx, rz: 0.064 * H * kt, z: -0.01 * H, falten: fa, f: 0.9 },
      { y: 0.024 * H - lang, rx: 0.05 * H * hx, rz: 0.046 * H * kt, z: -0.008 * H, f: 0.6 },
    ];
    teile.push(rohr(vorhang, 18, { bogen: [a, Math.PI * 2 - a], faltenZahl: gewellt ? 9 : 15, kachelM: 0.035 }));
    marken.push('haar-lang');
  }
  if (gewellt) marken.push('haar-welle');
  if (pony) {
    const a = Math.PI * 0.3, y0 = (0.046 * H * kh) / 1.12;
    teile.push(rohr([{ y: y0, rx: 0.05 * H * kb, rz: 0.052 * H * kt }, { y: y0 - 0.014 * H, rx: 0.06 * H * kb, rz: 0.0615 * H * kt, falten: 0.03 }, { y: y0 - 0.03 * H, rx: 0.0615 * H * kb, rz: 0.062 * H * kt, falten: 0.05, f: 0.9 }], 10, { bogen: [-a, a], faltenZahl: 22, kachelM: 0.035 }));
    marken.push('haar-pony');
  }
  // Vorhang an der Höhe y in Richtung α (0 vorn): Mitte und Halbmesser
  const vorhangBei = (y, al, mehr) => {
    const v = vorhang; let i = 0;
    while (i < v.length - 3 && y < v[i + 1].y) i++;
    const a = v[i], b = v[i + 1], t = klemme((a.y - y) / (a.y - b.y), 0, 1);
    const rx = mische(a.rx, b.rx, t) * (1 + mehr), rz = mische(a.rz, b.rz, t) * (1 + mehr), zc = mische(a.z, b.z, t);
    return { x: rx * Math.sin(al), y, z: zc + rz * Math.cos(al), nx: Math.sin(al), ny: 0, nz: Math.cos(al) };
  };

  // Büschel
  const r = zufall(9173 + (gewellt ? 7 : 0) + (pony ? 13 : 0) + Math.round((lang / H) * 100));
  const thMax = 0.57 * Math.PI, thR = 0.8 * thMax, pfadMax = ansatz, breite0 = Math.min(0.026 * H, 0.0145 * H * Math.sqrt(120 / Math.max(1, nMax)));
  const grat = helm ? 0.22 : nMax < 40 ? 0.25 : 0.44, bogenHoch = nMax < 40 ? 0.4 : 1;
  const pos = [], col = [], uv = [], idx = [];
  let bueschel = 0;
  const T = new THREE.Vector3(), N = new THREE.Vector3(), Q = new THREE.Vector3();
  for (let i = 0; i < nMax; i++) {
    const zz = 1 - ((i + 0.5) / nMax) * (1 - Math.cos(thR));
    let th0 = Math.acos(zz) * (0.9 + 0.1 * r());
    if (thT) th0 = thT + 0.05 + th0 * (1 - (thT + 0.05) / thMax);
    const ph0 = i * 2.39996 + (r() - 0.5) * 0.3;
    const breit = breite0 * (0.8 + 0.4 * r()), ab0 = (helm ? 0.45 : 1) * (0.0007 * H + 0.0022 * H * r());
    const drift = (r() - 0.5) * 0.22, hell = 0.84 + 0.3 * r(), phase = r() * 6.3;
    const phW = Math.atan2(Math.sin(ph0), Math.cos(ph0));
    const pfad = [];
    // vorn endet das Büschel auf der Kappe (der Haaransatz bleibt ruhig), seitlich an ihrem Rand, im Nacken darüber hinaus
    // (Figurenwerkstatt W5: kurzes Haar fällt vorn unregelmäßig und leicht zur Seite über den Haaransatz in die Stirn)
    const aw = Math.abs(phW), rand = pfadMax(ph0), kurzVorn = !vorhang && !pony && !helm && aw < 1.0;
    const thEnde = kurzVorn ? rand + HF.stirn[0] + (HF.stirn[1] - HF.stirn[0]) * r() : aw < 0.9 ? rand - 0.03 - 0.05 * r() : aw < 1.7 ? rand - 0.01 + 0.03 * r() : rand + 0.03 + 0.06 * r();
    th0 = Math.min(th0, thEnde - 0.35);
    const zug = kurzVorn ? HF.scheitelzug : 0;
    // (langes Haar: vorn am Scheitel geteilt, die Büschel fallen zu beiden Seiten am Gesicht vorbei)
    if (vorhang && !pony && aw < 1.45) {
      const s = phW >= 0 ? 1 : -1, zu = s * (1.32 + 0.25 * r()), tief = r() * 0.05;
      for (let k = 0; k <= L; k++) { const t = k / L, ph = mische(phW, zu, t ** 1.25), th = mische(th0, ansatz(ph) - 0.02 - tief, t ** 0.8); pfad.push(kappe(th, ph, ab0 * weich(t / 0.3) + 0.0012 * H * Math.sin(Math.PI * t))); }
    } else for (let k = 0; k <= L; k++) {
      const t = k / L, th = mische(th0, thEnde, t);
      pfad.push(kappe(th, ph0 + drift * t + zug * t * t + (gewellt ? 0.06 * Math.sin(t * 5 + phase) : 0), ab0 * weich(t / 0.3) - 0.0012 * H * (1 - weich(t / 0.25)) + 0.0014 * H * bogenHoch * Math.sin(Math.PI * t) * (1 - th0 / thMax)));
    }
    const e = pfad[pfad.length - 1];
    if (pony && Math.abs(phW) < 0.95 && o.flaeche) {
      // Stirnfransen: über die Stirn bis knapp über die Brauen
      const yEnde = (0.017 * H * kh) / 1.12 + 0.003 * H * r();
      for (const t of [0.5, 1]) {
        const x = e.x * mische(1, 0.97, t), y = mische(e.y, yEnde, t), z = o.flaeche(x, y) + ab0 + 0.0012 * H;
        pfad.push({ x, y, z, nx: 0, ny: 0.3, nz: 0.95 });
      }
    } else if (vorhang) {
      // langes Haar fällt am Vorhang entlang herab (nicht vor dem Gesicht)
      const al = Math.atan2(e.x, e.z + 0.004 * H);
      if (Math.abs(al) > 1.2) {
        const yEnde = (0.012 * H - lang) * (0.93 + 0.1 * r()), mehr = 0.03 + ab0 / (0.07 * H);
        for (const t of [0.35, 0.7, 1]) {
          const y = mische(Math.min(e.y, 0.0) - 0.008 * H, yEnde, t), w = gewellt ? 0.07 * Math.sin(y / (0.022 * H) + phase) : 0;
          pfad.push(vorhangBei(y, al + w, mehr));
        }
      }
    }
    // unter dem Helm verdeckte Büschel entfallen
    if (helm && pfad.every((p) => p.y > 0.004 * H)) continue;
    bueschel++;
    const n0 = pos.length / 3, nP = pfad.length;
    for (let k = 0; k < nP; k++) {
      const p = pfad[k], t = k / (nP - 1);
      const a = pfad[Math.max(0, k - 1)], b = pfad[Math.min(nP - 1, k + 1)];
      T.set(b.x - a.x, b.y - a.y, b.z - a.z).normalize();
      N.set(p.nx, p.ny, p.nz);
      Q.crossVectors(T, N).normalize();
      const w = breit * (1 - t) ** 0.75 * (t < 0.1 ? 0.7 + 3 * t : 1) * 0.5;
      const f = hell * (0.74 + 0.26 * weich(t / 0.35));
      pos.push(p.x - Q.x * w, p.y - Q.y * w, p.z - Q.z * w, p.x + N.x * w * grat, p.y + N.y * w * grat, p.z + N.z * w * grat, p.x + Q.x * w, p.y + Q.y * w, p.z + Q.z * w);
      col.push(f * 0.92, f * 0.92, f * 0.92, f * 1.06, f * 1.06, f * 1.06, f * 0.92, f * 0.92, f * 0.92);
      uv.push(0, t * 3, 0.45, t * 3, 0.9, t * 3);
    }
    for (let k = 0; k < nP - 1; k++) for (let j = 0; j < 2; j++) {
      const a = n0 + k * 3 + j, b = a + 1, c = a + 3, d = b + 3;
      idx.push(a, c, b, b, c, d);
    }
  }
  if (bueschel > 0) {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    g.setIndex(idx);
    g.computeVertexNormals();
    teile.push(g);
  }
  marken.push('haar-bueschel');
  return { geo: fuege(teile), bueschel, marken };
}
