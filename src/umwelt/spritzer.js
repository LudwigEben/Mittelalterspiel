// Wasserspritzer: kleine Tropfen, die beim Hufschlag im flachen Wasser aufspringen.
import * as THREE from 'three';
import { CONFIG } from '../config.js';

export function erzeugeSpritzer(szene) {
  const K = CONFIG.spritzer, N = K.max;
  const pos = new Float32Array(N * 3), geschw = new Float32Array(N * 3), leben = new Float32Array(N);
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const punkte = new THREE.Points(geo, new THREE.PointsMaterial({ color: 0xcfe3ea, size: K.groesse, transparent: true, opacity: 0.85, depthWrite: false }));
  punkte.frustumCulled = false; punkte.visible = false;
  for (let i = 0; i < N; i++) pos[i * 3 + 1] = -9999;
  szene.add(punkte);
  let naechster = 0, aktiv = 0, zufall = 12345;
  const rnd = () => { zufall = (zufall * 1664525 + 1013904223) >>> 0; return zufall / 4294967296; };

  // Tropfen an der Wasseroberfläche aufwerfen; staerke 0 … 1
  function spritze(x, y, z, zahl, staerke) {
    for (let j = 0; j < zahl; j++) {
      const i = naechster; naechster = (naechster + 1) % N;
      const w = rnd() * Math.PI * 2, v = (0.5 + rnd() * 1.6) * (0.5 + staerke);
      pos[i * 3] = x + Math.cos(w) * 0.08; pos[i * 3 + 1] = y + 0.02; pos[i * 3 + 2] = z + Math.sin(w) * 0.08;
      geschw[i * 3] = Math.cos(w) * v; geschw[i * 3 + 1] = 1.4 + rnd() * 2.6 * (0.5 + staerke); geschw[i * 3 + 2] = Math.sin(w) * v;
      leben[i] = K.dauer * (0.6 + rnd() * 0.6);
    }
    punkte.visible = true;
  }

  function aktualisiere(dt) {
    if (!punkte.visible) return;
    aktiv = 0;
    for (let i = 0; i < N; i++) {
      if (leben[i] <= 0) continue;
      leben[i] -= dt;
      if (leben[i] <= 0) { pos[i * 3 + 1] = -9999; continue; }
      geschw[i * 3 + 1] -= K.schwerkraft * dt;
      pos[i * 3] += geschw[i * 3] * dt; pos[i * 3 + 1] += geschw[i * 3 + 1] * dt; pos[i * 3 + 2] += geschw[i * 3 + 2] * dt;
      aktiv++;
    }
    geo.attributes.position.needsUpdate = true;
    if (aktiv === 0) punkte.visible = false;
  }

  return { spritze, aktualisiere, punkte, get aktiv() { return aktiv; } };
}
