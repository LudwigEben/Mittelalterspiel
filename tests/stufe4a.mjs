// Browsertest der Stufe 4a „Dorf und Interaktion“: Dorf und Gebäude, Wände und Türen, Aufheben und Ablegen,
// Sitzen, Truhe, Fensterladen, Bett, Feuer, Treppe, Leiter, Brunnen, Dorfbewohner, Spielstand (Format 5, alte Codes).
// Aufruf: npm run build && npm test
import { starteServer, oeffne, warte, AUFNAHMEN } from './hilfe.mjs';
import fs from 'node:fs';

fs.mkdirSync(AUFNAHMEN, { recursive: true });
const ergebnisse = [];
function pruefe(name, ok, info = '') {
  ergebnisse.push({ name, ok: !!ok });
  console.log(`${ok ? '  ok   ' : 'FEHLER '} ${name}${info ? `  (${info})` : ''}`);
}
const z = (seite, fn, arg) => seite.evaluate(fn, arg);
const f2 = (v) => Number(v).toFixed(2);
// Fortsetzungscode aus der Vorversion 0.3.1 (Format 4): Figur bei (−26, 88) mit Gambeson und Waffenrock
const VORVERSION4 = 'MAS4.eyJ2Ijo0LCJzcGllbCI6IjAuMy4xIiwiemVpdHB1bmt0IjoxNzk3MzcxNjA5MzY0LCJ3ZWx0IjoidWVidW5nc2dlbGFlbmRlIiwic3BpZWxlciI6eyJ4IjotMjYsInoiOjg4LCJnaWVyIjowLjQsImF1c2RhdWVyIjoxMDAsImF1c2RhdWVyTWF4IjoxMDAsImZhY2tlbCI6ZmFsc2V9LCJmaWd1ciI6eyJncm9lc3NlIjoxLjc4LCJzdGF0dXIiOjAuNCwiaGF1dCI6Im1pdHRlbCIsImdlc2ljaHQiOiJvdmFsIiwiaGFhcmZhcmJlIjoiYnJhdW4iLCJoYWFybGFlbmdlIjoia3VyeiIsImhhYXJzdGlsIjoiZ2xhdHQiLCJiYXJ0Ijoib2huZSJ9LCJpbnZlbnRhciI6eyJrbGVpZHVuZyI6eyJrb3R0ZSI6IndhaWRibGF1IiwiYmVpbmxpbmdlIjoiYnJhdW4iLCJzY2h1aGUiOiJsZWRlciIsImd1ZXJ0ZWwiOiJsZWRlciIsInVlYmVycm9jayI6bnVsbCwid2FmZmVucm9jayI6IndlaXNzIiwia2FwdXplIjpudWxsLCJtYW50ZWwiOm51bGx9LCJhdXNydWVzdHVuZyI6WyJ1ZWJ1bmdzc2Nod2VydCIsImdhbWJlc29uIl19LCJwZmVyZCI6eyJ2b3JoYW5kZW4iOnRydWUsIngiOjIsInoiOjkuNSwiZ2llciI6MS43NSwiYXVmZ2VzZXNzZW4iOmZhbHNlLCJhdXNkYXVlciI6MTAwLCJhdXNkYXVlck1heCI6MTAwLCJmZWxsIjoiYnJhdW5lciIsIm1hZWhuZSI6InNjaHdhcnoifSwia2FtZXJhIjp7Im1vZHVzIjoic2NodWx0ZXIiLCJnaWVyIjoxLjksIm5laWd1bmciOi0wLjF9LCJ6ZWl0Ijp7InN0dW5kZW4iOjguMDAxNTI3Nzc3Nzc3NzY5fSwid2V0dGVyIjp7ImFydCI6InNvbm5lIiwicmVzdCI6Mi41MTk5NDk3MTQ5ODEyMzU1LCJiZXdvZWxrdW5nIjowLjEyLCJyZWdlbiI6MCwibmViZWwiOjAsIndpbmQiOjAuMiwiZ2V3aXR0ZXIiOjAsImJvZGVuTmFzcyI6MCwibWF0c2NoIjowLCJzY2huZWVkZWNrZSI6MCwiZWlzIjowLCJ3aW5kUmljaHR1bmciOjAuODAwMDAzMTUzNjk3NTkxN30sInVtd2VsdCI6eyJuYXNzIjowLCJrYWVsdGUiOjB9LCJzcHVyZW4iOltdLCJzcGllbHplaXQiOjAuMzY2NjY2NjY2NjY2NjY2NjR9.146ia0p';

// Hilfen im Browser: gehen, Ziele suchen, Abläufe abwarten
const HILFEN = () => {
  const s = window.__spiel;
  const T = window.T = {
    haus: (id) => s.dorf.gebaeude.find((g) => g.id === id),
    w: (id, x, zz) => s.dorf.welt(T.haus(id), x, zz),
    lokal: (id) => s.dorf.lokal(T.haus(id), s.f.pos.x, s.f.pos.z),
    // in gerader Linie zu einem Punkt gehen (höchstens sek Sekunden); Rückgabe: Restabstand
    geh(x, zz, sek = 6, nah = 0.2) {
      let d = Math.hypot(x - s.f.pos.x, zz - s.f.pos.z);
      for (let t = 0; t < sek && d > nah; t += 0.1) {
        s.kam.zustand.gier = Math.atan2(x - s.f.pos.x, zz - s.f.pos.z);
        s.simuliere(0.1, { x: 0, y: 1, tempoMax: 2.6 });
        d = Math.hypot(x - s.f.pos.x, zz - s.f.pos.z);
      }
      s.simuliere(0.3);
      return d;
    },
    gehIn: (id, x, zz, sek, nah) => { const p = T.w(id, x, zz); return T.geh(p.x, p.z, sek, nah); },
    stell(id, x, zz, gier = 0, stock = 0) { const g = T.haus(id), p = T.w(id, x, zz); s.setzeFigur(p.x, p.z, gier + g.dreh, g.y0 + (stock ? g.ober.hoehe : 0)); s.kam.zustand.gier = gier + g.dreh; s.simuliere(0.2); },
    blick(gier) { s.f.gier = gier; s.kam.zustand.gier = gier; s.simuliere(0.05); },
    text: () => s.interaktion.zustand.text,
    kandidat: () => (s.interaktion.zustand.kandidat ? s.interaktion.zustand.kandidat.id : null),
    // Ablauf starten und abwarten, bis er endet oder hält; Rückgabe: Dauer und durchlaufene Phasen
    lauf(max = 8, bisPhase = null) {
      const phasen = [];
      s.aktion('aktion');
      let t = 0;
      for (; t < max && s.interaktion.aktiv; t += 1 / 60) {
        const p = s.interaktion.zustand.phase;
        if (phasen[phasen.length - 1] !== p) phasen.push(p);
        if (bisPhase && p === bisPhase) break;
        s.simuliere(1 / 60);
      }
      return { t, phasen, aktiv: s.interaktion.aktiv };
    },
    // warten, bis das genannte Ziel am nächsten liegt (ein Dorfbewohner kann davorstehen)
    warteAuf(id, max = 30) { for (let t = 0; t < max && T.kandidat() !== id; t += 0.5) s.simuliere(0.5); return T.kandidat() === id; },
    frei: () => !s.physik.blockiert(s.f.pos.x, s.f.pos.z, s.f.pos.y, 0.1),
    obj: (id) => { const o = s.dorf.objekte.get(id); return { wert: o.wert, soll: o.soll, aus: o.sperre ? o.sperre.aus : null }; },
  };
  s.einstellungen.hinweise = false; s.ui.verbergeHinweis(); s.pferd.verhalten.zustand.an = false; s.wetter.halteFest('sonne'); s.qualitaet.setzeModus('mittel');
  s.setzePferd(60, 60, 0, false);
};

const server = await starteServer();
let abbruch = null;
try {
  let { browser, kontext, seite, fehler } = await oeffne({ breite: 1024, hoehe: 700, umwelt: true });
  await seite.click('#s-neu'); await seite.click('#b-start');
  await z(seite, HILFEN);

  // ----- Dorf -----
  console.log('\n— Dorf und Gebäude —');
  const dorf = await z(seite, () => {
    const s = window.__spiel, d = s.dorf, M = d.daten.mitte, aus = { steil: 0, wasser: 0 }, v = { x: 0, z: 0 };
    for (const g of d.gebaeude) for (const [x, zz] of [[-1, -1], [1, -1], [-1, 1], [1, 1], [0, 0]]) {
      const p = d.welt(g, x * g.b / 2, zz * g.t / 2);
      s.gelaende.gefaelle(p.x, p.z, v); aus.steil = Math.max(aus.steil, Math.hypot(v.x, v.z)); aus.wasser = Math.max(aus.wasser, s.gelaende.wassertiefe(p.x, p.z));
    }
    aus.zahl = d.gebaeude.length; aus.arten = [...new Set(d.gebaeude.map((g) => g.art))]; aus.begehbar = d.gebaeude.filter((g) => g.begehbar).map((g) => g.id);
    aus.status = d.daten.status; aus.abstand = Math.hypot(M.x - s.f.pos.x, M.z - s.f.pos.z);
    aus.stein = d.gebaeude.some((g) => g.wand === 'stein' && g.ober && g.treppe); aus.leiter = d.gebaeude.some((g) => g.wand === 'holz' && g.leiter);
    aus.aussen = d.daten.aussen.map((o) => o.art); aus.feuer = d.feuer.length; aus.weg = s.gelaende.untergrund(-10, 50);
    s.aktion('zumDorf'); s.simuliere(0.3);
    aus.dort = Math.hypot(s.f.pos.x - d.ankunft.x, s.f.pos.z - d.ankunft.z) < 0.5 && !s.dorf.innen(s.f.pos.x, s.f.pos.z);
    return aus;
  });
  pruefe('Das Dorf hat 8 bis 12 Gebäude auf flachem, trockenem Grund und ist als erfunden vermerkt', dorf.zahl >= 8 && dorf.zahl <= 12 && dorf.steil < 0.06 && dorf.wasser === 0 && dorf.status === 'erfunden', `${dorf.zahl} Gebäude, größtes Gefälle ${f2(dorf.steil)}, Abstand vom Start ${dorf.abstand.toFixed(0)} m`);
  // (Etappe M6: Die Kapelle ist zur Kirche ausgebaut, alle Gebäude sind begehbar)
  pruefe('Wohnhäuser, Steinhaus mit Treppe, Holzhaus mit Leiter, Kirche, Schmiede, Scheune; alle Gebäude sind begehbar', ['haus', 'kirche', 'schmiede', 'scheune'].every((a) => dorf.arten.includes(a)) && dorf.stein && dorf.leiter && dorf.begehbar.length === dorf.zahl, dorf.begehbar.join(', '));
  pruefe('Außen: Brunnen, Feuerstellen, Holzstöße, Bänke, Zäune, Weg', ['brunnen', 'feuer', 'holzstoss', 'bank', 'zaun'].every((a) => dorf.aussen.includes(a)) && dorf.feuer >= 5 && dorf.weg === 'weg', `${dorf.feuer} Feuer`);
  pruefe('Testhilfe „Zum Dorf“ setzt die Figur an den Dorfrand', dorf.dort);
  await warte(600); await seite.screenshot({ path: `${AUFNAHMEN}/80-dorf.png` });

  // ----- Wände und Türen -----
  console.log('\n— Wände und Türen —');
  const wand = await z(seite, () => {
    const s = window.__spiel, T = window.T, aus = {};
    // geschlossenes Haus: drei Sekunden gegen die Wand laufen
    let g = T.haus('wohnhaus2'), p = T.w('wohnhaus2', 0, g.t / 2 + 2); s.setzeFigur(p.x, p.z, 0); T.gehIn('wohnhaus2', 0, 0, 3);
    let l = T.lokal('wohnhaus2'); aus.zu = l.z;
    // begehbares Haus: gegen die Seitenwand und gegen die geschlossene Tür
    g = T.haus('wohnhaus1'); p = T.w('wohnhaus1', -g.b / 2 - 2, 0); s.setzeFigur(p.x, p.z, 0); T.gehIn('wohnhaus1', 0, 0, 3);
    aus.seite = !!s.dorf.innen(s.f.pos.x, s.f.pos.z); aus.seiteX = T.lokal('wohnhaus1').x;
    p = T.w('wohnhaus1', g.tuer.x, g.t / 2 + 1.5); s.setzeFigur(p.x, p.z, 0); T.gehIn('wohnhaus1', g.tuer.x, 0, 3);
    aus.tuerZu = !!s.dorf.innen(s.f.pos.x, s.f.pos.z); aus.text1 = T.text();
    // Tür öffnen und hindurchgehen
    const lauf = T.lauf(); aus.phasen = lauf.phasen.join('>'); aus.dauer = lauf.t;
    aus.offen = T.obj('wohnhaus1-tuer'); aus.frei = T.frei(); aus.tonTuer = s.dorfton.zaehler.tuer;
    T.gehIn('wohnhaus1', g.tuer.x, 1.2, 4); aus.drin = s.dorf.innen(s.f.pos.x, s.f.pos.z) ? s.dorf.innen(s.f.pos.x, s.f.pos.z).id : null;
    // von innen schließen: Die Tür sperrt wieder
    T.gehIn('wohnhaus1', g.tuer.x, 1.4, 2); T.blick(g.dreh);
    aus.text2 = T.text(); T.lauf(); aus.zu2 = T.obj('wohnhaus1-tuer');
    T.gehIn('wohnhaus1', g.tuer.x, g.t / 2 + 2, 3); aus.gefangen = !!s.dorf.innen(s.f.pos.x, s.f.pos.z);
    // von innen öffnen: Die Tür schwingt nach außen, von der Figur weg
    T.gehIn('wohnhaus1', g.tuer.x, 1.4, 2); T.blick(g.dreh); T.lauf(); aus.offen2 = T.obj('wohnhaus1-tuer');
    return aus;
  });
  pruefe('Wandkollision: Die Figur läuft weder durch die Wand eines geschlossenen noch eines begehbaren Hauses', wand.zu > 2.5 + 0.2 && !wand.seite && wand.seiteX < -3.2, `Abstand zur Hausmitte ${f2(wand.zu)} m bzw. ${f2(-wand.seiteX)} m`);
  pruefe('Die geschlossene Tür sperrt; an ihr erscheint „Tür öffnen“', !wand.tuerZu && wand.text1 === 'Tür öffnen', wand.text1);
  pruefe('Tür öffnen: Ablauf mit Anker, Ausrichten und Griff; die Tür steht offen, die Figur steht frei, es knarrt', wand.phasen.startsWith('hin>drehen>runter') && wand.offen.wert === 1 && wand.offen.aus && wand.frei && wand.tonTuer >= 1 && wand.dauer < 3, `${wand.phasen}, ${f2(wand.dauer)} s`);
  pruefe('Durchgang durch die offene Tür ohne Ladebildschirm: Die Figur steht im Haus', wand.drin === 'wohnhaus1');
  pruefe('Von innen schließen und wieder öffnen: Die geschlossene Tür hält die Figur im Haus, geöffnet schwingt sie von der Figur weg', wand.text2 === 'Tür schließen' && wand.zu2.wert === 0 && !wand.zu2.aus && wand.gefangen && wand.offen2.wert === -1, `${wand.text2}, Öffnung ${wand.offen2.wert}`);

  // ----- Aufheben, Ablegen, Inventar -----
  console.log('\n— Aufheben, Ablegen, Sitzen, Truhe, Laden —');
  const heben = await z(seite, () => {
    const s = window.__spiel, T = window.T, aus = {};
    T.stell('wohnhaus1', -1.9, -0.2, Math.PI);
    T.gehIn('wohnhaus1', -2.3, -0.95, 2, 0.15); T.blick(T.haus('wohnhaus1').dreh + Math.PI);
    aus.text = T.text(); aus.vorher = s.dorf.sachen.find((q) => q.id === 's-brot1').da;
    let tief = 0, hand = 9;
    s.aktion('aktion');
    const phasen = [];
    for (let t = 0; t < 4 && s.interaktion.aktiv; t += 1 / 60) {
      const p = s.interaktion.zustand.phase; if (phasen[phasen.length - 1] !== p) phasen.push(p);
      s.simuliere(1 / 60);
      tief = Math.max(tief, s.figur.rumpf.rotation.x);
      const h = new (s.figur.hand.position.constructor)(); s.figur.hand.getWorldPosition(h);
      const q = s.dorf.sachen.find((x) => x.id === 's-brot1'); hand = Math.min(hand, Math.hypot(h.x - q.x, h.y - q.y, h.z - q.z));
    }
    aus.phasen = phasen.join('>'); aus.neigung = tief; aus.hand = hand;
    aus.inv = { ...s.inventar.zustand.sachen }; aus.weg = !s.dorf.sachen.find((q) => q.id === 's-brot1').da; aus.kg = s.inventar.werte().kgSachen; aus.last = s.bewegung.last().kg;
    aus.frei = T.frei() && !s.interaktion.aktiv;
    return aus;
  });
  pruefe('Am Tisch erscheint „Brot aufheben“; die Figur beugt sich vor, greift zu und richtet sich auf', heben.text === 'Brot aufheben' && heben.phasen === 'hin>drehen>runter>hoch' && heben.neigung > 0.2 && heben.hand < 0.25, `${heben.phasen}, Rumpfneigung ${f2(heben.neigung)} rad, Hand bis ${f2(heben.hand)} m am Brot`);
  pruefe('Das Brot liegt im Inventar und nicht mehr auf dem Tisch; sein Gewicht hat keine Wirkung', heben.inv.brot === 1 && heben.weg && Math.abs(heben.kg - 0.75) < 0.001 && heben.frei, `mitgeführt ${heben.kg} kg, Traglast für das Schwimmen ${f2(heben.last)} kg`);
  await z(seite, () => window.T.stell('wohnhaus1', 2.1, 1.3, 0));
  await seite.keyboard.press('KeyM'); await seite.click('button[data-s="inventar"]');
  const menue = await z(seite, () => ({ text: document.querySelector('#i-sachen').textContent, knopf: !!document.querySelector('button[data-a="ablegen"][data-w="brot"]') }));
  await seite.click('button[data-a="ablegen"][data-w="brot"]');
  const abgelegt = await z(seite, () => { const s = window.__spiel; const a = s.dorf.sachen.find((q) => !q.fest); return { inv: { ...s.inventar.zustand.sachen }, da: !!a, abstand: a ? Math.hypot(a.x - s.f.pos.x, a.z - s.f.pos.z) : 9, text: document.querySelector('#i-sachen').textContent }; });
  await seite.keyboard.press('KeyM');
  pruefe('Das Inventarmenü zeigt das Brot mit Gewicht; „Ablegen“ legt es vor die Figur', menue.text.includes('Brot') && menue.text.includes('0,5 kg') && menue.knopf && !abgelegt.inv.brot && abgelegt.da && abgelegt.abstand < 0.8 && !abgelegt.text.includes('Brot') && abgelegt.text.includes('Becher'), `Abstand ${f2(abgelegt.abstand)} m`);

  // ----- Sitzen am Tisch -----
  const sitz = await z(seite, () => {
    const s = window.__spiel, T = window.T, aus = {}, g = T.haus('wohnhaus1');
    T.stell('wohnhaus1', -0.9, -0.3, Math.PI);
    aus.text = T.text(); aus.kandidat = T.kandidat();
    const y0 = s.figur.wurzel.position.y;
    const lauf = T.lauf(5, 'halten'); s.simuliere(0.5);
    aus.phasen = lauf.phasen.join('>'); aus.knopf = T.text();
    aus.tief = y0 - s.figur.wurzel.position.y; aus.kameraTief = s.f.pos.y - s.f.sichtY;
    const h = new (s.figur.hand.position.constructor)(); s.figur.hand.getWorldPosition(h); aus.handHoch = h.y - g.y0;
    // Aufstehen über das Bedienelement
    const auf = T.lauf(4); aus.auf = auf.phasen.join('>'); aus.frei = T.frei() && !s.interaktion.aktiv; aus.steht = Math.abs(s.figur.wurzel.position.y - y0) < 0.05;
    // erneut setzen, Aufstehen über den Stick
    T.stell('wohnhaus1', -0.9, -0.3, Math.PI); aus.text2 = T.text(); T.lauf(5, 'halten'); s.simuliere(0.6); aus.sitzt2 = s.interaktion.zustand.phase === 'halten'; s.simuliere(1.2, { x: 0, y: -1 }); aus.stick = aus.sitzt2 && !s.interaktion.aktiv;
    return aus;
  });
  pruefe('Hinsetzen am Tisch: Ablauf bis zum Sitzen, Becken auf Sitzhöhe, Hände auf dem Tisch, Kamera tiefer', sitz.text === 'Hinsetzen' && sitz.phasen === 'hin>drehen>runter>halten' && sitz.tief > 0.3 && sitz.handHoch > 0.7 && sitz.handHoch < 0.95 && sitz.kameraTief > 0.3, `${sitz.phasen}, Becken ${f2(sitz.tief)} m tiefer, Hand ${f2(sitz.handHoch)} m über dem Boden`);
  pruefe('Aufstehen jederzeit: über das Bedienelement „Aufstehen“ und über den Stick; danach steht die Figur frei', sitz.knopf === 'Aufstehen' && sitz.auf.endsWith('hoch') && sitz.frei && sitz.steht && sitz.text2 === 'Hinsetzen' && sitz.stick, sitz.auf);

  // ----- Truhe -----
  const truhe = await z(seite, () => {
    const s = window.__spiel, T = window.T, aus = {};
    T.stell('wohnhaus1', -1.55, 1.75, -Math.PI / 2);
    aus.text = T.text(); const apfel = s.dorf.sachen.find((q) => q.id === 's-apfel1'); aus.verborgen = !apfel.netz.visible && !apfel.ziel.aktiv;
    T.lauf(); aus.offen = T.obj('wohnhaus1-truhe-6').wert; aus.sichtbar = apfel.netz.visible; aus.text2 = T.text();
    T.lauf(); aus.inv = { ...s.inventar.zustand.sachen }; aus.text3 = T.text();
    T.lauf(); aus.zu = T.obj('wohnhaus1-truhe-6').wert; aus.ton = s.dorfton.zaehler.truhe;
    return aus;
  });
  pruefe('Truhe öffnen: Der Inhalt wird sichtbar und lässt sich herausnehmen; danach lässt sie sich schließen', truhe.text === 'Truhe öffnen' && truhe.verborgen && truhe.offen === 1 && truhe.sichtbar && truhe.text2 === 'Apfel aufheben' && truhe.inv.apfel === 1 && truhe.text3 === 'Truhe schließen' && truhe.zu === 0 && truhe.ton >= 2, `${truhe.text} > ${truhe.text2} > ${truhe.text3}`);

  // ----- Fensterladen -----
  const laden = await z(seite, () => {
    const s = window.__spiel, T = window.T, aus = {}, g = T.haus('wohnhaus1');
    T.stell('wohnhaus1', 0.9, -1.4, Math.PI);
    aus.text = T.text(); aus.modus0 = s.kam.zustand.modus;
    T.lauf(4, 'hinaus'); s.simuliere(0.3);
    aus.offen = T.obj('wohnhaus1-laden-0').wert; aus.modus1 = s.kam.zustand.modus; aus.knopf = T.text();
    aus.blick = Math.cos(s.kam.zustand.gier - (g.dreh + Math.PI));
    return aus;
  });
  await warte(500); await seite.screenshot({ path: `${AUFNAHMEN}/81-fenster.png` });
  const laden2 = await z(seite, () => {
    const s = window.__spiel, T = window.T, aus = {};
    // zurücktreten (Stick): Der Laden bleibt offen, die Kamera kehrt zurück
    s.simuliere(0.8, { x: 0, y: -1 }); aus.zurueck = !s.interaktion.aktiv && s.kam.zustand.modus; aus.offen = T.obj('wohnhaus1-laden-0').wert;
    T.stell('wohnhaus1', 0.9, -1.4, Math.PI); aus.text = T.text();
    T.lauf(4, 'hinaus'); s.simuliere(0.3); T.lauf(4);
    aus.zu = T.obj('wohnhaus1-laden-0').wert; aus.modus = s.kam.zustand.modus; aus.frei = T.frei() && !s.interaktion.aktiv;
    return aus;
  });
  pruefe('Laden öffnen: Die Figur steht an der Öffnung, die Kamera blickt hinaus', laden.text === 'Laden öffnen' && laden.offen === 1 && laden.modus0 === 'schulter' && laden.modus1 === 'ego' && laden.blick > 0.99 && laden.knopf === 'Laden schließen', `Kamera ${laden.modus1}`);
  pruefe('Zurücktreten lässt den Laden offen („Hinaussehen“ bleibt möglich); „Laden schließen“ schließt ihn; die Kamera kehrt zurück', laden2.zurueck === 'schulter' && laden2.offen === 1 && laden2.text === 'Hinaussehen' && laden2.zu === 0 && laden2.modus === 'schulter' && laden2.frei, `${laden2.text}`);

  // ----- Feuer: Fackel entzünden, Wärme, Trocknen; im Haus kein Regen -----
  console.log('\n— Feuer, Innenraum, Bett —');
  const feuer = await z(seite, () => {
    const s = window.__spiel, T = window.T, aus = {}, w = s.wirkung.zustand;
    T.stell('wohnhaus1', 1.35, 0.25, -Math.PI / 2);
    aus.text = T.text(); aus.vorher = s.fackel.zustand.an;
    const lauf = T.lauf(); aus.phasen = lauf.phasen.join('>'); aus.an = s.fackel.zustand.an; aus.textDanach = T.text();
    s.aktion('fackel'); aus.aus = !s.fackel.zustand.an;
    // am Feuer trocknet und wärmt es deutlich schneller als in der Ecke des Raums
    w.nass = 1; w.kaelte = 0.8; s.simuliere(15); aus.nassFeuer = w.nass; aus.kaltFeuer = w.kaelte; aus.waerme = s.dorf.feuerBei(s.f.pos.x, s.f.pos.y, s.f.pos.z).waerme;
    T.stell('wohnhaus1', 2.3, 1.7, 0); w.nass = 1; w.kaelte = 0.8; s.simuliere(15); aus.nassFern = w.nass; aus.kaltFern = w.kaelte;
    // Regen: im Haus bleibt die Figur trocken, draußen wird sie nass
    w.nass = 0; s.wetter.halteFest('regen'); s.simuliere(80); aus.regen = s.wetter.zustand.regenfall; aus.nassInnen = w.nass;
    s.aktion('zumDorf'); s.simuliere(25); aus.nassAussen = w.nass;
    s.wetter.halteFest('sonne'); s.simuliere(60); w.nass = 0; w.kaelte = 0;
    aus.knistern = s.dorfton.zaehler.knistern;
    return aus;
  });
  pruefe('Am Feuer erscheint „Fackel entzünden“; nach kurzer Bewegung brennt die Fackel (sie bleibt ein Umschalter)', feuer.text === 'Fackel entzünden' && !feuer.vorher && feuer.an && feuer.textDanach !== 'Fackel entzünden' && feuer.aus, feuer.phasen);
  pruefe('Das Feuer wärmt und trocknet (stärker als ohne Feuer)', feuer.waerme > 0.8 && feuer.nassFeuer < feuer.nassFern - 0.25 && feuer.kaltFeuer < feuer.kaltFern - 0.3, `nach 15 s: Nässe ${f2(feuer.nassFeuer)} statt ${f2(feuer.nassFern)}, Kälte ${f2(feuer.kaltFeuer)} statt ${f2(feuer.kaltFern)}`);
  pruefe('Im Haus wird die Figur bei Regen nicht nass, draußen schon', feuer.regen > 0.3 && feuer.nassInnen < 0.01 && feuer.nassAussen > 0.1, `Regen ${f2(feuer.regen)}: innen ${f2(feuer.nassInnen)}, außen nach 25 s ${f2(feuer.nassAussen)}`);
  await z(seite, () => { const s = window.__spiel; window.T.stell('wohnhaus1', 0.3, 2.0, Math.PI); });
  await warte(700);
  const ton = await z(seite, () => window.__spiel.dorfton.zaehler.knistern);
  pruefe('Das Feuer knistert in der Nähe', ton > feuer.knistern, `${ton - feuer.knistern} Knackser in 0,7 s`);

  // ----- Bett -----
  const bett = await z(seite, () => {
    const s = window.__spiel, T = window.T, aus = {}, w = s.wirkung.zustand;
    T.stell('wohnhaus1', 1.25, -1.0, Math.PI / 2);
    aus.text = T.text(); s.aktion('fackel'); aus.fackelVor = s.fackel.zustand.an; w.kaelte = 0.8;
    aus.uhrVor = s.tageslauf.zustand.stunden;
    s.aktion('aktion');
    const phasen = []; let liegt = 1, raffer = false, t = 0;
    for (; t < 200 && s.interaktion.aktiv; t += 0.05) {
      const p = s.interaktion.zustand.phase; if (phasen[phasen.length - 1] !== p) phasen.push(p);
      s.simuliere(0.05);
      if (p === 'schlaeft') { const e = s.figur.wurzel.matrixWorld.elements; s.figur.wurzel.updateMatrixWorld(true); liegt = Math.min(liegt, Math.abs(s.figur.wurzel.matrixWorld.elements[5])); raffer = raffer || s.tageslauf.imZeitraffer; }
    }
    aus.phasen = phasen.join('>'); aus.liegt = liegt; aus.raffer = raffer; aus.sek = t;
    aus.uhr = s.tageslauf.zustand.stunden % 24; aus.vergangen = s.tageslauf.zustand.stunden - aus.uhrVor;
    aus.fackel = s.fackel.zustand.an; aus.kaelte = w.kaelte; aus.frei = T.frei() && !s.interaktion.aktiv; aus.steht = s.figur.wurzel.matrixWorld.elements[5] > 0.99;
    return aus;
  });
  pruefe('Bett: „Schlafen bis zum Morgen“ – hinsetzen, hinlegen, Zeitraffer bis 6 Uhr, aufstehen', bett.text === 'Schlafen bis zum Morgen' && bett.phasen === 'hin>drehen>runter>hinlegen>schlaeft>aufwachen>hoch' && bett.liegt < 0.2 && bett.raffer && Math.abs(bett.uhr - 6) < 0.3 && bett.vergangen > 20 && bett.frei && bett.steht, `${bett.phasen}; ${bett.vergangen.toFixed(1)} Spielstunden, danach ${bett.uhr.toFixed(2)} Uhr`);
  pruefe('Beim Schlafen erlischt die Fackel, die Kälte nimmt ab', bett.fackelVor && !bett.fackel && bett.kaelte < 0.4, `Kälte ${f2(bett.kaelte)}`);

  // ----- Steinhaus: Treppe, Obergeschoss, Decke, Kamera -----
  console.log('\n— Treppe, Obergeschoss, Leiter, Brunnen —');
  const treppe = await z(seite, () => {
    const s = window.__spiel, T = window.T, aus = {}, g = T.haus('steinhaus');
    T.stell('steinhaus', -2.0, 4.3, Math.PI); T.lauf();
    T.gehIn('steinhaus', -2.0, 1.6, 4); aus.drin = !!s.dorf.innen(s.f.pos.x, s.f.pos.z);
    // Sprung unter der Geschossdecke: Der Kopf stößt an, die Figur bleibt im Erdgeschoss
    T.gehIn('steinhaus', -0.8, -0.9, 3); let hoch = 0; s.simuliere(1.4, { springen: true }, (f) => { hoch = Math.max(hoch, f.pos.y - g.y0); });
    aus.sprung = hoch; aus.kopf = hoch + s.CONFIG.figur.groesse; aus.unten = s.f.pos.y - g.y0;
    T.gehIn('steinhaus', 2.9, -1.5, 4); T.gehIn('steinhaus', 2.95, -2.5, 2, 0.15);
    const hoehen = []; let yAlt = s.f.pos.y, sprungMax = 0;
    const ziel = T.w('steinhaus', -1.8, -2.5);
    for (let t = 0; t < 8 && Math.hypot(ziel.x - s.f.pos.x, ziel.z - s.f.pos.z) > 0.2; t += 0.1) { s.kam.zustand.gier = Math.atan2(ziel.x - s.f.pos.x, ziel.z - s.f.pos.z); s.simuliere(0.1, { x: 0, y: 1, tempoMax: 2.2 }, (f) => { sprungMax = Math.max(sprungMax, Math.abs(f.pos.y - yAlt)); yAlt = f.pos.y; }); hoehen.push(s.f.pos.y - g.y0); }
    aus.oben = s.f.pos.y - g.y0; aus.stufe = sprungMax; aus.obenDrin = !!s.dorf.innen(s.f.pos.x, s.f.pos.z);
    T.gehIn('steinhaus', 1.0, 2.2, 3); aus.laden = T.text(); T.gehIn('steinhaus', -1.9, 0.6, 4); aus.obenWeit = s.f.pos.y - g.y0;
    return aus;
  });
  await z(seite, () => { const s = window.__spiel; s.kam.zustand.gier = window.T.haus('steinhaus').dreh - Math.PI / 2; s.kam.zustand.neigung = -0.25; });
  await warte(900); await seite.screenshot({ path: `${AUFNAHMEN}/82-obergeschoss.png` });
  const kamera = await z(seite, () => { const s = window.__spiel, k = s.kam.kamera.position, g = window.T.haus('steinhaus'); return { drin: !!s.dorf.innen(k.x, k.z), hoch: k.y - g.y0, abstand: s.kam.zustand.abstand, min: s.CONFIG.kamera.minAbstand }; });
  const treppe2 = await z(seite, () => {
    const s = window.__spiel, T = window.T, g = T.haus('steinhaus'), aus = {};
    T.gehIn('steinhaus', -1.8, -2.5, 4); T.gehIn('steinhaus', 2.9, -2.5, 8); aus.unten = s.f.pos.y - g.y0; aus.frei = T.frei();
    return aus;
  });
  pruefe('Unter der Geschossdecke endet der Sprung am Kopf; die Figur bleibt im Erdgeschoss', treppe.drin && treppe.kopf <= 2.45 + 0.001 && treppe.sprung > 0.1 && treppe.unten < 0.1, `Sprunghöhe ${f2(treppe.sprung)} m, Kopf bis ${f2(treppe.kopf)} m unter der Decke bei 2,45 m`);
  pruefe('Treppe: Stufe für Stufe ins Obergeschoss (2,6 m) und wieder hinab', Math.abs(treppe.oben - 2.6) < 0.02 && treppe.stufe <= 0.21 && treppe.obenDrin && Math.abs(treppe.obenWeit - 2.6) < 0.02 && treppe2.unten < 0.1 && treppe2.frei, `oben ${f2(treppe.oben)} m, größter Höhensprung je Bild ${f2(treppe.stufe)} m, unten ${f2(treppe2.unten)} m`);
  pruefe('Im Obergeschoss: Laden mit Ausblick; die Schulterkamera bleibt im Raum und hält den Mindestabstand', treppe.laden === 'Laden öffnen' && kamera.drin && kamera.hoch > 2.6 && kamera.hoch < 5.0 && kamera.abstand >= kamera.min - 0.01, `Kamera ${f2(kamera.hoch)} m über dem Boden des Hauses, Abstand ${f2(kamera.abstand)} m`);

  // ----- Leiter -----
  const leiter = await z(seite, () => {
    const s = window.__spiel, T = window.T, aus = {}, g = T.haus('leiterhaus');
    T.stell('leiterhaus', 2.3, -1.1, Math.PI);
    aus.text = T.text();
    let hand = 0, n = 0;
    s.aktion('aktion');
    const phasen = []; let t = 0;
    for (; t < 12 && s.interaktion.aktiv; t += 1 / 60) {
      const p = s.interaktion.zustand.phase; if (phasen[phasen.length - 1] !== p) phasen.push(p);
      s.simuliere(1 / 60);
      if (p === 'steigen') { const h = new (s.figur.hand.position.constructor)(); s.figur.hand.getWorldPosition(h); const l = s.dorf.lokal(g, h.x, h.z); hand += Math.abs(l.z + 1.95); n++; }
    }
    // (Mega-Auftrag 4.1: Höhe des Obergeschosses aus den Daten, seit R3 2,55 statt 2,4 m)
    aus.soll = g.ober.hoehe;
    aus.phasen = phasen.join('>'); aus.sek = t; aus.oben = s.f.pos.y - g.y0; aus.handSeite = hand / Math.max(1, n); aus.frei = T.frei(); aus.l = T.lokal('leiterhaus');
    aus.text2 = T.text();
    // oben umhergehen, dann hinab; auf halber Höhe umkehren und wieder hinab
    T.gehIn('leiterhaus', -1.0, 0.5, 3); aus.obenWeit = s.f.pos.y - g.y0; T.gehIn('leiterhaus', 0.35, -1.9, 3, 0.25);
    aus.text3 = T.text();
    s.aktion('aktion'); let um = false, hoechst = 9, tief = 9;
    for (t = 0; t < 20 && s.interaktion.aktiv; t += 1 / 60) {
      s.simuliere(1 / 60);
      const y = s.f.pos.y - g.y0;
      if (!um && s.interaktion.zustand.phase === 'steigen' && y < 1.3) { um = true; aus.knopf = T.text(); s.aktion('aktion'); tief = y; }
    }
    aus.nachUmkehr = s.f.pos.y - g.y0; aus.um = um;
    T.gehIn('leiterhaus', 0.35, -1.9, 2, 0.25); T.lauf(12); aus.unten = s.f.pos.y - g.y0; aus.untenFrei = T.frei() && !s.interaktion.aktiv; aus.lu = T.lokal('leiterhaus');
    return aus;
  });
  pruefe('Leiter: „Hinaufsteigen“ führt Sprosse für Sprosse auf den Boden des Obergeschosses, die Hände an den Holmen', leiter.text === 'Hinaufsteigen' && leiter.phasen === 'hin>drehen>auf>steigen>oben' && Math.abs(leiter.oben - leiter.soll) < 0.02 && leiter.handSeite < 0.4 && leiter.frei && Math.abs(leiter.obenWeit - leiter.soll) < 0.02, `${leiter.phasen}, ${f2(leiter.sek)} s, oben ${f2(leiter.oben)} m`);
  pruefe('Leiter: „Hinabsteigen“, unterwegs „Umkehren“; am Ende steht die Figur unten frei', leiter.text3 === 'Hinabsteigen' && leiter.um && leiter.knopf === 'Umkehren' && Math.abs(leiter.nachUmkehr - leiter.soll) < 0.02 && leiter.unten < 0.1 && leiter.untenFrei, `nach dem Umkehren wieder auf ${f2(leiter.nachUmkehr)} m, zuletzt unten auf ${f2(leiter.unten)} m`);

  // ----- Brunnen -----
  // (Etappe M5: Kurbel statt Ziehen Hand über Hand; der Eimer kommt auf den Rand, getrunken wird daraus bzw. mit dem Becher.
  // Mega-Auftrag 6.1: neue Abschnitte ab, auf statt kurbeln, ziehen; angepasst)
  const brunnen = await z(seite, () => {
    const s = window.__spiel, T = window.T, aus = {}, b = s.dorf.brunnen, a = s.dorf.ziele.find((q) => q.art === 'brunnen');
    s.setzeFigur(a.ax, a.az, a.gier); s.kam.zustand.gier = a.gier; s.simuliere(0.2); T.warteAuf('brunnen');
    aus.text = T.text(); aus.kandidat = T.kandidat();
    s.aktion('aktion'); let tief = 9, hoch = 0; const phasen = []; let t = 0;
    for (; t < 30 && s.interaktion.aktiv; t += 1 / 60) { const p = s.interaktion.zustand.phase; if (phasen[phasen.length - 1] !== p) phasen.push(p); s.simuliere(1 / 60); tief = Math.min(tief, b.eimer.position.y - b.ruhe); hoch = Math.max(hoch, b.eimer.position.y - b.ruhe); }
    aus.phasen = phasen.join('>'); aus.sek = t; aus.tief = tief; aus.hoch = hoch; aus.ruhe = Math.hypot(b.eimer.position.x - b.x, b.eimer.position.y - b.ruhe, b.eimer.position.z - b.z); aus.ton = [s.dorfton.zaehler.brunnen, s.dorfton.zaehler.platsch];
    return aus;
  });
  pruefe('Brunnen: „Wasser schöpfen“ – Eimer mit der Kurbel hinab und herauf, auf den Rand, trinken, zurück', brunnen.text === 'Wasser schöpfen' && brunnen.phasen.includes('ab>auf>greifen') && brunnen.phasen.includes('trinken>zurueck') && brunnen.tief < -0.5 && brunnen.hoch > 0.1 && brunnen.ruhe < 0.001 && brunnen.ton[0] >= 1 && brunnen.ton[1] >= 1, `${brunnen.text} (${brunnen.kandidat}): ${brunnen.phasen}, ${f2(brunnen.sek)} s`);

  // ----- Sitzen am Feuer im Freien -----
  const amFeuer = await z(seite, () => {
    const s = window.__spiel, T = window.T, aus = {}, q = s.dorf.sitze.get('sitz1');
    // (die Figur steht hinter dem Baumstamm und geht um ihn herum)
    s.setzeFigur(q.sx, q.sz + 1.0, Math.PI); s.kam.zustand.gier = Math.PI; s.simuliere(0.2); T.warteAuf('sitz1');
    aus.text = T.text(); aus.besetzt = s.dorf.sitze.get('sitz3').besetzt;
    T.lauf(8, 'halten'); s.simuliere(0.5); aus.sitzt = s.interaktion.zustand.phase === 'halten'; aus.vorn = s.f.pos.z < q.sz; aus.waerme = s.dorf.feuerBei(s.f.pos.x, s.f.pos.y, s.f.pos.z).waerme;
    T.lauf(4); aus.frei = T.frei() && !s.interaktion.aktiv;
    return aus;
  });
  pruefe('Am Feuer im Freien sitzen (Baumstamm); der Platz eines Dorfbewohners ist besetzt', amFeuer.text === 'Hinsetzen' && amFeuer.sitzt && amFeuer.vorn && amFeuer.waerme > 0.5 && amFeuer.besetzt && amFeuer.frei, `Wärme ${f2(amFeuer.waerme)}`);

  // ----- Dorfbewohner -----
  console.log('\n— Dorfbewohner —');
  const leute = await z(seite, () => {
    const s = window.__spiel, T = window.T, aus = {}, L = s.bewohner.liste, nach = (id) => L.find((b) => b.id === id);
    s.aktion('zumDorf'); s.simuliere(0.5);
    aus.zahl = L.length; aus.frauen = L.filter((b) => b.daten.frau).length; aus.sichtbar = L.filter((b) => b.sichtbar).length;
    aus.routinen = [...new Set(L.map((b) => b.art))];
    // (zurückgelegter Weg in 30 s, alle halbe Sekunde gemessen)
    const k0 = nach('knecht').pos.clone(), w0 = nach('baeuerin1').pos.clone(), h0 = s.dorfton.zaehler.hammer;
    aus.knecht = 0; aus.wasser = 0;
    for (let i = 0; i < 60; i++) { s.simuliere(0.5); aus.knecht += nach('knecht').pos.distanceTo(k0); k0.copy(nach('knecht').pos); aus.wasser += nach('baeuerin1').pos.distanceTo(w0); w0.copy(nach('baeuerin1').pos); }
    aus.hammer = s.dorfton.zaehler.hammer - h0;
    const m0 = nach('magd').pos.clone(); aus.magd = 0; for (let i = 0; i < 80; i++) { s.simuliere(0.5); aus.magd += nach('magd').pos.distanceTo(m0); m0.copy(nach('magd').pos); }
    aus.boden = L.every((b) => b.art === 'sitzt' || Math.abs(b.pos.y - s.gelaende.hoehe(b.pos.x, b.pos.z)) < 0.01);
    aus.sitzt = nach('bauer1').modell.beine[0].ober.rotation.x;
    // Annäherung: Kopf wenden, zur Seite treten
    const a = nach('alte');
    s.setzeFigur(a.pos.x - 2.2, a.pos.z - 1.0, 0); s.simuliere(1.5); aus.kopf = Math.abs(a.kopfGier);
    s.setzeFigur(a.pos.x - 0.55, a.pos.z - 0.1, 0); const ax = a.pos.x, az = a.pos.z; s.simuliere(1.5);
    aus.weicht = Math.hypot(a.pos.x - ax, a.pos.z - az); aus.abstand = Math.hypot(a.pos.x - s.f.pos.x, a.pos.z - s.f.pos.z);
    // Ansprechen
    const b = nach('schmied');
    s.setzeFigur(b.pos.x + 1.2, b.pos.z + 0.9, 0); T.blick(Math.atan2(b.pos.x - s.f.pos.x, b.pos.z - s.f.pos.z)); T.warteAuf('schmied', 5);
    aus.text = T.text(); aus.kandidat = T.kandidat();
    T.lauf(3); s.simuliere(0.6);
    aus.satz = s.bewohner.sprech.text; aus.echt = s.dorf.daten.saetze.schmied.includes(aus.satz);
    aus.zugewandt = Math.cos(b.gier - Math.atan2(s.f.pos.x - b.pos.x, s.f.pos.z - b.pos.z));
    return aus;
  });
  await warte(400);
  const blase = await z(seite, () => { const el = document.querySelector('#sprechblase'), r = el.getBoundingClientRect(); return { sichtbar: !el.classList.contains('versteckt'), text: el.textContent, imBild: r.left > -50 && r.top > -50 && r.right < innerWidth + 50 && r.bottom < innerHeight + 50 }; });
  await seite.screenshot({ path: `${AUFNAHMEN}/83-ansprechen.png` });
  const reichen = await z(seite, () => {
    const s = window.__spiel, T = window.T, aus = {};
    aus.zahl = s.inventar.werte().zahlSachen; aus.text = T.text();
    T.lauf(3); aus.danach = s.inventar.werte().zahlSachen; aus.dank = s.dorf.daten.saetze.dank.includes(s.bewohner.sprech.text);
    // Qualitätsstufe niedrig: weniger Bewohner; fern vom Dorf ruhen Bewohner und Innenräume
    s.qualitaet.setzeModus('niedrig'); s.simuliere(0.2); aus.niedrig = s.bewohner.liste.filter((b) => b.sichtbar).length;
    s.qualitaet.setzeModus('mittel'); s.simuliere(0.2); aus.mittel = s.bewohner.liste.filter((b) => b.sichtbar).length;
    // (Etappe M6: Bei geschlossener Tür ist ein Innenraum nur aus nächster Nähe zu sehen: deshalb ans Holzhaus)
    { const lh = T.haus('leiterhaus'), lp = T.w('leiterhaus', 0, lh.t / 2 + 1.2); s.setzeFigur(lp.x, lp.z, 0); s.simuliere(0.3); }
    aus.innenNah = T.haus('leiterhaus').innenGruppe.visible;
    s.setzeFigur(150, 150, 0); s.simuliere(0.3); aus.fern = s.bewohner.liste.filter((b) => b.sichtbar).length; aus.innenFern = T.haus('leiterhaus').innenGruppe.visible;
    s.aktion('zumDorf'); s.simuliere(0.3);
    return aus;
  });
  pruefe('Acht Dorfbewohner (Männer und Frauen) mit fünf Abläufen: stehen, sitzen, Wasser holen, schmieden, gehen', leute.zahl >= 6 && leute.zahl <= 10 && leute.frauen >= 2 && leute.frauen < leute.zahl && leute.routinen.length === 5 && leute.sichtbar === leute.zahl, `${leute.zahl} Bewohner, davon ${leute.frauen} Frauen; ${leute.routinen.join(', ')}`);
  pruefe('Sie bewegen sich auf dem Gelände: Der Knecht geht, die Bäuerin holt Wasser, der Schmied hämmert, der Bauer sitzt', leute.knecht > 8 && leute.wasser > 8 && leute.magd > 15 && leute.hammer >= 20 && leute.boden && leute.sitzt < -1.2, `in 30 s: Knecht ${f2(leute.knecht)} m, Bäuerin ${f2(leute.wasser)} m, ${leute.hammer} Hammerschläge; Magd in 40 s ${f2(leute.magd)} m`);
  pruefe('Annäherung: Der Bewohner wendet den Kopf und tritt zur Seite', leute.kopf > 0.2 && leute.weicht > 0.2 && leute.abstand > 0.75, `Kopf ${f2(leute.kopf)} rad, weicht ${f2(leute.weicht)} m, Abstand danach ${f2(leute.abstand)} m`);
  pruefe('„Ansprechen“: Der Bewohner wendet sich der Figur zu und sagt einen kurzen Satz in einer Sprechblase', leute.text === 'Ansprechen' && leute.kandidat === 'schmied' && leute.echt && leute.zugewandt > 0.9 && blase.sichtbar && blase.text === leute.satz && blase.imBild, `„${leute.satz}“`);
  pruefe('Einem angesprochenen Bewohner lässt sich ein Gegenstand reichen', reichen.zahl >= 1 && /^(Apfel|Brot|Krug|Holzscheit) reichen$/.test(reichen.text) && reichen.danach === reichen.zahl - 1 && reichen.dank, reichen.text);
  // (Mega-Auftrag N3: Der Pfarrer kommt hinzu und ist auf jeder Stufe zu sehen, er vergibt Aufträge: 6 + 1 bzw. 8 + 1)
  pruefe('Leistung: auf niedriger Stufe 6 statt 8 Bewohner (dazu der Pfarrer); fern vom Dorf ruhen Bewohner und Innenräume', reichen.niedrig === 7 && reichen.mittel === 9 && reichen.innenNah && reichen.fern === 0 && !reichen.innenFern, `niedrig ${reichen.niedrig}, mittel ${reichen.mittel}, fern ${reichen.fern}`);
  await warte(500);
  const last = await z(seite, () => { const i = window.__spiel.renderer.info.render; return { aufrufe: i.calls, dreiecke: i.triangles }; });
  console.log(`        Zeichenaufrufe im Dorf: ${last.aufrufe}, Dreiecke: ${last.dreiecke}`);
  pruefe('Das Dorf bleibt bei den Zeichenaufrufen im Rahmen', last.aufrufe < 420, `${last.aufrufe} Aufrufe`);

  // ----- Pferd: passt nicht durch die Tür -----
  const pferd = await z(seite, () => {
    const s = window.__spiel, T = window.T, g = T.haus('wohnhaus1'), aus = {};
    const p = T.w('wohnhaus1', g.tuer.x, g.t / 2 + 4);
    s.setzePferd(p.x, p.z, Math.PI + g.dreh, true); s.kam.zustand.gier = Math.PI + g.dreh;
    aus.tuerOffen = T.obj('wohnhaus1-tuer').aus;
    s.simuliere(5, { x: 0, y: 1 });
    aus.drin = !!s.dorf.innen(s.pferd.zustand.pos.x, s.pferd.zustand.pos.z); aus.lokal = s.dorf.lokal(g, s.pferd.zustand.pos.x, s.pferd.zustand.pos.z).z;
    s.setzePferd(60, 60, 0, false); s.aktion('zumDorf'); s.simuliere(0.2);
    return aus;
  });
  pruefe('Das Pferd passt nicht durch die offene Haustür', pferd.tuerOffen && !pferd.drin && pferd.lokal > 2.5, `Pferd bleibt ${f2(pferd.lokal)} m vor der Hausmitte`);

  // ----- Spielstand -----
  console.log('\n— Spielstand (Format 5) —');
  const stand = await z(seite, (alt4) => {
    const s = window.__spiel, T = window.T, aus = {}, g = T.haus('steinhaus');
    s.inventar.nimm('seil'); s.inventar.nimm('krug');
    T.stell('steinhaus', -1.5, 0.8, 0.7, 1);
    const vor = { x: s.f.pos.x, y: s.f.pos.y, z: s.f.pos.z, dorf: s.dorf.lies(), inv: s.inventar.lies().sachen };
    const code = s.speicher.exportiere(s.standDaten());
    aus.format = code.slice(0, 5); aus.vorOffen = Object.keys(vor.dorf.offen).length; aus.vorGenommen = vor.dorf.genommen.length; aus.vorAbgelegt = vor.dorf.abgelegt.length;
    s.neuesSpiel(); aus.neu = { offen: Object.keys(s.dorf.lies().offen).length, genommen: s.dorf.lies().genommen.length, sachen: Object.keys(s.inventar.zustand.sachen).length };
    s.wendeStandAn(s.speicher.importiere(code));
    const d = s.dorf.lies();
    aus.pos = Math.hypot(s.f.pos.x - vor.x, s.f.pos.z - vor.z) < 0.01 && Math.abs(s.f.pos.y - vor.y) < 0.01; aus.hoch = s.f.pos.y - g.y0;
    aus.inv = JSON.stringify(s.inventar.lies().sachen) === JSON.stringify(vor.inv); aus.dorf = JSON.stringify(d) === JSON.stringify(vor.dorf);
    aus.tuer = T.obj('wohnhaus1-tuer'); aus.brotWeg = !s.dorf.sachen.find((q) => q.id === 's-brot1').da; aus.brotDa = s.dorf.sachen.some((q) => !q.fest && q.art === 'brot' && q.da);
    // Code der Vorversion (Format 4): lädt mit Standardwerten für das Dorf
    s.wendeStandAn(s.speicher.importiere(alt4));
    aus.alt = { x: s.f.pos.x, z: s.f.pos.z, boden: Math.abs(s.f.pos.y - s.gelaende.hoehe(s.f.pos.x, s.f.pos.z)) < 0.06, offen: Object.keys(s.dorf.lies().offen).length, sachen: Object.keys(s.inventar.zustand.sachen).length, teile: s.figur.teile().includes('waffenrock'), gambeson: s.inventar.lies().ausruestung.includes('gambeson') };
    return aus;
  }, VORVERSION4);
  pruefe('Spielstand im Format 5: Standort im Obergeschoss, mitgeführte Gegenstände, geöffnete Türen, aufgehobene und abgelegte Dinge', stand.format === 'MAX1.' && stand.vorOffen >= 2 && stand.vorGenommen >= 2 && stand.vorAbgelegt === 1 && stand.neu.offen === 0 && stand.neu.genommen === 0 && stand.neu.sachen === 1 && stand.pos && Math.abs(stand.hoch - 2.6) < 0.02 && stand.inv && stand.dorf && stand.tuer.aus && stand.brotWeg && stand.brotDa, `${stand.vorOffen} offen, ${stand.vorGenommen} aufgehoben, ${stand.vorAbgelegt} abgelegt; Höhe ${f2(stand.hoch)} m`);
  pruefe('Ein Code der Vorversion 0.3.1 (Format 4) lädt: Standort, Aussehen und Ausrüstung bleiben, das Dorf ist im Grundzustand', Math.abs(stand.alt.x + 26) < 0.01 && Math.abs(stand.alt.z - 88) < 0.01 && stand.alt.boden && stand.alt.offen === 0 && stand.alt.sachen === 1 && stand.alt.teile && stand.alt.gambeson);
  pruefe('Computer: keine Konsolenfehler', fehler.length === 0, fehler.slice(0, 3).join(' | '));
  await browser.close();

  // ======================= Tablet =======================
  console.log('\n— Tablet: Bedienelement bei gehaltenem Stick, „Zum Dorf“ im Menü —');
  ({ browser, kontext, seite, fehler } = await oeffne({ touch: true, breite: 1024, hoehe: 768 }));
  const cdp = await kontext.newCDPSession(seite);
  const touch = (type, punkte) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: punkte.map(([x, y, id]) => ({ x, y, id })) });
  await seite.tap('#s-neu'); await seite.tap('#b-start');
  await z(seite, HILFEN);
  // (Etappe M1: „Zum Dorf“ steht in der Testhilfe „Zeit, Wetter und Ruf“)
  await seite.tap('#k-menue'); await seite.tap('button[data-s="zeitwetter"]'); await seite.tap('button[data-a="zumDorf"]');
  const dort = await z(seite, () => { const s = window.__spiel; return { nah: Math.hypot(s.f.pos.x - s.dorf.ankunft.x, s.f.pos.z - s.dorf.ankunft.z) < 0.5, laeuft: s.spiel.laeuft && !s.spiel.pausiert, menue: s.ui.menueOffen }; });
  pruefe('Testhilfe: „Zum Dorf“ versetzt die Figur und schließt das Menü', dort.nah && dort.laeuft && !dort.menue);
  await z(seite, () => { const s = window.__spiel, q = s.dorf.sachen.find((x) => x.id === 's-scheit2'); s.setzeFigur(q.x, q.z + 0.8, Math.PI); s.kam.zustand.gier = Math.PI; });
  await warte(300);
  const mitte = (sel) => z(seite, (sel) => { const r = document.querySelector(sel).getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; }, sel);
  const knopf = await z(seite, () => { const el = document.querySelector('#k-aktion'); return { sichtbar: !el.classList.contains('versteckt'), text: el.textContent }; });
  const st = await mitte('#stick'), ak = await mitte('#k-aktion');
  // Ein Finger ruht auf dem Stick (ohne Auslenkung), ein zweiter tippt auf das Bedienelement
  await touch('touchStart', [[st[0], st[1], 1]]);
  await touch('touchStart', [[st[0], st[1], 1], [ak[0], ak[1], 2]]); await warte(60); await touch('touchMove', [[st[0], st[1], 1]]);
  await seite.waitForFunction(() => !window.__spiel.interaktion.aktiv && window.__spiel.inventar.zustand.sachen.holzscheit === 1, null, { timeout: 40000 }).catch(() => {});
  const tab = await z(seite, () => { const s = window.__spiel; return { inv: { ...s.inventar.zustand.sachen }, finger: s.eingabe.stickFinger }; });
  await touch('touchEnd', []);
  pruefe('Tablet: Das Bedienelement „Holzscheit aufheben“ reagiert, während ein Finger den Stick hält', knopf.sichtbar && knopf.text === 'Holzscheit aufheben' && tab.inv.holzscheit === 1 && tab.finger !== null, knopf.text);
  await seite.screenshot({ path: `${AUFNAHMEN}/84-tablet-dorf.png` });
  pruefe('Tablet: keine Konsolenfehler', fehler.length === 0, fehler.slice(0, 3).join(' | '));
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
