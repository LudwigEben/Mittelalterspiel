// Vergleich in der Figurenwerkstatt: Kopf aus den gemeinfreien Grunddaten von MakeHuman (CC0 1.0) statt des Kopfes der
// Spielfigur. Nur hier, das Spiel verwendet ihn nicht. Er folgt demselben Blick, Lidschlag und derselben Miene. Haar und
// Kopfbedeckung bleiben die der Figur, Bärte fehlen. Daten: werkzeuge/werkstatt/freier-kopf.mjs.
import * as THREE from 'three';
import { HAUTTOENE, HAARFARBEN } from '../daten/aussehen.js';
import { FREIER_KOPF as W } from './einrichtung.js';

const ADRESSE = `${import.meta.env.BASE_URL}medien/modelle/kopf-makehuman.json`;
const REGUNGEN = ['lid', 'mund', 'laecheln', 'brauen', 'brauenTief'];
const farbe = (tafel, id) => new THREE.Color((tafel[id] || Object.values(tafel)[0]).farbe);

function haut(brauen) {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.62 });
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uBraue = { value: brauen };
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vRuhe;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvRuhe = position;');
    // Brauen als gemalter Bogen (die Grunddaten enthalten keine), Maße als Anteil der Körpergröße
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vRuhe;\nuniform vec3 uBraue;').replace('#include <color_fragment>', `#include <color_fragment>
  { float t = (abs(vRuhe.x) - ${W.braue.innen}) / ${W.braue.lang};
    float mitte = ${W.braue.hoehe} + ${W.braue.bogen} * (1.0 - pow(abs(t - 0.62) / 0.62, 2.0));
    float dick = ${W.braue.dick} * (1.0 - 0.65 * clamp(t, 0.0, 1.0));
    float b = smoothstep(1.0, 0.35, abs(vRuhe.y - mitte) / dick) * smoothstep(-0.03, 0.12, t) * smoothstep(1.05, 0.8, t) * step(0.02, vRuhe.z);
    diffuseColor.rgb = mix(diffuseColor.rgb, uBraue, 0.85 * b);
    // Kopfhaut unter dem Haar in Haarfarbe (sonst schiene sie zwischen Haar und Schläfe durch)
    float ansatz = mix(0.034, -0.03, smoothstep(0.036, -0.01, vRuhe.z));
    diffuseColor.rgb = mix(diffuseColor.rgb, uBraue, 0.9 * smoothstep(-0.003, 0.004, vRuhe.y - ansatz) * smoothstep(0.047, 0.044, abs(vRuhe.x))); }`);
  };
  m.customProgramCacheKey = () => 'freier-kopf';
  return m;
}
// Augapfel mit Iris und Pupille als Eckenfarben (Blick nach +z)
function augapfel(r) {
  const g = new THREE.SphereGeometry(r, 32, 40); g.rotateX(Math.PI / 2);
  const p = g.attributes.position, c = new Float32Array(p.count * 3), f = new THREE.Color();
  for (let i = 0; i < p.count; i++) {
    const w = Math.acos(Math.max(-1, Math.min(1, p.getZ(i) / r)));
    f.set(w < W.pupille ? 0x0b0806 : w < W.iris ? W.irisfarbe : W.weiss).toArray(c, i * 3);
  }
  g.setAttribute('color', new THREE.BufferAttribute(c, 3));
  return g;
}

export function erzeugeFreienKopf(melde) {
  let daten = null, laedt = null, an = false, stand = null;
  const lade = () => (laedt ||= fetch(ADRESSE).then((a) => { if (!a.ok) throw new Error(`Datei nicht erreichbar (${a.status})`); return a.json(); }).then((d) => { daten = d; }).catch((e) => { laedt = null; throw e; }));
  function baue(figur, merkmale) {
    const e = daten.einheit, n = daten.ecken.length / 3, geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(daten.ecken.map((v) => v * e), 3));
    geo.setIndex(daten.dreiecke); geo.computeVertexNormals();
    const ton = farbe(HAUTTOENE, merkmale.haut), lippe = ton.clone().lerp(new THREE.Color(W.lippe), W.lippeAnteil), f = new THREE.Color(), farben = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) ton.toArray(farben, i * 3);
    for (let i = 0; i < daten.lippen.length; i += 2) f.copy(ton).lerp(lippe, daten.lippen[i + 1] / 9).toArray(farben, daten.lippen[i] * 3);
    geo.setAttribute('color', new THREE.BufferAttribute(farben, 3));
    geo.morphTargetsRelative = true;
    geo.morphAttributes.position = REGUNGEN.map((k) => {
      const a = new Float32Array(n * 3), l = daten.regungen[k];
      for (let i = 0; i < l.length; i += 4) for (let q = 0; q < 3; q++) a[l[i] * 3 + q] = l[i + 1 + q] * e;
      return new THREE.BufferAttribute(a, 3);
    });
    const gruppe = new THREE.Group(), netz = new THREE.Mesh(geo, haut(farbe(HAARFARBEN, merkmale.haarfarbe).multiplyScalar(0.7)));
    netz.castShadow = netz.receiveShadow = true; netz.frustumCulled = false; netz.name = 'freier-kopf';
    gruppe.add(netz);
    const augenMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.12 });
    const augen = daten.augen.map(([x, y, z, r]) => { const a = new THREE.Mesh(augapfel(r * e), augenMat); a.position.set(x * e, y * e, z * e); a.receiveShadow = true; gruppe.add(a); return a; });
    const H = figur.masse.groesse;
    gruppe.scale.set(H * W.mass[0], H * W.mass[1], H * W.mass[2]); gruppe.position.set(0, H * W.lage[1], H * W.lage[2]);
    return { gruppe, netz, augen, entsorge() { geo.dispose(); netz.material.dispose(); augenMat.dispose(); for (const a of augen) a.geometry.dispose(); } };
  }
  function loese() {
    if (!stand) return;
    const { figur, eigen, lider, augen, k } = stand;
    figur.kopf.remove(k.gruppe); k.entsorge(); eigen.visible = true; figur.lider = lider; figur.augen = augen; stand = null;
  }
  // nach jedem Neubau der Figur und beim Umschalten
  function wende(figur, merkmale) {
    loese();
    if (!an || !daten) return;
    const eigen = figur.kopf.children.find((c) => c.name === 'kopf' || c.userData.name === 'kopf') || figur.kopf.children[0], k = baue(figur, merkmale), { lider, augen } = figur;
    eigen.visible = false; figur.kopf.add(k.gruppe);
    figur.lider = { ...lider, setze: (t) => { k.netz.morphTargetInfluences[0] = t; } };
    figur.augen = { ...augen, setze: (gier, nick) => { for (const a of k.augen) a.rotation.set(-nick, gier, 0, 'YXZ'); } };
    stand = { figur, eigen, lider, augen, k };
  }
  return {
    get an() { return an; }, get geladen() { return !!stand; },
    async schalte(w, figur, merkmale) {
      an = w;
      if (an && !daten) try { await lade(); } catch (e) { an = false; melde(e.message); }
      wende(figur(), merkmale());
    },
    wende,
    schritt() {
      if (!stand || !stand.figur.mimik) return;
      const m = stand.figur.mimik.value, i = stand.k.netz.morphTargetInfluences;
      i[1] = Math.max(0, m.x) * W.mund; i[2] = Math.max(0, m.z) * W.laecheln; i[3] = Math.max(0, m.y) * W.brauen; i[4] = Math.max(0, -m.y) * W.brauen;
    },
  };
}
