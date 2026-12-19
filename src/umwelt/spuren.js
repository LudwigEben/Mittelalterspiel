// Spuren: Fuß- und Hufabdrücke von Figur und Pferd. Auf Schnee, Matsch, feuchtem Boden, Sand und am Ufer
// entsteht je Schritt ein Abdruck (Schuhform links und rechts bzw. Hufform), dessen Deutlichkeit von
// Untergrund und Gewicht abhängt. Die Zahl ist begrenzt (Ringpuffer). Neuschnee deckt die Spuren zu,
// Regen verwischt sie, Tauwetter weicht sie auf. Auf hartem Untergrund gibt es keinen Abdruck (dort
// ist stattdessen der Tritt zu hören). Dargestellt werden alle Abdrücke mit zwei Zeichenaufrufen.
// Experiment (Etappe E6): Fährten der Tiere als eigene Arten „paarhufer“ (zwei Schalen) und „pfote“ (Ballen mit
// vier Zehen) in einem eigenen Ringpuffer, damit sie die Spuren von Figur und Pferd nicht verdrängen. Sie altern
// wie alle Spuren, stehen aber nicht im Spielstand (der Zustand der Tiere wird nicht gespeichert).
// Etappe M3: Fußspuren der Dorfbewohner und Kinder (Art „leute“, Schuhform, mit Größe) ebenso in einem eigenen
// Ringpuffer, nicht im Spielstand.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { CONFIG } from '../config.js';

// Abdunklung des Bodens je Untergrund (Farbe, mit der der Boden im Abdruck multipliziert wird)
const TON = { schnee: [0.62, 0.68, 0.8], matsch: [0.55, 0.47, 0.4], sand: [0.72, 0.66, 0.55], ufer: [0.6, 0.55, 0.48], feucht: [0.62, 0.58, 0.5] };

export function erzeugeSpuren(szene = null, gelaende = null) {
  const S = CONFIG.spuren, N = S.max;
  const puffer = new Array(N).fill(null);
  let naechster = 0, anzahl = 0, gesamt = 0, geaendert = true, uhr = 0;
  // Fährten der Tiere: eigener Ringpuffer
  const NT = (CONFIG.tiere && CONFIG.tiere.spurenMax) || 300, tierPuffer = new Array(NT).fill(null), TIERARTEN = ['paarhufer', 'pfote'];
  let tierNaechster = 0, tierGesamt = 0;
  // Spuren der Leute (Etappe M3)
  const NL = S.leuteMax || 240, leutePuffer = new Array(NL).fill(null);
  let leuteNaechster = 0, leuteGesamt = 0;
  const wetter = { bodenNass: 0 };
  // (Mega-Auftrag N4.4) Oberfläche, die über dem Gelände liegt (gewölbte Ackerstreifen): (x, z) → Höhe oder null
  let boden = null;

  // Hinterlässt dieser Untergrund einen Abdruck? Liefert die Eindrücktiefe (m) oder 0.
  // Feuchter Boden (Gras, Waldboden, Weg) nimmt erst ab einer gewissen Nässe Abdrücke an.
  // nass (Mega-Auftrag N2): Nässe an der Stelle (src/umwelt/naesse.js); ohne Angabe die Bodennässe des Wetters
  function tiefe(untergrund, nass = wetter.bodenNass) {
    // (N2: Matsch nimmt mit der Nässe tiefere Abdrücke an, bis zum Faktor CONFIG.naesse.spurMatsch)
    if (untergrund === 'matsch') return S.tiefe.matsch * (1 + (CONFIG.naesse.spurMatsch - 1) * Math.max(0, Math.min(1, (nass - 0.4) / 0.6)));
    if (S.tiefe[untergrund]) return S.tiefe[untergrund];
    if (istHart(untergrund) && untergrund !== 'weg') return 0;
    if ((untergrund === 'gras' || untergrund === 'waldboden' || untergrund === 'weg') && nass >= S.feuchtAb) {
      return S.tiefeFeucht * (nass - S.feuchtAb) / (1 - S.feuchtAb) * (untergrund === 'weg' ? 0.6 : 1);
    }
    return 0;
  }
  const istHart = (untergrund) => S.hart.includes(untergrund);

  // art: 'huf' | 'fuss'; seite: +1 links, −1 rechts; gewicht: kg Ausrüstung (drückt tiefer ein)
  // groesse: Maßstab des Abdrucks (nur Tiere); tier: Kennung des Tiers (um einer Fährte folgen zu können)
  function melde({ art, x, y, z, gier = 0, seite = 1, untergrund, gewicht = 0, zeit = 0, groesse = 1, tier = null, nass }) {
    let t = tiefe(untergrund, nass);
    if (t <= 0) return null;
    if (boden) { const yb = boden(x, z); if (Number.isFinite(yb)) y = Math.max(y, yb); }
    t *= (1 + gewicht * S.gewichtProKg) * (art === 'huf' ? S.pferdFaktor : 1);
    const eintrag = { art, x, y, z, gier, seite, untergrund, tiefe: t, gewicht, zeit, staerke: Math.min(1, t / S.tiefeVoll), nx: 0, nz: 0, groesse, tier };
    if (gelaende) { const g = { x: 0, z: 0 }; gelaende.gefaelle(x, z, g); eintrag.nx = -g.x; eintrag.nz = -g.z; }
    if (TIERARTEN.includes(art)) {
      tierPuffer[tierNaechster] = eintrag; tierNaechster = (tierNaechster + 1) % NT; tierGesamt++; geaendert = true;
      return eintrag;
    }
    if (art === 'leute') {
      leutePuffer[leuteNaechster] = eintrag; leuteNaechster = (leuteNaechster + 1) % NL; leuteGesamt++; geaendert = true;
      return eintrag;
    }
    puffer[naechster] = eintrag;
    naechster = (naechster + 1) % N;
    anzahl = Math.min(N, anzahl + 1); gesamt++; geaendert = true;
    return eintrag;
  }
  // Abdrücke in der Reihenfolge ihres Entstehens (älteste zuerst)
  function liste() {
    const aus = [];
    for (let i = 0; i < anzahl; i++) { const e = puffer[(naechster - anzahl + i + N) % N]; if (e) aus.push(e); }
    return aus;
  }
  function leere() { puffer.fill(null); naechster = 0; anzahl = 0; tierPuffer.fill(null); tierNaechster = 0; leutePuffer.fill(null); leuteNaechster = 0; geaendert = true; }
  // Fährten der Tiere, älteste zuerst
  function listeTiere() {
    const aus = [];
    for (let i = 0; i < NT; i++) { const e = tierPuffer[(tierNaechster + i) % NT]; if (e) aus.push(e); }
    return aus;
  }

  // --- Darstellung ---
  let fuss = null, huf = null, schale = null, pfote = null, leute = null;
  if (szene) {
    // Schuhsohle (Wendeschuh, leicht spitz) und Huf (offener Bogen), flach auf dem Boden
    const sohle = new THREE.Shape();
    sohle.moveTo(-0.04, -0.12); sohle.quadraticCurveTo(-0.055, -0.02, -0.05, 0.05); sohle.quadraticCurveTo(-0.04, 0.13, 0.005, 0.155);
    sohle.quadraticCurveTo(0.05, 0.12, 0.05, 0.04); sohle.quadraticCurveTo(0.04, -0.04, 0.04, -0.12); sohle.quadraticCurveTo(0, -0.145, -0.04, -0.12);
    const sohlenGeo = new THREE.ShapeGeometry(sohle, 5).rotateX(Math.PI / 2).rotateY(Math.PI);   // Spitze nach +Z, Fläche nach oben
    const hufGeo = new THREE.RingGeometry(0.03, 0.07, 14, 1, Math.PI * 0.65, Math.PI * 1.7).rotateX(-Math.PI / 2);
    const mat = () => new THREE.MeshBasicMaterial({
      color: 0xffffff, blending: THREE.CustomBlending, blendSrc: THREE.ZeroFactor, blendDst: THREE.SrcColorFactor, blendEquation: THREE.AddEquation,
      depthWrite: false, fog: false, toneMapped: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3,
    });
    fuss = new THREE.InstancedMesh(sohlenGeo, mat(), N); huf = new THREE.InstancedMesh(hufGeo, mat(), N);
    // Paarhufer: zwei längliche Schalen nebeneinander; Pfote: Ballen mit vier Zehen (Spitze jeweils nach +Z)
    const oval = (rx, rz, x, z0) => new THREE.CircleGeometry(1, 8).rotateX(-Math.PI / 2).scale(rx, 1, rz).translate(x, 0, z0);
    const schalenGeo = mergeGeometries([oval(0.017, 0.042, 0.021, 0), oval(0.017, 0.042, -0.021, 0)]);
    const pfotenGeo = mergeGeometries([oval(0.022, 0.019, 0, -0.016), oval(0.0095, 0.013, -0.026, 0.012), oval(0.0095, 0.014, -0.0095, 0.027), oval(0.0095, 0.014, 0.0095, 0.027), oval(0.0095, 0.013, 0.026, 0.012)]);
    schale = new THREE.InstancedMesh(schalenGeo, mat(), NT); pfote = new THREE.InstancedMesh(pfotenGeo, mat(), NT);
    leute = new THREE.InstancedMesh(sohlenGeo, mat(), NL);
    for (const m of [fuss, huf, schale, pfote, leute]) { m.count = 0; m.frustumCulled = false; m.renderOrder = 3; m.name = 'spuren'; szene.add(m); }
  }
  const mm = new THREE.Matrix4(), q = new THREE.Quaternion(), qy = new THREE.Quaternion(), p = new THREE.Vector3(), s1 = new THREE.Vector3(1, 1, 1);
  const hoch = new THREE.Vector3(0, 1, 0), nrm = new THREE.Vector3(), farbe = new THREE.Color();
  function zeichne() {
    if (!fuss) return;
    let nf = 0, nh = 0;
    for (let i = 0; i < N; i++) {
      const e = puffer[i];
      if (!e || e.staerke <= 0.02) continue;
      // auf dem Boden, mit dem Gelände geneigt, in Laufrichtung gedreht (linker und rechter Fuß gespiegelt)
      nrm.set(e.nx, 1, e.nz).normalize();
      q.setFromUnitVectors(hoch, nrm).multiply(qy.setFromAxisAngle(hoch, e.gier));
      p.set(e.x, e.y + 0.015, e.z);
      s1.set(e.art === 'fuss' ? e.seite : 1, 1, 1);
      mm.compose(p, q, s1);
      const t = TON[e.untergrund] || TON.feucht, k = e.staerke * S.dunkel / 0.5;
      farbe.setRGB(1 - (1 - t[0]) * k, 1 - (1 - t[1]) * k, 1 - (1 - t[2]) * k);
      if (e.art === 'huf') { huf.setMatrixAt(nh, mm); huf.setColorAt(nh, farbe); nh++; } else { fuss.setMatrixAt(nf, mm); fuss.setColorAt(nf, farbe); nf++; }
    }
    fuss.count = nf; huf.count = nh;
    let ns = 0, np = 0;
    for (let i = 0; i < NT; i++) {
      const e = tierPuffer[i];
      if (!e || e.staerke <= 0.02) continue;
      nrm.set(e.nx, 1, e.nz).normalize();
      q.setFromUnitVectors(hoch, nrm).multiply(qy.setFromAxisAngle(hoch, e.gier));
      p.set(e.x, e.y + 0.015, e.z);
      s1.set(e.groesse, 1, e.groesse);
      mm.compose(p, q, s1);
      const t = TON[e.untergrund] || TON.feucht, k = e.staerke * S.dunkel / 0.5;
      farbe.setRGB(1 - (1 - t[0]) * k, 1 - (1 - t[1]) * k, 1 - (1 - t[2]) * k);
      if (e.art === 'pfote') { pfote.setMatrixAt(np, mm); pfote.setColorAt(np, farbe); np++; } else { schale.setMatrixAt(ns, mm); schale.setColorAt(ns, farbe); ns++; }
    }
    schale.count = ns; pfote.count = np;
    let nl = 0;
    for (let i = 0; i < NL; i++) {
      const e = leutePuffer[i];
      if (!e || e.staerke <= 0.02) continue;
      nrm.set(e.nx, 1, e.nz).normalize();
      q.setFromUnitVectors(hoch, nrm).multiply(qy.setFromAxisAngle(hoch, e.gier));
      p.set(e.x, e.y + 0.015, e.z);
      s1.set(e.seite * e.groesse, 1, e.groesse);
      mm.compose(p, q, s1);
      const t = TON[e.untergrund] || TON.feucht, k = e.staerke * S.dunkel / 0.5;
      farbe.setRGB(1 - (1 - t[0]) * k, 1 - (1 - t[1]) * k, 1 - (1 - t[2]) * k);
      leute.setMatrixAt(nl, mm); leute.setColorAt(nl, farbe); nl++;
    }
    leute.count = nl;
    for (const m of [fuss, huf, schale, pfote, leute]) { m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; }
  }

  // Altern der Spuren: Neuschnee deckt zu, Regen verwischt, Tauwetter weicht auf.
  // w: Zustand des Wetters (bodenNass, regenfall, schneefall, tauwetter)
  function aktualisiere(dt, w) {
    if (w) wetter.bodenNass = w.bodenNass;
    uhr += dt;
    if (uhr >= 0.5) {
      const V = S.verblassen, d = uhr; uhr = 0;
      const rate = V.zeit + (w ? w.regenfall * V.regen + w.schneefall * V.neuschnee : 0), tau = w && w.tauwetter ? V.tauen : 0;
      if (anzahl) {
        for (let i = 0; i < N; i++) {
          const e = puffer[i];
          if (!e) continue;
          const r = rate + (e.untergrund === 'schnee' ? tau : 0);
          if (r <= V.zeit && e.staerke > 0.5) { e.staerke -= r * d; continue; }
          e.staerke -= r * d; geaendert = true;
          if (e.staerke <= 0) { puffer[i] = null; }
        }
      }
      for (const [pf, n] of [[tierPuffer, NT], [leutePuffer, NL]]) {
        for (let i = 0; i < n; i++) {
          const e = pf[i];
          if (!e) continue;
          e.staerke -= (rate + (e.untergrund === 'schnee' ? tau : 0)) * d;
          if (e.staerke <= 0) pf[i] = null;
          if (rate > V.zeit || e.staerke <= 0.5) geaendert = true;
        }
      }
    }
    if (geaendert) { geaendert = false; zeichne(); }
  }

  // Spielstand: die jüngsten Abdrücke (gerundet)
  function lies(max = 120) {
    return liste().slice(-max).map((e) => [e.art === 'huf' ? 1 : 0, Math.round(e.x * 100) / 100, Math.round(e.y * 100) / 100, Math.round(e.z * 100) / 100, Math.round(e.gier * 100) / 100, e.seite, e.untergrund, Math.round(e.staerke * 100) / 100]);
  }
  function wende(daten) {
    leere();
    if (!Array.isArray(daten)) return;
    for (const d of daten) {
      if (!Array.isArray(d) || d.length < 8 || !Number.isFinite(d[1] + d[2] + d[3])) continue;
      const e = { art: d[0] ? 'huf' : 'fuss', x: d[1], y: d[2], z: d[3], gier: Number(d[4]) || 0, seite: d[5] < 0 ? -1 : 1, untergrund: String(d[6]), tiefe: 0, gewicht: 0, zeit: 0, staerke: Math.max(0, Math.min(1, Number(d[7]) || 0)), nx: 0, nz: 0 };
      if (gelaende) { const g = { x: 0, z: 0 }; gelaende.gefaelle(e.x, e.z, g); e.nx = -g.x; e.nz = -g.z; }
      puffer[naechster] = e; naechster = (naechster + 1) % N; anzahl = Math.min(N, anzahl + 1);
    }
    geaendert = true;
  }

  return {
    melde, liste, listeTiere, leere, tiefe, istHart, aktualisiere, lies, wende, fuss, huf, schale, pfote, leute,
    setzeBoden(fn) { boden = typeof fn === 'function' ? fn : null; },
    get gesamtTiere() { return tierGesamt; }, get gesamtLeute() { return leuteGesamt; },
    get sichtbarLeute() { return leute ? leute.count : 0; },
    get anzahl() { return anzahl; }, get gesamt() { return gesamt; },
    get sichtbar() { return (fuss ? fuss.count : 0) + (huf ? huf.count : 0); },
    get sichtbarTiere() { return (schale ? schale.count : 0) + (pfote ? pfote.count : 0); },
  };
}
