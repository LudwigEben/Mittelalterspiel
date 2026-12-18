// Abläufe der Leute im Gasthaus (Nebenzweig gasthaus, Etappe G2). Jede Figur hat einen eigenen Ablauf mit
// eigenen Bewegungen (Generatoren über die Hilfen aus leute.js):
//  - Wirt: Becher mit dem Tuch reiben, Münzen zählen, dem eintretenden Gast zunicken, ein Fass anstechen, Bestellungen
//    bedienen (Gefäß vom Wandbrett, am Fass zapfen oder aus dem Krug gießen, auf den Schanktisch stellen), dem
//    Reisenden nachfüllen, leere Gefäße abräumen.
//  - Schankmagd: Krug zum Tisch tragen und wieder holen, den zweiten Tisch abwischen, Eintopf am Herd schöpfen und
//    bringen.
//  - Gast am Herd: Hände wärmen, trinken, ins Feuer schauen.
//  - Zwei Gäste am Tisch: mit dem Löffel essen, trinken, reden und lachen (Sprechblasen), anstoßen.
//  - Reisender am Schanktisch: trinken, mit dem Wirt reden, nachbestellen.
// Zweck: Das Gasthaus wirkt belebt; die Abläufe zeigen, wie dort bestellt, ausgeschenkt und gegessen wird.
import * as THREE from 'three';
import { hyp } from './mathe.js';

const P = Math.PI;
const zufall = (a, b) => a + Math.random() * (b - a);
const wahl = (l) => l[Math.floor(Math.random() * l.length)];
const klemme = (v, a, b) => Math.max(a, Math.min(b, v));

// teile: { K, haus, D (Daten), B (Bewegung aus leute.js), dinge, material (der Leute), ton, SAETZE, WAREN, melde,
//   spieler() → { pos, drin } }
export function erzeugeAblaeufe({ K, haus, D, B, dinge, material, ton, SAETZE, WAREN, melde, spieler }) {
  const O = D.orte, WG = O.wege, per = B.personen;
  const wirt = per.get('wirt'), magd = per.get('magd'), herdgast = per.get('herdgast'), gast1 = per.get('gast1'), gast2 = per.get('gast2'), reisender = per.get('reisender');
  const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
  const W = (v) => ({ welt: true, v });
  const seiteVon = (i) => (i === 0 ? -1 : 1);
  const gierW = (p) => p.pose.gier + haus.dreh;
  const ortW = (o) => haus.punkt(o.x, o.y || 0, o.z);
  const pfad = (...namen) => namen.map((n) => (Array.isArray(n) ? n : WG[n]));
  const FARBE = { bier: 0x8a5a1c, met: 0xb07a26, wein: 0x4a0e18, eintopf: 0x6a4a28, wasser: 0x6a7a7a };

  // --- Dinge des Hauses ---
  const regal = haus.ablagen.map((a) => { const d = dinge.neu(a.art, a, a.d); d.heim = { x: a.x, y: a.y, z: a.z }; d.heimGier = a.d; return d; });
  const nimmVomRegal = (art) => regal.find((d) => d.art === art && d.lage === 'frei' && d.heim && Math.abs(d.ort.z - d.heim.z) < 0.01 && Math.abs(d.ort.x - d.heim.x) < 0.01);
  const putzBecher = dinge.neu('becherGrau', O.putzBecher, 0);
  const tuchWirt = dinge.neu('tuch', null, 0);
  const muenzen = [];
  for (let i = 0; i < 6; i++) muenzen.push(dinge.neu('muenze', { x: O.muenzen.x + 0.04, y: O.muenzen.y + i * 0.0022, z: O.muenzen.z + 0.02 }, i));
  const beutel = dinge.neu('beutel', { x: O.muenzen.x + 0.13, y: O.muenzen.y, z: O.muenzen.z - 0.02 }, 0.4);
  const schlaegel = dinge.neu('schlaegel', O.schlaegel, P);
  const magdKrug = dinge.neu('krug', O.magdKrug, -P / 2, { fuell: 0.8, farbe: FARBE.bier });
  const magdSchale = dinge.neu('schale', O.magdSchale, 0, { farbe: FARBE.eintopf });
  const magdLoeffel = dinge.neu('loeffel', null, 0);
  dinge.legeAuf(magdLoeffel, magdSchale, [0.035, 0.03, 0.0], 0.5);
  magdLoeffel.auf.kipp = -0.35;
  const kelle = dinge.neu('kelle', O.kelle, P / 2);
  const tuchMagd = dinge.neu('tuch', null, 0);
  dinge.zeige(tuchMagd, false);
  // gehaltene Dinge zu Beginn
  const halte = (p, i, d) => { dinge.nimm(d, B.handHalter(p, i)); p.halten[i] = d; };
  halte(wirt, 1, tuchWirt);
  const becherReisender = dinge.neu('becher', null, 0, { fuell: 0.7, farbe: FARBE.bier }); halte(reisender, 1, becherReisender);
  const becherHerd = dinge.neu('becher', null, 0, { fuell: 0.6, farbe: FARBE.bier }); halte(herdgast, 1, becherHerd);
  const becher1 = dinge.neu('daube', null, 0, { fuell: 0.7, farbe: FARBE.met }); halte(gast1, 0, becher1);
  const becher2 = dinge.neu('becher', null, 0, { fuell: 0.8, farbe: FARBE.bier }); halte(gast2, 0, becher2);
  const loeffel2 = dinge.neu('loeffel', null, 0); halte(gast2, 1, loeffel2);
  // Zapfhahn: Griff (dreht sich beim Zapfen), Strahl (beim Zapfen und Gießen)
  const zapf = haus.zapf;
  const hahn = new THREE.Mesh(mergeTeile([new THREE.CylinderGeometry(0.007, 0.007, 0.032, 5).translate(0, 0.016, 0), new THREE.BoxGeometry(0.1, 0.016, 0.018).translate(0, 0.034, 0)], 0x8a6a46), material);
  hahn.name = 'gasthaus-zapfhahn-griff';
  hahn.position.copy(haus.punkt(zapf.x, zapf.griffY, zapf.griffZ));
  hahn.rotation.y = haus.dreh;
  dinge.gruppe.add(hahn);
  const strahl = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 1, 6, 1, true).translate(0, -0.5, 0), new THREE.MeshLambertMaterial({ color: 0x8a5a1c, transparent: true, opacity: 0.85 }));
  strahl.name = 'gasthaus-strahl'; strahl.visible = false; strahl.frustumCulled = false;
  dinge.gruppe.add(strahl);
  function mergeTeile(geos, hex) {
    const pos = [], nor = [], col = [], c = new THREE.Color(hex);
    for (const g0 of geos) { const g = g0.index ? g0.toNonIndexed() : g0; const a = g.attributes.position, n = g.attributes.normal; for (let i = 0; i < a.count; i++) { pos.push(a.getX(i), a.getY(i), a.getZ(i)); nor.push(n.getX(i), n.getY(i), n.getZ(i)); col.push(c.r, c.g, c.b); } }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(pos.length / 3 * 2).fill(0.27), 2));
    return g;
  }
  const sv = V(), sw = V(), sx = V();
  function zeigeStrahl(von, bis, farbe) {
    strahl.visible = true; strahl.material.color.setHex(farbe);
    const l = Math.max(0.01, von.distanceTo(bis));
    strahl.position.copy(von);
    strahl.scale.set(0.0045, l, 0.0045);
    sx.subVectors(von, bis).normalize();
    strahl.quaternion.setFromUnitVectors(sw.set(0, 1, 0), sx);
  }

  // --- Hilfen ---
  // Neigung des Oberkörpers, damit die Hand ein Ziel (Welt) erreicht: je weiter und tiefer, desto mehr
  function lehne(p, zielW) {
    // kleinste Neigung, bei der die Schulter nah genug am Ziel ist (Arm 0,535 m; Hüfte 0,92 m, Schulter 0,5 m darüber)
    const l = haus.lokal(zielW.x, zielW.z), ab = hyp(l.x - p.pose.x, l.z - p.pose.z), h = zielW.y - haus.y0, s = p.s;
    const huefte = p.pose.sitzt ? p.sitzH + 0.08 : 0.92 * s, reich = 0.5 * s;
    for (let n = 0; n <= 16; n++) {
      const a = n * 0.05, fwd = 0.5 * s * Math.sin(a), y = huefte + 0.5 * s * Math.cos(a);
      if (hyp(Math.max(0, ab - 0.08 - fwd), y - h) < reich) return Math.max(0.05, a);
    }
    return p.pose.sitzt ? 0.5 : 0.8;
  }
  const ziele = new Map();
  function griffZiel(p, d, i) {
    let v = ziele.get(d); if (!v) { v = V(); ziele.set(d, v); }
    return () => W(dinge.handFuer(d, d.netz.position, gierW(p), seiteVon(i), v));
  }
  function handArr(i, z) { const a = [undefined, undefined]; a[i] = z; return a; }
  // Ding von seinem Platz nehmen
  // Liegt das Ziel höher als die Hand, hebt sie sich im Bogen darüber (nicht durch die Kante von Tisch oder Brett)
  const bogenFuer = (p, i, zielW) => (zielW.y - haus.y0 > p.pose.hand[i].y - 0.04 ? 0.1 : 0.04);
  // Vor dem Greifen zum Ziel drehen (das Ding liegt dann vor der greifenden Hand)
  function* wende(p, i, zielW) {
    const l = haus.lokal(zielW.x, zielW.z), soll = Math.atan2(l.x - p.pose.x, l.z - p.pose.z) + (i === 0 ? -0.3 : 0.3);
    yield* B.tu(p, 0.45, { gier: soll });
  }
  function* nimm(p, i, d, o = {}) {
    const zielW = d.netz.position;
    if (o.blick) yield* wende(p, i, zielW);
    yield* B.tu(p, o.dauer ?? 0.6, { hand: handArr(i, griffZiel(p, d, i)), neigung: o.neigung ?? lehne(p, zielW) }, { bogen: o.bogen ?? bogenFuer(p, i, zielW) });
    dinge.nimm(d, B.handHalter(p, i));
    p.halten[i] = d;
    if (o.laut !== false) ton.spiele('gh_nehmen', d.netz.position, 0.3);
  }
  // Gehaltenes Ding an einem Ort (Gebäude) abstellen
  function* stelle(p, i, d, ziel, o = {}) {
    const zielW = haus.punkt(ziel.x, ziel.y, ziel.z), v = V();
    if (o.blick) yield* wende(p, i, zielW);
    d.kipp = 0; d.roll = 0;
    const h = () => W(dinge.handFuer(d, zielW, gierW(p), seiteVon(i), v));
    yield* B.tu(p, o.dauer ?? 0.65, { hand: handArr(i, h), neigung: o.neigung ?? lehne(p, zielW) }, { bogen: o.bogen ?? bogenFuer(p, i, zielW) });
    dinge.setzeFrei(d, ziel, o.gier ?? p.pose.gier + (d.dreh || 0));
    p.halten[i] = null;
    // Hand erst zum Körper zurücknehmen (in gleicher Höhe), dann sinkt sie: nicht durch Kanten von Tisch und Brett
    if (o.zurueck !== false) { const h = p.pose.hand[i]; yield* B.tu(p, 0.25, { hand: handArr(i, B.rel(h.x * 0.8, h.y + 0.03, Math.min(h.z, 0.16))) }); }
    if (o.laut !== false) ton.spiele(d.art === 'muenze' ? 'gh_muenze' : 'gh_abstellen', zielW, d.art === 'muenze' ? 0.55 : 0.6);
  }
  // Trinken: Gefäß zum Mund, neigen, schlucken, absetzen in die Haltung „nachher“ (Körperrahmen)
  const mund = (p, aus) => p.modell.kopf.localToWorld(aus.set(0, 0.075, 0.1));
  const ELLBOGEN = 0.85;          // so weit steht der Ellbogen beim Trinken und Essen seitlich ab (rad)
  function* trinke(p, i, d, nachher, o = {}) {
    const m = V(), v = V(), rand = dinge.punktRand(d), s = seiteVon(i);
    const anMund = (kipp) => () => { mund(p, m); m.y -= 0.005; return W(dinge.handFuerPunkt(d, rand, m, gierW(p), s, v, kipp, 0, 0)); };
    const hoch = handArr(i, ELLBOGEN), runter = handArr(i, 0);
    yield* B.tu(p, 0.7, { hand: handArr(i, anMund(-0.45)), nicken: 0.05, ellbogen: hoch }, { jeBild: (u, k) => { d.kipp = -0.45 * k; } });
    ton.spiele('gh_trinken', mund(p, V()), 0.55);
    p.teil = 'trinkt';
    const vorher = d.fuell;
    yield* B.tu(p, o.dauer ?? 1.5, { hand: handArr(i, anMund(-1.15)), nicken: -0.28 }, { jeBild: (u, k) => { d.kipp = -0.45 - 0.7 * k; d.fuell = Math.max(0, vorher - (o.schluck ?? 0.2) * u); } });
    yield* B.tu(p, 0.6, { hand: handArr(i, nachher), nicken: 0, ellbogen: runter }, { jeBild: (u, k) => { d.kipp = -1.15 * (1 - k); } });
    d.kipp = 0;
    if (d.fuell < 0.05) d.fuell = o.nachfuellen ? 0.7 : 0;
  }
  // Ist die Spielfigur nah und im Haus?
  const nahSpieler = (p, weite) => { const s = spieler(); if (!s.drin) return false; const w = haus.welt(p.pose.x, p.pose.z); return hyp(s.pos.x - w.x, s.pos.z - w.z) < weite; };
  const spielerPunkt = () => { const s = spieler(); return V(s.pos.x, s.pos.y + 1.55, s.pos.z); };

  // --- Bestellungen ---
  const auftraege = [], magdAuftraege = [];
  let gruss = false, reisenderWill = false, reisenderBecherDa = false, gespraechWirt = null;
  const bereitstehend = [];      // { d, ware } auf dem Schanktisch: wird abgeräumt, sobald leer und die Figur fort ist
  function bestelle(ware, fertig) {
    const a = { ware, w: WAREN[ware], fertig, zustand: 'wartet' };
    if (a.w.quelle === 'kessel') magdAuftraege.push(a); else auftraege.push(a);
    return a;
  }
  const beschaeftigt = () => auftraege.length > 0 || magdAuftraege.length > 0;
  // Speise für das Brettchen: ein verborgenes Stück derselben Art wiederverwenden, sonst ein neues
  const speisen = [];
  function speiseFuer(ware) {
    const art = ware === 'kaese' ? 'kaese' : ware === 'fisch' ? 'fisch' : 'brot';
    let s = speisen.find((x) => x.art === art && !x.sichtbar && x.lage !== 'hand' && !x.auf);
    if (!s) { s = dinge.neu(art, null, 0); speisen.push(s); }
    s.netz.scale.setScalar(1); dinge.zeige(s, true);
    return s;
  }
  // Auftrag streichen (Laden, neues Spiel): Wartet er noch, fällt er weg; sonst führt ihn die Person zu Ende und das
  // Gefäß kommt danach sofort an seinen Platz (siehe schank.js)
  function streiche(a) {
    for (const l of [auftraege, magdAuftraege]) { const i = l.indexOf(a); if (i >= 0) l.splice(i, 1); }
  }
  // Gefäß sofort an seinen Platz (ohne Ablauf): Becher und Brett auf das Wandbrett, die Schale der Magd an den Herd
  function raeumeSofort(d) {
    const i = bereitstehend.findIndex((b) => b.d === d);
    if (i >= 0) bereitstehend.splice(i, 1);
    if (d.lage === 'hand') return;          // (hält eine Person es gerade, räumt sie es selbst ab)
    for (const k of [...d.inhalt]) { dinge.loese(k); dinge.zeige(k, false); }
    d.fuell = 0; d.kipp = 0; d.roll = 0;
    if (d === magdSchale) {
      dinge.setzeFrei(magdSchale, O.magdSchale, 0);
      dinge.legeAuf(magdLoeffel, magdSchale, [0.035, 0.03, 0.0], 0.5); magdLoeffel.auf.kipp = -0.35; dinge.zeige(magdLoeffel, true);
    } else if (d.heim) dinge.setzeFrei(d, d.heim, d.heimGier);
    dinge.stelleFluessig(d);
  }
  // Gespeicherte Bestellung sofort bereitstellen (nach dem Laden): gefülltes Gefäß bzw. Brettchen mit Speise oder die
  // Schale mit Eintopf auf den Schanktisch. Rückgabe { ding, speise } oder null (dann bedient der Wirt wie gewohnt).
  function stelleBereit(ware) {
    const w = WAREN[ware];
    if (!w) return null;
    // (leere Gefäße, die noch auf das Abräumen warten, gleich mit an ihren Platz)
    for (const b of [...bereitstehend]) if (b.leer) raeumeSofort(b.d);
    if (w.quelle === 'kessel') {
      if (magdSchale.lage !== 'frei' || magd.halten.includes(magdSchale) || bereitstehend.some((b) => b.d === magdSchale)) return null;
      dinge.setzeFrei(magdSchale, O.ausgabeMagd, 0);
      dinge.setzeFarbe(magdSchale, FARBE.eintopf); magdSchale.fuell = 0.85; dinge.stelleFluessig(magdSchale);
      dinge.loese(magdLoeffel);
      dinge.legeAuf(magdLoeffel, magdSchale, [0.035, 0.03, 0.0], 0.5); magdLoeffel.auf.kipp = -0.35; dinge.zeige(magdLoeffel, true);
      bereitstehend.push({ d: magdSchale, ware, speise: magdLoeffel, magd: true });
      return { ding: magdSchale, speise: magdLoeffel };
    }
    const gef = nimmVomRegal(w.gefaess) || (w.gefaess === 'brett' ? null : nimmVomRegal('becher'));
    if (!gef || bereitstehend.some((b) => !b.magd && !b.leer)) return null;
    let speise = null;
    if (gef.art === 'brett') { speise = speiseFuer(ware); dinge.legeAuf(speise, gef, [0.0, 0.016, 0.0], 0.3); }
    else { dinge.setzeFarbe(gef, FARBE[ware] || FARBE.bier); gef.fuell = 0.85; }
    dinge.setzeFrei(gef, O.ausgabe, 0);
    bereitstehend.push({ d: gef, ware, speise });
    return { ding: gef, speise };
  }

  // ===================================================================== Wirt
  const WIRT_HAENDE = [B.rel(0.2, 1.03, 0.36), B.rel(-0.24, 1.035, 0.38)];
  const dringend = () => auftraege.length > 0 || gruss || reisenderWill;
  // Das Tuch über die rechte Schulter legen bzw. von dort nehmen (beide Hände frei zum Bedienen)
  const schulter = { welt: (aus) => wirt.ober.localToWorld(aus.set(-0.17, 0.55, -0.02)), gier: () => gierW(wirt), seite: 1 };
  function* tuchAufSchulter(p) {
    if (p.halten[1] !== tuchWirt) return;
    yield* B.tu(p, 0.45, { hand: [undefined, () => W(schulter.welt(V()).add(V(0, 0.05, 0.06)))] });
    dinge.nimm(tuchWirt, schulter); tuchWirt.kipp = 1.35; tuchWirt.roll = 0; p.halten[1] = null;
    yield* B.tu(p, 0.35, { hand: [undefined, null] });
  }
  function* tuchInHand(p) {
    if (tuchWirt.haelt !== schulter) return;
    yield* B.tu(p, 0.45, { hand: [undefined, () => W(schulter.welt(V()).add(V(0, 0.05, 0.06)))] });
    tuchWirt.kipp = 0; dinge.nimm(tuchWirt, B.handHalter(p, 1)); p.halten[1] = tuchWirt;
    yield* B.tu(p, 0.4, { hand: WIRT_HAENDE });
  }
  function* wirtGehe(p, ziel, gier, o) {
    const zp = Array.isArray(ziel) ? ziel : WG[ziel];
    // hinter dem Schanktisch: Zwischen Wandbrett (rechts hinten) und Fass bzw. linker Seite über einen Punkt vor dem Fass
    const links = (x) => x < -2.2, regalSeite = (x, z) => x > -1.7 && z < -2.5;
    const umweg = (links(p.pose.x) && regalSeite(zp[0], zp[1])) || (regalSeite(p.pose.x, p.pose.z) && links(zp[0]));
    yield* B.gehe(p, umweg ? [[-1.95, -2.2], zp] : [zp], gier, o);
  }
  function* amPlatz(p, sek, bis = dringend) {
    yield* B.tu(p, 0.6, { hand: WIRT_HAENDE, neigung: 0.12, kopfGier: 0, nicken: 0 });
    yield* B.halte(p, bis, sek, { jeBild: (t) => { p.pose.neigung = 0.12 + 0.015 * Math.sin(t * 0.9); } });
  }
  function* putzen(p) {
    // Becher mit der linken Hand nehmen, mit dem Tuch in der rechten reiben
    yield* nimm(p, 0, putzBecher, { dauer: 0.7 });
    yield* B.tu(p, 0.55, { hand: [B.rel(0.1, 1.17, 0.3), B.rel(-0.05, 1.22, 0.32)], neigung: 0.05, nicken: 0.25 });
    ton.spiele('gh_tuch', ortW({ x: p.pose.x, y: 1.2, z: p.pose.z + 0.3 }), 0.4);
    p.teil = 'reibt';
    let t = 0;
    const dauer = zufall(3.5, 5.5);
    yield* B.tu(p, dauer, { hand: [(u) => B.rel(0.1, 1.17 + 0.006 * Math.sin(u * 40), 0.3), (u) => B.rel(0.1 - 0.075 * Math.cos(u * dauer * 9) - 0.02, 1.2 + 0.03 * Math.sin(u * dauer * 9), 0.3 + 0.045 * Math.sin(u * dauer * 9))] }, { ein: 0.25, jeBild: (u) => { putzBecher.roll = 0.15 * Math.sin(u * dauer * 4); t += p.dt; } });
    putzBecher.roll = 0;
    if (dringend() && auftraege.length) B.sprich(p, SAETZE.wirt.bestellt, { vorrang: true });
    yield* stelle(p, 0, putzBecher, O.putzBecher, { dauer: 0.6 });
  }
  function* muenzenZaehlen(p) {
    yield* tuchAufSchulter(p);
    yield* wirtGehe(p, [-1.42, -2.1], 0);
    const von = muenzen.filter((m) => m.ort.x > O.muenzen.x), nach = von.length ? 1 : -1;
    const stapel = von.length ? von : muenzen.slice();
    stapel.sort((a, b) => b.ort.y - a.ort.y);
    let n = 0;
    for (const m of stapel) {
      if (dringend() && n > 1) break;
      p.teil = 'zählt';
      yield* nimm(p, 1, m, { dauer: 0.38, neigung: 0.32, laut: false });
      const ziel = { x: O.muenzen.x - (nach > 0 ? 0.04 : -0.04), y: O.muenzen.y + n * 0.0022, z: O.muenzen.z + 0.02 };
      yield* stelle(p, 1, m, ziel, { dauer: 0.36, neigung: 0.32 });
      p.pose.nicken = 0.22 + 0.05 * (n % 2);
      n++;
    }
    yield* wirtGehe(p, 'wirt', 0);
  }
  function* anstechen(p) {
    B.sprich(p, SAETZE.wirt.zapfen);
    yield* tuchAufSchulter(p);
    yield* wirtGehe(p, 'wirtZapf', P);
    p.teil = 'holt Schlägel';
    yield* nimm(p, 1, schlaegel, { dauer: 0.7, neigung: 0.75 });
    p.teil = 'schlägt';
    // drei Schläge auf den Zapfen: ausholen, schlagen (Geräusch beim Auftreffen)
    const tz = V(zapf.x, zapf.y + 0.1, zapf.z - 0.02);
    for (let k = 0; k < 3; k++) {
      yield* B.tu(p, 0.35, { hand: [null, B.rel(-0.28, 1.12, 0.18)], neigung: 0.35 }, { jeBild: (u, kk) => { schlaegel.kipp = -0.9 * kk; } });
      yield* B.tu(p, 0.16, { hand: [null, () => B.raum(tz.x + 0.0, tz.y + 0.02, tz.z + 0.33)], neigung: 0.5 }, { linear: true, jeBild: (u, kk) => { schlaegel.kipp = -0.9 + 0.95 * kk; } });
      ton.spiele('gh_schlag', haus.punkt(tz.x, tz.y, tz.z), 0.8);
    }
    yield* stelle(p, 1, schlaegel, O.schlaegel, { dauer: 0.7, neigung: 0.75, gier: P });
    schlaegel.kipp = 0;
    yield* wirtGehe(p, 'wirt', 0);
  }
  function* gruessen(p) {
    gruss = false;
    B.blicke(p, spielerPunkt());
    yield* B.tu(p, 0.25, { nicken: 0.3 });
    yield* B.tu(p, 0.3, { nicken: -0.05 });
    B.sprich(p, wahl(SAETZE.wirt.gruss));
    yield* B.tu(p, 0.25, { nicken: 0.2 });
    yield* B.tu(p, 0.3, { nicken: 0 });
    yield* B.halte(p, () => false, 1.5);
    B.blicke(p, null);
  }
  // Zapfen: Gefäß (linke Hand) unter den Hahn, mit der rechten den Hahn drehen, füllen, zudrehen
  function* zapfe(p, d, farbe) {
    const I = d.form.innen, unter = { x: zapf.x, y: zapf.y - 0.022 - I.y1, z: zapf.z };
    const uw = haus.punkt(unter.x, unter.y, unter.z), v = V();
    yield* B.tu(p, 0.8, { hand: [() => W(dinge.handFuer(d, uw, gierW(p), -1, v)), null], neigung: 0.55, nicken: 0.35 });
    const hg = haus.punkt(zapf.x - 0.05, zapf.griffY + 0.045, zapf.griffZ);
    yield* B.tu(p, 0.45, { hand: [undefined, W(hg)] });
    ton.spiele('gh_hahn', hg, 0.5);
    yield* B.tu(p, 0.3, { hand: [undefined, () => W(V(hg.x + 0.03, hg.y, hg.z + 0.03))] }, { jeBild: (u, k) => { hahn.rotation.y = haus.dreh + k * P / 2; } });
    ton.spiele('gh_zapfen', uw, 0.75);
    p.teil = 'zapft';
    dinge.setzeFarbe(d, farbe);
    const aus = V(), bis = V();
    yield* B.tu(p, 1.7, {}, { jeBild: (u) => {
      d.fuell = 0.9 * u;
      aus.copy(haus.punkt(zapf.x, zapf.y, zapf.z));
      bis.copy(d.netz.position); bis.y += I.y0 + (I.y1 - I.y0) * d.fuell;
      zeigeStrahl(aus, bis, farbe);
    } });
    strahl.visible = false;
    yield* B.tu(p, 0.3, { hand: [undefined, W(hg)] }, { jeBild: (u, k) => { hahn.rotation.y = haus.dreh + (1 - k) * P / 2; } });
    ton.spiele('gh_hahn', hg, 0.4);
    yield* B.tu(p, 0.6, { hand: [B.rel(0.12, 1.1, 0.32), null], neigung: 0.1, nicken: 0 });
  }
  // Gießen aus einem Krug (rechte Hand) in das Gefäß (linke Hand)
  function* giesse(p, krug, d, farbe, menge = 0.85) {
    const I = d.form.innen, aus = dinge.punktAusguss(krug), v = V(), lip = V(), bis = V();
    const ueber = (roll) => () => { lip.copy(d.netz.position); lip.y += I.y1 + 0.075; lip.x += 0; return W(dinge.handFuerPunkt(krug, aus, lip, gierW(p), 1, v, 0, roll)); };
    yield* B.tu(p, 0.7, { hand: [B.rel(0.08, 1.12, 0.3), ueber(0.35)], neigung: 0.06 }, { jeBild: (u, k) => { krug.roll = 0.35 * k; } });
    ton.spiele('gh_giessen', d.netz.position, 0.65);
    p.teil = 'gießt';
    dinge.setzeFarbe(d, farbe);
    const ap = V();
    yield* B.tu(p, 1.5, { hand: [undefined, ueber(1.15)] }, { ein: 0.4, jeBild: (u, k) => {
      krug.roll = 0.35 + 0.8 * Math.min(1, u * 2.5);
      d.fuell = menge * Math.max(0, (u - 0.2) / 0.8);
      krug.netz.localToWorld(ap.copy(aus));
      bis.copy(d.netz.position); bis.y += I.y0 + (I.y1 - I.y0) * d.fuell;
      if (u > 0.18 && u < 0.97) zeigeStrahl(ap, bis, farbe); else strahl.visible = false;
    } });
    strahl.visible = false;
    yield* B.tu(p, 0.5, { hand: [undefined, B.rel(-0.12, 1.2, 0.3)] }, { jeBild: (u, k) => { krug.roll = 1.15 * (1 - k); } });
    krug.roll = 0;
  }
  function* bediene(p, a) {
    a.zustand = 'holt';
    const w = a.w;
    const gefArt = w.gefaess === 'brett' ? 'brett' : w.gefaess;
    const gef = nimmVomRegal(gefArt) || nimmVomRegal(gefArt === 'glas' ? 'becher' : 'becher');
    if (!gef) { a.zustand = 'fehlt'; a.fertig(null); return; }
    // Tuch weglegen (es liegt neben dem Putzbecher)
    yield* tuchAufSchulter(p);
    yield* wirtGehe(p, 'wirtRegal', P);
    const hand = gef.art === 'brett' ? 1 : 0;
    yield* nimm(p, hand, gef, { dauer: 0.7 });
    if (gef.art === 'brett') {
      // Brot, Käse oder Fisch auf das Brettchen legen (vom Laib bzw. aus dem Vorrat auf dem Brett)
      const s = speiseFuer(a.ware);
      dinge.legeAuf(s, gef, [0.0, 0.016, 0.0], 0.3);
      a.speise = s;
      yield* B.tu(p, 0.5, { hand: [null, B.rel(-0.05, 1.1, 0.34)] });
    } else {
      yield* B.tu(p, 0.55, { hand: [B.rel(0.12, 1.15, 0.3), undefined], neigung: 0.05 });
      if (w.quelle === 'krug') {
        const krug = nimmVomRegal(a.ware === 'wein' ? 'weinkrug' : 'metkrug');
        if (krug) {
          yield* nimm(p, 1, krug, { dauer: 0.7 });
          yield* giesse(p, krug, gef, FARBE[a.ware] || FARBE.bier);
          yield* stelle(p, 1, krug, krug.heim, { dauer: 0.7, gier: krug.heimGier });
        }
      } else {
        yield* wirtGehe(p, 'wirtZapf', P, { hand: [B.rel(0.12, 1.1, 0.3), null] });
        yield* zapfe(p, gef, FARBE.bier);
      }
    }
    // zum Schanktisch und abstellen
    yield* wirtGehe(p, 'wirtAusgabe', 0, { hand: hand === 0 ? [B.rel(0.12, 1.1, 0.3), null] : [null, B.rel(-0.05, 1.1, 0.34)] });
    yield* stelle(p, hand, gef, O.ausgabe, { dauer: 0.8, neigung: 0.42 });
    B.sprich(p, wahl(SAETZE.wirt.serviert), { vorrang: true });
    a.zustand = 'bereit'; a.ding = gef;
    bereitstehend.push({ d: gef, ware: a.ware, speise: a.speise || null });
    a.fertig(gef, a.speise || null);
    yield* B.tu(p, 0.5, { neigung: 0.12, hand: WIRT_HAENDE });
    yield* wirtGehe(p, 'wirt', 0);
  }
  // Leeres Gefäß vom Schanktisch zurück auf das Wandbrett (sobald die Figur fort ist)
  function leerAufSchank() {
    const s = spieler(), a = haus.punkt(O.ausgabe.x, 1.0, O.ausgabe.z);
    return bereitstehend.find((b) => b.leer && !b.magd && hyp(s.pos.x - a.x, s.pos.z - a.z) > 1.6);
  }
  function* raeumeAb(p, b) {
    bereitstehend.splice(bereitstehend.indexOf(b), 1);
    yield* wirtGehe(p, 'wirtAusgabe', 0);
    const i = b.d.art === 'brett' ? 1 : 0;
    yield* tuchAufSchulter(p);
    yield* nimm(p, i, b.d, { neigung: 0.42 });
    for (const k of [...b.d.inhalt]) { dinge.loese(k); dinge.zeige(k, false); }
    yield* wirtGehe(p, 'wirtRegal', P, { hand: i === 0 ? [B.rel(0.12, 1.1, 0.3), null] : [null, B.rel(-0.05, 1.1, 0.34)] });
    b.d.fuell = 0;
    yield* stelle(p, i, b.d, b.d.heim, { gier: b.d.heimGier });
    yield* wirtGehe(p, 'wirt', 0);
  }
  // Becher des Reisenden nachfüllen
  function* fuelleNach(p) {
    reisenderWill = false;
    yield* tuchAufSchulter(p);
    yield* wirtGehe(p, 'wirtReisender', 0);
    yield* nimm(p, 0, becherReisender, { neigung: 0.5 });
    yield* wirtGehe(p, 'wirtZapf', P, { hand: [B.rel(0.12, 1.1, 0.3), null] });
    yield* zapfe(p, becherReisender, FARBE.bier);
    yield* wirtGehe(p, 'wirtReisender', 0, { hand: [B.rel(0.12, 1.1, 0.3), null] });
    yield* stelle(p, 0, becherReisender, O.reisenderBecher, { neigung: 0.5 });
    reisenderBecherDa = true;
    B.sprich(p, 'Bitte sehr.', { vorrang: false });
    yield* wirtGehe(p, 'wirt', 0);
  }
  function* wirtLauf(p) {
    let runde = 0;
    yield* B.warte(p, 0.4, { hand: WIRT_HAENDE });
    for (;;) {
      p.schritt = 'bereit';
      if (auftraege.length) { p.schritt = 'bedient'; yield* bediene(p, auftraege.shift()); continue; }
      if (gruss) { p.schritt = 'gruesst'; yield* gruessen(p); continue; }
      if (reisenderWill) { p.schritt = 'fuellt'; yield* fuelleNach(p); continue; }
      const leer = leerAufSchank();
      if (leer) { p.schritt = 'raeumt'; yield* raeumeAb(p, leer); continue; }
      // Tuch wieder in die Hand
      if (p.halten[1] !== tuchWirt) yield* tuchInHand(p);
      if (gespraechWirt) { p.schritt = 'redet'; const g = gespraechWirt; gespraechWirt = null; yield* antworte(p, g); continue; }
      runde++;
      if (runde % 5 === 4) { p.schritt = 'sticht an'; yield* anstechen(p); }
      else if (runde % 2) { p.schritt = 'zaehlt'; yield* muenzenZaehlen(p); }
      else { p.schritt = 'putzt'; yield* putzen(p); }
      p.schritt = 'wartet';
      yield* amPlatz(p, zufall(2, 4.5));
    }
  }
  function* antworte(p, g) {
    B.blicke(p, reisender.modell.kopf.getWorldPosition(V()));
    yield* B.halte(p, () => reisender.spricht <= 0.2, 4);
    B.sprich(p, g[1]);
    yield* B.tu(p, 0.35, { nicken: 0.15 });
    yield* B.halte(p, () => false, 2.5);
    yield* B.tu(p, 0.35, { nicken: 0 });
    B.blicke(p, null);
  }

  // ===================================================================== Reisender
  function* reisenderLauf(p) {
    const H = [B.rel(0.24, 1.03, 0.43), B.rel(-0.14, 1.055, 0.38)];
    let runde = 0;
    yield* B.warte(p, 0.4, { hand: H });
    for (;;) {
      runde++;
      p.schritt = 'steht';
      yield* B.warte(p, zufall(3, 6), { hand: H, neigung: 0.1 });
      p.schritt = 'trinkt';
      yield* trinke(p, 1, becherReisender, H[1], { schluck: 0.22 });
      if (runde % 3 === 2 && !beschaeftigt()) {
        // nachbestellen: Becher zum Wirt hinschieben
        p.schritt = 'bestellt';
        yield* stelle(p, 1, becherReisender, O.reisenderBecher, { neigung: 0.38 });
        B.blicke(p, wirt.modell.kopf.getWorldPosition(V()));
        B.sprich(p, 'Noch einen Becher, Wirt.');
        reisenderWill = true; reisenderBecherDa = false;
        yield* B.tu(p, 0.5, { hand: [H[0], B.rel(-0.16, 1.03, 0.4)], neigung: 0.1 });
        yield* B.halte(p, () => reisenderBecherDa, 40);
        B.blicke(p, null);
        yield* nimm(p, 1, becherReisender, { neigung: 0.38 });
        yield* B.tu(p, 0.5, { hand: H });
      } else if (runde % 3 === 1 && Math.abs(wirt.pose.x - O.wirt.x) < 0.3 && !beschaeftigt()) {
        // mit dem Wirt reden (Gerücht oder Frage)
        p.schritt = 'redet';
        const g = Math.random() < 0.5 ? wahl(SAETZE.wirt.reisender) : ['Was hört man so?', wahl(SAETZE.wirt.geruechte)];
        B.blicke(p, wirt.modell.kopf.getWorldPosition(V()));
        if (B.sprich(p, g[0])) {
          gespraechWirt = g;
          yield* B.tu(p, 0.4, { hand: [B.rel(0.2, 1.12, 0.38), H[1]] });
          yield* B.tu(p, 0.6, { hand: [B.rel(0.24, 1.03, 0.43), H[1]] });
          yield* B.halte(p, () => false, 5);
        }
        B.blicke(p, null);
      }
    }
  }

  // ===================================================================== Gast am Herd
  function* herdgastLauf(p) {
    const knie = B.rel(-0.13, 0.69, 0.4), feuer = haus.punkt(D.herd.x, D.herd.h + 0.3, D.herd.z);
    for (;;) {
      p.schritt = 'waermt';
      B.blicke(p, feuer);
      yield* B.tu(p, 1.2, { neigung: 0.28, hand: [B.rel(0.1, 0.8, 0.56), knie] });
      const d1 = zufall(5, 8);
      yield* B.tu(p, d1, { hand: [(u) => B.rel(0.1 + 0.015 * Math.sin(u * d1 * 2.1), 0.8 + 0.012 * Math.sin(u * d1 * 3.3), 0.56), knie] }, { ein: 0.2 });
      p.schritt = 'trinkt';
      yield* B.tu(p, 0.6, { hand: [B.rel(0.15, 0.66, 0.36), undefined] });
      yield* trinke(p, 1, becherHerd, knie, { schluck: 0.15, nachfuellen: true });
      p.schritt = 'schaut';
      yield* B.tu(p, 1.1, { neigung: 0.45, nicken: 0.12, hand: [B.rel(0.035, 0.66, 0.43), B.rel(-0.06, 0.66, 0.42)] });
      if (nahSpieler(p, 4) && Math.random() < 0.5) B.sprich(p, wahl(SAETZE.herdgast));
      yield* B.warte(p, zufall(5, 8), { neigung: 0.47 });
      B.blicke(p, null);
      yield* B.tu(p, 0.9, { neigung: 0.25, hand: [B.rel(0.15, 0.66, 0.36), knie] });
    }
  }

  // ===================================================================== Zwei Gäste am Tisch
  // beide laufen über einen gemeinsamen Ablauf (am ersten Gast), damit Rede, Antwort und Anstoßen zusammenpassen
  function* parallel(...laeufe) {
    let offen = laeufe.slice();
    while (offen.length) { offen = offen.filter((l) => !l.next().done); if (offen.length) yield; }
  }
  const tischY = 0.76, schale2 = V(-2.0, tischY, 1.2);
  const H1 = [B.rel(0.2, 0.86, 0.38), B.rel(-0.16, 0.81, 0.38)], H2 = [B.rel(0.21, 0.86, 0.4), B.rel(-0.1, 0.86, 0.42)];
  function* essen(p, d, mal) {
    const spitze = dinge.punktSpitze(d), v = V(), m = V(), sw = haus.punkt(schale2.x, schale2.y + 0.04, schale2.z);
    for (let k = 0; k < mal; k++) {
      // in die Schale (Löffel zeigt nach vorn unten), dann zum Mund (Löffel zum Gesicht gedreht)
      yield* B.tu(p, 0.7, { hand: [undefined, () => W(dinge.handFuerPunkt(d, spitze, sw, gierW(p), 1, v, 0.55, 0, 0.35))], neigung: 0.3, nicken: 0.2 }, { jeBild: (u, kk) => { d.kipp = 0.55 * kk; d.dreh = 0.35 * kk; } });
      ton.spiele('gh_loeffel', sw, 0.35);
      p.teil = 'Löffel in der Schale';
      yield* B.tu(p, 0.25, {}, {});
      yield* B.tu(p, 0.75, { hand: [undefined, () => { mund(p, m); return W(dinge.handFuerPunkt(d, spitze, m, gierW(p), 1, v, -0.25, 0, 2.6)); }], neigung: 0.2, nicken: 0.02, ellbogen: [undefined, 0.6] }, { jeBild: (u, kk) => { d.kipp = 0.55 - 0.8 * kk; d.dreh = 0.35 + 2.25 * kk; } });
      p.teil = 'Löffel am Mund';
      yield* B.tu(p, 0.45, { nicken: 0.06 });
      yield* B.tu(p, 0.6, { hand: [undefined, H2[1]], neigung: 0.18, nicken: 0, ellbogen: [undefined, 0] }, { jeBild: (u, kk) => { d.kipp = -0.25 * (1 - kk); d.dreh = 2.6 * (1 - kk); } });
      d.kipp = 0; d.dreh = 0;
    }
  }
  // Redner gestikuliert (freie Hand), Zuhörer schaut ihn an und nickt
  function* rede(p, hand, dauer) {
    const H = p === gast1 ? H1 : H2, i = hand;
    yield* B.tu(p, dauer, { hand: handArr(i, (u) => B.rel((i ? -0.14 : 0.18) + 0.05 * Math.sin(u * dauer * 5), 0.98 + 0.08 * Math.sin(u * dauer * 3.1), 0.36)), nicken: (u) => 0.05 * Math.sin(u * dauer * 4) }, { ein: 0.4 });
    yield* B.tu(p, 0.5, { hand: handArr(i, H[i]), nicken: 0 });
  }
  function* hoere(p, dauer) { yield* B.tu(p, dauer, { nicken: (u) => (u > 0.5 ? 0.12 * Math.sin((u - 0.5) * 20) : 0) }); }
  function* lache(p, dauer = 1.4) {
    p.lacht = dauer; p.teil = 'lacht';
    ton.spiele('gh_lachen', p.modell.kopf.getWorldPosition(V()), 0.55, 0, p === gast1 ? 1.0 : 0.85);
    yield* B.tu(p, dauer, { nicken: (u) => -0.3 * Math.sin(Math.min(1, u * 1.6) * P) }, {});
  }
  function* stossAn() {
    // beide Becher (linke Hände) treffen sich über der Tischmitte
    const M = haus.punkt(-2.27, 1.02, 1.0), v1 = V(), v2 = V(), a = V(), b = V();
    const z1 = () => { a.set(M.x, M.y, M.z); a.add(V(0, 0, -0.045).applyAxisAngle(V(0, 1, 0), haus.dreh)); return W(dinge.handFuer(becher1, a, gierW(gast1), -1, v1, 0.15)); };
    const z2 = () => { b.set(M.x, M.y, M.z); b.add(V(0, 0, 0.045).applyAxisAngle(V(0, 1, 0), haus.dreh)); return W(dinge.handFuer(becher2, b, gierW(gast2), -1, v2, 0.15)); };
    yield* parallel(B.tu(gast1, 0.9, { hand: [z1, undefined], neigung: 0.25 }, { jeBild: (u, k) => { becher1.kipp = 0.15 * k; } }),
      B.tu(gast2, 0.9, { hand: [z2, undefined], neigung: 0.3 }, { jeBild: (u, k) => { becher2.kipp = 0.15 * k; } }));
    ton.spiele('gh_anstossen', M, 0.75);
    gast1.teil = gast2.teil = 'stoßen an';
    yield* parallel(B.tu(gast1, 0.3, {}), B.tu(gast2, 0.3, {}));
    becher1.kipp = 0; becher2.kipp = 0;
    yield* parallel(trinke(gast1, 0, becher1, H1[0], { nachfuellen: true }), trinke(gast2, 0, becher2, H2[0], { nachfuellen: true }));
  }
  function* tischLauf(p) {
    let nr = Math.floor(Math.random() * SAETZE.gaeste.length);
    yield* parallel(B.warte(gast1, 0.3, { hand: H1 }), B.warte(gast2, 0.3, { hand: H2 }));
    for (;;) {
      gast1.schritt = 'isst'; gast2.schritt = 'isst';
      yield* parallel(essen(gast2, loeffel2, 2), (function* () { yield* B.warte(gast1, 1.5, { hand: H1 }); yield* trinke(gast1, 0, becher1, H1[0], { schluck: 0.12, nachfuellen: true }); })());
      // Gespräch: nur mit Sprechblasen, wenn die Spielfigur in der Nähe ist
      const g = SAETZE.gaeste[nr++ % SAETZE.gaeste.length], sagt = nahSpieler(gast1, 9);
      const [erster, zweiter] = Object.keys(g).filter((k) => k === 'gast1' || k === 'gast2');
      const pe = erster === 'gast1' ? gast1 : gast2, pz = pe === gast1 ? gast2 : gast1;
      gast1.schritt = 'redet'; gast2.schritt = 'redet';
      B.blicke(pz, pe.modell.kopf.getWorldPosition(V())); B.blicke(pe, pz.modell.kopf.getWorldPosition(V()));
      if (sagt) B.sprich(pe, g[erster]);
      yield* parallel(rede(pe, pe === gast1 ? 1 : 0, 2.6), hoere(pz, 2.6));
      if (sagt) B.sprich(pz, g[zweiter]);
      yield* parallel(rede(pz, pz === gast1 ? 1 : 0, 2.4), hoere(pe, 2.4));
      if (g.lacht) {
        if (sagt) B.sprich(g.lacht === 'beide' ? pe : (g.lacht === 'gast1' ? gast1 : gast2), wahl(SAETZE.lachen));
        yield* parallel(g.lacht !== 'gast2' ? lache(gast1) : B.warte(gast1, 1.4), g.lacht !== 'gast1' ? lache(gast2, 1.2) : B.warte(gast2, 1.2));
      }
      if (g.anstossen || magdKrugAmTisch()) { gast1.schritt = 'stossen an'; gast2.schritt = 'stossen an'; yield* stossAn(); }
      B.blicke(gast1, null); B.blicke(gast2, null);
      yield* parallel(B.warte(gast1, zufall(2, 4), { hand: H1 }), B.warte(gast2, zufall(1.5, 3), { hand: H2 }));
    }
  }
  let krugGebracht = 0;
  const magdKrugAmTisch = () => { if (krugGebracht === 1) { krugGebracht = 2; return true; } return false; };

  // ===================================================================== Schankmagd
  const MH = () => [B.rel(0.15, 0.88, 0.05), B.rel(-0.15, 0.88, 0.05)];
  function* bringeKrug(p) {
    yield* B.gehe(p, pfad('schank'), -P / 2);
    yield* nimm(p, 1, magdKrug, { dauer: 0.65, blick: true });
    // erst anheben (der Krug hängt unter dem Henkel und soll nicht über den Schanktisch schleifen), dann tragen
    yield* B.tu(p, 0.4, { hand: [null, B.rel(-0.12, 1.24, 0.3)], neigung: 0.04 });
    const tragen = [null, B.rel(-0.16, 1.08, 0.28)];
    yield* B.tu(p, 0.3, { gier: -P / 2 + 0.6, hand: [null, B.rel(-0.14, 1.2, 0.3)] });
    yield* B.gehe(p, pfad('mitte', 't1'), -P / 2, { hand: tragen });
    p.teil = 'stellt Krug';
    yield* stelle(p, 1, magdKrug, O.krugTisch1, { dauer: 0.7 });
    p.teil = 'Krug steht';
    krugGebracht = 1;
    if (nahSpieler(p, 8)) B.sprich(p, wahl(SAETZE.magd.tisch));
    // zum zweiten Tisch und abwischen
    yield* B.gehe(p, pfad('gang', 't2'), P / 2);
    yield* wische(p);
    yield* B.gehe(p, pfad('gang', 'mitte', 'schank'), -P / 2);
  }
  function* holeKrug(p) {
    yield* B.gehe(p, pfad('mitte', 't1'), -P / 2);
    yield* nimm(p, 1, magdKrug, { dauer: 0.65 });
    yield* B.tu(p, 0.35, { hand: [null, B.rel(-0.14, 1.05, 0.3)], neigung: 0.05 });
    const tragen = [null, B.rel(-0.16, 1.08, 0.28)];
    yield* B.gehe(p, pfad('mitte', 'schank'), -P / 2, { hand: tragen });
    yield* B.tu(p, 0.4, { hand: [null, B.rel(-0.12, 1.24, 0.3)] });
    yield* stelle(p, 1, magdKrug, O.magdKrug, { dauer: 0.7, gier: -P / 2, blick: true });
    magdKrug.fuell = 0.8;
    yield* B.tu(p, 0.4, { gier: -P / 2 });
  }
  function* wische(p) {
    // Tischfläche vor der Magd: Mitte 0,42 m vor ihr; Neigung so, dass die Hand die Platte erreicht
    const mitteW = haus.punkt(p.pose.x + Math.sin(p.pose.gier) * 0.42, 0.79, p.pose.z + Math.cos(p.pose.gier) * 0.42), n = lehne(p, mitteW) + 0.05;
    dinge.nimm(tuchMagd, B.handHalter(p, 1)); dinge.zeige(tuchMagd, true);
    yield* B.tu(p, 0.6, { hand: [B.rel(0.2, 0.84, 0.3), B.rel(-0.05, 0.795, 0.42)], neigung: n }, { bogen: 0.06 });
    ton.spiele('gh_tuch', mitteW, 0.5);
    p.teil = 'wischt';
    const d = zufall(3, 4.5);
    yield* B.tu(p, d, { hand: [B.rel(0.22, 0.84, 0.32), (u) => B.rel(-0.04 + 0.09 * Math.sin(u * d * 5), 0.795, 0.42 + 0.07 * Math.sin(u * d * 2.5))], neigung: n }, { ein: 0.3 });
    yield* B.tu(p, 0.5, { hand: [null, null], neigung: 0.05 });
    dinge.zeige(tuchMagd, false);
  }
  // Eintopf: Schale am Schanktisch holen, am Herd mit der Kelle füllen, zum Gast an den Schanktisch bringen
  function* reiche(p, d, von, nach) {
    // Ding von einer Hand in die andere: beide Hände treffen sich vor dem Körper
    const vorn = B.rel(0.0, 1.02, 0.34);
    yield* B.tu(p, 0.5, { hand: von === 0 ? [vorn, B.rel(-0.06, 1.05, 0.36)] : [B.rel(0.06, 1.05, 0.36), vorn] });
    dinge.nimm(d, B.handHalter(p, nach)); p.halten[nach] = d; p.halten[von] = null;
    yield* B.tu(p, 0.35, { hand: nach === 0 ? [B.rel(0.12, 1.0, 0.3), null] : [null, B.rel(-0.12, 1.0, 0.3)] });
  }
  function* eintopf(p, a) {
    a.zustand = 'holt';
    yield* B.gehe(p, pfad('schank'), -P / 2);
    dinge.loese(magdLoeffel); dinge.zeige(magdLoeffel, false);
    yield* nimm(p, 1, magdSchale, { dauer: 0.7, blick: true, neigung: 0.3 });
    yield* B.gehe(p, pfad('mitte', 'herd'), P / 2, { hand: [null, B.rel(-0.12, 1.0, 0.3)] });
    yield* reiche(p, magdSchale, 1, 0);
    // Kelle vom Herdrand nehmen, umrühren, schöpfen, in die Schale gießen
    yield* nimm(p, 1, kelle, { dauer: 0.8, neigung: 0.7 });
    const kessel = haus.punkt(D.herd.x, 0.88, D.herd.z), spitze = dinge.punktSpitze(kelle), v = V(), kp = V();
    ton.spiele('gh_loeffel', kessel, 0.5);
    p.teil = 'rührt';
    yield* B.tu(p, 2.2, { hand: [undefined, (u) => W(dinge.handFuerPunkt(kelle, spitze, kp.set(kessel.x + 0.07 * Math.cos(u * 9), kessel.y, kessel.z + 0.07 * Math.sin(u * 9)), gierW(p), 1, v, 0.45, 0, 0))], neigung: 0.3 }, { ein: 0.6, jeBild: (u, k) => { kelle.kipp = 0.45 * k; } });
    const schaleW = V();
    const ueberSchale = (roll) => () => { schaleW.copy(magdSchale.netz.position); schaleW.y += 0.07; return W(dinge.handFuerPunkt(kelle, spitze, schaleW, gierW(p), 1, v, 0.2, roll, 0)); };
    yield* B.tu(p, 0.9, { hand: [undefined, ueberSchale(0)], neigung: 0.15 }, { jeBild: (u, k) => { kelle.kipp = 0.45 - 0.25 * k; } });
    dinge.setzeFarbe(magdSchale, FARBE.eintopf);
    ton.spiele('gh_giessen', magdSchale.netz.position, 0.35);
    p.teil = 'schöpft';
    yield* B.tu(p, 0.8, { hand: [undefined, ueberSchale(0.9)] }, { jeBild: (u, k) => { kelle.roll = 0.9 * k; magdSchale.fuell = 0.85 * k; } });
    kelle.roll = 0; kelle.kipp = 0;
    yield* stelle(p, 1, kelle, O.kelle, { dauer: 0.8, neigung: 0.7, gier: P / 2, laut: false });
    dinge.legeAuf(magdLoeffel, magdSchale, [0.035, 0.03, 0.0], 0.5); magdLoeffel.auf.kipp = -0.35; dinge.zeige(magdLoeffel, true);
    yield* B.gehe(p, pfad('mitte', [-1.55, -0.3], 'ausgabe'), P, { hand: [B.rel(0.12, 1.0, 0.3), null] });
    p.teil = 'stellt Schale';
    yield* stelle(p, 0, magdSchale, O.ausgabeMagd, { dauer: 0.8, neigung: 0.4, blick: true });
    B.sprich(p, wahl(SAETZE.magd.eintopf), { vorrang: true });
    a.zustand = 'bereit'; a.ding = magdSchale; a.speise = magdLoeffel;
    bereitstehend.push({ d: magdSchale, ware: 'eintopf', speise: magdLoeffel, magd: true });
    a.fertig(magdSchale, magdLoeffel);
    yield* B.gehe(p, pfad([-1.55, -0.3], 'mitte', 'schank'), -P / 2);
  }
  function* magdRaeumt(p, b) {
    bereitstehend.splice(bereitstehend.indexOf(b), 1);
    yield* B.gehe(p, pfad('mitte', [-1.55, -0.3], 'ausgabe'), P);
    dinge.loese(magdLoeffel); dinge.zeige(magdLoeffel, false);
    yield* nimm(p, 0, magdSchale, { neigung: 0.4, blick: true });
    magdSchale.fuell = 0;
    yield* B.gehe(p, pfad([-1.55, -0.3], 'mitte', 'schank'), -P / 2, { hand: [B.rel(0.12, 1.0, 0.3), null] });
    yield* reiche(p, magdSchale, 0, 1);
    yield* stelle(p, 1, magdSchale, O.magdSchale, { gier: 0, blick: true, neigung: 0.3 });
    dinge.legeAuf(magdLoeffel, magdSchale, [0.035, 0.03, 0.0], 0.5); magdLoeffel.auf.kipp = -0.35; dinge.zeige(magdLoeffel, true);
    yield* B.tu(p, 0.4, { gier: -P / 2 });
  }
  function* magdLauf(p) {
    let runde = 0;
    for (;;) {
      if (magdAuftraege.length) { p.schritt = 'eintopf'; yield* eintopf(p, magdAuftraege.shift()); continue; }
      const leer = bereitstehend.find((b) => b.magd && b.leer);
      if (leer && hyp(spieler().pos.x - leer.d.netz.position.x, spieler().pos.z - leer.d.netz.position.z) > 1.6) { p.schritt = 'raeumt'; yield* magdRaeumt(p, leer); continue; }
      runde++;
      if (magdKrug.ort.z > 0) { p.schritt = 'holt Krug'; yield* holeKrug(p); }
      else { p.schritt = 'bringt Krug'; yield* bringeKrug(p); }
      p.schritt = 'wartet';
      yield* B.tu(p, 0.5, { hand: MH(), neigung: 0.03 });
      yield* B.halte(p, () => magdAuftraege.length > 0, zufall(3, 7));
    }
  }

  // --- Abläufe starten ---
  wirt.lauf = wirtLauf(wirt);
  reisender.lauf = reisenderLauf(reisender);
  herdgast.lauf = herdgastLauf(herdgast);
  gast1.lauf = tischLauf(gast1);
  magd.lauf = magdLauf(magd);

  return {
    bestelle, beschaeftigt, streiche, raeumeSofort, stelleBereit, wirt, magd, personen: per,
    // Satz in der Sprechblase einer Person (Vorrang: Antworten an die Spielfigur)
    sage(p, text) { return B.sprich(p, text, { vorrang: true }); }, dinge: { regal, putzBecher, magdKrug, magdSchale, kelle, schlaegel, becherReisender, becherHerd, becher1, becher2, loeffel2, muenzen },
    // Die Figur ist eingetreten: Der Wirt nickt ihr zu
    gruesse() { gruss = true; },
    // Gefäß auf dem Schanktisch ist leer (die Figur hat getrunken bzw. gegessen): später abräumen
    leer(d) { const b = bereitstehend.find((x) => x.d === d); if (b) b.leer = true; },
    hahn, strahl,
  };
}
