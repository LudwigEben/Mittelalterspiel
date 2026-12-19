// Nasser Boden im Ton (Mega-Auftrag N2.2 e): Auf nassem und matschigem Boden schmatzt und knatscht jeder Schritt
// (Lautstärke, Dichte und Tonlage nach Nässe, Matsch und Tempo), in Pfützen platscht es mit Spritzern und einem Ring,
// auf hartem, nassem Stein und Pflaster bei Regen klatscht es hell. Das Pferd klingt dumpfer. Der Grundklang des
// Untergrunds (src/ton/umweltton.js, src/ton/pferdeton.js) wird auf nassem Boden leiser (src/main.js), dies legt sich
// darüber. Nässe, Matsch und Pfützen an der Stelle: src/umwelt/naesse.js. Stellschrauben: CONFIG.naesse.klang.
// Auf „einfach“ (Boden ohne Texturshader, N2.4) legt sie dazu wenige große Pfützenflächen an die nassesten Stellen um
// die Figur (CONFIG.naesse.flaechen).
import * as THREE from 'three';
import { kurztonVon } from '../ton/kurzton.js';
import { pfuetzeSchwelle, nassLokal, starkregen } from '../umwelt/naesse.js';

const klemme = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const glatt = (a, b, x) => { const t = klemme((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const HART = ['fels', 'pflaster', 'stein'];

export default {
  id: 'nassboden', reihenfolge: 41,
  erzeuge(K) {
    const C = K.CONFIG.naesse.klang, ton = kurztonVon(K), nb = { art: null, nass: 0, matsch: 0, pfuetze: 0, tiefe: 0 };
    const mess = { schmatzen: 0, platschen: 0, klatschen: 0, pferd: 0, spritzer: 0, ringe: 0, letztes: null, flaechen: 0 };
    let spritzerMax = C.spritzer.mittel;
    // Pfützenflächen (nur „einfach“): flache Scheiben in Himmelsfarbe an den Stellen mit dem höchsten Pfützenfeld
    const F = K.CONFIG.naesse.flaechen, G = K.gelaende;
    const flMat = new THREE.MeshBasicMaterial({ color: 0x8fa3b3, transparent: true, opacity: 0.78, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
    const flNetz = new THREE.InstancedMesh(new THREE.CircleGeometry(1, 20).rotateX(-Math.PI / 2), flMat, F.hoechstens);
    flNetz.count = 0; flNetz.frustumCulled = false; flNetz.name = 'pfuetzen-flaechen'; flNetz.renderOrder = 2; K.szene.add(flNetz);
    let flaechenAn = false, flUhr = 0;
    const m4 = new THREE.Matrix4(), q4 = new THREE.Quaternion(), s3 = new THREE.Vector3(), p3 = new THREE.Vector3(), feld = { mulde: 0, feld: 0 };
    function legeFlaechen() {
      const w = K.wetter.zustand, f = K.f.pos, kand = [];
      if (flaechenAn && (w.schneedecke || 0) < 0.3) {
        for (let dz = -F.umkreis; dz <= F.umkreis; dz += F.raster) for (let dx = -F.umkreis; dx <= F.umkreis; dx += F.raster) {
          if (dx * dx + dz * dz > F.umkreis * F.umkreis) continue;
          const x = Math.round((f.x + dx) / F.raster) * F.raster, z = Math.round((f.z + dz) / F.raster) * F.raster, art = G.grunduntergrund(x, z);
          if (art === 'wasser' || art === 'fels' || (K.dorf && K.dorf.innen && K.dorf.innen(x, z))) continue;
          G.nassFeld(x, z, feld);
          const s = pfuetzeSchwelle(nassLokal(w.bodenNass || 0, art, feld.mulde), starkregen(w.regenfall || 0), art === 'weg' || art === 'hof' ? 1 : 0);
          if (feld.feld > s) kand.push([feld.feld - s, x, z]);
        }
        kand.sort((a, b) => b[0] - a[0]);
      }
      let i = 0;
      for (const [ueber, x, z] of kand) {
        if (i >= F.hoechstens) break;
        let nah = false;
        for (let k = 0; k < i; k++) { flNetz.getMatrixAt(k, m4); p3.setFromMatrixPosition(m4); if ((p3.x - x) ** 2 + (p3.z - z) ** 2 < F.abstand * F.abstand) { nah = true; break; } }
        if (nah) continue;
        const r = Math.min(F.groesse[1], F.groesse[0] + ueber * F.wachsen);
        flNetz.setMatrixAt(i++, m4.compose(p3.set(x, G.hoehe(x, z) + 0.03, z), q4.identity(), s3.set(r, 1, r * 0.7)));
      }
      flNetz.count = i; flNetz.visible = i > 0; flNetz.instanceMatrix.needsUpdate = true;
      mess.flaechen = i;
    }
    function tritt(x, y, z, tempo, pferd, untergrund) {
      if (!K.wirkung || !K.wirkung.boden) return;
      if (untergrund === 'schnee' || untergrund === 'eis' || untergrund === 'flachwasser' || untergrund === 'wasser' || untergrund === 'hindernis') return;
      K.wirkung.boden(x, z, nb);
      if (!nb.art) return;
      const w = K.wetter.zustand, regen = w.regenfall || 0, t = klemme(0.25 + tempo / 8, 0.3, 1.25);
      if (nb.pfuetze > 0.5) {
        const st = C.platschen * t * (0.6 + 0.4 * nb.pfuetze);
        ton.platschen(st, pferd ? 1 : 0, nb.tiefe);
        mess.platschen++; if (pferd) mess.pferd++;
        mess.letztes = { art: 'platschen', staerke: st, dumpf: pferd ? 1 : 0, tempo };
        const n = Math.min(spritzerMax, Math.round(C.spritzerJeTritt * t * (pferd ? 1.5 : 1)));
        if (n > 0 && K.spritzer) { K.spritzer.spritze(x, y + 0.01, z, n, Math.min(1, t)); mess.spritzer += n; }
        if (K.ringe && spritzerMax > 0) { K.ringe.ring(x, y + 0.015, z, 0.35 + 0.35 * t, 0.5 + 0.3 * t); mess.ringe++; }
        return;
      }
      if (HART.includes(untergrund) || HART.includes(nb.art)) {
        const n = Math.max(regen, nb.nass);
        if (regen > C.klatschenAbRegen) {
          const st = C.klatschen * t * (0.5 + 0.5 * n);
          ton.klatschen(st); mess.klatschen++; if (pferd) mess.pferd++;
          mess.letztes = { art: 'klatschen', staerke: st, dumpf: pferd ? 1 : 0, tempo };
        }
        return;
      }
      const nass = Math.max(nb.nass * 0.75, nb.matsch);
      if (nass > C.schmatzenAb) {
        const st = C.schmatzen * t * glatt(C.schmatzenAb, 1, nass);
        ton.schmatzen(st, nb.matsch, pferd ? 1 : 0);
        mess.schmatzen++; if (pferd) mess.pferd++;
        mess.letztes = { art: 'schmatzen', staerke: st, dumpf: pferd ? 1 : 0, tempo, matsch: nb.matsch };
      }
    }
    K.ereignisse.an('tritt', (d) => { if (!d.imHaus) tritt(d.x, d.y, d.z, K.f.tempo || 0, false, d.untergrund); });
    K.ereignisse.an('huf', (d) => tritt(d.x, d.y, d.z, (K.pferd.zustand && K.pferd.zustand.tempo) || 0, true, d.untergrund));
    return {
      bild(dt) {
        flUhr -= dt;
        if (flUhr <= 0) { flUhr = F.takt; if (flaechenAn || flNetz.count) legeFlaechen(); }
        if (flaechenAn) flMat.color.copy(K.himmel.uniformen.uHorizont.value).lerp(K.himmel.uniformen.uZenit.value, 0.4).multiplyScalar(0.85);
      },
      qualitaet(q, name) { spritzerMax = C.spritzer[name] ?? C.spritzer.mittel; flaechenAn = !!F.stufen[name]; flUhr = 0; },
      legeFlaechenJetzt: legeFlaechen,
      // (für Tests: Zähler und das zuletzt ausgelöste Geräusch)
      get zustand() { return { ...mess, spritzerMax }; },
    };
  },
};
