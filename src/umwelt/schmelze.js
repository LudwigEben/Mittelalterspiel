// Schneeschmelze um Feuer (Etappe M5): Kreise, in denen die Schneedecke weggetaut ist. Je Kreis Mitte (x, z), Halbmesser
// und Stärke (0 … 1, für das allmähliche Zurückweichen und Wiederkehren). Die Schneeshader von Boden, Wegen, Gras und
// Kraut lesen dieselben Werte (schmelzeBei); auf dem Untergrund für Gang und Spuren gilt dort kein Schnee.
import * as THREE from 'three';
import { hyp } from '../kern/mathe.js';

export const SCHMELZE_MAX = 6;
export const SCHMELZE = { uSchmelze: { value: Array.from({ length: SCHMELZE_MAX }, () => new THREE.Vector4(0, 0, 0, 0)) } };

// GLSL: 0 (Schnee wie sonst) … 1 (weggetaut); der Rand läuft über das äußere Viertel aus
// (der Rand ist unregelmäßig: Rauschen verschiebt ihn um bis zu ein Fünftel des Halbmessers)
export const SCHMELZE_GLSL = /* glsl */ `
uniform vec4 uSchmelze[${SCHMELZE_MAX}];
float schmelzeHash(vec2 p) { p = fract(p * vec2(213.37, 117.71)); p += dot(p, p + 31.7); return fract(p.x * p.y); }
float schmelzeRausch(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(schmelzeHash(i), schmelzeHash(i + vec2(1.0, 0.0)), f.x), mix(schmelzeHash(i + vec2(0.0, 1.0)), schmelzeHash(i + vec2(1.0, 1.0)), f.x), f.y); }
float schmelzeBei(vec2 p) {
  float s = 0.0;
  for (int i = 0; i < ${SCHMELZE_MAX}; i++) {
    vec4 k = uSchmelze[i];
    if (k.z > 0.01) {
      float d = distance(p, k.xy) + (schmelzeRausch(p * 0.45) * 0.7 + schmelzeRausch(p * 1.9) * 0.3 - 0.5) * k.z * 0.4;
      s = max(s, (1.0 - smoothstep(k.z * 0.72, k.z, d)) * k.w);
    }
  }
  return s;
}`;

// dasselbe für die Abfragen im Spiel
export function schmelzeBei(x, z) {
  let s = 0;
  for (const k of SCHMELZE.uSchmelze.value) {
    if (k.z <= 0.01) continue;
    const d = hyp(x - k.x, z - k.y), a = k.z * 0.72;
    const t = Math.max(0, Math.min(1, (d - a) / (k.z - a)));
    s = Math.max(s, (1 - t * t * (3 - 2 * t)) * k.w);
  }
  return s;
}
