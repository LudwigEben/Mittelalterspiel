// Vom Pferd aus ansprechen (Etappe M3): Reitet die Figur im Schritt oder Stand an einen Dorfbewohner, den Hirten oder
// ein Kind heran, erscheint „Ansprechen“ auf dem Aktionsknopf. Das Gespräch (Gruß, Auswahlfeld, Aufträge) läuft wie zu
// Fuß; das Pferd bleibt dabei stehen, bis man weiterreitet. Zweck: Man muss für eine Frage nicht absteigen.
import { hyp } from '../kern/mathe.js';

export default {
  id: 'vompferd', reihenfolge: 320,
  erzeuge(K) {
    const C = K.CONFIG.vompferd, pz = K.pferd.zustand, I = K.interaktion;
    const liste = [];
    let gewaehlt = null;

    // nächste ansprechbare Person vor oder neben dem Pferd
    function suche() {
      if (K.reiten.zustand.zustand !== 'reitet' || pz.tempo > C.tempoMax || pz.schwimmt || pz.springt) return null;
      const fx = Math.sin(pz.gier), fz = Math.cos(pz.gier);
      let best = null, bw = Infinity;
      for (const t of I.personen(liste)) {
        const b = t.bewohner;
        if (!b || b.sichtbar === false) continue;
        const x = b.pos ? b.pos.x : t.x, z = b.pos ? b.pos.z : t.z;
        const dx = x - pz.pos.x, dz = z - pz.pos.z, d = hyp(dx, dz);
        if (d > C.weite) continue;
        // (vor dem Pferd zählt mehr als dahinter: Man spricht, wen man ansieht)
        const vorn = (dx * fx + dz * fz) / Math.max(d, 1e-3), w = d - vorn * 0.8;
        if (w < bw) { bw = w; best = t; }
      }
      return best;
    }
    function sprich(t) {
      const b = t.bewohner;
      if (t.art === 'kind') { const fig = K.erweiterungen.figuren; if (fig && fig.sprichKind) fig.sprichKind(b); }
      else if (t.art === 'leute') { const af = K.erweiterungen.auftraege; if (af && af.sprichLeute) af.sprichLeute(b); }
      else { K.bewohner.halte(b); K.bewohner.sprich(b); K.ereignisse.melde('gesprochen', { bewohner: b, vomPferd: true }); }
    }
    const angebot = { text: 'Ansprechen', symbol: 'sprechen', tu: () => { if (gewaehlt) sprich(gewaehlt); } };
    K.setzeReitAngebot(() => {
      gewaehlt = suche();
      return gewaehlt ? angebot : null;
    });

    return {
      get ziel() { return gewaehlt; },
      suche, sprich,
    };
  },
};
