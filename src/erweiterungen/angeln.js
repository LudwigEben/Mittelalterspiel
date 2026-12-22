// Angeln am Teich und am Bach, Braten am Feuer (Experiment, Etappe E9). Wer eine Angel mitführt (sie liegt im Dorf und
// am Teich) und am Ufer zum Wasser blickt, bekommt das Bedienelement „Angel auswerfen“: ausholen, werfen, warten; beim
// Biss (der Schwimmer taucht ab, es platscht, das Bedienelement heißt „Anschlagen“) rechtzeitig drücken. Der Fang
// kommt als „Fisch (roh)“ ins Inventar, lässt sich an jedem Feuer braten, essen, verschenken und verkaufen. In der
// Dämmerung beißt es schneller, nachts langsamer und mit anderen Arten, bei Regen schneller. Arten: src/daten/taetigkeiten.js
import * as THREE from 'three';
import { zufallsgenerator } from '../kern/rauschen.js';
import { kurztonVon } from '../ton/kurzton.js';
import { FISCHE, ANGELTEXTE as TX } from '../daten/taetigkeiten.js';
import { hyp } from '../kern/mathe.js';

const weich = (t) => { t = Math.max(0, Math.min(1, t)); return t * t * (3 - 2 * t); };
const klemme = (v, a, b) => Math.max(a, Math.min(b, v));
const mische = (a, b, t) => a + (b - a) * t;

export default {
  id: 'angeln', reihenfolge: 130,
  erzeuge(K) {
    const C = K.CONFIG.angeln, D = C.dauer, f = K.f, gel = K.gelaende, I = K.interaktion, ton = kurztonVon(K);
    const zustand = { faenge: {}, gesamt: 0, verpasst: 0, wuerfe: 0, gebraten: 0, letzter: null };
    const pruefung = { warte: null, art: null };       // Tests: Wartezeit und Art des nächsten Bisses vorgeben
    let rnd = zufallsgenerator(C.saat), takt = 0, zeit = 0, stelle = null, lauf = null, brat = null;
    const hat = (art) => K.inventar.zustand.sachen[art] || 0;
    const frei = () => K.reiten.zustand.zustand === 'frei';
    const melde = (text, art = '', dauer = 3200) => K.ui.meldung(text, art, dauer);
    const uhr = () => ((K.tageslauf.zustand.stunden % 24) + 24) % 24;
    const zwischen = (u, [a, b]) => (a <= b ? u >= a && u < b : u >= a || u < b);

    // --- Bedingungen: Tageszeit und Wetter ---
    function bedingungen() {
      const u = uhr();
      return { nacht: zwischen(u, C.nacht), daemmerung: C.daemmerung.some((d) => zwischen(u, d)), regen: K.wetter.zustand.regenfall > C.regenAb };
    }
    function wartezeit() {
      if (pruefung.warte !== null) return pruefung.warte;
      const b = bedingungen();
      return (C.warten[0] + rnd() * (C.warten[1] - C.warten[0])) * (b.daemmerung ? C.faktor.daemmerung : b.nacht ? C.faktor.nacht : 1) * (b.regen ? C.faktor.regen : 1);
    }
    const gewicht = (q, b) => q.haeufig * (b.nacht ? q.nacht : 1) * (b.regen ? q.regen : 1);
    function waehleFisch(wo, b = bedingungen()) {
      if (pruefung.art) return FISCHE.find((q) => q.id === pruefung.art);
      const pool = FISCHE.filter((q) => q.wo.includes(wo));
      let r = rnd() * pool.reduce((s, q) => s + gewicht(q, b), 0);
      for (const q of pool) { r -= gewicht(q, b); if (r <= 0) return q; }
      return pool[pool.length - 1];
    }

    // --- Stelle für den Schwimmer suchen: Wasser vor der Figur ---
    function sucheWasser() {
      if (!hat('angel') || !frei() || !f.amBoden || f.schwimmt || f.wattiefe > C.watMax || K.dorf.innen(f.pos.x, f.pos.z)) return null;
      for (const dw of [0, 0.45, -0.45, 0.9, -0.9]) {
        const g = f.gier + dw, sx = Math.sin(g), sz = Math.cos(g);
        for (const d of C.wurfweiten) {
          const x = f.pos.x + sx * d, z = f.pos.z + sz * d;
          if (gel.wassertiefe(x, z) < C.tiefeMin || gel.untergrund(x, z) === 'eis') continue;
          const gw = gel.gewaesser(x, z, 2);
          return { x, z, gier: g, pegel: gel.wasserpegel(x, z), wo: gw && gw.art === 'bach' ? 'bach' : 'teich' };
        }
      }
      return null;
    }
    const ziel = I.fuegeZielHinzu({ art: 'angeln', id: 'angeln', x: 0, y: -999, z: 0, r: 1.6, vorrang: -2, aktiv: false });
    const bratZiel = I.fuegeZielHinzu({ art: 'braten', id: 'braten', x: 0, y: -999, z: 0, r: C.bratNah, vorrang: 0.7, aktiv: false });
    function schritt(dt) {
      zeit += dt; takt -= dt;
      if (takt > 0 || I.aktiv) return;
      takt = 0.2;
      stelle = sucheWasser();
      ziel.aktiv = !!stelle;
      if (stelle) { ziel.x = f.pos.x + Math.sin(f.gier) * 0.4; ziel.z = f.pos.z + Math.cos(f.gier) * 0.4; ziel.y = f.pos.y; }
      // Braten: das nächste Feuer in Reichweite (Feuerstellen des Dorfs, Herd, Lagerfeuer)
      const fn = hat('fisch') && frei() ? K.dorf.feuerBei(f.pos.x, f.pos.y, f.pos.z) : null, feuer = fn && fn.abstand < C.bratNah ? fn.feuer : null;
      bratZiel.aktiv = !!feuer;
      if (feuer) { bratZiel.x = feuer.x; bratZiel.y = feuer.y - 0.3; bratZiel.z = feuer.z; bratZiel.feuer = feuer; }
    }

    // --- Ablauf: auswerfen, warten, anschlagen ---
    function ring(o, staerke, groesse) { if (K.ringe) K.ringe.ring(o.x, o.pegel, o.z, staerke, groesse); }
    I.registriere('angeln', {
      symbol: 'angel',
      text: () => (stelle ? 'Angel auswerfen' : null),
      anker: () => ({ x: f.pos.x, z: f.pos.z, gier: stelle ? stelle.gier : f.gier }),
      ablauf(c) {
        const d = c.daten, S = c.pose, r = c.rechts(), l = 1 - r, fx = Math.sin(f.gier), fz = Math.cos(f.gier), m = c.masse();
        if (c.phase === 'beginn') {
          if (!stelle) return true;
          Object.assign(d, { ort: { ...stelle }, neigung: 0.5, flug: 0, zug: 0, tauch: 0, schwimmer: 'rute', fisch: null, biss: 0, zupf: C.zupfer[0], gefangen: false });
          lauf = d; zustand.wuerfe++;
          c.weiter('ausholen');
        }
        const abbruch = c.gedrueckt || (c.t > 0.3 && hyp(c.stick.x, c.stick.y) > 0.5);
        if (c.phase === 'ausholen') { d.neigung = mische(0.5, 1.95, weich(c.t / D.ausholen)); if (c.t >= D.ausholen) c.weiter('wurf'); }
        else if (c.phase === 'wurf') {
          const k = weich(c.t / D.wurf);
          d.neigung = mische(1.95, 0.42, k); d.schwimmer = 'flug'; d.flug = k;
          if (c.t >= D.wurf) { d.schwimmer = 'wasser'; ton.platsch(0.45); ring(d.ort, 0.7, 0.8); d.biss = wartezeit(); c.weiter('warten'); }
        } else if (c.phase === 'warten') {
          c.setzeText('Einholen');
          d.neigung = 0.42 + 0.015 * Math.sin(zeit * 1.3); d.tauch = 0;
          d.biss -= c.dt; d.zupf -= c.dt;
          // (ab und zu stupst ein Fisch den Köder an: kleine Ringe am Schwimmer)
          if (d.zupf <= 0) { d.zupf = C.zupfer[0] + rnd() * (C.zupfer[1] - C.zupfer[0]); ring(d.ort, 0.35, 0.5); }
          if (abbruch) { c.setzeText(null); melde(TX.leer, '', 2200); c.weiter('einholen'); }
          else if (d.biss <= 0) { d.fisch = waehleFisch(d.ort.wo); ton.platsch(0.8); ring(d.ort, 1, 1.2); c.setzeText('Anschlagen'); c.weiter('biss'); }
        } else if (c.phase === 'biss') {
          // der Schwimmer ist abgetaucht, die Rutenspitze zuckt: jetzt drücken
          c.setzeText('Anschlagen');
          d.tauch = 1; d.neigung = 0.36 + 0.03 * Math.sin(zeit * 31);
          if (c.gedrueckt) { d.gefangen = true; c.setzeText(null); ton.platsch(1); ring(d.ort, 1, 1.5); if (K.spritzer) K.spritzer.spritze(d.ort.x, d.ort.pegel, d.ort.z, 8, 1.6); c.weiter('drill'); }
          else if (c.t > d.fisch.fenster) { zustand.verpasst++; melde(TX.weg, '', 2500); d.fisch = null; d.biss = wartezeit(); c.weiter('warten'); }
        } else if (c.phase === 'drill') {
          const k = c.t / D.drill;
          d.neigung = mische(0.36, 1.3, weich(k)); d.schwimmer = 'zug'; d.zug = weich(k);
          if (c.t >= D.drill) {
            K.inventar.nimm('fisch');
            zustand.faenge[d.fisch.id] = (zustand.faenge[d.fisch.id] || 0) + 1; zustand.gesamt++; zustand.letzter = d.fisch.id;
            melde(TX.gefangen(d.fisch), 'gut', 3500);
            K.ereignisse.melde('fang', { art: d.fisch.id, wo: d.ort.wo });
            c.weiter('fang');
          }
        } else if (c.phase === 'fang') {
          d.neigung = mische(1.3, 0.9, weich(c.t / D.fang));
          if (c.t >= D.fang) { if (K.speichere) K.speichere('auto'); return true; }
        } else {
          const k = c.t / D.einholen;
          d.neigung = mische(0.42, 1.25, weich(k)); d.schwimmer = 'zug'; d.zug = weich(k);
          if (c.t >= D.einholen) return true;
        }
        // Haltung: beide Hände an der Rute vor dem Leib, beim Ausholen über die Schulter
        const hoch = klemme((d.neigung - 0.4) / 1.5, 0, 1), vor = Math.cos(Math.min(d.neigung, 1.6));
        S.hand[r].set(f.pos.x + fx * (0.16 + 0.24 * vor) + Math.cos(f.gier) * c.seite(r) * 0.1, f.pos.y + m.groesse * (0.6 + 0.2 * hoch), f.pos.z + fz * (0.16 + 0.24 * vor) - Math.sin(f.gier) * c.seite(r) * 0.1); S.handGewicht[r] = 1;
        S.hand[l].set(f.pos.x + fx * (0.1 + 0.12 * vor) + Math.cos(f.gier) * c.seite(l) * 0.06, f.pos.y + m.groesse * (0.54 + 0.12 * hoch), f.pos.z + fz * (0.1 + 0.12 * vor) - Math.sin(f.gier) * c.seite(l) * 0.06); S.handGewicht[l] = 0.9;
        S.neigung = 0.06 - 0.1 * hoch + (c.phase === 'biss' ? 0.05 : 0);
        return false;
      },
      ende() { lauf = null; },
    });

    // --- Braten: den Fisch am Stecken über die Glut halten ---
    I.registriere('braten', {
      symbol: 'feuer',
      text: () => (hat('fisch') ? 'Fisch braten' : null),
      naehe: 1.15,
      ablauf(c) {
        const d = c.daten, S = c.pose, r = c.rechts(), q = c.ziel.feuer;
        if (c.phase === 'beginn') { d.k = 0; brat = { feuer: q, gar: 0 }; c.weiter('braten'); }
        if (c.phase === 'braten') {
          c.setzeText('Aufhören');
          d.k = Math.min(1, d.k + c.dt / 0.4);
          brat.gar = klemme(c.t / C.bratSek, 0, 1);
          if (c.gedrueckt || (c.t > 0.4 && hyp(c.stick.x, c.stick.y) > 0.5)) { melde(TX.roh, '', 2200); c.setzeText(null); c.weiter('auf'); }
          else if (c.t >= C.bratSek) {
            if (K.inventar.gib('fisch')) { K.inventar.nimm('bratfisch'); zustand.gebraten++; melde(TX.gar, 'gut'); K.ereignisse.melde('gebraten', { art: 'fisch' }); }
            c.setzeText(null); c.weiter('auf');
          }
        } else { d.k = Math.max(0, d.k - c.dt / 0.4); if (d.k <= 0) return true; }
        const k = weich(d.k);
        S.y -= 0.34 * k; S.neigung = 0.42 * k;
        S.hand[r].set(mische(f.pos.x, q.x, 0.62), q.y + 0.42 + 0.03 * Math.sin(zeit * 2.2), mische(f.pos.z, q.z, 0.62)); S.handGewicht[r] = k;
        f.sichtY = f.pos.y - 0.3 * k;
        return false;
      },
      ende() { brat = null; },
    });

    // --- Gestalt: Rute, Schnur, Schwimmer, Fisch (nur während des Angelns bzw. Bratens sichtbar) ---
    const gr = new THREE.Group(); gr.name = 'angeln'; gr.visible = false;
    K.szene.add(gr);
    const holz = new THREE.MeshLambertMaterial({ color: 0x6b5a3a }), hell = new THREE.MeshLambertMaterial({ color: 0xd8cfb4 }), grau = new THREE.MeshLambertMaterial({ color: 0x8f9a94 }), braun = new THREE.MeshLambertMaterial({ color: 0x8a5a2e });
    const laengs = (g) => g.translate(0, 0.5, 0).rotateX(Math.PI / 2);
    const rute = new THREE.Mesh(laengs(new THREE.CylinderGeometry(0.006, 0.017, 1, 5)), holz);
    const schnurGeo = laengs(new THREE.CylinderGeometry(0.004, 0.004, 1, 3)), schnur = [new THREE.Mesh(schnurGeo, hell), new THREE.Mesh(schnurGeo, hell)];
    const schwimmer = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.012, 0.07, 6), new THREE.MeshLambertMaterial({ color: 0xb08a5a }));
    const fischGeo = new THREE.SphereGeometry(0.07, 7, 5).scale(0.55, 2.3, 0.9);
    const fisch = new THREE.Mesh(fischGeo, grau), spiess = new THREE.Mesh(laengs(new THREE.CylinderGeometry(0.006, 0.008, 1, 4)), holz), bratling = new THREE.Mesh(fischGeo, grau);
    for (const n of [rute, ...schnur, schwimmer, fisch, spiess, bratling]) { n.frustumCulled = false; gr.add(n); }
    const h = new THREE.Vector3(), spitze = new THREE.Vector3(), sw = new THREE.Vector3(), mitte = new THREE.Vector3(), v = new THREE.Vector3();
    function spanne(netz, von, bis) { netz.position.copy(von); netz.lookAt(bis); netz.scale.set(1, 1, Math.max(0.01, von.distanceTo(bis))); }
    function bild() {
      gr.visible = !!(lauf || brat);
      if (!gr.visible) return;
      const hand = K.figur.hand;
      K.figur.greifeMit('rechts', 'faust', { d: 0.024 });   // (Etappe M3: Rute bzw. Spieß in der Faust; F3: Durchmesser)
      hand.updateWorldMatrix(true, false); hand.getWorldPosition(h);
      const an = !!lauf;
      rute.visible = schnur[0].visible = schnur[1].visible = schwimmer.visible = an; spiess.visible = bratling.visible = !an;
      fisch.visible = false;
      if (lauf) {
        const d = lauf, g = f.gier, n = d.neigung, L = C.rute, o = d.ort;
        spitze.set(h.x + Math.sin(g) * Math.cos(n) * L, h.y + Math.sin(n) * L, h.z + Math.cos(g) * Math.cos(n) * L);
        v.set(h.x - Math.sin(g) * Math.cos(n) * 0.3, h.y - Math.sin(n) * 0.3, h.z - Math.cos(g) * Math.cos(n) * 0.3);
        spanne(rute, v, spitze);
        if (d.schwimmer === 'rute') sw.set(spitze.x, spitze.y - 1.3, spitze.z);
        else if (d.schwimmer === 'flug') { v.set(spitze.x, spitze.y - 1.3, spitze.z); sw.set(o.x, o.pegel, o.z).lerp(v, 1 - d.flug); sw.y += 1.1 * Math.sin(Math.PI * d.flug); }
        else if (d.schwimmer === 'wasser') sw.set(o.x, o.pegel + 0.015 + 0.012 * Math.sin(zeit * 2.1) - 0.11 * d.tauch, o.z);
        else { v.set(h.x + Math.sin(g) * 0.45, h.y + 0.25, h.z + Math.cos(g) * 0.45); sw.set(o.x, o.pegel, o.z).lerp(v, d.zug); sw.y += 0.9 * Math.sin(Math.PI * d.zug); }
        schwimmer.position.copy(sw);
        // (die Schnur hängt durch, solange nichts daran zieht)
        mitte.copy(spitze).add(sw).multiplyScalar(0.5); mitte.y -= d.schwimmer === 'wasser' && !d.tauch ? 0.35 : 0.05;
        spanne(schnur[0], spitze, mitte); spanne(schnur[1], mitte, sw);
        if (d.gefangen) { fisch.visible = true; fisch.position.set(sw.x, sw.y - 0.2, sw.z); fisch.rotation.set(0, zeit * 9, 0.25 * Math.sin(zeit * 14)); }
      } else {
        // Braten: Stecken von der Hand zur Glut, der Fisch daran färbt sich braun
        const q = brat.feuer;
        v.set(q.x, q.y + 0.32, q.z); v.lerp(h, 0.12);
        spanne(spiess, h, v);
        bratling.position.copy(v); bratling.rotation.set(Math.PI / 2, Math.atan2(v.x - h.x, v.z - h.z), 0);
        bratling.material = brat.gar > 0.6 ? braun : grau;
      }
    }

    return {
      zustand, pruefung, bedingungen, waehleFisch, wartezeit, sucheWasser, ton, gruppe: gr,
      get stelle() { return stelle; }, get lauf() { return lauf; },
      schritt, bild,
      neu() { zustand.faenge = {}; zustand.gesamt = 0; zustand.verpasst = 0; zustand.wuerfe = 0; zustand.gebraten = 0; zustand.letzter = null; rnd = zufallsgenerator(C.saat); },
      lies: () => ({ v: 1, faenge: zustand.faenge, gesamt: zustand.gesamt, gebraten: zustand.gebraten }),
      wende(d) {
        zustand.faenge = {};
        for (const q of FISCHE) { const n = d.faenge && Number(d.faenge[q.id]); if (n > 0) zustand.faenge[q.id] = Math.floor(n); }
        zustand.gesamt = Math.max(0, Math.floor(Number(d.gesamt) || 0)); zustand.gebraten = Math.max(0, Math.floor(Number(d.gebraten) || 0));
        zustand.verpasst = 0; zustand.wuerfe = 0; zustand.letzter = null;
      },
    };
  },
};
