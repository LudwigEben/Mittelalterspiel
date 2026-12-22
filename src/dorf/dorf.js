// Dorf (Stufe 4a): Gebäude, Innenräume, Türen, Fensterläden, Truhen, Feuerstellen, Brunnen und Gegenstände
// zum Aufheben. Alles sind prozedurale Platzhalterformen aus den Dorfdaten (daten/dorf.js).
// Leistung: Die festen Teile liegen in einem einzigen Netz, jeder Innenraum in einem eigenen, das nur in der
// Nähe sichtbar ist; Feuer, Rauch und bewegliche Teile werden nur in der Nähe des Dorfs berechnet.
import * as THREE from 'three';
import { stattleKircheAus } from './kirche.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { CONFIG } from '../config.js';
import { SACHEN } from '../daten/gegenstaende.js';
import { belege, vierecke, erzeugeDorfMaterial } from './flaechen.js';
import { baueHausrat } from './hausrat.js';
import { hyp } from '../kern/mathe.js';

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
  // Zwei Materialien: außen mit Wetter (Schnee, Nässe), innen ohne. Flächen mit dem Namen einer Lage
  // (daten/dorfflaechen.js) tragen auf den Stufen mit Texturen deren Bild, sonst ihre Farbe.
  const O = CONFIG.dorfoptik, matAussen = erzeugeDorfMaterial('aussen'), matInnen = erzeugeDorfMaterial('innen'), material = matInnen;
  const rauchloecher = [], schein = [], troege = [];
  // (Etappe M6: Lagen der Läden und der üblichen Türen für die gemeinsamen Netze; Form der üblichen Tür)
  const ladenLagen = [], tuerLagen = [];
  let tuerForm = null, ladenNetz = null, tuerNetz = null;

  // --- Hilfen: Formen in Gebäudekoordinaten, Lage in der Welt ---
  const box = (sx, sy, sz, x, y, z, ry = 0) => { const q = new THREE.BoxGeometry(sx, sy, sz); if (ry) q.rotateY(ry); return q.translate(x, y, z); };
  const walze = (r0, r1, h, x, y, z, n = 8) => new THREE.CylinderGeometry(r0, r1, h, n).translate(x, y, z);
  // lose Teile (Gegenstände, Deckel, Eimer): Farbe oder Lage, ohne Wetter
  const faerbe = (geo, farbe, ton = 1, o = {}) => belege(geo, farbe, ton, { geschuetzt: true, hoch: 2, ...o });
  const halbrund = (r, tief) => new THREE.CylinderGeometry(r, r, tief, 9, 1, false, -P / 2, P).rotateX(-P / 2);    // Scheibe in der x-y-Ebene, oben rund
  const kuppel = (r, n = 9) => new THREE.SphereGeometry(r, n, 5, 0, 2 * P, 0, P / 2);
  let zaehler = 0;
  const ton = () => { const r = Math.sin(++zaehler * 12.9898) * 43758.5453; return 0.9 + 0.2 * (r - Math.floor(r)); };
  // Form aus Gebäudekoordinaten in die Welt setzen und in eine Liste (Netz) aufnehmen
  // (farbe: Name einer Lage oder Farbwert; o: Angaben zur Belegung, siehe belege() in flaechen.js)
  function teil(liste, g, geo, farbe, t = ton(), o = {}) {
    setze(liste, g, belege(geo, farbe, t, { versatz: g.uv, geschuetzt: liste !== aussen, ...o }));
  }
  function setze(liste, g, geo) { geo.rotateY(g.dreh); geo.translate(g.wx, g.y0, g.wz); liste.push(geo); }
  // Nächtlicher Schein: leuchtende Fläche (Ecken in Gebäudekoordinaten, Helligkeit je Ecke) für das Netz, das die
  // Erweiterung dorfoptik bei Dunkelheit einblendet (Türritzen, Ladenritzen, Rauchloch)
  function leuchte(g, ecken, hell) {
    const geo = vierecke([{ ecken, aus: [0, 1, 0] }]), c = new Float32Array(ecken.length * 3);
    hell.forEach((h, i) => { c[i * 3] = h; c[i * 3 + 1] = h * 0.58; c[i * 3 + 2] = h * 0.22; });
    geo.setAttribute('color', new THREE.BufferAttribute(c, 3));
    setze(schein, g, geo);
  }
  // Ritzen einer Tür (unten und an der Schlossseite) und der Lichtfleck davor
  function tuerschein(g, x, zs) {
    const b = T.breite / 2, th = T.hoehe, za = g.t / 2 + 0.04;
    leuchte(g, [[x - b + 0.02, 0.056, zs], [x + b - 0.02, 0.056, zs], [x + b - 0.02, 0.09, zs], [x - b + 0.02, 0.09, zs]], [0.9, 0.9, 0.9, 0.9]);
    leuchte(g, [[x + b - 0.04, 0.09, zs], [x + b - 0.014, 0.09, zs], [x + b - 0.014, th - 0.05, zs], [x + b - 0.04, th - 0.05, zs]], [0.8, 0.8, 0.45, 0.45]);
    leuchte(g, [[x - b, 0.03, za], [x + b, 0.03, za], [x + b + 0.45, 0.03, za + 1.5], [x - b - 0.45, 0.03, za + 1.5]], [0.42, 0.42, 0, 0]);
  }
  // Ritzen eines geschlossenen Ladens: Mitte (cx, cz) auf der Wandfläche, Normale n, Unterkante der Öffnung y
  function ladenschein(g, cx, cz, n, y) {
    const tx = n[1], tz = -n[0], p = (a, h) => [cx + tx * a + n[0] * 0.058, y + h, cz + tz * a + n[1] * 0.058];
    leuchte(g, [p(-0.28, 0.004), p(0.28, 0.004), p(0.28, 0.026), p(-0.28, 0.026)], [0.75, 0.75, 0.75, 0.75]);
    leuchte(g, [p(0.278, 0.03), p(0.298, 0.03), p(0.298, 0.69), p(0.278, 0.69)], [0.7, 0.7, 0.4, 0.4]);
  }
  const welt = (g, lx, lz) => ({ x: g.wx + lx * g.cos + lz * g.sin, z: g.wz - lx * g.sin + lz * g.cos });
  const lokal = (g, x, z) => { const dx = x - g.wx, dz = z - g.wz; return { x: dx * g.cos - dz * g.sin, z: dx * g.sin + dz * g.cos }; };
  function koerper(g, lx, lz, hx, hz, y0, y1, decke = false, dreh = 0) {
    const w = welt(g, lx, lz);
    return physik.quader({ x: w.x, z: w.z, y0: g.y0 + y0, y1: g.y0 + y1, hx, hz, dreh: g.dreh + dreh, cannonKoerper: false, decke });
  }
  function rund(g, lx, lz, r, y1) { const w = welt(g, lx, lz); return physik.zylinder({ x: w.x, z: w.z, r, y0: g.y0 - 0.3, y1: g.y0 + y1 }); }
  const rahmen = (x, z, dreh = 0) => { const wx = M.x + x, wz = M.z + z; return { wx, wz, dreh, cos: Math.cos(dreh), sin: Math.sin(dreh), y0: gelaende.hoehe(wx, wz), uv: [((x * 0.37) % 1 + 1) % 1, ((z * 0.23) % 1 + 1) % 1] }; };
  function ziel(z) { z.aktiv = z.aktiv ?? true; ziele.push(z); return z; }
  // Ziel in Gebäudekoordinaten: Lage (lx, lz), Standpunkt (ax, az), Blickrichtung (lokal)
  function zielBei(g, art, id, lx, lz, fy, ax, az, gierLokal, mehr = {}) {
    const p = welt(g, lx, lz), a = welt(g, ax, az);
    return ziel({ art, id, x: p.x, y: g.y0 + fy, z: p.z, ax: a.x, az: a.z, gier: gierLokal + g.dreh, r: 1.25, ...mehr });
  }

  // --- Feuerstelle ---
  function feuerstelle(liste, g, lx, lz, fy, id, innen, deckeY = Infinity) {
    teil(liste, g, walze(0.55, 0.6, 0.12, lx, fy + 0.06, lz, 9), 'stein', ton(), { eigen: [1.6, 0.1], toenung: 0xc4c0b8 });
    teil(liste, g, walze(0.36, 0.36, 0.02, lx, fy + 0.13, lz, 8), FARBE.asche, 1);
    for (let i = 0; i < 3; i++) teil(liste, g, box(0.09, 0.09, 0.62, lx, fy + 0.18, lz, i * 2.1 + 0.3), 'balken', 0.6);
    rund(g, lx, lz, 0.5, fy + 0.5);
    const p = welt(g, lx, lz), flamme = new THREE.Group();
    flamme.position.set(p.x, g.y0 + fy + 0.2, p.z);
    const a = new THREE.Mesh(new THREE.ConeGeometry(0.2, 0.55, 7).translate(0, 0.27, 0), new THREE.MeshBasicMaterial({ color: 0xff9a3c }));
    const b = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.34, 6).translate(0, 0.17, 0), new THREE.MeshBasicMaterial({ color: 0xffe08a }));
    flamme.add(a, b);
    const f = { id, x: p.x, y: g.y0 + fy + 0.3, z: p.z, innen, haus: innen ? g : null, deckeY: g.y0 + deckeY, flamme, aussen: a, kern: b, versatz: feuer.length * 1.7 };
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
      teil(liste, g, drehe(box(m.b, 0.06, m.t, 0, 0.75, 0)), 'bohlen', ton(), { meter: 1.1, quer: true });
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) teil(liste, g, drehe(box(0.07, 0.72, 0.07, sx * (m.b / 2 - 0.08), 0.36, sz * (m.t / 2 - 0.08))), 'balken', 0.85);
      // Daubenschalen (kleine Holzgefäße aus Dauben) auf dem Tisch
      for (const [dx, dz] of [[0.05, 0.2], [-0.42, 0.2]]) teil(liste, g, drehe(walze(0.085, 0.06, 0.055, dx, 0.807, dz, 9)), 'bohlen', 1.15, { eigen: [1, 0.1] });
      koerper(g, m.x, m.z, m.b / 2, m.t / 2, fy, fy + 0.78, false, d);
    } else if (m.art === 'hocker' || m.art === 'stuhl') {
      teil(liste, g, drehe(box(0.38, 0.05, 0.38, 0, 0.455, 0)), 'balken', 1.15);
      for (let i = 0; i < 3; i++) teil(liste, g, drehe(box(0.05, 0.44, 0.05, Math.sin(i * 2.09) * 0.13, 0.22, Math.cos(i * 2.09) * 0.13)), 'balken', 0.8);
      if (m.art === 'stuhl') teil(liste, g, drehe(box(0.38, 0.5, 0.04, 0, 0.72, -0.19)), 'bohlen', ton(), { meter: 1.1 });
      koerper(g, m.x, m.z, 0.19, 0.19, fy, fy + 0.5, false, d);
      sitz(g, id, m.x, m.z, fy, 0.48, d, m.tisch ? 0.78 : null);
    } else if (m.art === 'bank') {
      teil(liste, g, drehe(box(m.l, 0.05, 0.3, 0, 0.455, 0)), 'balken', 1.15, { quer: true });
      for (const s of [-1, 1]) teil(liste, g, drehe(box(0.06, 0.43, 0.26, s * (m.l / 2 - 0.12), 0.215, 0)), 'balken', 0.8);
      koerper(g, m.x, m.z, m.l / 2, 0.15, fy, fy + 0.5, false, d);
      for (const s of [-1, 1]) sitz(g, s < 0 ? m.id || id : `${m.id || id}-b`, m.x + Math.cos(d) * s * m.l * 0.24, m.z - Math.sin(d) * s * m.l * 0.24, fy, 0.48, d, m.tisch ? 0.78 : null, m.x, m.z, m.l / 2);
    } else if (m.art === 'bett') {
      // Bettkasten mit Pfosten und Kopfbrett, darin ein Strohsack aus Leinen (am Fußende schaut das Stroh heraus)
      teil(liste, g, drehe(box(0.95, 0.34, 1.95, 0, 0.17, 0)), 'balken', 0.85, { quer: true });
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) { const h = sz < 0 ? 0.78 : 0.56; teil(liste, g, drehe(box(0.09, h, 0.09, sx * 0.44, h / 2, sz * 0.94)), 'balken', 0.72); }
      teil(liste, g, drehe(box(0.84, 0.3, 0.04, 0, 0.58, -0.95)), 'bohlen', 0.85, { meter: 1.2, quer: true });
      teil(liste, g, drehe(box(0.87, 0.12, 1.87, 0, 0.4, 0)), 0xb3a688, 1);
      teil(liste, g, drehe(box(0.78, 0.09, 0.08, 0, 0.4, 0.94)), 'heu', 1.2);
      teil(liste, g, drehe(box(0.89, 0.05, 1.2, 0, 0.47, 0.32)), FARBE.decke);
      teil(liste, g, drehe(box(0.6, 0.08, 0.3, 0, 0.5, -0.72)), FARBE.stoff);
      koerper(g, m.x, m.z, 0.475, 0.975, fy, fy + 0.5, false, d);
      const l = welt(g, m.x, m.z);
      zielBei(g, 'bett', id, m.x, m.z, fy, m.x + m.seite * 0.82, m.z + 0.1, m.seite > 0 ? P / 2 : -P / 2, { r: 1.4, liege: { x: l.x, y: g.y0 + fy + 0.62, z: l.z, gier: g.dreh + d } });
    } else if (m.art === 'truhe') {
      teil(liste, g, drehe(box(0.9, 0.42, 0.5, 0, 0.21, 0)), 'bohlen', 0.95, { meter: 1.3, quer: true });
      for (const s of [-1, 1]) teil(liste, g, drehe(box(0.05, 0.44, 0.52, s * 0.3, 0.22, 0)), FARBE.eisen);
      koerper(g, m.x, m.z, 0.45, 0.25, fy, fy + 0.52, false, d);
      // Deckel: Scharnier an der hinteren Oberkante
      const h = welt(g, m.x - Math.sin(d) * 0.25, m.z - Math.cos(d) * 0.25), gr = new THREE.Group();
      gr.position.set(h.x, g.y0 + fy + 0.42, h.z); gr.rotation.y = g.dreh + d;
      gr.add(new THREE.Mesh(mergeGeometries([faerbe(box(0.92, 0.07, 0.52, 0, 0.035, 0.25), 'bohlen', 0.8, { meter: 1.3, quer: true }), ...[-1, 1].map((s) => faerbe(box(0.05, 0.08, 0.54, s * 0.3, 0.035, 0.25), FARBE.eisen))]), matInnen));
      beweglich.add(gr);
      const o = { art: 'truhe', id, wert: 0, soll: 0, gruppe: gr, inhalt: [] };
      objekte.set(id, o);
      const m0 = welt(g, m.x, m.z);
      o.mitte = { x: m0.x, y: g.y0 + fy + 0.3, z: m0.z, gier: g.dreh + d };
      o.ziel = zielBei(g, 'truhe', id, m.x, m.z, fy, m.x + Math.sin(d) * 0.78, m.z + Math.cos(d) * 0.78, d + P, { obj: o, r: 1.3 });
      (g.truhen = g.truhen || []).push(o);
    } else if (m.art === 'herd') {
      const dy = m.stock ? g.wandH - 0.1 : g.deckeU;      // Unterkante der Decke
      beweglich.add(feuerstelle(liste, g, m.x, m.z, fy, id, true, (m.stock ? g.wandH : g.ober ? g.ober.hoehe - 0.15 : g.wandH - 0.1) - 0.35));
      // Kesselhaken an einem rußigen Balken über dem Feuer, daran der Kessel; Kugeltöpfe am Rand der Glut
      // (Mega-Auftrag 4.1: Der Balken liegt zwischen den Deckenbalken und reicht nur so weit, wie niemand stehen kann)
      teil(liste, g, box(0.14, 0.14, 1.2, m.x, dy - 0.1, m.z), 'balken', 0.4);
      teil(liste, g, box(0.025, dy - 0.17 - fy - 1.1, 0.025, m.x, (dy - 0.17 + fy + 1.1) / 2, m.z), FARBE.eisen, 0.8);
      teil(liste, g, new THREE.TorusGeometry(0.17, 0.012, 4, 10, P).translate(m.x, fy + 0.96, m.z), FARBE.eisen, 0.8);
      teil(liste, g, new THREE.SphereGeometry(0.2, 9, 6, 0, 2 * P, P * 0.28, P * 0.72).translate(m.x, fy + 0.84, m.z), 0x2a2622, 1);
      teil(liste, g, walze(0.155, 0.155, 0.01, m.x, fy + 0.93, m.z, 9), 0x3a3024, 1);
      [[0.58, 0.5, 0.13], [-0.62, 0.3, 0.11], [0.2, -0.66, 0.12]].forEach(([dx, dz, r]) => {
        teil(liste, g, new THREE.SphereGeometry(r, 8, 6).scale(1, 0.92, 1).translate(m.x + dx, fy + r * 0.85, m.z + dz), 0x6a5646, ton());
        teil(liste, g, walze(r * 0.72, r * 0.6, 0.035, m.x + dx, fy + r * 1.78, m.z + dz, 8), 0x5c4a3c, 1);
      });
    } else if (m.art === 'regal') {
      // Wandbrett auf zwei Knaggen, darauf Kugeltopf, Daubenschale und Becher
      teil(liste, g, drehe(box(1.2, 0.04, 0.24, 0, 1.45, 0)), 'bohlen', 0.9, { meter: 1.2, quer: true });
      for (const sx of [-1, 1]) teil(liste, g, drehe(box(0.05, 0.2, 0.2, sx * 0.45, 1.34, 0)), 'balken', 0.8);
      teil(liste, g, drehe(new THREE.SphereGeometry(0.11, 8, 6).scale(1, 0.95, 1).translate(-0.35, 1.57, 0)), 0x6a5646, 1);
      teil(liste, g, drehe(walze(0.08, 0.065, 0.035, -0.35, 1.68, 0, 8)), 0x5c4a3c, 1);
      teil(liste, g, drehe(walze(0.09, 0.06, 0.06, 0.05, 1.5, 0.02, 9)), 'bohlen', 1.15, { eigen: [1, 0.1] });
      teil(liste, g, drehe(walze(0.06, 0.045, 0.1, 0.38, 1.52, 0, 8)), 0x7a5a40, 1);
      koerper(g, m.x, m.z, 0.62, 0.14, fy + 1.22, fy + 1.78, false, d);      // (Mega-Auftrag 4.1: Schulter und Kopf nicht im Brett)
    } else if (m.art === 'kienspan') {
      // Kienspanhalter: Eisenstab auf einem Holzklotz, oben ein schräg eingeklemmter Span
      teil(liste, g, drehe(walze(0.09, 0.11, 0.08, 0, 0.04, 0, 7)), 'balken', 0.8, { eigen: [0.4, 0.1] });
      teil(liste, g, drehe(box(0.018, 1.05, 0.018, 0, 0.6, 0)), FARBE.eisen, 0.9);
      teil(liste, g, drehe(new THREE.BoxGeometry(0.34, 0.012, 0.03).rotateZ(0.5).translate(0.1, 1.17, 0)), 0xcaa266, 1);
      koerper(g, m.x, m.z, 0.1, 0.1, fy, fy + 1.25, false, d);      // (Mega-Auftrag 4.1: niemand läuft durch den Halter)
    } else if (m.art === 'kraeuter') {
      // Kräuterbündel, kopfüber an einer Schnur unter den Deckenbalken
      // (Mega-Auftrag 4.1: Sie hängen über Tisch oder Bett oder an der Wand, wo niemand steht; l: Länge der Schnur)
      const dy = (m.stock ? g.wandH - 0.1 : g.deckeU) - fy - 0.19, farben = [0x74744e, 0x8c865e, 0x676a4a];
      const l = m.l || 1.3, n = Math.max(2, Math.round(l / 0.26));
      teil(liste, g, drehe(box(l, 0.012, 0.012, 0, dy, 0)), FARBE.stoff, 0.8);
      for (let i = 0; i < n; i++) teil(liste, g, drehe(new THREE.ConeGeometry(0.05 + 0.015 * (i % 2), 0.26, 5).translate(-l / 2 + 0.15 + (i * (l - 0.3)) / (n - 1), dy - 0.16 - 0.03 * (i % 3), 0)), farben[i % 3], ton());
    } else {
      // (Etappe M6: Hausrat der weiteren Häuser, der Scheune und des Stalls, siehe dorf/hausrat.js)
      const c = Math.cos(d), sn = Math.sin(d);
      baueHausrat(m, {
        teil: (geo, farbe, t, o) => teil(liste, g, geo, farbe, t, o), drehe, box, walze, ton, FARBE,
        koerper: (hx, hz, y1, dx = 0, dz = 0) => koerper(g, m.x + dx * c + dz * sn, m.z - dx * sn + dz * c, hx, hz, fy, fy + y1, false, d),
      });
    }
  }

  // --- Wand mit Öffnungen: Sichtteile mit Aussparungen, Kollision nur mit Türlücke ---
  // seite: 'vorn' | 'hinten' | 'links' | 'rechts'; oeffnungen: [{ von, bis, unten, oben, tuer }]
  function wand(liste, g, seite, oeffnungen, farbe, wo = {}) {
    const w = g.w, H = g.wandH, quer = seite === 'vorn' || seite === 'hinten';
    const c = (quer ? g.t / 2 : g.b / 2) * (seite === 'vorn' || seite === 'rechts' ? 1 : -1) - Math.sign(seite === 'vorn' || seite === 'rechts' ? 1 : -1) * w / 2;
    const a0 = quer ? -g.b / 2 : -g.t / 2 + w, a1 = -a0;
    const aus = { vorn: [0, 1], hinten: [0, -1], links: [-1, 0], rechts: [1, 0] }[seite];
    const stueck = (von, bis, y0, y1) => teil(liste, g, quer ? box(bis - von, y1 - y0, w, (von + bis) / 2, (y0 + y1) / 2, c) : box(w, y1 - y0, bis - von, c, (y0 + y1) / 2, (von + bis) / 2), farbe, 1, { ...o, aus });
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

  // --- Dach: Satteldach mit Dicke, Überstand an Traufe und Giebel und einer Firstlage. Der First läuft entlang
  // der Breite b (firstLaengs: entlang der Tiefe t, Kirche). Querschnitt je Seite: Unterkante vom First R zur
  // Traufe, Oberseite um die Dicke darüber; die Oberseiten treffen sich im Scheitel ---
  function dachhaut(x0, x1, yR, al, lang, dicke) {
    const c = Math.cos(al), s = Math.sin(al), aus = [];
    for (const v of [-1, 1]) {
      const R = [yR, 0], Pk = [yR + dicke / c, 0], Eb = [yR - s * lang, v * c * lang], Et = [Eb[0] + c * dicke, Eb[1] + v * s * dicke];
      const q = (A, B) => [[x0, A[0], A[1]], [x1, A[0], A[1]], [x1, B[0], B[1]], [x0, B[0], B[1]]];
      aus.push({ ecken: q(Pk, Et), aus: [0, c, v * s] }, { ecken: q(Et, Eb), aus: [0, -s, v * c] }, { ecken: q(R, Eb), aus: [0, -c, -v * s] });
      for (const x of [x0, x1]) aus.push({ ecken: [[x, R[0], R[1]], [x, Pk[0], Pk[1]], [x, Et[0], Et[1]], [x, Eb[0], Eb[1]]], aus: [x === x0 ? -1 : 1, 0, 0] });
    }
    return vierecke(aus);
  }
  function dach(g, giebel, go = {}) {
    const H = g.wandH, DK = O.dach[g.dach], laengs = !!g.firstLaengs, B = laengs ? g.t : g.b, S = laengs ? g.b : g.t;
    const hub = (S / 2) * DK.steil, al = Math.atan2(hub, S / 2), c = Math.cos(al);
    const lege = (geo, farbe, t, o) => teil(aussen, g, laengs ? geo.rotateY(P / 2) : geo, farbe, t, o);
    lege(dachhaut(-B / 2 - DK.giebel, B / 2 + DK.giebel, H + hub, al, (S / 2 + DK.traufe) / c, DK.dicke), g.dach, 1);
    // First: eine zweite, kurze Lage über dem Scheitel
    const oben = H + hub + DK.dicke / c;
    lege(dachhaut(-B / 2 - DK.giebel - 0.05, B / 2 + DK.giebel + 0.05, oben + 0.004, al, DK.first, g.dach === 'stroh' ? 0.13 : 0.05), g.dach, 0.84, { versatz: [0.3, 0.45] });
    // Giebeldreiecke (außen und innen)
    for (const v of [-1, 1]) for (const e of [0, 0.02]) {
      const x = v * (B / 2 - 0.01 - e);
      lege(vierecke([{ ecken: [[x, H, -S / 2], [x, H, S / 2], [x, H + hub, 0]], aus: [e ? -v : v, 0, 0] }]), giebel, 0.97, go);
    }
    // Pfostenbau: Firstständer und Riegel im Giebel
    if (g.wand !== 'stein' && !laengs) for (const v of [-1, 1]) {
      teil(aussen, g, box(0.07, hub - 0.15, 0.18, v * (B / 2 + 0.005), H + (hub - 0.15) / 2, 0), 'balken', 0.8);
      teil(aussen, g, box(0.07, 0.15, S * 0.5, v * (B / 2 + 0.005), H + hub * 0.5, 0), 'balken', 0.8, { quer: true });
    }
    g.first = oben; g.dachWinkel = al;
  }
  // Rauchloch im First (statt eines Schornsteins): dunkle Öffnung unter einer kleinen Haube auf vier Stützen
  function rauchloch(g, lx) {
    const y = g.first;
    teil(aussen, g, box(0.62, 0.1, 0.5, lx, y - 0.02, 0), 0x16120e, 1);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) teil(aussen, g, box(0.05, 0.44, 0.05, lx + sx * 0.36, y + 0.1, sz * 0.16), 'balken', 0.8);
    teil(aussen, g, dachhaut(lx - 0.55, lx + 0.55, y + 0.3, g.dachWinkel, 0.46, g.dach === 'stroh' ? 0.12 : 0.05), g.dach, 0.9);
    for (const sz of [-1, 1]) leuchte(g, [[lx - 0.3, y + 0.02, sz * 0.2], [lx + 0.3, y + 0.02, sz * 0.2], [lx + 0.3, y + 0.27, sz * 0.2], [lx - 0.3, y + 0.27, sz * 0.2]], [0.75, 0.75, 0.35, 0.35]);
    const p = welt(g, lx, 0);
    rauchloecher.push({ x: p.x, y: g.y0 + y - 0.2, z: p.z, innen: false, deckeY: Infinity, versatz: rauchloecher.length * 2.3 + 0.9 });
  }
  // Türgewände: zwei Pfosten, Sturz und Schwelle (nur Form; die Öffnung bleibt, wie sie ist)
  function tuerrahmen(g, x, zc, tb, th, tief) {
    for (const s of [-1, 1]) teil(aussen, g, box(0.13, th + 0.1, tief, x + s * (tb / 2 + 0.065), (th + 0.1) / 2, zc), 'balken', 0.8);
    teil(aussen, g, box(tb + 0.42, 0.17, tief + 0.02, x, th + 0.085, zc), 'balken', 0.76, { quer: true });
    teil(aussen, g, box(tb, 0.05, tief - 0.02, x, 0.025, zc), 'balken', 0.66, { quer: true });
  }

  // --- Tür (Drehtür an einem Scharnier), wert: Öffnung −1 … 1 (positiv: nach innen) ---
  // (Etappe M6: Breite und Höhe aus den Daten, zwei Flügel für die Tore von Scheune und Stall; der zweite Flügel
  // folgt dem ersten gespiegelt, gegriffen wird der erste an seiner freien Kante)
  function tuer(g) {
    const TB = g.tuer.breite || T.breite, TH = g.tuer.hoehe || T.hoehe, zwei = g.tuer.fluegel === 2, FB = zwei ? TB / 2 : TB;
    const x = g.tuer.x, zc = g.t / 2 - g.w / 2, h = welt(g, x - TB / 2, zc), gr = new THREE.Group();
    gr.position.set(h.x, g.y0, h.z); gr.rotation.y = g.dreh;
    // Bohlentür mit Eisenbändern (das Bild der Lage „tuer“ liegt einmal über dem ganzen Blatt)
    // (Blatt und Griff in einem Netz: ein Zeichenaufruf je Flügel)
    const blattForm = (sx) => mergeGeometries([belege(box(FB - 0.04, TH - 0.06, 0.06, sx * FB / 2, (TH - 0.06) / 2 + 0.03, 0), 'tuer', 1.05, { voll: [0.02, 0.03, FB - 0.04, TH - 0.06] }),
      belege(box(0.05, 0.05, 0.14, sx * (FB - 0.12), 1.02, 0), FARBE.eisen, 1, { hoch: 1 })]);
    // (Etappe M6: Einzeltüren in der üblichen Größe teilen sich ein Netz; Tore und das Portal haben eigene)
    const ueblich = !zwei && TB === T.breite && TH === T.hoehe;
    let tuerNr = -1;
    if (ueblich) { tuerNr = tuerLagen.length; tuerLagen.push(gr); if (!tuerForm) tuerForm = blattForm(1); }
    else {
      const blatt = new THREE.Mesh(blattForm(1), matAussen);
      blatt.castShadow = true;
      gr.add(blatt);
      gruppe.add(gr);
    }
    let gr2 = null;
    if (zwei) {
      const h2 = welt(g, x + TB / 2, zc);
      gr2 = new THREE.Group(); gr2.position.set(h2.x, g.y0, h2.z); gr2.rotation.y = g.dreh;
      const blatt2 = new THREE.Mesh(blattForm(-1), matAussen); blatt2.castShadow = true;
      gr2.add(blatt2); gruppe.add(gr2);
    }
    if (g.art !== 'kirche') tuerrahmen(g, x, zc, TB, TH, g.w + 0.07);
    if (g.art === 'haus') tuerschein(g, x, zc + 0.036);
    const id = `${g.id}-tuer`, o = { art: 'tuer', id, wert: 0, soll: 0, gruppe: gr, gruppe2: gr2, g, sperre: koerper(g, x, zc, TB / 2, 0.07, 0, TH), nr: tuerNr };
    // Griff in Weltkoordinaten (für die Hand)
    o.griff = (aus) => { const w = g.dreh + o.wert * T.winkel; return aus.set(h.x + Math.cos(w) * (FB - 0.12), g.y0 + 1.02, h.z - Math.sin(w) * (FB - 0.12)); };
    objekte.set(id, o);
    const p = welt(g, x, zc), a = welt(g, x, g.t / 2 + 0.72), b = welt(g, x, g.t / 2 - g.w - 0.72);
    o.ziel = ziel({ art: 'tuer', id, x: p.x, y: g.y0, z: p.z, r: 1.35, obj: o, anker: [{ x: a.x, z: a.z, gier: P + g.dreh, innen: false }, { x: b.x, z: b.z, gier: g.dreh, innen: true }] });
  }

  // Ladenblatt: Bretter mit zwei Querleisten auf der Außenseite (Form um die Mitte der linken Kante)
  const ladenForm = () => mergeGeometries([belege(box(0.6, 0.7, 0.04, 0.3, 0, 0), 'bohlen', 0.95, { meter: 1.3, hoch: 1.4 }), ...[-0.22, 0.22].map((y) => belege(box(0.56, 0.07, 0.03, 0.3, y, 0.03), 'balken', 0.72, { quer: true, hoch: 1.4 }))]);
  // --- Fensterladen: Öffnung in der Wand (nur sichtbar), Laden außen, Standpunkt innen ---
  function laden(g, l, nr, oeffnungen) {
    const fy = l.stock ? g.ober.hoehe : g.boden, n = { vorn: [0, 1], hinten: [0, -1], links: [-1, 0], rechts: [1, 0] }[l.seite];
    const quer = n[0] === 0, cx = quer ? l.pos : n[0] * g.b / 2, cz = quer ? n[1] * g.t / 2 : l.pos, phi = Math.atan2(n[0], n[1]);
    oeffnungen[l.seite].push({ von: l.pos - 0.3, bis: l.pos + 0.3, unten: fy + 1.0, oben: fy + 1.7 });
    const tx = Math.cos(phi), tz = -Math.sin(phi), h = welt(g, cx - tx * 0.3 + n[0] * 0.03, cz - tz * 0.3 + n[1] * 0.03), gr = new THREE.Group();
    // (Etappe M6: Alle Läden des Dorfs teilen sich ein Netz mit je einer Stellung; gr ist nur noch die Lage)
    gr.position.set(h.x, g.y0 + fy + 1.35, h.z); gr.rotation.y = g.dreh + phi;
    const ladenNr = ladenLagen.length; ladenLagen.push(gr);
    // Gewände der Öffnung: Bank, Sturz und zwei Pfosten, etwas vor der Wand
    const mx = cx - n[0] * g.w / 2, mz = cz - n[1] * g.w / 2, tief = g.w + 0.06;
    for (const y of [fy + 0.965, fy + 1.735]) teil(aussen, g, quer ? box(0.74, 0.07, tief, mx, y, mz) : box(tief, 0.07, 0.74, mx, y, mz), 'balken', 0.76, { quer: true });
    for (const s of [-1, 1]) teil(aussen, g, quer ? box(0.07, 0.7, tief, mx + s * 0.335, fy + 1.35, mz) : box(tief, 0.7, 0.07, mx, fy + 1.35, mz + s * 0.335), 'balken', 0.76);
    if (g.art === 'haus') ladenschein(g, cx, cz, n, fy + 1.0);
    const id = `${g.id}-laden-${nr}`, o = { art: 'laden', id, wert: 0, soll: 0, gruppe: gr, basis: g.dreh + phi, nr: ladenNr, g };
    objekte.set(id, o);
    const ab = g.w + 0.42;
    o.ziel = zielBei(g, 'laden', id, cx - n[0] * g.w, cz - n[1] * g.w, fy, cx - n[0] * ab, cz - n[1] * ab, phi, { obj: o, r: 1.15, augen: g.y0 + fy + 1.4 });
  }

  // --- Gebäude ---
  function baue(d) {
    const g = { ...rahmen(d.x, d.z, d.dreh || 0), ...d, w: d.wand === 'stein' ? 0.3 : 0.25, boden: 0.04 };
    const H = g.wandH, scheune = d.art === 'scheune';
    // Wandfläche: Lehmputz, Bruchstein, liegende Bohlen zwischen den Pfosten (Wohnhäuser) oder stehende Bretter
    const wf = d.wand === 'holz' ? 'bohlen' : d.wand, wo = d.wand === 'holz' && d.art === 'haus' ? { quer: true } : {};
    g.ix = g.b / 2 - g.w; g.iz = g.t / 2 - g.w; g.firstLaengs = false;
    if (d.art === 'schmiede') return baueSchmiede(g);
    if (d.art === 'kirche') return baueKirche(g);
    const oeff = { vorn: [], hinten: [], links: [], rechts: [] };
    const belegt = { vorn: [], hinten: [] };      // Öffnungen der Längsseiten (Mitte, halbe Breite): dort steht kein Zwischenpfosten
    if (!d.begehbar) {
      // Geschlossener Baukörper: ein Kollisionskörper, Tür und Läden nur als Form
      teil(aussen, g, box(g.b, H, g.t, 0, H / 2, 0), wf, 1, wo);
      koerper(g, 0, 0, g.b / 2, g.t / 2, -0.3, H);
      if (d.tuer) {
        const tb = scheune ? 1.9 : T.breite, th = scheune ? 2.2 : T.hoehe;
        teil(aussen, g, box(tb, th, 0.08, d.tuer.x, th / 2, g.t / 2 + 0.02), 'tuer', 1.0, { voll: [d.tuer.x - tb / 2, 0, tb, th] });
        tuerrahmen(g, d.tuer.x, g.t / 2 + 0.01, tb, th, 0.16);
        belegt.vorn.push([d.tuer.x, tb / 2 + 0.13]);
        if (d.art === 'haus') tuerschein(g, d.tuer.x, g.t / 2 + 0.066);
      }
      if (d.art === 'haus') for (const [x, z] of [[-0.9, 1], [1.4, -1]]) {
        const geo = ladenForm().translate(z * x * g.b / 4 - 0.3, 1.35, g.t / 2 + 0.03);
        if (z < 0) geo.rotateY(P);
        setze(aussen, g, geo);
        belegt[z > 0 ? 'vorn' : 'hinten'].push([x * g.b / 4, 0.42]);
        ladenschein(g, x * g.b / 4, z * g.t / 2, [0, z], 1.0);
      }
    } else {
      const TB = d.tuer.breite || T.breite, TH = d.tuer.hoehe || T.hoehe;
      oeff.vorn.push({ von: d.tuer.x - TB / 2, bis: d.tuer.x + TB / 2, unten: 0, oben: TH, tuer: true });
      belegt.vorn.push([d.tuer.x, TB / 2 + 0.13]);
      (d.laeden || []).forEach((l, i) => { laden(g, l, i, oeff); if (belegt[l.seite]) belegt[l.seite].push([l.pos, 0.42]); });
      for (const s of Object.keys(oeff)) wand(aussen, g, s, oeff[s], wf, wo);
      tuer(g);
      baueInnen(g);
    }
    if (d.wand !== 'stein') {
      // Pfostenbau: Eck- und Zwischenpfosten, darüber das Rähm
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) for (let i = 0; i < 2; i++) {
        const x = i ? sx * (g.b / 2 - 0.02) * 0.34 : sx * (g.b / 2 - 0.06), z = sz * (g.t / 2 - 0.06);
        if (i && belegt[sz > 0 ? 'vorn' : 'hinten'].some(([m, halb]) => Math.abs(x - m) < halb + 0.1)) continue;
        teil(aussen, g, box(0.2, H, 0.2, x, H / 2, z + (i ? sz * 0.05 : 0)), 'balken', 0.8 + 0.12 * ton());
      }
      for (const sz of [-1, 1]) teil(aussen, g, box(g.b + 0.14, 0.18, 0.22, 0, H - 0.09, sz * (g.t / 2 - 0.05)), 'balken', 0.82, { quer: true });
      for (const sx of [-1, 1]) teil(aussen, g, box(0.22, 0.18, g.t - 0.08, sx * (g.b / 2 - 0.05), H - 0.09, 0), 'balken', 0.82, { quer: true });
    }
    dach(g, wf, d.wand === 'holz' ? {} : wo);
    if (d.art === 'haus') rauchloch(g, Math.max(-g.b / 2 + 1, Math.min(g.b / 2 - 1, ((d.moebel || []).find((m) => m.art === 'herd') || { x: 0.4 }).x)));
    return g;
  }

  // Innenraum: Boden, Decken, Treppe, Leiter, Möbel (eigenes Netz, nur in der Nähe sichtbar)
  function baueInnen(g) {
    const liste = [], beweglich = new THREE.Group(), H = g.wandH;
    g.innenGruppe = beweglich;
    teil(liste, g, box(g.ix * 2, 0.04, g.iz * 2, 0, 0.02, 0), 'lehmboden', g.wand === 'stein' ? 0.92 : 1);
    koerper(g, 0, 0, g.ix, g.iz, -0.3, g.boden);
    // Decke unter dem Dach (hält auch die Kamera im Raum)
    teil(liste, g, box(g.ix * 2, 0.1, g.iz * 2, 0, H - 0.05, 0), 'bohlen', 0.6);
    // Rußige Deckenbalken (nicht über der Luke von Treppe oder Leiter)
    g.deckeU = g.ober ? g.ober.hoehe - 0.15 : H - 0.1;
    for (const y of g.ober ? [g.deckeU, H - 0.1] : [g.deckeU]) for (let z = -g.iz + 0.55; z < g.iz - 0.3; z += 1.15) {
      if (g.ober && y === g.deckeU && z > g.ober.luke.z0 - 0.2 && z < g.ober.luke.z1 + 0.2) continue;
      teil(liste, g, box(g.ix * 2, 0.17, 0.15, 0, y - 0.085, z), 'balken', 0.42, { quer: true });
    }
    koerper(g, 0, 0, g.ix, g.iz, H - 0.1, H + 0.1, true);
    if (g.ober) {
      // Geschossdecke mit Öffnung (Treppe oder Leiter): vier Felder um die Luke
      const o = g.ober, l = o.luke, y = o.hoehe;
      for (const [x0, x1, z0, z1] of [[-g.ix, l.x0, -g.iz, g.iz], [l.x1, g.ix, -g.iz, g.iz], [l.x0, l.x1, l.z1, g.iz], [l.x0, l.x1, -g.iz, l.z0]]) {
        if (x1 - x0 < 0.02 || z1 - z0 < 0.02) continue;
        teil(liste, g, box(x1 - x0, 0.15, z1 - z0, (x0 + x1) / 2, y - 0.075, (z0 + z1) / 2), 'bohlen', 0.72);
        koerper(g, (x0 + x1) / 2, (z0 + z1) / 2, (x1 - x0) / 2, (z1 - z0) / 2, y - 0.15, y, true);
      }
      if (o.gelaender) {
        teil(liste, g, box(l.x1 - l.x0, 0.06, 0.06, (l.x0 + l.x1) / 2, y + 0.9, l.z1 + 0.05), 'balken', 0.8, { quer: true });
        for (let x = l.x0 + 0.05; x < l.x1; x += 0.7) teil(liste, g, box(0.06, 0.9, 0.06, x, y + 0.45, l.z1 + 0.05), 'balken', 0.8);
        koerper(g, (l.x0 + l.x1) / 2, l.z1 + 0.05, (l.x1 - l.x0) / 2, 0.05, y, y + 0.95);
      }
    }
    if (g.treppe) {
      const t = g.treppe;
      for (let i = 0; i < t.stufen; i++) {
        const x = t.x - (i + 0.5) * t.auftritt, h = (i + 1) * t.steigung;
        teil(liste, g, box(t.auftritt, h, t.breite, x, h / 2, t.z), 'stein', 0.9 + 0.08 * (i % 2));
        koerper(g, x, t.z, t.auftritt / 2, t.breite / 2, -0.3, h);
      }
    }
    if (g.leiter) {
      // Leiter: zwei Holme, Sprossen im festen Abstand; sie ragt über die Luke hinaus
      const L = g.leiter, y1 = g.ober.hoehe, dx = L.x1 - L.x0, n = hyp(dx, y1), ux = dx / n, uy = y1 / n, lang = n + 0.7, S = CONFIG.interaktion.sprosse;
      for (const s of [-1, 1]) teil(liste, g, new THREE.BoxGeometry(0.06, lang, 0.06).rotateZ(Math.atan2(-ux, uy)).translate(L.x0 + ux * lang / 2, uy * lang / 2, L.z + s * 0.23), 'balken', 0.8);
      for (let a = S; a < lang - 0.1; a += S) teil(liste, g, box(0.04, 0.04, 0.46, L.x0 + ux * a, uy * a, L.z), 'balken', 1.15);
      const u = welt(g, L.x0, L.z), o = welt(g, L.x1, L.z), st = welt(g, L.obenX, L.z), fu = welt(g, L.x0 + 0.42, L.z), gier = Math.atan2(-1, 0) + g.dreh;
      const daten = { unten: { x: u.x, y: g.y0 + g.boden, z: u.z }, oben: { x: o.x, y: g.y0 + y1, z: o.z }, stand: { x: st.x, y: g.y0 + y1, z: st.z }, fuss: { x: fu.x, y: g.y0 + g.boden, z: fu.z }, gier };
      // (Mega-Auftrag 4.1: Unter der schrägen Leiter und um ihr oberes Ende über der Luke steht niemand)
      koerper(g, (L.x0 + L.x1) / 2, L.z, Math.abs(L.x0 - L.x1) / 2, 0.28, g.boden, y1 - 0.2);
      const xo = L.x0 + ux * lang;
      koerper(g, (xo + L.x1) / 2 - 0.02, L.z, Math.abs(L.x1 - xo) / 2 + 0.02, 0.28, y1, y1 + 0.75);
      ziel({ art: 'leiter', id: `${g.id}-leiter-unten`, x: u.x, y: g.y0, z: u.z, r: 1.3, leiter: daten, ende: 'unten' });
      ziel({ art: 'leiter', id: `${g.id}-leiter-oben`, x: o.x, y: g.y0 + y1, z: o.z, r: 1.4, leiter: daten, ende: 'oben' });
    }
    (g.moebel || []).forEach((m, i) => moebel(liste, g, m, i, beweglich));
    const netz = new THREE.Mesh(mergeGeometries(liste), matInnen);
    netz.receiveShadow = true; netz.name = 'dorf-innen';
    beweglich.add(netz);
    gruppe.add(beweglich);
    for (const q of liste) q.dispose();
  }

  // --- Mauerstück mit Öffnungen (Etappe M6, für die Kirche) in Gebäudekoordinaten: achse 'x' läuft von a0 bis a1
  // entlang x bei z = c, achse 'z' entlang z bei x = c; Höhe y0 … y1, Dicke dicke. oe: [{ von, bis, unten, oben,
  // bogen, durch }]: bogen füllt die Ecken über einem Rundbogen (Scheitel bei oben), durch ist begehbar (Kollision nur
  // darüber). fest: mit Kollision (Wand bis y1). bo: Angaben zur Belegung.
  function bogenfuell(liste, g, achse, c, m, oben, r, dicke, farbe, bo = {}) {
    const f = new THREE.Shape();
    f.moveTo(-r, 0); f.lineTo(-r, r); f.lineTo(r, r); f.lineTo(r, 0); f.absarc(0, 0, r, 0, P, false);
    const geo = new THREE.ExtrudeGeometry(f, { depth: dicke, bevelEnabled: false, curveSegments: 8 }).translate(0, 0, -dicke / 2);
    // (ExtrudeGeometry hat keinen Index; alle Teile eines Netzes brauchen einen)
    geo.setIndex([...Array(geo.getAttribute('position').count).keys()]);
    if (achse === 'z') geo.rotateY(-P / 2);
    geo.translate(achse === 'x' ? m : c, oben - r, achse === 'x' ? c : m);
    teil(liste, g, geo, farbe, 1, bo);
  }
  function mauer(liste, g, achse, c, a0, a1, y0, y1, dicke, oe, farbe, fest = true, bo = {}) {
    const stueck = (von, bis, u, ob) => {
      if (bis - von < 0.005 || ob - u < 0.005) return;
      teil(liste, g, achse === 'x' ? box(bis - von, ob - u, dicke, (von + bis) / 2, (u + ob) / 2, c) : box(dicke, ob - u, bis - von, c, (u + ob) / 2, (von + bis) / 2), farbe, 1, bo);
    };
    const kollision = (von, bis, u, ob, decke = false) => {
      if (bis - von < 0.005 || ob - u < 0.005) return;
      if (achse === 'x') koerper(g, (von + bis) / 2, c, (bis - von) / 2, dicke / 2, u, ob, decke); else koerper(g, c, (von + bis) / 2, dicke / 2, (bis - von) / 2, u, ob, decke);
    };
    let a = a0, k = a0;
    for (const o of [...oe].sort((p, q) => p.von - q.von)) {
      stueck(a, o.von, y0, y1);
      if (o.unten > y0) stueck(o.von, o.bis, y0, o.unten);
      if (o.oben < y1) stueck(o.von, o.bis, o.oben, y1);
      if (o.bogen) bogenfuell(liste, g, achse, c, (o.von + o.bis) / 2, o.oben, (o.bis - o.von) / 2, dicke, farbe, bo);
      a = o.bis;
      if (o.durch && fest) { kollision(k, o.von, y0 - 0.3, y1); kollision(o.von, o.bis, o.oben - (o.bogen ? (o.bis - o.von) / 2 : 0), y1, true); k = o.bis; }
    }
    stueck(a, a1, y0, y1);
    if (fest) kollision(k, a1, y0 - 0.3, y1);
  }
  // Fläche, die nach innen zeigt (Wendung und Normalen umgekehrt), für Apsis und Halbkuppel
  function innenSeite(geo) {
    geo.scale(-1, 1, 1);
    const n = geo.getAttribute('normal');
    for (let i = 0; i < n.count; i++) n.setXYZ(i, -n.getX(i), -n.getY(i), -n.getZ(i));
    return geo;
  }

  // --- Kirche (Etappe M6, statt der kleinen Kapelle): romanische Chorturmkirche aus Bruchstein ---
  // Saal mit flacher Holzdecke; im Osten der quadratische Chorturm (unten der Chor, oben die Glockenstube mit
  // gekuppelten Schallöffnungen, Zeltdach), daran die halbrunde Apsis. Rundbogenfenster hoch in der Wand,
  // Rundbogenportal im Westen. Innen Kalkputz mit gemaltem Sockel (Vorhang) und Band, Weihekreuze, steinerne Wandbank
  // (kein Gestühl), Taufstein am Eingang, Triumphbogen mit Triumphkreuz auf dem Balken, Chor zwei Stufen höher,
  // Blockaltar mit Tuch, Kreuz und zwei Leuchtern, in der Apsis die ausgemalte Halbkuppel. Das Glockenseil hängt im
  // Chor aus der Decke. (Quellenstatus: Rekonstruktion nach verbreiteten Formen, siehe Kodex „Die Kirche“.)
  function baueKirche(g) {
    const W = 0.75, B = g.b, Tl = g.t, H = g.wandH, TS = g.turm.seite, TH = g.turm.hoehe, AR = g.apsis.r, AH = g.apsis.hoehe;
    g.w = W; g.ix = B / 2 - W; g.iz = Tl / 2 - W; g.firstLaengs = true;
    const zO = -Tl / 2, zT = zO - TS / 2, zA = zO - TS, ti = TS / 2 - W;       // Ostwand des Saals, Turmmitte, Ostseite des Turms
    const sand = 0xc2b59a, liste = [], beweglich = new THREE.Group(), bo = { meter: 2.0, toenung: 0xf2e4cc };
    g.innenGruppe = beweglich;
    // Chor im Turm als weiterer Raum (drinnen: kein Regen, keine Spuren)
    g.raeume = [[-ti, ti, zA + W, zO + 0.05]];
    const TB = g.tuer.breite, THt = g.tuer.hoehe, fenster = [-3.3, 0, 3.3];
    const fensterOe = (z) => ({ von: z - 0.3, bis: z + 0.3, unten: 3.3, oben: 4.75, bogen: true });
    const arkade = (m) => [{ von: m - 0.62, bis: m - 0.1, unten: TH - 3.0, oben: TH - 1.35, bogen: true }, { von: m + 0.1, bis: m + 0.62, unten: TH - 3.0, oben: TH - 1.35, bogen: true }];
    const portal = { von: -TB / 2, bis: TB / 2, unten: 0, oben: THt + TB / 2, bogen: true, durch: true };
    const triumph = { von: -1.4, bis: 1.4, unten: 0, oben: 4.2, bogen: true, durch: true };
    const apsisBogen = { von: -1.25, bis: 1.25, unten: 0, oben: 3.5, bogen: true };

    // --- Außenbau ---
    // Saal: West- und Ostwand über die ganze Breite, Längswände dazwischen
    mauer(aussen, g, 'x', Tl / 2 - W / 2, -B / 2, B / 2, 0, H, W, [portal], 'stein', true, bo);
    mauer(aussen, g, 'x', zO + W / 2, -B / 2, B / 2, 0, H, W, [triumph], 'stein', true, bo);
    for (const sx of [-1, 1]) mauer(aussen, g, 'z', sx * (B / 2 - W / 2), zO + W, Tl / 2 - W, 0, H, W, fenster.map(fensterOe), 'stein', true, bo);
    // Turm: Nord- und Südwand, Ostwand (mit dem Bogen zur Apsis), über dem Saal auch die Westwand; Eckquader.
    // (Unten und oben getrennt: Die Öffnungen eines Mauerstücks dürfen sich entlang der Wand nicht überdecken.)
    const TU = 8;
    for (const sx of [-1, 1]) {
      mauer(aussen, g, 'z', sx * (TS / 2 - W / 2), zA, zO, 0, TU, W, [{ von: zT - 0.25, bis: zT + 0.25, unten: 2.6, oben: 3.75, bogen: true }], 'stein', true, bo);
      mauer(aussen, g, 'z', sx * (TS / 2 - W / 2), zA, zO, TU, TH, W, arkade(zT), 'stein', false, bo);
    }
    mauer(aussen, g, 'x', zA + W / 2, -TS / 2 + W, TS / 2 - W, 0, TU, W, [apsisBogen], 'stein', true, bo);
    mauer(aussen, g, 'x', zA + W / 2, -TS / 2 + W, TS / 2 - W, TU, TH, W, arkade(0), 'stein', false, bo);
    mauer(aussen, g, 'x', zO + W / 2, -TS / 2, TS / 2, H, TU, W, [], 'stein', false, bo);
    mauer(aussen, g, 'x', zO + W / 2, -TS / 2, TS / 2, TU, TH, W, arkade(0), 'stein', false, bo);
    for (const sx of [-1, 1]) for (const sz of [zA + 0.16, zO - 0.16]) teil(aussen, g, box(0.34, TH, 0.34, sx * (TS / 2 - 0.16), TH / 2, sz), sand, 0.92, { meter: 1.4 });
    for (const sx of [-1, 1]) for (const sz of [-Tl / 2 + 0.16, Tl / 2 - 0.16]) teil(aussen, g, box(0.34, H, 0.34, sx * (B / 2 - 0.16), H / 2, sz), sand, 0.92, { meter: 1.4 });
    // Gesims unter dem Zeltdach, Zeltdach aus Schindeln, Kreuz
    teil(aussen, g, box(TS + 0.2, 0.18, TS + 0.2, 0, TH - 0.09, zT), sand, 0.9);
    teil(aussen, g, new THREE.ConeGeometry((TS / 2 + 0.32) * Math.SQRT2, 6.4, 4, 1).rotateY(P / 4).translate(0, TH + 3.2, zT), 'schindel', 0.95, { eigen: [3, 1.2] });
    teil(aussen, g, box(0.08, 1.1, 0.08, 0, TH + 6.75, zT), FARBE.eisen);
    teil(aussen, g, box(0.5, 0.08, 0.08, 0, TH + 6.95, zT), FARBE.eisen);
    // Glockenstube: Balken des Glockenstuhls und die Glocke (durch die Schallöffnungen zu sehen)
    teil(aussen, g, box(TS - 2 * W, 0.2, 0.24, 0, TH - 1.45, zT), 'balken', 0.7);
    const glocke = [[0.02, 0.62], [0.17, 0.6], [0.23, 0.46], [0.26, 0.2], [0.35, 0.03], [0.36, 0], [0.3, 0.02], [0.2, 0.22], [0.15, 0.48], [0.02, 0.56]].map(([x, y]) => new THREE.Vector2(x, y));
    teil(aussen, g, new THREE.LatheGeometry(glocke, 12).translate(0, TH - 2.25, zT), 0x8a6a34, 1, { geschuetzt: true });
    const gw = welt(g, 0, zT);
    g.glockeOrt = { x: gw.x, y: g.y0 + TH - 2.0, z: gw.z };
    // Apsis: halber Zylinder aus Stein mit halbem Kegeldach, drei kleine Fenster (als Gewände mit dunkler Öffnung)
    teil(aussen, g, new THREE.CylinderGeometry(AR, AR, AH, 14, 1, true, P / 2, P).translate(0, AH / 2, zA), 'stein', 1, { eigen: [3.2, 1.6], toenung: 0xf2e4cc });
    teil(aussen, g, new THREE.ConeGeometry(AR + 0.3, 1.7, 14, 1, true, P / 2, P).translate(0, AH + 0.8, zA + 0.02), 'schindel', 0.95, { eigen: [3, 0.9] });
    for (const w of [-0.75, 0, 0.75]) {
      const x = Math.sin(P + w) * (AR + 0.01), z = zA + Math.cos(P + w) * (AR + 0.01);
      teil(aussen, g, box(0.4, 0.95, 0.04, 0, 0, 0, P + w).translate(x, 2.55, z), sand, 0.95);
      teil(aussen, g, box(0.24, 0.75, 0.05, 0, 0, 0, P + w).translate(x, 2.5, z), 0x14181c);
      teil(aussen, g, halbrund(0.12, 0.05).rotateY(P + w).translate(x, 2.875, z), 0x14181c);
    }
    // Portal: Gewände und Bogen aus hellem Haustein, Bogenfeld über der Tür, Stufe davor
    const west = Tl / 2;
    for (const sx of [-1, 1]) teil(aussen, g, box(0.24, THt, 0.16, sx * (TB / 2 + 0.12), THt / 2, west + 0.05), sand, 0.95);
    teil(aussen, g, halbrund(TB / 2 + 0.24, 0.16).translate(0, THt, west + 0.05), sand, 0.95);
    teil(aussen, g, halbrund(TB / 2, 0.2).translate(0, THt, Tl / 2 - W / 2), sand, 0.8);
    teil(aussen, g, box(TB + 0.9, 0.12, 0.7, 0, 0.06, west + 0.35), sand, 0.85);
    // Steinkreuz auf dem Westgiebel (nach dem Dach, das den First bestimmt)
    g.portalBreite = TB;

    // --- Innenraum (eigenes Netz, nur in der Nähe sichtbar) ---
    const I = { meter: 1.6 }, kalk = 'kalk', rot = 0x8e5a44, rot2 = 0x7a4a38, ocker = 0xb08a4a;
    // Böden: Steinplatten im Saal, der Chor zwei Stufen (je 15 cm) höher
    const platte = { meter: 1.2, toenung: 0xf0dcc0 };
    teil(liste, g, box(g.ix * 2, 0.04, g.iz * 2, 0, 0.02, 0), 'stein', 1.15, platte);
    koerper(g, 0, 0, g.ix, g.iz, -0.3, g.boden);
    const chorY = 0.3;
    teil(liste, g, box(1.4 * 2, 0.15, W / 2, 0, 0.075, zO + W * 0.75), 'stein', 1.1, platte);
    koerper(g, 0, zO + W * 0.75, 1.4, W / 4, -0.3, 0.15);
    teil(liste, g, box(1.4 * 2, chorY, W / 2, 0, chorY / 2, zO + W / 4), 'stein', 1.1, platte);
    koerper(g, 0, zO + W / 4, 1.4, W / 4, -0.3, chorY);
    teil(liste, g, box(ti * 2, chorY, TS - 2 * W, 0, chorY / 2, zT), 'stein', 1.12, platte);
    teil(liste, g, box(2.6, chorY, W + 0.04, 0, chorY / 2, zA + W / 2), 'stein', 1.08, platte);      // (im Bogen zur Apsis)
    koerper(g, 0, zT, ti, TS / 2 - W, -0.3, chorY);
    // Flache Balkendecke im Saal, im Chor eine niedrigere Bohlendecke (darüber der Turm)
    teil(liste, g, box(g.ix * 2, 0.1, g.iz * 2, 0, H - 0.05, 0), 'bohlen', 0.62);
    for (let z = -g.iz + 0.7; z < g.iz - 0.3; z += 1.4) teil(liste, g, box(g.ix * 2, 0.22, 0.18, 0, H - 0.21, z), 'balken', 0.5, { quer: true });
    koerper(g, 0, 0, g.ix, g.iz, H - 0.1, H + 0.1, true);
    const chorDecke = 5.0;
    teil(liste, g, box(ti * 2, 0.12, TS - 2 * W, 0, chorDecke, zT), 'bohlen', 0.55);
    koerper(g, 0, zT, ti, TS / 2 - W, chorDecke - 0.06, chorDecke + 0.2, true);
    // Kalkputz auf den Innenseiten (dünne Schale vor dem Mauerwerk, gleiche Öffnungen)
    const d = 0.02, e = 0.012;
    mauer(liste, g, 'x', Tl / 2 - W - e, -g.ix, g.ix, 0.04, H - 0.1, d, [portal], kalk, false, I);
    mauer(liste, g, 'x', zO + W + e, -g.ix, g.ix, 0.04, H - 0.1, d, [triumph], kalk, false, I);
    for (const sx of [-1, 1]) mauer(liste, g, 'z', sx * (g.ix - e), -g.iz, g.iz, 0.04, H - 0.1, d, fenster.map(fensterOe), kalk, false, I);
    mauer(liste, g, 'x', zO - e, -ti, ti, chorY, chorDecke, d, [triumph], kalk, false, I);
    mauer(liste, g, 'x', zA + W + e, -ti, ti, chorY, chorDecke, d, [apsisBogen], kalk, false, I);
    for (const sx of [-1, 1]) mauer(liste, g, 'z', sx * (ti - e), zA + W, zO, chorY, chorDecke, d, [{ von: zT - 0.25, bis: zT + 0.25, unten: 2.6, oben: 3.75, bogen: true }], kalk, false, I);
    // Gemalter Sockel als Vorhang (Streifen in zwei Rottönen, oben ein dunkler Saum) und ein ockerfarbenes Band
    const d2 = 0.03, e2 = 0.02;
    for (const sx of [-1, 1]) {
      for (let z = -g.iz, n = 0; z < g.iz - 0.01; z += 0.3, n++) teil(liste, g, box(d2, 1.42, Math.min(0.3, g.iz - z), sx * (g.ix - e2), 0.75, z + Math.min(0.3, g.iz - z) / 2), n % 2 ? rot : rot2, 1);
      teil(liste, g, box(d2 + 0.004, 0.1, g.iz * 2, sx * (g.ix - e2), 1.51, 0), 0x5a3a2a, 1);
      teil(liste, g, box(d2, 0.16, g.iz * 2, sx * (g.ix - e2), 3.02, 0), ocker, 1);
    }
    for (const [z, dz] of [[Tl / 2 - W - e2, -1], [zO + W + e2, 1]]) {
      const loch = z > 0 ? TB / 2 + 0.02 : 1.42;
      for (const sx of [-1, 1]) {
        const a = loch, l = g.ix - a;
        teil(liste, g, box(l, 1.42, d2, sx * (a + l / 2), 0.75, z), rot, 1);
        teil(liste, g, box(l, 0.1, d2 + 0.004, sx * (a + l / 2), 1.51, z), 0x5a3a2a, 1);
        teil(liste, g, box(l, 0.16, d2, sx * (a + l / 2), 3.02, z), ocker, 1);
      }
    }
    // Weihekreuze unter den Fenstern
    for (const sx of [-1, 1]) for (const z of fenster) {
      const x = sx * (g.ix - 0.036), dreh = sx < 0 ? P / 2 : -P / 2;
      teil(liste, g, new THREE.RingGeometry(0.13, 0.17, 16).rotateY(dreh).translate(x, 2.35, z), 0x9a3a2a, 1);
      teil(liste, g, box(0.012, 0.24, 0.05, x, 2.35, z), 0x9a3a2a, 1);
      teil(liste, g, box(0.012, 0.05, 0.24, x, 2.35, z), 0x9a3a2a, 1);
    }
    // Steinerne Wandbank an den Längswänden, darauf Plätze zum Sitzen
    const bankA = -g.iz + 0.2, bankB = g.iz - 1.8;
    for (const sx of [-1, 1]) {
      const x = sx * (g.ix - 0.22);
      teil(liste, g, box(0.44, 0.45, bankB - bankA, x, 0.225, (bankA + bankB) / 2), 'stein', 1.1, platte);
      koerper(g, x, (bankA + bankB) / 2, 0.22, (bankB - bankA) / 2, -0.3, 0.45);
      [-3.0, -0.2, 2.6].forEach((z, i) => sitz(g, `kirche-bank-${sx < 0 ? 'n' : 's'}${i}`, x, z, 0, 0.45, sx < 0 ? P / 2 : -P / 2, null, x, z, 0.22));
    }
    // Taufstein am Eingang (Nordseite): Fuß und runde Kufe aus Sandstein, darin Wasser
    const tx = -1.9, tz = Tl / 2 - W - 1.45;
    teil(liste, g, walze(0.24, 0.3, 0.42, tx, 0.21, tz, 10), sand, 0.95, { eigen: [1.2, 0.4] });
    teil(liste, g, walze(0.52, 0.42, 0.52, tx, 0.68, tz, 14), sand, 1, { eigen: [2, 0.5] });
    teil(liste, g, walze(0.44, 0.44, 0.01, tx, 0.9, tz, 14), FARBE.wasser, 1);
    teil(liste, g, new THREE.TorusGeometry(0.5, 0.03, 4, 16).rotateX(P / 2).translate(tx, 0.82, tz), 0xa89878, 1);
    koerper(g, tx, tz, 0.52, 0.52, -0.3, 0.95);
    // Triumphbalken im Bogen, darauf das Triumphkreuz mit geschnitztem, bemaltem Körper
    const zb = zO + W / 2;
    teil(liste, g, box(2.8, 0.18, 0.22, 0, 2.7, zb), 'balken', 0.7, { quer: true });
    teil(liste, g, box(0.11, 1.38, 0.09, 0, 3.48, zb), 'balken', 0.62);
    teil(liste, g, box(1.0, 0.1, 0.09, 0, 3.78, zb), 'balken', 0.62, { quer: true });
    const leib = 0xd2b896;
    teil(liste, g, box(0.15, 0.5, 0.07, 0, 3.38, zb + 0.07), leib, 1);
    teil(liste, g, new THREE.SphereGeometry(0.075, 8, 6).translate(0, 3.72, zb + 0.08), leib, 1);
    for (const sx of [-1, 1]) teil(liste, g, box(0.4, 0.06, 0.06, 0, 0, 0).rotateZ(sx * 0.12).translate(sx * 0.27, 3.72, zb + 0.07), leib, 1);
    teil(liste, g, box(0.13, 0.42, 0.06, 0, 2.98, zb + 0.07), leib, 0.97);
    teil(liste, g, box(0.17, 0.16, 0.075, 0, 3.12, zb + 0.075), 0xe8e0cc, 1);
    // Blockaltar im Chor: Stein, Deckplatte (Mensa), Tuch, Vorderbehang, Kreuz und zwei Leuchter
    const az = zA + W + 0.78, ay = chorY;
    teil(liste, g, box(1.4, 0.92, 0.82, 0, ay + 0.46, az), 'stein', 1.12, platte);
    teil(liste, g, box(1.6, 0.1, 0.98, 0, ay + 0.97, az), sand, 1);
    teil(liste, g, box(1.62, 0.02, 1.0, 0, ay + 1.03, az), 0xeee8d8, 1);
    teil(liste, g, box(1.3, 0.72, 0.02, 0, ay + 0.6, az + 0.5), 0x8a2a24, 1);
    teil(liste, g, box(1.3, 0.06, 0.025, 0, ay + 0.96, az + 0.5), ocker, 1);
    koerper(g, 0, az, 0.8, 0.5, ay - 0.3, ay + 1.05);
    teil(liste, g, box(0.04, 0.46, 0.04, 0, ay + 1.27, az - 0.25), 0xb08a3a, 1);
    teil(liste, g, box(0.24, 0.04, 0.04, 0, ay + 1.38, az - 0.25), 0xb08a3a, 1);
    teil(liste, g, box(0.14, 0.03, 0.1, 0, ay + 1.05, az - 0.25), 0xb08a3a, 1);
    const flammen = [];
    for (const sx of [-1, 1]) {
      teil(liste, g, walze(0.06, 0.08, 0.03, sx * 0.58, ay + 1.055, az - 0.1, 8), 0xb08a3a, 1);
      teil(liste, g, walze(0.012, 0.018, 0.26, sx * 0.58, ay + 1.2, az - 0.1, 6), 0xb08a3a, 1);
      teil(liste, g, walze(0.022, 0.022, 0.22, sx * 0.58, ay + 1.44, az - 0.1, 6), 0xf0ead8, 1);
      const p = welt(g, sx * 0.58, az - 0.1), fl = new THREE.Mesh(new THREE.ConeGeometry(0.016, 0.06, 6).translate(0, 0.03, 0), new THREE.MeshBasicMaterial({ color: 0xffd27a }));
      fl.position.set(p.x, g.y0 + ay + 1.555, p.z); beweglich.add(fl); flammen.push(fl);
    }
    g.kerzen = flammen;
    // Apsis innen: Kalkputz, die Halbkuppel blau ausgemalt mit ockerfarbenem Band (betreten lässt sie sich nicht: die
    // Ostwand des Turms sperrt den Bogen)
    const ri = AR - 0.62;
    teil(liste, g, innenSeite(new THREE.CylinderGeometry(ri, ri, 3.0 - chorY, 14, 1, true, P / 2, P)).translate(0, chorY + (3.0 - chorY) / 2, zA), kalk, 1, { eigen: [2.6, 1.2] });
    teil(liste, g, innenSeite(new THREE.CylinderGeometry(ri - 0.01, ri - 0.01, 0.16, 14, 1, true, P / 2, P)).translate(0, 2.92, zA), ocker, 1);
    teil(liste, g, innenSeite(new THREE.SphereGeometry(ri, 14, 6, P, P, 0, P / 2)).translate(0, 3.0, zA), 0x2e3f6a, 1);
    teil(liste, g, new THREE.CircleGeometry(ri, 14, 0, P).rotateX(-P / 2).translate(0, chorY + 0.001, zA), 'stein', 1.1, platte);
    // Glockenseil: hängt im Chor aus der Decke (Etappe M6; die Erweiterung „gelaeut“ zeichnet es)
    const so = welt(g, -1.25, zO - 0.65), st = welt(g, -0.6, zO - 0.65);
    g.seil = { x: so.x, z: so.z, oben: g.y0 + chorDecke - 0.05, boden: g.y0 + chorY, stand: { x: st.x, z: st.z }, gier: Math.atan2(so.x - st.x, so.z - st.z) };

    // Mega-Auftrag N3: Ausstattung (Malerei, Ornamentbänder, Chorschranke, Altarvorsatz, Leuchter, Öllampe, Nische,
    // Reliquienkasten, Votivgaben, Truhe der Messgewänder), src/dorf/kirche.js
    g.ausstattung = stattleKircheAus({ g, liste, beweglich, teil, box, walze, halbrund, koerper, rund, innenSeite, welt, FARBE, m: { W, H, zO, zA, ti, chorY, chorDecke, az, ay, ri, fenster } });
    const netzI = new THREE.Mesh(mergeGeometries(liste), matInnen);
    netzI.receiveShadow = true; netzI.name = 'dorf-innen';
    beweglich.add(netzI);
    gruppe.add(beweglich);
    for (const q of liste) q.dispose();
    // Dach des Saals (First längs), Tür
    dach(g, 'stein');
    teil(aussen, g, box(0.12, 0.9, 0.14, 0, g.first + 0.45, west - 0.05), sand, 0.95);
    teil(aussen, g, box(0.5, 0.12, 0.14, 0, g.first + 0.62, west - 0.05), sand, 0.95);
    tuer(g);
    return g;
  }

  // Schmiede: Rückwand und Seitenwände, offene Vorderseite, Esse mit Blasebalg, Amboss, Trog
  function baueSchmiede(g) {
    const H = g.wandH, S = D.schmiede;
    teil(aussen, g, box(g.b, H, g.w, 0, H / 2, -g.t / 2 + g.w / 2), 'bohlen', 1, { aus: [0, -1] }); koerper(g, 0, -g.t / 2 + g.w / 2, g.b / 2, g.w / 2, -0.3, H);
    for (const s of [-1, 1]) {
      teil(aussen, g, box(g.w, H, g.t * 0.6, s * (g.b / 2 - g.w / 2), H / 2, -g.t * 0.2), 'bohlen', 1, { aus: [s, 0] }); koerper(g, s * (g.b / 2 - g.w / 2), -g.t * 0.2, g.w / 2, g.t * 0.3, -0.3, H);
      teil(aussen, g, box(0.2, H, 0.2, s * (g.b / 2 - 0.1), H / 2, g.t / 2 - 0.1), 'balken', 0.85); rund(g, s * (g.b / 2 - 0.1), g.t / 2 - 0.1, 0.14, H);
    }
    // Esse (gemauerter Tisch mit Glut), Amboss auf einem Holzklotz, Wassertrog
    teil(aussen, g, box(1.2, 0.8, 0.9, S.esse.x, 0.4, S.esse.z), 'stein', 0.85, { geschuetzt: true, meter: 1.6 }); koerper(g, S.esse.x, S.esse.z, 0.6, 0.45, -0.3, 0.8);
    teil(aussen, g, walze(0.24, 0.27, 0.55, S.amboss.x, 0.275, S.amboss.z, 8), 'balken', 0.9, { geschuetzt: true, eigen: [1.2, 0.4] });
    teil(aussen, g, box(0.46, 0.14, 0.16, S.amboss.x, 0.62, S.amboss.z), FARBE.eisen, 1, { geschuetzt: true }); teil(aussen, g, box(0.2, 0.1, 0.12, S.amboss.x, 0.52, S.amboss.z), FARBE.eisen, 1, { geschuetzt: true });
    rund(g, S.amboss.x, S.amboss.z, 0.3, 0.7);
    teil(aussen, g, box(0.9, 0.4, 0.4, 1.8, 0.2, -1.4), 'balken', 0.8, { geschuetzt: true, quer: true }); koerper(g, 1.8, -1.4, 0.45, 0.2, -0.3, 0.5);
    // Esse: gemauerter Herd mit Rückwand und Holzkohlebett; daneben der Blasebalg auf einem Gestell, dessen Düse
    // in die Glut zeigt. Kein Schornstein: Der Rauch zieht durch ein Rauchloch im First ab.
    const eg = { geschuetzt: true };
    teil(aussen, g, box(1.2, 0.75, 0.2, S.esse.x, 1.17, S.esse.z - 0.35), 'stein', 0.8, { ...eg, meter: 1.6 });
    teil(aussen, g, box(0.86, 0.06, 0.5, S.esse.x, 0.82, S.esse.z + 0.08), 0x1b1512, 1, eg);
    teil(aussen, g, box(0.4, 0.03, 0.26, S.esse.x - 0.05, 0.86, S.esse.z + 0.05), 0xc2501a, 1, eg);
    const bx = S.esse.x + 1.12, bz = S.esse.z - 0.1;
    for (const sx of [-0.3, 0.3]) for (const sz of [-0.16, 0.16]) teil(aussen, g, box(0.06, 0.74, 0.06, bx + sx, 0.37, bz + sz), 'balken', 0.8, eg);
    teil(aussen, g, box(0.95, 0.04, 0.42, bx, 0.76, bz), 'bohlen', 0.85, { ...eg, meter: 1.2, quer: true });
    teil(aussen, g, vierecke([
      { ecken: [[bx - 0.47, 0.78, bz - 0.2], [bx + 0.47, 0.78, bz - 0.2], [bx + 0.47, 1.1, bz - 0.2], [bx - 0.47, 0.84, bz - 0.2]], aus: [0, 0, -1] },
      { ecken: [[bx - 0.47, 0.78, bz + 0.2], [bx + 0.47, 0.78, bz + 0.2], [bx + 0.47, 1.1, bz + 0.2], [bx - 0.47, 0.84, bz + 0.2]], aus: [0, 0, 1] },
      { ecken: [[bx + 0.47, 0.78, bz - 0.2], [bx + 0.47, 0.78, bz + 0.2], [bx + 0.47, 1.1, bz + 0.2], [bx + 0.47, 1.1, bz - 0.2]], aus: [1, 0, 0] },
    ]), 0x3a2a1e, 1, eg);
    teil(aussen, g, vierecke([{ ecken: [[bx - 0.47, 0.84, bz - 0.21], [bx + 0.5, 1.11, bz - 0.21], [bx + 0.5, 1.11, bz + 0.21], [bx - 0.47, 0.84, bz + 0.21]], aus: [0, 1, 0] }]), 'bohlen', 0.85, { ...eg, meter: 1.2, quer: true });
    teil(aussen, g, new THREE.CylinderGeometry(0.025, 0.04, 0.3, 6).rotateZ(P / 2).translate(bx - 0.6, 0.83, bz), FARBE.eisen, 1, eg);
    koerper(g, bx, bz, 0.47, 0.21, -0.3, 1.1);
    // Werkzeug an der Rückwand, Wasser im Löschtrog, Holzkohle neben der Esse
    teil(aussen, g, box(1.5, 0.07, 0.06, 1.0, 1.55, -g.t / 2 + g.w + 0.03), 'balken', 0.75, { ...eg, quer: true });
    [[0.45, 0.42], [0.7, 0.5], [0.95, 0.38], [1.25, 0.46]].forEach(([x, l], i) => {
      teil(aussen, g, box(0.025, l, 0.025, x, 1.5 - l / 2, -g.t / 2 + g.w + 0.07), i === 3 ? 'balken' : FARBE.eisen, 1, eg);
      if (i === 3) teil(aussen, g, box(0.14, 0.07, 0.07, x, 1.5 - l, -g.t / 2 + g.w + 0.08), FARBE.eisen, 1, eg);
      else teil(aussen, g, box(0.025, l, 0.025, x + 0.04, 1.5 - l / 2, -g.t / 2 + g.w + 0.07, 0).rotateZ(0), FARBE.eisen, 0.85, eg);
    });
    teil(aussen, g, box(0.78, 0.02, 0.28, 1.8, 0.385, -1.4), FARBE.wasser, 1, eg);
    teil(aussen, g, new THREE.ConeGeometry(0.34, 0.26, 7).translate(S.esse.x - 0.45, 0.13, S.esse.z + 0.95), 0x1a1614, 1, eg);
    // (Etappe M6: Schleifstein mit Kurbel über einem Wassertrog, Bank, Eisenstangen und Hufeisen an der Wand. Die
    // Schmiede ist überdacht und zählt als drinnen; sie bleibt offen, Ziele darin sind von draußen anwählbar.)
    const sx = 1.65, sz = 0.95;
    for (const s of [-1, 1]) teil(aussen, g, box(0.07, 0.66, 0.07, sx, 0.33, sz + s * 0.13), 'balken', 0.8, eg);
    teil(aussen, g, box(0.56, 0.14, 0.24, sx, 0.07, sz), 'balken', 0.75, { ...eg, quer: true });
    teil(aussen, g, box(0.48, 0.01, 0.18, sx, 0.145, sz), FARBE.wasser, 1, eg);
    teil(aussen, g, walze(0.3, 0.3, 0.09, 0, 0, 0, 14).rotateX(P / 2).translate(sx, 0.64, sz), 0xa8987c, 1, eg);
    teil(aussen, g, walze(0.022, 0.022, 0.42, 0, 0, 0, 6).rotateX(P / 2).translate(sx, 0.64, sz + 0.02), FARBE.eisen, 1, eg);
    teil(aussen, g, box(0.03, 0.2, 0.03, sx, 0.55, sz + 0.24), FARBE.eisen, 1, eg);
    teil(aussen, g, walze(0.018, 0.018, 0.14, 0, 0, 0, 6).rotateX(P / 2).translate(sx, 0.46, sz + 0.3), 'balken', 1.05, eg);
    koerper(g, sx, sz, 0.32, 0.2, -0.3, 0.95);
    moebel(aussen, g, { art: 'bank', id: 'schmiede-bank', x: -1.55, z: 1.3, dreh: P, l: 1.2 }, 0, gruppe);
    for (let i = 0; i < 4; i++) teil(aussen, g, box(0.025, 1.3, 0.025, 0, 0, 0).rotateZ(-0.14).translate(-g.b / 2 + g.w + 0.12, 0.64, -0.55 + i * 0.07), FARBE.eisen, 0.9 + 0.1 * (i % 2), eg);
    for (let i = 0; i < 3; i++) teil(aussen, g, new THREE.TorusGeometry(0.06, 0.012, 4, 8, P * 1.4).rotateZ(-P * 0.2).rotateY(P / 2).translate(-g.b / 2 + g.w + 0.02, 1.5, -0.1 + i * 0.17), FARBE.eisen, 1, eg);
    dach(g, 'bohlen');
    rauchloch(g, S.esse.x);
    const p = welt(g, S.esse.x, S.esse.z), flamme = new THREE.Group();
    flamme.position.set(p.x, g.y0 + 0.8, p.z);
    const a = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.36, 6).translate(0, 0.18, 0), new THREE.MeshBasicMaterial({ color: 0xff8a30 }));
    const b = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.22, 5).translate(0, 0.11, 0), new THREE.MeshBasicMaterial({ color: 0xffd27a }));
    flamme.add(a, b); gruppe.add(flamme);
    const f = { id: 'esse', x: p.x, y: g.y0 + 1.0, z: p.z, innen: true, deckeY: g.y0 + H + 0.7, flamme, aussen: a, kern: b, versatz: 4.2 };
    feuer.push(f);
    ziel({ art: 'feuer', id: 'esse', x: p.x, y: g.y0, z: p.z, r: 1.6, feuer: f });
    const am = welt(g, S.amboss.x, S.amboss.z), st = welt(g, S.stand.x, S.stand.z);
    g.amboss = { x: am.x, y: g.y0 + 0.7, z: am.z }; g.stand = { x: st.x, z: st.z, gier: S.stand.gier + g.dreh };
    return g;
  }

  // --- Außenanlagen ---
  // (Mega-Auftrag S2: mehrere Brunnen, etwa in der Stadt; die Funktionen unten arbeiten mit dem gewählten Brunnen)
  let brunnen = null;
  const brunnenListe = [];
  function baueAussen(o) {
    const g = rahmen(o.x, o.z, o.dreh || 0);
    g.id = o.id || o.art; g.boden = 0;
    if (o.art === 'feuer') gruppe.add(feuerstelle(aussen, g, 0, 0, 0, o.id, false));
    else if (o.art === 'stamm') {
      teil(aussen, g, new THREE.CylinderGeometry(0.22, 0.24, 1.5, 9).rotateZ(P / 2).translate(0, 0.22, 0), 'balken', 0.9, { eigen: [1, 1.1] });
      koerper(g, 0, 0, 0.75, 0.2, -0.3, 0.5);
      sitz(g, o.id, 0, 0, 0, 0.46, 0, null, 0, 0, 0.75);
    } else if (o.art === 'bank') moebel(aussen, { ...g, id: 'aussen' }, { art: 'bank', id: o.id, x: 0, z: 0, dreh: 0, l: o.l }, 0, gruppe);
    else if (o.art === 'holzstoss') {
      for (let r = 0; r < 4; r++) for (let i = 0; i < 6 - r; i++) teil(aussen, g, new THREE.CylinderGeometry(0.09, 0.09, 0.9, 6).rotateX(P / 2).translate(-0.5 + i * 0.2 + r * 0.1, 0.1 + r * 0.17, 0), 'balken', 0.95 + 0.3 * ton(), { eigen: [0.4, 0.6] });
      koerper(g, 0, 0, 0.62, 0.46, -0.3, 0.75);
    } else if (o.art === 'zaun') {
      // Flechtzaun: Staken im Boden, dazwischen dicht geflochtene Ruten
      for (let z = -o.l / 2; z <= o.l / 2 + 0.01; z += o.l / Math.round(o.l / 0.6)) teil(aussen, g, walze(0.035, 0.045, 1.12 + 0.1 * ton(), 0, 0.56, z, 5), 'balken', 0.8, { eigen: [0.2, 0.8] });
      teil(aussen, g, box(0.08, 0.92, o.l + 0.06, 0, 0.5, 0), 'flecht', 1);
      koerper(g, 0, 0, 0.07, o.l / 2, -0.3, 0.95);
    } else if (o.art === 'garten') {
      // Krautgarten: Flechtzaun ringsum mit einer Lücke im Süden, Beete mit Kohl, Lauch, Rüben und Erbsen an Reisern
      const hb = o.b / 2, ht = o.t / 2;
      const zaun = (x0, z0, x1, z1) => {
        const lang = hyp(x1 - x0, z1 - z0), laengsX = Math.abs(x1 - x0) > Math.abs(z1 - z0), n = Math.round(lang / 0.6);
        for (let i = 0; i <= n; i++) teil(aussen, g, walze(0.03, 0.04, 1.0 + 0.1 * ton(), x0 + (x1 - x0) * i / n, 0.5, z0 + (z1 - z0) * i / n, 5), 'balken', 0.8, { eigen: [0.2, 0.8] });
        teil(aussen, g, laengsX ? box(lang, 0.82, 0.07, (x0 + x1) / 2, 0.44, z0) : box(0.07, 0.82, lang, x0, 0.44, (z0 + z1) / 2), 'flecht', 1);
        koerper(g, (x0 + x1) / 2, (z0 + z1) / 2, laengsX ? lang / 2 : 0.06, laengsX ? 0.06 : lang / 2, -0.3, 0.86);
      };
      zaun(-hb, -ht, hb, -ht); zaun(-hb, -ht, -hb, ht); zaun(hb, -ht, hb, ht); zaun(-hb, ht, o.tor - 0.6, ht); zaun(o.tor + 0.6, ht, hb, ht);
      const gruen = [0x7d9a6c, 0x5d8046, 0x6c9450, 0x5f8a42, 0x6a9a48];
      (o.beete || []).forEach((art, bi, alle) => {
        const bx = (bi - (alle.length - 1) / 2) * (o.b - 1.4) / alle.length, lang = o.t - 1.8;
        teil(aussen, g, box(1.05, 0.13, lang, bx, 0.065, 0), 'acker', 0.85 + 0.1 * ton(), { meter: 1.1 });
        if (art === 'kohl') for (const sx of [-0.25, 0.25]) for (let z = -lang / 2 + 0.35; z < lang / 2 - 0.2; z += 0.62) {
          teil(aussen, g, new THREE.SphereGeometry(0.25, 7, 4).scale(1, 0.4, 1).translate(bx + sx, 0.2, z), gruen[1], 0.9 + 0.2 * ton());
          teil(aussen, g, new THREE.SphereGeometry(0.15, 7, 5).scale(1, 0.85, 1).translate(bx + sx, 0.27, z), gruen[0], 0.9 + 0.2 * ton());
        } else if (art === 'lauch') for (const sx of [-0.3, 0, 0.3]) for (let z = -lang / 2 + 0.25; z < lang / 2 - 0.15; z += 0.34) {
          teil(aussen, g, new THREE.ConeGeometry(0.045, 0.42 + 0.1 * ton(), 4).translate(bx + sx, 0.33, z), gruen[2], 0.85 + 0.3 * ton());
        } else if (art === 'rueben') for (const sx of [-0.28, 0.28]) for (let z = -lang / 2 + 0.3; z < lang / 2 - 0.15; z += 0.45) {
          teil(aussen, g, new THREE.SphereGeometry(0.16, 6, 4).scale(1, 0.75, 1).translate(bx + sx, 0.2, z), gruen[3], 0.85 + 0.3 * ton());
        } else if (art === 'erbsen') for (let z = -lang / 2 + 0.4; z < lang / 2 - 0.3; z += 0.7) {
          // Erbsen ranken an eingesteckten Reisern (keine Stangenbohnen: die kamen erst aus Amerika)
          for (const sx of [-1, 1]) teil(aussen, g, new THREE.CylinderGeometry(0.012, 0.02, 1.35, 4).rotateZ(sx * 0.22).translate(bx + sx * 0.16, 0.72, z), 'balken', 0.9, { eigen: [0.1, 1] });
          teil(aussen, g, new THREE.SphereGeometry(0.3, 6, 5).scale(0.8, 1.5, 0.9).translate(bx, 0.62, z), gruen[4], 0.85 + 0.3 * ton());
        }
      });
    } else if (o.art === 'heuhaufen') {
      // Heu um eine Stange geschichtet
      const profil = [[1.22, 0], [1.38, 0.5], [1.3, 1.2], [0.92, 1.9], [0.34, 2.4], [0.03, 2.56]].map(([r, y]) => new THREE.Vector2(r, y));
      teil(aussen, g, new THREE.LatheGeometry(profil, 10), 'heu', 1.05, { eigen: [5, 1.7] });
      teil(aussen, g, walze(0.035, 0.045, 3.1, 0, 1.55, 0, 5), 'balken', 0.8, { eigen: [0.2, 2] });
      rund(g, 0, 0, 1.22, 2.2);
    } else if (o.art === 'dung') {
      // Dunghaufen am Stall, darin eine hölzerne Gabel
      teil(aussen, g, kuppel(1.25).scale(1, 0.42, 0.8), 'heu', 0.62, { eigen: [4, 1], toenung: 0xb8997a });
      teil(aussen, g, new THREE.CylinderGeometry(0.02, 0.022, 1.3, 5).rotateZ(0.32).translate(0.35, 0.95, 0.1), 'balken', 1, { eigen: [0.1, 1] });
      rund(g, 0, 0, 0.85, 0.45);
    } else if (o.art === 'bienen') {
      // Bienenstand: drei Strohkörbe auf einem Brett
      for (const s of [-1, 1]) teil(aussen, g, walze(0.11, 0.12, 0.45, s * 0.7, 0.225, 0, 7), 'balken', 0.85, { eigen: [0.5, 0.3] });
      teil(aussen, g, box(1.9, 0.06, 0.5, 0, 0.48, 0), 'bohlen', 0.9, { meter: 1.2, quer: true });
      const korb = [[0.2, 0], [0.225, 0.12], [0.2, 0.25], [0.12, 0.36], [0.02, 0.41]].map(([r, y]) => new THREE.Vector2(r, y));
      for (const x of [-0.6, 0, 0.6]) {
        teil(aussen, g, new THREE.LatheGeometry(korb, 9).translate(x, 0.51, 0), 'stroh', 1.2, { eigen: [0.2, 1.3], quer: true });
        teil(aussen, g, box(0.07, 0.035, 0.02, x, 0.55, 0.205), 0x1a1510, 1);
      }
      koerper(g, 0, 0, 0.95, 0.27, -0.3, 0.95);
    } else if (o.art === 'backofen') {
      // Backofen im Freien: Lehmkuppel auf einem Sockel aus Bruchstein, Mundloch nach vorn
      teil(aussen, g, box(1.55, 0.55, 1.55, 0, 0.275, 0), 'stein', 0.95, { meter: 1.6 });
      teil(aussen, g, kuppel(0.74, 10).scale(1, 0.88, 1).translate(0, 0.55, 0), 'lehm', 0.9, { eigen: [3, 1], toenung: 0xf0d6bc });
      teil(aussen, g, box(0.42, 0.2, 0.06, 0, 0.66, 0.72), 0x16120e, 1); teil(aussen, g, halbrund(0.21, 0.06).translate(0, 0.76, 0.72), 0x16120e, 1);
      teil(aussen, g, box(0.6, 0.05, 0.3, 0, 0.56, 0.85), 'stein', 0.8, { meter: 1.6 });
      rund(g, 0, 0, 0.86, 1.15);
    } else if (o.art === 'karren') {
      // Zweirädriger Karren mit Scheibenrädern und Gabeldeichsel
      for (const s of [-1, 1]) {
        teil(aussen, g, new THREE.CylinderGeometry(0.56, 0.56, 0.07, 14).rotateX(P / 2).translate(0, 0.56, s * 0.64), 'bohlen', 0.9, { eigen: [1.2, 0.05] });
        teil(aussen, g, new THREE.CylinderGeometry(0.09, 0.09, 0.16, 7).rotateX(P / 2).translate(0, 0.56, s * 0.66), 'balken', 0.7, { eigen: [0.3, 0.1] });
        teil(aussen, g, box(1.9, 0.34, 0.05, 0, 0.88, s * 0.5), 'bohlen', 0.95, { meter: 1.4, quer: true });
        teil(aussen, g, new THREE.BoxGeometry(1.85, 0.07, 0.07).rotateZ(-0.33).translate(1.82, 0.4, s * 0.36), 'balken', 0.9, { quer: true });
      }
      teil(aussen, g, box(0.09, 0.09, 1.36, 0, 0.56, 0), 'balken', 0.75);
      teil(aussen, g, box(1.9, 0.07, 1.0, 0, 0.69, 0), 'bohlen', 0.85, { meter: 1.4, quer: true });
      for (const s of [-1, 1]) teil(aussen, g, box(0.05, 0.34, 1.0, s * 0.95, 0.88, 0), 'bohlen', 0.9, { meter: 1.4 });
      koerper(g, 0, 0, 1.0, 0.66, -0.3, 1.05);
    } else if (o.art === 'trog') {
      // Tränke: ausgehöhlter Stamm auf zwei Klötzen
      for (const s of [-1, 1]) teil(aussen, g, box(0.3, 0.16, 0.5, s * 0.55, 0.08, 0), 'balken', 0.8);
      teil(aussen, g, box(1.7, 0.34, 0.46, 0, 0.33, 0), 'balken', 0.9, { quer: true });
      teil(aussen, g, box(1.5, 0.02, 0.3, 0, 0.505, 0), FARBE.wasser, 1); teil(aussen, g, box(1.52, 0.01, 0.32, 0, 0.502, 0), 'balken', 0.5);
      koerper(g, 0, 0, 0.85, 0.23, -0.3, 0.52);
      troege.push({ g, y: g.y0 + 0.505, hx: 0.75, hz: 0.15 });     // (Wasserfläche, für das Pferd: Etappe M5)
    } else if (o.art === 'anbinde') {
      // Anbindebalken auf zwei Pfosten
      for (const s of [-1, 1]) teil(aussen, g, box(0.13, 1.12, 0.13, s * 1.1, 0.56, 0), 'balken', 0.85);
      teil(aussen, g, new THREE.CylinderGeometry(0.055, 0.06, 2.6, 6).rotateZ(P / 2).translate(0, 1.06, 0), 'balken', 1.05, { eigen: [0.3, 1.6] });
      koerper(g, 0, 0, 1.3, 0.07, -0.3, 1.12);
    } else if (o.art === 'brunnen') {
      teil(aussen, g, walze(0.75, 0.8, 0.8, 0, 0.4, 0, 12), 'stein', 1, { eigen: [1.9, 0.31] });
      teil(aussen, g, walze(0.58, 0.58, 0.02, 0, 0.81, 0, 12), FARBE.wasser, 1);
      for (const s of [-1, 1]) teil(aussen, g, box(0.12, 2.0, 0.12, s * 0.85, 1.0, 0), 'balken', 0.85);
      teil(aussen, g, box(1.9, 0.12, 0.12, 0, 2.0, 0), 'balken', 0.85, { quer: true });
      rund(g, 0, 0, 0.82, 1.0);
      baueBrunnenTeile(g, 'brunnen');
    }
  }
  // Bewegliche Teile eines Brunnens (Welle mit Kurbel, Eimer am Seil, Kelle am Haken) und sein Ziel; die festen Teile
  // (Kranz, Pfosten, Querholz) baut der Aufrufer. g: Lage wie bei Gebäuden (wx, wz, y0, dreh, cos, sin)
  function baueBrunnenTeile(g, id) {
    const B = K.brunnen, WH = B.wellenHoehe, KA = B.kurbelArm;
    // (Etappe M5) Welle mit Kurbel als eigenes, drehbares Teil, niedriger, damit die Figur die Kurbel dreht; das Seil
    // läuft von der Mitte der Welle zum Henkel des Eimers. Die Kurbel sitzt außen am Pfosten auf der Seite +x.
    const welle = new THREE.Group(), dreh = new THREE.Group(), w0 = welt(g, 0, 0);
    welle.position.set(w0.x, g.y0 + WH, w0.z); welle.rotation.y = g.dreh; welle.add(dreh);
    dreh.add(new THREE.Mesh(mergeGeometries([
      faerbe(new THREE.CylinderGeometry(0.07, 0.07, 1.62, 8).rotateZ(P / 2), 'balken', 1.1, { eigen: [0.3, 1] }),
      faerbe(new THREE.CylinderGeometry(0.088, 0.088, 0.34, 8).rotateZ(P / 2).translate(B.seil, 0, 0), FARBE.stoff, 0.9),
      faerbe(box(0.05, KA + 0.06, 0.06, 0.95, -KA / 2, 0), 'balken', 0.9),
      faerbe(new THREE.CylinderGeometry(0.024, 0.024, 0.2, 6).rotateZ(P / 2).translate(1.05, -KA, 0), 'balken', 1.05),
    ]), matInnen));
    gruppe.add(welle);
    const eimer = new THREE.Group(), seil = new THREE.Mesh(faerbe(walze(0.012, 0.012, 1, 0, 0.5, 0, 4), FARBE.stoff), matInnen);
    eimer.add(new THREE.Mesh(mergeGeometries([
      faerbe(walze(0.15, 0.12, 0.26, 0, 0.13, 0, 8), 'bohlen', 1, { eigen: [1.5, 0.2] }),
      faerbe(new THREE.TorusGeometry(0.15, 0.008, 4, 12, P).translate(0, 0.27, 0), FARBE.eisen, 0.8),
    ]), matInnen));
    const fuellung = new THREE.Mesh(faerbe(walze(0.135, 0.135, 0.01, 0, 0.22, 0, 8), FARBE.wasser, 1), matInnen);
    fuellung.visible = false; eimer.add(fuellung);
    // (Mega-Auftrag 6.1: Das Seil läuft nahe der Kurbel von der Welle, damit die Figur den Eimer mit einer Hand erreicht,
    // während die andere die Kurbel hält; x, z: über dieser Stelle hängt der Eimer, mx, mz: Mitte des Brunnens)
    const sp = welt(g, B.seil, 0);
    eimer.position.set(sp.x, g.y0 + 0.86, sp.z); seil.position.copy(eimer.position);
    gruppe.add(eimer, seil);
    // Schöpfkelle aus Holz am Haken des Pfostens (für den, der keinen Becher dabei hat): Ursprung im Griff am Stielende,
    // der Stiel hängt nach unten, die Schale darunter; in der Hand zeigt die Schale nach vorn
    const kelle = new THREE.Mesh(mergeGeometries([
      faerbe(new THREE.CylinderGeometry(0.06, 0.045, 0.06, 9, 1, true).translate(0, -0.105, 0.11), 'balken', 1.15),
      faerbe(new THREE.CircleGeometry(0.045, 9).rotateX(-P / 2).translate(0, -0.135, 0.11), 'balken', 1.0),
      faerbe(new THREE.CylinderGeometry(0.009, 0.011, 0.114, 5).rotateX(-0.586).translate(0, -0.0275, 0.0185), 'balken', 1.05),
    ]), matInnen.clone());
    kelle.material.side = THREE.DoubleSide; kelle.castShadow = true;
    kelle.userData.schale = new THREE.Vector3(0, -0.105, 0.11);    // Mitte der Schale
    gruppe.add(kelle);
    const b = { id, eimer, seil, welle, dreh, fuellung, kelle, g, oben: g.y0 + WH, ruhe: g.y0 + 0.86, tief: g.y0 + 0.2, hoch: g.y0 + B.eimerHoch, x: sp.x, z: sp.z, mx: g.wx, mz: g.wz, y0: g.y0, winkel: 0, kurbelArm: KA, frei: false, kelleInHand: false };
    brunnenListe.push(b);
    const vorher = brunnen; brunnen = b; setzeEimer(b.ruhe); haengeKelle(); brunnen = vorher || b;
    // Standplatz an der Kurbel: neben dem Rand auf der Seite der Kurbel, Blick quer zur Welle (lokal −z)
    b.ziel = zielBei(g, 'brunnen', id, 0, 0, 0, B.stand[0], B.stand[1], P, { r: 1.9, brunnen: b });
    return b;
  }
  // (Mega-Auftrag S2) Brunnen an einer Stelle der Welt (Stadt): bewegliche Teile und Ziel; der Ablauf wählt ihn beim Start.
  // Das Ziel (b.ziel) gehört nicht zu den Zielen des Dorfs: Der Aufrufer meldet es beim Interaktionssystem an
  // (fuegeZielHinzu), damit nichts im Dorf, etwa der Alltag der Bewohner, einen Brunnen der Stadt wählt.
  function baueBrunnen(p) {
    const b = baueBrunnenTeile({ wx: p.wx, wz: p.wz, y0: p.y0, dreh: p.dreh || 0, cos: Math.cos(p.dreh || 0), sin: Math.sin(p.dreh || 0) }, p.id || `brunnen-${brunnenListe.length + 1}`);
    const i = ziele.indexOf(b.ziel);
    if (i >= 0) ziele.splice(i, 1);
    return b;
  }
  function waehleBrunnen(b) { if (b && brunnenListe.includes(b)) brunnen = b; }
  // Eimer am Seil über der Mitte (Höhe y) bzw. frei an einem Punkt (x, y, z; kipp: Neigung zum Trinken, rad); das Seil
  // läuft dann schräg von der Welle zum Henkel. Die Kurbel dreht sich mit dem Seil (abgewickelte Länge / Halbmesser).
  const seilOben = new THREE.Vector3(), seilUnten = new THREE.Vector3(), seilRichtung = new THREE.Vector3(), OBEN = new THREE.Vector3(0, 1, 0);
  function setzeSeil() {
    const b = brunnen, e = b.eimer;
    seilOben.set(b.x, b.oben - 0.088, b.z);
    seilUnten.set(0, 0.27, 0).applyQuaternion(e.quaternion).add(e.position);
    seilRichtung.subVectors(seilOben, seilUnten);
    const laenge = Math.max(0.01, seilRichtung.length());
    b.seil.position.copy(seilUnten); b.seil.scale.set(1, laenge, 1);
    b.seil.quaternion.setFromUnitVectors(OBEN, seilRichtung.multiplyScalar(1 / laenge));
  }
  function setzeEimer(y) {
    const b = brunnen;
    b.frei = false; b.eimer.position.set(b.x, y, b.z); b.eimer.rotation.set(0, 0, 0);
    b.winkel = CONFIG.dorf.brunnen.kurbelNull + (b.ruhe - y) / 0.088; b.dreh.rotation.x = b.winkel;
    setzeSeil();
  }
  function setzeEimerFrei(x, y, z, kipp = 0, gier = 0) {
    const b = brunnen;
    b.frei = true; b.eimer.position.set(x, y, z); b.eimer.rotation.set(kipp, gier, 0, 'YXZ');
    setzeSeil();
  }
  // Griff der Kurbel in der Welt (beim Winkel der Welle); versatz längs des Griffs (Mega-Auftrag 6.1: zwei Hände,
  // die rechte außen, die linke innen)
  function kurbelGriff(aus, versatz = 0) {
    const b = brunnen, w = b.winkel;
    aus.set(1.1 + versatz, -b.kurbelArm * Math.cos(w), -b.kurbelArm * Math.sin(w));
    return b.welle.localToWorld(aus);
  }
  // Scheitel des Henkels in der Welt (dort greift die Hand)
  function henkelPunkt(aus) {
    const e = brunnen.eimer;
    e.updateMatrixWorld(true);
    return e.localToWorld(aus.set(0, 0.42, 0));
  }
  // Punkt im Raum des Brunnens (x längs der Welle, Kurbel bei +x; y über dem Boden) in der Welt
  function brunnenPunkt(aus, lx, ly, lz) {
    const g = brunnen.g, w = welt(g, lx, lz);
    return aus.set(w.x, g.y0 + ly, w.z);
  }
  // Schöpfkelle: am Haken des Pfostens (Stiel senkrecht, Schale zum Brunnen hin) bzw. in der Hand (eltern: Hand der
  // Figur; die Interaktion richtet sie dann aus)
  function haengeKelle() {
    const b = brunnen, K = CONFIG.dorf.brunnen, h = K.haken;
    if (b.kelle.parent !== gruppe) gruppe.add(b.kelle);
    brunnenPunkt(b.kelle.position, h[0], h[1], h[2]); b.kelle.rotation.set(0.6, b.g.dreh, 0, 'YXZ');
    b.kelleInHand = false;
  }
  function nimmKelle(eltern) {
    const b = brunnen;
    eltern.add(b.kelle); b.kelle.position.set(0, 0, 0); b.kelle.rotation.set(0, 0, 0);
    b.kelleInHand = true;
  }

  const gebaeude = D.gebaeude.map(baue);
  // (Mega-Auftrag N2.3) An den Traufen und vor den Türen sammelt sich Regenwasser früher: Das Pfützenfeld des Geländes
  // steigt dort (je Gebäude Stellen gut einen Meter vor den Wänden, vor der Tür mehr)
  if (gelaende.verstaerkePfuetzen) {
    const stellen = [], NP = CONFIG.naesse.traufe;
    for (const g of gebaeude) {
      if (!g.b || !g.t) continue;
      const ab = NP.abstand;
      for (let lx = -g.b / 2; lx <= g.b / 2 + 0.01; lx += NP.schritt) for (const lz of [g.t / 2 + ab, -g.t / 2 - ab]) { const w = welt(g, lx, lz); stellen.push({ x: w.x, z: w.z, r: NP.halbmesser, staerke: NP.staerke }); }
      for (let lz = -g.t / 2; lz <= g.t / 2 + 0.01; lz += NP.schritt) for (const lx of [g.b / 2 + ab, -g.b / 2 - ab]) { const w = welt(g, lx, lz); stellen.push({ x: w.x, z: w.z, r: NP.halbmesser, staerke: NP.staerke * 0.7 }); }
      if (g.tuer) { const w = welt(g, g.tuer.x || 0, g.t / 2 + NP.tuerAbstand); stellen.push({ x: w.x, z: w.z, r: NP.halbmesser * 1.2, staerke: NP.tuer }); }
    }
    gelaende.verstaerkePfuetzen(stellen);
  }
  D.aussen.forEach(baueAussen);
  // Türen und Läden je Gebäude (für die Sichtbarkeit der Innenräume)
  for (const q of objekte.values()) if (q.g && (q.art === 'tuer' || q.art === 'laden')) (q.g.oeffnungen = q.g.oeffnungen || []).push(q);
  // gemeinsame Netze der Läden und der üblichen Türen (je ein Zeichenaufruf)
  function gemeinsam(form, lagen, name) {
    const n = new THREE.InstancedMesh(form, matAussen, Math.max(1, lagen.length));
    n.count = lagen.length; n.name = name; n.castShadow = true;
    lagen.forEach((l, i) => { l.updateMatrix(); n.setMatrixAt(i, l.matrix); });
    n.instanceMatrix.needsUpdate = true; n.computeBoundingSphere();
    gruppe.add(n);
    return n;
  }
  ladenNetz = gemeinsam(ladenForm(), ladenLagen, 'dorf-laeden');
  if (tuerForm) tuerNetz = gemeinsam(tuerForm, tuerLagen, 'dorf-tueren');
  const netz = new THREE.Mesh(mergeGeometries(aussen), matAussen);
  netz.name = 'dorf-aussen';
  netz.castShadow = true; netz.receiveShadow = true;
  gruppe.add(netz);
  for (const q of aussen) q.dispose();
  const scheinNetz = new THREE.Mesh(mergeGeometries(schein), new THREE.MeshBasicMaterial({ vertexColors: true, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, side: THREE.DoubleSide, fog: false }));
  scheinNetz.name = 'dorf-schein'; scheinNetz.visible = false;
  gruppe.add(scheinNetz);
  for (const q of schein) q.dispose();

  // --- Gegenstände zum Aufheben ---
  const sachGeo = {
    brot: () => faerbe(new THREE.SphereGeometry(0.13, 8, 5).scale(1, 0.55, 0.75).translate(0, 0.07, 0), 0x9a6a36),
    krug: () => mergeGeometries([faerbe(walze(0.07, 0.09, 0.2, 0, 0.1, 0, 8), 0x8c5a3c), faerbe(walze(0.05, 0.07, 0.07, 0, 0.235, 0, 8), 0x7a4c32)]),
    apfel: () => faerbe(new THREE.SphereGeometry(0.045, 7, 5).translate(0, 0.045, 0), 0xa83a2a),
    holzscheit: () => faerbe(new THREE.CylinderGeometry(0.06, 0.06, 0.42, 6).rotateZ(P / 2).translate(0, 0.06, 0), 0x7d5b39),
    messer: () => mergeGeometries([faerbe(box(0.16, 0.012, 0.03, 0.08, 0.012, 0), 0xb9bcc2), faerbe(box(0.1, 0.022, 0.026, -0.05, 0.012, 0), 0x4f3a26)]),
    seil: () => faerbe(new THREE.TorusGeometry(0.14, 0.028, 5, 12).rotateX(P / 2).translate(0, 0.03, 0), 0xb6a47a),
    beutel: () => mergeGeometries([faerbe(new THREE.SphereGeometry(0.09, 7, 5).scale(1, 0.85, 1).translate(0, 0.075, 0), 0x6e5238), faerbe(new THREE.ConeGeometry(0.045, 0.07, 6).translate(0, 0.17, 0), 0x5a432e)]),
    // Experiment (Etappe E9): Angel (Haselrute mit aufgewickelter Schnur) und Fisch
    angel: () => mergeGeometries([faerbe(new THREE.CylinderGeometry(0.008, 0.016, 2.4, 5).rotateZ(P / 2).translate(0, 0.02, 0), 0x6b5a3a), faerbe(new THREE.TorusGeometry(0.05, 0.012, 4, 8).rotateX(P / 2).translate(-0.9, 0.03, 0), 0xcabb96)]),
    fisch: () => mergeGeometries([faerbe(new THREE.SphereGeometry(0.07, 7, 5).scale(2.3, 0.55, 0.9).translate(0, 0.04, 0), 0x8f9a94), faerbe(new THREE.ConeGeometry(0.06, 0.1, 4).rotateZ(P / 2).scale(1, 1, 0.3).translate(-0.19, 0.04, 0), 0x6f7a76)]),
    bratfisch: () => mergeGeometries([faerbe(new THREE.SphereGeometry(0.07, 7, 5).scale(2.2, 0.5, 0.85).translate(0, 0.04, 0), 0x8a5a2e), faerbe(new THREE.ConeGeometry(0.06, 0.1, 4).rotateZ(P / 2).scale(1, 1, 0.3).translate(-0.18, 0.04, 0), 0x5e3c1f)]),
    // Experiment (Etappe E8): Eimer und der verlorene Beutel aus den Aufträgen
    eimer: () => faerbe(walze(0.15, 0.12, 0.26, 0, 0.13, 0, 9), 0x7a5a3a),
    wassereimer: () => mergeGeometries([faerbe(walze(0.15, 0.12, 0.26, 0, 0.13, 0, 9), 0x7a5a3a), faerbe(walze(0.135, 0.135, 0.02, 0, 0.255, 0, 9), 0x5d7f8c)]),
    fundbeutel: () => mergeGeometries([faerbe(new THREE.SphereGeometry(0.09, 7, 5).scale(1, 0.85, 1).translate(0, 0.075, 0), 0x8a3f2c), faerbe(new THREE.ConeGeometry(0.045, 0.07, 6).translate(0, 0.17, 0), 0x5a432e)]),
    // Etappe M7: Axt (liegend) und Silberring
    axt: () => mergeGeometries([faerbe(new THREE.CylinderGeometry(0.016, 0.018, 0.68, 6).rotateZ(P / 2).translate(0, 0.02, 0), 0x6b4f34), faerbe(box(0.12, 0.03, 0.15, 0.3, 0.02, 0.04), FARBE.eisen)]),
    silberring: () => faerbe(new THREE.TorusGeometry(0.012, 0.003, 5, 12).rotateX(P / 2).translate(0, 0.004, 0), 0xc8ccd2),
    // Mega-Auftrag N3: Klumpen Bienenwachs
    wachs: () => faerbe(new THREE.SphereGeometry(0.055, 7, 5).scale(1.2, 0.6, 0.9).translate(0, 0.033, 0), 0xd8b35c),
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
    // (der älteste geht; Gegenstände eines Auftrags bleiben, Mega-Auftrag 6.2)
    if (abgelegt.length >= K.abgelegtMax) { const weg = abgelegt.find((s) => !SACHEN[s.art].auftrag); if (weg) nimmSache(weg); }
    return neueSache(`a-${++abgelegtNr}`, art, x, y, z, false);
  }

  // --- Türen, Läden, Truhen: öffnen und schließen ---
  function stelle(o) {
    if (o.art === 'tuer') {
      o.gruppe.rotation.y = o.g.dreh + o.wert * T.winkel; if (o.gruppe2) o.gruppe2.rotation.y = o.g.dreh - o.wert * T.winkel; o.sperre.aus = Math.abs(o.wert) > 0.25;
      if (o.nr >= 0 && tuerNetz) { o.gruppe.updateMatrix(); tuerNetz.setMatrixAt(o.nr, o.gruppe.matrix); tuerNetz.instanceMatrix.needsUpdate = true; }
    } else if (o.art === 'laden') {
      o.gruppe.rotation.y = o.basis - o.wert * K.ladenWinkel;
      if (ladenNetz) { o.gruppe.updateMatrix(); ladenNetz.setMatrixAt(o.nr, o.gruppe.matrix); ladenNetz.instanceMatrix.needsUpdate = true; }
    }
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
  // (Etappe M6: g.raeume: weitere Räume in Gebäudekoordinaten [x0, x1, z0, z1], etwa Chor und Apsis der Kirche;
  // die offene Schmiede zählt als überdacht, g.offen: Ziele darin bleiben von draußen anwählbar)
  // Weitere Innenräume melden Erweiterungen mit registriereInnen an (etwa das Gasthaus): eine Prüfung (x, z) → Haus
  // (ein festes Objekt mit id) oder null. Sie wird vor den Häusern des Weilers gefragt. (Einbau des Gasthauses, G3)
  const weitereInnen = [];
  function registriereInnen(pruefung) { if (typeof pruefung === 'function' && !weitereInnen.includes(pruefung)) weitereInnen.push(pruefung); }
  function innen(x, z) {
    for (const p of weitereInnen) { const h = p(x, z); if (h) return h; }
    if ((x - M.x) ** 2 + (z - M.z) ** 2 > (D.radius + 6) ** 2) return null;
    for (const g of gebaeude) {
      if (!g.begehbar) continue;
      const l = lokal(g, x, z);
      if (Math.abs(l.x) < g.ix + 0.04 && Math.abs(l.z) < g.iz + 0.04) return g;
      if (g.raeume) for (const r of g.raeume) if (l.x > r[0] && l.x < r[1] && l.z > r[2] && l.z < r[3]) return g;
    }
    return null;
  }
  // Wasserfläche eines Trogs an dieser Stelle (-Infinity: kein Trog)
  function trogWasser(x, z, rand = 0) {
    for (const t of troege) { const l = lokal(t.g, x, z); if (Math.abs(l.x) < t.hx + rand && Math.abs(l.z) < t.hz + rand) return t.y; }
    return -Infinity;
  }
  // Nächster Punkt einer Trog-Wasserfläche im Umkreis r (null: keiner)
  function trogNah(x, z, r) {
    let beste = null, bd = r;
    for (const t of troege) {
      const l = lokal(t.g, x, z), lx = Math.max(-t.hx + 0.1, Math.min(t.hx - 0.1, l.x)), lz = Math.max(-t.hz, Math.min(t.hz, l.z)), w = welt(t.g, lx, lz), d = hyp(w.x - x, w.z - z);
      if (d < bd) { bd = d; beste = { x: w.x, z: w.z, y: t.y }; }
    }
    return beste;
  }
  // Wärme des nächsten Feuers an dieser Stelle (0 … 1) und sein Abstand
  const nahe = { waerme: 0, abstand: Infinity, feuer: null };
  function feuerBei(x, y, z) {
    nahe.waerme = 0; nahe.abstand = Infinity; nahe.feuer = null;
    for (const f of feuer) {
      if (Math.abs(f.y - y) > 2.2) continue;
      const d = hyp(f.x - x, f.z - z);
      if (d < nahe.abstand) { nahe.abstand = d; nahe.feuer = f; }
    }
    if (nahe.feuer) nahe.waerme = Math.max(0, Math.min(1, (K.feuer.waermeRadius - nahe.abstand) / (K.feuer.waermeRadius - 1)));
    return nahe;
  }

  // --- Licht der Feuer (fester Vorrat, damit keine Shader neu übersetzt werden) und Rauch ---
  const lichter = [];
  // (Mega-Auftrag N3: weitere Lichtstellen ohne Wärme und Rauch, etwa die Kerzen der Kirche: { x, y, z, haus, kraft,
  // flackern, aus }; y + 0,75 ist die Höhe des Lichts wie bei den Feuern)
  const lichtquellen = [];
  for (let i = 0; i < K.lichterMax; i++) { const l = new THREE.PointLight(K.feuer.farbe, 0, K.feuer.reichweite, K.feuer.abfall); l.userData.f = null; l.userData.w = 0; lichter.push(l); gruppe.add(l); }
  const RJ = K.rauchJeFeuerMax, rauch = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.2, 1), new THREE.MeshLambertMaterial({ color: 0xb8b3aa, emissive: 0x2a2826, transparent: true, opacity: 0.26, depthWrite: false }), (feuer.length + rauchloecher.length) * RJ);
  rauch.frustumCulled = false; rauch.count = (feuer.length + rauchloecher.length) * RJ;
  const rauchstellen = [...feuer, ...rauchloecher];     // Feuer und die Rauchlöcher der Häuser
  gruppe.add(rauch);
  const mat = new THREE.Matrix4(), qI = new THREE.Quaternion(), sk = new THREE.Vector3(), ps = new THREE.Vector3();
  let stufe = K.stufen.mittel, zeit = 0, lichtUhr = 0, warNah = true;
  const wunsch = [], LW = K.feuerLicht;
  const glatt = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

  // Licht der Feuer (Etappe M4; vorher wechselten die Lichter alle 0,6 s hart zum nächsten Feuer und gingen am
  // Rand des Dorfs schlagartig aus). Die Lichter des Vorrats gehören den nächsten Feuern; wechselt ein Licht das
  // Feuer, blendet es dort aus und am neuen Feuer ein. Ein Feuer, das schon Licht hat, behält es, bis ein anderes
  // deutlich näher ist. Mit dem Abstand zur Figur wird das Licht weich schwächer. Ein Herdfeuer leuchtet nur,
  // solange die Figur im selben Haus ist: Die Lichter werfen keine Schatten und schienen sonst durch die Wände.
  function lichtSchritt(dt, o, aktiv) {
    lichtUhr -= dt;
    if (lichtUhr <= 0) {
      lichtUhr = LW.wahlTakt;
      const imHaus = aktiv ? innen(o.figur.x, o.figur.z) : null;
      wunsch.length = 0;
      if (aktiv) for (const q of feuer.concat(lichtquellen)) {
        if (q.aus && lichtquellen.includes(q)) continue;
        if (q.haus && q.haus !== imHaus) continue;
        const d2 = (q.x - o.kamera.x) ** 2 + (q.z - o.kamera.z) ** 2;
        if (d2 > LW.ausBei * LW.ausBei) continue;
        q.lichtRang = d2 * (lichter.some((l) => l.userData.f === q && l.userData.w > 0) ? LW.halten : 1);
        wunsch.push(q);
      }
      wunsch.sort((a, b) => a.lichtRang - b.lichtRang);
      if (wunsch.length > stufe.lichter) wunsch.length = stufe.lichter;
    }
    for (const l of lichter) {
      const u = l.userData, soll = !!u.f && wunsch.includes(u.f) && (feuer.includes(u.f) || (lichtquellen.includes(u.f) && !u.f.aus));
      u.w = soll ? Math.min(1, u.w + dt / LW.blende) : Math.max(0, u.w - dt / LW.blende);
      if (!soll && u.w === 0) u.f = null;
    }
    for (const q of wunsch) {
      if (lichter.some((l) => l.userData.f === q)) continue;
      const frei = lichter.find((l) => !l.userData.f);
      if (!frei) break;
      frei.userData.f = q; frei.userData.w = 0; frei.position.set(q.x, q.y + 0.75, q.z);
    }
    for (const l of lichter) {
      const f = l.userData.f;
      const fern = f ? 1 - glatt(LW.vollBis, LW.ausBei, hyp(f.x - o.kamera.x, f.z - o.kamera.z)) : 0;
      l.intensity = f ? K.feuer.staerke * (f.flackern ?? 1) * (f.kraft ?? 1) * glatt(0, 1, l.userData.w) * fern : 0;
    }
  }

  // o: { kamera (Position), figur (Position), windRichtung, windStaerke }
  function aktualisiere(dt, o) {
    zeit += dt;
    const fern = hyp(o.kamera.x - M.x, o.kamera.z - M.z);
    // (Experiment, Etappe E9: Ein Lagerfeuer in der Liste (fremd) hält Licht und Flackern auch fern des Dorfs in Gang)
    // (Mega-Auftrag S2: nur Licht und Flackern, etwa für Fackeln und Herdfeuer der Stadt; Rauch und Innenräume des Dorfs nur nah)
    const nahDorf = fern < K.aktivRadius, nah = nahDorf || feuer.some((q) => q.fremd);
    // Türen, Läden und Truhen bewegen sich immer zu Ende (auch für Tests ohne Kamera)
    for (const q of objekte.values()) {
      if (q.wert === q.soll) continue;
      const rate = dt / (q.art === 'tuer' ? T.dauer : q.art === 'laden' ? K.ladenDauer : K.truheDauer), d = q.soll - q.wert;
      q.wert = Math.abs(d) <= rate ? q.soll : q.wert + Math.sign(d) * rate;
      stelle(q);
    }
    if (!nah) {
      // (die Lichter blenden aus, statt auszugehen)
      if (lichter.some((l) => l.userData.f)) lichtSchritt(dt, o, false);
      if (warNah) { warNah = false; rauch.visible = false; for (const g of gebaeude) if (g.innenGruppe) g.innenGruppe.visible = false; }
      return;
    }
    warNah = true; rauch.visible = nahDorf;
    // (Etappe M6: Von draußen ist ein Innenraum nur zu sehen, wenn Tür oder ein Laden offen ist oder die Figur dicht am
    // Haus steht, wo die Kamera durch die Wand blicken kann; das spart Zeichenaufrufe bei zehn begehbaren Gebäuden)
    for (const g of gebaeude) if (g.innenGruppe) {
      if (!nahDorf) { g.innenGruppe.visible = false; continue; }
      const d = hyp(o.figur.x - g.wx, o.figur.z - g.wz);
      g.innenGruppe.visible = d < K.innenSicht && (d < K.innenNah + Math.max(g.b, g.t) / 2 || (g.oeffnungen || []).some((q) => Math.abs(q.wert) > 0.02));
    }
    // Flammen flackern; die nächsten Feuer erhalten ein Licht
    for (const f of feuer) {
      const t = zeit * K.feuer.flackerTempo + f.versatz;
      f.flackern = 1 + K.feuer.flackern * (0.55 * Math.sin(t) + 0.3 * Math.sin(t * 2.31 + 1.3) + 0.15 * Math.sin(t * 5.17 + 0.4));
      f.aussen.scale.set(f.flackern, 0.8 + (f.flackern - 1) * 2.4 + 0.12 * Math.sin(t * 1.7), f.flackern);
      f.kern.scale.y = 0.9 + 0.25 * Math.sin(t * 2.1 + 1);
    }
    lichtSchritt(dt, o, true);
    if (!nahDorf) return;
    // Rauch: steigt auf und zieht mit dem Wind (im Haus nur bis unter die Decke)
    const wx = Math.sin(o.windRichtung) * o.windStaerke, wz = Math.cos(o.windRichtung) * o.windStaerke;
    rauchstellen.forEach((f, fi) => {
      const hoch = Math.min(K.rauchHoehe, f.deckeY - f.y);
      for (let i = 0; i < RJ; i++) {
        // (Etappe M8: Ein gelöschtes Feuer, aus = true, raucht nicht; die Dorffeuer brennen nur nachts und im Winter)
        const t = (zeit * K.rauchTempo + i / stufe.rauch + f.versatz * 0.37) % 1, an = i < stufe.rauch && !f.aus;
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
    gruppe, daten: D, gebaeude, ziele, feuer, rauchloecher, lichtquellen, materialien: { aussen: matAussen, innen: matInnen }, netz, schein: scheinNetz, objekte, sachen, sitze, brunnen, ankunft, welt, lokal,
    innen, registriereInnen, trogWasser, trogNah, feuerBei, aktualisiere, setzeOffen, setzeEimer, setzeEimerFrei, kurbelGriff, henkelPunkt, brunnenPunkt, haengeKelle, nimmKelle, nimmSache, legeSache, lies, wende,
    baueBrunnen, waehleBrunnen, get brunnenListe() { return brunnenListe; },
    setzeQualitaet(name) { stufe = K.stufen[name] || K.stufen.mittel; },
    get stufe() { return stufe; },
  };
}
