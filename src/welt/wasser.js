// Wasser (Experiment, Etappe E4): Netz und Material für Teich und Bach ab dem Detailgrad 1.
// Das Netz liegt auf dem Raster des Geländes (gleiche Dreiecke): Die Wassertiefe je Eckpunkt stimmt damit genau
// mit dem gezeichneten Grund überein, und die Uferlinie liegt dort, wo die Tiefe null wird. Das Material ergänzt
// MeshPhongMaterial (Licht, Schatten, Nebel und Tonwertabstimmung bleiben die des Spiels) um Farbe und Durchsicht
// nach Tiefe, zwei gegeneinander laufende Wellenlagen, die Spiegelung des Himmels nach dem Blickwinkel,
// Schaumsaum, Fließen im Bach, Tropfenringe bei Regen und Eis, das vom Ufer her zuwächst.
// Attribut aWasser = (Tiefe in m, Fließtempo als Faktor (0 = Teich), Musterkoordinaten u, v):
// im Teich sind u, v die Weltkoordinaten, im Bach der Abstand von der Mitte und die Laufzeit des Wassers.
import * as THREE from 'three';
import { NATUR } from '../umwelt/natur.js';
import { hyp } from '../kern/mathe.js';

// Gemeinsame Werte des Wassers (setzt die Erweiterung „wasser“ je Bild)
export const WASSER = {
  uWasserZug: { value: new THREE.Vector3() },                 // mitgeführtes Muster: Teich (x, z), Bach (Strecke)
  uWasserWelle: { value: new THREE.Vector4(0, 0.1, 0.2, 0) }, // Zeit der Wellen, Steilheit Teich, Steilheit Bach, Regen
  uWasserEis: { value: new THREE.Vector3(-1, 0, 0) },         // Grenztiefe des Eises (−1 = keins), Schnee darauf, Eisanteil
  uWasserFlach: { value: new THREE.Color() }, uWasserTief: { value: new THREE.Color() }, uWasserBach: { value: new THREE.Color() },
  uWasserUfer: { value: new THREE.Color() },                  // Spiegelbild der Ufer bei flachem Blick
  uWasserEisFarbe: { value: new THREE.Color() }, uWasserEisDuenn: { value: new THREE.Color() },
  uWasserGlanz: { value: 1 },                                 // Obergrenze des Glanzlichts (nachts angehoben)
  // Steine im Bach (Mega-Auftrag 8.1, Erweiterung „flusssteine“): die nächsten acht, je (x, z, Halbmesser an der
  // Wasserlinie, Stärke des Schaums; 0 = keiner) und Strömung (Richtung x, z, Fließtempo als Faktor)
  uWasserStein: { value: Array.from({ length: 8 }, () => new THREE.Vector4()) },
  uWasserSteinStrom: { value: Array.from({ length: 8 }, () => new THREE.Vector4()) },
};

const f = (x) => Number(x).toFixed(4);

// Laufzeit des Wassers entlang eines Bachs (in Metern bei Grundtempo): Über flachem Grund fließt es schneller.
function bachLauf(G, b, C) {
  const schritt = 1, tau = [0], tempo = [];
  let laenge = 0;
  for (let i = 0; i < b.punkte.length - 1; i++) laenge += hyp(b.punkte[i + 1][0] - b.punkte[i][0], b.punkte[i + 1][1] - b.punkte[i][1]);
  const n = Math.ceil(laenge / schritt);
  let seg = 0, start = 0;
  for (let i = 0; i <= n; i++) {
    const s = Math.min(laenge, i * schritt);
    let len = hyp(b.punkte[seg + 1][0] - b.punkte[seg][0], b.punkte[seg + 1][1] - b.punkte[seg][1]);
    while (s > start + len && seg < b.punkte.length - 2) { start += len; seg++; len = hyp(b.punkte[seg + 1][0] - b.punkte[seg][0], b.punkte[seg + 1][1] - b.punkte[seg][1]); }
    const u = Math.min(1, (s - start) / len);
    const g = G.gewaesser(b.punkte[seg][0] + (b.punkte[seg + 1][0] - b.punkte[seg][0]) * u, b.punkte[seg][1] + (b.punkte[seg + 1][1] - b.punkte[seg][1]) * u);
    const v = Math.min(C.stromFurt, Math.max(1, Math.pow(b.tiefe / Math.max(0.05, g ? g.tiefe : b.tiefe), 0.6)));
    tempo.push(v);
    if (i > 0) tau.push(tau[i - 1] + schritt / ((v + tempo[i - 1]) / 2));
  }
  const lies = (feld, s) => { const x = Math.max(0, Math.min(n - 1e-6, s / schritt)), i = Math.floor(x); return feld[i] + (feld[i + 1] - feld[i]) * (x - i); };
  return { tau: (s) => lies(tau, s), tempo: (s) => lies(tempo, s) };
}

// Netze der Gewässer auf dem Raster des Geländes: je Gewässer { art, index, geometrie, tiefeMax }
export function erzeugeWasserGitter(G, W, C) {
  const n = W.zellen, n1 = n + 1, zelle = W.groesse / n, halb = W.groesse / 2;
  const laeufe = W.baeche.map((b) => bachLauf(G, b, C));
  const tief = new Float32Array(n1 * n1);
  for (let iz = 0; iz < n1; iz++) for (let ix = 0; ix < n1; ix++) {
    const x = -halb + ix * zelle, z = -halb + iz * zelle, p = G.wasserpegel(x, z);
    tief[iz * n1 + ix] = p === -Infinity ? -1 : p - G.grundhoehe(x, z);
  }
  const koerper = new Map(), neig = { x: 0, z: 0 };
  const ecke = (k, ix, iz) => {
    const i = iz * n1 + ix;
    let nr = k.karte.get(i);
    if (nr !== undefined) return nr;
    const x = -halb + ix * zelle, z = -halb + iz * zelle, g = G.gewaesser(x, z, 12);
    nr = k.pos.length / 3; k.karte.set(i, nr);
    // (Ecken außerhalb des Gewässers liegen über dem Pegel: Ihre negative Tiefe legt die Uferlinie fest)
    const pegel = g ? g.pegel : G.grundhoehe(x, z) - 0.4, t = pegel - G.grundhoehe(x, z);
    k.pos.push(x, pegel, z);
    // (Etappe M4: Gefälle der Tiefe, damit die Uferlinie zwischen den Eckpunkten rund verläuft)
    if (g && G.tiefeNeigung) { G.tiefeNeigung(x, z, neig); k.neig.push(neig.x, neig.z); } else k.neig.push(0, 0);
    if (k.art === 'bach' && g && g.art === 'bach') { const L = laeufe[g.index]; k.wasser.push(t, L.tempo(g.strecke), g.quer, L.tau(g.strecke)); }
    else k.wasser.push(t, k.art === 'bach' ? 1 : 0, x, z);
    k.tiefeMax = Math.max(k.tiefeMax, t);
    return nr;
  };
  for (let iz = 0; iz < n; iz++) for (let ix = 0; ix < n; ix++) {
    const i = iz * n1 + ix;
    if (tief[i] <= 0 && tief[i + 1] <= 0 && tief[i + n1] <= 0 && tief[i + n1 + 1] <= 0) continue;
    const g = G.gewaesser(-halb + (ix + 0.5) * zelle, -halb + (iz + 0.5) * zelle, 12);
    if (!g) continue;
    const name = `${g.art}${g.index}`;
    if (!koerper.has(name)) koerper.set(name, { art: g.art, index: g.index, pos: [], wasser: [], neig: [], idx: [], karte: new Map(), tiefeMax: 0 });
    const k = koerper.get(name);
    // (dieselbe Teilung wie das Geländenetz: Diagonale von (ix+1, iz) nach (ix, iz+1))
    const a = ecke(k, ix, iz), b = ecke(k, ix, iz + 1), c = ecke(k, ix + 1, iz + 1), d = ecke(k, ix + 1, iz);
    k.idx.push(a, b, d, d, b, c);
  }
  return [...koerper.values()].map((k) => {
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(k.pos, 3));
    geo.setAttribute('aWasser', new THREE.Float32BufferAttribute(k.wasser, 4));
    geo.setAttribute('aWasserNeig', new THREE.Float32BufferAttribute(k.neig, 2));
    geo.setIndex(k.idx);
    geo.computeVertexNormals(); geo.computeBoundingSphere();
    return { art: k.art, index: k.index, geometrie: geo, tiefeMax: k.tiefeMax, dreiecke: k.idx.length / 3 };
  });
}

// Normalen-Textur der Wellen, kachelbar: Überlagerung vieler Sinuswellen mit ganzzahligen Wellenzahlen.
// R, G = Gefälle der Wasserhöhe in u und v (um 0,5), B = Höhe.
export function erzeugeWellenTextur(n = 256) {
  let saat = 4711;
  const rnd = () => { saat = (saat * 1664525 + 1013904223) >>> 0; return saat / 4294967296; };
  const wellen = [];
  for (let i = 0; i < 46; i++) {
    const k = 2 + Math.floor(Math.pow(rnd(), 1.6) * 26), w = rnd() * Math.PI * 2;
    const kx = Math.round(Math.cos(w) * k), ky = Math.round(Math.sin(w) * k), kk = hyp(kx, ky);
    if (kk < 1) continue;
    wellen.push({ kx, ky, a: 1 / Math.pow(kk, 1.25), p: rnd() * Math.PI * 2, spitz: rnd() < 0.5 });
  }
  const hoehe = new Float32Array(n * n), gx = new Float32Array(n * n), gy = new Float32Array(n * n);
  const sinX = wellen.map(() => new Float32Array(n)), cosX = wellen.map(() => new Float32Array(n)), sinY = wellen.map(() => new Float32Array(n)), cosY = wellen.map(() => new Float32Array(n));
  wellen.forEach((w, j) => { for (let i = 0; i < n; i++) { const u = (i / n) * Math.PI * 2; sinX[j][i] = Math.sin(w.kx * u + w.p); cosX[j][i] = Math.cos(w.kx * u + w.p); sinY[j][i] = Math.sin(w.ky * u); cosY[j][i] = Math.cos(w.ky * u); } });
  let gMax = 1e-6, hMin = Infinity, hMax = -Infinity;
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    let h = 0, dx = 0, dy = 0;
    for (let j = 0; j < wellen.length; j++) {
      const w = wellen[j];
      // sin(kx·u + ky·v + p) und sein Kosinus aus den Tabellen
      const s = sinX[j][x] * cosY[j][y] + cosX[j][x] * sinY[j][y], c = cosX[j][x] * cosY[j][y] - sinX[j][x] * sinY[j][y];
      if (w.spitz) { // spitze Kämme: 1 − |sin|
        const v = Math.abs(s), ab = s >= 0 ? -c : c;
        h += w.a * (1 - 2 * v); dx += w.a * 2 * ab * w.kx; dy += w.a * 2 * ab * w.ky;
      } else { h += w.a * s; dx += w.a * c * w.kx; dy += w.a * c * w.ky; }
    }
    const i = y * n + x; hoehe[i] = h; gx[i] = dx; gy[i] = dy;
    gMax = Math.max(gMax, Math.abs(dx), Math.abs(dy)); hMin = Math.min(hMin, h); hMax = Math.max(hMax, h);
  }
  const daten = new Uint8Array(n * n * 4);
  for (let i = 0; i < n * n; i++) {
    daten[i * 4] = Math.round(127.5 + 127.5 * gx[i] / gMax); daten[i * 4 + 1] = Math.round(127.5 + 127.5 * gy[i] / gMax);
    daten[i * 4 + 2] = Math.round(255 * (hoehe[i] - hMin) / (hMax - hMin)); daten[i * 4 + 3] = 255;
  }
  const t = new THREE.DataTexture(daten, n, n, THREE.RGBAFormat);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter;
  t.generateMipmaps = true; t.colorSpace = THREE.NoColorSpace; t.needsUpdate = true;
  return t;
}

const KOPF_V = /* glsl */ `
attribute vec4 aWasser; attribute vec2 aWasserNeig; varying vec4 vWasser; varying vec3 vWasserWelt; varying vec3 vWasserTiefe;`;
const KOPF_F = /* glsl */ `
uniform vec3 uZenit, uHorizont, uSonne, uGlut; uniform float uDaemmerung, uAbendrot, uSchnee;
uniform vec3 uWasserZug, uWasserEis, uWasserFlach, uWasserTief, uWasserBach, uWasserUfer, uWasserEisFarbe, uWasserEisDuenn; uniform vec4 uWasserWelle; uniform float uWasserGlanz;
uniform vec4 uWasserStein[8], uWasserSteinStrom[8];
#if WASSER_STUFE > 1
  uniform sampler2D tWasserWelle;
#endif
varying vec4 vWasser; varying vec3 vWasserWelt; varying vec3 vWasserTiefe;
float wasserHash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float wasserRausch(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(wasserHash(i), wasserHash(i + vec2(1.0, 0.0)), f.x), mix(wasserHash(i + vec2(0.0, 1.0)), wasserHash(i + vec2(1.0, 1.0)), f.x), f.y); }
// Rauschen mit Ableitung (x = Wert, yz = Gefälle)
vec3 wasserRauschD(vec2 p) {
  vec2 i = floor(p), f = fract(p), u = f * f * (3.0 - 2.0 * f), du = 6.0 * f * (1.0 - f);
  float a = wasserHash(i), b = wasserHash(i + vec2(1.0, 0.0)), c = wasserHash(i + vec2(0.0, 1.0)), d = wasserHash(i + vec2(1.0, 1.0));
  return vec3(a + (b - a) * u.x + (c - a) * u.y + (a - b - c + d) * u.x * u.y, du * (vec2(b - a, c - a) + (a - b - c + d) * u.yx));
}
// Regentropfen: je Rasterzelle ein Tropfen, dessen Ring sich ausbreitet und vergeht (liefert das Gefälle)
vec2 wasserTropfen(vec2 p, float zeit, float dichte) {
  vec2 zelle = floor(p), q = fract(p) - 0.5;
  float h = wasserHash(zelle), h2 = wasserHash(zelle + 17.3);
  if (h2 > dichte) return vec2(0.0);
  float t = fract(zeit * (0.7 + 0.6 * h2 / max(dichte, 0.01)) + h * 7.0);
  vec2 d = q - (vec2(h, fract(h * 37.7)) - 0.5) * 0.4;
  float r = length(d), radius = 0.03 + t * 0.26;
  float ring = sin((r - radius) * 46.0) * (1.0 - smoothstep(0.0, 0.07, abs(r - radius))) * (1.0 - t) * (1.0 - t);
  return d / max(r, 1e-3) * ring;
}`;

// Material der Wasserflächen; stufe: 1 = berechnete Wellen, 2 = Wellen aus der Normalen-Textur
export function erzeugeWasserMaterial(C, stufe, himmel, textur) {
  const material = new THREE.MeshPhongMaterial({ color: 0xffffff, transparent: true, depthWrite: false, shininess: C.glanz, specular: 0xffffff });
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, WASSER);
    for (const k of ['uZenit', 'uHorizont', 'uSonne', 'uGlut', 'uDaemmerung', 'uAbendrot']) shader.uniforms[k] = himmel[k];
    shader.uniforms.uSchnee = NATUR.uSchnee;
    if (stufe > 1) shader.uniforms.tWasserWelle = { value: textur };
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', `#include <common>\n${KOPF_V}`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>\n vWasser = aWasser; vWasserWelt = (modelMatrix * vec4(transformed, 1.0)).xyz;
        // (halbes Gefälle: der Mittelwert aus geradliniger Ergänzung und Tangentenebenen ist für gekrümmte Böschungen genau)
        vWasserTiefe = vec3(aWasser.x - 0.5 * dot(aWasserNeig, vWasserWelt.xz), 0.5 * aWasserNeig);`);
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>\n${KOPF_F}`)
      .replace('#include <color_fragment>', /* glsl */ `
        // Tiefe, zwischen den Eckpunkten gekrümmt ergänzt (Etappe M4: die Uferlinie verläuft rund statt eckig)
        float wTiefeG = vWasserTiefe.x + dot(vWasserTiefe.yz, vWasserWelt.xz);
        float wTiefe = max(wTiefeG, 0.0), wStrom = vWasser.y, wBach = step(0.5, wStrom);
        vec3 wBlick = normalize(cameraPosition - vWasserWelt);
        float wR0 = wasserRausch(vWasserWelt.xz * 0.37);
        // Eis: wächst vom Ufer (flaches Wasser) zur Mitte
        float wEis = uWasserEis.x < 0.0 ? 0.0 : 1.0 - smoothstep(-0.14, 0.14, wTiefe + (wR0 - 0.5) * 0.8 - uWasserEis.x);
        // Wellen: zwei Lagen, die gegeneinander laufen; im Bach treiben beide mit der Strömung
        vec2 wSk = mix(vec2(1.0), vec2(1.0, 0.42), wBach);
        vec2 wP = (vWasser.zw - mix(uWasserZug.xy, vec2(0.0, uWasserZug.z), wBach)) * wSk;
        vec2 wQ = (vWasser.zw - mix(uWasserZug.xy * -0.5, vec2(0.0, uWasserZug.z * 0.6), wBach)) * wSk;
        float wZ = uWasserWelle.x, wPix = length(fwidth(vWasser.zw));
        mat2 wDreh = mat2(0.8, -0.6, 0.6, 0.8);
        #if WASSER_STUFE > 1
          vec3 wA = texture2D(tWasserWelle, wP * 0.085 + vec2(wZ * 0.012, wZ * 0.007)).xyz;
          vec3 wB = texture2D(tWasserWelle, wDreh * wQ * 0.21 + vec2(-wZ * 0.019, wZ * 0.013)).xyz;
          vec3 wC = texture2D(tWasserWelle, wP.yx * 0.027 + vec2(wZ * 0.004, -wZ * 0.006)).xyz;
          vec2 wGrad = (wA.xy - 0.5) * 1.5 + ((wB.xy - 0.5) * wDreh) * 1.1 + (wC.yx - 0.5) * 0.7;
          float wMuster = wA.z * 0.6 + wB.z * 0.4;
        #else
          vec3 wA = wasserRauschD(wP * 0.9 + vec2(wZ * 0.23, wZ * 0.11));
          vec3 wB = wasserRauschD(wDreh * wQ * 2.3 + vec2(-wZ * 0.31, wZ * 0.19));
          vec2 wGrad = wA.yz * (0.55 * (1.0 - smoothstep(0.3, 1.1, wPix * 0.9))) + (wB.yz * wDreh) * (0.5 * (1.0 - smoothstep(0.3, 1.1, wPix * 2.3)));
          float wMuster = wA.x * 0.6 + wB.x * 0.4;
        #endif
        wGrad *= wSk * mix(uWasserWelle.y, uWasserWelle.z * wStrom, wBach);
        // Regen: Tropfenringe
        if (uWasserWelle.w > 0.01 && wPix < 0.25) {
          vec2 wTr = wasserTropfen(vWasserWelt.xz * 1.9, wZ * 0.9, uWasserWelle.w * 0.8);
          #if WASSER_STUFE > 1
            wTr += wasserTropfen(vWasserWelt.xz * 3.1 + 7.7, wZ * 1.1 + 0.37, uWasserWelle.w * 0.7);
          #endif
          wGrad += wTr * (${f(C.regenRinge)} * (1.0 - smoothstep(0.1, 0.25, wPix)));
        }
        // Steine im Bach (Mega-Auftrag 8.1): Schaumkranz an der Wasserlinie, vor dem Stein gestaut, stromab ein Kielwasser
        // aus Schaumstreifen, die mit dem Wasser ziehen, dazu kleine stehende Wellen (Maße in Halbmessern des Steins)
        float wStein = 0.0;
        if (wBach > 0.5) {
          for (int k = 0; k < 8; k++) {
            vec4 st = uWasserStein[k];
            if (st.w <= 0.0) continue;
            vec2 d = vWasserWelt.xz - st.xy;
            float r = max(st.z, 0.05), dist = length(d) / r;
            if (dist > 8.0) continue;
            vec2 dir = uWasserSteinStrom[k].xy, quer = vec2(-dir.y, dir.x);
            float lang = dot(d, dir) / r, seit = dot(d, quer) / r, zug = uWasserZug.z * uWasserSteinStrom[k].z / r;
            float stau = 1.0 - smoothstep(-1.2, 0.6, lang);
            float kranz = 1.0 - smoothstep(1.02 + 0.3 * stau, 1.3 + 0.55 * stau, dist);
            float hinten = smoothstep(0.2, 1.0, lang) * exp(-max(lang, 0.0) / ${f(C.steine.kielwasser)});
            float breite = 0.75 + 0.3 * max(lang, 0.0);
            float spur = hinten * (1.0 - smoothstep(breite * 0.5, breite, abs(seit)));
            float streifen = wasserRausch(vec2(seit * 4.5, (lang - zug) * 0.7) + st.xy);
            wStein = max(wStein, max(kranz * (0.55 + 0.45 * streifen), spur * smoothstep(0.55, 0.85, streifen) * 0.75) * st.w);
            wGrad += (dir * cos(lang * 5.5 - uWasserWelle.x * 2.0) * (spur * 0.8 + kranz * 0.5) * 0.35 + quer * sin(seit * 4.0 + lang * 2.0) * spur * 0.12) * st.w;
          }
        }
        wGrad *= 1.0 - wEis;
        vec3 wN = normalize(vec3(-wGrad.x, 1.0, -wGrad.y));
        // Farbe und Durchsicht nach der Tiefe und dem Weg des Blicks durch das Wasser
        float wWeg = wTiefe / max(wBlick.y, 0.3);
        float wDicht = 1.0 - exp(-wWeg * mix(${f(C.dichte)}, ${f(C.bachDichte ?? C.dichte)}, wBach));
        vec3 wFarbe = mix(uWasserFlach, mix(uWasserTief, uWasserBach, wBach), 1.0 - exp(-wTiefe * ${f(C.farbTiefe)}));
        float wRand = smoothstep(${f(C.randAb)}, ${f(C.randAb + C.rand)}, wTiefeG);
        // Schaumsaum am Ufer; im Bach Schaumstreifen, wo er schnell und flach fließt
        float wSaum = (1.0 - smoothstep(${f(C.randAb + C.saum * 0.3)}, ${f(C.randAb + C.saum)}, wTiefeG + (wMuster - 0.5) * ${f(C.saum * 0.9)})) * mix(${f(C.saumTeich)}, ${f(C.saumBach)}, wBach);
        // (der Saum ist lückig und wandert langsam, sonst zeichnet er die Uferlinie als harten Strich nach)
        wSaum *= smoothstep(0.3, 0.62, wasserRausch(vWasserWelt.xz * 2.6 + vec2(wZ * 0.12, -wZ * 0.09)));
        float wSchnell = wBach * smoothstep(1.25, 2.1, wStrom);
        if (wSchnell > 0.01) wSaum = max(wSaum, wSchnell * smoothstep(0.62, 0.84, wasserRausch(vec2(vWasser.z * 3.1, (vWasser.w - uWasserZug.z) * 2.4)) * 0.65 + wMuster * 0.35) * ${f(C.schnellen)});
        wSaum = max(wSaum, wStein * ${f(C.steine.schaum)});
        wSaum *= 1.0 - wEis;
        // Glitzern: Nahe der Kamera zerfällt der Glanz von Sonne und Mond in einzelne Lichtpunkte
        float wFunkel = wasserRausch(wP * 6.0 + vec2(wZ * 0.9, wZ * 0.5)) * wasserRausch(wQ * 9.0 - vec2(wZ * 0.7, wZ * 1.1));
        // (in der Ferne bricht ihn das Wellenmuster: Er liegt auf den Kämmen statt als geschlossene weiße Fläche)
        wFunkel = mix(0.06 + 1.3 * smoothstep(0.18, 0.55, wFunkel), 0.25 + 1.0 * smoothstep(0.4, 0.68, wMuster), smoothstep(0.015, 0.1, wPix));
        diffuseColor = vec4(mix(wFarbe, vec3(0.86, 0.88, 0.86), wSaum), max(wDicht, wSaum) * wRand);
        // Eisdecke: am Rand zur offenen Fläche dünn und dunkel, verschneit weiß
        float wDick = smoothstep(0.0, 0.9, uWasserEis.x - wTiefe);
        vec3 wEisF = mix(uWasserEisDuenn, uWasserEisFarbe, 0.25 + 0.75 * wDick) * (0.9 + 0.2 * wR0);
        wEisF = mix(wEisF, vec3(0.93, 0.95, 0.97), smoothstep(0.55 - 0.5 * uSchnee, 0.85 - 0.5 * uSchnee, wR0 * 0.6 + wasserRausch(vWasserWelt.xz * 1.7) * 0.4) * step(0.02, uSchnee));
        diffuseColor = mix(diffuseColor, vec4(wEisF, (0.55 + 0.4 * wDick) * wRand), wEis);`)
      .replace('#include <specularmap_fragment>', `#include <specularmap_fragment>\n specularStrength = ${f(C.glanzStaerke)} * (1.0 - 0.75 * wEis) * (1.0 - wSaum) * wRand;`)
      .replace('#include <normal_fragment_maps>', 'normal = normalize(mat3(viewMatrix) * wN);')
      .replace('#include <opaque_fragment>', /* glsl */ `
        {
          // Spiegelung des Himmels nach dem Blickwinkel (Fresnel); bei flachem Blick spiegeln sich die dunklen Ufer
          vec3 wR = reflect(-wBlick, wN); wR.y = abs(wR.y);
          float wH = clamp(wR.y, 0.0, 1.0);
          vec3 wHimmel = mix(uHorizont, uZenit, pow(wH, 0.4));
          float wZur = dot(normalize(wR.xz + vec2(1e-5)), normalize(uSonne.xz + vec2(1e-5))) * 0.5 + 0.5;
          // (Abendrot wie im Himmel, aber erst über den Baumwipfeln: Das unterste Band verdecken Ufer und Wald)
          float wHb = 1.0 - min(1.0, wH + 0.1);
          wHimmel = mix(wHimmel, mix(vec3(0.95, 0.42, 0.34), uGlut, pow(wZur, 1.5)), clamp(uDaemmerung * uAbendrot * pow(wHb, 5.0) * (0.25 + 0.75 * wZur * wZur) * 0.62, 0.0, 1.0));
          wHimmel += vec3(0.42, 0.16, 0.34) * (uDaemmerung * uAbendrot * pow(wHb, 2.2) * (0.35 + 0.65 * wZur) * 0.3);
          wHimmel = mix(wHimmel, uWasserUfer, ${f(C.uferSpiegel)} * (1.0 - smoothstep(0.04, 0.2 + 0.3 * wBach, wH + (wMuster - 0.5) * 0.08)));
          float wFres = (0.02 + 0.98 * pow(1.0 - clamp(dot(wN, wBlick), 0.0, 1.0), 5.0)) * ${f(C.spiegel)} * (1.0 - 0.6 * wEis) * (1.0 - wSaum);
          // (der Glanz wird begrenzt und nahe der Kamera in Lichtpunkte zerlegt: sonst steht dort ein weißer Fleck)
          vec3 wGlanz = min(reflectedLight.directSpecular, vec3(uWasserGlanz)) * mix(wFunkel, 1.0, wEis);
          outgoingLight = mix(outgoingLight - reflectedLight.directSpecular, wHimmel, wFres) + wGlanz;
          diffuseColor.a = clamp(mix(diffuseColor.a, wRand, wFres) + dot(wGlanz, vec3(0.3)) * wRand, 0.0, 1.0);
        }
        #include <opaque_fragment>`);
  };
  material.defines = { WASSER_STUFE: stufe };
  material.customProgramCacheKey = () => `wasser-${stufe}`;
  material.userData.wasser = { stufe };
  return material;
}
