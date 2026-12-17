// Oberflächen des Dorfs (Etappe E5): Alle Bauteile behalten ihre Flächenfarbe (Stufe „einfach“) und erhalten
// zusätzlich Texturkoordinaten samt Lage in einer Feldtextur (sampler2DArray): Lehmputz, Bohlen, Bruchstein,
// Stroh, Schindeln und anderes liegen als Lagen in einer einzigen Textur, das Dorf bleibt ein Netz mit einem
// Material. Wetter über die gemeinsamen Werte aus umwelt/natur.js: Schnee auf Dächern und anderen Flächen unter
// freiem Himmel, dunkle nasse Wände und Dächer.
// Attribut dorfUv je Ecke: (u, v, Lage oder −1 = ohne Textur, Höhe über dem Boden des Bauwerks; +100 = geschützt
// vor Wetter, etwa im Haus oder unter einem Dach).
import * as THREE from 'three';
import { NATUR } from '../umwelt/natur.js';
import { FLAECHEN, FLAECHEN_RASTER } from '../daten/dorfflaechen.js';
import { hyp } from '../kern/mathe.js';

const LAGEN = Object.keys(FLAECHEN).length;
const farben = {};
for (const [name, f] of Object.entries(FLAECHEN)) farben[name] = new THREE.Color(f.farbe);

// Gemeinsame Werte aller Dorfmaterialien
export const DORFOPTIK = {
  uDorfKarte: { value: null },
  uDorfInv: { value: Object.values(FLAECHEN).sort((a, b) => a.lage - b.lage).map((f) => { const c = new THREE.Color(f.farbe); return new THREE.Vector3(1 / c.r, 1 / c.g, 1 / c.b); }) },
  uDorfWetter: { value: new THREE.Vector4(0.3, 0.4, 0.3, 0.6) },   // Nässe Wand, Nässe Dach, Schnee ab, Schnee voll
  uDorfSockel: { value: new THREE.Vector2(0.3, 0.8) },             // Abdunklung am Wandfuß, Höhe
};

// Farbe einer Fläche: Name einer Lage (mit Tönung) oder Farbwert
const hilf = new THREE.Color();
export function flaechenfarbe(farbe, ton = 1, toenung = null) {
  if (typeof farbe === 'string') { hilf.copy(farben[farbe]); if (toenung !== null) hilf.multiply(new THREE.Color(toenung)); } else hilf.set(farbe);
  return hilf.multiplyScalar(ton);
}

// Geometrie einfärben und mit Texturkoordinaten belegen (in den Koordinaten des Bauwerks, vor dem Versetzen).
// o: { quer (u und v tauschen: Maserung waagrecht), eigen: [su, sv] (eigene uv der Form strecken, für Rundes),
//      voll: [x0, y0, b, h] (ein Feld über die ganze Fläche, für Türblätter), geschuetzt, aus: [nx, nz]
//      (Außenseite einer Wand: alle anderen Seiten gelten als geschützt), toenung, meter, versatz: [u, v],
//      hoch (feste Höhe über dem Boden statt der Lage der Ecke, für lose Teile) }
export function belege(geo, farbe, ton = 1, o = {}) {
  const p = geo.attributes.position, n = geo.attributes.normal, uv = geo.attributes.uv, zahl = p.count;
  const F = typeof farbe === 'string' ? FLAECHEN[farbe] : null, f = flaechenfarbe(farbe, ton, o.toenung ?? null);
  const c = new Float32Array(zahl * 3), a = new Float32Array(zahl * 4), m = F ? (o.meter || F.meter) : 1;
  const vu = o.versatz ? o.versatz[0] : 0, vv = o.versatz ? o.versatz[1] : 0;
  for (let i = 0; i < zahl; i++) {
    c[i * 3] = f.r; c[i * 3 + 1] = f.g; c[i * 3 + 2] = f.b;
    const px = p.getX(i), py = p.getY(i), pz = p.getZ(i), nx = n.getX(i), ny = n.getY(i), nz = n.getZ(i);
    let u = 0, v = 0;
    if (F) {
      if (o.eigen && uv) { u = uv.getX(i) * o.eigen[0]; v = uv.getY(i) * o.eigen[1]; }
      else if (o.voll) { u = (px - o.voll[0]) / o.voll[2]; v = (py - o.voll[1]) / o.voll[3]; }
      else {
        // Projektion entlang der Flächennormale: u waagrecht in der Fläche, v nach oben bzw. den Hang hinauf
        const l = hyp(nx, nz), tx = l < 0.3 ? 1 : nz / l, tz = l < 0.3 ? 0 : -nx / l;
        u = (px * tx + pz * tz) / m + vu;
        v = (px * ny * tz + py * (nz * tx - nx * tz) - pz * ny * tx) / m + vv;
      }
      if (o.quer) { const t = u; u = v; v = t; }
    }
    const frei = !o.geschuetzt && (!o.aus || nx * o.aus[0] + nz * o.aus[1] > 0.5 || ny > 0.5);
    a[i * 4] = u; a[i * 4 + 1] = -v; a[i * 4 + 2] = F ? F.lage : -1; a[i * 4 + 3] = (o.hoch ?? py) + (frei ? 0 : 100);
  }
  geo.setAttribute('color', new THREE.BufferAttribute(c, 3));
  geo.setAttribute('dorfUv', new THREE.BufferAttribute(a, 4));
  if (uv) geo.deleteAttribute('uv');
  return geo;
}

// Netz aus Vierecken (je vier Ecken [x, y, z], Reihenfolge beliebig: Die Fläche ist von beiden Seiten gleich,
// die Normale zeigt nach „aus“)
export function vierecke(liste) {
  const pos = [], nor = [], idx = [];
  const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), k = new THREE.Vector3();
  for (const { ecken, aus } of liste) {
    a.fromArray(ecken[0]); b.fromArray(ecken[1]); c.fromArray(ecken[2]);
    k.copy(b).sub(a).cross(c.sub(a)).normalize();
    const dreh = k.x * aus[0] + k.y * aus[1] + k.z * aus[2] < 0;
    if (dreh) k.negate();
    const i0 = pos.length / 3;
    for (const e of ecken) { pos.push(e[0], e[1], e[2]); nor.push(k.x, k.y, k.z); }
    for (let i = 1; i < ecken.length - 1; i++) idx.push(i0, dreh ? i0 + i + 1 : i0 + i, dreh ? i0 + i : i0 + i + 1);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(pos), 3));
  geo.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(nor), 3));
  geo.setIndex(idx);
  return geo;
}

// Material der Dorfnetze. art: 'aussen' (mit Wetter) oder 'innen'
export function erzeugeDorfMaterial(art) {
  const m = new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true });
  m.defines = {};
  if (art === 'aussen') m.defines.DORF_WETTER = 1;
  m.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, DORFOPTIK, { uSchnee: NATUR.uSchnee, uNass: NATUR.uNass, uTon: NATUR.uTon });
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', /* glsl */ `#include <common>
        attribute vec4 dorfUv;
        varying vec4 vDorf; varying vec3 vDorfWelt; varying float vDorfOben;`)
      .replace('#include <project_vertex>', /* glsl */ `#include <project_vertex>
        vDorf = dorfUv;
        vDorfWelt = (modelMatrix * vec4(transformed, 1.0)).xyz;
        vDorfOben = normalize(mat3(modelMatrix) * objectNormal).y;`);
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', /* glsl */ `#include <common>
        uniform highp sampler2DArray uDorfKarte; uniform vec3 uDorfInv[${LAGEN}];
        uniform vec4 uDorfWetter; uniform vec2 uDorfSockel; uniform float uSchnee; uniform float uNass; uniform vec3 uTon;
        varying vec4 vDorf; varying vec3 vDorfWelt; varying float vDorfOben;
        float dorfHash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
        float dorfRausch(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
          return mix(mix(dorfHash(i), dorfHash(i + vec2(1.0, 0.0)), f.x), mix(dorfHash(i + vec2(0.0, 1.0)), dorfHash(i + vec2(1.0, 1.0)), f.x), f.y); }`)
      .replace('#include <color_fragment>', /* glsl */ `#include <color_fragment>
        float dorfFrei = step(vDorf.w, 50.0);
        float dorfHoch = vDorf.w - 100.0 * (1.0 - dorfFrei);
        float dorfSteil = 1.0 - smoothstep(0.2, 0.5, abs(vDorfOben));
        #ifdef DORF_KARTE
          float dorfLage = floor(vDorf.z + 0.5);
          vec3 dorfBild = texture(uDorfKarte, vec3(vDorf.xy, max(dorfLage, 0.0))).rgb * uDorfInv[int(max(dorfLage, 0.0))];
          diffuseColor.rgb *= mix(vec3(1.0), dorfBild, step(-0.5, dorfLage));
          // Unterseiten (Dachüberstand, Sturz) liegen im Schatten
          diffuseColor.rgb *= 1.0 - 0.5 * smoothstep(0.15, 0.6, -vDorfOben);
          // Wandfuß: Spritzwasser und Schmutz
          diffuseColor.rgb *= 1.0 - uDorfSockel.x * dorfSteil * (1.0 - smoothstep(0.0, uDorfSockel.y, dorfHoch + 0.25 * dorfRausch(vDorfWelt.xz * 2.3)));
        #endif
        #ifdef DORF_WETTER
          // Grünes ohne Textur (Gartenpflanzen) folgt dem Farbton der Jahreszeit wie Wiese und Laub
          float dorfGruen = clamp((diffuseColor.g - max(diffuseColor.r, diffuseColor.b)) * 7.0, 0.0, 1.0) * step(vDorf.z, -0.5);
          diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * uTon, dorfGruen);
          // Nässe: Dächer ganz, Wände unten und in Schlieren
          float dorfDach = smoothstep(0.25, 0.6, vDorfOben);
          float dorfSchliere = 0.55 + 0.9 * dorfRausch(vec2((vDorfWelt.x + vDorfWelt.z) * 3.1, vDorfWelt.y * 0.35));
          float dorfNass = uNass * dorfFrei * mix(uDorfWetter.x * (1.0 - 0.55 * smoothstep(0.3, 2.6, dorfHoch)) * dorfSchliere, uDorfWetter.y, dorfDach);
          diffuseColor.rgb *= 1.0 - min(0.7, dorfNass);
          // Schnee: zuerst fleckig, dann geschlossen; nur auf Flächen unter freiem Himmel
          float dorfFleck = dorfRausch(vDorfWelt.xz * 0.9) * 0.55 + dorfRausch(vDorfWelt.xz * 4.3) * 0.2 + 0.25 * clamp(vDorfOben, 0.0, 1.0);
          float dorfKante = 1.0 - uSchnee * 1.3;
          float dorfSchnee = smoothstep(dorfKante, dorfKante + 0.22, dorfFleck) * smoothstep(uDorfWetter.z, uDorfWetter.w, vDorfOben) * dorfFrei * step(0.001, uSchnee);
          diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.92, 0.94, 0.97), dorfSchnee);
        #endif`);
  };
  m.customProgramCacheKey = () => `dorf-${art}`;
  return m;
}

// Feldtextur aus dem Rasterbild: je Feld eine Lage (kante: Kantenlänge je Lage; kleiner als im Bild = verkleinert)
export function erzeugeFeldtextur(bild, kante, anisotropie = 1) {
  const R = FLAECHEN_RASTER, c = document.createElement('canvas');
  c.width = c.height = kante;
  const k = c.getContext('2d', { willReadFrequently: true }), daten = new Uint8Array(kante * kante * 4 * LAGEN);
  const fb = bild.naturalWidth / R.spalten, fh = bild.naturalHeight / R.zeilen;
  for (let i = 0; i < LAGEN; i++) {
    k.drawImage(bild, (i % R.spalten) * fb, Math.floor(i / R.spalten) * fh, fb, fh, 0, 0, kante, kante);
    daten.set(k.getImageData(0, 0, kante, kante).data, i * kante * kante * 4);
  }
  const t = new THREE.DataArrayTexture(daten, kante, kante, LAGEN);
  t.format = THREE.RGBAFormat; t.type = THREE.UnsignedByteType; t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true;
  t.anisotropy = anisotropie;
  t.needsUpdate = true;
  return t;
}
