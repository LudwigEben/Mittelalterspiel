// Prozedurale Körperanimation: Schrittzyklus je Gangart, Fußplatzierung auf dem Boden,
// Anheben der Füße über Hindernisse und Stufen, Drehen im Stand mit kleinen Schritten,
// Ducken beim Schleichen, Schwimmhaltung, Zwei-Gelenk-IK für die Knie.
import * as THREE from 'three';
import { CONFIG } from '../config.js';
import { klemme, mische, glattstufe, winkelDiff } from '../kern/rauschen.js';

const UNTEN = new THREE.Vector3(0, -1, 0);
const GANGWERTE = ['schritt', 'stand', 'hub', 'arm', 'neigung', 'wippen'];

export function erzeugeBeinanimation(figur, physik, gelaende) {
  const S = CONFIG.beine, B = CONFIG.bewegung, Wa = CONFIG.wasser, M = figur.masse, GR = M.groesse;
  const fuesse = figur.beine.map((teile, index) => ({
    seite: teile.seite, teile, index,   // index 0 hebt bei Phase 0 ab, index 1 bei Phase 0,5
    pos: new THREE.Vector3(), start: new THREE.Vector3(), ziel: new THREE.Vector3(),
    schwingt: false, ruhe: false, t: 0,
    dauer: S.ruheSchrittDauer,      // s, Dauer eines Schritts im Stand
    rest: 0,                        // Anteil des Schrittzyklus bis zum Aufsetzen (Gehschritt)
    frueh: false,                   // vor der Zeit abgehoben (Standfuß war zu weit zurückgeblieben)
    gier: 0, startGier: 0, zielGier: 0,
    hub: 0, frei: 0, neigung: 0,
    hang: 0, startHang: 0, zielHang: 0, // Neigung des Fußes mit dem Gelände
  }));
  // Stützwerte der Gangarten nach Tempo
  const STUETZEN = [
    [0, S.gang.stand], [B.schleichen, S.gang.schleichen], [B.gehen, S.gang.gehen],
    [B.laufen, S.gang.laufen], [B.sprint, S.gang.sprint],
  ];
  const G = { schritt: 0.2, stand: 0.6, hub: 0.03, arm: 0, neigung: 0, wippen: 0 };
  let phase = 0, warBewegt = false, warAmBoden = true, warImWasser = false;
  let hueftY = 0, armSchwung = 0, bereit = false, stillSeit = 0, schwimmPhase = 0;
  let z = null, lx = 1, lz = 0, schrittlaenge = 0.6;
  const H = new THREE.Vector3(), K = new THREE.Vector3(), A = new THREE.Vector3();
  const n = new THREE.Vector3(), beuge = new THREE.Vector3(), r = new THREE.Vector3();

  const boden = (x, zz) => physik.bodenhoehe(x, zz, z.pos.y + B.stufenhoehe + 0.02, 0.02) + M.knoechel;
  const plateau = (u) => 1 - (2 * u - 1) ** 4;
  const weich = (t) => t * t * (3 - 2 * t);
  let hubFrueh = 1;   // Exponent: unter 1 liegt der höchste Punkt des Fußes früh im Schwung (Anfersen beim Laufen)
  const hubProfil = (t) => Math.sin(Math.PI * t ** hubFrueh);
  // Weg des Fußes im Schwung: teils gleichmäßig, teils weich. So bleibt der Fuß im Lauf
  // nicht weit hinter dem Körper zurück und greift nicht weit voraus (keine Ausfallschritte).
  let schwungWeich = 1;
  const schwungweg = (f, t) => (f.ruhe ? weich(t) : mische(t, weich(t), schwungWeich));

  // Gangwerte (Schrittlänge, Standanteil, Hub …) für das Tempo mischen, an die Körpergröße angepasst
  // Die Werte folgen dem Tempo mit kurzer Verzögerung, damit Schritte beim Beschleunigen
  // und Abbremsen nicht abrupt enden.
  function gangwerte(tempo, dt) {
    let i = 1;
    while (i < STUETZEN.length - 1 && tempo > STUETZEN[i][0]) i++;
    const [v0, a] = STUETZEN[i - 1], [v1, b] = STUETZEN[i];
    const t = klemme((tempo - v0) / (v1 - v0), 0, 1);
    const nach = dt > 0 ? 1 - Math.exp(-dt * S.gangRate) : 1;
    for (const k of GANGWERTE) {
      const ziel = mische(a[k], b[k], t) * (k === 'schritt' || k === 'hub' || k === 'wippen' ? GR : 1);
      G[k] += (ziel - G[k]) * nach;
    }
  }

  // Standort eines Fußes. Liegt der Boden dort unerreichbar tief (Kante eines Podests,
  // Blocks oder Balkens) oder steht dort eine Mauer oder ein Stamm, rückt der Fuß zur
  // Körpermitte, statt in die Tiefe oder in das Hindernis zu greifen.
  function setzeFuss(aus, x, zz, maxTief = B.abstiegshoehe) {
    let y = boden(x, zz);
    const tiefste = z.pos.y + M.knoechel - maxTief - 0.02;
    // Wie weit kommt der Fuß von der Körpermitte aus, ohne in eine Mauer oder einen Stamm zu geraten?
    let weit = 1;
    if (physik.koerperNahe(x, zz) || physik.koerperNahe(z.pos.x, z.pos.z)) {
      for (let i = 1; i <= 5; i++) {
        if (physik.blockiert(mische(z.pos.x, x, i / 5), mische(z.pos.z, zz, i / 5), z.pos.y)) { weit = (i - 1) / 5; break; }
      }
    }
    if (y < tiefste || weit < 1) {
      // Suche von dort zur Körpermitte und etwas darüber hinaus nach tragendem Boden
      let gefunden = false;
      for (let u = Math.min(weit, 0.8); u >= -0.61 && !gefunden; u -= 0.2) {
        const qx = mische(z.pos.x, x, u), qz = mische(z.pos.z, zz, u), qy = boden(qx, qz);
        if (qy >= tiefste && !physik.blockiert(qx, qz, z.pos.y)) { x = qx; zz = qz; y = qy; gefunden = true; }
      }
      if (!gefunden) { x = z.pos.x; zz = z.pos.z; y = z.pos.y + M.knoechel; }
    }
    return aus.set(x, y, zz);
  }

  // Neigung des Fußes mit dem Gelände (nicht auf Stufen und Hindernissen)
  function hangBei(x, zz, gier) {
    const hg = gelaende.hoehe(x, zz);
    if (Math.abs(boden(x, zz) - M.knoechel - hg) > 0.01) return 0;
    const vx = Math.sin(gier), vz = Math.cos(gier);
    const vorn = gelaende.hoehe(x + vx * M.zehe, zz + vz * M.zehe);
    const hinten = gelaende.hoehe(x - vx * M.ferse, zz - vz * M.ferse);
    return -Math.atan2(vorn - hinten, M.zehe + M.ferse);
  }

  // Im Stand bleiben beide Füße möglichst auf der Höhe, auf der die Figur steht
  function ruheZiel(f, aus, gier) {
    const c = Math.cos(gier), s = -Math.sin(gier);
    return setzeFuss(aus, z.pos.x + c * f.seite * S.standbreite, z.pos.z + s * f.seite * S.standbreite, S.ruheTiefMax);
  }

  // Zusätzlicher Hub, damit der Fuß (mit Spitze und Ferse) auf dem Weg zum Ziel nichts streift
  function berechneFreiraum(f) {
    const vx = Math.sin(f.zielGier), vz = Math.cos(f.zielGier);
    let frei = 0;
    for (let i = 1; i <= 11; i++) {
      const t = i / 12, s = schwungweg(f, t);
      const x = mische(f.start.x, f.ziel.x, s), zz = mische(f.start.z, f.ziel.z, s);
      const b = Math.max(boden(x, zz), boden(x + vx * M.zehe, zz + vz * M.zehe), boden(x - vx * M.ferse, zz - vz * M.ferse));
      const linie = mische(f.start.y, f.ziel.y, s) + f.hub * (f.ruhe ? Math.sin(Math.PI * t) : hubProfil(t));
      if (b - linie > 0.005) frei = Math.max(frei, (b - linie + S.freiraum) / plateau(t));
    }
    f.frei = Math.max(f.frei, frei);
  }

  function laufZiel(f) {
    // Strecke, die der Körper bis zum Aufsetzen noch zurücklegt, plus halbe Standstrecke
    const rest = f.rest * 2 * schrittlaenge;
    const vor = rest + G.stand * schrittlaenge;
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
      if (davor !== null && danach !== null) schub = (davor + danach) / 2 - M.fussMitte;
      else if (danach !== null && danach < M.zehe + 0.03) schub = danach - M.zehe - 0.03;
      else if (davor !== null && davor > -M.ferse - 0.03) schub = davor + M.ferse + 0.03;
      x += z.rx * schub; zz += z.rz * schub;
    }
    f.zielGier = z.gier;
    setzeFuss(f.ziel, x, zz);
    meideKanten(f.ziel, f.zielGier);
    f.zielHang = hangBei(f.ziel.x, f.ziel.z, f.zielGier);
    berechneFreiraum(f);
  }

  // Der Fuß soll nicht mit der Spitze oder der Ferse in einer höheren Stufe oder einem Balken stecken:
  // den Standort so weit zurück- oder vorschieben, bis der ganze Fuß frei aufliegt.
  function meideKanten(p3, gier) {
    if (!physik.quaderNahe(p3.x, p3.z)) return;
    const vx = Math.sin(gier), vz = Math.cos(gier), hoch = p3.y + 0.05;
    for (const [weite, richtung] of [[M.zehe, -1], [-M.ferse, 1]]) {
      if (boden(p3.x + vx * weite, p3.z + vz * weite) <= hoch) continue;
      for (let s = 0.03; s <= 0.27; s += 0.03) {
        const qx = p3.x + vx * richtung * (s + 0.02), qz = p3.z + vz * richtung * (s + 0.02);
        if (boden(qx + vx * weite, qz + vz * weite) <= hoch && Math.abs(boden(qx, qz) - p3.y) < 0.03) { p3.x = qx; p3.z = qz; return; }
      }
    }
  }

  // Anteil des Schrittzyklus, bis der Fuß wieder aufsetzt (0, wenn seine Schwungzeit vorbei ist).
  // Der Fuß ist nach dem Abheben für den Anteil 1 − Standanteil in der Luft.
  function restBisAufsetzen(f) {
    const seit = (((phase - f.index * 0.5) % 1) + 1) % 1;
    if (f.frueh) {
      if (seit < 1 - G.stand) f.frueh = false;        // die reguläre Schwungzeit hat begonnen
      else return 1 - seit + 1 - G.stand;
    }
    return Math.max(0, 1 - G.stand - seit);
  }

  // Gehschritt beginnen
  function starteSchritt(f, frueh = false) {
    f.schwingt = true; f.ruhe = false; f.t = 0; f.frei = 0; f.frueh = frueh;
    f.start.copy(f.pos); f.startGier = f.gier; f.startHang = f.hang;
    f.rest = restBisAufsetzen(f);
    f.hub = G.hub;
    laufZiel(f);
  }

  // Schritt im Stand: Nachsetzen oder Drehen um höchstens einen Drehschritt
  function starteRuheschritt(f, zielGier, dauer) {
    f.schwingt = true; f.ruhe = true; f.t = 0; f.frei = 0; f.dauer = dauer;
    f.start.copy(f.pos); f.startGier = f.gier; f.startHang = f.hang;
    f.zielGier = zielGier;
    f.hub = S.gang.stand.hub * GR;
    ruheZiel(f, f.ziel, zielGier);
    f.zielHang = hangBei(f.ziel.x, f.ziel.z, zielGier);
    berechneFreiraum(f);
  }

  function stelleHin(f) {
    ruheZiel(f, f.pos, z.gier);
    f.schwingt = false; f.gier = z.gier; f.neigung = 0;
    f.hang = hangBei(f.pos.x, f.pos.z, f.gier);
  }

  function setzeZurueck(zustand) {
    z = zustand;
    lx = Math.cos(z.gier); lz = -Math.sin(z.gier);
    gangwerte(0, 0);
    for (const f of fuesse) stelleHin(f);
    hueftY = z.sichtY + M.huefte;
    phase = 0; warBewegt = false; warAmBoden = true; warImWasser = false; stillSeit = 0; bereit = true;
  }

  function aktualisiere(dt, zustand) {
    z = zustand;
    if (!bereit) setzeZurueck(zustand);
    const sinG = Math.sin(z.gier), cosG = Math.cos(z.gier);
    lx = cosG; lz = -sinG;                 // links der Figur in Weltkoordinaten
    const imWasser = z.schwimmt || z.sinkt;
    const bewegt = z.amBoden && !imWasser && z.tempo > 0.3;
    gangwerte(z.tempo, dt);
    const laufAnteil = klemme((0.5 - G.stand) / (0.5 - S.gang.laufen.stand), 0, 1);   // 0 Gehen … 1 Laufen mit Flugphase
    hubFrueh = mische(1, S.hubFruehLaufen, laufAnteil);
    schwungWeich = klemme(G.stand + S.schwungWeich, 0, 1);
    let rate = 0;

    if (imWasser) {
      // Schwimmen: Beine nach hinten gestreckt, Beinschlag
      schwimmPhase += dt * S.schwimmZugProSek * (0.35 + 0.65 * Math.min(1, z.tempo / Wa.schwimmTempo));
      const oben = z.pos.y + Wa.schwimmTiefe - Wa.hueftTiefe;
      for (const f of fuesse) {
        const schlag = Math.sin(4 * Math.PI * schwimmPhase + (f.seite > 0 ? 0 : Math.PI));
        r.set(
          z.pos.x + lx * f.seite * M.hueftBreite * 1.4 - sinG * 0.78 * M.bein,
          oben - 0.17 + schlag * 0.09,
          z.pos.z + lz * f.seite * M.hueftBreite * 1.4 - cosG * 0.78 * M.bein,
        );
        f.pos.lerp(r, 1 - Math.exp(-dt * 10));
        f.schwingt = false; f.gier = z.gier; f.neigung = 1.3; f.hang = 0;
      }
    } else if (!z.amBoden) {
      // In der Luft: Beine leicht angezogen, ein Bein vor, eines zurück
      for (const f of fuesse) {
        f.schwingt = false;
        r.set(
          z.pos.x + lx * f.seite * M.hueftBreite + sinG * 0.14 * f.seite,
          z.sichtY + M.knoechel + 0.1,
          z.pos.z + lz * f.seite * M.hueftBreite + cosG * 0.14 * f.seite,
        );
        f.pos.lerp(r, 1 - Math.exp(-dt * 16));
        f.gier = z.gier; f.neigung = 0.35; f.hang = 0;
      }
    } else {
      if (warImWasser) for (const f of fuesse) stelleHin(f);          // wieder Grund unter den Füßen
      else if (!warAmBoden) {
        for (const f of fuesse) { setzeFuss(f.pos, f.pos.x, f.pos.z); f.neigung = 0; f.schwingt = false; f.hang = hangBei(f.pos.x, f.pos.z, f.gier); }
      }
      if (bewegt) {
        stillSeit = 0;
        schrittlaenge = G.schritt;
        // Auf Treppen bestimmt die Stufentiefe die Schrittlänge
        if (z.stufenTiefe > 0.2) schrittlaenge = klemme(z.stufenTiefe, 0.25, 0.7);
        rate = z.tempo / (2 * schrittlaenge);
        if (!warBewegt) {
          // Losgehen: Ein Fuß macht einen halben Schritt, der andere folgt nach der halben Standstrecke.
          // Es beginnt der Fuß, der schon in der Luft ist, sonst der weiter hinten stehende.
          let erster = fuesse.findIndex((f) => f.schwingt);
          if (erster < 0) {
            const d0 = (fuesse[0].pos.x - z.pos.x) * z.rx + (fuesse[0].pos.z - z.pos.z) * z.rz;
            const d1 = (fuesse[1].pos.x - z.pos.x) * z.rx + (fuesse[1].pos.z - z.pos.z) * z.rz;
            erster = d0 <= d1 ? 0 : 1;
          }
          phase = (erster === 0 ? 0 : 0.5) + 0.5 - G.stand / 2;
          const anderer = fuesse[1 - erster];
          if (anderer.schwingt) { anderer.schwingt = false; setzeFuss(anderer.pos, anderer.pos.x, anderer.pos.z); }
          starteSchritt(fuesse[erster]);
        }
        const alt = phase;
        phase = (phase + rate * dt) % 1;
        if (alt > phase && !fuesse[0].schwingt) starteSchritt(fuesse[0]);
        if (alt < 0.5 && phase >= 0.5 && !fuesse[1].schwingt) starteSchritt(fuesse[1]);
        // Standfuß ist zu weit zurückgeblieben (etwa beim Beschleunigen): vor der Zeit abheben
        for (const f of fuesse) {
          if (f.schwingt) continue;
          const hinten = -((f.pos.x - z.pos.x) * z.rx + (f.pos.z - z.pos.z) * z.rz);
          if (hinten > G.stand * schrittlaenge + S.nachziehAb) starteSchritt(f, true);
        }
      } else {
        // Im Stand: mit kleinen Schritten nachsetzen (nach dem Anhalten) und mitdrehen
        stillSeit += dt;
        if (!fuesse[0].schwingt && !fuesse[1].schwingt) {
          const schwelle = stillSeit > S.drehRuheNach ? 0.1 : S.drehSchwelle;
          let wahl = null, dringend = 0, weit = 0;
          for (const f of fuesse) {
            const dg = winkelDiff(f.gier, z.gier);
            weit = Math.max(weit, Math.abs(dg));
            ruheZiel(f, r, f.gier);
            const ab = Math.hypot(f.pos.x - r.x, f.pos.z - r.z);
            let d = 0;
            if (Math.abs(dg) > schwelle) d += Math.abs(dg) / schwelle + (dg * f.seite > 0 ? 0.05 : 0); // Fuß der Drehseite zuerst
            if (ab > S.ruheSchwelle || Math.abs(f.pos.y - r.y) > 0.03) d += 1 + ab;
            if (d > dringend) { dringend = d; wahl = f; }
          }
          if (weit > 2.4) for (const f of fuesse) stelleHin(f);       // sehr schnelle Drehung: neu aufstellen
          else if (wahl) {
            const dg = winkelDiff(wahl.gier, z.gier);
            const dreht = Math.abs(dg) > 0.2;
            const dauer = dreht ? S.drehSchrittDauer * (weit > 1.2 ? 0.6 : 1) : S.ruheSchrittDauer;
            starteRuheschritt(wahl, wahl.gier + klemme(dg, -S.drehSchritt, S.drehSchritt), dauer);
          }
        }
      }

      for (const f of fuesse) {
        if (!f.schwingt) continue;
        if (f.ruhe) { f.t += dt / f.dauer; ruheZiel(f, f.ziel, f.zielGier); }
        else if (bewegt) {
          // Der Schwung endet genau am Ende der Schwungzeit, auch wenn sich das Tempo ändert
          f.rest = restBisAufsetzen(f);
          // (ist die Schwungzeit schon vorbei, etwa nach starkem Abbremsen, setzt der Fuß zügig auf)
          const d = rate * dt;
          f.t = f.rest <= d ? f.t + dt / S.aufsetzDauer : f.t + (1 - f.t) * d / f.rest;
          if (f.t < 0.85) laufZiel(f);
        }
        else { // mitten im Schritt stehen geblieben: als kurzen Schritt im Stand zu Ende führen
          starteRuheschritt(f, f.gier + klemme(winkelDiff(f.gier, z.gier), -S.drehSchritt, S.drehSchritt), S.ruheSchrittDauer * 0.7);
        }
        const t = Math.min(1, f.t), s = schwungweg(f, t);
        f.pos.x = mische(f.start.x, f.ziel.x, s);
        f.pos.z = mische(f.start.z, f.ziel.z, s);
        f.pos.y = mische(f.start.y, f.ziel.y, s) + f.hub * (f.ruhe ? Math.sin(Math.PI * t) : hubProfil(t)) + f.frei * plateau(t);
        f.gier = f.startGier + winkelDiff(f.startGier, f.zielGier) * s;
        f.hang = mische(f.startHang, f.zielHang, s);
        // Abrollen: Spitze erst nach unten, dann nach oben; über Hindernissen flacher
        // (im Lauf zeigt die Spitze beim Anfersen deutlich nach unten)
        const rollen = Math.sin(2 * Math.PI * t);
        f.neigung = rollen * S.fussNeigung * Math.min(1, f.hub / (0.04 * GR)) * (f.frei > 0.02 ? 0.3 : 1)
          * (rollen > 0 ? 1 + laufAnteil * S.fussNeigungLaufen : 1);
        if (f.t >= 1) { f.schwingt = false; f.pos.copy(f.ziel); f.gier = f.zielGier; f.hang = f.zielHang; f.neigung = 0; }
      }
    }
    warBewegt = bewegt; warAmBoden = z.amBoden; warImWasser = imWasser;

    // Becken: sinkt beim Schleichen, wippt beim Gehen und Laufen und senkt sich,
    // wenn ein Standfuß sonst nicht erreichbar wäre
    const duck = z.duck * S.duckTiefe * GR;
    let ziel;
    if (imWasser) {
      ziel = z.pos.y + Wa.schwimmTiefe - Wa.hueftTiefe + 0.025 * Math.sin(2 * Math.PI * schwimmPhase);
    } else {
      const soll = z.sichtY + M.huefte - duck;
      ziel = soll;
      if (bewegt) {
        const gehen = -0.5 - 0.5 * Math.cos(4 * Math.PI * phase);             // tief beim Aufsetzen
        const laufen = -Math.cos(4 * Math.PI * (phase + G.stand / 2));        // tief in der Standmitte, hoch im Flug
        ziel += G.wippen * mische(gehen, laufen, laufAnteil);
      }
      let tiefMax = S.beckenTiefMax;
      if (z.amBoden) {
        for (const f of fuesse) {
          // Ein schwingender Fuß zählt kurz vor dem Aufsetzen mit seinem Ziel zunehmend mit
          const w = f.schwingt ? glattstufe(0.45, 1, f.t) : 1;
          if (w <= 0) continue;
          const q = f.schwingt ? f.ziel : f.pos;
          const hx = z.pos.x + lx * f.seite * M.hueftBreite, hz = z.pos.z + lz * f.seite * M.hueftBreite;
          const d2 = (q.x - hx) ** 2 + (q.z - hz) ** 2;
          const reicht = q.y + Math.sqrt(Math.max(0.02, (M.bein * 0.995) ** 2 - d2));
          if (reicht < ziel) ziel = mische(ziel, reicht, w);
          // Steht ein Fuß tiefer (Stufe, Hindernis), darf das Becken entsprechend tiefer sinken
          tiefMax = Math.max(tiefMax, Math.min(0.4, S.beckenTiefMax + (z.sichtY + M.knoechel - q.y) * 0.8 * w));
        }
      }
      ziel = Math.max(ziel, soll - tiefMax);
    }
    hueftY += (ziel - hueftY) * (1 - Math.exp(-dt * 22));

    // Rumpf, Kopf und Arme
    figur.wurzel.position.set(z.pos.x, z.sichtY, z.pos.z);
    figur.wurzel.rotation.y = z.gier;
    figur.rumpf.position.y = hueftY - z.sichtY;
    const sw = z.schwimmAnteil;
    const neigZiel = imWasser ? S.schwimmNeigung : z.duck * S.duckNeigung + (bewegt ? G.neigung : 0);
    figur.rumpf.rotation.x += (neigZiel - figur.rumpf.rotation.x) * (1 - Math.exp(-dt * (imWasser ? 6 : 8)));
    // Kopf bleibt aufgerichtet (beim Ducken und Schwimmen nach vorn blicken)
    figur.kopf.rotation.x = -figur.rumpf.rotation.x * (imWasser ? 0.8 : 0.6);
    const schwungZiel = bewegt ? G.arm : z.amBoden || imWasser ? 0 : 0.3;
    armSchwung += (schwungZiel - armSchwung) * (1 - Math.exp(-dt * 8));
    const zyklus = schwimmPhase % 1;
    const zug = glattstufe(0.3, 0.65, zyklus) - glattstufe(0.7, 1.0, zyklus);       // Brustzug: 0 gestreckt … 1 durchgezogen
    const beugen = glattstufe(0.55, 0.75, zyklus) - glattstufe(0.82, 1.0, zyklus);
    for (const a of figur.arme) {
      const gehX = a.seite * Math.sin(2 * Math.PI * phase) * armSchwung - z.duck * 0.25;
      const gehE = -(0.18 + laufAnteil * 1.0 * Math.min(1, armSchwung * 2)) - z.duck * 0.5;
      a.schulter.rotation.x = mische(gehX, -2.9 + 1.5 * zug, sw);
      a.schulter.rotation.z = a.seite * mische(0.09, 0.09 + 0.95 * zug, sw);
      a.ellbogen.rotation.x = mische(gehE, -1.5 * beugen, sw);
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
      t.fuss.rotation.set(f.neigung + f.hang, f.gier, 0);
    }
  }

  return {
    aktualisiere, setzeZurueck, fuesse, gang: G,
    get phase() { return phase; },
    get hueftY() { return hueftY; },
    get schrittlaenge() { return schrittlaenge; },
  };
}
