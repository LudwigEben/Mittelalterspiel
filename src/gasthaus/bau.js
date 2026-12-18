// Bau des Gasthauses (Nebenzweig gasthaus): Außenbau, Innenraum, Einrichtung, Kollision. Alles sind prozedurale
// Formen mit den Oberflächen des Dorfs (Feldtextur aus Etappe E5, src/dorf/flaechen.js): Bruchstein, Balken, Bohlen,
// Kalkputz, Schindeln, Lehmboden, Heu, Tür. Daten: src/daten/gasthaus.js (Nebenzweig: gasthaus/modul/daten/).
//
// Netze (je ein Zeichenaufruf): außen (mit Wetter: Schnee, Nässe; wirft Schatten), innen (Mauern von innen, Decke,
// Dach von unten, Möbel; Licht nur zum Teil, siehe licht.js), fein (Geschirr, Binsen, Vorräte; je Grafikstufe
// abschaltbar), Tür (außen und innen je ein Netz), Scheiben aus Horn (innen leuchtend bei Tag), Schein (bei Nacht),
// Glas (Waldglasbecher), Flammen und Glut. Innenseiten liegen als eigene dünne Haut vor den Mauern: So bekommt das
// Innere das Licht des Innenraums und das Äußere das Licht des Wetters.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { belege, vierecke } from '../dorf/flaechen.js';
import * as F from './formen.js';
import { hyp } from './mathe.js';

const P = Math.PI;
export const FARBE = {
  eisen: 0x3a3836, asche: 0x3b3632, irden: 0x9c6a4c, irdenGrau: 0x77706a, faststein: 0x84725c, holzHell: 0xa8865c,
  leinen: 0xd2c9b4, decke: 0x6e5a48, decke2: 0x56604e, brot: 0x9a6a36, kaese: 0xd9c27a, schinken: 0x6e3a26,
  wurst: 0x5a2e22, pergament: 0xc6ad78, sand: 0xb9ae98, laub: 0x5f8a3a, schwarz: 0x14110d, wasser: 0x1d2b33,
  binse: 0x9a8f52, binse2: 0x7f7a40, glut: 0xd2561c, ziegelrot: 0x8a4a36,
};
const glatt = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

// o: { D (Daten), C (Konfiguration), physik, gelaende, mitte (Dorfmitte { x, z }), material: { aussen, innen, scheibe,
//      glas, schein, flamme, glut } }
export function baueGasthaus({ D, C, physik, gelaende, mitte, material }) {
  const B = D.b, T = D.t, Bh = B / 2, Th = T / 2, W = D.eg.wand, EGH = D.eg.hoehe, OG = D.og, OGW = OG.wand;
  const YT = EGH + OG.hoehe;                             // Oberkante Rähm (Traufe innen)
  const DA = D.dach, HUB = Th * DA.steil, FIRST = YT + HUB, AL = Math.atan(DA.steil);
  const DECKE = EGH - D.eg.dielen, BALKEN_U = DECKE - D.eg.balken;   // Unterseite der Dielen, Unterkante der Balken
  const H = D.herd, TR = D.treppe, RL = D.rauchloch;

  // --- Rahmen: Lage in der Welt; Boden des Erdgeschosses knapp über dem höchsten Geländepunkt der Grundfläche ---
  const dreh = D.lage.dreh || 0, wx = mitte.x + D.lage.x, wz = mitte.z + D.lage.z, cos = Math.cos(dreh), sin = Math.sin(dreh);
  const welt = (lx, lz) => ({ x: wx + lx * cos + lz * sin, z: wz - lx * sin + lz * cos });
  const lokal = (x, z) => { const dx = x - wx, dz = z - wz; return { x: dx * cos - dz * sin, z: dx * sin + dz * cos }; };
  let hMin = Infinity, hMax = -Infinity;
  for (let lx = -Bh; lx <= Bh + 0.01; lx += 0.5) for (let lz = -Th; lz <= Th + 0.01; lz += 0.5) {
    const p = welt(lx, lz), h = gelaende.hoehe(p.x, p.z);
    hMin = Math.min(hMin, h); hMax = Math.max(hMax, h);
  }
  const y0 = hMax + 0.12, FUND = hMin - y0 - 0.45;       // Boden (Welt) und Fuß des Mauerwerks (Gebäudekoordinaten)
  const uv = [((wx * 0.37) % 1 + 1) % 1, ((wz * 0.23) % 1 + 1) % 1];

  const aussen = [], innen = [], fein = [], scheiben = [], schein = [], glas = [], flammen = [], glut = [];
  const INNEN = new Set([innen, fein]);
  let zaehler = 0;
  const ton = () => { const r = Math.sin(++zaehler * 12.9898) * 43758.5453; return 0.9 + 0.2 * (r - Math.floor(r)); };

  // Ruß: Balken, Decke und Wände über dem Herd werden dunkel; unter dem Dach sammelt sich der Rauch
  function russe(geo) {
    const p = geo.attributes.position, c = geo.attributes.color;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
      let s;
      if (y < EGH - 0.02) {
        const d2 = (x - H.x) ** 2 + (z - H.z) ** 2;
        s = 0.12 + 0.62 * glatt(1.2, DECKE, y) + 0.45 * Math.exp(-d2 / 6) * glatt(0.6, DECKE, y);
      } else s = 0.12 + 0.6 * glatt(EGH + 0.9, FIRST - 1.5, y) + 0.25 * Math.exp(-((x - H.x) ** 2 + (z - H.z) ** 2) / 3) * glatt(EGH, EGH + 1.5, y);
      const f = 1 - Math.min(0.9, s * C.russ);
      c.setXYZ(i, c.getX(i) * f, c.getY(i) * f, c.getZ(i) * f);
    }
  }
  // Form in eine Liste aufnehmen (Gebäudekoordinaten); farbe: Lage der Feldtextur oder Farbwert
  function teil(liste, geo, farbe, t = ton(), o = {}) {
    const drin = INNEN.has(liste);
    belege(geo, farbe, t, { versatz: uv, geschuetzt: drin, ...o });
    if (drin && !o.ohneRuss) russe(geo);
    liste.push(geo);
    return geo;
  }
  // Schlichte Form ohne Feldtextur für die Sondernetze (Scheiben, Schein, Glas, Flammen): nur Lage und Normale,
  // wahlweise Eckfarben
  function schlicht(liste, geo, farbe = null) {
    for (const k of Object.keys(geo.attributes)) if (k !== 'position' && k !== 'normal') geo.deleteAttribute(k);
    if (farbe !== null) {
      const c = new THREE.Color(farbe), a = new Float32Array(geo.attributes.position.count * 3);
      for (let i = 0; i < a.length; i += 3) { a[i] = c.r; a[i + 1] = c.g; a[i + 2] = c.b; }
      geo.setAttribute('color', new THREE.BufferAttribute(a, 3));
    }
    liste.push(geo);
    return geo;
  }
  // Kollisionskörper in Gebäudekoordinaten
  const koerperListe = [];
  function koerper(lx, lz, hx, hz, ya, yb, decke = false, d = 0) {
    const w = welt(lx, lz);
    const k = physik.quader({ x: w.x, z: w.z, y0: y0 + ya, y1: y0 + yb, hx, hz, dreh: dreh + d, cannonKoerper: false, decke });
    koerperListe.push(k);
    return k;
  }
  function rund(lx, lz, r, yb) { const w = welt(lx, lz); return physik.zylinder({ x: w.x, z: w.z, r, y0: y0 + FUND, y1: y0 + yb }); }
  // Stab zwischen zwei Punkten (Beine, Streben, Sparren): Querschnitt a × b
  const hilfQ = new THREE.Quaternion(), hilfV = new THREE.Vector3(), oben = new THREE.Vector3(0, 1, 0);
  function stab(x0, y0_, z0, x1, y1, z1, a, b = a) {
    hilfV.set(x1 - x0, y1 - y0_, z1 - z0);
    const l = hilfV.length();
    hilfQ.setFromUnitVectors(oben, hilfV.normalize());
    const g = new THREE.BoxGeometry(a, l, b);
    g.applyQuaternion(hilfQ);
    return g.translate((x0 + x1) / 2, (y0_ + y1) / 2, (z0 + z1) / 2);
  }
  const drehe = (geo, d, x, y, z) => { if (d) geo.rotateY(d); return geo.translate(x, y, z); };

  // --- Wände: Seiten, Wandkoordinaten (u entlang der Wand, d = Tiefe ab Außenfläche) ---
  // Rechtshändige Grundlage je Seite für die Läden: [entlang der Wand, nach außen]
  const BASIS = { vorn: [[1, 0, 0], [0, 0, 1]], hinten: [[-1, 0, 0], [0, 0, -1]], links: [[0, 0, 1], [-1, 0, 0]], rechts: [[0, 0, -1], [1, 0, 0]] };
  const hilfM = new THREE.Matrix4();
  const AUS = { vorn: [0, 1], hinten: [0, -1], links: [-1, 0], rechts: [1, 0] };
  const quer = (s) => s === 'vorn' || s === 'hinten';
  const vorz = (s) => (s === 'vorn' || s === 'rechts' ? 1 : -1);
  function wandBox(seite, u0, u1, ya, yb, d0, d1, seg = 0) {
    const s = vorz(seite), c = s * ((quer(seite) ? Th : Bh) - (d0 + d1) / 2), dicke = d1 - d0;
    const nu = seg ? Math.max(1, Math.round((u1 - u0) / seg)) : 1, ny = seg ? Math.max(1, Math.round((yb - ya) / seg)) : 1;
    return quer(seite) ? F.box(u1 - u0, yb - ya, dicke, (u0 + u1) / 2, (ya + yb) / 2, c, 0, [nu, ny, 1])
      : F.box(dicke, yb - ya, u1 - u0, c, (ya + yb) / 2, (u0 + u1) / 2, 0, [1, ny, nu]);
  }
  const wandPunkt = (seite, u, d) => (quer(seite) ? { x: u, z: vorz(seite) * (Th - d) } : { x: vorz(seite) * (Bh - d), z: u });
  // Rechtecke einer Wandfläche ohne die Öffnungen [{ von, bis, unten, oben }]
  function flaechen(u0, u1, ya, yb, oeffnungen) {
    const aus = [], o = [...oeffnungen].sort((p, q) => p.von - q.von);
    let a = u0;
    for (const f of o) {
      if (f.von > a) aus.push([a, f.von, ya, yb]);
      if (f.unten > ya) aus.push([f.von, f.bis, ya, f.unten]);
      if (f.oben < yb) aus.push([f.von, f.bis, f.oben, yb]);
      a = f.bis;
    }
    if (a < u1) aus.push([a, u1, ya, yb]);
    return aus;
  }
  // Kollision einer Wand mit Lücke für die Tür
  function wandKoerper(seite, u0, u1, ya, yb, d0, d1, oeffnungen) {
    const s = vorz(seite), c = s * ((quer(seite) ? Th : Bh) - (d0 + d1) / 2), hd = (d1 - d0) / 2;
    const tueren = oeffnungen.filter((f) => f.tuer).sort((p, q) => p.von - q.von);
    let a = u0;
    const stueck = (p, q, y1, y2, decke = false) => (quer(seite) ? koerper((p + q) / 2, c, (q - p) / 2, hd, y1, y2, decke) : koerper(c, (p + q) / 2, hd, (q - p) / 2, y1, y2, decke));
    // (Tür: an der Angelseite um „eng“ schmaler, dort steht das geöffnete Blatt; so passt das Pferd nicht hindurch)
    for (const f of tueren) { const v = f.von + (f.eng || 0); stueck(a, v, ya, yb); stueck(v, f.bis, f.oben, yb, true); a = f.bis; }
    stueck(a, u1, ya, yb);
  }

  // Öffnungen je Seite und Geschoss
  const oeff = { 0: { vorn: [], hinten: [], links: [], rechts: [] }, 1: { vorn: [], hinten: [], links: [], rechts: [] } };
  const FE = { 0: { unten: 1.0, oben: 1.75, breite: 0.6 }, 1: { unten: EGH + 1.0, oben: EGH + 1.72, breite: 0.6 } };
  for (const f of D.fenster) { const m = FE[f.stock]; oeff[f.stock][f.seite].push({ von: f.pos - m.breite / 2, bis: f.pos + m.breite / 2, unten: m.unten, oben: m.oben, fenster: f }); }
  const TU = D.tuer;
  oeff[0].vorn.push({ von: TU.x - TU.breite / 2, bis: TU.x + TU.breite / 2, unten: 0, oben: TU.hoehe, tuer: true, eng: Math.max(0, TU.breite - ((C.tuer && C.tuer.durchgang) || TU.breite)) });
  const spanne = (s, stock) => (quer(s) ? [-Bh, Bh] : stock ? [-Th + OGW, Th - OGW] : [-Th + W, Th - W]);

  // --- Erdgeschoss: Bruchstein (außen bis zum Fundament), innen Kalkputz als eigene Haut ---
  const HAUT = 0.06;
  for (const s of Object.keys(AUS)) {
    const [u0, u1] = spanne(s, 0), o = oeff[0][s];
    // (unter der Türöffnung bleibt die Schwelle aus Stein)
    const oAussen = o.map((f) => (f.tuer ? { ...f, unten: 0 } : f));
    for (const [a, b, ya, yb] of flaechen(u0, u1, FUND, EGH, oAussen)) teil(aussen, wandBox(s, a, b, ya, yb, 0, W - HAUT), 'stein', 1.2, { aus: AUS[s], toenung: 0xeee0ca });
    const [i0, i1] = quer(s) ? [-Bh + W, Bh - W] : [u0, u1];
    for (const [a, b, ya, yb] of flaechen(i0, i1, 0, DECKE, o)) teil(innen, wandBox(s, a, b, ya, yb, W - HAUT, W, 0.7), 'kalk', 0.82, { toenung: 0xe8d6b8 });
    wandKoerper(s, u0, u1, FUND, EGH, 0, W, o);
  }
  // Eckquader aus Haustein, wechselnd lang und kurz
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) for (let k = 0; k < 9; k++) {
    const ya = -0.05 + k * 0.31, lang = k % 2 === 0, hy = 0.29;
    const lx = lang ? 0.62 : 0.34, lz = lang ? 0.34 : 0.62;
    teil(aussen, F.box(lx, hy, lz, sx * (Bh - lx / 2 + 0.012), ya + hy / 2, sz * (Th - lz / 2 + 0.012)), 'kalk', 0.86 + 0.08 * ton(), { toenung: 0xd8c8a6 });
  }
  // Gewände der Fenster im Erdgeschoss: Sohlbank, Sturz und Pfosten aus Haustein
  for (const s of Object.keys(AUS)) for (const f of oeff[0][s]) {
    if (f.tuer) continue;
    const w = f.bis - f.von;
    teil(aussen, wandBox(s, f.von - 0.12, f.bis + 0.12, f.oben, f.oben + 0.24, -0.015, 0.24), 'kalk', 0.84, { aus: AUS[s], toenung: 0xd8c8a6 });
    teil(aussen, wandBox(s, f.von - 0.08, f.bis + 0.08, f.unten - 0.1, f.unten, -0.05, 0.26), 'kalk', 0.8, { aus: AUS[s], toenung: 0xd8c8a6 });
    for (const u of [f.von - 0.065, f.bis + 0.065]) teil(aussen, wandBox(s, u - 0.065, u + 0.065, f.unten, f.oben, -0.012, 0.2), 'kalk', 0.86, { aus: AUS[s], toenung: 0xd8c8a6 });
    fensterInnen(s, f, w, 0.3, 0);
  }
  // Türgewände: Pfosten und Sturz aus Haustein, Schwelle; innen ein hölzerner Rahmen
  {
    const s = 'vorn', a = TU.x - TU.breite / 2, b = TU.x + TU.breite / 2;
    for (const u of [a - 0.09, b + 0.09]) teil(aussen, wandBox(s, u - 0.09, u + 0.09, 0, TU.hoehe, -0.014, 0.22), 'kalk', 0.85, { aus: AUS[s], toenung: 0xd8c8a6 });
    teil(aussen, wandBox(s, a - 0.28, b + 0.28, TU.hoehe, TU.hoehe + 0.3, -0.016, 0.24), 'kalk', 0.82, { aus: AUS[s], toenung: 0xd8c8a6 });
    teil(aussen, wandBox(s, a, b, -0.04, 0.012, 0, W), 'kalk', 0.72, { toenung: 0xd8c8a6 });
    // Stufe vor der Tür bis zum Gelände
    const stufe = Th + 0.22;
    teil(aussen, F.box(TU.breite + 0.6, -FUND - 0.02, 0.44, TU.x, (FUND - 0.02) / 2, stufe), 'stein', 0.9, { meter: 1.6 });
    koerper(TU.x, stufe, (TU.breite + 0.6) / 2, 0.22, FUND, -0.02);
    for (const u of [a - 0.05, b + 0.05]) teil(innen, wandBox(s, u - 0.05, u + 0.05, 0, TU.hoehe + 0.05, W - 0.02, W + 0.03), 'balken', 0.8);
    teil(innen, wandBox(s, a - 0.1, b + 0.1, TU.hoehe, TU.hoehe + 0.16, W - 0.02, W + 0.04), 'balken', 0.7, { quer: true });
  }

  // Fenster: Rahmen und Scheibe aus Horn bzw. Pergament (außen matt, innen bei Tag leuchtend), Laden außen
  function fensterInnen(s, f, w, tiefe, stock) {
    const ya = f.unten, yb = f.oben, mitte = (f.von + f.bis) / 2;
    // Rahmen in der Laibung
    for (const [a, b, c, d] of [[f.von, f.bis, ya, ya + 0.05], [f.von, f.bis, yb - 0.05, yb], [f.von, f.von + 0.05, ya, yb], [f.bis - 0.05, f.bis, ya, yb]]) {
      teil(aussen, wandBox(s, a, b, c, d, tiefe - 0.025, tiefe + 0.025), 'balken', 0.85, { geschuetzt: true });
    }
    teil(aussen, wandBox(s, mitte - 0.02, mitte + 0.02, ya, yb, tiefe - 0.018, tiefe + 0.018), 'balken', 0.8, { geschuetzt: true });
    teil(aussen, wandBox(s, f.von, f.bis, ya, yb, tiefe - 0.004, tiefe), FARBE.pergament, 0.95, { geschuetzt: true });
    // Innenseite der Scheibe: bei offenem Laden ein eigenes Netz ohne Beleuchtung (Helligkeit nach dem Tageslicht),
    // bei geschlossenem Laden dunkel im Innenraum (halb offen: die Hälfte des Lichts)
    const laden = f.fenster ? f.fenster.laden : 'zu';
    const p0 = wandPunkt(s, f.von + 0.05, tiefe + 0.006), p1 = wandPunkt(s, f.bis - 0.05, tiefe + 0.006), n = AUS[s];
    const scheibe = vierecke([{ ecken: [[p0.x, ya + 0.05, p0.z], [p1.x, ya + 0.05, p1.z], [p1.x, yb - 0.05, p1.z], [p0.x, yb - 0.05, p0.z]], aus: [-n[0], 0, -n[1]] }]);
    if (laden === 'zu') teil(innen, scheibe, FARBE.pergament, 0.35, { ohneRuss: true });
    else schlicht(scheiben, scheibe, laden === 'halb' ? 0x8a8a8a : 0xffffff);
    // Schein bei Nacht: Scheibe von außen (offener Laden) bzw. Ritzen (geschlossener Laden)
    const q0 = wandPunkt(s, f.von + 0.05, tiefe - 0.012), q1 = wandPunkt(s, f.bis - 0.05, tiefe - 0.012);
    if (laden !== 'zu') leuchte([[q0.x, ya + 0.05, q0.z], [q1.x, ya + 0.05, q1.z], [q1.x, yb - 0.05, q1.z], [q0.x, yb - 0.05, q0.z]], [0.55, 0.55, 0.38, 0.38], [n[0], 0, n[1]]);
    else {
      const r0 = wandPunkt(s, f.von + 0.02, -0.052), r1 = wandPunkt(s, f.bis - 0.02, -0.052);
      leuchte([[r0.x, ya + 0.005, r0.z], [r1.x, ya + 0.005, r1.z], [r1.x, ya + 0.03, r1.z], [r0.x, ya + 0.03, r0.z]], [0.7, 0.7, 0.7, 0.7], [n[0], 0, n[1]]);
    }
    laden_(s, f, w, stock);
  }
  // Leuchtfläche für den nächtlichen Schein (Ecken in Gebäudekoordinaten, Helligkeit je Ecke)
  function leuchte(ecken, hell, aus) {
    const geo = vierecke([{ ecken, aus }]), c = new Float32Array(ecken.length * 3);
    hell.forEach((h, i) => { c[i * 3] = h; c[i * 3 + 1] = h * 0.6; c[i * 3 + 2] = h * 0.24; });
    geo.setAttribute('color', new THREE.BufferAttribute(c, 3));
    schein.push(geo);
  }
  // Fensterladen: Bretter mit zwei Querleisten und Bändern, Angel an der linken Kante (von außen gesehen)
  function laden_(s, f, w, stock) {
    const lw = w + 0.06, lh = f.oben - f.unten + 0.06, [eu, en] = BASIS[s];
    const winkel = { offen: -3.0, halb: -1.25, zu: 0 }[f.fenster ? f.fenster.laden : 'zu'];
    const teile = [belege(F.box(lw, lh, 0.035, lw / 2, 0, 0.0175), 'bohlen', 0.95, { meter: 1.3, versatz: uv }),
      ...[-0.27, 0.27].map((y) => belege(F.box(lw - 0.06, 0.07, 0.03, lw / 2, y * lh / 0.76, 0.05), 'balken', 0.72, { quer: true, versatz: uv })),
      ...[-0.27, 0.27].map((y) => belege(F.box(lw * 0.7, 0.03, 0.01, lw * 0.35, y * lh / 0.76, 0.068), FARBE.eisen, 1))];
    const geo = mergeGeometries(teile);
    for (const t of teile) t.dispose();
    geo.rotateY(winkel);
    // Angel: linke Kante der Öffnung (von außen gesehen), knapp vor der Wand
    const a = vorz(s) * (quer(s) ? 1 : -1) > 0 ? f.von : f.bis;
    const p = wandPunkt(s, a - (quer(s) ? (s === 'vorn' ? 0.03 : -0.03) : (s === 'links' ? 0.03 : -0.03)), -0.01);
    hilfM.makeBasis(new THREE.Vector3(...eu), new THREE.Vector3(0, 1, 0), new THREE.Vector3(...en)).setPosition(p.x, (f.unten + f.oben) / 2, p.z);
    geo.applyMatrix4(hilfM);
    aussen.push(geo);
  }

  // --- Decke des Erdgeschosses: Balken (quer zur Tiefe), Wechsel an Luke und Rauchloch, Dielen ---
  // (Mega-Auftrag 4.1: Die Luke beginnt über der zweiten Stufe, damit der Kopf am Wechsel vorbeikommt)
  const LUKE = { x0: -Bh + OGW, x1: TR.x1, z0: TR.z - (TR.stufen - 1) * TR.auftritt, z1: TR.z - TR.auftritt };
  const loecher = [LUKE, RL];
  const imLoch = (x, z0, z1) => loecher.find((l) => x > l.x0 - 0.1 && x < l.x1 + 0.1 && z1 > l.z0 && z0 < l.z1);
  for (let x = -Bh + W + 0.25; x < Bh - W - 0.1; x += 0.95) {
    const l = imLoch(x, -Th, Th);
    const stuecke = l ? [[-Th + W - 0.2, l.z0 - 0.08], [l.z1 + 0.08, Th - W + 0.2]] : [[-Th + W - 0.2, Th - W + 0.2]];
    for (const [z0, z1] of stuecke) if (z1 - z0 > 0.1) teil(innen, F.box(0.2, D.eg.balken, z1 - z0, x, BALKEN_U + D.eg.balken / 2, (z0 + z1) / 2, 0, [1, 1, Math.ceil((z1 - z0) / 0.8)]), 'balken', 0.62);
  }
  for (const l of loecher) for (const z of [l.z0 - 0.08, l.z1 + 0.08]) teil(innen, F.box(Math.min(l.x1, Bh - W) - Math.max(l.x0, -Bh + W) + 0.5, D.eg.balken * 0.9, 0.16, (Math.min(l.x1, Bh - W) + Math.max(l.x0, -Bh + W)) / 2, BALKEN_U + D.eg.balken * 0.45, z), 'balken', 0.58, { quer: true });
  // Dielen: Rechtecke um Luke und Rauchloch; unten (Erdgeschoss) rußig, oben (Obergeschoss) der Boden
  function ohneLoecher(x0, x1, z0, z1) {
    const xs = [x0, x1];
    for (const l of loecher) for (const x of [l.x0, l.x1]) if (x > x0 && x < x1) xs.push(x);
    xs.sort((a, b) => a - b);
    const aus = [];
    for (let i = 0; i < xs.length - 1; i++) {
      const a = xs[i], b = xs[i + 1], m = (a + b) / 2;
      const ls = loecher.filter((l) => m > l.x0 && m < l.x1).sort((p, q) => p.z0 - q.z0);
      let z = z0;
      for (const l of ls) { if (l.z0 > z) aus.push([a, b, z, l.z0]); z = Math.max(z, l.z1); }
      if (z < z1) aus.push([a, b, z, z1]);
    }
    return aus;
  }
  for (const [a, b, c, d] of ohneLoecher(-Bh + OGW, Bh - OGW, -Th + OGW, Th - OGW)) {
    teil(innen, F.box(b - a, D.eg.dielen, d - c, (a + b) / 2, EGH - D.eg.dielen / 2, (c + d) / 2, 0, [Math.max(1, Math.round((b - a) / 0.8)), 1, Math.max(1, Math.round((d - c) / 0.8))]), 'bohlen', 0.9, { quer: true, meter: 1.7 });
    koerper((a + b) / 2, (c + d) / 2, (b - a) / 2, (d - c) / 2, DECKE, EGH, true);
  }
  // Brüstung um das Rauchloch und Geländer an der Luke (Obergeschoss)
  {
    const y = EGH, r = RL;
    for (const [x0, z0, x1, z1] of [[r.x0, r.z0, r.x1, r.z0], [r.x0, r.z1, r.x1, r.z1], [r.x0, r.z0, r.x0, r.z1], [r.x1, r.z0, r.x1, r.z1]]) {
      const l = hyp(x1 - x0, z1 - z0), lx = Math.abs(x1 - x0) > 0.01;
      teil(innen, lx ? F.box(l + 0.08, 0.62, 0.04, (x0 + x1) / 2, y + 0.31, z0) : F.box(0.04, 0.62, l + 0.08, x0, y + 0.31, (z0 + z1) / 2), 'bohlen', 0.75, lx ? { quer: true } : {});
      koerper((x0 + x1) / 2, (z0 + z1) / 2, lx ? l / 2 + 0.04 : 0.04, lx ? 0.04 : l / 2 + 0.04, y, y + 0.66);
    }
    for (const x of [r.x0, r.x1]) for (const z of [r.z0, r.z1]) teil(innen, F.box(0.09, 0.72, 0.09, x, y + 0.36, z), 'balken', 0.7);
    const l = LUKE;
    teil(innen, F.box(0.06, 0.06, l.z1 - l.z0, l.x1 + 0.03, y + 0.92, (l.z0 + l.z1) / 2), 'balken', 0.85);
    teil(innen, F.box(l.x1 - l.x0, 0.06, 0.06, (l.x0 + l.x1) / 2, y + 0.92, l.z1 + 0.03), 'balken', 0.85, { quer: true });
    for (let z = l.z0 + 0.4; z <= l.z1 + 0.05; z += (l.z1 - l.z0 - 0.4) / 3) teil(innen, F.box(0.06, 0.92, 0.06, l.x1 + 0.03, y + 0.46, z), 'balken', 0.8);
    teil(innen, F.box(0.06, 0.92, 0.06, l.x0 + 0.06, y + 0.46, l.z1 + 0.03), 'balken', 0.8);
    koerper(l.x1 + 0.03, (l.z0 + l.z1) / 2 + 0.2, 0.04, (l.z1 - l.z0) / 2 - 0.2, y, y + 0.95);
    koerper((l.x0 + l.x1) / 2, l.z1 + 0.03, (l.x1 - l.x0) / 2, 0.04, y, y + 0.95);
  }

  // --- Treppe: Wangen und Trittstufen (offen), steil; Kollision als volle Stufen ---
  {
    const n = TR.stufen, steig = EGH / n, a = TR.auftritt, xm = (TR.x0 + TR.x1) / 2, br = TR.x1 - TR.x0;
    for (let i = 0; i < n - 1; i++) {
      const z = TR.z - (i + 0.5) * a, h = (i + 1) * steig;
      teil(innen, F.box(br - 0.08, 0.045, a + 0.03, xm, h - 0.0225, z), 'bohlen', 0.85 + 0.1 * ton(), { quer: true, meter: 1.2 });
      koerper(xm, z, br / 2, a / 2, -0.3, h);
    }
    for (const x of [TR.x0 + 0.04, TR.x1 - 0.04]) teil(innen, stab(x, -0.05, TR.z + 0.05, x, EGH, TR.z - (n - 1) * a, 0.05, 0.24), 'balken', 0.78);
  }

  // --- Obergeschoss: Ständerfachwerk (Schwelle, Ständer, Riegel, Streben, Rähm) mit Lehmgefachen, gekalkt ---
  const HO = OG.holz, MITTE = OGW / 2;
  function fachwerk(s) {
    const [u0, u1] = spanne(s, 1), o = oeff[1][s], aus = AUS[s], schritt = quer(s) ? OG.pfostenVorn : OG.pfostenGiebel;
    const ya = EGH + HO, yb = YT - HO;
    // Gefache: Putzfläche mit Öffnungen, außen und innen je halb so dick
    for (const [a, b, c, d] of flaechen(u0, u1, ya, yb, o)) {
      teil(aussen, wandBox(s, a, b, c, d, 0.02, MITTE), 'kalk', 0.9, { aus, toenung: 0xf6e8cf });
      teil(innen, wandBox(s, a, b, c, d, MITTE, OGW - 0.02, 0.8), 'kalk', 0.8, { toenung: 0xe8d6b8 });
    }
    // Holz: je Teil außen und innen eine Hälfte
    const holz = (a, b, c, d, t = 0.8 + 0.12 * ton(), o2 = {}) => {
      teil(aussen, wandBox(s, a, b, c, d, 0, MITTE), 'balken', t, { aus, ...o2 });
      teil(innen, wandBox(s, a, b, c, d, MITTE, OGW, 0.7), 'balken', t * 0.9, o2);
    };
    holz(u0, u1, EGH, EGH + HO, 0.78, { quer: true });                    // Schwelle
    holz(u0, u1, yb, YT, 0.8, { quer: true });                            // Rähm
    const pfosten = [], n = Math.max(1, Math.round((u1 - u0) / schritt));
    for (let i = 0; i <= n; i++) pfosten.push(u0 + HO / 2 + (i * (u1 - u0 - HO)) / n);
    for (const u of pfosten) holz(u - HO / 2, u + HO / 2, ya, yb);
    // Riegel in Brüstungs- und Sturzhöhe
    for (const y of [EGH + 1.0, EGH + 1.72]) holz(u0, u1, y - 0.07, y + 0.07, 0.84, { quer: true });
    // Fensterstiele: verengen die Öffnung zwischen zwei Ständern
    for (const f of o) for (const u of [f.von - 0.05, f.bis + 0.05]) if (!pfosten.some((p) => Math.abs(p - u) < 0.16)) holz(u - 0.05, u + 0.05, EGH + 1.0, EGH + 1.72);
    // Streben in den Eckfeldern (gerade, von der Schwelle zum Ständer)
    for (const [ua, ub] of [[pfosten[0], pfosten[1]], [pfosten[pfosten.length - 1], pfosten[pfosten.length - 2]]]) {
      const p0 = wandPunkt(s, ub, MITTE / 2), p1 = wandPunkt(s, ua, MITTE / 2), q0 = wandPunkt(s, ub, OGW - MITTE / 2), q1 = wandPunkt(s, ua, OGW - MITTE / 2);
      const [qa, qb] = quer(s) ? [0.16, 0.1] : [0.1, 0.16];
      teil(aussen, stab(p0.x, ya, p0.z, p1.x, yb - 0.25, p1.z, qa, qb), 'balken', 0.78, { aus });
      teil(innen, stab(q0.x, ya, q0.z, q1.x, yb - 0.25, q1.z, qa, qb), 'balken', 0.7);
    }
    for (const f of o) fensterInnen(s, f, f.bis - f.von, OGW * 0.5, 1);
    wandKoerper(s, u0, u1, EGH, YT, 0, OGW, []);
  }
  for (const s of Object.keys(AUS)) fachwerk(s);

  // --- Giebel: Dreieck mit Fachwerk bis unter die Rauchöffnung (oben offen: dort zieht der Rauch ab) ---
  const RH = DA.rauchloch, YR = FIRST - RH;
  const breiteBei = (y) => Math.max(0, (FIRST - y) / DA.steil);       // halbe Breite des Giebels in Höhe y
  for (const s of ['links', 'rechts']) {
    const sx = vorz(s), aus = AUS[s];
    for (const [d0, d1, liste, t] of [[0.02, MITTE, aussen, 0.9], [MITTE, OGW - 0.02, innen, 0.8]]) {
      const x = sx * (Bh - (liste === aussen ? d0 : d1)), wr = breiteBei(YR);
      const geo = vierecke([{ ecken: [[x, YT, -Th], [x, YT, Th], [x, YR, wr], [x, YR, -wr]], aus: liste === aussen ? [sx, 0, 0] : [-sx, 0, 0] }]);
      teil(liste, geo, 'kalk', t, liste === aussen ? { aus, toenung: 0xf6e8cf } : { toenung: 0xe8d6b8 });
      // (außen zusätzlich die Rückseite: einseitige Flächen werfen sonst keinen Schatten, die Sonne fiele ins Dach)
      if (liste === aussen) { const xr = sx * (Bh - d1); teil(aussen, vierecke([{ ecken: [[xr, YT, -Th], [xr, YT, Th], [xr, YR, wr], [xr, YR, -wr]], aus: [-sx, 0, 0] }]), 'kalk', 0.5, { geschuetzt: true }); }
    }
    const holz = (geoA, geoI, t = 0.8) => { teil(aussen, geoA, 'balken', t, { aus }); teil(innen, geoI, 'balken', t * 0.9); };
    const xa = sx * (Bh - MITTE / 2), xi = sx * (Bh - OGW + MITTE / 2);
    const yk = YT + HUB * 0.5, wk = breiteBei(yk);
    holz(F.box(MITTE, 0.16, wk * 2, xa, yk, 0), F.box(MITTE, 0.16, wk * 2, xi, yk, 0), 0.78);                 // Kehlbalken
    holz(F.box(MITTE, 0.16, breiteBei(YR) * 2 + 0.2, xa, YR - 0.08, 0), F.box(MITTE, 0.16, breiteBei(YR) * 2 + 0.2, xi, YR - 0.08, 0), 0.74);
    for (const z of [-1.3, 1.3]) holz(F.box(MITTE, yk - YT, 0.16, xa, (YT + yk) / 2, z), F.box(MITTE, yk - YT, 0.16, xi, (YT + yk) / 2, z));
    holz(F.box(MITTE, YR - yk, 0.16, xa, (yk + YR) / 2, 0), F.box(MITTE, YR - yk, 0.16, xi, (yk + YR) / 2, 0));
    // Rauch tritt dunkel aus der Öffnung; nachts glimmt sie schwach
    const xr = sx * (Bh - 0.12), wr = breiteBei(YR);
    teil(aussen, vierecke([{ ecken: [[xr, YR, -wr], [xr, YR, wr], [xr, FIRST - 0.02, 0.0], [xr, FIRST - 0.02, 0.0]], aus: [sx, 0, 0] }]), FARBE.schwarz, 1, { geschuetzt: true });
    leuchte([[xr + sx * 0.01, YR + 0.02, -wr * 0.7], [xr + sx * 0.01, YR + 0.02, wr * 0.7], [xr + sx * 0.01, YR + RH * 0.6, 0.0], [xr + sx * 0.01, YR + RH * 0.6, 0.0]], [0.35, 0.35, 0.05, 0.05], [sx, 0, 0]);
  }

  // --- Dach: Schindeln auf Sparren, steil, Überstand an Traufe und Giebel; innen rußig ---
  const c = Math.cos(AL), sn = Math.sin(AL);
  function dachhaut(x0, x1, yR, lang, dicke) {
    const aus = [];
    for (const v of [-1, 1]) {
      const R = [yR, 0], Pk = [yR + dicke / c, 0], Eb = [yR - sn * lang, v * c * lang], Et = [Eb[0] + c * dicke, Eb[1] + v * sn * dicke];
      const q = (A, B2) => [[x0, A[0], A[1]], [x1, A[0], A[1]], [x1, B2[0], B2[1]], [x0, B2[0], B2[1]]];
      aus.push({ ecken: q(Pk, Et), aus: [0, c, v * sn] }, { ecken: q(Et, Eb), aus: [0, -sn, v * c] }, { ecken: q(R, Eb), aus: [0, -c, -v * sn] });
      for (const x of [x0, x1]) aus.push({ ecken: [[x, R[0], R[1]], [x, Pk[0], Pk[1]], [x, Et[0], Et[1]], [x, Eb[0], Eb[1]]], aus: [x === x0 ? -1 : 1, 0, 0] });
    }
    return vierecke(aus);
  }
  const lang = (Th + DA.traufe) / c;
  teil(aussen, dachhaut(-Bh - DA.giebel, Bh + DA.giebel, FIRST, lang, DA.dicke), 'schindel', 1);
  teil(aussen, dachhaut(-Bh - DA.giebel - 0.05, Bh + DA.giebel + 0.05, FIRST + DA.dicke / c + 0.004, DA.first, 0.06), 'schindel', 0.82, { versatz: [0.3, 0.45] });
  // Ortbretter an den Giebeln
  for (const sx of [-1, 1]) for (const v of [-1, 1]) {
    const xb = sx * (Bh + DA.giebel + 0.03), yA = FIRST + 0.02, yE = FIRST - sn * lang + 0.02;
    teil(aussen, stab(xb, yA, 0, xb, yE, v * c * lang, 0.05, 0.2), 'balken', 0.75, { geschuetzt: true });
  }
  // Innenseite des Dachs (Bretter, rußig) und Sparren, Kehlbalken, Dachbalken
  {
    const li = (Th - OGW) / c, x0 = -Bh + OGW + 0.01, x1 = Bh - OGW - 0.01;
    for (const v of [-1, 1]) {
      const k = 0.025, nY = -c, nZ = -v * sn;   // 2,5 cm unter der Dachfläche (Normale zeigt in den Raum)
      const ya = FIRST + nY * k, za = nZ * k, yb = FIRST - sn * li + nY * k, zb = v * c * li + nZ * k;
      const geo = vierecke([{ ecken: [[x0, ya, za], [x1, ya, za], [x1, yb, zb], [x0, yb, zb]], aus: [0, nY, nZ] }]);
      // (Unterteilung für den Rußverlauf)
      teil(innen, unterteile(geo, 10, 5), 'bohlen', 0.62, { quer: true, meter: 1.6 });
    }
    for (let x = -Bh + OGW + 0.35; x < Bh - OGW - 0.2; x += 0.95) {
      for (const v of [-1, 1]) {
        // Unterseite der Dachfläche: y = FIRST − steil · |z|; die Sparren liegen 9 cm darunter (Mitte)
        const unter = (zz) => FIRST - DA.steil * Math.abs(zz) - 0.03 - 0.09 / c;
        const zb = v * (Th - OGW + 0.05);
        teil(innen, stab(x, unter(0.06), v * 0.06, x, unter(zb), zb, 0.12, 0.14), 'balken', 0.6);
        const za = v * (Th - 0.05), ze = v * (Th + DA.traufe * 0.9);
        teil(aussen, stab(x, unter(za) + 0.02, za, x, unter(ze) + 0.02, ze, 0.1, 0.13), 'balken', 0.7, { geschuetzt: true });
      }
      // (Mega-Auftrag 4.1: Die Dachbalken liegen auf dem Rähm, nicht darunter: 2,3 m Kopffreiheit im Obergeschoss)
      teil(innen, F.box(0.16, 0.2, T - 2 * OGW - 0.1, x, YT + 0.08, 0, 0, [1, 1, 4]), 'balken', 0.62);
      const yk = YT + HUB * 0.5, wk = breiteBei(yk);
      if (Math.round((x + Bh) / 0.95) % 2 === 0) teil(innen, F.box(0.1, 0.14, wk * 2 - 0.1, x, yk - 0.25, 0), 'balken', 0.6);
    }
  }
  // Teilt die Vierecke eines Netzes (für Farbverläufe in den Eckfarben)
  function unterteile(geo, nu, nv) {
    const p = geo.attributes.position;
    const n = [geo.attributes.normal.getX(0), geo.attributes.normal.getY(0), geo.attributes.normal.getZ(0)];
    const ecken = [p.getX(0), p.getY(0), p.getZ(0), p.getX(1), p.getY(1), p.getZ(1), p.getX(2), p.getY(2), p.getZ(2), p.getX(3), p.getY(3), p.getZ(3)];
    const E = (i) => [ecken[i * 3], ecken[i * 3 + 1], ecken[i * 3 + 2]];
    const lerp = (A, B2, t) => [A[0] + (B2[0] - A[0]) * t, A[1] + (B2[1] - A[1]) * t, A[2] + (B2[2] - A[2]) * t];
    const liste = [];
    for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) {
      const r = (a, b) => lerp(lerp(E(0), E(1), a), lerp(E(3), E(2), a), b);
      liste.push({ ecken: [r(i / nu, j / nv), r((i + 1) / nu, j / nv), r((i + 1) / nu, (j + 1) / nv), r(i / nu, (j + 1) / nv)], aus: n });
    }
    geo.dispose();
    return vierecke(liste);
  }

  // --- Boden des Erdgeschosses: gestampfter Lehm mit Binsen ---
  teil(innen, F.box(B - 2 * W, 0.2, T - 2 * W, 0, -0.1, 0, 0, [10, 1, 7]), 'lehmboden', 0.95, { ohneRuss: true });
  koerper(0, 0, Bh - W, Th - W, -0.3, 0);
  {
    // Binsen und Stroh, lose gestreut (nicht am Herd, nicht unter dem Schanktisch)
    let saat = 7;
    const zufall = () => { saat = (saat * 16807) % 2147483647; return saat / 2147483647; };
    for (let i = 0; i < 220; i++) {
      const x = -Bh + W + 0.2 + zufall() * (B - 2 * W - 0.4), z = -Th + W + 0.2 + zufall() * (T - 2 * W - 0.4);
      if (Math.abs(x - H.x) < H.b / 2 + 0.35 && Math.abs(z - H.z) < H.t / 2 + 0.35) continue;
      const l = 0.22 + zufall() * 0.3;
      teil(fein, F.box(l, 0.006, 0.012, x, 0.004 + zufall() * 0.006, z, zufall() * P), zufall() < 0.5 ? FARBE.binse : FARBE.binse2, 0.8 + 0.3 * zufall(), { ohneRuss: true });
    }
  }

  // --- Herdstelle: gemauerter Block mit Lehmplatte, Glutbett, Scheite, Kesselbalken mit Kessel, Töpfe ---
  {
    teil(innen, F.box(H.b, H.h, H.t, H.x, H.h / 2, H.z), 'stein', 0.85, { meter: 1.4, ohneRuss: true });
    teil(innen, F.box(H.b - 0.1, 0.03, H.t - 0.1, H.x, H.h + 0.015, H.z), 'lehm', 0.55, { toenung: 0xc8a888 });
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * 2 * P;
      teil(innen, F.kugel(0.075, H.x + Math.cos(a) * 0.42, H.h + 0.05, H.z + Math.sin(a) * 0.36, 1.2, 0.7, 1, 6, 4), 'stein', 0.75 + 0.15 * ton());
    }
    teil(innen, F.walze(0.34, 0.36, 0.02, H.x, H.h + 0.035, H.z, 10), FARBE.asche, 1);
    for (let i = 0; i < 4; i++) teil(innen, F.walze(0.055, 0.06, 0.6, 0, 0, 0, 6).rotateZ(P / 2).rotateY(i * 0.8 + 0.3).translate(H.x, H.h + 0.1 + 0.04 * (i % 2), H.z), 'balken', 0.35, { eigen: [0.4, 0.6] });
    schlicht(glut, F.walze(0.27, 0.29, 0.02, H.x, H.h + 0.05, H.z, 10));
    for (let i = 0; i < 7; i++) schlicht(glut, F.kugel(0.05, H.x + Math.cos(i * 2.4) * 0.17, H.h + 0.075, H.z + Math.sin(i * 2.4) * 0.15, 1.2, 0.5, 1, 6, 4));
    // Kesselbalken über dem Rauchloch, Kette, Kessel
    teil(innen, F.box(0.16, 0.18, RL.z1 - RL.z0 + 0.4, H.x, BALKEN_U + 0.09, (RL.z0 + RL.z1) / 2), 'balken', 0.4);
    const kH = 0.72;
    teil(innen, F.box(0.022, BALKEN_U - kH - 0.4, 0.022, H.x, (BALKEN_U + kH + 0.4) / 2, H.z), FARBE.eisen, 0.8);
    for (const g of F.kessel(0.2)) teil(innen, g.translate(H.x, kH, H.z), 0x2e2a26, 1);
    for (const [dx, dz] of [[0.55, 0.42], [-0.58, -0.4]]) for (const g of F.kugeltopf(0.11)) teil(innen, g.translate(H.x + dx, H.h, H.z + dz), FARBE.irdenGrau, 0.7 + 0.2 * ton());
    koerper(H.x, H.z, H.b / 2, H.t / 2, -0.3, 0.9);
  }

  // --- Einrichtung ---
  // Tisch: Brettplatte auf zwei Böcken (je ein Querholz und vier gespreizte Beine)
  function tisch(t) {
    const hoehe = 0.76;
    for (const s of [-1, 1]) teil(innen, F.box(t.l, 0.045, t.t / 2 - 0.005, t.x, hoehe - 0.0225, t.z + s * t.t / 4), 'bohlen', 0.92 + 0.08 * ton(), { quer: true, meter: 1.3 });
    for (const sx of [-1, 1]) {
      const bx = t.x + sx * (t.l / 2 - 0.32);
      teil(innen, F.box(0.08, 0.07, t.t * 0.92, bx, hoehe - 0.08, t.z), 'balken', 0.78);
      for (const sz of [-1, 1]) for (const ex of [-1, 1]) teil(innen, stab(bx + ex * 0.02, hoehe - 0.1, t.z + sz * t.t * 0.36, bx + ex * 0.14, 0, t.z + sz * t.t * 0.44, 0.05), 'balken', 0.8);
    }
    koerper(t.x, t.z, t.l / 2, t.t / 2, 0, hoehe);
    for (const s of t.baenke || []) bank({ x: t.x, z: t.z + s * (t.t / 2 + 0.2), l: t.l - 0.2, dreh: 0 });
  }
  // Bank: Sitzbrett mit gespreizten Beinen
  function bank(b, liste = innen) {
    const d = b.dreh || 0, geo = [], yb = b.y || 0;
    geo.push(F.box(b.l, 0.05, 0.28, 0, 0.435, 0));
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) geo.push(stab(sx * (b.l / 2 - 0.15), 0.42, sz * 0.07, sx * (b.l / 2 - 0.08), 0, sz * 0.12, 0.045));
    geo.forEach((g, i) => teil(liste, drehe(g, d, b.x, yb, b.z), i ? 'balken' : 'bohlen', i ? 0.8 : 0.95, i ? {} : { quer: true, meter: 1.3 }));
    koerper(b.x, b.z, b.l / 2, 0.15, yb, yb + 0.46, false, d);
  }
  // Dreibeinhocker
  function hocker(m) {
    teil(innen, F.walze(0.17, 0.17, 0.045, m.x, 0.435, m.z, 9), 'balken', 1.05, { eigen: [0.6, 0.1] });
    for (let i = 0; i < 3; i++) { const a = i * 2.094 + (m.dreh || 0); teil(innen, stab(m.x + Math.sin(a) * 0.09, 0.42, m.z + Math.cos(a) * 0.09, m.x + Math.sin(a) * 0.17, 0, m.z + Math.cos(a) * 0.17, 0.04), 'balken', 0.8); }
    koerper(m.x, m.z, 0.17, 0.17, 0, 0.46);
  }
  // Fass mit Reifen; liegt: Achse waagrecht (entlang z bzw. entlang der Drehung)
  function fass(liste, x, y, z, { r = 0.27, h = 0.82, liegt = false, d = 0, kipp = 0, deckel = true } = {}) {
    const f = F.fass(r, r * 0.22, h, 12);
    const setze = (g) => {
      if (liegt) g.translate(0, -h / 2, 0).rotateX(P / 2).translate(0, r * 1.22, 0);
      if (kipp) g.rotateZ(kipp);
      return drehe(g, d, x, y, z);
    };
    teil(liste, setze(f.koerper), 'bohlen', 0.92 + 0.1 * ton(), { eigen: [3.2, 0.6] });
    for (const g of f.reifen) teil(liste, setze(g), 'balken', 0.55, { eigen: [2, 0.1] });
    if (deckel) for (const g of f.boden) teil(liste, setze(g), 'bohlen', 0.75, { meter: 0.8 });
  }
  // Gegenstände auf Tischen und Brettern (alle ins feine Netz)
  const auf = (geo, x, y, z, d = 0) => drehe(geo, d, x, y, z);
  function gefaess(art, x, y, z, d = 0, liste = fein) {
    if (art === 'krug') for (const g of F.krug(0.24)) teil(liste, auf(g, x, y, z, d), FARBE.irden, 0.85 + 0.2 * ton());
    else if (art === 'krugGrau') for (const g of F.krug(0.27)) teil(liste, auf(g, x, y, z, d), FARBE.faststein, 0.9 + 0.15 * ton());
    else if (art === 'becher') teil(liste, auf(F.becher(0.1), x, y, z), FARBE.irden, 0.9 + 0.15 * ton());
    else if (art === 'becherGrau') teil(liste, auf(F.becher(0.11), x, y, z), FARBE.irdenGrau, 0.95 + 0.1 * ton());
    else if (art === 'daube') teil(liste, auf(F.becher(0.1, true), x, y, z), 'bohlen', 1.1, { eigen: [1.2, 0.2] });
    else if (art === 'schale') teil(liste, auf(F.schale(0.085), x, y, z), FARBE.holzHell, 0.9 + 0.2 * ton());
    else if (art === 'glas') for (const g of F.rippenbecher(0.12)) schlicht(glas, auf(g, x, y, z, d));
    else if (art === 'horn') for (const [i, g] of F.trinkhorn().entries()) teil(liste, auf(g, x, y, z, d), i ? 'balken' : 0xc9b48c, 1);
    else if (art === 'faesschen') fass(liste, x, y, z, { r: 0.1, h: 0.26, liegt: true, d });
    else if (art === 'loeffel') for (const g of F.loeffel()) teil(liste, auf(g, x, y, z, d), FARBE.holzHell, 1.0);
    else if (art === 'brot') teil(liste, auf(F.brot(0.11), x, y, z, d), FARBE.brot, 1);
    else if (art === 'kaese') teil(liste, auf(F.kaese(), x, y, z, d), FARBE.kaese, 1);
    else if (art === 'brettchen') teil(liste, auf(F.brettchen(), x, y, z, d), 'bohlen', 1.15, { quer: true });
    else if (art === 'messer') for (const [i, g] of F.messer().entries()) teil(liste, auf(g, x, y, z, d), i ? FARBE.holzHell : 0xa9acb2, i ? 0.7 : 1);
  }
  const lichter = [];      // Talglichter, Tonlampe, Kienspäne: Lage der Flammen
  function flamme(x, y, z, gross = 1) {
    schlicht(flammen, new THREE.ConeGeometry(0.014 * gross, 0.05 * gross, 6).translate(x, y + 0.025 * gross, z), 0xffb04a);
    schlicht(flammen, new THREE.ConeGeometry(0.007 * gross, 0.03 * gross, 5).translate(x, y + 0.015 * gross, z), 0xfff0b0);
    lichter.push({ x, y: y + 0.03 * gross, z, gross });
  }
  function talglicht(x, y, z) {
    F.talglicht().forEach((g, i) => teil(fein, auf(g, x, y, z), i === 2 ? 0xe6dcc0 : FARBE.eisen, 1));
    flamme(x, y + 0.155, z);
  }
  function gedeck(t) {
    const voll = t.gedeck === 'voll', yt = 0.76;
    // Plätze aus den Daten (dort, wo Gäste sitzen) oder gleichmäßig verteilt
    const plaetze = t.plaetze || (t.baenke || []).flatMap((s) => (voll ? [-0.75, 0, 0.75] : [-0.5, 0.5]).map((px, i) => ({ px, s, becher: !!((i + (s > 0 ? 1 : 0)) % 2), nr: i })));
    plaetze.forEach((q, i) => {
      const s = q.s, x = t.x + q.px + s * 0.08, z = t.z + s * t.t * 0.26;
      gefaess('brettchen', x, yt, z, 0.1 * s);
      gefaess('schale', x + 0.02, yt + 0.015, z);
      if (!q.ohneLoeffel) gefaess('loeffel', x + 0.12, yt + 0.05, z - s * 0.02, 0.4 + i);
      if (q.becher) gefaess(i % 3 ? 'becher' : 'daube', x - 0.17, yt, z + s * 0.08);
    });
    if (voll && t.plaetze) {
      // (die rechte Tischhälfte bleibt frei: Dort stellt die Magd den Krug ab)
      gefaess('brot', t.x - 0.55, yt, t.z + 0.02, 0.3);
      gefaess('kaese', t.x + 0.3, yt, t.z - 0.06, 1.2); gefaess('messer', t.x + 0.2, yt + 0.002, t.z + 0.07, 2.2); gefaess('horn', t.x - 0.95, yt, t.z - 0.02, 0.6);
      talglicht(t.x - 0.72, yt, t.z - 0.1);
    } else {
      gefaess('krug', t.x + 0.2, yt, t.z - 0.03, 0.5);
      gefaess('brot', t.x - 0.35, yt, t.z + 0.02, 0.3);
      if (voll) { gefaess('kaese', t.x + 0.55, yt, t.z, 1.2); gefaess('messer', t.x + 0.42, yt + 0.002, t.z + 0.12, 2.2); gefaess('horn', t.x - 0.9, yt, t.z - 0.05, 0.6); }
      talglicht(t.x - (voll ? 0.05 : 0.0), yt, t.z + (voll ? 0.0 : 0.05));
    }
  }
  for (const t of D.tische) { tisch(t); gedeck(t); }

  // Schanktisch: Bretter auf drei stehenden Fässern; darauf Krug, Becher, Tonlampe, Tuch
  {
    const S = D.schanktisch;
    for (const dx of [-S.l / 2 + 0.3, 0, S.l / 2 - 0.3]) fass(innen, S.x + dx, 0, S.z, { r: 0.24, h: S.h - 0.05 });
    for (const s of [-1, 1]) teil(innen, F.box(S.l, 0.05, S.t / 2 - 0.005, S.x, S.h - 0.025, S.z + s * S.t / 4), 'bohlen', 1.0, { quer: true, meter: 1.3 });
    koerper(S.x, S.z, S.l / 2, S.t / 2, 0, S.h);
    // (Becher, Krüge und Münzen, die bewegt werden, stellt schank.js bzw. ablaeufe.js dazu)
    gefaess('becherGrau', S.x - 0.75, S.h, S.z - 0.05);
    F.tonlampe().forEach((g) => teil(fein, auf(g, S.x - 0.35, S.h, S.z - 0.12, 0.4), FARBE.irden, 0.85));
    flamme(S.x - 0.35 + 0.068 * Math.cos(0.4), S.h + 0.045, S.z - 0.12 - 0.068 * Math.sin(0.4), 1.1);
    gefaess('brettchen', S.x - 0.05, S.h, S.z, 0.05);
  }
  // Fasslager hinter dem Schanktisch: Lagergestell (Ganter) aus zwei Balken auf kurzen Pfosten, darauf liegende
  // Fässer; am angestochenen ein hölzerner Zapfhahn (der drehbare Griff kommt aus schank.js), darunter ein Kübel
  const zapf = { x: 0, y: 0, z: 0, griffY: 0, griffZ: 0 };
  {
    const L = D.fasslager, hb = L.hoch, r = 0.31, h = 0.94;
    for (const z of [L.z - 0.3, L.z + 0.3]) {
      teil(innen, F.box(L.l, 0.14, 0.13, L.x, hb - 0.07, z), 'balken', 0.7, { quer: true });
      for (const dx of [-L.l / 2 + 0.1, 0, L.l / 2 - 0.1]) teil(innen, F.box(0.12, hb - 0.14, 0.12, L.x + dx, (hb - 0.14) / 2, z), 'balken', 0.62);
    }
    for (const fd of L.faesser) {
      const fx = L.x + fd.dx;
      fass(innen, fx, hb - 0.02, L.z, { r, h, liegt: true });
      if (fd.zapf) {
        // Achse des liegenden Fasses: Höhe hb - 0.02 + r * 1.22; der Hahn sitzt im unteren Drittel des Bodens
        const ya = hb - 0.02 + r * 1.22, yz = ya - 0.15, zf = L.z + h / 2;
        teil(innen, F.walze(0.026, 0.032, 0.16, 0, 0, 0, 7).rotateX(P / 2).translate(fx, yz, zf + 0.06), 'balken', 1.0);
        teil(innen, F.walze(0.018, 0.016, 0.07, fx, yz - 0.035, zf + 0.12, 6), 'balken', 1.05);     // Auslauf nach unten
        zapf.x = fx; zapf.y = yz - 0.075; zapf.z = zf + 0.12; zapf.griffY = yz + 0.032; zapf.griffZ = zf + 0.05;
        teil(fein, F.walze(0.14, 0.12, 0.13, fx, 0, zf + 0.12, 9), 'bohlen', 0.9, { eigen: [1.4, 0.2] });
      }
    }
    koerper(L.x, L.z, L.l / 2 + 0.05, 0.5, 0, hb + r * 2.4);
  }
  // Wandbretter mit Geschirr; an der Rückwand oben die drei Waldglasbecher
  const ablagen = [];       // bewegliche Gefäße auf den Wandbrettern (baut schank.js): { art, x, y, z, d }
  function regal(m) {
    const d = m.dreh || 0, n = [Math.sin(d), Math.cos(d)];
    const punkt = (a, w) => ({ x: m.x + Math.cos(d) * a + n[0] * w, z: m.z - Math.sin(d) * a + n[1] * w });
    for (const y of m.hoehen) {
      const p = punkt(0, 0.13);
      teil(innen, drehe(F.box(m.l, 0.04, 0.26, 0, 0, 0), d, p.x, y, p.z), 'bohlen', 0.9, { quer: true, meter: 1.2 });
      for (const a of [-m.l / 2 + 0.15, m.l / 2 - 0.15]) { const q = punkt(a, 0.08); teil(innen, drehe(F.box(0.05, 0.18, 0.16, 0, 0, 0), d, q.x, y - 0.11, q.z), 'balken', 0.8); }
    }
    const reihe = m.dinge || [['schale', -0.35, 0], ['krug', -0.05, 0], ['becher', 0.25, 0], ['becher', 0.38, 0]];
    for (const [art, a, b] of reihe) { const q = punkt(a, 0.13); gefaess(art, q.x, m.hoehen[b || 0] + 0.02, q.z, d); }
    for (const g of m.ausgabe || []) { const q = punkt(g.a, 0.13); ablagen.push({ art: g.art, x: q.x, y: m.hoehen[g.brett || 0] + 0.02, z: q.z, d }); }
  }
  // Truhe mit Eisenbändern (geschlossen)
  function truhe(m, fy = 0, liste = innen) {
    const d = m.dreh || 0;
    teil(liste, drehe(F.box(0.9, 0.46, 0.5, 0, 0.23, 0), d, m.x, fy, m.z), 'bohlen', 0.95, { meter: 1.3, quer: true });
    teil(liste, drehe(F.box(0.92, 0.07, 0.52, 0, 0.495, 0), d, m.x, fy, m.z), 'bohlen', 0.8, { meter: 1.3, quer: true });
    for (const s of [-1, 1]) teil(liste, drehe(F.box(0.05, 0.54, 0.54, s * 0.3, 0.265, 0), d, m.x, fy, m.z), FARBE.eisen, 1);
    koerper(m.x, m.z, 0.45, 0.25, fy, fy + 0.53, false, d);
  }
  function kienspan(m) {
    teil(innen, F.walze(0.09, 0.11, 0.08, m.x, 0.04, m.z, 7), 'balken', 0.8, { eigen: [0.4, 0.1] });
    teil(innen, F.box(0.018, 1.25, 0.018, m.x, 0.68, m.z), FARBE.eisen, 0.9);
    teil(innen, new THREE.BoxGeometry(0.34, 0.012, 0.03).rotateZ(0.45).translate(m.x + 0.1, 1.33, m.z), 0xcaa266, 1);
    flamme(m.x + 0.245, 1.39, m.z, 1.6);
  }
  for (const m of D.moebel) {
    if (m.art === 'hocker') hocker(m);
    else if (m.art === 'bank') bank(m);
    else if (m.art === 'truhe') truhe(m);
    else if (m.art === 'regal') regal(m);
    else if (m.art === 'kienspan') kienspan(m);
    else if (m.art === 'holzvorrat') {
      for (let r = 0; r < 3; r++) for (let i = 0; i < 4 - r; i++) teil(innen, F.walze(0.07, 0.07, 0.62, 0, 0, 0, 6).rotateX(P / 2).translate(m.x - 0.2 + i * 0.14 + r * 0.07, 0.07 + r * 0.12, m.z), 'balken', 0.95 + 0.2 * ton(), { eigen: [0.4, 0.6] });
      koerper(m.x, m.z, 0.32, 0.32, 0, 0.4);
    } else if (m.art === 'besen') F.besen().forEach((g, i) => teil(fein, g.rotateZ(0.12).translate(m.x, 0, m.z), i ? 'heu' : 'balken', i ? 0.7 : 0.9, i ? { eigen: [1, 0.5] } : {}));
    else if (m.art === 'eimer') F.eimer().forEach((g, i) => teil(fein, g.translate(m.x, 0, m.z), i ? FARBE.eisen : 'bohlen', 0.9, i ? {} : { eigen: [1.4, 0.2] }));
    else if (m.art === 'saecke') {
      teil(fein, F.sack(0.62).translate(m.x, 0, m.z), FARBE.leinen, 0.72, {});
      teil(fein, F.sack(0.5).scale(0.95, 1, 0.9).translate(m.x + 0.28, 0, m.z - 0.38), FARBE.leinen, 0.66);
      koerper(m.x + 0.12, m.z - 0.18, 0.38, 0.42, 0, 0.6);
    } else if (m.art === 'zapfen') {
      const d = m.dreh || 0;
      for (const a of [-0.35, 0.05, 0.4]) teil(innen, drehe(new THREE.CylinderGeometry(0.018, 0.022, 0.14, 6).rotateX(P / 2).translate(a, 1.62, 0.07), d, m.x, 0, m.z), 'balken', 0.9);
      // Mantel (Wolle) und Filzhut am Zapfen
      teil(fein, drehe(F.drehkoerper([[0.04, 0], [0.2, -0.06], [0.24, -0.7], [0.27, -1.05], [0.0, -1.05]], 9).scale(1, 1, 0.35).translate(-0.35, 1.62, 0.1), d, m.x, 0, m.z), 0x5a4a3c, 0.9);
      teil(fein, drehe(F.drehkoerper([[0.0, 0.1], [0.11, 0.09], [0.12, 0.02], [0.2, 0.0], [0.19, -0.015], [0.0, -0.01]], 10).translate(0.4, 1.56, 0.12), d, m.x, 0, m.z), 0x4a3e30, 1);
    }
  }

  // --- Obergeschoss: Strohlager, Vorräte, Räucherstange über dem Rauchloch ---
  for (const m of D.oben) {
    const fy = EGH;
    if (m.art === 'stroh') {
      const d = m.dreh || 0;
      teil(innen, drehe(F.box(0.85, 0.16, 1.9, 0, 0.08, 0, 0, [2, 1, 3]), d, m.x, fy, m.z), 'heu', 1.15, { ohneRuss: true });
      teil(innen, drehe(F.box(0.8, 0.04, 1.2, 0, 0.18, 0.32), d, m.x, fy, m.z), Math.round(m.x * 7) % 2 ? FARBE.decke : FARBE.decke2, 1, { ohneRuss: true });
      teil(innen, drehe(F.box(0.5, 0.08, 0.28, 0, 0.2, -0.72), d, m.x, fy, m.z), FARBE.leinen, 0.9, { ohneRuss: true });
    } else if (m.art === 'truhe') truhe(m, fy);
    else if (m.art === 'saecke') { for (const [dx, dz, h] of [[0, 0, 0.66], [0.42, 0.1, 0.55], [0.2, 0.42, 0.5]]) teil(fein, F.sack(h).translate(m.x + dx, fy, m.z + dz), FARBE.leinen, 0.68 + 0.08 * ton()); koerper(m.x + 0.2, m.z + 0.2, 0.45, 0.45, fy, fy + 0.6); }
    else if (m.art === 'faesser') { fass(innen, m.x, fy, m.z, { r: 0.25, h: 0.75 }); fass(innen, m.x + 0.05, fy, m.z + 0.62, { r: 0.22, h: 0.66 }); koerper(m.x, m.z + 0.3, 0.32, 0.62, fy, fy + 0.8); }
    else if (m.art === 'korb') { teil(fein, F.korb().translate(m.x, fy, m.z), 'flecht', 1.05, { eigen: [3, 0.6] }); teil(fein, F.korb().scale(0.85, 0.8, 0.85).translate(m.x + 0.48, fy, m.z + 0.1), 'flecht', 0.95, { eigen: [3, 0.6] }); }
    else if (m.art === 'stange') {
      // (Mega-Auftrag 4.1: Die Stange reicht nur 20 cm über die Brüstung hinaus, nicht über die Gehfläche)
      const y = YT - 0.35;
      teil(innen, F.walze(0.03, 0.03, RL.z1 - RL.z0 + 0.4, 0, 0, 0, 6).rotateX(P / 2).translate(m.x, y, (RL.z0 + RL.z1) / 2), 'balken', 0.5);
      for (const [dz, art] of [[-0.55, 's'], [-0.3, 'w'], [-0.12, 'w'], [0.15, 's'], [0.42, 'w'], [0.58, 'w']]) {
        teil(fein, F.box(0.008, 0.12, 0.008, m.x, y - 0.06, m.z + dz), FARBE.leinen, 0.6);
        if (art === 's') teil(fein, F.schinken().translate(m.x, y - 0.1, m.z + dz), FARBE.schinken, 0.85);
        else teil(fein, F.wurst(0.3).translate(m.x, y - 0.1, m.z + dz), FARBE.wurst, 0.9);
      }
    }
  }

  // --- Außen: Vordach, Bänke, Fässer, Anbindebalken, Tränke, Holzstoß, Hauszeichen (auf dem Gelände) ---
  const grund = (lx, lz) => { const w = welt(lx, lz); return gelaende.hoehe(w.x, w.z) - y0; };
  for (const o of D.aussen) {
    if (o.art === 'vordach') {
      const x = o.x, z0 = Th, z1 = Th + o.tief, b2 = o.breite / 2, hT = 2.4, hub = b2 * 0.85;
      for (const sx of [-1, 1]) {
        const yg = Math.min(0, grund(x + sx * (b2 - 0.1), z1 - 0.1)) - 0.1;
        teil(aussen, F.box(0.16, hT - yg, 0.16, x + sx * (b2 - 0.1), (hT + yg) / 2, z1 - 0.1), 'balken', 0.8);
        koerper(x + sx * (b2 - 0.1), z1 - 0.1, 0.09, 0.09, FUND, hT);
        teil(aussen, F.box(0.14, 0.16, o.tief + 0.05, x + sx * (b2 - 0.1), hT + 0.08, (z0 + z1) / 2), 'balken', 0.78);
        // Kopfbänder zwischen Pfosten und Pfette
        teil(aussen, stab(x + sx * (b2 - 0.1), hT - 0.45, z1 - 0.1, x + sx * (b2 - 0.1), hT, z1 - 0.6, 0.08), 'balken', 0.78);
      }
      teil(aussen, F.box(o.breite, 0.14, 0.14, x, hT + 0.07, z1 - 0.1), 'balken', 0.76, { quer: true });
      // kleines Satteldach, First quer zur Wand
      const al = Math.atan2(hub, b2), lg = (b2 + 0.3) / Math.cos(al);
      const geo = dachhautQuer(z0 - 0.02, z1 + 0.35, hT + 0.16 + hub, al, lg, 0.08);
      teil(aussen, geo.translate(x, 0, 0), 'schindel', 0.95);
      for (const [sz, n] of [[z1 + 0.33, 1], [z1 + 0.31, -1]]) teil(aussen, vierecke([{ ecken: [[x - b2, hT + 0.16, sz], [x + b2, hT + 0.16, sz], [x, hT + 0.16 + hub, sz], [x, hT + 0.16 + hub, sz]], aus: [0, 0, n] }]), 'bohlen', 0.8, { geschuetzt: true });
    } else if (o.art === 'bank') bank({ ...o, y: grund(o.x, o.z) }, aussen);
    else if (o.art === 'fass') { const y = grund(o.x, o.z); fass(aussen, o.x, y - 0.01, o.z, { r: 0.27, h: 0.82, liegt: !!o.liegt, kipp: o.kipp || 0, d: o.liegt ? 0.6 : 0 }); rund(o.x, o.z, 0.33, y + (o.liegt ? 0.62 : 0.82)); }
    else if (o.art === 'anbinde') {
      const y = grund(o.x, o.z);
      for (const s of [-1, 1]) teil(aussen, F.box(0.13, 1.4, 0.13, o.x + s * 1.2, y + 0.42, o.z), 'balken', 0.85);
      teil(aussen, F.walze(0.055, 0.06, 2.8, 0, 0, 0, 6).rotateZ(P / 2).translate(o.x, y + 1.06, o.z), 'balken', 1.05, { eigen: [0.3, 1.6] });
      koerper(o.x, o.z, 1.35, 0.07, FUND, y + 1.12);
    } else if (o.art === 'troege') {
      const y = grund(o.x, o.z);
      for (const s of [-1, 1]) teil(aussen, F.box(0.3, 0.2, 0.5, o.x + s * 0.55, y + 0.06, o.z), 'balken', 0.8);
      teil(aussen, F.box(1.7, 0.34, 0.46, o.x, y + 0.33, o.z), 'balken', 0.9, { quer: true });
      teil(aussen, F.box(1.5, 0.02, 0.3, o.x, y + 0.505, o.z), FARBE.wasser, 1);
      koerper(o.x, o.z, 0.85, 0.23, FUND, y + 0.52);
    } else if (o.art === 'holzstoss') {
      const y = grund(o.x, o.z) - 0.02;
      for (let r = 0; r < 5; r++) for (let i = 0; i < Math.round(o.l / 0.18) - r; i++) teil(aussen, F.walze(0.085, 0.085, 0.8, 0, 0, 0, 6).rotateZ(P / 2).translate(o.x, y + 0.09 + r * 0.16, o.z - o.l / 2 + 0.1 + i * 0.18 + r * 0.09), 'balken', 0.95 + 0.3 * ton(), { eigen: [0.4, 0.6] });
      teil(aussen, F.box(0.9, 0.06, o.l + 0.2, o.x, y + 0.9, o.z), 'bohlen', 0.7, { meter: 1.4 });
      koerper(o.x, o.z, 0.45, o.l / 2, FUND, y + 0.92);
    } else if (o.art === 'zeichen') {
      // Stange schräg aus der Wand, daran an einer Schnur ein Kranz aus grünen Zweigen
      const ya = EGH + 0.55, za = Th - 0.05, zb = Th + 1.75, yb = ya + 0.42;
      teil(aussen, stab(o.x, ya, za, o.x, yb, zb, 0.07), 'balken', 0.85);
      teil(aussen, F.box(0.012, 0.36, 0.012, o.x, yb - 0.2, zb - 0.04), FARBE.leinen, 0.7, { geschuetzt: true });
      for (const g of F.kranz(0.26)) teil(aussen, g.rotateY(0.35).translate(o.x, yb - 0.66, zb - 0.04), FARBE.laub, 0.85 + 0.25 * ton());
    }
  }
  // Satteldach mit First quer zur Wand (für das Vordach): wie dachhaut, aber First entlang z
  function dachhautQuer(z0, z1, yR, al, lg, dicke) {
    const cc = Math.cos(al), ss = Math.sin(al), aus = [];
    for (const v of [-1, 1]) {
      const R = [yR, 0], Pk = [yR + dicke / cc, 0], Eb = [yR - ss * lg, v * cc * lg], Et = [Eb[0] + cc * dicke, Eb[1] + v * ss * dicke];
      const q = (A, B2) => [[A[1], A[0], z0], [A[1], A[0], z1], [B2[1], B2[0], z1], [B2[1], B2[0], z0]];
      aus.push({ ecken: q(Pk, Et), aus: [v * ss, cc, 0] }, { ecken: q(Et, Eb), aus: [v * cc, -ss, 0] }, { ecken: q(R, Eb), aus: [-v * ss, -cc, 0] });
      for (const z of [z0, z1]) aus.push({ ecken: [[R[1], R[0], z], [Pk[1], Pk[0], z], [Et[1], Et[0], z], [Eb[1], Eb[0], z]], aus: [0, 0, z === z0 ? -1 : 1] });
    }
    return vierecke(aus);
  }

  // --- Tür: Bohlentür an der Innenseite der Mauer, schlägt nach innen auf. Außen ein drehbarer Zugring auf einem
  // Schild, innen ein Fallriegel, der in einen Haken am Gewände fällt; der Dorn des Rings hebt ihn über eine Nase.
  // Ring, Riegel und Nase sind eigene Teile (tuer.js bewegt sie); Lage relativ zum Blatt (Angel bei x = 0) ---
  const tuer = (() => {
    const a = TU.x - TU.breite / 2, dz = Th - W + 0.04, gr = new THREE.Group(), bl = TU.breite - 0.02, hl = TU.hoehe - 0.02;
    const RING = { x: bl - 0.13, y: 1.05 }, RIEGEL = { x0: bl - 0.47, x1: bl + 0.03, y: 1.05 };
    const blattA = mergeGeometries([
      belege(F.box(bl, hl, 0.035, bl / 2, hl / 2 + 0.01, 0.0175), 'tuer', 1.05, { voll: [0, 0.01, bl, hl], versatz: uv }),
      belege(F.walze(0.05, 0.05, 0.008, 0, 0, 0, 10).rotateX(P / 2).translate(RING.x, RING.y, 0.04), FARBE.eisen, 1),
      belege(F.walze(0.01, 0.01, 0.03, 0, 0, 0, 6).rotateX(P / 2).translate(RING.x, RING.y, 0.05), FARBE.eisen, 1),
    ]);
    const blattI = mergeGeometries([
      belege(F.box(bl, hl, 0.035, bl / 2, hl / 2 + 0.01, -0.0175), 'bohlen', 0.9, { meter: 1.4, versatz: uv, geschuetzt: true }),
      ...[0.35, 1.0, 1.65].map((y) => belege(F.box(bl - 0.08, 0.1, 0.03, bl / 2, y, -0.05), 'balken', 0.75, { quer: true, geschuetzt: true })),
      // Lager des Riegels (Kloben am Blatt) und Führung
      belege(F.box(0.05, 0.09, 0.05, RIEGEL.x0 + 0.02, RIEGEL.y, -0.085), FARBE.eisen, 1),
      belege(F.box(0.04, 0.14, 0.02, RIEGEL.x1 - 0.12, RIEGEL.y + 0.04, -0.115), 'balken', 0.8, { geschuetzt: true }),
    ]);
    const ma = new THREE.Mesh(blattA, material.aussen), mi = new THREE.Mesh(blattI, material.innen);
    ma.castShadow = true; mi.receiveShadow = true; ma.name = 'gasthaus-tuer-aussen'; mi.name = 'gasthaus-tuer-innen';
    gr.add(ma, mi);
    // Zugring: hängt am Dorn (Drehpunkt), dreht sich um die Achse senkrecht zum Blatt
    const ring = new THREE.Group();
    ring.position.set(RING.x, RING.y, 0.052);
    const ringNetz = new THREE.Mesh(mergeGeometries([belege(new THREE.TorusGeometry(0.065, 0.011, 5, 14).translate(0, -0.065, 0), FARBE.eisen, 1)]), material.aussen);
    ringNetz.castShadow = true; ringNetz.name = 'gasthaus-tuer-ring';
    ring.add(ringNetz);
    // Fallriegel: Holzlatte, Drehpunkt am Lager (Angelseite), freies Ende im Haken am Gewände
    const riegel = new THREE.Group();
    riegel.position.set(RIEGEL.x0 + 0.02, RIEGEL.y, -0.085);
    const lang = RIEGEL.x1 - RIEGEL.x0 - 0.02;
    const riegelNetz = new THREE.Mesh(mergeGeometries([belege(F.box(lang, 0.05, 0.035, lang / 2, 0, 0), 'balken', 0.95, { quer: true, geschuetzt: true }),
      belege(F.walze(0.02, 0.02, 0.05, 0, 0, 0, 6).rotateX(P / 2).translate(lang - 0.06, 0.0, -0.03), 'balken', 1.0, { geschuetzt: true })]), material.innen);
    riegelNetz.name = 'gasthaus-tuer-riegel';
    riegel.add(riegelNetz);
    // Nase am Dorn des Rings (innen, unter dem Riegel): dreht sich mit dem Ring und hebt den Riegel
    const nase = new THREE.Group();
    nase.position.set(RING.x, RING.y - 0.033, -0.075);
    const naseNetz = new THREE.Mesh(mergeGeometries([belege(F.box(0.075, 0.016, 0.016, -0.03, 0, 0), FARBE.eisen, 1), belege(F.walze(0.012, 0.012, 0.03, 0, 0, 0, 6).rotateX(P / 2), FARBE.eisen, 1)]), material.innen);
    naseNetz.name = 'gasthaus-tuer-nase';
    nase.add(naseNetz);
    gr.add(ring, riegel, nase);
    const h = welt(a, dz);
    gr.position.set(h.x, y0, h.z); gr.rotation.y = dreh;
    // Haken (Kloben) am Gewände, in den der Riegel fällt
    teil(innen, F.box(0.05, 0.03, 0.06, TU.x + TU.breite / 2 + 0.03, RIEGEL.y - 0.04, dz - 0.085), FARBE.eisen, 1);
    teil(innen, F.box(0.05, 0.06, 0.02, TU.x + TU.breite / 2 + 0.03, RIEGEL.y - 0.02, dz - 0.125), FARBE.eisen, 1);
    const id = 'gasthaus-tuer', o = { art: 'tuer', id, wert: 0, soll: 0, gruppe: gr, sperre: koerper(TU.x, dz, TU.breite / 2, 0.07, 0, TU.hoehe), basis: dreh,
      ring, riegel, nase, masse: { breite: bl, hoehe: hl, angel: a, dz, ring: RING, riegel: RIEGEL } };
    // Türritzen bei Nacht: unten, an der Schlossseite, Lichtfleck auf der Schwelle
    const zr = dz + 0.04;
    leuchte([[a + 0.03, 0.02, zr], [a + bl - 0.03, 0.02, zr], [a + bl - 0.03, 0.045, zr], [a + 0.03, 0.045, zr]], [0.9, 0.9, 0.9, 0.9], [0, 0, 1]);
    leuchte([[a + bl - 0.01, 0.05, zr], [a + bl + 0.012, 0.05, zr], [a + bl + 0.012, hl - 0.04, zr], [a + bl - 0.01, hl - 0.04, zr]], [0.8, 0.8, 0.45, 0.45], [0, 0, 1]);
    leuchte([[a + 0.05, 0.016, zr + 0.01], [a + bl - 0.05, 0.016, zr + 0.01], [a + bl - 0.05, 0.016, Th + 0.02], [a + 0.05, 0.016, Th + 0.02]], [0.42, 0.42, 0.06, 0.06], [0, 1, 0]);
    return o;
  })();

  // --- Netze zusammenfügen und in die Welt setzen ---
  const gruppe = new THREE.Group();
  gruppe.name = 'gasthaus';
  const inWelt = (geo) => { geo.rotateY(dreh); geo.translate(wx, y0, wz); return geo; };
  function netz(liste, mat, name, schatten = [false, false]) {
    if (!liste.length) return null;
    const geo = inWelt(mergeGeometries(liste));
    for (const q of liste) q.dispose();
    const m = new THREE.Mesh(geo, mat);
    m.name = name; m.castShadow = schatten[0]; m.receiveShadow = schatten[1];
    gruppe.add(m);
    return m;
  }
  const netze = {
    aussen: netz(aussen, material.aussen, 'gasthaus-aussen', [true, true]),
    innen: netz(innen, material.innen, 'gasthaus-innen', [false, true]),
    fein: netz(fein, material.innen, 'gasthaus-fein', [false, true]),
    scheiben: netz(scheiben, material.scheibe, 'gasthaus-scheiben'),
    glas: netz(glas, material.glas, 'gasthaus-glas'),
    flammen: netz(flammen, material.flamme, 'gasthaus-flammen'),
    glut: netz(glut, material.glut, 'gasthaus-glut'),
    schein: netz(schein, material.schein, 'gasthaus-schein'),
  };
  gruppe.add(tuer.gruppe);
  if (netze.schein) netze.schein.visible = false;
  // Lichtpunkte der kleinen Flammen und das Herdfeuer in Weltkoordinaten
  const inW = (p) => { const w = welt(p.x, p.z); return { x: w.x, y: y0 + p.y, z: w.z, gross: p.gross || 1 }; };
  const herdWelt = welt(H.x, H.z);
  const herd = { x: herdWelt.x, y: y0 + H.h + 0.12, z: herdWelt.z };
  // Rauchquellen: Herd (innen, steigt durch das Rauchloch bis unter den First) und die beiden Giebelöffnungen
  const giebel = [-1, 1].map((sx) => { const w = welt(sx * (Bh + 0.05), 0); return { x: w.x, y: y0 + YR + RH * 0.3, z: w.z, aus: [sx * cos, -sx * sin] }; });

  // Liegt ein Punkt (Welt) im Haus? Liefert das Geschoss (0, 1) oder null
  function drin(x, z, y = null) {
    const l = lokal(x, z);
    if (Math.abs(l.x) > Bh - 0.12 || Math.abs(l.z) > Th - 0.12) return null;
    if (y === null) return 0;
    return y - y0 > EGH - 0.4 ? 1 : 0;
  }
  return {
    gruppe, netze, tuer, herd, lichter: lichter.map(inW), giebel, welt, lokal, drin, koerper: koerperListe, ablagen, zapf,
    y0, mitte: { x: wx, z: wz }, dreh, masse: { EGH, YT, FIRST, Bh, Th, W, OGW },
    // Punkt in Gebäudekoordinaten → Welt (mit Höhe)
    punkt: (lx, ly, lz) => { const w = welt(lx, lz); return new THREE.Vector3(w.x, y0 + ly, w.z); },
  };
}
