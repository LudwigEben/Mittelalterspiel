// Tür des Gasthauses (Nebenzweig gasthaus, Etappe G2). Eigener Ablauf im Interaktionssystem (K.interaktion.registriere),
// angelehnt an den Ablauf „tuer“ in src/dorf/interaktion.js, ohne diese Datei zu ändern:
//  - von außen: Hand an den Zugring, Ring drehen (innen hebt sich der Fallriegel), Tür ein Stück aufdrücken, loslassen;
//    die Tür schwingt in den Angeln weiter auf.
//  - von innen: Hand an den Riegel, Riegel heben, Tür ein Stück heranziehen, loslassen.
//  - zu: von innen die offene Tür anschieben; ohne Zutun fällt sie wieder weich ins Schloss, sobald niemand mehr
//    im Durchgang steht (der Riegel springt über den Haken und fällt ein).
// Geräusche: Ring, Riegel (Holz), Knarren und Zufallen (Aufnahmen des Spiels, sonst prozedural; siehe ton.js).
// Zweck: Die Tür ist der Übergang zwischen draußen und drinnen; sie hält Licht und Lärm im Haus, solange sie zu ist.
import * as THREE from 'three';
import { hyp } from './mathe.js';

const weich = (t) => { t = Math.max(0, Math.min(1, t)); return t * t * (3 - 2 * t); };
const aus = (t) => { t = Math.max(0, Math.min(1, t)); return 1 - (1 - t) * (1 - t); };

// teile: { K, haus, C (CONFIG.gasthaus.tuer), ton (ton.js), melde(art, daten) }
export function erzeugeTuer({ K, haus, C, ton, melde }) {
  const o = haus.tuer, M = o.masse, W = C.winkel;
  const lokal = (lx, lz, gier = 0) => { const w = haus.welt(lx, lz); return { x: w.x, z: w.z, gier: gier + haus.dreh }; };
  // Zustand: wert 0 (zu) … 1 (offen); griff 0 … 1 (Ring gedreht, Riegel gehoben); frei: die Tür schwingt ohne Hand
  const z = { griff: 0, frei: null, zuUhr: 0, belegt: false, durchgang: 0, letzteSeite: null };
  const v = new THREE.Vector3();

  // --- Stellung: Blatt, Ring, Nase und Riegel ---
  function stelle() {
    o.gruppe.rotation.y = o.basis + o.wert * W;
    o.sperre.aus = o.wert > 0.18;
    const g = z.griff;
    o.ring.rotation.z = g * C.ringWinkel;
    o.nase.rotation.z = -g * C.ringWinkel;
    // (der Riegel hebt sich mit der Nase; beim Zufallen gleitet er über den Haken und fällt ein)
    o.riegel.rotation.z = Math.max(g * C.riegelHub, z.ueber || 0);
    o.gruppe.updateMatrixWorld(true);
  }
  // Punkte am Blatt in Weltkoordinaten (für die Hand)
  const ringPunkt = (aus_) => o.ring.localToWorld(aus_.set(0, -0.118, 0.034));
  const riegelPunkt = (aus_) => o.riegel.localToWorld(aus_.set(M.riegel.x1 - M.riegel.x0 - 0.08, -0.012, -0.075));
  const kantePunkt = (aus_) => o.gruppe.localToWorld(aus_.set(M.breite - 0.08, 1.0, -0.075));

  // --- Freies Schwingen nach dem Loslassen und Zufallen ---
  function schwinge(ziel, dauer) { z.frei = { von: o.wert, ziel, t: 0, dauer }; }
  function aktualisiere(dt, f) {
    if (z.frei) {
      const q = z.frei;
      q.t += dt;
      const k = Math.min(1, q.t / q.dauer);
      // auf: schwingt aus (wird langsamer); zu: beschleunigt und bremst kurz vor dem Rahmen weich ab
      o.wert = q.von + (q.ziel - q.von) * (q.ziel > q.von ? aus(k) : weich(k));
      // Beim Zufallen gleitet der Riegel über die Schräge des Hakens und fällt dann ein
      if (q.ziel === 0) z.ueber = o.wert < 0.08 && o.wert > 0.004 ? C.riegelHub * 0.7 * (o.wert / 0.08) : 0;
      if (k >= 1) {
        z.frei = null; o.wert = q.ziel; o.soll = q.ziel; z.ueber = 0;
        if (q.ziel === 0) { ton.spiele('tuer_zu', punkt(), 0.9); ton.spiele('gh_riegelZu', punkt(), 0.8, 0.05); melde('tuer', { auf: false }); }
      }
    }
    if (!z.belegt && z.griff > 0 && !z.frei) z.griff = Math.max(0, z.griff - dt * 3);
    // Ohne Zutun fällt die offene Tür zu, wenn niemand im Durchgang steht und die Figur weit genug weg ist
    if (o.wert > 0.95 && !z.frei && !z.belegt) {
      const l = haus.lokal(f.pos.x, f.pos.z), imGang = Math.abs(l.x - (M.angel + M.breite / 2)) < 0.95 && l.z > M.dz - 1.35 && l.z < haus.masse.Th + 0.9;
      const fern = hyp(l.x - (M.angel + M.breite / 2), l.z - M.dz) > C.zuAb;
      z.zuUhr = !imGang && fern ? z.zuUhr + dt : 0;
      if (z.zuUhr > C.zuNachSek) { z.zuUhr = 0; schwinge(0, C.zuDauer); ton.spiele('knarren', punkt(), 0.35); }
    } else z.zuUhr = 0;
    stelle();
    // Ziele nachführen
    const offen = o.wert > 0.5;
    zielInnen.offen = offen;
    const p = offen ? lokal(-0.45, 2.45) : lokal(0.3, 3.0);
    zielInnen.x = p.x; zielInnen.z = p.z;
  }
  const punkt = () => { const w = haus.welt(M.angel + M.breite / 2, M.dz); return { x: w.x, y: haus.y0 + 1.2, z: w.z }; };

  // --- Ziele und Ablauf ---
  const zA = lokal(M.angel + M.breite / 2, haus.masse.Th + 0.45), zI = lokal(0.3, 3.0);
  const zielAussen = { art: 'gasthaus-tuer', id: 'gasthaus-tuer-aussen', seite: 'aussen', x: zA.x, y: haus.y0, z: zA.z, r: 1.45, vorrang: 0.25 };
  const zielInnen = { art: 'gasthaus-tuer', id: 'gasthaus-tuer-innen', seite: 'innen', x: zI.x, y: haus.y0, z: zI.z, r: 1.5, vorrang: 0.25, offen: false };
  const A = C.anker;
  K.interaktion.registriere('gasthaus-tuer', {
    symbol: 'tuer',          // (Symbol des Aktionsknopfs seit Etappe M1; ältere Stände übergehen es)
    text(t) {
      if (z.belegt || z.frei) return null;
      if (t.seite === 'aussen') return o.wert < 0.05 ? 'Tür öffnen' : null;
      return o.wert < 0.05 ? 'Tür öffnen' : o.wert > 0.9 ? 'Tür schließen' : null;
    },
    anker(t) {
      if (t.seite === 'aussen') return lokal(A.aussen[0], A.aussen[1], A.aussen[2]);
      return o.wert < 0.05 ? lokal(A.innenAuf[0], A.innenAuf[1], A.innenAuf[2]) : lokal(A.innenZu[0], A.innenZu[1], A.innenZu[2]);
    },
    ablauf(c) {
      const d = c.daten, r = c.rechts(), S = c.pose;
      if (c.phase === 'beginn') {
        d.art = c.ziel.seite === 'aussen' ? 'aussen' : o.wert < 0.05 ? 'innen' : 'zu';
        d.von = o.wert; z.belegt = true; z.frei = null;
        c.weiter('greifen');
        return false;
      }
      const hand = d.art === 'aussen' ? ringPunkt(v) : d.art === 'innen' ? riegelPunkt(v) : kantePunkt(v);
      const D = C.dauer;
      let gewicht = 1, lehne = 0.12;
      if (c.phase === 'greifen') {
        gewicht = weich(c.t / D.greifen);
        if (c.t >= D.greifen) c.weiter(d.art === 'zu' ? 'schieben' : 'heben');
      } else if (c.phase === 'heben') {
        z.griff = weich(c.t / D.heben);
        if (c.t >= D.heben) { c.weiter('bewegen'); ton.spiele('tuer_auf', punkt(), 0.55); }
        if (c.t < 1e-6 || !d.klang) { d.klang = true; ton.spiele(d.art === 'aussen' ? 'gh_ring' : 'gh_riegel', hand, 0.8); if (d.art === 'aussen') ton.spiele('gh_riegel', punkt(), 0.45, 0.08); }
      } else if (c.phase === 'bewegen') {
        // Tür ein Stück aufdrücken (außen) bzw. heranziehen (innen); die Hand bleibt am Ring bzw. Riegel
        const k = weich(c.t / D.bewegen);
        o.wert = C.anstoss[d.art] * k;
        lehne = d.art === 'aussen' ? 0.12 + 0.22 * k : 0.12 - 0.08 * k;
        if (c.t >= D.bewegen) { schwinge(1, C.aufDauer); c.weiter('los'); melde('tuer', { auf: true, seite: d.art }); }
      } else if (c.phase === 'schieben') {
        const k = weich(c.t / D.schieben);
        o.wert = d.von + (C.anstoss.zu - d.von) * k;
        lehne = 0.12 + 0.12 * k;
        if (c.t >= D.schieben) { schwinge(0, C.zuDauer * 0.8); c.weiter('los'); }
      } else if (c.phase === 'los') {
        gewicht = 1 - weich(c.t / D.los);
        z.griff = Math.max(0, z.griff - c.dt * 4);
        if (c.t >= D.los) { z.belegt = false; return true; }
      }
      S.hand[r].copy(hand); S.handGewicht[r] = gewicht; S.neigung = lehne * gewicht;
      stelle();
      return false;
    },
    ende(c, abgebrochen) {
      z.belegt = false;
      // (abgebrochen mitten in der Bewegung: Die Tür schwingt zu Ende, wohin sie zuletzt wollte)
      if (abgebrochen && o.wert > 0 && o.wert < 1 && !z.frei) schwinge(c.daten.art === 'zu' ? 0 : 1, 0.6);
    },
  });
  K.interaktion.fuegeZielHinzu(zielAussen);
  K.interaktion.fuegeZielHinzu(zielInnen);
  stelle();

  return {
    aktualisiere, ziele: [zielAussen, zielInnen],
    get zustand() { return { wert: +o.wert.toFixed(3), griff: +z.griff.toFixed(3), frei: !!z.frei, belegt: z.belegt, riegel: +o.riegel.rotation.z.toFixed(3), ring: +o.ring.rotation.z.toFixed(3), sperre: !o.sperre.aus }; },
    // Für Tests: Lage der Griffpunkte in der Welt
    punkte() { return { ring: ringPunkt(new THREE.Vector3()), riegel: riegelPunkt(new THREE.Vector3()), kante: kantePunkt(new THREE.Vector3()) }; },
    setze(wert) { z.frei = null; o.wert = o.soll = wert; stelle(); },
  };
}
