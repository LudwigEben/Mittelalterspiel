// Himmel und Licht: Himmelskuppel (Shader), Sonne, Mond mit Phase, Sterne,
// Sonnen-/Mondlicht mit Schattenwurf, Umgebungslicht und Dunst.
import * as THREE from 'three';
import { zufallsgenerator, glattstufe, mische } from '../kern/rauschen.js';
import { CONFIG } from '../config.js';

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
uniform vec3 uZenit, uHorizont, uSonne, uMond, uSonnenfarbe;
uniform float uDaemmerung, uTag;
void main() {
  vec3 r = normalize(vRicht);
  float h = max(r.y, 0.0);
  vec3 farbe = mix(uHorizont, uZenit, pow(h, 0.5));
  // Dämmerungsglühen zur Sonne hin
  vec2 rs = normalize(r.xz + vec2(1e-5)), ss = normalize(uSonne.xz + vec2(1e-5));
  float zurSonne = max(dot(rs, ss), 0.0);
  farbe += vec3(1.0, 0.42, 0.14) * uDaemmerung * pow(zurSonne, 3.0) * pow(1.0 - h, 7.0) * 0.75;
  float ueberHorizont = smoothstep(-0.03, 0.0, r.y);
  // Sonne
  float cs = dot(r, uSonne);
  float scheibe = smoothstep(0.99975, 0.9999, cs);
  float hof = pow(max(cs, 0.0), 300.0) * 0.45 + pow(max(cs, 0.0), 24.0) * 0.14;
  farbe += uSonnenfarbe * (scheibe * 1.5 + hof) * ueberHorizont * step(-0.05, uSonne.y);
  // Mond mit Phase (als beleuchtete Kugel)
  float cm = dot(r, uMond);
  if (cm > 0.0) {
    vec3 o = (r - uMond * cm) / 0.022;
    float l2 = dot(o, o);
    if (l2 < 1.0) {
      vec3 n = normalize(o - uMond * sqrt(1.0 - l2));
      float licht = smoothstep(-0.05, 0.2, dot(n, uSonne));
      float rand = 1.0 - smoothstep(0.85, 1.0, l2);
      vec3 mondfarbe = vec3(0.93, 0.92, 0.84) * (0.035 + licht);
      farbe = mix(farbe, max(farbe, mondfarbe), rand * ueberHorizont);
    }
  }
  gl_FragColor = vec4(farbe, 1.0);
  #include <colorspace_fragment>
}`;

const F = (hex) => new THREE.Color(hex);
const TAG = { zenit: F(0x356fbd), horizont: F(0xa8c7e6), licht: F(0xfff3dd) };
const DAEMMER = { zenit: F(0x28396a), horizont: F(0xc99772) };
const NACHT = { zenit: F(0x04070f), horizont: F(0x0b1422), licht: F(0x8fa5d8) };
const ABENDLICHT = F(0xffb070);
const UMGEBUNG_TAG = F(0xc6d8ff), BODEN_NACHT = F(0x2a2c24), BODEN_TAG = F(0x74694a);

export function erzeugeHimmel(szene, tageslauf) {
  const uniformen = {
    uZenit: { value: new THREE.Color() }, uHorizont: { value: new THREE.Color() },
    uSonne: { value: new THREE.Vector3(0, 1, 0) }, uMond: { value: new THREE.Vector3(0, -1, 0) },
    uSonnenfarbe: { value: new THREE.Color(1, 0.95, 0.85) },
    uDaemmerung: { value: 0 }, uTag: { value: 1 },
  };
  const kuppel = new THREE.Mesh(
    new THREE.SphereGeometry(1, 24, 16),
    new THREE.ShaderMaterial({
      vertexShader: VERTEX, fragmentShader: FRAGMENT, uniforms: uniformen,
      side: THREE.BackSide, depthWrite: false, depthTest: false, fog: false,
    }),
  );
  kuppel.frustumCulled = false;
  kuppel.renderOrder = -1000;
  szene.add(kuppel);

  // Sterne: additive Punkte, drehen sich um die Himmelsachse
  const MAXSTERNE = Math.max(...Object.values(CONFIG.qualitaet.stufen).map((s) => s.partikel));
  const rnd = zufallsgenerator(4711);
  const sp = new Float32Array(MAXSTERNE * 3), sc = new Float32Array(MAXSTERNE * 3);
  for (let i = 0; i < MAXSTERNE; i++) {
    const u = rnd() * 2 - 1, w = rnd() * Math.PI * 2, r = Math.sqrt(1 - u * u);
    sp[i * 3] = r * Math.cos(w) * 100; sp[i * 3 + 1] = u * 100; sp[i * 3 + 2] = r * Math.sin(w) * 100;
    const hell = 0.25 + Math.pow(rnd(), 4) * 0.75, warm = rnd();
    sc[i * 3] = hell * (0.85 + warm * 0.15); sc[i * 3 + 1] = hell * 0.9; sc[i * 3 + 2] = hell * (1 - warm * 0.2);
  }
  const sternGeo = new THREE.BufferGeometry();
  sternGeo.setAttribute('position', new THREE.BufferAttribute(sp, 3));
  sternGeo.setAttribute('color', new THREE.BufferAttribute(sc, 3));
  const sternMat = new THREE.PointsMaterial({
    size: 2.2, sizeAttenuation: false, vertexColors: true, fog: false,
    blending: THREE.AdditiveBlending, transparent: false, depthTest: false, depthWrite: false,
  });
  const sterne = new THREE.Points(sternGeo, sternMat);
  sterne.frustumCulled = false;
  sterne.renderOrder = -999;
  szene.add(sterne);
  const phi = CONFIG.zeit.breitengrad * Math.PI / 180;
  const himmelsachse = new THREE.Vector3(0, Math.sin(phi), -Math.cos(phi));

  // Licht
  const sonnenlicht = new THREE.DirectionalLight(0xffffff, 3);
  sonnenlicht.shadow.bias = -0.0004;
  sonnenlicht.shadow.normalBias = 0.06;
  szene.add(sonnenlicht, sonnenlicht.target);
  const umgebung = new THREE.HemisphereLight(0xbfd4ff, 0x6a6448, 1);
  szene.add(umgebung);
  szene.fog = new THREE.Fog(0xa8c7e6, 60, 300);

  const zenit = new THREE.Color(), horizont = new THREE.Color(), lichtfarbe = new THREE.Color();
  let schattenRadius = 0;
  const N = CONFIG.nacht;
  let nachtHelligkeit = N.helligkeit;   // Regler in den Einstellungen

  function setzeQualitaet(q) {
    sternGeo.setDrawRange(0, q.partikel);
    schattenRadius = q.schattenRadius;
    const an = q.schatten > 0;
    if (sonnenlicht.castShadow !== an || sonnenlicht.shadow.mapSize.x !== q.schatten) {
      sonnenlicht.castShadow = an;
      if (an) {
        sonnenlicht.shadow.mapSize.set(q.schatten, q.schatten);
        if (sonnenlicht.shadow.map) { sonnenlicht.shadow.map.dispose(); sonnenlicht.shadow.map = null; }
        const k = sonnenlicht.shadow.camera;
        k.left = -q.schattenRadius; k.right = q.schattenRadius;
        k.top = q.schattenRadius; k.bottom = -q.schattenRadius;
        k.near = 1; k.far = 320;
        k.updateProjectionMatrix();
      }
    }
    szene.fog.near = q.sichtweite * 0.3;
    szene.fog.far = q.sichtweite;
  }

  const lichtRichtung = new THREE.Vector3();
  function aktualisiere(kamera, mitte) {
    const s = tageslauf.sonne, m = tageslauf.mond, w = tageslauf.werte;
    const tag = glattstufe(-0.09, 0.2, s.y);              // 0 Nacht … 1 Tag
    const daemmer = 1 - Math.min(1, Math.abs(s.y + 0.02) / 0.2); // Maximum am Horizont
    const dz = Math.max(0, daemmer);

    zenit.copy(NACHT.zenit).lerp(TAG.zenit, tag).lerp(DAEMMER.zenit, dz * 0.55);
    horizont.copy(NACHT.horizont).lerp(TAG.horizont, tag).lerp(DAEMMER.horizont, dz * 0.6);
    uniformen.uZenit.value.copy(zenit);
    uniformen.uHorizont.value.copy(horizont);
    uniformen.uSonne.value.copy(s);
    uniformen.uMond.value.copy(m);
    uniformen.uDaemmerung.value = dz;
    uniformen.uTag.value = tag;
    uniformen.uSonnenfarbe.value.copy(ABENDLICHT).lerp(TAG.licht, glattstufe(0.0, 0.35, s.y));
    szene.fog.color.copy(horizont);

    kuppel.position.copy(kamera.position);
    sterne.position.copy(kamera.position);
    sterne.quaternion.setFromAxisAngle(himmelsachse, -(tageslauf.zustand.stunden / 23.934) * Math.PI * 2);
    const nacht = 1 - glattstufe(-0.16, 0.02, s.y);
    sternMat.color.setScalar(nacht);
    sterne.visible = nacht > 0.01;

    // Hauptlicht: tagsüber Sonne, nachts Mond (sofern über dem Horizont)
    const sonneStark = glattstufe(-0.03, 0.22, s.y);
    const mondStark = (1 - glattstufe(-0.12, -0.02, s.y)) * glattstufe(0.0, 0.15, m.y) * w.mondhell;
    if (sonneStark > 0.001 || mondStark <= 0.001) {
      lichtRichtung.copy(s);
      lichtfarbe.copy(ABENDLICHT).lerp(TAG.licht, glattstufe(0.02, 0.4, s.y));
      sonnenlicht.intensity = 3.3 * sonneStark;
    } else {
      lichtRichtung.copy(m);
      lichtfarbe.copy(NACHT.licht);
      sonnenlicht.intensity = N.mondlicht * nachtHelligkeit * mondStark;
    }
    sonnenlicht.color.copy(lichtfarbe);
    if (lichtRichtung.y < 0.06) { lichtRichtung.y = 0.06; lichtRichtung.normalize(); }
    sonnenlicht.target.position.copy(mitte);
    sonnenlicht.position.copy(mitte).addScaledVector(lichtRichtung, 150);
    sonnenlicht.target.updateMatrixWorld();

    // Nacht: sehr wenig Umgebungslicht, etwas mehr bei Mond; die Dämmerung hellt sanft auf
    const daemmerlicht = glattstufe(N.daemmerungAb, -0.02, s.y) * N.daemmerung;
    const nachtlicht = (N.umgebung + mondStark * N.umgebungMond) * nachtHelligkeit + daemmerlicht;
    umgebung.intensity = mische(nachtlicht, 1.25, tag);
    umgebung.color.copy(NACHT.licht).lerp(UMGEBUNG_TAG, tag);
    umgebung.groundColor.copy(BODEN_NACHT).lerp(BODEN_TAG, tag);
    letzte.tag = tag; letzte.nacht = nacht; letzte.mond = mondStark;
    return letzte;
  }
  const letzte = { tag: 1, nacht: 0, mond: 0 };

  return {
    aktualisiere, setzeQualitaet, sonnenlicht, umgebung, werte: letzte,
    setzeNachthelligkeit(f) { nachtHelligkeit = Math.max(N.helligkeitMin, Math.min(N.helligkeitMax, Number(f) || N.helligkeit)); },
    get schattenRadius() { return schattenRadius; },
  };
}
