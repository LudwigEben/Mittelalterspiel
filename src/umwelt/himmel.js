// Himmel und Licht: Himmelskuppel (Shader) mit Abendrot und ziehenden, von der Sonne beleuchteten Wolken,
// Sonne, Mond mit Phase, dichter Sternenhimmel mit Milchstraße, einigen Sternbildern und Sternschnuppen,
// Sonnen-/Mondlicht mit Schattenwurf, Umgebungslicht, Dunst und Nebel. Das Wetter (Bewölkung, Nebel,
// Regen, Blitz) wird über setzeWetter eingespeist.
import * as THREE from 'three';
import { zufallsgenerator, glattstufe, mische, klemme } from '../kern/rauschen.js';
import { CONFIG } from '../config.js';

// Luftperspektive (Experiment, Etappe E2): Der Dunst setzt früher und sanfter ein als der lineare Nebel und
// schließt erst kurz vor der Sichtweite ganz; so reißt die Ferne nicht hart ab. Gilt für alle Materialien.
// Talnebel (Etappe E12): Nebel, dessen Dichte mit der Höhe abfällt und der deshalb in Senken und über dem Wasser
// liegt. Er steckt in derselben Einhängung (kein Zusatzdurchlauf): je Eckpunkt die Höhe in der Welt, je Bildpunkt
// die entlang des Sehstrahls aufsummierte Dichte. Die Werte stehen in einem gemeinsamen Feld, das alle Materialien
// teilen (Dichte je Meter an der Grundhöhe, Grundhöhe, Kehrwert der Abfallhöhe, Helligkeit); Dichte 0 = aus.
export const TALNEBEL = new Float32Array([0, 0, 0.15, 0.9]);
for (const lib of Object.values(THREE.ShaderLib)) if (lib.uniforms && lib.uniforms.fogColor) lib.uniforms.talnebel = { value: TALNEBEL };
THREE.ShaderChunk.fog_pars_vertex = /* glsl */ `
#ifdef USE_FOG
  varying float vFogDepth;
  varying float vNebelHoehe;
#endif
`;
THREE.ShaderChunk.fog_vertex = /* glsl */ `
#ifdef USE_FOG
  vFogDepth = - mvPosition.z;
  vNebelHoehe = cameraPosition.y + dot( viewMatrix[ 1 ].xyz, mvPosition.xyz );
#endif
`;
THREE.ShaderChunk.fog_pars_fragment = /* glsl */ `
#ifdef USE_FOG
  uniform vec3 fogColor;
  varying float vFogDepth;
  varying float vNebelHoehe;
  uniform vec4 talnebel;
  #ifdef FOG_EXP2
    uniform float fogDensity;
  #else
    uniform float fogNear;
    uniform float fogFar;
  #endif
#endif
`;
THREE.ShaderChunk.fog_fragment = /* glsl */ `
#ifdef USE_FOG
  #ifdef FOG_EXP2
    float fogFactor = 1.0 - exp( - fogDensity * fogDensity * vFogDepth * vFogDepth );
  #else
    float dunstWeg = clamp( ( vFogDepth - fogNear * 0.5 ) / ( fogFar - fogNear * 0.5 ), 0.0, 1.0 );
    float fogFactor = max( 1.0 - exp( - 3.0 * dunstWeg * dunstWeg ), smoothstep( 0.72, 1.0, dunstWeg ) );
  #endif
  if ( talnebel.x > 0.0 ) {
    float talA = max( ( cameraPosition.y - talnebel.y ) * talnebel.z, -1.0 ), talB = max( ( vNebelHoehe - talnebel.y ) * talnebel.z, -1.0 );
    float talD = talB - talA;
    float talDichte = abs( talD ) > 0.02 ? ( exp( - talA ) - exp( - talB ) ) / talD : exp( - talA );
    float talFaktor = 1.0 - exp( - talnebel.x * talDichte * vFogDepth );
    gl_FragColor.rgb = mix( gl_FragColor.rgb, mix( fogColor, vec3( talnebel.w ), 0.5 ), talFaktor * 0.94 );
  }
  gl_FragColor.rgb = mix( gl_FragColor.rgb, fogColor, fogFactor );
#endif
`;

const VERTEX = /* glsl */ `
varying vec3 vRicht;
void main() {
  vRicht = position;
  vec4 p = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  gl_Position = p.xyww;
}`;

const FRAGMENT = /* glsl */ `
precision highp float;
varying vec3 vRicht;
uniform vec3 uZenit, uHorizont, uSonne, uMond, uSonnenfarbe, uWolkeHell, uWolkeDunkel, uGlut;
uniform float uDaemmerung, uTag, uWolken, uAbendrot, uBlitz, uDunst, uNebel;
uniform vec2 uZug, uTal;
uniform vec4 uFein;   // Feinheiten (Etappe E12): Überstrahlen der Sonne, Abendrot auf Wolkenunterseiten, Regenbogen, Mondhof
float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float rausch(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x), f.y);
}
float fbm(vec2 p) {
  float s = 0.0, a = 0.5, n = 0.0;
  for (int i = 0; i < OKTAVEN; i++) { s += a * rausch(p); n += a; p = p * 2.03 + vec2(17.3, 9.1); a *= 0.5; }
  return s / n;
}
void main() {
  vec3 r = normalize(vRicht);
  float h = max(r.y, 0.0);
  vec3 farbe = mix(uHorizont, uZenit, pow(h, 0.5));
  // Abendrot und Morgenrot: breites Band kräftiger Farben am Horizont, zur Sonne hin glühend,
  // darüber ein Übergang von Orange über Rosa nach Violett
  vec2 rs = normalize(r.xz + vec2(1e-5)), ss = normalize(uSonne.xz + vec2(1e-5));
  float zurSonne = dot(rs, ss) * 0.5 + 0.5;
  float band = pow(1.0 - h, 5.0);
  vec3 glut = mix(vec3(0.95, 0.42, 0.34), uGlut, pow(zurSonne, 1.5));
  farbe = mix(farbe, glut, clamp(uDaemmerung * uAbendrot * band * (0.25 + 0.75 * pow(zurSonne, 2.0)) * 0.62, 0.0, 1.0));
  farbe += vec3(0.42, 0.16, 0.34) * uDaemmerung * uAbendrot * pow(1.0 - h, 2.2) * (0.35 + 0.65 * zurSonne) * 0.3;
  farbe += vec3(1.0, 0.45, 0.12) * uDaemmerung * uAbendrot * pow(zurSonne, 6.0) * pow(1.0 - h, 8.0) * 0.75;
  float ueberHorizont = smoothstep(-0.03, 0.0, r.y);
  // Sonne
  float cs = dot(r, uSonne);
  float scheibe = smoothstep(0.99975, 0.9999, cs);
  float hof = pow(max(cs, 0.0), 300.0) * 0.45 + pow(max(cs, 0.0), 24.0) * (0.14 + 0.3 * uDaemmerung);
  // (sanftes Überstrahlen: enger heller Kranz um die Scheibe und ein weiter, schwacher Schein)
  float cs1 = max(cs, 0.0), cs8 = cs1 * cs1 * cs1 * cs1; cs8 *= cs8;
  hof += uFein.x * (pow(cs1, 1800.0) * 0.85 + pow(cs1, 90.0) * 0.2 + cs8 * (0.05 + 0.1 * uDaemmerung));
  vec3 sonnenbild = uSonnenfarbe * (scheibe * 1.5 + hof) * ueberHorizont * step(-0.05, uSonne.y);
  // Mond mit Phase (als beleuchtete Kugel)
  float cm = dot(r, uMond);
  vec3 mondbild = vec3(0.0); float mondDeckung = 0.0;
  if (cm > 0.0) {
    vec3 o = (r - uMond * cm) / 0.022;
    float l2 = dot(o, o);
    if (l2 < 1.0) {
      vec3 n = normalize(o - uMond * sqrt(1.0 - l2));
      float licht = smoothstep(-0.05, 0.2, dot(n, uSonne));
      mondDeckung = (1.0 - smoothstep(0.85, 1.0, l2)) * ueberHorizont;
      // (Mondmeere: dunklere Flecken, fest auf der Scheibe)
      vec3 m1 = normalize(cross(uMond, vec3(0.0, 1.0, 0.0))), m2 = cross(m1, uMond);
      vec2 mk = vec2(dot(o, m1), dot(o, m2));
      float meer = smoothstep(0.42, 0.7, rausch(mk * 2.6 + vec2(3.7, 1.9)) * 0.7 + rausch(mk * 6.1 + vec2(8.2, 4.4)) * 0.3);
      mondbild = vec3(0.93, 0.92, 0.84) * (0.035 + licht) * (1.0 - 0.3 * meer);
    }
  }
  // Mondhof: schwacher Schein um den Mond, nach der Phase
  float mondhof = (pow(max(cm, 0.0), 900.0) * 0.16 + pow(max(cm, 0.0), 60.0) * 0.035) * uFein.w * ueberHorizont;
  // Wolken: Rauschfeld auf einer gedachten Ebene, zur Sonne hin beleuchtet
  if (uWolken > 0.01 && r.y > 0.005) {
    vec2 uv = r.xz / (r.y + 0.14) * 1.25 + uZug;
    float d = fbm(uv);
    float kante = 0.78 - uWolken * 0.62;
    float deckung = smoothstep(kante, kante + 0.2, d);
    #ifdef WOLKENLICHT
    // Licht: Zur Sonne hin dünnere Wolke bedeutet hellen Rand (leuchtende Ränder im Abendlicht)
    vec2 zurS = normalize(uSonne.xz - r.xz * 0.5 + vec2(1e-4)) * 0.22;
    float d2 = fbm(uv + zurS);
    float lichtseite = clamp((d - d2) * 3.2 + 0.5, 0.0, 1.0);
    #else
    float lichtseite = 0.5;
    #endif
    float dicke = smoothstep(kante, kante + 0.45, d);
    vec3 wolke = mix(uWolkeDunkel, uWolkeHell, lichtseite * (1.0 - 0.55 * dicke));
    // Glut der tiefstehenden Sonne von unten und Leuchten um die Sonne
    wolke += uGlut * uDaemmerung * uAbendrot * (0.55 * pow(zurSonne, 2.0) * (1.0 - 0.6 * dicke) + 0.25 * lichtseite);
    // Abendrot auf den Wolkenunterseiten: Die dicken Stellen sieht man von unten, die tiefe Sonne färbt sie rot
    wolke += mix(vec3(0.95, 0.4, 0.46), vec3(1.0, 0.42, 0.16), zurSonne) * uFein.y * dicke * (0.3 + 0.7 * zurSonne) * (0.35 + 0.65 * smoothstep(0.05, 0.5, r.y));
    wolke += uSonnenfarbe * pow(max(cs, 0.0), 10.0) * 0.35 * (1.0 - dicke) * step(-0.05, uSonne.y);
    wolke += vec3(0.75, 0.8, 1.0) * uBlitz * (0.5 + 0.5 * rausch(uv * 0.7));
    deckung *= smoothstep(0.0, 0.16, r.y);
    farbe = mix(farbe + sonnenbild * (1.0 - 0.9 * deckung), wolke, deckung);
    farbe += vec3(0.72, 0.78, 0.92) * mondhof * (1.0 - 0.7 * deckung);
    farbe = mix(farbe, max(farbe, mondbild), mondDeckung * (1.0 - 0.85 * deckung));
  } else {
    farbe += sonnenbild + vec3(0.72, 0.78, 0.92) * mondhof;
    farbe = mix(farbe, max(farbe, mondbild), mondDeckung);
  }
  // Regenbogen: Kreis von 42 Grad um den Punkt gegenüber der Sonne (außen rot, innen violett), darüber
  // schwach der Nebenbogen mit umgekehrter Farbfolge
  if (uFein.z > 0.003) {
    float grad = degrees(acos(clamp(-cs, -1.0, 1.0)));
    float t1 = (grad - 40.3) / 2.3, t2 = 1.0 - (grad - 50.2) / 3.4;
    float b1 = step(0.0, t1) * step(t1, 1.0) * pow(sin(3.14159 * clamp(t1, 0.0, 1.0)), 0.8);
    float b2 = step(0.0, t2) * step(t2, 1.0) * sin(3.14159 * clamp(t2, 0.0, 1.0)) * 0.22;
    float t = b1 > 0.0 ? t1 : t2;
    vec3 spektrum = clamp(vec3(smoothstep(0.42, 0.78, t) + 0.4 * (1.0 - smoothstep(0.0, 0.22, t)), 1.0 - abs(t - 0.52) * 2.5, 1.0 - smoothstep(0.12, 0.5, t)), 0.0, 1.0);
    float innen = smoothstep(42.6, 38.0, grad) * 0.05;   // (im Bogen ist der Himmel etwas heller)
    farbe += (spektrum * (b1 + b2) * 0.4 + innen) * uFein.z * smoothstep(0.0, 0.1, r.y);
  }
  // Dunst und Nebel am Horizont
  farbe = mix(farbe, uHorizont, max(uDunst * pow(1.0 - h, 3.0), uNebel * (0.6 + 0.35 * pow(1.0 - h, 2.0))));
  // Talnebel: Wer im Nebel steht, sieht ihn auch vor dem Horizont
  farbe = mix(farbe, mix(uHorizont, vec3(uTal.y), 0.5), (1.0 - exp(-uTal.x / max(r.y, 0.03))) * 0.94);
  farbe += vec3(0.6, 0.65, 0.8) * uBlitz * 0.25;
  gl_FragColor = vec4(farbe, 1.0);
  // (dieselbe Tonwertabstimmung wie Gelände und Figuren, damit Horizont und Dunst zusammenpassen)
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;

const F = (hex) => new THREE.Color(hex);
const TAG = { zenit: F(0x356fbd), horizont: F(0xa8c7e6), licht: F(0xfff3dd) };
const DAEMMER = { zenit: F(0x2b3170), horizont: F(0xd98a5e) };
const NACHT = { zenit: F(0x04070f), horizont: F(0x0b1422), licht: F(0x8fa5d8) };
const TRUEB = { zenit: F(0x6f7a88), horizont: F(0xa6adb4) };
const ABENDLICHT = F(0xff9a55), GLUT = F(0xff7a2a), GLUT_TIEF = F(0xff4a2e);
const UMGEBUNG_TAG = F(0xc6d8ff), BODEN_NACHT = F(0x2a2c24), BODEN_TAG = F(0x74694a), BODEN_SCHNEE = F(0xc2c6ce);
const BLITZFARBE = F(0xb4bcd4);
const WOLKE_TAG = F(0xf4f6f8), WOLKE_SCHATTEN = F(0x8e9aaa), WOLKE_REGEN = F(0x4a5260), WOLKE_NACHT = F(0x0d1118);

// Einige helle Sterne und Sternbilder (Rektaszension in Stunden, Deklination in Grad): Großer Wagen,
// Polarstern, Kassiopeia, Orion. Die übrigen Sterne sind zufällig verteilt.
const STERNBILDER = [
  [11.06, 61.75], [11.03, 56.38], [11.9, 53.69], [12.26, 57.03], [12.9, 55.96], [13.4, 54.93], [13.79, 49.31],
  [2.53, 89.26],
  [0.15, 59.15], [0.675, 56.54], [0.945, 60.72], [1.43, 60.24], [1.91, 63.67],
  [5.92, 7.41], [5.24, -8.2], [5.42, 6.35], [5.8, -9.67], [5.53, -0.3], [5.6, -1.2], [5.68, -1.94],
];

export function erzeugeHimmel(szene, tageslauf) {
  const H = CONFIG.himmel;
  const uniformen = {
    uZenit: { value: new THREE.Color() }, uHorizont: { value: new THREE.Color() },
    uSonne: { value: new THREE.Vector3(0, 1, 0) }, uMond: { value: new THREE.Vector3(0, -1, 0) },
    uSonnenfarbe: { value: new THREE.Color(1, 0.95, 0.85) },
    uWolkeHell: { value: new THREE.Color() }, uWolkeDunkel: { value: new THREE.Color() }, uGlut: { value: new THREE.Color() },
    uDaemmerung: { value: 0 }, uTag: { value: 1 }, uWolken: { value: 0.1 }, uAbendrot: { value: H.abendrot },
    uBlitz: { value: 0 }, uDunst: { value: 0 }, uNebel: { value: 0 }, uZug: { value: new THREE.Vector2() },
    uTal: { value: new THREE.Vector2(0, 0.9) }, uFein: { value: new THREE.Vector4(0, 0, 0, 0) },
  };
  // Feinheiten (Etappe E12, gesetzt von der Erweiterung „feinheiten“; alles 0 = wie zuvor): talnebel (Dichte je Meter
  // an der Grundhöhe), talHoehe, talAbfall (m), sonnenschein, wolkenrot, regenbogen (je 0 … 1), mondhof (0/1)
  const fein = { talnebel: 0, talHoehe: 0, talAbfall: 7, sonnenschein: 0, wolkenrot: 0, regenbogen: 0, mondhof: 0, blitzNebel: 0 };
  const kuppelMat = new THREE.ShaderMaterial({
    vertexShader: VERTEX, fragmentShader: FRAGMENT, uniforms: uniformen, defines: { OKTAVEN: 3, WOLKENLICHT: 1 },
    side: THREE.BackSide, depthWrite: false, depthTest: false, fog: false,
  });
  const kuppel = new THREE.Mesh(new THREE.SphereGeometry(1, 24, 16), kuppelMat);
  kuppel.frustumCulled = false;
  kuppel.renderOrder = -1000;
  szene.add(kuppel);

  // Sterne: additive Punkte, drehen sich um die Himmelsachse. Ein Teil liegt im Band der Milchstraße.
  const phi = CONFIG.zeit.breitengrad * Math.PI / 180;
  const himmelsachse = new THREE.Vector3(0, Math.sin(phi), -Math.cos(phi));
  const e1 = new THREE.Vector3(1, 0, 0), e2 = new THREE.Vector3().crossVectors(himmelsachse, e1).normalize();
  const MAXSTERNE = Math.max(...Object.values(H.sterne));
  const rnd = zufallsgenerator(4711);
  const sp = new Float32Array(MAXSTERNE * 3), sc = new Float32Array(MAXSTERNE * 3);
  const bandAchse = new THREE.Vector3(0.35, 0.5, 0.79).normalize(), b1 = new THREE.Vector3().crossVectors(bandAchse, e1).normalize(), b2 = new THREE.Vector3().crossVectors(bandAchse, b1);
  const v = new THREE.Vector3();
  for (let i = 0; i < MAXSTERNE; i++) {
    let hell;
    if (rnd() < H.milchstrasse) {
      // Band der Milchstraße: nahe an einem Großkreis, viele schwache Sterne
      const w = rnd() * Math.PI * 2, ab = (rnd() + rnd() + rnd() - 1.5) * 0.22;
      v.copy(b1).multiplyScalar(Math.cos(w)).addScaledVector(b2, Math.sin(w)).addScaledVector(bandAchse, ab).normalize();
      hell = 0.16 + Math.pow(rnd(), 5) * 0.6;
    } else {
      const u = rnd() * 2 - 1, w = rnd() * Math.PI * 2, r = Math.sqrt(1 - u * u);
      v.set(r * Math.cos(w), u, r * Math.sin(w));
      hell = 0.22 + Math.pow(rnd(), 4) * 0.78;
    }
    sp[i * 3] = v.x * 100; sp[i * 3 + 1] = v.y * 100; sp[i * 3 + 2] = v.z * 100;
    const warm = rnd();
    sc[i * 3] = hell * (0.85 + warm * 0.15); sc[i * 3 + 1] = hell * 0.9; sc[i * 3 + 2] = hell * (1 - warm * 0.2);
  }
  const sternGeo = new THREE.BufferGeometry();
  sternGeo.setAttribute('position', new THREE.BufferAttribute(sp, 3));
  sternGeo.setAttribute('color', new THREE.BufferAttribute(sc, 3));
  const sternMat = new THREE.PointsMaterial({
    size: 2.1, sizeAttenuation: false, vertexColors: true, fog: false,
    blending: THREE.AdditiveBlending, transparent: false, depthTest: false, depthWrite: false,
  });
  const sterne = new THREE.Points(sternGeo, sternMat);
  sterne.frustumCulled = false;
  sterne.renderOrder = -999;
  // Helle Sterne (Sternbilder), etwas größer
  const hp = new Float32Array(STERNBILDER.length * 3);
  STERNBILDER.forEach(([ra, dek], i) => {
    const a = (ra / 24) * Math.PI * 2, d = (dek * Math.PI) / 180;
    v.copy(e1).multiplyScalar(Math.cos(d) * Math.cos(a)).addScaledVector(e2, Math.cos(d) * Math.sin(a)).addScaledVector(himmelsachse, Math.sin(d));
    hp[i * 3] = v.x * 100; hp[i * 3 + 1] = v.y * 100; hp[i * 3 + 2] = v.z * 100;
  });
  const hellGeo = new THREE.BufferGeometry();
  hellGeo.setAttribute('position', new THREE.BufferAttribute(hp, 3));
  const hellMat = new THREE.PointsMaterial({ size: 3.6, sizeAttenuation: false, color: 0xffffff, fog: false, blending: THREE.AdditiveBlending, depthTest: false, depthWrite: false });
  const helle = new THREE.Points(hellGeo, hellMat);
  helle.frustumCulled = false; helle.renderOrder = -998;
  sterne.add(helle);
  szene.add(sterne);

  // Sternschnuppe: kurzer heller Strich, der über den Himmel zieht und verlischt
  const schnuppeGeo = new THREE.BufferGeometry();
  schnuppeGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(6), 3));
  schnuppeGeo.setAttribute('color', new THREE.BufferAttribute(new Float32Array([1, 1, 1, 0, 0, 0]), 3));
  const schnuppeMat = new THREE.LineBasicMaterial({ vertexColors: true, fog: false, blending: THREE.AdditiveBlending, depthTest: false, depthWrite: false, transparent: true });
  const schnuppe = new THREE.Line(schnuppeGeo, schnuppeMat);
  schnuppe.frustumCulled = false; schnuppe.renderOrder = -997; schnuppe.visible = false;
  szene.add(schnuppe);
  const sn = { t: 0, dauer: 0, a: new THREE.Vector3(), b: new THREE.Vector3(), naechste: 8, zahl: 0 };
  const srnd = zufallsgenerator(991);

  // Licht
  const sonnenlicht = new THREE.DirectionalLight(0xffffff, 3);
  sonnenlicht.shadow.bias = -0.0004;
  sonnenlicht.shadow.normalBias = 0.06;
  szene.add(sonnenlicht, sonnenlicht.target);
  const umgebung = new THREE.HemisphereLight(0xbfd4ff, 0x6a6448, 1);
  szene.add(umgebung);
  szene.fog = new THREE.Fog(0xa8c7e6, 60, 300);

  const zenit = new THREE.Color(), horizont = new THREE.Color(), lichtfarbe = new THREE.Color(), grau = new THREE.Color();
  let schattenRadius = 0, sichtweite = 300, zeitAlt = performance.now();
  const N = CONFIG.nacht;
  let nachtHelligkeit = N.helligkeit;   // Regler in den Einstellungen
  // Wetter (wird je Bild gesetzt): Bewölkung, Nebel, Niederschlag, Blitz (alle 0 … 1), Wind
  const wetter = { bewoelkung: 0.12, nebel: 0, regen: 0, blitz: 0, wind: 0.2, windRichtung: 0.8, schnee: 0 };
  function setzeWetter(w) {
    wetter.bewoelkung = w.bewoelkung; wetter.nebel = w.nebel; wetter.regen = w.niederschlag !== undefined ? w.niederschlag : w.regen;
    wetter.schnee = w.schneedecke || 0;
    wetter.blitz = w.blitz; wetter.wind = w.windStaerke !== undefined ? w.windStaerke : w.wind; wetter.windRichtung = w.windRichtung;
  }

  function setzeQualitaet(q) {
    sternGeo.setDrawRange(0, H.sterne[q.name] || q.partikel);
    const okt = H.wolkenOktaven[q.name] || 3, lichtAn = q.name !== 'niedrig' && q.name !== 'einfach';
    if (kuppelMat.defines.OKTAVEN !== okt || (kuppelMat.defines.WOLKENLICHT !== undefined) !== lichtAn) {
      kuppelMat.defines.OKTAVEN = okt;
      if (lichtAn) kuppelMat.defines.WOLKENLICHT = 1; else delete kuppelMat.defines.WOLKENLICHT;
      kuppelMat.needsUpdate = true;
    }
    schattenRadius = q.schattenRadius;
    sichtweite = q.sichtweite;
    const an = q.schatten > 0;
    if (sonnenlicht.castShadow !== an || sonnenlicht.shadow.mapSize.x !== q.schatten) {
      sonnenlicht.castShadow = an;
      // (auch beim Abschalten freigeben: Die Karte bliebe sonst bis zum Ende der Sitzung im Grafikspeicher)
      if (sonnenlicht.shadow.map) { sonnenlicht.shadow.map.dispose(); sonnenlicht.shadow.map = null; }
      if (an) {
        sonnenlicht.shadow.mapSize.set(q.schatten, q.schatten);
        const k = sonnenlicht.shadow.camera;
        k.left = -q.schattenRadius; k.right = q.schattenRadius;
        k.top = q.schattenRadius; k.bottom = -q.schattenRadius;
        k.near = 1; k.far = 320;
        k.updateProjectionMatrix();
      }
    }
  }

  const lichtRichtung = new THREE.Vector3(), himmelslicht = new THREE.Color(), rechts = new THREE.Vector3(), hoch = new THREE.Vector3(), OBEN = new THREE.Vector3(0, 1, 0);
  const L = CONFIG.licht;
  function aktualisiere(kamera, mitte) {
    const jetzt = performance.now(), dt = Math.min(0.1, (jetzt - zeitAlt) / 1000); zeitAlt = jetzt;
    const s = tageslauf.sonne, m = tageslauf.mond, w = tageslauf.werte, U = CONFIG.umwelt;
    const tag = glattstufe(-0.09, 0.2, s.y);              // 0 Nacht … 1 Tag
    const daemmer = 1 - Math.min(1, Math.abs(s.y + 0.02) / 0.24); // Maximum am Horizont
    const dz = Math.max(0, daemmer);
    const bew = wetter.bewoelkung, trueb = glattstufe(0.5, 1, bew), nebel = wetter.nebel;

    zenit.copy(NACHT.zenit).lerp(TAG.zenit, tag).lerp(DAEMMER.zenit, dz * 0.6);
    horizont.copy(NACHT.horizont).lerp(TAG.horizont, tag).lerp(DAEMMER.horizont, dz * 0.7 * (1 - 0.6 * trueb));
    // Trübes Wetter: grauer Himmel (nach der Tageshelligkeit)
    grau.copy(TRUEB.zenit).multiplyScalar(0.08 + 0.92 * tag); zenit.lerp(grau, trueb * 0.85);
    grau.copy(TRUEB.horizont).multiplyScalar(0.08 + 0.92 * tag); horizont.lerp(grau, Math.max(trueb * 0.8, nebel * 0.9));
    uniformen.uZenit.value.copy(zenit);
    uniformen.uHorizont.value.copy(horizont);
    uniformen.uSonne.value.copy(s);
    uniformen.uMond.value.copy(m);
    uniformen.uDaemmerung.value = dz * (1 - 0.7 * trueb);
    uniformen.uTag.value = tag;
    uniformen.uSonnenfarbe.value.copy(ABENDLICHT).lerp(TAG.licht, glattstufe(0.0, 0.35, s.y));
    uniformen.uGlut.value.copy(GLUT_TIEF).lerp(GLUT, glattstufe(-0.08, 0.1, s.y));
    uniformen.uWolken.value = bew;
    uniformen.uBlitz.value = wetter.blitz;
    uniformen.uDunst.value = Math.max(nebel, 0.5 * trueb);
    uniformen.uNebel.value = nebel;
    // Wolken: bei Tag hell mit grauer Unterseite, bei Regen dunkel, nachts fast schwarz
    uniformen.uWolkeHell.value.copy(WOLKE_NACHT).lerp(WOLKE_TAG, tag).lerp(WOLKE_SCHATTEN, trueb * 0.6 * tag);
    uniformen.uWolkeDunkel.value.copy(WOLKE_NACHT).lerp(WOLKE_SCHATTEN, tag).lerp(grau.copy(WOLKE_REGEN).multiplyScalar(0.1 + 0.9 * tag), Math.max(trueb, wetter.regen));
    const zug = H.wolkenTempo * (0.4 + 2.2 * wetter.wind) * dt;
    uniformen.uZug.value.x += Math.sin(wetter.windRichtung) * zug; uniformen.uZug.value.y += Math.cos(wetter.windRichtung) * zug;
    // Dunst, Nebel und Regen verkürzen die Sicht
    const sicht = sichtweite * mische(1, U.nebelSicht, nebel) * mische(1, U.regenSicht, wetter.regen);
    szene.fog.near = sicht * mische(0.3, 0.02, nebel);
    szene.fog.far = sicht;
    szene.fog.color.copy(horizont);
    // (der Blitz hellt auch Dunst und Regenschleier auf)
    if (fein.blitzNebel > 0 && wetter.blitz > 0) szene.fog.color.lerp(BLITZFARBE, Math.min(1, wetter.blitz * fein.blitzNebel));
    // Feinheiten: Talnebel (für alle Materialien und die Kuppel), Schein der Sonne, Wolkenrot, Regenbogen, Mondhof
    const talHell = 0.1 + 0.84 * tag;
    TALNEBEL[0] = fein.talnebel; TALNEBEL[1] = fein.talHoehe; TALNEBEL[2] = 1 / Math.max(0.5, fein.talAbfall); TALNEBEL[3] = talHell;
    uniformen.uTal.value.set(fein.talnebel > 0 ? fein.talnebel * fein.talAbfall * Math.exp(-Math.max(-1, (kamera.position.y - fein.talHoehe) / fein.talAbfall)) : 0, talHell);
    const mondDa = (1 - glattstufe(-0.12, -0.02, s.y)) * glattstufe(0.0, 0.15, m.y);
    uniformen.uFein.value.set(fein.sonnenschein, fein.wolkenrot * dz * (1 - 0.7 * trueb), fein.regenbogen, fein.mondhof * mondDa * (0.25 + 0.75 * w.mondhell));

    kuppel.position.copy(kamera.position);
    sterne.position.copy(kamera.position);
    sterne.quaternion.setFromAxisAngle(himmelsachse, -(tageslauf.zustand.stunden / 23.934) * Math.PI * 2);
    const nacht = 1 - glattstufe(-0.16, 0.02, s.y);
    const klar = nacht * (1 - glattstufe(0.25, 0.85, bew)) * (1 - nebel);
    sternMat.color.setScalar(klar);
    hellMat.color.setScalar(klar);
    sterne.visible = klar > 0.01;

    // Sternschnuppen in klarer Nacht
    if (sn.t > 0) {
      sn.t -= dt;
      const u = 1 - Math.max(0, sn.t) / sn.dauer, p = schnuppeGeo.attributes.position, c = schnuppeGeo.attributes.color;
      const kopf = Math.min(1, u * 1.15), ende = Math.max(0, kopf - 0.3);
      v.copy(sn.a).lerp(sn.b, kopf).add(kamera.position); p.setXYZ(0, v.x, v.y, v.z);
      v.copy(sn.a).lerp(sn.b, ende).add(kamera.position); p.setXYZ(1, v.x, v.y, v.z);
      const hell = Math.sin(Math.PI * Math.min(1, u)) * klar;
      c.setXYZ(0, hell, hell, hell * 0.9); p.needsUpdate = true; c.needsUpdate = true;
      if (sn.t <= 0) schnuppe.visible = false;
    } else if (klar > 0.6) {
      sn.naechste -= dt;
      if (sn.naechste <= 0) {
        sn.naechste = H.schnuppeAlleSek[0] + srnd() * (H.schnuppeAlleSek[1] - H.schnuppeAlleSek[0]);
        sn.dauer = H.schnuppeDauer[0] + srnd() * (H.schnuppeDauer[1] - H.schnuppeDauer[0]); sn.t = sn.dauer;
        // Bahn: beginnt hoch am Himmel und fällt schräg
        const w0 = srnd() * Math.PI * 2, h0 = 0.45 + srnd() * 0.45, r0 = Math.sqrt(1 - h0 * h0);
        sn.a.set(Math.cos(w0) * r0, h0, Math.sin(w0) * r0).multiplyScalar(95);
        const w1 = w0 + (srnd() - 0.5) * 0.7, h1 = Math.max(0.12, h0 - 0.18 - srnd() * 0.25), r1 = Math.sqrt(1 - h1 * h1);
        sn.b.set(Math.cos(w1) * r1, h1, Math.sin(w1) * r1).multiplyScalar(95);
        schnuppe.visible = true; sn.zahl++;
      }
    }

    // Hauptlicht: tagsüber Sonne, nachts Mond (sofern über dem Horizont). Wolken dämpfen es.
    const sonneStark = glattstufe(-0.03, 0.22, s.y);
    const mondStark = (1 - glattstufe(-0.12, -0.02, s.y)) * glattstufe(0.0, 0.15, m.y) * w.mondhell;
    const durchWolken = 1 - 0.82 * glattstufe(0.35, 1, bew) - 0.1 * nebel;
    if (sonneStark > 0.001 || mondStark <= 0.001) {
      lichtRichtung.copy(s);
      // (tief stehende Sonne: warmes, rötliches Licht und lange Schatten)
      lichtfarbe.copy(GLUT).lerp(ABENDLICHT, glattstufe(0.0, 0.1, s.y)).lerp(TAG.licht, glattstufe(0.06, 0.45, s.y));
      sonnenlicht.intensity = 3.3 * sonneStark * durchWolken;
    } else {
      lichtRichtung.copy(m);
      lichtfarbe.copy(NACHT.licht);
      sonnenlicht.intensity = N.mondlicht * nachtHelligkeit * mondStark * durchWolken;
    }
    sonnenlicht.color.copy(lichtfarbe);
    if (lichtRichtung.y < L.sonneMinHoehe) { lichtRichtung.y = L.sonneMinHoehe; lichtRichtung.normalize(); }
    sonnenlicht.target.position.copy(mitte);
    if (sonnenlicht.castShadow && schattenRadius > 0) {
      // Die Schattenkarte wandert mit der Figur: in ganzen Bildpunkten der Karte versetzen, sonst flimmern die Kanten
      const punkt = (2 * schattenRadius) / sonnenlicht.shadow.mapSize.x;
      rechts.crossVectors(OBEN, lichtRichtung).normalize(); hoch.crossVectors(lichtRichtung, rechts);
      const a = mitte.dot(rechts), b = mitte.dot(hoch);
      sonnenlicht.target.position.addScaledVector(rechts, Math.round(a / punkt) * punkt - a).addScaledVector(hoch, Math.round(b / punkt) * punkt - b);
    }
    sonnenlicht.position.copy(sonnenlicht.target.position).addScaledVector(lichtRichtung, 150);
    sonnenlicht.target.updateMatrixWorld();

    // Nacht: sehr wenig Umgebungslicht, etwas mehr bei Mond; die Dämmerung hellt sanft auf
    const daemmerlicht = glattstufe(N.daemmerungAb, -0.02, s.y) * N.daemmerung;
    const nachtlicht = (N.umgebung + mondStark * N.umgebungMond * durchWolken) * nachtHelligkeit + daemmerlicht;
    umgebung.intensity = mische(nachtlicht, 1.25 * (1 - 0.3 * trueb), tag) + wetter.blitz * 2.2;
    umgebung.color.copy(NACHT.licht).lerp(UMGEBUNG_TAG, tag).lerp(horizont, dz * 0.45 * (1 - trueb));
    // Himmelslicht in der Farbe des Himmels (auf gleiche Helligkeit gebracht): blau bei klarem Himmel, grau
    // unter Wolken, warm und violett am Abend
    himmelslicht.copy(zenit).lerp(horizont, L.himmelHorizont + L.himmelHorizontAbend * dz);
    const hell = himmelslicht.r * 0.3 + himmelslicht.g * 0.55 + himmelslicht.b * 0.15, soll = umgebung.color.r * 0.3 + umgebung.color.g * 0.55 + umgebung.color.b * 0.15;
    if (hell > 1e-4) umgebung.color.lerp(himmelslicht.multiplyScalar(Math.min(4, soll / hell)), (L.himmelAnteil + (1 - L.himmelAnteil) * L.himmelTrueb * trueb) * glattstufe(0.02, 0.3, tag));
    // Licht von unten: Boden im Ton des Sonnenlichts (abends warm), über Schnee hell und kühl
    umgebung.groundColor.copy(BODEN_NACHT).lerp(grau.copy(BODEN_TAG).lerp(BODEN_SCHNEE, wetter.schnee * L.schneeRueckstrahlung), tag);
    grau.copy(lichtfarbe).lerp(TAG.licht, 1 - L.bodenWarm * sonneStark);
    umgebung.groundColor.multiply(grau);
    letzte.tag = tag; letzte.nacht = nacht; letzte.mond = mondStark; letzte.daemmerung = dz; letzte.sterne = klar;
    letzte.sonne = sonneStark * durchWolken; letzte.schnuppen = sn.zahl; letzte.sicht = sicht;
    return letzte;
  }
  const letzte = { tag: 1, nacht: 0, mond: 0, daemmerung: 0, sterne: 0, sonne: 1, schnuppen: 0, sicht: 300 };

  return {
    aktualisiere, setzeQualitaet, setzeWetter, sonnenlicht, umgebung, werte: letzte, uniformen, sterne, schnuppe, fein, talnebel: TALNEBEL,
    setzeNachthelligkeit(f) { nachtHelligkeit = klemme(Number(f) || N.helligkeit, N.helligkeitMin, N.helligkeitMax); },
    get schattenRadius() { return schattenRadius; },
    get sternzahl() { return sternGeo.drawRange.count; },
  };
}
