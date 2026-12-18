// Bewegliche Dinge im Gasthaus (Nebenzweig gasthaus, Etappe G2): Becher, Krüge, Glas, Löffel, Tuch, Schale, Brettchen,
// Münzen, Schlägel. Ein Ding liegt frei an einem Ort (Gebäudekoordinaten) oder in einer Hand; dann folgt es der Hand
// in jedem Bild (Lage aus der Hand der Figur und einem Griffversatz je Art, Drehung nach der Blickrichtung der Figur
// und einer Neigung zum Trinken oder Gießen). So greift keine Hand ins Leere und kein Gefäß schwebt neben der Hand.
// Flüssigkeit: eine Scheibe im Gefäß, deren Höhe dem Füllstand folgt (beim starken Neigen verborgen).
import * as THREE from 'three';
import { fuege, faerbe } from '../figur/gestalt.js';
import * as F from './formen.js';

const WEISS = 0xffffff, P = Math.PI;
const glatt = (geo) => {
  if (!geo.attributes.uv) geo.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(geo.attributes.position.count * 2), 2));
  const uv = geo.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, 0.27, 0.27);
  return geo;
};
const farbig = (geo, hex, hell = 1) => faerbe(glatt(geo.index ? geo.toNonIndexed() : geo), hex, WEISS, hell);

// Formen je Art: Ursprung in der Mitte des Bodens, y nach oben; „vorn“ (+z) zeigt von der haltenden Figur weg.
// innen: { r, y0, y1 } für die Flüssigkeit (Radius, Boden und Rand innen)
const FORM = {
  becher: () => ({ teile: [farbig(F.becher(0.1), 0x9c6a4c, 0.95)], innen: { r: 0.031, y0: 0.016, y1: 0.088 } }),
  becherGrau: () => ({ teile: [farbig(F.becher(0.11), 0x77706a, 1.0)], innen: { r: 0.032, y0: 0.017, y1: 0.097 } }),
  daube: () => ({ teile: [farbig(F.becher(0.1, true), 0x8a6a46, 1.05), farbig(new THREE.TorusGeometry(0.0385, 0.0035, 3, 10).rotateX(P / 2).translate(0, 0.02, 0), 0x4a3a2a), farbig(new THREE.TorusGeometry(0.04, 0.0035, 3, 10).rotateX(P / 2).translate(0, 0.08, 0), 0x4a3a2a)], innen: { r: 0.031, y0: 0.013, y1: 0.09 } }),
  glas: () => ({ teile: F.rippenbecher(0.12).map((g) => glatt(g.index ? g.toNonIndexed() : g)), glas: true, innen: { r: 0.03, y0: 0.032, y1: 0.105 } }),
  krug: () => ({ teile: F.krug(0.24).map((g) => farbig(g, 0x9c6a4c, 0.9)), innen: { r: 0.06, y0: 0.02, y1: 0.2 }, henkel: [0.125, 0.155] }),
  metkrug: () => ({ teile: F.krug(0.22).map((g) => farbig(g, 0x84725c, 1.0)), innen: { r: 0.055, y0: 0.02, y1: 0.18 }, henkel: [0.115, 0.142] }),
  weinkrug: () => ({ teile: F.krug(0.25).map((g) => farbig(g, 0x6e5a4a, 0.95)), innen: { r: 0.062, y0: 0.02, y1: 0.21 }, henkel: [0.13, 0.162] }),
  tuch: () => ({ teile: [farbig(F.box(0.2, 0.012, 0.14, 0, 0.006, 0), 0xcfc6b0, 0.95), farbig(F.box(0.06, 0.03, 0.12, 0, 0.02, 0.01), 0xc2b8a0, 0.95)] }),
  // Löffel: Stiel vom Griff (Ursprung) nach vorn, Laffe vorn
  loeffel: () => ({ teile: [farbig(F.box(0.011, 0.008, 0.13, 0, 0, 0.055), 0xa8865c), farbig(F.kugel(0.022, 0, 0.006, 0.14, 0.9, 0.35, 1.25, 7, 4), 0xa8865c)] }),
  kelle: () => ({ teile: [farbig(F.box(0.016, 0.012, 0.5, 0, 0, 0.23), 0x8a6a46), farbig(new THREE.SphereGeometry(0.045, 8, 5, 0, 2 * P, P / 2, P / 2).translate(0, 0.035, 0.5), 0x8a6a46)] }),
  schale: () => ({ teile: [farbig(F.schale(0.085), 0xa8865c, 0.95)], innen: { r: 0.07, y0: 0.012, y1: 0.03 } }),
  brett: () => ({ teile: [farbig(F.brettchen(), 0xb08a5c, 1.0)] }),
  brot: () => ({ teile: [farbig(F.kugel(0.05, 0, 0.022, 0, 1, 0.55, 0.8, 8, 5), 0x9a6a36)] }),
  kaese: () => ({ teile: [farbig(new THREE.CylinderGeometry(0.06, 0.06, 0.04, 8, 1, false, 0, 1.1).translate(0, 0.02, 0), 0xd9c27a)] }),
  fisch: () => ({ teile: [farbig(F.kugel(0.03, 0, 0.018, 0, 3.0, 0.6, 1, 8, 5), 0x8a6a3a), farbig(new THREE.ConeGeometry(0.025, 0.04, 4).rotateZ(-P / 2).scale(1, 1, 0.3).translate(-0.1, 0.018, 0), 0x6a4a2a)] }),
  muenze: () => ({ teile: [farbig(F.walze(0.011, 0.011, 0.002, 0, 0.001, 0, 8), 0xb8b4a8, 1.1)] }),
  beutel: () => ({ teile: [farbig(F.drehkoerper([[0, 0], [0.05, 0.005], [0.06, 0.04], [0.035, 0.08], [0.018, 0.09], [0.025, 0.11], [0, 0.11]], 8), 0x6a4a30)] }),
  schlaegel: () => ({ teile: [farbig(F.box(0.025, 0.025, 0.3, 0, 0, 0.12), 0x8a6a46), farbig(F.walze(0.045, 0.045, 0.13, 0, 0, 0, 8).rotateZ(P / 2).translate(0, 0, 0.29), 0x6e5438)] }),
};
// Griff je Art (für die rechte Hand; links wird x gespiegelt): Lage des Ursprungs relativ zur Hand im Rahmen der
// Figur (x nach links, y nach oben, z nach vorn), wenn das Ding aufrecht gehalten wird
const GRIFF = {
  becher: [0.047, -0.05, 0.0], becherGrau: [0.047, -0.055, 0.0], daube: [0.047, -0.05, 0.0], glas: [0.045, -0.042, 0.0],
  krug: [0.14, -0.155, 0.0], metkrug: [0.13, -0.142, 0.0], weinkrug: [0.145, -0.162, 0.0],
  tuch: [0.0, -0.03, 0.03], loeffel: [0.0, -0.004, 0.0], kelle: [0.0, -0.006, 0.0], schale: [0.0, 0.028, 0.02], brett: [0.07, -0.012, 0.05],
  brot: [0.0, -0.02, 0.025], kaese: [0.0, -0.02, 0.025], fisch: [0.0, -0.015, 0.03], muenze: [0.0, -0.012, 0.02], beutel: [0.0, -0.07, 0.03],
  schlaegel: [0.0, 0.0, 0.0],
};
export const GRIFF_VERSATZ = GRIFF;

// material: Lambert mit Eckfarben (wie die Leute); glas: durchscheinendes Material des Hauses
export function erzeugeDinge({ haus, material, glas, fluessigkeit }) {
  const gruppe = new THREE.Group();
  gruppe.name = 'gasthaus-dinge';
  const liste = [];
  const scheibe = new THREE.CircleGeometry(1, 12).rotateX(-P / 2);
  const q = new THREE.Quaternion(), q2 = new THREE.Quaternion(), e = new THREE.Euler(0, 0, 0, 'YXZ'), v = new THREE.Vector3(), w = new THREE.Vector3();

  // art, ort { x, y, z } (Gebäudekoordinaten, Boden des Dings), gier (Drehung, Gebäude), o: { fuell, farbe, inhalt }
  function neu(art, ort = null, gier = 0, o = {}) {
    const f = FORM[art]();
    const netz = new THREE.Mesh(fuege(f.teile), f.glas ? glas : material);
    netz.name = `gasthaus-ding-${art}`;
    netz.matrixAutoUpdate = true;
    gruppe.add(netz);
    const d = { art, netz, form: f, griff: GRIFF[art] || [0, 0, 0], fuell: o.fuell || 0, farbe: o.farbe || 0x9a6a24, lage: 'frei', ort: new THREE.Vector3(), gier, kipp: 0, roll: 0, haelt: null, hand: 1, sichtbar: true, auf: null, inhalt: [] };
    if (f.innen) {
      d.fluessig = new THREE.Mesh(scheibe, typeof fluessigkeit === "function" ? fluessigkeit() : fluessigkeit.clone());
      d.fluessig.material.color.setHex(d.farbe);
      d.fluessig.name = 'gasthaus-fluessigkeit';
      netz.add(d.fluessig);
    }
    if (ort) setzeFrei(d, ort, gier);
    stelleFluessig(d);
    liste.push(d);
    return d;
  }
  function stelleFluessig(d) {
    if (!d.fluessig) return;
    const I = d.form.innen, an = d.fuell > 0.02 && Math.abs(d.kipp) < 0.55 && Math.abs(d.roll) < 0.55 && d.netz.visible;
    d.fluessig.visible = an;
    if (!an) return;
    const y = I.y0 + (I.y1 - I.y0) * d.fuell;
    // Die Scheibe bleibt waagrecht: Drehung des Gefäßes aufheben (die Gruppe der Dinge liegt ungedreht in der Welt)
    d.fluessig.position.set(0, y, 0);
    d.fluessig.quaternion.copy(d.netz.quaternion).invert();
    const r = I.r * (d.art === 'glas' ? 0.75 + 0.25 * d.fuell : 1);
    d.fluessig.scale.set(r, 1, r);
  }
  function setzeFarbe(d, hex) { d.farbe = hex; if (d.fluessig) d.fluessig.material.color.setHex(hex); }

  // Frei an einem Ort (Gebäudekoordinaten) abstellen
  function setzeFrei(d, ort, gier = d.gier) {
    d.lage = 'frei'; d.haelt = null; d.kipp = 0; d.roll = 0; d.gier = gier;
    d.ort.set(ort.x, ort.y, ort.z);
    const p = haus.punkt(ort.x, ort.y, ort.z);
    d.netz.position.copy(p);
    d.netz.rotation.set(0, gier + haus.dreh, 0);
    stelleFluessig(d);
    for (const k of d.inhalt) stelleAuf(k, d);
  }
  // Ding auf einem anderen (Speise auf dem Brettchen, Löffel in der Schale)
  function legeAuf(k, traeger, versatz = [0, 0.016, 0], gier = 0) { k.auf = { traeger, versatz, gier }; traeger.inhalt.push(k); k.lage = 'auf'; stelleAuf(k, traeger); }
  function stelleAuf(k, t) {
    const a = k.auf;
    v.set(a.versatz[0], a.versatz[1], a.versatz[2]).applyQuaternion(t.netz.quaternion);
    k.netz.position.copy(t.netz.position).add(v);
    k.netz.quaternion.copy(t.netz.quaternion).multiply(q2.setFromAxisAngle(w.set(0, 1, 0), a.gier));
    if (a.kipp) k.netz.quaternion.multiply(q2.setFromAxisAngle(w.set(1, 0, 0), a.kipp));
  }
  function loese(k) { if (!k.auf) return; const t = k.auf.traeger; t.inhalt.splice(t.inhalt.indexOf(k), 1); k.auf = null; }

  // In die Hand nehmen: haelt = { welt(aus) → Lage der Hand in der Welt, gier() → Blickrichtung (Welt), seite: 1 rechts,
  // -1 links }. Krüge drehen den Henkel zur Hand (dreh).
  function nimm(d, haelt) { loese(d); d.lage = 'hand'; d.haelt = haelt; d.dreh = d.form.henkel ? (haelt.seite > 0 ? P : 0) : 0; }
  // Drehung eines gehaltenen Dings: Blickrichtung der Figur, Neigung kipp (um die Querachse; zum Gesicht hin negativ),
  // roll (um die Längsachse; positiv: der Rand neigt sich von der Hand weg zur Körpermitte), dreh (um die eigene Achse)
  const Y = new THREE.Vector3(0, 1, 0), qd = new THREE.Quaternion(), eu = new THREE.Euler(0, 0, 0, 'YXZ'), qq = new THREE.Quaternion(), vw = new THREE.Vector3();
  function drehung(aus, gierWelt, seite, kipp, roll) {
    eu.set(kipp, gierWelt, -roll * seite, 'YXZ');
    aus.setFromEuler(eu);
    return aus;
  }
  // Versatz vom Griffpunkt (in der Hand) zum Ursprung des Dings in der Welt
  function versatz(d, gierWelt, seite, kipp, roll) {
    drehung(qq, gierWelt, seite, kipp, roll);
    return vw.set(d.griff[0] * seite, d.griff[1], d.griff[2]).applyQuaternion(qq);
  }
  // Im Rahmen einer Hand mit Fingern (Spielfigur, Mega-Auftrag 3.6): Achse des Dings längs der Griffachse z der Faust,
  // der Haltepunkt (stiel.griff auf der Achse des Dings) in ihrer Mitte; Lage und Drehung folgen der Hand
  const qr = new THREE.Quaternion(), qWende = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), Math.PI);
  function folgeRahmen(d, h) {
    const r = h.rahmen(d);
    r.updateWorldMatrix(true, false);
    r.getWorldQuaternion(qr);
    if (h.richtung && h.richtung(d) < 0) qr.multiply(qWende);
    d.netz.quaternion.copy(qr);
    d.netz.position.set(0, 0, -h.griffAuf(d)).applyQuaternion(qr).add(r.getWorldPosition(w));
    stelleFluessig(d);
    for (const k of d.inhalt) stelleAuf(k, d);
  }
  function folge(d) {
    if (d.lage !== 'hand') return;
    const h = d.haelt;
    if (h.rahmen && h.griffAuf && h.griffAuf(d) !== null) { folgeRahmen(d, h); return; }
    const g = h.gier(), s = h.seite;
    h.welt(w);
    d.netz.position.copy(w).add(versatz(d, g, s, d.kipp, d.roll));
    drehung(d.netz.quaternion, g, s, d.kipp, d.roll);
    if (d.dreh) d.netz.quaternion.multiply(qd.setFromAxisAngle(Y, d.dreh));
    stelleFluessig(d);
    for (const k of d.inhalt) stelleAuf(k, d);
  }
  // Lage der Hand (Welt), damit das Ding mit dem Ursprung an ursprungWelt steht (Griff wie beim Halten)
  function handFuer(d, ursprungWelt, gierWelt, seite, aus, kipp = 0, roll = 0) {
    return aus.copy(ursprungWelt).sub(versatz(d, gierWelt, seite, kipp, roll));
  }
  // Lage der Hand (Welt), damit ein Punkt des Dings (lokal, im eigenen Rahmen) an zielWelt liegt, bei der Haltung
  // (kipp, roll, dreh) in der Hand einer Figur mit Blickrichtung gierWelt (für Mund, Ausguss, Löffel)
  const qv = new THREE.Quaternion(), pv = new THREE.Vector3();
  function handFuerPunkt(d, lokal, zielWelt, gierWelt, seite, aus, kipp = 0, roll = 0, dreh = null) {
    const dr = dreh === null ? (d.form.henkel ? (seite > 0 ? P : 0) : 0) : dreh;
    drehung(qv, gierWelt, seite, kipp, roll);
    if (dr) qv.multiply(qd.setFromAxisAngle(Y, dr));
    pv.copy(lokal).applyQuaternion(qv);
    // Ursprung = Ziel − gedrehter Punkt; Hand = Ursprung − Griffversatz
    return aus.copy(zielWelt).sub(pv).sub(versatz(d, gierWelt, seite, kipp, roll));
  }
  // Punkte im Rahmen des Dings: Rand zum Gesicht (Trinken), Ausguss (Gießen), Spitze (Löffel, Kelle)
  function punktRand(d, aus = new THREE.Vector3()) { const I = d.form.innen || { r: 0.04, y1: 0.1 }; return aus.set(0, I.y1 + 0.006, -(I.r + 0.008)); }
  function punktAusguss(d, aus = new THREE.Vector3()) { const I = d.form.innen || { r: 0.05, y1: 0.2 }; return aus.set(-(I.r + 0.014), I.y1 + 0.028, 0); }
  function punktSpitze(d, aus = new THREE.Vector3()) { return d.art === 'kelle' ? aus.set(0, 0.03, 0.5) : aus.set(0, 0.006, 0.14); }
  // Rand eines Gefäßes, der zum Mund zeigt (Welt), bei Neigung kipp
  function rand(d, aus) {
    const I = d.form.innen || { r: 0.04, y1: 0.1 };
    return d.netz.localToWorld(aus.set(0, I.y1 + 0.004, -(I.r + 0.006)));
  }
  // Austritt beim Gießen: Rand auf der Seite, zu der das Gefäß geneigt ist (Krug: gegenüber dem Henkel)
  function lippe(d, aus) {
    const I = d.form.innen || { r: 0.05, y1: 0.2 };
    return d.netz.localToWorld(aus.set(-(I.r + 0.012), I.y1 + 0.03, 0));
  }
  function aktualisiere() { for (const d of liste) if (d.lage === 'hand') folge(d); }
  function zeige(d, an) { d.sichtbar = an; d.netz.visible = an; stelleFluessig(d); }

  return { gruppe, liste, neu, setzeFrei, nimm, folge, aktualisiere, handFuer, handFuerPunkt, punktRand, punktAusguss, punktSpitze, rand, lippe, zeige, legeAuf, loese, setzeFarbe, stelleFluessig, GRIFF };
}
