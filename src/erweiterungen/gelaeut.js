// Glocke läuten (Experiment, Etappe E9): Am Portal der Kapelle hing das Glockenseil (vom Glockenträger über den Giebel
// herab); seit Etappe M6 hängt es in der Kirche im Chor aus der Decke des Turms. „Glocke läuten“: Die Figur zieht im Takt am Seil, die Glocke der Etappe E1 schlägt (räumlich, weit
// über das Dorf zu hören), die Bewohner sehen zur Kirche herüber. Aufhören jederzeit (Bedienelement oder Stick);
// die Glocke klingt dann mit wenigen Schlägen aus.
import * as THREE from 'three';
import { kurztonVon } from '../ton/kurzton.js';
import { hyp } from '../kern/mathe.js';

const weich = (t) => { t = Math.max(0, Math.min(1, t)); return t * t * (3 - 2 * t); };
const klemme = (v, a, b) => Math.max(a, Math.min(b, v));

export default {
  id: 'gelaeut', reihenfolge: 140,
  erzeuge(K) {
    const C = K.CONFIG.gelaeut, f = K.f, I = K.interaktion, ton = kurztonVon(K);
    const kapelle = K.dorf.gebaeude.find((g) => g.id === 'kapelle');
    const zustand = { gelaeutet: 0, blick: 0 };
    if (!kapelle) return { zustand };
    const klang = () => K.erweiterungen.klang || null;
    const takt = () => K.CONFIG.klang.glocke.abstandSek * 2;       // ein Zug (ab und auf) je zwei Schläge
    const west = kapelle.t / 2, first = kapelle.first || kapelle.wandH;
    // (Etappe M6: In der Kirche hängt das Seil im Chor aus der Decke des Turms; boden: Höhe des Chorbodens)
    const S = kapelle.seil || null;
    const unten = S ? { x: S.x, z: S.z } : K.dorf.welt(kapelle, C.seil.x, west + C.seil.vor), giebel = K.dorf.welt(kapelle, 0, west + C.seil.vor), traeger = K.dorf.welt(kapelle, 0, west - 1.2);
    const y0 = S ? S.boden : kapelle.y0, stand = S ? S.stand : K.dorf.welt(kapelle, C.seil.x, west + C.seil.vor + 0.5);
    const hinein = S ? S.gier : Math.atan2(unten.x - stand.x, unten.z - stand.z);

    // --- Seil: vom Glockenträger über den Giebel, dann vor der Wand herab bis neben das Portal ---
    const mat = new THREE.MeshLambertMaterial({ color: 0xb9a57c }), geo = new THREE.CylinderGeometry(0.014, 0.014, 1, 5).translate(0, 0.5, 0).rotateX(Math.PI / 2);
    const gruppe = new THREE.Group(); gruppe.name = 'glockenseil';
    const stuecke = [new THREE.Mesh(geo, mat), new THREE.Mesh(geo, mat)], knoten = new THREE.Mesh(new THREE.SphereGeometry(0.035, 6, 5), mat);
    gruppe.add(...stuecke, knoten);
    K.szene.add(gruppe);
    const a = S ? new THREE.Vector3(S.x, S.oben, S.z) : new THREE.Vector3(traeger.x, y0 + first + 0.35, traeger.z);
    const b = S ? new THREE.Vector3(S.x, S.oben - 0.3, S.z) : new THREE.Vector3(giebel.x, y0 + first + 0.06, giebel.z), c = new THREE.Vector3();
    function spanne(netz, von, bis) { netz.position.copy(von); netz.lookAt(bis); netz.scale.set(1, 1, Math.max(0.01, von.distanceTo(bis))); }
    let zug = 0;      // 0 … 1: so weit ist das Seil herabgezogen
    function legeSeil() {
      c.set(unten.x, y0 + C.seil.unten - zug * C.hub, unten.z);
      spanne(stuecke[0], a, b); spanne(stuecke[1], b, c); knoten.position.copy(c);
    }
    legeSeil();

    // (im Chor: schon aus gut zwei Metern angeboten, sobald man den Chor betritt)
    const ziel = I.fuegeZielHinzu({ art: 'gelaeut', id: 'glockenseil', x: unten.x, y: y0, z: unten.z, r: S ? 2.2 : 1.3, vorrang: 0.4 });
    I.registriere('gelaeut', {
      symbol: 'glocke',
      text: () => (klang() && klang().glocke.rest > 0 ? null : 'Glocke läuten'),
      anker: () => ({ x: stand.x, z: stand.z, gier: hinein }),
      ablauf(c2) {
        const d = c2.daten, S = c2.pose, kl = klang(), T = takt();
        if (c2.phase === 'beginn') { d.zuege = 0; d.t = 0; c2.weiter('greifen'); }
        let g = 1, k = 0;
        if (c2.phase === 'greifen') { g = weich(c2.t / C.dauer.greifen); if (c2.t >= C.dauer.greifen) { if (kl) kl.laeute(C.schlaege); zustand.gelaeutet++; zustand.blick = C.schlaege * T / 2 + C.blickSek; K.ereignisse.melde('glocke', { art: 'gelaeutet' }); c2.weiter('ziehen'); } }
        else if (c2.phase === 'ziehen') {
          c2.setzeText('Aufhören');
          // ab und auf im Takt der Schläge
          const u = (c2.t % T) / T; k = u < 0.45 ? weich(u / 0.45) : 1 - weich((u - 0.45) / 0.55);
          const nr = Math.floor(c2.t / T) + 1; if (nr > d.zuege) { d.zuege = nr; ton.seil(); }
          const fertig = c2.t >= (C.schlaege / 2) * T - 0.2;
          if (fertig || c2.gedrueckt || (c2.t > 0.4 && hyp(c2.stick.x, c2.stick.y) > 0.5)) {
            if (!fertig && kl && kl.glocke.rest > C.ausklang) { kl.glocke.gesamt -= kl.glocke.rest - C.ausklang; kl.glocke.rest = C.ausklang; zustand.blick = C.blickSek; }
            d.k = k; c2.setzeText(null); c2.weiter('los');
          }
        } else { g = 1 - weich(c2.t / C.dauer.greifen); k = (d.k || 0) * g; if (c2.t >= C.dauer.greifen) { zug = 0; legeSeil(); return true; } }
        zug = k; legeSeil();
        // beide Hände übereinander am Seil; beim Zug geht der Körper mit in die Knie
        for (let i = 0; i < 2; i++) { S.hand[i].set(unten.x, y0 + C.seil.unten + 0.42 + i * 0.13 - k * C.hub, unten.z); S.handGewicht[i] = g; }
        S.y -= 0.16 * k * g; S.neigung = 0.1 * g + 0.16 * k;
        return false;
      },
      ende() { zug = 0; legeSeil(); },
    });

    // --- Die Bewohner sehen zur Kirche herüber, solange es läutet (und kurz danach) ---
    const mitte = K.dorf.welt(kapelle, 0, 0);
    let staerke = 0;
    function schritt(dt) { if (zustand.blick > 0) zustand.blick -= dt; }
    function bild(dt) {
      gruppe.visible = hyp(unten.x - K.kam.kamera.position.x, unten.z - K.kam.kamera.position.z) < 120;
      const soll = zustand.blick > 0 ? 1 : 0;
      if (!soll && staerke <= 0) return;
      staerke = klemme(staerke + (soll ? dt : -dt) * 1.6, 0, 1);
      for (const b2 of K.bewohner.liste) {
        if (b2.sichtbar === false || !b2.modell || !b2.modell.kopf) continue;
        const dx = mitte.x - b2.pos.x, dz = mitte.z - b2.pos.z;
        if (hyp(dx, dz) > C.blickWeite) continue;
        let w = Math.atan2(dx, dz) - b2.gier; w = Math.atan2(Math.sin(w), Math.cos(w));
        const kopf = b2.modell.kopf;
        kopf.rotation.y += (klemme(w, -1.1, 1.1) - kopf.rotation.y) * weich(staerke);
      }
    }
    // Wohin sieht ein Bewohner gerade (Tests)? Winkel zwischen Kopfrichtung und Kirche
    function blickfehler(b2) {
      let w = Math.atan2(mitte.x - b2.pos.x, mitte.z - b2.pos.z) - b2.gier - b2.modell.kopf.rotation.y;
      return Math.abs(Math.atan2(Math.sin(w), Math.cos(w)));
    }

    return {
      zustand, ziel, seil: gruppe, ton, blickfehler, stand, unten,
      get zug() { return zug; },
      // (Mega-Auftrag N3: Der Pfarrer zieht am Seil; k: 0 … 1 wie beim Zug der Figur)
      setzeZug(k) { zug = klemme(k, 0, 1); legeSeil(); },
      schritt, bild,
      neu() { zustand.gelaeutet = 0; zustand.blick = 0; },
      lies: () => ({ v: 1, gelaeutet: zustand.gelaeutet }),
      wende(d) { zustand.gelaeutet = Math.max(0, Math.floor(Number(d.gelaeutet) || 0)); zustand.blick = 0; },
    };
  },
};
