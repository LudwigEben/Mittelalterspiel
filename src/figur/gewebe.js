// Feiner Stoff der Spielfigur zu Fuß (Figurenwerkstatt, Schritt W4). Mantel, Bahnen des Waffenrocks bzw. Überrocks und
// – ohne Obergewand – der Rock des Gewands sind je ein Netz, dessen gezeichnete Ecken zugleich die Massepunkte sind. So
// fallen, schwingen und falten sie sich wirklich, statt einem groben Gitter zu folgen, das nachträglich geradegerückt wird.
//
// Verfahren: XPBD mit vielen kleinen Teilschritten und je einem Durchgang (Macklin u. a., „Small Steps in Physics
// Simulation“, 2019). Je Teilschritt: Schwerkraft, Luftwiderstand quer zur Fläche (Wind mit Böen, Fahrtwind), dann
// Abstandsbedingungen (Dehnung, Scherung, Biegung) und Kollision mit den Gliedern (Kapseln, zwischen zwei Bildern
// mitbewegt), dem Rumpf (Hülle aus seinen Ringen) und den Schichten darunter. Gerechnet wird mit doppelter Genauigkeit,
// sonst zitterte der Stoff weit weg vom Ursprung der Welt.
//
// Das Gewand unter dem Obergewand (Kettenhemd, Gambeson, Kotte) wird nicht für sich gerechnet: Sein Rock liegt schwer an
// den Schenkeln und folgt ihnen. Das Obergewand hält von den Beinen mehr Abstand, als er braucht; so durchstößt er es nicht.
import * as THREE from 'three';
import { CONFIG } from '../config.js';
import { hyp, hyp3 } from '../kern/mathe.js';
import { stoffMaterial, vergissMaterial } from './gestalt.js';

const klemme = (v, a, b) => Math.max(a, Math.min(b, v));
const mische = (a, b, t) => a + (b - a) * t;
const glatt = (a, b, x) => { const t = klemme((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const PI2 = Math.PI * 2;

// Ringprofil in Höhe y (ringe ohne umgeschlagene Kanten, nach y geordnet)
function profil(ringe, y) {
  const n = ringe.length;
  let i = 0;
  while (i < n - 2 && y > ringe[i + 1].y) i++;
  const p = ringe[i], q = ringe[i + 1], t = klemme((y - p.y) / (q.y - p.y || 1), 0, 1);
  return { rx: mische(p.rx, q.rx, t), rz: mische(p.rz ?? p.rx, q.rz ?? q.rx, t), x: mische(p.x || 0, q.x || 0, t), z: mische(p.z || 0, q.z || 0, t), falten: mische(p.falten || 0, q.falten || 0, t) };
}
// Ringe für das Profil: geordnet, gleiche Höhen zusammengefasst (die weiteste gilt), ohne die Innenkante des Saums
function ordne(ringe) {
  const l = [...ringe].sort((a, b) => a.y - b.y), aus = [];
  for (const r of l) { const v = aus[aus.length - 1]; if (v && r.y - v.y < 1e-3) { if (r.rx > v.rx) aus[aus.length - 1] = { ...r, y: v.y }; } else aus.push(r); }
  return aus;
}

// K: Körper aus tuch.js: { kapseln, zahl(), BEIN, ARM, WAFFE, eintrag, brust, gewand, H, taille }
export function erzeugeGewebe(figur, K) {
  const C = CONFIG.gewebe, H = K.H, netze = [], gitter = [];
  const sparsam = C.sparsam[K.stufe], netzJetzt = sparsam ? sparsam.netz : C.netz, schritteJeSek = sparsam ? sparsam.schritteJeSek : C.schritteJeSek;
  const zustand = { ruhe: 0, teilschritte: 0, sinkt: 0 };

  // ---------- Aufbau ----------
  // zeilen: Höhen im Raum des Ankers von oben nach unten; fest: so viele Zeilen hängen starr am Körper; halt(y): Anteil
  // der weichen Befestigung darunter
  function baue({ art, nr = 0, anker, ringe, a0, a1, nx, zeilen, fest, halt = null, ring = false, faltenZahl = 9, falten = 1 }) {
    const ny = zeilen.length, n = nx * ny, R = new Float64Array(n * 3), P = new Float64Array(n * 3), A = new Float64Array(n * 3), V = new Float64Array(n * 3), N = new Float32Array(n * 3);
    const prof = ordne(ringe), yS = zeilen[ny - 1], yF = zeilen[Math.max(0, fest - 1)];
    for (let j = 0; j < ny; j++) {
      const p = profil(prof, zeilen[j]), tief = falten * glatt(yF, mische(yF, yS, 0.55), zeilen[j]);
      for (let i = 0; i < nx; i++) {
        const a = mische(a0, a1, ring ? i / nx : i / (nx - 1));
        // (tiefere Falten nach außen: Die Innenseite bleibt, wo der Schnitt sie hat; ungleich breit, damit es kein Zahnrad wird)
        const welle = Math.sin(a * faltenZahl + 0.7 * Math.sin(a * 2 + nr)), grund = 1 + p.falten * Math.sin(a * faltenZahl);
        const f = mische(grund, 1 - p.falten + p.falten * (1 + tief) * (0.5 + 0.5 * welle) * (1 + 0.25 * Math.sin(a * 3 + 1 + nr)), glatt(0, 0.4, tief));
        const k = (j * nx + i) * 3;
        R[k] = p.x + Math.sin(a) * p.rx * f; R[k + 1] = zeilen[j]; R[k + 2] = p.z + Math.cos(a) * p.rz * f;
      }
    }
    const g = { art, nr, anker, nx, ny, n, fest, ring, a0, a1, zeilen, R, P, A, V, N, F0: new Float64Array(n * 3), F1: new Float64Array(n * 3), w: new Float64Array(n), h: new Float64Array(n), M0: new THREE.Matrix4(), D: new Float64Array(12), box: new Float64Array(6) };
    for (let k = 0; k < n; k++) { const j = Math.floor(k / nx); g.w[k] = j < fest ? 0 : 1; g.h[k] = j < fest || !halt ? 0 : halt(zeilen[j]); }
    // Bedingungen: Längs zuerst von oben nach unten, dann quer, schräg und über zwei Maschen (Biegung)
    const [aD, aS, aB] = C.nachgiebig[art], ab = [], l = [], al = [];
    const idx = (i, j) => j * nx + (ring ? (i + nx) % nx : i);
    const fuege = (p, q, a, s = 1) => { if (!g.w[p] && !g.w[q]) return; ab.push(p, q); l.push(s * hyp3(R[p * 3] - R[q * 3], R[p * 3 + 1] - R[q * 3 + 1], R[p * 3 + 2] - R[q * 3 + 2])); al.push(a); };
    const nxQ = ring ? nx : nx - 1;
    for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx; i++) fuege(idx(i, j), idx(i, j + 1), aD);
    for (let j = 0; j < ny; j++) for (let i = 0; i < nxQ; i++) fuege(idx(i, j), idx(i + 1, j), aD);
    g.laengs = l.length;                         // (so viele Bedingungen verbinden unmittelbare Nachbarn)
    for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nxQ; i++) { fuege(idx(i, j), idx(i + 1, j + 1), aS); fuege(idx(i + 1, j), idx(i, j + 1), aS); }
    for (let j = 0; j < ny - 2; j++) for (let i = 0; i < nx; i++) fuege(idx(i, j), idx(i, j + 2), aB);
    for (let j = 0; j < ny; j++) for (let i = 0; i < (ring ? nx : nx - 2); i++) fuege(idx(i, j), idx(i + 2, j), aB * 1.6);
    // Biegestützen: Über mehrere Maschen darf der Stoff nicht näher zusammenrücken als ein fester Anteil (spreiz) ihrer Länge.
    // Schweres Tuch wirft Falten, schlägt aber nicht flach auf sich selbst um
    g.ohneStuetzen = l.length;
    const sp = C.spreiz[art];
    if (sp) {
      for (let j = fest; j < ny; j++) for (let i = 0; i < nx - sp[0]; i++) fuege(idx(i, j), idx(i + sp[0], j), sp[3], sp[2]);
      for (let j = fest; j < ny - sp[1]; j++) for (let i = 0; i < nx; i++) fuege(idx(i, j), idx(i, j + sp[1]), sp[3], sp[2]);
    }
    g.ab = new Int32Array(ab); g.l = new Float64Array(l); g.al = new Float64Array(al); g.m = l.length;
    g.boen = new Float64Array(n); g.welle = new Float64Array(n);
    g.nahK = new Int32Array(n); g.vor = new Float64Array(n * 3);
    g.weg = new Float64Array(n * 3); g.weg0 = new Float64Array(n * 3);      // waagrechte Richtung vom Körper weg (Welt und Anker)
    for (let k = 0; k < n; k++) { const q = hyp(R[k * 3], R[k * 3 + 2]) || 1; g.weg0[k * 3] = R[k * 3] / q; g.weg0[k * 3 + 2] = R[k * 3 + 2] / q; }
    // größter Weg jeder Ecke zu ihrer Befestigung (Summe der Längskanten): hält den Stoff auch bei Rucken in seiner Länge
    g.weit = new Float64Array(n);
    for (let i = 0; i < nx; i++) { let s = 0; for (let j = fest; j < ny; j++) { const p = idx(i, j) * 3, q = idx(i, j - 1) * 3; s += hyp3(R[p] - R[q], R[p + 1] - R[q + 1], R[p + 2] - R[q + 2]); g.weit[idx(i, j)] = s * 1.02; } }
    // Gezeichnete Lage: die gerechnete, auf Abstand zu den Schichten darunter gebracht (schichten). Sie wirkt nicht auf die
    // Rechnung zurück; sonst zerrte jede Verschiebung am Stoff und er verknotete sich
    g.sicht = { P: new Float64Array(n * 3), N: new Float32Array(n * 3), R, nx, ny, n, ring, fest, anker };
    gitter.push(g);
    return g;
  }

  // Gezeichnetes Netz: die Ecken des Gitters und eine umgeschlagene Kante (Stoffdicke) an Saum und offenen Rändern
  function zeichenNetz({ name, eltern, vorbild, nx, ny, R, ring, ohneOben = true }) {
    const n = nx * ny, rand = [];                 // Randecken in Reihenfolge (offen: links hinab, Saum, rechts hinauf)
    if (ring) for (let i = 0; i <= nx; i++) rand.push((ny - 1) * nx + (i % nx));
    else { for (let j = 0; j < ny; j++) rand.push(j * nx); for (let i = 1; i < nx; i++) rand.push((ny - 1) * nx + i); for (let j = ny - 2; j >= 0; j--) rand.push(j * nx + nx - 1); }
    // (Ring: die Naht hinten braucht eine zweite Spalte wegen der Textur)
    const naht = ring ? ny : 0, zahl = n + naht + rand.length, geo = new THREE.BufferGeometry();
    const uv = new Float32Array(zahl * 2), farbe = new Float32Array(zahl * 3).fill(1), index = [];
    const kachelM = 0.07;
    let umfang = 0;
    for (let i = 0; i < (ring ? nx : nx - 1); i++) { const p = ((ny - 1) * nx + i) * 3, q = ((ny - 1) * nx + ((i + 1) % nx)) * 3; umfang += hyp3(R[p] - R[q], R[p + 1] - R[q + 1], R[p + 2] - R[q + 2]); }
    const uW = Math.max(1, Math.round((umfang * 0.8) / kachelM));
    const lagen = [];
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const k = j * nx + i; uv[k * 2] = (i / (ring ? nx : nx - 1)) * uW; uv[k * 2 + 1] = (R[1] - R[k * 3 + 1]) / kachelM; lagen.push(k); }
    for (let j = 0; j < naht; j++) { const k = n + j; uv[k * 2] = uW; uv[k * 2 + 1] = uv[(j * nx) * 2 + 1]; }
    rand.forEach((q, r) => { const k = n + naht + r; uv[k * 2] = uv[q * 2]; uv[k * 2 + 1] = uv[q * 2 + 1] + 0.08; farbe.fill(C.kantenTon, k * 3, k * 3 + 3); });
    const e = (i, j) => (ring && i === nx ? n + j : j * nx + i);
    for (let j = 0; j < ny - 1; j++) for (let i = 0; i < (ring ? nx : nx - 1); i++) { const a = e(i, j), b = e(i + 1, j), c = e(i, j + 1), d = e(i + 1, j + 1); if ((i + j) % 2) index.push(a, c, b, b, c, d); else index.push(a, c, d, a, d, b); }
    const flaechen = index.length;
    for (let r = 0; r + 1 < rand.length; r++) { const a = rand[r], b = rand[r + 1], c = n + naht + r, d = c + 1; index.push(a, c, b, b, c, d); }
    geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(zahl * 3), 3).setUsage(THREE.DynamicDrawUsage));
    geo.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(zahl * 3), 3).setUsage(THREE.DynamicDrawUsage));
    geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); geo.setAttribute('color', new THREE.BufferAttribute(farbe, 3));
    geo.setIndex(index);
    geo.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, -0.2, 0), 1.8);
    const m0 = vorbild.material, material = stoffMaterial(m0.color.getHex(), m0.userData.stoff, { side: THREE.DoubleSide });
    const netz = new THREE.Mesh(geo, material);
    netz.name = name; netz.castShadow = true; netz.visible = false;
    netz.userData.gewebe = { nx, ny, ring, ecken: n, flaechen, ruhe: Float32Array.from(R) };
    eltern.add(netz);
    const z = { netz, eltern, nx, ny, n, naht, rand: new Int32Array(rand), INV: new THREE.Matrix4() };
    netze.push(z);
    return z;
  }
  // Die Teile der bisherigen Netze, die das Gewebe ersetzt, zeichnet es selbst: Zwei Indexlisten je Netz (mit und ohne)
  const getauscht = [];
  function ohne(netz, weg) {
    const geo = netz.geometry, alt = geo.index, liste = [];
    for (let t = 0; t < alt.count; t += 3) { const a = alt.getX(t), b = alt.getX(t + 1), c = alt.getX(t + 2); if (!(weg(a) && weg(b) && weg(c))) liste.push(a, b, c); }
    getauscht.push({ netz, alt, neu: new THREE.BufferAttribute(geo.attributes.position.count > 65535 ? new Uint32Array(liste) : new Uint16Array(liste), 1) });
  }

  const brust = K.brust, gew = K.gewand, rock = figur.rock, bahnDaten = rock && rock.userData.bahnen, m = figur.mantel, tuchDaten = m && m.userData.tuch;
  const UNTEN = 5;                               // Ring des Gewands an der Hüfte (figur.js, gewand): darunter ist der Rock
  let bahnen = [], rockRing = null, kette = null, mantel = null;
  const teile = (von, bis, z) => Array.from({ length: z + 1 }, (_, i) => mische(von, bis, i / z));
  if (bahnDaten) {
    const [nx, ny] = netzJetzt.bahn;
    for (const [i, b] of bahnDaten.entries()) {
      // (am Schlitz stoßen die Bahnen fast aneinander, statt sich breit zu überlappen: Der untere Lappen stäke im Rock darunter)
      const ringe = b.ringe.slice(1), yT = b.ringe[b.ringe.length - 1].y, weg = Math.max(0, (b.a1 - b.a0 - Math.PI) / 2 - C.ueberlappung);
      const g = baue({ art: 'bahn', nr: i, anker: rock, ringe, a0: b.a0 + weg, a1: b.a1 - weg, nx, zeilen: [yT, ...teile(b.yOben, b.yUnten, ny)], fest: 1, halt: (y) => (y > b.yOben - 1e-6 ? 1 : 0), falten: C.falten.bahn });
      g.bild = zeichenNetz({ name: 'gewebe-bahn', eltern: rock, vorbild: rock, nx, ny: g.ny, R: g.R });
      bahnen.push(g);
    }
    const ende = bahnDaten.reduce((s, b) => Math.max(s, b.start + b.anzahl), 0);
    ohne(rock, (v) => v < ende);
  }
  if (gew) {
    const ringe = gew.ringe, m0 = brust.userData.rock, nR = 15;
    if (bahnDaten) kette = baueKette(ringe);
    else {
      const [nx, ny] = netzJetzt.ring;
      rockRing = baue({ art: 'ring', anker: brust, ringe: ringe.slice(1), a0: -Math.PI, a1: Math.PI, nx, zeilen: [ringe[UNTEN + 1].y, ...teile(ringe[UNTEN].y, m0.yUnten, ny)], fest: 2, ring: true, falten: C.falten.ring });
      rockRing.bild = zeichenNetz({ name: 'gewebe-rock', eltern: brust, vorbild: brust, nx, ny: rockRing.ny, R: rockRing.R, ring: true });
    }
    ohne(brust, (v) => v < (UNTEN + 1) * nR);
  }
  if (tuchDaten && !tuchDaten.ring) {
    const [nx, ny] = netzJetzt.mantel, ringe = tuchDaten.ringe, yF = -0.06 * H, oben = [];
    for (const r of ringe) if (r.y > yF + 0.004 && (!oben.length || oben[oben.length - 1] - r.y > 0.009)) oben.push(r.y);
    const zeilen = [...oben, ...teile(yF, ringe[ringe.length - 1].y, ny)], fest = zeilen.filter((y) => y > 0.018 * H).length;
    mantel = baue({ art: 'mantel', anker: m, ringe, a0: tuchDaten.bogen[0], a1: tuchDaten.bogen[1], nx, zeilen, fest, halt: (y) => 1 - glatt(0.004 * H, 0.1 * H, -y), falten: C.falten.mantel });
    mantel.bild = zeichenNetz({ name: 'gewebe-mantel', eltern: m, vorbild: m, nx, ny: mantel.ny, R: mantel.R });
    ohne(m, (v) => v < tuchDaten.anzahl);
  }

  // Rock des Gewands unter den Bahnen: Spalten um den Körper (dazu je eine genau an den Schlitzen), Zeilen von der Hüfte
  // bis zu seinem Saum. Je Spalte die Richtung um den Schenkel: von vorn innen außen herum nach hinten innen
  function baueKette(ringe) {
    const nS = netzJetzt.kette, winkel = [];
    for (let i = 0; i < nS; i++) winkel.push(-Math.PI + ((i + 0.5) / nS) * PI2);
    winkel.push(-Math.PI, 0); winkel.sort((a, b) => a - b);
    const nx = winkel.length, yO = ringe[UNTEN].y, yU = ringe[1].y, yA = ringe[UNTEN + 1].y, zeilen = [yA, yO - 0.009, ...teile(yO, yU, 9).slice(1)], ny = zeilen.length, n = nx * ny;
    const prof = ordne(ringe.slice(1)), R = new Float64Array(n * 3), P = new Float64Array(n * 3), N = new Float32Array(n * 3);
    zeilen.forEach((y, j) => winkel.forEach((a, i) => {
      const p = profil(prof, y), f = 1 + p.falten * Math.sin(a * 9), k = (j * nx + i) * 3;
      R[k] = p.x + Math.sin(a) * p.rx * f; R[k + 1] = y; R[k + 2] = p.z + Math.cos(a) * p.rz * f;
    }));
    const spalten = winkel.map((a) => { const t = (a < 0 ? -1 : 1) * mische(-C.ketteInnen, Math.PI + C.ketteInnen, Math.abs(a) / Math.PI); return { mitte: Math.abs(a) < 1e-6 || Math.abs(a + Math.PI) < 1e-6, bein: a >= 0 ? 0 : 1, s: Math.sin(t), c: Math.cos(t) }; });
    const k = { nx, ny, n, R, P, N, Q: new Float64Array(n * 3), los: new Float64Array(nx), ring: true, spalten, zeilen, yO, anker: brust, art: 'kette' };
    k.bild = zeichenNetz({ name: 'gewebe-kette', eltern: brust, vorbild: brust, nx, ny, R, ring: true });
    return k;
  }

  // ---------- Körper: Kapseln zwischen zwei Bildern und Hülle des Rumpfs ----------
  const MAXK = 64, K0 = new Float64Array(MAXK * 6), K1 = new Float64Array(MAXK * 6), KJ = new Float64Array(MAXK * 6), KV = new Float64Array(MAXK * 6), KR = new Float64Array(MAXK * 2), KA = new Uint8Array(MAXK);
  let kz = 0, kzAlt = -1;
  function leseKapseln() {
    K0.set(K1);
    const n = K.zahl();
    for (let c = 0; c < n; c++) {
      const q = K.kapseln[c], o = c * 6;
      K1[o] = q.a.x; K1[o + 1] = q.a.y; K1[o + 2] = q.a.z; K1[o + 3] = q.b.x; K1[o + 4] = q.b.y; K1[o + 5] = q.b.z; KR[c * 2] = q.ra; KR[c * 2 + 1] = q.rb; KA[c] = q.art;
    }
    kz = n;
    if (kzAlt !== kz) { K0.set(K1); kzAlt = kz; }
  }
  // Hülle des Rumpfs über der Hüfte (Raum des Rumpfnetzes): je Höhe Halbachsen und Mitte des Äußersten von Gewand,
  // Kragen, Oberteil und Gürtel
  const NH = 80, yA = 0.0, yB = 0.36 * H, HX = new Float64Array(NH + 1), HZ = new Float64Array(NH + 1), HM = new Float64Array(NH + 1);
  {
    const listen = [gew && gew.ringe.slice(UNTEN), gew && gew.kragen, rock && rock.userData.rock && rock.userData.rock.oberteil && rock.userData.rock.oberteil.ringe].filter(Boolean).map(ordne);
    for (let i = 0; i <= NH; i++) {
      const y = mische(yA, yB, i / NH);
      let rx = 0, v = 0, h = 0;
      for (const l of listen) {
        if (y < l[0].y - 0.03 * H || y > l[l.length - 1].y) continue;
        const p = profil(l, y), f = 1 + p.falten;
        rx = Math.max(rx, p.rx * f); v = Math.max(v, p.rz * f + p.z); h = Math.max(h, p.rz * f - p.z);
      }
      if (y > K.taille[0] && y < K.taille[1]) { rx += 0.007 * H; v += 0.007 * H; h += 0.007 * H; }
      HX[i] = rx; HZ[i] = (v + h) / 2; HM[i] = (v - h) / 2;
    }
  }
  const B0 = new Float64Array(16), B1 = new Float64Array(16), BJ = new Float64Array(16), BI = new THREE.Matrix4(), BM = new THREE.Matrix4();
  let twist = [0, 1e3, 1e3 + 1];

  // ---------- Bild ----------
  const T = new THREE.Vector3(), MA = new THREE.Matrix4(), MB = new THREE.Matrix4();
// Ruheform in die Welt; der Mantel dreht und hebt sich oben mit dem Schultergürtel (wie stoffRumpf in stoff.js)
  function welt(g, M, F) {
    const e = M.elements, R = g.R, q = g.art === 'mantel' ? K.eintrag(g.anker) : null, U = q && q.u.uStoffR.value;
    for (let k = 0; k < g.n * 3; k += 3) {
      let x = R[k], y = R[k + 1], z = R[k + 2];
      const d = U ? glatt(U.y, U.z, y) : 0;
      if (d > 0) { const a = U.x * d, c = Math.cos(a), s = Math.sin(a), xx = c * x + s * z; z = -s * x + c * z; x = xx; y += U.w * d; z += U.w * 0.5 * d * glatt(0, 0.08, z); }
      F[k] = e[0] * x + e[4] * y + e[8] * z + e[12]; F[k + 1] = e[1] * x + e[5] * y + e[9] * z + e[13]; F[k + 2] = e[2] * x + e[6] * y + e[10] * z + e[14];
    }
  }
  let zeit = 0;
  const wind = [0, 0, 0];

  // Neu beginnen: in Ruheform am Körper. Mit Vorlage (vorlage(g, k) → Weltlage oder null; nach dem Reiten das grobe Tuch)
  // geht das gezeichnete Netz weich von ihr in das neue über. (Die Rechnung selbst aus ihr zu beginnen, hielte einen
  // Mantel fest, der nach der Sturzrolle im Rumpf steckt.)
  let ueber = 0;
  const VORLAGE_WEIT = 2.5;             // m
  function beginne(lage, vorlage = null) {
    leseKapseln(); K0.set(K1);
    brust.updateWorldMatrix(true, false); B1.set(brust.matrixWorld.elements); B0.set(B1);
    for (const g of gitter) {
      g.anker.updateWorldMatrix(true, false); g.M0.copy(g.anker.matrixWorld);
      welt(g, g.anker.matrixWorld, g.F1); g.F0.set(g.F1); g.P.set(g.F1); g.V.fill(0);
      g.von = null;
      if (vorlage) {
        g.von = Float64Array.from(g.P); MA.copy(g.M0).invert();
        for (let k = 0; k < g.n; k++) {
          const p = k >= g.fest * g.nx && vorlage(g, k), o = k * 3;
          // (Figur zugleich versetzt, etwa Laden aus dem Sattel: Die Vorlage liegt anderswo, das Netz beginnt in Ruhe)
          if (p && hyp3(p.x - g.P[o], p.y - g.P[o + 1], p.z - g.P[o + 2]) > VORLAGE_WEIT) { g.von = null; break; }
          if (p) T.copy(p); else T.fromArray(g.P, o);
          T.applyMatrix4(MA).toArray(g.von, o);
        }
      }
      g.A.set(g.P); normalen(g);
      g.nah = null;
    }
    zustand.ruhe = 0;
    ueber = vorlage ? 1 : 0;
    for (let t = 0; t < C.vorlauf; t += 1 / 60) rechne(1 / 60, lage);
    schichten();
    zeichne();
  }

  function schritt(dt, lage) {
    leseKapseln();
    B0.set(B1); brust.updateWorldMatrix(true, false); B1.set(brust.matrixWorld.elements);
    for (const g of gitter) { g.anker.updateWorldMatrix(true, false); g.F0.set(g.F1); welt(g, g.anker.matrixWorld, g.F1); }
    // (sehr langes Bild: den Überschuss macht das Tuch starr mit dem Körper mit)
    const voll = Math.min(dt, 0.05);
    if (dt > voll + 1e-6) starr(1 - voll / dt);
    if (voll > 1e-5) rechne(voll, lage);
    for (const g of gitter) g.M0.copy(g.anker.matrixWorld);
    ueber = Math.max(0, ueber - dt / C.uebergang);
    schichten();
    zeichne();
  }
  function starr(anteil) {
    for (const g of gitter) {
      const dx = (g.anker.matrixWorld.elements[12] - g.M0.elements[12]) * anteil, dy = (g.anker.matrixWorld.elements[13] - g.M0.elements[13]) * anteil, dz = (g.anker.matrixWorld.elements[14] - g.M0.elements[14]) * anteil;
      for (let k = 0; k < g.n * 3; k += 3) { g.P[k] += dx; g.P[k + 1] += dy; g.P[k + 2] += dz; g.F0[k] += dx; g.F0[k + 1] += dy; g.F0[k + 2] += dz; }
      g.M0.elements[12] += dx; g.M0.elements[13] += dy; g.M0.elements[14] += dz;
      if (g === gitter[0]) for (let c = 0; c < kz * 6; c += 3) { K0[c] += dx; K0[c + 1] += dy; K0[c + 2] += dz; }
      if (g === gitter[0]) { B0[12] += dx; B0[13] += dy; B0[14] += dz; }
    }
  }

  function rechne(dt, lage) {
    const nS = klemme(Math.ceil(dt * schritteJeSek - 1e-6), 1, C.schritteMax), h = dt / nS;
    zustand.teilschritte = nS;
    const staerke = lage.drinnen ? 0 : lage.windStaerke || 0;
    wind[0] = Math.sin(lage.windRichtung || 0) * staerke * C.luft.windTempo; wind[2] = Math.cos(lage.windRichtung || 0) * staerke * C.luft.windTempo;
    for (let c = 0; c < kz * 6; c++) KV[c] = (K1[c] - K0[c]) / dt;
    const e = K.eintrag(brust), RU = e && e.u.uStoffR.value;
    if (RU) { twist[0] = RU.x; twist[1] = RU.y; twist[2] = RU.z; }
    // Bewegung des Körpers als Geschwindigkeitsfeld je Anker (für die Dämpfung) und Ruhe
    let tempo = 0;
    for (const g of gitter) {
      MA.copy(g.M0).invert(); MB.multiplyMatrices(g.anker.matrixWorld, MA);
      const m4 = MB.elements;
      for (let r = 0; r < 3; r++) { g.D[r] = (m4[r] - (r === 0 ? 1 : 0)) / dt; g.D[3 + r] = (m4[4 + r] - (r === 1 ? 1 : 0)) / dt; g.D[6 + r] = (m4[8 + r] - (r === 2 ? 1 : 0)) / dt; g.D[9 + r] = m4[12 + r] / dt; }
      const o = g.anker.matrixWorld.elements, a = g.M0.elements;
      g.vx = (o[12] - a[12]) / dt; g.vy = (o[13] - a[13]) / dt; g.vz = (o[14] - a[14]) / dt;
      tempo = Math.max(tempo, hyp3(g.vx, g.vy, g.vz));
      for (let k = 0; k < g.n * 3; k += 3) { const x = g.weg0[k], z = g.weg0[k + 2], a = o[0] * x + o[8] * z, b = o[2] * x + o[10] * z, q = 1 / (Math.sqrt(a * a + b * b) || 1); g.weg[k] = a * q; g.weg[k + 2] = b * q; }
    }
    // (setzt sich die Figur, nimmt sie den Stoff mit, statt dass er stehen bleibt und sich über den Schoß legt)
    zustand.sinkt = lage.kannSitzen && gitter.length ? klemme((Math.abs(gitter[0].vy) - 0.15) / 0.3, 0, 1) * (1 - klemme((hyp(gitter[0].vx, gitter[0].vz) - 0.6) / 0.8, 0, 1)) : 0;
    if (zustand.sinkt > 0) schenkel(dt);
    sitzflaeche(lage, dt);
    // Ruhe: 0 bis 1 schwingt der Stoff aus, 1 bis 2 legt er sich. Ein Windhauch hebt sie gleitend auf (keine Schwelle, an
    // der er schlagartig erwacht), eine Bewegung des Körpers sofort
    const regt = tempo >= C.ruheAb, grenze = regt ? 0 : 2 * (1 - klemme((staerke - C.ruheWind[0]) / (C.ruheWind[1] - C.ruheWind[0]), 0, 1));
    zustand.ruhe = zustand.ruhe < grenze ? Math.min(grenze, zustand.ruhe + dt / 1.2) : Math.max(grenze, (regt ? Math.min(1, zustand.ruhe) : zustand.ruhe) - dt / (regt ? 0.12 : 1.2));
    if (mantel && bahnen.length) naheBahn();
    for (let s = 1; s <= nS; s++) {
      const t = s / nS;
      zeit += h;
      for (let c = 0; c < kz * 6; c++) KJ[c] = K0[c] + (K1[c] - K0[c]) * t;
      for (let i = 0; i < 16; i++) BJ[i] = B0[i] + (B1[i] - B0[i]) * t;
      BM.fromArray(BJ); BI.copy(BM).invert();
      for (const g of gitter) teilschritt(g, h, t, lage, s === 1);
    }
    for (const g of gitter) normalen(g);
  }

  // (a, b, c: Lage vor dem Herausschieben; was schneller geht als der erlaubte Schub, zählt nicht als Bewegung)
  function ohneSchwung(P, A, o, a, b, c, h) {
    const x = P[o] - a, y = P[o + 1] - b, z = P[o + 2] - c, l = Math.sqrt(x * x + y * y + z * z), m = C.schub * h;
    if (l <= m) return;
    const q = 1 - m / l; A[o] += x * q; A[o + 1] += y * q; A[o + 2] += z * q;
  }
  const LK = new Int32Array(MAXK), LR = new Float64Array(MAXK);
  function teilschritt(g, h, t, lage, erster) {
    const { P, A, V, N, w, F0, F1, D, nx, n, boen, welle } = g, von = g.fest * nx, art = g.art, L = C.luft;
    for (let k = 0; k < von * 3; k++) { A[k] = P[k]; P[k] = F0[k] + (F1[k] - F0[k]) * t; }
    // Kräfte
    const r1 = Math.min(1, zustand.ruhe), r2 = Math.max(0, zustand.ruhe - 1), ruheRate = C.ruheDaempfung * r1 * r1;
    const quer = L.quer[art], ml = L.mitluft[art], dk = C.daempfung + ruheRate + (lage.amBoden || lage.wasserY != null ? 0 : C.luftDaempfung) + Math.min(C.drehDaempfung[1], D[6] * D[6] * C.drehDaempfung[0]), dG = 1 - Math.exp(-dk * h), dL = 1 - Math.exp(-L.laengs * h), setzt = 1 - Math.exp(-zustand.sinkt * C.sinkDaempfung * h), vMax = C.tempoMax, wy = lage.wasserY ?? -1e9;
    for (let k = von; k < n; k++) {
      const o = k * 3, x = P[o], y = P[o + 1], z = P[o + 2], i = k % nx, j = (k / nx) | 0;
      let vx = V[o], vy = V[o + 1], vz = V[o + 2];
      // (Böen und Flattern ändern sich langsam: einmal je Bild)
      if (erster) boen[k] = 0.65 + 0.25 * Math.sin(zeit * 1.7 + i * 0.17) + 0.18 * Math.sin(zeit * 4.3 + i * 0.45 + j * 0.24);
      if (y < wy) { const q = 1 - Math.exp(-C.wasser.zaeh * h); vx -= vx * q; vy -= vy * q; vz -= vz * q; vy -= 9.81 * C.wasser.gewicht * h; }
      else {
        const boe = boen[k];
        let rx = vx - wind[0] * boe - ml * g.vx, ry = vy - ml * g.vy, rz = vz - wind[2] * boe - ml * g.vz;
        const rl = Math.sqrt(rx * rx + ry * ry + rz * rz), kl = rl > L.hoechstens ? L.hoechstens / rl : 1;
        rx *= kl; ry *= kl; rz *= kl;
        const nx_ = N[o], ny_ = N[o + 1], nz_ = N[o + 2], s = rx * nx_ + ry * ny_ + rz * nz_, rr = rl * kl;
        // (Flattern: eine Welle läuft vom Hals zum Saum, je schneller die Luft, desto schneller und stärker)
        if (erster) welle[k] = Math.sin(zeit * (5 + 2.2 * rr) - j * 0.75 + i * 0.35) * (j / g.ny);
        const fl = L.flattern * rr * rr * welle[k];
        const f = Math.max(-0.5 / h, Math.min(0.5 / h, quer * rr)) * h * s + fl * quer * h;
        vx -= f * nx_ + rx * dL; vy -= f * ny_ + ry * dL + 9.81 * h; vz -= f * nz_ + rz * dL;
      }
      vx += (D[0] * x + D[3] * y + D[6] * z + D[9] - vx) * dG; vy += (D[1] * x + D[4] * y + D[7] * z + D[10] - vy) * dG; vz += (D[2] * x + D[5] * y + D[8] * z + D[11] - vz) * dG;
      if (setzt > 0) {
        // (Anteil des Oberschenkels an der Bewegung: vorn und seitlich ganz, hinten bleibt der Stoff beim Becken)
        const m4 = SB[g.nr % 2 === 0 && art === 'bahn' ? 0 : art === 'bahn' ? 1 : g.R[o] > 0 ? 0 : 1], u = art === 'mantel' ? 0 : glatt(-0.35, 0.35, g.R[o + 2] / (Math.abs(g.R[o]) + Math.abs(g.R[o + 2]) + 1e-6));
        const bx = D[0] * x + D[3] * y + D[6] * z + D[9], by = D[1] * x + D[4] * y + D[7] * z + D[10], bz = D[2] * x + D[5] * y + D[8] * z + D[11];
        const cx = m4[0] * x + m4[3] * y + m4[6] * z + m4[9], cy = m4[1] * x + m4[4] * y + m4[7] * z + m4[10], cz = m4[2] * x + m4[5] * y + m4[8] * z + m4[11];
        vx += (bx + (cx - bx) * u - vx) * setzt; vy += (by + (cy - by) * u - vy) * setzt; vz += (bz + (cz - bz) * u - vz) * setzt;
      }
      const vv = Math.sqrt(vx * vx + vy * vy + vz * vz);
      if (vv > vMax) { const q = vMax / vv; vx *= q; vy *= q; vz *= q; }
      A[o] = x; A[o + 1] = y; A[o + 2] = z;
      P[o] = x + vx * h; P[o + 1] = y + vy * h; P[o + 2] = z + vz * h;
    }
    const O = g.vor; if (r2 > 0) O.set(A);
    // Bedingungen
    const { ab, l, al, m: zahl, ohneStuetzen: stuetzen } = g, h2 = 1 / (h * h);
    for (let c = 0; c < zahl; c++) {
      const p = ab[c * 2], q = ab[c * 2 + 1], wp = w[p], wq = w[q], a = p * 3, b = q * 3;
      const dx = P[b] - P[a], dy = P[b + 1] - P[a + 1], dz = P[b + 2] - P[a + 2], d = Math.sqrt(dx * dx + dy * dy + dz * dz);
      if (d < 1e-9 || (c >= stuetzen && d > l[c])) continue;
      const f = (d - l[c]) / (d * (wp + wq + al[c] * h2)), fp = f * wp, fq = f * wq;
      P[a] += dx * fp; P[a + 1] += dy * fp; P[a + 2] += dz * fp; P[b] -= dx * fq; P[b + 1] -= dy * fq; P[b + 2] -= dz * fq;
    }
    // Kollision
    const X = C.abstand, HB = g.h, hf = C.halt * h, weit = g.weit, letzte = (g.fest - 1) * nx, boden = lage.boden + X.boden;
    let nk = 0;
    for (let c = 0; c < kz; c++) {
      const q = KA[c];
      let r = -1;
      if (art === 'mantel') r = q === K.ARM ? X.arm : q === K.WAFFE ? X.waffe : q === K.BEIN ? (bahnen.length ? X.beinUnterRock + X.stoff : X.beinUnterRing + X.stoff) : -1;
      else r = q === K.BEIN ? (art === 'bahn' ? X.beinUnterRock : X.beinUnterRing) : -1;
      if (r >= 0) { LK[nk] = c; LR[nk++] = r; }
    }
    // (einmal je Bild: welche Kapseln einem Punkt überhaupt nahe kommen können, als Bitmaske)
    const nahK = g.nahK;
    if (erster) for (let k = von; k < n; k++) {
      let mk = 0; const o = k * 3;
      for (let q = 0; q < nk; q++) {
        const c = LK[q], u = c * 6, bx = K1[u + 3] - K1[u], by = K1[u + 4] - K1[u + 1], bz = K1[u + 5] - K1[u + 2], px = P[o] - K1[u], py = P[o + 1] - K1[u + 1], pz = P[o + 2] - K1[u + 2];
        let s = (px * bx + py * by + pz * bz) / (bx * bx + by * by + bz * bz + 1e-12); s = s < 0 ? 0 : s > 1 ? 1 : s;
        const r = Math.max(KR[c * 2], KR[c * 2 + 1]) + LR[q] + 0.14;
        if ((px - bx * s) ** 2 + (py - by * s) ** 2 + (pz - bz * s) ** 2 < r * r) mk |= 1 << q;
      }
      nahK[k] = mk;
    }
    const fr = C.reibung;
    for (let k = von; k < n; k++) {
      const o = k * 3;
      let x = P[o], y = P[o + 1], z = P[o + 2];
      // Länge bis zur Befestigung
      { const f = (letzte + (k % nx)) * 3, dx = x - P[f], dy = y - P[f + 1], dz = z - P[f + 2], d2 = dx * dx + dy * dy + dz * dz, q = weit[k]; if (d2 > q * q) { const s = q / Math.sqrt(d2); x = P[f] + dx * s; y = P[f + 1] + dy * s; z = P[f + 2] + dz * s; } }
      if (HB[k] > 0) { const q = 1 - Math.exp(-hf * HB[k]); x += (F0[o] + (F1[o] - F0[o]) * t - x) * q; y += (F0[o + 1] + (F1[o + 1] - F0[o + 1]) * t - y) * q; z += (F0[o + 2] + (F1[o + 2] - F0[o + 2]) * t - z) * q; }
      for (let mk = nahK[k]; mk; mk &= mk - 1) {
        const q = 31 - Math.clz32(mk & -mk), c = LK[q], u = c * 6;
        const ax = KJ[u], ay = KJ[u + 1], az = KJ[u + 2], bx = KJ[u + 3] - ax, by = KJ[u + 4] - ay, bz = KJ[u + 5] - az, px = x - ax, py = y - ay, pz = z - az;
        let s = (px * bx + py * by + pz * bz) / (bx * bx + by * by + bz * bz + 1e-12); s = s < 0 ? 0 : s > 1 ? 1 : s;
        const ex = px - bx * s, ey = py - by * s, ez = pz - bz * s, r = KR[c * 2] + (KR[c * 2 + 1] - KR[c * 2]) * s + LR[q], d2 = ex * ex + ey * ey + ez * ez;
        if (d2 >= r * r || d2 < 1e-12) continue;
        const d = Math.sqrt(d2);
        let nX = ex / d, nY = ey / d, nZ = ez / d, weg = r - d;
        // (liegt der Punkt auf der falschen Seite des Glieds, etwa der Umhang vor dem zurückschwingenden Arm, gleitet er
        // nach außen darüber, statt noch weiter hineingezogen zu werden)
        const W = g.weg, aussen = nX * W[o] + nY * W[o + 1] + nZ * W[o + 2];
        if (aussen < -0.3) { const b = aussen * d; weg = Math.min(C.umStuelpen * h, -b + Math.sqrt(b * b + r * r - d2)); nX = W[o]; nY = W[o + 1]; nZ = W[o + 2]; }
        x += nX * weg; y += nY * weg; z += nZ * weg;
        // (Herausschieben aus der Tiefe gibt keinen Schwung: Was über das Tempo des Glieds hinausgeht, zählt nicht als Bewegung)
        const mit = Math.max(0, (KV[u] + (KV[u + 3] - KV[u]) * s) * nX + (KV[u + 1] + (KV[u + 4] - KV[u + 1]) * s) * nY + (KV[u + 2] + (KV[u + 5] - KV[u + 2]) * s) * nZ), zuviel = weg - (mit + C.schub) * h;
        if (zuviel > 0) { A[o] += nX * zuviel; A[o + 1] += nY * zuviel; A[o + 2] += nZ * zuviel; }
        // Reibung: Weg gegen die bewegte Oberfläche, soweit er an ihr entlang läuft
        const sx = x - A[o] - (KV[u] + (KV[u + 3] - KV[u]) * s) * h, sy = y - A[o + 1] - (KV[u + 1] + (KV[u + 4] - KV[u + 1]) * s) * h, sz = z - A[o + 2] - (KV[u + 2] + (KV[u + 5] - KV[u + 2]) * s) * h, sn = sx * nX + sy * nY + sz * nZ;
        x -= (sx - sn * nX) * fr; y -= (sy - sn * nY) * fr; z -= (sz - sn * nZ) * fr;
      }
      P[o] = x; P[o + 1] = y; P[o + 2] = z;
      if (art === 'mantel') { const a = P[o], b = P[o + 1], c = P[o + 2]; if (g.nah) ueberBahn(g, k, o, h); stosseRumpf(P, o, X.stoff); ohneSchwung(P, A, o, a, b, c, h); }
      // (hebt ein Schenkel den Rock über die Hüfte, liegt er vor dem Bauch, nicht darin)
      else { const a = P[o], b = P[o + 1], c = P[o + 2]; stosseRumpf(P, o, X.beinUnterRing, g.zeilen[1]); ohneSchwung(P, A, o, a, b, c, h); }
      if (P[o + 1] < boden) P[o + 1] = boden;
      if (sitz.anteil > 0 && art !== 'mantel') {
        const q = 1 - Math.exp(-C.sitzHalt * sitz.anteil * h), Z = g.Z;
        P[o] += (Z[o] - P[o]) * q; P[o + 1] += (Z[o + 1] - P[o + 1]) * q; P[o + 2] += (Z[o + 2] - P[o + 2]) * q;
      }
      if (sitz.an && art === 'mantel') {
        const dx = P[o] - sitz.x, dz = P[o + 2] - sitz.z, vor = dx * sitz.vx + dz * sitz.vz, quer = dx * sitz.vz - dz * sitz.vx;
        if (P[o + 1] < sitz.y && P[o + 1] > sitz.y - 0.2 && vor > -0.24 && vor < sitz.weit && quer > -0.3 && quer < 0.3) P[o + 1] += Math.min(sitz.y - P[o + 1], 1.2 * h);
      }
    }
    // Nach dem Ausschwingen legt sich der Stoff vollends: Er bewegt sich nur noch mit dem Körper (Atmen, Verlagern des
    // Gewichts). Sonst zitterte er, wo Hand, Schwert und Schenkel zugleich an ihm liegen
    if (r2 > 0) for (let o = von * 3; o < n * 3; o += 3) {
      const x = O[o], y = O[o + 1], z = O[o + 2];
      P[o] += (x + (D[0] * x + D[3] * y + D[6] * z + D[9]) * h - P[o]) * r2; P[o + 1] += (y + (D[1] * x + D[4] * y + D[7] * z + D[10]) * h - P[o + 1]) * r2; P[o + 2] += (z + (D[2] * x + D[5] * y + D[8] * z + D[11]) * h - P[o + 2]) * r2;
    }
    const ih = 1 / h;
    for (let k = von * 3; k < n * 3; k++) V[k] = (P[k] - A[k]) * ih;
    // Zähigkeit: Nachbarn gleichen ihr Tempo an (Fäden reiben aneinander); das nimmt dem Stoff das Zittern feiner Knitter
    const z = 1 - Math.exp(-C.zaeh[art] * h), z2 = z * 0.5, nl = g.laengs;
    for (let c = 0; c < nl; c++) {
      const p = ab[c * 2], q = ab[c * 2 + 1], a = p * 3, b = q * 3, fp = w[p] ? z2 : 0, fq = w[q] ? z2 : 0;
      if (!fp) { V[a] = g.vx; V[a + 1] = g.vy; V[a + 2] = g.vz; }
      for (let d = 0; d < 3; d++) { const u = V[b + d] - V[a + d]; V[a + d] += u * fp; V[b + d] -= u * fq; }
    }
  }

  // Bewegung beider Oberschenkel als Geschwindigkeitsfeld (wie D bei den Gittern): kleinste Drehung von der alten in die
  // neue Richtung um das Hüftgelenk
  const SB = [new Float64Array(12), new Float64Array(12)], SA = new THREE.Vector3(), SC = new THREE.Vector3(), SQ = new THREE.Quaternion(), SM = new THREE.Matrix4(), SW = [new THREE.Matrix4(), new THREE.Matrix4()];
  function schenkel(dt) {
    for (let b = 0; b < 2; b++) {
      const o = b * 18, e = SB[b];
      SA.set(K0[o + 3] - K0[o], K0[o + 4] - K0[o + 1], K0[o + 5] - K0[o + 2]).normalize(); SC.set(K1[o + 3] - K1[o], K1[o + 4] - K1[o + 1], K1[o + 5] - K1[o + 2]).normalize();
      const m4 = SM.makeRotationFromQuaternion(SQ.setFromUnitVectors(SA, SC)).elements;
      for (let r = 0; r < 3; r++) {
        e[r] = (m4[r] - (r === 0 ? 1 : 0)) / dt; e[3 + r] = (m4[4 + r] - (r === 1 ? 1 : 0)) / dt; e[6 + r] = (m4[8 + r] - (r === 2 ? 1 : 0)) / dt;
        e[9 + r] = (K1[o + r] - (m4[r] * K0[o] + m4[4 + r] * K0[o + 1] + m4[8 + r] * K0[o + 2])) / dt;
      }
    }
  }
  // Sitzt die Figur (beide Oberschenkel liegen), trägt die Sitzfläche unter ihr den Stoff
  const sitz = { an: false, anteil: 0, x: 0, y: 0, z: 0, vx: 0, vz: 1, weit: 0 };
  // und der Rock legt sich über die Schenkel: vorn und seitlich folgt er ihnen, hinten liegt er auf der Sitzfläche. Diese
  // Lage zieht den Stoff weich an; die Falten bleiben der Rechnung überlassen
  function sitzflaeche(lage, dt) {
    sitz.an = false;
    let ziel = 0;
    if (lage.kannSitzen) { const h = Math.max(...[0, 18].map((o) => Math.abs(K1[o + 4] - K1[o + 1]) / (hyp3(K1[o + 3] - K1[o], K1[o + 4] - K1[o + 1], K1[o + 5] - K1[o + 2]) || 1))); ziel = klemme((0.75 - h) / 0.35, 0, 1); }
    sitz.anteil = Math.max(0, sitz.anteil + klemme(ziel - sitz.anteil, -dt * 4, dt * 6));
    if (sitz.anteil < 0.002) sitz.anteil = 0;
    if (sitz.anteil > 0) for (const g of gitter) if (g.art !== 'mantel') {
      g.Z ||= new Float64Array(g.n * 3);
      const e = g.anker.matrixWorld.elements;
      for (let b = 0; b < 2; b++) {
        const o = b * 18;
        SA.set(-e[4], -e[5], -e[6]).normalize(); SC.set(K1[o + 3] - K1[o], K1[o + 4] - K1[o + 1], K1[o + 5] - K1[o + 2]).normalize();
        SW[b].makeRotationFromQuaternion(SQ.setFromUnitVectors(SA, SC));
      }
      const grund = Math.min(K1[1] - KR[0], K1[19] - KR[6]) + C.abstand.boden;
      for (let k = 0; k < g.n; k++) {
        const o = k * 3, x = g.R[o], w = g.R[o + 2], b = g.art === 'bahn' ? g.nr % 2 : x > 0 ? 0 : 1, c = b * 18, m4 = SW[b].elements, u = glatt(-0.75, 0.1, w / (Math.abs(x) + Math.abs(w) + 1e-6));
        const dx = g.F1[o] - K1[c], dy = g.F1[o + 1] - K1[c + 1], dz = g.F1[o + 2] - K1[c + 2];
        g.Z[o] = K1[c] + mische(dx, m4[0] * dx + m4[4] * dy + m4[8] * dz, u); g.Z[o + 1] = Math.max(grund, K1[c + 1] + mische(dy, m4[1] * dx + m4[5] * dy + m4[9] * dz, u)); g.Z[o + 2] = K1[c + 2] + mische(dz, m4[2] * dx + m4[6] * dy + m4[10] * dz, u);
        // (der Rock steht im Stehen weit ab: Auf dem Schenkel liegt er auf)
        const lx = K1[c + 3] - K1[c], lz = K1[c + 5] - K1[c + 2], t = klemme(((g.Z[o] - K1[c]) * lx + (g.Z[o + 2] - K1[c + 2]) * lz) / (lx * lx + lz * lz + 1e-9), 0, 1), hoch = mische(K1[c + 1], K1[c + 4], t) + mische(KR[c / 3], KR[c / 3 + 1], t) + C.abstand.beinUnterRock + 0.004;
        if (g.Z[o + 1] > hoch) g.Z[o + 1] = mische(g.Z[o + 1], hoch, u * glatt(0, 0.35, t));
      }
    }
    if (!lage.kannSitzen) return;
    const l = hyp(K1[3] - K1[0], K1[5] - K1[2]), r = hyp(K1[21] - K1[18], K1[23] - K1[20]);
    if (Math.abs(K1[4] - K1[1]) > 0.35 * l || Math.abs(K1[22] - K1[19]) > 0.35 * r || l < 0.2) return;
    const dx = K1[3] - K1[0] + K1[21] - K1[18], dz = K1[5] - K1[2] + K1[23] - K1[20], d = hyp(dx, dz) || 1;
    Object.assign(sitz, { an: true, x: (K1[0] + K1[18]) / 2, z: (K1[2] + K1[20]) / 2, y: Math.min(K1[1] - KR[0], K1[19] - KR[6]) + C.abstand.boden, vx: dx / d, vz: dz / d, weit: Math.min(l, r) * 0.75 });
  }
  // Punkt aus der Hülle des Rumpfs schieben (waagrecht, senkrecht zur Ellipse in seiner Höhe); gibt die Tiefe zurück
  function stosseRumpf(P, o, abstand, ab = yA) {
    const e = BI.elements, x = P[o], y = P[o + 1], z = P[o + 2], ly = e[1] * x + e[5] * y + e[9] * z + e[13];
    if (ly < ab || ly >= yB) return 0;
    let lx = e[0] * x + e[4] * y + e[8] * z + e[12], lz = e[2] * x + e[6] * y + e[10] * z + e[14];
    const q = ((ly - yA) / (yB - yA)) * NH, i = q | 0, f = q - i, rx = HX[i] + (HX[i + 1] - HX[i]) * f + abstand, rz = HZ[i] + (HZ[i + 1] - HZ[i]) * f + abstand, zm = HM[i] + (HM[i + 1] - HM[i]) * f;
    if (rx <= abstand + 1e-6) return 0;
    const a = twist[0] * glatt(twist[1], twist[2], ly), c = Math.cos(a), s = Math.sin(a), qx = c * lx - s * lz, qz = s * lx + c * lz - zm;
    const ex = qx / rx, ez = qz / rz, u = ex * ex + ez * ez;
    if (u >= 1 || u < 1e-9) return 0;
    const w = Math.sqrt(u), gx = qx / (rx * rx), gz = qz / (rz * rz), gl = Math.sqrt(gx * gx + gz * gz), d = ((1 - w) * w) / gl, nxl = gx / gl, nzl = gz / gl;
    const mx = c * nxl + s * nzl, mz = -s * nxl + c * nzl, b = BJ;
    P[o] += (b[0] * mx + b[8] * mz) * d; P[o + 1] += (b[1] * mx + b[9] * mz) * d; P[o + 2] += (b[2] * mx + b[10] * mz) * d;
    return d;
  }
  // Mantel über den Bahnen: je Punkt die nächste Ecke jeder Bahn (sie wandert von Bild zu Bild höchstens wenige Maschen
  // weiter); im Teilschritt hält der Punkt Abstand zur Ebene durch diese Ecke
  function naheBahn() {
    const g = mantel;
    if (!g.nah) {
      g.nah = new Int32Array(g.n * bahnen.length); g.nahD = new Float64Array(g.n * bahnen.length);
      for (let k = 0; k < g.n; k++) bahnen.forEach((b, q) => { let best = 1e9; for (let i = 0; i < b.n; i += 3) { const d = abst(g.P, k * 3, b.P, i * 3); if (d < best) { best = d; g.nah[k * bahnen.length + q] = i; } } });
    }
    const m2 = bahnen.length;
    for (let k = g.fest * g.nx; k < g.n; k++) for (let q = 0; q < m2; q++) {
      const b = bahnen[q], s = k * m2 + q;
      let i = g.nah[s], d = abst(g.P, k * 3, b.P, i * 3);
      for (let r = 0; r < 6; r++) {
        const x = i % b.nx, y = (i / b.nx) | 0; let bi = i;
        for (const j of [x > 0 ? i - 1 : -1, x < b.nx - 1 ? i + 1 : -1, y > 0 ? i - b.nx : -1, y < b.ny - 1 ? i + b.nx : -1]) if (j >= 0) { const e = abst(g.P, k * 3, b.P, j * 3); if (e < d) { d = e; bi = j; } }
        if (bi === i) break;
        i = bi;
      }
      g.nah[s] = i; g.nahD[s] = d;
    }
  }
  const abst = (P, o, Q, q) => (P[o] - Q[q]) ** 2 + (P[o + 1] - Q[q + 1]) ** 2 + (P[o + 2] - Q[q + 2]) ** 2;
  // (nur über glatt liegenden Stellen und mit begrenztem Tempo: Wo die Bahn sich aufwirft, höbe sie den Mantel mit; dort
  // sorgt erst schichten() für den Abstand)
  function ueberBahn(g, k, o, h) {
    const P = g.P, soll = C.abstand.stoff, m2 = bahnen.length;
    for (let q = 0; q < m2; q++) {
      if (g.nahD[k * m2 + q] > 0.02) continue;             // (weiter als 14 cm: nichts zu tun)
      const b = bahnen[q], i = g.nah[k * m2 + q] * 3, B = b.P, N = b.N, dx = P[o] - B[i], dy = P[o + 1] - B[i + 1], dz = P[o + 2] - B[i + 2], s = dx * N[i] + dy * N[i + 1] + dz * N[i + 2];
      if (s >= soll || s < -0.1) continue;
      const quer = dx * dx + dy * dy + dz * dz - s * s;
      if (quer > 0.0036) continue;                         // (seitlich weiter als 6 cm: neben dem Rand der Bahn)
      if (N[i] * g.weg[o] + N[i + 2] * g.weg[o + 2] < 0.35) continue;
      const c = Math.min(soll - s, 1.2 * h); P[o] += N[i] * c; P[o + 1] += N[i + 1] * c; P[o + 2] += N[i + 2] * c;
    }
  }

  // Normalen der Ecken nach außen (aus den Nachbarn im Gitter)
  function normalen(g) {
    const { P, N, nx, ny, ring } = g;
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
      const k = (j * nx + i) * 3, l = (j * nx + (ring ? (i + nx - 1) % nx : Math.max(0, i - 1))) * 3, r = (j * nx + (ring ? (i + 1) % nx : Math.min(nx - 1, i + 1))) * 3, o = (Math.max(0, j - 1) * nx + i) * 3, u = (Math.min(ny - 1, j + 1) * nx + i) * 3;
      const ax = P[r] - P[l], ay = P[r + 1] - P[l + 1], az = P[r + 2] - P[l + 2], bx = P[u] - P[o], by = P[u + 1] - P[o + 1], bz = P[u + 2] - P[o + 2];
      const x = by * az - bz * ay, y = bz * ax - bx * az, z = bx * ay - by * ax, q = Math.sqrt(x * x + y * y + z * z);
      if (q > 1e-12) { N[k] = x / q; N[k + 1] = y / q; N[k + 2] = z / q; }
    }
  }

  // Rock des Gewands darunter: Er löst sich an der Hüfte vom Rumpf und legt sich um die Schenkel (ab dem Knie um die
  // Unterschenkel). Danach spannt er sich in wenigen Durchgängen glatt wie eine Haut von Bein zu Bein und über die Hüfte
  const KM = [0, 1, 2, 3].map(() => new THREE.Matrix4());   // Drehung vom Rumpf in Ober- und Unterschenkel, links und rechts
  // Punkt des Rocks am Bein, s Meter unter der Hüfte; mit Anteil q in P der Kette (o < 0: nur in AB)
  const AB = [0, 0, 0];
  function amBein(sp, me, lang, s, o, q) {
    const P = kette.P, b = sp.bein, g = s > lang[b] ? 1 : 0, u = b * 18 + g * 6, m4 = KM[b * 2 + g].elements;
    const l = g ? hyp3(K1[u + 3] - K1[u], K1[u + 4] - K1[u + 1], K1[u + 5] - K1[u + 2]) : lang[b], t = klemme((g ? s - lang[b] : s) / (l || 1), 0, 1), c = u / 3, r = mische(KR[c], KR[c + 1], t) + C.abstand.ketteBein;
    const qx = me[0] * sp.s + me[8] * sp.c, qy = me[1] * sp.s + me[9] * sp.c, qz = me[2] * sp.s + me[10] * sp.c;
    for (let d = 0; d < 3; d++) { AB[d] = mische(K1[u + d], K1[u + 3 + d], t) + (m4[d] * qx + m4[4 + d] * qy + m4[8 + d] * qz) * r; if (o >= 0) P[o + d] = mische(P[o + d], AB[d], q); }
  }
  // Oben steckt der Rock unter dem starren Oberteil des Obergewands: Ein gehobener Schenkel darf ihn nicht darüber
  // hinausheben
  function unterOberteil(me, bi) {
    const { P, R, zeilen, nx, n } = kette, hoch = zeilen[2];
    let rx = 0, zv = 0, zh = 0;                      // Umfang der zweiten Zeile: Breite, Tiefe vorn und hinten
    for (let e = nx * 3; e < 2 * nx * 3; e += 3) { rx = Math.max(rx, Math.abs(R[e])); zv = Math.max(zv, R[e + 2]); zh = Math.max(zh, -R[e + 2]); }
    for (let o = 2 * nx * 3; o < n * 3; o += 3) {
      let d = bi[1] * P[o] + bi[5] * P[o + 1] + bi[9] * P[o + 2] + bi[13] - hoch;
      if (d <= 0) continue;
      const x = bi[0] * P[o] + bi[4] * P[o + 1] + bi[8] * P[o + 2] + bi[12], z = bi[2] * P[o] + bi[6] * P[o + 1] + bi[10] * P[o + 2] + bi[14];
      d *= 1 - glatt(1.1, 1.45, hyp(x / rx, z / (z > 0 ? zv : zh)));      // (nur am Körper; über dem Schenkel liegt er frei)
      { P[o] -= me[4] * d; P[o + 1] -= me[5] * d; P[o + 2] -= me[6] * d; }
    }
  }
  function folgeKette() {
    if (!kette) return;
    const { P, R, Q, spalten, zeilen, nx, ny, n } = kette, X = C.abstand, me = brust.matrixWorld.elements, lang = [0, 0], hy = [0, 0];
    BJ.set(me); BI.copy(brust.matrixWorld).invert();
    const bi = BI.elements;
    for (let b = 0; b < 2; b++) {
      const o = b * 18;
      lang[b] = hyp3(K1[o + 3] - K1[o], K1[o + 4] - K1[o + 1], K1[o + 5] - K1[o + 2]); hy[b] = bi[1] * K1[o] + bi[5] * K1[o + 1] + bi[9] * K1[o + 2] + bi[13];
      for (let g = 0; g < 2; g++) { const u = o + g * 6; SA.set(-me[4], -me[5], -me[6]).normalize(); SC.set(K1[u + 3] - K1[u], K1[u + 4] - K1[u + 1], K1[u + 5] - K1[u + 2]).normalize(); KM[b * 2 + g].makeRotationFromQuaternion(SQ.setFromUnitVectors(SA, SC)); }
    }
    const los = kette.los, ende = Math.max(0, hy[0] - zeilen[ny - 1]);
    for (let i = 0; i < nx; i++) {
      los[i] = 0;
      const b = spalten[i].bein;
      if (spalten[i].mitte || KM[b * 2].elements[5] > 0.8) continue;
      for (let s = 0; s < 0.24; s += 0.02) { amBein(spalten[i], me, lang, s, -1, 1); const y = bi[1] * AB[0] + bi[5] * AB[1] + bi[9] * AB[2] + bi[13]; if (y < kette.yO - 0.004 || !stosseRumpf(AB, 0, 0.004)) break; los[i] = s + 0.02; }
    }
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
      const o = (j * nx + i) * 3, x = R[o], y = R[o + 1], z = R[o + 2], sp = spalten[i];
      P[o] = me[0] * x + me[4] * y + me[8] * z + me[12]; P[o + 1] = me[1] * x + me[5] * y + me[9] * z + me[13]; P[o + 2] = me[2] * x + me[6] * y + me[10] * z + me[14];
      if (j < 2 || sp.mitte) continue;
      // Stelle längs des Beins: im Stehen die Höhe der Zeile; liegt das Bein dort noch im Bauch (gehobener Schenkel), beginnt
      // der Rock erst, wo es heraustritt, und die Zeilen verteilen sich auf den Rest
      const s0 = Math.max(0, hy[sp.bein] - y), a = los[i];
      amBein(sp, me, lang, a > 0 ? mische(a, Math.max(a + 0.06, ende), (j - 2) / (ny - 3)) : s0, o, a > 0 ? 1 : glatt(0, C.ketteLoest, kette.yO - y));
    }
    for (let j = 2; j < ny; j++) for (let i = 0; i < nx; i++) if (spalten[i].mitte) { const o = (j * nx + i) * 3, l = (j * nx + ((i + nx - 1) % nx)) * 3, r = (j * nx + ((i + 1) % nx)) * 3; for (let d = 0; d < 3; d++) P[o + d] = (P[l + d] + P[r + d]) / 2; }
    for (let g = 0; g < C.ketteGlatt; g++) {
      Q.set(P);
      for (let j = 2; j < ny; j++) for (let i = 0; i < nx; i++) {
        const o = (j * nx + i) * 3, l = (j * nx + ((i + nx - 1) % nx)) * 3, r = (j * nx + ((i + 1) % nx)) * 3, u = o - nx * 3, v = o + nx * 3;
        for (let d = 0; d < 3; d++) P[o + d] = j === ny - 1 ? Q[o + d] * 0.5 + (Q[l + d] + Q[r + d]) * 0.25 : Q[o + d] * 0.4 + (Q[l + d] + Q[r + d] + Q[u + d] + Q[v + d]) * 0.15;
      }
      for (let k = 2 * nx; k < n; k++) { stosseRumpf(P, k * 3, 0.02, kette.yO + 0.004); for (let c = 0; c < kz; c++) if (KA[c] === K.BEIN) stosseKapsel(P, k * 3, c, X.ketteBein); }
    }
    unterOberteil(me, bi);
    normalen(kette);
  }

  // ---------- Abstand der Schichten im fertigen Bild ----------
  // nächster Punkt eines Dreiecks (Ericson, Real-Time Collision Detection): Abstand im Quadrat, Anteile in BY
  const BY = [0, 0, 0], ST = { a: 0, b: 0, c: 0, u: 0, v: 0, w: 0, x: 0, y: 0, z: 0 };
  function naechster(P, a, b, c, x, y, z) {
    const ux = P[b] - P[a], uy = P[b + 1] - P[a + 1], uz = P[b + 2] - P[a + 2], vx = P[c] - P[a], vy = P[c + 1] - P[a + 1], vz = P[c + 2] - P[a + 2];
    const px = x - P[a], py = y - P[a + 1], pz = z - P[a + 2], d1 = ux * px + uy * py + uz * pz, d2 = vx * px + vy * py + vz * pz;
    let s = 0, t = 0;
    if (d1 > 0 || d2 > 0) {
      const uu = ux * ux + uy * uy + uz * uz, uv = ux * vx + uy * vy + uz * vz, vv = vx * vx + vy * vy + vz * vz, d3 = d1 - uu, d4 = d2 - uv, d5 = d1 - uv, d6 = d2 - vv;
      const vc = d1 * d4 - d3 * d2, vb = d5 * d2 - d1 * d6, va = d3 * d6 - d5 * d4;
      if (d3 >= 0 && d4 <= d3) s = 1;
      else if (vc <= 0 && d1 >= 0 && d3 <= 0) s = d1 / (d1 - d3);
      else if (d6 >= 0 && d5 <= d6) t = 1;
      else if (vb <= 0 && d2 >= 0 && d6 <= 0) t = d2 / (d2 - d6);
      else if (va <= 0 && d4 >= d3 && d5 >= d6) { t = (d4 - d3) / (d4 - d3 + d5 - d6); s = 1 - t; }
      else { const q = 1 / (va + vb + vc); s = vb * q; t = vc * q; }
    }
    BY[0] = 1 - s - t; BY[1] = s; BY[2] = t;
    return (px - ux * s - vx * t) ** 2 + (py - uy * s - vy * t) ** 2 + (pz - uz * s - vz * t) ** 2;
  }
  // nächste Stelle eines Netzes: von der Ecke start aus zur nächsten Ecke wandern, dann die Dreiecke ringsum prüfen;
  // Ergebnis in ST, gibt den Abstand im Quadrat zurück
  function naheStelle(m, start, x, y, z) {
    const { P, nx, ny, ring } = m, ab = (k) => (x - P[k * 3]) ** 2 + (y - P[k * 3 + 1]) ** 2 + (z - P[k * 3 + 2]) ** 2;
    let i = start % nx, j = (start / nx) | 0, d = ab(start);
    for (let s = 0; s < 12; s++) {
      let bi = i, bj = j;
      for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) {
        if (!a && !b) continue;
        const jj = j + a; let ii = i + b;
        if (jj < 0 || jj >= ny) continue;
        if (ring) ii = (ii + nx) % nx; else if (ii < 0 || ii >= nx) continue;
        const e = ab(jj * nx + ii); if (e < d) { d = e; bi = ii; bj = jj; }
      }
      if (bi === i && bj === j) break;
      i = bi; j = bj;
    }
    ST.k = j * nx + i;
    let best = 1e9;
    for (let a = -1; a <= 0; a++) for (let b = -1; b <= 0; b++) {
      const jj = j + a; let ii = i + b;
      if (jj < 0 || jj >= ny - 1) continue;
      if (ring) ii = (ii + nx) % nx; else if (ii < 0 || ii >= nx - 1) continue;
      const p = (jj * nx + ii) * 3, q = (jj * nx + ((ii + 1) % nx)) * 3, r = p + nx * 3, s = q + nx * 3;
      for (let t = 0; t < 2; t++) {
        const [A, B, D] = (ii + jj) % 2 ? (t ? [q, r, s] : [p, r, q]) : t ? [p, s, q] : [p, r, s], e = naechster(P, A, B, D, x, y, z);
        if (e < best) { best = e; ST.a = A; ST.b = B; ST.c = D; ST.u = BY[0]; ST.v = BY[1]; ST.w = BY[2]; }
      }
    }
    const { a, b, c, u, v, w } = ST;
    ST.x = P[a] * u + P[b] * v + P[c] * w; ST.y = P[a + 1] * u + P[b + 1] * v + P[c + 1] * w; ST.z = P[a + 2] * u + P[b + 2] * v + P[c + 2] * w;
    return best;
  }
  // Jede freie Ecke eines Stoffs auf Abstand zu einem Netz darunter bringen. gelernt: zuletzt nächste Ecke; heim: die
  // Ecke, über der sie im Schnitt liegt
  function klaere(g, m, soll, von = g.fest * g.nx) {
    const { P } = g, N = m.N, l = (m.nahe ||= new Map());
    let nahe = l.get(g);
    if (!nahe) {
      l.set(g, nahe = { heim: new Int32Array(g.n), zuletzt: null });
      const ho = g.anker.matrixWorld.elements[13] - m.anker.matrixWorld.elements[13];   // (Anker in verschiedener Höhe)
      for (let k = 0; k < g.n; k++) { const a = Math.atan2(g.R[k * 3], g.R[k * 3 + 2]), y = g.R[k * 3 + 1] + ho; let best = 1e9; for (let q = 0; q < m.n; q++) { let d = Math.abs(Math.atan2(m.R[q * 3], m.R[q * 3 + 2]) - a); d = Math.min(d, PI2 - d) * 0.15; const e = d * d + (m.R[q * 3 + 1] - y) ** 2; if (e < best) { best = e; nahe.heim[k] = q; } } }
      nahe.zuletzt = Int32Array.from(nahe.heim);
    }
    for (let k = von; k < g.n; k++) {
      const o = k * 3, x = P[o], y = P[o + 1], z = P[o + 2];
      let d2 = naheStelle(m, nahe.zuletzt[k], x, y, z); nahe.zuletzt[k] = ST.k;
      if (d2 > 0.0025 && nahe.heim[k] !== ST.k) { const e = naheStelle(m, nahe.heim[k], x, y, z); if (e < d2) { d2 = e; nahe.zuletzt[k] = ST.k; } else d2 = naheStelle(m, nahe.zuletzt[k], x, y, z); }
      if (d2 > 0.01) continue;
      const { a, b, c, u, v, w } = ST;
      let nX = N[a] * u + N[b] * v + N[c] * w, nY = N[a + 1] * u + N[b + 1] * v + N[c + 1] * w, nZ = N[a + 2] * u + N[b + 2] * v + N[c + 2] * w; const q = 1 / (Math.sqrt(nX * nX + nY * nY + nZ * nZ) || 1); nX *= q; nY *= q; nZ *= q;
      const ex = x - ST.x, ey = y - ST.y, ez = z - ST.z, tief = ex * nX + ey * nY + ez * nZ, d = Math.sqrt(d2);
      if (tief >= 0 && d >= soll) continue;
      // (neben dem Saum oder einer offenen Kante: nur auf Abstand, nicht darüber heben)
      if (tief < 0 && d > 1e-6 && -tief < 0.7 * d) { if (d >= soll) continue; const f = (soll - d) / d; P[o] += ex * f; P[o + 1] += ey * f; P[o + 2] += ez * f; continue; }
      P[o] = ST.x + nX * soll; P[o + 1] = ST.y + nY * soll; P[o + 2] = ST.z + nZ * soll;
    }
  }
  // Genau: Raster über alle Dreiecke der Netze darunter (auch über mehrere Lagen in Falten). Danach ist keine Ecke näher
  // als soll, soweit sich die Abstände nicht widersprechen
  let RZ = 0.04;                        // Weite einer Zelle (m), mindestens so groß wie die Suchweite
  const RN = 4096, RK = new Int32Array(RN), RW = [], RM = [], RU = new Float64Array(6000 * 4), stelle = (i, j, k) => ((i * 73856093) ^ (j * 19349663) ^ (k * 83492791)) & (RN - 1);
  // Nachbarzellen (a, b, c), die nächsten zuerst
  const ZELLEN = Int8Array.from([0, 1, 2, 3].flatMap((s) => [-1, 0, 1].flatMap((a) => [-1, 0, 1].flatMap((b) => [-1, 0, 1].filter((c) => Math.abs(a) + Math.abs(b) + Math.abs(c) === s).map((c) => [a, b, c])))).flat());
  function raster(liste, zelle = 0.04) {
    RZ = zelle;
    RK.fill(-1); RW.length = 0; RM.length = 0;
    for (const m of liste) {
      const { P, nx, ny, ring } = m;
      for (let j = 0; j < ny - 1; j++) for (let i = 0; i < (ring ? nx : nx - 1); i++) {
        const p = (j * nx + i) * 3, q = (j * nx + ((i + 1) % nx)) * 3, r = p + nx * 3, s = q + nx * 3, u = (i + j) % 2;
        for (let t = 0; t < 2; t++) {
          const A = t && u ? q : p, B = t && !u ? s : r, D = t ? (u ? s : q) : u ? q : s, id = RM.length;
          RM.push([m, A, B, D]);
          // (Umkugel: Mitte und Halbmesser, zum raschen Ausschließen)
          { const x = (P[A] + P[B] + P[D]) / 3, y = (P[A + 1] + P[B + 1] + P[D + 1]) / 3, z = (P[A + 2] + P[B + 2] + P[D + 2]) / 3, c = id * 4;
            RU[c] = x; RU[c + 1] = y; RU[c + 2] = z; RU[c + 3] = Math.sqrt(Math.max((P[A] - x) ** 2 + (P[A + 1] - y) ** 2 + (P[A + 2] - z) ** 2, (P[B] - x) ** 2 + (P[B + 1] - y) ** 2 + (P[B + 2] - z) ** 2, (P[D] - x) ** 2 + (P[D + 1] - y) ** 2 + (P[D + 2] - z) ** 2)); }
          const x0 = Math.floor(Math.min(P[A], P[B], P[D]) / RZ), x1 = Math.floor(Math.max(P[A], P[B], P[D]) / RZ), y0 = Math.floor(Math.min(P[A + 1], P[B + 1], P[D + 1]) / RZ), y1 = Math.floor(Math.max(P[A + 1], P[B + 1], P[D + 1]) / RZ), z0 = Math.floor(Math.min(P[A + 2], P[B + 2], P[D + 2]) / RZ), z1 = Math.floor(Math.max(P[A + 2], P[B + 2], P[D + 2]) / RZ);
          if (!(x1 - x0 < 60 && y1 - y0 < 60 && z1 - z0 < 60)) continue;      // (entartete Masche: nicht eintragen)
          for (let a = x0; a <= x1; a++) for (let b = y0; b <= y1; b++) for (let c = z0; c <= z1; c++) { const h = stelle(a, b, c); RW.push(id, RK[h]); RK[h] = RW.length - 2; }
        }
      }
    }
  }
  // seite: das Netz darunter hat eine Innenseite (Rock des Gewands); gibt true zurück, wenn die Ecke verschoben wurde
  // (dann wird weiter gesucht: such statt soll, damit auch eine tiefer eingedrungene Ecke gefunden wird)
  function genau(P, o, soll, seite) {
    const x = P[o], y = P[o + 1], z = P[o + 2], such = seite ? 0.075 : soll;
    let best = such * such, weit = such, T = null, u = 0, v = 0, w = 0;
    // (nur Zellen, die näher liegen können als die beste Fläche bisher)
    const ca = Math.floor(x / RZ), cb = Math.floor(y / RZ), cc = Math.floor(z / RZ), fa = x - ca * RZ, fb = y - cb * RZ, fc = z - cc * RZ;
    for (let q0 = 0; q0 < 81; q0 += 3) {
      const da = ZELLEN[q0], db = ZELLEN[q0 + 1], dc = ZELLEN[q0 + 2];
      const ga = da > 0 ? RZ - fa : da < 0 ? fa : 0, gb = db > 0 ? RZ - fb : db < 0 ? fb : 0, gc = dc > 0 ? RZ - fc : dc < 0 ? fc : 0;
      if (ga * ga + gb * gb + gc * gc >= weit * weit) continue;
      for (let q = RK[stelle(ca + da, cb + db, cc + dc)]; q >= 0; q = RW[q + 1]) {
        const e = RW[q] * 4, g = RU[e + 3] + weit, dx = x - RU[e], dy = y - RU[e + 1], dz = z - RU[e + 2];
        if (dx * dx + dy * dy + dz * dz >= g * g) continue;
        const t = RM[RW[q]], d = naechster(t[0].P, t[1], t[2], t[3], x, y, z); if (d < best) { best = d; weit = Math.sqrt(d); T = t; u = BY[0]; v = BY[1]; w = BY[2]; } }
    }
    if (!T) return false;
    const [m, A, B, D] = T, Q = m.P, N = m.N, px = Q[A] * u + Q[B] * v + Q[D] * w, py = Q[A + 1] * u + Q[B + 1] * v + Q[D + 1] * w, pz = Q[A + 2] * u + Q[B + 2] * v + Q[D + 2] * w;
    let ex = x - px, ey = y - py, ez = z - pz; const d = Math.sqrt(best);
    const nX = N[A] * u + N[B] * v + N[D] * w, nY = N[A + 1] * u + N[B + 1] * v + N[D + 1] * w, nZ = N[A + 2] * u + N[B + 2] * v + N[D + 2] * w, t = ex * nX + ey * nY + ez * nZ;
    const drin = seite && t < -0.7 * d;
    // (hinter einer Kehle, etwa zwischen den Schenkeln: Die nächste Fläche liegt seitlich, der Weg hinaus führt nach vorn)
    if (seite && !drin && d >= soll && t < -0.1 * d) { P[o] += seite[o] * (d + soll) * 0.7; P[o + 2] += seite[o + 2] * (d + soll) * 0.7; return true; }
    if (!drin && d >= soll) return false;
    if (d < 1e-4) { ex = nX; ey = nY; ez = nZ; } else if (drin) { ex = -ex; ey = -ey; ez = -ez; }
    const f = soll / (Math.sqrt(ex * ex + ey * ey + ez * ez) || 1);
    P[o] = px + ex * f; P[o + 1] = py + ey * f; P[o + 2] = pz + ez * f;
    return true;
  }
  function mitteln({ P, nx, n }, k) {
    const i = k % nx, l = i ? k - 1 : k + 1, r = i < nx - 1 ? k + 1 : k - 1, u = k - nx, v = k + nx < n ? k + nx : u;
    for (let d = 0; d < 3; d++) P[k * 3 + d] = (P[l * 3 + d] + P[r * 3 + d] + P[u * 3 + d] + P[v * 3 + d]) / 4;
  }
  function schichten() {
    folgeKette();
    for (const g of gitter) {
      const Q = g.sicht.P; Q.set(g.P);
      if (!(ueber > 0) || !g.von) continue;
      const e = g.anker.matrixWorld.elements, a = ueber * ueber * (3 - 2 * ueber), F = g.von;
      for (let k = 0; k < g.n * 3; k += 3) for (let d = 0; d < 3; d++) Q[k + d] += (e[d] * F[k] + e[4 + d] * F[k + 1] + e[8 + d] * F[k + 2] + e[12 + d] - Q[k + d]) * a;
    }
    const soll = C.abstand.schicht;
    if (kette && bahnen.length) {
      raster([kette], 0.075);
      for (const { sicht: b, weg } of bahnen) { for (let k = b.nx; k < b.n; k++) for (let q = 0; q < 12 && genau(b.P, k * 3, soll, weg); q++); }
    }
    for (const b of bahnen) normalen(b.sicht);
    if (rockRing) normalen(rockRing.sicht);
    // Die Gürtelwaffen weichen dem Waffenrock aus, bevor sich der Mantel über beide legt
    if (K.waffen) { K.waffen(); for (let c = 0; c < kz; c++) if (KA[c] === K.WAFFE) { const q = K.kapseln[c], o = c * 6; K1[o] = q.a.x; K1[o + 1] = q.a.y; K1[o + 2] = q.a.z; K1[o + 3] = q.b.x; K1[o + 4] = q.b.y; K1[o + 5] = q.b.z; } }
    if (!mantel) return;
    const m = mantel.sicht, { P, n, nx, fest } = m, unten = bahnen.map((b) => b.sicht);
    // (Arme und Schwert: auch die fest liegenden Zeilen an der Schulter weichen, wenn sich ein Arm hebt)
    const glieder = (k) => { let t = 0; for (let c = 0; c < kz; c++) if (KA[c] === K.ARM || KA[c] === K.WAFFE || (ueber > 0 && KA[c] === K.BEIN && k >= fest * nx)) t += stosseKapsel(P, k * 3, c, C.abstand.glied + (KA[c] === K.WAFFE ? 0.004 : 0)); if (k >= fest * nx) t += stosseRumpf(P, k * 3, soll); return t > 1e-4; };
    for (const b of unten) klaere(m, b, soll);
    if (unten.length) raster(unten);
    for (let k = 0; k < n; k++) for (let q = 0; q < 48; q++) {
      const a = glieder(k), b = unten.length && k >= fest * nx && genau(P, k * 3, soll, null);
      if (!a && !b) break;
      // (Falte darunter enger als der doppelte Abstand: Der Mantel spannt sich darüber, statt hineinzufallen)
      if (q % 3 === 2 && q < 24 && k >= fest * nx) mitteln(m, k);
      // (widersprechen sich zwei Abstände, weicht der Mantel als äußerste Schicht nach außen)
if (q > 3 && a && b) { const f = q < 24 ? 0.006 : 0.012; for (let d = 0; d < 3; d++) P[k * 3 + d] += mantel.weg[k * 3 + d] * f; }
    }
    normalen(m);
  }
  function stosseKapsel(P, o, c, abstand) {
    const u = c * 6, ax = K1[u], ay = K1[u + 1], az = K1[u + 2], bx = K1[u + 3] - ax, by = K1[u + 4] - ay, bz = K1[u + 5] - az, px = P[o] - ax, py = P[o + 1] - ay, pz = P[o + 2] - az;
    const s = klemme((px * bx + py * by + pz * bz) / (bx * bx + by * by + bz * bz + 1e-12), 0, 1), ex = px - bx * s, ey = py - by * s, ez = pz - bz * s, r = mische(KR[c * 2], KR[c * 2 + 1], s) + abstand, d = Math.sqrt(ex * ex + ey * ey + ez * ez);
    if (d >= r || d < 1e-9) return 0;
    const i = (r - d) / d; P[o] += ex * i; P[o + 1] += ey * i; P[o + 2] += ez * i;
    return r - d;
  }

  // Gezeichnete Netze: Ecken und Normalen in den Raum ihres Elternnetzes, die Kante um die Stoffdicke nach innen
  function schreibe(g) {
    const z = g.bild, me = z.INV.copy(z.eltern.matrixWorld).invert().elements, pos = z.netz.geometry.attributes.position, nor = z.netz.geometry.attributes.normal, p = pos.array, q = nor.array, { P, N, n } = g.sicht || g;
    for (let k = 0; k < n * 3; k += 3) {
      const x = P[k], y = P[k + 1], w = P[k + 2], a = N[k], b = N[k + 1], c = N[k + 2];
      p[k] = me[0] * x + me[4] * y + me[8] * w + me[12]; p[k + 1] = me[1] * x + me[5] * y + me[9] * w + me[13]; p[k + 2] = me[2] * x + me[6] * y + me[10] * w + me[14];
      q[k] = me[0] * a + me[4] * b + me[8] * c; q[k + 1] = me[1] * a + me[5] * b + me[9] * c; q[k + 2] = me[2] * a + me[6] * b + me[10] * c;
    }
    let o = n * 3;
    for (let j = 0; j < z.naht; j++, o += 3) { const a = j * z.nx * 3; for (let d = 0; d < 3; d++) { p[o + d] = p[a + d]; q[o + d] = q[a + d]; } }
    for (const r of z.rand) { const a = r * 3; for (let d = 0; d < 3; d++) { p[o + d] = p[a + d] - q[a + d] * C.kante; q[o + d] = q[a + d]; } o += 3; }
    pos.needsUpdate = true; nor.needsUpdate = true;
  }
  function zeichne() { for (const g of gitter) schreibe(g); if (kette) schreibe(kette); }

  // ---------- Nutzung ----------
  let an = false;
  function setzeAn(ja) {
    if (ja === an) return;
    an = ja;
    for (const t of getauscht) { t.netz.geometry.setIndex(ja ? t.neu : t.alt); t.netz.userData.gewebeAn = ja; }
    for (const z of netze) z.netz.visible = ja;
  }
  function entsorge() {
    setzeAn(false);
    for (const z of netze) { z.eltern.remove(z.netz); z.netz.geometry.dispose(); vergissMaterial(z.netz.material); z.netz.material.dispose(); }
    netze.length = 0;
  }
  // Abstand eines Weltpunkts zum äußersten Stoff am Rock (nächste Ecke der Bahnen bzw. des Rings, Ebene durch sie): für die
  // Gürtelwaffen. Richtung nach außen in aus; Infinity, wenn nichts in der Nähe ist
  const aussen = () => (bahnen.length ? bahnen : rockRing ? [rockRing] : []);
  function rockAbstand(x, y, z, aus) {
    let best = 0.0081, wert = Infinity;
    for (const q of aussen()) {
      const g = q.sicht, P = g.P;
      for (let k = 0; k < g.n * 3; k += 3) {
        const dx = x - P[k], dy = y - P[k + 1], dz = z - P[k + 2], d = dx * dx + dy * dy + dz * dz;
        if (d < best) { best = d; wert = dx * g.N[k] + dy * g.N[k + 1] + dz * g.N[k + 2]; aus.set(g.N[k], g.N[k + 1], g.N[k + 2]); }
      }
    }
    return wert;
  }
  // Für Tests: größte Tiefe freier Punkte in Beinen und Rumpf (ohne die gehaltenen Abstände)
  function pruefe(arten = null) {
    let tief = 0;
    leseKapseln(); brust.updateWorldMatrix(true, false); BJ.set(brust.matrixWorld.elements); BI.copy(brust.matrixWorld).invert();
    const Q = [0, 0, 0];
    for (const g of gitter) {
      if (arten && !arten.includes(g.art) && !(g.art === 'ring' && arten.includes('saum'))) continue;
      for (let k = g.fest * g.nx; k < g.n; k++) {
        for (let d = 0; d < 3; d++) Q[d] = g.sicht.P[k * 3 + d];
        for (let c = 0; c < kz; c++) if (KA[c] === K.BEIN) tief = Math.max(tief, stosseKapsel(Q, 0, c, 0));
        if (g.art === 'mantel') tief = Math.max(tief, stosseRumpf(Q, 0, 0));
      }
    }
    return tief;
  }
  return { gitter, kette, zustand, beginne, schritt, setzeAn, get an() { return an; }, entsorge, pruefe, rockAbstand, get punkte() { return gitter.reduce((s, g) => s + g.n, 0) + (kette ? kette.n : 0); } };
}
