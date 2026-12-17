// Vögel am Himmel (Experiment, Etappe E6): Krähen, ein kreisender Bussard, Schwalben im Sommerhalbjahr über dem
// Dorf, Starenschwärme im Herbst. Alle Vögel sind Instanzen eines Netzes (ein Zeichenaufruf); der Flügelschlag
// entsteht im Shader. Sie fliegen auf einfachen Bahnen ohne Hindernisprüfung, nur am Tag.
import * as THREE from 'three';
import { VOEGEL } from '../daten/tiere.js';
import { baueVogel, erzeugeHerde } from './gestalt.js';
import { hyp } from '../kern/mathe.js';

export function erzeugeVoegel(K, wurzel, { rnd, zw }) {
  const C = K.CONFIG.tiere, H = C.himmel, f = K.f, M = K.DORF.mitte;
  const hoechst = (art) => Math.max(...Object.values(C.anzahl[art]));
  const liste = [];
  for (const art of Object.keys(VOEGEL)) {
    for (let nr = 0; nr < hoechst(art); nr++) {
      liste.push({ art, V: VOEGEL[art], nr, an: false, sichtbar: false, pos: new THREE.Vector3(), alt: new THREE.Vector3(), gier: 0, steigung: 0, rolle: 0, phase: rnd() * 6, ausschlag: 0,
        a: rnd() * Math.PI * 2, r: 1, h: 30, tempo: 9, mitte: { x: 0, z: 0 }, drall: rnd() < 0.5 ? -1 : 1, p1: rnd() * 6, p2: rnd() * 6, versatz: new THREE.Vector3(), farbe: new THREE.Color(VOEGEL[art].farbe) });
    }
  }
  const geo = baueVogel(), herde = erzeugeHerde(geo, liste.length, { beidseitig: true });
  geo.dispose();
  herde.netz.name = 'tiere-voegel';
  herde.netz.frustumCulled = false;       // (die Vögel sind über den ganzen Himmel verstreut)
  wurzel.add(herde.netz);
  let stufe = 'mittel';
  const schwarm = { aktiv: false, uhr: zw(8, 30), x: 0, z: 0, h: 60, boden: 0, rx: 0, rz: 1, weg: 0, laenge: 500 };
  const zaehler = { schwaerme: 0 };

  // Kreisbahn neu um die Figur legen (die Vögel begleiten die Figur nicht, sie kreisen über einem Ort)
  function verankere(v) {
    const w = rnd() * Math.PI * 2, d = v.art === 'greif' ? zw(20, 90) : zw(0, 70);
    v.mitte.x = f.pos.x + Math.sin(w) * d; v.mitte.z = f.pos.z + Math.cos(w) * d;
    if (v.art === 'greif') { v.r = zw(H.greifRadius[0], H.greifRadius[1]); v.h = zw(H.greifHoehe[0], H.greifHoehe[1]); v.tempo = H.greifTempo; }
    else { v.r = zw(H.kraehenRadius[0], H.kraehenRadius[1]); v.h = zw(H.kraehenHoehe[0], H.kraehenHoehe[1]); v.tempo = zw(H.kraehenTempo[0], H.kraehenTempo[1]); }
    v.neu = true;
  }
  function starteSchwarm() {
    const w = rnd() * Math.PI * 2, quer = zw(-60, 60);
    schwarm.rx = Math.sin(w); schwarm.rz = Math.cos(w); schwarm.laenge = 520; schwarm.weg = 0; schwarm.h = zw(H.schwarmHoehe[0], H.schwarmHoehe[1]);
    schwarm.x = f.pos.x - schwarm.rx * 260 + schwarm.rz * quer; schwarm.z = f.pos.z - schwarm.rz * 260 - schwarm.rx * quer;
    schwarm.boden = K.gelaende.hoehe(f.pos.x, f.pos.z); schwarm.aktiv = true; zaehler.schwaerme++;
    for (const v of liste) if (v.art === 'schwarm') { v.versatz.set((rnd() - 0.5) * H.schwarmBreite * 2, (rnd() - 0.5) * H.schwarmBreite * 0.5, (rnd() - 0.5) * H.schwarmBreite * 2.6); v.neu = true; }
  }

  function setzeStufe(name) {
    stufe = name;
    const zahl = {};
    for (const v of liste) { const n = (zahl[v.art] = (zahl[v.art] || 0) + 1); const an = n <= (C.anzahl[v.art][name] ?? 0); if (an && !v.an && (v.art === 'kraehe' || v.art === 'greif')) verankere(v); v.an = an; }
  }

  function schritt(dt, L) {
    const jz = K.jahr.werte.jahreszeit, bodenY = K.gelaende.hoehe(f.pos.x, f.pos.z), regen = L.regen > 0.5;
    const amDorf = hyp(f.pos.x - M.x, f.pos.z - M.z) < H.dorfWeite;
    // Starenschwarm im Herbst: zieht alle paar Minuten in gerader Linie über das Land
    const schwarmzeit = VOEGEL.schwarm.jahreszeiten.includes(jz) && L.tag && !regen;
    if (schwarm.aktiv) { schwarm.weg += H.schwarmTempo * dt; if (schwarm.weg > schwarm.laenge || !L.tag) { schwarm.aktiv = false; schwarm.uhr = zw(H.schwarmAlleSek[0], H.schwarmAlleSek[1]); } }
    else if (schwarmzeit) { schwarm.uhr -= dt; if (schwarm.uhr <= 0) starteSchwarm(); }
    for (const v of liste) {
      if (!v.an) { v.sichtbar = false; continue; }
      const V = v.V;
      v.alt.copy(v.pos);
      if (v.art === 'kraehe' || v.art === 'greif') {
        v.sichtbar = L.tag && !(regen && v.art === 'greif');
        if (!v.sichtbar) continue;
        if (hyp(v.mitte.x - f.pos.x, v.mitte.z - f.pos.z) > 230) verankere(v);
        v.a += (v.drall * v.tempo * dt) / v.r;
        // Krähen fliegen unruhige Schleifen, der Bussard zieht gleichmäßige Kreise
        const lose = v.art === 'kraehe' ? 0.3 : 0.05;
        v.pos.set(v.mitte.x + Math.cos(v.a) * v.r * (1 + lose * Math.sin(v.a * 2.3 + v.p1)), bodenY + v.h + Math.sin(v.a * 1.7 + v.p2) * (v.art === 'kraehe' ? 4 : 2), v.mitte.z + Math.sin(v.a) * v.r * (1 + lose * Math.cos(v.a * 1.9 + v.p2)));
        v.ausschlag = v.art === 'greif' ? (Math.sin(v.a * 3.1 + v.p1) > 0.93 ? 0.35 : 0) : V.ausschlag;
      } else if (v.art === 'schwalbe') {
        v.sichtbar = L.tag && !regen && amDorf && V.jahreszeiten.includes(jz);
        if (!v.sichtbar) continue;
        v.a += dt * (0.5 + 0.12 * Math.sin(v.p1 + v.nr));
        const R = H.schwalbenRadius, a = v.a + v.nr * 1.9, hy = (H.schwalbenHoehe[0] + H.schwalbenHoehe[1]) / 2, hh = (H.schwalbenHoehe[1] - H.schwalbenHoehe[0]) / 2;
        v.pos.set(M.x + Math.cos(a * 0.9 + v.p1) * R * (0.45 + 0.5 * Math.sin(a * 0.37 + v.p2)), K.gelaende.hoehe(M.x, M.z) + hy + hh * Math.sin(a * 1.3 + v.p2), M.z + Math.sin(a * 1.1 + v.p2) * R * (0.5 + 0.45 * Math.cos(a * 0.29 + v.p1)));
        v.ausschlag = Math.sin(a * 2.1) > 0.2 ? V.ausschlag : 0.05;      // Flattern und Gleiten im Wechsel
      } else {
        v.sichtbar = schwarm.aktiv && L.tag;
        if (!v.sichtbar) continue;
        const w = L.zeit * 0.6 + v.nr, q = v.versatz;
        v.pos.set(schwarm.x + schwarm.rx * (schwarm.weg + q.z) + schwarm.rz * (q.x + Math.sin(w) * 1.5), schwarm.boden + schwarm.h + q.y + Math.sin(w * 1.3) * 1.2 + Math.sin(schwarm.weg * 0.02) * 6, schwarm.z + schwarm.rz * (schwarm.weg + q.z) - schwarm.rx * (q.x + Math.sin(w) * 1.5));
        v.ausschlag = V.ausschlag;
      }
      if (v.neu) { v.neu = false; v.alt.copy(v.pos); continue; }
      const dx = v.pos.x - v.alt.x, dy = v.pos.y - v.alt.y, dz = v.pos.z - v.alt.z, s = hyp(dx, dz);
      if (s > 1e-6) {
        const g = Math.atan2(dx, dz); let dg = g - v.gier; while (dg > Math.PI) dg -= Math.PI * 2; while (dg < -Math.PI) dg += Math.PI * 2;
        v.rolle += (Math.max(-0.7, Math.min(0.7, -dg / dt * 0.5)) - v.rolle) * Math.min(1, dt * 3);
        v.gier = g; v.steigung = -Math.atan2(dy, s);
      }
      v.phase += V.schlag * Math.PI * 2 * dt;
    }
  }

  const m4 = new THREE.Matrix4(), qu = new THREE.Quaternion(), eu = new THREE.Euler(0, 0, 0, 'YXZ'), s3 = new THREE.Vector3();
  const gezeigt = { gesamt: 0 };
  function bild() {
    let n = 0;
    const kam = K.kam.kamera.position;
    for (const v of liste) {
      if (!v.sichtbar) continue;
      // (kleine Vögel sind auf große Entfernung nicht mehr zu erkennen)
      if (v.pos.distanceTo(kam) > (v.V.spanne < 0.5 ? 260 : 420)) continue;
      eu.set(v.steigung, v.gier, v.rolle);
      s3.setScalar(v.V.spanne);
      herde.netz.setMatrixAt(n, m4.compose(v.pos, qu.setFromEuler(eu), s3));
      herde.netz.setColorAt(n, v.farbe);
      herde.gang.setXYZW(n, v.phase, v.ausschlag, v.V.vStellung || 0.04, 0);
      n++;
    }
    herde.netz.count = n; herde.netz.visible = n > 0;
    if (n) { herde.netz.instanceMatrix.needsUpdate = true; herde.gang.needsUpdate = true; if (herde.netz.instanceColor) herde.netz.instanceColor.needsUpdate = true; }
    gezeigt.gesamt = n;
  }
  function neu() { schwarm.aktiv = false; schwarm.uhr = zw(8, 30); for (const v of liste) if (v.art === 'kraehe' || v.art === 'greif') verankere(v); }

  return { liste, herde, schwarm, zaehler, gezeigt, schritt, bild, setzeStufe, neu, starteSchwarm };
}
