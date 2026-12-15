// Vegetation: Wald (Instanzen in Kacheln, mit Stammkollision) und ein
// mit der Figur mitwanderndes Grasfeld (Dichte je Qualitätsstufe).
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { zufallsgenerator } from '../kern/rauschen.js';
import { CONFIG } from '../config.js';
import { mitNatur } from '../umwelt/natur.js';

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

export function erzeugeWald(W, gelaende, physik) {
  const rnd = zufallsgenerator(W.seed + 7);
  const gruppe = new THREE.Group();
  gruppe.name = 'wald';
  // (je Baumart ein Material: Laubbäume färben sich im Herbst und sind im Winter kahl)
  const mats = ['laub', 'nadel'].map((art) => mitNatur(new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true, side: THREE.DoubleSide }), art));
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
      if (gelaende.inEbene(px, pz)) continue;
      const art = r2 < W.wald.nadelAnteil ? 1 : 0;
      const groesse = 0.8 + r3 * 0.75;
      const y = gelaende.hoehe(px, pz) - 0.15;
      const ks = `${Math.floor((px + halb) / KACHEL)}:${Math.floor((pz + halb) / KACHEL)}:${art}`;
      let liste = kacheln.get(ks);
      if (!liste) kacheln.set(ks, (liste = { art, baeume: [] }));
      liste.baeume.push({ x: px, y, z: pz, groesse, dreh: r4 * Math.PI * 2, ton: 0.82 + r4 * 0.36 });
      physik.zylinder({ x: px, z: pz, r: 0.3 * groesse, y0: y - 1, y1: y + 4 * groesse });
      anzahl++;
    }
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
  return { gruppe, anzahl, aktualisiere };
}

export function erzeugeGras(W, gelaende) {
  const MAX = Math.max(...Object.values(CONFIG.qualitaet.stufen).map((s) => s.pflanzen));
  const L = CONFIG.graswelt.kachel;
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

  const uniformen = { uMitte: { value: new THREE.Vector3() }, uRadius: { value: L / 2 } };
  const mat = new THREE.MeshLambertMaterial({ vertexColors: true });
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uMitte = uniformen.uMitte;
    shader.uniforms.uRadius = uniformen.uRadius;
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nuniform vec3 uMitte;\nuniform float uRadius;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        vec4 ursprung = instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0);
        float entfernung = distance(ursprung.xz, uMitte.xz);
        transformed *= 1.0 - smoothstep(uRadius * 0.6, uRadius * 0.97, entfernung);`);
  };

  mitNatur(mat, 'gras');
  const netz = new THREE.InstancedMesh(geo, mat, MAX);
  netz.frustumCulled = false;
  netz.receiveShadow = true;
  netz.name = 'gras';
  const versatz = new Float32Array(MAX * 2), groesse = new Float32Array(MAX), dreh = new Float32Array(MAX);
  const kx = new Int16Array(MAX).fill(-9999), kz = new Int16Array(MAX).fill(-9999);
  for (let i = 0; i < MAX; i++) {
    versatz[i * 2] = rnd() * L; versatz[i * 2 + 1] = rnd() * L;
    groesse[i] = 0.8 + rnd() * 0.9; dreh[i] = rnd() * Math.PI * 2;
  }
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3(), p = new THREE.Vector3();
  const hoch = new THREE.Vector3(0, 1, 0);
  let anzahl = 0, uhr = 0;

  function setzeAnzahl(n) { anzahl = Math.min(MAX, n); netz.count = anzahl; netz.visible = anzahl > 0; kx.fill(-9999); }

  function aktualisiere(dt, mitte) {
    uniformen.uMitte.value.copy(mitte);
    uhr -= dt;
    if (uhr > 0 || !anzahl) return;
    uhr = 0.2;
    let geaendert = false;
    for (let i = 0; i < anzahl; i++) {
      const ox = versatz[i * 2], oz = versatz[i * 2 + 1];
      const nx = Math.round((mitte.x - ox) / L), nz = Math.round((mitte.z - oz) / L);
      if (nx === kx[i] && nz === kz[i]) continue;
      kx[i] = nx; kz[i] = nz;
      const x = ox + nx * L, z = oz + nz * L;
      const art = gelaende.untergrund(x, z);
      const g = art === 'gras' ? groesse[i] : art === 'waldboden' ? groesse[i] * 0.6 : 0;
      p.set(x, gelaende.hoehe(x, z) - 0.02, z);
      q.setFromAxisAngle(hoch, dreh[i]);
      s.setScalar(g);
      netz.setMatrixAt(i, m.compose(p, q, s));
      geaendert = true;
    }
    if (geaendert) netz.instanceMatrix.needsUpdate = true;
  }
  // Nach einem Wechsel des Untergrunds (Schnee) alle Büschel neu setzen
  function erneuere() { kx.fill(-9999); uhr = 0; }
  return { netz, setzeAnzahl, aktualisiere, erneuere };
}
