// Gegenstände in der Hand (Etappe M1, Grundlage des Greifsystems aus M3). Jeder Gegenstand ist aufrecht gebaut
// (y oben, z vorn), sein Ursprung ist der Haltepunkt: Dort liegt die Handfläche. Beim Tragen hält die Figur den
// rechten Unterarm nach vorn; der Gegenstand wird gegen die Armhaltung zurückgedreht und steht dadurch aufrecht.
// haltung: 'vorn' (Unterarm nach vorn, etwa Krug oder Brot), 'haengen' (Arm locker, der Gegenstand hängt), 'lang'
// (Werkzeug schräg nach vorn oben, etwa Angel oder Axt). neigung: zusätzliche Kippung nach vorn (rad).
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
  krug: () => [
    farbig(new THREE.LatheGeometry([[0, -0.11], [0.055, -0.11], [0.072, -0.06], [0.075, 0.0], [0.06, 0.05], [0.04, 0.075], [0.045, 0.095], [0.04, 0.1]].map(([x, y]) => new THREE.Vector2(x, y)), 10).translate(0, -0.02, 0.085), TON),
    farbig(new THREE.TorusGeometry(0.04, 0.009, 4, 8, Math.PI).rotateZ(-Math.PI / 2).rotateY(Math.PI / 2).translate(0, 0.0, 0.012), TON_DUNKEL),
  ],
  becher: () => [farbig(new THREE.LatheGeometry([[0, -0.045], [0.032, -0.045], [0.04, 0.045], [0.036, 0.045]].map(([x, y]) => new THREE.Vector2(x, y)), 9).translate(0, 0.01, 0.035), HOLZ_HELL)],
  brot: () => [farbig(new THREE.SphereGeometry(0.075, 9, 6).scale(1.2, 0.7, 0.95).translate(0, 0.02, 0.05), 0xb27a3c)],
  apfel: () => [farbig(new THREE.SphereGeometry(0.038, 8, 6).translate(0, 0.012, 0.035), 0xb03a2a), stab([0, 0.045, 0.035], [0.004, 0.065, 0.035], 0.004, 0x4a3a20, 4)],
  holzscheit: () => [farbig(walze(0.042, 0.046, 0.42, 7).rotateX(Math.PI / 2).translate(0, 0, 0.06), HOLZ), farbig(new THREE.CircleGeometry(0.04, 7).translate(0, 0, 0.271), HOLZ_HELL)],
  messer: () => [stab([0, 0, -0.04], [0, 0, 0.05], 0.012, HOLZ), farbig(new THREE.BoxGeometry(0.004, 0.026, 0.13).translate(0, 0.004, 0.115), 0xa9adb2)],
  seil: () => [farbig(new THREE.TorusGeometry(0.1, 0.018, 5, 12).translate(0, -0.12, 0.02), 0xb9a57c), farbig(new THREE.TorusGeometry(0.085, 0.016, 5, 12).rotateY(0.3).translate(0.01, -0.12, 0.02), 0xa8946c)],
  beutel: () => [farbig(new THREE.SphereGeometry(0.07, 8, 6).scale(1, 1.15, 0.8).translate(0, -0.1, 0.02), LEDER), stab([0, -0.02, 0.02], [0, 0.01, 0.02], 0.008, 0x3a2c20, 4)],
  fundbeutel: () => [farbig(new THREE.SphereGeometry(0.07, 8, 6).scale(1, 1.15, 0.8).translate(0, -0.1, 0.02), 0x8a3f2c), stab([0, -0.02, 0.02], [0, 0.01, 0.02], 0.008, 0x3a2c20, 4)],
  angel: () => [stab([0, -0.18, -0.1], [0, 0.95, 1.25], 0.012, 0x6b5a3a), stab([0, 0.95, 1.25], [0, 0.2, 1.3], 0.003, 0xd8cfb4, 3), farbig(new THREE.CylinderGeometry(0.016, 0.01, 0.06, 6).translate(0, 0.18, 1.3), 0xb08a5a)],
  fisch: () => [farbig(new THREE.SphereGeometry(0.055, 8, 6).scale(0.5, 2.1, 0.9).translate(0, -0.13, 0.03), 0x8f9a94), farbig(new THREE.ConeGeometry(0.035, 0.05, 5).scale(0.4, 1, 1).translate(0, -0.005, 0.03), 0x7a8580)],
  bratfisch: () => [farbig(new THREE.SphereGeometry(0.055, 8, 6).scale(0.5, 2.1, 0.9).translate(0, -0.13, 0.03), 0x8a5a2e), farbig(new THREE.ConeGeometry(0.035, 0.05, 5).scale(0.4, 1, 1).translate(0, -0.005, 0.03), 0x6e4a26)],
  axt: () => [stab([0, -0.2, -0.04], [0, 0.48, 0.14], 0.016, HOLZ), farbig(new THREE.BoxGeometry(0.022, 0.12, 0.15).translate(0, 0.44, 0.2), EISEN), farbig(new THREE.BoxGeometry(0.008, 0.16, 0.025).translate(0, 0.44, 0.285), 0x8a8e94)],
};

// Haltung und Haltepunkt je Gegenstand (Grundlage; das Greifsystem verfeinert sie)
export const HALTEN = {
  krug: { haltung: 'vorn' }, becher: { haltung: 'vorn' }, brot: { haltung: 'vorn' }, apfel: { haltung: 'vorn' },
  holzscheit: { haltung: 'vorn' }, messer: { haltung: 'vorn' },
  seil: { haltung: 'haengen' }, beutel: { haltung: 'haengen' }, fundbeutel: { haltung: 'haengen' }, fisch: { haltung: 'haengen' }, bratfisch: { haltung: 'haengen' },
  angel: { haltung: 'lang' }, axt: { haltung: 'lang' },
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
