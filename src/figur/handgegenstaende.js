// Gegenstände in der Hand (Etappe M1) mit dem Greifsystem der Etappe M3. Jeder Gegenstand ist aufrecht gebaut
// (y oben, z vorn, x zur Körpermitte, also für die rechte Hand nach links), sein Ursprung ist der Haltepunkt: die
// Mitte der Faust bzw. der hohlen Hand (src/figur/figur.js, GRIFF_MITTE). Durch ihn läuft der Griff entlang der
// Griffachse der Hand. Beim Tragen wird der Gegenstand gegen die Armhaltung zurückgedreht und steht aufrecht; die
// Griffachse zeigt dann bei 'vorn' und 'lang' nach oben (Henkel, Stiel und Schaft senkrecht), bei 'haengen' nach
// vorn (Bügel, Schlaufe und Stiel waagrecht in Gehrichtung). griff: Handform ('faust' um einen Griff, 'hohl' um
// einen Becher, Apfel oder ein Brot). neigung: zusätzliche Kippung nach vorn (rad).
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

function farbig(geo, hex) {
  geo = geo.index ? geo.toNonIndexed() : geo;
  const c = new THREE.Color(hex), n = geo.attributes.position.count, a = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { a[i * 3] = c.r; a[i * 3 + 1] = c.g; a[i * 3 + 2] = c.b; }
  geo.setAttribute('color', new THREE.BufferAttribute(a, 3));
  if (geo.attributes.uv) geo.deleteAttribute('uv');
  return geo;
}
const walze = (r0, r1, h, n = 8) => new THREE.CylinderGeometry(r0, r1, h, n);
// Stab von a nach b (Radius r)
function stab(a, b, r, hex, n = 6) {
  const va = new THREE.Vector3(...a), vb = new THREE.Vector3(...b), d = vb.clone().sub(va), l = d.length();
  const g = walze(r * 0.9, r, l, n).translate(0, l / 2, 0);
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()));
  return farbig(g.translate(va.x, va.y, va.z), hex);
}

const TON = 0x9a6a45, TON_DUNKEL = 0x6e4a30, HOLZ = 0x7a5a3a, HOLZ_HELL = 0xb08a5c, EISEN = 0x5d6064, LEDER = 0x5a4030;

// Bauanleitungen: liefern eine Liste von Geometrien (aufrecht, Haltepunkt im Ursprung)
const BAU = {
  // Krug: am Henkel gehalten (senkrecht in der Faust), der Bauch zur Körpermitte hin
  krug: () => [
    farbig(new THREE.LatheGeometry([[0, -0.11], [0.055, -0.11], [0.072, -0.06], [0.075, 0.0], [0.06, 0.05], [0.04, 0.075], [0.045, 0.095], [0.04, 0.1]].map(([x, y]) => new THREE.Vector2(x, y)), 10).translate(0.112, -0.02, 0), TON),
    stab([0, -0.045, 0], [0, 0.045, 0], 0.0085, TON_DUNKEL, 5),
    stab([0, 0.045, 0], [0.056, 0.058, 0], 0.0085, TON_DUNKEL, 5), stab([0, -0.045, 0], [0.05, -0.062, 0], 0.0085, TON_DUNKEL, 5),
  ],
  // Becher (ohne Henkel): in der hohlen Hand, die ihn seitlich umschließt
  becher: () => [farbig(new THREE.LatheGeometry([[0, -0.045], [0.032, -0.045], [0.04, 0.045], [0.036, 0.045]].map(([x, y]) => new THREE.Vector2(x, y)), 9).translate(0.012, 0.004, 0), HOLZ_HELL)],
  brot: () => [farbig(new THREE.SphereGeometry(0.075, 9, 6).scale(0.95, 0.7, 1.2).translate(0.02, 0.0, 0), 0xb27a3c)],
  apfel: () => [farbig(new THREE.SphereGeometry(0.038, 8, 6).translate(0.012, 0, 0), 0xb03a2a), stab([0.012, 0.034, 0], [0.016, 0.054, 0], 0.004, 0x4a3a20, 4)],
  // Holzscheit: in der hohlen Hand, waagrecht in Gehrichtung (Haltung 'haengen')
  holzscheit: () => [farbig(walze(0.042, 0.046, 0.42, 7).rotateX(Math.PI / 2).translate(0.012, 0, 0.05), HOLZ), farbig(new THREE.CircleGeometry(0.04, 7).translate(0.012, 0, 0.261), HOLZ_HELL)],
  // Messer: Griff in der Faust, Klinge nach oben
  messer: () => [stab([0, -0.045, 0], [0, 0.045, 0], 0.012, HOLZ), farbig(new THREE.BoxGeometry(0.004, 0.13, 0.026).translate(0, 0.11, 0.004), 0xa9adb2)],
  // Seil, Beutel, Fisch: hängen an der Faust; Schlaufe bzw. Zugband laufen längs (z) durch sie hindurch
  seil: () => [farbig(new THREE.TorusGeometry(0.1, 0.018, 5, 12).rotateY(Math.PI / 2).translate(0, -0.1, 0), 0xb9a57c), farbig(new THREE.TorusGeometry(0.085, 0.016, 5, 12).rotateY(Math.PI / 2 + 0.3).translate(0.01, -0.1, 0), 0xa8946c)],
  beutel: () => [farbig(new THREE.SphereGeometry(0.07, 8, 6).scale(1, 1.15, 0.8).translate(0, -0.1, 0), LEDER), stab([0, 0, -0.025], [0, 0, 0.025], 0.008, 0x3a2c20, 4), stab([0, 0, 0], [0, -0.03, 0], 0.008, 0x3a2c20, 4)],
  fundbeutel: () => [farbig(new THREE.SphereGeometry(0.07, 8, 6).scale(1, 1.15, 0.8).translate(0, -0.1, 0), 0x8a3f2c), stab([0, 0, -0.025], [0, 0, 0.025], 0.008, 0x3a2c20, 4), stab([0, 0, 0], [0, -0.03, 0], 0.008, 0x3a2c20, 4)],
  // Angel (getragen): Schaft senkrecht in der Faust (beim Angeln selbst zeichnet src/erweiterungen/angeln.js die Rute)
  angel: () => [stab([0, -0.25, 0], [0, 1.85, 0.12], 0.012, 0x6b5a3a), stab([0, 1.85, 0.12], [0, 1.3, 0.16], 0.003, 0xd8cfb4, 3), farbig(new THREE.CylinderGeometry(0.016, 0.01, 0.06, 6).translate(0, 1.28, 0.16), 0xb08a5a)],
  fisch: () => [farbig(new THREE.SphereGeometry(0.055, 8, 6).scale(0.5, 2.1, 0.9).translate(0, -0.13, 0), 0x8f9a94), farbig(new THREE.ConeGeometry(0.035, 0.05, 5).scale(0.4, 1, 1).translate(0, -0.012, 0), 0x7a8580)],
  bratfisch: () => [farbig(new THREE.SphereGeometry(0.055, 8, 6).scale(0.5, 2.1, 0.9).translate(0, -0.13, 0), 0x8a5a2e), farbig(new THREE.ConeGeometry(0.035, 0.05, 5).scale(0.4, 1, 1).translate(0, -0.012, 0), 0x6e4a26)],
  // Axt: am Stielende gehalten, waagrecht in Gehrichtung, die Klinge nach unten (Haltung 'haengen')
  axt: () => [stab([0, 0, -0.07], [0, 0, 0.62], 0.016, HOLZ), farbig(new THREE.BoxGeometry(0.022, 0.15, 0.12).translate(0, -0.05, 0.58), EISEN), farbig(new THREE.BoxGeometry(0.008, 0.025, 0.16).translate(0, -0.13, 0.58), 0x8a8e94)],
};

// Haltung und Handform je Gegenstand (Greifsystem, Etappe M3)
// mass (Etappe F3): Griff als Zylinder längs der Griffachse, d = Durchmesser, x = Versatz seiner Achse vom Haltepunkt zur
// Körpermitte (m); daraus ergibt sich die Beugung der Finger (src/figur/hand.js)
export const HALTEN = {
  krug: { haltung: 'vorn', griff: 'faust', mass: { d: 0.017 } }, becher: { haltung: 'vorn', griff: 'hohl', mass: { d: 0.074, x: 0.012 } },
  brot: { haltung: 'vorn', griff: 'hohl', mass: { d: 0.105, x: 0.02 } }, apfel: { haltung: 'vorn', griff: 'hohl', mass: { d: 0.076, x: 0.012 } },
  holzscheit: { haltung: 'haengen', griff: 'hohl', mass: { d: 0.088, x: 0.012 } }, messer: { haltung: 'vorn', griff: 'faust', mass: { d: 0.024 } },
  seil: { haltung: 'haengen', griff: 'faust', mass: { d: 0.034 } }, beutel: { haltung: 'haengen', griff: 'faust', mass: { d: 0.016 } },
  fundbeutel: { haltung: 'haengen', griff: 'faust', mass: { d: 0.016 } },
  fisch: { haltung: 'haengen', griff: 'faust', mass: { d: 0.02 } }, bratfisch: { haltung: 'haengen', griff: 'faust', mass: { d: 0.02 } },
  angel: { haltung: 'lang', griff: 'faust', mass: { d: 0.024 } }, axt: { haltung: 'haengen', griff: 'faust', mass: { d: 0.032 } },
  // Löffel (Gasthaus, Mega-Auftrag 3.6): Der Stiel liegt quer durch die Faust zwischen Daumen und Fingern. stiel:
  // Haltepunkt auf dem Stiel (m ab seinem Ende; Rahmen des Löffels in src/gasthaus/dinge.js), Mitte der Schale im Rahmen
  // des Löffels, Richtung der Schale längs der Griffachse (−1: unten aus der Faust, so liegt die Hand vor und unter dem
  // Mund, wenn der Unterarm zum Gesicht gehoben ist)
  loeffel: { haltung: 'vorn', griff: 'faust', mass: { d: 0.011 }, stiel: { griff: 0.03, schale: [0, 0.006, 0.14], richtung: -1 } },
};
// Armhaltungen (rad): Schulter nach vorn, Ellbogen, Abspreizen; eigene Werte für die Ego-Sicht
export const HALTUNGEN = {
  vorn: { schulter: -0.32, ellbogen: -1.05, aussen: 0.12 },
  haengen: { schulter: -0.1, ellbogen: -0.32, aussen: 0.16 },
  lang: { schulter: -0.42, ellbogen: -0.85, aussen: 0.14 },
  ego: { schulter: -0.55, ellbogen: -0.7, aussen: 0.45 },
};

export const kannHalten = (art) => !!BAU[art];

const material = new THREE.MeshLambertMaterial({ vertexColors: true });
const vorrat = new Map();
// Netz eines Gegenstands (je Art einmal gebaut und wiederverwendet)
export function handNetz(art) {
  if (!BAU[art]) return null;
  if (!vorrat.has(art)) {
    const geo = mergeGeometries(BAU[art]());
    const m = new THREE.Mesh(geo, material);
    m.castShadow = true; m.name = `hand-${art}`;
    vorrat.set(art, m);
  }
  return vorrat.get(art);
}
