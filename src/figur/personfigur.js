// Personen mit dem Figurbau der Spielfigur (Mega-Auftrag 9.2 und 9.4): Bau der Figur einer Person in zwei Stufen
// (nah: volle Figur mit Fingern, Gesicht, Haarbüscheln und Stoff; mittel: dieselbe Figur auf der Stufe „einfach“, Haar
// als Kappe, alle Teile in einem Netz mit Knochen), Überblendung zwischen den Stufen (Bildpunkte nach einem festen Muster
// verwerfen; zwei Stufen zusammen decken jeden Bildpunkt genau einmal) und Übertragung der Haltung vom Gerüst der Person
// (src/dorf/bewohner.js, bewegt von src/dorf/bewegung.js und den Erweiterungen) auf die Figur.
//
// Das Gerüst hat die Maße der Figur (Hüfthöhe, Schultern, Armlängen; siehe baue in bewohner.js); die Gelenkwinkel gehen
// unverändert hinüber, die Beine folgen den Richtungen der Glieder des Gerüsts mit den Längen der Figur.
import * as THREE from 'three';
import { erzeugeFigur } from './figur.js';
import { STOFF_GLSL, stoffBiegung } from './stoff.js';
import { stoffMaterial, vergissMaterial, HAUT_UV } from './gestalt.js';

const weich = (t) => { const x = Math.max(0, Math.min(1, t)); return x * x * (3 - 2 * x); };

// ---------------------------------------------------------------------------------------------------------------
// Überblendung: uPersonBlende.x Anteil (0 … 1), .y Richtung (+1: sichtbar, wo das Muster unter dem Anteil liegt;
// −1: sichtbar, wo es darüber liegt). Muster: geordnete 4×4-Matrix (Bayer) in Bildschirmkoordinaten.
const BLENDE_GLSL = /* glsl */`
uniform vec2 uPersonBlende;
bool personVerwirft() {
  if (uPersonBlende.x >= 0.999 && uPersonBlende.y > 0.0) return false;
  ivec2 q = ivec2(mod(gl_FragCoord.xy, 4.0));
  int i = q.x + q.y * 4;
  float b[16] = float[16](0.0, 8.0, 2.0, 10.0, 12.0, 4.0, 14.0, 6.0, 3.0, 11.0, 1.0, 9.0, 15.0, 7.0, 13.0, 5.0);
  float m = (b[i] + 0.5) / 16.0;
  return uPersonBlende.y > 0.0 ? m >= uPersonBlende.x : m < uPersonBlende.x;
}
`;
// Hängt die Überblendung an ein Material (ein vorhandenes onBeforeCompile bleibt erhalten); u: { value: Vector2 }
export function mitBlende(material, u) {
  const vorher = material.onBeforeCompile, schluessel = material.customProgramCacheKey;
  const alterSchluessel = schluessel && schluessel !== THREE.Material.prototype.customProgramCacheKey ? schluessel.call(material) : '';
  material.onBeforeCompile = (sh, r) => {
    if (vorher) vorher.call(material, sh, r);
    sh.uniforms.uPersonBlende = u;
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', `#include <common>\n${BLENDE_GLSL}`)
      .replace('#include <clipping_planes_fragment>', '#include <clipping_planes_fragment>\n  if (personVerwirft()) discard;');
  };
  material.customProgramCacheKey = () => `${alterSchluessel}|person-blende`;
  material.userData.blende = u;
  material.needsUpdate = true;
  return material;
}

// ---------------------------------------------------------------------------------------------------------------
// Mimik (Mega-Auftrag 9.3): Verschiebung von Unterkiefer und Unterlippe (Mund öffnen), Brauen (heben) und Mundwinkeln
// (lächeln) im Vertex-Shader des Kopfes. aMimik: je Ecke die Verschiebung in Metern bei vollem Ausschlag (x Kiefer nach
// unten, y Brauen nach oben, z Mundwinkel nach oben und außen); uMimik: Ausschlag (0 … 1) je Bewegung.
const MIMIK_GLSL = /* glsl */`
attribute vec3 aMimik;
uniform vec3 uMimik;
`;
function mitMimik(material, u) {
  const vorher = material.onBeforeCompile, schluessel = material.customProgramCacheKey;
  const alterSchluessel = schluessel && schluessel !== THREE.Material.prototype.customProgramCacheKey ? schluessel.call(material) : '';
  material.onBeforeCompile = (sh, r) => {
    if (vorher) vorher.call(material, sh, r);
    sh.uniforms.uMimik = u;
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', `#include <common>\n${MIMIK_GLSL}`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
  transformed.y += -aMimik.x * uMimik.x + aMimik.y * uMimik.y + aMimik.z * uMimik.z;
  transformed.z -= 0.35 * aMimik.x * uMimik.x;
  transformed.x += sign(transformed.x) * 0.6 * aMimik.z * uMimik.z;`);
  };
  material.customProgramCacheKey = () => `${alterSchluessel}|person-mimik`;
  material.needsUpdate = true;
  return material;
}
// Gewichte der Mimik aus den Landmarken des Gesichts (gesicht.js: masse) für die Ecken des Kopfnetzes
export function mimikGewichte(geo, g, H) {
  const p = geo.attributes.position, n = p.count, a = new Float32Array(n * 3);
  const yM = g.mund, mw = g.mundBreite / 2, yA = g.augenHoehe, xA = g.augenAbstand / 2, yC = g.kinn;
  for (let i = 0; i < n; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i), ax = Math.abs(x);
    const vorn = weich(z / (0.03 * H));
    // Unterkiefer: alles unter der Mundspalte, nach unten zum Hals und seitlich zu den Ohren auslaufend
    const kiefer = weich((yM - y - 0.0001 * H) / (0.0005 * H)) * (1 - weich((yC - 0.012 * H - y) / (0.014 * H))) * (1 - weich((ax - 0.026 * H) / (0.016 * H))) * vorn;
    // Brauen: über den Augen (die Oberlider bleiben, ihr höchster Punkt liegt unter yA + 0,0085 H)
    const braue = weich((y - (yA + 0.0088 * H)) / (0.0025 * H)) * (1 - weich((y - (yA + 0.026 * H)) / (0.012 * H))) * Math.exp(-(((ax - xA) / (0.017 * H)) ** 2)) * vorn;
    // Mundwinkel
    const winkel = Math.exp(-(((ax - mw) / (0.0055 * H)) ** 2) - (((y - yM) / (0.006 * H)) ** 2)) * vorn;
    a[i * 3] = 0.0042 * H * kiefer; a[i * 3 + 1] = 0.0019 * H * braue; a[i * 3 + 2] = 0.0013 * H * winkel;
  }
  return new THREE.BufferAttribute(a, 3);
}

// ---------------------------------------------------------------------------------------------------------------
// Stoff im verschmolzenen Netz der mittleren Stufe: das Gewand folgt den Beinen wie bei der vollen Figur (stoff.js),
// nur für die Ecken des Gewands (aStoff = 1). Die Lagen der Beine stehen im Raum des Rumpfs; die Ecken des Netzes im
// Raum der Wurzel (Ruhelage), der Rumpf liegt dort um uStoffY höher.
function mitStoff(material, u) {
  const vorher = material.onBeforeCompile, schluessel = material.customProgramCacheKey;
  const alterSchluessel = schluessel && schluessel !== THREE.Material.prototype.customProgramCacheKey ? schluessel.call(material) : '';
  material.onBeforeCompile = (sh, r) => {
    if (vorher) vorher.call(material, sh, r);
    Object.assign(sh.uniforms, u);
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', `#include <common>\n${STOFF_GLSL}\nattribute float aStoff;\nuniform float uStoffY;`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
  if (aStoff > 0.5) { vec3 lok = transformed - vec3(0.0, uStoffY, 0.0); transformed += stoffVersatz(lok); }`);
  };
  material.customProgramCacheKey = () => `${alterSchluessel}|person-stoff`;
  material.needsUpdate = true;
  return material;
}

// ---------------------------------------------------------------------------------------------------------------
// Figur einer Person bauen. m: Gerüst (bewohner.js, mit m.person = { merkmale, kleidung, person }); art: 'nah' | 'mittel';
// stufe: Grafikstufe der nahen Figur. innenlicht: Funktion, die ein Material für Innenräume einrichtet (Gasthaus), oder null.
export function bauePerson(m, art, stufe, innenlicht = null) {
  const { merkmale, kleidung, person } = m.person;
  const nah = art === 'nah';
  const F = erzeugeFigur(merkmale, kleidung, [], { stufe: nah ? stufe : 'einfach', person, ohneBueschel: !nah });
  const H = F.masse.groesse;
  const gruppe = new THREE.Group();
  gruppe.name = `person-${art}`;
  gruppe.add(F.wurzel, F.beinGruppe);
  F.stelleHin();
  const blende = { value: new THREE.Vector2(1, 1) }, mimik = { value: new THREE.Vector3() };
  const P = { F, art, stufe: nah ? stufe : 'einfach', gruppe, blende, mimik, H, netze: [], schatten: null, kopfNetz: null, netz: null, stoff: null, verschmolzen: [] };
  if (nah) {
    // (Zeichenaufrufe sparen: Beine, Oberarme, Kopfbedeckung und Zöpfe in einem Netz mit Knochen; Kopf (Lider, Mimik),
    // Unterarme (Finger), Rumpf (Stoffsimulation) und Haar bleiben eigene Netze)
    beinKnoten(F);
    const fest = [];
    P.gruppe.traverse((o) => { if (o.isMesh && (/^bein-/.test(o.parent.name) || o.name === 'oberarm' || o.name === '' && o.parent && F.arme.some((a) => a.schulter === o.parent) || /^kopf-|^zoepfe$|^kapuze$/.test(o.name))) fest.push(o); });
    if (fest.length) verschmelzeTeile(P, fest, false, innenlicht, 'person-glieder');
    const materialien = new Set();
    F.wurzel.traverse((o) => { if (o.isMesh) { materialien.add(o.material); P.netze.push(o); } });
    F.beinGruppe.traverse((o) => { if (o.isMesh) { materialien.add(o.material); P.netze.push(o); } });
    // Kopf: Mimik im Shader (eigene Gewichte je Ecke)
    P.kopfNetz = P.netze.find((o) => o.name === 'kopf') || null;
    if (P.kopfNetz) {
      P.kopfNetz.geometry.setAttribute('aMimik', mimikGewichte(P.kopfNetz.geometry, F.details.gesicht, H));
      mitMimik(P.kopfNetz.material, mimik);
    }
    for (const x of materialien) { if (P.verschmolzen.some((v) => v.material === x)) continue; if (innenlicht) innenlicht(x); mitBlende(x, blende); }
    P.schatten = (an) => { for (const o of P.netze) o.castShadow = an && o.userData.schatten0 !== false; };
    // (Ruheform des Gewandsaums: Normalen dazu, für das Ende der Stoffsimulation beim Sitzen)
    { const r = F.rock && F.rock.userData.rock; if (r) r.ruheNormalen = F.rock.geometry.attributes.normal.array.slice((r.start || 0) * 3, ((r.start || 0) + r.anzahl) * 3); }
    for (const o of P.netze) o.userData.schatten0 = o.castShadow;
  } else verschmelzeFigur(P, innenlicht);
  P.entsorge = () => {
    gruppe.removeFromParent();
    for (const v of P.verschmolzen) { v.geometry.dispose(); vergissMaterial(v.material); v.material.dispose(); if (v.skeleton) v.skeleton.dispose(); }
    P.verschmolzen.length = 0;
    F.entsorge();
  };
  return P;
}

// Teile der Figur zu einem Netz mit Knochen zusammenfassen (ein Zeichenaufruf). Knochen sind die Gruppen, an denen die
// Netze hängen; die Glieder der Beine (eigene Netze in Weltlage) werden durch leere Knoten an ihrer Stelle ersetzt, die
// die Beinanimation weiter stellt. Farben der Materialien gehen in die Eckfarben, Teile ohne Stoffmuster bekommen den
// neutralen Punkt der Kachel. netze: die Netze; mitStoffMaske: Ecken des Gewands bekommen aStoff = 1 (mittlere Stufe).
const WEISS = 0xffffff;
function beinKnoten(F) {
  for (const b of F.beine) for (const k of ['ober', 'unter', 'fuss']) {
    const netz = b[k];
    if (!netz.isMesh) continue;
    const knoten = new THREE.Object3D();
    knoten.name = `bein-${k}`;
    knoten.rotation.order = netz.rotation.order;
    knoten.position.copy(netz.position); knoten.quaternion.copy(netz.quaternion); knoten.scale.copy(netz.scale);
    netz.parent.add(knoten);
    netz.removeFromParent();
    knoten.add(netz); netz.position.set(0, 0, 0); netz.quaternion.identity(); netz.scale.set(1, 1, 1);
    b[k] = knoten;
  }
}
function verschmelzeTeile(P, netze, mitStoffMaske, innenlicht, name) {
  const F = P.F;
  P.gruppe.updateMatrixWorld(true);
  const farbe = new THREE.Color();
  const knochen = [], index = new Map(), teile = [];
  for (const n of netze) {
    const k = n.parent;
    if (!index.has(k)) { index.set(k, knochen.length); knochen.push(k); }
    const geo = n.geometry.index ? n.geometry.toNonIndexed() : n.geometry.clone();
    geo.applyMatrix4(n.matrixWorld);       // (Gruppe und Wurzel stehen beim Bau im Ursprung: Weltlage = Ruhelage)
    const anzahl = geo.attributes.position.count, si = new Uint16Array(anzahl * 4), sw = new Float32Array(anzahl * 4), b = index.get(k);
    for (let i = 0; i < anzahl; i++) { si[i * 4] = b; sw[i * 4] = 1; }
    geo.setAttribute('skinIndex', new THREE.BufferAttribute(si, 4));
    geo.setAttribute('skinWeight', new THREE.BufferAttribute(sw, 4));
    // (Mega-Auftrag N3: Netze mit gemalter Textur, etwa die Kasel, behalten in der mittleren Stufe ihre Grundfarbe)
    if (n.material.userData.mittelFarbe !== undefined) farbe.set(n.material.userData.mittelFarbe); else farbe.copy(n.material.color);
    if (!geo.attributes.color) geo.setAttribute('color', new THREE.BufferAttribute(new Float32Array(anzahl * 3).fill(1), 3));
    const c = geo.attributes.color;
    for (let i = 0; i < anzahl; i++) c.setXYZ(i, c.getX(i) * farbe.r, c.getY(i) * farbe.g, c.getZ(i) * farbe.b);
    if (!geo.attributes.uv) geo.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(anzahl * 2), 2));
    if (!n.material.userData.stoff || n.material.userData.stoff === 'kette') { const uv = geo.attributes.uv; for (let i = 0; i < anzahl; i++) uv.setXY(i, HAUT_UV[0], HAUT_UV[1]); }
    geo.setAttribute('aStoff', new THREE.BufferAttribute(new Float32Array(anzahl).fill(mitStoffMaske && n === F.rock ? 1 : 0), 1));
    for (const a of Object.keys(geo.attributes)) if (!['position', 'normal', 'uv', 'color', 'skinIndex', 'skinWeight', 'aStoff'].includes(a)) geo.deleteAttribute(a);
    if (!geo.attributes.normal) geo.computeVertexNormals();
    teile.push(geo);
    n.removeFromParent();
  }
  const geo = fuegeAlle(teile);
  const mat = stoffMaterial(WEISS, 'wolle', { side: THREE.DoubleSide });
  let u = null;
  if (mitStoffMaske) {
    // Stoff: Werte wie beim Gewand der vollen Figur (figur.js: oben, voll, Stärke, Breite des Übergangs)
    const e = F.stoff.eintraege.find((x) => x.netz === F.rock);
    u = {
      uStoffH: { value: [new THREE.Vector3(), new THREE.Vector3()] }, uStoffK: { value: [new THREE.Vector3(), new THREE.Vector3()] }, uStoffA: { value: [new THREE.Vector3(), new THREE.Vector3()] },
      uStoffP: { value: e ? e.u.uStoffP.value.clone() : new THREE.Vector4(0.9, 0, -0.1, 0) }, uStoffQ: { value: e ? e.u.uStoffQ.value.clone() : new THREE.Vector2(0.06, 0) },
      uStoffR: { value: new THREE.Vector4(0, 1e3, 1e3 + 1, 0) }, uStoffY: { value: F.masse.huefte },
      uStoffB: { value: 0 }, uStoffM: { value: [new THREE.Matrix3(), new THREE.Matrix3()] }, uStoffN: { value: [new THREE.Matrix3(), new THREE.Matrix3()] },
      uStoffT: { value: e ? e.u.uStoffT.value : 0.05 },
    };
    mitStoff(mat, u);
  }
  if (innenlicht) innenlicht(mat);
  mitBlende(mat, P.blende);
  const netz = new THREE.SkinnedMesh(geo, mat);
  netz.name = name; netz.castShadow = true; netz.frustumCulled = false;
  F.wurzel.add(netz);
  netz.updateMatrixWorld(true);
  netz.bind(new THREE.Skeleton(knochen), netz.matrixWorld);
  P.verschmolzen.push(netz);
  return { netz, u };
}
// Mittlere Stufe: alle Netze in einem
function verschmelzeFigur(P, innenlicht) {
  const F = P.F;
  beinKnoten(F);
  const netze = [];
  P.gruppe.traverse((o) => { if (o.isMesh) netze.push(o); });
  const { netz, u } = verschmelzeTeile(P, netze, true, innenlicht, 'person-mittel');
  P.netz = netz; P.stoff = u; P.netze = [netz];
  P.schatten = (an) => { netz.castShadow = an; };
}
// Nicht indizierte Teile mit gleichen Merkmalen aneinanderhängen
function fuegeAlle(teile) {
  const aus = new THREE.BufferGeometry();
  for (const name of ['position', 'normal', 'uv', 'color', 'skinIndex', 'skinWeight', 'aStoff']) {
    const breite = teile[0].attributes[name].itemSize, ganz = name === 'skinIndex';
    let n = 0;
    for (const t of teile) n += t.attributes[name].count;
    const a = ganz ? new Uint16Array(n * breite) : new Float32Array(n * breite);
    let o = 0;
    for (const t of teile) {
      const q = t.attributes[name], get = [(i) => q.getX(i), (i) => q.getY(i), (i) => q.getZ(i), (i) => q.getW(i)];
      for (let i = 0; i < q.count; i++) for (let k = 0; k < breite; k++) a[o++] = k < q.itemSize ? get[k](i) : 1;
    }
    aus.setAttribute(name, new THREE.BufferAttribute(a, breite));
  }
  for (const t of teile) t.dispose();
  aus.computeBoundingSphere();
  return aus;
}

// ---------------------------------------------------------------------------------------------------------------
// Haltung vom Gerüst m auf die Figur P.F übertragen. boden(x, z): Höhe des Bodens (Gelände oder Fußboden im Haus).
const UNTEN = new THREE.Vector3(0, -1, 0), V1 = new THREE.Vector3(), V2 = new THREE.Vector3(), V3 = new THREE.Vector3();
const HP = new THREE.Vector3(), KN = new THREE.Vector3(), AN = new THREE.Vector3(), RH = new THREE.Vector3(), RA = new THREE.Vector3();
const VORN = new THREE.Vector3(), BX = new THREE.Vector3(), BY = new THREE.Vector3(), BZ = new THREE.Vector3(), M4 = new THREE.Matrix4();
const QA = new THREE.Quaternion(), QB = new THREE.Quaternion(), QK = new THREE.Quaternion(), EU = new THREE.Euler();
// Glied von a nach b ausrichten: −y längs, +z zur Vorderseite (vorn, senkrecht zum Glied gemacht)
function richte(o, a, b, vorn) {
  BY.subVectors(a, b).normalize();
  BZ.copy(vorn).addScaledVector(BY, -vorn.dot(BY));
  if (BZ.lengthSq() < 1e-8) BZ.set(0, 0, 1).addScaledVector(BY, -BY.z);
  BZ.normalize();
  BX.crossVectors(BY, BZ).normalize();
  o.position.copy(a);
  o.quaternion.setFromRotationMatrix(M4.makeBasis(BX, BY, BZ));
}
export function stellePerson(P, m, boden) {
  const F = P.F, M = F.masse, s = m.wurzel.scale.x;
  m.wurzel.updateMatrixWorld(true);
  F.wurzel.position.copy(m.wurzel.position);
  F.wurzel.quaternion.copy(m.wurzel.quaternion);
  // Becken und Oberkörper: rumpf = Becken des Gerüsts (Hub, Drehung, Rollen) mal Oberkörper (Neigung, Drehung, Seite)
  F.rumpf.position.set(0, M.huefte + m.koerper.position.y * s, 0);
  F.rumpf.quaternion.copy(m.koerper.quaternion);
  if (m.ober) F.rumpf.quaternion.multiply(m.ober.quaternion);
  F.schultergurt.rotation.set(0, 0, 0);
  F.stoff.setzeDrehung(0);
  // Kopf
  F.kopf.quaternion.copy(m.kopf.quaternion);
  const ky0 = m.kopf.userData.y0 !== undefined ? m.kopf.userData.y0 : m.kopf.position.y;
  F.kopf.position.y = F.kopf.userData.y0 - (ky0 - m.kopf.position.y) * s;
  // Arme: links (seite +1) aus m.arme[1], rechts aus m.arme[0]; ohne Ellbogen im Gerüst leicht gebeugt
  for (const a of F.arme) {
    const i = a.seite > 0 ? 1 : 0;
    a.schulter.quaternion.copy(m.arme[i].quaternion);
    const e = m.ellbogen && m.ellbogen[i];
    if (e) a.ellbogen.quaternion.copy(e.quaternion); else a.ellbogen.rotation.set(-0.12, 0, 0);
  }
  if (F.manipel) haengeManipel(F);
  // Beine: Hüftpunkte am Becken des Gerüsts (Breite der Figur), Richtung von Ober- und Unterschenkel aus dem Gerüst,
  // Längen der Figur; der Knöchel bleibt über dem Boden (dann beugt sich das Knie)
  const liegt = Math.abs(m.wurzel.rotation.x) > 0.3;
  VORN.set(0, 0, 1).applyQuaternion(m.wurzel.quaternion);
  for (const b of F.beine) {
    const i = b.seite > 0 ? 1 : 0, rb = m.beine[i];
    HP.set((b.seite * M.hueftBreite) / s, 0.92, 0).applyMatrix4(m.koerper.matrixWorld);
    // Richtungen der Glieder des Gerüsts
    rb.ober.getWorldQuaternion(QA); rb.unter.getWorldQuaternion(QB);
    V1.copy(UNTEN).applyQuaternion(QA); V2.copy(UNTEN).applyQuaternion(QB);
    // Ziel des Knöchels: wie beim Gerüst (Knöchel 0,42 unter dem Knie), auf die Beinlänge der Figur gebracht
    RH.copy(V1).multiplyScalar(0.46).addScaledVector(V2, 0.42);
    const lang = RH.length() / 0.88;          // 1 = gestreckt
    AN.copy(HP).addScaledVector(RH.normalize(), (M.huefte - M.knoechel) * Math.min(1, lang));
    if (!liegt && boden) { const by = boden(AN.x, AN.z) + M.knoechel * 0.98; if (AN.y < by) AN.y = by; }
    // Knie: zwei Glieder (Oberschenkel, Unterschenkel), gebeugt zur Seite des Knies im Gerüst (sonst nach vorn)
    const a = M.oberschenkel, c = M.unterschenkel;
    V3.subVectors(AN, HP);
    let d = V3.length();
    if (d < 1e-4) { V3.copy(UNTEN); d = 1e-4; } else V3.multiplyScalar(1 / d);
    d = Math.min(Math.max(d, 0.12), (a + c) * 0.999);
    AN.copy(HP).addScaledVector(V3, d);
    const cosH = Math.max(-1, Math.min(1, (a * a + d * d - c * c) / (2 * a * d))), sinH = Math.sqrt(1 - cosH * cosH);
    // Seite des Knies: Knie des Gerüsts gegenüber der Linie Hüfte–Knöchel, sonst Blickrichtung
    RA.copy(V1).sub(V3.clone().multiplyScalar(V1.dot(V3)));
    if (RA.lengthSq() < 1e-5) RA.copy(VORN).addScaledVector(V3, -VORN.dot(V3));
    if (RA.lengthSq() < 1e-8) RA.set(0, 0, 1);
    RA.normalize();
    KN.copy(HP).addScaledVector(V3, a * cosH).addScaledVector(RA, a * sinH);
    // Vorderseite der Glieder: zur Seite des Knies (Kniescheibe vorn)
    richte(b.ober, HP, KN, RA);
    b.ober.scale.y = M.oberschenkel;
    richte(b.unter, KN, AN, RA);
    b.unter.scale.y = M.unterschenkel;
    // Fuß: Lage des Unterschenkels im Gerüst (der Schuh sitzt dort fest daran)
    b.fuss.position.copy(AN);
    b.fuss.quaternion.copy(QB);
  }
}

// Manipel (Mega-Auftrag N3): Die beiden Enden hängen lotrecht zu beiden Seiten des Unterarms. Liegt der Unterarm flach,
// fallen sie links und rechts über ihn; hängt er fast lotrecht, liegen sie vor und hinter ihm.
const MX = new THREE.Vector3(), MY = new THREE.Vector3(0, 1, 0), MZ = new THREE.Vector3(), MQ = new THREE.Quaternion(), MM = new THREE.Matrix4(), MS = new THREE.Vector3();
export function haengeManipel(F) {
  const g = F.manipel, el = g.parent;
  F.wurzel.updateMatrixWorld(true);
  MX.set(0, -1, 0).transformDirection(el.matrixWorld);
  const quer = Math.sqrt(MX.x * MX.x + MX.z * MX.z), w = weich((quer - 0.15) / 0.25);
  MS.set(1, 0, 0).transformDirection(F.wurzel.matrixWorld);
  MX.set(MX.x * w + MS.x * (1 - w), 0, MX.z * w + MS.z * (1 - w));
  if (MX.lengthSq() < 1e-6) MX.copy(MS).setY(0);
  MX.normalize();
  MZ.crossVectors(MX, MY).normalize();
  MM.makeBasis(MX, MY, MZ);
  MQ.setFromRotationMatrix(MM);
  el.getWorldQuaternion(QA);
  g.quaternion.copy(QA.invert().multiply(MQ));
  g.updateMatrixWorld(true);
}

// Gewand der mittleren Stufe: Lage der Beine in den Raum des Rumpfs (wie stoff.js aktualisiere)
const INV = new THREE.Matrix4();
export function stoffMittel(P) {
  if (!P.stoff) return;
  const F = P.F;
  F.rumpf.updateWorldMatrix(true, false);
  INV.copy(F.rumpf.matrixWorld).invert();
  F.beinGruppe.updateWorldMatrix(true, false);
  for (let i = 0; i < 2; i++) {
    const b = F.beine[i];
    P.stoff.uStoffH.value[i].copy(b.ober.position).applyMatrix4(F.beinGruppe.matrixWorld).applyMatrix4(INV);
    P.stoff.uStoffK.value[i].copy(b.unter.position).applyMatrix4(F.beinGruppe.matrixWorld).applyMatrix4(INV);
    P.stoff.uStoffA.value[i].copy(b.fuss.position).applyMatrix4(F.beinGruppe.matrixWorld).applyMatrix4(INV);
  }
  stoffBiegung(P.stoff);
}
