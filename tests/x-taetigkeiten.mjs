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
      T.weiter(8, () => T.phase() === 'funken');
      aus.geschichtet = e.liste.length === 1 && e.liste[0].zustand === 'geschichtet' && e.liste[0].scheite === 3; aus.textVor = T.text(); aus.holzVor = T.hat('holzscheit');
      return { ...aus, dorfFeuer };
    });
    await aufnahme(seite, 'x9-01-feuer-funken');
    const b = await z(seite, (dorfFeuer) => {
      const s = window.__spiel, T = window.T, e = s.erweiterungen.lagerfeuer, C = s.CONFIG.lagerfeuer, aus = {};
      T.weiter(8, () => T.phase() === 'anblasen');
      aus.schlaege = e.ton.zaehler.stahl;
      T.weiter(8);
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
    pruefe('Mit Holzscheit auf freier Wiese: Die Figur kniet und schichtet; bis zum Funken lässt es sich abbrechen, das Scheit bleibt', a.stelle.ok && a.laeuft && a.geschichtet && a.textVor === 'Abbrechen' && a.holzVor === 4, `Text „${a.textVor}“`);
    pruefe('Funken schlagen (vier Schläge), anblasen: Das Feuer brennt, ein Scheit ist verbraucht, Brenndauer nach Konfiguration', b.schlaege === 4 && b.brennt && b.holz === 3 && Math.abs(b.rest - 3) < 0.1, `${b.schlaege} Schläge, Rest ${b.rest.toFixed(2)} h`);
    pruefe('Es wärmt und trocknet wie die Feuerstellen des Dorfs (steht in deren Liste)', b.inDorfliste && b.waerme > 0.8 && b.nass < 0.8, `Wärme ${b.waerme.toFixed(2)} bei ${b.abstand.toFixed(2)} m, nass 0,8 → ${b.nass.toFixed(2)}`);
    pruefe('Die Fackel lässt sich am Lagerfeuer entzünden', b.fackelZiel && b.fackelText === 'Fackel entzünden' && b.fackel, `„${b.fackelText}“`);
    pruefe('Holz nachlegen (am Feuer und über das Inventar) verlängert die Brenndauer bis zur Höchstdauer', b.nachZiel && b.nachText === 'Holz nachlegen' && b.restNach > 5.5 && b.holzNach === 2 && b.restInv > 8.5 && b.holzInv === 1 && b.zahl === 1 && b.voll, `Rest ${b.restNach.toFixed(2)} → ${b.restInv.toFixed(2)} h`);

    // Nacht: Aufnahme, rasten am Feuer, niederbrennen, neu entfachen, zwei Feuer, Spielstand
    await z(seite, () => { const s = window.__spiel, q = s.erweiterungen.lagerfeuer.liste[0]; s.fackel.setze(false); s.tageslauf.setzeStunden(22.5); q.bis = 22.5 + 6; s.setzeUmweltSofort(); window.T.stelle(q.x - 2.4, q.z - 1.6, 0.9); s.kam.zustand.neigung = -0.12; });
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
      T.lauf(10); aus.neuBrennt = q.zustand === 'brennt' && T.hat('holzscheit') === 2;
      // Abbruch beim Anlegen eines zweiten Feuers: Schichtung verschwindet, Scheit bleibt
      T.stelle(q.x + 9, q.z + 2, 0.3);
      s.aktion('feuerAnlegen'); T.weiter(8, () => T.phase() === 'schichten'); s.simuliere(0.4); s.aktion('aktion'); T.weiter(3);
      aus.abgebrochen = e.liste.length === 1 && T.hat('holzscheit') === 2 && !s.interaktion.aktiv;
      // zweites und drittes Feuer: höchstens zwei zugleich
      s.aktion('feuerAnlegen'); T.weiter(10); aus.zwei = e.liste.length;
      T.stelle(q.x - 9, q.z + 3, 0.3); s.aktion('feuerAnlegen'); T.weiter(10); aus.drei = e.liste.length; aus.erstesWeg = !e.liste.includes(q);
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
    const e2 = await z(seite, () => { const s = window.__spiel, T = window.T, e = s.erweiterungen.lagerfeuer; const aus = { zu: !s.ui.menueOffen, laeuft: s.interaktion.aktiv && !s.spiel.pausiert }; T.weiter(10); aus.brennt = e.liste.length === 1 && e.liste[0].zustand === 'brennt'; return aus; });
    pruefe('Knopf „Feuer anlegen“ am Holzscheit im Inventar: schließt das Menü und beginnt den Ablauf', menue.knopf && menue.text === 'Feuer anlegen' && e2.zu && e2.laeuft && e2.brennt, `Knopf ${menue.knopf}, zu ${e2.zu}, läuft ${e2.laeuft}`);
    await aufnahme(seite, 'x9-05-feuer-tag');
  }

  pruefe('keine Konsolenfehler', fehler.length === 0, fehler.slice(0, 3).join(' | '));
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
