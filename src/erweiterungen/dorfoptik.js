// Dorf-Optik (Etappe E5): Oberflächen der Häuser. Die Netze des Dorfs (src/dorf/dorf.js) tragen Texturkoordinaten
// und die Lage in einer Feldtextur (src/dorf/flaechen.js); hier wird die Feldtextur je Grafikstufe geladen,
// in der passenden Größe angelegt und auf „einfach“ wieder freigegeben (dort bleiben die Flächenfarben).
// Dazu der nächtliche Schein der bewohnten Häuser (ein Netz ohne Beleuchtung, nur bei Dunkelheit sichtbar).
import { DORFOPTIK, erzeugeFeldtextur } from '../dorf/flaechen.js';

export default {
  id: 'dorfoptik',
  reihenfolge: 25,
  erzeuge(K) {
    const C = K.CONFIG.dorfoptik, materialien = Object.values(K.dorf.materialien);
    DORFOPTIK.uDorfWetter.value.set(C.nassWand, C.nassDach, C.schneeAb, C.schneeVoll);
    DORFOPTIK.uDorfSockel.value.set(C.sockel, C.sockelHoehe);
    // (ohne Grafikkarte ist die anisotrope Filterung unverhältnismäßig teuer: dort aus, wie beim Boden)
    let software = false;
    try {
      const gl = K.renderer.getContext(), ext = gl.getExtension('WEBGL_debug_renderer_info');
      software = /swiftshader|llvmpipe|software/i.test(String(ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER)));
    } catch { /* ohne Belang */ }
    let karte = null, kante = 0, filter = 1, laedt = false, scheinAn = false, schein = 0, uhr = 0;
    const glatt = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

    function schalte() {
      const an = !!karte;
      for (const m of materialien) {
        if (!!m.defines.DORF_KARTE === an) continue;
        if (an) m.defines.DORF_KARTE = 1; else delete m.defines.DORF_KARTE;
        m.needsUpdate = true;
      }
    }
    // Feldtextur in der Größe der Stufe anlegen oder freigeben; das Bild wird nur dafür geholt und nicht behalten
    function wende() {
      const soll = K.medien.zustand.texturenAn ? kante : 0;
      if (karte && karte.image.width !== soll) { karte.dispose(); karte = null; DORFOPTIK.uDorfKarte.value = null; }
      if (karte) { if (karte.anisotropy !== filter) { karte.anisotropy = filter; karte.needsUpdate = true; } }
      else if (soll && !laedt) {
        laedt = true; K.medien.zustand.offen++;
        const bild = new Image();
        const fertig = () => { laedt = false; K.medien.zustand.offen = Math.max(0, K.medien.zustand.offen - 1); };
        bild.onload = () => {
          fertig();
          const jetzt = K.medien.zustand.texturenAn ? kante : 0;
          if (jetzt) { karte = erzeugeFeldtextur(bild, jetzt, filter); DORFOPTIK.uDorfKarte.value = karte; K.medien.zustand.geladen++; }
          schalte();
          K.ereignisse.melde('medium', { id: 'dorf_flaechen', art: 'textur' });
        };
        bild.onerror = () => { fertig(); console.error('Medien: „dorf_flaechen“ lässt sich nicht laden.'); };
        bild.src = K.medien.bild('dorf_flaechen');
      }
      schalte();
    }
    return {
      qualitaet(q, name) {
        kante = C.kante[name] || 0;
        filter = software ? 1 : Math.max(1, Math.min(C.anisotropie[name] || 1, K.renderer.capabilities.getMaxAnisotropy()));
        scheinAn = !!C.schein.stufen[name];
        wende();
      },
      // Nächtlicher Schein aus Türritzen, Läden und Rauchlöchern: blendet mit der Dämmerung ein und flackert leicht
      bild(dt) {
        uhr += dt;
        schein = scheinAn ? glatt(C.schein.ab, C.schein.voll, K.tageslauf.sonne.y) : 0;
        const n = K.dorf.schein;
        n.visible = schein > 0.01;
        if (n.visible) n.material.color.setScalar(schein * C.schein.staerke * (1 + C.schein.flackern * (Math.sin(uhr * 7.3) * 0.6 + Math.sin(uhr * 17.1) * 0.4)));
      },
      get zustand() {
        return { schein: +schein.toFixed(3), scheinSichtbar: K.dorf.schein.visible, texturen: !!karte, kante: karte ? karte.image.width : 0, lagen: karte ? karte.image.depth : 0, laedt, material: materialien.map((m) => !!m.defines.DORF_KARTE) };
      },
    };
  },
};
