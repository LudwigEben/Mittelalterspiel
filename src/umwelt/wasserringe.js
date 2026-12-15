// Wellenringe auf der Wasseroberfläche: Sie entstehen, wo Figur oder Pferd das Wasser bewegen
// (Schritte im flachen Wasser, Armzüge und Beinschlag beim Schwimmen, Landung im Wasser),
// breiten sich aus und verblassen. Die Zahl ist begrenzt (Ringpuffer), ein Zeichenaufruf für alle.
import * as THREE from 'three';
import { CONFIG } from '../config.js';

export function erzeugeWasserringe(szene) {
  const K = CONFIG.wasserEffekte, N = K.ringeMax;
  const geo = new THREE.RingGeometry(0.9, 1, 30).rotateX(-Math.PI / 2);
  const mat = new THREE.MeshBasicMaterial({ color: 0xcfe6ee, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false });
  const netz = new THREE.InstancedMesh(geo, mat, N);
  netz.frustumCulled = false; netz.count = 0; netz.renderOrder = 2;
  szene.add(netz);
  const x = new Float32Array(N), y = new Float32Array(N), z = new Float32Array(N);
  const alter = new Float32Array(N).fill(-1), start = new Float32Array(N), zuwachs = new Float32Array(N), staerke = new Float32Array(N);
  const m = new THREE.Matrix4(), farbe = new THREE.Color();
  let naechster = 0, aktiv = 0, gesamt = 0;

  // Ring auf der Wasseroberfläche (y = Wasserspiegel); staerke 0 … 1, groesse: Faktor auf den Radius
  function ring(px, py, pz, st = 1, groesse = 1) {
    const i = naechster; naechster = (naechster + 1) % N;
    x[i] = px; y[i] = py + 0.012; z[i] = pz; alter[i] = 0;
    start[i] = K.ringStart * groesse; zuwachs[i] = K.ringWachstum * groesse * (0.6 + 0.4 * st); staerke[i] = Math.min(1, st);
    gesamt++;
  }

  // helligkeit: 0 … 1 nach dem Tageslicht (nachts sind die Ringe kaum zu sehen)
  function aktualisiere(dt, helligkeit = 1) {
    let n = 0;
    for (let i = 0; i < N; i++) {
      if (alter[i] < 0) continue;
      alter[i] += dt;
      const u = alter[i] / K.ringDauer;
      if (u >= 1) { alter[i] = -1; continue; }
      const r = start[i] + zuwachs[i] * (1 - (1 - u) * (1 - u));
      m.makeScale(r, 1, r).setPosition(x[i], y[i], z[i]);
      netz.setMatrixAt(n, m);
      const f = (1 - u) * (1 - u) * Math.min(1, u * 12) * staerke[i] * K.ringStaerke * helligkeit;
      netz.setColorAt(n, farbe.setRGB(f, f, f));
      n++;
    }
    aktiv = n; netz.count = n;
    if (n > 0) { netz.instanceMatrix.needsUpdate = true; if (netz.instanceColor) netz.instanceColor.needsUpdate = true; }
  }

  return { ring, aktualisiere, netz, get aktiv() { return aktiv; }, get gesamt() { return gesamt; } };
}
