// Gasthaus (Nebenzweig gasthaus, Etappen G1 bis G3): ein Dorfgasthaus um 1200 am Rand des Weilers, als Erweiterung
// nach experiment/notizen/erweiterungen.md. Baut Haus, Innenraum und Leute (src/gasthaus/), hängt das Herdfeuer in die
// Feuer des Dorfs (Licht, Flackern, Wärme), lässt Rauch aus Herd und Giebeln steigen, zeigt bei Tag Licht durch die
// Scheiben aus Horn und bei Nacht Schein aus Fenstern, Ritzen und Giebel.
// Tür mit Zugring und Fallriegel (tuer.js), Bestellen, Bezahlen, Trinken und Essen am Schanktisch (schank.js), Abläufe
// von Wirt, Magd und Gästen (leute.js, ablaeufe.js) mit beweglichen Gefäßen (dinge.js), Funken über dem Herd,
// Geräusche (ton.js). Ereignisse „gasthaus“ (art: nahe, betreten, verlassen, obergeschoss, amSchank, bestellt,
// bezahlt, serviert, getrunken, gegessen, sitzt, tuer), dazu „handel“ beim Bezahlen.
// G3: Spielstand (Tür, bezahlte Bestellung), „drinnen“ über K.dorf.registriereInnen (Diff in EINBAU.md), die Figur
// geht nicht durch die Leute, Kodex-Einträge über die Ereignisse.
// Daten: src/daten/gasthaus*.js; Stellschrauben: src/config/gasthaus.js (Abschnitt „gasthaus“).
import * as THREE from 'three';
import { CONFIG } from '../config.js';
import FRAGMENT from '../config/gasthaus.js';
import { GASTHAUS } from '../daten/gasthaus.js';
import { WIRT_HANDEL, WAREN } from '../daten/gasthaus-waren.js';
import { SAETZE } from '../daten/gasthaus-saetze.js';
import { erzeugeDorfMaterial, DORFOPTIK } from '../dorf/flaechen.js';
import { baueGasthaus } from '../gasthaus/bau.js';
import { erzeugeLeute, leuteMaterial } from '../gasthaus/figuren.js';
import { INNENLICHT, mitInnenlicht } from '../gasthaus/licht.js';
import { erzeugeDinge } from '../gasthaus/dinge.js';
import { erzeugeBewegung } from '../gasthaus/leute.js';
import { erzeugeAblaeufe } from '../gasthaus/ablaeufe.js';
import { erzeugeTuer } from '../gasthaus/tuer.js';
import { erzeugeSchank } from '../gasthaus/schank.js';
import { erzeugeGasthausTon } from '../gasthaus/ton.js';
import { hyp } from '../gasthaus/mathe.js';

// (vor dem Einbau steht der Abschnitt nicht in src/config/: dann aus der eigenen Datei)
if (!CONFIG.gasthaus) CONFIG.gasthaus = FRAGMENT.gasthaus;

const glatt = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

// Weiche Lichtscheibe (für den Schein um Flammen)
function lichtscheibe() {
  const c = document.createElement('canvas'); c.width = c.height = 64;
  const k = c.getContext('2d'), g = k.createRadialGradient(32, 32, 0, 32, 32, 32);
  g.addColorStop(0, 'rgba(255,214,150,1)'); g.addColorStop(0.25, 'rgba(255,170,90,0.45)'); g.addColorStop(1, 'rgba(255,140,60,0)');
  k.fillStyle = g; k.fillRect(0, 0, 64, 64);
  return new THREE.CanvasTexture(c);
}

export default {
  id: 'gasthaus',
  reihenfolge: 120,
  erzeuge(K) {
    const C = K.CONFIG.gasthaus, D = GASTHAUS;
    // --- Materialien ---
    const matInnen = mitInnenlicht(erzeugeDorfMaterial('innen'), 'gasthaus-innen');
    const material = {
      aussen: (K.dorf && K.dorf.materialien && K.dorf.materialien.aussen) || erzeugeDorfMaterial('aussen'),
      innen: matInnen,
      scheibe: new THREE.MeshBasicMaterial({ color: 0xffdcae, vertexColors: true }),
      glas: mitInnenlicht(new THREE.MeshLambertMaterial({ color: 0x8fb07c, transparent: true, opacity: 0.55, side: THREE.DoubleSide, depthWrite: false }), 'gasthaus-glas'),
      schein: new THREE.MeshBasicMaterial({ vertexColors: true, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, side: THREE.DoubleSide, fog: false }),
      flamme: new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false }),
      glut: new THREE.MeshBasicMaterial({ color: 0xd8581c, toneMapped: false }),
    };
    const eigeneKarte = material.aussen !== (K.dorf && K.dorf.materialien && K.dorf.materialien.aussen) ? [material.aussen, matInnen] : [matInnen];

    // --- Bau ---
    const mitte = K.DORF ? K.DORF.mitte : { x: 0, z: 0 };
    const haus = baueGasthaus({ D, C, physik: K.physik, gelaende: K.gelaende, mitte, material });
    K.szene.add(haus.gruppe);

    // --- Herdfeuer: Flammen (ein Netz mit Einzelflammen), Licht und Wärme über die Feuer des Dorfs ---
    const FL = C.herd.flammen, kegel = new THREE.ConeGeometry(0.1, 0.5, 6, 1, true).translate(0, 0.25, 0);
    // (additiv: überlagerte Flammen werden heller, wie ein echtes Feuer; ohne Tonwertabstimmung, damit sie satt bleiben)
    const flammen = new THREE.InstancedMesh(kegel, new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, side: THREE.DoubleSide }), FL * 2);
    flammen.name = 'gasthaus-herdflammen'; flammen.frustumCulled = false;
    const farbeA = new THREE.Color(0xc04a10), farbeK = new THREE.Color(0xb08a30);
    for (let i = 0; i < FL * 2; i++) flammen.setColorAt(i, i < FL ? farbeA : farbeK);
    haus.gruppe.add(flammen);
    const leer = new THREE.Object3D();
    const herdFeuer = { id: 'gasthaus-herd', x: haus.herd.x, y: haus.herd.y, z: haus.herd.z, innen: true, deckeY: haus.y0 + haus.masse.EGH - 0.3,
      flamme: leer, aussen: leer, kern: new THREE.Object3D(), versatz: 3.3, flackern: 1, fremd: true, kraft: C.herd.kraft };
    // eigenes Licht der Talglichter und Kienspäne (nur in der Nähe an)
    const lampe = new THREE.PointLight(C.lampe.farbe, 0, C.lampe.reichweite, C.lampe.abfall);
    const lp = haus.punkt(-1.0, 2.05, -0.3);
    lampe.position.copy(lp);
    haus.gruppe.add(lampe);
    // Schein um die Flammen (Lichtpunkte)
    const scheibe = lichtscheibe();
    const punktGeo = new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(haus.lichter.flatMap((l) => [l.x, l.y, l.z]), 3));
    const glanz = new THREE.Points(punktGeo, new THREE.PointsMaterial({ map: scheibe, size: 0.28, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, color: 0xffb070 }));
    const herdGlanz = new THREE.Points(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute([haus.herd.x, haus.herd.y + 0.25, haus.herd.z], 3)), new THREE.PointsMaterial({ map: scheibe, size: 2.0, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, color: 0xff9a50 }));
    glanz.name = 'gasthaus-glanz'; herdGlanz.name = 'gasthaus-herdglanz';
    haus.gruppe.add(glanz, herdGlanz);

    // --- Rauch: innen vom Herd durch das Rauchloch bis unter den First, außen aus den Giebelöffnungen ---
    const RJ = Math.max(...Object.values(C.rauch));
    const rauchInnen = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.22, 1), new THREE.MeshBasicMaterial({ color: 0x6e6254, transparent: true, opacity: 0.2, depthWrite: false }), RJ);
    const rauchAussen = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.22, 1), new THREE.MeshLambertMaterial({ color: 0xb8b3aa, emissive: 0x2a2826, transparent: true, opacity: 0.26, depthWrite: false }), RJ * 2);
    rauchInnen.frustumCulled = rauchAussen.frustumCulled = false;
    rauchInnen.name = 'gasthaus-rauch-innen'; rauchAussen.name = 'gasthaus-rauch-aussen';
    // (Mega-Auftrag 8.4: verborgen, bis das erste Bild in der Nähe sie setzt; vorher standen sie ungesetzt am Weltursprung)
    rauchInnen.visible = rauchAussen.visible = flammen.visible = false;
    haus.gruppe.add(rauchInnen, rauchAussen);

    // --- Leute ---
    const leute = K.bewohner && K.bewohner.baueFigur ? erzeugeLeute(K, haus, D.leute) : null;
    if (leute) haus.gruppe.add(leute.gruppe);

    // --- G2: bewegliche Dinge, Abläufe der Leute, Tür, Schanktisch, Geräusche ---
    const melde = (art, d = {}) => { if (K.ereignisse) K.ereignisse.melde('gasthaus', { art, ...d }); };
    const dinge = erzeugeDinge({ haus, material: leuteMaterial(), glas: material.glas, fluessigkeit: () => mitInnenlicht(new THREE.MeshLambertMaterial({ color: 0x8a5a1c }), 'gasthaus-fluessig') });
    haus.gruppe.add(dinge.gruppe);
    const ton = erzeugeGasthausTon({ K, C: C.ton });
    let spielerDrin = false, spielerOben = false;
    const spieler = () => ({ pos: K.f.pos, drin: spielerDrin });
    // (Sprechblasen nur, wenn man die Leute sieht: Figur im Gastraum oder Blick durch die offene Tür)
    const hoerbar = () => (spielerDrin && !spielerOben) || (!spielerDrin && sicht);
    const bewegung = leute ? erzeugeBewegung({ K, haus, leute, dinge, C: C.gehen, hoerbar }) : null;
    const ablaeufe = bewegung ? erzeugeAblaeufe({ K, haus, D, B: bewegung, dinge, material: leuteMaterial(), ton, SAETZE, WAREN, melde, spieler }) : null;
    const tuer = K.interaktion ? erzeugeTuer({ K, haus, C: C.tuer, ton, melde }) : null;
    const schank = K.interaktion && ablaeufe ? erzeugeSchank({ K, haus, D, C: C.schank, dinge, ablaeufe, ton, WAREN, HANDEL: WIRT_HANDEL, SAETZE, melde }) : null;
    // Knarrende Dielen im Obergeschoss (Schritte der Figur)
    if (K.ereignisse) K.ereignisse.an('tritt', (d) => {
      if (!spielerDrin || d.y - haus.y0 < haus.masse.EGH - 0.4 || Math.random() > C.ton.knarren) return;
      ton.spiele('knarren', { x: d.x, y: d.y, z: d.z }, 0.3 + 0.35 * Math.random(), 0, 0.9 + 0.25 * Math.random());
    });
    // Freie Sitzplätze (Ablauf „sitz“ des Interaktionssystems); die Bank knarrt beim Hinsetzen
    if (K.interaktion) for (const q of D.sitze) {
      const s = haus.welt(q.x, q.z), a = haus.welt(q.x + Math.sin(q.gier) * 0.42, q.z + Math.cos(q.gier) * 0.42), m = haus.welt(q.mx, q.mz);
      K.interaktion.fuegeZielHinzu({ art: 'sitz', id: `gasthaus-sitz-${q.id}`, x: s.x, y: haus.y0, z: s.z, ax: a.x, az: a.z, gier: q.gier + haus.dreh, r: 1.25,
        sx: s.x, sy: haus.y0 + 0.47, sz: s.z, tisch: q.tisch === null ? null : haus.y0 + q.tisch, besetzt: false, mx: m.x, mz: m.z, halb: q.halb });
    }
    if (K.ereignisse) K.ereignisse.an('interaktion', (d) => {
      const id = d.ziel && String(d.ziel.id || '');
      if (d.art === 'sitz' && id.startsWith('gasthaus-sitz') && d.phase === 'start') { ton.spiele('knarren', { x: d.ziel.sx, y: d.ziel.sy, z: d.ziel.sz }, 0.28, 0.5, 1.15); melde('sitzt', { platz: id }); }
    });
    // „Drinnen“ für das Spiel: kein Regen, Schnee und Wind im Haus, gedämpfte Geräusche, Ortswechsel (Ereignis „ort“
    // mit haus: 'gasthaus'), Tiere bleiben draußen, kein Lagerfeuer im Haus. Das Haus meldet sich dafür bei
    // K.dorf.innen an (Einhängestelle registriereInnen, ein Diff in EINBAU.md). Fehlt sie, zählt der Gastraum für
    // das Spiel als draußen; das Gasthaus selbst funktioniert trotzdem.
    const INNEN = { id: 'gasthaus', name: 'Gasthaus', begehbar: true, gasthaus: true };
    const innenPruefung = (x, z) => {
      const l = haus.lokal(x, z), M = haus.masse;
      return Math.abs(l.x) < M.Bh - M.W + 0.04 && Math.abs(l.z) < M.Th - M.W + 0.04 ? INNEN : null;
    };
    const innenAngemeldet = !!(K.dorf && typeof K.dorf.registriereInnen === 'function');
    if (innenAngemeldet) K.dorf.registriereInnen(innenPruefung);
    // Ohne die Feuer des Dorfs (Vorschau): eigenes Licht für den Herd, gleiche Werte wie ein Dorffeuer
    const eigenesFeuer = !(K.dorf && K.dorf.feuer);
    const FD = K.CONFIG.dorf.feuer;
    const herdLicht = eigenesFeuer ? new THREE.PointLight(FD.farbe, 0, FD.reichweite, FD.abfall) : null;
    if (herdLicht) { herdLicht.position.set(haus.herd.x, haus.herd.y + 0.45, haus.herd.z); herdLicht.name = 'gasthaus-herdlicht'; haus.gruppe.add(herdLicht); }

    // --- Funken über dem Herd: wenige Lichtpunkte, die aufsteigen und verglühen; dazu knackt das Holz ---
    const FN = Math.max(1, ...Object.values(C.funken));
    const funkenPos = new Float32Array(FN * 3), funkenFarbe = new Float32Array(FN * 3);
    const funkenGeo = new THREE.BufferGeometry();
    funkenGeo.setAttribute('position', new THREE.BufferAttribute(funkenPos, 3));
    funkenGeo.setAttribute('color', new THREE.BufferAttribute(funkenFarbe, 3));
    const funkenPunkte = new THREE.Points(funkenGeo, new THREE.PointsMaterial({ size: 0.045, map: scheibe, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false }));
    funkenPunkte.name = 'gasthaus-funken'; funkenPunkte.frustumCulled = false; funkenPunkte.visible = false;   // (Mega-Auftrag 8.4: wie Rauch und Flammen)
    haus.gruppe.add(funkenPunkte);
    const funken = Array.from({ length: FN }, () => ({ t: -Math.random() * 3, leben: 1, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0 }));
    let knackUhr = 1;

    // --- Zustand je Grafikstufe ---
    let stufe = { fein: 1, leute: D.leute.length, rauch: 6, schein: 1, schatten: false, funken: 0 }, uhr = 0, nah = false, imDorf = false, anpassung = 1, nacht = 0, sicht = false;
    const mat4 = new THREE.Matrix4(), q0 = new THREE.Quaternion(), sk = new THREE.Vector3(), ps = new THREE.Vector3();
    const kamPos = new THREE.Vector3();
    function wende(name) {
      stufe = { fein: C.feinheiten[name] ?? 1, leute: C.leute[name] ?? D.leute.length, rauch: C.rauch[name] ?? 6, schein: C.schein[name] ?? 1, schatten: !!(K.CONFIG.qualitaet.stufen[name] || {}).schatten, funken: C.funken[name] ?? 0 };
      if (haus.netze.fein) haus.netze.fein.visible = !!stufe.fein;
      if (leute) leute.setzeAnzahl(stufe.leute);
      INNENLICHT.uGhSonne.value = stufe.schatten ? C.innenLicht.sonneMitSchatten : C.innenLicht.sonne;
      INNENLICHT.uGhHimmel.value = C.innenLicht.himmel;
      INNENLICHT.uGhOben.value = C.innenLicht.oben ?? 1;
      INNENLICHT.uGhObenY.value = haus.y0 + haus.masse.EGH - 0.05;
    }
    wende((K.stufe && K.stufe.name) || 'mittel');

    // Feldtextur der Dorfoberflächen auch auf den eigenen Materialien (die Erweiterung dorfoptik lädt sie)
    function karte() {
      const an = !!DORFOPTIK.uDorfKarte.value;
      for (const m of eigeneKarte) {
        if (!!m.defines.DORF_KARTE === an) continue;
        if (an) m.defines.DORF_KARTE = 1; else delete m.defines.DORF_KARTE;
        m.needsUpdate = true;
      }
    }

    function bild(dt) {
      uhr += dt;
      karte();
      const kam = K.kam ? K.kam.kamera.position : kamPos;
      const ab = hyp(kam.x - haus.mitte.x, kam.z - haus.mitte.z);
      const warNah = nah;
      nah = ab < C.aktivRadius;
      // Das Innere wird nur gezeichnet, wenn man es sehen kann: Kamera im Haus oder Tür offen und Kamera nahe davor
      // (die Scheiben aus Horn sind undurchsichtig). Draußen dämpft das Haus Herd- und Lampenlicht, sonst schienen
      // sie durch die Mauern auf den Boden vor dem Haus (die Punktlichter werfen keine Schatten).
      const drinKam = haus.drin(kam.x, kam.z) !== null && kam.y > haus.y0 - 0.5 && kam.y < haus.y0 + haus.masse.FIRST;
      sicht = ab < C.innenSicht && (drinKam || (Math.abs(haus.tuer.wert) > 0.02 && ab < 20));
      for (const n of [haus.netze.innen, haus.netze.fein, haus.netze.glas, haus.netze.flammen, haus.netze.glut, haus.netze.scheiben]) if (n) n.visible = sicht && (n !== haus.netze.fein || !!stufe.fein);
      if (leute) leute.gruppe.visible = sicht;
      dinge.gruppe.visible = sicht;
      glanz.visible = herdGlanz.visible = sicht;
      herdFeuer.kraft = sicht ? C.herd.kraft : C.herd.kraftAussen;
      // Herdfeuer in die Feuer des Dorfs (Licht, Flackern, Wärme; das Knistern spielt die Erweiterung „klang“), nur
      // wenn man ins Haus sieht: Draußen bei geschlossener Tür käme sonst Licht und Knistern durch die Mauern
      if (K.dorf && K.dorf.feuer) {
        const i = K.dorf.feuer.indexOf(herdFeuer), soll = nah && (sicht || spielerDrin);
        if (soll && i < 0) K.dorf.feuer.push(herdFeuer); else if (!soll && i >= 0) K.dorf.feuer.splice(i, 1);
      }
      // Geräusche: Hörer im Haus oder draußen, Tür offen oder zu
      const offen = Math.min(1, Math.abs(haus.tuer.wert) * 1.4);
      ton.aktualisiere(dt, { drin: drinKam || spielerDrin, offen, nah, leute: leute ? Math.min(1, leute.anzahl / 4) : 0, eigenesFeuer,
        mitte: haus.punkt(0, 1.6, -0.5), herd: { x: haus.herd.x, y: haus.herd.y + 0.3, z: haus.herd.z } });
      if (!nah) {
        if (warNah) { lampe.intensity = 0; rauchInnen.visible = rauchAussen.visible = flammen.visible = funkenPunkte.visible = false; if (herdLicht) herdLicht.intensity = 0; }
        if (haus.netze.schein) haus.netze.schein.visible = false;
        return;
      }
      rauchInnen.visible = sicht; rauchAussen.visible = true; flammen.visible = sicht;
      // Flackern: eigenes, falls das Dorf (noch) keines liefert
      const fl = herdFeuer.flackern || 1, t = uhr * 9 + 3.3;
      const fk = 1 + 0.12 * (0.55 * Math.sin(t) + 0.3 * Math.sin(t * 2.31 + 1.3) + 0.15 * Math.sin(t * 5.17 + 0.4));
      const f = K.dorf ? fl : fk;
      // Flammen des Herds: um die Mitte verteilt, flackern einzeln
      for (let i = 0; i < FL * 2; i++) {
        const kern = i >= FL, j = kern ? i - FL : i, a = j * 2.4 + 0.7, r = kern ? 0.06 + 0.02 * (j % 3) : 0.1 + 0.05 * (j % 3);
        const s = (kern ? 0.55 : 0.9 + 0.12 * (j % 2)) * (0.78 + 0.22 * Math.sin(uhr * (6 + j) + j * 1.7)) * f;
        ps.set(haus.herd.x + Math.cos(a) * r, haus.herd.y - 0.08, haus.herd.z + Math.sin(a) * r);
        sk.set(s * (kern ? 0.8 : 1), s * (1 + 0.3 * Math.sin(uhr * 11 + j * 2.3)), s * (kern ? 0.8 : 1));
        flammen.setMatrixAt(i, mat4.compose(ps, q0, sk));
      }
      flammen.instanceMatrix.needsUpdate = true;
      if (herdLicht) herdLicht.intensity = FD.staerke * f * (sicht ? C.herd.kraft : C.herd.kraftAussen);
      // Funken: steigen auf, treiben leicht und verglühen; ein Scheit knackt ab und zu
      funkenPunkte.visible = sicht && stufe.funken > 0;
      if (funkenPunkte.visible) {
        for (let i = 0; i < FN; i++) {
          const q = funken[i];
          q.t += dt;
          if (i >= stufe.funken) { funkenFarbe[i * 3] = funkenFarbe[i * 3 + 1] = funkenFarbe[i * 3 + 2] = 0; continue; }
          if (q.t >= q.leben) {
            q.t = -Math.random() * 1.2; q.leben = 0.7 + Math.random() * 1.1;
            q.x = haus.herd.x + (Math.random() - 0.5) * 0.35; q.y = haus.herd.y + 0.05; q.z = haus.herd.z + (Math.random() - 0.5) * 0.3;
            q.vx = (Math.random() - 0.5) * 0.35; q.vy = 0.9 + Math.random() * 1.1; q.vz = (Math.random() - 0.5) * 0.35;
          }
          const an = q.t > 0 ? 1 - q.t / q.leben : 0;
          if (q.t > 0) { q.x += q.vx * dt + Math.sin(uhr * 7 + i) * 0.004; q.y += q.vy * dt; q.z += q.vz * dt; q.vy *= 1 - dt * 0.6; }
          funkenPos[i * 3] = q.x; funkenPos[i * 3 + 1] = q.y; funkenPos[i * 3 + 2] = q.z;
          const h = an * an * (0.7 + 0.3 * Math.sin(uhr * 30 + i * 2));
          funkenFarbe[i * 3] = h; funkenFarbe[i * 3 + 1] = h * 0.55; funkenFarbe[i * 3 + 2] = h * 0.18;
        }
        funkenGeo.attributes.position.needsUpdate = true; funkenGeo.attributes.color.needsUpdate = true;
        knackUhr -= dt;
        if (knackUhr <= 0) { knackUhr = (0.4 + Math.random() * 1.6) / Math.max(0.1, C.knacken); ton.spiele('gh_knack', { x: haus.herd.x, y: haus.herd.y + 0.1, z: haus.herd.z }, 0.25 + 0.45 * Math.random()); }
      }
      material.glut.color.setRGB(0.85 + 0.15 * Math.sin(uhr * 3.1), 0.34 + 0.06 * Math.sin(uhr * 4.3 + 1), 0.11);
      lampe.intensity = sicht ? C.lampe.staerke * (1 + C.lampe.flackern * Math.sin(uhr * 13.7) * Math.sin(uhr * 7.1)) : 0;
      // Tageslicht durch die Scheiben aus Horn; Schein bei Nacht
      const sonne = K.tageslauf ? K.tageslauf.sonne.y : 0.5, tag = K.himmel ? K.himmel.werte.tag : 1;
      material.scheibe.color.setRGB(1, 0.8, 0.55).multiplyScalar(C.scheibe.nacht + (C.scheibe.tag - C.scheibe.nacht) * tag);
      nacht = stufe.schein ? glatt(C.nacht.ab, C.nacht.voll, sonne) : 0;
      if (haus.netze.schein) {
        haus.netze.schein.visible = nacht > 0.01;
        material.schein.color.setScalar(nacht * f);
      }
      // Rauch
      const wz = K.wetter ? K.wetter.zustand : { windRichtung: 0, windStaerke: 0.3 };
      const wx = Math.sin(wz.windRichtung) * wz.windStaerke, wzz = Math.cos(wz.windRichtung) * wz.windStaerke;
      const hoch = haus.masse.FIRST - 1.2;
      for (let i = 0; i < RJ; i++) {
        const an = i < stufe.rauch, tt = (uhr * 0.11 + i / stufe.rauch) % 1;
        const s = an ? (0.55 + 2.2 * tt) * Math.min(1, tt * 6) * Math.min(1, (1 - tt) * 3) : 0;
        ps.set(haus.herd.x + Math.sin(tt * 6 + i * 2.1) * 0.25 * tt, haus.herd.y + 0.5 + tt * hoch, haus.herd.z + Math.cos(tt * 5 + i * 1.7) * 0.25 * tt);
        rauchInnen.setMatrixAt(i, mat4.compose(ps, q0, sk.setScalar(Math.max(0.0001, s))));
        haus.giebel.forEach((g, gi) => {
          const t2 = (uhr * 0.15 + i / stufe.rauch + gi * 0.37) % 1, s2 = an ? (0.6 + 2.0 * t2) * Math.min(1, t2 * 8) * Math.min(1, (1 - t2) * 4) * 0.8 : 0;
          const zug = t2 * t2 * 7;
          ps.set(g.x + g.aus[0] * t2 * 0.8 + wx * zug + Math.sin(t2 * 7 + i) * 0.12, g.y + t2 * 3.8, g.z + g.aus[1] * t2 * 0.8 + wzz * zug + Math.cos(t2 * 6 + i) * 0.12);
          rauchAussen.setMatrixAt(gi * RJ + i, mat4.compose(ps, q0, sk.setScalar(Math.max(0.0001, s2))));
        });
      }
      rauchInnen.instanceMatrix.needsUpdate = rauchAussen.instanceMatrix.needsUpdate = true;
      // Augenanpassung: Ist die Kamera im Haus, wird das Bild langsam heller (nur bei Tag merklich)
      const soll = drinKam ? 1 + (C.anpassung.faktor - 1) * tag : 1;
      anpassung += (soll - anpassung) * Math.min(1, dt / C.anpassung.dauer);
      if (K.renderer && Math.abs(anpassung - 1) > 0.002) K.renderer.toneMappingExposure *= anpassung;
      imDorf = true;
    }

    // Schritt der Simulation (nach Bewegung und Interaktion der Figur): Tür, Leute, Dinge, Ein- und Austreten
    let spielerNahe = false;
    const stossRadius = ((K.CONFIG.bewohner && K.CONFIG.bewohner.radius) || 0.3) + ((K.CONFIG.figur && K.CONFIG.figur.radius) || 0.28) - 0.08;
    const reitet = () => !!(K.reiten && K.reiten.zustand && K.reiten.zustand.zustand === 'reitet');
    function schritt(dt) {
      const l = haus.lokal(K.f.pos.x, K.f.pos.z), M = haus.masse;
      const drin = Math.abs(l.x) < M.Bh - M.W + 0.02 && Math.abs(l.z) < M.Th - M.W + 0.06 && K.f.pos.y > haus.y0 - 0.5 && K.f.pos.y < haus.y0 + M.FIRST;
      if (drin !== spielerDrin) { spielerDrin = drin; melde(drin ? 'betreten' : 'verlassen', {}); if (drin && ablaeufe) ablaeufe.gruesse(); }
      const oben = drin && K.f.pos.y - haus.y0 > M.EGH - 0.4;
      if (oben !== spielerOben) { spielerOben = oben; if (oben) melde('obergeschoss', {}); }
      // In der Nähe des Hauses (Hauszeichen in Sicht): Ereignis „nahe“ beim Herankommen
      const naheJetzt = hyp(K.f.pos.x - haus.mitte.x, K.f.pos.z - haus.mitte.z) < C.naheWeite;
      if (naheJetzt !== spielerNahe) { spielerNahe = naheJetzt; if (naheJetzt) melde('nahe', {}); }
      if (tuer) tuer.aktualisiere(dt, K.f);
      if (bewegung) bewegung.aktualisiere(dt, nah || spielerDrin);
      // Die Figur geht nicht durch Wirt, Magd und Gäste (nicht während eines Ablaufs: Dort führt die Interaktion)
      if (bewegung && spielerDrin && !(K.interaktion && K.interaktion.aktiv) && !reitet()) bewegung.stosse(K.f.pos, K.f.pos.y, stossRadius, K.physik);
      if (schank) schank.nachPose(dt);
      dinge.aktualisiere();
    }

    // Spielstand: Tür offen oder zu; eine bezahlte, noch nicht verzehrte Bestellung (sie steht nach dem Laden auf dem
    // Schanktisch); die eigene Börse (nur ohne die Erweiterung „auftraege“). Wirt, Magd und Gäste werden wie die
    // Dorfbewohner nicht gespeichert.
    function lies() {
      return { v: 1, tuer: tuer && haus.tuer.wert > 0.5 ? 1 : 0, ...(schank ? schank.lies() : {}) };
    }
    function wendeStand(d) {
      const s = d && typeof d === 'object' ? d : {};
      if (tuer) tuer.setze(s.tuer === 1 ? 1 : 0);
      if (schank) schank.wende(s);
    }
    function neu() {
      if (tuer) tuer.setze(0);
      if (schank) schank.neu();
    }

    return {
      haus, daten: D, leute, herdFeuer, lampe, dinge, bewegung, ablaeufe, tuer, schank, ton, herdLicht, innen: INNEN, innenPruefung, innenAngemeldet,
      qualitaet(q, name) { wende(name); },
      schritt, bild, lies, wende: wendeStand, neu,
      get zustand() {
        const z = { nah, sicht, drin: spielerDrin, oben: spielerOben, nacht: +nacht.toFixed(3), anpassung: +anpassung.toFixed(3), stufe: { ...stufe }, dreiecke: {}, leute: leute ? leute.anzahl : 0, imDorf,
          tuer: tuer ? tuer.zustand : null, schank: schank ? schank.zustand : null, personen: bewegung ? bewegung.zustand : null, ton: ton.zustand };
        for (const [k, n] of Object.entries(haus.netze)) if (n) z.dreiecke[k] = (n.geometry.index ? n.geometry.index.count : n.geometry.attributes.position.count) / 3;
        return z;
      },
    };
  },
};
