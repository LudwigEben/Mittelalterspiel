// Uferpflanzen (Experiment, Etappe E4): Bild, Geometrie und Material für Schilf, Rohrkolben, Binsen und
// Seerosenblätter sowie die Geometrie der Libellen. Das Pflanzenbild wird beim Start gezeichnet (keine externe
// Datei): vier Felder (je die halbe Kantenlänge), gekreuzte Karten mit Alpha-Test, ein Zeichenaufruf für alles.
// Alle Arten sind heimisch: Schilfrohr (Phragmites australis), Breitblättriger Rohrkolben (Typha latifolia),
// Flatter-Binse (Juncus effusus), Weiße Seerose (Nymphaea alba).
import * as THREE from 'three';
import { zufallsgenerator } from '../kern/rauschen.js';

// Felder im Bild (u0, v0; Kantenlänge 0,5) und Kennzahl der Art im Shader
export const UFERFELDER = {
  schilf: { feld: [0, 0.5], art: 0, grund: [96, 122, 58] },
  rohrkolben: { feld: [0.5, 0.5], art: 1, grund: [92, 120, 60] },
  binsen: { feld: [0, 0], art: 2, grund: [70, 104, 56] },
  seerosen: { feld: [0.5, 0], art: 3, grund: [66, 112, 52] },
};

// Zeichnet das Pflanzenbild (n × n Bildpunkte). In jedem Feld gilt: x, y von 0 bis 1, y nach oben.
export function erzeugeUferTextur(n = 512) {
  const c = document.createElement('canvas');
  c.width = c.height = n;
  const k = c.getContext('2d'), h = n / 2, rnd = zufallsgenerator(9173);
  const r = (a, b) => a + rnd() * (b - a);
  const feld = (F, fn) => { k.save(); k.setTransform(h, 0, 0, -h, F.feld[0] * n, (1 - F.feld[1]) * n); k.beginPath(); k.rect(0.01, 0.0, 0.98, 0.99); k.clip(); k.lineCap = 'round'; fn(); k.restore(); };
  const farbe = (rgb, hell = 1) => `rgb(${rgb.map((v) => Math.max(0, Math.min(255, Math.round(v * hell)))).join(',')})`;
  // Halm als gebogene Linie von (x0, 0) nach (x1, y1); liefert Punkt und Richtung bei t
  const halm = (x0, x1, y1, bieg, breite, f) => {
    const mx = (x0 + x1) / 2 + bieg, my = y1 * 0.55;
    k.strokeStyle = f; k.lineWidth = breite; k.beginPath(); k.moveTo(x0, 0); k.quadraticCurveTo(mx, my, x1, y1); k.stroke();
    return (t) => { const a = 1 - t; return { x: a * a * x0 + 2 * a * t * mx + t * t * x1, y: 2 * a * t * my + t * t * y1, dx: 2 * a * (mx - x0) + 2 * t * (x1 - mx), dy: 2 * a * my + 2 * t * (y1 - my) }; };
  };
  // Blatt: schmale Lanzette von p in Richtung w (rad, 0 = nach rechts), Länge l, leicht überhängend
  const blatt = (p, w, l, b, f) => {
    const ex = p.x + Math.cos(w) * l, ey = p.y + Math.sin(w) * l - l * 0.18, qx = p.x + Math.cos(w) * l * 0.5, qy = p.y + Math.sin(w) * l * 0.62;
    const nx = -Math.sin(w) * b, ny = Math.cos(w) * b;
    k.fillStyle = f; k.beginPath(); k.moveTo(p.x, p.y); k.quadraticCurveTo(qx + nx, qy + ny, ex, ey); k.quadraticCurveTo(qx - nx, qy - ny, p.x, p.y); k.fill();
  };

  // Schilf: Halme mit wechselständigen Blättern und überhängender, braunvioletter Rispe
  feld(UFERFELDER.schilf, () => {
    for (let i = 0; i < 12; i++) {
      const x0 = r(0.16, 0.84), x1 = x0 + r(-0.12, 0.12), y1 = r(0.6, 0.9), hell = r(0.8, 1.15), gruen = [104, 138, 62];
      const P = halm(x0, x1, y1, r(-0.04, 0.04), 0.013, farbe(gruen, hell * 0.9));
      for (let j = 0, seite = rnd() < 0.5 ? 1 : -1; j < 6; j++, seite = -seite) {
        const p = P(0.2 + j * 0.13 + r(-0.03, 0.03));
        blatt(p, Math.PI / 2 - seite * r(0.5, 0.95), r(0.13, 0.22), 0.016, farbe(gruen, hell * r(0.85, 1.1)));
      }
      const s = P(1), seite = rnd() < 0.5 ? 1 : -1;
      k.strokeStyle = farbe([126, 92, 84], r(0.85, 1.15)); k.lineWidth = 0.011;
      for (let j = 0; j < 9; j++) { const t = j / 8; k.beginPath(); k.moveTo(s.x + seite * t * 0.012, s.y + t * 0.05); k.lineTo(s.x + seite * (0.02 + t * 0.045) + r(-0.01, 0.01), s.y + 0.075 - t * 0.06 + r(-0.012, 0.012)); k.stroke(); }
    }
  });
  // Rohrkolben: steife, fast senkrechte Bandblätter, dunkelbraune Kolben mit dünner Spitze
  feld(UFERFELDER.rohrkolben, () => {
    for (let i = 0; i < 15; i++) {
      const x0 = r(0.22, 0.78), hell = r(0.8, 1.15);
      blatt({ x: x0, y: 0 }, Math.PI / 2 + r(-0.3, 0.3), r(0.6, 0.98), 0.014, farbe([98, 132, 66], hell));
    }
    for (let i = 0; i < 5; i++) {
      const x0 = 0.2 + i * 0.15 + r(-0.04, 0.04), x1 = x0 + r(-0.05, 0.05), y1 = r(0.72, 0.95);
      const P = halm(x0, x1, y1, 0, 0.011, farbe([112, 132, 70], 0.9)), a = P(0.8), b = P(0.94);
      k.strokeStyle = farbe([74, 46, 26], r(0.9, 1.2)); k.lineWidth = 0.034; k.lineCap = 'round'; k.beginPath(); k.moveTo(a.x, a.y); k.lineTo(b.x, b.y); k.stroke();
    }
  });
  // Binsen: dichter Horst dünner, runder Halme, an manchen seitlich ein kleiner brauner Blütenstand
  feld(UFERFELDER.binsen, () => {
    for (let i = 0; i < 46; i++) {
      const w = r(-1, 1), x0 = 0.5 + w * 0.1 + r(-0.03, 0.03), y1 = r(0.5, 0.96) * (1 - 0.3 * w * w), x1 = 0.5 + w * r(0.25, 0.46);
      const P = halm(x0, x1, y1, w * r(-0.05, 0.02), 0.0085, farbe([72, 112, 58], r(0.75, 1.2)));
      if (rnd() < 0.35) { const p = P(r(0.72, 0.86)); k.fillStyle = farbe([112, 82, 46], r(0.9, 1.2)); k.beginPath(); k.arc(p.x + (w > 0 ? 0.012 : -0.012), p.y, 0.014, 0, 7); k.fill(); }
    }
  });
  // Seerosen (von oben): runde Schwimmblätter mit Einschnitt, eine weiße Blüte mit gelber Mitte
  feld(UFERFELDER.seerosen, () => {
    const blaetter = [[0.3, 0.3, 0.2], [0.7, 0.33, 0.17], [0.52, 0.66, 0.21], [0.2, 0.7, 0.13], [0.82, 0.72, 0.14], [0.5, 0.14, 0.1], [0.88, 0.5, 0.08]];
    for (const [x, y, rad] of blaetter) {
      const w = r(0, 6.28), hell = r(0.85, 1.12);
      k.fillStyle = farbe([62, 108, 48], hell); k.beginPath(); k.moveTo(x, y); k.arc(x, y, rad, w + 0.16, w + 6.28 - 0.16); k.closePath(); k.fill();
      k.strokeStyle = farbe([52, 90, 42], hell); k.lineWidth = 0.012; k.beginPath(); k.arc(x, y, rad - 0.006, w + 0.16, w + 6.28 - 0.16); k.stroke();
      k.strokeStyle = farbe([98, 142, 70], hell); k.lineWidth = 0.006;
      for (let j = 1; j < 9; j++) { const a = w + 0.16 + j * (6.28 - 0.32) / 9; k.beginPath(); k.moveTo(x, y); k.lineTo(x + Math.cos(a) * rad * 0.85, y + Math.sin(a) * rad * 0.85); k.stroke(); }
    }
    const bx = 0.46, by = 0.42;
    for (let ring = 0; ring < 2; ring++) for (let j = 0; j < 9; j++) {
      const a = j * 6.28 / 9 + ring * 0.35, l = ring ? 0.045 : 0.07;
      k.fillStyle = ring ? '#fbfaf2' : '#ecebe0'; k.beginPath(); k.ellipse(bx + Math.cos(a) * l * 0.55, by + Math.sin(a) * l * 0.55, l * 0.6, l * 0.24, a, 0, 7); k.fill();
    }
    k.fillStyle = '#e2b52e'; k.beginPath(); k.arc(bx, by, 0.02, 0, 7); k.fill();
  });

  // In die Textur: Zeilen umdrehen (v nach oben); durchsichtige Bildpunkte bekommen die Grundfarbe ihres Felds,
  // damit die Ränder beim Filtern und Verkleinern nicht dunkel ausfransen.
  const bild = k.getImageData(0, 0, n, n).data, daten = new Uint8Array(n * n * 4), felder = Object.values(UFERFELDER);
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const q = ((n - 1 - y) * n + x) * 4, z = (y * n + x) * 4, a = bild[q + 3];
    const F = felder.find((f) => x >= f.feld[0] * n && x < (f.feld[0] + 0.5) * n && y >= f.feld[1] * n && y < (f.feld[1] + 0.5) * n);
    if (a < 250) { const t = a / 255; for (let i = 0; i < 3; i++) daten[z + i] = Math.round(bild[q + i] * t + F.grund[i] * (1 - t)); }
    else { daten[z] = bild[q]; daten[z + 1] = bild[q + 1]; daten[z + 2] = bild[q + 2]; }
    daten[z + 3] = a;
  }
  const t = new THREE.DataTexture(daten, n, n, THREE.RGBAFormat);
  t.colorSpace = THREE.SRGBColorSpace; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter;
  t.generateMipmaps = true; t.anisotropy = 2; t.needsUpdate = true;
  return t;
}

// n gekreuzte senkrechte Flächen der Breite 1 und Höhe 1 (Fuß am Boden); aBlatt: Nummer der Fläche
export function uferKarten(n = 3) {
  const pos = [], uv = [], nor = [], blatt = [], idx = [];
  for (let i = 0; i < n; i++) {
    const w = (i / n) * Math.PI, c = Math.cos(w), s = Math.sin(w), o = i * 4;
    for (const [x, y] of [[-0.5, 0], [0.5, 0], [0.5, 1], [-0.5, 1]]) { pos.push(x * c, y, x * s); uv.push(x + 0.5, y); nor.push(0, 1, 0); blatt.push(i); }
    idx.push(o, o + 1, o + 2, o, o + 2, o + 3);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('aBlatt', new THREE.Float32BufferAttribute(blatt, 1));
  g.setIndex(idx);
  return g;
}

// Material der Uferpflanzen. Je Instanz aUfer = (u0, v0, 1 = liegt flach auf dem Wasser, Art + Zufall).
// saison: Vector4 (—, dürr 0 … 1, Seerosen 0 … 1, —); natur: gemeinsame Werte (Wind, Zeit, Schnee)
export function erzeugeUferMaterial(C, textur, saison, natur) {
  const m = new THREE.MeshLambertMaterial({ map: textur, alphaTest: C.alphaTest, side: THREE.DoubleSide });
  m.onBeforeCompile = (shader) => {
    shader.uniforms.uUferSaison = saison; shader.uniforms.uUferWind = { value: C.wind };
    for (const k of ['uWind', 'uZeit', 'uSchnee']) shader.uniforms[k] = natur[k];
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', /* glsl */ `#include <common>
        attribute vec4 aUfer; attribute float aBlatt;
        uniform vec4 uUferSaison; uniform vec3 uWind; uniform float uZeit; uniform float uSchnee; uniform float uUferWind;
        varying vec2 vUferUv; varying vec3 vUferWerte; varying float vUferFern;`)
      .replace('#include <begin_vertex>', /* glsl */ `
        vec3 transformed = vec3(position);
        float uferArt = floor(aUfer.w), uferZufall = fract(aUfer.w);
        vec3 uferOrt = (modelMatrix * instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0)).xyz;
        vUferUv = aUfer.xy + (uv * 0.96 + 0.02) * 0.5;
        vUferWerte = vec3(uferArt, uferZufall, uv.y);
        if (aUfer.z > 0.5) {
          // Seerosen: die erste Fläche liegt auf dem Wasser, die übrigen entfallen; sie erscheinen im späten Frühling
          float uferDa = smoothstep(uferZufall * 0.5, uferZufall * 0.5 + 0.5, uUferSaison.z);
          transformed = aBlatt < 0.5 ? vec3(position.x, 0.0, uv.y - 0.5) * uferDa : vec3(0.0);
          vUferWerte.z = 1.0;
        } else {
          // Schnee und Winter drücken die Halme etwas nieder; Wind wiegt sie, an der Spitze am stärksten
          transformed.y *= 1.0 - 0.14 * uSchnee;
          vec3 uferQuer = instanceMatrix[0].xyz;
          vec3 uferZug = vec3(uWind.x, 0.0, uWind.z) * mat3(instanceMatrix) / max(dot(uferQuer, uferQuer), 1e-8);   // (Mega-Auftrag 8.4: nie durch 0 teilen)
          float uferWelle = sin(uZeit * 1.9 + uferOrt.x * 0.45 + uferOrt.z * 0.35) + 0.4 * sin(uZeit * 4.3 + uferOrt.x * 1.1 + uferZufall * 6.0);
          transformed.xz += uferZug.xz * ((0.05 + uWind.y) * uUferWind * (0.45 + 0.55 * uferWelle) * uv.y * uv.y);
        }
        vUferFern = distance(cameraPosition, uferOrt);`);
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', /* glsl */ `#include <common>
        uniform vec4 uUferSaison; uniform float uSchnee;
        varying vec2 vUferUv; varying vec3 vUferWerte; varying float vUferFern;`)
      .replace('#include <map_fragment>', /* glsl */ `
        vec4 uferBild = texture2D(map, vUferUv);
        // (in der Ferne verlieren die dünnen Halme beim Verkleinern Deckung: ausgleichen, damit der Bestand dicht bleibt)
        uferBild.a *= 1.0 + 1.6 * smoothstep(10.0, 70.0, vUferFern);
        diffuseColor *= uferBild;`)
      .replace('#include <color_fragment>', /* glsl */ `#include <color_fragment>
        // Jahreszeit: Schilf und Rohrkolben werden im Herbst strohgelb und bleiben so über den Winter stehen
        float uferGruen = clamp((diffuseColor.g - max(diffuseColor.r, diffuseColor.b)) * 9.0, 0.0, 1.0);
        float uferHell = dot(diffuseColor.rgb, vec3(0.3, 0.55, 0.15));
        float uferDuerr = clamp(uUferSaison.y * (vUferWerte.x < 1.5 ? 1.3 : 0.6) - vUferWerte.y * 0.3, 0.0, 1.0);
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.9, 0.74, 0.42) * (0.2 + uferHell * 2.1), uferGruen * uferDuerr);
        // der Fuß steht im Schatten des Bestands
        diffuseColor.rgb *= 0.55 + 0.45 * smoothstep(0.0, 0.4, vUferWerte.z);
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.92, 0.94, 0.97), uSchnee * 0.3 * vUferWerte.z * step(vUferWerte.x, 2.5));`)
      .replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\nnormal = normalize(vNormal);');
  };
  m.customProgramCacheKey = () => 'uferpflanzen';
  return m;
}

// Libelle (Körper nach +z, Länge etwa 7 cm; uv.x = 1 an den Flügelspitzen: Sie schwirren im Shader)
export function erzeugeLibellenNetz(anzahl, natur) {
  const pos = [], farbe = [], uv = [], idx = [];
  const quader = (x0, x1, y0, y1, z0, z1, f) => {
    const o = pos.length / 3;
    for (const z of [z0, z1]) for (const y of [y0, y1]) for (const x of [x0, x1]) { pos.push(x, y, z); farbe.push(...f); uv.push(0, 0); }
    for (const [a, b, c, d] of [[0, 1, 3, 2], [4, 6, 7, 5], [0, 4, 5, 1], [2, 3, 7, 6], [0, 2, 6, 4], [1, 5, 7, 3]]) idx.push(o + a, o + b, o + c, o + a, o + c, o + d);
  };
  const fluegel = (z, seite, f) => {
    const o = pos.length / 3;
    for (const [x, dz, t] of [[0.004, 0, 0], [0.004, 0.011, 0], [0.046, 0.014, 1], [0.046, -0.002, 1]]) { pos.push(seite * x, 0.006, z + dz); farbe.push(...f); uv.push(t, 0); }
    idx.push(o, o + 1, o + 2, o, o + 2, o + 3);
  };
  quader(-0.004, 0.004, -0.003, 0.004, -0.05, 0.004, [0.1, 0.42, 0.62]);     // Hinterleib
  quader(-0.006, 0.006, -0.005, 0.006, 0.004, 0.02, [0.08, 0.34, 0.38]);      // Brust
  quader(-0.0055, 0.0055, -0.004, 0.005, 0.02, 0.028, [0.1, 0.22, 0.2]);      // Kopf
  for (const s of [1, -1]) { fluegel(0.008, s, [0.62, 0.7, 0.76]); fluegel(-0.006, s, [0.56, 0.64, 0.72]); }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(farbe, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx); g.computeVertexNormals();
  const m = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide });
  m.onBeforeCompile = (shader) => {
    shader.uniforms.uZeit = natur.uZeit;
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nuniform float uZeit;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\n transformed.y += uv.x * 0.014 * sin(uZeit * 64.0 + instanceMatrix[3].x * 5.0 + position.z * 90.0);');
  };
  m.customProgramCacheKey = () => 'libelle';
  const netz = new THREE.InstancedMesh(g, m, anzahl);
  netz.frustumCulled = false; netz.count = 0; netz.name = 'libellen';
  return netz;
}
