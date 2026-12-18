// Jahreszeit und Wetter auf Boden, Bäumen und Gras: Farbton der Pflanzen, Herbstlaub, kahle Laubbäume
// im Winter, Schneedecke, dunkler nasser Boden und das Wiegen im Wind. Die Werte stehen in gemeinsamen
// Uniformen; die Materialien werden dafür um wenige Shaderzeilen ergänzt (kein eigener Shader).
import * as THREE from 'three';
import { SCHMELZE, SCHMELZE_GLSL } from './schmelze.js';

export const NATUR = {
  uTon: { value: new THREE.Color(1, 1, 1) },      // Farbton der Pflanzen (Wiese, Waldboden, Nadelbäume)
  uSchnee: { value: 0 },                           // Schneedecke 0 … 1
  uNass: { value: 0 },                             // Bodennässe 0 … 1
  uHerbst: { value: 0 },                           // Herbstfärbung des Laubs 0 … 1
  uKahl: { value: 0 },                             // 1 = Laubbäume ohne Laub
  uWind: { value: new THREE.Vector3(0.7, 0.2, 0.7) }, // Richtung (x, z) und Stärke (y)
  uZeit: { value: 0 },
  uBoe: { value: 0 },                              // Böen im Gras 0 … 1 (Etappe E12)
};

const KOPF_V = /* glsl */ `
uniform vec3 uWind; uniform float uZeit; uniform float uKahl; uniform float uBoe;
varying vec3 vNaturWelt; varying float vNaturOben; varying vec2 vNaturUrsprung; varying float vNaturBoe;`;
const KOPF_F = /* glsl */ `
uniform vec3 uTon; uniform float uSchnee; uniform float uNass; uniform float uHerbst; uniform float uKahl;
varying vec3 vNaturWelt; varying float vNaturOben; varying vec2 vNaturUrsprung; varying float vNaturBoe;
float naturHash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float naturRausch(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(naturHash(i), naturHash(i + vec2(1.0, 0.0)), f.x), mix(naturHash(i + vec2(0.0, 1.0)), naturHash(i + vec2(1.0, 1.0)), f.x), f.y); }
${SCHMELZE_GLSL}`;

// art: 'boden' (Gelände, Wege), 'laub' (Laubbaum), 'nadel' (Nadelbaum), 'gras'
export function mitNatur(material, art = 'boden') {
  const vorher = material.onBeforeCompile;
  material.onBeforeCompile = (shader, renderer) => {
    if (vorher) vorher(shader, renderer);
    for (const k of Object.keys(NATUR)) shader.uniforms[k] = NATUR[k];
    shader.uniforms.uSchmelze = SCHMELZE.uSchmelze;
    const baum = art === 'laub' || art === 'nadel', wiegt = baum || art === 'gras';
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', `#include <common>\n${KOPF_V}`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        #ifdef USE_INSTANCING
          vec3 naturUrsprung = (modelMatrix * instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0)).xyz;
        #else
          vec3 naturUrsprung = vec3(0.0);
        #endif
        vNaturUrsprung = naturUrsprung.xz;
        ${art === 'laub' ? `
        // Winter: Die Kronen der Laubbäume fallen bis auf dünnes Geäst zusammen
        float naturKrone = step(color.r * 1.15, color.g);
        transformed = mix(transformed, vec3(transformed.x * 0.34, 4.1 + (transformed.y - 4.1) * 0.62, transformed.z * 0.34), naturKrone * uKahl);` : ''}
        ${wiegt ? `
        // Wind: Wiegen, mit der Höhe stärker
        float naturHoch = ${baum ? 'max(0.0, transformed.y - 1.5) / 6.0' : 'transformed.y * 3.2'};
        float naturWelle = sin(uZeit * ${baum ? '1.6' : '3.4'} + naturUrsprung.x * 0.31 + naturUrsprung.z * 0.23) + 0.5 * sin(uZeit * ${baum ? '3.7' : '7.1'} + naturUrsprung.x * 0.9);
        transformed.xz += uWind.xz * (uWind.y * ${baum ? '0.32' : '0.07'} * (0.35 + naturWelle) * naturHoch * naturHoch);` : ''}
        ${art === 'gras' ? `
        // Böen: breite Wellen, die mit dem Wind über die Wiese laufen, legen die Halme um und lassen sie hell aufscheinen
        float naturQuer = dot(naturUrsprung.xz, vec2(-uWind.z, uWind.x));
        float naturLauf = dot(naturUrsprung.xz, uWind.xz) * 0.3 - uZeit * 1.6 + 1.8 * sin(naturQuer * 0.07 + uZeit * 0.13);
        vNaturBoe = uBoe * smoothstep(0.35, 0.95, sin(naturLauf) * 0.5 + 0.5) * min(1.0, naturHoch);
        transformed.xz += uWind.xz * (vNaturBoe * 0.17 * naturHoch);
        transformed.y -= vNaturBoe * 0.05 * naturHoch;` : 'vNaturBoe = 0.0;'}`)
      .replace('#include <project_vertex>', `#include <project_vertex>
        #ifdef USE_INSTANCING
          vNaturWelt = (modelMatrix * instanceMatrix * vec4(transformed, 1.0)).xyz;
          vNaturOben = normalize(mat3(modelMatrix) * mat3(instanceMatrix) * objectNormal).y;
        #else
          vNaturWelt = (modelMatrix * vec4(transformed, 1.0)).xyz;
          vNaturOben = normalize(mat3(modelMatrix) * objectNormal).y;
        #endif`);
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>\n${KOPF_F}`)
      .replace('#include <color_fragment>', `#include <color_fragment>
        float naturGruen = clamp((diffuseColor.g - max(diffuseColor.r, diffuseColor.b)) * 7.0, 0.0, 1.0);
        ${art === 'laub' ? `
        // Herbst: gelbes, oranges und rotbraunes Laub (je Baum verschieden); Winter: graubraunes Geäst
        float naturArt = naturHash(floor(vNaturUrsprung * 3.0));
        vec3 naturLaub = mix(mix(vec3(0.86, 0.66, 0.16), vec3(0.82, 0.42, 0.1), smoothstep(0.2, 0.6, naturArt)), vec3(0.52, 0.24, 0.1), smoothstep(0.7, 0.95, naturArt));
        float naturWann = smoothstep(naturArt * 0.5, naturArt * 0.5 + 0.5, uHerbst);
        diffuseColor.rgb = mix(diffuseColor.rgb, naturLaub * (0.75 + 0.5 * dot(diffuseColor.rgb, vec3(0.5))), naturGruen * naturWann);
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.3, 0.25, 0.2), naturGruen * uKahl * (1.0 - naturWann * 0.0));` : `
        diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * uTon, naturGruen);`}
        ${art === 'boden' ? 'diffuseColor.rgb *= 1.0 - 0.3 * uNass * (1.0 - 0.5 * naturGruen);' : ''}
        ${art === 'gras' ? 'diffuseColor.rgb *= 1.0 + 0.42 * vNaturBoe;' : ''}
        // Schnee: zuerst fleckig auf flachen Stellen, dann geschlossen
        float naturFleck = naturRausch(vNaturWelt.xz * 0.45) * 0.6 + naturRausch(vNaturWelt.xz * 2.3) * 0.15 + 0.25 * clamp(vNaturOben, 0.0, 1.0);
        float naturKante = 1.0 - uSchnee * 1.3;
        float naturSchnee = smoothstep(naturKante, naturKante + 0.25, naturFleck) * smoothstep(${baum ? '0.15, 0.55' : art === 'gras' ? '-1.0, -0.5' : '0.3, 0.7'}, vNaturOben) * step(0.001, uSchnee);
        // (Etappe M5: um ein Feuer ist der Schnee weggetaut; nicht auf den Kronen)
        ${baum ? '' : 'if (uSchnee > 0.001) naturSchnee *= 1.0 - schmelzeBei(vNaturWelt.xz);'}
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.92, 0.94, 0.97), naturSchnee * ${baum ? '0.85' : '1.0'});`);
  };
  material.customProgramCacheKey = () => `natur-${art}`;
  return material;
}
