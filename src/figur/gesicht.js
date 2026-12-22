// Gesicht und Haare der Figuren (Spielfigur und Bewohner).
// Der Kopf ist das Grundnetz aus kopfnetz.js (freie Daten von MakeHuman), geformt nach Gesichtstyp, Reglern, Geschlecht und
// Alter. Dazu kommen hier Augäpfel mit Iris und Glanzpunkt, Lidschlag, Brauen, Bart, Farben und Mimik; alles bildet ein
// Netz. Das Haar besteht aus spitz zulaufenden Büscheln über einer Kappe, ebenfalls in einem Netz. Die Feinheit richtet
// sich nach der Grafikstufe (CONFIG.figurdetail). Maße als Anteile der Körpergröße H.
import * as THREE from 'three';
import { CONFIG } from '../config.js';
import { hyp, hyp3 } from '../kern/mathe.js';
import { fuege, verhaeltnis, forme, rohr } from './gestalt.js';
import { kopfNetz } from './kopfnetz.js';
import { mimikGewichte } from './gesichtsregung.js';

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

// Haaransatz (Figurenwerkstatt W5): Winkel vom Wirbel je Richtung φ (0 vorn): Stirn, Geheimratsecken, Schläfe, Nacken. Der
// Wirbel liegt um NEIGUNG nach hinten gekippt
const NEIGUNG = 0.52;
function ansatz(ph) {
  const a = Math.abs(Math.atan2(Math.sin(ph), Math.cos(ph))), P = CONFIG.figurdetail.haarform.ansatz;
  let i = 0; while (i < P.length - 2 && a > P[i + 1][0]) i++;
  return mische(P[i][1], P[i + 1][1], weich((a - P[i][0]) / (P[i + 1][0] - P[i][0])));
}

// ---------------------------------------------------------------------------------------------------------------
// Kopf mit Gesicht. o: { H, gesicht (GESICHTER), m (Merkmale mit Reglern), HAUT, HAAR, auge, stufe, person, bedeckt (kein Haarnetz) }
// Rückgabe: { geo (mit aMimik), lider: { anzahl, setze(t, ziel) }, augen, masse, marken, flaeche(x, y), huelle }
export function baueKopf(o) {
  const { H, gesicht: G, m, HAUT, HAAR, person: P } = o;
  const C = CONFIG.figurdetail, A = C.kopf[o.stufe] || C.kopf.mittel, K = C.kopfbau, RG = C.regler;
  const regel = (k) => 1 + RG[k] * klemme(Number(m[k]) || 0, -1, 1);
  const [kb, kh, kt] = G.kopf, [nb, nl, nv] = G.nase;
  const F = (hex, hell = 1) => verhaeltnis(hex, HAUT, hell);

  // --- Grundnetz: Gesichtstyp, Regler, Geschlecht und Alter als Mischung der Formziele (kopfnetz.js) ---
  const formen = { ...(G.form || {}) };
  if (P && P.kind) formen.kind = K.kind;
  else if (P && P.frau) { formen.frau = 1; if (P.alt) formen.altFrau = K.alt; for (const k of K.maennlich) if (formen[k]) formen[k] *= 0.35; } else if (P && P.alt) formen.altMann = K.alt;
  const N = kopfNetz({ stufe: o.stufe, H, streck: [K.breite * kb / 0.81, K.hoehe * kh / 1.12, K.tiefe * kt], gewichte: formen, faktoren: {
    augenAbstand: regel('augenAbstand'), augenGroesse: regel('augenGroesse'), nasenTiefe: 1 + 0.6 * (nv - 1), nasenLaenge: (1 + 0.22 * (nl - 1)) * regel('nasenLaenge'),
    nasenBreite: (1 + 0.55 * (nb - 1)) * regel('nasenBreite'), mundBreite: regel('mundBreite'), kinnBreite: regel('kinnBreite') } });
  const { anzahl: n, pos, marken: M } = N, E = N.auge, re = E.r * 0.985, xA = E.x, yA = E.y, yM = M.spalte.y, mw = M.winkel.x, yN = M.basis.y;
  // Lippenrot: nur zwischen den Lippenrändern (die Lippenform der Daten zieht die Haut darüber mit)
  const rot = Float32Array.from(N.lippe, (w, i) => {
    const q = Math.min(1, Math.abs(pos[i * 3]) / (mw * 1.04)), y = pos[i * 3 + 1] - yM, b = Math.sqrt(1 - q * q) * H, r2 = 0.0011 * H;
    return weich((w - 0.2) / 0.35) * (1 - weich((y - K.oberlippe * b + r2 / 2) / r2)) * (1 - weich((-y - K.unterlippe * b * 0.95 + r2 / 2) / r2));
  });
  const kleinstes = (fn) => { let w = 1e9; for (let i = 0; i < n; i++) w = Math.min(w, fn(i)); return w; };
  const yC = kleinstes((i) => (pos[i * 3 + 2] > 0.032 * H && N.offen[i] > 0.2 ? pos[i * 3 + 1] : 1e9));      // Unterkante des Kinns

  // Normalen des Grundnetzes für eine Lage der Ecken
  const normalen = (p) => {
    const a = new Float32Array(n * 3), I = N.index;
    for (let k = 0; k < I.length; k += 3) {
      const u = I[k] * 3, v = I[k + 1] * 3, w = I[k + 2] * 3, x1 = p[v] - p[u], y1 = p[v + 1] - p[u + 1], z1 = p[v + 2] - p[u + 2], x2 = p[w] - p[u], y2 = p[w + 1] - p[u + 1], z2 = p[w + 2] - p[u + 2];
      const nx = y1 * z2 - z1 * y2, ny = z1 * x2 - x1 * z2, nz = x1 * y2 - y1 * x2;
      for (const q of [u, v, w]) { a[q] += nx; a[q + 1] += ny; a[q + 2] += nz; }
    }
    for (let k = 0; k < n * 3; k += 3) { const l = hyp3(a[k], a[k + 1], a[k + 2]) || 1; a[k] /= l; a[k + 1] /= l; a[k + 2] /= l; }
    return a;
  };

  // --- Bart: Haut im Bartbereich wird gewölbt und gefärbt, darüber einzelne Büschel ---
  const marken = ['nase', 'auge', 'braue', 'lippen', 'ohrmuschel', 'brauenbogen', 'wangenknochen'], unterLippe = yM - K.unterlippe * H;
  const kante = [[0, unterLippe], [0.3, yM - 0.001 * H], [0.5, yM + 0.006 * H], [0.9, yM + 0.011 * H], [1.15, yM + 0.02 * H], [1.32, yA - 0.008 * H], [1.7, yA - 0.002 * H], [2.1, yM]];
  const oben = (a) => { let i = 0; while (i < kante.length - 2 && a > kante[i + 1][0]) i++; return mische(kante[i][1], kante[i + 1][1], weich((a - kante[i][0]) / (kante[i + 1][0] - kante[i][0]))); };
  const bart = new Float32Array(n), schnurr = m.bart === 'schnurrbart' || m.bart === 'vollbart', kinnbart = m.bart === 'kinnbart', voll = m.bart === 'vollbart';
  // Anteil des Barts an der Stelle (x, y, z) der Haut
  const bartBei = (x0, y, z) => {
    const x = Math.abs(x0), a = Math.atan2(x, z); let w = 0;
    if (schnurr) w = Math.max(w, weich((yN - 0.0005 * H - y) / (0.0022 * H)) * weich((y - yM + 0.0012 * H) / (0.002 * H)) * (1 - weich((x - mw * 1.05) / (0.004 * H))) * weich(z / (0.03 * H)));
    if (voll) w = Math.max(w, weich((oben(a) - y) / (0.0045 * H)) * weich((y - yC + 0.001 * H) / (0.006 * H)) * (1 - weich((a - 1.74) / 0.14)));
    if (kinnbart) w = Math.max(w, weich((unterLippe - 0.002 * H - y) / (0.004 * H)) * weich((y - yC + 0.008 * H) / (0.008 * H)) * (1 - weich((x - 0.014 * H) / (0.006 * H))) * weich(z / (0.03 * H)));
    return w;
  };
  if (schnurr || kinnbart) {
    const B = K.bart;
    for (let i = 0; i < n; i++) bart[i] = bartBei(pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2]) * (1 - rot[i]) * weich((N.offen[i] - 0.05) / 0.12) * (1 - N.ohr[i]);
    const no = normalen(pos), d = (voll ? B.voll : kinnbart ? B.kinn : B.schnurr) * H, lang = (voll ? B.langVoll : kinnbart ? B.langKinn : 0) * H;
    for (let i = 0; i < n; i++) if (bart[i] > 0) {
      const y = pos[i * 3 + 1], k = i * 3, tief = weich((unterLippe - y) / Math.max(1e-6, unterLippe - yC)) * Math.exp(-((pos[k] / (0.018 * H)) ** 2));
      for (let q = 0; q < 3; q++) pos[k + q] += no[k + q] * d * bart[i];
      pos[k + 1] -= lang * tief * bart[i]; pos[k + 2] += 0.3 * lang * tief * bart[i];
    }
    if (schnurr) marken.push('bart-schnurrbart'); if (kinnbart) marken.push('bart-kinn'); if (voll) marken.push('bart-voll');
  }

  // --- Lage und Normale der vorderen Fläche an der Stelle (x, y): Raster über die Dreiecke des Gesichts ---
  const nRuhe = normalen(pos);
  let feld = null;
  const RB = 0.0014 * H, RX = 74, RY = 100, RX0 = -0.052 * H, RY0 = -0.075 * H;
  function lies() {
    feld = new Float32Array(RX * RY).fill(-1);
    const I = N.index;
    for (let k = 0; k < I.length; k += 3) {
      const a = I[k] * 3, b = I[k + 1] * 3, c = I[k + 2] * 3;
      if (pos[a + 2] < 0.01 * H) continue;
      const x0 = pos[a], y0 = pos[a + 1], x1 = pos[b], y1 = pos[b + 1], x2 = pos[c], y2 = pos[c + 1], det = (y1 - y2) * (x0 - x2) + (x2 - x1) * (y0 - y2);
      if (det <= 1e-12) continue;
      const i0 = Math.max(0, Math.ceil((Math.min(x0, x1, x2) - RX0) / RB)), i1 = Math.min(RX - 1, Math.floor((Math.max(x0, x1, x2) - RX0) / RB)), j0 = Math.max(0, Math.ceil((Math.min(y0, y1, y2) - RY0) / RB)), j1 = Math.min(RY - 1, Math.floor((Math.max(y0, y1, y2) - RY0) / RB));
      for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
        const x = RX0 + i * RB, y = RY0 + j * RB, u = ((y1 - y2) * (x - x2) + (x2 - x1) * (y - y2)) / det, v = ((y2 - y0) * (x - x2) + (x0 - x2) * (y - y2)) / det;
        if (u < -1e-6 || v < -1e-6 || u + v > 1 + 1e-6) continue;
        const z = u * pos[a + 2] + v * pos[b + 2] + (1 - u - v) * pos[c + 2], q = j * RX + i; if (z > feld[q]) feld[q] = z;
      }
    }
  }
  const flaeche = (x, y) => {
    if (!feld) lies();
    const a = klemme((x - RX0) / RB, 0, RX - 1.001), b = klemme((y - RY0) / RB, 0, RY - 1.001), i = Math.floor(a), j = Math.floor(b), u = a - i, v = b - j, q = j * RX + i;
    let s = 0, w = 0; for (const [k, g] of [[q, (1 - u) * (1 - v)], [q + 1, u * (1 - v)], [q + RX, (1 - u) * v], [q + RX + 1, u * v]]) if (feld[k] > 0) { s += feld[k] * g; w += g; }
    if (w > 0.01) return s / w;
    // (neben dem Gesicht: Schnitt mit der Hülle des Schädels)
    let z0 = 0, z1 = 0.09 * H; for (let k2 = 0; k2 < 14; k2++) { const zm = (z0 + z1) / 2; if (N.huelle(x, y, zm) > 1) z0 = zm; else z1 = zm; }
    return z0;
  };

  // --- Farben: Verschattung der Vertiefungen (rötlich), Lippen, Wangen, Nase und Ohren rosiger, Lidkante, Bart ---
  const lidWeg = N.regung('lid'); let lidMax = 1e-9; for (let i = 0; i < n; i++) lidMax = Math.max(lidMax, -lidWeg[i * 3 + 1]);
  const BART = F(HAAR), WIMPER = mischeF(F(0x1a1410), F(HAAR), 0.25), LIPPE = P && P.frau ? K.lippeFrau : K.lippe, MUND = F(0x3a1512), farbe = new Float32Array(n * 3), r = zufall(31);
  for (let i = 0; i < n; i++) {
    const x = Math.abs(pos[i * 3]), y = pos[i * 3 + 1], z = pos[i * 3 + 2], licht = Math.max(N.offen[i], 0.7 * weich(-lidWeg[i * 3 + 1] / lidMax / 0.35)), off = mische(K.schatten, 1, weich((licht - 0.05) / 0.6)), vorn = weich(z / (0.03 * H) - 0.4);
    const ros = vorn * (0.7 * g2(x - (xA + 0.004 * H), y - (yA - 0.022 * H), 0.012 * H, 0.0105 * H) + 0.55 * g2(x, y - M.spitze.y, 0.008 * H, 0.006 * H) + 0.3 * g2(x, y - yM, mw * 1.5, 0.009 * H)) + 0.6 * N.ohr[i];
    let f = [mische(1, 1.05, ros) * off ** 0.8, mische(1, 0.89, ros) * off ** 1.15, mische(1, 0.87, ros) * off ** 1.2];
    f = f.map((v, k) => v * mische(1, LIPPE[k], rot[i]));
    if (N.offen[i] < 0.3 && y < yN - 0.002 * H && y > yC && z > -0.01 * H && z < M.spalte.z - 0.0005 * H && x < 0.03 * H) f = MUND;      // (Mundhöhle)
    // (unter Tuch und Haube: die Kopfhaut bis zum Haaransatz in Haarfarbe, denn dort liegt kein eigenes Haarnetz)
    if (o.bedeckt && !N.ohr[i]) {
      const l = hyp3(x, y, z) || 1, u = (y * Math.cos(NEIGUNG) - z * Math.sin(NEIGUNG)) / l, v = (y * Math.sin(NEIGUNG) + z * Math.cos(NEIGUNG)) / l;
      const q = Math.acos(klemme(u, -1, 1)) / ansatz(Math.atan2(x / l, v)); if (q < 1.03) f = mischeF(f, malF(BART, 0.8 + 0.3 * r()), weich((1.03 - q) / 0.06));
    }
    if (bart[i] > 0) f = mischeF(f, malF(BART, 0.85 + 0.25 * r()), weich(bart[i] * 1.25));
    farbe.set(f, i * 3);
  }

  // --- Reihenfolge der Ecken: die der Lider zuerst (Lidschlag schreibt nur sie), dann die übrigen, dann die Augäpfel ---
  const lidEcken = []; for (let i = 0; i < n; i++) if (hyp3(lidWeg[i * 3], lidWeg[i * 3 + 1], lidWeg[i * 3 + 2]) > 1e-5 * H) lidEcken.push(i);
  const nLid = lidEcken.length, platz = new Int32Array(n).fill(-1), folge = lidEcken.slice(); lidEcken.forEach((i, k) => { platz[i] = k; });
  for (let i = 0; i < n; i++) if (platz[i] < 0) { platz[i] = folge.length; folge.push(i); }
  const umgeordnet = (a) => { const b = new Float32Array(n * 3); folge.forEach((i, k) => { b[k * 3] = a[i * 3]; b[k * 3 + 1] = a[i * 3 + 1]; b[k * 3 + 2] = a[i * 3 + 2]; }); return b; };
  const haut = new THREE.BufferGeometry();
  haut.setAttribute('position', new THREE.BufferAttribute(umgeordnet(pos), 3)); haut.setAttribute('normal', new THREE.BufferAttribute(umgeordnet(nRuhe), 3));
  haut.setAttribute('color', new THREE.BufferAttribute(umgeordnet(farbe), 3)); haut.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(n * 2), 2));
  haut.setIndex(Array.from(N.index, (i) => platz[i]));

  // --- Wimpern: schmaler Strich an der Kante des Oberlids, von der Wurzel nach vorn und leicht nach oben ---
  const wBreit = K.wimper * H, nW = N.wimper[0].length;
  function wimpern(p, aus, ab) {
    for (let s = 0, k = ab; s < 2; s++) for (const i of N.wimper[s]) {
      const j = platz[i] * 3, x = p[j], y = p[j + 1], z = p[j + 2], dx = x - (s ? -xA : xA), dy = y - yA + 0.002 * H, dz = z - E.z, l = wBreit / (hyp3(dx, dy, dz) || 1);
      aus[k++] = x + dx * l * 0.15; aus[k++] = y + dy * l * 0.15 + 0.35 * wBreit; aus[k++] = z + dz * l * 0.35;
      aus[k++] = x + dx * l; aus[k++] = y + dy * l - 0.1 * wBreit; aus[k++] = z + dz * l;
    }
  }
  const wimperGeo = (() => {
    const g = new THREE.BufferGeometry(), p = new Float32Array(nW * 12), c = new Float32Array(nW * 12), no = new Float32Array(nW * 12), I = [];
    wimpern(haut.attributes.position.array, p, 0);
    for (let k = 0; k < nW * 4; k++) { c.set(WIMPER, k * 3); no[k * 3 + 1] = 0.5; no[k * 3 + 2] = 0.866; }
    for (let s = 0; s < 2; s++) for (let k = 0; k < nW - 1; k++) { const a = (s * nW + k) * 2; if (s) I.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); else I.push(a, a + 1, a + 2, a + 2, a + 1, a + 3); }
    g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.BufferAttribute(no, 3)); g.setAttribute('color', new THREE.BufferAttribute(c, 3)); g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(nW * 8), 2)); g.setIndex(I); return g;
  })();

  // --- Augen: Augapfel (Pupille, Iris mit dunklem Rand, Weiß) und Glanzpunkt ---
  const ez = E.z, IRIS = F(o.auge), IRIS_H = F(new THREE.Color(o.auge).lerp(new THREE.Color(0x7a5c3a), 0.35).getHex()), IRIS_D = F(o.auge, 0.55);
  const PUPILLE = F(0x0a0807), WEISS = F(0xdcd5c8), WEISS_D = F(0xa89788), GLANZ = F(0xffffff, 1.5), V3 = (x, y, z) => new THREE.Vector3(x, y, z);
  function augapfel(s) {
    const k = A.auge, ringe = [[0, PUPILLE], [0.18, PUPILLE], [0.18, IRIS_H], [0.45, IRIS_D], [0.48, WEISS], [0.8, WEISS], [1.45, WEISS_D]];
    if (k >= 10) ringe.splice(3, 0, [0.32, IRIS]);
    return glatt(gitter(ringe.map(([a, f]) => Array.from({ length: k }, (_, j) => { const b = (j / k) * Math.PI * 2; return { x: s * xA + re * Math.sin(a) * Math.cos(b), y: yA + re * Math.sin(a) * Math.sin(b), z: ez + re * Math.cos(a), f }; })), true));
  }
  // Glanzpunkt auf der Hornhaut: bleibt beim Blicken stehen, wie ein Spiegelbild des Himmels (auf beiden Augen gleich)
  function glanz(s) {
    const c = V3(-0.17, 0.16, 1).normalize(), a = V3(1, 0, 0).cross(c).normalize(), b = c.clone().cross(a), k = 6, rg = 0.075;
    const zeile = (q) => Array.from({ length: k }, (_, j) => { const w = (j / k) * Math.PI * 2, p = c.clone().addScaledVector(a, q * rg * Math.cos(w)).addScaledVector(b, q * rg * Math.sin(w)).normalize(); return { x: s * xA + p.x * re * 1.012, y: yA + p.y * re * 1.012, z: ez + p.z * re * 1.012, f: GLANZ }; });
    return richte(glatt(gitter([zeile(0), zeile(1)], true)), k, 0, 0, 1);
  }

  // --- Brauen: schmal zulaufendes Band auf dem Brauenbogen, dazu einzelne Härchen (höhere Stufen) ---
  const BRAUE = F(new THREE.Color(HAAR).multiplyScalar(0.8).getHex()), B = K.braue, brauenStark = (0.6 + 0.4 * G.brauen) * (P && (P.frau || P.kind) ? 0.7 : 1);
  function haerchen(liste) {
    const p = [], c = [], no = []; for (const [e, f, nn] of liste) for (const q of e) { p.push(...q); c.push(...f); if (nn) no.push(...nn); }
    const h = new THREE.BufferGeometry(); h.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); h.setAttribute('color', new THREE.Float32BufferAttribute(c, 3));
    h.setAttribute('uv', new THREE.Float32BufferAttribute(new Array((p.length / 3) * 2).fill(0), 2)); if (no.length) h.setAttribute('normal', new THREE.Float32BufferAttribute(no, 3)); else h.computeVertexNormals(); return h;
  }
  function braue(s) {
    const [nG, nHaar] = A.braue, pkt = [];
    for (let k = 0; k <= nG; k++) {
      const q = k / nG, x = s * (xA + (B.innen + q * B.lang) * H), bogen = q < 0.62 ? Math.sin((Math.PI / 2) * (q / 0.62)) : 1 - 0.9 * ((q - 0.62) / 0.38) ** 1.6;
      pkt.push({ x, yc: yA + (B.hoehe + B.bogen * bogen) * H, w: B.dick * H * brauenStark * (1 - 0.7 * q ** 1.1) * (0.35 + 0.65 * weich(q / 0.2)) + 0.0006 * H, f: mischeF(F(HAUT, 0.92), BRAUE, 0.1 + 0.9 * weich(q / 0.24) - 0.4 * weich((q - 0.85) / 0.15)) });
    }
    const reihe = s < 0 ? [...pkt].reverse() : pkt;
    const zeile = (dy, hub) => reihe.map((p) => { const y = p.yc + dy * p.w; return { x: p.x, y, z: flaeche(p.x, y) + hub, f: p.f }; });
    const teile = [glatt(gitter([zeile(0.5, 0.0004 * H), zeile(0, 0.001 * H), zeile(-0.5, 0.0004 * H)]))];
    if (nHaar > 0) {
      const liste = [], rz = zufall(17 + (s > 0 ? 1 : 2));
      for (let k = 0; k < nHaar; k++) {
        const q = 0.12 + 0.88 * (k + 0.3 + 0.4 * rz()) / nHaar, i = Math.min(nG - 1, Math.floor(q * nG)), a = q * nG - i, p0 = pkt[i], p1 = pkt[i + 1];
        const bx = mische(p0.x, p1.x, a), by = mische(p0.yc, p1.yc, a) - 0.15 * mische(p0.w, p1.w, a);
        let dx = s * mische(0.25, 1, weich(q / 0.5)), dy = mische(1, 0.3, weich(q / 0.5)); const l = hyp(dx, dy); dx /= l; dy /= l;
        const lang = 0.004 * H * brauenStark * (0.8 + 0.4 * rz()) * (1 - 0.4 * q), b = 0.0006 * H;
        let e = [[bx - dy * b, by + dx * b], [bx + dy * b, by - dx * b], [bx + dx * lang, by + dy * lang]];
        if ((e[1][0] - e[0][0]) * (e[2][1] - e[0][1]) - (e[1][1] - e[0][1]) * (e[2][0] - e[0][0]) < 0) e = [e[1], e[0], e[2]];
        liste.push([e.map(([x, y]) => [x, y, flaeche(x, y) + 0.0013 * H]), BRAUE]);
      }
      teile.push(haerchen(liste));
    }
    return teile;
  }
  // Bartbüschel: spitze Dreiecke, die der Fläche folgend herabhängen
  function bartHaar() {
    const zahl = A.bart; if (!zahl || !(schnurr || kinnbart)) return [];
    const I = N.index, wahl = [], gr = []; let summe = 0;
    for (let k = 0; k < I.length; k += 3) { const [a, b, c] = [I[k], I[k + 1], I[k + 2]]; if (Math.max(rot[a], rot[b], rot[c]) > 0.8 || Math.min(N.offen[a], N.offen[b], N.offen[c]) < 0.08 || Math.max(N.ohr[a], N.ohr[b], N.ohr[c]) > 0.1 || Math.max(...[a, b, c].map((i) => bartBei(pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2])), bartBei((pos[a * 3] + pos[b * 3] + pos[c * 3]) / 3, (pos[a * 3 + 1] + pos[b * 3 + 1] + pos[c * 3 + 1]) / 3, (pos[a * 3 + 2] + pos[b * 3 + 2] + pos[c * 3 + 2]) / 3)) < 0.3) continue; const x = V3(pos[b * 3] - pos[a * 3], pos[b * 3 + 1] - pos[a * 3 + 1], pos[b * 3 + 2] - pos[a * 3 + 2]).cross(V3(pos[c * 3] - pos[a * 3], pos[c * 3 + 1] - pos[a * 3 + 1], pos[c * 3 + 2] - pos[a * 3 + 2])).length(); summe += x; wahl.push(k); gr.push(summe); }
    if (!wahl.length) return [];
    const liste = [], rz = zufall(71), menge = Math.round(zahl * (voll ? 1 : 0.4)), T = V3(), Q = V3(), NN = V3();
    for (let q = 0; q < menge; q++) {
      const w = ((q + rz()) / menge) * summe; let j = 0; while (j < gr.length - 1 && gr[j] < w) j++;
      let u = rz(), v = rz(); if (u + v > 1) { u = 1 - u; v = 1 - v; }
      const e = [0, 1, 2].map((k) => I[wahl[j] + k] * 3), g = [1 - u - v, u, v], P0 = V3(); NN.set(0, 0, 0);
      e.forEach((i, k) => { P0.x += pos[i] * g[k]; P0.y += pos[i + 1] * g[k]; P0.z += pos[i + 2] * g[k]; NN.x += nRuhe[i] * g[k]; NN.y += nRuhe[i + 1] * g[k]; NN.z += nRuhe[i + 2] * g[k]; });
      const dicht = bartBei(P0.x, P0.y, P0.z); if (dicht < 0.2) continue;
      NN.normalize(); const lippenHaar = P0.y > yM && Math.abs(P0.x) < mw * 1.2; T.set(lippenHaar ? Math.sign(P0.x) * 0.9 : 0.15 * Math.sign(P0.x) + 0.3 * (rz() - 0.5), -1, 0); T.addScaledVector(NN, -T.dot(NN)).normalize(); Q.crossVectors(NN, T);
      const l = (lippenHaar ? 0.005 : 0.0075) * H * (0.6 + 0.5 * rz()) * (0.4 + 0.6 * dicht), b = 0.0009 * H * (0.7 + 0.6 * rz());
      const a0 = P0.clone().addScaledVector(NN, 0.0002 * H);
      liste.push([[a0.clone().addScaledVector(Q, b).toArray(), a0.clone().addScaledVector(Q, -b).toArray(), a0.clone().addScaledVector(T, l).addScaledVector(NN, 0.0011 * H).toArray()], malF(BART, 0.72 + 0.5 * rz()), NN.toArray()]);
    }
    return [haerchen(liste)];
  }

  // Hals: ein Rohr unter der Haut, das in den Kragen reicht
  const hals = rohr([{ y: -0.126 * H, rx: 0.031 * H, z: -0.008 * H }, { y: -0.085 * H, rx: 0.0275 * H, rz: 0.03 * H, z: -0.006 * H }, { y: -0.06 * H, rx: 0.026 * H, z: -0.006 * H }], 10);

  const aepfel = fuege([augapfel(1), augapfel(-1)]), nAuge = aepfel.attributes.position.count / 2;
  const augenRuhe = { p: aepfel.attributes.position.array.slice(), n: aepfel.attributes.normal.array.slice() };
  const geo = fuege([haut, aepfel, wimperGeo, hals, glanz(1), glanz(-1), ...braue(1), ...braue(-1), ...bartHaar()]);
  const masse = {
    augenAbstand: 2 * xA, augenRadius: re, nasenLaenge: M.wurzel.y - M.spitze.y, nasenBreite: 2 * M.fluegel.x, mundBreite: 2 * mw, kinnBreite: 2 * M.kinnSeite.x,
    augenHoehe: yA, nasenboden: yN, mund: yM, kinn: yC,
  };

  // --- Mimik: Gewichte aus den Regungen des Grundnetzes; Brauen, Bartbüschel und Augen nach der Lage (gesichtsregung.js) ---
  const mimik = mimikGewichte(geo, masse, H), W = K.mimik, reg = ['mund', 'brauen', 'laecheln'].map((k, j) => { const a = N.regung(k); let g = 1e-9; for (let i = 0; i < n; i++) g = Math.max(g, Math.abs(a[i * 3 + 1])); return { a, f: ((j ? 1 : -1) * W[j] * H) / g }; });
  folge.forEach((i, k) => mimik.setXYZ(k, reg[0].a[i * 3 + 1] * reg[0].f, reg[1].a[i * 3 + 1] * reg[1].f, reg[2].a[i * 3 + 1] * reg[2].f));
  geo.setAttribute('aMimik', mimik);

  // --- Lider: zwischen offen und geschlossen, dabei stets außen auf dem Augapfel ---
  const lidRuhe = haut.attributes.position.array.slice(0, nLid * 3), lidN0 = haut.attributes.normal.array.slice(0, nLid * 3), lidW = new Float32Array(nLid * 3), schale = new Float32Array(nLid);
  lidEcken.forEach((i, k) => { for (let q = 0; q < 3; q++) lidW[k * 3 + q] = lidWeg[i * 3 + q]; const s = lidRuhe[k * 3] < 0 ? -1 : 1; schale[k] = hyp3(lidRuhe[k * 3] - s * xA, lidRuhe[k * 3 + 1] - yA, lidRuhe[k * 3 + 2] - ez); });
  const zuN = (() => { const p = pos.slice(); for (let i = 0; i < n * 3; i++) p[i] += lidWeg[i]; const a = normalen(p), b = new Float32Array(nLid * 3); 
    // (nahe am Augapfel gewölbt wie er: Das schmale Lid faltet sich sonst sichtbar)
    lidEcken.forEach((i, k) => {
      const j = i * 3, x = p[j] - (p[j] < 0 ? -xA : xA), y = p[j + 1] - yA, z = p[j + 2] - ez, l = hyp3(x, y, z) || 1, w = 1 - weich((l / re - 1.12) / 0.3);
      b[k * 3] = mische(a[j], x / l, w); b[k * 3 + 1] = mische(a[j + 1], y / l, w); b[k * 3 + 2] = mische(a[j + 2], z / l, w);
    });
    return b;
  })();
  let lidT = 0, lidHebt = 0;
  const melde = (ziel) => { for (const a of [ziel.attributes.position, ziel.attributes.normal]) { a.clearUpdateRanges(); a.addUpdateRange(0, nLid * 3); a.addUpdateRange(n * 3, nAuge * 6 + nW * 12); a.needsUpdate = true; } };
  const lider = {
    anzahl: nLid,
    mitte: platz[N.lidEcke],                  // Ecke in der Mitte der Lidkante (linkes Auge)
    // t: 0 offen … 1 geschlossen; ziel: Geometrie des Kopfes
    setze(t, ziel) {
      lidT = klemme(t, 0, 1);
      const w = klemme(lidT + (1 - lidT) * (lidHebt - K.lidOffen), -0.3, 1), wn = klemme(w, 0, 1), p = ziel.attributes.position.array, no = ziel.attributes.normal.array;
      for (let k = 0; k < nLid; k++) {
        const j = k * 3; let x = lidRuhe[j] + lidW[j] * w, y = lidRuhe[j + 1] + lidW[j + 1] * w, z = lidRuhe[j + 2] + lidW[j + 2] * w;
        const mx = lidRuhe[j] < 0 ? -xA : xA, dx = x - mx, dy = y - yA, dz = z - ez, d = hyp3(dx, dy, dz), soll = Math.min(schale[k], re * 1.045);
        if (d < soll && dz > 0) { const f = soll / d; x = mx + dx * f; y = yA + dy * f; z = ez + dz * f; }
        p[j] = x; p[j + 1] = y; p[j + 2] = z;
        const nx = mische(lidN0[j], zuN[j], wn), ny = mische(lidN0[j + 1], zuN[j + 1], wn), nz = mische(lidN0[j + 2], zuN[j + 2], wn), l = hyp3(nx, ny, nz) || 1;
        no[j] = nx / l; no[j + 1] = ny / l; no[j + 2] = nz / l;
      }
      wimpern(p, p, (n + 2 * nAuge) * 3);
      melde(ziel);
    },
  };
  // Blick: dreht die Augäpfel um ihre Mitte (rad; gier nach links, also +x, nick nach oben); das Oberlid folgt dem
  // senkrechten Blick
  const augen = {
    setze(gier, nick, ziel) {
      const cg = Math.cos(gier), sg = Math.sin(gier), cn = Math.cos(nick), sn = Math.sin(nick), Pz = ziel.attributes.position.array, Nz = ziel.attributes.normal.array;
      for (let e = 0, i = 0; e < 2; e++) {
        const ex = (e ? -1 : 1) * xA;
        for (let k = 0; k < nAuge; k++, i++) for (const [q, aus, mx, my, mz] of [[augenRuhe.p, Pz, ex, yA, ez], [augenRuhe.n, Nz, 0, 0, 0]]) {
          const x = q[i * 3] - mx, y0 = q[i * 3 + 1] - my, z0 = q[i * 3 + 2] - mz, y = y0 * cn + z0 * sn, z = z0 * cn - y0 * sn, a = (n + i) * 3;
          aus[a] = mx + x * cg + z * sg; aus[a + 1] = my + y; aus[a + 2] = mz + z * cg - x * sg;
        }
      }
      lidHebt = klemme(-nick * K.lidFolgt, -0.2, 0.45);
      lider.setze(lidT, ziel);
    },
  };
  lider.setze(0, geo);
  return { geo, lider, augen, masse, marken, flaeche, huelle: N.huelle };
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
  const ck = Math.cos(NEIGUNG), sn = Math.sin(NEIGUNG), HF = C.haarform;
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
