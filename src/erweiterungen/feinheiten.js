// Himmel und Wetter: Feinheiten (Etappe E12). Bedingungen und Zustand der kleinen Einzelheiten: Talnebel am Morgen,
// Überstrahlen der Sonne, Abendrot auf den Wolken, Mondhof, Regenbogen nach dem Schauer, Blitzlicht im Dunst.
// Gezeichnet werden sie im Himmel (umwelt/himmel.js) und über die gemeinsame Nebel-Einhängung aller Materialien;
// hier steht, wann sie auftreten. Dazu die Schwebeteilchen (ein Zeichenaufruf, siehe _feinteilchen.js):
// Aufschlagspritzer des Regens, Atemwolken, fallendes Laub, Glühwürmchen, Mücken, Blütenstaub, Staub, und die Böen
// im Gras. Jede Einzelheit ist je Grafikstufe an oder aus (CONFIG.feinheiten.an).
import * as THREE from 'three';
import { zufallsgenerator } from '../kern/rauschen.js';
import { erzeugeFeinteilchen, ARTEN } from './_feinteilchen.js';
import { hyp } from '../kern/mathe.js';
import { BAUMARTEN } from '../daten/baeume.js';
import { fallAnteil, hashVon, blattFarbe, naturWerte } from '../umwelt/laub.js';

export default {
  id: 'feinheiten',
  reihenfolge: 60,
  erzeuge(K) {
    const C = K.CONFIG.feinheiten, H = K.himmel.fein;
    const an = {};
    for (const k of Object.keys(C.an)) an[k] = false;
    const z = { talnebel: 0, regenbogen: 0, schauer: 0, boeen: 0, tropfen: 0, atem: 0, laub: 0, gluehwuermchen: 0, insekten: 0, bluetenstaub: 0, staub: 0 };
    const fest = {};          // zum Testen und für Aufnahmen festgehaltene Werte (setze)
    const klemme = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
    const glatt = (a, b, x) => { const t = klemme((x - a) / (b - a)); return t * t * (3 - 2 * t); };
    // Grundhöhe des Talnebels: knapp über dem tiefsten Wasserspiegel der Welt
    let talHoehe = Infinity;
    for (const t of K.gelaende.teiche) talHoehe = Math.min(talHoehe, t.pegel);
    if (!Number.isFinite(talHoehe)) talHoehe = K.gelaende.hoehe(0, 0);
    talHoehe += C.talnebel.ueberWasser;

    // Nacht und Sonnenschein aus Sonnenstand und Bewölkung (wie im Himmel, aber ohne auf das nächste Bild zu warten)
    const nachtJetzt = () => 1 - glatt(-0.16, 0.02, K.tageslauf.sonne.y);
    const sonneJetzt = () => { const w = K.wetter.zustand; return glatt(-0.03, 0.22, K.tageslauf.sonne.y) * klemme(1 - 0.82 * glatt(0.35, 1, w.bewoelkung) - 0.1 * w.nebel); };
    // Talnebel: kühler, feuchter, windstiller Morgen; mit steigender Sonne löst er sich auf (0 … 1)
    function talnebelSoll() {
      const T = C.talnebel, s = K.tageslauf.sonne.y, w = K.wetter.zustand, j = K.jahr.werte;
      if (K.tageslauf.werte.uhr > 12) return 0;
      const zeit = glatt(T.sonneVon, T.sonneVoll, s) * (1 - glatt(T.sonneLoestAb, T.sonneWeg, s));
      const feucht = klemme(T.feuchte[j.jahreszeit] + T.feuchteNass * w.bodenNass);
      const kuehl = 1 - glatt(T.kuehlBis, T.warmAb, w.temperatur);
      const still = 1 - glatt(T.windBis, T.windWeg, w.wind);
      return zeit * feucht * kuehl * still * (1 - glatt(0.2, 0.6, w.regen));
    }
    // Regenbogen: Es hat eben geregnet (schauer), die Sonne steht tief und scheint wieder
    function regenbogenSoll() {
      const R = C.regenbogen, s = K.tageslauf.sonne.y, w = K.wetter.zustand;
      const sonne = glatt(R.sonneAb, R.sonneAb + 0.25, sonneJetzt()) * glatt(0.02, 0.1, s) * (1 - glatt(R.sonneBis, R.sonneWeg, s));
      return klemme(z.schauer * sonne * (1 - glatt(R.regenBis, R.regenBis + 0.3, w.regenfall)) * R.staerke);
    }

    // --- Schwebeteilchen -----------------------------------------------------------------------------------
    const zahlen = {};
    for (const art of ARTEN) zahlen[art] = Math.max(...Object.values(C.teilchen[art]));
    const T = erzeugeFeinteilchen(K.szene, zahlen);
    const rnd = zufallsgenerator(1212), zw = ([a, b]) => a + rnd() * (b - a);
    const takt = { tropfen: 0, laub: 0, glueh: 0, schwarm: 0, pollen: 0, windstaub: 0, baeume: 0 };
    const blick = new THREE.Vector3(), punkt = new THREE.Vector3(), nahLaub = [], nahAlle = [];
    let laubZahl = 0;
    const G = K.gelaende;
    // Punkt vor der Kamera in der Ebene (Entfernung von/bis, halber Öffnungswinkel); liefert punkt (x, z)
    function voraus(von, bis, winkel) {
      const k = K.kam.kamera.position, w = Math.atan2(blick.x, blick.z) + (rnd() * 2 - 1) * winkel, d = von + rnd() * (bis - von);
      punkt.set(k.x + Math.sin(w) * d, 0, k.z + Math.cos(w) * d);
      return punkt;
    }
    // Stärke der einzelnen Erscheinungen nach Zeit, Wetter und Jahreszeit (0 … 1)
    const staerke = {
      tropfen: () => K.wetter.zustand.regenfall,
      atem: () => 1 - glatt(C.atem.voll, C.atem.ab, K.wetter.zustand.temperatur),
      // (Mega-Auftrag N1: solange im Herbst Laub fällt; wie viel und welches, rechnet das Laubmodell je Baum)
      laub() { const j = K.jahr.werte, k = naturWerte(j).kahl; return j.jahreszeit === 'herbst' && k > 0 && k < 1 ? 1 - glatt(0.5, 0.9, K.wetter.zustand.schneedecke) : 0; },
      gluehwuermchen() {
        const W = C.gluehwuermchen, j = K.jahr.werte, w = K.wetter.zustand;
        const zeit = j.jahreszeit === 'sommer' ? 1 - glatt(W.sommerBis, W.sommerBis + 0.15, j.fortschritt) : j.jahreszeit === 'fruehling' ? glatt(W.fruehlingAb, 1, j.fortschritt) : 0;
        return zeit * glatt(W.nachtAb, 1, nachtJetzt()) * glatt(W.waermerAls, W.waermerAls + 3, w.temperatur) * (1 - glatt(0.05, 0.25, w.regen)) * (1 - glatt(W.windBis, W.windBis + 0.25, w.wind));
      },
      insekten() {
        const W = C.insekten, j = K.jahr.werte, w = K.wetter.zustand, s = K.tageslauf.sonne.y;
        const zeit = j.jahreszeit === 'sommer' ? 1 : j.jahreszeit === 'fruehling' ? glatt(0.6, 0.9, j.fortschritt) : j.jahreszeit === 'herbst' ? 1 - glatt(0, 0.3, j.fortschritt) : 0;
        // (mittags wenige, gegen Abend und am Morgen tanzen die Schwärme)
        return zeit * glatt(0.0, 0.08, s) * (1 - 0.65 * glatt(0.3, 0.7, s)) * glatt(W.waermerAls, W.waermerAls + 4, w.temperatur) * (1 - glatt(0.05, 0.25, w.regen)) * (1 - glatt(W.windBis, W.windBis + 0.25, w.wind));
      },
      bluetenstaub() {
        const W = C.bluetenstaub, j = K.jahr.werte, w = K.wetter.zustand;
        const zeit = j.jahreszeit === 'fruehling' ? glatt(W.fruehlingAb, W.fruehlingAb + 0.2, j.fortschritt) : j.jahreszeit === 'sommer' ? 1 - glatt(W.sommerBis, W.sommerBis + 0.2, j.fortschritt) : 0;
        return zeit * glatt(0.35, 0.7, sonneJetzt()) * (1 - glatt(0.05, 0.25, w.regen)) * (1 - glatt(0.1, 0.4, w.bodenNass));
      },
      staub() { const w = K.wetter.zustand; return (1 - glatt(C.staub.trockenUnter * 0.5, C.staub.trockenUnter, Math.max(w.bodenNass, w.matsch))) * (w.schneedecke < 0.05 ? 1 : 0) * (1 - glatt(0.05, 0.3, w.regen)); },
    };
    const wert = (art) => (an[art] ? klemme(fest[art] ?? staerke[art]()) : 0);

    function sucheBaeume() {
      const k = K.kam.kamera.position, r2 = Math.max(K.CONFIG.laub.fallUmkreis, C.gluehwuermchen.umkreis) ** 2, rl = K.CONFIG.laub.fallUmkreis ** 2;
      nahLaub.length = 0; nahAlle.length = 0;
      for (const b of K.wald.baeume) {
        const dx = b.x - k.x, dz = b.z - k.z, d2 = dx * dx + dz * dz;
        if (d2 > r2) continue;
        nahAlle.push(b); if (b.art === 0 && d2 <= rl) nahLaub.push(b);
      }
    }
    // Regen: kleine Kronen dort, wo Tropfen auf festen Boden schlagen
    function tropfenSchritt(dt, s) {
      const R = C.tropfen;
      takt.tropfen += dt * s * T.aktiv.tropfen / (0.5 * (R.dauer[0] + R.dauer[1]));
      // (bei niedriger Bildrate viele je Schritt, über den Zeitschritt verteilt)
      for (let n = 0; takt.tropfen >= 1 && n < 48; n++) {
        takt.tropfen -= 1;
        const k = K.kam.kamera.position, w = rnd() * Math.PI * 2, d = Math.sqrt(rnd()) * R.radius;
        const x = k.x + blick.x * R.voraus + Math.cos(w) * d, z = k.z + blick.z * R.voraus + Math.sin(w) * d;
        if (G.wassertiefe(x, z) > 0.02 || K.dorf.innen(x, z)) continue;
        const gr = R.groesse * (0.7 + 0.6 * rnd());
        T.gib('tropfen', x, G.hoehe(x, z) + gr * 0.45, z, 0, 0, 0, zw(R.dauer), gr, rnd(), rnd() * dt);
      }
      if (takt.tropfen > 1) takt.tropfen = 0;
    }
    // Atem: Stöße kleiner Wolken vor Mund und Nüstern, im Lauf schneller
    const atem = { figur: 1, figurStoss: 0, pferd: 2, pferdStoss: 0, rate: 0 };
    function atemSchritt(dt, s, lage) {
      const A = C.atem, f = K.f, pz = K.pferd.zustand, reitet = lage.reitet;
      if (!f.schwimmt) {
        const eil = reitet ? 0 : klemme(f.tempo / K.CONFIG.bewegung.sprint);
        atem.figur -= dt;
        if (atem.figur <= 0) { atem.figur = (A.ruheSek + (A.eilSek - A.ruheSek) * eil) * (0.9 + 0.2 * rnd()); atem.figurStoss = A.stossSek; }
        if (atem.figurStoss > 0) {
          atem.figurStoss -= dt; atem.rate += dt * 9 * s;
          if (atem.rate >= 1) {
            atem.rate -= 1;
            const ego = K.kam.zustand.modus === 'ego' && !reitet;
            let rx = Math.sin(f.gier), ry = -0.08, rz = Math.cos(f.gier);
            if (reitet) { rx = Math.sin(pz.gier); rz = Math.cos(pz.gier); }
            if (ego) { rx = blick.x; ry = blick.y - 0.15; rz = blick.z; punkt.copy(K.kam.kamera.position).addScaledVector(blick, 0.55); punkt.y -= 0.16; }
            else { K.figur.kopf.getWorldPosition(punkt); punkt.x += rx * 0.12; punkt.z += rz * 0.12; punkt.y -= 0.045; }
            const v = 0.55 + 0.35 * rnd() + f.tempo * 0.5;
            T.gib('atem', punkt.x, punkt.y, punkt.z, rx * v + (rnd() - 0.5) * 0.12, ry * v + rnd() * 0.08, rz * v + (rnd() - 0.5) * 0.12, zw(A.dauer), A.groesse * (0.8 + 0.4 * rnd()) * (ego ? 0.6 : 1), rnd());
          }
        }
      }
      // Pferd (nur in der Nähe): größere Wolken aus den Nüstern
      const k = K.kam.kamera.position;
      if (hyp(pz.pos.x - k.x, pz.pos.z - k.z) > A.pferdBis) return;
      const eil = klemme(pz.tempo / 9);
      atem.pferd -= dt;
      if (atem.pferd <= 0) { atem.pferd = (A.pferdRuheSek + (A.pferdEilSek - A.pferdRuheSek) * eil) * (0.9 + 0.2 * rnd()); atem.pferdStoss = A.stossSek; }
      if (atem.pferdStoss > 0) {
        atem.pferdStoss -= dt;
        if (rnd() < dt * 12 * s) {
          const M = K.pferd.modell;
          punkt.copy(M.masse.maul); M.kopf.localToWorld(punkt);
          const rx = Math.sin(pz.gier), rz = Math.cos(pz.gier), v = 0.7 + 0.4 * rnd() + pz.tempo * 0.5, seite = rnd() < 0.5 ? -1 : 1;
          T.gib('atem', punkt.x + rz * 0.04 * seite, punkt.y, punkt.z - rx * 0.04 * seite, rx * v + rz * 0.25 * seite, -0.3 * v, rz * v - rx * 0.25 * seite, zw(A.dauer), A.pferdGroesse * (0.8 + 0.4 * rnd()), rnd());
        }
      }
    }
    // Laub (Mega-Auftrag N1): Jeder nahe Laubbaum verliert so viele Blätter, wie sein Anteil am Laubfall gerade wächst
    // (CONFIG.laub.jeBaum über den ganzen Laubfall), im Wind etwas mehr; jedes Blatt hat die Farbe, die die Krone gerade
    // trägt (src/umwelt/laub.js). Höchstens zwei je Baum und Schritt (beim Zeitraffer entfällt der Rest).
    const LF = K.CONFIG.laub, laubFarbe = new THREE.Color();
    function laubSchritt(dt, s) {
      // (aus dem Jahreslauf, nicht aus den Grafikwerten: So fällt das Laub mit der Spielzeit, auch ohne gezeichnetes Bild)
      const L = C.laub, w = K.wetter.zustand, natur = naturWerte(K.jahr.werte);
      for (const b of nahLaub) {
        const A = BAUMARTEN[b.sorte];
        if (!A || A.nadel) continue;
        const fall = fallAnteil(natur.kahl, hashVon(b));
        // (jeder Baum mit eigener Phase: Sonst lösen alle nahen Bäume ihr nächstes Blatt im selben Augenblick)
        if (b.laubFallAlt === undefined || fall < b.laubFallAlt) { b.laubFallAlt = fall; b.laubTakt = (hashVon(b) * 7.13) % 1; continue; }
        b.laubTakt = Math.min(2, (b.laubTakt || 0) + (fall - b.laubFallAlt) * LF.jeBaum * s * (0.6 + 0.8 * w.windStaerke));
        b.laubFallAlt = fall;
        while (b.laubTakt >= 1) {
          b.laubTakt -= 1;
          const wk = rnd() * Math.PI * 2, r = b.groesse * (0.4 + 1.9 * Math.sqrt(rnd())), hoch = b.groesse * (2.6 + 3.2 * rnd()), tempo = zw(L.fall), zr = rnd();
          T.gib('laub', b.x + Math.cos(wk) * r, b.y + hoch, b.z + Math.sin(wk) * r, 0, -tempo, 0, Math.min(L.dauerMax, hoch / tempo), zw(LF.groesse), zr, 0, blattFarbe(b, natur, zr, laubFarbe));
          laubZahl++;
        }
      }
    }
    // Glühwürmchen: an Bäumen über Gras und Waldboden
    function gluehSchritt(dt, s) {
      const W = C.gluehwuermchen;
      takt.glueh += dt * s * T.aktiv.gluehwuermchen / (0.5 * (W.dauer[0] + W.dauer[1]));
      for (let n = 0; takt.glueh >= 1 && n < 3; n++) {
        takt.glueh -= 1;
        if (!nahAlle.length) continue;
        for (let versuch = 0; versuch < 4; versuch++) {
          const b = nahAlle[Math.floor(rnd() * nahAlle.length)], wk = rnd() * Math.PI * 2, r = 1.5 + rnd() * 4, k = K.kam.kamera.position;
          // (bevorzugt im Blickfeld)
          if (versuch < 3 && (b.x - k.x) * blick.x + (b.z - k.z) * blick.z < 0) continue;
          const x = b.x + Math.cos(wk) * r, z = b.z + Math.sin(wk) * r, u = G.untergrund(x, z);
          // (am Waldrand über der Wiese häufiger als tief im Wald)
          if (!(u === 'gras' || (u === 'waldboden' && rnd() < 0.4))) continue;
          T.gib('gluehwuermchen', x, G.hoehe(x, z) + zw(W.hoehe), z, 0, 0, 0, zw(W.dauer), W.groesse * (0.8 + 0.4 * rnd()), rnd());
          break;
        }
      }
    }
    // Mücken: Schwärme über Wiese und Ufer
    function insektenSchritt(dt, s) {
      const W = C.insekten;
      takt.schwarm += dt * s / W.alleSek * (T.aktiv.insekten / zahlen.insekten);
      if (takt.schwarm < 1) return;
      takt.schwarm -= 1;
      const p = voraus(W.weite[0], W.weite[1], 0.7), x0 = p.x, z0 = p.z, u = G.untergrund(x0, z0);
      if (u !== 'gras' && u !== 'ufer') return;
      const y0 = G.hoehe(x0, z0) + zw(W.hoehe), zahl = Math.round(zw(W.schwarm)), dauer = zw(W.dauer);
      for (let i = 0; i < zahl; i++) T.gib('insekten', x0 + (rnd() - 0.5) * W.streuung, y0 + (rnd() - 0.5) * W.streuung, z0 + (rnd() - 0.5) * W.streuung, 0, 0, 0, dauer * (0.85 + 0.3 * rnd()), W.groesse * (0.8 + 0.5 * rnd()), rnd());
    }
    function pollenSchritt(dt, s) {
      const W = C.bluetenstaub;
      takt.pollen += dt * s * W.jeSek * (T.aktiv.bluetenstaub / zahlen.bluetenstaub);
      for (let n = 0; takt.pollen >= 1 && n < 3; n++) {
        takt.pollen -= 1;
        const p = voraus(W.weite[0], W.weite[1], 0.9), x = p.x, z = p.z;
        if (G.untergrund(x, z) !== 'gras') continue;
        T.gib('bluetenstaub', x, G.hoehe(x, z) + zw(W.hoehe), z, (rnd() - 0.5) * 0.2, (rnd() - 0.3) * 0.12, (rnd() - 0.5) * 0.2, zw(W.dauer), zw(W.groesse), rnd());
      }
    }
    // Staub: Wolke am Boden (unter Schritt oder Huf, oder vom Wind aufgewirbelt)
    function staubwolke(x, y, z, gr, vx, vz) {
      const S = C.staub;
      T.gib('staub', x + (rnd() - 0.5) * 0.15, y + 0.06 + gr * 0.25, z + (rnd() - 0.5) * 0.15, vx + (rnd() - 0.5) * 0.5, 0.35 + rnd() * 0.4, vz + (rnd() - 0.5) * 0.5, zw(S.dauer), gr * (0.75 + 0.5 * rnd()), rnd());
    }
    const staubig = (u) => u === 'weg' || u === 'hof';
    K.ereignisse.an('tritt', (d) => {
      if (d.imHaus || !staubig(d.untergrund) || d.staerke < C.staub.schrittAb) return;
      const s = wert('staub');
      if (s > 0.3 && rnd() < s) { const v = K.f.tempo * C.staub.mit; staubwolke(d.x, d.y, d.z, C.staub.groesse * (0.6 + 0.6 * d.staerke), Math.sin(K.f.gier) * v, Math.cos(K.f.gier) * v); }
    });
    K.ereignisse.an('huf', (d) => {
      if (!staubig(d.untergrund) || d.staerke < C.staub.hufAb) return;
      const s = wert('staub');
      if (s > 0.3 && rnd() < s) { const pz = K.pferd.zustand, v = pz.tempo * C.staub.mit; staubwolke(d.x, d.y, d.z, C.staub.hufGroesse * (0.6 + 0.6 * d.staerke), Math.sin(pz.gier) * v, Math.cos(pz.gier) * v); }
    });
    function windstaubSchritt(dt, s) {
      const S = C.staub, w = K.wetter.zustand;
      if (w.windStaerke < S.windAb) return;
      takt.windstaub += dt * s * S.windJeSek;
      if (takt.windstaub < 1) return;
      takt.windstaub -= 1;
      // (eine Stelle auf Weg oder Hof im Blickfeld suchen)
      let x = 0, z = 0, gefunden = false;
      for (let versuch = 0; versuch < 5 && !gefunden; versuch++) { const p = voraus(3, 22, 0.8); x = p.x; z = p.z; gefunden = staubig(G.untergrund(x, z)); }
      if (!gefunden) return;
      const vx = Math.sin(w.windRichtung) * 2.2, vz = Math.cos(w.windRichtung) * 2.2, y = G.hoehe(x, z);
      for (let i = 0; i < 2; i++) staubwolke(x - vx * 0.2 * i, y, z - vz * 0.2 * i, S.hufGroesse * 1.2, vx, vz);
    }
    function teilchenSchritt(dt, lage) {
      T.schritt(dt);
      if (lage.raffer) return;
      K.kam.kamera.getWorldDirection(blick);
      const frei = !lage.drinnen;
      let s;
      takt.baeume -= dt;
      z.laub = wert('laub'); z.gluehwuermchen = wert('gluehwuermchen');
      // (die Bäume im Umkreis nur einmal je Sekunde heraussuchen)
      if (takt.baeume <= 0 && (z.laub > 0.01 || z.gluehwuermchen > 0.01)) { takt.baeume = 1; sucheBaeume(); }
      if (frei && (s = z.tropfen = wert('tropfen')) > 0.03) tropfenSchritt(dt, s);
      if ((s = z.atem = wert('atem')) > 0.02) atemSchritt(dt, s, lage);
      if (frei && z.laub > 0.01) laubSchritt(dt, z.laub);
      if (frei && z.gluehwuermchen > 0.01) gluehSchritt(dt, z.gluehwuermchen);
      if (frei && (s = z.insekten = wert('insekten')) > 0.02) insektenSchritt(dt, s);
      if (frei && (s = z.bluetenstaub = wert('bluetenstaub')) > 0.02) pollenSchritt(dt, s);
      if (frei && (s = z.staub = wert('staub')) > 0.3) windstaubSchritt(dt, s);
    }
    const WEISS = new THREE.Color(1, 1, 1);
    function teilchenBild() {
      const u = T.uniformen, w = K.wetter.zustand, h = K.himmel.werte, kam = K.kam.kamera;
      u.uWind.value.set(Math.sin(w.windRichtung), 0, Math.cos(w.windRichtung)).multiplyScalar(w.windStaerke * C.windDrift);
      u.uLicht.value.copy(K.himmel.sonnenlicht.color).lerp(WEISS, 0.55).multiplyScalar(klemme(0.03 + h.tag * (1 - 0.35 * glatt(0.5, 1, w.bewoelkung))));
      u.uSicht.value = h.sicht; u.uGegenlicht.value = h.sonne * (1 - glatt(0.08, 0.4, K.tageslauf.sonne.y));
      const hoehe = K.renderer.domElement.height;
      u.uSkala.value = hoehe / (2 * Math.tan((kam.fov * Math.PI) / 360)); u.uMaxPunkt.value = Math.min(256, hoehe * 0.3);
      T.bild();
    }

    let stundenAlt = K.tageslauf.zustand.stunden;
    function schritt(dt, lage) {
      teilchenSchritt(dt, lage);
      // Schauer: füllt sich im Regen und klingt danach ab (in Spielzeit, also auch im Zeitraffer)
      const R = C.regenbogen, st = K.tageslauf.zustand.stunden, dh = klemme(st - stundenAlt, 0, 2); stundenAlt = st;
      if (fest.schauer === undefined) z.schauer = klemme(z.schauer + (K.wetter.zustand.regenfall > R.schauerAbRegen ? dh / R.aufbauStunden : -dh / R.abklingStunden));
      else z.schauer = fest.schauer;
    }
    function bild() {
      z.talnebel = an.talnebel ? (fest.talnebel ?? talnebelSoll()) : 0;
      z.regenbogen = an.regenbogen ? (fest.regenbogen ?? regenbogenSoll()) : 0;
      H.talnebel = z.talnebel * C.talnebel.dichte; H.talHoehe = talHoehe; H.talAbfall = C.talnebel.abfall;
      H.regenbogen = z.regenbogen;
      // (zum Testen und für Aufnahmen: Blitz festhalten)
      if (fest.blitz !== undefined) K.himmel.setzeWetter({ ...K.wetter.zustand, blitz: fest.blitz });
      z.boeen = an.boeen ? (fest.boeen ?? glatt(C.boeen.windAb, C.boeen.windVoll, K.wetter.zustand.windStaerke)) : 0;
      K.natur.uBoe.value = z.boeen;
      teilchenBild();
    }
    return {
      schritt, bild, an, zustand: z, talnebelSoll, regenbogenSoll, teilchen: T, staerke,
      // (Mega-Auftrag N1, für Tests: Zahl der losgeschickten Blätter und die nahen Laubbäume)
      get laubZahl() { return laubZahl; }, get nahLaub() { return nahLaub; },
      get talHoehe() { return talHoehe; },
      qualitaet(q, name) {
        for (const k of Object.keys(C.an)) an[k] = !!C.an[k][name];
        H.sonnenschein = an.sonnenschein ? 1 : 0; H.wolkenrot = an.wolkenrot ? C.wolkenrot : 0;
        H.mondhof = an.mondhof ? 1 : 0; H.blitzNebel = an.blitzlicht ? C.blitzNebel : 0;
        for (const art of ARTEN) T.begrenze(art, an[art] ? C.teilchen[art][name] : 0);
      },
      neu() { z.schauer = 0; stundenAlt = K.tageslauf.zustand.stunden; T.leere(); },
      wende() { z.schauer = 0; stundenAlt = K.tageslauf.zustand.stunden; T.leere(); },
      // Werte festhalten (Tests, Aufnahmen): { talnebel, regenbogen, schauer, blitz, boeen, <Teilchenart> }; null gibt alles frei
      setze(werte) { if (!werte) { for (const k of Object.keys(fest)) delete fest[k]; } else Object.assign(fest, werte); },
    };
  },
};
