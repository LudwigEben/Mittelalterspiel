// Dorf (Stufe 4a): Gebäude, Innenräume, Türen, Fensterläden, Truhen, Feuerstellen, Brunnen und Gegenstände
// zum Aufheben. Alles sind prozedurale Platzhalterformen aus den Dorfdaten (daten/dorf.js).
// Leistung: Die festen Teile liegen in einem einzigen Netz, jeder Innenraum in einem eigenen, das nur in der
// Nähe sichtbar ist; Feuer, Rauch und bewegliche Teile werden nur in der Nähe des Dorfs berechnet.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { CONFIG } from '../config.js';
import { SACHEN } from '../daten/gegenstaende.js';

const FARBE = {
  lehm: 0xcbb994, holz: 0x7a5a3a, dunkel: 0x4f3a26, stein: 0x9a958a, steinDunkel: 0x77736b, stroh: 0xb59a52,
  schindel: 0x5b4632, boden: 0x8a6b47, erde: 0x6b5a45, eisen: 0x36363a, stoff: 0xb9b09a, decke: 0x8f8a6e, wasser: 0x1d2b33, asche: 0x3b3632,
};
const P = Math.PI;

export function erzeugeDorf(D, gelaende, physik, ereignis = () => {}) {
  const K = CONFIG.dorf, T = K.tuer, M = D.mitte;
  const gruppe = new THREE.Group();
  gruppe.name = 'dorf';
  const aussen = [], ziele = [], feuer = [], objekte = new Map(), sitze = new Map();
  const material = new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true });

  // --- Hilfen: Formen in Gebäudekoordinaten, Lage in der Welt ---
  const box = (sx, sy, sz, x, y, z, ry = 0) => { const q = new THREE.BoxGeometry(sx, sy, sz); if (ry) q.rotateY(ry); return q.translate(x, y, z); };
  const walze = (r0, r1, h, x, y, z, n = 8) => new THREE.CylinderGeometry(r0, r1, h, n).translate(x, y, z);
  function faerbe(geo, hex, ton = 1) {
    const f = new THREE.Color(hex).multiplyScalar(ton), n = geo.attributes.position.count, a = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { a[i * 3] = f.r; a[i * 3 + 1] = f.g; a[i * 3 + 2] = f.b; }
    geo.setAttribute('color', new THREE.BufferAttribute(a, 3));
    return geo;
  }
  let zaehler = 0;
  const ton = () => { const r = Math.sin(++zaehler * 12.9898) * 43758.5453; return 0.9 + 0.2 * (r - Math.floor(r)); };
  // Form aus Gebäudekoordinaten in die Welt setzen und in eine Liste (Netz) aufnehmen
  function teil(liste, g, geo, farbe, t = ton()) {
    geo.rotateY(g.dreh); geo.translate(g.wx, g.y0, g.wz);
    liste.push(faerbe(geo, farbe, t));
  }
  const welt = (g, lx, lz) => ({ x: g.wx + lx * g.cos + lz * g.sin, z: g.wz - lx * g.sin + lz * g.cos });
  const lokal = (g, x, z) => { const dx = x - g.wx, dz = z - g.wz; return { x: dx * g.cos - dz * g.sin, z: dx * g.sin + dz * g.cos }; };
  function koerper(g, lx, lz, hx, hz, y0, y1, decke = false, dreh = 0) {
    const w = welt(g, lx, lz);
    return physik.quader({ x: w.x, z: w.z, y0: g.y0 + y0, y1: g.y0 + y1, hx, hz, dreh: g.dreh + dreh, cannonKoerper: false, decke });
  }
  function rund(g, lx, lz, r, y1) { const w = welt(g, lx, lz); return physik.zylinder({ x: w.x, z: w.z, r, y0: g.y0 - 0.3, y1: g.y0 + y1 }); }
  const rahmen = (x, z, dreh = 0) => { const wx = M.x + x, wz = M.z + z; return { wx, wz, dreh, cos: Math.cos(dreh), sin: Math.sin(dreh), y0: gelaende.hoehe(wx, wz) }; };
  function ziel(z) { z.aktiv = z.aktiv ?? true; ziele.push(z); return z; }
  // Ziel in Gebäudekoordinaten: Lage (lx, lz), Standpunkt (ax, az), Blickrichtung (lokal)
  function zielBei(g, art, id, lx, lz, fy, ax, az, gierLokal, mehr = {}) {
    const p = welt(g, lx, lz), a = welt(g, ax, az);
    return ziel({ art, id, x: p.x, y: g.y0 + fy, z: p.z, ax: a.x, az: a.z, gier: gierLokal + g.dreh, r: 1.25, ...mehr });
  }

  // --- Feuerstelle ---
  function feuerstelle(liste, g, lx, lz, fy, id, innen, deckeY = Infinity) {
    teil(liste, g, walze(0.55, 0.6, 0.12, lx, fy + 0.06, lz, 9), FARBE.steinDunkel);
    teil(liste, g, walze(0.36, 0.36, 0.02, lx, fy + 0.13, lz, 8), FARBE.asche, 1);
    for (let i = 0; i < 3; i++) teil(liste, g, box(0.09, 0.09, 0.62, lx, fy + 0.18, lz, i * 2.1 + 0.3), FARBE.dunkel);
    rund(g, lx, lz, 0.5, fy + 0.5);
    const p = welt(g, lx, lz), flamme = new THREE.Group();
    flamme.position.set(p.x, g.y0 + fy + 0.2, p.z);
    const a = new THREE.Mesh(new THREE.ConeGeometry(0.2, 0.55, 7).translate(0, 0.27, 0), new THREE.MeshBasicMaterial({ color: 0xff9a3c }));
    const b = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.34, 6).translate(0, 0.17, 0), new THREE.MeshBasicMaterial({ color: 0xffe08a }));
    flamme.add(a, b);
    const f = { id, x: p.x, y: g.y0 + fy + 0.3, z: p.z, innen, deckeY: g.y0 + deckeY, flamme, aussen: a, kern: b, versatz: feuer.length * 1.7 };
    feuer.push(f);
    ziel({ art: 'feuer', id, x: p.x, y: g.y0 + fy, z: p.z, r: 1.7, feuer: f });
    return flamme;
  }

  // --- Sitzgelegenheit: Sitzpunkt, Blickrichtung, Standpunkt davor ---
  // (mx, mz, halb: Mitte und halbe Breite des Möbels, damit die Figur von hinten um das Möbel herumgeht)
  function sitz(g, id, lx, lz, fy, hoehe, gierLokal, tisch = null, mx = lx, mz = lz, halb = 0.19) {
    const vx = Math.sin(gierLokal), vz = Math.cos(gierLokal), s = welt(g, lx, lz), mw = welt(g, mx, mz);
    const z = zielBei(g, 'sitz', id, lx, lz, fy, lx + vx * 0.42, lz + vz * 0.42, gierLokal, { sx: s.x, sy: g.y0 + fy + hoehe, sz: s.z, tisch: tisch === null ? null : g.y0 + fy + tisch, besetzt: false, mx: mw.x, mz: mw.z, halb });
    sitze.set(id, z);
    return z;
  }

  // --- Möbel ---
  function moebel(liste, g, m, nr, beweglich) {
    const fy = m.stock ? g.ober.hoehe : g.boden, d = m.dreh || 0, id = `${g.id}-${m.art}-${nr}`;
    const drehe = (geo) => { geo.rotateY(d); return geo.translate(m.x, fy, m.z); };
    if (m.art === 'tisch') {
      teil(liste, g, drehe(box(m.b, 0.06, m.t, 0, 0.75, 0)), FARBE.holz);
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) teil(liste, g, drehe(box(0.07, 0.72, 0.07, sx * (m.b / 2 - 0.08), 0.36, sz * (m.t / 2 - 0.08))), FARBE.dunkel);
      koerper(g, m.x, m.z, m.b / 2, m.t / 2, fy, fy + 0.78, false, d);
    } else if (m.art === 'hocker' || m.art === 'stuhl') {
      teil(liste, g, drehe(box(0.38, 0.05, 0.38, 0, 0.455, 0)), FARBE.holz);
      for (let i = 0; i < 3; i++) teil(liste, g, drehe(box(0.05, 0.44, 0.05, Math.sin(i * 2.09) * 0.13, 0.22, Math.cos(i * 2.09) * 0.13)), FARBE.dunkel);
      if (m.art === 'stuhl') teil(liste, g, drehe(box(0.38, 0.5, 0.04, 0, 0.72, -0.19)), FARBE.holz);
      koerper(g, m.x, m.z, 0.19, 0.19, fy, fy + 0.5, false, d);
      sitz(g, id, m.x, m.z, fy, 0.48, d, m.tisch ? 0.78 : null);
    } else if (m.art === 'bank') {
      teil(liste, g, drehe(box(m.l, 0.05, 0.3, 0, 0.455, 0)), FARBE.holz);
      for (const s of [-1, 1]) teil(liste, g, drehe(box(0.06, 0.43, 0.26, s * (m.l / 2 - 0.12), 0.215, 0)), FARBE.dunkel);
      koerper(g, m.x, m.z, m.l / 2, 0.15, fy, fy + 0.5, false, d);
      for (const s of [-1, 1]) sitz(g, s < 0 ? m.id || id : `${m.id || id}-b`, m.x + Math.cos(d) * s * m.l * 0.24, m.z - Math.sin(d) * s * m.l * 0.24, fy, 0.48, d, m.tisch ? 0.78 : null, m.x, m.z, m.l / 2);
    } else if (m.art === 'bett') {
      teil(liste, g, drehe(box(0.95, 0.34, 1.95, 0, 0.17, 0)), FARBE.dunkel);
      teil(liste, g, drehe(box(0.87, 0.12, 1.87, 0, 0.4, 0)), FARBE.stroh, 0.95);
      teil(liste, g, drehe(box(0.89, 0.05, 1.2, 0, 0.47, 0.32)), FARBE.decke);
      teil(liste, g, drehe(box(0.6, 0.08, 0.3, 0, 0.5, -0.72)), FARBE.stoff);
      koerper(g, m.x, m.z, 0.475, 0.975, fy, fy + 0.5, false, d);
      const l = welt(g, m.x, m.z);
      zielBei(g, 'bett', id, m.x, m.z, fy, m.x + m.seite * 0.82, m.z + 0.1, m.seite > 0 ? P / 2 : -P / 2, { r: 1.4, liege: { x: l.x, y: g.y0 + fy + 0.62, z: l.z, gier: g.dreh + d } });
    } else if (m.art === 'truhe') {
      teil(liste, g, drehe(box(0.9, 0.42, 0.5, 0, 0.21, 0)), FARBE.holz);
      for (const s of [-1, 1]) teil(liste, g, drehe(box(0.05, 0.44, 0.52, s * 0.3, 0.22, 0)), FARBE.eisen);
      koerper(g, m.x, m.z, 0.45, 0.25, fy, fy + 0.52, false, d);
      // Deckel: Scharnier an der hinteren Oberkante
      const h = welt(g, m.x - Math.sin(d) * 0.25, m.z - Math.cos(d) * 0.25), gr = new THREE.Group();
      gr.position.set(h.x, g.y0 + fy + 0.42, h.z); gr.rotation.y = g.dreh + d;
      gr.add(new THREE.Mesh(faerbe(box(0.92, 0.07, 0.52, 0, 0.035, 0.25), FARBE.dunkel), material));
      beweglich.add(gr);
      const o = { art: 'truhe', id, wert: 0, soll: 0, gruppe: gr, inhalt: [] };
      objekte.set(id, o);
      const m0 = welt(g, m.x, m.z);
      o.mitte = { x: m0.x, y: g.y0 + fy + 0.3, z: m0.z, gier: g.dreh + d };
      o.ziel = zielBei(g, 'truhe', id, m.x, m.z, fy, m.x + Math.sin(d) * 0.78, m.z + Math.cos(d) * 0.78, d + P, { obj: o, r: 1.3 });
      (g.truhen = g.truhen || []).push(o);
    } else if (m.art === 'herd') {
      beweglich.add(feuerstelle(liste, g, m.x, m.z, fy, id, true, (m.stock ? g.wandH : g.ober ? g.ober.hoehe - 0.15 : g.wandH - 0.1) - 0.35));
    }
  }

  // --- Wand mit Öffnungen: Sichtteile mit Aussparungen, Kollision nur mit Türlücke ---
  // seite: 'vorn' | 'hinten' | 'links' | 'rechts'; oeffnungen: [{ von, bis, unten, oben, tuer }]
  function wand(liste, g, seite, oeffnungen, farbe) {
    const w = g.w, H = g.wandH, quer = seite === 'vorn' || seite === 'hinten';
    const c = (quer ? g.t / 2 : g.b / 2) * (seite === 'vorn' || seite === 'rechts' ? 1 : -1) - Math.sign(seite === 'vorn' || seite === 'rechts' ? 1 : -1) * w / 2;
    const a0 = quer ? -g.b / 2 : -g.t / 2 + w, a1 = -a0;
    const stueck = (von, bis, y0, y1) => teil(liste, g, quer ? box(bis - von, y1 - y0, w, (von + bis) / 2, (y0 + y1) / 2, c) : box(w, y1 - y0, bis - von, c, (y0 + y1) / 2, (von + bis) / 2), farbe);
    const fest = (von, bis, y0, y1, decke) => (quer ? koerper(g, (von + bis) / 2, c, (bis - von) / 2, w / 2, y0, y1, decke) : koerper(g, c, (von + bis) / 2, w / 2, (bis - von) / 2, y0, y1, decke));
    const o = [...oeffnungen].sort((p, q) => p.von - q.von);
    let a = a0, k = a0;
    for (const f of o) {
      if (f.von > a) stueck(a, f.von, 0, H);
      if (f.unten > 0) stueck(f.von, f.bis, 0, f.unten);
      if (f.oben < H) stueck(f.von, f.bis, f.oben, H);
      a = f.bis;
      if (f.tuer) {
        fest(k, f.von, -0.3, H); k = f.bis;
        const sturz = g.ober ? g.ober.hoehe : H;
        fest(f.von, f.bis, f.oben, sturz, true);
        if (sturz < H) fest(f.von, f.bis, sturz, H);
      }
    }
    if (a < a1) stueck(a, a1, 0, H);
    fest(k, a1, -0.3, H);
  }

  // --- Dach: Satteldach mit First entlang der Längsseite, Giebel an den Schmalseiten ---
  function dach(g, giebelFarbe) {
    const H = g.wandH, steil = g.dach === 'stroh' ? 1.0 : 0.78, hub = (g.t / 2) * steil, ue = 0.4, al = Math.atan2(hub, g.t / 2);
    const s = Math.hypot(g.t / 2 + ue, hub + ue * Math.tan(al)), farbe = FARBE[g.dach];
    for (const v of [-1, 1]) {
      const q = new THREE.BoxGeometry(g.b + 0.7, 0.16, s).rotateX(v * al).translate(0, H + (hub - ue * Math.tan(al)) / 2 + 0.06, v * (g.t / 2 + ue) / 2);
      teil(aussen, g, q, farbe, 0.92 + 0.1 * (v + 1) / 2);
    }
    // Giebeldreiecke (von beiden Seiten sichtbar)
    for (const v of [-1, 1]) {
      const x = v * (g.b / 2 - 0.01), geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array([x, H, -g.t / 2, x, H, g.t / 2, x, H + hub, 0]), 3));
      geo.setAttribute('normal', new THREE.BufferAttribute(new Float32Array([v, 0, 0, v, 0, 0, v, 0, 0]), 3));
      geo.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(6), 2));
      geo.setIndex([0, 1, 2, 0, 2, 1]);
      teil(aussen, g, geo, giebelFarbe, 0.95);
    }
    g.first = H + hub;
  }

  // --- Tür (Drehtür an einem Scharnier), wert: Öffnung −1 … 1 (positiv: nach innen) ---
  function tuer(g) {
    const x = g.tuer.x, zc = g.t / 2 - g.w / 2, h = welt(g, x - T.breite / 2, zc), gr = new THREE.Group();
    gr.position.set(h.x, g.y0, h.z); gr.rotation.y = g.dreh;
    const blatt = new THREE.Mesh(faerbe(box(T.breite - 0.04, T.hoehe - 0.06, 0.06, T.breite / 2, (T.hoehe - 0.06) / 2 + 0.03, 0), FARBE.dunkel, 1.15), material);
    blatt.castShadow = true;
    gr.add(blatt, new THREE.Mesh(faerbe(box(0.05, 0.05, 0.14, T.breite - 0.12, 1.02, 0), FARBE.eisen), material));
    gruppe.add(gr);
    const id = `${g.id}-tuer`, o = { art: 'tuer', id, wert: 0, soll: 0, gruppe: gr, g, sperre: koerper(g, x, zc, T.breite / 2, 0.07, 0, T.hoehe) };
    // Griff in Weltkoordinaten (für die Hand)
    o.griff = (aus) => { const w = g.dreh + o.wert * T.winkel; return aus.set(h.x + Math.cos(w) * (T.breite - 0.12), g.y0 + 1.02, h.z - Math.sin(w) * (T.breite - 0.12)); };
    objekte.set(id, o);
    const p = welt(g, x, zc), a = welt(g, x, g.t / 2 + 0.72), b = welt(g, x, g.t / 2 - g.w - 0.72);
    o.ziel = ziel({ art: 'tuer', id, x: p.x, y: g.y0, z: p.z, r: 1.35, obj: o, anker: [{ x: a.x, z: a.z, gier: P + g.dreh, innen: false }, { x: b.x, z: b.z, gier: g.dreh, innen: true }] });
  }

  // --- Fensterladen: Öffnung in der Wand (nur sichtbar), Laden außen, Standpunkt innen ---
  function laden(g, l, nr, oeffnungen) {
    const fy = l.stock ? g.ober.hoehe : g.boden, n = { vorn: [0, 1], hinten: [0, -1], links: [-1, 0], rechts: [1, 0] }[l.seite];
    const quer = n[0] === 0, cx = quer ? l.pos : n[0] * g.b / 2, cz = quer ? n[1] * g.t / 2 : l.pos, phi = Math.atan2(n[0], n[1]);
    oeffnungen[l.seite].push({ von: l.pos - 0.3, bis: l.pos + 0.3, unten: fy + 1.0, oben: fy + 1.7 });
    const tx = Math.cos(phi), tz = -Math.sin(phi), h = welt(g, cx - tx * 0.3 + n[0] * 0.03, cz - tz * 0.3 + n[1] * 0.03), gr = new THREE.Group();
    gr.position.set(h.x, g.y0 + fy + 1.35, h.z); gr.rotation.y = g.dreh + phi;
    const blatt = new THREE.Mesh(faerbe(box(0.6, 0.7, 0.04, 0.3, 0, 0), FARBE.dunkel, 1.1), material);
    gr.add(blatt); gruppe.add(gr);
    const id = `${g.id}-laden-${nr}`, o = { art: 'laden', id, wert: 0, soll: 0, gruppe: gr, basis: g.dreh + phi };
    objekte.set(id, o);
    const ab = g.w + 0.42;
    o.ziel = zielBei(g, 'laden', id, cx - n[0] * g.w, cz - n[1] * g.w, fy, cx - n[0] * ab, cz - n[1] * ab, phi, { obj: o, r: 1.15, augen: g.y0 + fy + 1.4 });
  }

  // --- Gebäude ---
  function baue(d) {
    const g = { ...rahmen(d.x, d.z, d.dreh || 0), ...d, w: d.wand === 'stein' ? 0.3 : 0.25, boden: 0.04 };
    const wf = FARBE[d.wand], H = g.wandH;
    g.ix = g.b / 2 - g.w; g.iz = g.t / 2 - g.w;
    if (d.art === 'schmiede') return baueSchmiede(g);
    const oeff = { vorn: [], hinten: [], links: [], rechts: [] };
    if (!d.begehbar) {
      // Geschlossener Baukörper: ein Kollisionskörper, Tür nur als Form
      teil(aussen, g, box(g.b, H, g.t, 0, H / 2, 0), wf);
      koerper(g, 0, 0, g.b / 2, g.t / 2, -0.3, H);
      if (d.tuer) teil(aussen, g, box(d.art === 'scheune' ? 1.9 : T.breite, d.art === 'scheune' ? 2.2 : T.hoehe, 0.08, d.tuer.x, (d.art === 'scheune' ? 2.2 : T.hoehe) / 2, g.t / 2 + 0.02), FARBE.dunkel, 1.1);
      for (const [x, z] of [[-0.9, 1], [1.4, -1]]) if (d.art === 'haus') teil(aussen, g, box(0.6, 0.7, 0.07, x * g.b / 4, 1.35, z * (g.t / 2 + 0.01)), FARBE.dunkel, 1.05);
    } else {
      oeff.vorn.push({ von: d.tuer.x - T.breite / 2, bis: d.tuer.x + T.breite / 2, unten: 0, oben: T.hoehe, tuer: true });
      (d.laeden || []).forEach((l, i) => laden(g, l, i, oeff));
      for (const s of Object.keys(oeff)) wand(aussen, g, s, oeff[s], wf);
      tuer(g);
      baueInnen(g);
    }
    // Pfosten (Pfostenbau) bzw. Eckquader
    if (d.wand !== 'stein') for (const sx of [-1, 1]) for (const sz of [-1, 1]) for (let i = 0; i < 2; i++) {
      const x = i ? sx * (g.b / 2 - 0.02) * 0.34 : sx * (g.b / 2 - 0.06), z = sz * (g.t / 2 - 0.06);
      teil(aussen, g, box(0.2, H, 0.2, x, H / 2, z + (i ? sz * 0.05 : 0)), FARBE.dunkel);
    }
    dach(g, wf);
    if (d.art === 'kapelle') {
      // Dachreiter mit Kreuz über dem Westgiebel, Kreuz am Giebel
      teil(aussen, g, box(0.9, 1.1, 0.9, 0, g.first + 0.35, g.t / 2 - 1.2), FARBE.holz);
      teil(aussen, g, new THREE.ConeGeometry(0.8, 1.0, 4).rotateY(P / 4).translate(0, g.first + 1.4, g.t / 2 - 1.2), FARBE.schindel);
      teil(aussen, g, box(0.07, 0.7, 0.07, 0, g.first + 2.2, g.t / 2 - 1.2), FARBE.dunkel);
      teil(aussen, g, box(0.4, 0.07, 0.07, 0, g.first + 2.3, g.t / 2 - 1.2), FARBE.dunkel);
      for (const z of [-2.5, 0, 2.5]) for (const s of [-1, 1]) teil(aussen, g, box(0.06, 1.1, 0.4, s * (g.b / 2 + 0.01), 2.1, z), FARBE.wasser, 1.4);
    }
    return g;
  }

  // Innenraum: Boden, Decken, Treppe, Leiter, Möbel (eigenes Netz, nur in der Nähe sichtbar)
  function baueInnen(g) {
    const liste = [], beweglich = new THREE.Group(), H = g.wandH;
    g.innenGruppe = beweglich;
    teil(liste, g, box(g.ix * 2, 0.04, g.iz * 2, 0, 0.02, 0), g.wand === 'stein' ? FARBE.steinDunkel : FARBE.erde, 1);
    koerper(g, 0, 0, g.ix, g.iz, -0.3, g.boden);
    // Decke unter dem Dach (hält auch die Kamera im Raum)
    teil(liste, g, box(g.ix * 2, 0.1, g.iz * 2, 0, H - 0.05, 0), FARBE.boden, 0.9);
    koerper(g, 0, 0, g.ix, g.iz, H - 0.1, H + 0.1, true);
    if (g.ober) {
      // Geschossdecke mit Öffnung (Treppe oder Leiter): vier Felder um die Luke
      const o = g.ober, l = o.luke, y = o.hoehe;
      for (const [x0, x1, z0, z1] of [[-g.ix, l.x0, -g.iz, g.iz], [l.x1, g.ix, -g.iz, g.iz], [l.x0, l.x1, l.z1, g.iz], [l.x0, l.x1, -g.iz, l.z0]]) {
        if (x1 - x0 < 0.02 || z1 - z0 < 0.02) continue;
        teil(liste, g, box(x1 - x0, 0.15, z1 - z0, (x0 + x1) / 2, y - 0.075, (z0 + z1) / 2), FARBE.boden);
        koerper(g, (x0 + x1) / 2, (z0 + z1) / 2, (x1 - x0) / 2, (z1 - z0) / 2, y - 0.15, y, true);
      }
      if (o.gelaender) {
        teil(liste, g, box(l.x1 - l.x0, 0.06, 0.06, (l.x0 + l.x1) / 2, y + 0.9, l.z1 + 0.05), FARBE.dunkel);
        for (let x = l.x0 + 0.05; x < l.x1; x += 0.7) teil(liste, g, box(0.06, 0.9, 0.06, x, y + 0.45, l.z1 + 0.05), FARBE.dunkel);
        koerper(g, (l.x0 + l.x1) / 2, l.z1 + 0.05, (l.x1 - l.x0) / 2, 0.05, y, y + 0.95);
      }
    }
    if (g.treppe) {
      const t = g.treppe;
      for (let i = 0; i < t.stufen; i++) {
        const x = t.x - (i + 0.5) * t.auftritt, h = (i + 1) * t.steigung;
        teil(liste, g, box(t.auftritt, h, t.breite, x, h / 2, t.z), FARBE.stein, 0.9 + 0.08 * (i % 2));
        koerper(g, x, t.z, t.auftritt / 2, t.breite / 2, -0.3, h);
      }
    }
    if (g.leiter) {
      // Leiter: zwei Holme, Sprossen im festen Abstand; sie ragt über die Luke hinaus
      const L = g.leiter, y1 = g.ober.hoehe, dx = L.x1 - L.x0, n = Math.hypot(dx, y1), ux = dx / n, uy = y1 / n, lang = n + 0.7, S = CONFIG.interaktion.sprosse;
      for (const s of [-1, 1]) teil(liste, g, new THREE.BoxGeometry(0.06, lang, 0.06).rotateZ(Math.atan2(-ux, uy)).translate(L.x0 + ux * lang / 2, uy * lang / 2, L.z + s * 0.23), FARBE.dunkel);
      for (let a = S; a < lang - 0.1; a += S) teil(liste, g, box(0.04, 0.04, 0.46, L.x0 + ux * a, uy * a, L.z), FARBE.holz);
      const u = welt(g, L.x0, L.z), o = welt(g, L.x1, L.z), st = welt(g, L.obenX, L.z), fu = welt(g, L.x0 + 0.42, L.z), gier = Math.atan2(-1, 0) + g.dreh;
      const daten = { unten: { x: u.x, y: g.y0 + g.boden, z: u.z }, oben: { x: o.x, y: g.y0 + y1, z: o.z }, stand: { x: st.x, y: g.y0 + y1, z: st.z }, fuss: { x: fu.x, y: g.y0 + g.boden, z: fu.z }, gier };
      ziel({ art: 'leiter', id: `${g.id}-leiter-unten`, x: u.x, y: g.y0, z: u.z, r: 1.3, leiter: daten, ende: 'unten' });
      ziel({ art: 'leiter', id: `${g.id}-leiter-oben`, x: o.x, y: g.y0 + y1, z: o.z, r: 1.4, leiter: daten, ende: 'oben' });
    }
    (g.moebel || []).forEach((m, i) => moebel(liste, g, m, i, beweglich));
    const netz = new THREE.Mesh(mergeGeometries(liste), material);
    netz.receiveShadow = true;
    beweglich.add(netz);
    gruppe.add(beweglich);
    for (const q of liste) q.dispose();
  }

  // Schmiede: Rückwand und Seitenwände, offene Vorderseite, Esse, Amboss, Trog
  function baueSchmiede(g) {
    const H = g.wandH, S = D.schmiede;
    teil(aussen, g, box(g.b, H, g.w, 0, H / 2, -g.t / 2 + g.w / 2), FARBE.holz); koerper(g, 0, -g.t / 2 + g.w / 2, g.b / 2, g.w / 2, -0.3, H);
    for (const s of [-1, 1]) {
      teil(aussen, g, box(g.w, H, g.t * 0.6, s * (g.b / 2 - g.w / 2), H / 2, -g.t * 0.2), FARBE.holz); koerper(g, s * (g.b / 2 - g.w / 2), -g.t * 0.2, g.w / 2, g.t * 0.3, -0.3, H);
      teil(aussen, g, box(0.2, H, 0.2, s * (g.b / 2 - 0.1), H / 2, g.t / 2 - 0.1), FARBE.dunkel); rund(g, s * (g.b / 2 - 0.1), g.t / 2 - 0.1, 0.14, H);
    }
    // Esse (gemauerter Tisch mit Glut), Amboss auf einem Holzklotz, Wassertrog
    teil(aussen, g, box(1.2, 0.8, 0.9, S.esse.x, 0.4, S.esse.z), FARBE.steinDunkel); koerper(g, S.esse.x, S.esse.z, 0.6, 0.45, -0.3, 0.8);
    teil(aussen, g, walze(0.24, 0.27, 0.55, S.amboss.x, 0.275, S.amboss.z, 8), FARBE.dunkel);
    teil(aussen, g, box(0.46, 0.14, 0.16, S.amboss.x, 0.62, S.amboss.z), FARBE.eisen); teil(aussen, g, box(0.2, 0.1, 0.12, S.amboss.x, 0.52, S.amboss.z), FARBE.eisen);
    rund(g, S.amboss.x, S.amboss.z, 0.3, 0.7);
    teil(aussen, g, box(0.9, 0.4, 0.4, 1.8, 0.2, -1.4), FARBE.dunkel); koerper(g, 1.8, -1.4, 0.45, 0.2, -0.3, 0.5);
    dach(g, FARBE.holz);
    const p = welt(g, S.esse.x, S.esse.z), flamme = new THREE.Group();
    flamme.position.set(p.x, g.y0 + 0.8, p.z);
    const a = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.36, 6).translate(0, 0.18, 0), new THREE.MeshBasicMaterial({ color: 0xff8a30 }));
    const b = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.22, 5).translate(0, 0.11, 0), new THREE.MeshBasicMaterial({ color: 0xffd27a }));
    flamme.add(a, b); gruppe.add(flamme);
    const f = { id: 'esse', x: p.x, y: g.y0 + 1.0, z: p.z, innen: false, deckeY: Infinity, flamme, aussen: a, kern: b, versatz: 4.2 };
    feuer.push(f);
    ziel({ art: 'feuer', id: 'esse', x: p.x, y: g.y0, z: p.z, r: 1.6, feuer: f });
    const am = welt(g, S.amboss.x, S.amboss.z), st = welt(g, S.stand.x, S.stand.z);
    g.amboss = { x: am.x, y: g.y0 + 0.7, z: am.z }; g.stand = { x: st.x, z: st.z, gier: S.stand.gier + g.dreh };
    return g;
  }

  // --- Außenanlagen ---
  let brunnen = null;
  function baueAussen(o) {
    const g = rahmen(o.x, o.z, o.dreh || 0);
    g.id = o.id || o.art; g.boden = 0;
    if (o.art === 'feuer') gruppe.add(feuerstelle(aussen, g, 0, 0, 0, o.id, false));
    else if (o.art === 'stamm') {
      teil(aussen, g, new THREE.CylinderGeometry(0.22, 0.24, 1.5, 9).rotateZ(P / 2).translate(0, 0.22, 0), FARBE.dunkel, 1.1);
      koerper(g, 0, 0, 0.75, 0.2, -0.3, 0.5);
      sitz(g, o.id, 0, 0, 0, 0.46, 0, null, 0, 0, 0.75);
    } else if (o.art === 'bank') moebel(aussen, { ...g, id: 'aussen' }, { art: 'bank', id: o.id, x: 0, z: 0, dreh: 0, l: o.l }, 0, gruppe);
    else if (o.art === 'holzstoss') {
      for (let r = 0; r < 4; r++) for (let i = 0; i < 6 - r; i++) teil(aussen, g, new THREE.CylinderGeometry(0.09, 0.09, 0.9, 6).rotateX(P / 2).translate(-0.5 + i * 0.2 + r * 0.1, 0.1 + r * 0.17, 0), FARBE.holz);
      koerper(g, 0, 0, 0.62, 0.46, -0.3, 0.75);
    } else if (o.art === 'zaun') {
      for (let z = -o.l / 2; z <= o.l / 2 + 0.01; z += o.l / Math.round(o.l / 1.6)) teil(aussen, g, box(0.1, 1.1, 0.1, 0, 0.5, z), FARBE.dunkel);
      for (const y of [0.45, 0.85]) teil(aussen, g, box(0.06, 0.09, o.l + 0.1, 0.06, y, 0), FARBE.holz);
      koerper(g, 0, 0, 0.07, o.l / 2, -0.3, 0.95);
    } else if (o.art === 'brunnen') {
      teil(aussen, g, walze(0.75, 0.8, 0.8, 0, 0.4, 0, 12), FARBE.stein);
      teil(aussen, g, walze(0.58, 0.58, 0.02, 0, 0.81, 0, 12), FARBE.wasser, 1);
      for (const s of [-1, 1]) teil(aussen, g, box(0.12, 2.0, 0.12, s * 0.85, 1.0, 0), FARBE.dunkel);
      teil(aussen, g, box(1.9, 0.12, 0.12, 0, 2.0, 0), FARBE.dunkel);
      teil(aussen, g, new THREE.CylinderGeometry(0.07, 0.07, 1.5, 6).rotateZ(P / 2).translate(0, 1.75, 0), FARBE.holz);
      rund(g, 0, 0, 0.82, 1.0);
      const eimer = new THREE.Group(), seil = new THREE.Mesh(faerbe(walze(0.012, 0.012, 1, 0, 0.5, 0, 4), FARBE.stoff), material);
      eimer.add(new THREE.Mesh(faerbe(walze(0.15, 0.12, 0.26, 0, 0.13, 0, 8), FARBE.holz), material));
      eimer.position.set(g.wx, g.y0 + 0.86, g.wz); seil.position.copy(eimer.position);
      gruppe.add(eimer, seil);
      brunnen = { eimer, seil, oben: g.y0 + 1.75, ruhe: g.y0 + 0.86, tief: g.y0 + 0.2, x: g.wx, z: g.wz };
      setzeEimer(brunnen.ruhe);
      zielBei(g, 'brunnen', 'brunnen', 0, 0, 0, 0, 1.22, P, { r: 1.7, brunnen });
    }
  }
  function setzeEimer(y) {
    brunnen.eimer.position.y = y; brunnen.seil.position.y = y + 0.26; brunnen.seil.scale.y = Math.max(0.01, brunnen.oben - y - 0.26);
  }

  const gebaeude = D.gebaeude.map(baue);
  D.aussen.forEach(baueAussen);
  const netz = new THREE.Mesh(mergeGeometries(aussen), material);
  netz.castShadow = true; netz.receiveShadow = true;
  gruppe.add(netz);
  for (const q of aussen) q.dispose();

  // --- Gegenstände zum Aufheben ---
  const sachGeo = {
    brot: () => faerbe(new THREE.SphereGeometry(0.13, 8, 5).scale(1, 0.55, 0.75).translate(0, 0.07, 0), 0x9a6a36),
    krug: () => mergeGeometries([faerbe(walze(0.07, 0.09, 0.2, 0, 0.1, 0, 8), 0x8c5a3c), faerbe(walze(0.05, 0.07, 0.07, 0, 0.235, 0, 8), 0x7a4c32)]),
    apfel: () => faerbe(new THREE.SphereGeometry(0.045, 7, 5).translate(0, 0.045, 0), 0xa83a2a),
    holzscheit: () => faerbe(new THREE.CylinderGeometry(0.06, 0.06, 0.42, 6).rotateZ(P / 2).translate(0, 0.06, 0), 0x7d5b39),
    messer: () => mergeGeometries([faerbe(box(0.16, 0.012, 0.03, 0.08, 0.012, 0), 0xb9bcc2), faerbe(box(0.1, 0.022, 0.026, -0.05, 0.012, 0), 0x4f3a26)]),
    seil: () => faerbe(new THREE.TorusGeometry(0.14, 0.028, 5, 12).rotateX(P / 2).translate(0, 0.03, 0), 0xb6a47a),
    beutel: () => mergeGeometries([faerbe(new THREE.SphereGeometry(0.09, 7, 5).scale(1, 0.85, 1).translate(0, 0.075, 0), 0x6e5238), faerbe(new THREE.ConeGeometry(0.045, 0.07, 6).translate(0, 0.17, 0), 0x5a432e)]),
  };
  const sachFormen = {}, sachen = [], sachGruppe = new THREE.Group();
  gruppe.add(sachGruppe);
  let abgelegtNr = 0;
  function neueSache(id, art, x, y, z, fest, truhe = null) {
    const netzS = new THREE.Mesh(sachFormen[art] || (sachFormen[art] = sachGeo[art]()), material);
    netzS.position.set(x, y, z); netzS.rotation.y = (sachen.length * 2.4) % 6.28;
    sachGruppe.add(netzS);
    const s = { id, art, x, y, z, fest, truhe, netz: netzS, da: true };
    s.ziel = ziel({ art: 'sache', id, x, y, z, r: 1.25, sache: s, aktiv: !truhe });
    netzS.visible = !truhe;
    sachen.push(s);
    return s;
  }
  for (const d of D.sachen) {
    let x, y, z, truhe = null;
    if (d.haus) {
      const g = gebaeude.find((q) => q.id === d.haus);
      if (d.in !== undefined) {
        truhe = g.truhen[d.in];
        const n = truhe.inhalt.length, m = truhe.mitte;
        x = m.x + Math.cos(m.gier) * (n * 0.3 - 0.2); z = m.z - Math.sin(m.gier) * (n * 0.3 - 0.2); y = m.y - 0.12;
      } else { const p = welt(g, d.x, d.z); x = p.x; z = p.z; y = g.y0 + (d.stock ? g.ober.hoehe : g.boden) + d.y; }
    } else if (d.wx !== undefined) { x = d.wx; z = d.wz; y = gelaende.hoehe(x, z); } else { x = M.x + d.x; z = M.z + d.z; y = gelaende.hoehe(x, z); }
    const s = neueSache(d.id, d.art, x, y, z, true, truhe);
    if (truhe) truhe.inhalt.push(s);
  }
  // Gegenstand aus der Welt nehmen (true: war vorhanden)
  function nimmSache(s) {
    if (!s.da) return false;
    s.da = false; s.netz.visible = false; s.ziel.aktiv = false;
    if (!s.fest) { sachGruppe.remove(s.netz); ziele.splice(ziele.indexOf(s.ziel), 1); sachen.splice(sachen.indexOf(s), 1); }
    return true;
  }
  // Gegenstand in der Welt ablegen (Ringpuffer: der älteste abgelegte verschwindet)
  function legeSache(art, x, y, z) {
    if (!SACHEN[art]) return null;
    const abgelegt = sachen.filter((s) => !s.fest && s.da);
    if (abgelegt.length >= K.abgelegtMax) nimmSache(abgelegt[0]);
    return neueSache(`a-${++abgelegtNr}`, art, x, y, z, false);
  }

  // --- Türen, Läden, Truhen: öffnen und schließen ---
  function stelle(o) {
    if (o.art === 'tuer') { o.gruppe.rotation.y = o.g.dreh + o.wert * T.winkel; o.sperre.aus = Math.abs(o.wert) > 0.25; }
    else if (o.art === 'laden') o.gruppe.rotation.y = o.basis - o.wert * K.ladenWinkel;
    else { o.gruppe.rotation.x = -o.wert * K.truheWinkel; for (const s of o.inhalt) if (s.da) { s.ziel.aktiv = o.wert > 0.6; s.netz.visible = o.wert > 0.15; } }
  }
  function setzeOffen(id, soll, sofort = false) {
    const o = objekte.get(id);
    if (!o) return false;
    if (o.soll !== soll && !sofort) ereignis(o.art, { x: o.gruppe.position.x, z: o.gruppe.position.z, auf: soll !== 0 });
    o.soll = soll;
    if (sofort) { o.wert = soll; stelle(o); }
    return true;
  }

  // In welchem begehbaren Gebäude liegt der Punkt? (null: im Freien)
  function innen(x, z) {
    if ((x - M.x) ** 2 + (z - M.z) ** 2 > (D.radius + 6) ** 2) return null;
    for (const g of gebaeude) {
      if (!g.begehbar) continue;
      const l = lokal(g, x, z);
      if (Math.abs(l.x) < g.ix + 0.04 && Math.abs(l.z) < g.iz + 0.04) return g;
    }
    return null;
  }
  // Wärme des nächsten Feuers an dieser Stelle (0 … 1) und sein Abstand
  const nahe = { waerme: 0, abstand: Infinity, feuer: null };
  function feuerBei(x, y, z) {
    nahe.waerme = 0; nahe.abstand = Infinity; nahe.feuer = null;
    for (const f of feuer) {
      if (Math.abs(f.y - y) > 2.2) continue;
      const d = Math.hypot(f.x - x, f.z - z);
      if (d < nahe.abstand) { nahe.abstand = d; nahe.feuer = f; }
    }
    if (nahe.feuer) nahe.waerme = Math.max(0, Math.min(1, (K.feuer.waermeRadius - nahe.abstand) / (K.feuer.waermeRadius - 1)));
    return nahe;
  }

  // --- Licht der Feuer (fester Vorrat, damit keine Shader neu übersetzt werden) und Rauch ---
  const lichter = [];
  for (let i = 0; i < K.lichterMax; i++) { const l = new THREE.PointLight(K.feuer.farbe, 0, K.feuer.reichweite, K.feuer.abfall); l.userData.f = null; lichter.push(l); gruppe.add(l); }
  const RJ = K.rauchJeFeuerMax, rauch = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.2, 0), new THREE.MeshLambertMaterial({ color: 0x9a958c, transparent: true, opacity: 0.3, depthWrite: false }), feuer.length * RJ);
  rauch.frustumCulled = false; rauch.count = feuer.length * RJ;
  gruppe.add(rauch);
  const mat = new THREE.Matrix4(), qI = new THREE.Quaternion(), sk = new THREE.Vector3(), ps = new THREE.Vector3();
  let stufe = K.stufen.mittel, zeit = 0, lichtUhr = 0, warNah = true;
  const nachNaehe = [...feuer];

  // o: { kamera (Position), figur (Position), windRichtung, windStaerke }
  function aktualisiere(dt, o) {
    zeit += dt;
    const fern = Math.hypot(o.kamera.x - M.x, o.kamera.z - M.z);
    const nah = fern < K.aktivRadius;
    // Türen, Läden und Truhen bewegen sich immer zu Ende (auch für Tests ohne Kamera)
    for (const q of objekte.values()) {
      if (q.wert === q.soll) continue;
      const rate = dt / (q.art === 'tuer' ? T.dauer : q.art === 'laden' ? K.ladenDauer : K.truheDauer), d = q.soll - q.wert;
      q.wert = Math.abs(d) <= rate ? q.soll : q.wert + Math.sign(d) * rate;
      stelle(q);
    }
    if (!nah) {
      if (warNah) { warNah = false; for (const l of lichter) l.intensity = 0; rauch.visible = false; for (const g of gebaeude) if (g.innenGruppe) g.innenGruppe.visible = false; }
      return;
    }
    warNah = true; rauch.visible = true;
    for (const g of gebaeude) if (g.innenGruppe) g.innenGruppe.visible = Math.hypot(o.figur.x - g.wx, o.figur.z - g.wz) < K.innenSicht;
    // Flammen flackern; die nächsten Feuer erhalten ein Licht
    lichtUhr -= dt;
    if (lichtUhr <= 0) {
      lichtUhr = 0.6;
      nachNaehe.sort((a, b) => (a.x - o.kamera.x) ** 2 + (a.z - o.kamera.z) ** 2 - (b.x - o.kamera.x) ** 2 - (b.z - o.kamera.z) ** 2);
      lichter.forEach((l, i) => { const f = i < stufe.lichter ? nachNaehe[i] : null; if (l.userData.f !== f) { l.userData.f = f; if (f) l.position.set(f.x, f.y + 0.35, f.z); } });
    }
    for (const f of feuer) {
      const t = zeit * K.feuer.flackerTempo + f.versatz;
      f.flackern = 1 + K.feuer.flackern * (0.55 * Math.sin(t) + 0.3 * Math.sin(t * 2.31 + 1.3) + 0.15 * Math.sin(t * 5.17 + 0.4));
      f.aussen.scale.set(f.flackern, 0.8 + (f.flackern - 1) * 2.4 + 0.12 * Math.sin(t * 1.7), f.flackern);
      f.kern.scale.y = 0.9 + 0.25 * Math.sin(t * 2.1 + 1);
    }
    for (const l of lichter) l.intensity = l.userData.f ? K.feuer.staerke * l.userData.f.flackern : 0;
    // Rauch: steigt auf und zieht mit dem Wind (im Haus nur bis unter die Decke)
    const wx = Math.sin(o.windRichtung) * o.windStaerke, wz = Math.cos(o.windRichtung) * o.windStaerke;
    feuer.forEach((f, fi) => {
      const hoch = Math.min(K.rauchHoehe, f.deckeY - f.y);
      for (let i = 0; i < RJ; i++) {
        const t = (zeit * K.rauchTempo + i / stufe.rauch + f.versatz * 0.37) % 1, an = i < stufe.rauch;
        const zug = f.innen ? 0 : t * t * K.rauchWind, s = an ? (0.5 + 1.7 * t) * Math.min(1, t * 8) * Math.min(1, (1 - t) * 4) * (f.innen ? 0.6 : 1) : 0;
        ps.set(f.x + wx * zug + Math.sin(t * 7 + i * 2.1) * 0.12, f.y + 0.4 + t * hoch, f.z + wz * zug + Math.cos(t * 6 + i * 1.7) * 0.12);
        rauch.setMatrixAt(fi * RJ + i, mat.compose(ps, qI, sk.setScalar(Math.max(0.0001, s))));
      }
    });
    rauch.instanceMatrix.needsUpdate = true;
  }

  // --- Spielstand: geöffnete Türen, Läden und Truhen, aufgehobene und abgelegte Gegenstände ---
  function lies() {
    const offen = {};
    for (const o of objekte.values()) if (o.soll !== 0) offen[o.id] = o.soll;
    return {
      offen, genommen: sachen.filter((s) => s.fest && !s.da).map((s) => s.id),
      abgelegt: sachen.filter((s) => !s.fest && s.da).map((s) => [s.art, +s.x.toFixed(2), +s.y.toFixed(2), +s.z.toFixed(2)]),
    };
  }
  function wende(d = {}) {
    for (const o of objekte.values()) setzeOffen(o.id, 0, true);
    for (const [id, w] of Object.entries(d.offen && typeof d.offen === 'object' ? d.offen : {})) setzeOffen(id, Math.max(-1, Math.min(1, Number(w) || 0)), true);
    for (let i = sachen.length - 1; i >= 0; i--) {
      const s = sachen[i];
      if (!s.fest) { s.da = true; nimmSache(s); } else { s.da = true; s.netz.visible = !s.truhe; s.ziel.aktiv = !s.truhe; }
    }
    const weg = new Set(Array.isArray(d.genommen) ? d.genommen : []);
    for (const s of sachen) if (weg.has(s.id)) nimmSache(s);
    for (const a of Array.isArray(d.abgelegt) ? d.abgelegt.slice(0, K.abgelegtMax) : []) if (Array.isArray(a) && SACHEN[a[0]] && a.slice(1).every(Number.isFinite)) legeSache(a[0], a[1], a[2], a[3]);
    for (const o of objekte.values()) stelle(o);
  }

  const ankunft = { x: M.x + D.ankunft.x, z: M.z + D.ankunft.z, gier: D.ankunft.gier };
  return {
    gruppe, daten: D, gebaeude, ziele, feuer, objekte, sachen, sitze, brunnen, ankunft, welt, lokal,
    innen, feuerBei, aktualisiere, setzeOffen, setzeEimer, nimmSache, legeSache, lies, wende,
    setzeQualitaet(name) { stufe = K.stufen[name] || K.stufen.mittel; },
    get stufe() { return stufe; },
  };
}
