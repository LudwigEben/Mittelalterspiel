// Steine im Bach (Mega-Auftrag 8.1): einzelne Steine ragen aus dem Wasser, gehäuft an den Furten. Ein Netz mit Instanzen
// (ein Zeichenaufruf, auf allen Grafikstufen), Hindernisse für Figur und Pferd (die Furten bleiben begehbar: Die Steine
// halten Abstand zu den Wegen). Je Bild gehen die nächsten Steine an den Wasser-Shader: Schaumkranz, Kielwasser und kleine
// Wellen, passend zur Strömung. Stellschrauben: CONFIG.gewaesser.steine (src/config/gewaesser.js).
import * as THREE from 'three';
import { steinGeometrie, bestimmeFlusssteine, erzeugeSteinMaterial } from '../welt/flusssteine.js';
import { WASSER } from '../welt/wasser.js';

export default {
  id: 'flusssteine',
  reihenfolge: 25,
  erzeuge(K) {
    const CG = K.CONFIG.gewaesser, C = CG.steine, G = K.gelaende;
    const { geometrie, halbmesser } = steinGeometrie();
    const steine = bestimmeFlusssteine(G, K.WELT, C, CG, halbmesser);
    const pegel = new Float32Array(Math.max(1, steine.length));
    steine.forEach((s, i) => { pegel[i] = s.pegel; });
    geometrie.setAttribute('aSteinPegel', new THREE.InstancedBufferAttribute(pegel, 1));
    const netz = new THREE.InstancedMesh(geometrie, erzeugeSteinMaterial(), Math.max(1, steine.length));
    netz.name = 'flusssteine'; netz.castShadow = true; netz.receiveShadow = true;
    const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), hoch = new THREE.Vector3(0, 1, 0), p3 = new THREE.Vector3(), s3 = new THREE.Vector3(), farbe = new THREE.Color();
    const GRAU = new THREE.Color(0x77736b), BRAUN = new THREE.Color(0x7d6b55);
    steine.forEach((s, i) => {
      netz.setMatrixAt(i, m4.compose(p3.set(s.x, s.y, s.z), q.setFromAxisAngle(hoch, s.dreh), s3.set(s.r, s.hoch, s.r * 0.9)));
      netz.setColorAt(i, farbe.copy(GRAU).lerp(BRAUN, s.braun).multiplyScalar(s.ton));
      // Hindernis: ein Quader innerhalb des Steins (Figur und Pferd gehen herum oder steigen bei kleinen Steinen darüber)
      K.physik.quader({ x: s.x, z: s.z, y0: s.grund - 0.3, y1: s.oben - 0.05, hx: s.r * 0.7, hz: s.r * 0.63, dreh: s.dreh, cannonKoerper: false });
    });
    netz.count = steine.length; netz.visible = steine.length > 0;
    netz.instanceMatrix.needsUpdate = true; if (netz.instanceColor) netz.instanceColor.needsUpdate = true;
    netz.computeBoundingSphere();
    K.szene.add(netz);

    // Die nächsten Steine an den Wasser-Shader (die übrigen ohne Schaum)
    const N = WASSER.uWasserStein.value.length, wahl = [];
    function bild() {
      const kam = K.kam.kamera.position;
      wahl.length = 0;
      for (const s of steine) { const d = (s.x - kam.x) ** 2 + (s.z - kam.z) ** 2; if (d < C.naehe * C.naehe) wahl.push([d, s]); }
      wahl.sort((a, b) => a[0] - b[0]);
      for (let k = 0; k < N; k++) {
        const s = wahl[k] && wahl[k][1];
        if (!s) { WASSER.uWasserStein.value[k].set(0, 0, 0, 0); continue; }
        WASSER.uWasserStein.value[k].set(s.x, s.z, s.wasserlinie, s.an === 'furt' ? 1 : C.schaumLauf);
        WASSER.uWasserSteinStrom.value[k].set(s.rx, s.rz, s.tempo, 0);
      }
    }
    return {
      bild,
      get zustand() { return { steine: steine.map((s) => ({ ...s })), netz: { name: netz.name, count: netz.count, sichtbar: netz.visible }, anShader: WASSER.uWasserStein.value.filter((v) => v.z > 0).length }; },
    };
  },
};
