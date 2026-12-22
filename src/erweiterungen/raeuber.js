// Räuberlager und Wachposten (Etappe M7). Zwei Lager aus Zelten und einer Flechthütte mit Lagerfeuer (im Westwald
// und an der Südfurt) mit je drei Räubern; bei schlechtem Ruf der Figur kommen in jedes Lager bis zu zwei weitere dazu
// (Zulauf). Ein Wachposten mit zwei Wächtern steht an der Ostfurt. Wie die Leute der Figur begegnen, hängt an ihrem
// Ruf im Dorf (Schwellen: CONFIG.raeuber und CONFIG.auftraege.ruf):
// - Räuber: Wer zu ihnen hält (bis „zwielichtig“), bekommt Handel, Aufträge und Hinweise, bei „verhasst“ einmal am Tag
//   ein Geschenk. Von Unbekannten und Bekannten verlangen sie im Lager Wegzoll, verfolgen sie aber nicht. Wer geachtet
//   ist, dem laufen sie nach (ab „vertraut“ zu zweit) und fordern Wegzoll: zahlen oder weglaufen. Wen sie einholen,
//   dem nehmen sie ihn aus dem Beutel (ohne Gewalt); wer aus ihrem Umkreis entkommt, den lassen sie ziehen.
// - Wache: Verrufenen stellt sich der Wächter in den Weg und weist sie zurück; sonst beobachtet die Wache die Figur
//   misstrauisch und spricht sie an. Ab „vertraut“ grüßt sie freundlich, ab „hochgeachtet“ teilt sie Hinweise.
// - Dorf: Verrufene finden die Wohnhäuser verriegelt; Verhassten treten zwei Leute in den Weg und rufen sie hinaus.
// Kein Kampf, keine Verhaftung, keine Strafen. Gespräche laufen über die Erweiterung „auftraege“ (Zielart „leute“).
// Gespeichert wird nur, an welchem Spieltag in welchem Lager zuletzt Wegzoll gezahlt und ein Geschenk gegeben wurde.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { belege, vierecke } from '../dorf/flaechen.js';
import { LAGER, WACHE } from '../daten/raeuber.js';
import { LEUTE, TEXTE } from '../daten/auftraege.js';
import { SAETZE as SAETZE_GASTHAUS } from '../daten/gasthaus-saetze.js';
import { hyp } from '../kern/mathe.js';

const klemme = (v, a, b) => Math.max(a, Math.min(b, v));
const winkelDiff = (a, b) => { let d = (b - a) % (Math.PI * 2); if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2; return d; };
const flach = (g) => (g.index ? g.toNonIndexed() : g);
// Rückseite einer Fläche (Innenseite von Zeltbahn und Dach): Dreiecke umgedreht, Normalen gespiegelt
function rueckseite(g) {
  g = flach(g.clone());
  for (const name of Object.keys(g.attributes)) {
    const a = g.attributes[name], s = a.itemSize, arr = a.array;
    for (let i = 0; i < a.count; i += 3) for (let k = 0; k < s; k++) { const j1 = (i + 1) * s + k, j2 = (i + 2) * s + k, t = arr[j1]; arr[j1] = arr[j2]; arr[j2] = t; }
  }
  const n = g.attributes.normal.array;
  for (let i = 0; i < n.length; i++) n[i] = -n[i];
  return g;
}
// Stange von a nach b (Dreibein, Pfosten)
const HOCH = new THREE.Vector3(0, 1, 0);
function stange(a, b, r0, r1 = r0, n = 5) {
  const d = new THREE.Vector3().subVectors(b, a), l = d.length();
  const g = new THREE.CylinderGeometry(r1, r0, l, n).translate(0, l / 2, 0);
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(HOCH, d.normalize()));
  return g.translate(a.x, a.y, a.z);
}
const V = (x, y, z) => new THREE.Vector3(x, y, z);

export default {
  id: 'raeuber',
  reihenfolge: 330,
  erzeuge(K) {
    const C = K.CONFIG.raeuber, R = K.CONFIG.auftraege.ruf, B = K.CONFIG.bewohner, KD = K.CONFIG.dorf;
    const gel = K.gelaende, f = K.f, I = K.interaktion, M = K.DORF.mitte;
    // (die Erweiterung „auftraege“ entsteht vorher, steht aber erst nach dem Aufbau in K.erweiterungen)
    const af = () => K.erweiterungen.auftraege;
    const stufeAb = (id) => { const a = af(); return !!a && a.stufeAb(id); };
    const stufeBis = (id) => { const a = af(); return !!a && a.stufeBis(id); };
    const heute = () => Math.floor(K.tageslauf.zustand.stunden / 24);
    const melde = (text, art = '', dauer = 4500) => K.ui.meldung(text, art, dauer);
    const pfText = (n) => `${n} ${n === 1 ? 'Pfennig' : 'Pfennige'}`;
    const nameVon = (b) => (LEUTE[b.id] ? LEUTE[b.id].name : 'Jemand');
    let nr = 0;
    const aus = (liste) => liste[nr++ % liste.length];
    const frisch = () => ({ zoll: {}, geschenk: {} });
    let z = frisch();

    const gruppe = new THREE.Group();
    gruppe.name = 'raeuber';
    K.szene.add(gruppe);
    const matAussen = K.dorf.materialien.aussen;
    const matDing = new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true });
    const matFlamme = new THREE.MeshBasicMaterial({ color: 0xff9a3c }), matKern = new THREE.MeshBasicMaterial({ color: 0xffe08a });
    const geoFlamme = new THREE.ConeGeometry(0.21, 0.58, 7).translate(0, 0.29, 0), geoKern = new THREE.ConeGeometry(0.11, 0.36, 6).translate(0, 0.18, 0);
    function farbig(geo, hex) {
      geo = flach(geo);
      if (geo.attributes.uv) geo.deleteAttribute('uv');
      const c = new THREE.Color(hex), n = geo.attributes.position.count, a = new Float32Array(n * 3);
      for (let i = 0; i < n; i++) { a[i * 3] = c.r; a[i * 3 + 1] = c.g; a[i * 3 + 2] = c.b; }
      geo.setAttribute('color', new THREE.BufferAttribute(a, 3));
      return geo;
    }
    // Ort (Lager oder Wachposten): Punkt relativ zur Mitte (gedreht mit dreh) in Weltkoordinaten
    function ort(D) {
      const c = Math.cos(D.dreh), s = Math.sin(D.dreh);
      return { D, id: D.id, x: D.x, z: D.z, dreh: D.dreh, welt: (rx, rz) => ({ x: D.x + rx * c + rz * s, z: D.z - rx * s + rz * c }) };
    }
    const setze = (geo, x, y, zz, gier = 0) => flach(geo.rotateY(gier).translate(x, y, zz));
    const feuerListe = [];

    // ------------------------------------------------------------------ Bauten (je Ort ein Netz mit dem Dorfmaterial)
    // Zeltbahn unten dunkler (Staub und Nässe), zum First heller
    const verlauf = (g, H) => { const p = g.attributes.position, c = g.attributes.color; for (let i = 0; i < p.count; i++) { const k = 0.72 + 0.28 * klemme(p.getY(i) / H, 0, 1); c.setXYZ(i, c.getX(i) * k, c.getY(i) * k, c.getZ(i) * k); } return g; };
    function zelt(teile, x, y, zz, gier, farbe) {
      const W = 1.2, H = 1.6, T = 1.35, S = 0.1, roh = [];
      for (const s of [1, -1]) {
        // (jede Dachseite aus zwei Bahnen: Der First hängt in der Mitte etwas durch)
        for (const [a, b] of [[-T, 0], [0, T]]) {
          const ha = a === 0 ? H - S : H, hb = b === 0 ? H - S : H;
          const dach = vierecke([{ ecken: [[0, ha, a], [0, hb, b], [s * W, 0, b], [s * W, 0, a]], aus: [s * H, W, 0] }]);
          roh.push(verlauf(belege(rueckseite(dach), farbe, 0.62, { geschuetzt: true }), H), verlauf(belege(dach, farbe, 1), H));
        }
        // vorn je eine zurückgeschlagene Klappe
        const klappe = vierecke([{ ecken: [[0, H, T], [s * W, 0, T], [s * W * 0.5, 0.15, T + 0.4]], aus: [s * 0.4, 0.2, 1] }]);
        roh.push(verlauf(belege(rueckseite(klappe), farbe, 0.6, { geschuetzt: true }), H), verlauf(belege(klappe, farbe, 0.86), H));
        // Spannleine mit Hering an jeder Ecke der Vorder- und Rückseite
        for (const e of [-1, 1]) roh.push(belege(stange(V(s * 0.25, H * 0.82, e * (T + 0.02)), V(s * (W + 0.75), 0.02, e * (T + 0.55)), 0.006), 0xb9ad8c, 1));
      }
      const rueck = vierecke([{ ecken: [[-W, 0, -T], [W, 0, -T], [0, H, -T]], aus: [0, 0, -1] }]);
      roh.push(verlauf(belege(rueckseite(rueck), farbe, 0.6, { geschuetzt: true }), H), verlauf(belege(rueck, farbe, 0.9), H));
      for (const e of [-1, 1]) roh.push(belege(new THREE.CylinderGeometry(0.025, 0.03, H + 0.16, 5).translate(0, (H + 0.16) / 2, e * (T + 0.03)), 'balken', 0.8, { eigen: [0.2, 0.8] }));
      roh.push(belege(new THREE.CylinderGeometry(0.022, 0.022, 2 * T + 0.2, 5).rotateX(Math.PI / 2).translate(0, H + 0.01, 0), 'balken', 0.8, { eigen: [0.2, 0.8] }));
      roh.push(belege(new THREE.BoxGeometry(2 * W - 0.25, 0.05, 2 * T - 0.1).translate(0, 0.025, 0), 'heu', 0.9, { geschuetzt: true }));
      for (const g of roh) teile.push(setze(g, x, y, zz, gier));
      K.physik.quader({ x, z: zz, y0: y - 0.3, y1: y + H, hx: W, hz: T, dreh: gier, cannonKoerper: false });
    }
    function huette(teile, x, y, zz, gier) {
      const r = 1.6, h = 1.3, dach = () => new THREE.ConeGeometry(r + 0.42, 1.6, 14, 1, true).translate(0, h + 0.64, 0);
      const roh = [
        belege(new THREE.CylinderGeometry(r, r * 1.03, h, 14, 1, true).translate(0, h / 2, 0), 'flecht', 1),
        belege(rueckseite(dach()), 'stroh', 0.55, { geschuetzt: true }), belege(dach(), 'stroh', 1),
        // Fell vor dem Eingang
        belege(new THREE.BoxGeometry(0.85, 1.12, 0.04).translate(0, 0.58, r + 0.03), 0x5b4636, 1),
        belege(new THREE.BoxGeometry(1.05, 0.08, 0.08).translate(0, 1.16, r + 0.04), 'balken', 0.8),
      ];
      for (const g of roh) teile.push(setze(g, x, y, zz, gier));
      K.physik.zylinder({ x, z: zz, r: r + 0.1, y0: y - 0.3, y1: y + 2.8 });
    }
    function stamm(teile, x, y, zz, gier) {
      teile.push(setze(belege(new THREE.CylinderGeometry(0.19, 0.21, 1.5, 8).rotateZ(Math.PI / 2).translate(0, 0.2, 0), 'balken', 0.95, { eigen: [1, 0.3] }), x, y, zz, gier));
      K.physik.quader({ x, z: zz, y0: y - 0.3, y1: y + 0.4, hx: 0.75, hz: 0.2, dreh: gier, cannonKoerper: false });
    }
    function kiste(teile, x, y, zz, gier) {
      teile.push(setze(belege(new THREE.BoxGeometry(0.85, 0.46, 0.5).translate(0, 0.23, 0), 'bohlen', 0.9, { meter: 0.9 }), x, y, zz, gier));
      for (const e of [-0.3, 0.3]) teile.push(setze(belege(new THREE.BoxGeometry(0.05, 0.48, 0.52).translate(e, 0.24, 0), 0x3a3a3e, 1), x, y, zz, gier));
      K.physik.quader({ x, z: zz, y0: y - 0.3, y1: y + 0.47, hx: 0.43, hz: 0.26, dreh: gier, cannonKoerper: false });
    }
    function holzstoss(teile, x, y, zz, gier) {
      for (let i = 0; i < 9; i++) {
        const reihe = i < 4 ? 0 : i < 7 ? 1 : 2, n = i - [0, 4, 7][reihe], breit = [4, 3, 2][reihe];
        teile.push(setze(belege(new THREE.CylinderGeometry(0.1, 0.11, 1.1, 7).rotateX(Math.PI / 2).translate((n - (breit - 1) / 2) * 0.21, 0.11 + reihe * 0.18, 0), 'balken', 0.8 + 0.06 * (i % 3), { eigen: [1, 0.3] }), x, y, zz, gier));
      }
      K.physik.quader({ x, z: zz, y0: y - 0.3, y1: y + 0.55, hx: 0.45, hz: 0.56, dreh: gier, cannonKoerper: false });
    }
    function sack(teile, x, y, zz, w) {
      teile.push(setze(belege(new THREE.SphereGeometry(0.26, 8, 6).scale(1, 1.25, 0.85).translate(0, 0.3, 0), 0x9a8a68, 1), x, y, zz, w));
      teile.push(setze(belege(new THREE.CylinderGeometry(0.05, 0.08, 0.14, 6).translate(0, 0.66, 0), 0x8a7a5a, 1), x, y, zz, w));
    }
    // Feuerstelle mit Steinkranz; im Lager mit Dreibein und Kessel. Eintrag für die Feuerliste des Dorfs (Licht,
    // Wärme, Knistern, Fackel entzünden), solange die Kamera nahe ist
    function feuerstelle(teile, id, x, y, zz, nrF, kessel) {
      for (let i = 0; i < 10; i++) {
        const w = (i / 10) * Math.PI * 2 + 0.2, rr = 0.52 + 0.03 * Math.sin(i * 3.1), s = 0.1 + 0.03 * Math.sin(i * 1.7 + 1);
        teile.push(setze(belege(new THREE.DodecahedronGeometry(s, 0).scale(1.3, 0.8, 1).rotateY(i * 1.3).translate(Math.sin(w) * rr, s * 0.45, Math.cos(w) * rr), 'stein', 0.9), x, y, zz));
      }
      teile.push(setze(belege(new THREE.CylinderGeometry(0.42, 0.44, 0.03, 10).translate(0, 0.015, 0), 0x3a3632, 1), x, y, zz));
      for (let i = 0; i < 4; i++) teile.push(setze(belege(new THREE.CylinderGeometry(0.045, 0.055, 0.62, 6).rotateX(Math.PI / 2 - 0.24).rotateY(i * 1.6 + 0.3).translate(0, 0.11, 0), 0x4a3424, 1), x, y, zz));
      if (kessel) {
        const top = V(0, 1.42, 0);
        for (let i = 0; i < 3; i++) { const w = (i / 3) * Math.PI * 2 + 0.5; teile.push(setze(belege(stange(V(Math.sin(w) * 0.72, 0, Math.cos(w) * 0.72), top, 0.026, 0.02), 'balken', 0.7, { eigen: [0.2, 0.8] }), x, y, zz)); }
        teile.push(setze(belege(stange(V(0, 1.42, 0), V(0, 0.8, 0), 0.007), 0x2e2e32, 1), x, y, zz));
        teile.push(setze(belege(new THREE.CylinderGeometry(0.17, 0.13, 0.22, 10).translate(0, 0.69, 0), 0x2c2c30, 1), x, y, zz));
        teile.push(setze(belege(new THREE.TorusGeometry(0.17, 0.008, 4, 10, Math.PI).rotateY(Math.PI / 2).translate(0, 0.8, 0), 0x2e2e32, 1), x, y, zz));
      }
      const flamme = new THREE.Group(), aussen = new THREE.Mesh(geoFlamme, matFlamme), kern = new THREE.Mesh(geoKern, matKern);
      flamme.add(aussen, kern); flamme.position.set(x, y + 0.1, zz);
      gruppe.add(flamme);
      const eintrag = { id: `raeuber-${id}`, x, y: y + 0.3, z: zz, innen: false, deckeY: Infinity, flamme, aussen, kern, versatz: nrF * 2.3 + 0.7, flackern: 1, fremd: true, kraft: 1 };
      K.physik.zylinder({ x, z: zz, r: 0.55, y0: y - 0.3, y1: y + 0.9 });
      I.fuegeZielHinzu({ art: 'feuer', id: `raeuber-${id}-fackel`, x, y, z: zz, r: 1.7, feuer: eintrag });
      const q = { id, x, y, z: zz, eintrag, flamme, nr: nrF };
      feuerListe.push(q);
      return q;
    }

    // ------------------------------------------------------------------ Leute
    // Gestalt der Dorfbewohner; Räuber mit Knüppel oder Speer, Wächter mit Nasalhelm, Speer und Mandelschild
    function ausstattung(m, d, wache) {
      if (d.waffe === 'speer' || wache) {
        m.wurzel.add(new THREE.Mesh(mergeGeometries([farbig(new THREE.CylinderGeometry(0.017, 0.022, 2.1, 5).translate(0.3, 1.05, 0.24), 0x6b4f34), farbig(new THREE.ConeGeometry(0.032, 0.2, 5).translate(0.3, 2.2, 0.24), 0x6e7076)]), matDing));
        m.arme[1].rotation.x = -0.75;
      }
      if (d.waffe === 'knueppel') m.arme[0].add(new THREE.Mesh(farbig(new THREE.CylinderGeometry(0.026, 0.046, 0.68, 6).translate(0, -0.95, 0.03), 0x5a432e), matDing));
      if (wache) {
        const helm = mergeGeometries([
          farbig(new THREE.SphereGeometry(0.124, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, 1.32, 1.08).translate(0, 0.158, -0.006), 0x80838a),
          farbig(new THREE.CylinderGeometry(0.126, 0.126, 0.024, 10, 1, true).scale(1, 1, 1.08).translate(0, 0.164, -0.006), 0x5e6066),
          farbig(new THREE.BoxGeometry(0.022, 0.09, 0.012).translate(0, 0.122, 0.124), 0x80838a),
        ]);
        m.kopf.add(new THREE.Mesh(helm, matDing));
        // Mandelschild auf dem Rücken (Spitze nach unten)
        const umriss = [[0, 0.5], [0.25, 0.44], [0.27, 0.14], [0, -0.62], [-0.27, 0.14], [-0.25, 0.44]].map(([x, y]) => [x, y, 0]);
        const vorn = vierecke([{ ecken: umriss, aus: [0, 0, 1] }]), hinten = vierecke([{ ecken: umriss, aus: [0, 0, -1] }]);
        const schild = mergeGeometries([farbig(vorn, d.schild || 0x8a2a22), farbig(hinten, 0x6b5238), farbig(new THREE.SphereGeometry(0.05, 6, 4).scale(1, 1, 0.5).translate(0, 0.12, 0.01), 0x9a8a5a)]);
        const sm = new THREE.Mesh(schild, matDing);
        sm.position.set(0, 1.08, -0.2); sm.rotation.set(0.12, Math.PI, 0);
        m.koerper.add(sm);
      }
    }
    function person(d, o, rolle, nrP) {
      const wache = rolle === 'waechter';
      const m = K.bewohner.baueFigur({ frau: false, kleid: d.kleid, haar: d.haar, kopf: d.kopf || 'ohne', kapuze: d.kapuze, bart: !!d.bart });
      ausstattung(m, d, wache);
      m.wurzel.visible = false;
      gruppe.add(m.wurzel);
      const b = {
        id: d.id, rolle, d, ort: o, nr: nrP, modell: m, pos: new THREE.Vector3(), gier: 0, zielGier: 0, kopfGier: 0, tempo: 0, phase: nrP * 1.9,
        art: d.platz, heim: null, punkte: null, pNr: 0, uhr: 2 + nrP, haelt: 0, angesprochen: 0, satz: nrP, sichtbar: false, da: true,
        ab: d.ab || null, modus: 'ruhe', ruft: 0, fest: 0, speer: d.waffe === 'speer' || wache, blasenHoehe: 1.95,
      };
      if (d.platz === 'geht') { b.punkte = d.punkte.map(([x, zz]) => o.welt(x, zz)); b.heim = { ...b.punkte[0], gier: 0 }; }
      else {
        const p = o.welt(d.x, d.z);
        b.heim = { x: p.x, z: p.z, gier: d.platz === 'sitzt' ? Math.atan2(o.feuer.x - p.x, o.feuer.z - p.z) : (d.gier || 0) + o.dreh };
      }
      b.pos.set(b.heim.x, gel.hoehe(b.heim.x, b.heim.z), b.heim.z);
      if (b.art === 'sitzt') { b.sitzY = b.pos.y + o.sitzH; b.pos.y = b.sitzY - 0.92 * m.wurzel.scale.y + 0.08; b.blasenHoehe = 1.5; }
      b.gier = b.zielGier = b.heim.gier;
      b.ziel = I.fuegeZielHinzu({ art: 'leute', id: d.id, x: b.pos.x, y: gel.hoehe(b.pos.x, b.pos.z), z: b.pos.z, r: 2.0, bewohner: b, aktiv: false });
      return b;
    }

    // ------------------------------------------------------------------ Lager
    const lager = LAGER.map((D, nrL) => {
      const o = ort(D), teile = [], y0 = gel.hoehe(D.x, D.z);
      o.sitzH = 0.4;
      o.feuer = feuerstelle(teile, D.id, D.x, y0, D.z, nrL, true);
      for (const [rx, rz, gier, farbe] of D.zelte) { const p = o.welt(rx, rz); zelt(teile, p.x, gel.hoehe(p.x, p.z), p.z, gier + D.dreh, farbe); }
      { const [rx, rz, gier] = D.huette, p = o.welt(rx, rz); huette(teile, p.x, gel.hoehe(p.x, p.z), p.z, gier + D.dreh); }
      { const [rx, rz, gier] = D.kiste, p = o.welt(rx, rz); kiste(teile, p.x, gel.hoehe(p.x, p.z), p.z, gier + D.dreh); }
      { const [rx, rz, gier] = D.holz, p = o.welt(rx, rz); holzstoss(teile, p.x, gel.hoehe(p.x, p.z), p.z, gier + D.dreh); }
      D.saecke.forEach(([rx, rz], i) => { const p = o.welt(rx, rz); sack(teile, p.x, gel.hoehe(p.x, p.z), p.z, i * 1.3); });
      // Sitzstämme: unter den Räubern am Feuer und ein freier für die Figur
      const leute = [...D.leute, ...(D.zulauf || [])].map((d, i) => person(d, o, 'raeuber', nrL * 7 + i));
      const stammAn = (px, pz) => { const gier = Math.atan2(o.feuer.x - px, o.feuer.z - pz); stamm(teile, px, gel.hoehe(px, pz), pz, gier); return gier; };
      for (const b of leute) if (b.art === 'sitzt') stammAn(b.heim.x, b.heim.z);
      {
        const p = o.welt(D.stamm[0], D.stamm[1]), gier = stammAn(p.x, p.z), y = gel.hoehe(p.x, p.z), ax = p.x + Math.sin(gier) * 0.42, az = p.z + Math.cos(gier) * 0.42;
        I.fuegeZielHinzu({ art: 'sitz', id: `raeuber-${D.id}-sitz`, x: p.x, y, z: p.z, ax, az, gier, r: 1.25, sx: p.x, sy: y + 0.4, sz: p.z, tisch: null, besetzt: false, mx: p.x, mz: p.z, halb: 0.21 });
      }
      const netz = new THREE.Mesh(mergeGeometries(teile), matAussen);
      netz.name = `raeuber-${D.id}`; netz.castShadow = true; netz.receiveShadow = true;
      gruppe.add(netz);
      return { ...o, name: D.name, netz, leute, anfuehrer: leute.find((b) => b.id === D.anfuehrer) || leute[0], st: { modus: 'ruhe', trupp: [], uhr: 0, rufUhr: 0, abgewiesen: false, gemeldet: false } };
    });

    // ------------------------------------------------------------------ Wachposten
    const wache = (() => {
      const D = WACHE, o = ort(D), teile = [], y = gel.hoehe(D.x, D.z), at = (rx, rz) => o.welt(rx, rz);
      o.sitzH = 0.45;
      const fp = at(D.feuer[0], D.feuer[1]);
      o.feuer = feuerstelle(teile, D.id, fp.x, gel.hoehe(fp.x, fp.z), fp.z, 7, false);
      // Unterstand: vier Pfosten, Pultdach aus Schindeln (vorn höher), Rückwand aus Flechtwerk, Bank
      const roh = [];
      for (const [px, pz, ph] of [[-1.4, -0.9, 1.95], [1.4, -0.9, 1.95], [-1.4, 0.95, 2.25], [1.4, 0.95, 2.25]]) roh.push(belege(stange(V(px, 0, pz), V(px, ph, pz), 0.07, 0.06, 6), 'balken', 0.85, { eigen: [0.3, 1] }));
      const dach = vierecke([{ ecken: [[-1.65, 1.92, -1.15], [1.65, 1.92, -1.15], [1.65, 2.28, 1.2], [-1.65, 2.28, 1.2]], aus: [0, 1, -0.15] }]);
      roh.push(belege(rueckseite(dach), 'schindel', 0.6, { geschuetzt: true }), belege(dach, 'schindel', 1));
      const wand = vierecke([{ ecken: [[-1.4, 0, -0.92], [1.4, 0, -0.92], [1.4, 1.92, -0.92], [-1.4, 1.92, -0.92]], aus: [0, 0, -1] }]);
      roh.push(belege(wand, 'flecht', 1), belege(rueckseite(wand), 'flecht', 0.7, { geschuetzt: true }));
      roh.push(belege(new THREE.BoxGeometry(2.2, 0.07, 0.36).translate(0, 0.42, -0.45), 'bohlen', 0.9, { quer: true }));
      for (const e of [-0.9, 0.9]) roh.push(belege(new THREE.BoxGeometry(0.08, 0.4, 0.3).translate(e, 0.2, -0.45), 'balken', 0.8));
      for (const g of roh) teile.push(setze(g, D.x, y, D.z, D.dreh));
      K.physik.quader({ x: D.x - Math.sin(D.dreh) * 0.92, z: D.z - Math.cos(D.dreh) * 0.92, y0: y - 0.3, y1: y + 1.95, hx: 1.45, hz: 0.08, dreh: D.dreh });
      for (const [px, pz] of [[-1.4, 0.95], [1.4, 0.95]]) { const p = at(px, pz); K.physik.zylinder({ x: p.x, z: p.z, r: 0.09, y0: y - 0.3, y1: y + 2.2 }); }
      { const p = at(0, -0.45); K.physik.quader({ x: p.x, z: p.z, y0: y - 0.3, y1: y + 0.45, hx: 1.1, hz: 0.18, dreh: D.dreh, cannonKoerper: false }); }
      const netz = new THREE.Mesh(mergeGeometries(teile), matAussen);
      netz.name = 'raeuber-wache'; netz.castShadow = true; netz.receiveShadow = true;
      gruppe.add(netz);
      const leute = D.leute.map((d, i) => person(d, o, 'waechter', 40 + i));
      return { ...o, name: D.name, netz, leute, st: { modus: 'ruhe', gegruesst: false, rufUhr: 0, gemeldet: false } };
    })();
    const alleLeute = [...lager.flatMap((L) => L.leute), ...wache.leute];

    // ------------------------------------------------------------------ Bewegung und Darstellung der Leute
    // Schritt zu einem Punkt: lenkt um Hindernisse (Stämme, Zelte), meidet tiefes Wasser; true: angekommen
    const WINKEL = [0, 0.55, -0.55, 1.1, -1.1, 1.6, -1.6];
    function gehe(b, x, zz, tempo, dt, bis = 0.2) {
      const dx = x - b.pos.x, dz = zz - b.pos.z, d = hyp(dx, dz);
      if (d < bis) { b.tempo = 0; return true; }
      const s = Math.min(d, tempo * dt), w0 = Math.atan2(dx, dz);
      for (const w of WINKEL) {
        const nx = b.pos.x + Math.sin(w0 + w) * s, nz = b.pos.z + Math.cos(w0 + w) * s;
        if (K.physik.blockiert(nx, nz, b.pos.y, B.radius) || gel.wassertiefe(nx, nz) > 0.5) continue;
        b.pos.x = nx; b.pos.z = nz; b.pos.y = gel.hoehe(nx, nz);
        b.zielGier = w0 + w; b.tempo = tempo; b.fest = 0;
        return false;
      }
      b.tempo = 0; b.fest += dt;
      return false;
    }
    function zeichne(b, dt, p) {
      const m = b.modell, geht = b.tempo > 0.1, sitzt = b.art === 'sitzt';
      const vorher = Math.floor(b.phase / Math.PI);
      b.phase += dt * (geht ? 2.2 + b.tempo * 2.6 : 1.1);
      if (geht && Math.floor(b.phase / Math.PI) !== vorher && hyp(f.pos.x - b.pos.x, f.pos.z - b.pos.z) < K.CONFIG.spuren.leuteWeite) {
        const seite = Math.floor(b.phase / Math.PI) % 2 ? 1 : -1, c = Math.cos(b.gier), sn = Math.sin(b.gier), px = b.pos.x + c * seite * 0.1, pz = b.pos.z - sn * seite * 0.1;
        K.spuren.melde({ art: 'leute', x: px, y: gel.hoehe(px, pz), z: pz, gier: b.gier, seite, untergrund: gel.untergrund(px, pz), groesse: 1.05, zeit: K.tageslauf.zustand.stunden });
      }
      K.bewohner.stelleBeine(m, b.phase, geht, sitzt);
      const s = Math.sin(b.phase);
      b.ruft = Math.max(0, b.ruft - dt);
      if (!b.geste) m.arme.forEach((a, i) => {
        let ziel = sitzt ? -0.75 : geht ? (i ? 1 : -1) * s * (b.tempo > 2 ? 0.75 : 0.4) : 0.04 * Math.sin(b.phase * 0.9 + i);
        if (i === 1 && b.speer) ziel = -0.75;
        else if (i === 0 && b.ruft > 0 && !sitzt) ziel = -1.5 + 0.25 * Math.sin(b.phase * 6);   // winkt beim Rufen
        a.rotation.x += (ziel - a.rotation.x) * (1 - Math.exp(-dt * 9));
      });
      b.gier += winkelDiff(b.gier, b.zielGier) * (1 - Math.exp(-dt * 6));
      const fx = p.x - b.pos.x, fz = p.z - b.pos.z, nah = hyp(fx, fz) < 10;
      b.kopfGier += ((nah ? klemme(winkelDiff(b.gier, Math.atan2(fx, fz)), -1.1, 1.1) : 0) - b.kopfGier) * (1 - Math.exp(-dt * 5));
      m.kopf.rotation.y = b.kopfGier;
      m.koerper.position.y = geht ? Math.abs(s) * (b.tempo > 2 ? 0.05 : 0.025) : 0;
      m.koerper.rotation.x = sitzt ? 0.06 : b.tempo > 2 ? 0.14 : 0;
      m.wurzel.position.copy(b.pos); m.wurzel.rotation.y = b.gier;
      b.ziel.x = b.pos.x; b.ziel.z = b.pos.z; b.ziel.y = sitzt ? gel.hoehe(b.pos.x, b.pos.z) : b.pos.y;
    }
    // Tagesablauf in Ruhe: stehen (zur Figur sehen, wenn sie nahe ist), sitzen, eine Runde durchs Lager gehen
    function ruhe(b, dt, p) {
      if (b.art === 'geht') {
        b.uhr -= dt;
        if (b.uhr > 0) { b.tempo = 0; return; }
        const q = b.punkte[b.pNr];
        if (gehe(b, q.x, q.z, C.tempo.gehen, dt) || b.fest > 2) { b.pNr = (b.pNr + 1) % b.punkte.length; b.uhr = 3 + ((b.nr * 0.37 + b.pNr * 0.29) % 1) * 5; b.fest = 0; }
        return;
      }
      if (b.art === 'steht' && hyp(b.pos.x - b.heim.x, b.pos.z - b.heim.z) > 0.25) { gehe(b, b.heim.x, b.heim.z, C.tempo.gehen, dt); return; }
      b.tempo = 0;
      if (b.art === 'sitzt') { b.zielGier = b.heim.gier; return; }
      b.zielGier = hyp(p.x - b.pos.x, p.z - b.pos.z) < 12 ? Math.atan2(p.x - b.pos.x, p.z - b.pos.z) : b.heim.gier;
    }
    // Ruf beim Laufen: Satz in der Sprechblase, ohne stehen zu bleiben
    function rufe(b, text) {
      const a = af();
      if (!a || (a.gespraech.b && a.gespraech.b !== b)) return;
      a.sage(b, text); b.haelt = 0; b.ruft = 1.4;
    }
    const sage = (b, text) => { const a = af(); if (a) a.sage(b, text); };
    // Zurück an den eigenen Platz (der Rundgänger zu seinem nächsten Wegpunkt); true: da
    function heimwaerts(b, dt, tempo = C.tempo.gehen) {
      const q = b.art === 'geht' ? b.punkte[b.pNr] : b.heim;
      return gehe(b, q.x, q.z, tempo, dt, 0.25) || b.fest > 3;
    }

    // ------------------------------------------------------------------ Lager: Haltung, Wegzoll, Verfolgen
    const haltung = () => (stufeBis(C.auftraegeBis) ? 'freund' : stufeAb(C.verjagenAb) ? 'feind' : 'neutral');
    const zollBetrag = () => (stufeAb(C.truppAb) ? C.zollTrupp : C.zoll);
    const zahlen = () => (af() ? af().zustand.pf : 0);
    function beende(L, art) {
      const st = L.st;
      for (const b of st.trupp) b.modus = 'zurueck';
      st.trupp = []; st.modus = 'ruhe';
      if (art) K.ereignisse.melde('raeuber', { art, lager: L.id });
    }
    function fordere(L) {
      const st = L.st, b = st.trupp[0], n = zollBetrag(), feind = haltung() === 'feind';
      st.modus = 'fordert';
      K.ereignisse.melde('raeuber', { art: 'forderung', lager: L.id, zoll: n });
      af().frage(b, TEXTE.zollForderung.replace('{n}', pfText(n)), [
        { text: TEXTE.zollZahlen.replace('{n}', pfText(n)), tu: () => {
          const a = af();
          if (a.zustand.pf >= n) { a.zustand.pf -= n; sage(b, TEXTE.zollDank); melde(`Wegzoll gezahlt: ${pfText(n)}. Sie haben noch ${pfText(a.zustand.pf)}.`, '', 4000); }
          else sage(b, TEXTE.zollNichtGenug);
          z.zoll[L.id] = heute(); K.speichere('auto');
          beende(L, 'gezahlt');
        } },
        feind
          ? { text: TEXTE.zollFliehen, tu: () => { st.modus = 'flieht'; st.warte = C.vorsprung; sage(b, aus(TEXTE.zollVerfolgt)); K.ereignisse.melde('raeuber', { art: 'flieht', lager: L.id }); } }
          : { text: TEXTE.zollNicht, tu: () => { sage(b, TEXTE.zollNein); st.abgewiesen = true; beende(L, 'abgelehnt'); } },
      ]);
    }
    function nimmZoll(L, b) {
      const a = af(), n = Math.min(a.zustand.pf, zollBetrag());
      a.schliesse();
      if (n > 0) { a.zustand.pf -= n; sage(b, TEXTE.zollGenommen); melde(`${nameVon(b)} greift nach Ihrem Beutel und nimmt sich ${pfText(n)}.`, 'schlecht', 6000); }
      else sage(b, TEXTE.zollLeer);
      z.zoll[L.id] = heute(); K.speichere('auto');
      beende(L, 'genommen');
    }
    function lagerSchritt(L, dt, p) {
      const st = L.st, dL = hyp(p.x - L.x, p.z - L.z), h = haltung(), a = af();
      if (dL > C.verfolgWeite + 20) st.abgewiesen = false;
      if (!st.gemeldet && dL < C.lagerWeite) { st.gemeldet = true; K.ereignisse.melde('raeuber', { art: 'lager', lager: L.id }); }
      // Zulauf: anwesend je nach Ruf
      for (const b of L.leute) b.da = !b.ab || stufeBis(b.ab);
      const da = L.leute.filter((b) => b.da);
      if (st.modus === 'ruhe') {
        if (h === 'freund' && stufeBis(C.geschenkBis) && z.geschenk[L.id] !== heute() && hyp(p.x - L.anfuehrer.pos.x, p.z - L.anfuehrer.pos.z) < 7 && !a.gespraech.b) {
          // Geschenk der Räuber (einmal je Spieltag und Lager)
          a.zustand.pf += C.geschenk.pf;
          for (let i = 0; i < C.geschenk.brot; i++) K.inventar.nimm('brot');
          sage(L.anfuehrer, TEXTE.geschenk);
          melde(`${nameVon(L.anfuehrer)} schenkt Ihnen ${pfText(C.geschenk.pf)} und ${C.geschenk.brot === 1 ? 'ein Brot' : `${C.geschenk.brot} Brote`}.`, 'gut', 5000);
          z.geschenk[L.id] = heute();
          K.ereignisse.melde('raeuber', { art: 'geschenk', lager: L.id }); K.speichere('auto');
        } else if (h !== 'freund' && dL < C.lagerWeite && z.zoll[L.id] !== heute() && !st.abgewiesen && !K.tageslauf.imZeitraffer) {
          // Wegzoll: der Posten am Lagerrand kommt; Geachteten laufen sie nach (ab „vertraut“ zu zweit)
          const posten = da.filter((b) => b !== L.anfuehrer && b.art !== 'sitzt').sort((x, y) => (x.art === 'steht' ? 0 : 1) - (y.art === 'steht' ? 0 : 1) || hyp(x.pos.x - p.x, x.pos.z - p.z) - hyp(y.pos.x - p.x, y.pos.z - p.z));
          st.trupp = posten.slice(0, h === 'feind' && stufeAb(C.truppAb) ? 2 : 1);
          if (st.trupp.length) {
            st.modus = h === 'feind' ? 'jagt' : 'kommt'; st.uhr = 0; st.rufUhr = 0.5;
            for (const b of st.trupp) b.modus = 'trupp';
            K.ereignisse.melde('raeuber', { art: h === 'feind' ? 'jagt' : 'kommt', lager: L.id });
          }
        }
      } else {
        st.uhr += dt;
        const lauf = st.modus === 'jagt' || st.modus === 'flieht', erster = st.trupp[0];
        // Abbruch: Die Haltung hat sich geändert, die Figur ist entkommen, es dauert zu lange
        if (h === 'freund' || !erster) beende(L, 'abbruch');
        else if (st.modus === 'kommt' && (dL > C.lagerWeite + 8 || st.uhr > 30)) { st.abgewiesen = true; beende(L, 'abbruch'); }
        else if (lauf && (dL > C.verfolgWeite || st.uhr > C.verfolgSek)) {
          rufe(erster, aus(TEXTE.verjagt)); st.abgewiesen = true; a.schliesse(); beende(L, 'entkommen');
        } else if (st.modus === 'fordert') {
          // Gespräch ohne Wahl beendet (weggegangen, davongeritten): wie „nicht zahlen“ bzw. „weglaufen“
          if (a.gespraech.b !== erster) {
            if (h === 'feind') { st.modus = 'flieht'; st.warte = C.vorsprung; rufe(erster, aus(TEXTE.zollVerfolgt)); K.ereignisse.melde('raeuber', { art: 'flieht', lager: L.id }); }
            else { st.abgewiesen = true; beende(L, 'abgelehnt'); }
          }
        } else {
          // (wer wegläuft, bekommt einen kleinen Vorsprung)
          st.warte = Math.max(0, (st.warte || 0) - dt);
          const tempo = lauf ? C.tempo.laufen : C.tempo.gehen, warte = st.modus === 'flieht' && st.warte > 0;
          st.trupp.forEach((b, i) => {
            if (warte) { b.tempo = 0; b.zielGier = Math.atan2(p.x - b.pos.x, p.z - b.pos.z); return; }
            // (der zweite läuft seitlich versetzt, um den Weg abzuschneiden)
            const dx = p.x - b.pos.x, dz = p.z - b.pos.z, d = hyp(dx, dz) || 1, quer = i ? 1.6 : 0;
            gehe(b, p.x - (dx / d) * (C.abstand - 0.4) + (-dz / d) * quer, p.z - (dz / d) * (C.abstand - 0.4) + (dx / d) * quer, tempo, dt, 0.3);
          });
          if (lauf) { st.rufUhr -= dt; if (st.rufUhr <= 0) { st.rufUhr = C.rufSek[0] + (C.rufSek[1] - C.rufSek[0]) * ((st.uhr * 0.37) % 1); rufe(erster, aus(TEXTE.zollVerfolgt)); } }
          const nah = !warte && hyp(p.x - erster.pos.x, p.z - erster.pos.z) < C.abstand + 0.35;
          if (nah && !(a.gespraech.b && a.gespraech.b !== erster)) {
            if (st.modus === 'flieht') nimmZoll(L, erster);
            else fordere(L);
          }
        }
      }
    }

    // ------------------------------------------------------------------ Wache
    const wacheHaltung = () => (stufeBis(C.wacheAusweisenBis) ? 'abweisen' : stufeBis(C.wacheGewarntBis) ? 'gewarnt'
      : stufeAb(C.wacheHinweiseAb) ? 'verbuendet' : stufeAb(C.wacheVertrautAb) ? 'vertraut' : 'misstrauisch');
    function wacheSchritt(dt, p) {
      const W = C.wache, st = wache.st, h = wache.leute[0], dH = hyp(p.x - h.heim.x, p.z - h.heim.z), hw = wacheHaltung(), a = af();
      if (dH > W.ausweisenWeite + 25) st.gegruesst = false;
      if (!st.gemeldet && dH < W.weite) { st.gemeldet = true; K.ereignisse.melde('wache', { art: 'gesehen' }); }
      for (const b of wache.leute) if (b !== h) { b.tempo = 0; b.zielGier = b.heim.gier; }
      if (hw === 'abweisen' && dH < W.ausweisenWeite && !K.tageslauf.imZeitraffer) {
        // in den Weg stellen: zwischen die Figur und den Posten, und sie zurückweisen
        if (st.modus !== 'weist') { st.modus = 'weist'; st.rufUhr = 0; K.ereignisse.melde('wache', { art: 'ausweisen' }); }
        if (h.haelt <= 0 || h.ruft > 0) {
          const ux = h.heim.x - p.x, uz = h.heim.z - p.z, l = hyp(ux, uz) || 1;
          if (gehe(h, p.x + (ux / l) * W.abstand, p.z + (uz / l) * W.abstand, W.tempo, dt, 0.35)) h.zielGier = Math.atan2(p.x - h.pos.x, p.z - h.pos.z);
        } else h.zielGier = Math.atan2(p.x - h.pos.x, p.z - h.pos.z);
        st.rufUhr -= dt;
        if (st.rufUhr <= 0 && hyp(p.x - h.pos.x, p.z - h.pos.z) < 9) { st.rufUhr = W.rufSek; rufe(h, aus(TEXTE.wacheAusweisen)); }
        return;
      }
      if (st.modus === 'weist') { if (heimwaerts(h, dt, W.tempo * 0.6)) st.modus = 'ruhe'; return; }
      if (h.haelt > 0) { h.tempo = 0; h.zielGier = Math.atan2(p.x - h.pos.x, p.z - h.pos.z); return; }
      // beobachten und ansprechen (einmal je Besuch)
      const G = TEXTE.wacheGruss, nah = dH < (hw === 'vertraut' || hw === 'verbuendet' ? 9 : W.weite);
      if (nah && !st.gegruesst && !a.gespraech.b && !K.tageslauf.imZeitraffer) {
        st.gegruesst = true;
        sage(h, aus(hw === 'gewarnt' ? G.gewarnt : hw === 'verbuendet' ? G.verbuendet : hw === 'vertraut' ? G.vertraut : G.misstrauisch));
        K.ereignisse.melde('wache', { art: 'gruss', haltung: hw });
      }
      ruhe(h, dt, p);
      if (hw !== 'vertraut' && hw !== 'verbuendet' && dH < 26) h.zielGier = Math.atan2(p.x - h.pos.x, p.z - h.pos.z);
    }

    // ------------------------------------------------------------------ Dorf: verriegelte Häuser, Hinausweisen
    const wohnTueren = [...K.dorf.objekte.values()].filter((o) => o.art === 'tuer' && o.g && o.g.art === 'haus');
    K.ereignisse.an('interaktion', (d) => {
      if (d.phase !== 'start' || d.art !== 'tuer' || !d.ziel || !d.ziel.obj) return;
      const o = d.ziel.obj;
      if (o.soll !== 0 || !o.g || o.g.art !== 'haus' || K.dorf.innen(f.pos.x, f.pos.z) || !stufeBis(R.tuerenZuBis)) return;
      I.abbrechen();
      melde(TEXTE.tuerVerriegelt, 'schlecht', 5000);
      K.ereignisse.melde('raeuber', { art: 'verriegelt', haus: o.g.id });
    });
    // Gasthaus (Etappe M7): Der Wirt bedient keine Verrufenen (Satz aus den Daten des Gasthauses; die Dateien des
    // Gasthauses bleiben unverändert). Ein schon bestelltes Getränk darf die Figur noch nehmen.
    K.ereignisse.an('interaktion', (d) => {
      if (d.phase !== 'start' || d.art !== 'gasthaus-schank' || stufeAb(R.handelAb)) return;
      const G = K.erweiterungen.gasthaus, sch = G && G.schank;
      if (sch && sch.zustand && (sch.zustand.bereit || sch.zustand.auftrag)) return;
      I.abbrechen();
      if (sch) sch.schliesse();
      melde(`Der Wirt: „${SAETZE_GASTHAUS.verrufen}“`, 'schlecht', 5000);
      K.ereignisse.melde('raeuber', { art: 'wirt' });
    });
    let tuerUhr = 0;
    function schliesseTueren(dt) {
      tuerUhr -= dt;
      if (tuerUhr > 0) return;
      tuerUhr = 2;
      if (!stufeBis(R.tuerenZuBis)) return;
      // (offene Haustüren schließen die Bewohner, sobald die Figur nicht dabei ist)
      for (const o of wohnTueren) if (o.soll !== 0 && hyp(f.pos.x - o.ziel.x, f.pos.z - o.ziel.z) > 6 && K.dorf.innen(f.pos.x, f.pos.z) !== o.g) K.dorf.setzeOffen(o.id, 0);
    }
    const vt = { leute: [], rufUhr: 0, wahlUhr: 0, aktiv: false };
    function vertreibenSchritt(dt, p) {
      const imDorf = hyp(p.x - M.x, p.z - M.z) < K.DORF.radius + 12 && !K.dorf.innen(p.x, p.z);
      if (!(stufeBis(R.vertreibenBis) && imDorf) || K.tageslauf.imZeitraffer) {
        if (vt.aktiv) { for (const b of vt.leute) b.lenkung = null; vt.leute = []; vt.aktiv = false; }
        return;
      }
      if (!vt.aktiv) { vt.aktiv = true; vt.rufUhr = 1; vt.wahlUhr = 0; melde('Die Leute wollen Sie nicht im Dorf.', 'schlecht', 5000); K.ereignisse.melde('raeuber', { art: 'vertrieben' }); }
      vt.wahlUhr -= dt;
      if (vt.wahlUhr <= 0) {
        vt.wahlUhr = 3;
        // (Etappe M8: nicht, wer sitzt, liegt oder im Haus ist)
        const kandidaten = K.bewohner.liste.filter((b) => b.sichtbar && b.art !== 'sitzt' && b.art !== 'schmied' && !b.sitzend && !b.liegt && !K.dorf.innen(b.pos.x, b.pos.z) && hyp(b.pos.x - p.x, b.pos.z - p.z) < C.vertreiben.weite)
          .sort((x, y) => hyp(x.pos.x - p.x, x.pos.z - p.z) - hyp(y.pos.x - p.x, y.pos.z - p.z)).slice(0, C.vertreiben.zahl);
        for (const b of vt.leute) if (!kandidaten.includes(b)) b.lenkung = null;
        vt.leute = kandidaten;
        vt.leute.forEach((b, i) => {
          // in den Weg: zwischen die Figur und die Dorfmitte, nebeneinander
          b.lenkung = () => {
            let ux = M.x - p.x, uz = M.z - p.z, l = hyp(ux, uz);
            if (l < 2) { ux = Math.sin(f.gier); uz = Math.cos(f.gier); l = 1; }
            const s = i ? 1 : -1, A = C.vertreiben.abstand;
            return { x: p.x + (ux / l) * A - (uz / l) * s * 0.85, z: p.z + (uz / l) * A + (ux / l) * s * 0.85 };
          };
        });
      }
      vt.rufUhr -= dt;
      const a = af();
      if (vt.rufUhr <= 0 && vt.leute.length && !(a && a.gespraech.b)) {
        vt.rufUhr = C.vertreiben.rufSek;
        const b = vt.leute[(nr++) % vt.leute.length];
        if (hyp(b.pos.x - p.x, b.pos.z - p.z) < 10) { K.bewohner.sage(b, aus(TEXTE.vertreiben)); b.haelt = 0; }
      }
    }

    // ------------------------------------------------------------------ Feuer, Rauch, Sichtbarkeit
    const RJ = 6, rauch = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.2, 1), new THREE.MeshLambertMaterial({ color: 0xb8b3aa, emissive: 0x2a2826, transparent: true, opacity: 0.26, depthWrite: false }), feuerListe.length * RJ);
    rauch.frustumCulled = false; rauch.visible = false; rauch.name = 'raeuber-rauch';
    gruppe.add(rauch);
    const mat = new THREE.Matrix4(), qI = new THREE.Quaternion(), sk = new THREE.Vector3(), ps = new THREE.Vector3();
    let zeit = 0;
    function feuerBild(dt, kp) {
      zeit += dt;
      const w = K.wetter.zustand, wx = Math.sin(w.windRichtung) * w.windStaerke, wz = Math.cos(w.windRichtung) * w.windStaerke, zahl = Math.min(RJ, K.dorf.stufe.rauch);
      let sichtbar = false;
      feuerListe.forEach((q, fi) => {
        const d = hyp(q.x - kp.x, q.z - kp.z), nah = d < C.feuerWeite, i = K.dorf.feuer.indexOf(q.eintrag);
        if (nah && i < 0) K.dorf.feuer.push(q.eintrag); else if (!nah && i >= 0) K.dorf.feuer.splice(i, 1);
        q.flamme.visible = d < C.sichtweite * 1.5;
        if (nah) sichtbar = true;
        for (let k = 0; k < RJ; k++) {
          const t = (zeit * KD.rauchTempo + k / zahl + q.nr * 0.37) % 1, zug = t * t * KD.rauchWind;
          const s = nah && k < zahl ? (0.5 + 1.7 * t) * Math.min(1, t * 8) * Math.min(1, (1 - t) * 4) * 0.85 : 0;
          ps.set(q.x + wx * zug + Math.sin(t * 7 + k * 2.1) * 0.12, q.y + 0.7 + t * KD.rauchHoehe, q.z + wz * zug + Math.cos(t * 6 + k * 1.7) * 0.12);
          rauch.setMatrixAt(fi * RJ + k, mat.compose(ps, qI, sk.setScalar(Math.max(0.0001, s))));
        }
      });
      rauch.visible = sichtbar; rauch.instanceMatrix.needsUpdate = true;
    }

    // (Sichtbarkeit und Berechnung nach dem Abstand zur Figur bzw. zum Pferd, wie bei den Kindern)
    function leuteSchritt(dt, p) {
      for (const b of alleLeute) {
        const ab = hyp(p.x - b.pos.x, p.z - b.pos.z), an = b.da && ab < C.sichtweite;
        if (an !== b.sichtbar) {
          b.sichtbar = an; b.modell.wurzel.visible = an; b.ziel.aktiv = an;
          if (!an) { b.modus = 'ruhe'; b.pos.set(b.heim.x, b.pos.y, b.heim.z); if (b.art !== 'sitzt') b.pos.y = gel.hoehe(b.heim.x, b.heim.z); b.tempo = 0; }
        }
        if (!an) continue;
        K.bewohner.setzeSchatten(b.modell, ab < B.schattenWeite);
        b.haelt = Math.max(0, b.haelt - dt); b.angesprochen = Math.max(0, b.angesprochen - dt);
        if (b.rolle === 'raeuber') {
          if (b.modus === 'zurueck') { if (heimwaerts(b, dt)) b.modus = 'ruhe'; }
          else if (b.modus === 'ruhe') { if (b.haelt > 0) { b.tempo = 0; if (b.art !== 'sitzt') b.zielGier = Math.atan2(p.x - b.pos.x, p.z - b.pos.z); } else ruhe(b, dt, p); }
          else if (b.haelt > 0) { b.tempo = 0; b.zielGier = Math.atan2(p.x - b.pos.x, p.z - b.pos.z); }
        }
        zeichne(b, dt, p);
      }
    }

    const ortVonFigur = () => (K.reiten.zustand.zustand !== 'frei' ? K.pferd.zustand.pos : f.pos);
    function neu() {
      z = frisch();
      for (const L of lager) { L.st.trupp = []; L.st.modus = 'ruhe'; L.st.abgewiesen = false; L.st.gemeldet = false; }
      wache.st.modus = 'ruhe'; wache.st.gegruesst = false; wache.st.gemeldet = false;
      for (const b of vt.leute) b.lenkung = null;
      vt.leute = []; vt.aktiv = false;
      for (const b of alleLeute) { b.modus = 'ruhe'; b.pos.set(b.heim.x, b.pos.y, b.heim.z); if (b.art !== 'sitzt') b.pos.y = gel.hoehe(b.heim.x, b.heim.z); b.pNr = 0; b.haelt = 0; }
    }
    return {
      lager, wache, vt, haltung, wacheHaltung, zollBetrag, gehe,
      get zustand() { return z; },
      schritt(dt, lage) {
        if (!K.spiel.laeuft || !af()) return;
        const p = ortVonFigur();
        if (!lage.pausiert) {
          for (const L of lager) if (hyp(p.x - L.x, p.z - L.z) < C.sichtweite) lagerSchritt(L, dt, p);
          if (hyp(p.x - wache.x, p.z - wache.z) < C.sichtweite) wacheSchritt(dt, p);
          vertreibenSchritt(dt, p);
          schliesseTueren(dt);
        }
        leuteSchritt(lage.pausiert ? 0 : dt, p);
        for (const L of lager) L.netz.visible = hyp(p.x - L.x, p.z - L.z) < C.sichtweite * 1.8;
        wache.netz.visible = hyp(p.x - wache.x, p.z - wache.z) < C.sichtweite * 1.8;
      },
      bild(dt) { feuerBild(dt, K.kam.kamera.position); },
      neu,
      lies: () => ({ v: 1, zoll: { ...z.zoll }, geschenk: { ...z.geschenk } }),
      wende(d) {
        neu();
        if (!d || d.v !== 1) return;
        for (const L of lager) {
          if (Number.isFinite(d.zoll && d.zoll[L.id])) z.zoll[L.id] = d.zoll[L.id];
          if (Number.isFinite(d.geschenk && d.geschenk[L.id])) z.geschenk[L.id] = d.geschenk[L.id];
        }
      },
    };
  },
};
