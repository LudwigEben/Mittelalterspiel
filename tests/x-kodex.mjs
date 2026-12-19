// Browsertest der Etappe E7 (Kodex): Einträge mit Status und zulässiger Länge, Auslöser mehrerer Arten (Nähe, Haus
// betreten, Ding benutzt, Gegenstand aufgehoben, Gespräch, Wetter, Reiten, Nacht mit Fackel, Jahreszeit), Meldung
// (abschaltbar), Seite mit Rubriken und Zählern, Markierung neuer Einträge, Spielstand, Bedienung auf dem Tablet.
// Aufruf: npm run build && TEST_PORT=4180 node tests/x-kodex.mjs
import { starteServer, oeffne, warte, AUFNAHMEN } from './hilfe.mjs';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

fs.mkdirSync(AUFNAHMEN, { recursive: true });
const HIER = path.dirname(fileURLToPath(import.meta.url));
const HAUPTSPIEL = /VORVERSION4 = '(MAS4\.[^']+)'/.exec(fs.readFileSync(path.join(HIER, 'stufe4a.mjs'), 'utf8'))[1];
const ergebnisse = [];
function pruefe(name, ok, info = '') {
  ergebnisse.push({ name, ok: !!ok });
  console.log(`${ok ? '  ok   ' : 'FEHLER '} ${name}${info ? `  (${info})` : ''}`);
}
const z = (seite, fn, arg) => seite.evaluate(fn, arg);

// Hilfen im Browser (window.T)
const HILFEN = () => {
  const s = window.__spiel, e = s.erweiterungen.kodex;
  const T = window.T = {
    e,
    frei: (id) => !!e.zustand.frei[id],
    neu: (id) => !!e.zustand.neu[id],
    kandidat: () => (s.interaktion.zustand.kandidat ? s.interaktion.zustand.kandidat.id : null),
    warteAuf(id, max = 20) { for (let t = 0; t < max && T.kandidat() !== id; t += 0.25) s.simuliere(0.25); return T.kandidat() === id; },
    lauf(max = 8) { s.aktion('aktion'); let t = 0; for (; t < max && s.interaktion.aktiv; t += 1 / 60) s.simuliere(1 / 60); return t; },
    // rund um einen Punkt eine freie Stelle suchen, bis das Ziel das nächste ist
    stelleAn(id, x, zz, abstand = 1.3, y) {
      for (let i = 0; i < 8; i++) {
        const w = i * 0.8, px = x + Math.sin(w) * abstand, pz = zz + Math.cos(w) * abstand;
        if (s.physik.blockiert(px, pz, s.gelaende.hoehe(px, pz), 0.3)) continue;
        s.setzeFigur(px, pz, w + Math.PI, y); s.kam.zustand.gier = w + Math.PI;
        if (T.warteAuf(id, 1.5)) return true;
      }
      return false;
    },
    meldungen: () => [...document.querySelectorAll('.meldung.kodex')].map((m) => m.textContent),
  };
  s.einstellungen.hinweise = false; s.ui.verbergeHinweis(); s.pferd.verhalten.zustand.an = false; s.wetter.halteFest('sonne'); s.qualitaet.setzeModus('einfach');
  s.setzePferd(60, 60, 0, false);
};

const server = await starteServer();
let abbruch = null;
try {
  const { browser, seite, fehler } = await oeffne({ breite: 1180, hoehe: 820, umwelt: true });
  await seite.click('#s-neu'); await seite.click('#b-start');
  await seite.waitForFunction(() => window.__spiel.spiel.laeuft, null, { timeout: 60000 });
  await z(seite, HILFEN);

  // ----- Daten -----
  console.log('\n— Einträge —');
  const daten = await z(seite, () => {
    const s = window.__spiel, E = window.T.e.eintraege, max = s.CONFIG.kodex.woerterMax;
    const erlaubt = ['gesichert', 'umstritten', 'rekonstruktion', 'erfunden', 'ungeprueft'];
    const rubriken = ['orte', 'bauen', 'alltag', 'kleidung', 'pferd', 'natur', 'zeit', 'regeln'];
    const woerter = (t) => (t || '').trim().split(/\s+/).filter(Boolean).length;
    const kennungen = new Set(E.map((e) => e.id));
    return {
      zahl: E.length, eindeutig: kennungen.size === E.length,
      ohneStatus: E.filter((e) => !erlaubt.includes(e.status)).map((e) => e.id),
      ohneRubrik: E.filter((e) => !rubriken.includes(e.rubrik)).map((e) => e.id),
      zuLang: E.filter((e) => woerter(e.text) + woerter(e.abweichung) > max || woerter(e.text) < 8).map((e) => `${e.id}:${woerter(e.text) + woerter(e.abweichung)}`),
      ohneAusloeser: E.filter((e) => !e.ausloeser || (Array.isArray(e.ausloeser) && !e.ausloeser.length)).map((e) => e.id),
      ohneTitel: E.filter((e) => !e.titel || e.titel.length > 40).map((e) => e.id),
      // (im Spiel stehen keine Zitate, Titel oder Seitenzahlen)
      zitate: E.filter((e) => /[„“”"«»]|\bS\. ?\d|\bvgl\.|https?:/.test(`${e.text} ${e.abweichung || ''}`)).map((e) => e.id),
      jeRubrik: rubriken.map((r) => E.filter((e) => e.rubrik === r).length),
      status: erlaubt.map((st) => E.filter((e) => e.status === st).length),
      erfunden: ['weiler', 'leute'].every((id) => E.find((e) => e.id === id && e.status === 'erfunden')),
      kaputt: window.T.e.pruefeAusloeser(),
    };
  });
  // (Etappe M6: Obergrenze 60 → 90; neu sind die Einträge zu Hausrat, Scheune und Stall und die neun des Gasthauses,
  // weitere folgen mit Geld, Ruf und Alltag)
  // (Mega-Auftrag: Obergrenze 90 → 160; verlangt sind Einträge mit Quellenstatus für alles Neue (0.10 f), in N5.4 je
  // Gesang ein Eintrag mit Text und Übersetzung, in Teil S die Stadt)
  pruefe('Der Kodex hat 40 bis 160 Einträge mit eindeutiger Kennung, in jeder der acht Rubriken mindestens drei', daten.zahl >= 40 && daten.zahl <= 160 && daten.eindeutig && daten.jeRubrik.every((n) => n >= 3), `${daten.zahl} Einträge, je Rubrik ${daten.jeRubrik.join('/')}`);
  pruefe('Jeder Eintrag hat einen zulässigen Quellenstatus, eine Rubrik, einen Titel und einen Auslöser', !daten.ohneStatus.length && !daten.ohneRubrik.length && !daten.ohneAusloeser.length && !daten.ohneTitel.length, `gesichert/umstritten/Rekonstruktion/erfunden/ungeprüft: ${daten.status.join('/')} ${[...daten.ohneStatus, ...daten.ohneRubrik, ...daten.ohneAusloeser, ...daten.ohneTitel].join(',')}`);
  pruefe('Jeder Eintrag ist kurz (höchstens 60 Wörter samt Abweichung) und kommt ohne Zitate, Titel und Seitenzahlen aus', !daten.zuLang.length && !daten.zitate.length, [...daten.zuLang, ...daten.zitate].join(','));
  pruefe('Der Weiler und seine Bewohner sind als erfunden vermerkt', daten.erfunden);
  pruefe('Jeder Auslöser zeigt auf etwas, das es im Spiel gibt (Haus, Ort, Zustand, Ausrüstungsteil)', daten.kaputt.length === 0, daten.kaputt.join(', '));

  // ----- Start -----
  const start = await z(seite, () => ({ frei: window.T.e.zahlFrei(), kodex: window.T.frei('kodex'), weiler: window.T.frei('weiler'), neu: window.T.e.zahlNeu(), meld: window.T.meldungen().length }));
  pruefe('Zu Beginn sind nur die Einträge des Anfangs lesbar, ohne Meldung und ohne Markierung', start.kodex && !start.weiler && start.frei >= 1 && start.frei <= 4 && start.neu === 0 && start.meld === 0, `${start.frei} frei`);

  // ----- Auslöser -----
  console.log('\n— Auslöser —');
  const nah = await z(seite, () => {
    const s = window.__spiel, M = s.DORF.mitte, aus = {}, gemeldet = [];
    s.ereignisse.an('kodex', (d) => gemeldet.push(d.id));
    window.T.gemeldet = gemeldet;
    s.setzeFigur(M.x + 0.5, M.z - 9, 0); s.simuliere(1);
    aus.weiler = window.T.frei('weiler'); aus.neu = window.T.neu('weiler'); aus.gemeldet = gemeldet.includes('weiler');
    const k = s.DORF.gebaeude.find((g) => g.id === 'kapelle');
    aus.kapelleVor = window.T.frei('kapelle');
    s.setzeFigur(M.x + k.x - 7, M.z + k.z, 0); s.simuliere(1);
    aus.kapelle = window.T.frei('kapelle');
    return aus;
  });
  pruefe('Nähe: Wer den Weiler erreicht, schaltet den Eintrag frei (als neu markiert, als Ereignis gemeldet); der Eintrag der Kirche erst an der Kirche', nah.weiler && nah.neu && nah.gemeldet && !nah.kapelleVor && nah.kapelle);
  // Die Meldung erscheint im Spielbild (gezeichnet wird im Testbrowser nur wenige Male je Sekunde)
  await seite.waitForFunction(() => window.T.meldungen().length > 0, null, { timeout: 30000 }).catch(() => {});
  const meld = await z(seite, () => window.T.meldungen());
  pruefe('Beim Freischalten erscheint eine kurze Meldung „Neuer Eintrag im Kodex: …“', meld.length >= 1 && /^Neuer Eintrag im Kodex: /.test(meld[0]), meld.join(' | '));
  await seite.screenshot({ path: `${AUFNAHMEN}/x7-01-meldung.png` });

  const haus = await z(seite, () => {
    const s = window.__spiel, M = s.DORF.mitte, aus = {};
    const g = s.DORF.gebaeude.find((q) => q.id === 'steinhaus');
    aus.vor = window.T.frei('steinhaus');
    s.setzeFigur(M.x + g.x, M.z + g.z, 0); s.simuliere(0.6);
    aus.drinnen = s.dorf.innen(s.f.pos.x, s.f.pos.z) ? s.dorf.innen(s.f.pos.x, s.f.pos.z).id : null;
    aus.frei = window.T.frei('steinhaus');
    return aus;
  });
  pruefe('Haus betreten: Im Steinhaus erscheint dessen Eintrag', !haus.vor && haus.drinnen === 'steinhaus' && haus.frei, `drinnen: ${haus.drinnen}`);

  const ding = await z(seite, () => {
    const s = window.__spiel, aus = {};
    const q = s.dorf.ziele.find((t) => t.art === 'brunnen');
    aus.vor = window.T.frei('brunnen');
    aus.amBrunnen = window.T.stelleAn(q.id, q.x, q.z); window.T.lauf(12);
    aus.brunnen = window.T.frei('brunnen');
    const k = s.dorf.sachen.find((x) => x.id === 's-krug2');
    aus.krugVor = window.T.frei('kugeltopf');
    aus.amKrug = window.T.stelleAn('s-krug2', k.x, k.z, 0.8); window.T.lauf(5);
    aus.krug = s.inventar.zustand.sachen.krug || 0; aus.kugeltopf = window.T.frei('kugeltopf');
    return aus;
  });
  pruefe('Ding benutzt: Wasser schöpfen am Brunnen schaltet den Eintrag frei', !ding.vor && ding.amBrunnen && ding.brunnen);
  pruefe('Gegenstand aufgehoben: Der Krug am Brunnen bringt den Eintrag zu Töpfen und Krügen', !ding.krugVor && ding.amKrug && ding.krug === 1 && ding.kugeltopf);

  const rede = await z(seite, () => {
    const s = window.__spiel, aus = { vor: window.T.frei('leute') };
    const b = s.bewohner.liste.find((q) => q.id === 'bauer1');
    b.angesprochen = 0;
    aus.da = window.T.stelleAn('bauer1', b.pos.x, b.pos.z, 1.3, b.pos.y); window.T.lauf(3); s.simuliere(0.2);
    aus.frei = window.T.frei('leute');
    return aus;
  });
  pruefe('Gespräch: Wer einen Bewohner anspricht, erfährt, dass die Leute erfunden sind', !rede.vor && rede.da && rede.frei);

  const mehr = await z(seite, () => {
    const s = window.__spiel, M = s.DORF.mitte, aus = {};
    // Glocke: volle Stunde 6 oder 18 in Hörweite der Kapelle, nicht im Zeitraffer
    const k = s.DORF.gebaeude.find((g) => g.id === 'kapelle');
    s.setzeFigur(M.x + k.x - 7, M.z + k.z, 0); s.simuliere(0.5);
    s.ereignisse.melde('stunde', { stunde: 12, tag: 1, raffer: false }); s.ereignisse.melde('stunde', { stunde: 18, tag: 1, raffer: true });
    aus.glockeVor = window.T.frei('glocke');
    s.ereignisse.melde('stunde', { stunde: 18, tag: 1, raffer: false }); aus.glocke = window.T.frei('glocke');
    // Ausrüstung: der Waffenrock mit Kreuz, im Inventar angelegt
    aus.rockVor = window.T.frei('waffenrock');
    s.aktion('inventar', { art: 'kleidung', id: 'waffenrock', wert: 'weiss' }); s.simuliere(0.6);
    aus.traegt = s.inventar.zustand.kleidung.waffenrock; aus.rock = window.T.frei('waffenrock');
    // Ereignis einer anderen Erweiterung: ein Lagerfeuer wurde entzündet (Etappe E9)
    aus.feuerVor = window.T.frei('feuerschlagen');
    s.ereignisse.melde('lagerfeuer', { art: 'genaehrt', id: 'x' }); aus.feuerFalsch = window.T.frei('feuerschlagen');
    s.ereignisse.melde('lagerfeuer', { art: 'entzuendet', id: 'x', x: 0, z: 0 }); aus.feuer = window.T.frei('feuerschlagen');
    aus.e9Vor = window.T.frei('angeln') || window.T.frei('muehle');
    s.ereignisse.melde('muehle', { art: 'ende', sieger: 1, einsatz: 0 }); aus.muehleFalsch = window.T.frei('muehle');
    s.ereignisse.melde('muehle', { art: 'beginn', einsatz: 0 }); s.ereignisse.melde('fang', { art: 'hecht', wo: 'teich' });
    aus.e9 = window.T.frei('angeln') && window.T.frei('muehle');
    // Tier: Rotwild in Sichtweite (es steht am Waldrand: Der Wald kann dabei schon mit erscheinen)
    aus.waldVor = window.T.frei('wald');
    const hirsch = s.erweiterungen.tiere.tiere.find((t) => t.art === 'hirsch' || t.art === 'hirschkuh');
    aus.wildVor = window.T.frei('rotwild');
    if (hirsch) { hirsch.an = true; hirsch.versteckt = false; s.setzeFigur(hirsch.pos.x + 12, hirsch.pos.z, 0); s.simuliere(0.5); }
    aus.hirsch = hirsch ? `${hirsch.art} an=${hirsch.an} v=${hirsch.versteckt} ${Math.round(hirsch.pos.x)},${Math.round(hirsch.pos.z)} ${hirsch.zustand}; Figur ${Math.round(s.f.pos.x)},${Math.round(s.f.pos.z)}` : 'keiner';
    aus.wild = window.T.frei('rotwild');
    // Wald: eine Stelle tief im Wald suchen
    suche: for (let x = -260; x <= 260; x += 20) for (let zz = -260; zz <= 260; zz += 20) {
      if (s.gelaende.waldwert(x, zz) < s.CONFIG.kodex.waldAb + 0.05 || s.gelaende.wassertiefe(x, zz) > 0 || s.physik.blockiert(x, zz, s.gelaende.hoehe(x, zz), 0.3)) continue;
      s.setzeFigur(x, zz, 0); s.simuliere(0.5); aus.waldOrt = [x, zz]; break suche;
    }
    aus.wald = window.T.frei('wald');
    s.setzeFigur(M.x + 0.5, M.z - 9, 0); s.simuliere(0.5);
    return aus;
  });
  pruefe('Glocke: Die volle Stunde 18 in Hörweite der Kirche schaltet frei, eine andere Stunde und der Zeitraffer nicht', !mehr.glockeVor && mehr.glocke);
  pruefe('Ausrüstung: Wer den Waffenrock mit Kreuz anlegt, bekommt den Eintrag dazu (Status „umstritten“)', !mehr.rockVor && !!mehr.traegt && mehr.rock, `trägt: ${mehr.traegt}`);
  pruefe('Ereignisse der Tätigkeiten (E9): Ein entzündetes Lagerfeuer bringt „Feuer schlagen“ (Nachlegen nicht), ein Fang „Angeln“, eine begonnene Partie „Mühle“', !mehr.feuerVor && !mehr.feuerFalsch && mehr.feuer && !mehr.e9Vor && !mehr.muehleFalsch && mehr.e9);
  pruefe('Tiere und Wald: Rotwild in Sichtweite und eine Stelle tief im Wald schalten ihre Einträge frei', !mehr.wildVor && mehr.wild && !mehr.waldVor && mehr.wald, `Wald bei ${mehr.waldOrt}; ${mehr.hirsch}`);

  const jahr = await z(seite, () => {
    const s = window.__spiel, aus = { vor: window.T.frei('jahreszeiten'), von: s.jahr.werte.jahreszeit };
    s.tageslauf.setzeStunden(s.tageslauf.zustand.stunden + s.jahr.stundenBisWechsel() + 0.2); s.simuliere(0.5);
    aus.nach = s.jahr.werte.jahreszeit; aus.frei = window.T.frei('jahreszeiten');
    return aus;
  });
  pruefe('Jahreszeit: Der erste Wechsel der Jahreszeit bringt den Eintrag zum gerafften Jahr', !jahr.vor && jahr.von !== jahr.nach && jahr.frei, `${jahr.von} → ${jahr.nach}`);

  const umwelt = await z(seite, () => {
    const s = window.__spiel, aus = {};
    s.setzeFigur(-8, 6, 0); s.simuliere(0.5);
    aus.schneeVor = window.T.frei('schnee');
    s.wetter.zustand.schneedecke = 0.6; s.simuliere(0.6);
    aus.schnee = window.T.frei('schnee'); s.wetter.zustand.schneedecke = 0;
    aus.fackelVor = window.T.frei('fackel');
    s.tageslauf.setzeStunden(24); s.simuliere(0.5);
    aus.nachtOhne = window.T.frei('fackel');
    if (!s.fackel.zustand.an) s.aktion('fackel');
    s.simuliere(0.6); aus.fackelAn = s.fackel.zustand.an; aus.fackel = window.T.frei('fackel');
    if (s.fackel.zustand.an) s.aktion('fackel');
    s.tageslauf.setzeStunden(34);
    return aus;
  });
  pruefe('Wetter: Liegt Schnee, erscheint der Eintrag dazu', !umwelt.schneeVor && umwelt.schnee);
  pruefe('Nacht mit Fackel: erst die brennende Fackel in der Nacht schaltet frei, die Nacht allein nicht', !umwelt.fackelVor && !umwelt.nachtOhne && umwelt.fackelAn && umwelt.fackel);

  const ritt = await z(seite, () => {
    const s = window.__spiel, aus = { vor: window.T.frei('gangarten') };
    s.kam.zustand.gier = Math.PI / 2; s.setzePferd(-200, 200, Math.PI / 2, true);
    s.simuliere(6, { y: 1, sprint: true });
    aus.gang = s.pferd.zustand.gang; aus.frei = window.T.frei('gangarten');
    s.setzePferd(60, 60, 0, false); s.setzeFigur(-8, 6, 0); s.simuliere(0.3);
    // Furt: zu Fuß im flachen Wasser der Furt
    const q = s.WELT.baeche[0].furten[0];
    aus.furtVor = window.T.frei('furt');
    s.setzeFigur(q.x, q.z, 0); s.simuliere(1);
    aus.tiefe = s.gelaende.wassertiefe(s.f.pos.x, s.f.pos.z); aus.furt = window.T.frei('furt');
    s.setzeFigur(-8, 6, 0); s.simuliere(0.3);
    return aus;
  });
  pruefe('Reiten: Im Galopp erscheint der Eintrag zu den Gangarten', !ritt.vor && ritt.gang === 'galopp' && ritt.frei, `Gang ${ritt.gang}`);
  pruefe('Furt: Wer durch die Furt watet, schaltet sie frei', !ritt.furtVor && ritt.furt, `Wassertiefe ${ritt.tiefe.toFixed(2)} m`);

  // ----- Meldung abschalten -----
  console.log('\n— Meldung und Seite —');
  await seite.waitForFunction(() => window.T.meldungen().length === 0, null, { timeout: 40000 }).catch(() => {});
  await seite.keyboard.press('KeyM'); await seite.click('button[data-s="einstellungen"]');
  const schalter = await seite.isChecked('#e-kodexMeldung');
  await seite.uncheck('#e-kodexMeldung');
  await seite.click('button[data-s="haupt"]'); await seite.click('button[data-a="weiter"]');
  const stumm = await z(seite, () => {
    const s = window.__spiel, M = s.DORF.mitte, g = s.DORF.gebaeude.find((q) => q.id === 'schmiede');
    const vor = window.T.frei('schmiede');
    s.setzeFigur(M.x + g.x + 5, M.z + g.z, 0); s.simuliere(1);
    return { vor, frei: window.T.frei('schmiede'), aus: s.einstellungen.kodexMeldung === false };
  });
  await warte(5000);
  const stummMeld = await z(seite, () => window.T.meldungen());
  pruefe('Die Meldung lässt sich in den Einstellungen abschalten; freigeschaltet wird weiterhin', schalter && stumm.aus && !stumm.vor && stumm.frei && stummMeld.length === 0, stummMeld.join(' | '));

  // ----- Seite -----
  await seite.keyboard.press('KeyM'); await seite.click('button[data-s="kodex"]');
  const blatt = await z(seite, () => {
    const s = window.__spiel, e = window.T.e, q = (sel) => document.querySelector(sel);
    const knoepfe = [...document.querySelectorAll('#kodex-rubriken button')];
    return {
      seite: s.ui.seite, summe: q('#kodex-summe').textContent, frei: e.zahlFrei(), alle: e.eintraege.length,
      rubriken: knoepfe.map((b) => b.querySelector('.name').textContent), zahlen: knoepfe.map((b) => b.querySelector('.zahl').textContent),
      hoehe: Math.min(...knoepfe.map((b) => b.getBoundingClientRect().height)),
      karten: document.querySelectorAll('.kodex .eintrag').length, status: [...document.querySelectorAll('.kodex .eintrag .status')].map((x) => x.textContent),
      schrift: parseFloat(getComputedStyle(q('.kodex .eintrag p')).fontSize), breite: q('#menue-tafel').getBoundingClientRect().width,
      rubrik: e.rubrik, titel: [...document.querySelectorAll('.kodex .eintrag h3')].map((x) => x.textContent),
      neu: document.querySelectorAll('.kodex .eintrag.neu').length, marken: document.querySelectorAll('.kodex .eintrag .marke').length,
      punktBauen: !!q('#kodex-rubriken button[data-w="bauen"] .punkt'), punktOrte: !!q('#kodex-rubriken button[data-w="orte"] .punkt'),
    };
  });
  await seite.screenshot({ path: `${AUFNAHMEN}/x7-02-kodex-tablet.png` });
  pruefe('Seite „Kodex“ im Menü: acht Rubriken mit Zählern, Gesamtzahl „n von m“', blatt.seite === 'kodex' && blatt.rubriken.length === 8 && blatt.zahlen.every((t) => /^\d+ von \d+$/.test(t)) && blatt.summe.startsWith(`${blatt.frei} von ${blatt.alle}`), `${blatt.summe}; ${blatt.zahlen.join(', ')}`);
  pruefe('Freigeschaltete Einträge sind mit Quellenstatus lesbar; die Seite öffnet in der Rubrik des jüngsten neuen Eintrags, neue sind markiert', blatt.karten >= 3 && blatt.status.length === blatt.karten && blatt.status.every((t) => /gesichert|umstritten|Rekonstruktion|erfunden|ungeprüft/.test(t)) && blatt.rubrik === 'orte' && blatt.titel.includes('Der Weiler') && blatt.titel.includes('Die Kirche') && blatt.neu >= 3 && blatt.marken === blatt.neu && blatt.punktBauen && !blatt.punktOrte, blatt.titel.join(', '));
  pruefe('Tablet: breite Tafel, Schrift mindestens 16 Bildpunkte, Rubrikknöpfe mindestens 44 hoch', blatt.breite >= 700 && blatt.schrift >= 16 && blatt.hoehe >= 44, `Tafel ${Math.round(blatt.breite)}, Schrift ${blatt.schrift}, Knopf ${Math.round(blatt.hoehe)}`);

  // Rubrik wechseln: verborgene Einträge nur als Zahl; nach dem Ansehen ist nichts mehr als neu markiert
  await seite.click('#kodex-rubriken button[data-w="natur"]');
  const natur = await z(seite, () => {
    const e = window.T.e, q = (sel) => document.querySelector(sel);
    return {
      rubrik: e.rubrik, an: q('#kodex-rubriken button.an .name').textContent, verborgen: q('#kodex-verborgen') ? q('#kodex-verborgen').textContent : '',
      titelVerborgen: e.eintraege.filter((x) => !e.zustand.frei[x.id]).some((x) => q('.kodex').textContent.includes(x.titel)),
    };
  });
  await seite.screenshot({ path: `${AUFNAHMEN}/x7-03-kodex-natur.png` });
  await seite.click('#kodex-rubriken button[data-w="orte"]');
  const orte2 = await z(seite, () => ({ neu: document.querySelectorAll('.kodex .eintrag.neu').length, karten: document.querySelectorAll('.kodex .eintrag').length, zahlNeu: Object.keys(window.T.e.zustand.neu).filter((id) => window.T.e.eintraege.find((x) => x.id === id).rubrik === 'orte').length }));
  pruefe('Rubrik wechseln: Verborgene Einträge erscheinen nur als Zahl, kein Titel wird verraten', natur.rubrik === 'natur' && natur.an === 'Natur und Tiere' && /verborgen/.test(natur.verborgen) && !natur.titelVerborgen, natur.verborgen);
  pruefe('Nach dem Ansehen sind die Einträge nicht mehr als neu markiert', orte2.neu === 0 && orte2.karten === blatt.karten && orte2.zahlNeu === 0);
  await seite.click('button[data-s="haupt"]'); await seite.click('button[data-a="weiter"]');
  // Taste K öffnet und schließt den Kodex
  await seite.keyboard.press('KeyK');
  const tasteAuf = await z(seite, () => window.__spiel.ui.seite);
  await seite.keyboard.press('KeyK');
  const tasteZu = await z(seite, () => window.__spiel.ui.menueOffen);
  pruefe('Taste K öffnet den Kodex und schließt ihn wieder', tasteAuf === 'kodex' && tasteZu === false);

  // ----- Spielstand -----
  console.log('\n— Spielstand —');
  const stand = await z(seite, (hauptspiel) => {
    const s = window.__spiel, e = window.T.e, aus = {};
    aus.vorher = e.zahlFrei(); aus.neuVorher = e.zahlNeu();
    const code = s.speicher.exportiere(s.standDaten());
    s.neuesSpiel(); aus.nachNeu = e.zahlFrei(); aus.weilerNeu = window.T.frei('weiler'); aus.kodexNeu = window.T.frei('kodex');
    s.wendeStandAn(s.speicher.importiere(code)); aus.nachLaden = e.zahlFrei(); aus.neuNachLaden = e.zahlNeu(); aus.weiler = window.T.frei('weiler'); aus.gangarten = window.T.frei('gangarten');
    s.wendeStandAn(s.speicher.importiere(hauptspiel)); aus.haupt = e.zahlFrei(); aus.hauptKodex = window.T.frei('kodex');
    s.wendeStandAn(s.speicher.importiere(code));
    // unbekannte Kennungen im Stand werden übergangen
    e.wende({ v: 1, frei: ['weiler', 'gibtesnicht'], neu: ['weiler', 'kapelle'] });
    aus.fremd = { frei: e.zahlFrei(), weiler: window.T.frei('weiler'), neu: e.zahlNeu() };
    s.wendeStandAn(s.speicher.importiere(code));
    return aus;
  }, HAUPTSPIEL);
  pruefe('Der Spielstand behält die Freischaltungen und die Markierungen; ein neues Spiel beginnt von vorn', stand.vorher >= 10 && stand.nachNeu === start.frei && !stand.weilerNeu && stand.kodexNeu && stand.nachLaden === stand.vorher && stand.neuNachLaden === stand.neuVorher && stand.weiler && stand.gangarten, `${stand.vorher} frei, nach neuem Spiel ${stand.nachNeu}, nach dem Laden ${stand.nachLaden}`);
  pruefe('Ein Code des Hauptspiels lädt mit leerem Kodex; unbekannte Kennungen im Stand werden übergangen', stand.haupt === start.frei && stand.hauptKodex && stand.fremd.weiler && stand.fremd.frei === start.frei + 1 && stand.fremd.neu === 1);
  pruefe('Keine Konsolenfehler', fehler.length === 0, fehler.slice(0, 3).join(' | '));
  await browser.close();

  // ----- Tablet mit Berührung (Querformat, Hochformat, schmales Bild) -----
  console.log('\n— Tablet —');
  for (const [name, breite, hoehe] of [['quer', 1024, 768], ['hoch', 768, 1024], ['schmal', 600, 800]]) {
    const t = await oeffne({ touch: true, breite, hoehe, umwelt: true });
    await t.seite.tap('#s-neu'); await t.seite.tap('#b-start');
    await t.seite.waitForFunction(() => window.__spiel.spiel.laeuft, null, { timeout: 60000 });
    await z(t.seite, HILFEN);
    // Die Meldung antippen öffnet den Kodex in der Rubrik des neuen Eintrags
    await z(t.seite, () => window.T.e.schalte('gangarten'));
    await t.seite.waitForSelector('.meldung.kodex', { timeout: 30000 });
    await t.seite.tap('.meldung.kodex');
    await t.seite.waitForSelector('.kodex', { timeout: 8000 }).catch(() => {});
    const tipp = await z(t.seite, () => ({ seite: window.__spiel.ui.seite, rubrik: window.T.e.rubrik, titel: [...document.querySelectorAll('.kodex .eintrag.neu h3')].map((x) => x.textContent), meldung: window.T.meldungen().length }));
    pruefe(`Tablet ${name}: Antippen der Meldung öffnet den Kodex beim neuen Eintrag`, tipp.seite === 'kodex' && tipp.rubrik === 'pferd' && tipp.titel.includes('Schritt, Trab, Galopp') && tipp.meldung === 0, `${tipp.seite}/${tipp.rubrik}`);
    await t.seite.tap('#kodex-zurueck'); await t.seite.tap('button[data-a="weiter"]');
    await z(t.seite, () => { for (const e of window.T.e.eintraege) window.T.e.schalte(e.id, true); });
    await t.seite.tap('#k-menue');
    await t.seite.waitForSelector('button[data-s="kodex"]', { timeout: 8000 });
    await t.seite.tap('button[data-s="kodex"]');
    await t.seite.waitForSelector('.kodex', { timeout: 8000 });
    await t.seite.tap('#kodex-rubriken button[data-w="alltag"]');
    // (auf schmalem Bild liegt „Zeit und Wetter“ außerhalb der Leiste: per Aktion wählen, wie nach dem Wischen)
    await z(t.seite, () => window.__spiel.aktion('kodexRubrik', 'zeit'));
    await warte(300);
    await t.seite.screenshot({ path: `${AUFNAHMEN}/x7-1${['quer', 'hoch', 'schmal'].indexOf(name)}-tablet-${name}.png` });
    const m = await z(t.seite, () => {
      const tafel = document.querySelector('#menue-tafel'), q = (s) => document.querySelector(s);
      const vor = tafel.scrollTop; tafel.scrollTop = 400; const nach = tafel.scrollTop;
      // Kopfzeile mit „Zurück“ bleibt beim Rollen oben stehen
      const kopf = q('.kodex .kopf').getBoundingClientRect(), tr = tafel.getBoundingClientRect(), zr = q('#kodex-zurueck').getBoundingClientRect();
      const kopfFest = Math.abs(kopf.top - tr.top) <= 2 && zr.top >= tr.top && zr.bottom <= tr.top + 80;
      tafel.scrollTop = vor;
      const st = getComputedStyle(tafel);
      const knoepfe = [...document.querySelectorAll('.kodex button')].map((b) => b.getBoundingClientRect());
      return {
        rubrik: window.T.e.rubrik, rollt: tafel.scrollHeight > tafel.clientHeight + 20 && nach > vor, kopfFest, ueberlauf: st.overflowY, beruehrung: st.touchAction,
        quer: document.documentElement.scrollWidth <= window.innerWidth + 1 && tafel.scrollWidth <= tafel.clientWidth + 1,
        knopf: Math.min(...knoepfe.map((r) => r.height)), knopfBreite: Math.min(...knoepfe.map((r) => r.width)),
        schrift: parseFloat(getComputedStyle(q('.kodex .eintrag p')).fontSize), zeile: q('.kodex .eintrag p').getBoundingClientRect().width,
        karten: document.querySelectorAll('.kodex .eintrag').length,
        // die gewählte Rubrik ist in der Leiste ganz zu sehen (schmales Bild: Leiste zum Wischen)
        anSichtbar: (() => { const l = q('#kodex-rubriken').getBoundingClientRect(), b = q('#kodex-rubriken button.an').getBoundingClientRect(); return b.left >= l.left - 1 && b.right <= l.right + 1; })(),
      };
    });
    pruefe(`Tablet ${name} (${breite} × ${hoehe}): Rubrik per Berührung gewählt, Seite rollt senkrecht, nichts ragt seitlich hinaus`, m.rubrik === 'zeit' && m.anSichtbar && m.karten >= 3 && m.rollt && m.kopfFest && m.ueberlauf === 'auto' && /pan-y/.test(m.beruehrung) && m.quer, `Karten ${m.karten}, rollt ${m.rollt}, Kopfzeile fest ${m.kopfFest}`);
    pruefe(`Tablet ${name}: Knöpfe mindestens 44 Bildpunkte hoch, Schrift mindestens 16, Zeilen nicht breiter als 700`, m.knopf >= 44 && m.knopfBreite >= 44 && m.schrift >= 16 && m.zeile <= 700, `Knopf ${Math.round(m.knopf)} × ${Math.round(m.knopfBreite)}, Schrift ${m.schrift}, Zeile ${Math.round(m.zeile)}`);
    pruefe(`Tablet ${name}: keine Konsolenfehler`, t.fehler.length === 0, t.fehler.slice(0, 3).join(' | '));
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
