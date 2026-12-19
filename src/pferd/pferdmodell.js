// Pferd: Rumpf, Hals, Kopf, Ohren, Mähne, Schweif, vier Beine, Sattel der Zeit und Zaumzeug. Fell und Mähne sind
// einfärbbar. Koordinaten des Körpers: Ursprung in der Körpermitte, +Z vorn, +Y oben, +X links.
// Gestalt (Experiment, Etappe E10): glatte Röhren, je Gelenk ein Netz (Bausteine in ../figur/gestalt.js). Gelenke,
// Maße und Anschlagpunkte für Reiter und Zügel sind die der Stufe 1b.
import * as THREE from 'three';
import { CONFIG } from '../config.js';
import { FELLFARBEN, MAEHNENFARBEN, SATTELFARBEN } from '../daten/pferde.js';
import { rohr, fuege, forme, faerbe, kugel, quader, walze, verhaeltnis, stoffMaterial } from '../figur/gestalt.js';

const EISEN = 0x6f757c, AUGE = 0x0c0a09, HUF = 0x1c1815;
const weich = (t) => { const x = Math.max(0, Math.min(1, t)); return x * x * (3 - 2 * x); };

export function erzeugePferdmodell() {
  const k = CONFIG.pferd.widerrist / 1.5;       // Maßstab
  // Farben nach Rolle (Fell, heller Bauch, Beine, Nase, Mähne); setzeFarben tauscht sie aus
  const F = { fell: 0x6b4428, hell: 0x7a5233, beine: 0x241a14, nase: 0x2b211b, maehne: 0x1a1614 };
  const M = {
    fell: stoffMaterial(F.fell, 'fell'), beine: stoffMaterial(F.beine, 'fell'), maehne: stoffMaterial(F.maehne, 'haar', { side: THREE.DoubleSide }),
    huf: stoffMaterial(HUF), leder: stoffMaterial(SATTELFARBEN.leder, 'leder', { side: THREE.DoubleSide }),
  };
  const netz = (geo, material, eltern, schatten = true) => { const m = new THREE.Mesh(geo, material); m.castShadow = schatten; eltern.add(m); return m; };
  // Teil mit Farbrolle (Name aus F oder fester Hex-Wert) und Helligkeit
  const mit = (geo, rolle, f = 1) => { geo.userData.rolle = rolle; geo.userData.f = f; return geo; };
  const gefaerbt = [];
  // Fasst Teile zusammen und merkt sich je Bereich die Rolle, damit setzeFarben die Eckfarben neu setzen kann
  function fuegeRollen(teile, basis) {
    const bereiche = []; let start = 0;
    for (const g of teile) { const n = g.attributes.position.count; bereiche.push({ start, n, rolle: g.userData.rolle ?? basis, f: g.userData.f ?? 1 }); start += n; }
    const geo = fuege(teile), c = geo.attributes.color;
    geo.userData = { bereiche, basis, hell: Float32Array.from({ length: c.count }, (_, i) => c.getX(i)) };
    gefaerbt.push(geo);
    return geo;
  }
  const farbe = (rolle) => (typeof rolle === 'number' ? rolle : F[rolle]);
  function faerbeNeu(geo) {
    const c = geo.attributes.color, d = geo.userData;
    for (const b of d.bereiche) {
      const [r, g, bl] = verhaeltnis(farbe(b.rolle), farbe(d.basis), b.f);
      for (let i = b.start; i < b.start + b.n; i++) c.setXYZ(i, r * d.hell[i], g * d.hell[i], bl * d.hell[i]);
    }
    c.needsUpdate = true;
  }
  // Röhre längs des Körpers: Ringe { z, rx (halbe Breite), ry (halbe Höhe), y (Mitte) }; Winkel π liegt oben
  const laengs = (ringe, n, opt = {}) => rohr(ringe.map((r) => ({ y: r.z * k, rx: r.rx * k, rz: (r.ry ?? r.rx) * k, x: (r.x || 0) * k, z: -(r.y || 0) * k, f: r.f, falten: r.falten })), n, { kachelM: 0.12, ...opt, achse: 'z' });
  // Röhre längs eines Glieds (Hals, Kopf, Bein): Ringe { y, rx, rz, z } in Einheiten des Maßstabs
  const glied = (ringe, n, opt = {}) => rohr(ringe.map((r) => ({ ...r, y: r.y * k, rx: r.rx * k, rz: (r.rz ?? r.rx) * k, x: (r.x || 0) * k, z: (r.z || 0) * k })), n, { kachelM: 0.12, ...opt });

  // Maße
  const masse = {
    mitteHoch: 1.1 * k,                          // Höhe der Körpermitte über dem Boden
    oberbein: 0.56 * k, unterbein: 0.56 * k, huf: 0.07 * k,
    // Gelenke der Beine im Körper (Schulter und Hüfte): vorn links, vorn rechts, hinten links, hinten rechts
    gelenke: [
      new THREE.Vector3(0.17 * k, 0.05 * k, 0.5 * k), new THREE.Vector3(-0.17 * k, 0.05 * k, 0.5 * k),
      new THREE.Vector3(0.18 * k, 0.06 * k, -0.55 * k), new THREE.Vector3(-0.18 * k, 0.06 * k, -0.55 * k),
    ],
    sattel: new THREE.Vector3(0, 0.47 * k, -0.04 * k),          // Becken des Reiters
    buegel: [new THREE.Vector3(0.37 * k, -0.2 * k, 0.1 * k), new THREE.Vector3(-0.37 * k, -0.2 * k, 0.1 * k)],
    maul: new THREE.Vector3(0, 0.58 * k, 0),                    // Kopfspitze, im Kopf
  };

  // wurzel: unbewegte Gruppe der Szene; koerper: Körper mit Blickrichtung, Neigung und Wippen
  const wurzel = new THREE.Group();
  wurzel.name = 'pferd';
  const koerper = new THREE.Group();
  koerper.rotation.order = 'YXZ';
  wurzel.add(koerper);

  // Rumpf: Kruppe, Flanke, Bauch, Gurtlage, Schulter und Brust als eine Röhre; dazu Schulter- und Keulenmuskel
  const rumpf = new THREE.Group();
  koerper.add(rumpf);
  const RUMPF = [
    { z: -0.81, rx: 0.05, ry: 0.07, y: 0.12 }, { z: -0.77, rx: 0.19, ry: 0.2, y: 0.1 }, { z: -0.64, rx: 0.31, ry: 0.32, y: 0.075 },
    { z: -0.44, rx: 0.345, ry: 0.365, y: 0.05 }, { z: -0.2, rx: 0.325, ry: 0.345, y: 0.0 }, { z: 0.05, rx: 0.33, ry: 0.35, y: -0.015 },
    { z: 0.3, rx: 0.32, ry: 0.365, y: 0.0 }, { z: 0.48, rx: 0.295, ry: 0.385, y: 0.02 }, { z: 0.64, rx: 0.255, ry: 0.335, y: 0.0 },
    { z: 0.76, rx: 0.17, ry: 0.24, y: -0.03 }, { z: 0.82, rx: 0.06, ry: 0.09, y: -0.04 },
  ];
  // Halbe Breite, halbe Höhe und Mitte des Rumpfs an der Stelle z (für Sattel, Decke und Gurt)
  const rumpfBei = (z) => {
    let i = 1; while (i < RUMPF.length - 1 && RUMPF[i].z < z) i++;
    const a = RUMPF[i - 1], b = RUMPF[i], t = Math.max(0, Math.min(1, (z - a.z) / (b.z - a.z)));
    return { z, rx: a.rx + (b.rx - a.rx) * t, ry: a.ry + (b.ry - a.ry) * t, y: a.y + (b.y - a.y) * t };
  };
  // Der Rücken ist schmaler als der Bauch; der Bauch ist heller
  const schmal = (v) => { if (v.y > 0) v.x *= 1 - 0.2 * Math.min(1, v.y / (0.38 * k)) ** 2; };
  const leib = forme(laengs(RUMPF, 18, { deckelA: true, deckelE: true }), schmal);
  { const c = leib.attributes.color, p = leib.attributes.position; for (let i = 0; i < c.count; i++) { const h = 1 + 0.16 * weich((-0.12 * k - p.getY(i)) / (0.2 * k)); c.setXYZ(i, h, h, h); } }
  const muskeln = [];
  for (const s of [1, -1]) {
    muskeln.push(kugel(k, 0.1, 0.27, 0.15, 10, 8).rotateX(0.25).translate(s * 0.185 * k, 0.0, 0.46 * k), kugel(k, 0.125, 0.3, 0.21, 10, 8).rotateX(-0.2).translate(s * 0.2 * k, 0.04 * k, -0.5 * k));
  }
  netz(fuegeRollen([leib, ...muskeln], 'fell'), M.fell, rumpf);

  // Hals (dreht am Widerrist) und Kopf
  const hals = new THREE.Group();
  hals.position.set(0, 0.2 * k, 0.5 * k);
  koerper.add(hals);
  const HALS = [
    { y: -0.16, rx: 0.19, rz: 0.3, z: 0.03 }, { y: 0.08, rx: 0.165, rz: 0.265, z: 0.01 }, { y: 0.34, rx: 0.125, rz: 0.2, z: -0.012 },
    { y: 0.6, rx: 0.1, rz: 0.155, z: -0.018 }, { y: 0.78, rx: 0.09, rz: 0.135, z: -0.012 }, { y: 0.87, rx: 0.07, rz: 0.1, z: 0 },
  ];
  const halsBei = (y) => {
    let i = 1; while (i < HALS.length - 1 && HALS[i].y < y) i++;
    const a = HALS[i - 1], b = HALS[i], t = Math.max(0, Math.min(1, (y - a.y) / (b.y - a.y)));
    return { rx: a.rx + (b.rx - a.rx) * t, rz: a.rz + (b.rz - a.rz) * t, z: a.z + (b.z - a.z) * t };
  };
  netz(glied(HALS, 12, { deckelE: true }), M.fell, hals);
  const kopf = new THREE.Group();
  kopf.position.set(0, 0.8 * k, 0.01 * k);
  hals.add(kopf);
  masse.gebiss = [new THREE.Vector3(0.09 * k, 0.42 * k, 0.03 * k), new THREE.Vector3(-0.09 * k, 0.42 * k, 0.03 * k)];
  masse.zuegelRuhe = [new THREE.Vector3(0.07 * k, 0.5 * k, 0.22 * k), new THREE.Vector3(-0.07 * k, 0.5 * k, 0.22 * k)];   // am Sattel, wenn niemand reitet
  // Kopf: Genick, Stirn, Nasenrücken und Maul; -Z ist die Stirnseite, +Z die Kehlseite
  const LEDER = SATTELFARBEN.leder;
  const kopfTeile = [
    glied([
      { y: -0.07, rx: 0.06, rz: 0.08, z: 0.01 }, { y: 0.0, rx: 0.105, rz: 0.15, z: 0.022 }, { y: 0.12, rx: 0.11, rz: 0.155, z: 0.025 }, { y: 0.28, rx: 0.086, rz: 0.115, z: 0.012 },
      { y: 0.42, rx: 0.07, rz: 0.088, z: 0.0 }, { y: 0.47, rx: 0.07, rz: 0.086, z: 0.0, f: 0.8 },
    ], 12, { deckelA: true }),
    mit(glied([{ y: 0.47, rx: 0.07, rz: 0.086 }, { y: 0.53, rx: 0.074, rz: 0.086, z: 0.002 }, { y: 0.575, rx: 0.062, rz: 0.07, z: 0.006 }, { y: 0.6, rx: 0.03, rz: 0.035, z: 0.01 }], 12, { deckelE: true }), 'nase'),
    kugel(k, 0.075, 0.12, 0.1, 10, 8).translate(0, 0.07 * k, 0.085 * k),                                            // Ganasche
    mit(kugel(k, 0.05, 0.11, 0.028, 8, 6).translate(0, 0.1 * k, -0.138 * k), 'maehne'),                              // Stirnschopf
    mit(kugel(k, 0.03, 0.1, 0.022, 6, 5).rotateZ(0.25).translate(0.035 * k, 0.1 * k, -0.13 * k), 'maehne', 0.85),
    // Zaumzeug: Nasenriemen, Backenstücke, Stirnriemen, Genickstück; Trense mit Ringen, an denen die Zügel ansetzen
    mit(new THREE.TorusGeometry(0.086 * k, 0.011 * k, 5, 14).rotateX(Math.PI / 2).scale(0.87, 1.6, 1.1).translate(0, 0.4 * k, 0.002 * k), LEDER),
    mit(new THREE.TorusGeometry(0.12 * k, 0.01 * k, 5, 14).rotateX(Math.PI / 2).scale(0.92, 1.6, 1.32).translate(0, 0.035 * k, 0.03 * k), LEDER),
    mit(quader(0.22 * k, 0.022 * k, 0.012 * k).translate(0, 0.1 * k, -0.122 * k), LEDER),
    mit(walze(0.008 * k, 0.008 * k, 0.2 * k, 6).rotateZ(Math.PI / 2).translate(0, 0.42 * k, 0.03 * k), EISEN),
  ];
  for (const s of [1, -1]) {
    kopfTeile.push(
      mit(quader(0.012 * k, 0.37 * k, 0.022 * k).rotateZ(s * 0.1).translate(s * 0.097 * k, 0.225 * k, 0.012 * k), LEDER),
      mit(new THREE.TorusGeometry(0.026 * k, 0.006 * k, 5, 10).rotateY(Math.PI / 2).translate(s * 0.09 * k, 0.42 * k, 0.03 * k), EISEN),
      mit(kugel(k, 0.024, 0.026, 0.024, 8, 6).translate(s * 0.097 * k, 0.13 * k, -0.04 * k), AUGE),
      kugel(k, 0.034, 0.02, 0.03, 8, 5).translate(s * 0.094 * k, 0.108 * k, -0.062 * k),                             // Augenbogen
      mit(kugel(k, 0.016, 0.024, 0.014, 6, 5).translate(s * 0.042 * k, 0.555 * k, -0.045 * k), AUGE),                 // Nüster
    );
  }
  netz(fuegeRollen(kopfTeile, 'fell'), M.fell, kopf);
  const ohren = [];
  const ohrGeo = faerbe(forme(kugel(k, 0.036, 0.085, 0.02, 8, 6), (v) => { if (v.y > 0) v.x *= 1 - 0.75 * (v.y / (0.085 * k)) ** 2; v.z -= 0.012 * k * (1 - (v.x / (0.036 * k)) ** 2); }).translate(0, 0.07 * k, 0));
  for (const s of [1, -1]) {
    const ohr = new THREE.Group();
    ohr.position.set(s * 0.065 * k, 0.0, -0.1 * k);
    ohr.rotation.set(-2.05, 0, s * 0.25);
    netz(ohrGeo, M.fell, ohr, false);
    kopf.add(ohr);
    ohren.push({ gruppe: ohr, seite: s, ruheX: -2.05 });
  }
  // Mähne: sechs Lagen aus Strähnen am Kamm des Halses, die zur linken Seite fallen
  const maehne = [];
  for (let i = 0; i < 6; i++) {
    const g = new THREE.Group(), y0 = 0.1 + i * 0.125, z0 = -0.17 + i * 0.012;
    g.position.set(0, y0 * k, z0 * k);
    const ringe = [];
    for (const dy of [-0.1, -0.03, 0.04, 0.095]) { const h = halsBei(y0 + dy); ringe.push({ y: dy, rx: h.rx + 0.014, rz: h.rz + 0.02, z: h.z - z0, f: dy > 0.05 ? 0.85 : 1 }); }
    const lage = glied(ringe, 9, { bogen: [Math.PI - 1.45, Math.PI + 0.22], kachelM: 0.05 });
    // Die Spitzen der Strähnen enden ungleich lang
    forme(lage, (v) => { const unten = weich((v.z - (ringe[1].z - ringe[1].rz * 0.5) * k) / (0.2 * k)); v.y -= unten * 0.05 * k * Math.sin(v.y / (0.012 * k) + i); v.x += unten * 0.008 * k * Math.sin(v.y / (0.016 * k) + i * 2); });
    netz(lage, M.maehne, g, false);
    hals.add(g);
    maehne.push(g);
  }

  // Schweif: Rübe und zwei Glieder Langhaar
  const schweif = [];
  const SCHWEIF = [
    [{ y: -0.02, rx: 0.04 }, { y: 0.0, rx: 0.052 }, { y: 0.14, rx: 0.058 }, { y: 0.32, rx: 0.074, falten: 0.06 }],
    [{ y: -0.02, rx: 0.07, falten: 0.06 }, { y: 0.16, rx: 0.082, falten: 0.1 }, { y: 0.33, rx: 0.078, falten: 0.12 }],
    [{ y: -0.02, rx: 0.076, falten: 0.12 }, { y: 0.18, rx: 0.066, falten: 0.16 }, { y: 0.36, rx: 0.04, falten: 0.22, f: 0.9 }, { y: 0.47, rx: 0.012, falten: 0.2, f: 0.8 }],
  ];
  let eltern = koerper;
  for (let i = 0; i < 3; i++) {
    const g = new THREE.Group();
    if (i === 0) g.position.set(0, 0.24 * k, -0.74 * k); else g.position.set(0, 0.3 * k, 0);
    netz(glied(SCHWEIF[i], 9, { deckelA: i === 0, deckelE: i === 2, faltenZahl: 5, kachelM: 0.04 }), M.maehne, g);
    eltern.add(g); eltern = g;
    schweif.push(g);
  }

  // Sattel der Zeit: Decke, Sitz mit hohem Vorder- und Hinterzwiesel, Gurt, Steigbügel an Riemen (ein Netz)
  const sattel = new THREE.Group();
  koerper.add(sattel);
  const lage = (zs, weite, hub, f = []) => laengs(zs.map((z, i) => { const r = rumpfBei(z); return { z, rx: r.rx * 0.93 + hub, ry: r.ry + hub, y: r.y, f: f[i] ?? 1 }; }), 12, { bogen: [Math.PI - weite, Math.PI + weite], kachelM: 0.06 });
  const sattelTeile = [
    mit(lage([-0.4, -0.385, -0.1, 0.2, 0.285, 0.3], 1.32, 0.012, [0.7, 1, 1, 1, 1, 0.7]), SATTELFARBEN.decke),                 // Satteldecke mit dunklem Rand
    lage([-0.3, -0.1, 0.06, 0.2], 0.8, 0.034),                                                                                // Sitz
    forme(kugel(k, 0.105, 0.095, 0.028, 10, 6), (v) => { if (v.y < 0) v.x *= 1 + 0.9 * (-v.y / (0.095 * k)); }).rotateX(-0.12).translate(0, 0.42 * k, 0.21 * k),   // Vorderzwiesel
    forme(kugel(k, 0.14, 0.115, 0.03, 10, 6), (v) => { if (v.y < 0) v.x *= 1 + 0.8 * (-v.y / (0.115 * k)); }).rotateX(0.22).translate(0, 0.43 * k, -0.29 * k),      // Hinterzwiesel
    mit(laengs([0.085, 0.09, 0.15, 0.155].map((z, i) => { const r = rumpfBei(z), d = i === 0 || i === 3 ? 0.004 : 0.012; return { z, rx: r.rx + d, ry: r.ry + d, y: r.y }; }), 16), SATTELFARBEN.gurt),   // Gurt
  ];
  for (const s of [1, -1]) {
    sattelTeile.push(
      mit(quader(0.014 * k, 0.44 * k, 0.03 * k).rotateZ(s * 0.09).translate(s * 0.35 * k, 0.05 * k, 0.1 * k), SATTELFARBEN.gurt),   // Bügelriemen
      mit(new THREE.TorusGeometry(0.06 * k, 0.011 * k, 5, 10).scale(1, 1.15, 1).translate(s * 0.37 * k, -0.15 * k, 0.1 * k), EISEN),   // Steigbügel
      mit(quader(0.12 * k, 0.014 * k, 0.055 * k).translate(s * 0.37 * k, -0.218 * k, 0.1 * k), EISEN),
    );
  }
  netz(fuegeRollen(sattelTeile, LEDER), M.leder, sattel);

  // Beine: liegen in Weltkoordinaten und werden von der Animation ausgerichtet (um ihre Achse gleichförmig;
  // die Länge 1 wird über scale.y gestreckt). Unterarm bzw. Unterschenkel, Röhrbein mit Fesselgelenk, Huf.
  const beinGruppe = new THREE.Group();
  beinGruppe.name = 'pferd-beine';
  const beine = [];
  const beinOben = (dick) => glied([
    { y: 0.1, rx: 0.055 * dick }, { y: 0.0, rx: 0.104 * dick }, { y: -0.14, rx: 0.096 * dick }, { y: -0.32, rx: 0.07 * (0.6 + 0.4 * dick) },
    { y: -0.49, rx: 0.053 }, { y: -0.555, rx: 0.058 }, { y: -0.6, rx: 0.036 },
  ], 9, { deckelA: true, deckelE: true }).scale(1, 1 / masse.oberbein, 1);
  const obenVorn = beinOben(1), obenHinten = beinOben(1.38);
  const unten = glied([
    { y: 0.035, rx: 0.036 }, { y: 0.0, rx: 0.053 }, { y: -0.07, rx: 0.042 }, { y: -0.3, rx: 0.036 }, { y: -0.44, rx: 0.04 },
    { y: -0.49, rx: 0.051 }, { y: -0.53, rx: 0.041 }, { y: -0.58, rx: 0.048 },
  ], 8, { deckelA: true }).scale(1, 1 / masse.unterbein, 1);
  const hufGeo = faerbe(forme(walze(0.048 * k, 0.064 * k, 0.085 * k, 10), (v) => { if (v.z > 0) v.z += 0.016 * k * (0.5 - v.y / (0.085 * k)); }).translate(0, -0.02 * k, 0.01 * k));
  for (let i = 0; i < 4; i++) {
    const vorn = i < 2;
    const ober = netz(vorn ? obenVorn : obenHinten, M.fell, beinGruppe);
    const unter = netz(unten, M.beine, beinGruppe);
    const huf = netz(hufGeo, M.huf, beinGruppe);
    ober.scale.y = masse.oberbein; unter.scale.y = masse.unterbein;
    beine.push({ index: i, vorn, seite: i % 2 === 0 ? 1 : -1, ober, unter, huf });
  }

  function setzeFarben(fell, maehneFarbe) {
    const f = FELLFARBEN[fell] || FELLFARBEN.brauner, m = MAEHNENFARBEN[maehneFarbe] || MAEHNENFARBEN.schwarz;
    Object.assign(F, { fell: f.fell, hell: f.hell, beine: f.beine, nase: f.nase, maehne: m.farbe });
    M.fell.color.setHex(f.fell); M.beine.color.setHex(f.beine); M.maehne.color.setHex(m.farbe);
    for (const g of gefaerbt) faerbeNeu(g);
  }
  for (const g of gefaerbt) faerbeNeu(g);

  // Zügel: zwei Riemen vom Gebiss zu den Händen des Reiters, in Weltkoordinaten
  // (Etappe M3: kräftiger und flach wie ein Lederriemen, damit sie auch aus der Schulterkamera zu sehen sind)
  const zuegel = [0, 1].map(() => { const z = netz(faerbe(new THREE.CylinderGeometry(0.013 * k, 0.013 * k, 1, 6).scale(1, 1, 0.45).translate(0, -0.5, 0)), M.leder, beinGruppe, true); z.name = 'zuegel'; return z; });
  // (Etappe F6: rumpfBei für die Kollision des Mantels mit Rücken und Flanken, nur lesend; Maße ohne Maßstab k)
  return { wurzel, koerper, rumpf, hals, kopf, ohren, maehne, schweif, sattel, beinGruppe, beine, zuegel, masse, setzeFarben, massstab: k, rumpfBei };
}
