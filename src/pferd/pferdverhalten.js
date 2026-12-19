// Verhalten des Pferdes ohne Reiter: Es steht nicht starr, sondern grast auf der Wiese, geht
// gelegentlich zum Wasser und trinkt, schaut sich im Wald um und wandert im gemächlichen Schritt
// (selten in kurzem ruhigem Trab) in einem eng begrenzten Areal um die Stelle, an der der Reiter
// abgestiegen ist. Es verlässt das Areal nie und meidet unbegehbares Gelände und tiefes Wasser.
// Tritt der Spieler zum Aufsitzen heran, bleibt es ruhig stehen.
import { CONFIG } from '../config.js';
import { zufallsgenerator, winkelDiff, klemme } from '../kern/rauschen.js';
import { hyp } from '../kern/mathe.js';

// maul(): Lage der Maulspitze in der Welt (aus der Animation, für das Eintauchen beim Trinken)
// trog: Tröge im Dorf (Etappe M5): wasser(x, z, rand) Höhe der Wasserfläche an dieser Stelle (-Infinity: keiner),
// nah(x, z, r) nächster Punkt einer Wasserfläche im Umkreis r ({ x, z, y } oder null)
export function erzeugePferdverhalten({ bewegung, gelaende, physik, maul = null, trog: troege = null }) {
  const P = CONFIG.pferd, V = P.verhalten, R = CONFIG.pferdruf;
  const pz = bewegung.zustand;
  const rnd = zufallsgenerator(4711);
  const zwischen = ([a, b]) => a + rnd() * (b - a);
  const maxSteigung = Math.tan((P.maxNeigungGrad * Math.PI) / 180) * 0.8;
  const grenze = gelaende.daten.begehbar - P.kreisAbstand - 1;

  const z = {
    art: 'stehen',            // 'stehen' | 'grasen' | 'umsehen' | 'wandern' | 'zurTraenke' | 'trinken'
    mitte: { x: 0, z: 0 },    // Mittelpunkt des Areals
    radius: V.radius,
    angebunden: false,        // am Anbindebalken (Experiment, Etappe E9): Es geht zum Standplatz und bleibt dort stehen
    platz: null,              // { x, z, bx, bz }: Standplatz und Punkt am Balken, solange es angebunden ist
    steht: false,             // angebunden und am Standplatz angekommen
    gabe: 0,                  // s: Es senkt den Kopf zur Hand (Füttern)
    an: true,                 // Verhalten eingeschaltet (für Tests abschaltbar)
    aktiv: false,             // wird gerade berechnet (nur in der Nähe des Spielers)
    kopfTief: 0, blick: 0, kauen: 0, wachsam: false,   // Vorgaben für die Animation
    ziel: { x: 0, z: 0 }, trab: 0,
    traenke: null,            // { x, z }: flache Stelle am Wasser innerhalb des Areals
    wechsel: 0,               // Zahl der Verhaltenswechsel (Tests)
    // Trinken (Etappe M5): Höhe, auf die die Animation die Maulspitze führt (null: frei), Phase und Zahl der Züge
    tauchZiel: null, trinkPhase: null, trinkRunden: 0, trinkUhr: 0, tauchTiefe: 0.13, getaucht: 0,
  };
  const eingabe = { x: 0, y: 0, trab: false, galopp: false, springen: false, tempoMax: 0, wendeEng: false, auslaufFaktor: 1, zurueck: false };
  const g = { x: 0, z: 0 };
  let dauer = 4, blickUhr = 0, fest = 0, seitTrinken = 0;

  // Darf das Pferd an dieser Stelle stehen? (im Areal, nicht zu steil, kein tiefes Wasser, kein Hindernis)
  function begehbar(x, zz, wasserMax = V.wasserMax) {
    if (hyp(x - z.mitte.x, zz - z.mitte.z) > z.radius - V.rand) return false;
    return stelleFrei(x, zz, wasserMax);
  }
  // (ohne Rücksicht auf das Areal: für den Weg zum Spieler nach einem Pfiff)
  function stelleFrei(x, zz, wasserMax = V.wasserMax) {
    if (Math.abs(x) > grenze || Math.abs(zz) > grenze) return false;
    if (gelaende.wassertiefe(x, zz) > wasserMax) return false;
    gelaende.gefaelle(x, zz, g);
    if (hyp(g.x, g.z) > maxSteigung) return false;
    return !physik.blockiert(x, zz, gelaende.hoehe(x, zz), P.radius + 0.3);
  }
  function wegFrei(x0, z0, x1, z1) {
    const n = Math.max(1, Math.ceil(hyp(x1 - x0, z1 - z0) / 0.7));
    for (let i = 1; i <= n; i++) if (!begehbar(x0 + ((x1 - x0) * i) / n, z0 + ((z1 - z0) * i) / n)) return false;
    return true;
  }
  // Flache Stelle am Wasser im Areal suchen (einmal je Areal)
  function sucheTraenke() {
    z.traenke = null;
    let beste = Infinity;
    for (let r = 0; r <= z.radius - V.rand; r += 0.5) {
      for (let i = 0; i < (r ? 28 : 1); i++) {
        const w = (i / 28) * Math.PI * 2, x = z.mitte.x + Math.sin(w) * r, zz = z.mitte.z + Math.cos(w) * r;
        const t = gelaende.wassertiefe(x, zz);
        if (t < V.trinkTiefe[0] || t > V.trinkTiefe[1] || !begehbar(x, zz)) continue;
        if (r < beste) { beste = r; z.traenke = { x, z: zz }; }
      }
      if (z.traenke) return;
    }
  }

  // Steht das Pferd am oder im flachen Wasser (Wasser am Maul oder an den Hufen)?
  function amWasser() {
    const x = pz.pos.x + Math.sin(pz.gier) * 1.1, zz = pz.pos.z + Math.cos(pz.gier) * 1.1;
    return pz.wattiefe > 0.03 || gelaende.wassertiefe(x, zz) > 0.03;
  }
  // Steht es zu tief im Wasser (etwa nach dem Absteigen in der Furt), sucht es die nächste flache Stelle
  function zumFlachen() {
    let beste = null, weit = Infinity;
    for (let r = 1; r <= z.radius + 8 && !beste; r += 1) {
      for (let i = 0; i < 20; i++) {
        const w = (i / 20) * Math.PI * 2, x = pz.pos.x + Math.sin(w) * r, zz = pz.pos.z + Math.cos(w) * r;
        if (gelaende.wassertiefe(x, zz) > V.trinkTiefe[1] * 0.6 || Math.abs(x) > grenze || Math.abs(zz) > grenze || physik.blockiert(x, zz, gelaende.hoehe(x, zz), P.radius + 0.3)) continue;
        // der Weg dorthin darf nicht durch Schwimmtiefe führen
        let ok = true;
        for (let k = 1; k < 6 && ok; k++) ok = gelaende.wassertiefe(pz.pos.x + (x - pz.pos.x) * k / 6, pz.pos.z + (zz - pz.pos.z) * k / 6) < P.wasser.schwimmTiefe - 0.2;
        const d = hyp(x - z.mitte.x, zz - z.mitte.z);
        if (ok && d < weit) { weit = d; beste = { x, z: zz }; }
      }
    }
    if (!beste) return false;
    // (liegt die Stelle außerhalb des Areals, zieht das Areal dorthin um)
    if (weit > z.radius - V.rand) { z.mitte.x = beste.x; z.mitte.z = beste.z; sucheTraenke(); }
    z.ziel.x = beste.x; z.ziel.z = beste.z;
    waehle('wandern', V.wandernMax); z.ausWasser = true;
    return true;
  }

  function waehle(art, d) {
    if (art !== z.art) z.wechsel++;
    z.art = art; dauer = d; fest = 0; z.trab = 0; z.ausWasser = false;
    // (Trinken: erst den Kopf senken, dann mehrmals eintauchen; es endet nach den Zügen, nicht nach der Zeit)
    if (art === 'trinken') { z.trinkPhase = 'senken'; z.trinkUhr = 1.4; z.trinkRunden = Math.round(zwischen([V.tauchRunden[0] - 0.49, V.tauchRunden[1] + 0.49])); z.nachruecken = 0; }
    else { z.trinkPhase = null; z.tauchZiel = null; }
  }
  function wandere() {
    for (let i = 0; i < 10; i++) {
      const w = rnd() * Math.PI * 2, r = Math.sqrt(rnd()) * z.radius * V.zielAnteil;
      const x = z.mitte.x + Math.sin(w) * r, zz = z.mitte.z + Math.cos(w) * r;
      if (hyp(x - pz.pos.x, zz - pz.pos.z) < 2 || !begehbar(x, zz) || !wegFrei(pz.pos.x, pz.pos.z, x, zz)) continue;
      z.ziel.x = x; z.ziel.z = zz;
      waehle('wandern', V.wandernMax);
      if (rnd() < V.trabAnteil) z.trab = zwischen(V.trabSek);
      return true;
    }
    return false;
  }
  // Nächstes Verhalten nach der Umgebung: Wiese (grasen), Wald (umsehen), Wasser im Areal (trinken)
  function naechstes() {
    const art = gelaende.untergrund(pz.pos.x, pz.pos.z), r = rnd();
    if (pz.wattiefe > V.wasserMax && zumFlachen()) return null;
    // am Ufer oder im flachen Wasser senkt es meist den Kopf und trinkt
    if (amWasser() && seitTrinken > V.trinkenPause && rnd() < V.trinkenAmWasser) return waehle('trinken', zwischen(V.trinken));
    if (art === 'waldboden') {
      if (r < V.wald.umsehen) return waehle('umsehen', zwischen(V.umsehen));
      if (r < V.wald.umsehen + V.wald.wandern && wandere()) return null;
      return waehle('stehen', zwischen(V.stehen));
    }
    const A = V.anteile;
    // (liegt Wasser im Areal, trinkt es gelegentlich, spätestens nach einer Weile)
    if (z.traenke && (r < A.trinken || seitTrinken > V.trinkenSpaetestens) && wegFrei(pz.pos.x, pz.pos.z, z.traenke.x, z.traenke.z)) {
      z.ziel.x = z.traenke.x; z.ziel.z = z.traenke.z;
      return waehle('zurTraenke', V.wandernMax);
    }
    if (r < A.trinken + A.grasen && art === 'gras') return waehle('grasen', zwischen(V.grasen));
    if (r < A.trinken + A.grasen + A.wandern && wandere()) return null;
    return waehle(rnd() < 0.3 ? 'umsehen' : 'stehen', zwischen(V.stehen));
  }

  function ruhe() { z.kopfTief = 0; z.blick = 0; z.kauen = 0; z.wachsam = false; z.tauchZiel = null; }

  // Trinken (Etappe M5): Es taucht das Maul zwei- bis fünfmal ein Fünftel bis ein Viertel des Kopfes tief ins Wasser,
  // je zwei bis drei Sekunden; dazwischen hebt es den Kopf ein wenig. Danach grast es (auf Wiese) oder steht.
  // Trinken am Trog (Etappe M5): Die Wasserfläche liegt in halber Höhe; das Pferd wendet sich ihr zu und tritt heran
  let stockt = 0;
  function trinke(dt) {
    const m = maul ? maul() : null, fx = Math.sin(pz.gier), fz = Math.cos(pz.gier);
    const mx = m ? m.x : pz.pos.x + fx * 1.2, mz = m ? m.z : pz.pos.z + fz * 1.2;
    let pegel = gelaende.wasserpegel(mx, mz);
    if (pegel === -Infinity) pegel = gelaende.wasserpegel(pz.pos.x + fx * 1.3, pz.pos.z + fz * 1.3);
    const trog = pegel === -Infinity && troege ? troege.nah(pz.pos.x, pz.pos.z, 3.4) : null;
    if (trog) pegel = trog.y;
    // (kein Wasser vor dem Maul: Kopf gesenkt, ohne Eintauchen, so lange wie bisher)
    if (pegel === -Infinity) { z.tauchZiel = null; return null; }
    dauer = Math.max(dauer, 1);       // (am Gewässer endet das Trinken nach den Zügen, nicht nach der Zeit)
    // Reicht das gesenkte Maul noch nicht ins Wasser, tritt es langsam näher heran (höchstens gut einen Meter)
    // (nur vor dem ersten Eintauchen; maßgeblich ist, wo das Maul bei ganz gesenktem Kopf sein wird: maulVor m vor dem
    // Pferd, denn beim Senken wandert es zum Körper hin; am Trog bleibt der Kopf höher und das Maul weiter vorn)
    const vor = trog ? V.maulVorTrog : V.maulVor, nachMax = trog ? V.nachrueckenTrog : V.nachrueckenMax;
    const tiefeVorn = trog ? (troege.wasser(pz.pos.x + fx * vor, pz.pos.z + fz * vor, 0.08) > -Infinity ? 1 : 0) : gelaende.wassertiefe(pz.pos.x + fx * vor, pz.pos.z + fz * vor);
    if (z.trinkPhase === 'senken' && z.nachruecken < nachMax && tiefeVorn >= V.maulTiefeMin) z.nachruecken = nachMax;
    if (z.trinkPhase === 'senken' && tiefeVorn < V.maulTiefeMin && z.nachruecken < nachMax) {
      const vx = pz.pos.x + fx * 0.5, vz = pz.pos.z + fz * 0.5;
      // (am Trog: heran, bis es nicht weitergeht; der Trog selbst hält es auf)
      stockt = pz.tempo < 0.04 && z.nachruecken > 0.05 ? stockt + dt : 0;
      if (trog ? stockt < 0.8 : begehbar(vx, vz, V.trinkTiefe[1] + 0.1)) {
        z.nachruecken += Math.max(0.05, pz.tempo) * dt; z.tauchZiel = pegel + 0.1; z.kopfTief = 0.75; z.trinkUhr = Math.max(z.trinkUhr, 0.6);
        const e = eingabe;
        // (zum Trog hin gewendet; sonst geradeaus)
        let rx = fx, rz = fz;
        if (trog) { const dx = trog.x - pz.pos.x, dz = trog.z - pz.pos.z, n = Math.max(hyp(dx, dz), 0.01); rx = dx / n; rz = dz / n; }
        e.x = -rx * V.auslenkung; e.y = rz * V.auslenkung; e.trab = false; e.galopp = false; e.springen = false; e.wendeEng = !!trog; e.tempoMax = V.nachrueckenTempo;
        return e;
      }
      z.nachruecken = nachMax;   // (kein Platz: dann so, wie es steht)
    }
    z.trinkUhr -= dt;
    if (z.trinkPhase === 'senken') {
      z.tauchZiel = pegel + 0.06;
      if (z.trinkUhr <= 0) { z.trinkPhase = 'tauchen'; z.trinkUhr = zwischen(V.tauchSek); z.tauchTiefe = zwischen(V.tauchTiefe); }
    } else if (z.trinkPhase === 'tauchen') {
      z.tauchZiel = pegel - z.tauchTiefe; z.kauen = 0.5;
      if (m && m.y < pegel - 0.05) z.getaucht += dt;
      if (z.trinkUhr <= 0) {
        z.trinkRunden--;
        if (z.trinkRunden <= 0) {
          const art = gelaende.untergrund(pz.pos.x, pz.pos.z);
          waehle(art === 'gras' ? 'grasen' : 'stehen', zwischen(art === 'gras' ? V.grasen : V.stehen));
          return null;
        }
        z.trinkPhase = 'heben'; z.trinkUhr = zwischen(V.tauchPause);
      }
    } else if (z.trinkPhase === 'heben') {
      z.tauchZiel = pegel + 0.14; z.kopfTief = 0.9; z.kauen = 1;
      if (z.trinkUhr <= 0) { z.trinkPhase = 'tauchen'; z.trinkUhr = zwischen(V.tauchSek); z.tauchTiefe = zwischen(V.tauchTiefe); }
    }
    return null;
  }

  // Mittelpunkt des Areals setzen (Ausgangsposition, Ort des Absteigens, geladener Spielstand)
  function setzeMitte(x, zz) {
    z.mitte.x = x; z.mitte.z = zz;
    sucheTraenke();
    ruhe();
    seitTrinken = Math.max(seitTrinken, V.trinkenSpaetestens - (Array.isArray(V.trinkenNachAbsteigen) ? zwischen(V.trinkenNachAbsteigen) : V.trinkenNachAbsteigen));
    waehle('stehen', zwischen(V.stehen) * 0.6);
  }

  // --- Experiment (Etappe E9): rufen und anbinden ---
  // Pfiff: Kommt das Pferd? 'ok' | 'angebunden' | 'fern' (außer Hörweite) | 'weg' (kein freier Weg) | 'nah'
  function pruefeRuf(figurPos) {
    if (z.angebunden) return 'angebunden';
    if (z.gefuehrt) return 'nah';
    const dx = figurPos.x - pz.pos.x, dz = figurPos.z - pz.pos.z, d = hyp(dx, dz);
    if (d > R.hoerweite) return 'fern';
    if (d < R.ankunft + 0.5) return 'nah';
    if (pz.schwimmt) return 'weg';
    // gerader Weg bis kurz vor die Figur: kein tiefes Wasser, kein Steilhang, kein Hindernis
    const n = Math.ceil((d - R.ankunft) / 0.8);
    for (let i = 2; i <= n; i++) { const t = (i * 0.8) / d; if (!stelleFrei(pz.pos.x + dx * t, pz.pos.z + dz * t, R.wasserMax)) return 'weg'; }
    return 'ok';
  }
  function rufe(figurPos) {
    const e = pruefeRuf(figurPos);
    if (e === 'ok') { waehle('kommt', R.hoechstSek); z.kam = false; }
    return e;
  }
  // Anbinden: platz = { x, z, bx, bz } (Standplatz, Punkt am Balken) oder null zum Losbinden
  function binde(platz) {
    if (!platz && !z.angebunden) return;      // (nichts zu lösen: Der Zufall des Verhaltens bleibt unberührt)
    z.angebunden = !!platz; z.platz = platz || null; z.steht = false;
    if (platz) { waehle('stehen', R.bindeSek); z.steht = hyp(platz.x - pz.pos.x, platz.z - pz.pos.z) < 0.6; }
    else { setzeMitte(pz.pos.x, pz.pos.z); }
  }
  function fuettere(sek) { z.gabe = Math.max(z.gabe, sek); }
  // Am Zügel geführt (Etappe M3; Mega-Auftrag 7.1): Die Figur geht links neben dem Kopf des Pferdes (Kopf auf Höhe ihrer
  // Schulter, Seitenabstand F.seite), das Pferd geht immer neben ihr her: im Schritt, läuft sie schneller, im Trab; es
  // hält, wenn sie hält, und beschreibt in Kurven einen Bogen (es zielt auf einen Punkt voraus auf der Bahn seines
  // Platzes). Nach dem Nehmen der Zügel steht es zuerst und wendet nur den Kopf (F.anlauf s), dann nimmt es seinen Platz
  // ein. Wo es nicht hinkann (Hindernis, Tür, zu steil, tiefes Wasser), bleibt es ruhig stehen. Rückwärts geht es am Zügel
  // nicht.
  let fuehrZeit = 0, fGier = null, warten = 0;
  const fAlt = { x: 0, z: 0, da: false };
  function fuehre(an) {
    if (!!an === !!z.gefuehrt) return;
    z.gefuehrt = !!an; fuehrZeit = 0; fGier = null; fAlt.da = false; warten = 0; z.platz = null;
    if (!an) setzeMitte(pz.pos.x, pz.pos.z);
  }
  function amZuegel(dt, figurPos) {
    const F = CONFIG.fuehren;
    z.aktiv = true; z.kopfTief = 0; z.kauen = 0; z.wachsam = false;
    if (pz.schwimmt || pz.springt) return null;
    fuehrZeit += dt;
    // Gehrichtung der Figur aus ihrer Bewegung (steht sie, bleibt die letzte; zu Beginn die des Pferdes)
    if (!fAlt.da) { fAlt.x = figurPos.x; fAlt.z = figurPos.z; fAlt.da = true; }
    const vx = (figurPos.x - fAlt.x) / Math.max(dt, 1e-3), vz = (figurPos.z - fAlt.z) / Math.max(dt, 1e-3);
    fAlt.x = figurPos.x; fAlt.z = figurPos.z;
    const vf = hyp(vx, vz);
    if (fGier === null) fGier = pz.gier;
    if (vf > 0.3) fGier += winkelDiff(fGier, Math.atan2(vx, vz)) * (1 - Math.exp(-dt * 6));
    const ux = Math.sin(fGier), uz = Math.cos(fGier), rx = -Math.cos(fGier), rz = Math.sin(fGier);
    // Platz: der Kopfpunkt rechts neben der Figur, die Mitte des Pferdes dahinter
    const cx = figurPos.x + rx * F.seite + ux * (F.kopfVor - F.kopfAbstand), cz = figurPos.z + rz * F.seite + uz * (F.kopfVor - F.kopfAbstand);
    z.platz = { x: cx, z: cz, gier: fGier };
    const ex = cx - pz.pos.x, ez = cz - pz.pos.z, d = hyp(ex, ez);
    const laengs = ex * Math.sin(pz.gier) + ez * Math.cos(pz.gier);
    const e = eingabe;
    e.trab = false; e.galopp = false; e.wendeEng = false; e.zurueck = false; e.auslaufFaktor = F.auslauf;
    // (stehen: keine Richtung, aber der kürzere Auslauf)
    const halt = () => { e.x = 0; e.y = 0; e.tempoMax = 0; return e; };
    // Kopf: zur Figur, solange es steht; im Gehen in die Richtung, in die es geht
    const bx = figurPos.x - pz.pos.x, bz = figurPos.z - pz.pos.z;
    const zurFigur = winkelDiff(pz.gier, Math.atan2(bx, bz));
    // Anlauf: stehen und nur den Kopf wenden
    if (fuehrZeit < F.anlauf) { z.blick = klemme(-zurFigur / F.kopfWinkel, -1, 1) * 0.7; return halt(); }
    // steht die Figur und das Pferd ist an seinem Platz: stehen
    if (vf < 0.25 && d < F.platzNah) { z.blick = klemme(-zurFigur / F.kopfWinkel, -1, 1) * 0.4; return halt(); }
    // Tempo: das der Figur, dazu der Rückstand längs (vor seinem Platz langsamer, nie rückwärts)
    const v = klemme(vf + laengs * F.nachziehen, 0, R.trabTempo);
    // kommt es nicht an seinen Platz (Hindernis, Tür, Hang, Wasser): ruhig stehen bleiben
    const frei = stelleFrei(cx, cz, R.wasserMax);
    warten = !frei || pz.blockiert ? warten + dt : Math.max(0, warten - dt * 2);
    if (warten > 0.3 || v < 0.1) { z.blick = klemme(-zurFigur / F.kopfWinkel, -1, 1) * 0.6; return halt(); }
    // Richtung: auf einen Punkt voraus auf der Bahn des Platzes
    const vor = F.voraus + v * 0.4;
    const px = cx + ux * vor - pz.pos.x, pq = cz + uz * vor - pz.pos.z, pd = hyp(px, pq) || 1;
    const dw = winkelDiff(pz.gier, Math.atan2(px, pq));
    z.blick = klemme(-dw / F.kopfWinkel, -1, 1) * 0.85;
    e.x = -px / pd; e.y = pq / pd;
    e.wendeEng = Math.abs(dw) > V.wendeAb;
    e.trab = !e.wendeEng && v > P.schritt * 1.05;
    e.tempoMax = e.wendeEng ? Math.max(F.wendeTempo, Math.min(v, P.schritt)) : Math.max(0.3, v);
    return e;
  }
  // Geführte Bewegung: zum Standplatz am Balken bzw. im Trab zur Figur. Liefert die Eingabe oder null.
  function gefuehrt(dt, figurPos, zuFuss, abstand) {
    ruhe();
    z.aktiv = z.an;
    if (!z.an || pz.schwimmt || pz.springt) return null;
    const e = eingabe;
    e.trab = false; e.galopp = false; e.wendeEng = false; e.auslaufFaktor = 1;
    dauer -= dt;
    if (z.angebunden) {
      // am Balken: ruhig stehen, gelegentlich den Kopf wenden
      const p = z.platz;
      if (z.steht) { blickUhr -= dt; if (blickUhr <= 0) { blickUhr = zwischen(V.blickWechsel) * 2; z.blick = (rnd() * 2 - 1) * 0.35; } return null; }
      const dx = p.x - pz.pos.x, dz = p.z - pz.pos.z, d = hyp(dx, dz);
      if (d < 0.45 || z.dreht) {
        // angekommen: gemächlich zum Balken wenden
        const bx = p.bx - pz.pos.x, bz = p.bz - pz.pos.z, bd = hyp(bx, bz) || 1;
        z.dreht = true;
        if (Math.abs(winkelDiff(pz.gier, Math.atan2(bx, bz))) < 0.35 || bd < R.balkenNah || dauer <= 0) { z.steht = true; z.dreht = false; return null; }
        e.x = (-bx / bd) * V.auslenkung; e.y = (bz / bd) * V.auslenkung; e.tempoMax = V.wendeTempo; e.wendeEng = true;
        return e;
      }
      if (dauer <= 0 || pz.blockiert) fest += dt;
      if (fest > 1.2 || dauer <= -4) { z.steht = true; return null; }
      e.x = (-dx / d) * V.auslenkung; e.y = (dz / d) * V.auslenkung;
      e.wendeEng = Math.abs(winkelDiff(pz.gier, Math.atan2(dx, dz))) > V.wendeAb;
      e.tempoMax = e.wendeEng ? V.wendeTempo : Math.min(V.schrittTempo * 1.2, Math.max(0.35, d * 1.2));
      return e;
    }
    // gerufen: im Trab zur Figur, kurz vor ihr anhalten
    const dx = figurPos.x - pz.pos.x, dz = figurPos.z - pz.pos.z;
    const fx = Math.sin(pz.gier), fz = Math.cos(pz.gier);
    const frei = stelleFrei(pz.pos.x + fx * V.voraus, pz.pos.z + fz * V.voraus, R.wasserMax);
    const wendet = Math.abs(winkelDiff(pz.gier, Math.atan2(dx, dz))) > V.wendeAb;
    if ((!frei && !wendet) || pz.blockiert) fest += dt; else fest = Math.max(0, fest - dt);
    if (abstand < R.ankunft || fest > 0.8 || dauer <= 0 || !zuFuss) {
      z.kam = abstand < R.ankunft + 1;
      setzeMitte(pz.pos.x, pz.pos.z);
      return null;
    }
    e.x = (-dx / abstand) * 1; e.y = (dz / abstand) * 1;
    e.wendeEng = wendet;
    e.trab = !wendet && abstand > R.ankunft + 2.5;
    e.tempoMax = wendet ? V.wendeTempo * 2 : e.trab ? R.trabTempo : V.schrittTempo * 1.3;
    return e;
  }

  // Aufruf je Bild. figurPos: Standort der Figur; zuFuss: Die Figur ist frei zu Fuß unterwegs.
  // Liefert die Bewegungseingabe für das Pferd oder null (es bleibt stehen).
  function aktualisiere(dt, figurPos, zuFuss, figurTempo = 0) {
    const abstand = hyp(figurPos.x - pz.pos.x, figurPos.z - pz.pos.z);
    eingabe.auslaufFaktor = 1; eingabe.zurueck = false;
    if (z.gabe > 0) z.gabe -= dt;
    if (z.gefuehrt) return zuFuss ? amZuegel(dt, figurPos) : null;
    if (z.angebunden || z.art === 'kommt') { const e = gefuehrt(dt, figurPos, zuFuss, abstand); if (z.gabe > 0 && !e) { z.kopfTief = R.gabeKopf; z.kauen = 1; } return e; }
    z.aktiv = z.an && abstand < V.aktivRadius;
    if (!z.aktiv || pz.schwimmt || pz.springt) { ruhe(); return null; }
    // Der Spieler tritt zum Aufsitzen heran: Das Pferd bricht ab und bleibt ruhig stehen
    if (!zuFuss || abstand < V.ruheAbstand) {
      if (z.art !== 'stehen') waehle('stehen', zwischen(V.stehen));
      dauer = Math.max(dauer, V.stehen[0]);
      ruhe();
      // (Füttern: Es senkt den Kopf zur Hand und kaut)
      if (z.gabe > 0) { z.kopfTief = R.gabeKopf; z.kauen = 1; }
      return null;
    }
    dauer -= dt;
    seitTrinken = z.art === 'trinken' ? 0 : seitTrinken + dt;
    if (z.art === 'wandern' || z.art === 'zurTraenke') {
      ruhe();
      const zurTraenke = z.art === 'zurTraenke';
      const dx = z.ziel.x - pz.pos.x, dz = z.ziel.z - pz.pos.z, d = hyp(dx, dz);
      if (d < (zurTraenke ? V.traenkeAbstand : V.ankunft)) {
        waehle(zurTraenke ? 'trinken' : 'stehen', zwischen(zurTraenke ? V.trinken : V.stehen));
        return null;
      }
      const fx = Math.sin(pz.gier), fz = Math.cos(pz.gier);
      const mx = pz.pos.x - z.mitte.x, mz = pz.pos.z - z.mitte.z, vomMittelpunkt = hyp(mx, mz);
      const nachAussen = mx * fx + mz * fz > 0;
      // Voraus muss es begehbar sein; sonst bricht es ab (kein tiefes Wasser, kein Steilhang, kein Hindernis)
      const vx = pz.pos.x + fx * V.voraus, vz = pz.pos.z + fz * V.voraus;
      const frei = begehbar(vx, vz, z.ausWasser ? P.wasser.schwimmTiefe - 0.2 : zurTraenke ? V.trinkTiefe[1] + 0.1 : V.wasserMax) || z.ausWasser || (!nachAussen && vomMittelpunkt > z.radius - V.rand - V.voraus);
      const abweichung = Math.abs(winkelDiff(pz.gier, Math.atan2(dx, dz)));
      const wendet = abweichung > V.wendeAb;
      if ((!frei && !wendet) || pz.blockiert) fest += dt; else fest = Math.max(0, fest - dt);
      if (fest > 0.5 || dauer <= 0) { waehle('stehen', zwischen(V.stehen) * 0.5); return null; }
      const e = eingabe;
      e.x = (-dx / d) * V.auslenkung; e.y = (dz / d) * V.auslenkung;
      if (z.trab > 0) z.trab -= dt;
      e.trab = z.trab > 0 && !wendet && d > 2.5;
      e.tempoMax = e.trab ? V.trabTempo : V.schrittTempo;
      // Große Richtungsänderungen: gemächlich nahezu auf der Stelle wenden
      e.wendeEng = wendet;
      if (wendet) e.tempoMax = V.wendeTempo;
      // Am Rand des Areals geht es nicht weiter nach außen
      if (nachAussen && vomMittelpunkt > z.radius - 0.4) { e.tempoMax = 0.02; e.wendeEng = true; }
      if (!frei) e.tempoMax = Math.min(e.tempoMax, V.wendeTempo);
      return e;
    }
    // Ruhende Verhaltensweisen
    // (Etappe M5: Ist es Zeit zu trinken und liegt Wasser im Areal, geht es gleich hin, statt das Grasen abzuwarten:
    // nach dem Absteigen etwa 20 bis 30 s)
    if (z.traenke && seitTrinken > V.trinkenSpaetestens && (z.art === 'stehen' || z.art === 'grasen' || z.art === 'umsehen') && wegFrei(pz.pos.x, pz.pos.z, z.traenke.x, z.traenke.z)) {
      z.ziel.x = z.traenke.x; z.ziel.z = z.traenke.z;
      waehle('zurTraenke', V.wandernMax);
      return null;
    }
    z.wachsam = z.art === 'umsehen';
    z.kopfTief = z.art === 'grasen' || z.art === 'trinken' ? 1 : 0;
    z.kauen = z.art === 'grasen' ? 1 : z.art === 'trinken' ? 0.3 : 0;
    if (z.art === 'trinken') { const e = trinke(dt); if (e) return e; }
    if (z.art === 'umsehen') {
      blickUhr -= dt;
      if (blickUhr <= 0) { blickUhr = zwischen(V.blickWechsel); z.blick = (rnd() * 2 - 1) * (0.45 + 0.55 * rnd()); }
    } else z.blick = 0;
    if (dauer <= 0) naechstes();
    return null;
  }

  return { zustand: z, aktualisiere, setzeMitte, begehbar, stelleFrei, pruefeRuf, rufe, binde, fuettere, fuehre };
}
