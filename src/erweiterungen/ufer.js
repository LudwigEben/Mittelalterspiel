// Ufer (Etappe E4): Schilf, Rohrkolben und Binsen in Beständen am Teich und am Bach, Seerosenblätter auf dem
// Teich (später Frühling bis früher Herbst), Ringe springender Fische in der Dämmerung und einige Libellen an
// Sommertagen. Die Pflanzen stehen fest in der Welt (ein Zeichenaufruf, Alpha-Test, kein Hindernis); ihre Zahl
// folgt der Grafikstufe. Auf „einfach“ entfällt alles. Stellschrauben: CONFIG.ufer (src/config/gewaesser.js).
import * as THREE from 'three';
import { UFERFELDER, erzeugeUferTextur, uferKarten, erzeugeUferMaterial, erzeugeLibellenNetz } from '../welt/uferpflanzen.js';
import { erzeugeRauschen, zufallsgenerator } from '../kern/rauschen.js';

export default {
  id: 'ufer',
  reihenfolge: 26,
  erzeuge(K) {
    const C = K.CONFIG.ufer, G = K.gelaende, W = K.WELT;
    const stufe = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
    const saison = { value: new THREE.Vector4(0, 0, 1, 0) };
    const gruppe = new THREE.Group();
    gruppe.name = 'ufer';
    K.szene.add(gruppe);
    let bestand = null, reviere = [], netz = null, textur = null, texturKante = 0, libellen = null, tiere = [], fischUhr = 5, fische = 0;
    const rnd = zufallsgenerator(W.seed + 823);
    const zw = (a, b) => a + rnd() * (b - a);

    // --- Bestand: einmal für die Welt bestimmt, in zufälliger Reihenfolge (die Stufe nimmt die ersten n) ---------
    function bestimme() {
      const rauschen = erzeugeRauschen(W.seed + 811), r = zufallsgenerator(W.seed + 817), liste = [];
      const frei = (x, z) => G.wegAbstand(x, z) > C.wegFrei && !G.inEbene(x, z) && !G.flaechenart(x, z)
        && !W.baeche.some((b) => (b.furten || []).some((f) => Math.hypot(x - f.x, z - f.z) < f.radius + 1.5));
      const hinzu = (sorte, x, z, pegel, grund) => {
        const S = C[sorte], z1 = r(), z2 = r(), flach = sorte === 'seerosen';
        const hoehe = flach ? S.groesse[0] + z1 * (S.groesse[1] - S.groesse[0]) : S.hoehe[0] + z1 * (S.hoehe[1] - S.hoehe[0]);
        liste.push({ sorte, x, z, y: flach ? pegel + 0.025 : grund - 0.06, hoehe, breite: flach ? hoehe : hoehe * S.breite * (0.85 + 0.3 * z2), dreh: z2 * Math.PI * (flach ? 2 : 1), zufall: z2, rang: r(), pegel });
      };
      const zwischen = (t, B) => t >= B[0] && t <= B[1];
      // Teiche: Röhricht in Beständen am flachen Rand, Binsen am Saum, Seerosen über mäßig tiefem Wasser
      for (const t of W.teiche) {
        const R = t.radius + 5;
        for (let z = t.z - R; z < t.z + R; z += 0.7) for (let x = t.x - R; x < t.x + R; x += 0.7) {
          const px = x + r() * 0.7, pz = z + r() * 0.7, wahl = r();
          if (Math.hypot(px - t.x, pz - t.z) > R) continue;
          const g = G.gewaesser(px, pz, 4);
          if (!g || g.art !== 'teich') continue;
          const pegel = g.pegel, grund = G.grundhoehe(px, pz), tiefe = pegel - grund;
          if (tiefe < -0.4 || tiefe > 2 || !frei(px, pz)) continue;
          const fleck = rauschen.fbm(px / C.fleck + 5.1, pz / C.fleck - 2.3, 2), dicht = fleck > 0.5 - C.roehricht;
          if (dicht && zwischen(tiefe, C.schilf.tiefe)) hinzu(wahl < C.rohrkolben.anteil && zwischen(tiefe, C.rohrkolben.tiefe) && fleck < 0.32 ? 'rohrkolben' : 'schilf', px, pz, pegel, grund);
          else if (zwischen(tiefe, C.binsen.tiefe) && wahl < (dicht ? 0.5 : 0.22)) hinzu('binsen', px, pz, pegel, grund);
          else if (zwischen(tiefe, C.seerosen.tiefe) && wahl < 0.13 && rauschen.fbm(px / 9 - 7.7, pz / 9 + 1.9, 2) > 0.02) hinzu('seerosen', px, pz, pegel, grund);
        }
      }
      // Bäche: Binsen in Horsten an beiden Ufern, vereinzelt Schilf; Furten und Wege bleiben frei
      for (const b of W.baeche) {
        for (let i = 0; i < b.punkte.length - 1; i++) {
          const [ax, az] = b.punkte[i], [bx, bz] = b.punkte[i + 1], len = Math.hypot(bx - ax, bz - az), nx = (bz - az) / len, nz = -(bx - ax) / len;
          for (let s = 0; s < len; s += 0.8) for (const seite of [1, -1]) {
            const quer = seite * (b.breite / 2 - 0.9 + r() * 2.2), u = (s + r() * 0.8) / len, px = ax + (bx - ax) * u + nx * quer, pz = az + (bz - az) * u + nz * quer, wahl = r();
            if (Math.abs(px) > W.begehbar + 10 || Math.abs(pz) > W.begehbar + 10) continue;
            const fleck = rauschen.fbm(px / 9 + 11.3, pz / 9 + 4.9, 2);
            if (fleck < 0.5 - C.bachBinsen * 1.4) continue;
            const g = G.gewaesser(px, pz, 4);
            if (!g || g.art !== 'bach' || !frei(px, pz)) continue;
            const grund = G.grundhoehe(px, pz), tiefe = g.pegel - grund;
            if (fleck > 0.3 && wahl < 0.45 && zwischen(tiefe, [C.schilf.tiefe[0], 0.3])) hinzu('schilf', px, pz, g.pegel, grund);
            else if (zwischen(tiefe, C.binsen.tiefe)) hinzu('binsen', px, pz, g.pegel, grund);
          }
        }
      }
      liste.sort((a, b) => a.rang - b.rang);
      // Reviere der Libellen: über dem Wasser vor dem Bewuchs
      reviere = liste.filter((p, i) => i % 9 === 0 && p.sorte !== 'seerosen').slice(0, 160).map((p) => ({ x: p.x, z: p.z, pegel: p.pegel }));
      return liste;
    }

    const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), s3 = new THREE.Vector3(), p3 = new THREE.Vector3(), hoch = new THREE.Vector3(0, 1, 0), farbe = new THREE.Color(), eu = new THREE.Euler(0, 0, 0, 'YXZ');
    function raeume() {
      if (netz) { gruppe.remove(netz); netz.geometry.dispose(); netz.material.dispose(); netz.dispose(); netz = null; }
      if (libellen) { gruppe.remove(libellen); libellen.geometry.dispose(); libellen.material.dispose(); libellen.dispose(); libellen = null; }
      tiere = [];
    }
    function wende(qs, name) {
      raeume();
      const anzahl = C.anzahl[name] || 0, kante = C.textur[name] || 0;
      if (!anzahl || !kante) { if (textur) { textur.dispose(); textur = null; texturKante = 0; } return; }
      if (!bestand) bestand = bestimme();
      if (texturKante !== kante) { if (textur) textur.dispose(); textur = erzeugeUferTextur(kante); texturKante = kante; }
      const n = Math.min(anzahl, bestand.length), geo = uferKarten(3), angaben = new Float32Array(n * 4);
      netz = new THREE.InstancedMesh(geo, erzeugeUferMaterial(C, textur, saison, K.natur), n);
      for (let i = 0; i < n; i++) {
        const b = bestand[i], F = UFERFELDER[b.sorte], flach = b.sorte === 'seerosen', hell = 0.82 + 0.3 * b.zufall;
        netz.setMatrixAt(i, m4.compose(p3.set(b.x, b.y, b.z), q.setFromAxisAngle(hoch, b.dreh), s3.set(b.breite, flach ? b.breite : b.hoehe, b.breite)));
        netz.setColorAt(i, farbe.setRGB(hell, hell, hell));
        angaben.set([F.feld[0], F.feld[1], flach ? 1 : 0, F.art + Math.min(0.99, b.zufall)], i * 4);
      }
      geo.setAttribute('aUfer', new THREE.InstancedBufferAttribute(angaben, 4));
      netz.frustumCulled = false; netz.receiveShadow = qs.schatten > 0; netz.name = 'uferpflanzen';
      gruppe.add(netz);
      const nL = C.libellen[name] || 0;
      if (nL && reviere.length) {
        libellen = erzeugeLibellenNetz(nL, K.natur);
        gruppe.add(libellen);
        for (let i = 0; i < nL; i++) tiere.push({ revier: null, x: 0, y: 0, z: 0, zx: 0, zy: 0, zz: 0, rast: 0, gier: 0, tempo: 5, neig: 0 });
      }
      jahreszeit();
    }

    // Jahreszeit: dürr (Herbst bis Frühling), Seerosen (später Frühling bis früher Herbst, nie bei Eis)
    function jahreszeit() {
      const j = K.jahr.werte, f = j.fortschritt, zeit = j.jahreszeit, S = saison.value;
      S.y = zeit === 'winter' ? 1 : zeit === 'fruehling' ? 1 - stufe(0.15, 0.8, f) : zeit === 'herbst' ? stufe(0.25, 0.9, f) : 0;
      S.z = (zeit === 'fruehling' ? stufe(0.55, 1, f) : zeit === 'sommer' ? 1 : zeit === 'herbst' ? 1 - stufe(0.15, 0.6, f) : 0) * (G.eis > 0.03 ? 0 : 1);
      S.x = zeit === 'sommer' ? 1 : zeit === 'fruehling' ? stufe(0.6, 0.9, f) : zeit === 'herbst' ? 1 - stufe(0.1, 0.35, f) : 0;   // Flugzeit der Libellen
    }

    // --- Fische: Ringe auf dem Teich in der Dämmerung ---------------------------------------------------------
    function fischSprung() {
      const f = K.f.pos;
      for (const t of W.teiche) {
        if (Math.hypot(f.x - t.x, f.z - t.z) > t.radius + C.fische.naehe) continue;
        for (let versuch = 0; versuch < 6; versuch++) {
          const w = zw(0, Math.PI * 2), d = Math.sqrt(rnd()) * t.radius, x = t.x + Math.sin(w) * d, z = t.z + Math.cos(w) * d;
          if (G.wassertiefe(x, z) < 0.7) continue;
          K.ringe.ring(x, G.wasserpegel(x, z), z, C.fische.staerke, 0.55 + 0.5 * rnd());
          fische++;
          return true;
        }
      }
      return false;
    }

    // --- Libellen: stehen in der Luft, schießen ein Stück weiter, bleiben in ihrem Revier am Ufer ----------------
    function neuesZiel(t) {
      const L = C.libelle, w = zw(0, Math.PI * 2), d = Math.sqrt(rnd()) * L.revier, x = t.revier.x + Math.sin(w) * d, z = t.revier.z + Math.cos(w) * d;
      t.zx = x; t.zz = z; t.zy = Math.max(t.revier.pegel, G.grundhoehe(x, z)) + zw(L.hoehe[0], L.hoehe[1]); t.tempo = zw(L.tempo[0], L.tempo[1]);
    }
    function bewegeLibellen(dt, fliegen) {
      const L = C.libelle, k = K.kam.kamera.position;
      let n = 0;
      for (const t of tiere) {
        if (!t.revier || Math.hypot(t.revier.x - k.x, t.revier.z - k.z) > L.naehe) {
          // neues Revier in der Nähe der Kamera (außer Sicht gewechselt: Die Tiere sind auf diese Entfernung nicht zu sehen)
          const nah = reviere.filter((v) => Math.hypot(v.x - k.x, v.z - k.z) < L.naehe * 0.8 && !tiere.some((o) => o.revier === v));
          t.revier = nah.length ? nah[Math.floor(rnd() * nah.length)] : null;
          if (!t.revier) continue;
          neuesZiel(t); t.x = t.zx; t.y = t.zy; t.z = t.zz; neuesZiel(t);
        }
        if (!fliegen) continue;
        if (t.rast > 0) t.rast -= dt;
        else {
          const dx = t.zx - t.x, dy = t.zy - t.y, dz = t.zz - t.z, d = Math.hypot(dx, dy, dz), weg = t.tempo * dt;
          if (d <= weg) { t.x = t.zx; t.y = t.zy; t.z = t.zz; t.rast = zw(L.rast[0], L.rast[1]); neuesZiel(t); }
          else { t.x += dx / d * weg; t.y += dy / d * weg; t.z += dz / d * weg; t.gier = Math.atan2(dx, dz); t.neig = -Math.atan2(dy, Math.hypot(dx, dz)) * 0.6; }
        }
        libellen.setMatrixAt(n++, m4.compose(p3.set(t.x, t.y, t.z), q.setFromEuler(eu.set(t.neig, t.gier, 0)), s3.setScalar(L.groesse)));
      }
      libellen.count = n; libellen.visible = n > 0;
      if (n) libellen.instanceMatrix.needsUpdate = true;
    }

    return {
      qualitaet: wende,
      bild(dt, lage) {
        if (!netz) return;
        jahreszeit();
        if (lage && !lage.aktiv) return;
        const h = K.himmel.werte, wz = K.wetter.zustand, offen = G.eis < 0.03;
        // Fische springen in der Dämmerung (abends und morgens), nicht unter Eis
        if (offen && h.daemmerung > 0.3 && h.nacht < 0.9) {
          fischUhr -= dt;
          if (fischUhr <= 0) { fischSprung(); fischUhr = zw(C.fische.je[0], C.fische.je[1]); }
        }
        if (libellen) {
          const fliegen = saison.value.x > 0.5 && h.tag > 0.7 && (wz.regenfall || 0) < 0.05 && wz.windStaerke < 0.75 && offen;
          if (fliegen || libellen.count) bewegeLibellen(Math.min(0.1, dt), fliegen);
          if (!fliegen) { libellen.count = 0; libellen.visible = false; }
        }
      },
      fischSprung,
      get zustand() {
        const arten = {};
        if (netz) for (let i = 0; i < netz.count; i++) arten[bestand[i].sorte] = (arten[bestand[i].sorte] || 0) + 1;
        return { anzahl: netz ? netz.count : 0, bestand: bestand ? bestand.length : 0, arten, textur: texturKante, dreiecke: netz ? netz.count * 6 : 0, saison: saison.value.toArray(),
          libellen: libellen ? libellen.count : 0, libellenMax: tiere.length, reviere: reviere.length, fische,
          tiere: tiere.filter((t) => t.revier).map((t) => ({ x: t.x, y: t.y, z: t.z, ueber: t.y - Math.max(t.revier.pegel, G.grundhoehe(t.x, t.z)), abstand: Math.hypot(t.x - t.revier.x, t.z - t.revier.z) })) };
      },
      get bestand() { return bestand; },
    };
  },
};
