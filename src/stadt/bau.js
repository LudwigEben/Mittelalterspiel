// Bau der Stadt (Mega-Auftrag, Teil S): Mauer mit Zinnen und Wehrgang, Mauertürme, Tortürme mit Durchfahrt, Häuser
// (giebelständig, Fachwerk aus Lehm und Balken, Bohlen oder Stein, Dächer aus Stroh, Schindeln oder Ziegeln), Sonderbauten
// (Stadtkirche mit Westturm und Apsis, Gasthaus, Steinhäuser, Wohnturm, Stadthof, Spital, Schmiede), Brunnen, Marktstände
// und Marktkreuz. Alles prozedural mit den Flächen des Dorfs (src/dorf/flaechen.js); die Teile werden je Abschnitt der
// Stadt (Kantenlänge CONFIG.stadt.abschnitt) zu einem Netz zusammengefasst, damit die Abschnitte nach Sicht ein- und
// ausgeblendet werden können. Dazu Kollisionskörper (Quader und Walzen in Weltkoordinaten).
//
// Gebäudekoordinaten wie im Dorf: Boden bei y = 0, Mitte bei x = z = 0, Front bei +z; gedreht mit rotateY(dreh).
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { belege, vierecke } from '../dorf/flaechen.js';
import { baueMauer } from './mauer.js';
import { masseVon } from './innen.js';

const P = Math.PI;
const ZIEGEL = 0xd27c5c;          // Tönung der Schindellage zu roten Hohlziegeln (Kirche, Steinhäuser, Türme)
const hyp = (a, b) => Math.sqrt(a * a + b * b);

const box = (sx, sy, sz, x = 0, y = 0, z = 0, ry = 0) => { const q = new THREE.BoxGeometry(sx, sy, sz); if (ry) q.rotateY(ry); return q.translate(x, y, z); };
const walze = (r0, r1, h, x = 0, y = 0, z = 0, n = 10, start = 0, laenge = 2 * P) => new THREE.CylinderGeometry(r0, r1, h, n, 1, false, start, laenge).translate(x, y, z);

export function baueStadt(P0, { hoehe, C }) {
  const abschnitte = new Map(), kollision = [], gebaeude = [];
  // (Mega-Auftrag S2) nächtlicher Schein aus Fenstern und Türritzen (Weltkoordinaten), Fackeln an den Toren
  const schein = [], fackeln = [];
  let teile = 0;
  // Abschnitt eines Punkts (Weltkoordinaten)
  const kennung = (x, z) => `${Math.floor((x - P0.mitte.x + 200) / C.abschnitt)}:${Math.floor((z - P0.mitte.z + 200) / C.abschnitt)}`;
  function ablage(x, z) {
    const k = kennung(x, z);
    if (!abschnitte.has(k)) abschnitte.set(k, { kennung: k, geo: [], x: 0, z: 0, n: 0 });
    const a = abschnitte.get(k); a.x += x; a.z += z; a.n++;
    return a.geo;
  }
  // Teil in Gebäudekoordinaten belegen und in die Welt setzen (g: { wx, wz, y0, dreh, ablage })
  function teil(g, geo, farbe, ton = 1, o = {}) {
    belege(geo, farbe, ton * (g.ton || 1), o);
    geo.rotateY(g.dreh); geo.translate(g.wx, g.y0, g.wz);
    g.ablage.push(geo); teile++;
  }
  // Lage eines Gebäudes: Boden auf der höchsten Ecke (darunter ein Sockel bis zur tiefsten)
  function lage(x, z, b, t, dreh, ton = 1) {
    const c = Math.cos(dreh), s = Math.sin(dreh);
    let hoch = -Infinity, tief = Infinity;
    for (const [lx, lz] of [[-b / 2, -t / 2], [b / 2, -t / 2], [b / 2, t / 2], [-b / 2, t / 2], [0, 0]]) {
      const h = hoehe(x + lx * c + lz * s, z - lx * s + lz * c);
      hoch = Math.max(hoch, h); tief = Math.min(tief, h);
    }
    return { wx: x, wz: z, y0: hoch + 0.05, sockel: hoch - tief + 0.35, dreh, ton, ablage: ablage(x, z) };
  }
  const welt = (g, lx, lz) => { const c = Math.cos(g.dreh), s = Math.sin(g.dreh); return { x: g.wx + lx * c + lz * s, z: g.wz - lx * s + lz * c }; };
  // Leuchtende Fläche für den nächtlichen Schein (wie im Dorf: Ecken in Gebäudekoordinaten, Helligkeit je Ecke)
  function leuchte(g, ecken, hell) {
    const geo = vierecke([{ ecken, aus: [0, 0, 1] }]), c = new Float32Array(ecken.length * 3);
    hell.forEach((h, i) => { c[i * 3] = h; c[i * 3 + 1] = h * 0.58; c[i * 3 + 2] = h * 0.22; });
    geo.setAttribute('color', new THREE.BufferAttribute(c, 3));
    geo.rotateY(g.dreh); geo.translate(g.wx, g.y0, g.wz);
    schein.push(geo);
  }
  // fester Zufall je Gebäude (0 … 1)
  const los = (x, z, k = 1) => { const r = Math.sin(x * 12.9898 + z * 78.233 + k * 37.719) * 43758.5453; return r - Math.floor(r); };
  function quader(g, lx, lz, hx, hz, y0, y1, dreh = 0) {
    const w = welt(g, lx, lz);
    // (unten bis unter die tiefste Ecke: am Hang darf die Figur nicht unter dem Körper durchgehen)
    kollision.push({ typ: 'quader', x: w.x, z: w.z, y0: g.y0 + y0 - (y0 <= 0 ? g.sockel || 0 : 0), y1: g.y0 + y1, hx, hz, dreh: g.dreh + dreh });
  }

  // --- Dachformen ---
  // Satteldach mit First entlang z (giebelständig): Traufhöhe h, Neigung a, Überstand an Traufe und Giebel
  function satteldach(g, b, t, h, a, farbe, o = {}) {
    const ue = o.traufe ?? 0.4, ug = o.giebel ?? 0.3, dick = o.dick ?? (farbe === 'stroh' ? 0.32 : 0.14), oz = o.z || 0;
    const halb = b / 2 + ue, L = halb / Math.cos(a), first = h + (b / 2) * Math.tan(a);
    for (const sg of [1, -1]) {
      const q = box(L, dick, t + 2 * ug, 0, 0, 0);
      q.rotateZ(-sg * a);
      // Unterkante an der Traufe: Mitte der Fläche auf halber Länge
      q.translate(sg * (halb / 2), h - ue * Math.tan(a) + (halb / 2) * Math.tan(a) + dick / 2, oz);
      teil(g, q, farbe, 1, { toenung: o.toenung ?? null, quer: true });
    }
    // Giebeldreiecke (Wandfarbe) vorn und hinten
    const giebel = [];
    for (const zs of [t / 2, -t / 2]) giebel.push({ ecken: [[-b / 2, h, zs + oz], [b / 2, h, zs + oz], [0, first, zs + oz]], aus: [0, 0, Math.sign(zs)] });
    teil(g, vierecke(giebel), o.giebelFarbe || 'lehm', 1);
    return first;
  }
  // Zeltdach (Pyramide) über einem Rechteck
  function zeltdach(g, b, t, h, hoch, farbe, toenung = null, y = 0, x = 0, z = 0) {
    const q = new THREE.ConeGeometry(Math.SQRT1_2, 1, 4, 1).rotateY(P / 4).scale(b + 0.5, hoch, t + 0.5).translate(x, h + hoch / 2 + y, z);
    teil(g, q, farbe, 1, { toenung });
  }

  // --- Fachwerk: Pfosten, Schwelle, Rähm, Riegel auf allen vier Seiten (dünne Balken vor der Lehmwand) ---
  function fachwerk(g, b, t, h, geschosse) {
    const d = 0.18, v = 0.04, teile2 = [];
    for (const [w, tiefe, z0, ausX] of [[b, t, 0, 0], [t, b, 0, 1]]) {
      for (const sg of [1, -1]) {
        const off = (ausX ? b : t) / 2 + v;
        const n = Math.max(2, Math.round(w / 1.6));
        for (let i = 0; i <= n; i++) {
          const u = -w / 2 + (w * i) / n;
          teile2.push(ausX ? box(d, h, d, sg * off, h / 2, u) : box(d, h, d, u, h / 2, sg * off));
        }
        for (const y of [0.12, h - 0.1, ...(geschosse > 1 ? [h / 2] : []), h * (geschosse > 1 ? 0.25 : 0.45)]) teile2.push(ausX ? box(d, d, w, sg * off, y, 0) : box(w, d, d, 0, y, sg * off));
      }
    }
    teil(g, mergeGeometries(teile2), 'balken', 0.95);
  }

  // --- Gewöhnliches Haus ---
  function haus(h) {
    const g = lage(h.x, h.z, h.b, h.t, h.dreh, h.ton);
    const gs = h.geschosse || 1, H = gs === 2 ? 5.3 : 2.8, b = h.b, t = h.t;
    if (g.sockel > 0.4) teil(g, box(b + 0.1, g.sockel, t + 0.1, 0, -g.sockel / 2 + 0.05, 0), 'stein', 0.95, { aus: [0, 1] });
    const wand = h.wand === 'stein' ? 'stein' : h.wand === 'holz' || h.wand === 'bohlen' ? 'bohlen' : 'lehm';
    teil(g, box(b, H, t, 0, H / 2, 0), wand, 1, { quer: wand === 'bohlen' });
    if (wand === 'lehm') fachwerk(g, b, t, H, gs);
    // Tür vorn (etwas aus der Mitte), Fensterläden
    const tx = (b / 2 - 0.9) * (h.ton > 1 ? 1 : -1) * 0.6;
    teil(g, box(1.0, 2.0, 0.1, tx, 1.0, t / 2 + 0.06), 'tuer', 1, { voll: [tx - 0.5, 0, 1.0, 2.0] });
    const fy = gs === 2 ? [1.5, 4.0] : [1.5];
    // (Mega-Auftrag S2: nachts scheint in manchen Häusern Herd- oder Kienspanlicht aus den Fenstern und durch die Türritzen)
    const L = C.licht || {}, hellFenster = los(h.x, h.z) < (L.fensterAnteil ?? 0.5), hellTuer = los(h.x, h.z, 2) < (L.tuerAnteil ?? 0.35);
    for (const y of fy) for (const fx of (b > 6.2 ? [-b / 4, b / 4] : [-tx * 1.1])) {
      if (Math.abs(fx - tx) < 1.2 && y < 2.2) continue;
      teil(g, box(0.8, 0.7, 0.06, fx, y, t / 2 + 0.03), 0x2a2018, 1);
      teil(g, box(0.4, 0.74, 0.05, fx - 0.62, y, t / 2 + 0.07), 'bohlen', 0.9);
      if (hellFenster && (y < 2.2 || los(h.x, h.z, 3) < 0.3)) {
        const zs = t / 2 + 0.066, u = 0.34, o = 0.29;
        leuchte(g, [[fx - u, y - o, zs], [fx + u, y - o, zs], [fx + u, y + o, zs], [fx - u, y + o, zs]], [0.62, 0.62, 0.3, 0.3]);
      }
    }
    if (hellTuer) {
      const zs = t / 2 + 0.115;
      leuchte(g, [[tx - 0.47, 0.01, zs], [tx + 0.47, 0.01, zs], [tx + 0.47, 0.045, zs], [tx - 0.47, 0.045, zs]], [0.9, 0.9, 0.9, 0.9]);
      leuchte(g, [[tx + 0.455, 0.045, zs], [tx + 0.485, 0.045, zs], [tx + 0.485, 1.95, zs], [tx + 0.455, 1.95, zs]], [0.8, 0.8, 0.45, 0.45]);
    }
    const dach = h.dach === 'ziegel' ? 'schindel' : h.dach;
    satteldach(g, b, t, H, h.dachNeigung || (dach === 'stroh' ? 0.95 : 0.85), dach, { toenung: h.dach === 'ziegel' ? ZIEGEL : null, giebelFarbe: wand === 'stein' ? 'stein' : wand });
    quader(g, 0, 0, b / 2, t / 2, -0.3, H + 1.5);
    gebaeude.push({ id: h.id, art: h.nutzung || 'wohnhaus', x: h.x, z: h.z, b, t, dreh: h.dreh, y0: g.y0, hoehe: H, dach: h.dach });
  }

  // --- Steinhaus, Wohnturm ---
  function steinhaus(bt) {
    const g = lage(bt.x, bt.z, bt.b, bt.t, bt.dreh, 1);
    const gs = bt.geschosse || 2, H = bt.art === 'wohnturm' ? 3.2 * gs : 3.0 * gs + 0.4;
    if (g.sockel > 0.4) teil(g, box(bt.b + 0.2, g.sockel, bt.t + 0.2, 0, -g.sockel / 2 + 0.05, 0), 'stein', 0.9, { aus: [0, 1] });
    teil(g, box(bt.b, H, bt.t, 0, H / 2, 0), 'stein', 1);
    // gekuppelte Rundbogenfenster (dunkle Öffnungen) in den Obergeschossen, Hocheingang mit Holztreppe
    for (let i = 1; i < gs; i++) for (const fx of [-bt.b / 4, bt.b / 4]) {
      teil(g, box(0.36, 0.9, 0.08, fx - 0.24, 3.0 * i + 1.3, bt.t / 2 + 0.02), 0x221a14);
      teil(g, box(0.36, 0.9, 0.08, fx + 0.24, 3.0 * i + 1.3, bt.t / 2 + 0.02), 0x221a14);
    }
    teil(g, box(1.1, 2.1, 0.1, 0, 1.05, bt.t / 2 + 0.06), 'tuer', 1, { voll: [-0.55, 0, 1.1, 2.1] });
    if (bt.art === 'wohnturm') {
      zeltdach(g, bt.b, bt.t, H, 4.5, 'schindel', ZIEGEL);
    } else {
      satteldach(g, bt.b, bt.t, H, 0.8, 'schindel', { toenung: ZIEGEL, giebelFarbe: 'stein', traufe: 0.3, giebel: 0.15 });
    }
    quader(g, 0, 0, bt.b / 2, bt.t / 2, -0.3, H + 1.5);
    gebaeude.push({ id: bt.id, art: bt.art, x: bt.x, z: bt.z, b: bt.b, t: bt.t, dreh: bt.dreh, y0: g.y0, hoehe: H });
  }

  // --- Gasthaus (drei Geschosse: Erdgeschoss aus Stein, darüber Fachwerk) ---
  function gasthaus(bt) {
    const g = lage(bt.x, bt.z, bt.b, bt.t, bt.dreh, 1), b = bt.b, t = bt.t, E = 3.3, O = 2.9, H = E + 2 * O;
    if (g.sockel > 0.4) teil(g, box(b + 0.2, g.sockel, t + 0.2, 0, -g.sockel / 2 + 0.05, 0), 'stein', 0.9, { aus: [0, 1] });
    teil(g, box(b, E, t, 0, E / 2, 0), 'stein', 1);
    teil(g, box(b, 2 * O, t, 0, E + O, 0), 'lehm', 1);
    const gg = { ...g, y0: g.y0 + E };
    fachwerk(gg, b, t, 2 * O, 2);
    teil(g, box(1.6, 2.4, 0.1, 0, 1.2, t / 2 + 0.06), 'tuer', 1, { voll: [-0.8, 0, 1.6, 2.4] });
    for (const y of [E + 1.3, E + O + 1.3]) for (const fx of [-b / 3, 0, b / 3]) {
      teil(g, box(0.9, 0.8, 0.06, fx, y, t / 2 + 0.03), 0x2a2018);
      teil(g, box(0.45, 0.84, 0.05, fx - 0.7, y, t / 2 + 0.07), 'bohlen', 0.9);
    }
    // Kranz als Zeichen über der Tür
    teil(g, new THREE.TorusGeometry(0.32, 0.06, 5, 12).translate(0, 3.0, t / 2 + 0.25), 0x4b6a2c);
    satteldach(g, b, t, H, 0.9, 'schindel', { giebelFarbe: 'lehm' });
    quader(g, 0, 0, b / 2, t / 2, -0.3, H + 2);
    gebaeude.push({ id: bt.id, art: 'gasthaus', x: bt.x, z: bt.z, b, t, dreh: bt.dreh, y0: g.y0, hoehe: H });
  }

  // --- Stadtkirche: Basilika mit Mittelschiff und Seitenschiffen, Chor mit Apsis im Osten, Westturm (Front +z) ---
  function kirche(bt) {
    const g = lage(bt.x, bt.z, bt.b, bt.t, bt.dreh, 1), B = bt.b, T = bt.t;
    const turmT = 8, chorT = 7, schiffT = T - turmT - chorT - 3.5;      // Länge des Langhauses
    const zTurm = T / 2 - turmT / 2, zSchiff = T / 2 - turmT - schiffT / 2, zChor = zSchiff - schiffT / 2 - chorT / 2;
    const mitte = 7.2, seite = (B - mitte) / 2, hMitte = 12.5, hSeite = 6.5;
    if (g.sockel > 0.4) teil(g, box(B + 0.4, g.sockel, T, 0, -g.sockel / 2 + 0.05, 0), 'stein', 0.9, { aus: [0, 1] });
    // Mittelschiff (Obergaden) und Seitenschiffe
    teil(g, box(mitte, hMitte, schiffT, 0, hMitte / 2, zSchiff), 'kalk', 0.97);
    for (const sg of [1, -1]) {
      teil(g, box(seite, hSeite, schiffT, sg * (mitte / 2 + seite / 2), hSeite / 2, zSchiff), 'kalk', 0.95);
      // Pultdach der Seitenschiffe
      const a = Math.atan2(2.0, seite), L = (seite + 0.5) / Math.cos(a);
      const q = box(L, 0.16, schiffT + 0.4).rotateZ(sg * a).translate(sg * (mitte / 2 + seite / 2 + 0.2), hSeite + 1.0 + 0.1, zSchiff);
      teil(g, q, 'schindel', 1, { toenung: ZIEGEL, quer: true });
      // Fenster des Obergadens und der Seitenschiffe (kleine Rundbogenfenster, dunkel)
      for (let i = 0; i < 5; i++) {
        const z = zSchiff - schiffT / 2 + (schiffT * (i + 0.5)) / 5;
        teil(g, box(0.08, 1.4, 0.6, sg * (mitte / 2 + 0.02), hSeite + 3.2, z), 0x3a4048);
        teil(g, box(0.08, 1.2, 0.55, sg * (B / 2 + 0.02), 3.6, z), 0x3a4048);
        // Lisenen an den Seitenschiffen
        teil(g, box(0.12, hSeite, 0.5, sg * (B / 2 + 0.06), hSeite / 2, z + schiffT / 10), 'kalk', 0.9);
      }
    }
    satteldach(g, mitte, schiffT, hMitte, 0.62, 'schindel', { toenung: ZIEGEL, giebelFarbe: 'kalk', traufe: 0.35, giebel: 0.1, z: zSchiff });
    // Chor und Apsis
    const hChor = 10;
    teil(g, box(mitte, hChor, chorT, 0, hChor / 2, zChor), 'kalk', 0.96);
    satteldach(g, mitte, chorT, hChor, 0.62, 'schindel', { toenung: ZIEGEL, giebelFarbe: 'kalk', traufe: 0.3, giebel: 0, z: zChor });
    const zApsis = zChor - chorT / 2;
    teil(g, walze(3.3, 3.3, 7.5, 0, 3.75, zApsis, 12, P / 2, P), 'kalk', 0.95);
    teil(g, new THREE.ConeGeometry(3.6, 2.6, 12, 1, false, P / 2, P).translate(0, 7.5 + 1.3, zApsis), 'schindel', 1, { toenung: ZIEGEL });
    // Westturm mit Schallarkaden und Zeltdach
    const hTurm = 27;
    teil(g, box(turmT, hTurm, turmT, 0, hTurm / 2, zTurm), 'stein', 1);
    for (const [sx, sz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      for (const k of [-0.9, 0.9]) {
        const x = sx ? sx * (turmT / 2 + 0.02) : k, z = sz ? zTurm + sz * (turmT / 2 + 0.02) : zTurm + k;
        teil(g, box(sx ? 0.08 : 0.7, 1.8, sx ? 0.7 : 0.08, x, hTurm - 2.6, z), 0x1d1a18);
      }
    }
    // Rundbogenfries unter der Traufe des Turms (Reihe kleiner Konsolen)
    for (let i = 0; i < 8; i++) for (const sg of [1, -1]) teil(g, box(0.3, 0.3, 0.18, -turmT / 2 + 0.5 + i, hTurm - 0.6, zTurm + sg * (turmT / 2 + 0.09)), 'stein', 0.85);
    zeltdach(g, turmT, turmT, hTurm, 9, 'schindel', ZIEGEL, 0, 0, zTurm);
    // Portal im Westen (Front, +z)
    teil(g, box(2.0, 3.4, 0.12, 0, 1.7, T / 2 + 0.04), 'tuer', 1, { voll: [-1.0, 0, 2.0, 3.4] });
    teil(g, walze(1.25, 1.25, 0.3, 0, 0, 0, 10, -P / 2, P).rotateX(-P / 2).translate(0, 3.4, T / 2 + 0.1), 'stein', 0.85);
    // Kollision: Langhaus, Chor, Turm, Apsis
    quader(g, 0, zSchiff, B / 2, schiffT / 2, -0.3, hMitte + 3);
    quader(g, 0, zChor, mitte / 2, chorT / 2, -0.3, hChor + 3);
    quader(g, 0, zTurm, turmT / 2, turmT / 2, -0.3, hTurm + 9);
    const wa = welt(g, 0, zApsis - 1.6);
    kollision.push({ typ: 'zylinder', x: wa.x, z: wa.z, r: 2.6, y0: g.y0 - 0.3, y1: g.y0 + 9 });
    gebaeude.push({ id: bt.id, art: 'kirche', x: bt.x, z: bt.z, b: B, t: T, dreh: bt.dreh, y0: g.y0, hoehe: hTurm + 9 });
  }

  // --- Hof (Stadthof des Klosters): Mauer mit Tor, Steinhaus und Scheune ---
  function hof(bt) {
    const g = lage(bt.x, bt.z, bt.b, bt.t, bt.dreh, 1), b = bt.b, t = bt.t, h = 2.6;
    for (const [sx, sz, lb, lt] of [[0, -1, b, 0.6], [-1, 0, 0.6, t], [1, 0, 0.6, t]]) teil(g, box(lb, h, lt, (sx * b) / 2, h / 2, (sz * t) / 2), 'stein', 0.95);
    for (const sg of [-1, 1]) teil(g, box(b / 2 - 2, h, 0.6, sg * (b / 4 + 1), h / 2, t / 2), 'stein', 0.95);
    teil(g, box(3.6, 3.2, 0.12, 0, 1.6, t / 2 + 0.1), 'tuer', 1, { voll: [-1.8, 0, 3.6, 3.2] });
    const w = welt(g, -b / 4, -t / 4);
    steinhaus({ id: `${bt.id}-haus`, art: 'steinhaus', x: w.x, z: w.z, b: b / 2 - 1.5, t: t / 2 - 1, dreh: bt.dreh, geschosse: 2 });
    const w2 = welt(g, b / 4, -t / 4);
    haus({ id: `${bt.id}-scheune`, x: w2.x, z: w2.z, b: b / 2 - 1.5, t: t / 2 - 1, dreh: bt.dreh, geschosse: 1, wand: 'bohlen', dach: 'stroh', nutzung: 'scheune', ton: 1 });
    for (const [sx, sz, lb, lt] of [[0, -1, b, 0.6], [-1, 0, 0.6, t], [1, 0, 0.6, t]]) quader(g, (sx * b) / 2, (sz * t) / 2, lb / 2, lt / 2, -0.3, h);
    for (const sg of [-1, 1]) quader(g, sg * (b / 4 + 1), t / 2, b / 4 - 1, 0.3, -0.3, h);
  }

  // --- Mauer mit Wehrgang, Treppen und Mauertürmen: src/stadt/mauer.js ---
  // Torturm mit Durchfahrt (Front +z nach außen), Torflügel offen, Zeltdach
  function tor(t) {
    const g = lage(t.x, t.z, t.breite, t.tiefe, t.gier, 1), b = t.breite, d = t.tiefe, H = t.hoehe, [dw, dh] = t.durchfahrt;
    g.y0 -= Math.min(g.sockel, 0.6);
    const pfeiler = (b - dw) / 2;
    for (const sg of [1, -1]) {
      teil(g, box(pfeiler, H, d, sg * (dw / 2 + pfeiler / 2), H / 2, 0), 'stein', 1);
      quader(g, sg * (dw / 2 + pfeiler / 2), 0, pfeiler / 2, d / 2, -0.3, H + 1);
    }
    teil(g, box(dw, H - dh, d, 0, dh + (H - dh) / 2, 0), 'stein', 1);
    // Rundbogen an beiden Seiten der Durchfahrt (Bogensteine) und Gewölbe
    for (const sg of [1, -1]) teil(g, walze(dw / 2 + 0.35, dw / 2 + 0.35, 0.25, 0, 0, 0, 12, -P / 2, P).rotateX(-P / 2).translate(0, dh - dw / 2, sg * (d / 2 + 0.05)), 'stein', 0.85);
    // Torflügel: offen an die Wände der Durchfahrt geklappt (Bohlen mit Bändern)
    for (const sg of [1, -1]) teil(g, box(0.12, dh - 0.3, dw / 2, sg * (dw / 2 - 0.1), (dh - 0.3) / 2, d / 2 - dw / 4 - 0.2), 'tuer', 1, { voll: [-dw / 4, 0, dw / 2, dh - 0.3] });
    // Fenster und Zeltdach
    for (const sg of [1, -1]) teil(g, box(0.6, 1.0, 0.1, 0, H - 2.5, sg * (d / 2 + 0.03)), 0x1d1a18);
    zeltdach(g, b, d, H, 6.5, 'schindel', ZIEGEL);
    // (Mega-Auftrag S2) Fackeln beiderseits der Durchfahrt, außen und innen: Halter aus Eisen, Fackel aus Holz mit Pechkopf
    const F = C.licht && C.licht.fackel;
    if (F) for (const seite of [1, -1]) for (const sg of [1, -1]) {
      const lx = sg * (dw / 2 + F.seite), lz = seite * (d / 2 + F.abstand), y = F.hoehe;
      teil(g, box(0.04, 0.04, F.abstand + 0.04, lx, y - 0.22, seite * (d / 2 + F.abstand / 2)), 0x2d2c2b, 1);
      teil(g, walze(0.05, 0.05, 0.05, lx, y - 0.22, lz, 6), 0x2d2c2b, 1);
      teil(g, walze(0.028, 0.022, 0.62, lx, y - 0.25, lz, 6), 'balken', 0.8);
      teil(g, walze(0.05, 0.04, 0.15, lx, y + 0.1, lz, 7), 0x2a2420, 1);
      const w = welt(g, lx, lz);
      fackeln.push({ id: `fackel-${t.id}-${seite > 0 ? 'aussen' : 'innen'}-${sg > 0 ? 'r' : 'l'}`, x: w.x, y: g.y0 + y + 0.18, z: w.z, tor: t.id });
    }
    gebaeude.push({ id: `tor-${t.id}`, art: 'tor', x: t.x, z: t.z, b, t: d, dreh: t.gier, y0: g.y0, hoehe: H });
  }

  // --- Brunnen, Marktstände, Marktkreuz ---
  // Ziehbrunnen mit den Maßen des Dorfbrunnens (Kranz, Pfosten, Querholz; Welle, Eimer und Kelle baut der Bau des Dorfs,
  // damit der Ablauf am Brunnen derselbe ist), darüber ein kleines Satteldach auf verlängerten Pfosten
  const brunnenLage = [];
  function brunnen(b, i) {
    const g = lage(b.x, b.z, 2, 2, 0, 1);
    teil(g, walze(0.75, 0.8, 0.8, 0, 0.4, 0, 12), 'stein', 1);
    teil(g, walze(0.58, 0.58, 0.02, 0, 0.81, 0, 12), 0x1d2b33, 1);
    for (const sg of [-1, 1]) teil(g, box(0.12, 2.75, 0.12, sg * 0.85, 1.375, 0), 'balken', 0.85);
    teil(g, box(1.9, 0.12, 0.12, 0, 2.0, 0), 'balken', 0.85, { quer: true });
    satteldach(g, 2.0, 1.7, 2.75, 0.62, 'schindel', { traufe: 0.2, giebel: 0.15, giebelFarbe: 'bohlen', dick: 0.08 });
    kollision.push({ typ: 'zylinder', x: b.x, z: b.z, r: 0.82, y0: g.y0 - 0.3, y1: g.y0 + 1.0 });
    brunnenLage.push({ id: `stadt-brunnen-${i + 1}`, wx: b.x, wz: b.z, y0: g.y0, dreh: 0 });
  }
  function stand(s) {
    const g = lage(s.x, s.z, s.b, s.t, s.dreh, 1);
    teil(g, box(s.b, 0.08, s.t * 0.8, 0, 0.85, 0), 'bohlen', 0.9, { quer: true });
    for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) teil(g, box(0.1, 2.3, 0.1, sx * (s.b / 2 - 0.1), 1.15, sz * (s.t / 2 - 0.1)), 'balken');
    const q = box(s.b + 0.4, 0.04, s.t + 0.5).rotateX(0.18).translate(0, 2.3, 0);
    teil(g, q, 0xb9a77f, 1);
    quader(g, 0, 0, s.b / 2, s.t * 0.4, 0, 1.0);
  }
  function kreuz(k) {
    const g = lage(k.x, k.z, 2, 2, 0, 1);
    teil(g, box(2.2, 0.3, 2.2, 0, 0.15, 0), 'stein', 0.9);
    teil(g, box(1.5, 0.3, 1.5, 0, 0.45, 0), 'stein', 0.92);
    teil(g, box(0.3, 3.4, 0.3, 0, 2.3, 0), 'stein', 0.95);
    teil(g, box(1.3, 0.28, 0.28, 0, 3.4, 0), 'stein', 0.95);
    quader(g, 0, 0, 1.1, 1.1, 0, 1.0);
  }

  // --- Bohlenwege (Mega-Auftrag S2): quer verlegte Bohlen auf nassen Gassen, in Stücken dem Gelände folgend; ein niedriger
  // Kollisionskörper je Stück trägt Figur und Pferd (unter der Stufenhöhe: Er sperrt nichts) ---
  const bohlenInfo = { gassen: 0, stuecke: 0, laenge: 0 };
  function bohlen(s) {
    const B = C.bohlen, breite = s.breite - 2 * B.rand;
    for (let i = 0; i < s.welt.length - 1; i++) {
      const [ax, az] = s.welt[i], [bx, bz] = s.welt[i + 1], l = hyp(bx - ax, bz - az), n = Math.max(1, Math.round(l / B.stueck)), lk = l / n;
      const dreh = Math.atan2(bx - ax, bz - az), qx = Math.cos(dreh), qz = -Math.sin(dreh);
      for (let k = 0; k < n; k++) {
        const u = (k + 0.5) / n, xm = ax + (bx - ax) * u, zm = az + (bz - az) * u;
        // Oberkante über dem höchsten Punkt quer zur Gasse; Neigung entlang der Gasse wie das Gelände
        let hq = -Infinity;
        for (const q of [-0.5, 0, 0.5]) hq = Math.max(hq, hoehe(xm + qx * q * breite, zm + qz * q * breite));
        const hv = hoehe(xm - Math.sin(dreh) * lk / 2, zm - Math.cos(dreh) * lk / 2), hh = hoehe(xm + Math.sin(dreh) * lk / 2, zm + Math.cos(dreh) * lk / 2);
        const neig = Math.atan2(hh - hv, lk), oben = hq + B.ueber;
        const g = { wx: xm, wz: zm, y0: oben, dreh, ton: 0.9 + 0.2 * los(xm, zm), ablage: ablage(xm, zm) };
        teil(g, box(breite, B.dicke, lk + 0.02, 0, -B.dicke / 2, 0).rotateX(-neig), 'bohlen', 0.85 + 0.1 * los(xm, zm, 5), { quer: true });
        kollision.push({ typ: 'quader', x: xm, z: zm, y0: oben - 0.6, y1: oben, hx: breite / 2, hz: lk / 2, dreh });
        bohlenInfo.stuecke++; bohlenInfo.laenge += lk;
      }
    }
    bohlenInfo.gassen++;
  }

  // --- Alles bauen ---
  const mauer = baueMauer(P0, { teil, ablage, box, hoehe, kollision }, C);
  for (const t of P0.tore) tor(t);
  for (const bt of P0.bauten) {
    if (bt.art === 'kirche') kirche(bt);
    else if (bt.art === 'gasthaus') gasthaus(bt);
    else if (bt.art === 'steinhaus' || bt.art === 'wohnturm') steinhaus(bt);
    else if (bt.art === 'hof') hof(bt);
    else haus({ ...bt, geschosse: bt.art === 'spital' ? 2 : 1, wand: bt.art === 'schmiede' ? 'stein' : 'lehm', dach: bt.art === 'schmiede' ? 'schindel' : 'stroh', nutzung: bt.art, ton: 1 });
  }
  // (begehbare Häuser baut der Bau des Dorfs mit Innenraum: src/stadt/innenbau.js; hier nur ihr Sockel bis zum Gelände und,
  // wo die Tür am Hang tiefer liegt als der Boden, eine Stufe davor. Bodenhöhe: höchster Eckpunkt)
  const begehbar = {};
  for (const h of P0.haeuser) {
    if (!h.begehbar) { haus(h); continue; }
    const { b, t, tuerX } = masseVon(h), g = lage(h.x, h.z, b, t, h.dreh, h.ton);
    teil(g, box(b + 0.1, g.sockel, t + 0.1, 0, -g.sockel / 2 + 0.01, 0), 'stein', 0.95, { aus: [0, 1] });
    const vor = welt(g, tuerX, t / 2 + 0.45), unter = g.y0 - hoehe(vor.x, vor.z);
    if (unter > 0.28) {
      const oben = -unter / 2;
      teil(g, box(1.3, unter / 2 + 0.3, 0.5, tuerX, oben - (unter / 2 + 0.3) / 2, t / 2 + 0.3), 'stein', 0.9);
      quader(g, tuerX, t / 2 + 0.3, 0.65, 0.25, oben - unter / 2 - 0.3, oben);
    }
    begehbar[h.id] = { y0: g.y0, stufe: unter > 0.28 ? +unter.toFixed(2) : 0 };
  }
  P0.brunnen.forEach(brunnen);
  if (C.bohlen) for (const s of P0.strassen) if (C.bohlen.gassen.includes(s.id)) bohlen(s);
  for (const s of P0.staende) stand(s);
  kreuz(P0.kreuz);

  // Netze je Abschnitt
  const netze = [];
  for (const a of abschnitte.values()) {
    if (!a.geo.length) continue;
    const geo = mergeGeometries(a.geo);
    for (const q of a.geo) q.dispose();
    geo.computeBoundingSphere();
    netze.push({ kennung: a.kennung, geo, x: a.x / a.n, z: a.z / a.n });
  }
  const scheinGeo = schein.length ? mergeGeometries(schein) : null;
  for (const q of schein) q.dispose();
  return {
    netze, kollision, gebaeude, mauer, brunnen: brunnenLage, schein: scheinGeo, fackeln, bohlen: bohlenInfo, begehbar,
    info: { teile, abschnitte: netze.length, dreiecke: netze.reduce((s, n) => s + (n.geo.index ? n.geo.index.count / 3 : n.geo.attributes.position.count / 3), 0), schein: schein.length, kollision: kollision.length },
  };
}
