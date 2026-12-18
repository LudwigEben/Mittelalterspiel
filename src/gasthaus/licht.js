// Licht im Gasthaus (Nebenzweig gasthaus): Innenflächen und Leute im Haus erhalten nur einen Teil von Sonnen- und
// Himmelslicht, weil Licht nur durch Tür und Fenster hereinkommt; Herdfeuer und Talglichter (Punktlichter) wirken
// voll. Umgesetzt als Zusatz zum Shader der Lambert-Materialien (Faktoren als gemeinsame Werte, siehe
// CONFIG.gasthaus.innenLicht). Auf den Stufen mit Schattenkarte hält das Haus die Sonne selbst ab.
import * as THREE from 'three';

// uGhObenY: Höhe (Welt) des Bodens im Obergeschoss; darüber gilt das Himmelslicht mal uGhOben (der Dachraum hat
// mehr Fensterfläche je Raum und kein Feuer: ohne diesen Zuschlag wäre er bei Tag kaum zu erkennen)
export const INNENLICHT = { uGhSonne: { value: 0.1 }, uGhHimmel: { value: 0.2 }, uGhObenY: { value: 1e9 }, uGhOben: { value: 1 } };

const ERSATZ = [
  ['getDirectionalLightInfo( directionalLight, directLight );', 'getDirectionalLightInfo( directionalLight, directLight ); directLight.color *= uGhSonne;'],
  ['vec3 irradiance = getAmbientLightIrradiance( ambientLightColor );', 'float ghHimmel = uGhHimmel * mix(1.0, uGhOben, step(uGhObenY, vGhWelt.y)); vec3 irradiance = getAmbientLightIrradiance( ambientLightColor ) * ghHimmel;'],
  ['irradiance += getHemisphereLightIrradiance( hemisphereLights[ i ], geometryNormal );', 'irradiance += getHemisphereLightIrradiance( hemisphereLights[ i ], geometryNormal ) * ghHimmel;'],
];
let gewarnt = false;
function lichtStueck() {
  let s = THREE.ShaderChunk.lights_fragment_begin;
  for (const [alt, neu] of ERSATZ) {
    if (!s.includes(alt)) { if (!gewarnt) { gewarnt = true; console.warn('Gasthaus: Lichtzusatz passt nicht zu dieser three.js-Fassung.'); } continue; }
    s = s.replace(alt, neu);
  }
  return s;
}

// Hängt den Lichtzusatz an ein Material (ein vorhandenes onBeforeCompile bleibt erhalten); schluessel: eigener
// Programmschlüssel, damit three.js das Programm nicht mit dem unveränderten Material teilt
export function mitInnenlicht(m, schluessel) {
  const vorher = m.onBeforeCompile;
  m.onBeforeCompile = (shader, renderer) => {
    if (vorher) vorher.call(m, shader, renderer);
    Object.assign(shader.uniforms, INNENLICHT);
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vGhWelt;')
      .replace('#include <project_vertex>', '#include <project_vertex>\nvGhWelt = (modelMatrix * vec4(transformed, 1.0)).xyz;');
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform float uGhSonne; uniform float uGhHimmel; uniform float uGhObenY; uniform float uGhOben; varying vec3 vGhWelt;')
      .replace('#include <lights_fragment_begin>', lichtStueck());
  };
  m.customProgramCacheKey = () => schluessel;
  return m;
}
