// Verhalten der Tiere (Experiment, Etappe E6): einfache Zustandsfolgen je Wesen (Weidetier, Huhn, Hofhund, Wild,
// Hase, Fuchs, Ente). Gerechnet wird im festen Simulationsschritt und nur in der Nähe der Figur. Tiere bleiben auf
// begehbarem Gelände, meiden tiefes Wasser, Häuser und Hindernisse; Stalltiere gehen bei Nacht in den Stall.
import { STALL } from '../daten/tiere.js';
import { klemme, winkelDiff } from '../kern/rauschen.js';
import { hyp } from '../kern/mathe.js';

export const WESEN_BEKANNT = ['weide', 'huhn', 'hund', 'wild', 'ente'];

export function erzeugeVerhalten(K, { tiere, rnd, zw }) {
  const C = K.CONFIG.tiere, G = K.gelaende, f = K.f, grenze = K.WELT.begehbar - 8, gef = { x: 0, z: 0 };
  // Lage der Welt, je Schritt bestimmt: Tag (mit Hysterese), Regen, Standort und Auftreten der Figur
  const L = { tag: true, regen: 0, fx: 0, fz: 0, scheu: 1, reitet: false, daemmerung: 0, drinnen: false, zeit: 0, erlaubt: false };
  // (Etappe M5: Reicht der Ruf im Dorf, dass die Wachhunde die Figur zur Tür lassen? Liefert die Erweiterung „tiere“)
  let rufReicht = () => false;
  // (Etappe M7: Werden die Hofhunde auf die Figur gehetzt? Bei schlechtem Ruf im Dorf; liefert die Erweiterung „tiere“)
  let hetze = () => false;
  // (Etappe M8: Dürfen Herden mit Weg (Schafe, Rinder) jetzt zwischen Stall und Weide wechseln? Ein Bewohner führt sie;
  // liefert die Erweiterung „alltag“. Ohne Führung wechseln sie wie bisher von selbst.)
  let fuehrung = () => true;
  // (Etappe M9: Dickicht als Deckung: liefert für Rotwild und Rehe einen Punkt im nächsten Dickicht abseits der Figur
  // ({ x, z, sek, abstand }) oder null; setzt die Erweiterung „dickicht“)
  let versteck = () => null;
  const zaehler = { laute: 0, bellen: 0, flucht: 0, deckung: 0, letzterLaut: null };

  function bestimmeLage(lage = {}) {
    const s = K.tageslauf.sonne.y, S = C.scheu;
    if (L.tag && s < C.stallAb) L.tag = false; else if (!L.tag && s > C.hofAb) L.tag = true;
    L.daemmerung = Math.max(0, 1 - Math.min(1, Math.abs(s + 0.02) / 0.24));
    L.regen = K.wetter.zustand.regenfall || 0;
    L.reitet = !!lage.reitet;
    const p = L.reitet ? K.pferd.zustand.pos : f.pos;
    L.fx = p.x; L.fz = p.z;
    L.drinnen = !L.reitet && !!K.dorf.innen(L.fx, L.fz);
    L.erlaubt = rufReicht();
    L.hetze = hetze();
    L.scheu = L.reitet ? S.reiten : f.schleicht ? S.schleichen : f.sprintet ? S.sprint : f.tempo < 0.3 ? S.stehen : S.laufen;
  }
  // Soll das Tier jetzt im Stall sein?
  const stallzeit = (t) => !!t.gr.stall && (!L.tag || (t.gr.regenscheu && L.regen > C.regenStall));

  // --- Gelände ---
  function imAreal(gr, x, z, rand = 0) {
    if (gr.rechteck) { const r = gr.rechteck; return x > r[0] + rand && x < r[1] - rand && z > r[2] + rand && z < r[3] - rand; }
    const k = gr.kreis || gr.heim;
    return k ? hyp(x - k[0], z - k[1]) < k[2] - rand : true;
  }
  function punktImAreal(gr) {
    if (gr.rechteck) { const r = gr.rechteck; return { x: zw(r[0], r[1]), z: zw(r[2], r[3]) }; }
    const k = gr.kreis || gr.heim, w = rnd() * Math.PI * 2, d = Math.sqrt(rnd()) * k[2];
    return { x: k[0] + Math.sin(w) * d, z: k[1] + Math.cos(w) * d };
  }
  function frei(t, x, z) {
    if (Math.abs(x) > grenze || Math.abs(z) > grenze) return false;
    if (G.wassertiefe(x, z) > (t.A.wasserMax ?? 0.1)) return false;
    G.gefaelle(x, z, gef);
    if (hyp(gef.x, gef.z) > C.hangMax) return false;
    // (Etappe M9: Wild geht durch das Dickicht)
    if (K.physik.blockiert(x, z, G.hoehe(x, z), t.A.radius, t.gr.wild ? 'dickicht' : null)) return false;
    return !K.dorf.innen(x, z);
  }
  // Etappe M3: Lange Tiere (Rind) reichen mit Hals und Kopf weit über ihren Kreis hinaus; auch die Kopfspitze muss
  // frei sein, sonst stecken sie den Kopf durch den Zaun
  function kopfFrei(t, x, z, gier) {
    const ge = t.A.gestalt, vorn = ge && ge.laenge ? ge.laenge * 0.5 + 0.35 - t.A.radius : 0;
    if (vorn <= 0.1) return true;
    const hx = x + Math.sin(gier) * (t.A.radius + vorn * 0.85), hz = z + Math.cos(gier) * (t.A.radius + vorn * 0.85);
    return !K.physik.blockiert(hx, hz, G.hoehe(hx, hz), 0.12, t.gr.wild ? 'dickicht' : null);
  }
  // Ziel im Areal: mehrere Versuche; „fern“ bevorzugt Punkte weit weg von der Figur (Ausweichen)
  function waehleZiel(t, weit = 9, fern = false) {
    let best = null, wert = -Infinity;
    for (let i = 0; i < (fern ? 9 : 6); i++) {
      const p = punktImAreal(t.gr), d = hyp(p.x - t.pos.x, p.z - t.pos.z);
      if (!fern && d > weit) { const u = weit / d; p.x = t.pos.x + (p.x - t.pos.x) * u; p.z = t.pos.z + (p.z - t.pos.z) * u; }
      if (!frei(t, p.x, p.z)) continue;
      const w = fern ? hyp(p.x - L.fx, p.z - L.fz) - 0.3 * d : rnd();
      if (w > wert) { wert = w; best = p; }
    }
    return best;
  }

  // --- Bewegung ---
  function spur(t) {
    const [art, mass] = t.A.spur;
    t.spurSeite = -t.spurSeite;
    const q = (t.A.gestalt.breite || 0.2) * 0.32 * t.spurSeite, x = t.pos.x + Math.cos(t.gier) * q, z = t.pos.z - Math.sin(t.gier) * q;
    K.spuren.melde({ art, x, y: G.hoehe(x, z), z, gier: t.gier, seite: t.spurSeite, untergrund: G.untergrund(x, z), groesse: mass * C.spurMass, tier: t.id });
  }
  function versetze(t, nx, nz, s) {
    const y = G.hoehe(nx, nz);
    if (s > 1e-5) t.neigung += (klemme(-(y - t.pos.y) / s, -0.5, 0.5) * 0.8 - t.neigung) * 0.08;
    t.pos.x = nx; t.pos.z = nz; t.pos.y = y;
    t.phase += (s / t.A.schrittLaenge) * Math.PI;
    if (t.A.spur) { t.spurWeg += s; if (t.spurWeg >= t.A.spur[2]) { t.spurWeg = 0; spur(t); } }
  }
  // Auf (zx, zz) zugehen. Liefert 'da', 'unterwegs' oder 'blockiert'.
  function laufe(t, dt, zx, zz, tempoSoll, pruefen = true) {
    const dx = zx - t.pos.x, dz = zz - t.pos.z, d = hyp(dx, dz);
    if (d < 0.12) { t.tempo *= 0.8; return 'da'; }
    const dw = winkelDiff(t.gier, Math.atan2(dx, dz)), rate = C.dreh * (1 + t.tempo * 0.7) * dt;
    t.gier += klemme(dw, -rate, rate);
    const ziel = tempoSoll * (Math.abs(dw) > 1.3 ? 0.25 : Math.abs(dw) > 0.6 ? 0.6 : 1) * Math.min(1, 0.35 + d / 1.2);
    t.tempo += klemme(ziel - t.tempo, -C.beschleunigung * 2 * dt, C.beschleunigung * (1 + tempoSoll * 0.4) * dt);
    const s = t.tempo * dt;
    let nx = t.pos.x + Math.sin(t.gier) * s, nz = t.pos.z + Math.cos(t.gier) * s;
    if (pruefen && (!frei(t, nx, nz) || !kopfFrei(t, nx, nz, t.gier))) {
      // Hindernis voraus: seitlich daran vorbei (erst wenig, dann stärker abdrehen). Etappe M3: Die zuletzt
      // gewählte Seite wird zuerst versucht (kein Pendeln vor einem Zaun), und notfalls dreht das Tier fast um.
      let ausweg = false;
      const sw = t.ausweichSeite || 1;
      for (const aw of [0.8 * sw, -0.8 * sw, 1.5 * sw, -1.5 * sw, 2.3 * sw, -2.3 * sw]) {
        const w = t.gier + aw, ax = t.pos.x + Math.sin(w) * s, az = t.pos.z + Math.cos(w) * s;
        if (!frei(t, ax, az) || !kopfFrei(t, ax, az, w)) continue;
        nx = ax; nz = az; t.gier += aw * Math.min(1, dt * 6); ausweg = true; t.ausweichSeite = Math.sign(aw); break;
      }
      t.fest += dt * (ausweg ? 0.25 : 1);
      if (!ausweg) { t.tempo *= 0.6; return 'blockiert'; }
    } else t.fest = Math.max(0, t.fest - dt * 0.5);
    versetze(t, nx, nz, s);
    return d < Math.max(0.3, s * 2) ? 'da' : 'unterwegs';
  }
  function bremse(t, dt) { t.tempo = Math.max(0, t.tempo - C.beschleunigung * 2.5 * dt); }
  // Sich der Figur zuwenden (langsam, im Stand)
  function wendeZu(t, dt, x, z, rate = 1.2) { t.gier += klemme(winkelDiff(t.gier, Math.atan2(x - t.pos.x, z - t.pos.z)), -rate * dt, rate * dt); }
  function laut(t, satz, pegel, weite = C.lautWeite, rang = 2) {
    zaehler.laute++; zaehler.letzterLaut = { satz, tier: t.id };
    const kl = K.erweiterungen.klang;
    // (außer Hörweite gar nicht erst abspielen: Die Klang-Erweiterung zählt auch stumme Klänge)
    if (!kl || !kl.maschine.saetze.has(satz) || hyp(t.pos.x - f.pos.x, t.pos.z - f.pos.z) > weite) return;
    kl.maschine.spiele(satz, { pegel, ort: { x: t.pos.x, y: t.pos.y + 0.4, z: t.pos.z }, weite, nah: 3, rang });
  }
  // Haltung nachführen: Ausschlag der Beine nach dem Tempo, Kopf und Schwanz weich zum Sollwert
  function haltung(t, dt) {
    const A = t.A, soll = t.tempo > 0.05 ? A.beinAusschlag * Math.min(1, 0.45 + t.tempo / (A.tempo[1] * 0.8)) : 0;
    t.ausschlag += (soll - t.ausschlag) * Math.min(1, dt * 8);
    t.kopf += (t.kopfSoll - t.kopf) * Math.min(1, dt * (A.wesen === 'huhn' ? 14 : 3.5));
    t.schwanz += (t.schwanzSoll - t.schwanz) * Math.min(1, dt * 10);
    if (t.tempo < 0.05) t.neigung *= 1 - Math.min(1, dt * 2);
  }

  // --- Stall: Abends gehen die Tiere über ihren Weg zum Stalltor; morgens kommen sie heraus ---
  // (Etappe M6: Im begehbaren Stall liegen sie nachts auf ihren Plätzen, die Hühner auf der Stange; ohne Platz
  // verschwinden sie wie bisher)
  function stalle(t) {
    const p = ((STALL.plaetze || {})[t.gr.id] || [])[t.nr];
    t.zustand = 'stall'; t.tempo = 0; t.ziel = null; t.ausschlag = 0;
    if (!p) { t.versteckt = true; t.pos.x = STALL.innen[0]; t.pos.z = STALL.innen[1]; t.pos.y = G.hoehe(t.pos.x, t.pos.z); return; }
    t.versteckt = false; t.daten.imStall = true;
    // (Höhe: der Boden des Stalls mit der Streu; die Hühner sitzen auf der Stange)
    const g = K.dorf && K.dorf.gebaeude ? K.dorf.gebaeude.find((q) => q.id === 'stall' && q.begehbar) : null;
    t.pos.x = p[0]; t.pos.z = p[1]; t.gier = p[2]; t.pos.y = (g ? g.y0 + 0.08 : G.hoehe(p[0], p[1])) + (p[3] || 0); t.liegt = 1; t.kopfSoll = 0.15;
  }
  function stallgang(t, dt) {
    const soll = stallzeit(t), darf = !t.gr.weg || !t.gr.weg.length || fuehrung(t, soll);
    if (soll && t.zustand !== 'heim' && t.zustand !== 'stall' && darf) { t.zustand = 'heim'; t.wegNr = 0; t.uhr = t.nr * 2.2 + zw(0, 2); t.kopfSoll = 0; }
    else if (!soll && t.zustand === 'stall' && darf) { t.zustand = 'raus'; t.uhr = t.nr * 2.6 + zw(0, 2); t.wegNr = t.gr.weg.length - 1; }
    // (nach Streicheln oder Füttern legt es sich wieder hin)
    if (t.zustand === 'stall') { if (t.daten.imStall && !(t.daten.halt > 0)) t.liegt = Math.min(1, t.liegt + dt * 0.5); return true; }
    if (t.zustand === 'heim') {
      if (t.uhr > 0) { t.uhr -= dt; bremse(t, dt); return true; }
      const weg = t.gr.weg, p = t.wegNr < weg.length ? weg[t.wegNr] : STALL.tor;
      if (laufe(t, dt, p[0], p[1], t.A.tempo[0] * 1.7, false) === 'da') {
        if (t.wegNr >= weg.length) stalle(t); else t.wegNr++;
      }
      return true;
    }
    if (t.zustand === 'raus') {
      // (im Stall erst aufstehen, dann zum Tor hinaus)
      if (t.uhr > 0) { t.uhr -= dt; t.liegt = Math.max(0, t.liegt - dt * 1.5); return true; }
      if (t.versteckt || t.daten.imStall) { t.versteckt = false; t.daten.imStall = false; t.liegt = 0; t.pos.x = STALL.tor[0]; t.pos.z = STALL.tor[1]; t.pos.y = G.hoehe(t.pos.x, t.pos.z); t.gier = 0; }
      if (t.wegNr < 0) { t.zustand = 'geht'; t.ziel = waehleZiel(t, 99) || punktImAreal(t.gr); return true; }
      const p = t.gr.weg[t.wegNr];
      if (laufe(t, dt, p[0], p[1], t.A.tempo[0] * 1.7, false) === 'da') t.wegNr--;
      return true;
    }
    return false;
  }

  // --- Weidetiere (Schaf, Rind, Schwein): fressen, stehen, ein Stück gehen, ausweichen ---
  function weide(t, dt) {
    if (stallgang(t, dt)) return;
    const A = t.A, d = hyp(L.fx - t.pos.x, L.fz - t.pos.z);
    if (A.flucht > 0 && d < A.flucht * L.scheu && t.zustand !== 'weicht') {
      const p = waehleZiel(t, 99, true);
      if (p) { t.zustand = 'weicht'; t.ziel = p; t.kopfSoll = 0; zaehler.flucht++; }
    }
    t.uhr -= dt;
    if (t.zustand === 'weicht') {
      const r = laufe(t, dt, t.ziel.x, t.ziel.z, d < A.flucht * 2.2 ? A.tempo[1] : A.tempo[0] * 1.5);
      if (r === 'da' || t.fest > 0.8 || d > A.flucht * 3.2) { t.zustand = 'steht'; t.uhr = zw(2, 5); t.fest = 0; }
    } else if (t.zustand === 'geht') {
      const r = t.ziel ? laufe(t, dt, t.ziel.x, t.ziel.z, A.tempo[0]) : 'da';
      if (r === 'da' || t.fest > 1.2) { t.fest = 0; t.zustand = rnd() < 0.7 ? 'frisst' : 'steht'; t.uhr = zw(5, 14); }
    } else {
      bremse(t, dt);
      const nass = L.regen > 0.5 && A.name === 'Schaf';
      if (t.zustand === 'frisst') t.kopfSoll = nass ? 0.3 : A.frisst;
      else { t.kopfSoll = 0; if (d < A.wach * L.scheu) wendeZu(t, dt, L.fx, L.fz, 0.5); }
      if (t.uhr <= 0) {
        const w = rnd();
        if (w < 0.4) { t.ziel = waehleZiel(t, zw(2, 9)); t.zustand = t.ziel ? 'geht' : 'steht'; t.kopfSoll = 0; t.uhr = 20; }
        else { t.zustand = w < 0.85 ? 'frisst' : 'steht'; t.uhr = t.zustand === 'frisst' ? zw(6, 16) : zw(2, 6); }
      }
    }
    t.schwanzSoll = A.gestalt.schwanz && A.gestalt.schwanz[3] ? Math.sin(L.zeit * 1.3 + t.nr * 2) * 0.35 : 0;
  }

  // --- Hühner: picken, ein paar Schritte, bei Annäherung aufgeregt davon ---
  function huhn(t, dt) {
    if (stallgang(t, dt)) return;
    const A = t.A, d = hyp(L.fx - t.pos.x, L.fz - t.pos.z);
    if (d < A.flucht * L.scheu && t.zustand !== 'weicht') {
      const p = waehleZiel(t, 99, true);
      if (p) { t.zustand = 'weicht'; t.ziel = p; zaehler.flucht++; if (rnd() < 0.5) laut(t, 'huhn', 0.5); }
    }
    t.uhr -= dt;
    if (t.zustand === 'weicht') {
      const r = laufe(t, dt, t.ziel.x, t.ziel.z, d < A.flucht * 2.5 ? A.tempo[1] : A.tempo[0] * 2);
      t.kopfSoll = -0.15;
      if (r === 'da' || t.fest > 0.6 || d > A.flucht * 3.5) { t.zustand = 'steht'; t.uhr = zw(1, 3); t.fest = 0; }
    } else if (t.zustand === 'geht') {
      const r = t.ziel ? laufe(t, dt, t.ziel.x, t.ziel.z, A.tempo[0]) : 'da';
      t.kopfSoll = 0.22 * Math.sin(t.phase * 2);      // Kopfnicken im Schritt
      if (r === 'da' || t.fest > 0.8) { t.fest = 0; t.zustand = rnd() < 0.75 ? 'pickt' : 'steht'; t.uhr = zw(2.5, 8); t.daten.pick = 0; }
    } else {
      bremse(t, dt);
      if (t.zustand === 'pickt') { t.daten.pick = (t.daten.pick || 0) - dt; if (t.daten.pick <= 0) { t.daten.pick = zw(0.18, 0.7); t.kopfSoll = t.kopfSoll > 0.6 ? zw(0.1, 0.5) : zw(1.05, 1.25); } }
      else t.kopfSoll = 0;
      if (t.uhr <= 0) {
        if (rnd() < 0.6) { t.ziel = waehleZiel(t, zw(0.6, 3.2)); t.zustand = t.ziel ? 'geht' : 'steht'; t.uhr = 12; }
        else { t.zustand = 'pickt'; t.uhr = zw(2.5, 8); }
      }
    }
  }

  // --- Hofhund: liegt am Tag am Haus, kommt zur Figur, begleitet sie ein Stück; nachts verbellt er Fremde ---
  function hund(t, dt) {
    const H = C.hund, D = t.daten, heim = t.gr.heim, d = hyp(L.fx - t.pos.x, L.fz - t.pos.z), vomHof = hyp(t.pos.x - heim[0], t.pos.z - heim[1]);
    D.pause = Math.max(0, (D.pause || 0) - dt); D.bekannt = Math.max(0, (D.bekannt || 0) - dt);
    t.uhr -= dt;
    let wedelt = 0;
    if (t.zustand === 'liegt' || t.zustand === 'steht') {
      bremse(t, dt);
      t.liegt = Math.min(1, t.liegt + dt * 1.6);
      t.kopfSoll = d < H.bellAb ? -0.1 : 0.45;
      if (d > H.bellAb + 8) D.gebellt = false;
      if (!L.drinnen && L.hetze && d < H.hetzAb && !D.pause) { t.zustand = 'hetzt'; t.uhr = H.hetzSek; D.bell = 0.3; }
      else if (!L.drinnen && d < H.bellAb && !L.tag && !D.bekannt && !D.gebellt) { t.zustand = 'bellt'; t.uhr = H.bellDauer; D.gebellt = true; D.bell = 0.4; }
      else if (!L.drinnen && L.tag && d < H.kommtAb && d > H.bleibtBei && !D.pause) { t.zustand = 'kommt'; t.uhr = 20; }
      else if (D.bekannt && d < 6) wedelt = 0.6;
    } else if (t.zustand === 'bellt') {
      bremse(t, dt);
      t.liegt = Math.max(0, t.liegt - dt * 3);
      wendeZu(t, dt, L.fx, L.fz, 3);
      D.bell -= dt;
      t.kopfSoll = D.bell < 0.16 ? -0.35 : 0;
      if (D.bell <= 0) { D.bell = zw(H.bellSek[0], H.bellSek[1]); zaehler.bellen++; laut(t, 'hund', H.bellPegel, H.bellWeite, 3); }
      if (t.uhr <= 0 || d > H.bellAb + 10 || L.drinnen || D.bekannt) t.zustand = 'liegt';
    } else if (t.zustand === 'hetzt') {
      // (Etappe M7: Bei schlechtem Ruf wird der Hund auf die Figur gehetzt: Er rennt hin, bellt sie an und folgt ihr
      // ein Stück, bleibt aber auf Abstand. Er beißt nicht.)
      t.liegt = Math.max(0, t.liegt - dt * 3);
      if (d > H.hetzAbstand) { const r = laufe(t, dt, L.fx, L.fz, t.A.tempo[1]); if (r === 'blockiert' && t.fest > 1.5) { t.zustand = 'zurueck'; t.fest = 0; D.pause = 20; } }
      else { bremse(t, dt); wendeZu(t, dt, L.fx, L.fz, 4); }
      D.bell -= dt;
      t.kopfSoll = D.bell < 0.16 ? -0.35 : 0;
      if (D.bell <= 0) { D.bell = zw(H.bellSek[0], H.bellSek[1]) * 0.7; zaehler.bellen++; laut(t, 'hund', H.bellPegel, H.bellWeite, 3); }
      if (t.uhr <= 0 || vomHof > H.leine || L.drinnen || !L.hetze || d > H.hetzAb * 1.8) { t.zustand = 'zurueck'; D.pause = H.hetzPause; }
    } else if (t.zustand === 'kommt' || t.zustand === 'bei') {
      t.liegt = Math.max(0, t.liegt - dt * 3);
      t.kopfSoll = -0.2;
      if (d > H.bleibtBei + (t.zustand === 'bei' ? 0.55 : 0)) {
        {
          const r = laufe(t, dt, L.fx, L.fz, Math.min(t.A.tempo[1], 1.4 + d * 0.55));
          if (r === 'blockiert' && t.fest > 1.5) { t.zustand = 'zurueck'; t.fest = 0; }
        }
      } else { bremse(t, dt); wendeZu(t, dt, L.fx, L.fz, 4); if (t.zustand === 'kommt') { t.zustand = 'bei'; t.uhr = H.folgtSek * (D.bekannt ? 2.5 : 1); } }
      wedelt = 1;
      if ((t.zustand === 'bei' && t.uhr <= 0) || vomHof > H.leine || L.drinnen || d > H.kommtAb * 2.2 || (t.zustand === 'kommt' && t.uhr <= 0)) { t.zustand = 'zurueck'; D.pause = 25; }
    } else if (t.zustand === 'zurueck') {
      t.kopfSoll = 0.1;
      const r = laufe(t, dt, heim[0], heim[1], t.A.tempo[0] * 1.5, t.fest < 2.5);
      if (r === 'da' || vomHof < 0.5) { t.zustand = 'liegt'; t.fest = 0; }
    }
    t.schwanzSoll = wedelt ? Math.sin(L.zeit * H.wedeln) * H.wedelWeite * wedelt : 0;
  }

  // --- Wachhund (Etappe M5): Er liegt seitlich vor der Tür seines Hauses. Nähert sich die Figur, springt er auf,
  // bellt und stellt sich zwischen sie und die Tür. Beruhigen lässt er sich, wenn man ihm die Hand hinhält, ihn
  // streichelt oder füttert (zwei Mal Zuwendung, Futter zählt doppelt). Danach lässt er die Figur zur Tür, wenn ihr Ruf
  // im Dorf reicht (nicht „verrufen“); sonst bleibt er still vor der Tür stehen und knurrt, wenn sie ihr zu nahe kommt.
  // Er beißt nicht, er stellt sich nur in den Weg (die Figur schiebt ihn nicht beiseite).
  function wachhund(t, dt) {
    const H = C.hund, D = t.daten, T = t.gr.tuer, heim = t.gr.heim;
    const dTuer = hyp(L.fx - T.x, L.fz - T.z);
    D.bekannt = Math.max(0, (D.bekannt || 0) - dt); D.bell = (D.bell ?? 0) - dt;
    // (nach langer Zeit fern vom Haus beginnt das Kennenlernen von vorn)
    if (D.bekannt <= 0 && dTuer > H.wacheAb + 10) D.ruhe = 0;
    D.still = Math.max(0, (D.still || 0) - dt);
    const ruhig = D.bekannt > 0, leise = ruhig || D.still > 0, wach = !L.drinnen && dTuer < H.wacheAb;
    t.festStellen = false;
    // (Etappe M7: Bei schlechtem Ruf wird er auf die Figur gehetzt: Er rennt ihr nach, bellt sie an und bleibt auf
    // Abstand, auch wenn er sie kennt. Er beißt nicht. Nach hetzSek oder fern vom Haus kehrt er zurück.)
    D.hetzPause = Math.max(0, (D.hetzPause || 0) - dt);
    if (t.zustand !== 'hetzt' && L.hetze && !L.drinnen && dTuer < H.hetzAb && !D.hetzPause) { t.zustand = 'hetzt'; t.uhr = H.hetzSek; D.bell = 0.3; zaehler.gehetzt = (zaehler.gehetzt || 0) + 1; }
    if (t.zustand === 'hetzt') {
      const dF = hyp(L.fx - t.pos.x, L.fz - t.pos.z), vomHeim = hyp(t.pos.x - heim[0], t.pos.z - heim[1]);
      t.uhr -= dt;
      t.liegt = Math.max(0, t.liegt - dt * 3);
      if (dF > H.hetzAbstand) { const r = laufe(t, dt, L.fx, L.fz, t.A.tempo[1]); if (r === 'blockiert' && t.fest > 1.5) t.uhr = 0; }
      else { bremse(t, dt); wendeZu(t, dt, L.fx, L.fz, 4); }
      if (D.bell <= 0) { D.bell = zw(H.bellSek[0], H.bellSek[1]) * 0.7; zaehler.bellen++; laut(t, 'hund', H.bellPegel, H.bellWeite, 3); }
      t.kopfSoll = D.bell < 0.16 ? -0.35 : 0;
      t.schwanzSoll = 0;
      if (t.uhr <= 0 || vomHeim > H.leine || L.drinnen || !L.hetze || dTuer > H.hetzAb * 1.8) { t.zustand = 'zurueck'; t.fest = 0; D.hetzPause = H.hetzPause; }
      return;
    }
    let wedelt = 0;
    if (!wach || (ruhig && L.erlaubt)) {
      // an den Liegeplatz seitlich der Tür; der Bekannte wird mit Schwanzwedeln begrüßt
      const dh = hyp(t.pos.x - heim[0], t.pos.z - heim[1]);
      if (dh > 0.5) { t.zustand = 'zurueck'; t.liegt = Math.max(0, t.liegt - dt * 3); const r = laufe(t, dt, heim[0], heim[1], t.A.tempo[0] * 1.5, t.fest < 2.5); if (r === 'da') t.zustand = 'liegt'; }
      else { bremse(t, dt); t.zustand = ruhig && wach ? 'ruhig' : 'liegt'; t.liegt = Math.min(1, t.liegt + dt * (ruhig && wach ? 0.6 : 1.6)); }
      t.kopfSoll = wach ? -0.1 : 0.45;
      if (ruhig && wach && hyp(L.fx - t.pos.x, L.fz - t.pos.z) < 8) { wedelt = 1; wendeZu(t, dt, L.fx, L.fz, 2); }
    } else {
      // vor die Tür, zur Figur hin: zwischen ihr und der Tür
      const ux = (L.fx - T.x) / Math.max(dTuer, 0.01), uz = (L.fz - T.z) / Math.max(dTuer, 0.01);
      const ab = Math.min(H.stellAbstand, Math.max(0.5, dTuer - 1.05));
      const zx = T.x + ux * ab, zz = T.z + uz * ab, dz = hyp(t.pos.x - zx, t.pos.z - zz);
      t.liegt = Math.max(0, t.liegt - dt * 3);
      if (dz > 0.3) laufe(t, dt, zx, zz, Math.min(t.A.tempo[1], 1.6 + dz * 0.7), t.fest < 2.5);
      else { bremse(t, dt); wendeZu(t, dt, L.fx, L.fz, 4); }
      t.festStellen = true;
      if (!leise) {
        t.zustand = 'bellt';
        if (D.bell <= 0) { D.bell = zw(H.bellSek[0], H.bellSek[1]); zaehler.bellen++; laut(t, 'hund', H.bellPegel, H.bellWeite, 3); }
        t.kopfSoll = D.bell < 0.16 ? -0.35 : 0;
      } else {
        // still, aber er weicht nicht: Kommt die Figur der Tür zu nahe, knurrt und bellt er kurz
        t.zustand = 'wacht'; t.kopfSoll = -0.15; wedelt = 0.25;
        if (dTuer < H.tuerNah && D.bell <= 0) { D.bell = H.knurrSek; zaehler.bellen++; laut(t, 'hund', H.bellPegel * 0.6, H.bellWeite * 0.5, 1); D.geknurrt = (D.geknurrt || 0) + 1; }
      }
    }
    t.schwanzSoll = wedelt ? Math.sin(L.zeit * H.wedeln) * H.wedelWeite * wedelt : 0;
  }
  // Steht ein Wachhund vor dieser Tür (Gebäude)? Dann bleibt sie zu.
  function tuerGesperrt(g) {
    for (const t of tiere) if (t.an && t.gr.tuer && t.gr.haus === g.id && t.festStellen && !(t.daten.bekannt > 0 && L.erlaubt)) return true;
    return false;
  }

  // --- Wild (Rothirsch, Feldhase, Rotfuchs): äsen, sichern, fliehen; nach der Flucht bleibt es eine Weile fern ---
  // Am hellen Tag hält sich das Wild in der Deckung des Waldrands, in der Dämmerung und nachts tritt es ins Freie.
  // Der Fuchs zeigt sich nur in der Dämmerung und bei Nacht (sonst liegt er im Bau).
  const imFreien = () => !L.tag || L.daemmerung > 0.25;
  function wildZiel(t, weit) {
    let best = null, wert = -Infinity;
    const offen = imFreien() ? -1 : 1, k = t.gr.kreis;
    for (let i = 0; i < 7; i++) {
      const w = rnd() * Math.PI * 2, d = Math.sqrt(rnd()) * k[2], p = { x: k[0] + Math.sin(w) * d, z: k[1] + Math.cos(w) * d };
      const ab = hyp(p.x - t.pos.x, p.z - t.pos.z);
      if (ab > weit) { const u = weit / ab; p.x = t.pos.x + (p.x - t.pos.x) * u; p.z = t.pos.z + (p.z - t.pos.z) * u; }
      if (!frei(t, p.x, p.z)) continue;
      const v = offen * Math.min(0.4, G.waldwert(p.x, p.z)) + rnd() * 0.25;
      if (v > wert) { wert = v; best = p; }
    }
    return best;
  }
  // Fluchtrichtung: weg von der Figur, lieber in den Wald, nur über freies Gelände
  function fluchtRichtung(t) {
    const weg = Math.atan2(t.pos.x - L.fx, t.pos.z - L.fz);
    let best = null, wert = -Infinity;
    for (const dw of [0, 0.5, -0.5, 1.0, -1.0, 1.5, -1.5, 2.2, -2.2]) {
      const w = weg + dw + (t.A.name === 'Feldhase' ? (rnd() - 0.5) * 0.9 : 0);
      let ok = true;
      for (const s of [2.5, 6, 11]) if (!frei(t, t.pos.x + Math.sin(w) * s, t.pos.z + Math.cos(w) * s)) { ok = false; break; }
      if (!ok) continue;
      const v = -Math.abs(dw) + 0.6 * Math.min(0.5, G.waldwert(t.pos.x + Math.sin(w) * 14, t.pos.z + Math.cos(w) * 14)) + rnd() * 0.15;
      if (v > wert) { wert = v; best = w; }
    }
    return best ?? weg;
  }
  function wild(t, dt) {
    const A = t.A, D = t.daten, d = hyp(L.fx - t.pos.x, L.fz - t.pos.z), k = t.gr.kreis, hase = A.name === 'Feldhase';
    // Fuchs: tags im Bau
    if (t.gr.daemmerung) {
      const draussen = imFreien();
      if (t.versteckt) {
        if (draussen && d > A.flucht) { t.versteckt = false; t.pos.x = t.gr.bau[0]; t.pos.z = t.gr.bau[1]; t.pos.y = G.hoehe(t.pos.x, t.pos.z); t.zustand = 'geht'; t.ziel = wildZiel(t, 30); }
        return;
      }
      if (!draussen && t.zustand !== 'flieht' && t.zustand !== 'heim') { t.zustand = 'heim'; }
      if (t.zustand === 'heim') {
        const r = laufe(t, dt, t.gr.bau[0], t.gr.bau[1], A.tempo[0] * 1.4, t.fest < 2);
        if (r === 'da' || hyp(t.pos.x - t.gr.bau[0], t.pos.z - t.gr.bau[1]) < 0.8) { t.versteckt = true; t.tempo = 0; t.zustand = 'steht'; }
        return;
      }
    }
    t.uhr -= dt;
    // (Etappe M9: in der Deckung eines Dickichts: still stehen und sichern; kommt die Figur zu nah, auf der anderen
    // Seite ausbrechen; nach einer Weile, wenn die Figur fort ist, zurück ins Revier)
    if (t.zustand === 'deckung') {
      bremse(t, dt); t.kopfSoll = -0.1; wendeZu(t, dt, L.fx, L.fz, 1.2);
      const v = D.versteck;
      if (!v || d < v.abstand) { t.zustand = 'flieht'; t.uhr = 0; D.dauer = 0; D.versteck = null; D.ausbruch = true; zaehler.flucht++; }
      else if (t.uhr <= 0 && d > A.flucht * L.scheu * 1.3) { t.zustand = 'kehrt'; D.versteck = null; t.ziel = wildZiel(t, 999) || { x: k[0], z: k[1] }; return; }
      else return;
    }
    // Störung: nah genug → Flucht (die Gruppe schließt sich an), weiter weg → sichern
    if (t.zustand !== 'flieht' && d < A.flucht * L.scheu) {
      t.zustand = 'flieht'; t.uhr = 0; D.dauer = 0; zaehler.flucht++;
      D.versteck = A.deckung ? versteck(t, L.fx, L.fz) : null; D.ausbruch = false;
      for (const o of tiere) if (o !== t && o.gr === t.gr && o.an && !o.versteckt && o.zustand !== 'flieht' && hyp(o.pos.x - t.pos.x, o.pos.z - t.pos.z) < 30) {
        o.zustand = 'flieht'; o.uhr = zw(0.15, 0.6); o.daten.dauer = 0; o.daten.ausbruch = false;
        o.daten.versteck = o.A.deckung && D.versteck ? versteck(o, L.fx, L.fz) : null;
      }
    } else if (d < A.wach * L.scheu && (t.zustand === 'frisst' || t.zustand === 'steht' || t.zustand === 'geht')) { t.zustand = 'sichert'; t.uhr = zw(3, 7); }
    if (t.zustand === 'flieht') {
      D.dauer += dt; t.kopfSoll = -0.15;
      if (t.uhr > 0) { wendeZu(t, dt, L.fx, L.fz, 2); return; }       // (Schrecksekunde der Nachzügler)
      // (Etappe M9: ins Dickicht; wer nicht hinkommt, flieht wie bisher)
      if (D.versteck) {
        const v = D.versteck, r = laufe(t, dt, v.x, v.z, A.tempo[1]);
        if (r === 'da' || hyp(t.pos.x - v.x, t.pos.z - v.z) < 0.9) { t.zustand = 'deckung'; t.uhr = v.sek; zaehler.deckung++; K.ereignisse.melde('wild', { art: 'deckung', tier: t.id, dickicht: v.id }); }
        else if (t.fest > 1.5 || D.dauer > 30) {
          // (ein Stamm im Weg: nah genug am Ziel gilt auch als Deckung, sonst gewöhnliche Flucht)
          if (hyp(t.pos.x - v.x, t.pos.z - v.z) < 3.5) { t.zustand = 'deckung'; t.uhr = v.sek; zaehler.deckung++; K.ereignisse.melde('wild', { art: 'deckung', tier: t.id, dickicht: v.id }); }
          else D.versteck = null;
        }
        return;
      }
      D.neu = (D.neu || 0) - dt;
      if (D.neu <= 0 || t.fest > 0.25) { D.neu = hase ? zw(0.35, 0.8) : 0.6; D.richtung = fluchtRichtung(t); t.fest = 0; }
      laufe(t, dt, t.pos.x + Math.sin(D.richtung) * 8, t.pos.z + Math.cos(D.richtung) * 8, A.tempo[1]);
      if ((d > A.flucht * 2.4 + 12 && D.dauer > 2) || D.dauer > 25) { t.zustand = 'fern'; t.uhr = A.ruheNach + zw(0, 6); }
    } else if (t.zustand === 'fern' || t.zustand === 'sichert') {
      bremse(t, dt); t.kopfSoll = -0.2;
      wendeZu(t, dt, L.fx, L.fz, 1.6);
      if (t.uhr <= 0) {
        if (t.zustand === 'fern' && hyp(t.pos.x - k[0], t.pos.z - k[1]) > k[2]) { t.zustand = 'kehrt'; t.ziel = wildZiel(t, 999) || { x: k[0], z: k[1] }; }
        else { t.zustand = 'frisst'; t.uhr = zw(4, 10); }
      }
    } else if (t.zustand === 'kehrt' || t.zustand === 'geht') {
      const r = t.ziel ? laufe(t, dt, t.ziel.x, t.ziel.z, A.tempo[0] * (t.zustand === 'kehrt' ? 1.7 : 1)) : 'da';
      t.kopfSoll = t.gr.daemmerung ? 0.25 : 0;
      if (r === 'da' || t.fest > 3) { t.fest = 0; t.zustand = rnd() < 0.7 ? 'frisst' : 'steht'; t.uhr = t.zustand === 'frisst' ? zw(4, 12) : zw(2, 5); }
    } else {
      bremse(t, dt);
      t.kopfSoll = t.zustand === 'frisst' ? (A.frisst ?? 0.6) : 0;
      if (t.uhr <= 0) {
        const w = rnd();
        // (noch außerhalb des Reviers: weiter heimwärts)
        if (hyp(t.pos.x - k[0], t.pos.z - k[1]) > k[2]) { t.zustand = 'kehrt'; t.ziel = wildZiel(t, 999) || { x: k[0], z: k[1] }; t.uhr = 60; }
        else if (w < (t.gr.daemmerung ? 0.8 : 0.4)) { t.ziel = wildZiel(t, t.gr.daemmerung ? 40 : zw(3, 14)); t.zustand = t.ziel ? 'geht' : 'steht'; t.uhr = 30; }
        else { t.zustand = w < 0.85 ? 'frisst' : 'steht'; t.uhr = t.zustand === 'frisst' ? zw(5, 14) : zw(2, 6); }
      }
    }
    // Der Hase hoppelt: kleine Sätze im Gehen, weite in der Flucht
    if (hase) t.hebung = t.tempo > 0.1 ? Math.abs(Math.sin(t.phase * 0.5)) * Math.min(0.16, 0.04 + t.tempo * 0.014) : 0;
  }

  // --- Enten auf dem Teich: treiben, schwimmen ein Stück, gründeln, weichen der Figur; auf dem Eis stehen sie ---
  function entenPunkt(t) {
    const T = K.WELT.teiche[t.gr.teich];
    for (let i = 0; i < 12; i++) {
      const w = rnd() * Math.PI * 2, d = Math.sqrt(rnd()) * T.radius * 0.82, p = { x: T.x + Math.sin(w) * d, z: T.z + Math.cos(w) * d };
      if (G.eisTraegt || G.wassertiefe(p.x, p.z) > 0.3) return p;
    }
    return { x: T.x, z: T.z };
  }
  function schwimme(t, dt, zx, zz, tempoSoll) {
    const dx = zx - t.pos.x, dz = zz - t.pos.z, d = hyp(dx, dz), dw = winkelDiff(t.gier, Math.atan2(dx, dz));
    t.gier += klemme(dw, -1.8 * dt, 1.8 * dt);
    t.tempo += klemme(tempoSoll * (Math.abs(dw) > 1 ? 0.4 : 1) - t.tempo, -1.5 * dt, 1.2 * dt);
    const nx = t.pos.x + Math.sin(t.gier) * t.tempo * dt, nz = t.pos.z + Math.cos(t.gier) * t.tempo * dt;
    if (G.eisTraegt || G.wassertiefe(nx, nz) > 0.22) { t.pos.x = nx; t.pos.z = nz; } else { t.tempo *= 0.5; return true; }
    return d < 0.5;
  }
  function ente(t, dt) {
    const A = t.A, T = K.WELT.teiche[t.gr.teich], d = hyp(L.fx - t.pos.x, L.fz - t.pos.z), eis = G.eisTraegt;
    t.uhr -= dt;
    t.pos.y = G.wasserpegel(t.pos.x, t.pos.z);
    if (!Number.isFinite(t.pos.y)) t.pos.y = T.pegel ?? G.hoehe(t.pos.x, t.pos.z);
    t.hebung = eis ? 0.05 : Math.sin(L.zeit * 1.7 + t.nr * 1.3) * 0.012 - 0.01;
    t.neigung += ((t.zustand === 'gruendelt' ? 1.0 : 0) - t.neigung) * Math.min(1, dt * 4);
    if (eis) { t.tempo = 0; t.kopfSoll = 0; return; }
    if (d < A.flucht * L.scheu && t.zustand !== 'flieht') {
      // zur gegenüberliegenden Seite des Teichs
      const w = Math.atan2(T.x - L.fx, T.z - L.fz) + (rnd() - 0.5) * 0.9;
      t.ziel = { x: T.x + Math.sin(w) * T.radius * 0.55, z: T.z + Math.cos(w) * T.radius * 0.55 }; t.zustand = 'flieht'; zaehler.flucht++;
      if (rnd() < 0.6) laut(t, 'ente', 0.5);
    }
    if (t.zustand === 'flieht') {
      t.kopfSoll = -0.1;
      if (schwimme(t, dt, t.ziel.x, t.ziel.z, A.tempo[1]) || d > A.flucht * 2.2) { t.zustand = 'ruht'; t.uhr = zw(3, 8); }
    } else if (t.zustand === 'schwimmt') {
      t.kopfSoll = 0.06 * Math.sin(L.zeit * 3 + t.nr);
      if (!t.ziel || schwimme(t, dt, t.ziel.x, t.ziel.z, A.tempo[0]) || t.uhr <= 0) { t.zustand = rnd() < 0.4 ? 'gruendelt' : 'ruht'; t.uhr = t.zustand === 'gruendelt' ? zw(1.5, 3) : zw(3, 10); }
    } else {
      t.tempo = Math.max(0, t.tempo - dt * 0.6);
      t.pos.x += Math.sin(t.gier) * t.tempo * dt * (G.wassertiefe(t.pos.x + Math.sin(t.gier) * 0.4, t.pos.z + Math.cos(t.gier) * 0.4) > 0.22 ? 1 : 0);
      t.kopfSoll = t.zustand === 'gruendelt' ? 0.9 : 0;
      if (t.uhr <= 0) { t.zustand = 'schwimmt'; t.ziel = entenPunkt(t); t.uhr = 40; }
    }
    t.lautUhr -= dt;
    if (t.lautUhr <= 0) { t.lautUhr = zw(25, 80); if (L.tag) laut(t, 'ente', 0.4); }
  }

  const WESEN = { weide, huhn, hund: (t, dt) => (t.gr.tuer ? wachhund(t, dt) : hund(t, dt)), wild, ente };

  // Tier an seinen Platz setzen (Areal, Stall oder Liegeplatz), passend zur Tageszeit
  function setze(t) {
    bestimmeLage();
    t.tempo = 0; t.fest = 0; t.ziel = null; t.versteckt = false; t.liegt = 0; t.kopf = t.kopfSoll = 0; t.neigung = 0; t.hebung = 0; t.daten = {};
    let p = null;
    for (let i = 0; i < 40 && !p && t.gr.teich === undefined; i++) { const q = punktImAreal(t.gr); if (frei(t, q.x, q.z)) p = q; }
    p = p || (t.gr.teich === undefined ? punktImAreal(t.gr) : null);
    if (t.gr.teich !== undefined) { p = entenPunkt(t); t.zustand = 'ruht'; t.uhr = zw(1, 8); t.pos.x = p.x; t.pos.z = p.z; t.pos.y = G.wasserpegel(p.x, p.z); if (!Number.isFinite(t.pos.y)) t.pos.y = G.hoehe(p.x, p.z); return; }
    if (t.gr.wild) { t.pos.x = p.x; t.pos.z = p.z; const q = wildZiel(t, 999); if (q) p = q; }
    if (t.gr.daemmerung && !imFreien()) { t.versteckt = true; p = { x: t.gr.bau[0], z: t.gr.bau[1] }; }
    if (t.gr.heim) { p = { x: t.gr.heim[0], z: t.gr.heim[1] }; t.zustand = 'liegt'; t.liegt = 1; t.gier = 2.4; }
    else { t.zustand = rnd() < 0.6 ? (t.A.wesen === 'huhn' ? 'pickt' : 'frisst') : 'steht'; t.uhr = zw(1, 9); }
    if (stallzeit(t)) { stalle(t); return; }
    t.pos.x = p.x; t.pos.z = p.z; t.pos.y = G.hoehe(p.x, p.z);
  }

  function schritt(dt, lage) {
    bestimmeLage(lage);
    L.zeit += dt;
    for (const t of tiere) {
      if (!t.an) continue;
      const fn = WESEN[t.A.wesen];
      if (!fn) continue;
      t.wach = hyp(t.pos.x - L.fx, t.pos.z - L.fz) < C.rechenWeite;
      // Im Zeitraffer und fern der Figur wechseln Stalltiere ohne Weg zwischen Stall und Hof
      if (lage.raffer || !t.wach) {
        if (t.gr.stall && stallzeit(t) !== (t.zustand === 'stall')) setze(t);
        continue;
      }
      // Zuwendung (streicheln, füttern): Das Tier hält still und wendet sich der Figur zu
      if (t.daten.halt > 0) {
        t.daten.halt -= dt; bremse(t, dt); t.kopfSoll = t.art === 'hund' ? -0.25 : 0; t.liegt = Math.max(0, t.liegt - dt * 3);
        if (t.art === 'hund') {
          wendeZu(t, dt, L.fx, L.fz, 3); t.schwanzSoll = Math.sin(L.zeit * C.hund.wedeln) * C.hund.wedelWeite; if (t.zustand === 'liegt') t.zustand = 'bei';
          // (Etappe M5: Zum Schnuppern an der hingehaltenen Hand kommt er heran)
          if (t.daten.schnuppern) { const d = hyp(L.fx - t.pos.x, L.fz - t.pos.z); if (d > 0.75) laufe(t, dt, L.fx, L.fz, 1.1, false); }
        }
        haltung(t, dt);
        continue;
      }
      fn(t, dt);
      haltung(t, dt);
    }
    if (!lage.raffer) stosse(dt, lage);
  }
  // Etappe M3: Figur und Tiere gehen nicht durcheinander hindurch. Die Figur (zu Fuß) wird sanft aus dem Tier
  // geschoben, das Tier tritt weich zur Seite, soweit dort Platz ist. Vögel und schwimmende Enten ausgenommen.
  // Mega-Auftrag 4.3: Längliche Tiere (Rind, Schaf, Schwein, Hund, Wild) tragen eine Reihe von Kreisen längs des Körpers
  // statt eines Kreises um die Mitte (sonst ging die Figur durch Kopf und Kruppe); auch schlafende Tiere stoßen (sie
  // selbst rühren sich dann nicht), und die Kreise überlappen die Figur nicht mehr.
  const STOSS_AUS = ['ente'];
  function kreise(t) {
    const ge = t.A.gestalt;
    if (!ge || !ge.laenge || ge.bau !== 'vierbeiner') return [[0, t.A.radius]];
    if (t.A.kreise) return t.A.kreise;
    const rr = Math.min(t.A.radius, Math.max(0.16, (ge.breite || 0.3) / 2 + 0.08)), a = -ge.laenge / 2 + rr, b = ge.laenge / 2 + (ge.kopf ? ge.kopf[0] * 0.5 : 0) - rr * 0.5;
    const n = Math.max(1, Math.ceil((b - a) / rr) + 1), liste = [];
    for (let i = 0; i < n; i++) liste.push([n > 1 ? a + ((b - a) * i) / (n - 1) : 0, rr]);
    t.A.kreise = liste;
    return liste;
  }
  function stosse(dt, lage) {
    if (lage.reitet || K.reiten.zustand.zustand !== 'frei' || K.interaktion.aktiv || f.schwimmt) return;
    const fr = K.CONFIG.figur.radius;
    for (const t of tiere) {
      // (Etappe M6: Die Tiere im Stall weichen nicht, die Figur geht um sie herum; die Hühner sitzen auf der Stange)
      if (!t.an || t.versteckt || (t.zustand === 'stall' && (t.A.wesen === 'huhn' || !t.daten.imStall)) || STOSS_AUS.includes(t.A.wesen)) continue;
      const gross = (t.A.gestalt && t.A.gestalt.laenge ? t.A.gestalt.laenge : 0) + t.A.radius + fr;
      if (Math.abs(f.pos.x - t.pos.x) > gross || Math.abs(f.pos.z - t.pos.z) > gross || Math.abs(f.pos.y - t.pos.y) > 1.5) continue;
      const sx = Math.sin(t.gier || 0), sz = Math.cos(t.gier || 0);
      let nx = 0, nz = 0, tief = 0;
      for (const [ab, rk] of kreise(t)) {
        const dx = f.pos.x - (t.pos.x + sx * ab), dz = f.pos.z - (t.pos.z + sz * ab), r = rk + fr - C.stoss.ueberlapp, d = hyp(dx, dz);
        if (d >= r || d < 1e-4 || r - d <= tief) continue;
        tief = r - d; nx = dx / d; nz = dz / d;
      }
      if (tief <= 0) continue;
      // das Tier weicht um seinen Anteil zurück (schwere Tiere weniger), die Figur um den Rest
      const anteil = t.festStellen || t.zustand === 'stall' || !t.wach ? 0 : C.stoss.tierAnteil * Math.min(1, C.stoss.leicht / Math.max(t.A.radius, 0.05));
      const tx = t.pos.x - nx * tief * anteil, tz = t.pos.z - nz * tief * anteil;
      let tierWeg = 0;
      if (frei(t, tx, tz)) { t.pos.x = tx; t.pos.z = tz; t.pos.y = G.hoehe(tx, tz); tierWeg = anteil; }
      const fx = f.pos.x + nx * tief * (1 - tierWeg), fz = f.pos.z + nz * tief * (1 - tierWeg);
      if (!K.physik.blockiert(fx, fz, f.pos.y, 0.1)) { f.pos.x = fx; f.pos.z = fz; }
      // ein Tier, das gerade frisst oder steht, schaut auf und tritt beim nächsten Mal von selbst zur Seite
      if (t.zustand === 'frisst' || t.zustand === 'steht' || t.zustand === 'liegt') t.uhr = Math.min(t.uhr ?? 0, 0.3);
      zaehler.stoesse = (zaehler.stoesse || 0) + 1;
    }
  }
  function neu() { L.tag = K.tageslauf.sonne.y > 0; for (const t of tiere) if (t.an) setze(t); }

  return { L, zaehler, schritt, setze, neu, frei, imAreal, stallzeit, laut, bestimmeLage, tuerGesperrt, setzeRuf(fn) { rufReicht = fn; }, setzeHetze(fn) { hetze = fn; }, setzeFuehrung(fn) { fuehrung = fn; }, setzeVersteck(fn) { versteck = fn; } };
}
