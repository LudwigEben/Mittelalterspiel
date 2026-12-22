// Bewegung der Figur: Trägheit, Schwerkraft, Gangarten, Hangneigung, Stufenregel,
// Untergrund, Waten und Schwimmen, Ausdauer.
// Kinematischer Ansatz (kein Starrkörper), damit Stufen und Kanten zuverlässig begehbar sind.
import * as THREE from 'three';
import { CONFIG } from '../config.js';
import { klemme, winkelDiff } from '../kern/rauschen.js';
import { hangTempo, hangKosten } from './hang.js';
import { hyp } from '../kern/mathe.js';
import { stufeNass } from '../umwelt/naesse.js';

// umwelt (optional): Wirkung von Wetter und Jahreszeit: griff(untergrund) sowie zustand.erholung, .tempo
export function erzeugeFigurbewegung(gelaende, physik, umwelt = null) {
  const UW = umwelt ? umwelt.zustand : { erholung: 1, tempo: 1 };
  const griffAuf = (art) => (umwelt ? umwelt.griff(art, nb && nb.art ? nb.film : undefined) : 1);
  const B = CONFIG.bewegung, A = CONFIG.ausdauer, F = CONFIG.figur;
  const Wa = CONFIG.wasser, U = CONFIG.untergrund, LAST = CONFIG.last;
  const maxSteigung = Math.tan((B.maxNeigungGrad * Math.PI) / 180);
  const grenze = gelaende.daten.begehbar;

  const z = {
    pos: new THREE.Vector3(),       // Fußpunkt
    geschw: new THREE.Vector3(),
    gier: 0,                        // Blickrichtung der Figur (vorn = sin/cos)
    sichtY: 0,                      // geglättete Höhe für Darstellung und Kamera
    amBoden: true,
    tempo: 0, rx: 0, rz: 1,         // tatsächliches Tempo und Richtung
    ausdauer: A.max, ausdauerMax: A.max,   // die maximale Ausdauer steht im Spielstand (Wachstum durch Training später)
    erholungPause: 0,                       // s ohne Erholung (Etappe M9: während und kurz nach schwerer Arbeit wie dem Hacken)
    erschoepft: false,
    gang: 'laufen',                 // 'laufen' | 'sprint' | 'schleichen' | 'schwimmen'
    laeuft: false, sprintet: false, schleicht: false, schwimmt: false, sinkt: false,
    duck: 0, schwimmAnteil: 0,      // geglättete Haltung (0 … 1) für Darstellung und Kamera
    hocke: 0,                       // 0 … 1, Hocke vor dem Absprung
    wasserY: 0,                     // Höhe der Wasseroberfläche (beim Schwimmen)
    wattiefe: 0,
    untergrund: 'gras',             // Untergrundart am Standort (CONFIG.untergrund)
    griff: 1,                       // Bodenhaftung am Standort (1 = voll)
    lastKg: 0,                      // Gesamtgewicht von Kleidung, Rüstung und Waffen (kg, aus dem Inventar)
    gesperrt: null,                 // 'steil' | 'rand' | null (für Hinweise)
    aufStufen: false,               // Stufe oder niedriges Hindernis direkt vor oder hinter der Figur
    stufenTiefe: 0,                 // m, Abstand der Stufenkanten in Laufrichtung (0 = keine Treppe)
    gelandet: 0,                    // Fallgeschwindigkeit beim Aufsetzen (ein Bild lang)
    gesprungen: false,
    klettert: false,
    unterBalken: false,             // geduckt unter etwas, das kein Aufrichten zulässt
    sprintLeer: false,              // Sprint endete in diesem Bild, weil die Ausdauer leer ist
    gerettet: false,                // Figur wurde in diesem Bild ans Ufer zurückgesetzt
    strecke: 0,
  };
  const g = { x: 0, z: 0 }, p = { x: 0, z: 0 };
  const p2 = { x: 0, z: 0 };
  const sicher = { x: 0, z: 0, gier: 0 };   // letzter sicherer Standpunkt am Ufer
  let klettern = null;              // laufendes Hochziehen auf eine Kante
  let sinken = null;                // laufendes Untergehen
  let sprungPuffer = 0, bodenNachlauf = 0, hocke = -1;   // hocke: Zeit seit Beginn der Hocke (−1: keine)
  let hoehenVersatz = 0;            // sichtY − pos.y, klingt nach Stufen und Kanten ab
  let artX = Infinity, artZ = Infinity, art = 'gras';

  // Wirkung des Gewichts: vorerst nur beim Schwimmen (Stützwerte in CONFIG.last)
  function last() {
    const kg = Math.max(0, z.lastKg || 0), G = CONFIG.gewicht, K = LAST.kg;
    let i = 1;
    while (i < K.length - 1 && kg > K[i]) i++;
    const t = klemme((kg - K[i - 1]) / (K[i] - K[i - 1]), 0, 1.5);
    return {
      kg,
      tempo: Math.max(0.4, 1 - kg * G.tempoVerlustProKg),
      sprung: Math.max(0.3, 1 - kg * G.sprungVerlustProKg),
      ausdauer: 1 + kg * G.ausdauerProKg,
      schwimmKosten: LAST.kosten[i - 1] + (LAST.kosten[i] - LAST.kosten[i - 1]) * t,
      schwimmTempo: Math.max(0.3, LAST.tempo[i - 1] + (LAST.tempo[i] - LAST.tempo[i - 1]) * t),
    };
  }

  // Höhe des Scheitels über den Füßen, je nachdem, wie weit die Figur geduckt ist (0 … 1)
  const kopfHoehe = (duck) => F.groesse * (1 - B.duckKopf * (duck > 0.85 ? 1 : 0));

  // Stufen und niedrige Hindernisse in Laufrichtung erkennen (Höhensprünge im Boden)
  function erkenneStufen(rx, rz) {
    z.aufStufen = false; z.stufenTiefe = 0;
    if (!z.amBoden || !physik.quaderNahe(z.pos.x, z.pos.z)) return;
    const maxY = z.pos.y + B.stufenhoehe;
    let vorher = physik.bodenhoehe(z.pos.x - rx * 0.45, z.pos.z - rz * 0.45, maxY, 0);
    let letzte = null, kleinste = Infinity;
    // Im schnellen Lauf früher abbremsen (Bremsweg), damit kein Schritt über das Hindernis hinausgreift
    const voraus = 0.45 + Math.min(B.stufenVorausMax, z.tempo * B.stufenVorausProTempo);
    for (let s = -0.42; s <= Math.max(0.9, voraus); s += 0.03) {
      const h = physik.bodenhoehe(z.pos.x + rx * s, z.pos.z + rz * s, maxY, 0);
      if (Math.abs(h - vorher) > 0.06) {
        if (letzte !== null) kleinste = Math.min(kleinste, s - letzte);
        letzte = s;
        if (s > -0.45 && s < voraus) z.aufStufen = true;
      }
      vorher = h;
    }
    if (z.aufStufen && kleinste < 0.8) z.stufenTiefe = kleinste;
  }

  // Untergrundart am Standort (wird nur nach einer kurzen Strecke neu bestimmt)
  // (Mega-Auftrag N2) Nässe, Matsch und Pfütze an derselben Stelle (src/umwelt/naesse.js)
  const nb = { art: null, nass: 0, film: 0, matsch: 0, pfuetze: 0, tiefe: 0 };
  function untergrundHier() {
    if (hyp(z.pos.x - artX, z.pos.z - artZ) > U.pruefAbstand) {
      art = gelaende.untergrund(z.pos.x, z.pos.z);
      if (umwelt && umwelt.boden) umwelt.boden(z.pos.x, z.pos.z, nb);
      artX = z.pos.x; artZ = z.pos.z;
    }
    return art;
  }

  // Untergrund sofort neu bestimmen (nach einem Wetterwechsel)
  function pruefeUntergrund() { artX = Infinity; }

  // y (optional): Höhe, auf der die Figur steht (Obergeschoss); ohne Angabe die höchste Fläche unter freiem Himmel
  function setze(x, zz, gier = 0, y = null) {
    klettern = null; z.klettert = false;
    sinken = null; z.sinkt = false; z.schwimmt = false; z.schwimmAnteil = 0; z.duck = 0;
    z.pos.set(x, y === null ? physik.bodenhoehe(x, zz, physik.deckeUeber(x, zz, gelaende.hoehe(x, zz)) - 0.01) : physik.bodenhoehe(x, zz, y + 0.3), zz);
    z.geschw.set(0, 0, 0);
    z.gier = gier; z.sichtY = z.pos.y; z.amBoden = true; z.tempo = 0;
    z.gang = 'laufen'; z.laeuft = false; z.sprintet = false; z.schleicht = false;
    hoehenVersatz = 0; artX = Infinity; hocke = -1; z.hocke = 0;
    sicher.x = x; sicher.z = zz; sicher.gier = gier;
  }

  function beginneSchwimmen(pegel) {
    z.schwimmt = true; z.amBoden = false; z.wasserY = pegel;
    z.geschw.y = 0;
    const y = Math.max(z.pos.y, pegel - Wa.schwimmTiefe);
    hoehenVersatz += z.pos.y - y;
    z.pos.y = y;
  }

  function schritt(dt, e, kameraGier, ego) {
    const lf = last();
    z.gesperrt = null; z.gelandet = 0; z.gesprungen = false; z.sprintLeer = false; z.gerettet = false;
    const altX = z.pos.x, altZ = z.pos.z, altY = z.pos.y;

    // Untergehen: kurzer, fester Ablauf, danach zurück an den letzten sicheren Uferpunkt
    if (sinken) {
      sinken.t += dt;
      z.pos.y -= Wa.sinkTempo * dt;
      z.sichtY = z.pos.y; hoehenVersatz = 0;
      z.geschw.set(0, 0, 0); z.tempo = 0;
      if (sinken.t >= Wa.sinkDauer) {
        setze(sicher.x, sicher.z, sicher.gier);
        z.ausdauer = Wa.rettungAusdauer; z.erschoepft = false; z.gerettet = true;
      }
      return;
    }

    // Hochziehen auf eine Kante: kurzer, fester Bewegungsablauf
    if (klettern) {
      const k = klettern;
      k.t = Math.min(1, k.t + dt / B.kletterDauer);
      const hoch = Math.min(1, k.t * 1.7), vor = Math.max(0, (k.t - 0.3) / 0.7);
      const sv = vor * vor * (3 - 2 * vor);
      z.pos.set(k.x0 + (k.x1 - k.x0) * sv, k.y0 + (k.y1 - k.y0) * hoch, k.z0 + (k.z1 - k.z0) * sv);
      z.sichtY = z.pos.y; hoehenVersatz = 0;
      z.geschw.set(0, 0, 0);
      z.tempo = hyp(z.pos.x - altX, z.pos.z - altZ) / dt;
      if (k.t >= 1) { klettern = null; z.klettert = false; z.amBoden = true; z.gelandet = 0.01; }
      if (ego) z.gier = kameraGier;
      return;
    }

    // Wunschrichtung relativ zur Kamera
    const sg = Math.sin(kameraGier), cg = Math.cos(kameraGier);
    let wx = sg * e.y - cg * e.x, wz = cg * e.y + sg * e.x;
    // Jede Eingabe oberhalb der Totzone gilt als volle Auslenkung (keine Abstufung nach Auslenkung)
    const staerke = hyp(e.x, e.y) > 0.01 ? 1 : 0;
    if (staerke > 0.01) { const l = hyp(wx, wz); wx /= l; wz /= l; }

    // Wasser am Standort: ab der Schwimmtiefe geht die Figur von selbst ins Schwimmen über
    const tiefeHier = gelaende.wassertiefe(z.pos.x, z.pos.z);
    if (!z.schwimmt && tiefeHier >= Wa.schwimmTiefe) {
      const pegel = gelaende.wasserpegel(z.pos.x, z.pos.z);
      if (z.pos.y <= pegel - Wa.schwimmTiefe + 0.02) beginneSchwimmen(pegel);
    }

    const aufGelaende = z.amBoden && Math.abs(z.pos.y - gelaende.hoehe(z.pos.x, z.pos.z)) < 0.05;
    let ziel = 0, steigung = 0, werte = U.fest, anteil = 0;

    if (z.schwimmt) {
      z.schleicht = false; z.laeuft = false; z.sprintet = false; z.gang = 'schwimmen';
      z.aufStufen = false; z.stufenTiefe = 0;
      z.wattiefe = tiefeHier; z.untergrund = 'wasser';
      ziel = Wa.schwimmTempo * lf.schwimmTempo * staerke;
    } else {
      // Untergrund: Widerstand und Ausdauerverbrauch
      z.wattiefe = aufGelaende ? tiefeHier : 0;
      if (aufGelaende) {
        z.untergrund = z.wattiefe > 0.03 ? 'flachwasser' : untergrundHier();
        werte = U.arten[z.untergrund] || U.fest;
        anteil = z.untergrund === 'flachwasser' ? Math.min(1, z.wattiefe / Wa.schwimmTiefe) : 1;
        // (Mega-Auftrag N2: Matsch und tiefe Pfützen stufen die Werte nach der Nässe an dieser Stelle ein)
        const st = stufeNass(z.untergrund, nb);
        if (st) { werte = st.werte; anteil = st.anteil; }
        z.nassBoden = nb;
      } else z.untergrund = 'hindernis';

      // Gangart: Laufen ist der Standard, dazu Schleichen und Sprint.
      // Ohne Ausdauer ist kein Sprint möglich: Die Figur läuft dann im normalen Lauftempo.
      // (geduckt unter einem Balken bleibt die Figur geduckt, bis über ihr wieder Platz ist)
      z.unterBalken = z.duck > 0.3 && physik.haengtUeber(z.pos.x, z.pos.z, z.pos.y + kopfHoehe(1) - 0.1, z.pos.y + F.groesse, F.radius * 0.9);
      z.schleicht = !!e.schleichen || z.unterBalken;
      z.sprintet = staerke > 0 && !z.schleicht && !!e.sprint && !z.erschoepft;
      z.laeuft = staerke > 0 && !z.schleicht && !z.sprintet;
      z.gang = z.schleicht ? 'schleichen' : z.sprintet ? 'sprint' : 'laufen';
      ziel = B[z.gang] * staerke * lf.tempo;
      // (geführte Bewegung, etwa das Herantreten an das Pferd: begrenztes Tempo)
      if (e.tempoMax > 0) ziel = Math.min(ziel, e.tempoMax);

      // Auf Stufen und beim Übersteigen geht es langsamer: Schritt für Schritt
      if (staerke > 0.01) erkenneStufen(wx, wz); else erkenneStufen(z.rx, z.rz);
      if (z.aufStufen) ziel = Math.min(ziel, (z.schleicht ? B.stufenTempoGehen : B.stufenTempoLaufen) * lf.tempo);

      // Hang und Untergrund wirken nur, wenn die Figur auf dem Gelände steht
      if (aufGelaende) {
        gelaende.gefaelle(z.pos.x, z.pos.z, g);
        steigung = g.x * wx + g.z * wz;
        ziel *= hangTempo(steigung, B.hang);
        ziel *= 1 - werte.widerstand * anteil;
        if (z.erschoepft) ziel *= 1 - werte.erschoepft * anteil;
      }
      ziel *= UW.tempo;         // ausgekühlt geht es etwas langsamer

      // Aus dem Stand erst drehen, dann losgehen (kein Seitwärts- oder Rückwärtsschritt
      // in der Schulterperspektive; in der Ego-Perspektive blickt die Figur stets mit der Kamera)
      if (!ego && staerke > 0.01 && z.amBoden && hyp(z.geschw.x, z.geschw.z) < B.wendeTempo) {
        const ab = Math.abs(winkelDiff(z.gier, Math.atan2(wx, wz)));
        if (ab > B.wendeWinkelMin) ziel *= klemme(1 - (ab - B.wendeWinkelMin) / (B.wendeWinkelMax - B.wendeWinkelMin), 0, 1);
      }
    }

    // Trägheit: Geschwindigkeit nähert sich dem Ziel mit begrenzter Beschleunigung
    const v = z.geschw;
    if (z.amBoden || z.schwimmt || staerke > 0.01) {
      // (auf nassem Boden, Matsch, Schnee und Eis greifen die Füße schlechter: Die Figur rutscht)
      z.griff = z.amBoden && !z.schwimmt ? griffAuf(z.untergrund) : 1;
      const rate = z.schwimmt ? (staerke > 0.01 ? Wa.schwimmBeschleunigung : Wa.schwimmBremsen)
        : z.amBoden ? (staerke > 0.01 ? B.beschleunigung : Math.min(B.bremsen, e.bremsenMax || Infinity)) * z.griff : B.beschleunigungLuft;
      const dvx = wx * ziel - v.x, dvz = wz * ziel - v.z;
      // (kurz vor dem Zieltempo klingt die Beschleunigung aus: kein Ruck beim Erreichen und beim Stehenbleiben)
      const dv = hyp(dvx, dvz), maxDv = rate * dt * (z.amBoden ? klemme(dv / B.sanftAb, B.sanftMin, 1) : 1);
      if (dv <= maxDv) { v.x += dvx; v.z += dvz; } else { v.x += (dvx / dv) * maxDv; v.z += (dvz / dv) * maxDv; }
    }

    // Sprung (mit kurzer Toleranz vor dem Aufsetzen und nach dem Verlassen einer Kante)
    sprungPuffer = e.springen ? 0.15 : Math.max(0, sprungPuffer - dt);
    bodenNachlauf = z.amBoden ? 0.1 : Math.max(0, bodenNachlauf - dt);
    // Nach dem Antippen geht die Figur kurz in die Hocke, holt Schwung und springt dann ab
    if (hocke < 0 && !z.schwimmt && !z.unterBalken && sprungPuffer > 0 && bodenNachlauf > 0 && z.ausdauer > 2 && v.y <= 0.01) {
      hocke = 0; sprungPuffer = 0;
      z.ausdauer = Math.max(0, z.ausdauer - A.sprungKosten * lf.ausdauer);
    }
    if (hocke >= 0) {
      hocke += dt;
      if (z.schwimmt) hocke = -1;
      else if (hocke >= B.sprungHockeSek) {
        hocke = -1;
        if (bodenNachlauf > 0 && v.y <= 0.01) {
          v.y = Math.sqrt(2 * B.schwerkraft * B.sprunghoehe * lf.sprung);
          z.amBoden = false; z.gesprungen = true; bodenNachlauf = 0;
        }
      }
    }
    z.hocke = hocke >= 0 ? Math.min(1, hocke / B.sprungHockeSek) : 0;

    let nx = z.pos.x + v.x * dt, nz = z.pos.z + v.z * dt;

    // Zu steile Hänge: kein Weiterkommen bergauf, langsames Abrutschen
    if (z.amBoden && Math.abs(z.pos.y - gelaende.hoehe(nx, nz)) < B.stufenhoehe) {
      gelaende.gefaelle(nx, nz, g);
      const n = hyp(g.x, g.z);
      if (n > maxSteigung) {
        const ux = g.x / n, uz = g.z / n, auf = v.x * ux + v.z * uz;
        if (auf > 0) { v.x -= ux * auf; v.z -= uz * auf; z.gesperrt = 'steil'; }
        nx = z.pos.x + (v.x - ux * B.rutschTempo) * dt;
        nz = z.pos.z + (v.z - uz * B.rutschTempo) * dt;
      }
    }

    // Rand des Geländes
    if (Math.abs(nx) > grenze) { nx = Math.sign(nx) * grenze; v.x = 0; z.gesperrt = 'rand'; }
    if (Math.abs(nz) > grenze) { nz = Math.sign(nz) * grenze; v.z = 0; z.gesperrt = 'rand'; }

    // Seitliche Kollision mit allem, was höher als die Stufenhöhe aufragt
    p.x = nx; p.z = nz;
    const beruehrt = physik.loeseSeitlich(p, F.radius, z.pos.y, z.pos.y + kopfHoehe(z.duck), B.stufenhoehe, v);
    z.pos.x = p.x; z.pos.z = p.z;

    let stufe = false;                // Höhensprung an einer Stufe oder Kante (wird geglättet)
    if (z.schwimmt) {
      // Schwimmen: Die Figur treibt in fester Tiefe unter der Wasseroberfläche
      const tiefeNeu = gelaende.wassertiefe(p.x, p.z);
      if (tiefeNeu < Wa.schwimmTiefe - Wa.schwimmHysterese) {
        z.schwimmt = false; z.amBoden = true; v.y = 0; stufe = true;
        z.pos.y = physik.bodenhoehe(p.x, p.z, z.pos.y + B.stufenhoehe);
      } else {
        z.wasserY = gelaende.wasserpegel(p.x, p.z);
        z.pos.y = Math.max(gelaende.hoehe(p.x, p.z), z.wasserY - Wa.schwimmTiefe);
      }
    } else {
      // Boden: Stufen hinauf und hinab, Fallen, Landen
      const boden = physik.bodenhoehe(p.x, p.z, z.pos.y + B.stufenhoehe);
      if (z.amBoden) {
        if (boden >= z.pos.y - B.abstiegshoehe) {
          // Nur Sprünge an Stufen und Kanten glätten; das Gelände selbst verläuft stetig
          stufe = !(aufGelaende && Math.abs(boden - gelaende.hoehe(p.x, p.z)) < 0.001);
          z.pos.y = boden;
        } else { z.amBoden = false; v.y = 0; }
      } else {
        v.y -= B.schwerkraft * dt;
        z.pos.y += v.y * dt;
        // Unter einer Decke endet der Sprung am Kopf
        if (v.y > 0) { const d = physik.deckeUeber(p.x, p.z, z.pos.y + F.groesse * 0.5); if (z.pos.y + F.groesse > d - 0.03) { z.pos.y = d - 0.03 - F.groesse; v.y = 0; } }
        const tiefeNeu = gelaende.wassertiefe(p.x, p.z);
        const pegel = tiefeNeu >= Wa.schwimmTiefe ? gelaende.wasserpegel(p.x, p.z) : 0;
        if (tiefeNeu >= Wa.schwimmTiefe && z.pos.y <= pegel - Wa.schwimmTiefe) {
          // Sprung ins tiefe Wasser
          z.gelandet = Math.max(0.01, -v.y);
          v.x *= 0.5; v.z *= 0.5;
          beginneSchwimmen(pegel);
          hoehenVersatz = 0;
        } else if (z.pos.y <= boden) {
          z.gelandet = Math.max(0.01, -v.y);
          z.pos.y = boden; v.y = 0; z.amBoden = true;
        } else if (beruehrt && staerke > 0 && v.y > -3 && z.ausdauer > 1) {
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
    }

    // Geglättete Höhe für Darstellung und Kamera: Stufen werden weich überblendet
    if (stufe) hoehenVersatz -= z.pos.y - altY;
    hoehenVersatz = klemme(hoehenVersatz * Math.exp(-dt * (z.amBoden ? 13 : 30)), -0.55, 0.55);
    z.sichtY = z.pos.y + hoehenVersatz;

    // Tatsächliche Bewegung
    const dx = z.pos.x - altX, dz = z.pos.z - altZ, weg = hyp(dx, dz);
    z.tempo = weg / dt;
    z.strecke += weg;
    if (weg > 1e-5) { z.rx = dx / weg; z.rz = dz / weg; }

    // Ausdauer: Gehen und Laufen kosten auf festem Boden nichts
    let kosten = 0;
    if (z.schwimmt) {
      kosten = Wa.schwimmKostenProSek * lf.schwimmKosten * (staerke > 0.1 ? 1 : Wa.schwimmRuheAnteil);
    } else if (z.amBoden && z.tempo > 0.5) {
      if (z.sprintet) kosten += A.sprintProSek * hangKosten(steigung, B.hang);
      // (auf schwierigem Untergrund kostet auch das Laufen; ohne Ausdauer geht es dort nur langsamer voran)
      if ((z.sprintet || z.laeuft) && !z.erschoepft) kosten += werte.ausdauerLaufen * anteil;
      kosten *= lf.ausdauer;
    }
    if (kosten > 0) z.ausdauer -= kosten * dt;
    else if (z.erholungPause > 0) z.erholungPause = Math.max(0, z.erholungPause - dt);
    else if (z.amBoden) {
      z.ausdauer += (z.tempo < 0.2 ? A.erholungStehen : z.gang === 'schleichen' ? A.erholungGehen : A.erholungLaufen) * UW.erholung * dt;
    }
    z.ausdauer = Math.max(0, Math.min(z.ausdauerMax, z.ausdauer));
    if (z.ausdauer <= 0) {
      if (!z.erschoepft && z.sprintet) z.sprintLeer = true;
      z.erschoepft = true;
      // Im tiefen Wasser ohne Kraft: untergehen
      if (z.schwimmt) { sinken = { t: 0 }; z.sinkt = true; }
    } else if (z.erschoepft && z.ausdauer >= A.sprintAb) z.erschoepft = false;

    // Blickrichtung der Figur: Ego mit der Kamera, sonst in die gewünschte Richtung
    // (Mega-Auftrag 5.1: Die Wunschrichtung gilt auch dem Kopf, der in Kurven vorausdreht)
    z.wunschGier = !ego && staerke > 0.05 ? Math.atan2(wx, wz) : null;
    if (ego) z.gier = kameraGier;
    else if (staerke > 0.05) {
      // Bei einer Kehrtwende aus der Bewegung bremst die Figur erst ab und dreht sich dann
      const fahrt = hyp(v.x, v.z);
      const bremst = z.amBoden && fahrt > B.wendeTempo && v.x * wx + v.z * wz < 0;
      const d = winkelDiff(z.gier, bremst ? Math.atan2(v.x, v.z) : Math.atan2(wx, wz));
      const w = klemme(Math.abs(d) * B.drehrate, B.drehMin, B.drehMax) * dt;
      z.gier += Math.sign(d) * Math.min(Math.abs(d), w);
    }

    // Haltung (für Darstellung und Kamera)
    z.duck += ((z.schleicht ? 1 : 0) - z.duck) * (1 - Math.exp(-dt * CONFIG.beine.duckRate));
    z.schwimmAnteil += ((z.schwimmt ? 1 : 0) - z.schwimmAnteil) * (1 - Math.exp(-dt * 5));

    // Letzter sicherer Standpunkt am Ufer (für das Zurücksetzen nach dem Untergehen)
    if (aufGelaende && z.amBoden && tiefeHier <= Wa.uferTiefeMax) {
      sicher.x = altX; sicher.z = altZ; sicher.gier = z.gier;
    }
  }

  // Lange Bilder in kurze Teilschritte zerlegen (stabile Kollision)
  function aktualisiere(dt, e, kameraGier, ego) {
    const teile = Math.max(1, Math.ceil(dt / (1 / 45)));
    let gelandet = 0, gesprungen = false, gesperrt = null, sprintLeer = false, gerettet = false;
    for (let i = 0; i < teile; i++) {
      schritt(dt / teile, e, kameraGier, ego);
      e.springen = false;
      gelandet = Math.max(gelandet, z.gelandet);
      gesprungen = gesprungen || z.gesprungen;
      gesperrt = gesperrt || z.gesperrt;
      sprintLeer = sprintLeer || z.sprintLeer;
      gerettet = gerettet || z.gerettet;
    }
    z.gelandet = gelandet; z.gesprungen = gesprungen; z.gesperrt = gesperrt;
    z.sprintLeer = sprintLeer; z.gerettet = gerettet;
    physik.schritt(dt, z.pos);
  }

  return { zustand: z, setze, aktualisiere, last, sicher, pruefeUntergrund };
}
