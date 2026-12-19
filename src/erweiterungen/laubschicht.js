// Laubschicht (Mega-Auftrag N1): Was die Laubbäume verlieren, bleibt liegen. Unter jedem nahen Laubbaum tönt der Boden
// so breit wie die Krone und so dicht, wie der Baum sein Laub verloren hat (Boden-Shader, src/welt/boden.js); im Wald als
// Ganzes. Um die Figur liegen dazu einzelne Blätter (ein Netz mit Instanzen, Obergrenze je Grafikstufe). Im Winter deckt
// der Schnee die Schicht, im Frühling taut sie dunkel und nass heraus und vergeht bis zum Sommer. Beim Gehen raschelt es
// (beim Pferd dumpfer, bei Regen leiser). Modell: src/umwelt/laub.js, Stellschrauben: CONFIG.laub.
import * as THREE from 'three';
import { BAUMARTEN } from '../daten/baeume.js';
import { BODEN } from '../welt/boden.js';
import { boden as bodenMenge, schichtRadius, herbstFarbe, hashVon, fallAnteil, krone, blattFarbe, faerbung, naturWerte } from '../umwelt/laub.js';
import { kurztonVon } from '../ton/kurzton.js';
import { hyp } from '../kern/mathe.js';

const klemme = (v, a, b) => Math.max(a, Math.min(b, v));
const glatt = (a, b, x) => { const t = klemme((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
// Folge von Zufallswerten je Baum und Blatt (fest: dieselben Blätter liegen an derselben Stelle)
const wuerfel = (h, k, s) => { const x = Math.sin((h * 9137.3 + k * 12.9898 + s * 78.233) * 1.0) * 43758.5453; return x - Math.floor(x); };

// Blattform: Umriss mit Spitze und Stiel, Mittelrippe (Alpha in einer kleinen Leinwand)
function blattTextur() {
  const c = document.createElement('canvas'); c.width = 64; c.height = 32;
  const g = c.getContext('2d');
  g.fillStyle = '#fff';
  g.beginPath(); g.moveTo(3, 16); g.quadraticCurveTo(22, 1, 48, 6); g.quadraticCurveTo(62, 16, 48, 26); g.quadraticCurveTo(22, 31, 3, 16); g.fill();
  g.strokeStyle = 'rgba(150,150,150,1)'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(1, 16); g.lineTo(54, 16); g.stroke();
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

export default {
  id: 'laubschicht', reihenfolge: 40,
  erzeuge(K) {
    const L = K.CONFIG.laub, J = K.CONFIG.jahr.grenzen, G = K.gelaende;
    const geo = new THREE.PlaneGeometry(1, 0.5).rotateX(-Math.PI / 2);
    const mat = new THREE.MeshLambertMaterial({ map: blattTextur(), alphaTest: 0.5, side: THREE.DoubleSide });
    let netz = null, hoechst = L.blaetter.mittel, shaderBaeume = L.baeumeShader.mittel, uhr = 0, mitte = { x: 1e9, z: 1e9 }, stand = -1;
    const mess = { blaetter: 0, baeume: 0, verteilt: 0, rascheln: 0, raschelnPferd: 0, letztes: null };
    const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), p = new THREE.Vector3(), s3 = new THREE.Vector3(), farbe = new THREE.Color(), BRAUN = new THREE.Color(0x4a3220);
    function baueNetz(n) {
      if (netz) { K.szene.remove(netz); netz.dispose(); netz = null; }
      if (n <= 0) return;
      netz = new THREE.InstancedMesh(geo, mat, n);
      netz.count = 0; netz.frustumCulled = false; netz.receiveShadow = true; netz.castShadow = false; netz.name = 'laubschicht';
      K.szene.add(netz);
    }
    baueNetz(hoechst);
    const natur = () => ({ kahl: K.natur.uKahl.value, herbst: K.natur.uHerbst.value });
    // Laub am Boden insgesamt (für den Waldboden): wie ein Baum mit mittlerem Zufallswert
    function gesamt(n, j) {
      const f = j.anteil;
      if (f >= J.herbst && f < J.winter) return fallAnteil(n.kahl, 0.5);
      if (f >= J.winter || f < J.fruehling) return 1;
      return 1 - glatt(J.fruehling + L.vergehtAb, J.fruehling + L.vergehtBis, f);
    }
    // Dichte der Laubschicht an einer Stelle (0 … 1): Bäume in der Nähe, dazu der Waldboden
    function dichteBei(x, z) {
      const n = natur(), j = K.jahr.werte;
      let d = 0;
      for (const b of naheBaeume) {
        const r = schichtRadius(b), a = hyp(x - b.x, z - b.z) / r;
        if (a < 1) d = Math.max(d, bodenMenge(b, n, j) * (1 - glatt(0.5, 1, a)));
      }
      const wald = G.waldwert ? glatt(0.25, 0.75, G.waldwert(x, z)) : 0;
      return Math.max(d, wald * gesamt(n, j) * 0.8);
    }
    // nahe Laubbäume (für Boden-Shader, Blätter und Rascheln), neu gesucht, wenn die Figur weitergeht
    let naheBaeume = [];
    function sucheBaeume(px, pz) {
      const r2 = 160 * 160;
      naheBaeume = K.wald.baeume.filter((b) => { const A = BAUMARTEN[b.sorte]; return A && !A.nadel && (b.x - px) ** 2 + (b.z - pz) ** 2 < r2; });
      naheBaeume.sort((a, c) => ((a.x - px) ** 2 + (a.z - pz) ** 2) - ((c.x - px) ** 2 + (c.z - pz) ** 2));
    }
    // Boden-Shader: die nächsten Bäume mit Laub am Boden, Waldboden, Nässe beim Tauen
    function bodenUniforms() {
      const n = natur(), j = K.jahr.werte, U = BODEN.uLaubBaum.value;
      let i = 0;
      for (const b of naheBaeume) {
        if (i >= shaderBaeume || i >= U.length) break;
        const g = bodenMenge(b, n, j);
        if (g <= 0.001) continue;
        U[i++].set(b.x, b.z, schichtRadius(b), g);
      }
      mess.baeume = i; BODEN.uLaubZahl.value = i;
      for (; i < U.length; i++) U[i].w = 0;
      BODEN.uLaubBoden.value = gesamt(n, j);
      const f = j.anteil, fr = f >= J.fruehling && f < J.sommer;
      BODEN.uLaubNass.value = fr ? L.nassFruehling * (1 - glatt(J.fruehling + L.vergehtAb, J.fruehling + L.vergehtBis, f)) : 0;
    }
    // Einzelne Blätter um die Figur: je Baum so viele, wie seine Schicht dicht ist, an festen Stellen in seinem Kreis
    function verteile(px, pz) {
      if (!netz) return;
      const n = natur(), j = K.jahr.werte, schnee = K.wetter.zustand.schneedecke || 0;
      const sicht = 1 - glatt(L.schneeDeckt[0], L.schneeDeckt[1], schnee);
      const nass = BODEN.uLaubNass.value, alter = j.anteil >= J.herbst && j.anteil < J.winter ? glatt(J.herbst + L.fallenAb, J.winter, j.anteil) : 1;
      const wahl = [];
      for (const b of naheBaeume) {
        const r = schichtRadius(b);
        if ((b.x - px) ** 2 + (b.z - pz) ** 2 > (L.nahe + r) ** 2) continue;
        const g = bodenMenge(b, n, j) * sicht;
        if (g <= 0.005) continue;
        const zahl = Math.round(L.dichte * Math.PI * r * r * g);
        wahl.push([b, r, zahl]);
      }
      // (die nächsten Bäume zuerst ganz: Einzelne Blätter sieht man nur aus der Nähe, weiter weg trägt die Tönung des Bodens)
      let i = 0;
      for (const [b, r, zahl] of wahl) {
        if (i >= hoechst) break;
        const A = BAUMARTEN[b.sorte], h = hashVon(b);
        for (let k = 0; k < zahl && i < hoechst; k++) {
          const w = wuerfel(h, k, 1) * Math.PI * 2, rr = r * Math.sqrt(wuerfel(h, k, 2)), x = b.x + Math.cos(w) * rr, z = b.z + Math.sin(w) * rr;
          if ((x - px) ** 2 + (z - pz) ** 2 > L.nahe * L.nahe) continue;
          if (K.dorf && K.dorf.innen && K.dorf.innen(x, z)) continue;
          const pegel = G.wasserpegel ? G.wasserpegel(x, z) : -Infinity, y = G.hoehe(x, z);
          if (pegel !== -Infinity && y < pegel + 0.02) continue;
          const lang = L.blatt[0] + (L.blatt[1] - L.blatt[0]) * wuerfel(h, k, 3);
          e.set((wuerfel(h, k, 4) - 0.5) * 0.35, wuerfel(h, k, 5) * Math.PI * 2, (wuerfel(h, k, 6) - 0.5) * 0.35, 'YXZ');
          netz.setMatrixAt(i, m4.compose(p.set(x, y + 0.012 + 0.004 * wuerfel(h, k, 7), z), q.setFromEuler(e), s3.set(lang, 1, lang)));
          herbstFarbe(A, wuerfel(h, k, 8), farbe).lerp(BRAUN, L.braeunen * alter * (0.4 + 0.6 * wuerfel(h, k, 9))).multiplyScalar((0.85 + 0.3 * wuerfel(h, k, 10)) * (1 - 0.45 * nass));
          netz.setColorAt(i, farbe);
          i++;
        }
      }
      netz.count = i; netz.visible = i > 0;
      netz.instanceMatrix.needsUpdate = true; if (netz.instanceColor) netz.instanceColor.needsUpdate = true;
      mess.blaetter = i; mess.verteilt++;
      mitte.x = px; mitte.z = pz;
    }

    // Rascheln beim Gehen durch Laub (die Figur und das Pferd): Schleichen leise (0,36), Laufen 0,78, Sprint 1,2 der Grundlautstärke
    const ton = kurztonVon(K), R = L.rascheln;
    function raschle(x, z, tempo, pferd) {
      const schnee = K.wetter.zustand.schneedecke || 0;
      if (schnee > L.schneeDeckt[0]) return;
      const d = dichteBei(x, z);
      if (d < R.ab) return;
      const w = K.wetter.zustand, nass = Math.max(w.bodenNass || 0, w.regenfall || 0);
      const st = R.laut * klemme(0.25 + tempo / 8, 0.3, 1.25) * klemme(d, 0, 1) * (1 - (1 - R.regenDaempft) * nass), dumpf = Math.max(pferd ? R.pferd : 0, nass * 0.6);
      ton.rascheln(st, dumpf);
      mess.rascheln++; if (pferd) mess.raschelnPferd++;
      mess.letztes = { staerke: st, dumpf, tempo };
    }
    K.ereignisse.an('tritt', (d) => { if (!d.imHaus) raschle(d.x, d.z, K.f.tempo || 0, false); });
    K.ereignisse.an('huf', (d) => { raschle(d.x, d.z, (K.pferd.zustand && K.pferd.zustand.tempo) || 0, true); });

    return {
      bild(dt) {
        uhr -= dt;
        const f = K.f.pos;
        const weg = hyp(f.x - mitte.x, f.z - mitte.z);
        if (uhr <= 0 || weg > L.neuOrdnenAb) {
          uhr = 1.5;
          sucheBaeume(f.x, f.z);
          bodenUniforms();
          // (die Blätter neu legen, wenn die Figur weitergegangen ist oder sich die Menge sichtbar geändert hat)
          const st = Math.round((K.natur.uKahl.value + (K.wetter.zustand.schneedecke || 0) + K.jahr.werte.anteil * 4) * 40);
          if (weg > L.neuOrdnenAb || st !== stand) { stand = st; verteile(f.x, f.z); }
        }
      },
      qualitaet(q, name) {
        shaderBaeume = L.baeumeShader[name] ?? L.baeumeShader.mittel; uhr = 0;
        const n = L.blaetter[name] ?? L.blaetter.mittel;
        if (n !== hoechst || (!netz && n > 0)) { hoechst = n; baueNetz(n); stand = -1; uhr = 0; }
      },
      dichteBei,
      // (für Tests: das Laubmodell und die Verteilung sofort)
      modell: { krone, boden: bodenMenge, blattFarbe, faerbung, schichtRadius, fallAnteil, naturWerte, hashVon },
      verteileJetzt() { const f = K.f.pos; sucheBaeume(f.x, f.z); bodenUniforms(); verteile(f.x, f.z); },
      blaetterLage() { if (!netz) return []; const aus = [], m = new THREE.Matrix4(), v = new THREE.Vector3(); for (let i = 0; i < netz.count; i++) { netz.getMatrixAt(i, m); v.setFromMatrixPosition(m); aus.push([v.x, v.z]); } return aus; },
      get naheBaeume() { return naheBaeume; },
      get zustand() { return { ...mess, hoechst, sichtbar: netz ? netz.count : 0, laubBoden: BODEN.uLaubBoden.value, nass: BODEN.uLaubNass.value, schicht: BODEN.uLaubBaum.value.filter((v) => v.w > 0).map((v) => v.toArray()) }; },
    };
  },
};
