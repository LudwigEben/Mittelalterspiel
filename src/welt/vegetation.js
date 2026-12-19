// Vegetation: Wald (Instanzen in Kacheln, mit Stammkollision) und ein
// mit der Figur mitwanderndes Grasfeld (Dichte je Qualitätsstufe).
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { zufallsgenerator, erzeugeRauschen } from '../kern/rauschen.js';
import { CONFIG } from '../config.js';
import { mitNatur } from '../umwelt/natur.js';
import { DORF } from '../daten/dorf.js';

const KACHEL = 90; // m, Kantenlänge einer Waldkachel (für Sichtprüfung)

function faerbe(geo, hex) {
  const c = new THREE.Color(hex);
  const n = geo.attributes.position.count;
  const f = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { f[i * 3] = c.r; f[i * 3 + 1] = c.g; f[i * 3 + 2] = c.b; }
  geo.setAttribute('color', new THREE.BufferAttribute(f, 3));
  return geo;
}
function ohneIndex(geo) {
  const g = geo.index ? geo.toNonIndexed() : geo;
  g.deleteAttribute('uv');
  return g;
}

function laubbaumGeometrie() {
  const stamm = faerbe(ohneIndex(new THREE.CylinderGeometry(0.2, 0.3, 4.2, 6, 1, true).translate(0, 2.1, 0)), 0x5c4a36);
  const k1 = faerbe(ohneIndex(new THREE.IcosahedronGeometry(2.5, 0).scale(1, 0.85, 1).translate(0, 5.6, 0)), 0x4f7a34);
  const k2 = faerbe(ohneIndex(new THREE.IcosahedronGeometry(1.8, 0).translate(1.3, 4.6, 0.6)), 0x466e30);
  const k3 = faerbe(ohneIndex(new THREE.IcosahedronGeometry(1.6, 0).translate(-1.2, 4.9, -0.7)), 0x588538);
  const g = mergeGeometries([stamm, k1, k2, k3]);
  g.computeVertexNormals();
  return g;
}
function nadelbaumGeometrie() {
  const stamm = faerbe(ohneIndex(new THREE.CylinderGeometry(0.14, 0.26, 3.2, 6, 1, true).translate(0, 1.6, 0)), 0x4f3f30);
  const e1 = faerbe(ohneIndex(new THREE.ConeGeometry(2.1, 3.4, 7, 1, true).translate(0, 3.6, 0)), 0x2f5a35);
  const e2 = faerbe(ohneIndex(new THREE.ConeGeometry(1.6, 3.0, 7, 1, true).translate(0, 5.5, 0)), 0x34623a);
  const e3 = faerbe(ohneIndex(new THREE.ConeGeometry(1.0, 2.6, 7, 1, true).translate(0, 7.3, 0)), 0x3a6a3e);
  const g = mergeGeometries([stamm, e1, e2, e3]);
  g.computeVertexNormals();
  return g;
}

// Die einfachen Bäume lassen sich um einen Punkt herum ausblenden: Dort stehen auf den Stufen mit Texturen
// die ausgearbeiteten Bäume (Erweiterung „wald“). uWaldNah: x, z und Radius (0 = nichts ausblenden).
function mitNahbereich(material, art) {
  const nah = { value: new THREE.Vector3(0, 0, 0) };
  const vorher = material.onBeforeCompile;
  material.onBeforeCompile = (shader, renderer) => {
    vorher(shader, renderer);
    shader.uniforms.uWaldNah = nah;
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nuniform vec3 uWaldNah;')
      .replace('#include <project_vertex>', 'if (distance(vNaturUrsprung, uWaldNah.xy) < uWaldNah.z) transformed = vec3(0.0);\n#include <project_vertex>');
  };
  material.customProgramCacheKey = () => `natur-${art}-nah`;
  material.userData.nah = nah;
  return material;
}

// Baumart nach Standort (Arten: src/daten/baeume.js): am Wasser Erlen, am Waldrand und einzeln Birken und
// Eichen, im Inneren Buchen- und Eichenbestände; Nadelbäume als Fichten, auf den Kuppen Kiefern.
// (ohne weitere Zufallszahlen: Die Lage der Bäume bleibt, wie sie war.)
// Steht der Baum nah am Wasser und kaum höher als der Pegel (feuchter Grund)?
export function amWasser(gelaende, x, z, hoehe = gelaende.hoehe(x, z)) {
  for (let d = 0; d <= 16; d += 4) for (let w = 0; w < (d ? 8 : 1); w++) {
    const pegel = gelaende.wasserpegel(x + Math.cos(w * 0.785) * d, z + Math.sin(w * 0.785) * d);
    if (pegel !== -Infinity && hoehe < pegel + 2.8) return true;
  }
  return false;
}
function sorteFuer(W, gelaende, rauschen, x, z, nadel, wert) {
  const h = Math.abs(Math.sin(x * 12.9898 + z * 78.233) * 43758.5453) % 1;
  const hoehe = gelaende.hoehe(x, z);
  if (nadel) return hoehe > 17 + h * 6 ? 'kiefer' : 'fichte';
  if (amWasser(gelaende, x, z, hoehe)) return h < 0.85 ? 'erle' : 'birke';
  const rand = wert - W.wald.schwelle;       // < 0: einzeln stehend, klein: Waldrand
  if (rand < 0) return h < 0.55 ? 'eiche' : 'birke';
  if (rand < 0.07) return h < 0.45 ? 'birke' : h < 0.8 ? 'eiche' : 'buche';
  // im Inneren wechseln Buchen- und Eichenbestände in großen Flecken
  const fleck = rauschen.fbm(x / 95 + 7.3, z / 95 - 3.1, 2);
  return h < 0.5 + fleck * 1.6 ? 'buche' : h > 0.96 ? 'birke' : 'eiche';
}

export function erzeugeWald(W, gelaende, physik) {
  const rnd = zufallsgenerator(W.seed + 7);
  const rauschen = erzeugeRauschen(W.seed + 311);
  const gruppe = new THREE.Group();
  gruppe.name = 'wald';
  // (je Baumart ein Material: Laubbäume färben sich im Herbst und sind im Winter kahl)
  const mats = ['laub', 'nadel'].map((art) => mitNahbereich(mitNatur(new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true, side: THREE.DoubleSide }), art), art));
  const baeume = [];
  const geos = [laubbaumGeometrie(), nadelbaumGeometrie()];
  const halb = W.groesse / 2 - 8;
  const kacheln = new Map();
  let anzahl = 0;

  for (let z = -halb; z < halb; z += W.wald.raster) {
    for (let x = -halb; x < halb; x += W.wald.raster) {
      const px = x + rnd() * W.wald.raster, pz = z + rnd() * W.wald.raster;
      const wert = gelaende.waldwert(px, pz);
      const r1 = rnd(), r2 = rnd(), r3 = rnd(), r4 = rnd();
      // Im Wald dicht, außerhalb vereinzelte Bäume
      const chance = wert > W.wald.schwelle ? 0.55 + Math.min(0.4, (wert - W.wald.schwelle) * 1.5) : 0.025;
      if (r1 > chance) continue;
      if (gelaende.wegBaumfrei(px, pz)) continue;
      if (gelaende.wasserpegel(px, pz) !== -Infinity && gelaende.hoehe(px, pz) < gelaende.wasserpegel(px, pz) + 0.6) continue;
      if (gelaende.inEbene(px, pz) || gelaende.flaechenart(px, pz)) continue;     // (auch keine Bäume auf Sandbahn und Äckern)
      const art = r2 < W.wald.nadelAnteil ? 1 : 0;
      const groesse = 0.8 + r3 * 0.75;
      const y = gelaende.hoehe(px, pz) - 0.15;
      const ks = `${Math.floor((px + halb) / KACHEL)}:${Math.floor((pz + halb) / KACHEL)}:${art}`;
      let liste = kacheln.get(ks);
      if (!liste) kacheln.set(ks, (liste = { art, baeume: [] }));
      const baum = { x: px, y, z: pz, groesse, dreh: r4 * Math.PI * 2, ton: 0.82 + r4 * 0.36, art, sorte: sorteFuer(W, gelaende, rauschen, px, pz, art === 1, wert) };
      liste.baeume.push(baum); baeume.push(baum);
      physik.zylinder({ x: px, z: pz, r: 0.3 * groesse, y0: y - 1, y1: y + 4 * groesse });
      anzahl++;
    }
  }
  // Einzelbäume aus den Dorfdaten (die Dorflinde): fester Standort, eigener Stammradius
  for (const e of DORF.baeume || []) {
    const px = DORF.mitte.x + e.x, pz = DORF.mitte.z + e.z, y = gelaende.hoehe(px, pz) - 0.15;
    const ks = `${Math.floor((px + halb) / KACHEL)}:${Math.floor((pz + halb) / KACHEL)}:0`;
    let liste = kacheln.get(ks);
    if (!liste) kacheln.set(ks, (liste = { art: 0, baeume: [] }));
    const baum = { x: px, y, z: pz, groesse: e.groesse, dreh: e.dreh || 0, ton: 1, art: 0, sorte: e.sorte, fest: true };
    liste.baeume.push(baum); baeume.push(baum);
    physik.zylinder({ x: px, z: pz, r: e.stamm, y0: y - 1, y1: y + 4 * e.groesse });
    anzahl++;
  }

  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3(), p = new THREE.Vector3();
  const hoch = new THREE.Vector3(0, 1, 0), farbe = new THREE.Color();
  const netze = [];
  for (const k of kacheln.values()) {
    const netz = new THREE.InstancedMesh(geos[k.art], mats[k.art], k.baeume.length);
    k.baeume.forEach((b, i) => {
      q.setFromAxisAngle(hoch, b.dreh);
      s.set(b.groesse, b.groesse * (0.9 + (b.ton - 0.82) * 0.6), b.groesse);
      p.set(b.x, b.y, b.z);
      netz.setMatrixAt(i, m.compose(p, q, s));
      netz.setColorAt(i, farbe.setScalar(b.ton));
    });
    netz.instanceMatrix.needsUpdate = true;
    netz.instanceColor.needsUpdate = true;
    netz.computeBoundingSphere();
    netz.castShadow = true;
    netz.receiveShadow = true;
    gruppe.add(netz);
    netze.push(netz);
  }

  // Kacheln jenseits der Sichtweite ausblenden
  function aktualisiere(kameraPos, sichtweite) {
    for (const netz of netze) {
      const bs = netz.boundingSphere;
      netz.visible = bs.center.distanceTo(kameraPos) - bs.radius < sichtweite;
    }
  }
  // Nahbereich der ausgearbeiteten Bäume: Die einfachen Bäume dieser Arten (0 Laub, 1 Nadel) entfallen dort
  function setzeNahbereich(art, x, z, radius) { mats[art].userData.nah.value.set(x, z, radius); }
  return { gruppe, anzahl, aktualisiere, baeume, netze, setzeNahbereich, kachel: KACHEL };
}

export function erzeugeGras(W, gelaende) {
  const MAX = Math.max(...Object.values(CONFIG.qualitaet.stufen).map((s) => s.pflanzen));
  // (Etappe M4: Kantenlänge je Grafikstufe; vorher überall 64 m)
  const KA = CONFIG.graswelt.kachel, B = CONFIG.graswelt.blende;
  let L = typeof KA === 'number' ? KA : KA.mittel;
  const rnd = zufallsgenerator(W.seed + 99);

  // Ein Büschel: fünf schmale Halme. Jede Fläche doppelt (Vorder- und Rückseite)
  // mit Normalen nach oben, damit beide Seiten gleich hell beleuchtet sind.
  const pos = [], col = [];
  const unten = new THREE.Color(0x587a34), oben = new THREE.Color(0x9ab65c);
  for (let i = 0; i < 5; i++) {
    const w = (i / 5) * Math.PI * 2 + rnd(), r = 0.04 + rnd() * 0.08;
    const bx = Math.cos(w) * r, bz = Math.sin(w) * r;
    const h = 0.2 + rnd() * 0.16, br = 0.03, nx = Math.cos(w + 1.3), nz = Math.sin(w + 1.3);
    const A = [bx - nx * br, 0, bz - nz * br], B = [bx + nx * br, 0, bz + nz * br];
    const C = [bx + Math.cos(w) * 0.08, h, bz + Math.sin(w) * 0.08];
    pos.push(...A, ...B, ...C, ...B, ...A, ...C);
    for (let k = 0; k < 2; k++) col.push(unten.r, unten.g, unten.b, unten.r, unten.g, unten.b, oben.r, oben.g, oben.b);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  const normalen = new Float32Array(pos.length);
  for (let i = 1; i < normalen.length; i += 3) normalen[i] = 1;
  geo.setAttribute('normal', new THREE.BufferAttribute(normalen, 3));

  // Ausblenden zum Rand (Etappe M4; vorher wuchsen alle Büschel zwischen 60 und 97 % des Halbmessers zugleich aus
  // dem Boden): Jedes Büschel hat seine eigene Grenze zwischen den Anteilen B.von und B.bis des Halbmessers und
  // wächst nur auf den letzten B.weg Metern davor. Die Wiese wird so zur Ferne hin allmählich lichter.
  const von = (stufe) => (typeof B.von === 'number' ? B.von : B.von[stufe] ?? B.von.mittel);
  const uniformen = { uMitte: { value: new THREE.Vector3() }, uRadius: { value: L / 2 }, uGrasBlende: { value: new THREE.Vector3(von('mittel'), B.bis, B.weg) } };
  const mat = new THREE.MeshLambertMaterial({ vertexColors: true });
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uMitte = uniformen.uMitte;
    shader.uniforms.uRadius = uniformen.uRadius;
    shader.uniforms.uGrasBlende = uniformen.uGrasBlende;
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nuniform vec3 uMitte;\nuniform float uRadius;\nuniform vec3 uGrasBlende;\nvarying float vGrasDa;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        vec4 ursprung = instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0);
        float entfernung = distance(ursprung.xz, uMitte.xz);
        float grasZufall = fract(sin(dot(floor(ursprung.xz * 5.0), vec2(12.9898, 78.233))) * 43758.5453);
        float grasGrenze = uRadius * mix(uGrasBlende.x, uGrasBlende.y, grasZufall);
        // (Mega-Auftrag 8.2: am Rand löst sich das Büschel auf und sinkt nur wenig, statt sichtbar aus dem Boden zu wachsen)
        vGrasDa = 1.0 - smoothstep(grasGrenze - uGrasBlende.z, grasGrenze, entfernung);
        transformed *= step(0.001, vGrasDa) * (0.7 + 0.3 * vGrasDa);`);
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying float vGrasDa;\nfloat grasDither() { return fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))); }')
      .replace('#include <clipping_planes_fragment>', '#include <clipping_planes_fragment>\n if (vGrasDa < 0.999 && grasDither() >= vGrasDa) discard;');
  };

  mitNatur(mat, 'gras');
  const netz = new THREE.InstancedMesh(geo, mat, MAX);
  netz.frustumCulled = false;
  netz.receiveShadow = true;
  netz.name = 'gras';
  const versatz = new Float32Array(MAX * 2), groesse = new Float32Array(MAX), dreh = new Float32Array(MAX);
  const kx = new Int16Array(MAX).fill(-9999), kz = new Int16Array(MAX).fill(-9999);
  // (Versatz als Anteil der Kantenlänge: Die Kachel kann je Grafikstufe verschieden groß sein)
  for (let i = 0; i < MAX; i++) {
    versatz[i * 2] = rnd(); versatz[i * 2 + 1] = rnd();
    groesse[i] = 0.8 + rnd() * 0.9; dreh[i] = rnd() * Math.PI * 2;
  }
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3(), p = new THREE.Vector3();
  const hoch = new THREE.Vector3(0, 1, 0);
  let anzahl = 0, uhr = 0;
  // Abwechslung (Etappe E3): Das Gras steht in Horsten verschieden hoch und wechselt fleckig den Farbton
  // (saftig dunkel bis trocken hell), statt überall gleich auszusehen.
  const flecken = erzeugeRauschen(W.seed + 131), G = CONFIG.graswelt;
  const SAFTIG = new THREE.Color(...G.saftig), TROCKEN = new THREE.Color(...G.trocken), farbe = new THREE.Color();
  for (let i = 0; i < MAX; i++) netz.setColorAt(i, farbe.setScalar(1));

  function setzeAnzahl(n, stufe) {
    anzahl = Math.min(MAX, n); netz.count = anzahl; netz.visible = anzahl > 0; kx.fill(-9999);
    if (typeof KA === 'object' && stufe && KA[stufe]) { L = KA[stufe]; uniformen.uRadius.value = L / 2; }
    if (stufe) uniformen.uGrasBlende.value.x = von(stufe);
  }

  function aktualisiere(dt, mitte) {
    uniformen.uMitte.value.copy(mitte);
    uhr -= dt;
    if (uhr > 0 || !anzahl) return;
    uhr = 0.2;
    let geaendert = false;
    for (let i = 0; i < anzahl; i++) {
      const ox = versatz[i * 2] * L, oz = versatz[i * 2 + 1] * L;
      const nx = Math.round((mitte.x - ox) / L), nz = Math.round((mitte.z - oz) / L);
      if (nx === kx[i] && nz === kz[i]) continue;
      kx[i] = nx; kz[i] = nz;
      const x = ox + nx * L, z = oz + nz * L;
      const art = gelaende.untergrund(x, z);
      const horst = flecken.fbm(x / G.horst + 1.3, z / G.horst + 4.1, 2), ton = flecken.fbm(x / G.farbfleck - 6.2, z / G.farbfleck + 2.9, 2);
      const g = (art === 'gras' ? groesse[i] : art === 'waldboden' ? groesse[i] * 0.6 : 0) * Math.max(0.35, 1 + horst * G.horstStaerke);
      p.set(x, gelaende.hoehe(x, z) - (g > 0 ? 0.02 : 2), z);
      q.setFromAxisAngle(hoch, dreh[i]);
      // (hohe Horste sind schmaler als hoch: Halme statt Büschel)
      s.set(g * (0.85 + 0.15 / Math.max(0.6, g)), g * (1 + Math.max(0, horst) * G.horstStaerke * 0.6), g * (0.85 + 0.15 / Math.max(0.6, g)));
      if (g <= 0) s.setScalar(1e-3);     // (Mega-Auftrag 8.4: kein Büschel hier: winzig unter dem Boden statt Größe 0)
      netz.setMatrixAt(i, m.compose(p, q, s));
      netz.setColorAt(i, farbe.copy(SAFTIG).lerp(TROCKEN, Math.max(0, Math.min(1, 0.5 + ton * 1.6 + (groesse[i] - 1.25) * 0.25))));
      geaendert = true;
    }
    if (geaendert) { netz.instanceMatrix.needsUpdate = true; netz.instanceColor.needsUpdate = true; }
  }
  // Nach einem Wechsel des Untergrunds (Schnee) alle Büschel neu setzen
  function erneuere() { kx.fill(-9999); uhr = 0; }
  return { netz, setzeAnzahl, aktualisiere, erneuere };
}
