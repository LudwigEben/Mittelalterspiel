// Browsertest der Etappe E11 (Oberfläche und Musik): Schriften aus dem Projekt, Pergament-Gestaltung mit
// ausreichendem Kontrast, alle Menüseiten mit ihren Kennungen, Lesbarkeit auf Tablet-Größe, Symbole der
// Bedienelemente, Rückmeldung bei Berührung, Option zum Ausblenden der Anzeigen, Musik.
// Aufruf: npm run build && TEST_PORT=4183 node tests/x-oberflaeche.mjs
import { starteServer, oeffne, AUFNAHMEN } from './hilfe.mjs';
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { STUECKE } from '../src/daten/musik.js';
import { zerlegeGesang, erzeugeGesang, dauerGesang } from '../src/ton/gesang.js';

const WURZEL = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

fs.mkdirSync(AUFNAHMEN, { recursive: true });
const ergebnisse = [];
function pruefe(name, ok, info = '') {
  ergebnisse.push({ name, ok: !!ok });
  console.log(`${ok ? '  ok   ' : 'FEHLER '} ${name}${info ? `  (${info})` : ''}`);
}
const z = (seite, fn, arg) => seite.evaluate(fn, arg);
const SEITEN = {
  haupt: ['[data-a="weiter"]', '[data-s="inventar"]', '[data-s="einstellungen"]', '[data-s="kodex"]', '[data-s="journal"]', '[data-s="ueber"]', '[data-a="fotomodus"]', '[data-a="diagnose"]'],
  zeit: ['[data-a="rasten"]', '[data-a="warten"]'],
  code: ['#code-feld', '[data-a="codeErzeugen"]', '[data-a="codeEinlesen"]'],
  inventar: ['#i-summe', '#i-last', '#i-sachen', '[data-teil]', '[data-kleidung]'],
  einstellungen: ['#e-qualitaet', '#e-laut', '#e-stumm', '#e-empf', '#e-kamerafolgt', '#e-figursteuerung', '#e-nacht', '#e-tag', '#e-hinweise', '#e-umgebung', '#e-kodexMeldung', '#e-zielanzeige', '#e-anzeigenRuhig', '#e-musik', '#e-musikAus'],
  steuerung: ['dl.steuerung'],
  journal: ['.journal', '#j-summe'],
  kodex: ['.kodex', '#kodex-summe', '#kodex-rubriken', '#kodex-eintraege', '#kodex-zurueck'],
  ueber: ['.ueber', '#ueber-nachweise'],
};
// Kontrastverhältnis zweier Farben (WCAG) im Browser berechnen
const KONTRAST = `(a, b) => { const l = (t) => { const m = /rgba?\\(([^)]+)\\)/.exec(t)[1].split(',').map(Number); const k = m.slice(0, 3).map((v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }); return 0.2126 * k[0] + 0.7152 * k[1] + 0.0722 * k[2]; }; const x = l(a), y = l(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); }`;

const server = await starteServer();
let abbruch = null;
try {
  // ----- Startbildschirm, Schriften, Ladeanzeige -----
  console.log('\n— Startbildschirm und Schriften —');
  const { browser, seite, fehler } = await oeffne({ touch: true, breite: 1024, hoehe: 768 });
  await seite.waitForFunction(() => !document.querySelector('#start-knoepfe').classList.contains('versteckt'), null, { timeout: 120000 });
  await z(seite, () => document.fonts.ready);
  const schrift = await z(seite, async () => {
    await Promise.all([document.fonts.load('17px Vollkorn', 'Größe äöüß'), document.fonts.load('600 17px Vollkorn', 'ß'), document.fonts.load('26px "Uncial Antiqua"', 'Menü ß')]);
    const dateien = performance.getEntriesByType('resource').map((e) => e.name).filter((n) => /\.woff2/.test(n));
    // (Breite eines Probeworts mit Umlauten und ß: weicht sie vom Rückfall ab, zeichnet die Schrift diese Zeichen selbst)
    const breite = (fam) => { const c = document.createElement('canvas').getContext('2d'); c.font = `40px ${fam}`; return c.measureText('Größe Äpfel Übung süß').width; };
    return {
      text: document.fonts.check('17px Vollkorn', 'Größe äöüß'), fett: document.fonts.check('600 17px Vollkorn', 'ß'), schmuck: document.fonts.check('26px "Uncial Antiqua"', 'Menü ß'),
      familie: getComputedStyle(document.body).fontFamily, titel: getComputedStyle(document.querySelector('#start h1')).fontFamily,
      dateien, fremd: dateien.filter((n) => !n.startsWith(location.origin)),
      eigen: breite('Vollkorn, monospace') !== breite('monospace') && breite('"Uncial Antiqua", monospace') !== breite('monospace'),
      rueckfall: /Georgia|serif/.test(getComputedStyle(document.body).fontFamily),
    };
  });
  pruefe('Text- und Auszeichnungsschrift sind geladen (mit Umlauten und ß), kommen aus dem Projekt und haben eine Systemschrift als Rückfall', schrift.text && schrift.fett && schrift.schmuck && schrift.eigen && /Vollkorn/.test(schrift.familie) && /Uncial Antiqua/.test(schrift.titel) && schrift.dateien.length >= 2 && !schrift.fremd.length && schrift.rueckfall, `${schrift.dateien.length} Schriftdateien, Titel in ${schrift.titel.split(',')[0]}`);
  const start = await z(seite, () => {
    const s = window.__spiel, da = (q) => !!document.querySelector(q), t = document.querySelector('#start .tafel'), r = t.getBoundingClientRect();
    const aus = { kennungen: ['#start', '#start-text', '#start-knoepfe', '#s-neu', '#s-code', '#s-ueber', '#s-fortsetzen', '#start-tipp', '#start-balken'].filter((q) => !da(q)), imBild: r.left >= 0 && r.top >= 0 && r.right <= innerWidth && r.bottom <= innerHeight };
    aus.pergament = /data:image\/png/.test(getComputedStyle(t).backgroundImage);
    document.querySelector('#start-balken').classList.remove('versteckt');
    s.ui.startFortschritt(0.5);
    aus.text = document.querySelector('#start-text').textContent; aus.balken = document.querySelector('#start-balken > div').style.transform;
    s.ui.zeigeStart(false);
    aus.balkenWeg = document.querySelector('#start-balken').classList.contains('versteckt'); aus.textDanach = document.querySelector('#start-text').textContent;
    return aus;
  });
  pruefe('Startbildschirm: Kennungen erhalten, Tafel als Pergament im Bild, Ladeanzeige mit Text und Balken', !start.kennungen.length && start.imBild && start.pergament && /geladen … 50 %/.test(start.text) && /scaleX\(0\.5\)/.test(start.balken) && start.balkenWeg && !/geladen/.test(start.textDanach), start.kennungen.join(',') || start.text);
  await seite.screenshot({ path: path.join(AUFNAHMEN, 'x-oberflaeche-start.png') });

  // ----- Baukasten -----
  await seite.tap('#s-neu');
  const bau = await z(seite, () => { const w = document.querySelector('#b-wahl'), st = getComputedStyle(w); return { offen: !document.querySelector('#baukasten').classList.contains('versteckt'), pergament: /data:image\/png/.test(st.backgroundImage), kennungen: ['#b-leinwand', '#b-groesse', '#b-statur', '#b-haut', '#b-start', '#b-zurueck'].filter((q) => !document.querySelector(q)), knopf: document.querySelector('#b-start').getBoundingClientRect().height }; });
  pruefe('Figurenbaukasten: Wahlseite als Pergament, Kennungen erhalten, Knöpfe groß genug', bau.offen && bau.pergament && !bau.kennungen.length && bau.knopf >= 44, `Knopfhöhe ${bau.knopf}`);
  await seite.tap('#b-start');
  await z(seite, () => { const s = window.__spiel; s.einstellungen.hinweise = false; s.ui.verbergeHinweis(); s.pferd.verhalten.zustand.an = false; s.setzePferd(60, 60, 0, false); s.qualitaet.setzeModus('einfach'); });

  // ----- Menüseiten auf beiden Tablet-Größen -----
  console.log('\n— Menüseiten —');
  for (const [breite, hoehe] of [[1024, 768], [820, 1180]]) {
    await seite.setViewportSize({ width: breite, height: hoehe });
    const bericht = await z(seite, ({ SEITEN, KONTRAST }) => {
      // Hintergrund eines Elements: der nächste Vorfahr mit eigener Farbe oder einem Verlauf (dessen erste Farbe)
      const grund = (el) => { for (let e = el; e; e = e.parentElement) { const st = getComputedStyle(e), v = /gradient\((rgba?\([^)]+\))/.exec(st.backgroundImage); if (v && e.tagName === 'BUTTON') return v[1]; if (!/rgba\(0, 0, 0, 0\)|transparent/.test(st.backgroundColor) && !/rgba\([^)]*, 0\.[0-4]\d*\)/.test(st.backgroundColor)) return st.backgroundColor; } return 'rgb(0, 0, 0)'; };
      const s = window.__spiel, kontrast = eval(KONTRAST), aus = { fehlt: [], klein: [], kontrast: [], breit: [], ohneTitel: [], ohneZurueck: [], knopf: [], werte: {} };
      for (const [id, kennungen] of Object.entries(SEITEN)) {
        s.ui.zeigeMenue(id);
        const t = document.querySelector('#menue-tafel'), r = t.getBoundingClientRect(), blatt = getComputedStyle(t).backgroundColor;
        if (s.ui.seite !== id) aus.fehlt.push(`${id}: öffnet nicht`);
        for (const q of kennungen) if (!t.querySelector(q)) aus.fehlt.push(`${id}: ${q}`);
        if (!t.querySelector('h2')) aus.ohneTitel.push(id);
        if (!t.querySelector('button[data-s], button[data-a="weiter"]')) aus.ohneZurueck.push(id);
        if (r.left < 0 || r.right > innerWidth || r.top < 0 || r.bottom > innerHeight || t.scrollWidth > t.clientWidth + 1) aus.breit.push(id);
        if (!/data:image\/png/.test(getComputedStyle(t).backgroundImage)) aus.fehlt.push(`${id}: kein Pergament`);
        // Lesbarkeit: Fließtext mindestens 14 Bildpunkte, Kontrast zum Blatt mindestens 4,5 : 1; Knöpfe mindestens 40 hoch
        let kleinste = 99, schwach = 99;
        for (const el of t.querySelectorAll('p, label, dd, dt, li, h2, h3, button, small, select, span')) {
          if (!el.textContent.trim() || !el.getClientRects().length) continue;
          const st = getComputedStyle(el), gr = parseFloat(st.fontSize);
          if (el.closest('textarea') || el.tagName === 'SMALL' && el.closest('.nachweise')) continue;
          kleinste = Math.min(kleinste, gr);
          const k = kontrast(st.color, grund(el));
          if (k < schwach) schwach = k;
          if (k < 4.5) aus.kontrast.push(`${id}: ${el.tagName} „${el.textContent.trim().slice(0, 18)}“ ${k.toFixed(1)}`);
          if (gr < 13) aus.klein.push(`${id}: ${el.tagName} ${gr}`);
        }
        for (const b of t.querySelectorAll('button')) { const h = b.getBoundingClientRect().height; if (h && h < 40) aus.knopf.push(`${id}: ${b.textContent.trim().slice(0, 14)} ${h}`); }
        aus.werte[id] = `${kleinste}px/${schwach.toFixed(1)}`;
      }
      s.ui.schliesseMenue();
      return aus;
    }, { SEITEN, KONTRAST });
    const lage = `${breite}×${hoehe}`;
    pruefe(`${lage}: alle neun Menüseiten öffnen sich als Pergament, mit Titel, Weg zurück und ihren Kennungen`, !bericht.fehlt.length && !bericht.ohneTitel.length && !bericht.ohneZurueck.length, bericht.fehlt.concat(bericht.ohneTitel, bericht.ohneZurueck).slice(0, 4).join(' | '));
    pruefe(`${lage}: Tafeln bleiben im Bild, Schrift mindestens 13 Bildpunkte, Kontrast mindestens 4,5 : 1, Knöpfe mindestens 40 hoch`, !bericht.breit.length && !bericht.klein.length && !bericht.kontrast.length && !bericht.knopf.length, bericht.breit.concat(bericht.klein, bericht.kontrast, bericht.knopf).slice(0, 4).join(' | ') || Object.entries(bericht.werte).map(([k, v]) => `${k} ${v}`).join(', '));
  }
  await seite.setViewportSize({ width: 1024, height: 768 });
  await z(seite, () => window.__spiel.ui.zeigeMenue('haupt'));
  await seite.screenshot({ path: path.join(AUFNAHMEN, 'x-oberflaeche-menue.png') });
  const spalten = await z(seite, () => { const k = [...document.querySelectorAll('#menue-tafel .menue-haupt button')].map((b) => b.getBoundingClientRect()), t = document.querySelector('#menue-tafel'); return { zwei: k[1].top === k[2].top && k[1].right <= k[2].left, ohneRollen: t.scrollHeight <= t.clientHeight + 1, zahl: k.length }; });
  pruefe('Hauptmenü auf dem Tablet: zwei Spalten, alle Punkte ohne Rollen erreichbar', spalten.zwei && spalten.ohneRollen, `${spalten.zahl} Punkte`);
  await z(seite, () => window.__spiel.ui.schliesseMenue());

  // ----- Bedienelemente im Spielbild -----
  console.log('\n— Bedienelemente im Spielbild —');
  const hud = await z(seite, () => {
    const s = window.__spiel, aus = { fehlt: [], ohneSymbol: [], ohneText: [] };
    for (const q of ['#hud', '#hud-links', '#uhr', '#umwelt', '#ausdauer', '#ausdauer-balken', '#pferd-ausdauer', '#pferd-balken', '#hud-rechts', '#touch', '#stick', '#stick-ring', '#stick-knopf', '#k-fackel', '#k-sicht', '#k-menue', '#k-pfiff', '#k-schleichen', '#k-sprint', '#k-springen', '#k-pferd', '#k-aktion', '#sprechblase', '#meldungen', '#hinweis', '#zeitraffer', '#zr-uhr', '#zr-abbrechen', '#diagnose', '#auswahl', '#ziel', '#muehle', '#foto-ende']) if (!document.querySelector(q)) aus.fehlt.push(q);
    document.querySelector('#k-pferd').textContent = 'Aufsitzen'; document.querySelector('#k-aktion').textContent = 'Aufheben';
    for (const k of ['fackel', 'sicht', 'menue', 'pfiff', 'schleichen', 'sprint', 'springen', 'pferd', 'aktion']) {
      const el = document.querySelector(`#k-${k}`), st = getComputedStyle(el, '::before'), maske = st.maskImage || st.webkitMaskImage || '';
      if (!/^url\("data:image\/svg\+xml/.test(maske) || parseFloat(st.width) < 20) aus.ohneSymbol.push(k);
      if (!el.textContent.trim()) aus.ohneText.push(k);
    }
    document.querySelector('#k-pferd').textContent = ''; document.querySelector('#k-aktion').textContent = '';
    const r = (q) => document.querySelector(q).getBoundingClientRect(), ST = s.CONFIG.touch.stick;
    const ring = r('#stick-ring'), sp = r('#k-springen'), sn = r('#k-sprint'), sl = r('#k-schleichen');
    aus.stick = Math.abs(ring.left + ring.width / 2 - ST.mitteLinks) < 1.5 && Math.abs(innerHeight - (ring.top + ring.height / 2) - ST.mitteUnten) < 1.5 && Math.abs(ring.width - ST.radius * 2) < 1.5;
    aus.tasten = `${Math.round(sp.width)}×${Math.round(sp.height)} ${Math.round(sn.width)}×${Math.round(sn.height)} ${Math.round(sl.width)}×${Math.round(sl.height)}`;
    aus.lage = Math.round(innerWidth - sp.right) === 26 && Math.round(innerHeight - sp.bottom) === 34 && Math.round(innerWidth - sn.right) === 132 && Math.round(innerHeight - sn.bottom) === 26 && Math.round(innerWidth - sl.right) === 40 && Math.round(innerHeight - sl.bottom) === 140;
    aus.galopp = (() => { s.ui.setzeReiten(true); const a = getComputedStyle(document.querySelector('#k-sprint'), '::before'); const m1 = a.maskImage || a.webkitMaskImage, t1 = document.querySelector('#k-sprint').textContent; s.ui.setzeReiten(false); const b = getComputedStyle(document.querySelector('#k-sprint'), '::before'); return t1 === 'Galopp' && m1 !== (b.maskImage || b.webkitMaskImage) && document.querySelector('#k-sprint').textContent === 'Sprint'; })();
    aus.oben = [...document.querySelectorAll('#hud-rechts button')].filter((b) => !b.classList.contains('versteckt')).map((b) => b.getBoundingClientRect()).every((q) => q.height >= 44 && q.width >= 60);
    aus.uhr = parseFloat(getComputedStyle(document.querySelector('#uhr')).fontSize); aus.balken = r('#ausdauer').height;
    return aus;
  });
  pruefe('Alle Elemente des Spielbilds behalten ihre Kennungen', !hud.fehlt.length, hud.fehlt.join(','));
  pruefe('Neun Bedienelemente tragen ein gezeichnetes Symbol (SVG) und weiter ihre Beschriftung; im Sattel wechselt das Symbol des Sprint-Knopfs', !hud.ohneSymbol.length && !hud.ohneText.length && hud.galopp, hud.ohneSymbol.concat(hud.ohneText).join(','));
  pruefe('Lage und Größe von Stick und Tasten sind unverändert (92, 76, 76; Abstände zum Rand); Knöpfe oben mindestens 44 hoch', hud.stick && hud.lage && hud.tasten === '92×92 76×76 76×76' && hud.oben, hud.tasten);
  pruefe('Anzeigen sind klein und ruhig (Uhr höchstens 15 Bildpunkte, Ausdauerbalken höchstens 8 hoch)', hud.uhr <= 15 && hud.balken <= 8, `Uhr ${hud.uhr}, Balken ${hud.balken}`);
  // Berührung: löst sofort aus und leuchtet kurz auf
  const vorher = await z(seite, () => window.__spiel.fackel.zustand.an);
  const druck = await z(seite, async () => {
    const el = document.querySelector('#k-fackel'), r = el.getBoundingClientRect();
    el.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, cancelable: true, pointerId: 7, pointerType: 'touch', clientX: r.left + 5, clientY: r.top + 5 }));
    const sofort = { klasse: el.classList.contains('gedrueckt'), an: window.__spiel.fackel.zustand.an, hoehe: el.getBoundingClientRect().height, farbe: getComputedStyle(el).backgroundColor };
    await new Promise((q) => setTimeout(q, 420));
    return { ...sofort, danach: el.classList.contains('gedrueckt'), hoeheDanach: el.getBoundingClientRect().height };
  });
  pruefe('Ein Knopf löst bei der Berührung aus und leuchtet kurz auf, ohne seine Größe zu ändern', druck.klasse && druck.an !== vorher && !druck.danach && druck.hoehe === druck.hoeheDanach, `Farbe ${druck.farbe}`);
  await z(seite, () => { const s = window.__spiel; if (s.fackel.zustand.an) s.aktion('fackel'); });

  // ----- Option „Anzeigen ausblenden, wenn nichts zu tun ist“ -----
  const ruhe = await z(seite, async () => {
    const s = window.__spiel, a = s.erweiterungen.anzeigen, hudEl = document.querySelector('#hud'), aus = {};
    const lage = { raffer: false, reitet: false, drinnen: null, aktiv: true, pausiert: false };
    document.querySelector('#meldungen').innerHTML = ''; s.ui.verbergeHinweis();
    s.f.ausdauer = s.f.ausdauerMax;
    aus.standard = s.einstellungen.anzeigenRuhig === undefined || s.einstellungen.anzeigenRuhig === false;
    a.bild(10, lage); aus.ausBleibt = !hudEl.classList.contains('ruhig');
    s.aktion('einstellung', { name: 'anzeigenRuhig', wert: true });
    a.bild(1, lage); aus.nochNicht = !hudEl.classList.contains('ruhig');
    a.bild(10, lage); aus.ruhig = hudEl.classList.contains('ruhig');
    await new Promise((q) => setTimeout(q, 900));
    hudEl.classList.add('ruhig');   // (die laufende Bildschleife kann inzwischen einen Anlass gefunden haben)
    await new Promise((q) => setTimeout(q, 700));
    const o = (q) => Number(getComputedStyle(document.querySelector(q)).opacity);
    document.querySelector('#k-aktion').classList.remove('versteckt');
    aus.sicht = { uhr: o('#uhr'), balken: o('#ausdauer'), knoepfe: o('#hud-rechts'), aktion: o('#k-aktion'), ziel: o('#ziel') };
    document.querySelector('#k-aktion').classList.add('versteckt');
    s.f.ausdauer = s.f.ausdauerMax * 0.5; a.bild(0.02, lage); aus.ausdauer = !hudEl.classList.contains('ruhig') && a.zustand.anlass === 'ausdauer';
    s.f.ausdauer = s.f.ausdauerMax; a.bild(10, lage); aus.wiederRuhig = hudEl.classList.contains('ruhig');
    s.ui.meldung('Probe', '', 400); a.bild(0.02, lage); aus.meldung = !hudEl.classList.contains('ruhig');
    await new Promise((q) => setTimeout(q, 600)); a.bild(10, lage);
    document.querySelector('#k-sicht').dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, cancelable: true, pointerId: 8, pointerType: 'touch' }));
    a.bild(0.02, lage); aus.knopf = !hudEl.classList.contains('ruhig') && a.zustand.anlass === 'knopf';
    s.aktion('perspektive');
    s.aktion('einstellung', { name: 'anzeigenRuhig', wert: false }); a.bild(10, lage); aus.aus = !hudEl.classList.contains('ruhig');
    return aus;
  });
  pruefe('Option „Anzeigen ausblenden“: Standard aus; eingeschaltet treten Uhr, Balken und Knöpfe nach einigen Sekunden ohne Anlass zurück, Aktionstaste und Ziel bleiben', ruhe.standard && ruhe.ausBleibt && ruhe.nochNicht && ruhe.ruhig && ruhe.sicht.uhr < 0.05 && ruhe.sicht.balken < 0.05 && ruhe.sicht.knoepfe < 0.5 && ruhe.sicht.knoepfe > 0.1 && ruhe.sicht.aktion === 1 && ruhe.sicht.ziel === 1, JSON.stringify(ruhe.sicht));
  pruefe('Verbrauchte Ausdauer, eine Meldung oder ein Knopfdruck holen die Anzeigen sofort zurück; ausgeschaltet bleibt alles sichtbar', ruhe.ausdauer && ruhe.wiederRuhig && ruhe.meldung && ruhe.knopf && ruhe.aus, JSON.stringify(ruhe));
  await seite.screenshot({ path: path.join(AUFNAHMEN, 'x-oberflaeche-spielbild.png') });

  // ----- Musik: belegte Tonfolge, erzeugte Stimme, Regler und Ausschalter, Beginn und Ende -----
  console.log('\n— Musik —');
  const daten = spawnSync(process.execPath, ['werkzeuge/musik/ly-zu-daten.mjs', '--pruefe'], { cwd: WURZEL, encoding: 'utf8' });
  const liesmich = fs.readFileSync(path.join(WURZEL, 'quellen/musik/LIESMICH.md'), 'utf8');
  pruefe('Die Tonfolge im Spiel stimmt mit der abgelegten Quelle überein; Fundstelle mit Commit und Lizenz sind vermerkt', daten.status === 0 && /Commit `[0-9a-f]{40}`/.test(liesmich) && /CC0/.test(liesmich), (daten.stdout || daten.stderr || '').trim());
  {
    // (Mega-Auftrag N5: Die Tonfolge ist vollständig; bis N5 fielen vier Noten mit erzwungenem Vorzeichen heraus: 231 statt 227)
    const boegen = zerlegeGesang(STUECKE.salveRegina.toene), erster = boegen[0], RATE = 22050;
    const d = erzeugeGesang(erster.toene, { rate: RATE, saat: 3 });
    let spitze = 0, endlich = true;
    for (const v of d) { if (!Number.isFinite(v)) endlich = false; spitze = Math.max(spitze, Math.abs(v)); }
    // Tonhöhe des letzten (gedehnten) Tons des ersten Bogens über die Autokorrelation: notiert d′, gesungen eine Oktave tiefer
    const letzter = erster.toene[erster.toene.length - 1], soll = 440 * 2 ** ((letzter.midi - 12 - 69) / 12);
    const bis = Math.round(dauerGesang(erster.toene) * RATE) - Math.round(0.15 * RATE), von = bis - 4096;
    let beste = 0, lag = 0;
    for (let l = Math.round(RATE / 400); l <= Math.round(RATE / 80); l++) { let k = 0; for (let i = von; i < bis - l; i++) k += d[i] * d[i + l]; k /= (bis - l - von); if (k > beste) { beste = k; lag = l; } }
    const hz = RATE / lag, cent = 1200 * Math.log2(hz / soll);
    pruefe('Die Singstimme entsteht im Spiel selbst: endliche Werte ohne Übersteuern, Nachhall über das Ende hinaus, Tonhöhe trifft die Notation', endlich && spitze > 0.1 && spitze < 0.9 && d.length > dauerGesang(erster.toene) * RATE + RATE && Math.abs(cent) < 35 && boegen.length >= 20 && boegen.reduce((n, b) => n + b.toene.length, 0) === 231, `${boegen.length} Atembögen, Spitze ${spitze.toFixed(2)}, ${hz.toFixed(1)} Hz statt ${soll.toFixed(1)} Hz (${cent.toFixed(0)} Cent)`);
  }
  const musik = await z(seite, () => {
    const s = window.__spiel, m = s.erweiterungen.musik, Z = m.zustand, C = s.CONFIG.musik, aus = {};
    // (Mega-Auftrag N5.7: Die Stimme entsteht im Spiel in einem Worker; dieser Test simuliert in einem Zug und kann dessen
    // Antwort nicht abwarten, darum erzeugt die Musik hier sofort; den Worker prüft tests/x-umwelt.mjs, Teil N5)
    C.worker = false;
    s.ui.zeigeMenue('einstellungen');
    aus.regler = !!document.querySelector('#e-musik[type="range"]') && !!document.querySelector('#e-musikAus[type="checkbox"]');
    s.ui.schliesseMenue();
    aus.standard = m.wert() === C.standard;
    const tag = Math.floor(s.tageslauf.zustand.stunden / 24) + 1;
    // (schlägt beim Stellen der Uhr die Glocke, wartet der Gesang ihr Ende ab)
    // (der Hörer folgt der Figur sonst erst im nächsten gezeichneten Bild)
    const stelle = (x, zz) => { s.setzeFigur(x, zz, 0); s.erweiterungen.klang.bild(0.02); };
    const glockeAus = () => { for (let i = 0; i < 120 && s.erweiterungen.klang.glocke.rest > 0; i++) s.simuliere(0.5); };
    // Mittags bleibt es still
    stelle(m.ort.x + 9, m.ort.z + 9); s.tageslauf.setzeStunden(tag * 24 + 12); s.simuliere(8);
    aus.mittagsStill = Z.laeuft === null && Z.begonnen === 0;
    // Abends beginnt der Gesang kurz nach dem Zeitfenster-Beginn, in Hörweite wird er erzeugt und gespielt
    s.tageslauf.setzeStunden(tag * 24 + 18.02); s.simuliere(0.2); glockeAus(); aus.vorGlockenende = Z.laeuft === null; s.simuliere(C.nachGlockeSek + 0.5);
    aus.beginnt = Z.laeuft === 'salveRegina' && Z.begonnen === 1;
    aus.kontext = !!s.ton.kontext;
    aus.erzeugt = Z.erzeugt; aus.pegelNah = Z.letzterPegel;
    // Regler: leiser gestellt, sinkt der Pegel des nächsten Atembogens; fern der Kapelle wird nichts erzeugt
    s.aktion('einstellung', { name: 'musik', wert: 0.2 }); s.simuliere(9);
    aus.pegelLeise = Z.letzterPegel; aus.wertLeise = m.wert();
    const vorFern = Z.erzeugt;
    stelle(m.ort.x + C.weite + 40, m.ort.z); s.simuliere(12);
    aus.fernNichts = Z.erzeugt === vorFern && Z.laeuft === 'salveRegina';
    stelle(m.ort.x + 9, m.ort.z + 9);
    // Bis zum Ende: Das Stück endet von selbst und beginnt am selben Abend nicht noch einmal
    let t = 0; for (; t < 200 && Z.laeuft; t += 2) s.simuliere(2);
    aus.endet = Z.laeuft === null && Z.beendet === 1 && Z.bogen === 0 + Z.boegen; aus.dauer = t;
    s.simuliere(8); aus.einmal = Z.begonnen === 1;
    // Ausschalter: Am nächsten Abend bleibt es still; wieder eingeschaltet, beginnt der Gesang, und Ausschalten bricht ihn ab
    s.aktion('einstellung', { name: 'musikAus', wert: true });
    s.tageslauf.setzeStunden((tag + 1) * 24 + 18.02); s.simuliere(0.2); glockeAus(); s.simuliere(C.nachGlockeSek + 3);
    aus.ausStill = Z.laeuft === null && Z.begonnen === 1 && m.wert() === 0;
    s.aktion('einstellung', { name: 'musikAus', wert: false }); s.aktion('einstellung', { name: 'musik', wert: 0.7 }); s.simuliere(C.nachGlockeSek + 1);
    aus.wiederAn = Z.laeuft === 'salveRegina' && Z.begonnen === 2;
    s.aktion('einstellung', { name: 'musikAus', wert: true }); s.simuliere(0.5);
    aus.abbruch = Z.laeuft === null && Z.abgebrochen === 1;
    s.aktion('einstellung', { name: 'musikAus', wert: false });
    aus.zahlen = `${Z.boegen} Bögen, ${Z.erzeugt} erzeugt, ${Z.hoerbar} hörbar`;
    return aus;
  });
  pruefe('Einstellungen: Regler und Ausschalter „Musik“; mittags bleibt es still', musik.regler && musik.standard && musik.mittagsStill, JSON.stringify(musik));
  pruefe('Am Abend beginnt der Gesang aus der Kapelle, in Hörweite wird er erzeugt und gespielt, und er endet von selbst (einmal je Abend)', musik.vorGlockenende && musik.beginnt && musik.endet && musik.einmal && musik.dauer > 60 && (!musik.kontext || (musik.erzeugt >= 1 && musik.pegelNah > 0.05)), `${musik.zahlen}, ${musik.dauer} s, Pegel nah ${musik.pegelNah.toFixed(2)}${musik.kontext ? '' : ' (ohne Ton-Kontext)'}`);
  pruefe('Der Musikregler wirkt (leiser gestellt sinkt der Pegel), fern der Kapelle wird nichts berechnet, der Ausschalter verhindert und beendet den Gesang', Math.abs(musik.wertLeise - 0.2) < 1e-6 && (!musik.kontext || (musik.pegelLeise > 0 && musik.pegelLeise < musik.pegelNah * 0.5)) && musik.fernNichts && musik.ausStill && musik.wiederAn && musik.abbruch, `Pegel ${musik.pegelNah.toFixed(2)} → ${musik.pegelLeise.toFixed(2)}`);

  const unerwartet = fehler.filter((t) => !/favicon/.test(t));
  pruefe('Keine Konsolenfehler', unerwartet.length === 0, unerwartet.slice(0, 3).join(' | '));
  await browser.close();
} catch (f) {
  abbruch = f;
  console.log(`ABBRUCH: ${f && f.stack ? f.stack : f}`);
} finally { server.kill(); }
const gescheitert = ergebnisse.filter((e) => !e.ok);
console.log(`\n${ergebnisse.length - gescheitert.length} von ${ergebnisse.length} Prüfungen bestanden.`);
process.exit(gescheitert.length || abbruch ? 1 : 0);
