// Prozedurale Körperanimation: Schrittzyklus je Gangart, Fußplatzierung auf dem Boden,
// Anheben der Füße über Hindernisse und Stufen, Drehen im Stand (Becken und Füße gemeinsam),
// Ducken beim Schleichen, Kraulschwimmen, Sitz im Sattel, Zwei-Gelenk-IK für die Knie.
import * as THREE from 'three';
import { CONFIG } from '../config.js';
import { klemme, mische, glattstufe, winkelDiff } from '../kern/rauschen.js';
import { kopfImGang, rumpfImGang, armImGang } from './gang.js';
import { hyp, hyp3 } from '../kern/mathe.js';

const UNTEN = new THREE.Vector3(0, -1, 0);
const GANGWERTE = ['schritt', 'stand', 'hub', 'arm', 'neigung', 'wippen', 'versatz'];
const MIT_GROESSE = { schritt: 1, hub: 1, wippen: 1 };

// ereignis(name, daten): 'tritt' bei jedem Aufsetzen eines Fußes (Spuren, Geräusche, Wasser)
export function erzeugeBeinanimation(figur, physik, gelaende, ereignis = () => {}) {
  const S = CONFIG.beine, B = CONFIG.bewegung, Wa = CONFIG.wasser, M = figur.masse, GR = M.groesse;
  const fuesse = figur.beine.map((teile, index) => ({
    seite: teile.seite, teile, index,   // index 0 (links) hebt bei Phase 0 ab, index 1 bei Phase 0,5
    pos: new THREE.Vector3(), start: new THREE.Vector3(), ziel: new THREE.Vector3(),
    schwingt: false, ruhe: false, t: 0,
    dauer: S.ruheSchrittDauer,      // s, Dauer eines Schritts im Stand
    rest: 0,                        // Anteil des Schrittzyklus bis zum Aufsetzen (Gehschritt)
    frueh: false,                   // vor der Zeit abgehoben (Standfuß war zu weit zurückgeblieben)
    gier: 0, startGier: 0, zielGier: 0,
    hub: 0, frei: 0, neigung: 0,
    hang: 0, startHang: 0, zielHang: 0, // Neigung des Fußes mit dem Gelände
    abroll: 0,                      // rad, Abrollen über die Fußspitze beim Abdrücken (Ferse hebt sich)
    abrollRest: 0,                  // rad, davon bleibt nach dem Abheben die Neigung des Fußes (klingt ab)
    startBoden: 0,                  // Höhe des Knöchels am Boden beim Abheben
    auswaerts: 0,                   // rad, Fußspitze (und Knie) zeigt etwas nach außen
    knieX: 0, knieY: 0.1, knieZ: 0, knieEigen: false,  // eigene Beugerichtung des Knies (Reiten, Sturzrolle)
    hueftPunkt: null, quat: null,   // vorgegebenes Hüftgelenk und vorgegebene Lage des Fußes (Sturzrolle)
    // Nachlauf beim Verlassen des Wassers (Etappe M3): Der Schrittzyklus beginnt sofort, der gezeichnete Fuß
    // kommt aber mit begrenztem Tempo aus der Schwimmlage nach (Versatz und Fußneigung klingen ab).
    aus: new THREE.Vector3(), ausNeigung: 0,
    lok: new THREE.Vector3(),       // in der Luft: Lage gegen die Figur (seitlich, hoch, vor)
    fuehrt: false,                  // in der Luft: das vordere Bein, es setzt zuerst auf
  }));
  const NULLPUNKT = new THREE.Vector3();
  // Stützwerte der Gangarten nach Tempo
  const STUETZEN = [
    [0, S.gang.stand], [B.schleichen, S.gang.schleichen], [B.gehen, S.gang.gehen],
    [B.laufen, S.gang.laufen], [B.sprint, S.gang.sprint],
  ];
  const G = { schritt: 0.2, stand: 0.6, hub: 0.03, arm: 0, neigung: 0, wippen: 0, versatz: 0 };
  let phase = 0, warBewegt = false, warAmBoden = true, warImWasser = false;
  let hueftY = 0, armSchwung = 0, bereit = false, stillSeit = 0, schwimmPhase = 0;
  let letzteGier = 0, drehrate = 0, rumpfGier = 0, ausWasser = 0, laufAnteil = 0;
  // Etappe F5: Drehung von Becken und Schultergürtel, Antritt (Beschleunigung) für die Neigung im Sprint
  let beckenGier = 0, schulterGier = 0, tempoAlt = 0, antritt = 0;
  const FB = CONFIG.figurdetail.bewegung;
  // Mega-Auftrag 5.1: Kopf dreht in Kurven voraus; im Sattel federt er mit dem Auf und Ab des Sattels
  let kopfVoraus = 0, reitY = null, reitVy = 0, reitNick = 0, reitNickV = 0;
  // Mega-Auftrag 6.1: Last in einer Hand (z.last = { arm: 'rechts' | 'links', kg }): Anteil 0 … 1, weich
  let lastAnteil = 0, lastArm = 'rechts';
  // Figurenwerkstatt W3: Gewichtsverlagerung. Das Becken liegt nicht starr über dem Fußpunkt, sondern verlagert sich
  // seitlich (seit, + links) und nach vorn (vorB) zum tragenden Bein, in die Kurve und gegen die Neigung des Rumpfs;
  // kipp: seitliche Neigung des Rumpfs (+ links); feder: Nachgeben der Knie nach dem Aufkommen; steig: Steigung des Wegs
  const KB = CONFIG.koerperbewegung;
  let seit = 0, vorB = 0, kipp = 0, kurve = 0, feder = 0, federV = 0, fallTempo = 0, steig = 0, hoeheAlt = null, luft = 0, bremst = 0;
  let sichtAlt = null, spielbein = 1, spielWechsel = 6, spiel = 0, sprungWeit = 0;
  const breite = () => mische(S.standbreite, KB.spurLauf, laufAnteil);
  const RG = { becken: 0, schultern: 0 }, KG = { nick: 0, hub: 0 };
  const kopfY0 = () => (figur.kopf.userData.y0 !== undefined ? figur.kopf.userData.y0 : figur.kopf.position.y);
  let z = null, lx = 1, lz = 0, schrittlaenge = 0.6, hockeNach = 0, sprintAnteil = 0;
  const H = new THREE.Vector3(), K = new THREE.Vector3(), A = new THREE.Vector3(), T = new THREE.Vector3();
  const n = new THREE.Vector3(), beuge = new THREE.Vector3(), r = new THREE.Vector3();

  const boden = (x, zz) => physik.bodenhoehe(x, zz, z.pos.y + B.stufenhoehe + 0.02, 0.02) + M.knoechel;
  const plateau = (u) => 1 - (2 * u - 1) ** 4;
  const weich = (t) => t * t * (3 - 2 * t);
  // Punkt weich und mit begrenztem Tempo an ein Ziel heranführen (kein Springen bei Übergängen)
  function naehere(pos, ziel, dt, rate, tempoMax) {
    const dx = ziel.x - pos.x, dy = ziel.y - pos.y, dz = ziel.z - pos.z, d = hyp3(dx, dy, dz);
    if (d < 1e-5) return;
    const weg = Math.min(d * (1 - Math.exp(-dt * rate)), tempoMax * dt) / d;
    pos.x += dx * weg; pos.y += dy * weg; pos.z += dz * weg;
  }
  const einweich = (t) => t * t * (3 - t) / 2;      // weicher Beginn, zügiges Ende
  // Höhe des Fußes im Schwung. Im Lauf bleibt der Fuß nach dem Abdrücken zunächst flach hinter
  // dem Körper (gestrecktes Bein) und hebt sich erst danach (Anfersen).
  let hubForm = 1;
  const hubProfil = (t) => Math.sin(Math.PI * t) ** hubForm;
  // Weg des Fußes im Schwung: teils gleichmäßig, teils weich. Im Lauf beginnt er weich (der Fuß
  // bleibt kurz hinter dem Körper zurück) und endet zügig (kein weites Ausgreifen nach vorn).
  let schwungWeich = 1;
  const schwungweg = (f, t) => (f.ruhe ? weich(t) : mische(t, mische(weich(t), einweich(t), laufAnteil), schwungWeich));

  // Gangwerte (Schrittlänge, Standanteil, Hub …) für das Tempo mischen, an die Körpergröße angepasst.
  // Die Werte folgen dem Tempo mit kurzer Verzögerung, damit Schritte beim Beschleunigen
  // und Abbremsen nicht abrupt enden.
  function gangwerte(tempo, dt) {
    let i = 1;
    while (i < STUETZEN.length - 1 && tempo > STUETZEN[i][0]) i++;
    const [v0, a] = STUETZEN[i - 1], [v1, b] = STUETZEN[i];
    const t = klemme((tempo - v0) / (v1 - v0), 0, 1);
    const nach = dt > 0 ? 1 - Math.exp(-dt * S.gangRate) : 1;
    for (const k of GANGWERTE) {
      const ziel = mische(a[k], b[k], t) * (MIT_GROESSE[k] ? GR : 1);
      G[k] += (ziel - G[k]) * nach;
    }
  }
  // Der Fuß setzt etwas vor dem Becken auf und drückt sich weiter dahinter ab
  const vorAufsetzen = () => G.stand * schrittlaenge * (1 - G.versatz);
  const hinterAbdruck = () => G.stand * schrittlaenge * (1 + G.versatz);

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
    // Strecke, die der Körper bis zum Aufsetzen noch zurücklegt, plus Aufsetzpunkt vor dem Becken
    const vor = f.rest * 2 * schrittlaenge + vorAufsetzen();
    let x = z.pos.x + z.rx * vor + lx * f.seite * breite();
    let zz = z.pos.z + z.rz * vor + lz * f.seite * breite();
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

  // Punkt, an dem der Knöchel gezeichnet wird: beim Abrollen hebt sich die Ferse, die Spitze bleibt am Boden
  function knoechelpunkt(f, aus) {
    if (f.abroll < 0.002) return aus.copy(f.pos);
    // (gedreht wird um die Spitze der Sohle, nicht um einen Punkt in Knöchelhöhe; die Spitze zeigt samt der Drehung nach außen)
    // (am Hang ist die Sohle schon um f.hang geneigt)
    const c1 = Math.cos(f.hang), s1 = Math.sin(f.hang), c2 = Math.cos(f.hang + f.abroll), s2 = Math.sin(f.hang + f.abroll), g = f.gier + f.seite * f.auswaerts;
    const v = M.zehe * (c1 - c2) + M.knoechel * (s2 - s1);
    return aus.set(f.pos.x + Math.sin(g) * v, f.pos.y + M.zehe * (s2 - s1) - M.knoechel * (c1 - c2), f.pos.z + Math.cos(g) * v);
  }

  // Gehschritt beginnen
  function starteSchritt(f, frueh = false) {
    f.startBoden = f.pos.y;
    knoechelpunkt(f, f.start);                         // der Schwung beginnt an der angehobenen Ferse
    f.pos.copy(f.start); f.abrollRest = f.abroll; f.abroll = 0;
    f.schwingt = true; f.ruhe = false; f.t = 0; f.frei = 0; f.frueh = frueh;
    f.startGier = f.gier; f.startHang = f.hang;
    f.rest = restBisAufsetzen(f);
    f.hub = G.hub;
    laufZiel(f);
  }

  // Schritt im Stand: Nachsetzen oder Mitdrehen
  function starteRuheschritt(f, zielGier, dauer, hub = S.gang.stand.hub * GR) {
    f.startBoden = f.pos.y;
    knoechelpunkt(f, f.start);
    f.pos.copy(f.start); f.abrollRest = f.abroll; f.abroll = 0;
    f.schwingt = true; f.ruhe = true; f.t = 0; f.frei = 0; f.dauer = dauer;
    f.startGier = f.gier; f.startHang = f.hang;
    f.zielGier = zielGier;
    f.hub = hub;
    ruheZiel(f, f.ziel, zielGier);
    f.zielHang = hangBei(f.ziel.x, f.ziel.z, zielGier);
    berechneFreiraum(f);
  }

  function stelleHin(f) {
    ruheZiel(f, f.pos, z.gier);
    f.schwingt = false; f.gier = z.gier; f.neigung = 0; f.abroll = 0; f.abrollRest = 0; f.knieEigen = false;
    f.hang = hangBei(f.pos.x, f.pos.z, f.gier);
  }

  function setzeZurueck(zustand) {
    z = zustand;
    lx = Math.cos(z.gier); lz = -Math.sin(z.gier);
    gangwerte(0, 0);
    for (const f of fuesse) { stelleHin(f); f.aus.set(0, 0, 0); f.ausNeigung = 0; f.auswaerts = KB.auswaerts[0]; }
    hueftY = z.sichtY + M.huefte;
    letzteGier = z.gier; rumpfGier = z.gier; drehrate = 0; ausWasser = 0;
    phase = 0; warBewegt = false; warAmBoden = true; warImWasser = false; stillSeit = 0; bereit = true;
    ruheKoerper();
  }
  function ruheKoerper() { seit = vorB = kipp = kurve = feder = federV = fallTempo = steig = luft = bremst = spiel = 0; hoeheAlt = null; sichtAlt = null; }

  // Beine per IK ausrichten: Hüftgelenke links und rechts des Beckens (mx, hueftY, mz)
  function richteBeineAus(mx, mz, breite, sinG, cosG) {
    const a = M.oberschenkel, b = M.unterschenkel;
    for (const f of fuesse) {
      if (f.hueftPunkt) H.copy(f.hueftPunkt); else H.set(mx + lx * f.seite * breite, hueftY, mz + lz * f.seite * breite);
      knoechelpunkt(f, T).add(f.aus);
      n.subVectors(T, H);
      let d = n.length();
      if (d < 1e-4) { n.set(0, -1, 0); d = 1e-4; } else n.multiplyScalar(1 / d);
      d = klemme(d, 0.12, (a + b) * 0.999);
      A.copy(H).addScaledVector(n, d);
      const cosH = klemme((a * a + d * d - b * b) / (2 * a * d), -1, 1);
      const sinH = Math.sqrt(1 - cosH * cosH);
      // Knie beugt nach vorn (in Blickrichtung des Fußes), beim Reiten nach vorn außen
      if (f.knieEigen) beuge.set(f.knieX, f.knieY, f.knieZ); else { const kg = f.gier + f.seite * f.auswaerts * 0.8; beuge.set(Math.sin(kg), 0.15, Math.cos(kg)); }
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
      if (f.quat) t.fuss.quaternion.copy(f.quat); else t.fuss.rotation.set(f.neigung + f.hang + f.abroll + f.abrollRest + f.ausNeigung, f.gier + f.seite * f.auswaerts, 0, 'YXZ');
    }
  }

  function aktualisiere(dt, zustand) {
    z = zustand;
    if (!bereit) setzeZurueck(zustand);
    const sinG = Math.sin(z.gier), cosG = Math.cos(z.gier);
    lx = cosG; lz = -sinG;                 // links der Figur in Weltkoordinaten
    const imWasser = z.schwimmt || z.sinkt;
    // (mit etwas Spiel, damit Gehen und Stehen bei sehr kleinem Tempo nicht hin- und herspringen)
    const bewegt = z.amBoden && !imWasser && z.tempo > (warBewegt ? S.bewegtBis : S.bewegtAb);
    gangwerte(z.tempo, dt);
    laufAnteil = klemme((0.5 - G.stand) / (0.5 - S.gang.laufen.stand), 0, 1);   // 0 Gehen … 1 Laufen mit Flugphase
    hubForm = mische(1, S.hubFormLaufen, laufAnteil);
    schwungWeich = klemme(G.stand + S.schwungWeich, 0, 1);
    if (dt > 0) drehrate += (winkelDiff(letzteGier, z.gier) / dt - drehrate) * Math.min(1, dt * 25);
    letzteGier = z.gier;
    let rate = 0;

    if (imWasser) {
      // Kraulschwimmen: Beine nach hinten gestreckt, kräftiger Beinschlag im Wechsel auf und ab
      const anteil = Math.min(1, z.tempo / Wa.schwimmTempo);
      schwimmPhase += dt * S.schwimmZugProSek * (S.schwimmRuheTakt + (1 - S.schwimmRuheTakt) * anteil);
      const oben = z.pos.y + Wa.schwimmTiefe - Wa.hueftTiefe;
      for (const f of fuesse) {
        const schlag = Math.sin(2 * Math.PI * schwimmPhase * S.beinschlagProZug + (f.seite > 0 ? 0 : Math.PI));
        r.set(
          z.pos.x + lx * f.seite * M.hueftBreite * 1.3 - sinG * 0.93 * M.bein,
          oben - 0.1 + schlag * S.beinschlagHub * GR,
          z.pos.z + lz * f.seite * M.hueftBreite * 1.3 - cosG * 0.93 * M.bein,
        );
        // (beim Übergang ins Schwimmen kommen die Beine zügig, aber ohne Sprung nach hinten)
        naehere(f.pos, r, dt, 24, S.wasserBeinTempo * 1.8);
        f.schwingt = false; f.gier = z.gier; f.neigung += (2.3 - f.neigung) * Math.min(1, dt * 8); f.hang = 0; f.abroll = 0;
      }
      ausWasser = S.wasserUebergang;
    } else if (!z.amBoden) {
      // In der Luft: Aus dem Lauf bleibt das Absprungbein gestreckt zurück, das andere geht mit dem Knie voran und setzt
      // zuerst auf; aus dem Stand ziehen beide Beine an und strecken sich vor dem Aufkommen dem Boden entgegen.
      // u: Verlauf des Sprungs aus der Steiggeschwindigkeit (0 Absprung, 0,5 Scheitel, 1 Aufkommen)
      if (warAmBoden) {
        const schwung = fuesse.find((f) => f.schwingt), vorn = schwung || fuesse[(((phase % 1) + 1) % 1) < 0.5 ? 0 : 1];
        sprungWeit = klemme((z.tempo - 0.8) / 3, 0, 1);
        for (const f of fuesse) {
          f.fuehrt = f === vorn;
          const dx = f.pos.x - z.pos.x, dz = f.pos.z - z.pos.z;
          f.lok.set(dx * lx + dz * lz, f.pos.y - M.knoechel - z.sichtY + M.zehe * Math.sin(f.abroll), dx * sinG + dz * cosG);
          f.neigung += f.abroll + f.abrollRest; f.abroll = 0; f.abrollRest = 0;
        }
      }
      const L = KB.sprung, u = klemme(0.5 - z.geschw.y / (2 * L.tempo), 0, 1), nahe = 1 - Math.exp(-dt * L.rate);
      const drei = (w) => (u < 0.5 ? mische(w[0], w[1], glattstufe(0, 0.5, u)) : mische(w[1], w[2], glattstufe(0.5, 1, u)));
      for (const f of fuesse) {
        f.schwingt = false;
        const W = f.fuehrt ? L.vorn : L.hinten, St = L.stand;
        r.set(f.seite * M.hueftBreite, mische(drei(St.hoch), drei(W.hoch), sprungWeit) * GR, mische(drei(St.vor), drei(W.vor), sprungWeit) * GR);
        f.lok.lerp(r, nahe);
        f.pos.set(z.pos.x + lx * f.lok.x + sinG * f.lok.z, z.sichtY + M.knoechel + f.lok.y, z.pos.z + lz * f.lok.x + cosG * f.lok.z);
        const b = boden(f.pos.x, f.pos.z); if (f.pos.y < b) f.pos.y = b;
        f.gier = z.gier; f.neigung += (mische(drei(St.fuss), drei(W.fuss), sprungWeit) - f.neigung) * nahe; f.hang = 0; f.abroll = 0;
      }
      fallTempo = Math.max(0, -z.geschw.y);
    } else if (ausWasser > 0 && !bewegt) {
      // Wieder Grund unter den Füßen: Die Beine kommen weich aus der Schwimmlage unter den Körper
      ausWasser -= dt;
      let fern = false;
      for (const f of fuesse) {
        ruheZiel(f, r, z.gier);
        naehere(f.pos, r, dt, 20, S.wasserBeinTempo);
        f.schwingt = false; f.gier = z.gier; f.neigung *= Math.exp(-dt * 12);
        if (f.pos.distanceTo(r) > 0.04) fern = true;
      }
      if (ausWasser <= 0) { if (fern) ausWasser = 0.02; else for (const f of fuesse) stelleHin(f); }
    } else {
      // (Etappe M3: Geht die Figur aus dem Wasser gleich weiter, kommen die Beine sofort unter den Körper und gehen mit;
      // vorher glitt sie während des Übergangs mit stehenden Beinen vorwärts. Die Beine sind dabei noch im Wasser.)
      if (ausWasser > 0) {
        ausWasser = 0;
        for (const f of fuesse) {
          f.aus.copy(f.pos); f.ausNeigung = f.neigung + f.ausNeigung;
          ruheZiel(f, r, z.gier); setzeFuss(f.pos, r.x, r.z); f.neigung = 0; f.schwingt = false; f.gier = z.gier; f.hang = hangBei(f.pos.x, f.pos.z, f.gier);
          f.aus.sub(f.pos);
        }
      }
      if (!warAmBoden && bewegt && sprungWeit > 0.5) {
        // Aufkommen im Lauf: Das vordere Bein setzt auf, das andere schwingt gleich in den nächsten Schritt durch
        const vorn = fuesse.find((f) => f.fuehrt) || fuesse[0];
        phase = (vorn.index * 0.5 + 1 - G.stand) % 1; warBewegt = true; schrittlaenge = G.schritt;
        for (const f of fuesse) {
          if (f === vorn) { setzeFuss(f.pos, f.pos.x, f.pos.z); f.neigung = 0; f.schwingt = false; f.hang = hangBei(f.pos.x, f.pos.z, f.gier); continue; }
          const n0 = f.neigung; starteSchritt(f); f.abrollRest = Math.max(0, n0); f.startBoden = boden(f.pos.x, f.pos.z);
          f.hub = Math.max(0.02 * GR, f.hub - Math.max(0, f.start.y - f.startBoden));
        }
        ereignis('tritt', { x: vorn.pos.x, y: vorn.pos.y - M.knoechel, z: vorn.pos.z, gier: vorn.gier, seite: vorn.seite, staerke: 1 });
      } else if (!warAmBoden) {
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
          starteSchritt(fuesse[erster]);
        }
        const alt = phase;
        phase = (phase + rate * dt) % 1;
        if (alt > phase && !fuesse[0].schwingt) starteSchritt(fuesse[0]);
        if (alt < 0.5 && phase >= 0.5 && !fuesse[1].schwingt) starteSchritt(fuesse[1]);
        for (const f of fuesse) {
          if (f.schwingt) continue;
          // In engen Wenden dreht der Standfuß auf dem Ballen mit, statt weit zurückzubleiben
          const dg = winkelDiff(f.gier, z.gier);
          if (Math.abs(dg) > S.fussDrehMax) f.gier = z.gier - Math.sign(dg) * S.fussDrehMax;
          const hinten = -((f.pos.x - z.pos.x) * z.rx + (f.pos.z - z.pos.z) * z.rz);
          // Standfuß ist zu weit zurückgeblieben (etwa beim Beschleunigen): vor der Zeit abheben
          if (hinten > hinterAbdruck() + S.nachziehAb) { starteSchritt(f, true); continue; }
          // Abdrücken: Hinter dem Körper hebt sich die Ferse gerade so weit, dass das Bein gestreckt bleibt
          let ziel = 0;
          if (hinten > S.abrollAb * GR) {
            const hx = z.pos.x + lx * (f.seite * M.hueftBreite + seit) + sinG * vorB, hz = z.pos.z + lz * (f.seite * M.hueftBreite + seit) + cosG * vorB;
            const d2 = (f.pos.x - hx) ** 2 + (f.pos.z - hz) ** 2;
            const gestreckt = hueftY - Math.sqrt(Math.max(0.01, (M.bein * S.abrollStreckung) ** 2 - d2));
            const h = Math.max(0, gestreckt - f.pos.y), a0 = Math.asin(klemme(h / M.zehe, 0, Math.sin(S.abrollWinkel)));
            ziel = Math.asin(klemme((h + M.knoechel * (1 - Math.cos(a0))) / M.zehe, 0, Math.sin(S.abrollWinkel)));
          }
          // (reicht das Bein nicht mehr bis zum Boden, folgt die Ferse sofort, damit die Spitze nicht abhebt)
          f.abroll += (ziel - f.abroll) * (ziel > f.abroll ? Math.min(1, dt * 60) : Math.min(1, dt * 30));
        }
      } else {
        // Im Stand: Die Füße drehen auf dem Ballen mit dem Becken mit; weicht ein Fuß zu weit von
        // seinem Platz ab (Drehung, Anhalten), setzt er mit einem kleinen Schritt nach.
        if (Math.abs(drehrate) > 0.4) stillSeit = 0; else stillSeit += dt;
        for (const f of fuesse) { if (!f.schwingt) f.gier = z.gier; f.abroll *= Math.exp(-dt * 20); }
        if (!fuesse[0].schwingt && !fuesse[1].schwingt) {
          const schwelle = stillSeit > S.drehRuheNach ? S.ruheGenau : S.ruheSchwelle;
          let wahl = null, dringend = 0;
          for (const f of fuesse) {
            ruheZiel(f, r, z.gier);
            const ab = hyp(f.pos.x - r.x, f.pos.z - r.z);
            if (ab <= schwelle && Math.abs(f.pos.y - r.y) <= 0.03) continue;
            const d = 1 + ab + (drehrate * f.seite > 0 ? 0.02 : 0);     // bei Gleichstand der Fuß der Drehseite zuerst
            if (d > dringend) { dringend = d; wahl = f; }
          }
          if (wahl) {
            // Beim Drehen setzt der Fuß dorthin, wo das Becken am Ende des Schritts steht
            const dreht = Math.abs(drehrate) > 0.4;
            const dauer = dreht ? S.drehSchrittDauer : S.ruheSchrittDauer;
            const vorhalt = dreht ? klemme(drehrate * dauer * 0.8, -S.drehVorhalt, S.drehVorhalt) : 0;
            starteRuheschritt(wahl, z.gier + vorhalt, dauer, (dreht ? S.drehSchrittHub : S.gang.stand.hub) * GR);
          }
        }
      }

      for (const f of fuesse) {
        if (!f.schwingt) continue;
        f.abrollRest *= Math.exp(-dt * 14);
        if (f.ruhe) { f.t += dt / f.dauer; ruheZiel(f, f.ziel, f.zielGier); }
        else if (bewegt) {
          // Der Schwung endet genau am Ende der Schwungzeit, auch wenn sich das Tempo ändert
          f.rest = restBisAufsetzen(f);
          // (ist die Schwungzeit schon vorbei, etwa nach starkem Abbremsen, setzt der Fuß zügig auf)
          const d = rate * dt;
          // (die Phase ist schon um d vorgerückt: Der Fuß setzt am Ende der Schwungzeit auf, nicht ein Bild früher)
          if (f.rest > 0) f.t += (1 - f.t) * d / (f.rest + d);
          else f.t = 1 - f.t <= 1.6 * d / (1 - G.stand) ? 1 : f.t + dt / Math.max(S.aufsetzDauer, f.start.distanceTo(f.ziel) / S.aufsetzTempo);
          if (f.t < 0.85) laufZiel(f);
        }
        else { // mitten im Schritt stehen geblieben: als kurzen Schritt im Stand zu Ende führen
          starteRuheschritt(f, z.gier, S.ruheSchrittDauer * 0.7);
        }
        const t = Math.min(1, f.t), s = schwungweg(f, t);
        f.pos.x = mische(f.start.x, f.ziel.x, s);
        f.pos.z = mische(f.start.z, f.ziel.z, s);
        f.pos.y = mische(f.start.y, f.ziel.y, s) + f.hub * (f.ruhe ? Math.sin(Math.PI * t) : hubProfil(t)) + f.frei * plateau(t);
        // (im Stand dreht der Fuß stets mit dem Becken; nur sein Platz eilt der Drehung voraus)
        f.gier = f.ruhe ? z.gier : f.startGier + winkelDiff(f.startGier, f.zielGier) * s;
        f.hang = mische(f.startHang, f.zielHang, s);
        // Abrollen: Spitze erst nach unten, dann nach oben; über Hindernissen flacher
        // (im Lauf zeigt die Spitze beim Anfersen deutlich nach unten)
        const rollen = Math.sin(2 * Math.PI * t);
        f.neigung = rollen * S.fussNeigung * Math.min(1, f.hub / (0.04 * GR)) * (f.frei > 0.02 ? 0.3 : 1)
          * (rollen > 0 ? 1 + laufAnteil * S.fussNeigungLaufen : 1);
        // Die Spitze darf nicht in den Boden zeigen: Neigung nach der Höhe des Fußes begrenzen
        const frei = f.pos.y - mische(f.startBoden, f.ziel.y, s);
        const spitzeMax = Math.asin(klemme(frei / M.zehe, 0, 1));
        if (f.neigung + f.abrollRest > spitzeMax) { f.abrollRest = Math.min(f.abrollRest, spitzeMax); f.neigung = Math.min(f.neigung, spitzeMax - f.abrollRest); }
        if (f.t >= 1) {
          f.schwingt = false; f.pos.copy(f.ziel); f.gier = f.ruhe ? z.gier : f.zielGier; f.hang = f.zielHang; f.neigung = 0;
          ereignis('tritt', { x: f.pos.x, y: f.pos.y - M.knoechel, z: f.pos.z, gier: f.gier, seite: f.seite, staerke: f.ruhe ? 0.2 : klemme(z.tempo / B.sprint, 0.25, 1) });
        }
      }
    }
    warBewegt = bewegt; warAmBoden = z.amBoden; warImWasser = imWasser;

    verlagere(dt, bewegt, imWasser);
    // Becken: sinkt beim Schleichen, wippt beim Gehen und Laufen und senkt sich,
    // wenn ein Standfuß sonst nicht erreichbar wäre
    const hocke = z.hocke || 0;
    const duck = (z.duck * S.duckTiefe + hocke * S.sprungHockeTiefe) * GR - feder + (z.amBoden ? bremst * KB.bremsTiefe : 0) + Math.max(0, -steig) * KB.bergabTiefe;
    let ziel, tiefMax = 0;
    if (imWasser) {
      ziel = z.pos.y + Wa.schwimmTiefe - Wa.hueftTiefe + 0.02 * Math.sin(4 * Math.PI * schwimmPhase);
    } else {
      const soll = z.sichtY + M.huefte - duck;
      ziel = soll;
      if (bewegt) {
        const gehen = -0.5 - 0.5 * Math.cos(4 * Math.PI * phase);             // tief beim Aufsetzen
        const laufen = -Math.cos(4 * Math.PI * (phase + G.stand / 2));        // tief in der Standmitte, hoch im Flug
        ziel += G.wippen * mische(gehen, laufen, laufAnteil);
      }
      tiefMax = S.beckenTiefMax;
      if (z.amBoden) {
        for (const f of fuesse) {
          // Ein schwingender Fuß zählt kurz vor dem Aufsetzen zunehmend mit: Maßgeblich ist,
          // wo er beim Aufsetzen relativ zum Becken stehen wird, nicht der Abstand von jetzt.
          const w = f.schwingt ? glattstufe(0.25, 0.8, f.t) : 1;
          if (w <= 0) continue;
          const hx = z.pos.x + lx * (f.seite * M.hueftBreite + seit) + sinG * vorB, hz = z.pos.z + lz * (f.seite * M.hueftBreite + seit) + cosG * vorB;
          let d2, qy;
          if (f.schwingt && !f.ruhe) { d2 = vorAufsetzen() ** 2 + (breite() - M.hueftBreite) ** 2; qy = f.ziel.y; }
          else if (f.schwingt) { d2 = (f.ziel.x - hx) ** 2 + (f.ziel.z - hz) ** 2; qy = f.ziel.y; }
          else {
            // (hinter dem Becken darf sich die Ferse heben, statt das Becken herabzuziehen)
            d2 = (f.pos.x - hx) ** 2 + (f.pos.z - hz) ** 2;
            const hinten = -((f.pos.x - z.pos.x) * z.rx + (f.pos.z - z.pos.z) * z.rz);
            qy = f.pos.y + (bewegt && hinten > S.abrollAb * GR ? M.zehe * Math.sin(S.abrollWinkel) : 0);
          }
          const reicht = qy + Math.sqrt(Math.max(0.02, (M.bein * 0.995) ** 2 - d2));
          if (reicht < ziel) ziel = mische(ziel, reicht, w);
          // Steht ein Fuß tiefer (Stufe, Hindernis), darf das Becken entsprechend tiefer sinken
          tiefMax = Math.max(tiefMax, Math.min(0.4, S.beckenTiefMax + (z.sichtY + M.knoechel - qy) * 0.8 * w));
        }
      }
      ziel = Math.max(ziel, soll - tiefMax);
    }
    // (in die Hocke vor dem Sprung und beim Abdrücken geht es besonders zügig)
    hockeNach = Math.max(hocke, hockeNach - dt * 5);
    const hueftAlt = hueftY;
    hueftY += (ziel - hueftY) * (1 - Math.exp(-dt * mische(mische(22, 32, laufAnteil), S.sprungHockeRate, Math.max(hockeNach, Math.min(1, Math.abs(federV) * 2 + Math.abs(feder) * 20)))));
    // (auf ebenem Boden senkt sich das Becken sonst nie ruckartig, etwa beim Anhalten aus dem Lauf)
    if (z.amBoden && !imWasser && hockeNach < 0.01 && Math.abs(feder) < 0.004 && tiefMax < S.beckenTiefMax + 0.02) hueftY = Math.max(hueftY, hueftAlt + (z.sichtY - (sichtAlt ?? z.sichtY)) - KB.beckenSenkung * dt);
    sichtAlt = z.sichtY;
    // (reicht ein Standbein auch gestreckt nicht bis zum Boden, gibt das Becken sofort nach: Der Fuß schwebt nicht)
    if (z.amBoden && !imWasser) for (const f of fuesse) {
      if (f.schwingt) continue;
      knoechelpunkt(f, T);
      const hx = z.pos.x + lx * (f.seite * M.hueftBreite + seit) + sinG * vorB, hz = z.pos.z + lz * (f.seite * M.hueftBreite + seit) + cosG * vorB;
      const hoechst = T.y + Math.sqrt(Math.max(0.02, (M.bein * 0.998) ** 2 - (T.x - hx) ** 2 - (T.z - hz) ** 2));
      if (hueftY > hoechst) hueftY = Math.max(hoechst, hueftY - 0.9 * dt);
    }

    // Rumpf, Kopf und Arme. Das Becken dreht mit den Füßen, der Oberkörper folgt leicht gedämpft.
    figur.wurzel.position.set(z.pos.x, z.sichtY, z.pos.z);
    figur.wurzel.rotation.set(0, z.gier, 0);
    figur.rumpf.position.set(seit, hueftY - z.sichtY, vorB);
    rumpfGier += winkelDiff(rumpfGier, z.gier) * (1 - Math.exp(-dt * S.rumpfDrehRate));
    const nach = klemme(winkelDiff(z.gier, rumpfGier), -S.rumpfDrehMax, S.rumpfDrehMax);
    rumpfGier = z.gier + nach;
    const sw = z.schwimmAnteil;
    // (im tiefen Wasser neigt sich die Figur schon vor dem Schwimmen etwas nach vorn)
    const waten = imWasser ? 0 : klemme((z.wattiefe - S.watNeigungAb) / (Wa.schwimmTiefe - S.watNeigungAb), 0, 1) * S.watNeigung;
    // (Etappe F5: im Sprint beim Antritt stark vorgeneigt, bei voller Geschwindigkeit aufrechter)
    const beschl = beschlJetzt;
    // (der Antritt steigt rasch und klingt langsamer ab, damit die Neigung den Antritt überdauert)
    const antrittZiel = klemme(beschl / FB.antrittBeschl, 0, 1);
    antritt += (antrittZiel - antritt) * (1 - Math.exp(-dt * (antrittZiel > antritt ? 10 : 1.6)));
    const gangNeigung = z.sprintet ? Math.max(G.neigung * (1 - sprintAnteil), mische(FB.sprintNeigungVoll, FB.antrittNeigung, antritt)) : G.neigung;
    const neigZiel = imWasser ? S.schwimmNeigung : z.duck * S.duckNeigung + hocke * S.sprungHockeNeigung + (bewegt ? gangNeigung : 0) + waten
      + (z.amBoden ? klemme(steig, -0.6, 0.6) * (steig > 0 ? KB.bergauf : KB.bergab) - bremst * KB.bremsNeigung : luft * KB.luftNeigung) - feder * KB.federNeigung;
    figur.rumpf.rotation.x += (neigZiel - figur.rumpf.rotation.x) * (1 - Math.exp(-dt * (imWasser ? 5 : mische(8, S.sprungHockeRate, hockeNach))));
    // Rollen um die Längsachse im Takt der Armzüge (die Schulter des zurückgeführten Arms hebt sich)
    const rollen = sw * S.schwimmRollen * Math.cos(2 * Math.PI * (schwimmPhase - 0.8));
    // Becken und Schultergürtel drehen im Gang gegeneinander (Etappe F5): Das Becken folgt dem vorschwingenden Bein,
    // die Schultern drehen gegenläufig mit den Armen; der Kopf hält den Blick geradeaus
    // (Mega-Auftrag 5.2: die Rechnung steht in src/figur/gang.js und gilt auch für die Dorfbewohner)
    const gang = bewegt && !imWasser ? klemme(armSchwung / 0.26, 0, 1) * (1 - hockeNach) * (1 - sw) : 0;
    rumpfImGang(phase, gang, laufAnteil, sprintAnteil, RG);
    beckenGier += (RG.becken - beckenGier) * (1 - Math.exp(-dt * 16));
    schulterGier += (RG.schultern - schulterGier) * (1 - Math.exp(-dt * 16));
    figur.rumpf.rotation.y = nach + rollen + beckenGier;
    {
      const L = z.last, ziel = L && L.kg > 0 && !imWasser ? klemme(L.kg / FB.last.vollKg, 0, 1) : 0;
      if (L && L.arm) lastArm = L.arm;
      lastAnteil += (ziel - lastAnteil) * (1 - Math.exp(-dt * 5));
      // (Rollen um die Längsachse: positiv neigt den Oberkörper zur rechten Seite der Figur, die bei −x liegt; der Eimer
      // rechts zieht ihn also mit negativem Winkel nach links)
      figur.rumpf.rotation.z = lastAnteil * FB.last.neigung * (lastArm === 'rechts' ? -1 : 1) - kipp;
    }
    if (figur.schultergurt) { figur.schultergurt.rotation.y = schulterGier - beckenGier; figur.stoff.setzeDrehung(schulterGier - beckenGier); }
    // Kopf bleibt aufgerichtet (beim Ducken und Schwimmen nach vorn blicken). Mega-Auftrag 5.1: Er nickt und wippt im
    // Takt der Schritte (kurz nach dem Aufsetzen nach vorn und unten, im Sprint kräftiger) und dreht in Kurven voraus,
    // der Rumpf folgt (die Verzögerung des Rumpfs, nach, gleicht der Kopf aus)
    const KP = FB.kopf;
    kopfImGang(phase, gang, laufAnteil, sprintAnteil, KP, KG);
    let voraus = imWasser ? 0 : klemme(drehrate * KP.vorausZeit, -KP.vorausMax, KP.vorausMax);
    if (!imWasser && z.wunschGier !== null && z.wunschGier !== undefined) voraus = klemme(voraus + winkelDiff(z.gier, z.wunschGier) * KP.vorausAnteil, -KP.vorausMax, KP.vorausMax);
    kopfVoraus += (voraus - kopfVoraus) * (1 - Math.exp(-dt * KP.vorausRate));
    figur.kopf.rotation.set(-figur.rumpf.rotation.x * (imWasser ? 0.85 : 0.6) + KG.nick, -rollen * 0.8 - schulterGier * 0.85 - nach * (1 - sw) + kopfVoraus, kipp * 0.75);
    figur.kopf.position.y = kopfY0() - KG.hub;
    reitY = null;
    const schwungZiel = bewegt ? G.arm : z.amBoden || imWasser ? 0 : 0.3;
    armSchwung += (schwungZiel - armSchwung) * (1 - Math.exp(-dt * 8));
    sprintAnteil += ((bewegt ? klemme((z.tempo - B.laufen) / (B.sprint - B.laufen), 0, 1) : 0) - sprintAnteil) * (1 - Math.exp(-dt * 8));
    const lauf0 = laufAnteil * Math.min(1, armSchwung * 2) * (1 - sw);
    for (const a of figur.arme) {
      // (in der Hocke vor dem Sprung holen beide Arme nach hinten aus und schwingen beim Absprung nach vorn)
      const gehX = armImGang(phase, a.seite, armSchwung) * (1 - hockeNach) - z.duck * 0.25 + hocke * 0.9 - (hockeNach - hocke) * 0.9;
      // (Etappe F5: im Lauf stärker angewinkelt; im Sprint bleibt die Beugung wie bisher)
      const gehE = -(0.18 + laufAnteil * mische(FB.ellbogenLauf, 1, sprintAnteil) * Math.min(1, armSchwung * 2) + S.sprintEllbogen * sprintAnteil) - z.duck * 0.5;
      // Kraul: Zug unter Wasser (Arm von vorn nach unten und hinten), Rückführung über Wasser
      // (angewinkelt von hinten nach oben und vorn); die Arme arbeiten im Wechsel
      const ph = (((schwimmPhase + (a.seite > 0 ? 0 : 0.5)) % 1) + 1) % 1;
      const imZug = ph < S.schwimmZugAnteil;
      const u = imZug ? ph / S.schwimmZugAnteil : (ph - S.schwimmZugAnteil) / (1 - S.schwimmZugAnteil);
      const kraulX = imZug ? -Math.PI + Math.PI * u : Math.PI * u;
      const kraulE = imZug ? -0.25 - 0.55 * Math.sin(Math.PI * u) : -1.35 * Math.sin(Math.PI * u);
      // (W3, nach Aufnahmen laufender Menschen: Im Lauf liegt die Mitte des Armschwungs hinter der Schulter, die Hände
      // schwingen vor dem Leib zur Körpermitte, vorn ist der Ellbogen enger gebeugt; in der Luft gehen die Arme ab)
      if (lauf0 > 0.75) a.grundform = 'faust'; else if (lauf0 < 0.4) a.grundform = null;
      const LA = KB.arm, lauf = laufAnteil * Math.min(1, armSchwung * 2) * (1 - hockeNach) * (1 - luft), vornArm = -armImGang(phase, a.seite, 1);
      a.schulter.rotation.y = -a.seite * LA.innen * lauf * (1 - sw);
      // (W4: Unter dem Mantel holt der Arm im Sprint nach hinten weniger weit aus, sonst stößt der Ellbogen durch das Tuch)
      // (weich begrenzt: an der Körpermitte ändert sich das Tempo des Arms nicht)
      let gangX = gehX + LA.hinten * lauf * (1 - 0.6 * sprintAnteil);
      if (gangX > 0) gangX -= sprintAnteil * LA.zurueck[figur.mantel ? 1 : 0] * gangX * gangX / (gangX + 0.2);
      a.schulter.rotation.x = mische(gangX - luft * LA.luftVor * (1 - 0.5 * sprungWeit), kraulX, sw);
      a.schulter.rotation.z = a.seite * mische(mische(0.09, S.sprintArmEng, sprintAnteil) + LA.ab * lauf * (1 - sprintAnteil) + luft * LA.luftAb + Math.min(0.5, -Math.min(0, feder) * LA.federAb), 0.2, sw);
      a.ellbogen.rotation.x = mische(gehE - LA.beuge * vornArm * lauf - luft * LA.luftBeuge, kraulE, sw);
      // (Mega-Auftrag 6.1: Last in einer Hand, etwa der volle Eimer: Der Arm hängt gestreckt und abgespreizt und schwingt
      // kaum; der andere Arm spreizt zum Ausgleich ab)
      if (lastAnteil > 0.001 && !imWasser) {
        const traegt = (lastArm === 'rechts') === (a === figur.armRechts), k = lastAnteil * (1 - sw);
        if (traegt) {
          a.schulter.rotation.x = mische(a.schulter.rotation.x, gehX * 0.25, k);
          a.schulter.rotation.z = mische(a.schulter.rotation.z, a.seite * FB.last.spreizen, k);
          a.ellbogen.rotation.x = mische(a.ellbogen.rotation.x, -0.05, k);
        } else a.schulter.rotation.z = mische(a.schulter.rotation.z, a.seite * FB.last.gegenarm, k);
      }
    }
    for (const f of fuesse) {
      f.knieEigen = false;
      // (Nachlauf aus der Schwimmlage: höchstens so schnell wie beim Übergang ins Schwimmen)
      if (f.aus.lengthSq() > 1e-8) naehere(f.aus, NULLPUNKT, dt, 16, S.wasserBeinTempo * 1.8); else f.aus.set(0, 0, 0);
      f.ausNeigung *= Math.exp(-dt * 12);
    }
    // (die Fußspitze dreht nur, solange der Fuß in der Luft ist; am Boden bliebe sie sonst nicht am Ort)
    const spreiz = imWasser ? 0 : mische(KB.auswaerts[0], KB.auswaerts[1], bewegt ? laufAnteil : 0);
    for (const f of fuesse) if (f.schwingt || !z.amBoden || imWasser) f.auswaerts += (spreiz - f.auswaerts) * (1 - Math.exp(-dt * 14)); else if (Math.abs(drehrate) > 0.4) f.auswaerts += (spreiz - f.auswaerts) * (1 - Math.exp(-dt * 4));
    richteBeineAus(z.pos.x + lx * seit + sinG * vorB, z.pos.z + lz * seit + cosG * vorB, M.hueftBreite, sinG, cosG);
  }

  // Gewichtsverlagerung (W3): Zielwerte für seit, vorB, kipp, feder, steig, luft und bremst
  let beschlJetzt = 0;
  function verlagere(dt, bewegt, imWasser) {
    beschlJetzt = dt > 0 ? (z.tempo - tempoAlt) / dt : 0; tempoAlt = z.tempo;
    if (!(dt > 0)) return;
    const an = (rate) => 1 - Math.exp(-dt * rate), hocke = z.hocke || 0;
    luft += ((z.amBoden || imWasser ? 0 : 1) - luft) * an(z.amBoden ? 9 : 12);
    // Aufkommen: Das Becken sinkt mit der Fallgeschwindigkeit weiter und federt gedämpft zurück
    if (z.amBoden && fallTempo > 0) { if (!imWasser) federV = -Math.min(KB.feder.hoechstens, fallTempo * KB.feder.anteil) * mische(1, KB.feder.imLauf, klemme(z.tempo / 3, 0, 1)); fallTempo = 0; }
    if (feder || federV) {
      const w = KB.feder.kreis;
      for (let i = 0, n = Math.max(1, Math.ceil(dt / 0.008)); i < n; i++) { const h = dt / n; federV += (-w * w * feder - 2 * KB.feder.daempfung * w * federV) * h; feder += federV * h; }
      if (Math.abs(feder) < 2e-4 && Math.abs(federV) < 2e-3) feder = federV = 0;
    }
    // Steigung des zurückgelegten Wegs (Hang und Treppe)
    if (hoeheAlt !== null && z.amBoden && bewegt && z.tempo > 0.4) steig += (klemme((z.sichtY - hoeheAlt) / (z.tempo * dt), -1, 1) - steig) * an(4); else steig *= 1 - an(5);
    hoeheAlt = z.sichtY;
    bremst += ((z.amBoden && !imWasser ? klemme(-beschlJetzt / B.bremsen, 0, 1) : 0) - bremst) * an(beschlJetzt < 0 ? 14 : 7);
    // Kurve: Der Körper lehnt sich so weit hinein, wie es die Fliehkraft verlangt
    const kZiel = z.amBoden && !imWasser && bewegt ? klemme(Math.atan(z.tempo * drehrate / 9.81) * KB.kurve.anteil, -KB.kurve.max, KB.kurve.max) : 0;
    kurve += (kZiel - kurve) * an(KB.kurve.rate);
    // Tragendes Bein: im Gang das stehende, im Stand wechselt das Gewicht in unregelmäßigen Abständen das Bein
    let sZiel = 0, kippZiel = 0;
    if (bewegt && !imWasser) {
      const t = Math.cos(2 * Math.PI * (phase - 1 + G.stand / 2)), amp = mische(KB.gang.seit[0], KB.gang.seit[1], laufAnteil);
      sZiel = t * amp; kippZiel = t * mische(KB.gang.kipp[0], KB.gang.kipp[1], laufAnteil); spiel = 0; spielWechsel = 1.5;
    } else if (z.amBoden && !imWasser && !hocke && z.duck < 0.05) {
      spielWechsel -= dt;
      if (spielWechsel <= 0) { if (spiel > 0.5) spielbein = -spielbein; spiel = 1; const q = Math.abs(Math.sin(z.strecke * 13.7 + spielbein * 3.1 + stillSeit)); spielWechsel = KB.stand.wechsel[0] + (KB.stand.wechsel[1] - KB.stand.wechsel[0]) * q; }
      sZiel = spiel * spielbein * KB.stand.seit; kippZiel = -spiel * spielbein * KB.stand.kipp;
    } else spiel = 0;
    const rs = bewegt ? 18 : KB.stand.rate;
    seit += (sZiel + kurve * KB.kurve.becken - seit) * an(rs);
    kipp += (kippZiel + kurve - kipp) * an(bewegt ? 14 : KB.stand.rate);
    // (nach vorn geneigt schiebt sich das Becken nach hinten, damit das Gewicht über den Füßen bleibt)
    const vZiel = imWasser || !z.amBoden ? 0 : -(z.duck * KB.gegen.duck + hocke * KB.gegen.hocke) + feder * KB.gegen.feder - bremst * KB.gegen.bremsen;
    vorB += (vZiel - vorB) * an(16);
  }

  // Sitz im Sattel (auch während des Auf- und Absitzens): Becken, Füße und Haltung werden vorgegeben.
  // s: { x, y, z: Becken in Weltkoordinaten; gier; neigung: Rumpf nach vorn (rad); spreiz: Hüftbreite (Anteil);
  //      fuss: [{ x, y, z, neigung }, …] links und rechts; arm: 0 … 1 Zügelhaltung; wippen: Bewegung der Hände }
  function sitze(dt, s) {
    const sinG = Math.sin(s.gier), cosG = Math.cos(s.gier);
    lx = cosG; lz = -sinG;
    hueftY = s.y;
    figur.wurzel.position.set(s.x, s.y - M.huefte, s.z);
    figur.wurzel.rotation.set(0, s.gier, 0);
    figur.rumpf.position.set(0, M.huefte, 0);
    // (Mega-Auftrag 6.1: direkt = die Haltung gibt die Neigung schon weich vor; ohne Nachlauf stimmt die Lage der Schultern)
    if (s.direkt) figur.rumpf.rotation.x = s.neigung; else figur.rumpf.rotation.x += (s.neigung - figur.rumpf.rotation.x) * (1 - Math.exp(-dt * 10));
    figur.rumpf.rotation.y = 0; figur.rumpf.rotation.z = 0; lastAnteil = 0;
    if (figur.schultergurt) { figur.schultergurt.rotation.y = 0; figur.stoff.setzeDrehung(0); } beckenGier = 0; schulterGier = 0; ruheKoerper(); for (const f of fuesse) f.auswaerts = 0;
    // (Mega-Auftrag 5.1: Der Kopf federt gedämpft mit dem Auf und Ab des Sattels, nie stärker als der Pferdekopf nickt)
    const KR = FB.kopf.reiten, kmax = s.kopfMax !== undefined ? s.kopfMax : 0.03;
    if (reitY === null || !(dt > 0) || dt > 0.2) { reitY = s.y; reitVy = 0; }
    else {
      const vy = (s.y - reitY) / dt, ay = klemme((vy - reitVy) / dt, -80, 80);
      reitY = s.y; reitVy = vy;
      for (let i = 0, n = Math.max(1, Math.ceil(dt / 0.01)); i < n; i++) {
        const h = dt / n, w = KR.feder;
        reitNickV += (-w * w * reitNick - 2 * KR.daempfung * w * reitNickV + KR.anregung * ay) * h;
        reitNick += reitNickV * h;
      }
    }
    // (weich begrenzt: nie weiter als kmax; die Feder selbst wird erst beim Doppelten gekappt)
    if (Math.abs(reitNick) > 2 * kmax) { reitNick = Math.sign(reitNick) * 2 * kmax; reitNickV *= 0.3; }
    const nick = kmax > 1e-5 ? kmax * Math.tanh(reitNick / kmax) : 0;
    figur.kopf.rotation.set(-figur.rumpf.rotation.x * 0.7 + nick, 0, 0);
    figur.kopf.position.y = kopfY0() - (kmax > 1e-5 ? (nick / kmax) * KR.hub : 0);
    kopfVoraus = 0;
    armSchwung = 0;
    figur.wurzel.updateMatrixWorld(true);
    figur.arme.forEach((a, i) => {
      // Grundhaltung (Zügel), darüber wahlweise die Hand per IK an einen Punkt (Sattel)
      if (a.basisX === undefined) { a.basisX = a.schulter.rotation.x; a.basisE = a.ellbogen.rotation.x; }
      // (Mega-Auftrag 7.2: Zügel der Lenkseite annehmen: Hand etwas zurück und nach außen; zug links positiv, seite +1
      // ist der linke Arm)
      const zieht = s.zug ? Math.max(0, s.zug * a.seite) * s.arm : 0;
      a.basisX += (mische(0, -0.55 + s.wippen, s.arm) + 0.32 * zieht - a.basisX) * Math.min(1, dt * 10);
      a.basisE += (mische(-0.18, -1.15 - s.wippen, s.arm) - 0.3 * zieht - a.basisE) * Math.min(1, dt * 10);
      a.schulter.rotation.set(a.basisX, 0, a.seite * (mische(0.09, 0.05, s.arm) + 0.12 * zieht));
      a.ellbogen.rotation.x = a.basisE;
      // (genau: die Mitte der Faust kommt ans Ziel, Mega-Auftrag 6.1)
      if (s.hand && s.hand[i] && s.handGewicht[i] > 0) greife(a, s.hand[i], s.handGewicht[i], s.genau ? (a === figur.armRechts ? figur.hand : figur.handLinks).position : null);
    });
    fuesse.forEach((f, i) => {
      const q = s.fuss[i];
      f.pos.set(q.x, q.y, q.z);
      f.schwingt = false; f.gier = s.gier + f.seite * 0.25 * s.arm; f.neigung = q.neigung || 0; f.hang = 0; f.abroll = 0; f.abrollRest = 0; f.knieY = 0.1 + (q.knieHoch || 0);
      f.aus.set(0, 0, 0); f.ausNeigung = 0;
      // Knie nach vorn und außen (um den Pferdeleib)
      f.knieEigen = true;
      f.knieX = sinG + lx * f.seite * 0.9 * s.arm; f.knieZ = cosG + lz * f.seite * 0.9 * s.arm;
    });
    richteBeineAus(s.x, s.z, M.hueftBreite * s.spreiz, sinG, cosG);
    rumpfGier = s.gier; letzteGier = s.gier; drehrate = 0; warBewegt = false; warAmBoden = true; warImWasser = false;
  }

  // Arm per IK zu einem Punkt führen (Hand am Sattel). gewicht 0 … 1 mischt mit der Grundhaltung.
  // spitze (wahlweise, Mega-Auftrag 6.1): Punkt im Raum des Unterarms (Ellbogengelenk), der genau ans Ziel kommt, etwa die
  // Mitte der Faust; ohne spitze zielt die IK wie bisher mit dem Handgelenk.
  const LO = 0.17 * GR, LU = 0.165 * GR;
  const S3 = new THREE.Vector3(), T3 = new THREE.Vector3(), U3 = new THREE.Vector3(), W3 = new THREE.Vector3(), E3 = new THREE.Vector3();
  const X3 = new THREE.Vector3(), Y3 = new THREE.Vector3(), Z3 = new THREE.Vector3(), F3 = new THREE.Vector3();
  const basis = new THREE.Matrix4(), basis2 = new THREE.Matrix4(), qa = new THREE.Quaternion(), qb = new THREE.Quaternion();
  function greife(a, weltZiel, gewicht, spitze = null) {
    if (spitze) { greifeGenau(a, weltZiel, gewicht, spitze); return; }
    T3.copy(weltZiel); figur.rumpf.worldToLocal(T3);
    S3.copy(a.schulter.position);
    U3.subVectors(T3, S3);
    let d = U3.length();
    if (d < 1e-4) return;
    U3.multiplyScalar(1 / d);
    d = klemme(d, Math.abs(LO - LU) + 0.02, (LO + LU) * 0.995);
    const anteil = (LO * LO - LU * LU + d * d) / (2 * d), hoch = Math.sqrt(Math.max(0, LO * LO - anteil * anteil));
    // Der Ellbogen zeigt nach unten, hinten und außen
    W3.set(a.seite * 0.5, -1, -0.6); W3.addScaledVector(U3, -W3.dot(U3));
    if (W3.lengthSq() < 1e-6) W3.set(a.seite, 0, 0);
    W3.normalize();
    E3.copy(S3).addScaledVector(U3, anteil).addScaledVector(W3, hoch);
    Y3.subVectors(S3, E3).normalize();
    F3.copy(S3).addScaledVector(U3, d).sub(E3).normalize();
    X3.crossVectors(Y3, F3);
    if (X3.lengthSq() < 1e-8) X3.set(1, 0, 0);
    X3.normalize();
    Z3.crossVectors(X3, Y3).normalize();
    qb.setFromRotationMatrix(basis.makeBasis(X3, Y3, Z3));
    const beugung = Math.atan2(-F3.dot(Z3), -F3.dot(Y3));
    qa.copy(a.schulter.quaternion).slerp(qb, gewicht);
    a.schulter.quaternion.copy(qa);
    a.ellbogen.rotation.x = mische(a.ellbogen.rotation.x, beugung, gewicht);
  }
  // Genaue Lösung für einen Punkt g = (gx, gy, 0) am Unterarm (Scharnier um die x-Achse des Ellbogens, Ellbogen bei
  // (0, −lo, 0) unter der Schulter): Die Beugung β folgt aus dem Abstand d, |q(β)|² = gx² + lo² + gy² − 2·lo·gy·cos β;
  // dann dreht die Schulter q(β) auf die Zielrichtung, der Ellbogen zeigt dabei nach unten, hinten und außen.
  function greifeGenau(a, weltZiel, gewicht, g) {
    const eltern = a.schulter.parent;
    T3.copy(weltZiel); eltern.worldToLocal(T3);
    S3.copy(a.schulter.position);
    U3.subVectors(T3, S3);
    let d = U3.length();
    if (d < 1e-4) return;
    U3.multiplyScalar(1 / d);
    const lo = -a.ellbogen.position.y, gx = g.x, gy = g.y, rest = gx * gx + lo * lo + gy * gy;
    const dMax = Math.sqrt(gx * gx + (lo + Math.abs(gy)) * (lo + Math.abs(gy))) * 0.9995, dMin = Math.sqrt(gx * gx + (lo - Math.abs(gy)) * (lo - Math.abs(gy))) + 0.01;
    d = klemme(d, dMin, dMax);
    const beta = -Math.acos(klemme((d * d - rest) / (-2 * lo * gy), -1, 1));
    // Spitze und Ellbogen im Raum der Schulter (vor ihrer Drehung)
    X3.set(gx, -lo + gy * Math.cos(beta), gy * Math.sin(beta)).normalize();
    E3.set(0, -lo, 0); E3.addScaledVector(X3, -E3.dot(X3));
    if (E3.lengthSq() < 1e-8) E3.set(0, 0, -1).addScaledVector(X3, X3.z);
    Y3.copy(E3).normalize(); Z3.crossVectors(X3, Y3);
    basis.makeBasis(X3, Y3, Z3);
    // Ziel: Spitze in Richtung U, Ellbogen zur Seite des Hinweises
    W3.set(a.seite * 0.5, -1, -0.6); W3.addScaledVector(U3, -W3.dot(U3));
    if (W3.lengthSq() < 1e-6) W3.set(a.seite, 0, 0).addScaledVector(U3, -U3.x * a.seite);
    W3.normalize(); F3.crossVectors(U3, W3);
    basis2.makeBasis(U3, W3, F3);
    basis.transpose(); basis2.multiply(basis);
    qb.setFromRotationMatrix(basis2);
    qa.copy(a.schulter.quaternion).slerp(qb, gewicht);
    a.schulter.quaternion.copy(qa);
    a.ellbogen.rotation.set(mische(a.ellbogen.rotation.x, beta, gewicht), 0, 0);
  }

  // Freie Körperhaltung (Sturzrolle beim Abspringen): Becken und Drehung des ganzen Körpers sind vorgegeben.
  // k: { pos: Becken (Welt), quat: Drehung des Körpers, rumpf: Beugung des Rumpfs nach vorn (rad),
  //      kopf: Kinn zur Brust (rad), fuss: [Knöchel links, rechts] (Welt), arme: [{ x, z, e }, { x, z, e }] }
  const hp = [new THREE.Vector3(), new THREE.Vector3()], quer = new THREE.Vector3(), vorn = new THREE.Vector3();
  function koerper(dt, k) {
    figur.wurzel.position.copy(k.pos); figur.wurzel.quaternion.copy(k.quat);
    figur.rumpf.position.set(0, 0, 0); figur.rumpf.rotation.set(k.rumpf, 0, 0);
    if (figur.schultergurt) { figur.schultergurt.rotation.y = 0; figur.stoff.setzeDrehung(0); } beckenGier = 0; schulterGier = 0; ruheKoerper(); for (const f of fuesse) f.auswaerts = 0;
    figur.kopf.rotation.set(k.kopf, 0, 0); figur.kopf.position.y = kopfY0(); kopfVoraus = 0; reitY = null;
    figur.arme.forEach((a, i) => {
      const w = k.arme[i];
      a.schulter.rotation.set(w.x, 0, a.seite * w.z); a.ellbogen.rotation.x = w.e;
      a.basisX = w.x; a.basisE = w.e;
    });
    quer.set(1, 0, 0).applyQuaternion(k.quat);
    vorn.set(0, 0.3, 1).applyQuaternion(k.quat);      // die Knie zeigen nach vorn zur Brust
    hueftY = k.pos.y; armSchwung = 0;
    for (const f of fuesse) {
      f.hueftPunkt = hp[f.index].copy(k.pos).addScaledVector(quer, f.seite * M.hueftBreite);
      f.pos.copy(k.fuss[f.index]);
      f.schwingt = false; f.abroll = 0; f.abrollRest = 0; f.hang = 0; f.neigung = 0; f.aus.set(0, 0, 0); f.ausNeigung = 0;
      f.knieEigen = true; f.knieX = vorn.x; f.knieY = vorn.y; f.knieZ = vorn.z;
      f.quat = k.quat;
    }
    richteBeineAus(k.pos.x, k.pos.z, M.hueftBreite, 0, 1);
    for (const f of fuesse) { f.hueftPunkt = null; f.quat = null; f.knieY = 0.1; }
    warBewegt = false; warAmBoden = true; warImWasser = false; drehrate = 0;
  }

  return {
    aktualisiere, setzeZurueck, sitze, koerper, fuesse, gang: G,
    greife,   // (Etappe M3: Arm per IK zu einem Weltpunkt, etwa die Hand am Zügel)
    get phase() { return phase; },
    get hueftY() { return hueftY; },
    get schrittlaenge() { return schrittlaenge; },
    get schwimmPhase() { return schwimmPhase; },
  };
}
