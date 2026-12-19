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
    // an den Brunnen stellen, bis „Wasser schöpfen“ das nächste Ziel ist
    zumBrunnen() {
      const q = s.dorf.ziele.find((t) => t.art === 'brunnen');
      for (let i = 0; i < 8; i++) {
        const w = i * 0.8, x = q.x + Math.sin(w) * 1.3, zz = q.z + Math.cos(w) * 1.3;
        if (s.physik.blockiert(x, zz, s.gelaende.hoehe(x, zz), 0.3)) continue;
        s.setzeFigur(x, zz, w + Math.PI); s.kam.zustand.gier = w + Math.PI;
        if (T.warteAuf(q.id, 1.5)) return true;
      }
      return false;
    },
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
    aus.pf0 = e.zustand.pf; aus.ruf0 = e.zustand.ruf; aus.stufe0 = e.rufStufe().id; aus.zahl = e.liste.filter((a) => a.seite !== 'raeuber').length;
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
  // (Mega-Auftrag N3: dazu ein bis zwei Aufträge des Pfarrers, also bis zu zehn)
  pruefe('Es gibt 6 bis 10 Aufträge im Dorf mit zwei bis vier Schritten; Beginn mit wenigen Pfennigen und als „unbekannt“ (Ruf 0)', start.zahl >= 6 && start.zahl <= 10 && start.schritte && start.pf0 === 2 && start.ruf0 === 0 && start.stufe0 === 'fremd', `${start.zahl} Aufträge, ${start.pf0} Pfennige`);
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
  pruefe('Abgabe im Gespräch: Der Schmied nimmt drei Scheite, zahlt vier Pfennige, der Ruf steigt; der Auftrag ist erledigt', lohn.beimSchmied.includes('Hier ist das Holz.') && lohn.pf === 4 && lohn.ruf === 0.75 && lohn.rest === 2 && lohn.stand === 'fertig' && !lohn.danach.includes('Kann ich helfen?'), `+${lohn.pf} Pfennige, Ruf +${lohn.ruf}, „${lohn.antwort}“`);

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
  pruefe('Journal (Taste J, Menüseite): Ruf und Pfennige, offene Aufträge mit dem nächsten Schritt, erledigte Aufträge', /bekannt \(\+0,75\)/.test(journal.summe) && /6 Pfennige/.test(journal.summe) && journal.offen.join() === 'Nachricht für den Hirten' && /Furt/.test(journal.ziel) && journal.fertig.length === 1 && /Holz für die Esse/.test(journal.fertig[0]), `${journal.summe} | ${journal.ziel}`);
  await seite.click('.journal button[data-a="auftragAbbrechen"]');
  await warte(200);
  const abbrechen = await z(seite, () => ({ stand: window.T.e.zustand.auftraege.bote, leer: !!document.querySelector('.journal .klein'), verfolgt: window.T.e.zustand.verfolgt }));
  await seite.keyboard.press('KeyJ');
  await warte(300);
  const zu = await z(seite, () => ({ menue: window.__spiel.ui.menueOffen, pausiert: window.__spiel.spiel.pausiert, ziel: !document.querySelector('#ziel').classList.contains('versteckt') }));
  pruefe('Jeder Auftrag lässt sich im Journal abbrechen und später wieder annehmen; J schließt das Journal', abbrechen.stand === undefined && abbrechen.verfolgt === null && !zu.menue && !zu.pausiert && !zu.ziel, JSON.stringify({ abbrechen, zu }));

  // ----- Die übrigen Aufträge -----
  console.log('\n— Die übrigen Aufträge —');
  const wasser = await z(seite, () => {
    const s = window.__spiel, T = window.T, zz = T.e.zustand, aus = {};
    aus.frage = T.sprich('baeuerin1'); T.waehle('Kann ich helfen?'); aus.angebot = T.blase(); T.waehle('Das übernehme ich.'); aus.eimer = T.hat('eimer');
    aus.fest = !!s.inventar.zustand.sachen.eimer && !s.ui.tafel.querySelector('button[data-a="ablegen"][data-w="eimer"]');
    aus.brunnen = T.zumBrunnen(); aus.text = T.text();
    T.lauf(20); aus.voll = T.hat('wassereimer'); aus.leer = T.hat('eimer'); aus.schritt = zz.auftraege.wasser.schritt;
    // Rennen verschüttet das Wasser: zurück zum Brunnen
    s.simuliere(0.6, { x: 0, y: 1, sprint: true }); aus.verschuettet = [T.hat('wassereimer'), T.hat('eimer'), zz.auftraege.wasser.schritt].join();
    T.zumBrunnen(); T.lauf(20); s.simuliere(2, { x: 0, y: 1 }); aus.gehen = T.hat('wassereimer');
    return aus;
  });
  await warte(700);
  const eimerBild = await z(seite, () => { const s = window.__spiel; let da = false; s.figur.hand.traverse((o) => { if (o.isMesh && o.visible && o.geometry.attributes.position.count > 60) da = true; }); return da; });
  await seite.screenshot({ path: `${AUFNAHMEN}/x8-05-eimer.png` });
  const wasser2 = await z(seite, () => {
    const T = window.T, zz = T.e.zustand, aus = {};
    aus.optionen = T.sprich('baeuerin1'); const pf = zz.pf, ruf = zz.ruf; T.waehle('Hier ist das Wasser.');
    aus.lohn = [zz.pf - pf, zz.ruf - ruf, T.hat('brot'), T.hat('wassereimer') + T.hat('eimer'), zz.auftraege.wasser.stand].join();
    return aus;
  });
  pruefe('Wasser für den Kessel: Gertrud gibt einen Eimer mit; am Brunnen wird er beim Schöpfen voll', wasser.frage.includes('Kann ich helfen?') && wasser.eimer === 1 && wasser.brunnen && wasser.voll === 1 && wasser.leer === 0 && wasser.schritt === 1, wasser.text);
  pruefe('Der volle Eimer verträgt kein Rennen (verschüttet, zurück zum Brunnen); im Gehen bleibt er voll; die Figur trägt ihn sichtbar in der Hand', wasser.verschuettet === '0,1,0' && wasser.gehen === 1 && eimerBild, wasser.verschuettet);
  pruefe('Abgabe bei Gertrud: zwei Pfennige, ein Brot, Ruf; der Eimer ist wieder fort', wasser2.optionen.includes('Hier ist das Wasser.') && wasser2.lohn === '2,0.75,1,0,fertig', wasser2.lohn);

  const beutel = await z(seite, () => {
    const s = window.__spiel, T = window.T, e = T.e, zz = e.zustand, F = s.CONFIG.auftraege.faehrte, aus = {};
    aus.frage = T.sprich('alte'); T.waehle('Fehlt Euch etwas?'); T.waehle('Das übernehme ich.'); aus.annahme = T.blase();
    // Wegweisung durch andere Bewohner
    aus.weg = T.sprich('schmied'); T.waehle('Ich suche den Weg.'); aus.wegText = T.blase();
    const vor = s.spuren.anzahl;
    const blick = Math.atan2(-7.5, -7.7); s.setzeFigur(F.x - 0.5, F.z + 1.2, blick); s.kam.zustand.gier = blick; s.kam.zustand.neigung = -0.36; s.simuliere(1);
    aus.mulden = !!e.mulden && e.mulden.visible; aus.senke = s.gelaende.untergrund(e.fund.x, e.fund.z);
    aus.tritte = s.spuren.anzahl - vor; aus.weit = Math.hypot(e.fund.x - F.x, e.fund.z - F.z);
    const l = s.spuren.liste().slice(-aus.tritte); aus.letzter = Math.hypot(l[l.length - 1].x - e.fund.x, l[l.length - 1].z - e.fund.z); aus.erster = Math.hypot(l[0].x - F.x, l[0].z - F.z);
    return aus;
  });
  await z(seite, () => window.__spiel.qualitaet.setzeModus('mittel'));
  await warte(4000);
  await seite.screenshot({ path: `${AUFNAHMEN}/x8-06-faehrte.png` });
  await z(seite, () => window.__spiel.qualitaet.setzeModus('einfach'));
  const beutel2 = await z(seite, () => {
    const s = window.__spiel, T = window.T, e = T.e, zz = e.zustand, aus = {};
    s.setzeFigur(e.fund.x + 0.8, e.fund.z, -Math.PI / 2); s.kam.zustand.gier = -Math.PI / 2; aus.kandidat = T.warteAuf('fundbeutel', 3); aus.text = T.text();
    T.lauf(5); aus.beutel = T.hat('fundbeutel'); aus.schritt = zz.auftraege.beutel.schritt; s.simuliere(0.5); aus.weg = T.kandidat(); aus.mulden = e.mulden.visible;
    aus.wahl = T.sprich('alte'); const pf = zz.pf, ruf = zz.ruf; T.waehle('Hier ist Euer Beutel.');
    aus.lohn = [zz.pf - pf, zz.ruf - ruf, T.hat('fundbeutel'), zz.auftraege.beutel.stand, zz.enden.beutel].join(); aus.stufe = e.rufStufe().id;
    return aus;
  });
  pruefe('Der verlorene Beutel: Mechthild beschreibt die Stelle; andere Bewohner weisen auf Nachfrage den Weg', beutel.frage.includes('Fehlt Euch etwas?') && /Tritte/.test(beutel.annahme) && beutel.weg.includes('Ich suche den Weg.') && /Norden/.test(beutel.wegText), `„${beutel.wegText}“`);
  pruefe('Fährte: Tritte führen vom Weg durch die feuchte Senke bis zum Beutel (im Schlamm mit stehendem Wasser, auf jeder Stufe sichtbar)', beutel.tritte >= 20 && beutel.weit > 12 && beutel.erster < 1.5 && beutel.letzter < 1.5 && beutel.mulden && beutel.senke === 'matsch' && !beutel2.mulden, `${beutel.tritte} Tritte über ${beutel.weit.toFixed(0)} m, Fundort auf „${beutel.senke}“`);
  pruefe('Beutel aufheben und zurückgeben: zwei Wege im Gespräch (ehrlich: Ruf; behalten: mehr Pfennige); der Ruf erreicht „bekannt“', beutel2.kandidat && beutel2.text === 'Beutel aufheben' && beutel2.beutel === 1 && beutel2.schritt === 1 && beutel2.weg !== 'fundbeutel' && beutel2.wahl.includes('Hier ist Euer Beutel.') && beutel2.wahl.includes('Ich habe nichts gefunden.') && beutel2.lohn === '2,1,0,fertig,Beutel zurückgegeben' && beutel2.stufe === 'bekannt', beutel2.lohn);

  const bote = await z(seite, () => {
    const s = window.__spiel, T = window.T, e = T.e, zz = e.zustand, aus = {};
    aus.vorher = T.sprich('hirte'); aus.satz = T.blase();
    T.sprich('bauer1'); aus.wieder = T.waehle('Kann ich etwas für Euch tun?'); T.waehle('Das übernehme ich.');
    aus.furt = s.WELT.gewaesser ? 1 : 0; aus.ort = [Math.round(e.hirte.pos.x), Math.round(e.hirte.pos.z)].join(); aus.trocken = s.gelaende.wassertiefe(e.hirte.pos.x, e.hirte.pos.z) <= 0;
    aus.beimHirten = T.sprich('hirte'); s.kam.zustand.gier = s.f.gier + 0.9; s.kam.zustand.neigung = -0.1; T.waehle(/Berthold lässt ausrichten/); aus.antwort = T.blase(); aus.schritt = zz.auftraege.bote.schritt;
    return aus;
  });
  await warte(700);
  await seite.screenshot({ path: `${AUFNAHMEN}/x8-07-hirte.png` });
  const bote2 = await z(seite, () => { const T = window.T, zz = T.e.zustand; T.sprich('bauer1'); const pf = zz.pf; T.waehle(/Ulrich kommt/); return [zz.pf - pf, zz.auftraege.bote.stand].join(); });
  // (Etappe M7: Auf der neuen Skala ist die Figur hier schon „bekannt“; dann grüßt auch der Hirte freundlich)
  pruefe('Nachricht für den Hirten: Der abgebrochene Auftrag lässt sich wieder annehmen; der Hirte steht an der Furt, lässt sich ansprechen und antwortet', bote.vorher && bote.vorher.length === 0 && /Herde|Bach|Fuß|Augenblick|wie gerufen|Schön, Euch/.test(bote.satz) && bote.wieder && bote.trocken && bote.beimHirten.length === 2 && /kein Tier/.test(bote.antwort) && bote.schritt === 1 && bote2 === '3,fertig', `Hirte bei ${bote.ort}; „${bote.antwort}“`);

  const pferd = await z(seite, () => {
    const s = window.__spiel, T = window.T, zz = T.e.zustand, C = s.CONFIG.auftraege, M = s.DORF.mitte, aus = {};
    T.sprich('knecht'); T.waehle('Kann ich helfen?'); T.waehle('Das übernehme ich.');
    const tx = M.x + C.trog.x, tz = M.z + C.trog.z;
    // (Etappe M5: die Figur weiter weg; näher als 3,6 m bleibt das Pferd ruhig stehen, und mit dem Herumgehen im Areal
    // kann es ihr so nahe kommen)
    s.pferd.verhalten.zustand.an = true; s.setzePferd(tx + 3, tz + 0.5, -Math.PI / 2, false); s.pferd.verhalten.setzeMitte(tx + 3, tz + 0.5); s.setzeFigur(tx + 9, tz + 7, -2);
    s.kam.zustand.gier = -2;
    let t = 0; for (; t < 300 && zz.auftraege.pferd.schritt === 0; t += 0.5) s.simuliere(0.5);
    // (Etappe M5: Am Trog tritt es noch heran, bis das Maul über dem Wasser ist)
    for (let i = 0; i < 16 && s.pferd.verhalten.zustand.trinkPhase === 'senken'; i++) s.simuliere(0.5);
    aus.t = t; aus.art = s.pferd.verhalten.zustand.art; aus.schritt = zz.auftraege.pferd.schritt; aus.amTrog = Math.hypot(s.pferd.zustand.pos.x - (M.x - 12), s.pferd.zustand.pos.z - (M.z + 12.5));
    return aus;
  });
  await warte(700);
  await seite.screenshot({ path: `${AUFNAHMEN}/x8-08-traenke.png` });
  const pferd2 = await z(seite, () => { const s = window.__spiel, T = window.T, zz = T.e.zustand; s.pferd.verhalten.zustand.an = false; s.setzePferd(60, 60, 0, false); T.sprich('knecht'); const a = T.hat('apfel'); T.waehle('Das Pferd hat gesoffen.'); return [T.hat('apfel') - a, zz.auftraege.pferd.stand].join(); });
  pruefe('Das Pferd tränken: An der Tränke im Dorf geht das Pferd von selbst zum Trog und säuft; Dietrich gibt einen Apfel', pferd.schritt === 1 && pferd.art === 'trinken' && pferd.amTrog < 2.4 && pferd2 === '1,fertig', `nach ${pferd.t} s, ${pferd.amTrog.toFixed(1)} m vom Trog`);

  const feuer = await z(seite, () => {
    const s = window.__spiel, T = window.T, zz = T.e.zustand, C = s.CONFIG.auftraege, M = s.DORF.mitte, aus = {};
    aus.frage = T.sprich('knecht'); T.waehle('Gibt es noch etwas zu tun?'); T.waehle('Das übernehme ich.');
    const fx = M.x + C.feuerwache.feuer.x, fz = M.z + C.feuerwache.feuer.z;
    while (T.hat('holzscheit')) s.inventar.gib('holzscheit');
    s.setzeFigur(fx, fz - 1.7, 0); s.kam.zustand.gier = 0; s.simuliere(0.5); aus.tags = T.text();
    s.tageslauf.setzeStunden(Math.floor(s.tageslauf.zustand.stunden / 24) * 24 + 21.5); s.simuliere(0.5); aus.nachts = T.text();
    T.lauf(3); aus.ohneHolz = !s.tageslauf.imZeitraffer && zz.auftraege.feuer.schritt === 0;
    s.inventar.nimm('holzscheit'); s.simuliere(0.3);
    s.aktion('aktion'); for (let n = 0; n < 200 && s.interaktion.zustand.phase !== 'wache'; n++) s.simuliere(0.05);
    s.simuliere(0.3); aus.phase = s.interaktion.zustand.phase; aus.raffer = s.tageslauf.imZeitraffer; aus.holz = T.hat('holzscheit');
    return aus;
  });
  await warte(700);
  await seite.screenshot({ path: `${AUFNAHMEN}/x8-09-feuerwache.png` });
  const feuer2 = await z(seite, () => {
    const s = window.__spiel, T = window.T, zz = T.e.zustand, aus = {};
    for (let n = 0; n < 4000 && s.interaktion.aktiv; n++) s.simuliere(0.25);
    aus.uhr = s.tageslauf.zustand.stunden % 24; aus.schritt = zz.auftraege.feuer.schritt; aus.frei = !s.physik.blockiert(s.f.pos.x, s.f.pos.z, s.f.pos.y, 0.1);
    T.sprich('knecht'); const pf = zz.pf; T.waehle('Das Feuer hat die ganze Nacht gebrannt.'); aus.lohn = [zz.pf - pf, zz.auftraege.feuer.stand].join();
    return aus;
  });
  pruefe('Feuerwache: „Feuer hüten“ gibt es nur nachts und nur mit einem Holzscheit; die Figur legt nach und wacht im Zeitraffer', feuer.frage.includes('Gibt es noch etwas zu tun?') && feuer.tags !== 'Feuer hüten' && feuer.nachts === 'Feuer hüten' && feuer.ohneHolz && feuer.phase === 'wache' && feuer.raffer && feuer.holz === 0, `tags „${feuer.tags}“, nachts „${feuer.nachts}“`);
  pruefe('Feuerwache: Am Morgen ist die Wache vorbei; Dietrich zahlt drei Pfennige', Math.abs(feuer2.uhr - 6) < 0.1 && feuer2.schritt === 1 && feuer2.frei && feuer2.lohn === '3,fertig', `${feuer2.uhr.toFixed(2)} Uhr`);

  const aepfel = await z(seite, () => {
    const s = window.__spiel, T = window.T, e = T.e, zz = e.zustand, aus = {};
    aus.jz0 = s.jahr.werte.jahreszeit; aus.fruehling = T.sprich('baeuerin1'); aus.fallobst0 = e.stellen.filter((q) => q.sache === 'apfel' && q.an).length;
    // (zum Herbst, und zwar am Tag: für die Aufnahme)
    for (let h = s.tageslauf.zustand.stunden; h < 400; h += 0.5) { s.tageslauf.setzeStunden(h); s.jahr.aktualisiere(); if (s.jahr.werte.jahreszeit === 'herbst' && s.jahr.werte.fortschritt < 0.4 && h % 24 > 9 && h % 24 < 15) break; }
    aus.jz = s.jahr.werte.jahreszeit; s.simuliere(0.5);
    aus.fallobst = e.stellen.filter((q) => q.sache === 'apfel' && q.an).length; aus.fruechte = e.fruechte.visible;
    aus.herbst = T.sprich('baeuerin1'); T.waehle('Kann ich helfen?'); aus.angebot = T.blase(); T.waehle('Das übernehme ich.');
    while (T.hat('apfel')) s.inventar.gib('apfel');
    aus.gesammelt = ['apfel0-0', 'apfel0-1', 'apfel1-0', 'apfel1-1'].map((id) => T.sammle(id)).join(); aus.aepfel = T.hat('apfel'); s.simuliere(0.5); aus.schritt = zz.auftraege.aepfel.schritt;
    const b = e.baeume[0]; s.setzeFigur(b.x + 3.5, b.z + 5, Math.atan2(-3.5, -5)); s.kam.zustand.gier = s.f.gier; s.kam.zustand.neigung = 0.12; s.simuliere(0.3);
    return aus;
  });
  await z(seite, () => window.__spiel.qualitaet.setzeModus('mittel'));
  await warte(4000);
  await seite.screenshot({ path: `${AUFNAHMEN}/x8-10-apfelbaum.png` });
  await z(seite, () => window.__spiel.qualitaet.setzeModus('einfach'));
  const aepfel2 = await z(seite, () => { const T = window.T, zz = T.e.zustand; T.sprich('baeuerin1'); const pf = zz.pf; T.waehle('Hier sind vier Äpfel.'); return { lohn: [zz.pf - pf, T.hat('apfel'), zz.auftraege.aepfel.stand].join(), ruf: zz.ruf, stufe: T.e.rufStufe().id, fertig: Object.values(zz.auftraege).filter((a) => a.stand === 'fertig').length }; });
  // (Etappe M7: Ab „geachtet“ steht zusätzlich „Gibt es etwas Neues?“ zur Wahl; geprüft wird, dass kein Auftrag kommt)
  pruefe('Äpfel auflesen gibt es nur im Herbst: Dann liegen Äpfel unter den beiden Bäumen', aepfel.jz0 !== 'herbst' && !aepfel.fruehling.includes('Kann ich helfen?') && aepfel.fallobst0 === 0 && aepfel.jz === 'herbst' && aepfel.fallobst === 6 && aepfel.fruechte && aepfel.herbst.includes('Kann ich helfen?'), `${aepfel.jz0}: ${aepfel.fallobst0}, ${aepfel.jz}: ${aepfel.fallobst} Stellen`);
  pruefe('Vier Äpfel auflesen und bei Gertrud abgeben: zwei Pfennige, ein Apfel bleibt', aepfel.gesammelt === 'true,true,true,true' && aepfel.aepfel === 4 && aepfel.schritt === 1 && aepfel2.lohn === '2,1,fertig', aepfel2.lohn);
  pruefe('Alle sieben Aufträge sind erledigt; der Ruf steht bei „geachtet“', aepfel2.fertig === 7 && aepfel2.stufe === 'geachtet', `Ruf ${aepfel2.ruf}`);

  // ----- Ruf: Gaben, Diebstahl vor Zeugen, Folgen -----
  console.log('\n— Ruf im Dorf —');
  const ruf = await z(seite, () => {
    const s = window.__spiel, T = window.T, e = T.e, zz = e.zustand, aus = {};
    const setze = T.setzeRuf = (n) => { e.aendereRuf(n - zz.ruf); s.simuliere(0.05); };
    const TX = T.texte = { zeuge: ['He! Das gehört Euch nicht.', 'Das habe ich gesehen.', 'So etwas spricht sich herum.'] };
    // Gaben: Ein gereichter Gegenstand hebt den Ruf, höchstens viermal am Tag
    setze(0); aus.fremd = e.rufStufe().id; zz.gaben = { tag: -1, zahl: 0 };
    while (T.hat('apfel') < 6) s.inventar.nimm('apfel');
    const b = T.nach('bauer1'); T.sprich('bauer1'); T.waehle('Lebt wohl.');
    aus.gaben = [];
    for (let i = 0; i < 6; i++) { b.angesprochen = 5; s.simuliere(0.3); if (i === 0) aus.reichText = T.text(); T.lauf(3); aus.gaben.push(zz.ruf); }
    // Diebstahl: Dinge in einem Haus gehören den Leuten. Niemand im Haus, Tür zu: Es sieht keiner
    const g = s.dorf.gebaeude.find((q) => q.id === 'wohnhaus1'), mitte = s.dorf.welt(g, 0, 0), a = T.nach('alte'), heim = a.pos.clone();
    const nimm = (id) => { const q = s.dorf.sachen.find((t) => t.id === id), dx = q.x - mitte.x, dz = q.z - mitte.z, d = Math.hypot(dx, dz); s.setzeFigur(q.x - (dx / d) * 0.75, q.z - (dz / d) * 0.75, Math.atan2(dx, dz), g.y0); s.kam.zustand.gier = Math.atan2(dx, dz); s.simuliere(0.2); return T.kandidat(); };
    setze(0);
    const erstes = nimm('s-brot1'), andere = erstes === 's-brot1' ? 's-krug1' : 's-brot1';
    aus.nahe = s.bewohner.liste.filter((q) => q.sichtbar && Math.hypot(q.pos.x - s.f.pos.x, q.pos.z - s.f.pos.z) < s.CONFIG.auftraege.ruf.zeugenWeite).length;
    aus.zeugeOhne = e.zeugeVon(s.f.pos.x, s.f.pos.y, s.f.pos.z);
    const sachen0 = s.inventar.werte().zahlSachen;
    T.lauf(4); aus.ohne = [s.inventar.werte().zahlSachen - sachen0, zz.ruf, zz.unbemerkt].join();
    // Mechthild steht im Haus und sieht zu
    nimm(andere); a.pos.set(mitte.x, g.y0, mitte.z); s.simuliere(0.1); a.pos.set(mitte.x, g.y0, mitte.z);
    aus.zeuge = (e.zeugeVon(s.f.pos.x, s.f.pos.y, s.f.pos.z) || {}).id;
    T.lauf(4); s.simuliere(0.2); aus.mit = [s.inventar.werte().zahlSachen - sachen0, zz.ruf].join(); aus.satz = T.blase(); aus.satzPasst = TX.zeuge.includes(aus.satz);
    a.pos.copy(heim);
    return aus;
  });
  await warte(600);
  await seite.screenshot({ path: `${AUFNAHMEN}/x8-11-zeugin.png` });
  pruefe('Gaben heben den Ruf: je gereichtem Gegenstand ein Viertelpunkt, höchstens vier am Tag', ruf.fremd === 'fremd' && /reichen$/.test(ruf.reichText) && ruf.gaben.join() === '0.25,0.5,0.75,1,1,1', `${ruf.reichText}: ${ruf.gaben.join(' ')}`);
  pruefe('Fremdes aus einem Haus nehmen, ohne dass es jemand sieht (Wände verdecken die Sicht): Der Ruf bleibt', ruf.nahe >= 1 && ruf.zeugeOhne === null && ruf.ohne === '1,0,1', `${ruf.nahe} Bewohner in der Nähe, keiner sieht es`);
  pruefe('Vor einer Zeugin: Der Ruf sinkt, sie sagt einen Satz dazu', ruf.zeuge === 'alte' && ruf.mit === '2,-1' && ruf.satzPasst, `„${ruf.satz}“`);

  const folgen = await z(seite, () => {
    const s = window.__spiel, T = window.T, e = T.e, zz = e.zustand, aus = {};
    // verrufen: knappe Antworten, kein Auftrag, kein Handel
    T.setzeRuf(-5); aus.verrufen = e.rufStufe().id; delete zz.auftraege.holz;
    aus.opt = T.sprich('schmied'); aus.gruss = T.blase();
    T.waehle('Kann ich helfen?'); aus.keinAuftrag = T.blase(); aus.zu = !e.gespraech.b;
    T.sprich('schmied'); T.waehle('Ich möchte handeln.'); aus.keinHandel = T.blase();
    // Bett im Holzhaus: erst ab „bekannt“
    const g = s.dorf.gebaeude.find((q) => q.id === 'leiterhaus'), bett = s.dorf.ziele.find((t) => t.art === 'bett' && s.dorf.innen(t.x, t.z) && s.dorf.innen(t.x, t.z).id === 'leiterhaus');
    const zumBett = () => { s.setzeFigur(bett.x + 0.9 * Math.sin(g.dreh), bett.z + 0.9 * Math.cos(g.dreh), g.dreh + Math.PI, bett.y); s.kam.zustand.gier = g.dreh + Math.PI; s.simuliere(0.3); if (T.kandidat() !== bett.id) { s.setzeFigur(bett.x - 0.9 * Math.sin(g.dreh), bett.z - 0.9 * Math.cos(g.dreh), g.dreh, bett.y); s.kam.zustand.gier = g.dreh; s.simuliere(0.3); } return T.text(); };
    T.setzeRuf(0); aus.bettText = zumBett(); s.aktion('aktion'); s.simuliere(1.5); aus.bettFremd = [s.interaktion.aktiv, s.tageslauf.imZeitraffer].join();
    T.setzeRuf(2); aus.bekannt = e.rufStufe().id; zumBett(); s.aktion('aktion'); s.simuliere(1.5); aus.bettBekannt = s.interaktion.aktiv;
    for (let n = 0; n < 2000 && s.interaktion.aktiv; n++) s.simuliere(0.25);
    aus.geschlafen = Math.abs((s.tageslauf.zustand.stunden % 24) - 6) < 0.2;
    // freundlicher Gruß ab „bekannt“ (jedes zweite Mal), Rabatt ab „geachtet“
    const gruesse = []; for (let i = 0; i < 2; i++) { T.sprich('alte'); gruesse.push(T.blase()); T.waehle('Lebt wohl.'); }
    aus.freundlich = gruesse.some((t) => ['Schön, Euch zu sehen.', 'Ihr kommt wie gerufen.', 'Für Euch habe ich immer einen Augenblick.'].includes(t));
    T.sprich('schmied'); T.waehle('Ich möchte handeln.'); aus.preis = T.optionen()[0];
    T.setzeRuf(5); T.sprich('schmied'); T.waehle('Ich möchte handeln.'); aus.rabatt = T.optionen()[0]; T.waehle('Das ist alles.'); T.waehle('Lebt wohl.');
    zz.auftraege.holz = { stand: 'fertig', schritt: 2, zahl: 0 };
    return aus;
  });
  pruefe('Folgen bei „verrufen“: knappe Antworten, kein neuer Auftrag, kein Handel', folgen.verrufen === 'verrufen' && ['Was wollt Ihr?', 'Ich habe zu tun.', 'Vor Euch schließt man hier die Truhen ab.'].includes(folgen.gruss) && /vertraue/.test(folgen.keinAuftrag) && folgen.zu && /handle ich nicht/.test(folgen.keinHandel), `„${folgen.gruss}“ / „${folgen.keinAuftrag}“`);
  pruefe('Bett im Holzhaus: als Fremder nicht, ab „bekannt“ darf man dort bis zum Morgen schlafen', folgen.bettText === 'Schlafen bis zum Morgen' && folgen.bettFremd === 'false,false' && folgen.bekannt === 'bekannt' && folgen.bettBekannt && folgen.geschlafen);
  pruefe('Ab „bekannt“ grüßen die Leute freundlich; ab „geachtet“ kostet Teureres einen Pfennig weniger', folgen.freundlich && /Seil kaufen \(5 Pfennige\)/.test(folgen.preis) && /Seil kaufen \(4 Pfennige\)/.test(folgen.rabatt), `${folgen.preis} → ${folgen.rabatt}`);

  // ----- Pfennige: Kauf, Verkauf, Essen -----
  console.log('\n— Pfennige, Handel, Essen —');
  const handel = await z(seite, () => {
    const s = window.__spiel, T = window.T, e = T.e, zz = e.zustand, aus = {};
    T.setzeRuf(0); zz.pf = 6;
    while (T.hat('holzscheit') < 2) s.inventar.nimm('holzscheit'); while (T.hat('holzscheit') > 2) s.inventar.gib('holzscheit');
    while (T.hat('seil')) s.inventar.gib('seil'); while (T.hat('brot')) s.inventar.gib('brot');
    aus.haupt = T.sprich('schmied'); T.waehle('Ich möchte handeln.'); aus.gruss = T.blase(); aus.opt = T.optionen(); aus.kopf = e.feld.querySelector('.kopf').textContent;
    T.waehle(/Seil kaufen/); aus.kauf = [zz.pf, T.hat('seil')].join();
    T.waehle(/Messer kaufen/); aus.zuTeuer = [zz.pf, T.blase()].join(' ');
    T.waehle(/Holzscheit verkaufen/); T.waehle(/Holzscheit verkaufen/); aus.verkauf = [zz.pf, T.hat('holzscheit')].join(); aus.ohneHolz = !T.optionen().some((t) => /verkaufen/.test(t));
    return aus;
  });
  await warte(600);
  await seite.screenshot({ path: `${AUFNAHMEN}/x8-12-handel.png` });
  const handel2 = await z(seite, () => {
    const s = window.__spiel, T = window.T, e = T.e, zz = e.zustand, aus = {};
    T.waehle('Das ist alles.'); aus.zurueck = T.optionen();
    T.sprich('alte'); T.waehle('Habt Ihr etwas zu verkaufen?'); aus.opt = T.optionen(); T.waehle(/Brot kaufen/); aus.brot = [zz.pf, T.hat('brot')].join(); T.waehle('Das ist alles.'); T.waehle('Lebt wohl.');
    s.setzeFigur(s.f.pos.x + 6, s.f.pos.z + 6, 0); s.simuliere(0.3);
    // Erholung der Ausdauer im Stehen, vor dem Essen
    const erholung = () => { s.f.ausdauer = 20; s.simuliere(0.2); const a0 = s.f.ausdauer; s.simuliere(2); return (s.f.ausdauer - a0) / 2; };
    zz.satt = 0; aus.ohne = erholung();
    s.aktion('menue'); s.ui.zeigeMenue('inventar');
    aus.knopf = !!s.ui.tafel.querySelector('button[data-a="essen"][data-w="brot"]'); aus.keinKnopf = !s.ui.tafel.querySelector('button[data-a="essen"][data-w="seil"]');
    return aus;
  });
  await seite.click('button[data-a="essen"][data-w="brot"]');
  await warte(300);
  await seite.screenshot({ path: `${AUFNAHMEN}/x8-13-inventar.png` });
  const essen = await z(seite, () => {
    const s = window.__spiel, T = window.T, zz = T.e.zustand, aus = {};
    aus.brot = T.hat('brot'); aus.satt = zz.satt; aus.knopfWeg = !s.ui.tafel.querySelector('button[data-a="essen"][data-w="brot"]');
    s.aktion('weiter');
    s.f.ausdauer = 20; s.simuliere(0.2); const a0 = s.f.ausdauer; s.simuliere(2); aus.mit = (s.f.ausdauer - a0) / 2; aus.sattDanach = zz.satt;
    zz.satt = 0.5; s.simuliere(1); aus.vorbei = zz.satt;
    return aus;
  });
  pruefe('Handel beim Schmied: Preise aus den Daten (Seil, Messer, Axt), Stand der Pfennige im Kopf; Seil gekauft, für das Messer reicht es nicht', handel.haupt.includes('Ich möchte handeln.') && /Seil/.test(handel.gruss) && /Seil kaufen \(5 Pfennige\)/.test(handel.opt[0]) && /Messer kaufen \(8 Pfennige\)/.test(handel.opt[1]) && /Axt kaufen \(12 Pfennige\)/.test(handel.opt[2]) && /Holzscheit verkaufen \(1 Pfennig\)/.test(handel.opt[3]) && /Sie haben 6 Pfennige/.test(handel.kopf) && handel.kauf === '1,1' && /^1 Dafür reicht/.test(handel.zuTeuer), handel.opt.join(' | '));
  pruefe('Verkauf: Zwei Holzscheite bringen zwei Pfennige; ohne Ware entfällt das Angebot; „Das ist alles.“ führt zurück', handel.verkauf === '3,0' && handel.ohneHolz && handel2.zurueck.includes('Ich möchte handeln.'), handel.verkauf);
  pruefe('Handel bei Mechthild: Brot und Äpfel', /Brot kaufen \(2 Pfennige\)/.test(handel2.opt[0]) && /Apfel kaufen \(1 Pfennig\)/.test(handel2.opt[1]) && handel2.brot === '1,1', handel2.opt.join(' | '));
  pruefe('Essen im Inventar: Knopf nur bei Essbarem; nach dem Brot erholt sich die Ausdauer einige Minuten lang schneller', handel2.knopf && handel2.keinKnopf && essen.brot === 0 && essen.knopfWeg && essen.satt > 200 && essen.mit > handel2.ohne * 1.4 && essen.mit < handel2.ohne * 1.8 && essen.sattDanach < essen.satt && essen.vorbei === 0, `${handel2.ohne.toFixed(1)} → ${essen.mit.toFixed(1)} je Sekunde, ${Math.round(essen.satt)} s`);

  // ----- Spielstand -----
  console.log('\n— Spielstand —');
  const stand = await z(seite, () => {
    const s = window.__spiel, T = window.T, e = T.e, aus = {};
    // ein offener Auftrag mit Eimer, damit auch der Zwischenstand gesichert wird
    delete e.zustand.auftraege.wasser; T.sprich('baeuerin1'); T.waehle('Kann ich helfen?'); T.waehle('Das übernehme ich.'); T.zumBrunnen(); T.lauf(20);
    e.zustand.satt = 123; T.setzeRuf(2);
    const vor = JSON.stringify(e.lies()); aus.vor = e.lies();
    const code = s.speicher.exportiere(s.standDaten()); aus.kennung = code.slice(0, 3);
    s.neuesSpiel(); aus.neu = JSON.stringify([e.zustand.pf, e.zustand.ruf, Object.keys(e.zustand.auftraege).length, e.zustand.verfolgt, T.hat('wassereimer')]);
    s.simuliere(0.3);
    s.wendeStandAn(s.speicher.importiere(code)); s.simuliere(0.3);
    aus.gleich = JSON.stringify(e.lies()) === vor; aus.eimer = T.hat('wassereimer'); aus.stufe = e.rufStufe().id;
    s.einstellungen.hinweise = false; s.ui.verbergeHinweis(); s.pferd.verhalten.zustand.an = false;
    return aus;
  });
  await warte(800);
  const standHud = await z(seite, () => { const el = document.querySelector('#ziel'); return { sichtbar: !el.classList.contains('versteckt'), text: el.textContent }; });
  pruefe('Spielstand: Pfennige, Ruf, offene und erledigte Aufträge, verfolgter Auftrag, Sättigung überstehen Code-Export und -Import; ein neues Spiel beginnt leer', stand.kennung === 'MAX' && stand.neu === '[2,0,0,null,0]' && stand.gleich && stand.eimer === 1 && stand.stufe === 'bekannt' && stand.vor.auftraege.wasser.schritt === 1 && Object.values(stand.vor.auftraege).filter((a) => a.stand === 'fertig').length === 6, JSON.stringify(stand.vor).slice(0, 150));
  pruefe('Nach dem Laden zeigt das Spielbild wieder das laufende Ziel', standHud.sichtbar && /Wasser für den Kessel/.test(standHud.text) && /Gertrud/.test(standHud.text), standHud.text.slice(0, 60));
  // Zielanzeige abschaltbar, Richtungsangabe wahlweise
  await z(seite, () => { const s = window.__spiel; s.aktion('menue'); s.ui.zeigeMenue('einstellungen'); });
  const schalter = await z(seite, () => ({ ziel: !!document.querySelector('#e-zielanzeige') && document.querySelector('#e-zielanzeige').checked, richtung: !!document.querySelector('#e-zielrichtung') && !document.querySelector('#e-zielrichtung').checked }));
  await seite.click('#e-zielrichtung'); await z(seite, () => window.__spiel.aktion('weiter')); await warte(800);
  const richtung = await z(seite, () => { const r = document.querySelector('#ziel .richtung'); return { sichtbar: !r.classList.contains('versteckt'), text: r.textContent }; });
  await seite.screenshot({ path: `${AUFNAHMEN}/x8-14-richtung.png` });
  await z(seite, () => { const s = window.__spiel; s.aktion('menue'); s.ui.zeigeMenue('einstellungen'); });
  await seite.click('#e-zielanzeige'); await z(seite, () => window.__spiel.aktion('weiter')); await warte(800);
  const aus = await z(seite, () => document.querySelector('#ziel').classList.contains('versteckt'));
  pruefe('Einstellungen: Die Zielanzeige lässt sich abschalten; die Richtungsangabe ist wahlweise (Standard aus)', schalter.ziel && schalter.richtung && richtung.sichtbar && /(Norden|Süden|Osten|Westen|nah)/.test(richtung.text) && aus, richtung.text);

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
