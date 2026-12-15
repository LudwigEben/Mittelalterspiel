// Regen und Schnee: Tropfen (kurze Striche) und Flocken (Punkte) in einem Quader um die Kamera.
// Die Bewegung rechnet die Grafikkarte (ein Zeichenaufruf je Art, keine Rechenlast im Spiel).
import * as THREE from 'three';
import { CONFIG } from '../config.js';
import { zufallsgenerator } from '../kern/rauschen.js';

const VERTEX = /* glsl */ `
attribute float ende;
uniform vec3 uKam, uGeschw, uBox; uniform float uZeit, uLaenge, uGroesse, uGroesseMax, uSchweben;
void main() {
  vec3 p = position * uBox + uGeschw * uZeit;
  p.x += sin(uZeit * 1.3 + position.y * 40.0) * uSchweben; p.z += cos(uZeit * 1.1 + position.x * 37.0) * uSchweben;
  p = mod(p - uKam, uBox) - uBox * 0.5 + uKam;
  p -= normalize(uGeschw) * uLaenge * ende;
  vec4 mv = viewMatrix * vec4(p, 1.0);
  gl_Position = projectionMatrix * mv;
  gl_PointSize = clamp(uGroesse / max(0.5, -mv.z), 1.5, uGroesseMax);
}`;
const FRAGMENT = /* glsl */ `
uniform vec3 uFarbe; uniform float uDeckung, uRund;
void main() {
  float a = uDeckung;
  if (uRund > 0.5) { float d = length(gl_PointCoord - 0.5); if (d > 0.5) discard; a *= 1.0 - smoothstep(0.25, 0.5, d); }
  gl_FragColor = vec4(uFarbe, a);
}`;

export function erzeugeNiederschlag(szene) {
  const MAX = Math.max(...Object.values(CONFIG.himmel.niederschlag));
  const rnd = zufallsgenerator(7755);
  const pr = new Float32Array(MAX * 6), en = new Float32Array(MAX * 2), ps = new Float32Array(MAX * 3);
  for (let i = 0; i < MAX; i++) {
    const x = rnd(), y = rnd(), z = rnd();
    pr.set([x, y, z, x, y, z], i * 6); en[i * 2] = 0; en[i * 2 + 1] = 1;
    ps.set([rnd(), rnd(), rnd()], i * 3);
  }
  const mache = (farbe) => ({
    uKam: { value: new THREE.Vector3() }, uGeschw: { value: new THREE.Vector3(0, -9, 0) }, uBox: { value: new THREE.Vector3(26, 14, 26) },
    uZeit: { value: 0 }, uLaenge: { value: 0.4 }, uGroesse: { value: 60 }, uGroesseMax: { value: 8 }, uSchweben: { value: 0 }, uRund: { value: 0 },
    uFarbe: { value: new THREE.Color(farbe) }, uDeckung: { value: 0 },
  });
  const material = (u) => new THREE.ShaderMaterial({ vertexShader: VERTEX, fragmentShader: FRAGMENT, uniforms: u, transparent: true, depthWrite: false, fog: false });
  const uRegen = mache(0xb9c8d6), uSchnee = mache(0xf2f5f8);
  const regenGeo = new THREE.BufferGeometry();
  regenGeo.setAttribute('position', new THREE.BufferAttribute(pr, 3));
  regenGeo.setAttribute('ende', new THREE.BufferAttribute(en, 1));
  const regen = new THREE.LineSegments(regenGeo, material(uRegen));
  const schneeGeo = new THREE.BufferGeometry();
  schneeGeo.setAttribute('position', new THREE.BufferAttribute(ps, 3));
  schneeGeo.setAttribute('ende', new THREE.BufferAttribute(new Float32Array(MAX), 1));
  const schnee = new THREE.Points(schneeGeo, material(uSchnee));
  for (const o of [regen, schnee]) { o.frustumCulled = false; o.visible = false; o.renderOrder = 5; szene.add(o); }
  let zahl = MAX, zeit = 0;

  function setzeQualitaet(q) { zahl = CONFIG.himmel.niederschlag[q.name] || 600; }

  // regen, schnee: Stärke 0 … 1; wind: Stärke 0 … 1 mit Richtung (rad); helligkeit: Tageslicht 0 … 1
  function aktualisiere(dt, kamera, staerkeRegen, staerkeSchnee, wind, windRichtung, helligkeit) {
    zeit += dt;
    const wx = Math.sin(windRichtung) * wind, wz = Math.cos(windRichtung) * wind, hell = 0.25 + 0.75 * helligkeit;
    regen.visible = staerkeRegen > 0.02;
    if (regen.visible) {
      regenGeo.setDrawRange(0, Math.round(zahl * Math.min(1, staerkeRegen * 1.3)) * 2);
      uRegen.uKam.value.copy(kamera.position); uRegen.uZeit.value = zeit;
      uRegen.uGeschw.value.set(wx * 5, -11, wz * 5);
      uRegen.uDeckung.value = (0.22 + 0.25 * staerkeRegen) * hell;
    }
    schnee.visible = staerkeSchnee > 0.02;
    if (schnee.visible) {
      schneeGeo.setDrawRange(0, Math.round(zahl * Math.min(1, staerkeSchnee * 1.3)));
      uSchnee.uKam.value.copy(kamera.position); uSchnee.uZeit.value = zeit;
      uSchnee.uGeschw.value.set(wx * 3, -1.4, wz * 3); uSchnee.uSchweben.value = 0.35; uSchnee.uLaenge.value = 0;
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      uSchnee.uGroesse.value = 0.03 * innerHeight * dpr; uSchnee.uGroesseMax.value = 7 * dpr; uSchnee.uRund.value = 1;
      uSchnee.uDeckung.value = 0.85 * hell;
    }
  }
  return { aktualisiere, setzeQualitaet, regen, schnee, get tropfen() { return regen.visible ? regenGeo.drawRange.count / 2 : 0; }, get flocken() { return schnee.visible ? schneeGeo.drawRange.count : 0; } };
}
