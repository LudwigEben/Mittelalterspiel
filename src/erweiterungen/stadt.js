// Stadt (Mega-Auftrag, Teil S): baut die erfundene Stadt Wendelsfurt aus dem Plan (src/stadt/plan.js, src/stadt/bau.js)
// in die Welt: Netze je Abschnitt mit dem Material des Dorfs (Wetter, Schnee, Nässe), Kollision für Häuser, Mauer, Türme,
// Tore und Brunnen. Abschnitte außerhalb der Sicht der Grafikstufe bleiben unsichtbar. Abschaltbar mit
// CONFIG.stadt.an = false. Lage, Gelände und Wege stehen in den Weltdaten (src/daten/welt.js).
import * as THREE from 'three';
import { STADT } from '../daten/stadt.js';
import { planeStadt } from '../stadt/plan.js';
import { baueStadt } from '../stadt/bau.js';
import { erzeugeDorfMaterial } from '../dorf/flaechen.js';
import { hyp } from '../kern/mathe.js';

export default {
  id: 'stadt',
  reihenfolge: 60,
  erzeuge(K) {
    const C = K.CONFIG.stadt;
    if (!C || !C.an) return { aus: true };
    const t0 = performance.now();
    const plan = planeStadt(STADT);
    const bau = baueStadt(plan, { hoehe: (x, z) => K.gelaende.hoehe(x, z), C });
    const material = (K.dorf && K.dorf.materialien && K.dorf.materialien.aussen) || erzeugeDorfMaterial('aussen');
    const gruppe = new THREE.Group();
    gruppe.name = 'stadt';
    const netze = bau.netze.map((n) => {
      const m = new THREE.Mesh(n.geo, material);
      m.name = `stadt-${n.kennung}`;
      m.castShadow = true; m.receiveShadow = true;
      m.userData.stadt = { x: n.x, z: n.z, r: n.geo.boundingSphere ? n.geo.boundingSphere.radius : 40 };
      gruppe.add(m);
      return m;
    });
    K.szene.add(gruppe);
    if (C.kollision && K.physik) {
      for (const k of bau.kollision) {
        if (k.typ === 'quader') K.physik.quader({ x: k.x, z: k.z, y0: k.y0, y1: k.y1, hx: k.hx, hz: k.hz, dreh: k.dreh, cannonKoerper: false });
        else K.physik.zylinder({ x: k.x, z: k.z, r: k.r, y0: k.y0, y1: k.y1 });
      }
    }
    const zustand = { sichtbar: 0, netze: netze.length, bauMs: Math.round(performance.now() - t0), ...bau.info, gebaeude: bau.gebaeude.length };
    let sicht = C.sicht.mittel;
    const kamera = () => (K.kam && K.kam.kamera ? K.kam.kamera.position : null);
    function sichtbarkeit() {
      const p = kamera();
      if (!p) return;
      let n = 0;
      for (const m of netze) {
        const d = hyp(p.x - m.userData.stadt.x, p.z - m.userData.stadt.z) - m.userData.stadt.r;
        m.visible = d < sicht;
        m.castShadow = d < C.schattenBis;
        if (m.visible) n++;
      }
      zustand.sichtbar = n;
    }
    return {
      zustand, plan, bau: { gebaeude: bau.gebaeude, info: bau.info }, gruppe,
      // (für Tests und Bilder) Lage eines Tors, der Mitte, eines Gebäudes
      tor: (id) => plan.tore.find((t) => t.id === id) || null,
      gebaeude: (id) => bau.gebaeude.find((g) => g.id === id) || null,
      bild() { sichtbarkeit(); },
      qualitaet(q, name) { sicht = C.sicht[name] ?? C.sicht.mittel; },
    };
  },
};
