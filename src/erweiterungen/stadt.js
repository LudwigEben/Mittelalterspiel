// Stadt (Mega-Auftrag, Teil S): baut die erfundene Stadt Wendelsfurt aus dem Plan (src/stadt/plan.js, src/stadt/bau.js)
// in die Welt: Netze je Abschnitt mit den Flächen des Dorfs (Wetter, Schnee, Nässe, Flächentextur), Kollision für Häuser,
// Mauer, Türme, Tore, Brunnen und Bohlenwege; begehbarer Wehrgang mit Treppen (src/stadt/mauer.js); Ziehbrunnen mit dem
// Ablauf des Dorfbrunnens; begehbare Häuser mit Innenraum über den Bau des Dorfs (src/stadt/innenbau.js); Fernansicht als
// ein Netz (src/stadt/fern.js), in die sich die Abschnitte in großer Entfernung nach einem Muster auflösen (weich, ohne
// Umspringen); Licht bei Nacht (src/stadt/licht.js), Wäscheleinen (src/stadt/waesche.js) und Geräusche (src/stadt/ton.js).
// Abschnitte außerhalb der Sicht der Grafikstufe bleiben unsichtbar. Abschaltbar mit CONFIG.stadt.an = false. Lage,
// Gelände und Wege stehen in den Weltdaten (src/daten/welt.js); den Boden der Gassen zeichnet das Gelände (Band „gassen“).
import * as THREE from 'three';
import { STADT } from '../daten/stadt.js';
import { planeStadt } from '../stadt/plan.js';
import { baueStadt } from '../stadt/bau.js';
import { baueFernansicht } from '../stadt/fern.js';
import { innenHaus } from '../stadt/innen.js';
import { baueInnenhaeuser } from '../stadt/innenbau.js';
import { erzeugeStadtlicht } from '../stadt/licht.js';
import { planeLeinen, waescheMaterial, baueLeine } from '../stadt/waesche.js';
import { erzeugeStadtton } from '../stadt/ton.js';
import { erzeugeDorfMaterial, DORFOPTIK } from '../dorf/flaechen.js';
import { mitBlende } from '../figur/personfigur.js';
import { hyp } from '../kern/mathe.js';

export default {
  id: 'stadt',
  reihenfolge: 60,
  erzeuge(K) {
    const C = K.CONFIG.stadt;
    if (!C || !C.an) return { aus: true };
    const t0 = performance.now();
    const plan = planeStadt(STADT);
    const hoehe = (x, z) => K.gelaende.hoehe(x, z);
    const bau = baueStadt(plan, { hoehe, C });
    // Materialien wie die Außenflächen des Dorfs, dazu das Auflösen nach Muster (wie zwischen den Stufen der Personen):
    // x Anteil, y Richtung; Abschnitte (+1) und Fernansicht (−1) decken zusammen jeden Bildpunkt genau einmal
    const uNah = { value: new THREE.Vector2(1, 1) }, uFern = { value: new THREE.Vector2(1, -1) };
    const matNah = mitBlende(erzeugeDorfMaterial('aussen'), uNah), matFern = mitBlende(erzeugeDorfMaterial('aussen'), uFern);
    const gruppe = new THREE.Group();
    gruppe.name = 'stadt';
    const netze = bau.netze.map((n) => {
      const m = new THREE.Mesh(n.geo, matNah);
      m.name = `stadt-${n.kennung}`;
      m.castShadow = true; m.receiveShadow = true;
      m.userData.stadt = { x: n.x, z: n.z, r: n.geo.boundingSphere ? n.geo.boundingSphere.radius : 40 };
      gruppe.add(m);
      return m;
    });
    const fern = baueFernansicht(plan, bau.gebaeude, { hoehe });
    const fernNetz = new THREE.Mesh(fern.geo, matFern);
    fernNetz.name = 'stadt-fern'; fernNetz.visible = false; fernNetz.receiveShadow = true;
    gruppe.add(fernNetz);
    K.szene.add(gruppe);
    if (C.kollision && K.physik) {
      for (const k of bau.kollision) {
        if (k.typ === 'quader') K.physik.quader({ x: k.x, z: k.z, y0: k.y0, y1: k.y1, hx: k.hx, hz: k.hz, dreh: k.dreh, cannonKoerper: false, decke: !!k.decke });
        else K.physik.zylinder({ x: k.x, z: k.z, r: k.r, y0: k.y0, y1: k.y1 });
      }
    }
    // Ziehbrunnen: bewegliche Teile und Ziel vom Bau des Dorfs (gleicher Ablauf wie am Dorfbrunnen)
    const brunnen = K.dorf && K.dorf.baueBrunnen ? bau.brunnen.map((b) => K.dorf.baueBrunnen(b)) : [];
    if (K.interaktion && K.interaktion.fuegeZielHinzu) for (const b of brunnen) if (b.ziel) K.interaktion.fuegeZielHinzu(b.ziel);
    // Begehbare Häuser mit Innenraum
    const ereignis = (art, d) => {
      const p = K.f ? K.f.pos : null, nahe = p && d && Number.isFinite(d.x) ? Math.max(0, 1 - hyp(d.x - p.x, d.z - p.z) / 16) : 0;
      if (K.dorfton && K.dorfton.spiele) K.dorfton.spiele(art, nahe, d && d.auf, d);
      K.ereignisse.melde(art, d);
    };
    const innenGeb = plan.haeuser.filter((h) => h.begehbar).map((h) => innenHaus(h, STADT.mitte, h.begehbar, bau.begehbar[h.id] && bau.begehbar[h.id].y0));
    const innen = innenGeb.length ? baueInnenhaeuser(K, innenGeb, STADT.mitte, ereignis) : null;
    if (innen) {
      // (Licht gibt der Vorrat des Dorfs: Die eigenen Punktlichter dieses Baus kämen sonst in jeden Shader der Szene hinzu)
      for (const l of innen.gruppe.children.filter((c) => c.isPointLight)) innen.gruppe.remove(l);
      // (Herdfeuer als fremde Feuer: Das Dorf gibt ihnen Licht und Flackern auch fern seiner Mitte)
      for (const fe of innen.feuer) fe.fremd = true;
      // (nächtlicher Schein aus Türritzen und Läden mit dem Material des Dorfs, das dorfoptik einblendet)
      if (innen.schein && K.dorf && K.dorf.schein) innen.schein.material = K.dorf.schein.material;
    }
    // Licht bei Nacht, Wäscheleinen, Geräusche
    const licht = erzeugeStadtlicht(K, bau, C, gruppe);
    const W = C.waesche, wm = waescheMaterial();
    const leinen = W && W.an ? planeLeinen(plan, bau.gebaeude, hoehe, W) : [];
    const waesche = leinen.map((L, i) => { const w = baueLeine(L, W, STADT.saat + i * 7, wm.material); w.gasse = L.gasse; w.boden = L.boden; w.netz.visible = false; gruppe.add(w.netz); return w; });
    const ton = erzeugeStadtton({ K, C: C.ton, plan, brunnen });

    const zustand = {
      sichtbar: 0, netze: netze.length, fern: false, blende: 0, bauMs: Math.round(performance.now() - t0), ...bau.info, gebaeude: bau.gebaeude.length,
      fernDreiecke: fern.dreiecke, brunnen: brunnen.length, begehbar: innenGeb.length, treppen: bau.mauer.treppen.length, tuerme: bau.mauer.tuerme.length,
      bohlen: bau.bohlen, leinen: waesche.length, waescheSichtbar: 0, licht: licht.zustand, ton: ton.zustand,
    };
    let sicht = C.sicht.mittel;
    const kamera = () => (K.kam && K.kam.kamera ? K.kam.kamera.position : null);
    const glatt = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
    // Sichtbarkeit: Abschnitte nach Sicht; jenseits von fernAb (mit Spielraum) die Fernansicht. Beim Wechsel lösen sich
    // beide über fernBlende Sekunden nach einem Muster ineinander auf (weich, und danach ohne bleibendes Raster)
    let fernAn = false, blende = 0;
    function sichtbarkeit(dt) {
      const p = kamera();
      if (!p) return 0;
      const dMitte = hyp(p.x - STADT.mitte.x, p.z - STADT.mitte.z);
      if (fernAn ? dMitte < C.fernAb - C.fernSpiel : dMitte > C.fernAb + C.fernSpiel) fernAn = !fernAn;
      blende = fernAn ? Math.min(1, blende + dt / C.fernBlende) : Math.max(0, blende - dt / C.fernBlende);
      const t = glatt(0, 1, blende);
      uNah.value.set(1 - t, 1); uFern.value.set(1 - t, -1);
      let n = 0;
      for (const m of netze) {
        const d = hyp(p.x - m.userData.stadt.x, p.z - m.userData.stadt.z) - m.userData.stadt.r;
        m.visible = t < 0.999 && d < sicht;
        m.castShadow = d < C.schattenBis;
        if (m.visible) n++;
      }
      fernNetz.visible = t > 0.001 && dMitte < sicht + 120;
      zustand.sichtbar = n; zustand.fern = fernNetz.visible; zustand.blende = +t.toFixed(3);
      // Bewegliche Teile der Brunnen und die Wäsche nur in der Nähe
      for (const b of brunnen) {
        const nah = hyp(p.x - b.mx, p.z - b.mz) < C.brunnenSicht;
        b.welle.visible = b.eimer.visible = b.seil.visible = nah;
        if (!b.kelleInHand) b.kelle.visible = nah;
      }
      let w = 0;
      for (const q of waesche) { q.netz.visible = t < 0.5 && hyp(p.x - q.mitte.x, p.z - q.mitte.z) < W.sicht; if (q.netz.visible) w++; }
      zustand.waescheSichtbar = w;
      return t;
    }
    // Herdfeuer der begehbaren Häuser: in der Nähe in die Feuer des Dorfs (Licht, Wärme, Knistern), wie beim Gasthaus
    function feuer() {
      if (!innen || !K.dorf || !K.dorf.feuer || !K.f) return;
      const p = K.f.pos;
      for (const fe of innen.feuer) {
        const nah = hyp(fe.x - p.x, fe.z - p.z) < C.feuerNah;
        const i = K.dorf.feuer.indexOf(fe);
        if (nah && i < 0) K.dorf.feuer.push(fe); else if (!nah && i >= 0) K.dorf.feuer.splice(i, 1);
      }
    }
    // Flächentextur des Dorfs auch auf den eigenen Materialien (die Erweiterung dorfoptik lädt sie)
    const eigeneKarte = [matNah, matFern, ...(innen ? [innen.materialien.aussen, innen.materialien.innen] : [])];
    function karte() {
      const an = !!DORFOPTIK.uDorfKarte.value;
      for (const m of eigeneKarte) {
        if (!!m.defines.DORF_KARTE === an) continue;
        if (an) m.defines.DORF_KARTE = 1; else delete m.defines.DORF_KARTE;
        m.needsUpdate = true;
      }
    }
    // Ereignisse für den Kodex: unter einer Wäscheleine, an einer brennenden Fackel (je einmal beim Herantreten)
    const nahe = { waesche: false, fackel: false };
    function melde(p) {
      const w = waesche.find((q) => hyp(q.mitte.x - p.x, q.mitte.z - p.z) < 7);
      if (w && !nahe.waesche) K.ereignisse.melde('stadt-waesche', { gasse: w.gasse });
      nahe.waesche = !!w;
      const f = licht.zustand.dunkel ? licht.fackeln.find((q) => hyp(q.x - p.x, q.z - p.z) < 14) : null;
      if (f && !nahe.fackel) K.ereignisse.melde('stadt-fackel', { tor: f.tor });
      nahe.fackel = !!f;
    }
    let uhr = 0;
    return {
      zustand, plan, bau: { gebaeude: bau.gebaeude, info: bau.info, mauer: bau.mauer, fackeln: bau.fackeln, bohlen: bau.bohlen }, gruppe, innen, brunnen, licht, waesche, ton,
      material: { nah: matNah, fern: matFern, blende: { nah: uNah, fern: uFern } },
      // (für Tests und Bilder) Lage eines Tors, eines Gebäudes
      tor: (id) => plan.tore.find((t) => t.id === id) || null,
      gebaeude: (id) => bau.gebaeude.find((g) => g.id === id) || null,
      // je Simulationsschritt (wie das Dorf in der Hauptschleife): Türen, Läden und Truhen der Häuser, Herdfeuer und
      // Fackeln bei den Feuern des Dorfs (Licht, Flackern), Geräusche, Ereignisse für den Kodex
      schritt(dt) {
        if (!K.f) return;
        const wz = K.wetter ? K.wetter.zustand : { windRichtung: 0, windStaerke: 0 };
        if (innen) {
          innen.aktualisiere(dt, { kamera: K.f.pos, figur: K.f.pos, windRichtung: wz.windRichtung, windStaerke: wz.windStaerke });
          feuer();
        }
        licht.aktualisiere(K.f.pos, zustand.blende > 0.5);
        if (K.tageslauf) ton.aktualisiere(dt, K.f.pos, ((K.tageslauf.zustand.stunden % 24) + 24) % 24);
        melde(K.f.pos);
      },
      // je Bild: Sichtbarkeit nach der Kamera (Abschnitte, Fernansicht, Brunnen, Wäsche), Flächentextur, nächtlicher
      // Schein, Wind in der Wäsche
      bild(dt) {
        dt = dt || 0.016; uhr += dt;
        karte();
        sichtbarkeit(dt);
        if (innen && innen.schein && K.dorf && K.dorf.schein) innen.schein.visible = K.dorf.schein.visible;
        licht.bild(zustand.blende > 0.5);
        if (zustand.waescheSichtbar) {
          const wz = K.wetter ? K.wetter.zustand : { windRichtung: 0, windStaerke: 0 };
          wm.uniforms.uZeit.value = uhr;
          wm.uniforms.uWind.value = 0.08 + 0.9 * Math.min(1, wz.windStaerke || 0);
          wm.uniforms.uWindRichtung.value.set(Math.sin(wz.windRichtung || 0), Math.cos(wz.windRichtung || 0));
        }
      },
      qualitaet(q, name) { sicht = C.sicht[name] ?? C.sicht.mittel; if (innen) innen.setzeQualitaet(name); },
      lies() { return innen ? { v: 1, innen: innen.lies() } : undefined; },
      wende(d) { if (innen) innen.wende((d && d.innen) || {}); },
      neu() { if (innen) innen.wende({}); },
    };
  },
};
