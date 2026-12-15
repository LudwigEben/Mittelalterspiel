// Pferd: aus Grundkörpern gebautes Modell mit Rumpf, Hals, Kopf, Ohren, Mähne, Schweif,
// vier Beinen und einfachem Sattel. Fell und Mähne sind einfärbbar.
// Koordinaten des Körpers: Ursprung in der Körpermitte, +Z vorn, +Y oben, +X links.
import * as THREE from 'three';
import { CONFIG } from '../config.js';
import { FELLFARBEN, MAEHNENFARBEN, SATTELFARBEN } from '../daten/pferde.js';

export function erzeugePferdmodell() {
  const k = CONFIG.pferd.widerrist / 1.5;       // Maßstab
  const mat = (hex) => new THREE.MeshLambertMaterial({ color: hex });
  const M = {
    fell: mat(0x6b4428), hell: mat(0x7a5233), beine: mat(0x241a14), nase: mat(0x2b211b),
    maehne: mat(0x1a1614), huf: mat(0x1c1815), auge: mat(0x0c0a09),
    leder: mat(SATTELFARBEN.leder), decke: mat(SATTELFARBEN.decke), gurt: mat(SATTELFARBEN.gurt),
  };
  // (kleine Teile werfen keinen Schatten: Das spart Zeichenaufrufe)
  const netz = (geo, material, eltern, schatten = true) => { const m = new THREE.Mesh(geo, material); m.castShadow = schatten; eltern.add(m); return m; };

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
    maul: new THREE.Vector3(0, 0, 0),                           // wird unten gesetzt (Kopfspitze, im Kopf)
  };

  // wurzel: unbewegte Gruppe der Szene; koerper: Körper mit Blickrichtung, Neigung und Wippen
  const wurzel = new THREE.Group();
  wurzel.name = 'pferd';
  const koerper = new THREE.Group();
  koerper.rotation.order = 'YXZ';
  wurzel.add(koerper);

  // Rumpf: Tonne mit Brust und Kruppe
  const rumpf = new THREE.Group();
  koerper.add(rumpf);
  netz(new THREE.CapsuleGeometry(0.31 * k, 0.72 * k, 6, 14).rotateX(Math.PI / 2).scale(1, 1.08, 1), M.fell, rumpf);
  netz(new THREE.SphereGeometry(0.33 * k, 14, 10).scale(0.93, 1.12, 1.0).translate(0, 0.02 * k, 0.44 * k), M.fell, rumpf);
  netz(new THREE.SphereGeometry(0.35 * k, 14, 10).scale(0.98, 1.08, 1.08).translate(0, 0.05 * k, -0.42 * k), M.fell, rumpf);
  netz(new THREE.SphereGeometry(0.22 * k, 10, 8).scale(1, 0.9, 1.1).translate(0, -0.18 * k, 0.1 * k), M.hell, rumpf, false);   // Bauch

  // Hals (dreht am Widerrist) und Kopf
  const hals = new THREE.Group();
  hals.position.set(0, 0.2 * k, 0.5 * k);
  koerper.add(hals);
  netz(new THREE.CylinderGeometry(0.125 * k, 0.24 * k, 0.86 * k, 9).scale(0.72, 1, 1).translate(0, 0.38 * k, 0), M.fell, hals);
  const kopf = new THREE.Group();
  kopf.position.set(0, 0.8 * k, 0.01 * k);
  hals.add(kopf);
  netz(new THREE.CylinderGeometry(0.075 * k, 0.135 * k, 0.56 * k, 7).scale(0.86, 1, 1.25).translate(0, 0.26 * k, 0), M.fell, kopf);
  netz(new THREE.SphereGeometry(0.14 * k, 9, 7).scale(0.84, 0.95, 1.2).translate(0, 0.03 * k, 0), M.fell, kopf);   // Ganasche
  netz(new THREE.CylinderGeometry(0.068 * k, 0.078 * k, 0.1 * k, 7).scale(0.9, 1, 1.2).translate(0, 0.54 * k, 0), M.nase, kopf, false);
  for (const s of [1, -1]) netz(new THREE.SphereGeometry(0.026 * k, 6, 5).translate(s * 0.095 * k, 0.13 * k, -0.035 * k), M.auge, kopf, false);
  masse.maul.set(0, 0.58 * k, 0);
  // Zaumzeug (Platzhalterform): Nasenriemen, Backenstücke, Stirnriemen; an den Gebissringen setzen die Zügel an
  netz(new THREE.TorusGeometry(0.086 * k, 0.011 * k, 4, 10).rotateX(Math.PI / 2).scale(0.9, 1, 1.22).translate(0, 0.42 * k, 0), M.leder, kopf, false);
  for (const s of [1, -1]) netz(new THREE.BoxGeometry(0.012 * k, 0.36 * k, 0.02 * k).translate(s * 0.1 * k, 0.24 * k, 0.01 * k), M.leder, kopf, false);
  netz(new THREE.BoxGeometry(0.22 * k, 0.02 * k, 0.012 * k).translate(0, 0.1 * k, -0.115 * k), M.leder, kopf, false);
  masse.gebiss = [new THREE.Vector3(0.09 * k, 0.42 * k, 0.03 * k), new THREE.Vector3(-0.09 * k, 0.42 * k, 0.03 * k)];
  masse.zuegelRuhe = [new THREE.Vector3(0.07 * k, 0.5 * k, 0.22 * k), new THREE.Vector3(-0.07 * k, 0.5 * k, 0.22 * k)];   // am Sattel, wenn niemand reitet
  const ohren = [];
  for (const s of [1, -1]) {
    const ohr = new THREE.Group();
    ohr.position.set(s * 0.065 * k, 0.0, -0.1 * k);
    ohr.rotation.set(-2.05, 0, s * 0.25);
    netz(new THREE.ConeGeometry(0.04 * k, 0.14 * k, 5).scale(1, 1, 0.6).translate(0, 0.07 * k, 0), M.fell, ohr, false);
    kopf.add(ohr);
    ohren.push({ gruppe: ohr, seite: s, ruheX: -2.05 });
  }
  // Mähne: Strähnen am Kamm des Halses, Stirnschopf
  const maehne = [];
  for (let i = 0; i < 6; i++) {
    const g = new THREE.Group();
    g.position.set(0, (0.1 + i * 0.125) * k, (-0.17 + i * 0.012) * k);
    netz(new THREE.BoxGeometry(0.04 * k, 0.17 * k, 0.13 * k).translate(0.04 * k, 0, -0.03 * k), M.maehne, g, false);
    hals.add(g);
    maehne.push(g);
  }
  netz(new THREE.BoxGeometry(0.09 * k, 0.15 * k, 0.03 * k).translate(0, 0.08 * k, -0.15 * k), M.maehne, kopf, false);

  // Schweif: drei Glieder
  const schweif = [];
  let eltern = koerper;
  for (let i = 0; i < 3; i++) {
    const g = new THREE.Group();
    if (i === 0) g.position.set(0, 0.24 * k, -0.74 * k); else g.position.set(0, 0.3 * k, 0);
    netz(new THREE.CylinderGeometry((0.045 - i * 0.008) * k, (0.065 - i * 0.012) * k, 0.3 * k, 6).translate(0, 0.15 * k, 0), M.maehne, g);
    eltern.add(g); eltern = g;
    schweif.push(g);
  }

  // Sattel mit Decke und Gurt (Grundausführung)
  const sattel = new THREE.Group();
  koerper.add(sattel);
  netz(new THREE.BoxGeometry(0.56 * k, 0.03 * k, 0.66 * k).translate(0, 0.335 * k, -0.04 * k), M.decke, sattel, false);
  for (const s of [1, -1]) netz(new THREE.BoxGeometry(0.03 * k, 0.3 * k, 0.5 * k).translate(s * 0.3 * k, 0.2 * k, -0.02 * k), M.decke, sattel, false);
  netz(new THREE.BoxGeometry(0.32 * k, 0.06 * k, 0.46 * k).translate(0, 0.375 * k, -0.04 * k), M.leder, sattel);
  netz(new THREE.BoxGeometry(0.3 * k, 0.12 * k, 0.06 * k).translate(0, 0.43 * k, 0.2 * k), M.leder, sattel);     // Vorderzwiesel
  netz(new THREE.BoxGeometry(0.34 * k, 0.14 * k, 0.06 * k).translate(0, 0.44 * k, -0.28 * k), M.leder, sattel);  // Hinterzwiesel
  netz(new THREE.TorusGeometry(0.335 * k, 0.018 * k, 5, 16).scale(1, 1.08, 1).translate(0, 0, 0.12 * k), M.gurt, sattel, false);
  // Steigbügel: Riemen und Bügel auf beiden Seiten
  for (const s of [1, -1]) {
    netz(new THREE.BoxGeometry(0.014 * k, 0.4 * k, 0.03 * k).translate(s * 0.345 * k, 0.03 * k, 0.1 * k), M.gurt, sattel, false);
    netz(new THREE.TorusGeometry(0.06 * k, 0.011 * k, 4, 10).scale(1, 1.15, 1).translate(s * 0.37 * k, -0.15 * k, 0.1 * k), M.leder, sattel, false);
    netz(new THREE.BoxGeometry(0.12 * k, 0.012 * k, 0.05 * k).translate(s * 0.37 * k, -0.215 * k, 0.1 * k), M.leder, sattel, false);
  }
  for (const s of [1, -1]) {
    netz(new THREE.BoxGeometry(0.02 * k, 0.44 * k, 0.03 * k).translate(s * 0.33 * k, 0.02 * k, 0.1 * k), M.gurt, sattel, false);     // Bügelriemen
    netz(new THREE.BoxGeometry(0.1 * k, 0.02 * k, 0.12 * k).translate(s * 0.37 * k, -0.24 * k, 0.1 * k), M.gurt, sattel, false);     // Steigbügel
  }

  // Beine: liegen in Weltkoordinaten und werden von der Animation ausgerichtet
  const beinGruppe = new THREE.Group();
  beinGruppe.name = 'pferd-beine';
  const beine = [];
  for (let i = 0; i < 4; i++) {
    const vorn = i < 2;
    const ober = netz(new THREE.CylinderGeometry((vorn ? 0.11 : 0.14) * k, 0.055 * k, 1, 8).translate(0, -0.5, 0), M.fell, beinGruppe);
    const unter = netz(new THREE.CylinderGeometry(0.05 * k, 0.038 * k, 1, 7).translate(0, -0.5, 0), M.beine, beinGruppe);
    const huf = netz(new THREE.CylinderGeometry(0.05 * k, 0.062 * k, 0.085 * k, 8).translate(0, -0.02 * k, 0.01 * k), M.huf, beinGruppe);
    ober.scale.y = masse.oberbein; unter.scale.y = masse.unterbein;
    beine.push({ index: i, vorn, seite: i % 2 === 0 ? 1 : -1, ober, unter, huf });
  }

  function setzeFarben(fell, maehneFarbe) {
    const f = FELLFARBEN[fell] || FELLFARBEN.brauner, m = MAEHNENFARBEN[maehneFarbe] || MAEHNENFARBEN.schwarz;
    M.fell.color.setHex(f.fell); M.hell.color.setHex(f.hell); M.beine.color.setHex(f.beine); M.nase.color.setHex(f.nase);
    M.maehne.color.setHex(m.farbe);
  }

  // Zügel (Platzhalterform): zwei Riemen vom Gebiss zu den Händen des Reiters, in Weltkoordinaten
  const zuegel = [0, 1].map(() => { const z = netz(new THREE.CylinderGeometry(0.008 * k, 0.008 * k, 1, 4).translate(0, -0.5, 0), M.leder, beinGruppe, false); z.name = 'zuegel'; return z; });
  return { wurzel, koerper, rumpf, hals, kopf, ohren, maehne, schweif, sattel, beinGruppe, beine, zuegel, masse, setzeFarben, massstab: k };
}
