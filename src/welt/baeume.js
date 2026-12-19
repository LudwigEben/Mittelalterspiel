// Ausgearbeitete Bäume (Etappe E3): je Art eine Geometrie für das Holz (Stamm und Äste mit Rinde) und eine für
// das Laub (Karten mit Blatt-Textur, Alpha-Test), dazu die Materialien. Jahreszeit, Schnee und Wind kommen aus
// den gemeinsamen Werten (umwelt/natur.js) und wirken im Shader: Das Laub färbt sich je Baum zu einem eigenen
// Zeitpunkt, fällt Karte für Karte und gibt dabei das kahle Gezweig frei.
import * as THREE from 'three';
import { zufallsgenerator } from '../kern/rauschen.js';
import { NATUR } from '../umwelt/natur.js';

// Felder der Bilder (u0, v0, Breite, Höhe): Laub 4 × 2 (Etappe M3: dazu eigene Felder für Birke, Linde und Erle,
// gezeichnet mit werkzeuge/wald/laub_eigen.py), Nadeln 2 × 1
export const FELDER = {
  buche: [0, 0.5, 0.25, 0.5], eiche: [0.25, 0.5, 0.25, 0.5], birke: [0.5, 0.5, 0.25, 0.5], linde: [0.75, 0.5, 0.25, 0.5],
  ulme: [0, 0, 0.25, 0.5], zweig: [0.25, 0, 0.25, 0.5], erle: [0.5, 0, 0.25, 0.5],
  fichte: [0, 0, 0.5, 1], kiefer: [0.5, 0, 0.5, 1],
};
// Bildkoordinate des kahlen Gezweigs zu einer Laubkarte (gleiche Lage im Feld „zweig“), für die Shader
const LAUB_SPALTEN = 4, LAUB_ZEILEN = 2;
const KAHL_UV = `vec2(fract(uv.x * ${LAUB_SPALTEN}.0) / ${LAUB_SPALTEN}.0 + ${FELDER.zweig[0].toFixed(3)}, fract(uv.y * ${LAUB_ZEILEN}.0) / ${LAUB_ZEILEN}.0 + ${FELDER.zweig[1].toFixed(3)})`;
const HOCH = new THREE.Vector3(0, 1, 0);
const v = () => new THREE.Vector3();

// Sammelt Ecken und Dreiecke einer Geometrie
function bau(mitKarten) {
  const B = { pos: [], nor: [], uv: [], col: [], idx: [], mitte: [], zufall: [], n: 0 };
  B.ecke = (p, n, u, w, hell, m, z) => {
    B.pos.push(p.x, p.y, p.z); B.nor.push(n.x, n.y, n.z); B.uv.push(u, w);
    B.col.push(hell[0], hell[1], hell[2]);
    if (mitKarten) { B.mitte.push(m.x, m.y, m.z); B.zufall.push(z); }
    return B.n++;
  };
  B.geometrie = () => {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(B.pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(B.nor, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(B.uv, 2));
    g.setAttribute('color', new THREE.Float32BufferAttribute(B.col, 3));
    if (mitKarten) {
      g.setAttribute('aMitte', new THREE.Float32BufferAttribute(B.mitte, 3));
      g.setAttribute('aZufall', new THREE.Float32BufferAttribute(B.zufall, 1));
    }
    g.setIndex(B.idx);
    g.computeBoundingSphere();
    return g;
  };
  return B;
}

// Rohr entlang von Punkten { p, r } mit Rindenstreifen; liefert nichts (schreibt in B)
function rohr(B, punkte, seiten, streifen, ton) {
  const t = v(), a = v(), b = v(), n = v(), p = v();
  let lauf = 0;
  const ringe = [];
  for (let j = 0; j < punkte.length; j++) {
    const vor = punkte[Math.max(0, j - 1)].p, nach = punkte[Math.min(punkte.length - 1, j + 1)].p;
    t.subVectors(nach, vor).normalize();
    a.crossVectors(t, Math.abs(t.z) > 0.9 ? HOCH : new THREE.Vector3(0, 0, 1)).normalize();
    b.crossVectors(t, a).normalize();
    if (j > 0) lauf += punkte[j].p.distanceTo(punkte[j - 1].p);
    const ring = [];
    for (let i = 0; i <= seiten; i++) {
      const w = (i / seiten) * Math.PI * 2;
      n.copy(a).multiplyScalar(Math.cos(w)).addScaledVector(b, Math.sin(w));
      p.copy(punkte[j].p).addScaledVector(n, punkte[j].r);
      ring.push(B.ecke(p, n, (streifen + 0.03 + 0.94 * (i / seiten)) / 4, lauf / 2.4, ton));
    }
    ringe.push(ring);
  }
  for (let j = 0; j < ringe.length - 1; j++) for (let i = 0; i < seiten; i++) {
    const q = ringe[j], r = ringe[j + 1];
    B.idx.push(q[i], r[i], q[i + 1], q[i + 1], r[i], r[i + 1]);
  }
}

// Karte: Mitte c, Achsen a (Breite sa) und b (Höhe sb, Bild unten → oben), Feld des Bildes.
// Die Normalen zeigen von „innen“ (Punkt kern) nach außen: So wirkt die Krone im Licht wie ein Körper.
function karte(B, c, a, b, sa, sb, feld, kern, hell, zufall, spiegeln) {
  const [u0, v0, du, dv] = feld, e = 0.012;
  const p = v(), n = v(), ids = [];
  for (const [x, y] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
    p.copy(c).addScaledVector(a, x * sa / 2).addScaledVector(b, y * sb / 2);
    n.subVectors(p, kern).normalize().lerp(HOCH, 0.4).normalize();
    const u = spiegeln ? -x : x;
    ids.push(B.ecke(p, n, u0 + du * (u > 0 ? 1 - e : e), v0 + dv * (y > 0 ? 1 - e : e), hell, c, zufall));
  }
  B.idx.push(ids[0], ids[1], ids[2], ids[0], ids[2], ids[3]);
}

const grau = (h) => [h, h, h];

// Laubbaum (auch Kiefer): Stamm mit Krümmung, Äste in die Krone, Krone aus Karten auf einem unregelmäßigen Ellipsoid
function baueKrone(A, rnd) {
  const holz = bau(false), laub = bau(true);
  const ton = A.rindeTon;
  const H = A.hoehe, sh = A.stammH, r = A.stammR, k = A.knick;
  const kroneY = sh + (H - sh) * (A.flach ? 0.62 : A.kroneH), ry = ((H - sh) / 2) * (A.flach ? 1 - A.flach : 1) * 1.04;
  const mitte = new THREE.Vector3(0, kroneY, 0);
  // Stamm: Stützpunkte mit seitlichem Versatz
  const stamm = [];
  let dx = 0, dz = 0;
  const hoehen = [[-0.45, 1.55], [0.3, 1.12], [sh * 0.55, 0.96], [sh, 0.82], [sh + (H - sh) * 0.35, 0.56], [sh + (H - sh) * 0.68, 0.3], [H * 0.95, 0.05]];
  hoehen.forEach(([y, f], i) => {
    if (i > 1) { dx += (rnd() - 0.5) * k * (i > 3 ? 1.5 : 0.7); dz += (rnd() - 0.5) * k * (i > 3 ? 1.5 : 0.7); }
    stamm.push({ p: new THREE.Vector3(dx, y, dz), r: r * f });
  });
  rohr(holz, stamm, 6, A.rinde, ton);
  const stammBei = (y) => {
    for (let i = 0; i < stamm.length - 1; i++) if (y <= stamm[i + 1].p.y) {
      const t = (y - stamm[i].p.y) / (stamm[i + 1].p.y - stamm[i].p.y);
      return { p: stamm[i].p.clone().lerp(stamm[i + 1].p, t), r: stamm[i].r + (stamm[i + 1].r - stamm[i].r) * t };
    }
    return stamm[stamm.length - 1];
  };
  // Umriss der Krone in einer Richtung (unregelmäßig gelappt, bei „spitz“ nach oben schmaler)
  const ph1 = rnd() * 6.3, ph2 = rnd() * 6.3;
  const umriss = (d) => {
    const az = Math.atan2(d.z, d.x);
    let f = 1 + A.lappen * (Math.sin(3 * az + ph1) * 0.6 + Math.sin(2 * az + ph2 + d.y * 3) * 0.6);
    if (A.spitz) f *= 1 - A.spitz * Math.max(0, d.y);
    return f;
  };
  const d = v(), ende = v(), a = v(), b = v(), n = v();
  // Äste: vom Stamm schräg nach außen in die Krone
  for (let i = 0; i < A.aeste; i++) {
    const az = i * 2.4 + rnd() * 0.7, el = A.astWinkel + (rnd() - 0.5) * 0.3 + (i / A.aeste) * 0.25;
    const start = stammBei(sh * 0.9 + (i / A.aeste) * (H - sh) * (A.flach ? 0.3 : 0.5));
    d.set(Math.cos(az) * Math.cos(el), Math.sin(el), Math.sin(az) * Math.cos(el));
    // Länge bis kurz vor den Kronenrand
    const weit = Math.min(A.kroneR, ry / Math.max(0.2, Math.abs(d.y))) * 0.74 * umriss(d);
    ende.copy(start.p).addScaledVector(d, weit); ende.y = Math.min(ende.y, kroneY + ry * 0.8);
    const halb = start.p.clone().lerp(ende, 0.5); halb.y += weit * 0.08; halb.x += (rnd() - 0.5) * 0.4; halb.z += (rnd() - 0.5) * 0.4;
    rohr(holz, [{ p: start.p, r: start.r * 0.5 }, { p: halb, r: start.r * 0.3 }, { p: ende.clone(), r: 0.03 }], 4, A.rinde, ton);
  }
  // Krone: Karten nahe dem Rand, wenige im Inneren gegen den Durchblick
  const feld = FELDER[A.feld], c = v();
  for (let i = 0; i < A.karten; i++) {
    const innen = i % 7 === 6;
    // Richtung: gleichmäßig über die Kugel, unten ausgedünnt
    let y;
    do { y = rnd() * 2 - 1; } while (y < -0.35 && rnd() < 0.7);
    const az = rnd() * Math.PI * 2 + i * 2.4, s = Math.sqrt(1 - y * y);
    d.set(Math.cos(az) * s, y, Math.sin(az) * s);
    const f = (innen ? 0.3 + rnd() * 0.25 : 0.68 + 0.3 * Math.sqrt(rnd())) * umriss(d);
    c.set(d.x * A.kroneR * f, kroneY + d.y * ry * f, d.z * A.kroneR * f);
    // Die Karte steht ungefähr quer zur Richtung nach außen, mit zufälliger Neigung
    n.copy(d).add(v().set(rnd() - 0.5, rnd() - 0.5, rnd() - 0.5).multiplyScalar(1.1)).normalize();
    a.crossVectors(n, Math.abs(n.y) > 0.9 ? new THREE.Vector3(1, 0, 0) : HOCH).normalize();
    b.crossVectors(n, a).normalize();
    const roll = A.haengt && rnd() < A.haengt ? (b.y > 0 ? Math.PI : 0) + (rnd() - 0.5) * 0.5 : rnd() * Math.PI * 2;   // hängendes Laub: Zweigansatz oben
    const a2 = a.clone().multiplyScalar(Math.cos(roll)).addScaledVector(b, Math.sin(roll));
    const b2 = v().crossVectors(n, a2).normalize();
    const gr = A.karte * (0.8 + rnd() * 0.45) * (innen ? 0.9 : 1);
    // Helligkeit: innen und unten dunkler (vorgetäuschte Verschattung in der Krone)
    const hell = 0.6 + 0.4 * Math.min(1, 0.62 * f * f + 0.38 * (d.y * 0.5 + 0.5)) + (rnd() - 0.5) * 0.1;
    karte(laub, c, a2, b2, gr, gr, feld, mitte, grau(hell), rnd(), rnd() < 0.5);
  }
  return { holz: holz.geometrie(), laub: laub.geometrie() };
}

// Fichte: gerader Stamm, Astquirle aus hängenden Karten und senkrechten Fahnen, nach oben kürzer
function baueFichte(A, rnd) {
  const holz = bau(false), laub = bau(true);
  const ton = A.rindeTon;
  const H = A.hoehe, r = A.stammR;
  rohr(holz, [[-0.45, 1.5], [0.3, 1.08], [H * 0.45, 0.62], [H * 0.8, 0.28], [H - 0.3, 0.05]].map(([y, f]) => ({ p: new THREE.Vector3(0, y, 0), r: r * f })), 5, A.rinde, ton);
  const feld = FELDER[A.feld], c = v(), l = v(), w = v(), q = v(), kern = v();
  const L = A.quirle;
  for (let k = 0; k < L; k++) {
    const t = k / (L - 1), y = A.kroneAb + (H - 1.9 - A.kroneAb) * t;
    const R = A.kroneR * Math.pow(1 - t, 0.75) + 0.5;
    const n = t < 0.3 ? 7 : t < 0.7 ? 6 : 5, neig = 0.62 - 0.6 * t;            // unten hängen die Äste, oben streben sie auf
    for (let i = 0; i < n; i++) {
      const az = k * 0.9 + (i / n) * Math.PI * 2 + (rnd() - 0.5) * 0.5;
      l.set(Math.cos(az) * Math.cos(neig), -Math.sin(neig), Math.sin(az) * Math.cos(neig));
      const lang = R * (1.0 + rnd() * 0.25), fahne = (i + k) % 2 === 1;
      // hängende Fläche (quer liegt waagrecht) oder senkrechte Fahne (zeigt sich von der Seite)
      w.set(-Math.sin(az), 0, Math.cos(az));
      if (fahne) w.crossVectors(l, w).normalize();
      else w.addScaledVector(HOCH, (rnd() - 0.5) * 0.7).normalize();
      c.set(0, y, 0).addScaledVector(l, lang * 0.5);
      kern.set(0, y - R * 0.4, 0);
      const hell = 0.68 + 0.32 * t + (rnd() - 0.5) * 0.12;
      karte(laub, c, w, l, lang * (fahne ? 0.7 : 0.85), lang, feld, kern, grau(Math.min(1, hell)), rnd(), rnd() < 0.5);
    }
  }
  // Wipfel: zwei gekreuzte Karten
  for (let i = 0; i < 2; i++) {
    w.set(Math.cos(i * 1.57 + 0.4), 0, Math.sin(i * 1.57 + 0.4));
    c.set(0, H - 0.95, 0); q.set(0, 1, 0);
    karte(laub, c, w, q, 1.5, 2.3, feld, kern.set(0, H - 2.4, 0), grau(1), rnd(), i === 1);
  }
  return { holz: holz.geometrie(), laub: laub.geometrie() };
}

export function baueBaum(A, seed) {
  const rnd = zufallsgenerator(seed);
  return A.form === 'fichte' ? baueFichte(A, rnd) : baueKrone(A, rnd);
}

// ---------------------------------------------------------------------------------------------------------
// Materialien. Gemeinsame Werte der Bäume (zusätzlich zu NATUR): frisches Laub im Frühling, Stärken aus der
// Konfiguration.
export const BAUM = {
  uFrisch: { value: 0 },                               // 1 = eben ausgetrieben (hellgrün), 0 = Sommerlaub
  uKnospen: { value: 0 },                              // Mega-Auftrag N1: Knospen am kahlen Gezweig im Frühling (0 … 1)
  uBaumWind: { value: new THREE.Vector2(0.42, 0.16) }, // Ausschlag der Krone, Flattern der Karten
  uBaumSchnee: { value: 0.85 },
  // Überblendung zur Fernstufe (Etappe M4): Kamera x, z; ab z beginnt der Übergang, ab w steht nur noch die Tafel.
  // Ausgearbeiteter Baum und Tafel teilen sich die Bildpunkte nach einem festen Muster (nie beide, nie keiner).
  uWaldBlende: { value: new THREE.Vector4(0, 0, 1e6, 2e6) },
};
// Muster der Überblendung: je Bildpunkt ein fester Wert 0 … 1 (verschränktes Gradientenrauschen)
const DITHER = 'float baumDither() { return fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))); }';

const KOPF_V = /* glsl */ `
uniform vec3 uWind; uniform float uZeit; uniform float uKahl; uniform vec2 uBaumWind; uniform vec4 uWaldBlende;
varying vec3 vBaumWelt; varying float vBaumOben; varying float vBaumHash; varying float vBaumNah;
attribute float aBaumHash;     // Mega-Auftrag N1: Zufallswert des Baums (src/umwelt/laub.js, auf CPU und Grafikkarte gleich)
#ifdef BAUM_KARTE
  attribute vec3 aMitte; attribute float aZufall;
  varying float vZufall; varying float vKahl; varying vec2 vUvKahl;
#endif`;
const KOPF_F = /* glsl */ `
uniform float uSchnee; uniform float uHerbst; uniform float uFrisch; uniform float uBaumSchnee; uniform float uKnospen;
uniform vec3 uLaubTon; uniform vec3 uHerbstA; uniform vec3 uHerbstB; uniform float uHerbstVerzug;
varying vec3 vBaumWelt; varying float vBaumOben; varying float vBaumHash; varying float vBaumNah;
${DITHER}
#ifdef BAUM_KARTE
  varying float vZufall; varying float vKahl; varying vec2 vUvKahl;
#endif
float baumHash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float baumRausch(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(baumHash(i), baumHash(i + vec2(1.0, 0.0)), f.x), mix(baumHash(i + vec2(0.0, 1.0)), baumHash(i + vec2(1.0, 1.0)), f.x), f.y); }`;

// typ: 'holz' | 'laub' (Laubfall, Herbstfarben) | 'nadel' (immergrün)
export function erzeugeBaumMaterial(typ, textur, A = {}, alphaTest = 0.4) {
  const karten = typ !== 'holz';
  const m = new THREE.MeshLambertMaterial(karten
    ? { map: textur, vertexColors: true, alphaTest, side: THREE.DoubleSide }
    : { map: textur, vertexColors: true });
  const eigen = {
    uLaubTon: { value: new THREE.Color().setRGB(...(A.laubTon || [1, 1, 1]), THREE.LinearSRGBColorSpace) },
    uHerbstA: { value: new THREE.Color(A.herbst ? A.herbst[0] : 0xffffff) },
    uHerbstB: { value: new THREE.Color(A.herbst ? A.herbst[1] : 0xffffff) },
    uHerbstVerzug: { value: A.herbstVerzug || 0 },
  };
  m.defines = { ...(karten ? { BAUM_KARTE: 1 } : {}), ...(typ === 'laub' ? { BAUM_LAUBFALL: 1 } : {}) };
  m.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, eigen);
    for (const k of ['uWind', 'uZeit', 'uKahl', 'uSchnee', 'uHerbst']) shader.uniforms[k] = NATUR[k];
    for (const k of Object.keys(BAUM)) shader.uniforms[k] = BAUM[k];
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', `#include <common>\n${KOPF_V}`)
      .replace('#include <begin_vertex>', /* glsl */ `#include <begin_vertex>
        vec3 baumOrt = (modelMatrix * instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0)).xyz;
        vBaumHash = aBaumHash;
        vBaumNah = 1.0 - smoothstep(uWaldBlende.z, uWaldBlende.w, distance(baumOrt.xz, uWaldBlende.xy));
        #ifdef BAUM_KARTE
          vZufall = aZufall;
          vKahl = 0.0; vUvKahl = uv;
          #ifdef BAUM_LAUBFALL
            // Laubfall: je Baum etwas versetzt, Karte für Karte; ein Teil der kahlen Karten bleibt als Gezweig
            float baumFall = clamp(uKahl * 1.35 - vBaumHash * 0.35, 0.0, 1.0);
            vKahl = step(aZufall, baumFall);
            transformed = mix(transformed, aMitte, vKahl * step(0.62, fract(aZufall * 7.31)));
            vUvKahl = ${KAHL_UV};
          #endif
        #endif
        // Wind: Die Krone wiegt sich, mit der Höhe stärker; Holz und Laub bewegen sich gleich
        vec3 baumWind = vec3(uWind.x, 0.0, uWind.z) * mat3(instanceMatrix);
        float baumHoch = clamp((transformed.y - 1.0) / 9.0, 0.0, 1.5);
        float baumWelle = sin(uZeit * 1.6 + baumOrt.x * 0.31 + baumOrt.z * 0.23) + 0.5 * sin(uZeit * 3.7 + baumOrt.x * 0.9);
        transformed.xz += baumWind.xz * (uWind.y * uBaumWind.x * (0.35 + baumWelle) * baumHoch * baumHoch);
        #ifdef BAUM_KARTE
          transformed += (baumWind * uBaumWind.y + vec3(0.0, 0.3 * uBaumWind.y, 0.0)) * (uWind.y * sin(uZeit * (2.2 + aZufall * 1.7) + aZufall * 40.0 + baumOrt.x) * (0.4 + aZufall));
        #endif`)
      .replace('#include <project_vertex>', /* glsl */ `
        if (vBaumNah <= 0.0) transformed = vec3(0.0);     // jenseits des Übergangs steht nur die Tafel
        #include <project_vertex>
        vBaumWelt = (modelMatrix * instanceMatrix * vec4(transformed, 1.0)).xyz;
        vBaumOben = normalize(mat3(modelMatrix) * mat3(instanceMatrix) * objectNormal).y;`);
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>\n${KOPF_F}`)
      .replace('#include <map_fragment>', /* glsl */ `
        if (vBaumNah < 0.999 && baumDither() >= vBaumNah) discard;
        #ifdef BAUM_LAUBFALL
          diffuseColor *= texture2D(map, vKahl > 0.5 ? vUvKahl : vMapUv);
        #else
          diffuseColor *= texture2D(map, vMapUv);
        #endif`)
      .replace('#include <color_fragment>', /* glsl */ `#include <color_fragment>
        #ifdef BAUM_KARTE
          vec3 baumBlatt = diffuseColor.rgb * uLaubTon * mix(vec3(1.0), vec3(1.32, 1.3, 0.6), uFrisch);
          #ifdef BAUM_LAUBFALL
            // Herbst: je Baum zu eigener Zeit, Blätter streuen zwischen zwei Farben der Art
            float baumWann = smoothstep(uHerbstVerzug + vBaumHash * 0.35, uHerbstVerzug + vBaumHash * 0.35 + 0.45, uHerbst);
            float baumHell = dot(diffuseColor.rgb, vec3(0.3, 0.55, 0.15));
            vec3 baumHerbst = mix(uHerbstA, uHerbstB, smoothstep(0.25, 0.75, fract(vZufall * 3.7 + vBaumHash))) * (0.3 + baumHell * 6.0);
            baumBlatt = mix(baumBlatt, baumHerbst, baumWann);
            diffuseColor.rgb = mix(baumBlatt, diffuseColor.rgb * vec3(0.95, 0.85, 0.75), step(0.5, vKahl));
            // (Frühling: Knospen als grüne Punkte am kahlen Gezweig, bevor die Blätter kommen; Mega-Auftrag N1)
            if (vKahl > 0.5 && uKnospen > 0.0) diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.3, 0.42, 0.12), step(0.8, baumHash(floor(vUvKahl * 180.0) + vZufall * 17.0)) * uKnospen * 0.85);
          #else
            diffuseColor.rgb = baumBlatt;
          #endif
        #endif
        // Schnee: zuerst fleckig auf dem, was nach oben zeigt, dann geschlossen
        float baumFleck = baumRausch(vBaumWelt.xz * 0.45) * 0.6 + baumRausch(vBaumWelt.xz * 2.3) * 0.15 + 0.25 * clamp(vBaumOben, 0.0, 1.0);
        float baumKante = 1.0 - uSchnee * 1.3;
        float baumSchnee = smoothstep(baumKante, baumKante + 0.25, baumFleck) * smoothstep(0.15, 0.6, vBaumOben) * step(0.001, uSchnee);
        #if defined(BAUM_KARTE) && !defined(BAUM_LAUBFALL)
          // Nadelbäume: Der Schnee liegt in Flecken auf den Ästen, das Grün schaut durch
          baumSchnee *= 0.35 + 0.65 * smoothstep(0.35, 0.65, baumRausch(vBaumWelt.xz * 1.7 + vBaumWelt.y * 2.3));
        #endif
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.92, 0.94, 0.97), baumSchnee * uBaumSchnee);`)
      .replace('#include <normal_fragment_begin>', /* glsl */ `#include <normal_fragment_begin>
        #ifdef BAUM_KARTE
          normal = normalize(vNormal);   // beide Seiten der Karte gleich beleuchtet (Normalen zeigen aus der Krone)
        #endif`);
  };
  m.customProgramCacheKey = () => `baum-${typ}`;
  m.userData.eigen = eigen;
  return m;
}

// ---------------------------------------------------------------------------------------------------------
// Fernstufe: Bildtafeln. Jede Art wird einmal von der Seite in ein Feld eines Bildes gezeichnet (belaubt und
// kahl); in der Ferne steht je Baum nur eine Tafel aus zwei Dreiecken, die sich der Kamera zuwendet.
const SPALTEN = 4, ZEILEN = 2;

function backMaterial(textur, karten, ton) {
  return new THREE.ShaderMaterial({
    uniforms: { map: { value: textur }, uTon: { value: new THREE.Vector3(...(ton || [1, 1, 1])) }, uKahl: { value: 0 } },
    defines: karten ? { KARTE: 1 } : {},
    vertexColors: true,
    side: THREE.DoubleSide,
    vertexShader: /* glsl */ `
      uniform float uKahl; varying vec2 vUv; varying vec3 vFarbe; varying float vHell;
      #ifdef KARTE
        attribute vec3 aMitte; attribute float aZufall;
      #endif
      void main() {
        vec3 p = position; vUv = uv;
        #ifdef KARTE
          if (uKahl > 0.5) { if (fract(aZufall * 7.31) >= 0.62) p = aMitte; vUv = ${KAHL_UV}; }
        #endif
        // (Etappe M4: etwas schwächer abgedunkelt, vorher 0,7 + 0,3 · Normale: Die Tafeln waren dunkler als die nahen Bäume)
        vHell = 0.76 + 0.24 * normal.y; vFarbe = color;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
      }`,
    fragmentShader: /* glsl */ `
      uniform sampler2D map; uniform vec3 uTon; uniform float uKahl; varying vec2 vUv; varying vec3 vFarbe; varying float vHell;
      void main() {
        vec4 t = texture2D(map, vUv);
        #ifdef KARTE
          if (t.a < 0.4) discard;
          vec3 c = t.rgb * vFarbe * vHell * (uKahl > 0.5 ? vec3(0.95, 0.85, 0.75) : uTon);
        #else
          vec3 c = t.rgb * vFarbe * vHell;
        #endif
        gl_FragColor = vec4(sqrt(clamp(c, 0.0, 1.0)), 1.0);   // Wurzel: feinere Stufen im Dunklen (die Tafel quadriert wieder)
      }`,
  });
}

// arten: Liste { sorte, A, geo }; texturen: { rinde, laub, nadel }; kante: Feldgröße in Bildpunkten.
// Liefert die beiden Bilder (belaubt, kahl) und je Art Maß und Feld der Tafel.
export function backeTafeln(renderer, arten, texturen, kante) {
  const ziel = () => {
    const rt = new THREE.WebGLRenderTarget(kante * SPALTEN, kante * ZEILEN, { depthBuffer: true, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter });
    rt.texture.anisotropy = 2;
    return rt;
  };
  const bilder = { laub: ziel(), kahl: ziel() };
  const szene = new THREE.Scene(), kamera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 200);
  const masse = {};
  const vorher = { ziel: renderer.getRenderTarget(), auto: renderer.autoClear, farbe: renderer.getClearColor(new THREE.Color()), alpha: renderer.getClearAlpha() };
  renderer.autoClear = false;
  for (const [name, rt] of Object.entries(bilder)) {
    rt.scissorTest = false; rt.viewport.set(0, 0, rt.width, rt.height);
    renderer.setRenderTarget(rt);
    renderer.setClearColor(name === 'kahl' ? 0x8a7c70 : 0x7c9450, 0);     // Farbe der leeren Fläche: kein dunkler Saum beim Verkleinern
    renderer.clear();
  }
  arten.forEach(({ sorte, A, geo }, i) => {
    // Maß der Tafel: Quadrat um den ganzen Baum, Stammfuß unten in der Mitte
    geo.laub.computeBoundingBox(); geo.holz.computeBoundingBox();
    const b = geo.laub.boundingBox.clone().union(geo.holz.boundingBox);
    const y0 = -0.3, S = Math.max(b.max.y - y0, 2 * Math.max(-b.min.x, b.max.x, -b.min.z, b.max.z)) * 1.03;
    const spalte = i % SPALTEN, zeile = Math.floor(i / SPALTEN);
    masse[sorte] = { S, y0, u0: spalte / SPALTEN, v0: zeile / ZEILEN, du: 1 / SPALTEN, dv: 1 / ZEILEN, index: i };
    const holz = new THREE.Mesh(geo.holz, backMaterial(texturen.rinde, false));
    const laub = new THREE.Mesh(geo.laub, backMaterial(A.nadel ? texturen.nadel : texturen.laub, true, A.laubTon));
    szene.add(holz, laub);
    kamera.left = -S / 2; kamera.right = S / 2; kamera.bottom = y0; kamera.top = y0 + S;
    kamera.position.set(0, 0, 60); kamera.lookAt(0, 0, 0); kamera.updateProjectionMatrix();
    for (const [name, rt] of Object.entries(bilder)) {
      laub.material.uniforms.uKahl.value = name === 'kahl' && !A.nadel ? 1 : 0;
      rt.viewport.set(spalte * kante, zeile * kante, kante, kante); rt.scissor.copy(rt.viewport); rt.scissorTest = true;
      renderer.setRenderTarget(rt);
      renderer.render(szene, kamera);
    }
    szene.remove(holz, laub); holz.material.dispose(); laub.material.dispose();
  });
  renderer.setRenderTarget(vorher.ziel); renderer.autoClear = vorher.auto; renderer.setClearColor(vorher.farbe, vorher.alpha);
  return { bilder, masse, kante, gibFrei() { bilder.laub.dispose(); bilder.kahl.dispose(); } };
}

// Geometrie einer Tafel: Quadrat der Breite 1 auf dem Boden (x −0,5 … 0,5, y 0 … 1); je Kachel eine Kopie
// mit den Angaben je Baum (aTafel: Feld u0, v0, Nummer der Art, Zufall; aTafelHash: Zufallswert des Baums, Mega-Auftrag N1)
export function tafelGeometrie(angaben, hashes = null) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute([-0.5, 0, 0, 0.5, 0, 0, 0.5, 1, 0, -0.5, 1, 0], 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute([0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0], 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 1, 0, 1, 1, 0, 1], 2));
  g.setIndex([0, 1, 2, 0, 2, 3]);
  g.setAttribute('aTafel', new THREE.InstancedBufferAttribute(angaben, 4));
  g.setAttribute('aTafelHash', new THREE.InstancedBufferAttribute(hashes || new Float32Array(angaben.length / 4), 1));
  return g;
}

// Material der Tafeln. nah: Uniform (x, z, Radius) des Bereichs, in dem die ausgearbeiteten Bäume stehen.
export function erzeugeTafelMaterial(tafeln, arten, nah, alphaTest = 0.3) {
  const m = new THREE.MeshLambertMaterial({ map: tafeln.bilder.laub.texture, alphaTest, side: THREE.DoubleSide });
  const n = arten.length;
  const eigen = {
    uTafelKahl: { value: tafeln.bilder.kahl.texture },
    uTafelFeld: { value: new THREE.Vector2(1 / SPALTEN, 1 / ZEILEN) },
    uTafelHerbstA: { value: arten.map(({ A }) => new THREE.Color(A.herbst ? A.herbst[0] : 0xffffff)) },
    uTafelHerbstB: { value: arten.map(({ A }) => new THREE.Color(A.herbst ? A.herbst[1] : 0xffffff)) },
    uTafelVerzug: { value: arten.map(({ A }) => (A.nadel ? 9 : A.herbstVerzug || 0)) },
    // (Mega-Auftrag 8.2: Angleichung an die nahen Bäume, CONFIG.wald.tafelTon)
    uTafelTon: { value: arten.map(() => new THREE.Vector3(1, 1, 1)) },
    uWaldBlende: nah,
  };
  m.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, eigen);
    for (const k of ['uWind', 'uZeit', 'uKahl', 'uSchnee', 'uHerbst']) shader.uniforms[k] = NATUR[k];
    for (const k of Object.keys(BAUM)) shader.uniforms[k] = BAUM[k];
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', /* glsl */ `#include <common>
        attribute vec4 aTafel; attribute float aTafelHash;
        uniform vec3 uWind; uniform float uZeit; uniform float uKahl; uniform vec2 uBaumWind; uniform vec4 uWaldBlende; uniform vec2 uTafelFeld;
        varying float vTafelFern;
        uniform vec3 uTafelHerbstA[${n}]; uniform vec3 uTafelHerbstB[${n}]; uniform float uTafelVerzug[${n}]; uniform vec3 uTafelTon[${n}]; varying vec3 vTafelTon;
        varying vec2 vTafelUv; varying vec2 vTafelLage; varying float vBaumHash; varying float vKahl; varying float vVerzug; varying vec3 vHerbstA; varying vec3 vHerbstB; varying vec3 vBaumWelt;`)
      .replace('#include <beginnormal_vertex>', /* glsl */ `
        // Die Tafel dreht sich um die Hochachse zur Kamera; die Normalen wölben sie wie einen Körper
        vec3 tafelOrt = (modelMatrix * instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0)).xyz;
        vec2 tafelZu = normalize(cameraPosition.xz - tafelOrt.xz + vec2(0.0001, 0.0));
        vec3 tafelRechts = vec3(tafelZu.y, 0.0, -tafelZu.x);
        // (Mega-Auftrag 8.2: überwiegend nach oben, kaum zur Kamera: Die Krone der nahen Bäume ist von allen Seiten gleich
        // beleuchtet (Karten mit Normalen aus der Krone); vorher hing die Helligkeit der Tafel davon ab, ob man mit oder
        // gegen die Sonne blickte, und im Gegenlicht waren Nadelbäume als Tafel bis dreimal dunkler als nah)
        vec3 objectNormal = normalize(tafelRechts * position.x * 0.9 + vec3(0.0, 1.0 + (position.y - 0.3) * 0.6, 0.0) + vec3(tafelZu.x, 0.0, tafelZu.y) * 0.15);`)
      .replace('#include <begin_vertex>', /* glsl */ `
        vec3 transformed = vec3(tafelRechts.x * position.x, position.y, tafelRechts.z * position.x);
        int tafelArt = int(aTafel.z + 0.5);
        vBaumHash = aTafelHash;
        vKahl = uTafelVerzug[tafelArt] > 5.0 ? 0.0 : step(0.5, clamp(uKahl * 1.35 - vBaumHash * 0.35, 0.0, 1.0));
        vVerzug = uTafelVerzug[tafelArt]; vHerbstA = uTafelHerbstA[tafelArt]; vHerbstB = uTafelHerbstB[tafelArt]; vTafelTon = uTafelTon[tafelArt];
        float tafelU = aTafel.w > 0.5 ? 1.0 - uv.x : uv.x;      // jede zweite Tafel gespiegelt
        vTafelLage = vec2(tafelU, uv.y);
        vTafelUv = aTafel.xy + (vec2(tafelU, uv.y) * 0.98 + 0.01) * uTafelFeld;
        // Wind wie bei den nahen Bäumen (Ausschlag in Metern, hier vor dem Maßstab der Instanz)
        float tafelMass = length(instanceMatrix[0].xyz);
        float baumHoch = clamp((position.y * tafelMass - 1.0) / 9.0, 0.0, 1.5);
        float baumWelle = sin(uZeit * 1.6 + tafelOrt.x * 0.31 + tafelOrt.z * 0.23) + 0.5 * sin(uZeit * 3.7 + tafelOrt.x * 0.9);
        transformed.xz += uWind.xz * (uWind.y * uBaumWind.x * (0.35 + baumWelle) * baumHoch * baumHoch / max(tafelMass, 1e-4));   // (Mega-Auftrag 8.4: nie durch 0 teilen)
        // im Nahbereich stehen die ausgearbeiteten Bäume
        // (Etappe M4: im Übergang teilen sich Tafel und ausgearbeiteter Baum die Bildpunkte; vorher hartes Umschalten)
        vTafelFern = smoothstep(uWaldBlende.z, uWaldBlende.w, distance(tafelOrt.xz, uWaldBlende.xy));
        if (vTafelFern <= 0.0) transformed = vec3(0.0);`)
      .replace('#include <project_vertex>', /* glsl */ `#include <project_vertex>
        vBaumWelt = (modelMatrix * instanceMatrix * vec4(transformed, 1.0)).xyz;`);
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', /* glsl */ `#include <common>
        uniform sampler2D uTafelKahl; uniform float uSchnee; uniform float uHerbst; uniform float uFrisch; uniform float uBaumSchnee; varying vec3 vTafelTon;
        varying vec2 vTafelUv; varying vec2 vTafelLage; varying float vBaumHash; varying float vKahl; varying float vVerzug; varying vec3 vHerbstA; varying vec3 vHerbstB; varying vec3 vBaumWelt;
        varying float vTafelFern;
        ${DITHER}
        float baumHash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
        float baumRausch(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
          return mix(mix(baumHash(i), baumHash(i + vec2(1.0, 0.0)), f.x), mix(baumHash(i + vec2(0.0, 1.0)), baumHash(i + vec2(1.0, 1.0)), f.x), f.y); }`)
      .replace('#include <map_fragment>', /* glsl */ `
        if (vTafelFern < 0.999 && baumDither() < 1.0 - vTafelFern) discard;
        vec4 tafelBild = vKahl > 0.5 ? texture2D(uTafelKahl, vTafelUv) : texture2D(map, vTafelUv);
        tafelBild.rgb *= tafelBild.rgb * vTafelTon;
        diffuseColor *= tafelBild;`)
      .replace('#include <color_fragment>', /* glsl */ `#include <color_fragment>
        // Laub erkennt sich am Grün: frisch im Frühling, Herbstfarben je Art und Baum
        float tafelGruen = clamp((diffuseColor.g - max(diffuseColor.r, diffuseColor.b)) * 14.0, 0.0, 1.0) * (1.0 - vKahl);
        vec3 baumBlatt = diffuseColor.rgb * mix(vec3(1.0), vec3(1.32, 1.3, 0.6), uFrisch);
        float baumWann = smoothstep(vVerzug + vBaumHash * 0.35, vVerzug + vBaumHash * 0.35 + 0.45, uHerbst);
        float baumHell = dot(diffuseColor.rgb, vec3(0.3, 0.55, 0.15));
        vec3 baumHerbst = mix(vHerbstA, vHerbstB, smoothstep(0.3, 0.7, baumRausch(vTafelLage * 9.0 + vBaumHash * 7.0))) * (0.3 + baumHell * 6.0);
        diffuseColor.rgb = mix(diffuseColor.rgb, mix(baumBlatt, baumHerbst, baumWann), tafelGruen);
        // Schnee: oben auf der Krone, fleckig
        float baumFleck = baumRausch(vBaumWelt.xz * 0.45) * 0.45 + baumRausch(vTafelLage * vec2(7.0, 11.0) + vBaumHash * 5.0) * 0.4 + 0.15 * vTafelLage.y;
        float baumKante = 1.0 - uSchnee * 1.3;
        float baumSchnee = smoothstep(baumKante, baumKante + 0.25, baumFleck) * smoothstep(0.12, 0.5, vTafelLage.y) * step(0.001, uSchnee);
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.92, 0.94, 0.97), baumSchnee * uBaumSchnee * (0.75 - 0.3 * vKahl));`)
      .replace('#include <normal_fragment_begin>', /* glsl */ `#include <normal_fragment_begin>
        normal = normalize(vNormal);`);
  };
  m.customProgramCacheKey = () => `baum-tafel-${n}`;
  m.userData.eigen = eigen;
  return m;
}
