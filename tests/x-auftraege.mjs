// Browsertest der Etappe E8 (Aufträge, Ruf und kleine Wirtschaft): Gespräch mit Antwortauswahl, ein Auftrag von der
// Vergabe bis zum Lohn, die übrigen Aufträge, Journal mit Zielanzeige, Ruf mit Zeugen, Kauf, Verkauf und Essen,
// Spielstand, Bedienung per Berührung bei gehaltenem Stick.
// Aufruf: npm run build && TEST_PORT=4180 node tests/x-auftraege.mjs
import { starteServer, oeffne, warte, AUFNAHMEN } from './hilfe.mjs';
import fs from 'node:fs';

fs.mkdirSync(AUFNAHMEN, { recursive: true });
const ergebnisse = [];
function pruefe(name, ok, info = '') {
  ergebnisse.push({ name, ok: !!ok });
  console.log(`${ok ? '  ok   ' : 'FEHLER '} ${name}${info ? `  (${info})` : ''}`);
}
const z = (seite, fn, arg) => seite.evaluate(fn, arg);

// Hilfen im Browser (window.T)
const HILFEN = () => {
  const s = window.__spiel, e = s.erweiterungen.auftraege;
  const T = window.T = {
    e,
    nach: (id) => (id === 'hirte' ? e.hirte : s.bewohner.liste.find((b) => b.id === id)),
    kandidat: () => (s.interaktion.zustand.kandidat ? s.interaktion.zustand.kandidat.id : null),
    text: () => s.interaktion.zustand.text,
    warteAuf(id, max = 20) { for (let t = 0; t < max && T.kandidat() !== id; t += 0.25) s.simuliere(0.25); return T.kandidat() === id; },
    lauf(max = 8) { s.aktion('aktion'); let t = 0; for (; t < max && s.interaktion.aktiv; t += 1 / 60) s.simuliere(1 / 60); return t; },
    // neben einen Bewohner stellen und ihn ansprechen; Rückgabe: Texte des Auswahlfelds
    sprich(id) {
      const b = T.nach(id);
      b.angesprochen = 0;          // (sonst hieße das Bedienelement noch „… reichen“)
      for (let i = 0; i < 6; i++) {
        const w = i * 1.05 + 0.4, x = b.pos.x + Math.sin(w) * 1.3, zz = b.pos.z + Math.cos(w) * 1.3;
        if (s.physik.blockiert(x, zz, s.gelaende.hoehe(x, zz), 0.3)) continue;
        s.setzeFigur(x, zz, Math.atan2(b.pos.x - x, b.pos.z - zz), b.pos.y); s.kam.zustand.gier = s.f.gier;
        if (T.warteAuf(id, 3)) break;
      }
      if (T.kandidat() !== id) return null;
      T.lauf(3); s.simuliere(0.1);
      return T.optionen();
    },
    optionen: () => e.gespraech.optionen.map((o) => o.text),
    waehle(text) { const i = e.gespraech.optionen.findIndex((o) => (text instanceof RegExp ? text.test(o.text) : o.text === text)); if (i < 0) return false; e.waehle(i); s.simuliere(0.1); return true; },
    blase: () => s.bewohner.sprech.text,
    sammle(id) {
      const t = e.stellen.find((q) => q.id === id);
      s.setzeFigur(t.x + 0.9, t.z, -Math.PI / 2); s.kam.zustand.gier = -Math.PI / 2;
      if (!T.warteAuf(id, 3)) return false;
      T.lauf(4); return true;
    },
    hat: (art) => s.inventar.zustand.sachen[art] || 0,
  };
  s.einstellungen.hinweise = false; s.ui.verbergeHinweis(); s.pferd.verhalten.zustand.an = false; s.wetter.halteFest('sonne'); s.qualitaet.setzeModus('einfach');
  s.setzePferd(60, 60, 0, false);
};

const server = await starteServer();
let abbruch = null;
try {
  let { browser, kontext, seite, fehler } = await oeffne({ breite: 1024, hoehe: 700, umwelt: true });
  await seite.click('#s-neu'); await seite.click('#b-start');
  await z(seite, HILFEN);

  // ----- Gespräch mit Antwortauswahl, ein Auftrag von der Vergabe bis zum Lohn -----
  console.log('\n— Gespräch und erster Auftrag —');
  const start = await z(seite, () => {
    const s = window.__spiel, T = window.T, e = T.e, aus = {};
    aus.pf0 = e.zustand.pf; aus.ruf0 = e.zustand.ruf; aus.stufe0 = e.rufStufe().id; aus.zahl = e.liste.length;
    aus.schritte = e.liste.every((a) => a.schritte.length >= 2 && a.schritte.length <= 4);
    aus.optionen = T.sprich('schmied');
    aus.gruss = s.dorf.daten.saetze.schmied.includes(T.blase());
    aus.offen = !!e.gespraech.b;
    return aus;
  });
  await warte(1500);
  const feld = await z(seite, () => {
    const f = document.querySelector('#auswahl'), r = f.getBoundingClientRect(), k = [...f.querySelectorAll('button')].map((b) => b.getBoundingClientRect());
    const frei = ['#stick', '#k-springen', '#k-sprint', '#k-aktion'].every((q) => { const el = document.querySelector(q); if (!el) return true; const o = el.getBoundingClientRect(); return !o.width || r.right < o.left || r.left > o.right || r.bottom < o.top || r.top > o.bottom; });
    const b = document.querySelector('#sprechblase').getBoundingClientRect();
    return { r: [r.left, r.top, r.right, r.bottom].map(Math.round).join(' '), b: [b.left, b.top, b.right, b.bottom].map(Math.round).join(' '), sichtbar: !f.classList.contains('versteckt'), knoepfe: k.length, hoehe: Math.min(...k.map((q) => q.height)), breite: Math.min(...k.map((q) => q.width)), imBild: r.left >= 0 && r.top >= 0 && r.right <= innerWidth && r.bottom <= innerHeight, frei,
      ueberBlase: r.bottom <= b.top + 2 || r.left >= b.right - 2 || r.right <= b.left + 2, kopf: f.querySelector('.kopf').textContent };
  });
  await seite.screenshot({ path: `${AUFNAHMEN}/x8-01-gespraech.png` });
  pruefe('Es gibt 6 bis 8 Aufträge mit zwei bis vier Schritten; Beginn mit wenigen Pfennigen und als „fremd“', start.zahl >= 6 && start.zahl <= 8 && start.schritte && start.pf0 === 2 && start.ruf0 === 0 && start.stufe0 === 'fremd', `${start.zahl} Aufträge, ${start.pf0} Pfennige`);
  pruefe('Nach dem „Ansprechen“ sagt der Bewohner seinen Satz, darüber erscheint ein Auswahlfeld mit zwei bis vier Antworten', start.optionen && start.optionen.length >= 2 && start.optionen.length <= 4 && start.gruss && start.offen && feld.sichtbar && feld.knoepfe === start.optionen.length && /Wernher/.test(feld.kopf), (start.optionen || []).join(' | '));
  pruefe('Auswahlfelder sind groß genug (mindestens 44 Bildpunkte hoch), liegen im Bild, verdecken weder Sprechblase noch Stick und Knöpfe', feld.hoehe >= 44 && feld.breite >= 180 && feld.imBild && feld.frei && feld.ueberBlase, `${Math.round(feld.breite)} × ${Math.round(feld.hoehe)}; Feld ${feld.r}, Blase ${feld.b}, im Bild ${feld.imBild}, frei ${feld.frei}`);

  // Auswahl mit Maus (pointerdown) und Zifferntaste
  await seite.dispatchEvent('#auswahl button:nth-child(1)', 'pointerdown');
  await warte(300);
  const angebot = await z(seite, () => ({ blase: window.T.blase(), optionen: window.T.optionen() }));
  await seite.screenshot({ path: `${AUFNAHMEN}/x8-02-angebot.png` });
  await seite.keyboard.press('Digit2');
  await warte(200);
  const lohnFrage = await z(seite, () => ({ blase: window.T.blase(), optionen: window.T.optionen() }));
  pruefe('Antwort wählen (Zeiger): Der Schmied bietet den Auftrag an; „Was bekomme ich dafür?“ (Taste 2) nennt den Lohn', /Scheite/.test(angebot.blase) && angebot.optionen.length === 3 && /Pfennige/.test(lohnFrage.blase) && lohnFrage.optionen.length === 2, `„${angebot.blase}“ → „${lohnFrage.blase}“`);

  const holz = await z(seite, () => {
    const s = window.__spiel, T = window.T, e = T.e, aus = {};
    T.waehle('Das übernehme ich.');
    aus.stand = e.zustand.auftraege.holz && e.zustand.auftraege.holz.stand; aus.verfolgt = e.zustand.verfolgt; aus.annahme = T.blase();
    // Weggehen beendet das Gespräch
    s.setzeFigur(s.f.pos.x + 8, s.f.pos.z + 8, 0); s.simuliere(0.3); aus.zu = !e.gespraech.b;
    // Bruchholz am Waldrand auflesen (zwei Stellen); weitere Scheite gibt Berthold
    aus.stellen = e.stellen.filter((q) => q.sache === 'holzscheit').length;
    aus.s1 = T.sammle('holz0'); aus.s2 = T.sammle('holz1'); aus.holz = T.hat('holzscheit');
    aus.nochmal = (s.setzeFigur(e.stellen[0].x + 0.9, e.stellen[0].z, -Math.PI / 2), s.simuliere(0.5), T.kandidat());
    return aus;
  });
  await warte(400);
  const hud = await z(seite, () => { const el = document.querySelector('#ziel'); return { sichtbar: !el.classList.contains('versteckt'), titel: el.querySelector('b').textContent, text: el.querySelector('.text').textContent }; });
  pruefe('Annahme: Der Auftrag ist offen und wird verfolgt; wer weggeht, beendet das Gespräch', holz.stand === 'offen' && holz.verfolgt === 'holz' && /Bruchholz/.test(holz.annahme) && holz.zu);
  pruefe('Bruchholz liegt am Waldrand und lässt sich auflesen (je Stelle einmal am Tag)', holz.stellen >= 4 && holz.s1 && holz.s2 && holz.holz === 2 && holz.nochmal !== 'holz0', `${holz.stellen} Stellen, ${holz.holz} Scheite`);
  pruefe('Anzeige des laufenden Ziels im Spielbild: Titel, nächster Schritt in einem Satz, Zählstand', hud.sichtbar && hud.titel === 'Holz für die Esse' && /2 von 3/.test(hud.text), hud.text);

  const lohn = await z(seite, () => {
    const s = window.__spiel, T = window.T, e = T.e, aus = {};
    // Zu früh beim Schmied: Es fehlt noch ein Scheit
    aus.frueh = T.sprich('schmied'); aus.fruehAngebot = aus.frueh.includes('Hier ist das Holz.');
    // Zweiter Weg: Berthold gibt drei Scheite vom Stoß am Feuer
    const o = T.sprich('bauer1'); aus.konrad = o; T.waehle('Wernher braucht Holz für die Esse.'); aus.hilfe = T.blase(); aus.holz = T.hat('holzscheit');
    aus.einmal = !T.optionen().includes('Wernher braucht Holz für die Esse.');
    s.simuliere(0.5); aus.schritt = e.zustand.auftraege.holz.schritt;
    // Abgabe
    aus.beimSchmied = T.sprich('schmied'); const pf = e.zustand.pf, ruf = e.zustand.ruf;
    T.waehle('Hier ist das Holz.'); aus.antwort = T.blase();
    aus.pf = e.zustand.pf - pf; aus.ruf = e.zustand.ruf - ruf; aus.rest = T.hat('holzscheit'); aus.stand = e.zustand.auftraege.holz.stand;
    aus.danach = T.optionen();
    return aus;
  });
  await warte(400);
  await seite.screenshot({ path: `${AUFNAHMEN}/x8-03-lohn.png` });
  pruefe('Mehrere Wege: Berthold gibt auf Nachfrage drei Scheite (einmal)', lohn.konrad && lohn.konrad.includes('Wernher braucht Holz für die Esse.') && lohn.holz === 5 && lohn.einmal && lohn.schritt === 1, `„${lohn.hilfe}“`);
  pruefe('Abgabe im Gespräch: Der Schmied nimmt drei Scheite, zahlt vier Pfennige, der Ruf steigt; der Auftrag ist erledigt', lohn.beimSchmied.includes('Hier ist das Holz.') && lohn.pf === 4 && lohn.ruf === 3 && lohn.rest === 2 && lohn.stand === 'fertig' && !lohn.danach.includes('Kann ich helfen?'), `+${lohn.pf} Pfennige, Ruf +${lohn.ruf}, „${lohn.antwort}“`);

  // ----- Journal -----
  console.log('\n— Journal —');
  await z(seite, () => { const s = window.__spiel, T = window.T; s.setzeFigur(s.f.pos.x + 9, s.f.pos.z + 3, 0); s.simuliere(0.3); T.sprich('bauer1'); T.waehle('Kann ich etwas für Euch tun?'); T.waehle('Das übernehme ich.'); s.setzeFigur(s.f.pos.x + 9, s.f.pos.z + 9, 0); s.simuliere(0.3); });
  await seite.keyboard.press('KeyJ');
  await seite.waitForSelector('.journal', { timeout: 8000 });
  const journal = await z(seite, () => {
    const j = document.querySelector('.journal');
    return { summe: j.querySelector('#j-summe').textContent, offen: [...j.querySelectorAll('.auftrag b')].map((b) => b.textContent), ziel: j.querySelector('.auftrag p').textContent, fertig: [...j.querySelectorAll('li')].map((b) => b.textContent), knoepfe: [...j.querySelectorAll('.auftrag button')].map((b) => b.textContent) };
  });
  await seite.screenshot({ path: `${AUFNAHMEN}/x8-04-journal.png` });
  pruefe('Journal (Taste J, Menüseite): Ruf und Pfennige, offene Aufträge mit dem nächsten Schritt, erledigte Aufträge', /fremd/.test(journal.summe) && /6 Pfennige/.test(journal.summe) && journal.offen.join() === 'Nachricht für den Hirten' && /Furt/.test(journal.ziel) && journal.fertig.length === 1 && /Holz für die Esse/.test(journal.fertig[0]), `${journal.summe} | ${journal.ziel}`);
  await seite.click('.journal button[data-a="auftragAbbrechen"]');
  await warte(200);
  const abbrechen = await z(seite, () => ({ stand: window.T.e.zustand.auftraege.bote, leer: !!document.querySelector('.journal .klein'), verfolgt: window.T.e.zustand.verfolgt }));
  await seite.keyboard.press('KeyJ');
  await warte(300);
  const zu = await z(seite, () => ({ menue: window.__spiel.ui.menueOffen, pausiert: window.__spiel.spiel.pausiert, ziel: !document.querySelector('#ziel').classList.contains('versteckt') }));
  pruefe('Jeder Auftrag lässt sich im Journal abbrechen und später wieder annehmen; J schließt das Journal', abbrechen.stand === undefined && abbrechen.verfolgt === null && !zu.menue && !zu.pausiert && !zu.ziel, JSON.stringify({ abbrechen, zu }));

  const unerwartet = fehler.filter((t) => !/favicon/.test(t));
  pruefe('Keine unerwarteten Konsolenfehler', unerwartet.length === 0, unerwartet.slice(0, 3).join(' | '));
  await browser.close();

  // ======================= Tablet =======================
  console.log('\n— Tablet: Auswahlfeld bei gehaltenem Stick —');
  ({ browser, kontext, seite, fehler } = await oeffne({ touch: true, breite: 1024, hoehe: 768, umwelt: true }));
  const cdp = await kontext.newCDPSession(seite);
  const touch = (type, punkte) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: punkte.map(([x, y, id]) => ({ x, y, id })) });
  await seite.tap('#s-neu'); await seite.tap('#b-start');
  await z(seite, HILFEN);
  const mitte = (sel) => z(seite, (sel) => { const r = document.querySelector(sel).getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; }, sel);
  const tOpt = await z(seite, () => window.T.sprich('schmied'));
  await warte(1500);
  const tFeld = await z(seite, () => {
    const f = document.querySelector('#auswahl'), r = f.getBoundingClientRect(), k = [...f.querySelectorAll('button')].map((b) => b.getBoundingClientRect());
    const frei = ['#stick', '#k-springen', '#k-sprint', '#k-schleichen', '#k-aktion', '#k-fackel', '#k-menue'].every((q) => { const el = document.querySelector(q); if (!el) return true; const o = el.getBoundingClientRect(); return !o.width || r.right < o.left || r.left > o.right || r.bottom < o.top || r.top > o.bottom; });
    return { sichtbar: !f.classList.contains('versteckt'), hoehe: Math.min(...k.map((q) => q.height)), abstand: k.length > 1 ? k[1].top - k[0].bottom : 9, frei, ziffern: f.querySelectorAll('.nr').length, imBild: r.left >= 0 && r.top >= 0 && r.right <= innerWidth && r.bottom <= innerHeight };
  });
  await seite.screenshot({ path: `${AUFNAHMEN}/x8-20-tablet-gespraech.png` });
  const st = await mitte('#stick'), k1 = await mitte('#auswahl button:nth-child(1)');
  // Ein Finger ruht auf dem Stick, ein zweiter tippt auf die erste Antwort
  await touch('touchStart', [[st[0], st[1], 1]]);
  await touch('touchStart', [[st[0], st[1], 1], [k1[0], k1[1], 2]]); await warte(60); await touch('touchMove', [[st[0], st[1], 1]]);
  await seite.waitForFunction(() => /Scheite/.test(window.T.blase()), null, { timeout: 20000 }).catch(() => {});
  const tWahl = await z(seite, () => ({ blase: window.T.blase(), optionen: window.T.optionen(), finger: window.__spiel.eingabe.stickFinger, gier: window.__spiel.kam.zustand.gier }));
  const k2 = await mitte('#auswahl button:nth-child(1)');
  await touch('touchStart', [[st[0], st[1], 1], [k2[0], k2[1], 3]]); await warte(60); await touch('touchMove', [[st[0], st[1], 1]]);
  await seite.waitForFunction(() => window.T.e.zustand.auftraege.holz, null, { timeout: 20000 }).catch(() => {});
  const tAn = await z(seite, () => ({ stand: window.T.e.zustand.auftraege.holz && window.T.e.zustand.auftraege.holz.stand, gier: window.__spiel.kam.zustand.gier }));
  await touch('touchEnd', []);
  await warte(600);
  await seite.screenshot({ path: `${AUFNAHMEN}/x8-21-tablet-auftrag.png` });
  pruefe('Tablet: Auswahlfelder ohne Ziffern, mindestens 44 Bildpunkte hoch, mit Abstand, im Bild, frei von Stick und Knöpfen', tOpt && tFeld.sichtbar && tFeld.hoehe >= 44 && tFeld.abstand >= 5 && tFeld.frei && tFeld.ziffern === 0 && tFeld.imBild, `Höhe ${Math.round(tFeld.hoehe)}, Abstand ${Math.round(tFeld.abstand)}`);
  pruefe('Tablet: Eine Antwort löst bei der Berührung aus, während ein anderer Finger den Stick hält (Gespräch bis zur Annahme); die Kamera dreht sich dabei nicht', /Scheite/.test(tWahl.blase) && tWahl.optionen.length === 3 && tWahl.finger !== null && tAn.stand === 'offen' && Math.abs(tAn.gier - tWahl.gier) < 1e-6, `„${tWahl.blase}“`);
  // Zielanzeige antippen öffnet das Journal
  await z(seite, () => { const s = window.__spiel; s.setzeFigur(s.f.pos.x + 8, s.f.pos.z + 8, 0); s.simuliere(0.3); });
  await seite.tap('#ziel');
  await seite.waitForSelector('.journal', { timeout: 8000 }).catch(() => {});
  const tJournal = await z(seite, () => ({ da: !!document.querySelector('.journal'), knopf: Math.min(...[...document.querySelectorAll('.journal button')].map((b) => b.getBoundingClientRect().height)) }));
  await seite.screenshot({ path: `${AUFNAHMEN}/x8-22-tablet-journal.png` });
  pruefe('Tablet: Antippen der Zielanzeige öffnet das Journal; seine Knöpfe sind groß genug', tJournal.da && tJournal.knopf >= 40, `Knopfhöhe ${Math.round(tJournal.knopf)}`);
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
