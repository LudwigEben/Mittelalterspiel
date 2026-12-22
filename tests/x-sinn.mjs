// Browsertest der Etappe M5 (Tätigkeiten mit Sinn): Lagerfeuer mit mehr Handgriffen und Zündversuchen, Schneeschmelze
// um das Feuer (wächst, kehrt nach dem Erlöschen zurück); Trinken am Fluss (mit Becher und aus den Händen); das Pferd
// taucht das Maul beim Trinken ein; Brunnen mit Kurbel (die Hand am Griff, Eimer auf dem Rand, trinken mit Becher und
// ohne); Wachhunde an drei Häusern (bellen, stellen sich vor die Tür, lassen sich beruhigen, je nach Ruf vorbei).
// Aufruf: npm run build && TEST_OHNE_BAU=1 node tests/x-sinn.mjs
import { starteServer, oeffne, warte, AUFNAHMEN } from './hilfe.mjs';
import fs from 'node:fs';

fs.mkdirSync(AUFNAHMEN, { recursive: true });
const ergebnisse = [];
function pruefe(name, ok, info = '') {
  ergebnisse.push({ name, ok: !!ok });
  console.log(`${ok ? '  ok   ' : 'FEHLER '} ${name}${info ? `  (${info})` : ''}`);
}
const z = (seite, fn, arg) => seite.evaluate(fn, arg);
const f2 = (v) => (typeof v === 'number' ? v.toFixed(2) : String(v));

const HILFEN = () => {
  const s = window.__spiel;
  window.T = {
    jahr(f, uhr) { const J = s.CONFIG.jahr, h = uhr + 24; J.startAnteil = (((f - (h - s.CONFIG.zeit.startStunde) / (4 * J.jahreszeitStunden)) % 1) + 1) % 1; s.tageslauf.setzeStunden(h); s.jahr.aktualisiere(); s.wetter.aktualisiere(0, 0); s.setzeUmweltSofort(); return s.jahr.werte.jahreszeit; },
    wetter(art, werte = {}) { const w = s.wetter.zustand; s.wetter.halteFest(art); Object.assign(w, s.CONFIG.wetter.lagen[art], { name: s.CONFIG.wetter.lagen[art].name, bodenNass: 0, matsch: 0, schneedecke: 0, eis: 0 }, werte); s.wetter.aktualisiere(0, 0); Object.assign(w, werte); s.setzeUmweltSofort(); },
    stelle(x, zz, gier = 0) { s.setzeFigur(x, zz, gier); s.kam.zustand.gier = gier; s.simuliere(0.2); },
    text() { s.interaktion.suche(); return s.interaktion.zustand.text; },
    angebote() { s.interaktion.suche(); return s.interaktion.angebote.map((t) => s.interaktion.beschrifte(t)); },
    waehle(text) { s.interaktion.suche(); const i = s.interaktion.angebote.findIndex((t) => s.interaktion.beschrifte(t) === text); if (i < 0) return false; s.interaktion.waehle(i); return true; },
    // Ablauf laufen lassen, Phasen mitschreiben; rueck(t) je Bild
    lauf(max = 40, rueck = null) { const phasen = []; let t = 0; for (; t < max && s.interaktion.aktiv; t += 1 / 60) { const p = s.interaktion.zustand.phase; if (p && phasen[phasen.length - 1] !== p) phasen.push(p); s.simuliere(1 / 60); if (rueck) rueck(t); } return { phasen, t }; },
    gib(art, n = 1) { for (let i = 0; i < n; i++) s.inventar.nimm(art); },
    leere(art) { while (s.inventar.zustand.sachen[art] > 0) s.inventar.gib(art); },
  };
};

const server = await starteServer();
let abbruch = null;
try {
  const { browser, seite, fehler } = await oeffne({ breite: 960, hoehe: 640, umwelt: true, hunde: true });
  await seite.click('#s-neu'); await seite.click('#b-start');
  await z(seite, () => { const s = window.__spiel; s.einstellungen.hinweise = false; s.ui.verbergeHinweis(); s.qualitaet.setzeModus('mittel'); s.pferd.verhalten.zustand.an = false; s.setzePferd(60, 60, 0, false); document.body.classList.add('fotomodus'); });
  await z(seite, HILFEN);
  await z(seite, () => { window.T.jahr(0.55, 12); window.T.wetter('sonne'); });

  // ================================================================== Lagerfeuer und Schnee
  console.log('\n— Lagerfeuer und Schneeschmelze —');
  const feuer = await z(seite, () => {
    const s = window.__spiel, T = window.T, e = s.erweiterungen.lagerfeuer, sm = s.erweiterungen.schmelze, aus = {};
    T.jahr(0.05, 12); T.wetter('schnee', { schneedecke: 1, schneefall: 0, temperatur: -4 });
    // eine freie, ebene Stelle auf der Wiese
    let p = null;
    for (let r = 0; r < 400 && !p; r++) { const x = -60 - (r % 20) * 4, zz = 20 + Math.floor(r / 20) * 4; s.setzeFigur(x, zz, 0); if (e.pruefeStelle().ok) p = { x, z: zz }; }
    aus.stelle = !!p;
    T.gib('holzscheit', 2);
    s.aktion('feuerAnlegen');
    const versuche = { n: 0, warPause: false };
    const l = T.lauf(60, () => { const ph = s.interaktion.zustand.phase; if (ph === 'pause' && !versuche.warPause) versuche.n++; versuche.warPause = ph === 'pause'; });
    aus.phasen = l.phasen.join('>'); aus.sek = l.t; aus.versuche = versuche.n + 1;
    const q = e.liste[e.liste.length - 1];
    aus.brennt = q && q.zustand === 'brennt';
    // Schneeschmelze: Der Kreis wächst allmählich
    const kreis = () => sm.zustand.kreise.find((k) => k.id === q.id);
    aus.r0 = kreis() ? kreis().r : 0;
    s.simuliere(30); aus.r30 = kreis() ? kreis().r : 0;
    s.simuliere(80); aus.r110 = kreis() ? kreis().r : 0;
    aus.radius = s.CONFIG.lagerfeuer.schmelze.radius;
    aus.bodenNah = s.gelaende.untergrund(q.x + 3, q.z); aus.bodenFern = s.gelaende.untergrund(q.x + 20, q.z);
    aus.q = { x: q.x, z: q.z, id: q.id };
    return aus;
  });
  pruefe('Feuer anlegen dauert länger, mit mehr Handgriffen: knien, Platz räumen, Steine, Reisig, Scheite, Funken, anblasen', feuer.stelle && feuer.brennt && feuer.phasen.includes('knien>platz>reisig>schichten>funken') && feuer.phasen.includes('anblasen>auf') && feuer.sek > 15,
    `${feuer.phasen} in ${f2(feuer.sek)} s`);
  pruefe('Das Zünden gelingt nicht sofort (mehrere Versuche mit dem Feuerstahl)', feuer.versuche >= 2, `${feuer.versuche} Versuche`);
  pruefe('Der Schnee weicht um das Feuer allmählich zurück (in ein bis zwei Minuten)', feuer.r0 < 2 && feuer.r30 > feuer.r0 + 1 && feuer.r30 < feuer.radius * 0.6 && feuer.r110 > feuer.radius * 0.98 && feuer.bodenNah === 'matsch' && feuer.bodenFern === 'schnee',
    `Halbmesser ${f2(feuer.r0)} → ${f2(feuer.r30)} → ${f2(feuer.r110)} m; Boden 3 m: ${feuer.bodenNah}, 20 m: ${feuer.bodenFern}`);
  await z(seite, (q) => { const s = window.__spiel; s.setzeFigur(q.x - 6, q.z - 4, Math.atan2(6, 4)); s.kam.zustand.gier = Math.atan2(6, 4); s.kam.zustand.neigung = -0.3; s.simuliere(0.3); }, feuer.q);
  await warte(800); await seite.screenshot({ path: `${AUFNAHMEN}/m5-01-feuer-schnee.png` });
  const rueck = await z(seite, (q) => {
    const s = window.__spiel, e = s.erweiterungen.lagerfeuer, sm = s.erweiterungen.schmelze, f = e.liste.find((p) => p.id === q.id);
    f.bis = s.tageslauf.zustand.stunden + 0.001; s.simuliere(1);
    const k = () => sm.zustand.kreise.find((p) => p.id === q.id);
    const r1 = k() ? k().r : 0; s.simuliere(60); const r60 = k() ? k().r : 0;
    return { erloschen: f.zustand === 'erloschen', r1, r60 };
  }, feuer.q);
  pruefe('Nach dem Erlöschen kehrt der Schnee langsam zurück', rueck.erloschen && rueck.r60 > 0.5 && rueck.r60 < rueck.r1 - 1, `Halbmesser ${f2(rueck.r1)} → ${f2(rueck.r60)} m nach einer Minute`);
  await z(seite, () => { window.T.jahr(0.55, 12); window.T.wetter('sonne'); });

  // ================================================================== Trinken am Fluss
  console.log('\n— Trinken am Fluss —');
  const trinken = await z(seite, () => {
    const s = window.__spiel, T = window.T, aus = {}, ta = s.erweiterungen.tasche, P = s.WELT.baeche[0].punkte;
    // am Ufer des Bachs (zwischen zwei Stützpunkten, vom Ufer zum Wasser blickend)
    const [ax, az] = P[2], [bx, bz] = P[3], mx = (ax + bx) / 2, mz = (az + bz) / 2, l = Math.hypot(bx - ax, bz - az), nx = (bz - az) / l, nz = -(bx - ax) / l;
    let ufer = null;
    for (let d = 9; d > 2 && !ufer; d -= 0.2) { const x = mx + nx * d, zz = mz + nz * d; if (s.gelaende.wassertiefe(x, zz) === 0 && s.gelaende.wassertiefe(mx + nx * (d - 0.6), mz + nz * (d - 0.6)) > 0.08) ufer = { x, z: zz }; }
    const g = Math.atan2(-nx, -nz);
    const versuch = (mitBecher) => {
      T.leere('becher'); if (mitBecher) T.gib('becher');
      s.f.ausdauer = 20; T.stelle(ufer.x, ufer.z, g); s.simuliere(0.5);
      const text = T.text();
      s.aktion('aktion');
      let hand = 9, kipp = 0, sitz = 0; const p0 = s.f.pos.y, pegel = s.gelaende.wasserpegel(ufer.x - nx, ufer.z - nz);
      const l2 = T.lauf(12, () => { const v = s.figur.hand.getWorldPosition(new s.figur.hand.position.constructor()); hand = Math.min(hand, v.y - pegel); kipp = Math.max(kipp, ta.zustand.kippen); sitz = Math.max(sitz, p0 - s.f.sichtY); });
      return { text, phasen: l2.phasen.join('>'), hand, kipp, sitz, ausdauer: s.f.ausdauer, handNach: ta.zustand.hand };
    };
    aus.ufer = !!ufer;
    if (ufer) { aus.mit = versuch(true); aus.ohne = versuch(false); }
    return aus;
  });
  pruefe('Am Bach: „Wasser trinken“ – knien, mit dem Becher schöpfen, zum Mund führen, den Becher neigen, trinken', trinken.ufer && trinken.mit.text === 'Wasser trinken' && trinken.mit.phasen.endsWith('knien>schoepfen>heben>trinken>senken>auf') && trinken.mit.hand < 0.12 && trinken.mit.kipp > 1 && trinken.mit.sitz > 0.3 && trinken.mit.ausdauer > 50,
    trinken.mit ? `${trinken.mit.phasen}; Hand ${f2(trinken.mit.hand)} m über dem Wasser, Neigung ${f2(trinken.mit.kipp)} rad, Ausdauer ${f2(trinken.mit.ausdauer)}` : 'kein Ufer');
  pruefe('Ohne Becher: „Aus den Händen trinken“', trinken.ohne && trinken.ohne.text === 'Aus den Händen trinken' && trinken.ohne.phasen.includes('schoepfen') && trinken.ohne.ausdauer > 50 && !trinken.ohne.handNach, trinken.ohne ? `„${trinken.ohne.text}“` : '');

  // ================================================================== Pferd trinkt
  console.log('\n— Das Pferd trinkt —');
  const pferd = await z(seite, () => {
    const s = window.__spiel, v = s.pferd.verhalten, p = s.pferd.zustand, t = s.WELT.teiche[0], aus = {};
    v.zustand.an = true;
    // am Teichufer abgestiegen (das Wasser liegt im Areal), die Figur ein Stück weg
    s.setzePferd(t.x + t.radius + 4.5, t.z, -Math.PI / 2, false); v.setzeMitte(p.pos.x, p.pos.z);
    s.setzeFigur(p.pos.x + 12, p.pos.z + 3, 0);
    let erstes = null, tauch = 0, unter = 0, runden = 0, warUnter = false, gras = false, maxTief = 0;
    s.simuliere(90, {}, () => {
      const zt = v.zustand, m = s.pferd.animation.maul, pegel = s.gelaende.wasserpegel(m.x, m.z);
      aus.uhr = (aus.uhr ?? 0) + 1 / 60;
      if ((zt.art === 'zurTraenke' || zt.art === 'trinken') && erstes === null) erstes = aus.uhr;
      if (zt.art === 'trinken') tauch += 1 / 60;
      const istUnter = pegel !== -Infinity && m.y < pegel - 0.05;
      if (istUnter) { unter += 1 / 60; maxTief = Math.max(maxTief, pegel - m.y); }
      if (istUnter && !warUnter) runden++;
      warUnter = istUnter;
      if (erstes !== null && zt.art === 'grasen') gras = true;
    });
    aus.erstes = erstes; aus.tauch = tauch; aus.unter = unter; aus.runden = runden; aus.gras = gras; aus.maxTief = maxTief;
    v.zustand.an = false; s.setzePferd(60, 60, 0, false);
    return aus;
  });
  pruefe('Nach 20 bis 30 s geht das Pferd von selbst ans Wasser und taucht das Maul zwei- bis fünfmal ein (ein Fünftel bis ein Viertel des Kopfes)', pferd.erstes !== null && pferd.erstes >= 18 && pferd.erstes <= 40 && pferd.runden >= 2 && pferd.runden <= 5 && pferd.maxTief > 0.09 && pferd.maxTief < 0.2 && pferd.unter > 3,
    `zum Wasser nach ${f2(pferd.erstes)} s, ${pferd.runden}-mal eingetaucht, zusammen ${f2(pferd.unter)} s, bis ${f2(pferd.maxTief)} m tief${pferd.gras ? ', danach grast es' : ''}`);
  await z(seite, () => {
    const s = window.__spiel, v = s.pferd.verhalten, p = s.pferd.zustand, t = s.WELT.teiche[0];
    v.zustand.an = true; s.setzePferd(t.x + t.radius + 4.5, t.z, -Math.PI / 2, false); v.setzeMitte(p.pos.x, p.pos.z);
    s.setzeFigur(p.pos.x + 4, p.pos.z + 5, 0);
    for (let i = 0; i < 90 * 6 && !(v.zustand.art === 'trinken' && v.zustand.trinkPhase === 'tauchen' && v.zustand.trinkUhr < 1); i++) s.simuliere(1 / 6);
    const g = Math.atan2(p.pos.x - s.f.pos.x, p.pos.z - s.f.pos.z); s.kam.zustand.gier = g; s.kam.zustand.neigung = -0.2; s.f.gier = g;
  });
  await warte(600); await seite.screenshot({ path: `${AUFNAHMEN}/m5-02-pferd-trinkt.png` });
  await z(seite, () => { const s = window.__spiel; s.pferd.verhalten.zustand.an = false; s.setzePferd(60, 60, 0, false); });

  // ================================================================== Brunnen
  console.log('\n— Brunnen —');
  const brunnen = await z(seite, () => {
    const s = window.__spiel, T = window.T, b = s.dorf.brunnen, a = s.dorf.ziele.find((q) => q.art === 'brunnen'), ta = s.erweiterungen.tasche, aus = {};
    const versuch = (mitBecher) => {
      T.leere('becher'); if (mitBecher) T.gib('becher');
      s.f.ausdauer = 20; T.stelle(a.ax, a.az, a.gier); s.simuliere(0.3);
      const text = T.angebote().includes('Wasser schöpfen') ? 'Wasser schöpfen' : T.text(); T.waehle('Wasser schöpfen');
      const w0 = b.winkel, v = new s.figur.hand.position.constructor(), g = new s.figur.hand.position.constructor();
      let drehung = 0, griff = 9, rand = false, mund = 9, kipp = 0, eimerHoch = -9, kelle = false;
      const l = T.lauf(30, () => {
        const ph = s.interaktion.zustand.phase;
        drehung = Math.max(drehung, Math.abs(b.winkel - w0));
        if (ph === 'auf') { s.dorf.kurbelGriff(g); s.figur.hand.getWorldPosition(v); griff = Math.min(griff, v.distanceTo(g)); }
        if (ph === 'trinken') { rand = rand || b.frei; kipp = Math.max(kipp, ta.zustand.kippen); eimerHoch = Math.max(eimerHoch, b.eimer.position.y - s.f.pos.y); s.figur.hand.getWorldPosition(v); mund = Math.min(mund, Math.abs(v.y - (s.f.pos.y + s.figur.masse.augen))); kelle = kelle || b.kelleInHand; }
      });
      return { text, phasen: l.phasen.join('>'), sek: l.t, drehung, griff, rand, kipp, eimerHoch, mund, kelle, kelleZurueck: !b.kelleInHand, ausdauer: s.f.ausdauer, ruhe: Math.hypot(b.eimer.position.x - b.x, b.eimer.position.y - b.ruhe, b.eimer.position.z - b.z), frei: b.frei, hand: ta.zustand.hand };
    };
    aus.mit = versuch(true); aus.ohne = versuch(false);
    return aus;
  });
  // (Mega-Auftrag 6.1: Abschnitte ab, auf statt kurbeln, ziehen; zum Mund führen ist ein eigener Abschnitt; ohne Becher
  // schöpft die Figur mit der Kelle vom Haken am Pfosten, statt den Eimer zu heben; angepasst)
  pruefe('Brunnen: An der Kurbel dreht die Hand die Welle (Hand am Griff), der Eimer geht hinab und herauf', brunnen.mit.text === 'Wasser schöpfen' && brunnen.mit.phasen.includes('ab>auf>greifen') && brunnen.mit.drehung > 2 * Math.PI && brunnen.mit.griff < 0.16,
    `${brunnen.mit.phasen}; Welle ${f2(brunnen.mit.drehung)} rad gedreht, Hand ${f2(brunnen.mit.griff)} m vom Griff`);
  pruefe('Mit Becher: Eimer auf dem Rand, Becher eintauchen, zum Mund, neigen, trinken; der Eimer hängt danach wieder', brunnen.mit.phasen.includes('greifen>schoepfen>heben>trinken>zurueck') && brunnen.mit.rand && brunnen.mit.kipp > 1 && brunnen.mit.mund < 0.25 && brunnen.mit.ausdauer > 50 && brunnen.mit.ruhe < 0.001 && !brunnen.mit.frei && !brunnen.mit.hand,
    `Neigung ${f2(brunnen.mit.kipp)} rad, Ausdauer ${f2(brunnen.mit.ausdauer)}, ${f2(brunnen.mit.sek)} s`);
  pruefe('Ohne Becher: mit der Kelle vom Haken schöpfen und daraus trinken; sie hängt danach wieder am Haken', brunnen.ohne.phasen.includes('greifen>schoepfen>heben>trinken>zurueck') && brunnen.ohne.kelle && brunnen.ohne.kelleZurueck && brunnen.ohne.ausdauer > 50 && brunnen.ohne.ruhe < 0.001,
    `${brunnen.ohne.phasen}`);
  await z(seite, () => { const s = window.__spiel, T = window.T, a = s.dorf.ziele.find((q) => q.art === 'brunnen'); T.gib('becher'); T.stelle(a.ax, a.az, a.gier); T.waehle('Wasser schöpfen'); T.lauf(3.2); s.spiel.pausiert = true; s.kam.zustand.gier = a.gier + 1.9; s.kam.zustand.neigung = -0.12; });
  await warte(700); await seite.screenshot({ path: `${AUFNAHMEN}/m5-03-brunnen-kurbel.png` });
  await z(seite, () => { const s = window.__spiel; s.spiel.pausiert = false; window.T.lauf(8, () => s.interaktion.zustand.phase === 'trinken' && s.erweiterungen.tasche.zustand.kippen > 1.2 && (s.spiel.pausiert = true)); });
  await warte(700); await seite.screenshot({ path: `${AUFNAHMEN}/m5-04-brunnen-becher.png` });
  await z(seite, () => { const s = window.__spiel; s.spiel.pausiert = false; window.T.lauf(10); });

  // ================================================================== Wachhunde
  console.log('\n— Wachhunde —');
  const hunde = await z(seite, () => {
    const s = window.__spiel, T = window.T, E = s.erweiterungen.tiere, A = s.erweiterungen.auftraege, aus = {};
    const hunde = E.tiere.filter((t) => t.an && t.art === 'hund');
    aus.zahl = hunde.length; aus.haeuser = hunde.map((t) => t.gr.haus).join(', ');
    const h = hunde.find((t) => t.gr.haus === 'wohnhaus1') || hunde[0], tuer = h.gr.tuer, g = s.dorf.gebaeude.find((q) => q.id === h.gr.haus);
    E.verhalten.neu();
    for (const a of ['brot', 'fisch', 'bratfisch']) T.leere(a);
    A.zustand.ruf = -5;    // „verrufen“ (Etappe M7: Skala −10 … +10; bei „verhasst“ würden die Hunde gehetzt)
    // vor die Tür: Er bellt und stellt sich davor; die Tür wird nicht angeboten
    T.stelle(tuer.x + Math.sin(g.dreh) * 6, tuer.z + Math.cos(g.dreh) * 6, g.dreh + Math.PI);
    s.simuliere(4);
    aus.bellt = h.zustand; aus.vorTuer = Math.hypot(h.pos.x - tuer.x, h.pos.z - tuer.z);
    T.stelle(tuer.x + Math.sin(g.dreh) * 1.6, tuer.z + Math.cos(g.dreh) * 1.6, g.dreh + Math.PI); s.simuliere(1.5);
    aus.tuerAngebot = T.angebote().includes('Tür öffnen');
    // Die Figur läuft gegen den Hund auf die Tür zu: Er stellt sich in den Weg, sie kommt nicht an die Tür
    T.stelle(tuer.x + Math.sin(g.dreh) * 4, tuer.z + Math.cos(g.dreh) * 4, g.dreh + Math.PI); s.simuliere(1.5);
    let naechst = 9;
    s.simuliere(3, { y: 1 }, () => { naechst = Math.min(naechst, Math.hypot(s.f.pos.x - tuer.x, s.f.pos.z - tuer.z)); });
    const fx = s.f.pos.x - tuer.x, fz = s.f.pos.z - tuer.z, fl = Math.max(0.01, Math.hypot(fx, fz));
    aus.weicht = naechst; aus.dazwischen = ((h.pos.x - tuer.x) * fx + (h.pos.z - tuer.z) * fz) / fl;
    // Beruhigen: Hand hinhalten, dann streicheln
    T.stelle(h.pos.x + Math.sin(g.dreh) * 1.6, h.pos.z + Math.cos(g.dreh) * 1.6, g.dreh + Math.PI); s.simuliere(0.3);
    aus.hand = T.waehle('Hand hinhalten'); T.lauf(6); s.simuliere(0.5); aus.still = h.zustand;
    T.stelle(h.pos.x + Math.sin(g.dreh) * 1.4, h.pos.z + Math.cos(g.dreh) * 1.4, g.dreh + Math.PI); s.simuliere(0.3);
    aus.streicheln = T.waehle('Hund streicheln'); T.lauf(6); aus.bekannt = h.daten.bekannt > 100;
    // Ruf „verrufen“: Er bleibt still vor der Tür, sie bleibt zu
    T.stelle(tuer.x, tuer.z, g.dreh + Math.PI); s.simuliere(3);
    aus.fremd = { zustand: h.zustand, tuer: T.angebote().includes('Tür öffnen'), vorTuer: Math.hypot(h.pos.x - tuer.x, h.pos.z - tuer.z) };
    // Ruf „fremd“ (wie zu Beginn): Er geht beiseite und legt sich hin; die Tür lässt sich öffnen
    A.zustand.ruf = 0; s.simuliere(5); T.stelle(tuer.x, tuer.z, g.dreh + Math.PI); s.simuliere(0.5);
    aus.bekanntRuf = { zustand: h.zustand, tuer: T.angebote().includes('Tür öffnen'), heim: Math.hypot(h.pos.x - h.gr.heim[0], h.pos.z - h.gr.heim[1]) };
    A.zustand.ruf = 0;
    return aus;
  });
  pruefe('Drei Wachhunde an den drei Häusern, die man betreten kann', hunde.zahl === 3 && hunde.haeuser.split(', ').length === 3, hunde.haeuser);
  pruefe('Nähert sich die Figur einem Haus, bellt der Hund und stellt sich vor die Tür; die Tür lässt sich nicht öffnen; er stellt sich in den Weg (beißt nicht)', hunde.bellt === 'bellt' && hunde.vorTuer < 2.2 && !hunde.tuerAngebot && hunde.weicht > 0.3 && hunde.dazwischen > 0.2,
    `${hunde.vorTuer.toFixed(1)} m vor der Tür; die Figur kommt bis ${f2(hunde.weicht)} m an den Türpunkt`);
  pruefe('Beruhigen: „Hand hinhalten“ (er schnuppert und wird still), dann „Hund streicheln“', hunde.hand && hunde.still === 'wacht' && hunde.streicheln && hunde.bekannt, `danach ${hunde.still}`);
  pruefe('Je nach Ruf: „verrufen“ – er bleibt still vor der Tür; sonst („fremd“ wie zu Beginn) legt er sich beiseite, die Tür lässt sich öffnen', hunde.fremd.zustand === 'wacht' && !hunde.fremd.tuer && hunde.fremd.vorTuer < 2.2 && hunde.bekanntRuf.tuer && hunde.bekanntRuf.heim < 1.5,
    `verrufen: ${hunde.fremd.zustand}, Tür ${hunde.fremd.tuer}; fremd: ${hunde.bekanntRuf.zustand}, Tür ${hunde.bekanntRuf.tuer}`);
  await z(seite, () => {
    const s = window.__spiel, E = s.erweiterungen.tiere, h = E.tiere.find((t) => t.an && t.gr.haus === 'steinhaus'), tuer = h.gr.tuer, g = s.dorf.gebaeude.find((q) => q.id === 'steinhaus');
    E.verhalten.neu(); s.erweiterungen.auftraege.zustand.ruf = 0;
    const x = tuer.x + Math.sin(g.dreh) * 5 + Math.cos(g.dreh) * 1.5, zz = tuer.z + Math.cos(g.dreh) * 5 - Math.sin(g.dreh) * 1.5, gi = Math.atan2(tuer.x - x, tuer.z - zz);
    s.setzeFigur(x, zz, gi); s.kam.zustand.gier = gi + 0.3; s.kam.zustand.neigung = -0.1; s.simuliere(3.5);
  });
  await warte(700); await seite.screenshot({ path: `${AUFNAHMEN}/m5-05-wachhund.png` });

  const unerwartet = fehler.filter((t) => !/favicon/.test(t));
  pruefe('Keine Konsolenfehler', unerwartet.length === 0, unerwartet.slice(0, 3).join(' | '));
  await browser.close();
} catch (f) {
  abbruch = f;
  console.log(`\nABBRUCH: ${f.message}`);
} finally {
  server.kill();
}

const gescheitert = ergebnisse.filter((e) => !e.ok);
console.log(`\n${ergebnisse.length - gescheitert.length} von ${ergebnisse.length} Prüfungen bestanden.`);
if (gescheitert.length) console.log('Nicht bestanden:\n' + gescheitert.map((e) => ` - ${e.name}`).join('\n'));
process.exit(gescheitert.length || abbruch ? 1 : 0);
