// Animation des Pferdes: Beinfolge je Gangart (Schritt Viertakt, Trab Zweitakt, Galopp Dreitakt
// mit Schwebephase), Hufplatzierung auf dem Boden, Auf und Ab des Körpers, Kopf, Mähne, Schweif,
// Eigenbewegungen im Stand (Atmen, Schweifschlag, Ohrenspiel, Kopfsenken), Sprung und Schwimmen.
import * as THREE from 'three';
import { CONFIG } from '../config.js';
import { klemme, mische, glattstufe, zufallsgenerator } from '../kern/rauschen.js';
import { hyp } from '../kern/mathe.js';

const UNTEN = new THREE.Vector3(0, -1, 0);
const WERTE = ['zyklus', 'stand', 'hub', 'wippen', 'nicken'];

// ereignis(name, daten): 'huf' bei jedem Aufsetzen eines Hufs, 'schnauben' gelegentlich im Stand
export function erzeugePferdanimation(modell, physik, gelaende, ereignis) {
  const P = CONFIG.pferd, R = P.ruhe, M = modell.masse, k = modell.massstab;
  const rnd = zufallsgenerator(8231);
  const zwischen = ([a, b]) => a + rnd() * (b - a);
  const beine = modell.beine.map((teile) => ({
    teile, index: teile.index, vorn: teile.vorn, seite: teile.seite, gelenk: M.gelenke[teile.index],
    pos: new THREE.Vector3(), start: new THREE.Vector3(), ziel: new THREE.Vector3(), welt: new THREE.Vector3(),
    schwingt: false, t: 0, t0: 0, frei: 0, ruheschritt: false,
  }));
  const STUETZEN = [[0, P.gang.stand], [P.schritt, P.gang.schritt], [P.trab, P.gang.trab], [P.galopp, P.gang.galopp]];
  const G = { zyklus: 1.2, stand: 0.7, hub: 0.06, wippen: 0, nicken: 0, aufsetzen: [0.25, 0.75, 0, 0.5] };
  let z = null, phase = 0, zeit = 0, bereit = false, wippen = 0, galoppAnteil = 0, trabAnteil = 0;
  let schweifSchlag = 0, naechsterSchweif = 3, naechstesOhr = 2, kopfTief = 0, kopfZiel = 0, naechsterKopf = zwischen(R.kopfAlleSek), kopfBis = 0;
  // Trinken (Etappe M5): zusätzliches Senken des Halses, bis die Maulspitze auf der vorgegebenen Höhe ist (Regelung
  // über die Lage der Maulspitze im letzten Bild)
  let tauch = 0;
  const maulWelt = new THREE.Vector3(0, -999, 0);
  let naechstesSchnauben = zwischen(R.schnaubenAlleSek), ohrZucken = [0, 0], warBewegt = false, warSprung = false, warSchwimmt = false;
  let fx = 0, fz = 1, lenk = 0, brems = 0, blick = 0, kauen = 0, rueckAnteil = 0;
  const KO = P.kopf;
  const H = new THREE.Vector3(), K = new THREE.Vector3(), A = new THREE.Vector3();
  const n = new THREE.Vector3(), beuge = new THREE.Vector3(), r = new THREE.Vector3();
  const weich = (t) => t * t * (3 - 2 * t);

  const boden = (x, zz) => physik.bodenhoehe(x, zz, z.pos.y + P.sprung.stufe + 0.02, 0.02) + M.huf;

  function gangwerte(tempo, dt) {
    let i = 1;
    while (i < STUETZEN.length - 1 && tempo > STUETZEN[i][0]) i++;
    let [v0, a] = STUETZEN[i - 1], [v1, b] = STUETZEN[i];
    let t = klemme((tempo - v0) / (v1 - v0), 0, 1);
    // (Mega-Auftrag 7.3: beim Zurücktreten die eigene Fußfolge, aus dem Stand übergeblendet)
    if (z && z.rueckwaerts) { a = P.gang.stand; b = P.gang.rueck; t = klemme(tempo / 0.25, 0, 1); }
    const nach = dt > 0 ? 1 - Math.exp(-dt * P.gangRate) : 1;
    for (const w of WERTE) G[w] += (mische(a[w], b[w], t) - G[w]) * nach;
    for (let j = 0; j < 4; j++) G.aufsetzen[j] += (mische(a.aufsetzen[j], b.aufsetzen[j], t) - G.aufsetzen[j]) * nach;
    galoppAnteil = klemme((tempo - P.trab) / (P.galopp - P.trab), 0, 1);
    trabAnteil = klemme((tempo - P.schritt) / (P.trab - P.schritt), 0, 1) * (1 - galoppAnteil);
  }

  // Körper ausrichten (Lage, Blickrichtung, Neigung, Wippen) und die Gelenke in Weltkoordinaten bestimmen
  function richteKoerper(dt) {
    const sprungNeigung = z.springt ? -0.34 * Math.cos(Math.PI * z.sprungAnteil) : 0;
    const gangNeigung = G.nicken * 0.6 * galoppAnteil * Math.sin(2 * Math.PI * (phase - 0.32));
    // Wippen: Schritt und Trab zweimal je Zyklus, Galopp einmal (hoch in der Schwebephase)
    const zwei = -Math.cos(4 * Math.PI * (phase + 0.04));
    const eins = Math.cos(2 * Math.PI * (phase - 0.82));
    const ziel = z.tempo > 0.12 && !z.springt ? G.wippen * mische(zwei, eins, galoppAnteil) : 0;
    wippen += (ziel - wippen) * Math.min(1, dt * 30);
    const schwimmWippen = z.schwimmAnteil * 0.03 * Math.sin(zeit * 3.2);
    const ko = modell.koerper;
    ko.position.set(z.pos.x, (z.sichtY !== undefined ? z.sichtY : z.pos.y) + z.sprungY + M.mitteHoch + wippen + schwimmWippen, z.pos.z);
    ko.rotation.y = z.gier;
    ko.rotation.x += (z.neigung + gangNeigung + sprungNeigung - ko.rotation.x) * Math.min(1, dt * 14);
    // leichte Schräglage in der Kurve
    const lage = klemme(-z.drehrate * z.tempo * 0.012, -0.13, 0.13);
    ko.rotation.z += (lage - ko.rotation.z) * Math.min(1, dt * 6);
    ko.updateMatrixWorld(true);
    for (const b of beine) b.welt.copy(b.gelenk).applyMatrix4(ko.matrixWorld);
  }

  function stelleHin(b) {
    b.pos.set(b.welt.x, boden(b.welt.x, b.welt.z), b.welt.z);
    b.schwingt = false; b.ruheschritt = false;
  }

  function setzeZurueck(zustand) {
    z = zustand;
    fx = Math.sin(z.gier); fz = Math.cos(z.gier);
    gangwerte(0, 0);
    modell.koerper.rotation.x = z.neigung; modell.koerper.rotation.z = 0;
    wippen = 0; phase = 0;
    richteKoerper(0);
    for (const b of beine) stelleHin(b);
    warBewegt = false; warSprung = false; warSchwimmt = z.schwimmt; bereit = true;
  }

  // verhalten (ohne Reiter): { kopfTief: 0 … 1, blick: −1 … 1 (Kopf zur Seite), kauen: 0 … 1, wachsam } oder null
  function aktualisiere(dt, zustand, reiter, verhalten = null) {
    z = zustand;
    if (!bereit) setzeZurueck(zustand);
    zeit += dt;
    fx = Math.sin(z.gier); fz = Math.cos(z.gier);
    gangwerte(z.tempo, dt);
    const bewegt = z.tempo > (warBewegt ? 0.08 : 0.16) && !z.springt && !z.schwimmt;
    if (bewegt) phase = (phase + (z.tempo / G.zyklus) * dt) % 1;
    richteKoerper(dt);

    if (z.schwimmt) {
      // Schwimmen: Die Beine rudern unter dem Körper
      const takt = zeit * 1.25;
      for (const b of beine) {
        const w = 2 * Math.PI * (takt + P.gang.trab.aufsetzen[b.index]);
        r.set(b.welt.x + fx * 0.28 * Math.cos(w), b.welt.y - (0.82 - 0.13 * Math.sin(w)) * k, b.welt.z + fz * 0.28 * Math.cos(w));
        b.pos.lerp(r, 1 - Math.exp(-dt * 10));
        b.schwingt = false; b.ruheschritt = false;
      }
    } else if (z.springt) {
      // Sprung: Vorderbeine angezogen, Hinterbeine drücken ab und werden nachgezogen; zur Landung strecken sich die Vorderbeine
      const u = z.sprungAnteil;
      for (const b of beine) {
        let vor, tief;
        if (b.vorn) { vor = mische(0.18, 0.38, u); tief = mische(mische(0.78, 0.6, glattstufe(0, 0.35, u)), 1.12, glattstufe(0.62, 1, u)); }
        else { vor = mische(-0.5, 0.05, u); tief = mische(mische(1.14, 0.66, glattstufe(0.1, 0.5, u)), 1.1, glattstufe(0.75, 1, u)); }
        r.set(b.welt.x + fx * vor * k, b.welt.y - tief * k, b.welt.z + fz * vor * k);
        r.y = Math.max(r.y, boden(r.x, r.z));
        b.pos.lerp(r, 1 - Math.exp(-dt * 22));
        b.schwingt = false; b.ruheschritt = false;
      }
    } else {
      if (warSprung || warSchwimmt) for (const b of beine) { b.pos.y = boden(b.pos.x, b.pos.z); b.schwingt = false; }
      const halbStand = G.stand * G.zyklus * 0.5;
      for (const b of beine) {
        const phi = (((phase - G.aufsetzen[b.index]) % 1) + 1) % 1;       // 0 = dieser Huf setzt auf
        const amBoden = phi < G.stand;
        if (bewegt) {
          b.ruheschritt = false;
          if (!amBoden && !b.schwingt) {
            b.schwingt = true; b.start.copy(b.pos); b.frei = 0;
            b.t0 = Math.min(0.9, (phi - G.stand) / (1 - G.stand)); b.t = b.t0;
          }
          if (b.schwingt) {
            if (amBoden) {
              // Aufsetzen
              b.schwingt = false; b.pos.copy(b.ziel);
              ereignis('huf', { x: b.pos.x, y: b.pos.y - M.huf, z: b.pos.z, bein: b.index, gier: z.gier, staerke: 0.35 + 0.65 * klemme(z.tempo / P.galopp, 0, 1) });
            } else {
              b.t = Math.max(b.t, (phi - G.stand) / (1 - G.stand));
              // Ziel: unter dem Gelenk zum Zeitpunkt des Aufsetzens, um die halbe Standstrecke voraus (beim Zurücktreten
              // dahinter: Das Gelenk bewegt sich rückwärts)
              const vor = ((1 - phi) * G.zyklus + halbStand) * (z.rueckwaerts ? -1 : 1);
              const tx = b.welt.x + fx * vor, tz = b.welt.z + fz * vor;
              b.ziel.set(tx, boden(tx, tz), tz);
              const u = klemme((b.t - b.t0) / (1 - b.t0), 0, 1), s = mische(u, weich(u), 0.55);
              // über niedrige Hindernisse (Stufe, Balken) hinwegheben
              const mx = mische(b.start.x, b.ziel.x, 0.5), mz = mische(b.start.z, b.ziel.z, 0.5);
              b.frei = Math.max(b.frei, boden(mx, mz) - mische(b.start.y, b.ziel.y, 0.5) - G.hub + 0.06, 0);
              b.pos.set(mische(b.start.x, b.ziel.x, s), mische(b.start.y, b.ziel.y, s) + (G.hub + b.frei) * Math.sin(Math.PI * u), mische(b.start.z, b.ziel.z, s));
            }
          }
        } else if (b.schwingt) {
          // Angehalten: den Schritt zügig unter dem Gelenk zu Ende führen
          if (!b.ruheschritt) { b.ruheschritt = true; b.start.copy(b.pos); b.t = 0; }
          b.t += dt / 0.22;
          b.ziel.set(b.welt.x, boden(b.welt.x, b.welt.z), b.welt.z);
          const u = Math.min(1, b.t), s = weich(u);
          b.pos.set(mische(b.start.x, b.ziel.x, s), mische(b.start.y, b.ziel.y, s) + 0.05 * Math.sin(Math.PI * u), mische(b.start.z, b.ziel.z, s));
          if (u >= 1) { b.schwingt = false; b.ruheschritt = false; b.pos.copy(b.ziel); ereignis('huf', { x: b.pos.x, y: b.pos.y - M.huf, z: b.pos.z, bein: b.index, gier: z.gier, staerke: 0.2 }); }
        }
      }
      // Im Stand: ein Huf nach dem anderen rückt unter sein Gelenk, wenn er zu weit abseits steht
      if (!bewegt && !beine.some((b) => b.schwingt)) {
        let wahl = null, weit = 0.2;
        for (const b of beine) {
          const ab = hyp(b.pos.x - b.welt.x, b.pos.z - b.welt.z);
          if (ab > weit || Math.abs(b.pos.y - boden(b.pos.x, b.pos.z)) > 0.04) { weit = Math.max(ab, weit); wahl = b; }
        }
        if (wahl) { wahl.schwingt = true; wahl.ruheschritt = true; wahl.start.copy(wahl.pos); wahl.t = 0; }
      }
    }
    warBewegt = bewegt; warSprung = z.springt; warSchwimmt = z.schwimmt;

    eigenbewegung(dt, bewegt, reiter, verhalten);
    richteBeineAus();
    // (Maulspitze für das nächste Bild: Trinken, Tests)
    modell.kopf.updateWorldMatrix(true, false);
    maulWelt.copy(M.maul).applyMatrix4(modell.kopf.matrixWorld);
  }

  // Kopf, Hals, Ohren, Mähne, Schweif und Atmung
  function eigenbewegung(dt, bewegt, reiter, verhalten) {
    const ruhig = !bewegt && !z.springt && !z.schwimmt;
    // Atmen: Flanken heben und senken sich, nach Anstrengung schneller
    const muede = 1 - z.ausdauer / z.ausdauerMax;
    modell.rumpf.scale.x = 1 + R.atemHub * (1 + 2 * muede) * Math.sin(2 * Math.PI * R.atemProSek * (1 + 2.5 * muede) * zeit);
    // Kopfsenken: nach dem Verhalten (Grasen, Trinken), sonst gelegentlich im Stand (nur ohne Reiter)
    if (verhalten && !reiter) {
      kopfZiel = z.springt || z.schwimmt ? 0 : verhalten.kopfTief;
      if (verhalten.wachsam) naechstesOhr -= dt * 2;
    } else if (ruhig && !reiter) {
      naechsterKopf -= dt;
      if (naechsterKopf <= 0 && kopfZiel === 0) { kopfZiel = 1; kopfBis = zwischen(R.kopfDauerSek); }
      if (kopfZiel === 1) { kopfBis -= dt; if (kopfBis <= 0) { kopfZiel = 0; naechsterKopf = zwischen(R.kopfAlleSek); } }
    } else { kopfZiel = 0; naechsterKopf = Math.max(naechsterKopf, 4); }
    kopfTief += (kopfZiel - kopfTief) * (1 - Math.exp(-dt * 1.6));
    blick += ((verhalten && !reiter ? verhalten.blick : 0) - blick) * (1 - Math.exp(-dt * 2.2));
    kauen += ((verhalten && !reiter ? verhalten.kauen : 0) - kauen) * (1 - Math.exp(-dt * 3));
    // Hals und Kopf gehen mit dem Gang: im Schritt leichtes Pendeln, im Trab mäßiges Nicken,
    // im Galopp deutliches Nicken im Takt der Sprünge. Der Kopf schwingt dem Hals leicht verzögert nach.
    // (Mega-Auftrag 7.3: beim Zurücktreten nickt er nicht; Hals etwas gehoben, Nase etwas herangenommen)
    rueckAnteil += ((z.rueckwaerts ? 1 : 0) - rueckAnteil) * (1 - Math.exp(-dt * 4));
    const schrittAnteil = bewegt ? klemme(z.tempo / P.schritt, 0, 1) * (1 - trabAnteil - galoppAnteil) * (1 - rueckAnteil) : 0;
    const nick = (v) => KO.nickenSchritt * schrittAnteil * Math.sin(4 * Math.PI * (phase - v))
      + KO.nickenTrab * trabAnteil * Math.sin(4 * Math.PI * (phase - v) + 0.6)
      + KO.nickenGalopp * galoppAnteil * Math.sin(2 * Math.PI * (phase - 0.3 - v));
    const nicken = bewegt ? nick(0) : 0.012 * Math.sin(zeit * 0.9);
    // In der Kurve wenden sich Hals und Kopf in die Kurvenrichtung
    // (Mega-Auftrag 7.2: zuerst Kopf und Hals nach der Lenkabsicht, dann folgt der Körper)
    const dreh = z.tempo > 0.1 && !z.springt ? klemme(z.drehrate / P.drehMax, -1, 1) : 0;
    const lenkZiel = z.springt ? 0 : klemme(mische(dreh, z.lenkWunsch || 0, KO.lenkVoraus), -1, 1) * KO.lenken;
    lenk += (lenkZiel - lenk) * (1 - Math.exp(-dt * KO.lenkRate));
    // Beim Anhalten gleichen Kopf und Hals aus: hoch und zurück, danach wieder in die Ruhelage
    brems += (Math.min(KO.bremsenMax, (z.bremsung || 0) * KO.bremsen) - brems) * (1 - Math.exp(-dt * KO.bremsRate));
    if (verhalten && !reiter && verhalten.tauchZiel != null && !bewegt && maulWelt.y > -900) tauch = klemme(tauch + (maulWelt.y - verhalten.tauchZiel) * dt * 5, -0.35, 0.9);
    else tauch *= Math.exp(-dt * 2.5);
    const halsZiel = 0.78 - 0.07 * trabAnteil + 0.2 * galoppAnteil - 0.28 * z.schwimmAnteil + nicken + kopfTief * 1.25 - brems + tauch - KO.rueckHals * rueckAnteil
      + (z.springt ? 0.25 * Math.sin(Math.PI * z.sprungAnteil) : 0);
    modell.hals.rotation.x += (halsZiel - modell.hals.rotation.x) * Math.min(1, dt * (bewegt ? 34 : 12));
    // (Wendung von Hals und Kopf zusammen höchstens lenkMax: der Anteil des Blicks wird dafür gekürzt)
    const halsW = lenk * KO.lenkHals + blick * 0.5 * (1 - kopfTief), kopfW = lenk * KO.lenkKopf + blick * 0.55 * (1 - kopfTief);
    const kuerze = Math.min(1, KO.lenkMax / Math.max(1e-6, Math.abs(halsW + kopfW) * 0.62));
    modell.hals.rotation.z = -halsW * kuerze;
    modell.kopf.rotation.x = 1.55 - (modell.hals.rotation.x - 0.78) * 0.45 + (bewegt ? nick(KO.kopfVerzug) * KO.kopfNach : 0) - kopfTief * 0.2
      + 0.25 * z.schwimmAnteil + brems * 0.5 + kauen * kopfTief * 0.035 * Math.sin(zeit * 7.5) + KO.rueckKopf * rueckAnteil;
    modell.kopf.rotation.z = -kopfW * kuerze;
    // Ohrenspiel
    naechstesOhr -= dt;
    if (naechstesOhr <= 0) { ohrZucken[rnd() < 0.5 ? 0 : 1] = 1; if (rnd() < 0.3) ohrZucken[0] = ohrZucken[1] = 1; naechstesOhr = zwischen(R.ohrAlleSek); }
    modell.ohren.forEach((o, i) => {
      ohrZucken[i] = Math.max(0, ohrZucken[i] - dt * 4);
      o.gruppe.rotation.x = o.ruheX + 0.55 * Math.sin(Math.PI * ohrZucken[i]) + 0.5 * galoppAnteil;
      o.gruppe.rotation.z = o.seite * (0.25 + 0.4 * Math.sin(Math.PI * ohrZucken[i]));
    });
    // Mähne: liegt an, weht mit dem Tempo
    const wehen = klemme(z.tempo / P.galopp, 0, 1);
    modell.maehne.forEach((g, i) => {
      g.rotation.z = 0.12 + 0.1 * wehen * Math.sin(zeit * (9 + i * 1.3) + i * 1.7) + 0.02 * Math.sin(zeit * 1.1 + i);
      g.rotation.x = -0.5 * wehen + (bewegt ? 0.06 * Math.sin(2 * Math.PI * phase * 2 + i * 0.5) : 0);
    });
    // Schweif: hängt, schlägt im Stand gelegentlich, hebt sich und weht im Trab und Galopp
    if (ruhig) { naechsterSchweif -= dt; if (naechsterSchweif <= 0) { schweifSchlag = 1; naechsterSchweif = zwischen(R.schweifAlleSek); } }
    schweifSchlag = Math.max(0, schweifSchlag - dt * 1.1);
    const schlag = Math.sin(schweifSchlag * Math.PI * 3) * schweifSchlag;
    const s = modell.schweif;
    s[0].rotation.x = mische(-2.72, -2.05, wehen) + (bewegt ? 0.06 * Math.sin(4 * Math.PI * phase) : 0);
    s[0].rotation.z = 0.5 * schlag + (bewegt ? 0.12 * Math.sin(2 * Math.PI * phase) : 0);
    s[1].rotation.x = mische(-0.12, 0.28, wehen); s[1].rotation.z = 0.5 * schlag;
    s[2].rotation.x = mische(-0.1, 0.25, wehen); s[2].rotation.z = 0.4 * schlag + 0.1 * wehen * Math.sin(zeit * 11);
    // Schnauben
    if (ruhig) { naechstesSchnauben -= dt; if (naechstesSchnauben <= 0) { naechstesSchnauben = zwischen(R.schnaubenAlleSek); ereignis('schnauben', {}); } }
  }

  // Beine per IK ausrichten. Vorn beugt das Gelenk nach vorn, hinten (Sprunggelenk) nach hinten.
  function richteBeineAus() {
    const a = M.oberbein, bb = M.unterbein;
    for (const b of beine) {
      H.copy(b.welt);
      n.subVectors(b.pos, H);
      let d = n.length();
      if (d < 1e-4) { n.set(0, -1, 0); d = 1e-4; } else n.multiplyScalar(1 / d);
      d = klemme(d, 0.2 * k, (a + bb) * P.beinStreckung);
      A.copy(H).addScaledVector(n, d);
      const streck = Math.max(1, d / ((a + bb) * 0.999));           // Fesselgelenk: das Bein darf sich etwas strecken
      const la = a * streck, lb = bb * streck;
      const cosH = klemme((la * la + d * d - lb * lb) / (2 * la * d), -1, 1);
      const sinH = Math.sqrt(1 - cosH * cosH);
      const ri = b.vorn ? 1 : -1;
      beuge.set(fx * ri, 0.1, fz * ri);
      beuge.addScaledVector(n, -beuge.dot(n));
      if (beuge.lengthSq() < 1e-6) beuge.set(fx * ri, 0, fz * ri);
      beuge.normalize();
      K.copy(H).addScaledVector(n, la * cosH).addScaledVector(beuge, la * sinH);
      const t = b.teile;
      t.ober.position.copy(H); t.ober.scale.y = la;
      t.ober.quaternion.setFromUnitVectors(UNTEN, r.subVectors(K, H).normalize());
      t.unter.position.copy(K); t.unter.scale.y = lb;
      t.unter.quaternion.setFromUnitVectors(UNTEN, r.subVectors(A, K).normalize());
      t.huf.position.copy(A);
      t.huf.rotation.set(0, z.gier, 0);
    }
  }

  return {
    aktualisiere, setzeZurueck, beine, gang: G, get lenk() { return lenk; },
    get phase() { return phase; },
    get wippen() { return wippen; },
    get galoppAnteil() { return galoppAnteil; },
    get kopfTief() { return kopfTief; },
    // Maulspitze in der Welt (nach dem letzten Bild)
    get maul() { return maulWelt; },
    // Punkte des Körpers in Weltkoordinaten (Sattel, Steigbügel, Maul)
    punkt(lokal, aus) { return aus.copy(lokal).applyMatrix4(modell.koerper.matrixWorld); },
    schlageSchweif() { schweifSchlag = 1; },
  };
}
