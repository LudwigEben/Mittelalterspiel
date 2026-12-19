// Boden mit Fototexturen (Etappe E2): setzt dem Geländenetz und den Wegen je nach Grafikstufe das Material mit
// Texturen (src/welt/boden.js) ein. Auf „einfach“ bleiben die Vertexfarben, die Texturen werden dort aus dem
// Speicher der Grafikkarte entfernt. Je Bild: Himmelslicht für die Spiegelung nasser Flächen, Pfützen, Matsch.
import * as THREE from 'three';
import { BODEN, BODEN_TEXTUREN, erzeugeBodenMaterial, erzeugeWegMaterial } from '../welt/boden.js';
import { starkregen } from '../umwelt/naesse.js';

export default {
  id: 'boden',
  reihenfolge: 20,
  erzeuge(K) {
    const C = K.CONFIG.boden, G = K.gelaende, V = K.medien.verzeichnis;
    // (Mega-Auftrag S2: die Gassen der Stadt als eigenes Band, G.stadtWegNetz, mit eigenem Material)
    const einfach = { netz: G.netz.material, weg: G.wegNetz.material, gasse: G.stadtWegNetz ? G.stadtWegNetz.material : null, umland: G.umland.material.color.clone() };
    const materialien = new Map();    // je Variante (Lagen, Großabweichung, Normalen) ein Material
    let wegMat = null, gassenMat = null, aktiv = null, laubDa = false;
    // Die Fläche jenseits des Netzes in der mittleren Farbe von Wald und Wiese
    const fern = new THREE.Color().setRGB(...V.boden_wald.mittel, THREE.SRGBColorSpace)
      .lerp(new THREE.Color().setRGB(...V.boden_wiese.mittel, THREE.SRGBColorSpace), 0.35).multiplyScalar(0.92);
    const glatt = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

    // Anisotrope Filterung der Bodentexturen je Stufe (eigener, sparsamer Wert statt des allgemeinen)
    // (ohne Grafikkarte, also bei Berechnung auf dem Prozessor, ist sie unverhältnismäßig teuer: dort aus)
    let filter = 1, software = false;
    try {
      const gl = K.renderer.getContext(), ext = gl.getExtension('WEBGL_debug_renderer_info');
      software = /swiftshader|llvmpipe|software/i.test(String(ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER)));
    } catch { /* ohne Belang */ }
    // Das Gelände nach den übrigen festen Dingen zeichnen: Was Bäume, Häuser und Figuren verdecken, wird nicht berechnet
    G.netz.renderOrder = 1;
    function setzeFilter(name) {
      if (name) filter = software ? 1 : Math.max(1, Math.min(C.anisotropie[name] || 1, K.renderer.capabilities.getMaxAnisotropy()));
      for (const n of [...BODEN_TEXTUREN, 'fels_n', 'erde_n']) {
        if ((n === 'laub' && !laubDa) || (n.endsWith('_n') && !(aktiv && aktiv.userData.boden.normalen))) continue;
        const t = K.medien.textur(`boden_${n}`);
        if (t && t.anisotropy !== filter) { t.anisotropy = filter; t.needsUpdate = true; }
      }
    }
    function gibFrei(nurNormalen) {
      for (const n of nurNormalen ? ['fels_n', 'erde_n'] : [...BODEN_TEXTUREN, 'fels_n', 'erde_n']) {
        const e = V[`boden_${n}`];
        // (nur Texturen, die schon angefordert wurden: textur() würde sie sonst erst laden)
        if (e && K.medien.zustand.texturenAn) K.medien.textur(`boden_${n}`).dispose();
      }
    }
    // Ferne Wiese (Mega-Auftrag 8.2): dieselben Abstände wie das Lichterwerden von Gras und Krautschicht
    function ferne(name) {
      const GW = K.CONFIG.graswelt, U = K.CONFIG.unterwuchs;
      const L = typeof GW.kachel === 'number' ? GW.kachel : GW.kachel[name] || GW.kachel.mittel, F = U.feldKachel[name] || U.feldKachel.mittel;
      const gv = typeof GW.blende.von === 'number' ? GW.blende.von : GW.blende.von[name] ?? GW.blende.von.mittel;
      const fv = typeof U.feldBlende[0] === 'number' ? U.feldBlende[0] : U.feldBlende[0][name] ?? U.feldBlende[0].mittel;
      BODEN.uBodenFerne.value.set(L / 2 * gv, L / 2 * GW.blende.bis, F / 2 * fv, F / 2 * U.feldBlende[1]);
      BODEN.uBodenGrasTon.value.set(...GW.fernTon);
      BODEN.uBodenBlumen.value = (U.feld[name] || 0) > 0 ? U.fernBlumen : 0;
    }
    function wende(q, name) {
      ferne(name);
      // (Mega-Auftrag N2.4: Pfützen und Feinheiten des Matschs nur im Umkreis der Kamera)
      BODEN.uBodenNahWeite.value = K.CONFIG.naesse.pfuetzenWeite[name] ?? K.CONFIG.naesse.pfuetzenWeite.mittel;
      const o = { lagen: C.lagen[name] || 0, makro: !!C.makro[name], normalen: !!C.normalen[name] };
      if (!K.medien.zustand.texturenAn || !o.lagen) {
        if (aktiv) { for (const m of materialien.values()) for (const u of Object.values(m.userData.uniformen || {})) if (u.value && u.value.isTexture) u.value.dispose(); }
        G.netz.material = einfach.netz; G.wegNetz.material = einfach.weg; G.umland.material.color.copy(einfach.umland);
        if (G.stadtWegNetz) G.stadtWegNetz.material = einfach.gasse;
        aktiv = null;
        return;
      }
      const schluessel = `${o.lagen}-${o.makro}-${o.normalen}`;
      if (!materialien.has(schluessel)) {
        const m = erzeugeBodenMaterial(K.medien, C, o, K.WELT.teiche);
        // (die Uniformen merken, damit sich die Texturen auf „einfach“ freigeben lassen)
        const vor = m.onBeforeCompile;
        m.onBeforeCompile = (shader, r) => { vor(shader, r); m.userData.uniformen = shader.uniforms; };
        materialien.set(schluessel, m);
      }
      if (!wegMat) wegMat = erzeugeWegMaterial(K.medien, C);
      if (!gassenMat && G.stadtWegNetz) gassenMat = erzeugeWegMaterial(K.medien, C, { stadt: true });
      if (aktiv && aktiv.userData.boden.normalen && !o.normalen) gibFrei(true);
      aktiv = materialien.get(schluessel);
      if (laubDa) aktiv.userData.boden.laub.value = K.medien.textur('boden_laub');
      G.netz.material = aktiv; G.wegNetz.material = wegMat; G.umland.material.color.copy(fern);
      if (G.stadtWegNetz) G.stadtWegNetz.material = gassenMat;
      setzeFilter(name);
    }
    K.ereignisse.an('texturen', () => { if (K.stufe) wende(K.stufe, K.stufe.name); });

    const himmel = new THREE.Color();
    return {
      qualitaet: wende,
      bild() {
        const wz = K.wetter.zustand, u = K.himmel.uniformen;
        // Spiegelung: Himmelsfarbe zwischen Horizont und Zenit (bei Nacht fast schwarz)
        himmel.copy(u.uHorizont.value).lerp(u.uZenit.value, 0.45);
        BODEN.uBodenHimmel.value.copy(himmel);
        BODEN.uBodenMatsch.value = wz.matsch;
        // Pfützen: bei nassem Boden über dem Gefrierpunkt, nicht unter Schnee
        BODEN.uBodenPfuetze.value = glatt(C.pfuetzeNass[0], C.pfuetzeNass[1], wz.bodenNass) * (1 - glatt(0.2, 0.6, wz.schneedecke)) * (wz.temperatur > -1 ? 1 : 0.3);
        // (Mega-Auftrag N2) örtliche Verteilung im Shader: Bodennässe, Starkregen, Pfützen möglich, Regen für die Ringe
        BODEN.uBodenNass.value = wz.bodenNass; BODEN.uBodenStark.value = starkregen(wz.regenfall); BODEN.uBodenRegen.value = wz.regenfall;
        BODEN.uBodenPfuetzeAn.value = (1 - glatt(0.2, 0.6, wz.schneedecke)) * (wz.temperatur > -1 ? 1 : 0.3);
        // Herbstlaub erst laden, wenn es gebraucht wird
        if (aktiv && !laubDa && (K.natur.uHerbst.value > 0.01 || BODEN.uLaubBoden.value > 0.01 || BODEN.uLaubBaum.value[0].w > 0.01)) {
          laubDa = true;
          for (const m of materialien.values()) m.userData.boden.laub.value = K.medien.textur('boden_laub');
          setzeFilter();
        }
      },
      get zustand() {
        return {
          texturen: !!aktiv, variante: aktiv ? { ...aktiv.userData.boden, laub: undefined } : null, laub: laubDa,
          pfuetze: BODEN.uBodenPfuetze.value, matsch: BODEN.uBodenMatsch.value, werte: BODEN,
        };
      },
    };
  },
};
