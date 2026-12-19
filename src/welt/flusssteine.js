// Steine im Bach (Mega-Auftrag 8.1): einzelne Steine, die aus dem Wasser ragen, gehäuft an den Furten und vereinzelt im
// flachen Lauf. Lage aus einem festen Zufall (in jedem Spiel gleich), alle in einem Netz mit Instanzen (ein Zeichenaufruf).
// Der Wasser-Shader zeichnet an den nächsten Steinen Schaumkranz, Kielwasser und kleine stehende Wellen (src/welt/wasser.js).
import * as THREE from 'three';
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import { zufallsgenerator } from '../kern/rauschen.js';
import { hyp } from '../kern/mathe.js';

// Klumpiger Stein: unten flach, Höhe 0 … 1, Halbmesser in x und z etwa 1. Dazu das Profil des Halbmessers über der Höhe
// (für die Wasserlinie: wie breit der Stein dort ist, wo das Wasser ihn schneidet).
export function steinGeometrie() {
  let g = new THREE.IcosahedronGeometry(1, 2);
  g.deleteAttribute('uv'); g.deleteAttribute('normal');
  g = mergeVertices(g);
  const P = g.attributes.position, v = new THREE.Vector3();
  for (let i = 0; i < P.count; i++) {
    v.fromBufferAttribute(P, i);
    const beule = 1 + 0.12 * Math.sin(v.x * 3.1 + 1.3) * Math.sin(v.y * 2.6 + 0.4) + 0.08 * Math.sin(v.z * 4.3 + v.x * 1.7) + 0.04 * Math.sin(v.y * 7.1 + v.z * 5.3);
    v.multiplyScalar(beule);
    if (v.y < -0.3) v.y = -0.3 + (v.y + 0.3) * 0.35;     // unten abgeflacht: Er liegt im Kies
    P.setXYZ(i, v.x, v.y, v.z);
  }
  g.computeBoundingBox();
  const b = g.boundingBox, hoch = b.max.y - b.min.y, breit = Math.max(b.max.x - b.min.x, b.max.z - b.min.z) / 2;
  const farben = new Float32Array(P.count * 3);
  for (let i = 0; i < P.count; i++) {
    v.fromBufferAttribute(P, i);
    v.set(v.x / breit, (v.y - b.min.y) / hoch, v.z / breit);
    P.setXYZ(i, v.x, v.y, v.z);
    // Flecken und Adern im Gestein (heller und dunkler)
    const fleck = 0.84 + 0.16 * Math.sin(v.x * 9.1 + v.y * 5.7) * Math.sin(v.z * 7.3 - v.y * 3.1) + 0.06 * Math.sin(v.x * 23 + v.z * 17);
    farben[i * 3] = fleck; farben[i * 3 + 1] = fleck * 0.98; farben[i * 3 + 2] = fleck * 0.94;
  }
  g.setAttribute('color', new THREE.BufferAttribute(farben, 3));
  g.computeVertexNormals(); g.computeBoundingSphere();
  // Halbmesser über der Höhe (21 Stufen): Mittel des waagrechten Abstands der Ecken nahe dieser Höhe
  const profil = [];
  for (let k = 0; k <= 20; k++) {
    const t = k / 20; let summe = 0, n = 0;
    for (let i = 0; i < P.count; i++) { if (Math.abs(P.getY(i) - t) < 0.07) { summe += hyp(P.getX(i), P.getZ(i)); n++; } }
    profil.push(n ? summe / n : 0);
  }
  const halbmesser = (t) => { const x = Math.max(0, Math.min(20, t * 20)), i = Math.min(19, Math.floor(x)); return profil[i] + (profil[i + 1] - profil[i]) * (x - i); };
  return { geometrie: g, halbmesser };
}

// Lage der Steine. C: CONFIG.gewaesser.steine; liefert [{ x, z, r, y, hoch, oben, pegel, grund, dreh, rx, rz, tempo, ton }]
export function bestimmeFlusssteine(G, W, C, CG, halbmesser) {
  const rnd = zufallsgenerator(W.seed + 907), liste = [];
  for (const b of W.baeche) {
    const P = b.punkte;
    // Richtung der Strömung: Abschnitt des Laufs, der dem Punkt am nächsten liegt (die Punkte folgen dem Gefälle)
    const richtung = (x, z) => {
      let best = Infinity, rx = 0, rz = 1;
      for (let i = 0; i < P.length - 1; i++) {
        const ax = P[i][0], az = P[i][1], dx = P[i + 1][0] - ax, dz = P[i + 1][1] - az, l2 = dx * dx + dz * dz;
        const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / l2)), d = hyp(x - ax - dx * t, z - az - dz * t);
        if (d < best) { best = d; const l = Math.sqrt(l2); rx = dx / l; rz = dz / l; }
      }
      return [rx, rz];
    };
    const setze = (x, z, an) => {
      const g = G.gewaesser(x, z, 0);
      if (!g || g.art !== 'bach' || Math.abs(x) > W.begehbar || Math.abs(z) > W.begehbar) return false;
      const grund = G.grundhoehe(x, z), tiefe = g.pegel - grund;
      const T = an === 'furt' ? C.tiefe : C.tiefeLauf;
      if (tiefe < T[0] || tiefe > T[1]) return false;
      const unten = grund - C.eingesunken, oben = g.pegel + C.ueber[0] + rnd() * (C.ueber[1] - C.ueber[0]);
      const hoch = oben - unten, r = Math.max(hoch * C.breiteZuHoehe, C.groesse[0] + rnd() * (C.groesse[1] - C.groesse[0]));
      if (G.wegAbstand(x, z) < C.wegFrei + r) return false;
      if (liste.some((s) => hyp(s.x - x, s.z - z) < s.r + r + C.abstand)) return false;
      const [rx, rz] = richtung(x, z);
      // Fließtempo an der Stelle wie im Wasser-Shader: über flachem Grund schneller
      const tempo = Math.min(CG.stromFurt, Math.max(1, Math.pow(b.tiefe / Math.max(0.05, tiefe), 0.6)));
      // Halbmesser an der Wasserlinie (dort beginnt der Schaum)
      const wasserlinie = r * 0.95 * halbmesser((g.pegel - unten) / hoch);
      liste.push({ x, z, r, y: unten, hoch, oben, pegel: g.pegel, grund, tiefe, dreh: rnd() * Math.PI * 2, rx, rz, tempo, wasserlinie, an, ton: 0.75 + rnd() * 0.35, braun: rnd() });
      return true;
    };
    for (const f of b.furten || []) {
      let n = 0;
      for (let v = 0; v < 400 && n < C.jeFurt; v++) {
        const w = rnd() * Math.PI * 2, d = Math.sqrt(rnd()) * f.radius;
        if (setze(f.x + Math.cos(w) * d, f.z + Math.sin(w) * d, 'furt')) n++;
      }
    }
    // vereinzelt im flachen Lauf: Stellen entlang des Laufs, quer über die Breite verteilt
    let laenge = 0; const abschnitte = [];
    for (let i = 0; i < P.length - 1; i++) { const l = hyp(P[i + 1][0] - P[i][0], P[i + 1][1] - P[i][1]); abschnitte.push({ i, a: laenge, l }); laenge += l; }
    let n = 0;
    for (let v = 0; v < 3000 && n < C.verstreut; v++) {
      const s = rnd() * laenge, A = abschnitte.find((q) => s <= q.a + q.l) || abschnitte[abschnitte.length - 1], u = (s - A.a) / A.l;
      const [ax, az] = P[A.i], [bx, bz] = P[A.i + 1], nx = (bz - az) / A.l, nz = -(bx - ax) / A.l, quer = (rnd() - 0.5) * (b.breite + 3.2);
      if (setze(ax + (bx - ax) * u + nx * quer, az + (bz - az) * u + nz * quer, 'lauf')) n++;
    }
  }
  return liste;
}

// Material: Lambert mit Farbe je Ecke (Flecken) und je Stein (Ton); über der Wasserlinie nass und dunkler, darunter
// dunkel und grünlich (Algen). aSteinPegel: Wasserspiegel am Stein.
export function erzeugeSteinMaterial() {
  const m = new THREE.MeshLambertMaterial({ color: 0xffffff, vertexColors: true });
  m.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nattribute float aSteinPegel; varying float vSteinPegel; varying float vSteinY;')
      .replace('#include <project_vertex>', '#include <project_vertex>\n vSteinPegel = aSteinPegel; vSteinY = (modelMatrix * instanceMatrix * vec4(transformed, 1.0)).y;');
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying float vSteinPegel; varying float vSteinY;')
      .replace('#include <color_fragment>', /* glsl */ `#include <color_fragment>
        float steinNass = 1.0 - smoothstep(vSteinPegel + 0.01, vSteinPegel + 0.16, vSteinY);
        float steinUnter = 1.0 - smoothstep(vSteinPegel - 0.08, vSteinPegel + 0.01, vSteinY);
        diffuseColor.rgb *= 1.0 - 0.38 * steinNass;
        diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(0.84, 0.9, 0.76), steinUnter);
        // unter Wasser dunkelt er mit der Tiefe ab wie der Grund daneben (src/welt/boden.js)
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.035, 0.06, 0.05), smoothstep(0.15, 2.2, vSteinPegel - vSteinY) * 0.75);`);
  };
  m.customProgramCacheKey = () => 'flusssteine';
  return m;
}
