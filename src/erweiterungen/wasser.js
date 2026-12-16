// Wasser (Etappe E4): ersetzt ab dem Detailgrad 1 (wasser der Grafikstufe) die einfachen Wasserflächen des
// Geländes durch Netze mit Tiefe je Eckpunkt und dem Wasser-Shader (src/welt/wasser.js). Je Bild: Wellengang
// nach dem Wind, Fließen des Bachs, Regenringe, Eis nach dem Eisanteil des Geländes, Farbe der Uferspiegelung.
// Auf „einfach“ (Detailgrad 0) bleibt die bisherige Fläche; die Netze werden erst gebaut, wenn sie gebraucht werden.
import * as THREE from 'three';
import { WASSER, erzeugeWasserGitter, erzeugeWasserMaterial, erzeugeWellenTextur } from '../welt/wasser.js';

export default {
  id: 'wasser',
  reihenfolge: 24,
  erzeuge(K) {
    const C = K.CONFIG.gewaesser, G = K.gelaende;
    const glatt = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
    const gruppe = new THREE.Group();
    gruppe.name = 'wasser';
    K.szene.add(gruppe);
    const materialien = {};
    let netze = null, koerper = null, stufe = 0, textur = null;
    WASSER.uWasserFlach.value.set(C.flach); WASSER.uWasserTief.value.set(C.tief); WASSER.uWasserBach.value.set(C.bachTief);
    WASSER.uWasserEisFarbe.value.set(C.eisFarbe); WASSER.uWasserEisDuenn.value.set(C.eisDuenn);
    const uferTag = new THREE.Color(C.uferFarbe), glanz = new THREE.Color();

    function baue() {
      koerper = erzeugeWasserGitter(G, K.WELT, C);
      netze = koerper.map((k) => {
        const m = new THREE.Mesh(k.geometrie, null);
        m.name = `wasser-${k.art}${k.index}`; m.renderOrder = 2; m.matrixAutoUpdate = false;
        gruppe.add(m);
        return m;
      });
    }
    function wende(q, name) {
      stufe = Math.max(0, Math.min(2, Math.round(q.wasser || 0)));
      for (const n of G.wasserNetze) n.visible = stufe === 0;
      gruppe.visible = stufe > 0;
      if (stufe < 2 && textur) { textur.dispose(); textur = null; materialien[2].dispose(); delete materialien[2]; }
      if (stufe === 0) return;
      if (!netze) baue();
      if (stufe === 2 && !textur) textur = erzeugeWellenTextur(C.textur);
      if (!materialien[stufe]) materialien[stufe] = erzeugeWasserMaterial(C, stufe, K.himmel.uniformen, textur);
      for (const n of netze) { n.material = materialien[stufe]; n.receiveShadow = !!C.schatten[name] && q.schatten > 0; }
      werte(0);
    }

    // Werte des Shaders nach Wind, Regen, Eis und Tageslicht
    function werte(dt) {
      const wz = K.wetter.zustand, wind = Math.max(0, Math.min(1, wz.windStaerke)), h = K.himmel.werte;
      const zug = WASSER.uWasserZug.value, welle = WASSER.uWasserWelle.value, eis = WASSER.uWasserEis.value;
      zug.x += Math.sin(wz.windRichtung) * wind * C.drift * dt; zug.y += Math.cos(wz.windRichtung) * wind * C.drift * dt;
      zug.z += C.strom * dt;
      welle.x += dt * (C.wellenTempo[0] + (C.wellenTempo[1] - C.wellenTempo[0]) * wind);
      const regen = Math.max(0, Math.min(1, wz.regenfall || 0));
      welle.y = C.wellenRuhe + C.wellenWind * wind + C.wellenRegen * regen;
      welle.z = C.wellenBach * (1 + 0.5 * wind) + C.wellenRegen * regen;
      welle.w = regen;
      // Eis: Grenztiefe, bis zu der die Fläche vom Ufer her zugefroren ist
      const e = G.eis;
      eis.x = e <= C.eisAb ? -1 : glatt(C.eisAb, C.eisZu, e) * C.eisTiefe;
      eis.y = wz.schneedecke; eis.z = e;
      // Ufer und Bäume im Spiegelbild: dunkel, nach dem Tageslicht
      WASSER.uWasserUfer.value.copy(uferTag).multiplyScalar(0.04 + 0.96 * h.tag * (1 - 0.35 * glatt(0.5, 1, wz.bewoelkung))).lerp(K.himmel.uniformen.uHorizont.value, 0.12 + 0.5 * Math.max(wz.nebel, wz.schneedecke * 0.5));
      // Glitzern: das schwache Mondlicht anheben
      const nachts = 1 + (C.glanzNacht - 1) * (1 - h.tag);
      WASSER.uWasserGlanz.value = C.glanzMax + (C.glanzMaxNacht - C.glanzMax) * (1 - h.tag);
      if (stufe > 0 && materialien[stufe]) materialien[stufe].specular.copy(glanz.setScalar(nachts));
    }

    return {
      qualitaet: wende,
      bild(dt) { if (stufe > 0) werte(Math.min(0.1, dt)); },
      werte,
      get zustand() {
        return {
          stufe, netze: netze ? netze.map((n) => ({ name: n.name, sichtbar: gruppe.visible && n.visible, dreiecke: n.geometry.index.count / 3, ecken: n.geometry.attributes.position.count, schatten: n.receiveShadow })) : [],
          koerper: koerper ? koerper.map((k) => ({ art: k.art, tiefeMax: k.tiefeMax })) : [],
          einfachSichtbar: G.wasserNetze.every((n) => n.visible), textur: !!textur,
          zug: WASSER.uWasserZug.value.toArray(), welle: WASSER.uWasserWelle.value.toArray(), eis: WASSER.uWasserEis.value.toArray(),
        };
      },
    };
  },
};
