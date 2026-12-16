// Tiere (Experiment, Etappe E6): einfache Gestalten aus eigener Geometrie. Jede Art ist ein einziges Netz mit
// Eckenfarben; Beine, Kopf, Schwanz und Flügel bewegen sich im Shader um ihr Gelenk. So lassen sich viele Tiere
// einer Art als Instanzen mit einem Zeichenaufruf darstellen (je Instanz: Lage, Farbton und vier Bewegungswerte).
// Blickrichtung +Z, Boden bei y = 0, Maße in Metern.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

// Kennzahl des Körperteils im Attribut „teil“ (z): 0 Rumpf, 1 Bein, 2 Kopf und Hals, 3 Schwanz, 4 Flügel
const RUMPF = 0, BEIN = 1, KOPF = 2, SCHWANZ = 3, FLUEGEL = 4;

// --- Bausteine: Jede Form bekommt Farbe und Gelenk (Drehpunkt y/z, Art, Versatz der Phase bzw. Gewicht) ---
function fertig(geo, farbe, teil = [0, 0, RUMPF, 0]) {
  geo.deleteAttribute('uv');
  const n = geo.attributes.position.count, f = new Float32Array(n * 3), t = new Float32Array(n * 4), c = new THREE.Color(farbe);
  for (let i = 0; i < n; i++) { f[i * 3] = c.r; f[i * 3 + 1] = c.g; f[i * 3 + 2] = c.b; t.set(teil, i * 4); }
  geo.setAttribute('color', new THREE.BufferAttribute(f, 3));
  geo.setAttribute('teil', new THREE.BufferAttribute(t, 4));
  return geo;
}
// Ellipsoid um (x, y, z)
function kugel(rx, ry, rz, x, y, z, farbe, teil, seg = 8) {
  return fertig(new THREE.SphereGeometry(1, seg, Math.max(4, seg - 2)).scale(rx, ry, rz).translate(x, y, z), farbe, teil);
}
// Stab von a nach b mit den Radien ra und rb (Beine, Hals, Schwanz, Schnabel)
const hoch = new THREE.Vector3(0, 1, 0), v = new THREE.Vector3(), q = new THREE.Quaternion();
function stab(a, b, ra, rb, farbe, teil, seg = 6) {
  v.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
  const l = v.length(), geo = new THREE.CylinderGeometry(rb, ra, l, seg, 1);
  q.setFromUnitVectors(hoch, v.normalize());
  geo.applyQuaternion(q).translate((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2);
  return fertig(geo, farbe, teil);
}
// Flaches Dreiecksblatt (Ohr, Kamm, Flügel, Schwanzfedern) aus drei Punkten, beidseitig sichtbar
function blatt(p0, p1, p2, farbe, teil) {
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array([...p0, ...p1, ...p2, ...p0, ...p2, ...p1]), 3));
  geo.setIndex([0, 1, 2, 3, 4, 5]);
  geo.computeVertexNormals();
  geo.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(12), 2));
  return fertig(geo, farbe, teil);
}
function verbinde(teile) {
  const geo = mergeGeometries(teile);
  for (const t of teile) t.dispose();
  geo.computeBoundingSphere();
  return geo;
}

// --- Vierbeiner nach Maßen (siehe src/daten/tiere.js, Abschnitt „gestalt“) ---
// m: schulter (Rückenhöhe), laenge, breite, tiefe (Rumpfhöhe), hals [Länge, Winkel über der Waagrechten, Radius],
// kopf [Länge, Breite, Höhe], schnauze (Anteil), ohr [Länge, Breite, Art], bein [Radius oben, unten],
// schwanz [Länge, Radius, Winkel], horn, geweih, wolle, farben { fell, bauch, bein, kopf, huf, schwanz }
export function baueVierbeiner(m) {
  const F = m.farben, teile = [], S = m.schulter, L = m.laenge, B = m.breite, T = m.tiefe;
  const yMitte = S - T / 2, vorn = L / 2, hinten = -L / 2;
  // Rumpf: Brust, Mitte und Kruppe als drei überlappende Ellipsoide (statt einer „Kartoffel“)
  const wolle = m.wolle || 0;
  teile.push(kugel(B * 0.5 + wolle, T * 0.52 + wolle, L * 0.3, 0, yMitte - T * 0.02, vorn - L * 0.27, F.fell, undefined, 9));
  teile.push(kugel(B * 0.47 + wolle, T * 0.46 + wolle, L * 0.34, 0, yMitte + T * 0.02, 0, F.fell, undefined, 9));
  teile.push(kugel(B * 0.5 + wolle, T * 0.5 + wolle, L * 0.28, 0, yMitte + T * (m.kruppe ?? 0.02), hinten + L * 0.25, F.fell, undefined, 9));
  if (F.bauch) teile.push(kugel(B * 0.4, T * 0.3, L * 0.36, 0, yMitte - T * 0.22, 0, F.bauch, undefined, 7));
  // Beine: vorn links/rechts, hinten links/rechts; Gangfolge über den Versatz der Phase
  const bx = B * 0.3, [r0, r1] = m.bein, hy = S - T * 0.72, folge = m.gangfolge || [0, Math.PI, Math.PI * 1.5, Math.PI * 0.5];
  const beinZ = [vorn - L * 0.2, vorn - L * 0.2, hinten + L * 0.17, hinten + L * 0.17], hinterL = m.hinterbein || 1;
  for (let i = 0; i < 4; i++) {
    const x = (i % 2 ? -1 : 1) * bx, zz = beinZ[i], teil = [hy, zz, BEIN, folge[i]], dick = i >= 2 ? hinterL : 1;
    teile.push(kugel(r0 * 1.5 * dick, T * 0.3, r0 * 2.1 * dick, x * 0.92, hy, zz, F.fell, teil, 6));                 // Schulter bzw. Keule
    teile.push(stab([x, hy, zz], [x, hy * 0.48, zz + (i >= 2 ? -r0 * 0.8 : 0)], r0, (r0 + r1) / 2, F.bein || F.fell, teil));
    teile.push(stab([x, hy * 0.48, zz + (i >= 2 ? -r0 * 0.8 : 0)], [x, 0.03, zz], (r0 + r1) / 2, r1, F.bein || F.fell, teil));
    teile.push(stab([x, 0.04, zz], [x, 0, zz + r1 * 0.3], r1 * 1.15, r1 * 1.3, F.huf || F.bein || F.fell, teil));
  }
  // Hals und Kopf drehen sich gemeinsam um den Halsansatz
  const [hl, hw, hr] = m.hals, [kl, kb, kh] = m.kopf, ha = [0, S - T * 0.3, vorn - L * 0.1], kt = [ha[1], ha[2], KOPF, 1];
  const he = [0, ha[1] + Math.sin(hw) * hl, ha[2] + Math.cos(hw) * hl];
  teile.push(stab(ha, he, hr * 1.25 + wolle * 0.6, hr * 0.85, F.hals || F.fell, kt, 7));
  const kw = m.kopfWinkel ?? -0.35, kz = Math.cos(kw), ky = Math.sin(kw), km = [0, he[1] + ky * kl * 0.3, he[2] + kz * kl * 0.3];
  teile.push(kugel(kb * 0.5, kh * 0.5, kl * 0.42, km[0], km[1], km[2], F.kopf || F.fell, kt, 7));
  const sn = m.schnauze ?? 0.6, se = [0, km[1] + ky * kl * 0.62, km[2] + kz * kl * 0.62];
  teile.push(stab(km, se, kb * 0.36, kb * 0.36 * sn, F.kopf || F.fell, kt, 6));
  teile.push(kugel(kb * 0.36 * sn, kb * 0.34 * sn, kb * 0.3 * sn, se[0], se[1], se[2], F.nase || F.kopf || F.fell, kt, 6));
  if (m.ohr) {
    const [ol, ob, oa = 0.9] = m.ohr;
    for (const s of [1, -1]) {
      const o = [s * kb * 0.36, km[1] + kh * 0.3, km[2] - kl * 0.2];
      teile.push(blatt([o[0] - s * ob * 0.2, o[1], o[2] + ob * 0.5], [o[0] + s * ob * 0.2, o[1], o[2] - ob * 0.5], [o[0] + s * Math.cos(oa) * ol, o[1] + Math.sin(oa) * ol, o[2] - ol * 0.15], F.ohr || F.kopf || F.fell, kt));
    }
  }
  if (m.horn) {
    const [l, r, w] = m.horn;
    for (const s of [1, -1]) {
      const o = [s * kb * 0.3, km[1] + kh * 0.38, km[2] - kl * 0.12], mi = [o[0] + s * l * 0.6 * Math.cos(w), o[1] + l * 0.6 * Math.sin(w), o[2]];
      teile.push(stab(o, mi, r, r * 0.7, F.horn, kt, 5));
      teile.push(stab(mi, [mi[0] + s * l * 0.15, mi[1] + l * 0.42, mi[2] + l * 0.12], r * 0.7, r * 0.12, F.horn, kt, 5));
    }
  }
  if (m.geweih) {
    // Stange mit drei Sprossen je Seite
    const l = m.geweih;
    for (const s of [1, -1]) {
      const o = [s * kb * 0.25, km[1] + kh * 0.4, km[2] - kl * 0.15], sp = [o[0] + s * l * 0.42, o[1] + l * 0.95, o[2] - l * 0.35];
      teile.push(stab(o, sp, 0.022, 0.01, F.horn, kt, 5));
      for (const [u, ll] of [[0.12, 0.4], [0.45, 0.36], [0.75, 0.28]]) {
        const p = [o[0] + (sp[0] - o[0]) * u, o[1] + (sp[1] - o[1]) * u, o[2] + (sp[2] - o[2]) * u];
        teile.push(stab(p, [p[0] + s * l * 0.08, p[1] + l * ll * 0.75, p[2] + l * ll * 0.8], 0.016, 0.006, F.horn, kt, 4));
      }
    }
  }
  if (m.schwanz) {
    const [sl, sr, sw, quaste] = m.schwanz, a = [0, S - T * 0.18, hinten + L * 0.03], e = [0, a[1] + Math.sin(sw) * sl, a[2] - Math.cos(sw) * sl], st = [a[1], a[2], SCHWANZ, 1];
    teile.push(stab(a, e, sr, sr * (quaste ? 0.5 : 0.35), F.schwanz || F.fell, st, 5));
    if (quaste) teile.push(kugel(sr * 1.5, sr * 2.6, sr * 1.5, e[0], e[1], e[2], F.quaste || F.schwanz || F.fell, st, 5));
  }
  return verbinde(teile);
}

// --- Huhn (Landhuhn, klein und schlank): Rumpf, Hals mit Kopf, Kamm, Schwanzfedern, zwei Beine ---
export function baueHuhn(m) {
  const F = m.farben, teile = [], g = m.groesse || 1, kt = [0.2 * g, 0.07 * g, KOPF, 1];
  teile.push(kugel(0.085 * g, 0.095 * g, 0.14 * g, 0, 0.23 * g, 0, F.fell, undefined, 8));
  teile.push(kugel(0.07 * g, 0.075 * g, 0.1 * g, 0, 0.2 * g, 0.03 * g, F.bauch || F.fell, undefined, 6));
  teile.push(stab([0, 0.24 * g, 0.08 * g], [0, 0.37 * g, 0.14 * g], 0.05 * g, 0.03 * g, F.fell, kt, 6));
  teile.push(kugel(0.034 * g, 0.036 * g, 0.042 * g, 0, 0.385 * g, 0.15 * g, F.kopf || F.fell, kt, 6));
  teile.push(stab([0, 0.38 * g, 0.18 * g], [0, 0.37 * g, 0.225 * g], 0.013 * g, 0.002, F.schnabel, kt, 4));
  const kamm = (m.kamm || 1) * g;
  teile.push(blatt([0, 0.41 * g, 0.185 * g], [0, 0.41 * g, 0.115 * g], [0, 0.41 * g + 0.035 * kamm, 0.15 * g], F.kamm, kt));
  teile.push(blatt([0, 0.365 * g, 0.185 * g], [0, 0.35 * g, 0.165 * g], [0, 0.365 * g - 0.03 * kamm, 0.18 * g], F.kamm, kt));
  // Schwanz: drei aufgestellte Federn, beim Hahn länger
  const sl = (m.schwanz || 0.13) * g, st = [0.26 * g, -0.11 * g, SCHWANZ, 0.5];
  for (const [dx, dy] of [[0, 1], [0.035, 0.8], [-0.035, 0.8]]) teile.push(blatt([dx * g * 0.3, 0.24 * g, -0.1 * g], [dx * g * 0.3, 0.3 * g, -0.08 * g], [dx * g, 0.27 * g + sl * dy, -0.12 * g - sl * 0.75], F.schwanz || F.fell, st));
  // Flügel angelegt
  for (const s of [1, -1]) teile.push(kugel(0.02 * g, 0.06 * g, 0.1 * g, s * 0.08 * g, 0.24 * g, -0.01 * g, F.fluegel || F.fell, undefined, 6));
  for (let i = 0; i < 2; i++) {
    const x = (i ? -1 : 1) * 0.04 * g, teil = [0.15 * g, 0, BEIN, i * Math.PI];
    teile.push(stab([x, 0.16 * g, 0], [x, 0.012, 0], 0.011 * g, 0.008 * g, F.bein, teil, 4));
    teile.push(blatt([x - 0.03 * g, 0.006, 0.05 * g], [x + 0.03 * g, 0.006, 0.05 * g], [x, 0.012, -0.03 * g], F.bein, teil));
  }
  return verbinde(teile);
}

// --- Stockente, schwimmend (y = 0 ist die Wasserlinie): Rumpf, Hals, Kopf, Schnabel, Bürzel ---
export function baueEnte(m) {
  const F = m.farben, teile = [], kt = [0.06, 0.12, KOPF, 1];
  teile.push(kugel(0.1, 0.085, 0.2, 0, 0.035, 0, F.fell, undefined, 8));
  teile.push(kugel(0.085, 0.06, 0.13, 0, 0.03, 0.09, F.brust || F.fell, undefined, 7));
  teile.push(blatt([0.05, 0.08, -0.14], [-0.05, 0.08, -0.14], [0, 0.13, -0.27], F.schwanz || F.fell, [0.08, -0.14, SCHWANZ, 0.6]));
  teile.push(stab([0, 0.07, 0.13], [0, 0.19, 0.17], 0.042, 0.03, F.hals || F.kopf, kt, 6));
  teile.push(kugel(0.04, 0.042, 0.05, 0, 0.21, 0.18, F.kopf, kt, 7));
  teile.push(stab([0, 0.2, 0.21], [0, 0.185, 0.275], 0.02, 0.012, F.schnabel, kt, 4));
  for (const s of [1, -1]) teile.push(kugel(0.03, 0.055, 0.15, s * 0.085, 0.07, -0.03, F.fluegel || F.fell, undefined, 6));
  return verbinde(teile);
}

// --- Vogel im Flug (von unten gesehen): Rumpf, zwei Flügel aus je zwei Blättern, Schwanz. Spannweite 1 m ---
export function baueVogel() {
  const teile = [], f = 0xffffff;
  teile.push(kugel(0.045, 0.04, 0.2, 0, 0, 0, f, undefined, 6));
  teile.push(blatt([0.03, 0, -0.14], [-0.03, 0, -0.14], [0, 0, -0.33], f));
  teile.push(blatt([0.06, 0, -0.3], [-0.06, 0, -0.3], [0, 0, -0.14], f));
  for (const s of [1, -1]) {
    const t = [0, s * 0.04, FLUEGEL, 0];
    teile.push(blatt([s * 0.04, 0, 0.12], [s * 0.04, 0, -0.08], [s * 0.3, 0, 0.02], f, t));
    teile.push(blatt([s * 0.04, 0, 0.12], [s * 0.3, 0, 0.02], [s * 0.28, 0, 0.13], f, t));
    teile.push(blatt([s * 0.28, 0, 0.13], [s * 0.3, 0, 0.02], [s * 0.5, 0, -0.03], f, t));
  }
  return verbinde(teile);
}

// --- Shader: Drehung der Körperteile um ihr Gelenk. gang = (Phase, Ausschlag der Beine bzw. Flügel, Kopfwinkel,
//     Schwanzwinkel); bei Flügeln ist gang.z die Grundstellung (V-Haltung im Gleitflug) ---
const KOPFTEIL = /* glsl */`
attribute vec4 teil;
attribute vec4 gang;
vec3 tierDreh(vec3 p, float punkt) {
  float art = teil.z;
  if (art < 0.5) return p;
  if (art < 2.5) {
    float w = art < 1.5 ? gang.y * sin(gang.x + teil.w) : gang.z * teil.w;
    float c = cos(w), s = sin(w);
    vec2 g = teil.xy * punkt, d = p.yz - g;
    p.yz = g + vec2(c * d.x - s * d.y, s * d.x + c * d.y);
  } else if (art < 3.5) {
    float w = gang.w * teil.w, c = cos(w), s = sin(w), dz = p.z - teil.y * punkt;
    float x = c * p.x + s * dz;
    p.z = teil.y * punkt - s * p.x + c * dz; p.x = x;
  } else {
    float w = sign(teil.y) * (gang.y * sin(gang.x) + gang.z), c = cos(w), s = sin(w);
    vec2 g = vec2(teil.y, teil.x) * punkt, d = p.xy - g;
    p.xy = g + vec2(c * d.x - s * d.y, s * d.x + c * d.y);
  }
  return p;
}
`;
function haenge(shader) {
  shader.vertexShader = shader.vertexShader
    .replace('#include <common>', `#include <common>\n${KOPFTEIL}`)
    .replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\nobjectNormal = tierDreh(objectNormal, 0.0);')
    .replace('#include <begin_vertex>', '#include <begin_vertex>\ntransformed = tierDreh(transformed, 1.0);');
}
export function tierMaterial(optionen = {}) {
  const mat = new THREE.MeshLambertMaterial({ vertexColors: true, ...optionen });
  mat.onBeforeCompile = haenge;
  mat.customProgramCacheKey = () => 'tier';
  return mat;
}
export function tierTiefenMaterial() {
  const mat = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking });
  mat.onBeforeCompile = haenge;
  mat.customProgramCacheKey = () => 'tiertiefe';
  return mat;
}

// Instanzen einer Art: ein Netz, je Tier eine Matrix, ein Farbton und die vier Bewegungswerte
export function erzeugeHerde(geo, anzahl, { schatten = false, beidseitig = false } = {}) {
  const g = geo.clone();
  const gang = new THREE.InstancedBufferAttribute(new Float32Array(anzahl * 4), 4);
  gang.setUsage(THREE.DynamicDrawUsage);
  g.setAttribute('gang', gang);
  const netz = new THREE.InstancedMesh(g, tierMaterial(beidseitig ? { side: THREE.DoubleSide } : {}), anzahl);
  netz.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  netz.frustumCulled = false;       // (die Tiere einer Art stehen verstreut)
  netz.count = 0;
  netz.castShadow = schatten; netz.receiveShadow = false;
  if (schatten) netz.customDepthMaterial = tierTiefenMaterial();
  return { netz, gang };
}
