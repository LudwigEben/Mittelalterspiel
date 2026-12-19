// Zügel mit fester Länge, der durchhängt (Mega-Auftrag 7.1): beim Führen vom Gebiss zur Hand. Der Riemen ist ein
// flaches Band aus n Gliedern; ist der Abstand kleiner als die Länge, hängt er in einem Bogen (Parabel, deren
// Bogenlänge der Zügellänge entspricht), sonst läuft er gerade.
import * as THREE from 'three';
import { hyp3 } from '../kern/mathe.js';

const N = 12, BREIT = 0.011, DICK = 0.004;

export function erzeugeZuegelBogen(material, eltern) {
  const zahl = (N + 1) * 4;
  const pos = new Float32Array(zahl * 3), nor = new Float32Array(zahl * 3), uv = new Float32Array(zahl * 2), farbe = new Float32Array(zahl * 3).fill(0.92);
  const index = [];
  for (let i = 0; i < N; i++) for (let s = 0; s < 4; s++) {
    const a = i * 4 + s, b = i * 4 + ((s + 1) % 4), c = a + 4, d = b + 4;
    index.push(a, c, b, b, c, d);
  }
  for (let i = 0; i <= N; i++) for (let s = 0; s < 4; s++) { uv[(i * 4 + s) * 2] = s / 4; uv[(i * 4 + s) * 2 + 1] = i / N; }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  geo.setAttribute('color', new THREE.BufferAttribute(farbe, 3));
  geo.setIndex(index);
  const netz = new THREE.Mesh(geo, material);
  netz.name = 'zuegel-bogen'; netz.frustumCulled = false; netz.castShadow = true; netz.visible = false;
  eltern.add(netz);

  const P = Array.from({ length: N + 1 }, () => new THREE.Vector3());
  const T = new THREE.Vector3(), Q = new THREE.Vector3(), B = new THREE.Vector3(), OBEN = new THREE.Vector3(0, 1, 0);
  let laenge = 0;
  // a, b: Endpunkte in der Welt (Eltern ohne Verschiebung vorausgesetzt); soll: Länge des Zügels (m).
  // Rückgabe: gezeichnete Länge (soll, solange der Zügel durchhängt; sonst der Abstand)
  // Länge der Gliederkette bei Durchhang h
  function kette(a, b, h) {
    for (let i = 0; i <= N; i++) { const t = i / N; P[i].lerpVectors(a, b, t); P[i].y -= 4 * h * t * (1 - t); }
    let l = 0;
    for (let i = 0; i < N; i++) l += P[i].distanceTo(P[i + 1]);
    return l;
  }
  function setze(a, b, soll) {
    const d = a.distanceTo(b);
    // Durchhang h so, dass die gezeichnete Kette genau die Zügellänge hat (Halbierung; Startwert der Näherung
    // d + 8h²/(3d)); ist der Abstand größer, läuft der Zügel gerade
    let h = 0;
    if (d < soll && d > 1e-4) {
      let lo = 0, hi = Math.max(0.05, 2 * Math.sqrt((3 * d * (soll - d)) / 8));
      while (kette(a, b, hi) < soll && hi < soll) hi *= 1.5;
      for (let k = 0; k < 14; k++) { const m = (lo + hi) / 2; if (kette(a, b, m) < soll) lo = m; else hi = m; }
      h = (lo + hi) / 2;
    }
    laenge = kette(a, b, h);
    for (let i = 0; i <= N; i++) {
      // Rahmen: Richtung des Bands, quer dazu waagrecht (breit), senkrecht dazu (dick)
      T.subVectors(P[Math.min(N, i + 1)], P[Math.max(0, i - 1)]).normalize();
      Q.crossVectors(T, OBEN); if (Q.lengthSq() < 1e-8) Q.set(1, 0, 0); Q.normalize();
      B.crossVectors(Q, T).normalize();
      for (let s = 0; s < 4; s++) {
        const qx = s === 0 || s === 3 ? 1 : -1, bx = s < 2 ? 1 : -1, k = (i * 4 + s) * 3;
        pos[k] = P[i].x + Q.x * BREIT * qx + B.x * DICK * bx; pos[k + 1] = P[i].y + Q.y * BREIT * qx + B.y * DICK * bx; pos[k + 2] = P[i].z + Q.z * BREIT * qx + B.z * DICK * bx;
        const nx = Q.x * qx * 0.3 + B.x * bx, ny = Q.y * qx * 0.3 + B.y * bx, nz = Q.z * qx * 0.3 + B.z * bx, nl = hyp3(nx, ny, nz) || 1;
        nor[k] = nx / nl; nor[k + 1] = ny / nl; nor[k + 2] = nz / nl;
      }
    }
    geo.attributes.position.needsUpdate = true; geo.attributes.normal.needsUpdate = true;
    return laenge;
  }
  return { netz, setze, get laenge() { return laenge; }, entsorge() { eltern.remove(netz); geo.dispose(); } };
}
