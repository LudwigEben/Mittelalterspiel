// Browsertest der Figurenwerkstatt (werkstatt.html): Start ohne Fehler, Spielstand nur gelesen, Spielstand-Code,
// Umschalter, Prüfwerkzeuge, Bedienung per Berührung, jeder Prüfkörper einmal begangen.
// Aufruf: npm run build && TEST_OHNE_BAU=1 TEST_PORT=4210 node tests/x-werkstatt.mjs
import { messeBedienung } from '../werkzeuge/werkstatt/bedienung.mjs';
import { messeStoff } from '../werkzeuge/werkstatt/stoff.mjs';
import { messeGesicht } from '../werkzeuge/werkstatt/gesicht.mjs';
import { messeKoerper } from '../werkzeuge/werkstatt/koerper.mjs';
import { starteServer, AUFNAHMEN } from './hilfe.mjs';
import { oeffneWerkstatt } from './werkstatt-hilfe.mjs';
import { mkdirSync } from 'node:fs';
import { createServer } from 'vite';

const ergebnisse = [];
function pruefe(name, ok, info = '') { ergebnisse.push({ name, ok: !!ok }); console.log(`${ok ? '  ok   ' : 'FEHLER '} ${name}${info ? `  (${info})` : ''}`); }
mkdirSync(AUFNAHMEN, { recursive: true });
const FIGUR = { groesse: 1.86, statur: 0.7, haut: 'hell', gesicht: 'kantig', haarfarbe: 'blond', haarlaenge: 'mittel', haarstil: 'glatt', bart: 'ohne', kinnBreite: 0.4 };
const INVENTAR = { kleidung: { kotte: 'krapprot', beinlinge: 'braun', schuhe: 'leder', guertel: 'leder', mantel: null, waffenrock: null, ueberrock: null, kapuze: null }, ausruestung: ['gambeson', 'dolch'], sachen: [] };
// (Code mit dem Speichermodul des Spiels erzeugt; Vite lädt die Module samt der Konfiguration)
const lader = await createServer({ server: { middlewareMode: true }, appType: 'custom', logLevel: 'error' });
const { erzeugeSpeicher } = await lader.ssrLoadModule('/src/speichern/speicher.js'), { CONFIG, SPIELSTAND_VERSION } = await lader.ssrLoadModule('/src/config.js');
const code = erzeugeSpeicher().exportiere({ figur: { ...FIGUR, groesse: 1.7 }, inventar: INVENTAR });
const { kopfNetz } = await lader.ssrLoadModule('/src/figur/kopfnetz.js');
await lader.close();
// ----- Kopfnetz (Daten von MakeHuman): Feinheiten, Symmetrie, Formen, Hülle für das Haar -----
{
  const bau = (stufe, gewichte = {}, faktoren = {}) => kopfNetz({ stufe, H: 1.8, streck: [1.05, 1, 1], gewichte, faktoren }), N = Object.fromEntries(['hoch', 'mittel', 'niedrig', 'einfach'].map((s) => [s, bau(s)])), zahl = (k) => k.index.length / 3;
  pruefe('Kopfnetz: jede Stufe schlichter als die höhere, höchstens 2800/2060/1200/880 Dreiecke', zahl(N.hoch) <= 2800 && zahl(N.mittel) <= 2060 && zahl(N.niedrig) <= 1200 && zahl(N.einfach) <= 880 && zahl(N.hoch) > zahl(N.mittel) && zahl(N.niedrig) > zahl(N.einfach), Object.values(N).map(zahl).join(', '));
  const gleich = Object.values(N).every((k) => { for (let i = 0; i < k.gegen.length; i++) { const j = k.gegen[i]; if (Math.abs(k.pos[i * 3] + (i === j ? 0 : k.pos[j * 3])) > 1e-6 || k.pos[i * 3 + 1] !== k.pos[j * 3 + 1] || k.pos[i * 3 + 2] !== k.pos[j * 3 + 2]) return false; } return k.pos.every(Number.isFinite); });
  pruefe('Kopfnetz: beide Gesichtshälften gleich, alle Zahlen gültig', gleich);
  const weg = (g) => { const k = bau('hoch', g); let m = 0; for (let i = 0; i < k.pos.length; i++) m = Math.max(m, Math.abs(k.pos[i] - N.hoch.pos[i])); return m * 1000; }, formen = { frau: { frau: 1 }, alt: { altMann: 1 }, kind: { kind: 1 }, rund: { rund: 1 }, eckig: { eckig: 1 } }, w = Object.entries(formen).map(([k, g]) => [k, weg(g)]);
  pruefe('Kopfnetz: Frau, Alter, Kind und Gesichtstypen verändern die Form sichtbar (3 bis 40 mm)', w.every(([, v]) => v > 3 && v < 40), w.map(([k, v]) => `${k} ${v.toFixed(0)} mm`).join(', '));
  // (Hülle: keine Ecke des Schädels oberhalb der Ohren ragt mehr als 2 mm hinaus, sonst träte Haut durch das Haar)
  const ragt = [{}, ...Object.values(formen)].map((g) => { const k = bau('hoch', g); let m = -1; for (let i = 0; i < k.anzahl; i++) { const [x, y, z] = [k.pos[i * 3], k.pos[i * 3 + 1], k.pos[i * 3 + 2]]; if (y < 0.055 && !(z < 0 && y > 0)) continue; if (k.ohr[i] > 0) continue; m = Math.max(m, 1 - k.huelle(x, y, z)); } return m * 100; });
  pruefe('Kopfnetz: Die Hülle für das Haar liegt auf dem Schädel (höchstens 2 mm darunter)', ragt.every((v) => v < 2), `${Math.max(...ragt).toFixed(1)} mm`);
}

const server = await starteServer();
let abbruch = null;
try {
  // (beide Teile laufen nebeneinander in eigenen Browsern)
  // ----- Ohne Spielstand, am Tablet -----
  const teilA = async () => {
    const { browser, seite, fehler, warnungen } = await oeffneWerkstatt({ touch: true });
    const z = (fn, a) => seite.evaluate(fn, a);
    await seite.waitForFunction(() => __werkstatt.zustand.fps > 0);
    pruefe('Ohne Spielstand erscheint die Standardausstattung', await z(() => __werkstatt.herkunft.startsWith('Standard') && __werkstatt.inventar.zustand.kleidung.waffenrock === 'weiss'));
    await seite.screenshot({ path: `${AUFNAHMEN}/werkstatt-start.png` });
    const cdp = await seite.context().newCDPSession(seite), beruehre = (type, punkte) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: punkte.map(([x, y, id]) => ({ x, y, id })) });
    // Werkzeuge
    const tippe = (id, w) => seite.tap(`#w-${id} button${w === undefined ? '' : `[data-w="${w}"]`}`);
    const abstaende = {};
    for (const a of ['ganz', 'ober', 'gesicht', 'haende', 'fuesse']) { await tippe('ansicht', a); abstaende[a] = await z(() => [__werkstatt.zustand.ansicht, __werkstatt.studio.zustand.zielAbstand]); }
    pruefe('Ansichten Ganzkörper, Oberkörper, Gesicht, Hände, Füße', Object.entries(abstaende).every(([a, [b]]) => a === b) && abstaende.gesicht[1] < abstaende.ober[1] && abstaende.ober[1] < abstaende.ganz[1], Object.values(abstaende).map((x) => x.join(' ')).join(', '));
    await tippe('ansicht', 'gesicht');
    await z(() => { __werkstatt.zustand.haelt = true; __werkstatt.studio.zoome(100); __werkstatt.simuliere(1.5); });
    pruefe('Kamera lässt sich bis ins Gesicht zoomen (unter 0,3 m)', await z(() => __werkstatt.studio.kamera.position.distanceTo(__werkstatt.studio.ziel)) < 0.3);
    await z(() => { __werkstatt.zustand.haelt = false; });
    await tippe('ansicht', 'ganz');
    await tippe('zeit', '0'); await seite.waitForTimeout(150);
    const steht = await z(async () => { const a = __werkstatt.leben.tuch.zustand; void a; const h1 = __werkstatt.figur.atmen.hub; await new Promise((r) => setTimeout(r, 500)); return h1 === __werkstatt.figur.atmen.hub; });
    pruefe('Standbild hält die Figur an', steht);
    const g0 = await z(() => __werkstatt.studio.zustand.zielGier);
    await beruehre('touchStart', [[600, 500, 1]]); for (let i = 1; i <= 4; i++) await beruehre('touchMove', [[600 + 25 * i, 500, 1]]); await beruehre('touchEnd', []); await seite.waitForTimeout(400);
    pruefe('Im Standbild dreht das Wischen die Kamera weiter', Math.abs(await z(() => __werkstatt.studio.zustand.zielGier) - g0) > 0.1);
    for (const t of ['0.5', '0.25', '1']) { await tippe('zeit', t); pruefe(`Zeit ${t}`, await z(() => __werkstatt.zustand.tempo) === Number(t)); }
    for (const w of ['0.35', '1', '0']) { await tippe('wind', w); pruefe(`Wind ${w}`, await z(() => __werkstatt.zustand.wind) === Number(w)); }
    await tippe('teller'); const t0 = await z(() => __werkstatt.studio.zustand.zielGier); await seite.waitForTimeout(700);
    pruefe('Drehteller dreht', await z(() => __werkstatt.studio.zustand.zielGier) - t0 > 0.1); await tippe('teller');
    await tippe('kopie'); await seite.waitForTimeout(200);
    const text = await z(() => navigator.clipboard.readText());
    pruefe('„Stand kopieren“: Version, Einstellungen und Fehlermeldungen in der Zwischenablage', /Fassung: .*\d+\.\d+\.\d+/.test(text) && /Einstellungen des Spiels/.test(text) && /Fehlermeldungen/.test(text), text.split('\n')[1]);
    pruefe('Bildrate wird angezeigt', /\d+ B\/s/.test(await seite.textContent('#w-anzeige')));
    // Berührung: Stick, Sprung, Sprint, Schleichen (lösen beim Aufsetzen aus)
    await tippe('ansicht', 'spiel');
    const mitte = await z(() => { const r = document.getElementById('stick').getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; });
    await beruehre('touchStart', [[...mitte, 1]]); await beruehre('touchMove', [[mitte[0], mitte[1] - 55, 1]]); await seite.waitForTimeout(700);
    const sprung = await z(() => { const r = document.getElementById('k-springen').getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; });
    const v = await z(() => __werkstatt.f.tempo);
    await beruehre('touchStart', [[mitte[0], mitte[1] - 55, 1], [...sprung, 2]]);
    const flog = await seite.waitForFunction(() => !__werkstatt.f.amBoden, null, { timeout: 3000 }).then(() => true, () => false);
    await beruehre('touchEnd', []);
    pruefe('Stick bewegt die Figur; der Sprungknopf löst bei gehaltenem Stick aus', v > 2 && flog, `${v.toFixed(1)} m/s`);
    await seite.waitForTimeout(900);
    await seite.tap('#k-sprint'); const sp = await z(() => __werkstatt.eingabe.sprintSchalter); await seite.tap('#k-schleichen');
    pruefe('Sprint und Schleichen schalten', sp && await z(() => __werkstatt.eingabe.schleichSchalter && !__werkstatt.eingabe.sprintSchalter)); await seite.tap('#k-schleichen');
    await tippe('sicht'); pruefe('Ego-Sicht umschalten', await z(() => __werkstatt.kam.zustand.modus) === 'ego'); await tippe('sicht');
    // Umschalter
    await tippe('ansicht', 'ganz'); await tippe('figur');
    await seite.selectOption('[data-id="mantel"]', 'ohne'); await seite.selectOption('[data-id="kotte"]', { index: 0 }); await seite.selectOption('[data-id="bart"]', { index: 2 });
    await seite.check('[data-id="helm"]'); await seite.check('[data-id="speer"]');
    await seite.fill('[data-id="groesse"]', '1.9'); await seite.fill('[data-id="nasenLaenge"]', '0.5');
    const u = await z(() => ({ k: __werkstatt.inventar.zustand.kleidung, a: __werkstatt.inventar.zustand.ausruestung, m: __werkstatt.merkmale, g: __werkstatt.figur.masse.groesse }));
    pruefe('Kleidung, Rüstung, Waffen, Körperbau und Gesicht sind umschaltbar', !u.k.mantel && u.a.includes('helm') && u.a.includes('speer') && u.g === 1.9 && u.m.nasenLaenge === 0.5 && u.m.bart !== 'ohne', u.a.join(','));
    await seite.fill('#w-code', 'MAX1.abc.def'); await seite.tap('#w-code-los');
    pruefe('Ein beschädigter Code ändert nichts', (await z(() => __werkstatt.merkmale.groesse)) === 1.9);
    await seite.fill('#w-code', code); await seite.tap('#w-code-los');
    const c = await z(() => ({ m: __werkstatt.merkmale, i: __werkstatt.inventar.zustand, h: __werkstatt.herkunft }));
    pruefe('Ein Spielstand-Code wird übernommen', c.m.groesse === 1.7 && c.m.haarfarbe === 'blond' && c.i.kleidung.kotte === 'krapprot' && c.i.ausruestung.join() === 'gambeson,dolch' && /Code/.test(c.h), c.h);
    await seite.waitForTimeout(400); await seite.screenshot({ path: `${AUFNAHMEN}/werkstatt-figur.png` });
    pruefe('Keine Schreibzugriffe auf den Browserspeicher', (await z(() => __schreibt)).length === 0 && await z(() => localStorage.length) === 0);
    pruefe('Keine Konsolenfehler, keine Warnungen', !fehler.length && !warnungen.length && !(await z(() => __werkstatt.fehler.length)), [...fehler, ...warnungen].slice(0, 3).join(' | '));
    await browser.close();
  };
  // ----- Mit Spielstand und Einstellungen des Spiels; Prüfkörper -----
  const teilB = async () => {
    const K = CONFIG.speichern, speicher = {
      [`${K.schluessel}.auto`]: JSON.stringify({ v: SPIELSTAND_VERSION, x: 1, spiel: 'test', zeitpunkt: 5, figur: FIGUR, inventar: INVENTAR }),
      [K.einstellungenSchluessel]: JSON.stringify({ stand: 2, kameraFolgt: false, figurSteuerung: false, empfindlichkeit: 1.3 }),
    };
    const { browser, seite, fehler } = await oeffneWerkstatt({ speicher });
    const z = (fn, a) => seite.evaluate(fn, a);
    const s = await z(() => ({ m: __werkstatt.merkmale, i: __werkstatt.inventar.zustand, h: __werkstatt.herkunft, e: __werkstatt.einstellungen }));
    pruefe('Die Figur des gespeicherten Spielstands erscheint', s.m.groesse === 1.86 && s.m.kinnBreite === 0.4 && s.i.kleidung.kotte === 'krapprot' && s.i.ausruestung.includes('dolch') && /Browser/.test(s.h), s.h);
    pruefe('Die Einstellungen des Spiels gelten auch hier', s.e.figurSteuerung === false && s.e.empfindlichkeit === 1.3);
    await z(() => { const W = __werkstatt; W.zustand.haelt = true; W.einstellungen.figurSteuerung = true; W.setzeAnsicht('ganz');
      W.gehe = (x, zz, g, sek, e, je) => { W.bewegung.setze(x, zz, g); W.f.gier = g; W.kam.zustand.gier = g; W.beine.setzeZurueck(W.f); W.f.ausdauer = W.f.ausdauerMax; W.simuliere(sek, e, je); return { x: W.f.pos.x, y: W.f.pos.y, z: W.f.pos.z }; }; });
    const g = (...a) => z(([x, zz, gi, sek, e]) => { let hoch = -9, tief = 9, schwamm = false; const p = __werkstatt.gehe(x, zz, gi, sek, e, (f) => { hoch = Math.max(hoch, f.pos.y); tief = Math.min(tief, f.pos.y); schwamm = schwamm || f.schwimmt; }); return { ...p, hoch, tief, schwamm }; }, a);
    for (const [grad, x, h] of [[10, 15, 1], [20, 11.5, 1.4], [30, 8, 1.6], [38, 4.5, 1.6]]) { const p = await g(x, 4, 0, 11, { y: 1 }); pruefe(`Rampe ${grad}°: hinauf und auf der anderen Seite hinab`, Math.abs(p.hoch - h) < 0.03 && p.z > 8 && p.y < 0.01, `höchster Punkt ${p.hoch.toFixed(2)} m, Ende z ${p.z.toFixed(1)}`); }
    let p = await g(-3.5, 4, 0, 8, { y: 1 }); pruefe('Treppe hinauf und hinab', Math.abs(p.hoch - 1.36) < 0.03 && p.y < 0.01 && p.z > 10, `${p.hoch.toFixed(2)} m, z ${p.z.toFixed(1)}`);
    p = await g(-7.5, 4.5, 0, 2.5, { y: 1 }); pruefe('Kniehohes Hindernis wird überstiegen', p.z > 6.5 && p.hoch > 0.35, p.hoch.toFixed(2));
    p = await g(-11, 4.5, 0, 2.5, { y: 1 }); pruefe('Hüfthohes Hindernis hält die Figur auf', p.z < 5.8 && p.hoch < 0.05);
    p = await z(() => { let gesprungen = false; const e = { y: 1, springenBei: (f) => { if (!gesprungen && f.pos.z > 4.9) { gesprungen = true; return true; } return false; } }; return __werkstatt.gehe(-11, 3.5, 0, 3, e); });
    pruefe('Mit Sprung kommt die Figur darüber', p.z > 6.3, `z ${p.z.toFixed(2)}`);
    p = await g(9, -4, Math.PI, 2.2, { y: 1 }); pruefe('Becken: Watstrecke', !p.schwamm && p.tief < -0.55, p.tief.toFixed(2));
    p = await g(9, -9, Math.PI, 5, { y: 1 }); pruefe('Becken: Schwimmtiefe', p.schwamm, `z ${p.z.toFixed(1)}`);
    p = await z(() => { const W = __werkstatt; W.gehe(-4.9, -1.9, Math.PI, 0.3, {}); W.interaktion.suche(); const t = W.interaktion.zustand.text; W.interaktion.starte(); W.simuliere(4); const m = { t, a: W.interaktion.zustand.ablauf, h: W.interaktion.zustand.phase }; W.interaktion.starte(); W.simuliere(3); return { ...m, frei: !W.interaktion.aktiv }; });
    pruefe('Bank: hinsetzen und aufstehen', p.a === 'sitz' && p.h === 'halten' && p.frei, `${p.t}, ${p.h}`);
    const nachher = await z(() => ({ ...localStorage })); 
    pruefe('Spielstand und Einstellungen bleiben unverändert', JSON.stringify(Object.entries(nachher).sort()) === JSON.stringify(Object.entries(speicher).sort()) && (await z(() => __schreibt)).length === 0);
    pruefe('Keine Konsolenfehler', !fehler.length, fehler.slice(0, 3).join(' | '));
    await browser.close();
  };
  // ----- W2: Kennzahlen der Bedienung (ohne Browser, Module des Spiels) -----
  const teilC = async () => {
    const m = await messeBedienung(), f3 = (v) => (v === null ? '–' : v.toFixed(2));
    pruefe('Anlaufen: 90 % des Lauftempos nach höchstens 0,35 s, des Sprinttempos nach höchstens 0,52 s', m.lauf.bis90 <= 0.35 && m.sprint.bis90 <= 0.52, `${f3(m.lauf.bis90)} s / ${f3(m.sprint.bis90)} s`);
    pruefe('Bremsen: kurzer Weg (Lauf bis 0,75 m, Sprint bis 1,95 m), beim Stehenbleiben kein Ruck (höchstens 4 m/s²)', m.lauf.bremsWeg < 0.75 && m.sprint.bremsWeg < 1.95 && m.lauf.bremsBeimStehen < 4 && m.sprint.bremsBeimStehen < 4, `${f3(m.lauf.bremsWeg)} m / ${f3(m.sprint.bremsWeg)} m; ${f3(m.lauf.bremsBeimStehen)} / ${f3(m.sprint.bremsBeimStehen)} m/s²`);
    pruefe('Drehen: setzt weich ein (kein Sprung auf die volle Rate), nach 0,1 s mindestens 80 %, nach dem Loslassen kein Nachdrehen über 5°', Math.abs(m.drehen.erstesBild) < 1 && Math.abs(m.drehen.bei100ms) > 0.8 * Math.abs(m.drehen.voll) && Math.abs(m.drehen.nachlauf) < 0.087, `${f3(m.drehen.erstesBild)} → ${f3(m.drehen.bei100ms)} → ${f3(m.drehen.voll)} rad/s, Nachlauf ${(m.drehen.nachlauf * 57.3).toFixed(1)}°`);
    pruefe('Kehrtwende im Lauf: gedreht nach höchstens 0,65 s, volle Fahrt nach höchstens 0,85 s', m.kehrtwende.gedreht <= 0.65 && m.kehrtwende.volleFahrt <= 0.85, `${f3(m.kehrtwende.gedreht)} s / ${f3(m.kehrtwende.volleFahrt)} s`);
    pruefe('Sprung: Absprung nach höchstens 0,15 s', m.sprung.absprung <= 0.15, `${f3(m.sprung.absprung)} s, ${f3(m.sprung.hoehe)} m`);
    pruefe('Balken: aufrecht kein Durchgang, geduckt schon; darunter bleibt die Figur geduckt und richtet sich dahinter auf', !m.balken.aufrecht && m.balken.geduckt && m.balken.bleibtGeduckt && m.balken.richtetSichAuf, JSON.stringify(m.balken));
    pruefe('Kamera: der Rückschwenk setzt weich ein (vorher 96 rad/s²)', m.kameraZurueck.beschlMax < 40 && m.kameraZurueck.hinterDerFigurNach < 3.3, `${f3(m.kameraZurueck.beschlMax)} rad/s², hinter der Figur nach ${f3(m.kameraZurueck.hinterDerFigurNach)} s`);
    pruefe('Kamera: beim Kurvenlauf bleibt sie höchstens 60° zurück', Math.abs(m.kamera.rueckstandGrad) < 60, `${m.kamera.rueckstandGrad.toFixed(0)}°`);
    pruefe('Perspektivwechsel: gleitet in höchstens 0,4 s hinüber (vorher ein Sprung von 3,1 m in einem Bild)', m.perspektive.groessterSprung < 0.4 && m.perspektive.dauer < 0.4, `${f3(m.perspektive.groessterSprung)} m je Bild, ${f3(m.perspektive.dauer)} s`);
  };
  // ----- W3: Kennzahlen der Körperbewegung -----
  const teilD = async () => {
    const { browser, seite, fehler } = await oeffneWerkstatt(), m = await messeKoerper(seite), mm = (v) => `${(v * 1000).toFixed(0)} mm`;
    const eben = ['stand', 'laufen', 'sprint', 'schleichen', 'kurve', 'anlauf'], alle = [...eben, 'rampe', 'treppe', 'treppeSchleichend'], liste = (l, k) => l.map((n) => `${n} ${mm(m[n][k])}`).join(', ');
    pruefe('Füße rutschen nicht: Die Spitze des Standfußes bleibt am Ort (eben höchstens 5 mm, Rampe und Treppe höchstens 20 mm)', eben.every((n) => m[n].rutscht < 0.005) && alle.every((n) => m[n].rutscht < 0.02), liste(alle, 'rutscht'));
    pruefe('Füße schweben nicht und sinken nicht ein (eben höchstens 3 mm, Rampe und Treppe höchstens 28 mm)', eben.every((n) => m[n].schwebt < 0.003 && m[n].sinkt < 0.003) && alle.every((n) => m[n].schwebt < 0.028 && m[n].sinkt < 0.01), liste(alle, 'schwebt'));
    pruefe('Kein Ruck von Becken, Kopf und Armen (Änderung des Wegs je Bild in Lauf, Sprint und Kurve höchstens 30 mm)', eben.every((n) => m[n].ruck < 0.03), liste(eben, 'ruck'));
    pruefe('Gewichtsverlagerung: Das Becken geht im Stand und beim Schleichen zum tragenden Bein (mindestens 15 mm je Seite), in der Kurve nach innen', ['stand', 'schleichen'].every((n) => m[n].seit[0] < -0.015 && m[n].seit[1] > 0.015) && Math.abs(m.kurve.seit[0]) > 0.04, `${mm(m.stand.seit[1])}, ${mm(m.schleichen.seit[1])}, Kurve ${mm(m.kurve.seit[0])}`);
    pruefe('Aufkommen: Die Knie geben nach (Stand mindestens 6 cm, Lauf mindestens 2 cm), nach dem Anhalten steht die Figur in höchstens 0,5 s', m.standsprung.nachgeben > 0.06 && m.laufsprung.nachgeben > 0.02 && m.anhalten.schrittNachStillstand <= 0.5, `${mm(m.standsprung.nachgeben)}, ${mm(m.laufsprung.nachgeben)}, ${m.anhalten.schrittNachStillstand.toFixed(2)} s`);
    pruefe('Geduckt bleibt der Kopf samt Haar unter dem Balken (1,50 m)', m.geduckt.kopf < 1.49, `${m.geduckt.kopf.toFixed(2)} m`);
    pruefe('Körperbewegung: keine Konsolenfehler', !fehler.length, fehler.slice(0, 3).join(' | '));
    await browser.close();
  };
  // ----- W4: Kennzahlen des Stoffs (die Abstände der Lagen prüft tests/x-rueckmeldung.mjs, Teil R2) -----
  const teilE = async () => {
    const { browser, seite, fehler } = await oeffneWerkstatt(), m = await messeStoff(seite), L = ['gehen', 'laufen', 'sprint', 'schleichen', 'kurve'], proz = (a, k) => (100 * a[k]) / a.zahl;
    const liste = (art) => L.map((n) => `${n} ${proz(m[n][art], 'klapp').toFixed(1)}/${proz(m[n][art], 'dehn').toFixed(1)}`).join(', ');
    for (const [art, name, k] of [['mantel', 'Mantel', 5], ['bahn', 'Waffenrock', 20]]) pruefe(`${name}: verknäuelt und verzieht sich nicht (umgeklappte Maschen höchstens ${k} %, gedehnte höchstens 3 %)`, L.every((n) => proz(m[n][art], 'klapp') < k && proz(m[n][art], 'dehn') < 3), liste(art));
    pruefe('Mantel: Der Ellbogen stößt nicht hindurch (je Lage höchstens in 2 von 80 Bildern vor dem Tuch; vorher 14 bis 16)', L.every((n) => (m[n].durch || 0) <= 2), L.map((n) => `${n} ${m[n].durch || 0}`).join(', '));
    pruefe('Mantel: ruht 3 s nach dem Anhalten (unter 2 mm/s), der Wind bewegt ihn (mindestens 10 cm)', m.ruhe < 0.002 && m.wind > 0.1, `${(m.ruhe * 1000).toFixed(2)} mm/s, ${(m.wind * 100).toFixed(0)} cm`);
    pruefe('Stoff: keine Konsolenfehler', !fehler.length, fehler.slice(0, 3).join(' | '));
    await browser.close();
  };
  // ----- W5: Gesicht und Hände -----
  const teilF = async () => {
    const { browser, seite, fehler } = await oeffneWerkstatt(), z = (fn, a) => seite.evaluate(fn, a), m = await messeGesicht(seite);
    pruefe('Kopf: Breite 15 bis 18,5 cm, Länge 19 bis 21,5 cm (bei 1,80 m Größe; vorher 19,5 und 21,7 cm)', m.breite > 15 && m.breite < 18.5 && m.laenge > 19 && m.laenge < 21.5, `${m.breite} × ${m.laenge} cm`);
    pruefe('Blick: springt (15 bis 90 Sprünge je Minute, unter 0,1 s) und wandert nicht zu weit', m.spruenge >= 15 && m.spruenge <= 90 && m.schnellste > 0.05 && m.blickweite > 0.2 && m.blickweite < 1.15, `${m.spruenge} Sprünge, Weite ${m.blickweite.toFixed(2)} rad`);
    pruefe('Lider: 8 bis 30 Lidschläge je Minute, die Oberlider folgen dem Blick (mindestens 1 mm)', m.lidschlaege >= 8 && m.lidschlaege <= 30 && m.lidFolgt > 1, `${m.lidschlaege}, ${m.lidFolgt.toFixed(1)} mm`);
    pruefe('Miene: nach dem Sprint atmet der Mund mit und die Brauen senken sich', m.mund > 0.2 && m.brauen < -0.15, `${m.mund.toFixed(2)} / ${m.brauen.toFixed(2)}`);
    pruefe('Hände: Die Finger bewegen sich in Ruhe leicht (3 bis 20 mm)', m.finger > 3 && m.finger < 20, `${m.finger.toFixed(1)} mm`);
    await z(() => { __werkstatt.setzeAnsicht('gesicht'); __werkstatt.studio.springe(); __werkstatt.zeichne(0.01, 0); }); await seite.screenshot({ path: `${AUFNAHMEN}/werkstatt-gesicht.png` });
    pruefe('Gesicht: keine Konsolenfehler', !fehler.length && !(await z(() => __werkstatt.fehler.length)), fehler.slice(0, 3).join(' | '));
    await browser.close();
  };
  await Promise.all([teilA(), teilB(), teilC()]); await Promise.all([teilD(), teilE(), teilF()]);
} catch (f) { abbruch = f; } finally { server.kill(); }
if (abbruch) { console.error('ABBRUCH:', abbruch); process.exitCode = 1; }
const n = ergebnisse.filter((e) => e.ok).length;
console.log(`\n${n} von ${ergebnisse.length} Prüfungen bestanden.`);
process.exit(abbruch || n !== ergebnisse.length ? 1 : 0);
