// Hindernisse und Treppen des Geländes: Darstellung und Kollisionskörper aus den Weltdaten.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const FARBE = { holz: 0x7d5b39, stein: 0x9c978b };

export function erzeugeHindernisse(W, gelaende, physik) {
  const gruppe = new THREE.Group();
  gruppe.name = 'hindernisse';
  const teile = { holz: [], stein: [] };
  const liste = [];

  function quader(id, art, x, z, b, h, t, dreh = 0) {
    const boden = gelaende.hoehe(x, z);
    const y0 = boden - 0.4, y1 = boden + h;
    const geo = new THREE.BoxGeometry(b, y1 - y0, t);
    geo.rotateY(dreh);
    geo.translate(x, (y0 + y1) / 2, z);
    // leichte Farbabweichung je Teil
    const farbe = new THREE.Color(FARBE[art]).multiplyScalar(0.9 + 0.2 * ((Math.sin(x * 12.9 + z * 78.2) + 1) / 2));
    const n = geo.attributes.position.count;
    const farben = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { farben[i * 3] = farbe.r; farben[i * 3 + 1] = farbe.g; farben[i * 3 + 2] = farbe.b; }
    geo.setAttribute('color', new THREE.BufferAttribute(farben, 3));
    teile[art].push(geo);
    physik.quader({ x, z, y0, y1, hx: b / 2, hz: t / 2, dreh });
    liste.push({ id, x, z, hoehe: h, oben: y1 });
  }

  for (const h of W.hindernisse) quader(h.id, h.art, h.x, h.z, h.b, h.h, h.t, h.dreh || 0);

  for (const t of W.treppen) {
    if (t.podest) { quader(t.id, t.art, t.x, t.z, t.b, t.h, t.t); continue; }
    const vz = t.richtung === 'nord' ? -1 : 1;
    for (let i = 0; i < t.stufen; i++) {
      quader(`${t.id}-${i + 1}`, t.art, t.x, t.z + vz * (i + 0.5) * t.auftritt, t.breite, (i + 1) * t.steigung, t.auftritt);
    }
  }

  for (const art of Object.keys(teile)) {
    if (!teile[art].length) continue;
    const netz = new THREE.Mesh(
      mergeGeometries(teile[art]),
      new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true }),
    );
    netz.castShadow = true; netz.receiveShadow = true;
    gruppe.add(netz);
  }
  return { gruppe, liste };
}
