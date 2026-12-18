// Schneeschmelze an den Feuern (Etappe M5): Um jedes brennende Feuer im Freien (Lagerfeuer und Feuerstellen des Dorfs)
// weicht der Schnee allmählich zurück, bis etwas weniger weit, als das Licht reicht (in ein bis zwei Minuten); nach dem
// Erlöschen kehrt er langsam zurück. Beim Start brennende Feuer haben ihren Kreis schon. Die Kreise der nächsten Feuer
// gehen an die Schneeshader (src/umwelt/schmelze.js); der Untergrund ist dort nass statt verschneit.
import { SCHMELZE } from '../umwelt/schmelze.js';
import { hyp } from '../kern/mathe.js';

export default {
  id: 'schmelze', reihenfolge: 125,
  erzeuge(K) {
    const C = K.CONFIG.lagerfeuer.schmelze;
    const kreise = new Map();        // id des Feuers → { x, z, r, brennt }
    let erstes = true;
    const kam = () => K.kam.kamera.position;

    return {
      schritt(dt, lage) {
        const schnell = lage && lage.raffer ? C.raffer : 1;
        for (const k of kreise.values()) k.brennt = false;
        for (const f of K.dorf.feuer) {
          if (f.innen || (f.kraft ?? 1) <= 0.05) continue;
          let k = kreise.get(f.id);
          if (!k) { k = { x: f.x, z: f.z, r: erstes ? C.radius : C.anfang }; kreise.set(f.id, k); }
          k.brennt = true; k.x = f.x; k.z = f.z;
        }
        erstes = false;
        for (const [id, k] of kreise) {
          if (k.brennt) k.r = Math.min(C.radius, k.r + ((C.radius - C.anfang) / C.wachsenSek) * dt * schnell);
          else { k.r -= (C.radius / C.zurueckSek) * dt * schnell; if (k.r <= 0.3) kreise.delete(id); }
        }
        const p = kam(), liste = [...kreise.values()].sort((a, b) => hyp(a.x - p.x, a.z - p.z) - hyp(b.x - p.x, b.z - p.z));
        SCHMELZE.uSchmelze.value.forEach((v, i) => { const k = liste[i]; if (k) v.set(k.x, k.z, k.r, 1); else v.set(0, 0, 0, 0); });
      },
      get zustand() { return { kreise: [...kreise.entries()].map(([id, k]) => ({ id, x: k.x, z: k.z, r: k.r, brennt: k.brennt })) }; },
    };
  },
};
