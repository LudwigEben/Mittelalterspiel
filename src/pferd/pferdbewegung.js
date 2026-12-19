// Bewegung des Pferdes: Tempo je Gangart, Lenken im Bogen (kein Drehen auf der Stelle),
// Steigung und Gefälle, Untergrund, Waten und Schwimmen, Springen, Hindernisse, eigene Ausdauer.
// Die Steuerung entspricht der Figur zu Fuß; ohne Reiter bleibt das Pferd stehen.
import * as THREE from 'three';
import { CONFIG } from '../config.js';
import { klemme, glattstufe, winkelDiff } from '../kern/rauschen.js';
import { hangTempo, hangKosten } from '../physik/hang.js';
import { hyp } from '../kern/mathe.js';
import { stufeNass } from '../umwelt/naesse.js';

export function erzeugePferdbewegung(gelaende, physik, umwelt = null) {
  const griffAuf = (art) => (umwelt ? umwelt.griff(art, nb && nb.art ? nb.film : undefined) : 1);
  const P = CONFIG.pferd, A = P.ausdauer, Wa = P.wasser, SP = P.sprung, U = CONFIG.untergrund, TR = P.treppe;
  // Höhe des Bodens in der Entfernung ab vor (+) oder hinter (−) der Körpermitte, wie sie das Pferd Stufe für
  // Stufe erreicht (jede Stufe höchstens stufeMax): So trägt eine Treppe, ein hoher Block aber nicht.
  function stufenhoehe(x, zz, fx, fz, ab, y) {
    const n = Math.max(1, Math.ceil(Math.abs(ab) / 0.28));
    let h = y;
    for (let i = 1; i <= n; i++) {
      const s = (ab * i) / n;
      h = Math.max(h - TR.abstiegMax, physik.bodenhoehe(x + fx * s, zz + fz * s, h + TR.stufeMax + 0.02, 0));
    }
    return h;
  }
  const maxSteigung = Math.tan((P.maxNeigungGrad * Math.PI) / 180);
  const grenze = gelaende.daten.begehbar;

  const z = {
    pos: new THREE.Vector3(),       // Punkt am Boden unter der Körpermitte
    gier: 0,                        // Blickrichtung (vorn = sin/cos)
    tempo: 0,                       // m/s in Blickrichtung
    drehrate: 0,                    // rad/s
    gang: 'stand',                  // 'stand' | 'schritt' | 'trab' | 'galopp' | 'schwimmen'
    wunsch: 'stand',                // vom Reiter verlangte Gangart
    ausdauer: A.max, ausdauerMax: A.max, erschoepft: false,
    neigung: 0,                     // rad, Körper folgt dem Gelände (positiv = bergab, Nase tiefer)
    sprungY: 0,                     // m, Höhe über dem Boden im Sprung
    springt: false, sprungAnteil: 0,// 0 … 1 Verlauf des Sprungs
    wattiefe: 0, schwimmt: false, schwimmAnteil: 0, wasserY: 0,
    untergrund: 'gras',
    gesperrt: null,                 // 'steil' | 'rand' | null
    blockiert: false,               // steht vor einem Hindernis
    anhalten: false,                // der Reiter will absteigen: zügig bis zum Stand bremsen
    bremsung: 0,                    // m/s², geglättete Verzögerung (Animation)
    griff: 1,                       // Bodenhaftung am Standort (1 = voll)
    steigung: 0,
    galoppLeer: false,              // Galopp endete in diesem Bild, weil die Ausdauer leer ist
    abgesprungen: false, gelandet: false,   // je ein Bild lang
    strecke: 0,
    rueckwaerts: false,             // tritt zurück (figurbezogene Steuerung, Etappe M1); tempo zählt dann rückwärts
  };
  const g = { x: 0, z: 0 }, p = { x: 0, z: 0 };
  let sprung = null;                // { t, dauer, hoehe }
  let artX = Infinity, artZ = Infinity, art = 'gras';
  let wendeSeite = 0;               // gewählte Drehrichtung einer Kehrtwende
  let hoehenVersatz = 0, warAufGelaende = true;   // sichtY − pos.y, klingt nach Stufen ab
  let auslauf = null;               // { v0, t, dauer }: zügiges Auslaufen ohne Bewegungseingabe
  // Dauer des Auslaufens nach dem Tempo: Schritt fast sofort, Trab und Galopp entsprechend länger
  function auslaufDauer(v) {
    const D = P.auslauf;
    if (v <= P.schritt) return D.schritt * Math.max(0.4, v / P.schritt);
    if (v <= P.trab) return D.schritt + (D.trab - D.schritt) * (v - P.schritt) / (P.trab - P.schritt);
    return D.trab + (D.galopp - D.trab) * Math.min(1.2, (v - P.trab) / (P.galopp - P.trab));
  }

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

  function setze(x, zz, gier = 0) {
    z.pos.set(x, gelaende.hoehe(x, zz), zz);
    z.gier = gier; z.tempo = 0; z.drehrate = 0; z.gang = 'stand'; z.wunsch = 'stand';
    z.sprungY = 0; z.springt = false; z.sprungAnteil = 0; sprung = null; z.rueckwaerts = false;
    z.schwimmt = false; z.schwimmAnteil = 0; z.neigung = 0; z.blockiert = false;
    artX = Infinity; auslauf = null; z.bremsung = 0; hoehenVersatz = 0; z.sichtY = z.pos.y; z.aufStufen = false;
    // steht es im tiefen Wasser (geladener Spielstand), schwimmt es sofort
    const tiefe = gelaende.wassertiefe(x, zz);
    if (tiefe >= Wa.schwimmTiefe) { z.schwimmt = true; z.schwimmAnteil = 1; z.wasserY = gelaende.wasserpegel(x, zz); z.pos.y = z.wasserY - Wa.schwimmTiefe; }
  }

  function beginneSprung(hoehe, laenge) {
    const dauer = Math.max(SP.dauerMin, laenge / Math.max(z.tempo, 0.1));
    sprung = { t: 0, dauer, hoehe };
    z.springt = true; z.sprungAnteil = 0; z.abgesprungen = true;
    z.ausdauer = Math.max(0, z.ausdauer - A.sprungKosten);
  }

  // e: { x, y, trab, galopp, springen } oder null (ohne Reiter)
  function schritt(dt, e, kameraGier) {
    z.gesperrt = null; z.galoppLeer = false; z.abgesprungen = false; z.gelandet = false; z.aufStufen = false;
    const fx = Math.sin(z.gier), fz = Math.cos(z.gier);
    const altX = z.pos.x, altZ = z.pos.z;

    // Wunschrichtung relativ zur Kamera
    let wx = 0, wz = 0, staerke = 0;
    if (e) {
      const sg = Math.sin(kameraGier), cg = Math.cos(kameraGier);
      wx = sg * e.y - cg * e.x; wz = cg * e.y + sg * e.x;
      staerke = Math.min(1, hyp(e.x, e.y));
      if (staerke > 0.01) { const l = hyp(wx, wz); wx /= l; wz /= l; }
    }
    // Zurücktreten (Etappe M1): langsam rückwärts, ohne zu lenken; erst aus dem Stand
    const zurueck = !!(e && e.zurueck) && !z.anhalten && !z.schwimmt && !sprung && (z.rueckwaerts || z.tempo < 0.15);
    if (zurueck) { staerke = 0; }
    const lenkt = staerke > 0.01 && !z.anhalten;
    if (z.anhalten) staerke = 0;

    // Wasser am Standort
    const tiefeHier = gelaende.wassertiefe(z.pos.x, z.pos.z);
    if (!z.schwimmt && tiefeHier >= Wa.schwimmTiefe && !sprung) { z.schwimmt = true; z.wasserY = gelaende.wasserpegel(z.pos.x, z.pos.z); }
    z.wattiefe = tiefeHier;

    // Gewünschte Gangart: Schritt bei leichter Auslenkung, Trab bei voller, Galopp über den Sprint-Knopf
    let ziel = 0, werte = U.fest, anteil = 0;
    z.wunsch = 'stand';
    if (lenkt) {
      if (e.galopp && !z.erschoepft && staerke > 0.5) z.wunsch = 'galopp';
      else if (e.trab || (e.galopp && staerke > 0.5)) z.wunsch = 'trab';     // ohne Ausdauer fällt der Galopp auf Trab zurück
      else z.wunsch = 'schritt';
    }
    gelaende.gefaelle(z.pos.x, z.pos.z, g);
    z.steigung = g.x * fx + g.z * fz;
    if (z.schwimmt) {
      z.untergrund = 'wasser'; z.griff = 1;
      if (lenkt) ziel = z.erschoepft ? Wa.erschoepftTempo : Wa.schwimmTempo;
    } else {
      if (z.wunsch === 'galopp') ziel = P.galopp;
      else if (z.wunsch === 'trab') ziel = P.trab;
      else if (z.wunsch === 'schritt') ziel = P.schritt * klemme(staerke / P.trabAbAuslenkung, P.schrittMinAnteil, 1);
      // (eigenes Verhalten ohne Reiter: begrenztes Tempo, etwa der kurze ruhige Trab)
      if (e && e.tempoMax > 0) ziel = Math.min(ziel, e.tempoMax);
      // Untergrund und Hang
      z.untergrund = tiefeHier > 0.03 ? 'flachwasser' : untergrundHier();
      werte = U.arten[z.untergrund] || U.fest;
      anteil = z.untergrund === 'flachwasser' ? Math.min(1, tiefeHier / Wa.schwimmTiefe) : 1;
      // (Mega-Auftrag N2: Matsch und tiefe Pfützen stufen die Werte nach der Nässe an dieser Stelle ein)
      const st = stufeNass(z.untergrund, nb);
      if (st) { werte = st.werte; anteil = st.anteil; }
      z.griff = griffAuf(z.untergrund);
      // (auf dem Gelände wirken Hang und Untergrund, auf Stufen geht es Schritt für Schritt)
      // (vor einer Treppe bremst es rechtzeitig ab: Blick so weit voraus, wie der Bremsweg reicht)
      const voraus = 0.9 + z.tempo * 0.55;
      const aufStufe = Math.abs(z.pos.y - gelaende.hoehe(z.pos.x, z.pos.z)) > 0.03 || Math.abs(stufenhoehe(z.pos.x, z.pos.z, fx, fz, voraus, z.pos.y) - gelaende.hoehe(z.pos.x + fx * voraus, z.pos.z + fz * voraus)) > 0.03;
      if (aufStufe) { ziel = Math.min(ziel, TR.tempo); z.steigung = 0; z.aufStufen = true; }
      else ziel *= hangTempo(z.steigung, P.hang);
      ziel *= 1 - werte.widerstand * anteil * P.untergrund.widerstand;
    }

    // Lenken: in die gewünschte Richtung einlenken. Der Bogen hängt vom Tempo ab;
    // im Stand dreht sich das Pferd nicht, es muss dafür antreten.
    let abweichung = 0;
    if (lenkt && !sprung) {
      abweichung = winkelDiff(z.gier, Math.atan2(wx, wz));
      // Kehrtwende: die einmal gewählte Drehrichtung beibehalten (sonst pendelt sie bei 180° hin und her)
      if (Math.abs(abweichung) > P.kehrtAb) {
        if (!wendeSeite) wendeSeite = Math.sign(abweichung) || 1;
        if (Math.sign(abweichung) !== wendeSeite) abweichung += wendeSeite * 2 * Math.PI;
      } else wendeSeite = 0;
      // (vor einem Hindernis und beim gemächlichen Wenden ohne Reiter dreht es auf engem Raum)
      const fahrt = Math.max(z.tempo, z.blockiert || e.wendeEng ? P.wendeTempoBlockiert : 0);
      // (auf rutschigem Boden werden die Bögen weiter)
      const wMax = Math.min(P.drehMax, fahrt / P.wendeRadiusMin, P.querBeschleunigung * z.griff / Math.max(fahrt, 0.1));
      z.drehrate = klemme(abweichung * P.drehZug, -wMax, wMax);
      // In der engen Wende wird es langsamer (aus dem Galopp heraus bremst es zum Wenden)
      const ab = Math.abs(abweichung);
      if (!z.schwimmt) ziel *= 1 - (1 - P.wendeAnteil) * glattstufe(P.wendeBremsAb, P.wendeBremsBis, ab);
    } else { z.drehrate *= Math.exp(-dt * 8); wendeSeite = 0; }
    // (Mega-Auftrag 7.2: Lenkabsicht −1 … 1, links positiv; Kopf und Hals folgen ihr vor dem Körper)
    z.lenkWunsch = lenkt && !sprung && !zurueck ? klemme(abweichung / P.kopf.lenkVoll, -1, 1) : 0;
    z.gier += z.drehrate * dt;

    // Tempo nähert sich dem Ziel. Ohne Bewegungseingabe läuft das Pferd zügig und ohne Ruck aus:
    // Das Tempo fällt in der vorgesehenen Zeit weich (ohne Sprung in der Verzögerung) auf null.
    const vorher = z.tempo;
    if (zurueck || z.rueckwaerts) {
      // Zurücktreten: langsamer Schritt rückwärts; ohne Eingabe bleibt es gleich stehen
      // (Mega-Auftrag 7.3: weich anfahren und anhalten)
      const SG = CONFIG.steuerung, zielR = zurueck ? SG.pferdRueckwaerts : 0;
      z.tempo += klemme(zielR - z.tempo, -SG.pferdRueckBremsen * dt, SG.pferdRueckAnfahren * dt);
      if (z.tempo <= 0.02 && !zurueck) { z.tempo = 0; z.rueckwaerts = false; } else z.rueckwaerts = true;
      auslauf = null;
    } else if (!sprung) {
      if (ziel === 0 && !z.schwimmt && z.tempo > 0) {
        // (Mega-Auftrag 7.1: am Zügel hält es auf kürzerem Weg an, e.auslaufFaktor)
        if (!auslauf) auslauf = { v0: z.tempo, t: 0, dauer: (auslaufDauer(z.tempo) * ((e && e.auslaufFaktor) || 1)) / Math.max(0.35, z.griff) };
        auslauf.t += dt;
        const u = Math.min(1, auslauf.t / auslauf.dauer);
        z.tempo = Math.min(z.tempo, auslauf.v0 * (1 - u * u * (3 - 2 * u)));
        if (u >= 1 || z.tempo < 0.02) { z.tempo = 0; auslauf = null; }
      } else {
        auslauf = null;
        const rate = z.schwimmt ? 1.6 : (ziel > z.tempo ? P.beschleunigung : P.bremsen) * z.griff;
        const dv = ziel - z.tempo;
        z.tempo += klemme(dv, -rate * dt, rate * dt);
        if (z.tempo < 0.02 && ziel === 0) z.tempo = 0;
      }
    }
    // (Verzögerung in m/s², geglättet: für die Ausgleichsbewegung von Kopf und Hals)
    z.bremsung += (Math.max(0, (vorher - z.tempo) / dt) - z.bremsung) * Math.min(1, dt * 12);

    // Springen: von selbst vor niedrigen Hindernissen im Trab und Galopp, sonst über den Springen-Knopf
    if (!sprung && !z.schwimmt && z.tempo >= SP.tempoMin && tiefeHier < 0.5) {
      const weit = Math.max(SP.vorausMin, z.tempo * SP.vorausSek) + P.kreisAbstand;
      // drei Strahlen: Mitte und beide Schultern
      let h = null;
      for (const seite of [0, -0.3, 0.3]) {
        const q = physik.hindernisVoraus(z.pos.x + fz * seite, z.pos.z - fx * seite, fx, fz, weit, z.pos.y, SP.stufe);
        if (q && (!h || q.abstand < h.abstand || (Math.abs(q.abstand - h.abstand) < 0.3 && q.hoehe > h.hoehe))) h = q;
      }
      // (eine Treppe ist kein Hindernis zum Überspringen: Sie wird Stufe für Stufe begangen)
      if (h && stufenhoehe(z.pos.x, z.pos.z, fx, fz, h.abstand + 0.2, z.pos.y) >= z.pos.y + h.hoehe - 0.06) { h = null; z.aufStufen = true; }
      if (h && !h.rund && h.hoehe <= SP.hoeheMax && h.tiefe <= SP.tiefeMax) {
        const laenge = Math.max(h.tiefe + 2 * SP.rand + 2 * P.kreisAbstand, z.tempo * SP.dauerMin);
        const mitte = h.abstand + h.tiefe / 2;
        // Landung muss frei sein
        const lx2 = z.pos.x + fx * (mitte + h.tiefe / 2 + SP.landeFrei), lz2 = z.pos.z + fz * (mitte + h.tiefe / 2 + SP.landeFrei);
        const frei = !physik.blockiert(lx2, lz2, gelaende.hoehe(lx2, lz2), 0.3) && gelaende.wassertiefe(lx2, lz2) < Wa.schwimmTiefe;
        if (frei && mitte <= laenge / 2) beginneSprung(h.hoehe + SP.freiraum, laenge);
      } else if (e && e.springen && (!h || h.abstand > 1.5)) {
        beginneSprung(SP.hoeheKnopf, Math.max(2 * SP.rand + 2 * P.kreisAbstand, z.tempo * SP.dauerMin));
      }
    }
    if (sprung) {
      sprung.t += dt;
      const u = Math.min(1, sprung.t / sprung.dauer);
      z.sprungY = 4 * sprung.hoehe * u * (1 - u);
      z.sprungAnteil = u;
      if (u >= 1) { sprung = null; z.springt = false; z.sprungY = 0; z.sprungAnteil = 0; z.gelandet = true; }
    }

    // Bewegung in Blickrichtung (beim Zurücktreten entgegen)
    const rich = z.rueckwaerts ? -1 : 1;
    let nx = z.pos.x + fx * z.tempo * dt * rich, nz = z.pos.z + fz * z.tempo * dt * rich;

    // Zu steile Hänge sind nicht begehbar
    if (!z.schwimmt && !sprung && z.tempo > 0) {
      const vx = nx + fx * P.kreisAbstand * rich, vz = nz + fz * P.kreisAbstand * rich;
      gelaende.gefaelle(vx, vz, g);
      const n = hyp(g.x, g.z);
      if (n > maxSteigung && (g.x * fx + g.z * fz) * rich > 0) { nx = z.pos.x; nz = z.pos.z; z.gesperrt = 'steil'; }
    }
    // Rand des Geländes
    const rand = grenze - P.kreisAbstand;
    if (Math.abs(nx) > rand) { nx = Math.sign(nx) * rand; z.gesperrt = 'rand'; }
    if (Math.abs(nz) > rand) { nz = Math.sign(nz) * rand; z.gesperrt = 'rand'; }

    // Hindernisse: zwei Kreise (Brust und Kruppe). Im Sprung blocken nur hohe Hindernisse.
    // (auf Treppen steht die Brust höher als die Körpermitte: Jeder Kreis rechnet mit seiner eigenen Standhöhe)
    const stufe = sprung ? SP.hoeheMax + 0.1 : SP.stufe;
    let schubX = 0, schubZ = 0;
    for (const ab of [P.kreisAbstand, -P.kreisAbstand]) {
      p.x = nx + schubX + fx * ab; p.z = nz + schubZ + fz * ab;
      const x0 = p.x, z0 = p.z;
      // (maßgeblich ist der Boden an der Vorderkante des Kreises: Er überdeckt auf einer Treppe mehrere Stufen)
      const fussY = sprung || z.schwimmt ? z.pos.y : Math.max(z.pos.y, stufenhoehe(nx, nz, fx, fz, ab + P.radius, z.pos.y));
      if (physik.loeseSeitlich(p, P.radius, fussY, fussY + P.widerrist + 0.3, stufe, null)) { schubX += p.x - x0; schubZ += p.z - z0; }
    }
    nx += schubX; nz += schubZ;
    // Kanten, die höher sind als eine Stufe, betritt es nicht (kein Sturz von Podesten)
    if (!sprung && !z.schwimmt) {
      const unten = physik.bodenhoehe(nx, nz, z.pos.y + TR.stufeMax + 0.02, 0);
      if (unten < z.pos.y - TR.abstiegMax) { nx = z.pos.x; nz = z.pos.z; z.gesperrt = 'kante'; }
    }

    // Wie weit kam es tatsächlich voran? Vor einem Hindernis bleibt es stehen, statt hineinzulaufen.
    const soll = z.tempo * dt, ist = ((nx - altX) * fx + (nz - altZ) * fz) * rich;
    z.blockiert = soll > 1e-5 && (ist < soll * 0.5 || z.gesperrt !== null);
    if (z.blockiert) z.tempo = Math.min(z.tempo, Math.max(0, ist) / dt + 0.4);
    z.pos.x = nx; z.pos.z = nz;

    // Höhe: Gelände und begehbare Stufen, im tiefen Wasser schwimmend
    const altY = z.pos.y;
    const boden = sprung || z.schwimmt ? gelaende.hoehe(nx, nz) : physik.bodenhoehe(nx, nz, z.pos.y + TR.stufeMax + 0.02, 0);
    if (z.schwimmt) {
      const t2 = gelaende.wassertiefe(nx, nz);
      if (t2 < Wa.schwimmTiefe - Wa.schwimmHysterese) { z.schwimmt = false; z.pos.y = boden; }
      else { z.wasserY = gelaende.wasserpegel(nx, nz); z.pos.y = Math.max(boden, z.wasserY - Wa.schwimmTiefe); }
    } else z.pos.y = boden;
    z.schwimmAnteil += ((z.schwimmt ? 1 : 0) - z.schwimmAnteil) * (1 - Math.exp(-dt * 3));
    // Stufen: Die gezeichnete Höhe folgt weich (kein Rucken des Körpers von Stufe zu Stufe)
    const aufGelaende = Math.abs(z.pos.y - gelaende.hoehe(nx, nz)) < 0.001;
    if ((!aufGelaende || !warAufGelaende) && !sprung && !z.schwimmt) hoehenVersatz -= z.pos.y - altY;
    warAufGelaende = aufGelaende;
    hoehenVersatz = klemme(hoehenVersatz * Math.exp(-dt * TR.glaetten), -0.5, 0.5);
    z.sichtY = z.pos.y + hoehenVersatz;

    // Körperneigung mit dem Gelände bzw. der Treppe (vorn und hinten abgetastet)
    const hv = Math.max(sprung || z.schwimmt ? gelaende.hoehe(nx + fx * 0.6, nz + fz * 0.6) : stufenhoehe(nx, nz, fx, fz, 0.6, z.pos.y), z.pos.y - 0.4);
    const hh = Math.max(sprung || z.schwimmt ? gelaende.hoehe(nx - fx * 0.6, nz - fz * 0.6) : stufenhoehe(nx, nz, fx, fz, -0.6, z.pos.y), z.pos.y - 0.4);
    const nz2 = z.schwimmt ? 0 : -Math.atan2(hv - hh, 1.2);
    z.neigung += (nz2 - z.neigung) * (1 - Math.exp(-dt * 8));

    // Gangart nach dem tatsächlichen Tempo
    const v = z.tempo;
    z.gang = z.schwimmt ? 'schwimmen' : v < 0.1 ? 'stand' : z.rueckwaerts || v < (P.schritt + P.trab) / 2 ? 'schritt' : v < (P.trab + P.galopp) / 2 ? 'trab' : 'galopp';
    z.strecke += hyp(z.pos.x - altX, z.pos.z - altZ);

    // Ausdauer: Schritt und Trab kosten nichts, nur Galopp (bergauf mehr), schwieriger Untergrund und Schwimmen
    let kosten = 0;
    if (z.schwimmt) kosten = z.erschoepft ? 0 : A.schwimmProSek;
    else if (v > 0.5) {
      if (z.wunsch === 'galopp' && v > P.trab) kosten += A.galoppProSek * hangKosten(z.steigung, P.hang) + werte.ausdauerLaufen * anteil * P.untergrund.galoppKosten;
      else if (v > (P.schritt + P.trab) / 2) kosten += werte.ausdauerLaufen * anteil * P.untergrund.trabKosten;
    }
    if (kosten > 0) z.ausdauer -= kosten * dt;
    else if (!z.schwimmt) z.ausdauer += (v < 0.2 ? A.erholungStand : z.gang === 'schritt' ? A.erholungSchritt : A.erholungTrab) * dt;
    z.ausdauer = klemme(z.ausdauer, 0, z.ausdauerMax);
    if (z.ausdauer <= 0) {
      if (!z.erschoepft && z.wunsch === 'galopp') z.galoppLeer = true;
      z.erschoepft = true;
    } else if (z.erschoepft && z.ausdauer >= A.galoppAb) z.erschoepft = false;
  }

  // Lange Bilder in kurze Teilschritte zerlegen
  function aktualisiere(dt, e, kameraGier) {
    const teile = Math.max(1, Math.ceil(dt / (1 / 45)));
    let leer = false, ab = false, gelandet = false, gesperrt = null;
    for (let i = 0; i < teile; i++) {
      schritt(dt / teile, e, kameraGier);
      if (e) e.springen = false;
      leer = leer || z.galoppLeer; ab = ab || z.abgesprungen; gelandet = gelandet || z.gelandet; gesperrt = gesperrt || z.gesperrt;
    }
    z.galoppLeer = leer; z.abgesprungen = ab; z.gelandet = gelandet; z.gesperrt = gesperrt;
  }

  // Für später (Stufe 8 und danach): das Pferd herbeirufen. Noch ohne Umsetzung.
  function rufe(/* zielX, zielZ */) { return false; }

  return { zustand: z, setze, aktualisiere, rufe, pruefeUntergrund() { artX = Infinity; } };
}
