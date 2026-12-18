// Browsertest der Etappe E9 (Tätigkeiten): Lagerfeuer, Pferd rufen und anbinden, Angeln und Braten, Mühlespiel,
// Glocke läuten: je Tätigkeit der Ablauf von Beginn bis Ende, Abbruch, Spielstand, keine Konsolenfehler.
// Aufruf: npm run build && TEST_PORT=4183 node tests/x-taetigkeiten.mjs [Abschnitt …]   (ohne Angabe: alle)
import { starteServer, oeffne, warte, AUFNAHMEN } from './hilfe.mjs';
import fs from 'node:fs';

fs.mkdirSync(AUFNAHMEN, { recursive: true });
const nur = process.argv.slice(2);
const will = (name) => !nur.length || nur.includes(name);
const ergebnisse = [];
function pruefe(name, ok, info = '') {
  ergebnisse.push({ name, ok: !!ok });
  console.log(`${ok ? '  ok   ' : 'FEHLER '} ${name}${info ? `  (${info})` : ''}`);
}
const z = (seite, fn, arg) => seite.evaluate(fn, arg);

// Hilfen im Browser (window.T)
const HILFEN = () => {
  const s = window.__spiel;
  const T = window.T = {
    kandidat: () => (s.interaktion.zustand.kandidat ? s.interaktion.zustand.kandidat.id : null),
    text: () => s.interaktion.zustand.text,
    warteAuf(id, max = 6) { for (let t = 0; t < max && T.kandidat() !== id; t += 0.25) s.simuliere(0.25); return T.kandidat() === id; },
    // Bedienelement drücken und den Ablauf bis zum Ende (oder bis bedingung() wahr ist) laufen lassen
    lauf(max = 12, bedingung = null) { s.aktion('aktion'); let t = 0; for (; t < max && s.interaktion.aktiv && !(bedingung && bedingung()); t += 1 / 60) s.simuliere(1 / 60); return t; },
    weiter(max = 12, bedingung = null) { let t = 0; for (; t < max && s.interaktion.aktiv && !(bedingung && bedingung()); t += 1 / 60) s.simuliere(1 / 60); return t; },
    hat: (art) => s.inventar.zustand.sachen[art] || 0,
    gib(art, n = 1) { for (let i = 0; i < n; i++) s.inventar.nimm(art); },
    leere() { for (const a of Object.keys(s.inventar.zustand.sachen)) delete s.inventar.zustand.sachen[a]; },
    stelle(x, zz, gier = 0) { s.setzeFigur(x, zz, gier); s.kam.zustand.gier = gier; s.simuliere(0.2); },
    phase: () => s.interaktion.zustand.phase,
    // freie Stelle für ein Feuer in der Nähe von (x, z) suchen und die Figur dorthin stellen
    freieStelle(x, zz, gier = 0.5) {
      for (let r = 0; r < 30; r += 3) for (let i = 0; i < (r ? 8 : 1); i++) {
        const px = x + Math.sin(i * 0.785) * r, pz = zz + Math.cos(i * 0.785) * r;
        T.stelle(px, pz, gier);
        if (s.erweiterungen.lagerfeuer.pruefeStelle().ok && !s.physik.blockiert(px, pz, s.f.pos.y, 3)) return true;
      }
      return false;
    },
    blick(gier, neigung = -0.25, abstand = null) { s.kam.zustand.gier = gier; s.kam.zustand.neigung = neigung; },
  };
  s.einstellungen.hinweise = false; s.ui.verbergeHinweis(); s.pferd.verhalten.zustand.an = false; s.wetter.halteFest('sonne'); s.qualitaet.setzeModus('einfach');
  s.setzePferd(60, 60, 0, false);
};
// Ein Bild zeichnen lassen und aufnehmen (der Headless-Browser zeichnet langsam: großzügig warten)
async function aufnahme(seite, name, stufe = null) {
  if (stufe) { await z(seite, (n) => window.__spiel.qualitaet.setzeModus(n), stufe); await warte(stufe === 'einfach' ? 1200 : 6000); }
  await warte(900);
  await seite.screenshot({ path: `${AUFNAHMEN}/${name}.png` });
  if (stufe && stufe !== 'einfach') { await z(seite, () => window.__spiel.qualitaet.setzeModus('einfach')); await warte(800); }
}

const server = await starteServer();
let abbruch = null;
try {
  const { browser, seite, fehler } = await oeffne({ breite: 1024, hoehe: 700, umwelt: true });
  await seite.click('#s-neu'); await seite.click('#b-start');
  await z(seite, HILFEN);

  // ----- Lagerfeuer -----
  if (will('feuer')) {
    console.log('\n— Lagerfeuer —');
    const a = await z(seite, () => {
      const s = window.__spiel, T = window.T, e = s.erweiterungen.lagerfeuer, C = s.CONFIG.lagerfeuer, aus = {};
      T.leere();
      // ohne Holz, im Haus, im Wasser: kein Feuer
      T.freieStelle(-52, 30);
      s.aktion('feuerAnlegen'); s.simuliere(0.2); aus.ohneHolz = e.liste.length === 0 && !s.interaktion.aktiv;
      T.gib('holzscheit', 4);
      const haus = s.dorf.gebaeude.find((g) => g.begehbar); T.stelle(haus.wx, haus.wz, 0);
      aus.imHaus = e.pruefeStelle().grund;
      // freie Wiese: anlegen
      T.freieStelle(-52, 30);
      aus.stelle = e.pruefeStelle();
      const dorfFeuer = s.dorf.feuer.length;
      s.aktion('feuerAnlegen');
      aus.laeuft = s.interaktion.aktiv;
      // (Etappe M5: vorher Platz bereiten, Steine setzen und Reisig legen)
      aus.phasen = [];
      T.weiter(16, () => { const p = T.phase(); if (p && aus.phasen[aus.phasen.length - 1] !== p) aus.phasen.push(p); return p === 'funken'; });
      aus.geschichtet = e.liste.length === 1 && e.liste[0].zustand === 'geschichtet' && e.liste[0].scheite === 3 && e.liste[0].steine === 9 && e.liste[0].reisig; aus.textVor = T.text(); aus.holzVor = T.hat('holzscheit');
      return { ...aus, dorfFeuer };
    });
    await aufnahme(seite, 'x9-01-feuer-funken');
    const b = await z(seite, (dorfFeuer) => {
      const s = window.__spiel, T = window.T, e = s.erweiterungen.lagerfeuer, C = s.CONFIG.lagerfeuer, aus = {};
      // (Etappe M5: Der Zunder fängt erst nach mehreren Versuchen; danach anblasen, die Flamme kann einmal ersticken)
      let versuche = 0, warPause = false;
      T.weiter(30, () => { const p = T.phase(); if (p === 'pause' && !warPause) versuche++; warPause = p === 'pause'; return p === 'anblasen'; });
      aus.versuche = versuche + 1;
      aus.schlaege = e.ton.zaehler.stahl;
      T.weiter(12);
      const q = e.liste[0];
      aus.brennt = q.zustand === 'brennt' && !s.interaktion.aktiv; aus.holz = T.hat('holzscheit'); aus.rest = e.rest(q);
      aus.inDorfliste = s.dorf.feuer.length === dorfFeuer + 1;
      // wärmt und trocknet wie eine Feuerstelle des Dorfs; Knistern in der Nähe
      const fn = s.dorf.feuerBei(s.f.pos.x, s.f.pos.y, s.f.pos.z); aus.waerme = fn.waerme; aus.abstand = fn.abstand;
      s.wirkung.setzeAn(true); s.wirkung.zustand.nass = 0.8; s.simuliere(4); aus.nass = s.wirkung.zustand.nass; s.wirkung.setzeAn(false);
      // Fackel am Lagerfeuer entzünden
      s.fackel.setze(false);
      T.stelle(q.x - 1.2, q.z - 0.1, Math.PI / 2);
      aus.fackelZiel = T.warteAuf(`${q.id}-fackel`, 3); aus.fackelText = T.text();
      T.lauf(5); aus.fackel = s.fackel.zustand.an;
      // nachlegen (jetzt brennt die Fackel: „Holz nachlegen“ rückt vor)
      aus.nachZiel = T.warteAuf(q.id, 3); aus.nachText = T.text();
      T.lauf(5); aus.restNach = e.rest(q); aus.holzNach = T.hat('holzscheit');
      // über das Inventar: nah am Feuer heißt „Feuer anlegen“ nachlegen
      s.aktion('feuerAnlegen'); T.weiter(5); aus.restInv = e.rest(q); aus.holzInv = T.hat('holzscheit'); aus.zahl = e.liste.length;
      // voll: kein weiteres Scheit
      T.gib('holzscheit', 2); s.aktion('feuerAnlegen'); T.weiter(5); aus.voll = T.hat('holzscheit') === 3 && e.rest(q) <= C.hoechstStunden + 0.01;
      return aus;
    }, a.dorfFeuer);
    pruefe('Ohne Holzscheit entsteht kein Feuer; im Haus ist es nicht erlaubt', a.ohneHolz && a.imHaus === 'drinnen', `im Haus: ${a.imHaus}`);
    pruefe('Mit Holzscheit auf freier Wiese: Die Figur kniet, räumt den Platz, setzt die Steine, legt Reisig und schichtet; bis zum Funken lässt es sich abbrechen, das Scheit bleibt', a.stelle.ok && a.laeuft && a.geschichtet && a.phasen.join('>').includes('knien>platz>reisig>schichten>funken') && a.textVor === 'Abbrechen' && a.holzVor === 4, `${a.phasen.join(' > ')}; Text „${a.textVor}“`);
    pruefe('Funken schlagen (vier Schläge je Versuch; der Zunder fängt nicht sofort), anblasen: Das Feuer brennt, ein Scheit ist verbraucht, Brenndauer nach Konfiguration', b.versuche >= 2 && b.schlaege === 4 * b.versuche && b.brennt && b.holz === 3 && Math.abs(b.rest - 3) < 0.1, `${b.versuche} Versuche, ${b.schlaege} Schläge, Rest ${b.rest.toFixed(2)} h`);
    pruefe('Es wärmt und trocknet wie die Feuerstellen des Dorfs (steht in deren Liste)', b.inDorfliste && b.waerme > 0.8 && b.nass < 0.8, `Wärme ${b.waerme.toFixed(2)} bei ${b.abstand.toFixed(2)} m, nass 0,8 → ${b.nass.toFixed(2)}`);
    pruefe('Die Fackel lässt sich am Lagerfeuer entzünden', b.fackelZiel && b.fackelText === 'Fackel entzünden' && b.fackel, `„${b.fackelText}“`);
    pruefe('Holz nachlegen (am Feuer und über das Inventar) verlängert die Brenndauer bis zur Höchstdauer', b.nachZiel && b.nachText === 'Holz nachlegen' && b.restNach > 5.5 && b.holzNach === 2 && b.restInv > 8.5 && b.holzInv === 1 && b.zahl === 1 && b.voll, `Rest ${b.restNach.toFixed(2)} → ${b.restInv.toFixed(2)} h`);

    // Nacht: Aufnahme, rasten am Feuer, niederbrennen, neu entfachen, zwei Feuer, Spielstand
    await z(seite, () => { const s = window.__spiel, q = s.erweiterungen.lagerfeuer.liste[0]; s.fackel.setze(false); s.tageslauf.setzeStunden(22.5); q.bis = 22.5 + 6; s.setzeUmweltSofort(); window.T.stelle(q.x - 1.5, q.z + 0.6, 1.2); s.kam.zustand.gier = 2.6; s.kam.zustand.neigung = -0.16; s.ui.setzeFackel(false); });
    await aufnahme(seite, 'x9-02-feuer-nacht');
    await aufnahme(seite, 'x9-03-feuer-nacht-hoch', 'hoch');
    const c = await z(seite, () => {
      const s = window.__spiel, T = window.T, e = s.erweiterungen.lagerfeuer, q = e.liste[0], aus = {};
      const g = Math.atan2(q.x - q.sitzX, q.z - q.sitzZ);
      T.stelle(q.sitzX - Math.sin(g) * 1.0, q.sitzZ - Math.cos(g) * 1.0, g);
      aus.sitzZiel = T.warteAuf(`${q.id}-sitz`, 3); aus.sitzText = T.text();
      const h0 = s.tageslauf.zustand.stunden;
      s.aktion('aktion'); T.weiter(6, () => T.phase() === 'halten');
      aus.raffer = s.tageslauf.imZeitraffer; aus.aufstehen = (s.simuliere(0.1), T.text());
      aus.sitztTief = s.f.pos.y - s.f.sichtY;
      return { ...aus, h0 };
    });
    await aufnahme(seite, 'x9-04-feuer-rast');
    const d = await z(seite, (h0) => {
      const s = window.__spiel, T = window.T, e = s.erweiterungen.lagerfeuer, q = e.liste[0], aus = {};
      for (let i = 0; i < 400 && s.tageslauf.imZeitraffer; i++) s.simuliere(0.25);
      aus.vergangen = s.tageslauf.zustand.stunden - h0; aus.sitztNoch = s.interaktion.aktiv;
      s.aktion('aktion'); T.weiter(4); aus.steht = !s.interaktion.aktiv;
      // Abbruch der Rast: Bedienelement beendet Zeitraffer und Sitzen
      const g = Math.atan2(q.x - q.sitzX, q.z - q.sitzZ);
      T.stelle(q.sitzX - Math.sin(g) * 1.0, q.sitzZ - Math.cos(g) * 1.0, g); T.warteAuf(`${q.id}-sitz`, 3);
      const h1 = s.tageslauf.zustand.stunden;
      s.aktion('aktion'); T.weiter(6, () => T.phase() === 'halten'); s.simuliere(0.5); s.aktion('aktion'); T.weiter(4);
      aus.abbruch = !s.interaktion.aktiv && !s.tageslauf.imZeitraffer && s.tageslauf.zustand.stunden - h1 < 0.9;
      // niederbrennen
      const n0 = s.dorf.feuer.length;
      q.bis = s.tageslauf.zustand.stunden + 0.01; s.tageslauf.setzeStunden(s.tageslauf.zustand.stunden + 0.05); s.simuliere(0.2);
      aus.erloschen = q.zustand === 'erloschen' && s.dorf.feuer.length === n0 - 1 && !q.flamme.visible;
      // neu entfachen an der alten Stelle
      T.leere(); T.gib('holzscheit', 3);
      T.stelle(q.x - 1.2, q.z, Math.PI / 2); aus.neuZiel = T.warteAuf(q.id, 3); aus.neuText = T.text();
      T.lauf(30); aus.neuBrennt = q.zustand === 'brennt' && T.hat('holzscheit') === 2;   // (Etappe M5: mehrere Zündversuche)
      // Abbruch beim Anlegen eines zweiten Feuers: Schichtung verschwindet, Scheit bleibt
      T.stelle(q.x + 9, q.z + 2, 0.3);
      s.aktion('feuerAnlegen'); T.weiter(8, () => T.phase() === 'schichten'); s.simuliere(0.4); s.aktion('aktion'); T.weiter(3);
      aus.abgebrochen = e.liste.length === 1 && T.hat('holzscheit') === 2 && !s.interaktion.aktiv;
      // zweites und drittes Feuer: höchstens zwei zugleich
      // (Etappe M5: Das Anlegen dauert mit Zündversuchen bis gut eine halbe Minute)
      s.aktion('feuerAnlegen'); T.weiter(40); aus.zwei = e.liste.length;
      T.stelle(q.x - 9, q.z + 3, 0.3); s.aktion('feuerAnlegen'); T.weiter(40); aus.drei = e.liste.length; aus.erstesWeg = !e.liste.includes(q);
      // Spielstand
      const vor = JSON.stringify(e.lies()), code = s.speicher.exportiere(s.standDaten());
      s.neuesSpiel(); s.simuliere(0.2); aus.neu = e.liste.length === 0 && s.dorf.feuer.every((x) => !x.fremd);
      s.wendeStandAn(s.speicher.importiere(code)); s.simuliere(0.3);
      aus.gleich = JSON.stringify(e.lies()) === vor; aus.geladen = e.liste.map((x) => x.zustand).join(',');
      s.einstellungen.hinweise = false; s.ui.verbergeHinweis(); s.pferd.verhalten.zustand.an = false;
      return aus;
    }, c.h0);
    pruefe('Am Feuer rasten: Die Figur setzt sich auf den Stein, der Zeitraffer läuft eine Spielstunde; danach „Aufstehen“', c.sitzZiel && c.sitzText === 'Am Feuer rasten' && c.raffer && c.aufstehen === 'Aufstehen' && c.sitztTief > 0.25 && Math.abs(d.vergangen - 1) < 0.15 && d.sitztNoch && d.steht, `${d.vergangen.toFixed(2)} h`);
    pruefe('Die Rast lässt sich jederzeit beenden (Bedienelement beendet Zeitraffer und Sitzen)', d.abbruch);
    pruefe('Das Feuer brennt nieder (nicht mehr in der Feuerliste) und lässt sich mit einem Scheit neu entfachen', d.erloschen && d.neuZiel && d.neuText === 'Feuer neu entfachen' && d.neuBrennt, `„${d.neuText}“`);
    pruefe('Abbruch beim Schichten: nichts bleibt liegen, das Scheit bleibt im Inventar', d.abgebrochen);
    pruefe('Höchstens zwei eigene Feuer zugleich: Das älteste weicht dem dritten', d.zwei === 2 && d.drei === 2 && d.erstesWeg);
    pruefe('Spielstand: Lagerfeuer mit Ort und Brenndauer; ein neues Spiel beginnt ohne', d.neu && d.gleich && d.geladen === 'brennt,brennt', d.geladen);
    // Knopf im Inventar (Menü offen): schließt das Menü und beginnt das Anlegen
    await z(seite, () => { const s = window.__spiel, T = window.T; s.erweiterungen.lagerfeuer.neu(); T.leere(); T.gib('holzscheit', 1); T.freieStelle(-52, 30); s.tageslauf.setzeStunden(10); s.setzeUmweltSofort(); });
    await seite.keyboard.press('Escape'); await warte(400);
    const menue = await z(seite, () => { const s = window.__spiel; s.ui.zeigeMenue('inventar'); const k = document.querySelector('button[data-a="feuerAnlegen"]'); return { knopf: !!k, text: k && k.textContent, hoehe: k ? k.getBoundingClientRect().height : 0 }; });
    if (menue.knopf) await seite.click('button[data-a="feuerAnlegen"]');
    await warte(400);
    const e2 = await z(seite, () => { const s = window.__spiel, T = window.T, e = s.erweiterungen.lagerfeuer; const aus = { zu: !s.ui.menueOffen, laeuft: s.interaktion.aktiv && !s.spiel.pausiert }; T.weiter(40); aus.brennt = e.liste.length === 1 && e.liste[0].zustand === 'brennt'; return aus; });
    pruefe('Knopf „Feuer anlegen“ am Holzscheit im Inventar: schließt das Menü und beginnt den Ablauf', menue.knopf && menue.text === 'Feuer anlegen' && e2.zu && e2.laeuft && e2.brennt, `Knopf ${menue.knopf}, zu ${e2.zu}, läuft ${e2.laeuft}`);
    await aufnahme(seite, 'x9-05-feuer-tag');
  }

  // ----- Pferd: rufen, anbinden, füttern -----
  if (will('pferd')) {
    console.log('\n— Pferd rufen und anbinden —');
    await z(seite, () => { const s = window.__spiel, T = window.T; s.erweiterungen.lagerfeuer.neu(); T.leere(); s.tageslauf.setzeStunden(10); s.setzeUmweltSofort(); T.stelle(-60, 40, 0);
      // einen Standort des Pferdes suchen, von dem ein gerader, freier Weg zur Figur führt
      const V = s.pferd.verhalten; let ok = false;
      for (let i = 0; i < 16 && !ok; i++) { s.setzePferd(-60 + Math.sin(i * 0.4) * 30, 40 + Math.cos(i * 0.4) * 30, 0, false); ok = V.pruefeRuf(s.f.pos) === 'ok'; }
      window.T.rufOk = ok; s.simuliere(0.3); });
    await warte(700);
    const knopf = await z(seite, () => { const k = document.querySelector('#k-pfiff'), r = k.getBoundingClientRect(); return { sichtbar: !k.classList.contains('versteckt'), b: r.width, h: r.height, text: k.textContent }; });
    await seite.dispatchEvent('#k-pfiff', 'pointerdown');
    const ruf = await z(seite, () => {
      const s = window.__spiel, T = window.T, e = s.erweiterungen.pferdruf, V = s.pferd.verhalten, pz = s.pferd.zustand, f = s.f, aus = {};
      const ab = () => Math.hypot(pz.pos.x - f.pos.x, pz.pos.z - f.pos.z);
      V.zustand.an = true;
      aus.pfiffe = e.zustand.pfiffe; aus.ton = e.ton.zaehler.pfiff; aus.ergebnis = e.zustand.letzter; aus.art = V.zustand.art; aus.ab0 = ab();
      let tempoMax = 0, t = 0;
      for (; t < 30 && V.zustand.art === 'kommt'; t += 0.1) { s.simuliere(0.1); tempoMax = Math.max(tempoMax, pz.tempo); }
      s.simuliere(2);
      aus.sek = t; aus.tempoMax = tempoMax; aus.ab1 = ab(); aus.steht = pz.tempo < 0.2; aus.kam = V.zustand.kam;
      // gleich noch einmal: Es steht schon da
      s.simuliere(3); aus.nah = e.pfeife();
      // außer Hörweite
      s.setzePferd(-60, 160, 0, false); s.simuliere(3); aus.fern = e.pfeife();
      // kein freier Weg: tiefes Wasser zwischen Pferd und Figur (Teich)
      let tief = null;
      for (let i = 0; i < 60 && !tief; i++) { const x = -99 - i * 0.78, zz = 77 + i * 0.63; if (s.gelaende.wassertiefe(x, zz) > 1.3) tief = { x, z: zz, i }; }
      if (tief) {
        let jenseits = null;
        for (let i = tief.i; i < 140 && !jenseits; i++) { const x = -99 - i * 0.78, zz = 77 + i * 0.63; if (s.gelaende.wassertiefe(x, zz) <= 0 && V.stelleFrei(x, zz)) jenseits = { x: x - 1.5, z: zz + 1.2 }; }
        aus.jenseits = !!jenseits;
        if (jenseits) { T.stelle(-99, 77, 0); s.setzePferd(jenseits.x, jenseits.z, 0, false); s.simuliere(3); aus.weite = ab(); aus.weg = e.pfeife(); aus.bleibt = V.zustand.art !== 'kommt'; }
      }
      V.zustand.an = false;
      return aus;
    });
    pruefe('Knopf „Pfiff“ erscheint zu Fuß, wenn das Pferd entfernt steht; er löst bei der Berührung aus', knopf.sichtbar && knopf.text === 'Pfiff' && knopf.h >= 34 && ruf.pfiffe === 1 && ruf.ton === 1, `${Math.round(knopf.b)} × ${Math.round(knopf.h)}`);
    pruefe('Pfiff in Hörweite bei freiem Weg: Das Pferd kommt im Trab und bleibt kurz vor der Figur stehen', ruf.ergebnis === 'ok' && ruf.art === 'kommt' && ruf.tempoMax > 3 && ruf.tempoMax < 6 && ruf.ab1 < 4.6 && ruf.ab1 > 1.5 && ruf.steht && ruf.kam, `${ruf.ab0.toFixed(1)} m → ${ruf.ab1.toFixed(1)} m in ${ruf.sek.toFixed(1)} s, bis ${ruf.tempoMax.toFixed(1)} m/s`);
    pruefe('Steht es schon da, außer Hörweite oder liegt tiefes Wasser dazwischen, kommt es nicht', ruf.nah === 'nah' && ruf.fern === 'fern' && ruf.jenseits && ruf.weg === 'weg' && ruf.bleibt, `nah: ${ruf.nah}, fern: ${ruf.fern}, Teich (${ruf.weite && ruf.weite.toFixed(0)} m): ${ruf.weg}`);

    const bind = await z(seite, () => {
      const s = window.__spiel, T = window.T, e = s.erweiterungen.pferdruf, V = s.pferd.verhalten, pz = s.pferd.zustand, f = s.f, aus = {};
      const b = e.balken[0]; aus.balken = e.balken.length;
      aus.platzFrei = V.stelleFrei(b.platz.x, b.platz.z);
      // Pferd einige Meter vor dem Balken abstellen, Figur an den Balken
      s.setzePferd(b.platz.x + b.nx * 2.2 + b.nz * 1.5, b.platz.z + b.nz * 2.2 - b.nx * 1.5, Math.atan2(-b.nx, -b.nz) + 0.9, false);
      V.zustand.an = true;
      T.stelle(b.anker.x + b.nz * 0.8, b.anker.z - b.nx * 0.8, Math.atan2(b.x - b.anker.x, b.z - b.anker.z));
      aus.ziel = T.warteAuf(b.id, 3); aus.text = T.text();
      T.lauf(6); aus.gebunden = e.gebunden === b && V.zustand.angebunden;
      let t = 0; for (; t < 20 && !V.zustand.steht; t += 0.1) s.simuliere(0.1);
      aus.sek = t; aus.steht = V.zustand.steht; aus.amPlatz = Math.hypot(pz.pos.x - b.platz.x, pz.pos.z - b.platz.z);
      aus.zumBalken = Math.abs(((Math.atan2(b.x - pz.pos.x, b.z - pz.pos.z) - pz.gier + Math.PI * 3) % (Math.PI * 2)) - Math.PI);
      const x0 = pz.pos.x, z0 = pz.pos.z; s.simuliere(40); aus.wandert = Math.hypot(pz.pos.x - x0, pz.pos.z - z0);
      aus.pfiff = (T.stelle(b.x + b.nx * 12, b.z + b.nz * 12, 0), s.simuliere(3), e.pfeife());
      // Spielstand
      const code = s.speicher.exportiere(s.standDaten());
      s.neuesSpiel(); s.simuliere(0.2); aus.neu = !e.gebunden && !V.zustand.angebunden;
      s.wendeStandAn(s.speicher.importiere(code)); s.simuliere(0.3); aus.geladen = e.gebunden === b && V.zustand.angebunden && V.zustand.steht;
      s.einstellungen.hinweise = false; s.ui.verbergeHinweis();
      T.stelle(b.anker.x + b.nz * 0.5, b.anker.z - b.nx * 0.5 + 0.2, Math.atan2(b.x - b.anker.x, b.z - b.anker.z)); s.kam.zustand.gier = Math.atan2(b.x - s.f.pos.x, b.z - s.f.pos.z) + 0.5; s.kam.zustand.neigung = -0.18;
      return aus;
    });
    await aufnahme(seite, 'x9-10-pferd-balken');
    await aufnahme(seite, 'x9-11-pferd-balken-hoch', 'hoch');
    const los = await z(seite, () => {
      const s = window.__spiel, T = window.T, e = s.erweiterungen.pferdruf, V = s.pferd.verhalten, pz = s.pferd.zustand, aus = {};
      const b = e.balken[0];
      aus.strick = e.strick[0].visible && e.strick[0].scale.z > 0.2;
      // füttern: Das Pferd senkt den Kopf zur Hand
      T.gib('apfel');
      // (von der Seite, die dem Knoten abgewandt ist)
      { const sx = -b.nz, sz = b.nx, x = pz.pos.x + sx * 1.35 - b.nx * 0.5, zz = pz.pos.z + sz * 1.35 - b.nz * 0.5; T.stelle(x, zz, Math.atan2(pz.pos.x - x, pz.pos.z - zz)); }
      aus.kandidat = T.kandidat();
      aus.tierZiel = T.warteAuf('tier-pferd', 3); aus.tierText = T.text();
      s.aktion('aktion'); let tief = 0; for (let t = 0; t < 6 && s.interaktion.aktiv; t += 1 / 60) { s.simuliere(1 / 60); tief = Math.max(tief, V.zustand.kopfTief); }
      aus.kopfTief = tief; aus.apfel = T.hat('apfel');
      // losbinden am Balken
      T.stelle(b.anker.x + b.nz * 0.8, b.anker.z - b.nx * 0.8, Math.atan2(b.x - b.anker.x, b.z - b.anker.z));
      aus.losZiel = T.warteAuf(b.id, 3); aus.losText = T.text();
      T.lauf(6); aus.los = !e.gebunden && !V.zustand.angebunden;
      s.simuliere(1.5);
      // wieder anbinden, dann aufsitzen: Das bindet los
      T.warteAuf(b.id, 3); T.lauf(6); aus.wieder = e.gebunden === b;
      T.stelle(pz.pos.x + Math.cos(pz.gier) * 1.2, pz.pos.z - Math.sin(pz.gier) * 1.2, pz.gier - Math.PI / 2); s.simuliere(0.3);
      s.aktion('pferd'); for (let t = 0; t < 8 && s.reiten.zustand.zustand !== 'reitet'; t += 0.1) s.simuliere(0.1);
      aus.reitet = s.reiten.zustand.zustand === 'reitet'; aus.losBeimAufsitzen = !e.gebunden && !V.zustand.angebunden;
      s.setzePferd(60, 60, 0, false); V.zustand.an = false; T.stelle(-60, 40, 0);
      return aus;
    });
    pruefe('Am Anbindebalken im Dorf: „Pferd anbinden“; das Pferd geht an seinen Standplatz, wendet sich zum Balken und bleibt stehen', bind.balken === 1 && bind.platzFrei && bind.ziel && bind.text === 'Pferd anbinden' && bind.gebunden && bind.steht && bind.amPlatz < 1.0 && bind.zumBalken < 0.8 && bind.wandert < 0.3, `nach ${bind.sek.toFixed(1)} s, ${bind.amPlatz.toFixed(2)} m vom Platz, Winkel ${bind.zumBalken.toFixed(2)}, wandert ${bind.wandert.toFixed(2)} m`);
    pruefe('Angebunden kommt es auf den Pfiff nicht; ein Strick führt vom Balken zum Halfter', bind.pfiff === 'angebunden' && los.strick);
    pruefe('Spielstand: „angebunden“ bleibt erhalten; ein neues Spiel beginnt ohne', bind.neu && bind.geladen);
    pruefe('Füttern mit einem Apfel: Das Pferd senkt den Kopf zur Hand', los.tierZiel && los.tierText === 'Apfel geben' && los.kopfTief > 0.2 && los.apfel === 0, `Kopf ${los.kopfTief.toFixed(2)}, Ziel ${los.kandidat}`);
    pruefe('„Pferd losbinden“ am Balken; wer aufsitzt, bindet es dabei los', los.losZiel && los.losText === 'Pferd losbinden' && los.los && los.wieder && los.reitet && los.losBeimAufsitzen, JSON.stringify(los));
  }

  // ----- Angeln und Braten -----
  if (will('angeln')) {
    console.log('\n— Angeln und Braten —');
    const an = await z(seite, () => {
      const s = window.__spiel, T = window.T, e = s.erweiterungen.angeln, aus = {};
      s.erweiterungen.lagerfeuer.neu(); T.leere(); s.tageslauf.setzeStunden(11); s.wetter.halteFest('sonne'); s.setzeUmweltSofort(); s.setzePferd(60, 60, 0, false);
      // die Angel liegt im Dorf: aufheben
      const a1 = s.dorf.sachen.find((q) => q.id === 's-angel1'); aus.liegt = !!a1 && s.dorf.sachen.some((q) => q.id === 's-angel2');
      T.stelle(a1.x + 0.8, a1.z + 0.3, Math.atan2(-0.8, -0.3)); aus.aufZiel = T.warteAuf('s-angel1', 3); aus.aufText = T.text(); T.lauf(5); aus.angel = T.hat('angel');
      // Ufer des Teichs suchen: letzte trockene Stelle auf dem Weg zur Teichmitte, von der aus Wasser in Wurfweite liegt
      const t = s.gelaende.teiche[0], g = Math.atan2(t.x + 99, t.z - 77);
      T.ufer = (ohne) => { for (let i = 0; i < 80; i++) { const x = -99 + Math.sin(g) * i * 0.4, zz = 77 + Math.cos(g) * i * 0.4; if (s.gelaende.wassertiefe(x + Math.sin(g) * 0.8, zz + Math.cos(g) * 0.8) > 0.05) { T.stelle(x, zz, g); return true; } } return false; };
      aus.ufer = T.ufer();
      s.inventar.gib('angel'); s.simuliere(0.5); aus.ohneAngel = T.kandidat();
      T.gib('angel'); aus.ziel = T.warteAuf('angeln', 3); aus.text = T.text(); aus.wo = e.stelle && e.stelle.wo;
      // auswerfen, warten, Biss, anschlagen
      e.pruefung.warte = 2; e.pruefung.art = 'hecht';
      const p0 = e.ton.zaehler.platsch;
      s.aktion('aktion'); T.weiter(6, () => T.phase() === 'warten'); s.simuliere(0.05);
      aus.warten = T.phase() === 'warten' && T.text() === 'Einholen'; aus.platschWurf = e.ton.zaehler.platsch - p0;
      return aus;
    });
    await z(seite, () => { const s = window.__spiel; s.kam.zustand.gier = s.f.gier + 0.9; s.kam.zustand.neigung = -0.16; });
    await aufnahme(seite, 'x9-20-angeln-warten');
    await aufnahme(seite, 'x9-21-angeln-hoch', 'hoch');
    const fang = await z(seite, () => {
      const s = window.__spiel, T = window.T, e = s.erweiterungen.angeln, aus = {};
      T.weiter(8, () => T.phase() === 'biss'); s.simuliere(0.05);
      aus.biss = T.phase() === 'biss' && T.text() === 'Anschlagen'; aus.tauch = e.lauf && e.lauf.tauch;
      s.aktion('aktion'); T.weiter(8);
      aus.fisch = T.hat('fisch'); aus.faenge = JSON.stringify(e.zustand.faenge); aus.fertig = !s.interaktion.aktiv;
      // zu spät: Der Köder ist weg, es geht weiter; „Einholen“ beendet ohne Fang
      e.pruefung.warte = 1; T.warteAuf('angeln', 3);
      s.aktion('aktion'); T.weiter(8, () => T.phase() === 'biss'); s.simuliere(1.3);
      aus.verpasst = e.zustand.verpasst === 1 && T.phase() === 'warten'; s.simuliere(0.3);
      s.aktion('aktion'); T.weiter(4); aus.eingeholt = !s.interaktion.aktiv && T.hat('fisch') === 1;
      // Abbruch mit dem Stick
      e.pruefung.warte = 30; T.warteAuf('angeln', 3);
      s.aktion('aktion'); T.weiter(6, () => T.phase() === 'warten'); s.simuliere(0.6);
      s.simuliere(1.6, { y: -1 }); s.simuliere(0.5);
      aus.stickAbbruch = !s.interaktion.aktiv && T.hat('fisch') === 1;
      // Tageszeit und Wetter: Wartezeit und Arten
      e.pruefung.warte = null; e.pruefung.art = null;
      const mittel = () => { let n = 0; for (let i = 0; i < 300; i++) n += e.wartezeit(); return n / 300; };
      const anteil = (wo, ids) => { let n = 0; for (let i = 0; i < 400; i++) if (ids.includes(e.waehleFisch(wo).id)) n++; return n / 400; };
      aus.tag = mittel(); aus.tagWeiss = anteil('teich', ['rotauge', 'barsch']); aus.tagAal = anteil('teich', ['aal']);
      s.tageslauf.setzeStunden(19.5); aus.daemmerung = mittel();
      s.tageslauf.setzeStunden(23.5); aus.nacht = mittel(); aus.nachtAal = anteil('teich', ['aal', 'schleie']); aus.bedNacht = e.bedingungen().nacht;
      s.tageslauf.setzeStunden(11); s.wetter.halteFest('regen'); for (let i = 0; i < 40 && !e.bedingungen().regen; i++) s.simuliere(0.5);
      aus.bedRegen = e.bedingungen().regen; aus.regen = mittel(); aus.regenBarsch = anteil('teich', ['barsch']);
      s.wetter.halteFest('sonne'); s.setzeUmweltSofort();
      aus.tagBarsch = (s.simuliere(0.5), 0);
      // am Bach
      let bach = null;
      for (let i = 0; i < 60 && !bach; i++) { const x = 104 + i * 0.3, zz = 18; T.stelle(x, zz, Math.PI / 2); const q = e.sucheWasser(); if (q && q.wo === 'bach') bach = q; }
      aus.bach = !!bach; aus.bachArten = [...new Set(Array.from({ length: 80 }, () => e.waehleFisch('bach').id))].sort().join(',');
      return aus;
    });
    pruefe('Die Angel liegt im Dorf (und am Teich) und lässt sich aufheben', an.liegt && an.aufZiel && an.aufText === 'Angel aufheben' && an.angel === 1);
    pruefe('Am Ufer mit der Angel: „Angel auswerfen“ (ohne Angel nicht); auswerfen, der Schwimmer platscht, „Einholen“ steht bereit', an.ufer && an.ohneAngel !== 'angeln' && an.ziel && an.text === 'Angel auswerfen' && an.wo === 'teich' && an.warten && an.platschWurf === 1, `ohne Angel: ${an.ohneAngel}, Gewässer: ${an.wo}`);
    pruefe('Biss: Der Schwimmer taucht ab, das Bedienelement heißt „Anschlagen“; rechtzeitig gedrückt kommt der Fisch ins Inventar', fang.biss && fang.tauch === 1 && fang.fisch === 1 && fang.faenge === '{"hecht":1}' && fang.fertig, fang.faenge);
    pruefe('Zu spät angeschlagen: Der Köder ist weg, es geht weiter; „Einholen“ und der Stick beenden ohne Fang', fang.verpasst && fang.eingeholt && fang.stickAbbruch);
    pruefe('In der Dämmerung beißt es schneller, nachts langsamer und mit anderen Arten (Aal, Schleie), bei Regen schneller', fang.daemmerung < fang.tag * 0.75 && fang.nacht > fang.tag * 1.25 && fang.bedNacht && fang.tagWeiss > 0.55 && fang.tagAal < 0.1 && fang.nachtAal > 0.6 && fang.bedRegen && fang.regen < fang.tag * 0.85, `Tag ${fang.tag.toFixed(1)} s, Dämmerung ${fang.daemmerung.toFixed(1)} s, Nacht ${fang.nacht.toFixed(1)} s, Regen ${fang.regen.toFixed(1)} s; Aal und Schleie nachts ${(fang.nachtAal * 100).toFixed(0)} %`);
    pruefe('Am Bach lässt sich angeln; dort beißen andere Arten', fang.bach && /forelle/.test(fang.bachArten) && !/hecht|rotauge/.test(fang.bachArten), fang.bachArten);

    const brat = await z(seite, () => {
      const s = window.__spiel, T = window.T, e = s.erweiterungen.angeln, lf = s.erweiterungen.lagerfeuer, aus = {};
      T.gib('fisch'); T.freieStelle(-52, 30);
      const q = lf.lege(s.f.pos.x + 1.3, s.f.pos.z, 0, 'brennt', s.tageslauf.zustand.stunden + 4);
      T.stelle(q.x - 1.3, q.z, Math.PI / 2);
      aus.ziel = T.warteAuf('braten', 3); aus.text = T.text();
      // Abbruch: Der Fisch bleibt roh
      s.aktion('aktion'); T.weiter(4, () => T.phase() === 'braten'); s.simuliere(1.2); aus.aufhoeren = T.text(); s.aktion('aktion'); T.weiter(4);
      aus.roh = T.hat('fisch') === 2 && T.hat('bratfisch') === 0 && !s.interaktion.aktiv;
      T.warteAuf('braten', 3); s.aktion('aktion'); T.weiter(4, () => T.phase() === 'braten'); s.simuliere(2.5);
      return aus;
    });
    await z(seite, () => { const s = window.__spiel; s.kam.zustand.gier = s.f.gier + 1.1; s.kam.zustand.neigung = -0.2; });
    await aufnahme(seite, 'x9-22-braten');
    const essen = await z(seite, () => {
      const s = window.__spiel, T = window.T, e = s.erweiterungen.angeln, aus = {};
      T.weiter(10); aus.gar = T.hat('fisch') === 1 && T.hat('bratfisch') === 1 && e.zustand.gebraten === 1;
      // am Herd im Haus geht es auch (Feuerstelle des Dorfs)
      const hf = s.dorf.feuer.find((q) => q.innen);
      for (let i = 0; i < 8 && !aus.herd; i++) { const w = i * 0.785, x = hf.x + Math.sin(w) * 1.2, zz = hf.z + Math.cos(w) * 1.2; if (s.physik.blockiert(x, zz, hf.y - 0.3, 0.3) || !s.dorf.innen(x, zz)) continue; s.setzeFigur(x, zz, w + Math.PI, hf.y - 0.5); s.kam.zustand.gier = w + Math.PI; s.simuliere(0.3); aus.herd = T.warteAuf('braten', 2); }
      // essen: Die Ausdauer erholt sich schneller (Etappe E8)
      const a = s.erweiterungen.auftraege, satt0 = a.zustand.satt;
      s.aktion('essen', 'bratfisch'); aus.gegessen = T.hat('bratfisch') === 0 && a.zustand.satt > satt0 + 300;
      // Spielstand
      const vor = JSON.stringify(e.lies()), code = s.speicher.exportiere(s.standDaten());
      s.neuesSpiel(); s.simuliere(0.2); aus.neu = e.zustand.gesamt === 0 && T.hat('fisch') === 0;
      s.wendeStandAn(s.speicher.importiere(code)); s.simuliere(0.3); aus.gleich = JSON.stringify(e.lies()) === vor && T.hat('fisch') === 1 && T.hat('angel') === 1;
      s.einstellungen.hinweise = false; s.ui.verbergeHinweis(); s.pferd.verhalten.zustand.an = false;
      return aus;
    });
    pruefe('Am Feuer: „Fisch braten“; wer aufhört, behält den rohen Fisch', brat.ziel && brat.text === 'Fisch braten' && brat.aufhoeren === 'Aufhören' && brat.roh);
    pruefe('Nach einigen Sekunden ist der Fisch gar; er lässt sich essen (Ausdauer erholt sich schneller); auch am Herd im Haus', essen.gar && essen.herd && essen.gegessen, JSON.stringify(essen));
    pruefe('Spielstand: Fänge und Inventar bleiben erhalten; ein neues Spiel beginnt ohne', essen.neu && essen.gleich);
  }

  // ----- Mühlespiel -----
  if (will('muehle')) {
    console.log('\n— Mühlespiel —');
    const zumTisch = () => { const s = window.__spiel, T = window.T, e = s.erweiterungen.muehle; T.stelle(e.sitz.x + 0.9, e.sitz.z - 0.5, Math.atan2(-0.9, 0.5)); return T.warteAuf('muehle', 4); };
    const m1 = await z(seite, (zumTisch) => {
      const s = window.__spiel, T = window.T, e = s.erweiterungen.muehle, R = e.regeln, aus = {};
      T.zumTisch = new Function(`return (${zumTisch})()`);
      s.erweiterungen.lagerfeuer.neu(); T.leere(); s.tageslauf.setzeStunden(11); s.wetter.halteFest('sonne'); s.setzeUmweltSofort(); s.fackel.setze(false);
      s.erweiterungen.auftraege.zustand.pf = 2;
      // Regeln: 24 Punkte, 16 Mühlen, Mühle schließen erlaubt das Nehmen, weniger als drei Steine verliert
      const p = R.neuePartie(1); aus.muehlen = R.MUEHLEN.length; aus.kanten = R.NACHBARN.reduce((n, a) => n + a.length, 0) / 2;
      R.ziehe(p, { von: -1, nach: 0 }); R.ziehe(p, { von: -1, nach: 8 }); R.ziehe(p, { von: -1, nach: 1 }); R.ziehe(p, { von: -1, nach: 9 });
      aus.muehle = R.ziehe(p, { von: -1, nach: 2 }); aus.nimmt = p.nimmt && p.am === 1; aus.falsch = R.nimm(p, 0); aus.nimm = R.nimm(p, 8) && p.feld[8] === 0 && p.am === 2;
      aus.unzulaessig = R.ziehe(p, { von: -1, nach: 0 });
      aus.gegnerDa = e.gegnerDa(); aus.ziel = T.zumTisch(); aus.text = T.text();
      s.aktion('aktion'); T.weiter(6, () => T.phase() === 'spiel'); s.simuliere(0.2);
      aus.sitzt = T.phase() === 'spiel' && s.f.pos.y - s.f.sichtY > 0.2; aus.modus = e.modus; aus.textSitz = T.text();
      return aus;
    }, zumTisch.toString());
    await warte(600);
    const feld1 = await z(seite, () => {
      const f = document.querySelector('#muehle'), r = f.getBoundingClientRect(), k = [...f.querySelectorAll('.knoepfe button')];
      return { sichtbar: !f.classList.contains('versteckt'), knoepfe: k.map((b) => b.textContent).join('|'), hoehe: Math.min(...k.map((b) => b.getBoundingClientRect().height)), imBild: r.left >= 0 && r.top >= 0 && r.right <= innerWidth && r.bottom <= innerHeight, status: f.querySelector('.status').textContent };
    });
    await seite.dispatchEvent('#muehle .knoepfe button:nth-child(1)', 'pointerdown');
    await warte(300);
    await seite.dispatchEvent('#muehle .punkt[data-i="0"]', 'pointerdown');
    await warte(300);
    const m2 = await z(seite, () => {
      const s = window.__spiel, e = s.erweiterungen.muehle, p = e.partie, aus = {};
      aus.pf = s.erweiterungen.auftraege.zustand.pf; aus.einsatz = e.einsatz; aus.gesetzt = p && p.feld[0] === 1 && p.hand[1] === 8; aus.amGegner = p && p.am === 2;
      aus.klick = e.ton.zaehler.stein;
      for (let t = 0; t < 6 && p.am === 2; t += 0.1) s.simuliere(0.1);
      aus.gegnerSetzt = e.regeln.zahl(p, 2) === 1 && p.am === 1;
      const pt = [...document.querySelectorAll('#muehle .punkt')].map((b) => b.getBoundingClientRect());
      aus.punkte = pt.length; aus.punktMin = Math.min(...pt.map((r) => Math.min(r.width, r.height)));
      // kleinster Abstand zweier Punktmitten gegen die Größe der Tippfläche (keine Überlappung)
      let nah = Infinity; for (let i = 0; i < pt.length; i++) for (let j = i + 1; j < pt.length; j++) nah = Math.min(nah, Math.hypot(pt[i].left - pt[j].left, pt[i].top - pt[j].top));
      aus.abstand = nah;
      return aus;
    });
    await aufnahme(seite, 'x9-30-muehle');
    const m3 = await z(seite, () => {
      const s = window.__spiel, T = window.T, e = s.erweiterungen.muehle, R = e.regeln, g = s.erweiterungen.auftraege.zustand, aus = {};
      // Stellung kurz vor dem Sieg: Der Spieler schließt mit 3 → 2 die Mühle 0-1-2 und nimmt einen der drei letzten Steine
      const p = e.partie; p.feld.fill(0); for (const i of [0, 1, 3, 20]) p.feld[i] = 1; for (const i of [10, 12, 22]) p.feld[i] = 2; p.hand[1] = 0; p.hand[2] = 0; p.am = 1; p.nimmt = false;
      aus.falscherZug = e.tippe(5);                      // leerer Punkt ohne gewählten Stein
      e.tippe(3); aus.gewaehlt = e.gewaehlt === 3; aus.zielMarke = document.querySelector('#muehle .punkt[data-i="2"]').classList.contains('ziel');
      aus.weit = e.tippe(13);                            // kein Nachbar: unzulässig
      e.tippe(2); aus.nimmt = p.nimmt; aus.status = document.querySelector('#muehle .status').textContent;
      aus.eigenen = e.tippe(0);
      e.tippe(10);
      aus.sieger = p.sieger; aus.modus = e.modus; aus.pf = g.pf; aus.siege = e.zustand.siege; aus.schluss = document.querySelector('#muehle .status').textContent;
      // noch eine Partie ohne Einsatz: Der Gegner beginnt, schließt eine Mühle und nimmt einen Stein
      e.beginne(0); const q = e.partie; aus.beginnt = q.am === 2;
      q.feld.fill(0); for (const i of [8, 9]) q.feld[i] = 2; for (const i of [0, 2, 4]) q.feld[i] = 1; q.hand[1] = 6; q.hand[2] = 7; q.am = 2;
      e.setzeZufall(() => 0.99);
      for (let t = 0; t < 8 && !(q.am === 1 && !q.nimmt); t += 0.1) s.simuliere(0.1);
      aus.gegnerMuehle = q.feld[10] === 2 && R.zahl(q, 1) === 2 && q.am === 1;
      // aufgeben über das Bedienelement: Feld zu, Figur steht auf
      aus.textPartie = T.text();
      const n0 = e.zustand.niederlagen;
      s.aktion('aktion'); T.weiter(5);
      aus.aufgegeben = e.modus === 'aus' && e.zustand.niederlagen === n0 + 1 && !s.interaktion.aktiv && document.querySelector('#muehle').classList.contains('versteckt');
      // um einen Pfennig verlieren (aufgeben nach dem ersten Stein): Der Einsatz ist weg; ohne Pfennig kein Einsatz
      g.pf = 1; T.zumTisch(); s.aktion('aktion'); T.weiter(6, () => T.phase() === 'spiel'); s.simuliere(0.2);
      e.beginne(1); e.partie.am = 1; e.tippe(5); s.aktion('aktion'); T.weiter(5); aus.pfWeg = g.pf === 0;
      T.zumTisch(); s.aktion('aktion'); T.weiter(6, () => T.phase() === 'spiel'); s.simuliere(0.2);
      aus.gesperrt = document.querySelector('#muehle .knoepfe button').disabled; e.beginne(1); aus.keinePartie = e.modus === 'wahl';
      // aufstehen ohne Partie
      const k = [...document.querySelectorAll('#muehle .knoepfe button')].find((b2) => b2.textContent === 'Aufstehen'); k.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, cancelable: true }));
      T.weiter(5); aus.aufgestanden = !s.interaktion.aktiv && e.modus === 'aus';
      // Spielstand
      const vor = JSON.stringify(e.lies()), code = s.speicher.exportiere(s.standDaten());
      s.neuesSpiel(); s.simuliere(0.2); aus.neu = e.zustand.partien === 0;
      s.wendeStandAn(s.speicher.importiere(code)); s.simuliere(0.3); aus.gleich = JSON.stringify(e.lies()) === vor; aus.partien = e.zustand.partien;
      s.einstellungen.hinweise = false; s.ui.verbergeHinweis(); s.pferd.verhalten.zustand.an = false;
      return aus;
    });
    pruefe('Regeln: 24 Punkte mit 32 Verbindungen, 16 Mühlen; eine Mühle erlaubt das Nehmen eines gegnerischen Steins; unzulässige Züge werden abgewiesen', m1.muehlen === 16 && m1.kanten === 32 && m1.muehle === 'muehle' && m1.nimmt && !m1.falsch && m1.nimm && m1.unzulaessig === null);
    pruefe('Am Spieltisch neben dem Bauern: „Mühle spielen“; die Figur setzt sich, das Brett erscheint', m1.gegnerDa && m1.ziel && m1.text === 'Mühle spielen' && m1.sitzt && m1.modus === 'wahl' && m1.textSitz === 'Aufstehen' && feld1.sichtbar && feld1.imBild, `Knöpfe: ${feld1.knoepfe}`);
    pruefe('Einsatz: „Um 1 Pfennig“ oder „Ohne Einsatz“; Knöpfe mindestens 44 Bildpunkte hoch', /^Um 1 Pfennig\|Ohne Einsatz\|Aufstehen$/.test(feld1.knoepfe) && feld1.hoehe >= 44 && m2.pf === 1 && m2.einsatz === 1, `Höhe ${Math.round(feld1.hoehe)}, ${m2.pf} Pfennig übrig`);
    pruefe('Antippen eines Punkts setzt einen Stein (löst bei der Berührung aus); der Gegner antwortet nach kurzer Bedenkzeit', m2.gesetzt && m2.amGegner && m2.klick >= 1 && m2.gegnerSetzt);
    pruefe('Brett: 24 Tippflächen, jede mindestens 44 Bildpunkte, ohne Überlappung', m2.punkte === 24 && m2.punktMin >= 44 && m2.abstand >= m2.punktMin, `${Math.round(m2.punktMin)} Bildpunkte, Abstand ${Math.round(m2.abstand)}`);
    pruefe('Ziehen: Stein antippen (Ziele werden markiert), Nachbarpunkt antippen; Mühle, Stein nehmen, Sieg; der Einsatz kommt doppelt zurück', !m3.falscherZug && m3.gewaehlt && m3.zielMarke && !m3.weit && m3.nimmt && /Mühle/.test(m3.status) && !m3.eigenen && m3.sieger === 1 && m3.modus === 'ende' && m3.pf === 3 && m3.siege === 1, `„${m3.schluss}“`);
    pruefe('Der Gegner schließt eine offene Mühle und nimmt einen Stein; in der nächsten Partie beginnt er', m3.beginnt && m3.gegnerMuehle);
    pruefe('Jederzeit abbrechbar: „Aufgeben“ beendet die Partie (Einsatz verloren), „Aufstehen“ ohne Partie kostet nichts; ohne Pfennig kein Einsatz', m3.textPartie === 'Aufgeben' && m3.aufgegeben && m3.pfWeg && m3.gesperrt && m3.keinePartie && m3.aufgestanden, JSON.stringify({ t: m3.textPartie, a: m3.aufgegeben, pf: m3.pfWeg, g: m3.gesperrt, k: m3.keinePartie, s: m3.aufgestanden }));
    pruefe('Spielstand: Zahl der Partien und Siege; ein neues Spiel beginnt ohne', m3.neu && m3.gleich && m3.partien >= 3, `${m3.partien} Partien`);
  }

  // ----- Glocke läuten -----
  if (will('glocke')) {
    console.log('\n— Glocke läuten —');
    const g1 = await z(seite, () => {
      const s = window.__spiel, T = window.T, e = s.erweiterungen.gelaeut, kl = s.erweiterungen.klang, aus = {};
      s.tageslauf.setzeStunden(11); s.setzeUmweltSofort(); kl.glocke.rest = 0;
      T.stelle(e.stand.x + (e.stand.x - e.unten.x) * 1.5 + 0.3, e.stand.z + (e.stand.z - e.unten.z) * 1.5 + 0.3, Math.atan2(e.unten.x - e.stand.x, e.unten.z - e.stand.z));
      aus.ziel = T.warteAuf('glockenseil', 4); aus.text = T.text();
      const n0 = kl.zaehler.glocke;
      s.aktion('aktion'); T.weiter(6, () => T.phase() === 'ziehen'); s.simuliere(0.1);
      aus.laeutet = kl.glocke.rest > 0; aus.textZug = T.text();
      let zugMax = 0; for (let t = 0; t < 3; t += 1 / 30) { s.simuliere(1 / 30); zugMax = Math.max(zugMax, e.zug); }
      aus.zugMax = zugMax; aus.schlaege = kl.zaehler.glocke - n0; aus.seilTon = e.ton.zaehler.seil;
      return aus;
    });
    await z(seite, () => { const s = window.__spiel; s.kam.zustand.gier = s.f.gier + 0.7; s.kam.zustand.neigung = 0.12; });
    await aufnahme(seite, 'x9-40-glocke');
    const g2 = await z(seite, () => {
      const s = window.__spiel, T = window.T, e = s.erweiterungen.gelaeut, kl = s.erweiterungen.klang, aus = {};
      const nah = s.bewohner.liste.filter((b) => b.sichtbar !== false && Math.hypot(b.pos.x - e.unten.x, b.pos.z - e.unten.z) < 55);
      aus.bewohner = nah.length; aus.sehenHer = nah.filter((b) => e.blickfehler(b) < 0.35 || Math.abs(b.modell.kopf.rotation.y) > 1.0).length;
      // aufhören: Die Glocke klingt mit wenigen Schlägen aus
      const n1 = kl.zaehler.glocke;
      if (s.interaktion.aktiv) { s.aktion('aktion'); T.weiter(4); }
      aus.frei = !s.interaktion.aktiv; aus.rest = kl.glocke.rest;
      s.simuliere(6); aus.ausklang = kl.zaehler.glocke - n1; aus.still = kl.glocke.rest === 0; aus.seilOben = e.zug === 0;
      // bis zum Ende ziehen
      T.warteAuf('glockenseil', 4); const n2 = kl.zaehler.glocke; s.aktion('aktion'); T.weiter(20); s.simuliere(4);
      aus.voll = kl.zaehler.glocke - n2; aus.gelaeutet = e.zustand.gelaeutet;
      return aus;
    });
    pruefe('Im Chor der Kirche (Etappe M6, vorher am Portal der Kapelle): „Glocke läuten“; die Figur zieht im Takt am Seil, die Glocke schlägt', g1.ziel && g1.text === 'Glocke läuten' && g1.laeutet && g1.textZug === 'Aufhören' && g1.zugMax > 0.9 && g1.schlaege >= 3 && g1.seilTon >= 2, `${g1.schlaege} Schläge in 3 s`);
    pruefe('Die Bewohner in der Nähe sehen zur Kirche herüber', g2.bewohner >= 3 && g2.sehenHer >= g2.bewohner - 1, `${g2.sehenHer} von ${g2.bewohner}`);
    pruefe('Aufhören jederzeit: Die Glocke klingt mit wenigen Schlägen aus; wer bis zum Ende zieht, läutet zwölf Schläge', g2.frei && g2.rest <= 2 && g2.ausklang <= 2 && g2.still && g2.seilOben && g2.voll === 12 && g2.gelaeutet === 2, `Ausklang ${g2.ausklang}, voll ${g2.voll}`);
  }

  pruefe('keine Konsolenfehler', fehler.length === 0, fehler.slice(0, 3).join(' | '));
  await browser.close();

  // ======================= Tablet: Brettspiel und Knöpfe bei gehaltenem Stick =======================
  if (will('tablet')) {
    console.log('\n— Tablet: Mühlebrett und Bedienelemente bei gehaltenem Stick —');
    const t = await oeffne({ touch: true, breite: 1024, hoehe: 768, umwelt: true });
    const ts = t.seite, cdp = await t.kontext.newCDPSession(ts);
    const touch = (type, punkte) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: punkte.map(([x, y, id]) => ({ x, y, id })) });
    const mitte = (sel) => z(ts, (sel) => { const r = document.querySelector(sel).getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; }, sel);
    await ts.tap('#s-neu'); await ts.tap('#b-start');
    await z(ts, HILFEN);
    await z(ts, () => { const s = window.__spiel, T = window.T, e = s.erweiterungen.muehle; s.tageslauf.setzeStunden(11); s.setzeUmweltSofort(); T.stelle(e.sitz.x + 0.9, e.sitz.z - 0.5, Math.atan2(-0.9, 0.5)); T.warteAuf('muehle', 4); s.aktion('aktion'); T.weiter(6, () => T.phase() === 'spiel'); s.simuliere(0.2); });
    await warte(800);
    const tf = await z(ts, () => {
      const f = document.querySelector('#muehle'), r = f.getBoundingClientRect();
      const frei = ['#stick', '#k-springen', '#k-sprint', '#k-schleichen', '#k-aktion', '#k-fackel', '#k-sicht', '#k-menue', '#k-pfiff'].filter((q) => { const el = document.querySelector(q); if (!el) return false; const o = el.getBoundingClientRect(); return o.width && !(r.right < o.left || r.left > o.right || r.bottom < o.top || r.top > o.bottom); });
      const pt = [...f.querySelectorAll('.punkt')].map((b) => b.getBoundingClientRect()), kn = [...f.querySelectorAll('.knoepfe button')].map((b) => b.getBoundingClientRect());
      return { sichtbar: !f.classList.contains('versteckt'), verdeckt: frei.join(','), imBild: r.left >= 0 && r.top >= 0 && r.right <= innerWidth && r.bottom <= innerHeight, punkt: Math.min(...pt.map((q) => Math.min(q.width, q.height))), knopf: Math.min(...kn.map((q) => q.height)), aktion: document.querySelector('#k-aktion').textContent };
    });
    const st = await mitte('#stick'), k1 = await mitte('#muehle .knoepfe button:nth-child(2)');
    // Ein Finger ruht auf dem Stick, ein zweiter tippt „Ohne Einsatz“, ein dritter setzt einen Stein
    const gier0 = await z(ts, () => window.__spiel.kam.zustand.gier);
    await touch('touchStart', [[st[0], st[1], 1]]);
    await touch('touchStart', [[st[0], st[1], 1], [k1[0], k1[1], 2]]); await warte(60); await touch('touchMove', [[st[0], st[1], 1]]);
    await ts.waitForFunction(() => window.__spiel.erweiterungen.muehle.modus === 'spiel', null, { timeout: 20000 }).catch(() => {});
    const p5 = await mitte('#muehle .punkt[data-i="5"]');
    await touch('touchStart', [[st[0], st[1], 1], [p5[0], p5[1], 3]]); await warte(60); await touch('touchMove', [[st[0], st[1], 1]]);
    await ts.waitForFunction(() => { const p = window.__spiel.erweiterungen.muehle.partie; return p && p.feld[5] === 1; }, null, { timeout: 20000 }).catch(() => {});
    const tz = await z(ts, () => { const s = window.__spiel, e = s.erweiterungen.muehle, p = e.partie; return { modus: e.modus, stein: !!p && p.feld[5] === 1, finger: s.eingabe.stickFinger, gier: s.kam.zustand.gier, sitzt: s.interaktion.aktiv }; });
    await touch('touchEnd', []);
    await z(ts, () => { const s = window.__spiel; s.simuliere(3); });
    await warte(900);
    await ts.screenshot({ path: `${AUFNAHMEN}/x9-50-tablet-muehle.png` });
    pruefe('Tablet: Das Brett liegt im Bild und verdeckt weder Stick noch Knöpfe; Tippflächen und Knöpfe mindestens 44 Bildpunkte', tf.sichtbar && tf.imBild && tf.verdeckt === '' && tf.punkt >= 44 && tf.knopf >= 44 && tf.aktion === 'Aufstehen', `Punkt ${Math.round(tf.punkt)}, Knopf ${Math.round(tf.knopf)}, verdeckt: „${tf.verdeckt}“`);
    pruefe('Tablet: Knopf und Brettpunkt lösen bei der Berührung aus, während ein anderer Finger den Stick hält; die Figur bleibt sitzen, die Kamera dreht sich nicht', tz.modus === 'spiel' && tz.stein && tz.finger !== null && tz.sitzt && Math.abs(tz.gier - gier0) < 1e-6, JSON.stringify(tz));
    // Pfiff per Berührung
    await z(ts, () => { const s = window.__spiel, T = window.T; s.erweiterungen.muehle.schliesse(); T.weiter(4); T.stelle(-60, 40, 0); s.setzePferd(-60, 62, 0, false); s.simuliere(0.3); });
    await warte(700);
    const pk = await mitte('#k-pfiff');
    await ts.touchscreen.tap(pk[0], pk[1]);
    const tp = await z(ts, () => { const k = document.querySelector('#k-pfiff').getBoundingClientRect(); return { pfiffe: window.__spiel.erweiterungen.pferdruf.zustand.pfiffe, h: k.height, b: k.width }; });
    pruefe('Tablet: Der Knopf „Pfiff“ löst bei der Berührung aus', tp.pfiffe === 1 && tp.h >= 34, `${Math.round(tp.b)} × ${Math.round(tp.h)}`);
    pruefe('Tablet: keine Konsolenfehler', t.fehler.length === 0, t.fehler.slice(0, 3).join(' | '));
    await t.browser.close();
  }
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
