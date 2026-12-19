// Feuerschein (Etappe M4): Um jede brennende Flamme liegt ein weicher Lichthof. Er bleibt auch aus großer
// Entfernung als heller Punkt sichtbar (Mindestgröße im Bild), nachts kräftig, am Tag kaum. Ein Zeichenaufruf für
// alle Feuer: Tafeln, die sich der Kamera zuwenden, additiv gezeichnet; Wände und Gelände verdecken sie.
// Die Flammen selbst verlieren im nächtlichen Dunst nicht mehr ihre Farbe (ohne Nebel gezeichnet).
import * as THREE from 'three';

export default {
  id: 'feuerschein',
  reihenfolge: 129,
  erzeuge(K) {
    const C = K.CONFIG.feuerschein, MAX = C.hoechstens;
    const geo = new THREE.InstancedBufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3));
    geo.setIndex([0, 1, 2, 0, 2, 3]);
    const angaben = new THREE.InstancedBufferAttribute(new Float32Array(MAX * 4), 4);   // Ort, Stärke
    angaben.setUsage(THREE.DynamicDrawUsage);
    geo.setAttribute('aSchein', angaben);
    geo.instanceCount = 0;
    const U = {
      uScheinFarbe: { value: new THREE.Color(...C.farbe) },
      uScheinHell: { value: 1 },
      uScheinGroesse: { value: C.groesse },
      uScheinWinkel: { value: C.mindestWinkel },
      uScheinDunst: { value: new THREE.Vector2(60, 300) },
    };
    const mat = new THREE.ShaderMaterial({
      uniforms: U, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false,
      vertexShader: /* glsl */ `
        attribute vec4 aSchein;
        uniform float uScheinGroesse; uniform float uScheinWinkel; uniform vec2 uScheinDunst;
        varying vec2 vLage; varying float vStaerke; varying float vFern;
        void main() {
          vec4 mitte = viewMatrix * vec4(aSchein.xyz, 1.0);
          float d = max(0.1, -mitte.z);
          // nah: ein Hof von fester Größe; fern: nie kleiner als ein Mindestwinkel (ein heller Punkt), dafür schwächer
          float r = max(uScheinGroesse, d * uScheinWinkel);
          vStaerke = aSchein.w * sqrt(uScheinGroesse / r) * (1.0 - 0.85 * smoothstep(uScheinDunst.x, uScheinDunst.y * 1.3, d));
          vFern = 1.0 - uScheinGroesse / r;      // 0 nah (Hof um die Flamme) … 1 fern (heller Punkt)
          vLage = position.xy;
          gl_Position = projectionMatrix * (mitte + vec4(position.xy * r, 0.0, 0.0));
        }`,
      fragmentShader: /* glsl */ `
        uniform vec3 uScheinFarbe; uniform float uScheinHell;
        varying vec2 vLage; varying float vStaerke; varying float vFern;
        void main() {
          float r = length(vLage);
          if (r >= 1.0) discard;
          float k = 1.0 - r;
          // nah ein weicher Hof, fern ein Punkt mit hellem Kern
          float a = mix(k * k * (0.35 + 0.65 * k * k), pow(k, 1.3), clamp(vFern * 1.5, 0.0, 1.0)) * vStaerke * uScheinHell;
          gl_FragColor = vec4(uScheinFarbe * a, 1.0);
        }`,
    });
    mat.customProgramCacheKey = () => 'feuerschein';
    const netz = new THREE.Mesh(geo, mat);
    netz.frustumCulled = false; netz.renderOrder = 6; netz.name = 'feuerschein';
    K.szene.add(netz);
    // (die Flammen der Dorffeuer und Lagerfeuer im Dunst nicht verblassen lassen)
    const ohneDunst = new Set();
    let zahl = 0;
    // (eine Flamme in einem ausgeblendeten Innenraum trägt keinen Schein)
    const sichtbar = (o) => { for (let k = o; k; k = k.parent) if (!k.visible) return false; return true; };

    return {
      bild() {
        const feuer = K.dorf.feuer, a = angaben.array, tag = K.himmel.werte.tag;
        zahl = 0;
        for (const f of feuer) {
          if (zahl >= MAX) break;
          if (f.flamme && !sichtbar(f.flamme)) continue;
          const kraft = (f.kraft ?? 1) * (f.flackern ?? 1) * (f.innen ? C.innen : 1);
          if (kraft <= 0.02) continue;
          a.set([f.x, f.y + C.hoehe, f.z, kraft], zahl * 4);
          zahl++;
          for (const m of [f.aussen, f.kern]) if (m && m.material && !ohneDunst.has(m.material)) { m.material.fog = false; m.material.needsUpdate = true; ohneDunst.add(m.material); }
        }
        geo.instanceCount = zahl; netz.visible = zahl > 0;
        if (zahl) angaben.needsUpdate = true;
        U.uScheinHell.value = C.tag + (C.nacht - C.tag) * (1 - Math.max(0, Math.min(1, tag)));
        const n = K.szene.fog;
        if (n) U.uScheinDunst.value.set(n.near, n.far);
      },
      get zustand() { return { feuer: zahl, hell: U.uScheinHell.value, sichtbar: netz.visible }; },
    };
  },
};
