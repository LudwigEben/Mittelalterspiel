// Prozedurale Beinanimation: Schrittzyklus, Fußplatzierung auf dem Boden,
// Anheben der Füße über Hindernisse und Stufen, Zwei-Gelenk-IK für Knie.
import * as THREE from 'three';
import { CONFIG } from '../config.js';
import { klemme, mische, winkelDiff } from '../kern/rauschen.js';

const UNTEN = new THREE.Vector3(0, -1, 0);

export function erzeugeBeinanimation(figur, physik) {
  const S = CONFIG.beine, B = CONFIG.bewegung, M = figur.masse;
  const fuesse = figur.beine.map((teile) => ({
    seite: teile.seite, teile,
    pos: new THREE.Vector3(), start: new THREE.Vector3(), ziel: new THREE.Vector3(),
    schwingt: false, ruhe: false, t: 0, gier: 0, startGier: 0, hub: 0, frei: 0, neigung: 0,
  }));
  let phase = 0, warBewegt = false, warAmBoden = true, hueftY = 0, armSchwung = 0, bereit = false;
  let z = null, lx = 1, lz = 0, schrittlaenge = 0.8;
  const H = new THREE.Vector3(), K = new THREE.Vector3(), A = new THREE.Vector3();
  const n = new THREE.Vector3(), beuge = new THREE.Vector3(), r = new THREE.Vector3();

  const boden = (x, zz) => physik.bodenhoehe(x, zz, z.pos.y + B.stufenhoehe + 0.02, 0.02) + M.knoechel;
  const plateau = (u) => 1 - (2 * u - 1) ** 4;

  function ruheZiel(f, aus) {
    const x = z.pos.x + lx * f.seite * S.standbreite, zz = z.pos.z + lz * f.seite * S.standbreite;
    return aus.set(x, boden(x, zz), zz);
  }

  // Zusätzlicher Hub, damit der Fuß auf dem Weg zum Ziel nichts streift
  function berechneFreiraum(f) {
    let frei = 0;
    for (let i = 1; i <= 5; i++) {
      const u = i / 6;
      const b = boden(mische(f.start.x, f.ziel.x, u), mische(f.start.z, f.ziel.z, u));
      const linie = mische(f.start.y, f.ziel.y, u) + f.hub * Math.sin(Math.PI * u);
      if (b - linie > 0.005) frei = Math.max(frei, (b - linie + S.freiraum) / plateau(u));
    }
    f.frei = Math.max(f.frei, frei);
  }

  function laufZiel(f) {
    const rest = (1 - f.t) * S.schwungAnteil * 2 * schrittlaenge;
    const vor = rest + (1 - S.schwungAnteil) * schrittlaenge;
    let x = z.pos.x + z.rx * vor + lx * f.seite * S.standbreite;
    let zz = z.pos.z + z.rz * vor + lz * f.seite * S.standbreite;
    if (z.aufStufen) {
      // Auf Stufen: Fuß mittig auf die Trittfläche setzen, nicht auf die Kante
      let davor = null, danach = null, vorher = boden(x - z.rx * 0.36, zz - z.rz * 0.36);
      for (let s = -0.33; s <= 0.36; s += 0.03) {
        const hh = boden(x + z.rx * s, zz + z.rz * s);
        if (Math.abs(hh - vorher) > 0.06) {
          const kante = s - 0.015;
          if (kante <= 0) davor = kante; else if (danach === null) danach = kante;
        }
        vorher = hh;
      }
      let schub = 0;
      if (davor !== null && danach !== null) schub = (davor + danach) / 2;
      else if (danach !== null && danach < 0.13) schub = danach - 0.13;
      else if (davor !== null && davor > -0.13) schub = davor + 0.13;
      x += z.rx * schub; zz += z.rz * schub;
    }
    f.ziel.set(x, boden(x, zz), zz);
    berechneFreiraum(f);
  }

  function starte(f, ruhe) {
    f.schwingt = true; f.ruhe = ruhe; f.t = 0; f.frei = 0;
    f.start.copy(f.pos); f.startGier = f.gier;
    if (ruhe) { f.hub = 0.05; ruheZiel(f, f.ziel); berechneFreiraum(f); }
    else {
      const lauf = klemme((z.tempo - B.gehen) / (B.laufen - B.gehen), 0, 1);
      f.hub = mische(S.hubGehen, S.hubLaufen, lauf) * (z.schleicht ? 0.8 : 1);
      laufZiel(f);
    }
  }

  function setzeZurueck(zustand) {
    z = zustand;
    lx = Math.cos(z.gier); lz = -Math.sin(z.gier);
    for (const f of fuesse) { ruheZiel(f, f.pos); f.schwingt = false; f.gier = z.gier; f.neigung = 0; }
    hueftY = z.sichtY + M.huefte;
    phase = 0; warBewegt = false; warAmBoden = true; bereit = true;
  }

  function aktualisiere(dt, zustand) {
    z = zustand;
    if (!bereit) setzeZurueck(zustand);
    const sinG = Math.sin(z.gier), cosG = Math.cos(z.gier);
    lx = cosG; lz = -sinG;                 // links der Figur in Weltkoordinaten
    const bewegt = z.amBoden && z.tempo > 0.3;
    const lauf = klemme((z.tempo - B.gehen) / (B.laufen - B.gehen), 0, 1);
    let rate = 0;

    if (!z.amBoden) {
      // In der Luft: Beine leicht angezogen, ein Bein vor, eines zurück
      for (const f of fuesse) {
        f.schwingt = false;
        r.set(
          z.pos.x + lx * f.seite * M.hueftBreite + sinG * 0.14 * f.seite,
          z.sichtY + M.knoechel + 0.1,
          z.pos.z + lz * f.seite * M.hueftBreite + cosG * 0.14 * f.seite,
        );
        f.pos.lerp(r, 1 - Math.exp(-dt * 16));
        f.gier = z.gier; f.neigung = 0.35;
      }
    } else {
      if (!warAmBoden) {
        for (const f of fuesse) { f.pos.y = boden(f.pos.x, f.pos.z); f.neigung = 0; f.schwingt = false; }
      }
      if (bewegt) {
        schrittlaenge = S.schrittGrund + Math.min(z.tempo, S.schrittKnick) * S.schrittProTempo
          + Math.max(0, z.tempo - S.schrittKnick) * S.schrittProTempoLauf;
        // Auf Treppen bestimmt die Stufentiefe die Schrittlänge
        if (z.stufenTiefe > 0.2) schrittlaenge = klemme(z.stufenTiefe, 0.25, 0.7);
        rate = z.tempo / (2 * schrittlaenge);
        if (!warBewegt) {
          // Der weiter hinten stehende Fuß macht den ersten Schritt
          const d0 = (fuesse[0].pos.x - z.pos.x) * z.rx + (fuesse[0].pos.z - z.pos.z) * z.rz;
          const d1 = (fuesse[1].pos.x - z.pos.x) * z.rx + (fuesse[1].pos.z - z.pos.z) * z.rz;
          phase = d0 <= d1 ? 0.9999 : 0.4999;
        }
        const alt = phase;
        phase = (phase + rate * dt) % 1;
        if (alt > phase && !fuesse[0].schwingt) starte(fuesse[0], false);
        if (alt < 0.5 && phase >= 0.5 && !fuesse[1].schwingt) starte(fuesse[1], false);
        // Notfall: Standfuß ist zu weit zurückgeblieben
        for (let i = 0; i < 2; i++) {
          const f = fuesse[i], anderer = fuesse[1 - i];
          if (f.schwingt || anderer.schwingt) continue;
          if (Math.hypot(f.pos.x - z.pos.x, f.pos.z - z.pos.z) > M.bein * 0.85) starte(f, false);
        }
      } else {
        // Im Stand: Füße nachsetzen, wenn sie zu weit von der Ruhelage entfernt sind
        for (let i = 0; i < 2; i++) {
          const f = fuesse[i], anderer = fuesse[1 - i];
          if (f.schwingt || anderer.schwingt) continue;
          ruheZiel(f, r);
          const ab = Math.hypot(f.pos.x - r.x, f.pos.z - r.z);
          if (ab > S.ruheSchwelle || Math.abs(f.pos.y - r.y) > 0.03 || Math.abs(winkelDiff(f.gier, z.gier)) > 0.6) {
            starte(f, true);
            break;
          }
        }
      }

      for (const f of fuesse) {
        if (!f.schwingt) continue;
        if (f.ruhe) { f.t += dt / S.ruheSchrittDauer; ruheZiel(f, f.ziel); }
        else if (bewegt) { f.t += (rate * dt) / S.schwungAnteil; if (f.t < 0.85) laufZiel(f); }
        else { // mitten im Schritt stehen geblieben: als Ruheschritt zu Ende führen
          f.ruhe = true; f.start.copy(f.pos); f.startGier = f.gier; f.t = 0; f.hub = 0.03; f.frei = 0;
          ruheZiel(f, f.ziel); berechneFreiraum(f);
        }
        const t = Math.min(1, f.t), s = t * t * (3 - 2 * t);
        f.pos.x = mische(f.start.x, f.ziel.x, s);
        f.pos.z = mische(f.start.z, f.ziel.z, s);
        f.pos.y = mische(f.start.y, f.ziel.y, s) + f.hub * Math.sin(Math.PI * t) + f.frei * plateau(t);
        f.gier = f.startGier + winkelDiff(f.startGier, z.gier) * s;
        f.neigung = Math.sin(2 * Math.PI * t) * 0.45 * Math.min(1, (f.hub + f.frei) / 0.12);
        if (f.t >= 1) { f.schwingt = false; f.pos.copy(f.ziel); f.neigung = 0; }
      }
    }
    warBewegt = bewegt; warAmBoden = z.amBoden;

    // Becken: wippt beim Gehen, senkt sich, wenn ein Standfuß sonst nicht erreichbar wäre
    let ziel = z.sichtY + M.huefte - (z.schleicht ? 0.07 * M.groesse : 0);
    if (bewegt) ziel -= S.wippen * (0.5 + 0.5 * Math.cos(4 * Math.PI * phase)) * (1 + lauf);
    if (z.amBoden) {
      for (const f of fuesse) {
        if (f.schwingt) continue;
        const hx = z.pos.x + lx * f.seite * M.hueftBreite, hz = z.pos.z + lz * f.seite * M.hueftBreite;
        const d2 = (f.pos.x - hx) ** 2 + (f.pos.z - hz) ** 2;
        ziel = Math.min(ziel, f.pos.y + Math.sqrt(Math.max(0.02, (M.bein * 0.995) ** 2 - d2)));
      }
    }
    ziel = Math.max(ziel, z.sichtY + M.huefte - 0.4);
    hueftY += (ziel - hueftY) * (1 - Math.exp(-dt * 22));

    // Rumpf und Arme
    figur.wurzel.position.set(z.pos.x, z.sichtY, z.pos.z);
    figur.wurzel.rotation.y = z.gier;
    figur.rumpf.position.y = hueftY - z.sichtY;
    const neigZiel = (z.schleicht ? 0.28 : 0) + (bewegt ? 0.03 + lauf * 0.13 : 0);
    figur.rumpf.rotation.x += (neigZiel - figur.rumpf.rotation.x) * (1 - Math.exp(-dt * 8));
    const schwungZiel = bewegt ? 0.25 + lauf * 0.65 : z.amBoden ? 0 : 0.3;
    armSchwung += (schwungZiel - armSchwung) * (1 - Math.exp(-dt * 8));
    for (const a of figur.arme) {
      a.schulter.rotation.x = a.seite * Math.sin(2 * Math.PI * phase) * armSchwung;
      a.ellbogen.rotation.x = -(0.18 + lauf * 1.0 * Math.min(1, armSchwung * 2));
    }

    // Beine per IK ausrichten
    const a = M.oberschenkel, b = M.unterschenkel;
    for (const f of fuesse) {
      H.set(z.pos.x + lx * f.seite * M.hueftBreite, hueftY, z.pos.z + lz * f.seite * M.hueftBreite);
      n.subVectors(f.pos, H);
      let d = n.length();
      if (d < 1e-4) { n.set(0, -1, 0); d = 1e-4; } else n.multiplyScalar(1 / d);
      d = klemme(d, 0.12, (a + b) * 0.999);
      A.copy(H).addScaledVector(n, d);
      const cosH = klemme((a * a + d * d - b * b) / (2 * a * d), -1, 1);
      const sinH = Math.sqrt(1 - cosH * cosH);
      // Knie beugt nach vorn (in Blickrichtung des Fußes)
      beuge.set(Math.sin(f.gier), 0.15, Math.cos(f.gier));
      beuge.addScaledVector(n, -beuge.dot(n));
      if (beuge.lengthSq() < 1e-6) beuge.set(sinG, 0, cosG);
      beuge.normalize();
      K.copy(H).addScaledVector(n, a * cosH).addScaledVector(beuge, a * sinH);
      const t = f.teile;
      t.ober.position.copy(H);
      t.ober.quaternion.setFromUnitVectors(UNTEN, r.subVectors(K, H).normalize());
      t.unter.position.copy(K);
      t.unter.quaternion.setFromUnitVectors(UNTEN, r.subVectors(A, K).normalize());
      t.fuss.position.copy(A);
      t.fuss.rotation.set(f.neigung, f.gier, 0);
    }
  }

  return {
    aktualisiere, setzeZurueck, fuesse,
    get phase() { return phase; },
    get hueftY() { return hueftY; },
  };
}
