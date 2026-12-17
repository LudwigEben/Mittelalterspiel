// Gasthaus (Nebenzweig gasthaus, Etappe G1): ein Dorfgasthaus um 1200 am Rand des Weilers, als Erweiterung nach
// experiment/notizen/erweiterungen.md. Baut Haus, Innenraum und Leute (src/gasthaus/), hängt das Herdfeuer in die
// Feuer des Dorfs (Licht, Flackern, Wärme), lässt Rauch aus Herd und Giebeln steigen, zeigt bei Tag Licht durch die
// Scheiben aus Horn und bei Nacht Schein aus Fenstern, Ritzen und Giebel. G1: ohne Bewegung der Leute, Tür zu.
// Daten: src/daten/gasthaus.js; Stellschrauben: src/config/gasthaus.js (Abschnitt „gasthaus“).
import * as THREE from 'three';
import { CONFIG } from '../config.js';
import FRAGMENT from '../config/gasthaus.js';
import { GASTHAUS } from '../daten/gasthaus.js';
import { erzeugeDorfMaterial, DORFOPTIK } from '../dorf/flaechen.js';
import { baueGasthaus } from '../gasthaus/bau.js';
import { erzeugeLeute } from '../gasthaus/figuren.js';
import { INNENLICHT, mitInnenlicht } from '../gasthaus/licht.js';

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
    haus.gruppe.add(rauchInnen, rauchAussen);

    // --- Leute ---
    const leute = K.bewohner && K.bewohner.baueFigur ? erzeugeLeute(K, haus, D.leute) : null;
    if (leute) haus.gruppe.add(leute.gruppe);

    // --- Zustand je Grafikstufe ---
    let stufe = { fein: 1, leute: D.leute.length, rauch: 6, schein: 1, schatten: false }, uhr = 0, nah = false, imDorf = false, anpassung = 1, nacht = 0;
    const mat4 = new THREE.Matrix4(), q0 = new THREE.Quaternion(), sk = new THREE.Vector3(), ps = new THREE.Vector3();
    const kamPos = new THREE.Vector3();
    function wende(name) {
      stufe = { fein: C.feinheiten[name] ?? 1, leute: C.leute[name] ?? D.leute.length, rauch: C.rauch[name] ?? 6, schein: C.schein[name] ?? 1, schatten: !!(K.CONFIG.qualitaet.stufen[name] || {}).schatten };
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
      const ab = Math.hypot(kam.x - haus.mitte.x, kam.z - haus.mitte.z);
      const warNah = nah;
      nah = ab < C.aktivRadius;
      // Das Innere wird nur gezeichnet, wenn man es sehen kann: Kamera im Haus oder Tür offen und Kamera nahe davor
      // (die Scheiben aus Horn sind undurchsichtig). Draußen dämpft das Haus Herd- und Lampenlicht, sonst schienen
      // sie durch die Mauern auf den Boden vor dem Haus (die Punktlichter werfen keine Schatten).
      const drinKam = haus.drin(kam.x, kam.z) !== null && kam.y > haus.y0 - 0.5 && kam.y < haus.y0 + haus.masse.FIRST;
      const sicht = ab < C.innenSicht && (drinKam || (Math.abs(haus.tuer.wert) > 0.02 && ab < 20));
      for (const n of [haus.netze.innen, haus.netze.fein, haus.netze.glas, haus.netze.flammen, haus.netze.glut, haus.netze.scheiben]) if (n) n.visible = sicht && (n !== haus.netze.fein || !!stufe.fein);
      if (leute) leute.gruppe.visible = sicht;
      glanz.visible = herdGlanz.visible = sicht;
      herdFeuer.kraft = sicht ? C.herd.kraft : C.herd.kraftAussen;
      // Herdfeuer in die Feuer des Dorfs (nur in der Nähe: Licht, Flackern, Wärme)
      if (K.dorf && K.dorf.feuer) {
        const i = K.dorf.feuer.indexOf(herdFeuer);
        if (nah && i < 0) K.dorf.feuer.push(herdFeuer); else if (!nah && i >= 0) K.dorf.feuer.splice(i, 1);
      }
      if (!nah) {
        if (warNah) { lampe.intensity = 0; rauchInnen.visible = rauchAussen.visible = flammen.visible = false; }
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

    return {
      haus, leute, herdFeuer, lampe,
      qualitaet(q, name) { wende(name); },
      bild,
      get zustand() {
        const z = { nah, nacht: +nacht.toFixed(3), anpassung: +anpassung.toFixed(3), stufe: { ...stufe }, dreiecke: {}, leute: leute ? leute.anzahl : 0, imDorf };
        for (const [k, n] of Object.entries(haus.netze)) if (n) z.dreiecke[k] = (n.geometry.index ? n.geometry.index.count : n.geometry.attributes.position.count) / 3;
        return z;
      },
    };
  },
};
