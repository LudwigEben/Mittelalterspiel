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
