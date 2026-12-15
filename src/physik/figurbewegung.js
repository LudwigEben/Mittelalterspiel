// Bewegung der Figur: Trägheit, Schwerkraft, Hangneigung, Stufenregel, Wasser, Ausdauer.
// Kinematischer Ansatz (kein Starrkörper), damit Stufen und Kanten zuverlässig begehbar sind.
import * as THREE from 'three';
import { CONFIG } from '../config.js';
import { winkelDiff } from '../kern/rauschen.js';

export function erzeugeFigurbewegung(gelaende, physik) {
  const B = CONFIG.bewegung, A = CONFIG.ausdauer, F = CONFIG.figur;
  const maxSteigung = Math.tan((B.maxNeigungGrad * Math.PI) / 180);
  const grenze = gelaende.daten.begehbar;

  const z = {
    pos: new THREE.Vector3(),       // Fußpunkt
    geschw: new THREE.Vector3(),
    gier: 0,                        // Blickrichtung der Figur (vorn = sin/cos)
    sichtY: 0,                      // geglättete Höhe für Darstellung und Kamera
    amBoden: true,
    tempo: 0, rx: 0, rz: 1,         // tatsächliches Tempo und Richtung
    ausdauer: A.max, erschoepft: false,
    laeuft: false, schleicht: false,
    wattiefe: 0,
    gesperrt: null,                 // 'steil' | 'wasser' | 'rand' | null (für Hinweise)
    aufStufen: false,               // Stufe oder niedriges Hindernis direkt vor oder hinter der Figur
    stufenTiefe: 0,                 // m, Abstand der Stufenkanten in Laufrichtung (0 = keine Treppe)
    gelandet: 0,                    // Fallgeschwindigkeit beim Aufsetzen (ein Bild lang)
    gesprungen: false,
    klettert: false,
    strecke: 0,
  };
  const g = { x: 0, z: 0 }, p = { x: 0, z: 0 };
  const p2 = { x: 0, z: 0 };
  let klettern = null;              // laufendes Hochziehen auf eine Kante
  let sprungPuffer = 0, bodenNachlauf = 0;

  function last() {
    const kg = F.traglast, G = CONFIG.gewicht;
    return {
      tempo: Math.max(0.4, 1 - kg * G.tempoVerlustProKg),
      sprung: Math.max(0.3, 1 - kg * G.sprungVerlustProKg),
      ausdauer: 1 + kg * G.ausdauerProKg,
    };
  }

  // Stufen und niedrige Hindernisse in Laufrichtung erkennen (Höhensprünge im Boden)
  function erkenneStufen(rx, rz) {
    z.aufStufen = false; z.stufenTiefe = 0;
    if (!z.amBoden || !physik.quaderNahe(z.pos.x, z.pos.z)) return;
    const maxY = z.pos.y + B.stufenhoehe;
    let vorher = physik.bodenhoehe(z.pos.x - rx * 0.45, z.pos.z - rz * 0.45, maxY, 0);
    let letzte = null, kleinste = Infinity;
    for (let s = -0.42; s <= 0.9; s += 0.03) {
      const h = physik.bodenhoehe(z.pos.x + rx * s, z.pos.z + rz * s, maxY, 0);
      if (Math.abs(h - vorher) > 0.06) {
        if (letzte !== null) kleinste = Math.min(kleinste, s - letzte);
        letzte = s;
        if (Math.abs(s) < 0.45) z.aufStufen = true;
      }
      vorher = h;
    }
    if (z.aufStufen && kleinste < 0.8) z.stufenTiefe = kleinste;
  }

  function setze(x, zz, gier = 0) {
    klettern = null; z.klettert = false;
    z.pos.set(x, physik.bodenhoehe(x, zz), zz);
    z.geschw.set(0, 0, 0);
    z.gier = gier; z.sichtY = z.pos.y; z.amBoden = true; z.tempo = 0;
  }

  function schritt(dt, e, kameraGier, ego) {
    const lf = last();
    z.gesperrt = null; z.gelandet = 0; z.gesprungen = false;
    const altX = z.pos.x, altZ = z.pos.z;

    // Hochziehen auf eine Kante: kurzer, fester Bewegungsablauf
    if (klettern) {
      const k = klettern;
      k.t = Math.min(1, k.t + dt / B.kletterDauer);
      const hoch = Math.min(1, k.t * 1.7), vor = Math.max(0, (k.t - 0.3) / 0.7);
      const sv = vor * vor * (3 - 2 * vor);
      z.pos.set(k.x0 + (k.x1 - k.x0) * sv, k.y0 + (k.y1 - k.y0) * hoch, k.z0 + (k.z1 - k.z0) * sv);
      z.sichtY = z.pos.y;
      z.geschw.set(0, 0, 0);
      z.tempo = Math.hypot(z.pos.x - altX, z.pos.z - altZ) / dt;
      if (k.t >= 1) { klettern = null; z.klettert = false; z.amBoden = true; z.gelandet = 0.01; }
      if (ego) z.gier = kameraGier;
      return;
    }

    // Wunschrichtung relativ zur Kamera
    const sg = Math.sin(kameraGier), cg = Math.cos(kameraGier);
    let wx = sg * e.y - cg * e.x, wz = cg * e.y + sg * e.x;
    const staerke = Math.min(1, Math.hypot(e.x, e.y));
    if (staerke > 0.01) { const l = Math.hypot(wx, wz); wx /= l; wz /= l; }

    z.schleicht = !!e.schleichen;
    z.laeuft = !!e.laufen && !z.schleicht && staerke > 0.5 && !z.erschoepft;
    let ziel = (z.schleicht ? B.schleichen : z.laeuft ? B.laufen : B.gehen) * staerke * lf.tempo;

    // Auf Stufen und beim Übersteigen geht es langsamer: Schritt für Schritt
    if (staerke > 0.01) erkenneStufen(wx, wz); else erkenneStufen(z.rx, z.rz);
    if (z.aufStufen) ziel = Math.min(ziel, (z.laeuft ? B.stufenTempoLaufen : B.stufenTempoGehen) * lf.tempo);

    // Hang und Wasser wirken nur, wenn die Figur auf dem Gelände steht
    const aufGelaende = z.amBoden && Math.abs(z.pos.y - gelaende.hoehe(z.pos.x, z.pos.z)) < 0.05;
    let steigung = 0;
    z.wattiefe = 0;
    if (aufGelaende) {
      gelaende.gefaelle(z.pos.x, z.pos.z, g);
      steigung = g.x * wx + g.z * wz;
      if (steigung > 0) ziel *= Math.max(0.35, 1 - steigung * B.hangBremse);
      else ziel *= 1 + Math.min(0.3, -steigung) * B.hangSchub;
      z.wattiefe = gelaende.wassertiefe(z.pos.x, z.pos.z);
      ziel *= 1 - Math.min(1, z.wattiefe / CONFIG.wasser.watTiefeMax) * CONFIG.wasser.bremse;
    }

    // Trägheit: Geschwindigkeit nähert sich dem Ziel mit begrenzter Beschleunigung
    const v = z.geschw;
    if (z.amBoden || staerke > 0.01) {
      const rate = z.amBoden ? (staerke > 0.01 ? B.beschleunigung : B.bremsen) : B.beschleunigungLuft;
      const dvx = wx * ziel - v.x, dvz = wz * ziel - v.z;
      const dv = Math.hypot(dvx, dvz), maxDv = rate * dt;
      if (dv <= maxDv) { v.x += dvx; v.z += dvz; } else { v.x += (dvx / dv) * maxDv; v.z += (dvz / dv) * maxDv; }
    }

    // Sprung (mit kurzer Toleranz vor dem Aufsetzen und nach dem Verlassen einer Kante)
    sprungPuffer = e.springen ? 0.15 : Math.max(0, sprungPuffer - dt);
    bodenNachlauf = z.amBoden ? 0.1 : Math.max(0, bodenNachlauf - dt);
    if (sprungPuffer > 0 && bodenNachlauf > 0 && z.ausdauer > 2 && v.y <= 0.01) {
      v.y = Math.sqrt(2 * B.schwerkraft * B.sprunghoehe * lf.sprung);
      z.amBoden = false; z.gesprungen = true;
      sprungPuffer = 0; bodenNachlauf = 0;
      z.ausdauer = Math.max(0, z.ausdauer - A.sprungKosten * lf.ausdauer);
    }

    let nx = z.pos.x + v.x * dt, nz = z.pos.z + v.z * dt;

    // Zu steile Hänge: kein Weiterkommen bergauf, langsames Abrutschen
    if (z.amBoden && Math.abs(z.pos.y - gelaende.hoehe(nx, nz)) < B.stufenhoehe) {
      gelaende.gefaelle(nx, nz, g);
      const n = Math.hypot(g.x, g.z);
      if (n > maxSteigung) {
        const ux = g.x / n, uz = g.z / n, auf = v.x * ux + v.z * uz;
        if (auf > 0) { v.x -= ux * auf; v.z -= uz * auf; z.gesperrt = 'steil'; }
        nx = z.pos.x + (v.x - ux * B.rutschTempo) * dt;
        nz = z.pos.z + (v.z - uz * B.rutschTempo) * dt;
      }
    }

    // Tiefes Wasser ist gesperrt
    const tiefNeu = gelaende.wassertiefe(nx, nz);
    if (tiefNeu > CONFIG.wasser.watTiefeMax && tiefNeu > gelaende.wassertiefe(z.pos.x, z.pos.z)) {
      z.gesperrt = 'wasser';
      if (gelaende.wassertiefe(nx, z.pos.z) <= CONFIG.wasser.watTiefeMax) { nz = z.pos.z; v.z = 0; }
      else if (gelaende.wassertiefe(z.pos.x, nz) <= CONFIG.wasser.watTiefeMax) { nx = z.pos.x; v.x = 0; }
      else { nx = z.pos.x; nz = z.pos.z; v.x = 0; v.z = 0; }
    }

    // Rand des Geländes
    if (Math.abs(nx) > grenze) { nx = Math.sign(nx) * grenze; v.x = 0; z.gesperrt = 'rand'; }
    if (Math.abs(nz) > grenze) { nz = Math.sign(nz) * grenze; v.z = 0; z.gesperrt = 'rand'; }

    // Seitliche Kollision mit allem, was höher als die Stufenhöhe aufragt
    p.x = nx; p.z = nz;
    const beruehrt = physik.loeseSeitlich(p, F.radius, z.pos.y, z.pos.y + F.groesse, B.stufenhoehe, v);
    z.pos.x = p.x; z.pos.z = p.z;

    // Boden: Stufen hinauf und hinab, Fallen, Landen
    const boden = physik.bodenhoehe(p.x, p.z, z.pos.y + B.stufenhoehe);
    if (z.amBoden) {
      if (boden >= z.pos.y - B.abstiegshoehe) z.pos.y = boden;
      else { z.amBoden = false; v.y = 0; }
    } else {
      v.y -= B.schwerkraft * dt;
      z.pos.y += v.y * dt;
      if (z.pos.y <= boden) {
        z.gelandet = Math.max(0.01, -v.y);
        z.pos.y = boden; v.y = 0; z.amBoden = true;
      } else if (beruehrt && staerke > 0.3 && v.y > -3 && z.ausdauer > 1) {
        // Im Sprung vor einer Kante, die in Stufenhöhe liegt: hochziehen
        const kx = z.pos.x + wx * (F.radius + 0.2), kz = z.pos.z + wz * (F.radius + 0.2);
        const oben = physik.bodenhoehe(kx, kz, z.pos.y + B.stufenhoehe, 0);
        p2.x = kx; p2.z = kz;
        if (oben > z.pos.y + 0.08 && !physik.loeseSeitlich(p2, F.radius * 0.6, oben, oben + F.groesse, B.stufenhoehe, null)) {
          klettern = { t: 0, x0: z.pos.x, y0: z.pos.y, z0: z.pos.z, x1: kx, y1: oben, z1: kz };
          z.klettert = true;
          z.ausdauer = Math.max(0, z.ausdauer - A.kletterKosten * lf.ausdauer);
        }
      }
    }

    // Geglättete Höhe für Darstellung und Kamera
    const lage = z.amBoden ? 13 : 30;
    z.sichtY += (z.pos.y - z.sichtY) * (1 - Math.exp(-dt * lage));
    if (z.pos.y - z.sichtY > 0.55) z.sichtY = z.pos.y - 0.55;
    if (z.sichtY - z.pos.y > 0.55) z.sichtY = z.pos.y + 0.55;

    // Tatsächliche Bewegung
    const dx = z.pos.x - altX, dz = z.pos.z - altZ, weg = Math.hypot(dx, dz);
    z.tempo = weg / dt;
    z.strecke += weg;
    if (weg > 1e-5) { z.rx = dx / weg; z.rz = dz / weg; }

    // Ausdauer
    if (z.laeuft && z.tempo > B.gehen * 1.1) {
      z.ausdauer -= A.laufenProSek * lf.ausdauer * (1 + Math.max(0, steigung) * A.hangFaktor) * dt;
    } else {
      z.ausdauer += (z.tempo < 0.2 ? A.erholungStehen : A.erholungGehen) * dt;
    }
    z.ausdauer = Math.max(0, Math.min(A.max, z.ausdauer));
    if (z.ausdauer <= 0) z.erschoepft = true;
    else if (z.erschoepft && z.ausdauer >= A.erschoepftBis) z.erschoepft = false;

    // Blickrichtung der Figur
    if (ego) z.gier = kameraGier;
    else if (z.tempo > 0.3 && staerke > 0.05) {
      z.gier += winkelDiff(z.gier, Math.atan2(v.x, v.z)) * Math.min(1, B.drehrate * dt);
    }
  }

  // Lange Bilder in kurze Teilschritte zerlegen (stabile Kollision)
  function aktualisiere(dt, e, kameraGier, ego) {
    const teile = Math.max(1, Math.ceil(dt / (1 / 45)));
    let gelandet = 0, gesprungen = false, gesperrt = null;
    for (let i = 0; i < teile; i++) {
      schritt(dt / teile, e, kameraGier, ego);
      e.springen = false;
      gelandet = Math.max(gelandet, z.gelandet);
      gesprungen = gesprungen || z.gesprungen;
      gesperrt = gesperrt || z.gesperrt;
    }
    z.gelandet = gelandet; z.gesprungen = gesprungen; z.gesperrt = gesperrt;
    physik.schritt(dt, z.pos);
  }

  return { zustand: z, setze, aktualisiere, last };
}
