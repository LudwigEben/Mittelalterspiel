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

  // Kollisionskörper ohne eigenes Quadernetz (für Formen wie Stamm und Zaun)
  function koerper(id, x, z, b, h, t, dreh) {
    const boden = gelaende.hoehe(x, z);
    physik.quader({ x, z, y0: boden - 0.4, y1: boden + h, hx: b / 2, hz: t / 2, dreh });
    liste.push({ id, x, z, hoehe: h, oben: boden + h });
    return boden;
  }
  function faerbe(geo, hex, ton = 1) {
    const farbe = new THREE.Color(hex).multiplyScalar(ton);
    const n = geo.attributes.position.count, farben = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { farben[i * 3] = farbe.r; farben[i * 3 + 1] = farbe.g; farben[i * 3 + 2] = farbe.b; }
    geo.setAttribute('color', new THREE.BufferAttribute(farben, 3));
    return geo;
  }
  // Liegender Baumstamm: Walze entlang der langen Seite
  function stamm(h) {
    const dreh = h.dreh || 0, boden = koerper(h.id, h.x, h.z, h.b, h.h, h.t, dreh);
    const geo = new THREE.CylinderGeometry(h.h / 2, h.h / 2 * 0.92, h.t, 9).rotateX(Math.PI / 2).rotateY(dreh);
    geo.translate(h.x, boden + h.h / 2 - 0.02, h.z);
    teile.holz.push(faerbe(geo, 0x6b4a2e));
  }
  // Niedriger Zaun: Pfosten und zwei Riegel
  function zaun(h) {
    const dreh = h.dreh || 0, boden = koerper(h.id, h.x, h.z, h.b, h.h, h.t, dreh);
    const stuecke = [];
    const pfosten = Math.max(2, Math.round(h.t / 1.6) + 1);
    for (let i = 0; i < pfosten; i++) {
      stuecke.push(new THREE.BoxGeometry(0.12, h.h + 0.5, 0.12).translate(0, h.h / 2 - 0.2, -h.t / 2 + (i / (pfosten - 1)) * h.t));
    }
    for (const y of [h.h - 0.08, h.h * 0.5]) stuecke.push(new THREE.BoxGeometry(0.07, 0.11, h.t + 0.1).translate(0.07, y, 0));
    for (const g of stuecke) { g.rotateY(dreh); g.translate(h.x, boden, h.z); teile.holz.push(faerbe(g, FARBE.holz, 0.95)); }
  }
  for (const h of W.hindernisse) {
    if (h.art === 'stamm') stamm(h);
    else if (h.art === 'zaun') zaun(h);
    else quader(h.id, h.art, h.x, h.z, h.b, h.h, h.t, h.dreh || 0);
  }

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
