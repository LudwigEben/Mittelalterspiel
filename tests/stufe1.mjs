// Browsertest der Stufe 1 (Headless-Chromium über Playwright).
// Aufruf: npm run build && npm test
// Prüft Start ohne Konsolenfehler, Steuerung (Tastatur, Maus, Touch) und jede Funktion der Stufe.
// Bildraten im Headless-Browser sagen nichts über die Leistung auf dem iPad aus.
import { starteServer, oeffne, warte, AUFNAHMEN } from './hilfe.mjs';
import fs from 'node:fs';

fs.mkdirSync(AUFNAHMEN, { recursive: true });
const ergebnisse = [];
function pruefe(name, ok, info = '') {
  ergebnisse.push({ name, ok: !!ok });
  console.log(`${ok ? '  ok   ' : 'FEHLER '} ${name}${info ? `  (${info})` : ''}`);
}
const z = (seite, fn, arg) => seite.evaluate(fn, arg);
// Wartet, bis eine Bedingung im Spiel erfüllt ist (Echtzeit im Headless-Browser ist langsam)
async function bis(seite, fn, arg, ms = 15000) {
  try { await seite.waitForFunction(fn, arg, { timeout: ms, polling: 50 }); return true; } catch { return false; }
}
const f2 = (v) => Number(v).toFixed(2);

const server = await starteServer();
let abbruch = null;
try {
  // ======================= Computer: Tastatur und Maus =======================
  console.log('\n— Computer (Tastatur und Maus) —');
  let { browser, kontext, seite, fehler } = await oeffne({ breite: 720, hoehe: 450 });
  pruefe('Startbildschirm erscheint', await seite.isVisible('#s-neu'));
  await seite.screenshot({ path: `${AUFNAHMEN}/01-start.png` });
  await seite.click('#s-neu');
  pruefe('Spiel startet, HUD sichtbar', await seite.isVisible('#uhr') && await z(seite, () => window.__spiel.spiel.laeuft));
  await z(seite, () => { window.__spiel.qualitaet.setzeModus('niedrig'); });
  pruefe('Eingabegerät Tastatur erkannt, Touch-Tasten verborgen', await z(seite, () => window.__spiel.eingabe.zustand.geraet === 'tastatur') && !(await seite.isVisible('#k-springen')));

  // Hinweise
  pruefe('Kurzhinweis für Tastatur erscheint', await bis(seite, () => /W A S D/.test(document.querySelector('#hinweis').textContent) && !document.querySelector('#hinweis').classList.contains('versteckt')));

  // Gehen mit W
  const p0 = await z(seite, () => window.__spiel.f.pos.toArray());
  await seite.keyboard.down('KeyW');
  const gegangen = await bis(seite, (p) => Math.hypot(window.__spiel.f.pos.x - p[0], window.__spiel.f.pos.z - p[2]) > 1.5, p0);
  pruefe('Gehen mit W', gegangen, `Tempo ${f2(await z(seite, () => window.__spiel.f.tempo))} m/s`);
  // Laufen mit Umschalt
  await seite.keyboard.down('ShiftLeft');
  pruefe('Laufen mit Umschalt', await bis(seite, () => window.__spiel.f.laeuft && window.__spiel.f.tempo > 3.5));
  await seite.keyboard.up('ShiftLeft');
  // Schleichen mit C
  await seite.keyboard.press('KeyC');
  pruefe('Schleichen mit C', await bis(seite, () => window.__spiel.f.schleicht && window.__spiel.f.tempo < 1.0 && window.__spiel.f.tempo > 0.5));
  await seite.keyboard.press('KeyC');
  // Springen
  await seite.keyboard.press('Space');
  pruefe('Springen mit Leertaste', await bis(seite, () => !window.__spiel.f.amBoden, null, 4000));
  await bis(seite, () => window.__spiel.f.amBoden);
  await seite.keyboard.up('KeyW');
  pruefe('Figur bleibt nach Loslassen stehen', await bis(seite, () => window.__spiel.f.tempo < 0.05));

  // Kamera mit der Maus. Der gefangene Mauszeiger (Pointer Lock) liefert im Headless-Browser
  // keine brauchbaren Bewegungswerte; geprüft wird daher der Ersatzweg „Ziehen mit gedrückter Taste“.
  await z(seite, () => { HTMLCanvasElement.prototype.requestPointerLock = () => { throw new Error('im Test gesperrt'); }; });
  const g0 = await z(seite, () => window.__spiel.kam.zustand.gier);
  await seite.mouse.move(360, 220); await seite.mouse.down(); await seite.mouse.move(460, 200, { steps: 6 }); await seite.mouse.up();
  await warte(300);
  const g1 = await z(seite, () => window.__spiel.kam.zustand.gier);
  pruefe('Umsehen mit der Maus (Ziehen)', Math.abs(g1 - g0 + 0.24) < 0.03, `Drehung ${f2(g1 - g0)} rad`);

  // Perspektive
  await seite.keyboard.press('KeyV');
  pruefe('Wechsel in die Ego-Perspektive (V)', await z(seite, () => window.__spiel.kam.zustand.modus === 'ego' && !window.__spiel.figur.kopf.visible));
  await warte(400); await seite.screenshot({ path: `${AUFNAHMEN}/02-ego.png` });
  await seite.keyboard.press('KeyV');
  pruefe('Zurück in die Schulterperspektive', await z(seite, () => window.__spiel.kam.zustand.modus === 'schulter' && window.__spiel.figur.kopf.visible));

  // Menü pausiert das Spiel
  await seite.keyboard.press('KeyM');
  pruefe('Menü öffnet mit M', await seite.isVisible('#menue'));
  const pm = await z(seite, () => window.__spiel.f.pos.toArray());
  await seite.keyboard.down('KeyW'); await warte(600); await seite.keyboard.up('KeyW');
  const pm2 = await z(seite, () => window.__spiel.f.pos.toArray());
  pruefe('Spiel ist im Menü pausiert', Math.hypot(pm[0] - pm2[0], pm[2] - pm2[2]) < 0.001);
  await seite.screenshot({ path: `${AUFNAHMEN}/03-menue.png` });

  // Speichern und Laden (eigener Spielstand)
  await seite.click('button[data-a="speichern"]');
  pruefe('Manuelles Speichern im Browser', await z(seite, () => !!localStorage.getItem('mittelalterspiel.stand.manuell')));
  await z(seite, () => { const s = window.__spiel; s.setzeFigur(40, 40, 0); });
  await seite.click('button[data-a="laden"]');
  const pl = await z(seite, () => window.__spiel.f.pos.toArray());
  pruefe('Laden stellt die Position wieder her', Math.hypot(pl[0] - pm[0], pl[2] - pm[2]) < 0.01);

  // Spielstand-Code: Export, Import, beschädigter Code
  await seite.keyboard.press('KeyM');
  await seite.click('button[data-s="code"]');
  await seite.click('button[data-a="codeErzeugen"]');
  const code = await seite.inputValue('#code-feld');
  pruefe('Spielstand-Code wird erzeugt (mit Versionsnummer)', /^MAS1\.[\w-]+\.[a-z0-9]+$/.test(code), `${code.length} Zeichen`);
  await seite.click('button[data-a="codeKopieren"]');
  await warte(300);
  pruefe('Code landet in der Zwischenablage', (await z(seite, () => navigator.clipboard.readText())) === code);
  await z(seite, () => window.__spiel.setzeFigur(-60, 30, 1));
  await seite.fill('#code-feld', code.slice(0, 40) + 'X' + code.slice(41));
  await seite.click('button[data-a="codeEinlesen"]');
  const pk = await z(seite, () => window.__spiel.f.pos.toArray());
  pruefe('Beschädigter Code wird abgelehnt', Math.abs(pk[0] + 60) < 0.01 && await seite.isVisible('.meldung.schlecht'));
  await seite.fill('#code-feld', `  ${code.slice(0, 30)}\n${code.slice(30)}  `);
  await seite.click('button[data-a="codeEinlesen"]');
  const pi = await z(seite, () => window.__spiel.f.pos.toArray());
  pruefe('Code einlesen stellt den Stand wieder her', Math.hypot(pi[0] - pm[0], pi[2] - pm[2]) < 0.01 && !(await seite.isVisible('#menue')));

  // Einstellungen
  await seite.keyboard.press('KeyM');
  await seite.click('button[data-s="einstellungen"]');
  await seite.selectOption('#e-qualitaet', 'hoch');
  const qh = await z(seite, () => { const s = window.__spiel; return { stufe: s.qualitaet.zustand.stufe, modus: s.qualitaet.zustand.modus, fern: s.kam.kamera.far, schatten: s.himmel.sonnenlicht.castShadow, karte: s.himmel.sonnenlicht.shadow.mapSize.x, gras: s.gras.netz.count }; });
  pruefe('Qualität „hoch“ von Hand', qh.stufe === 'hoch' && qh.modus === 'hoch' && qh.schatten && qh.karte === 2048 && qh.gras === 9000 && qh.fern === 470, JSON.stringify(qh));
  await warte(600); await seite.screenshot({ path: `${AUFNAHMEN}/04-einstellungen.png` });
  await seite.selectOption('#e-qualitaet', 'niedrig');
  const qn = await z(seite, () => { const s = window.__spiel; return { stufe: s.qualitaet.zustand.stufe, fern: s.kam.kamera.far, schatten: s.himmel.sonnenlicht.castShadow, gras: s.gras.netz.count }; });
  pruefe('Qualität „niedrig“ von Hand', qn.stufe === 'niedrig' && !qn.schatten && qn.gras === 1200 && qn.fern === 230, JSON.stringify(qn));
  await seite.fill('#e-laut', '0.3'); await seite.dispatchEvent('#e-laut', 'change');
  await seite.check('#e-stumm');
  const ton = await z(seite, () => { const t = window.__spiel.ton; return { ...t.zustand, kontext: !!t.kontext, pegel: t.ausgang ? t.ausgang.gain.value : null }; });
  pruefe('Lautstärke und Stummschaltung', ton.lautstaerke === 0.3 && ton.stumm === true && ton.kontext, JSON.stringify(ton));
  await seite.uncheck('#e-stumm');
  await seite.selectOption('#e-tag', '2');
  pruefe('Dauer der Spielstunde einstellbar', await z(seite, () => window.__spiel.CONFIG.zeit.echtSekundenProSpielstunde === 120));
  await seite.selectOption('#e-tag', '1');
  await seite.uncheck('#e-hinweise');
  pruefe('Hinweise abschaltbar', await z(seite, () => window.__spiel.einstellungen.hinweise === false) && !(await seite.isVisible('#hinweis')));
  pruefe('Einstellungen werden gespeichert', await z(seite, () => JSON.parse(localStorage.getItem('mittelalterspiel.einstellungen')).lautstaerke === 0.3));
  await seite.click('button[data-s="haupt"]');

  // Diagnose
  await seite.click('button[data-a="diagnose"]');
  await seite.click('button[data-a="weiter"]');
  await z(seite, () => console.error('Testmeldung für den Fehlerbericht'));
  await warte(700);
  const diag = await seite.textContent('#diag-text');
  pruefe('Diagnoseanzeige zeigt Bildrate, Qualität, Speicherstand, Fehler', /Bildrate/.test(diag) && /Qualität: niedrig/.test(diag) && /Speicherstand/.test(diag) && /Testmeldung/.test(diag));
  await seite.screenshot({ path: `${AUFNAHMEN}/05-diagnose.png` });
  await seite.click('#diag-kopieren'); await warte(300);
  const bericht = await z(seite, () => navigator.clipboard.readText());
  pruefe('Fehlerbericht in die Zwischenablage kopiert', /Fehlerbericht Mittelalterspiel/.test(bericht) && /Testmeldung/.test(bericht) && /Gerät:/.test(bericht));
  await seite.keyboard.press('KeyI');
  pruefe('Diagnose mit I ausblendbar', !(await seite.isVisible('#diagnose')));
  fehler.splice(0, fehler.length, ...fehler.filter((t) => !/Testmeldung/.test(t)));

  // Automatische Qualität (nur prüfbar, wenn der Headless-Browser langsam genug ist)
  await z(seite, () => { const s = window.__spiel; s.qualitaet.setzeModus('auto'); s.qualitaet.setzeStufe('hoch'); });
  await warte(4500);
  const qa = await z(seite, () => ({ ...window.__spiel.qualitaet.zustand }));
  if (qa.fps < qa.ziel * 0.9) pruefe('Automatik stuft bei niedriger Bildrate ab', qa.stufe !== 'hoch', `${qa.fps.toFixed(0)} B/s → ${qa.stufe}`);
  else console.log(`  –     Automatik-Abstufung nicht prüfbar (Headless-Browser zu schnell: ${qa.fps.toFixed(0)} B/s)`);
  await z(seite, () => window.__spiel.qualitaet.setzeModus('niedrig'));

  // ----- Bewegungsphysik mit festem Zeitschritt (unabhängig von der Bildrate) -----
  console.log('\n— Bewegung und Gelände (Simulation mit festem Zeitschritt) —');
  const m = await z(seite, () => {
    const s = window.__spiel, f = s.f, aus = {};
    s.spiel.pausiert = true;
    const L = s.gelaende.hoehe(0, 0), K = s.figur.masse.knoechel;
    const OST = Math.PI / 2, NORD = Math.PI, WEST = -Math.PI / 2;
    const start = (x, zz, gier) => { s.kam.zustand.modus = 'schulter'; s.figur.setzeEgo(false); s.kam.zustand.gier = gier; s.setzeFigur(x, zz, gier); f.ausdauer = 100; f.erschoepft = false; };
    start(-10, 14, OST); s.simuliere(0.1, { y: 1 }); aus.tempoNach01 = f.tempo;
    s.simuliere(2, { y: 1 }); aus.gehen = f.tempo;
    s.simuliere(2, { y: 1, laufen: true }); aus.laufen = f.tempo; aus.ausdauerNachLauf = f.ausdauer;
    s.simuliere(2, { y: 1, schleichen: true }); aus.schleichen = f.tempo;
    s.simuliere(0.2, {}); aus.tempoNachStopp = f.tempo;
    start(-10, 14, OST); s.simuliere(30, { y: 0.001, laufen: true }); // stehen
    start(-200, 200, OST); let erschoepft = false; s.simuliere(25, { y: 1, laufen: true }, (f) => { erschoepft = erschoepft || f.erschoepft; }); aus.erschoepft = erschoepft; aus.tempoErschoepft = f.tempo;
    s.simuliere(6, {}); aus.erholt = f.ausdauer;
    start(-10, 14, OST); let maxY = 0;
    s.simuliere(1.2, { springen: true }, (f) => { maxY = Math.max(maxY, f.pos.y - L); }); aus.sprungHoehe = maxY;
    // Traglast wirkt auf Tempo und Sprung
    const last0 = s.CONFIG.figur.traglast; s.CONFIG.figur.traglast = 30;
    start(-10, 14, OST); s.simuliere(2, { y: 1 }); aus.gehenSchwer = f.tempo; maxY = 0;
    start(-10, 14, OST); s.simuliere(1.2, { springen: true }, (f) => { maxY = Math.max(maxY, f.pos.y - L); }); aus.sprungSchwer = maxY;
    s.CONFIG.figur.traglast = last0;
    // Hindernisreihe ohne Sprung
    start(1, -8, OST); let fussMax = 0, langsam = 9;
    s.simuliere(12, { y: 1 }, (f, b) => { for (const fu of b.fuesse) fussMax = Math.max(fussMax, fu.pos.y - L - K); if (f.aufStufen) langsam = Math.min(langsam, f.tempo); });
    aus.ohneSprung = { x: f.pos.x, fussMax, langsam };
    // mit Sprung
    start(1, -8, OST); let geklettert = false; maxY = 0;
    s.simuliere(16, { y: 1, springenBei: (f, t) => f.amBoden && f.tempo < 0.5 && t > 0.5 }, (f) => { geklettert = geklettert || f.klettert; maxY = Math.max(maxY, f.amBoden ? f.pos.y - L : 0); });
    aus.mitSprung = { x: f.pos.x, geklettert, maxY };
    // Treppe
    start(-9, -8.5, NORD); const hoehen = new Set(); let fussImBoden = 0;
    s.simuliere(10, { y: 1 }, (f, b) => { for (const fu of b.fuesse) { if (!fu.schwingt && f.amBoden) hoehen.add(Math.round((fu.pos.y - L - K) * 100)); const bod = s.physik.bodenhoehe(fu.pos.x, fu.pos.z, f.pos.y + 0.47, 0.02); fussImBoden = Math.max(fussImBoden, bod + K - fu.pos.y); } });
    aus.treppe = { z: f.pos.z, y: f.pos.y - L, hoehen: [...hoehen].sort((a, b) => a - b), fussImBoden };
    s.simuliere(8, { y: 1 }); aus.treppeHinab = { z: f.pos.z, y: f.pos.y - s.gelaende.hoehe(f.pos.x, f.pos.z), amBoden: f.amBoden };
    // Steilhang
    start(58, -50, NORD); let gesperrt = null;
    s.simuliere(12, { y: 1, laufen: true }, (f) => { gesperrt = gesperrt || f.gesperrt; });
    aus.steil = { y: f.pos.y, gesperrt, gipfel: s.gelaende.hoehe(58, -74) };
    start(-120, -150, WEST); s.simuliere(3, { y: 1 }); aus.bergauf = f.tempo;
    // Furt und tiefes Wasser
    start(104, 17, OST); let tief = 0, tempoMin = 9;
    s.simuliere(22, { y: 1 }, (f, b, t) => { tief = Math.max(tief, f.wattiefe); if (t > 1 && f.wattiefe > 0.2) tempoMin = Math.min(tempoMin, f.tempo); });
    aus.furt = { x: f.pos.x, tief, tempoMin };
    start(95, 60, OST); gesperrt = null; tief = 0;
    s.simuliere(15, { y: 1 }, (f) => { gesperrt = gesperrt || f.gesperrt; tief = Math.max(tief, f.wattiefe); });
    aus.bach = { x: f.pos.x, gesperrt, tief };
    // Baum und Rand
    const baum = s.physik.koerper.find((k) => k.typ === 'zylinder' && Math.abs(k.x) < 200 && Math.abs(k.z) < 200 && s.gelaende.wassertiefe(k.x - 3, k.z) === 0);
    start(baum.x - 3, baum.z, OST); s.simuliere(4, { y: 1 });
    aus.baum = Math.hypot(f.pos.x - baum.x, f.pos.z - baum.z) - baum.r;
    start(296, 150, OST); gesperrt = null; s.simuliere(4, { y: 1 }, (f) => { gesperrt = gesperrt || f.gesperrt; }); aus.rand = { x: f.pos.x, gesperrt };
    // Füße stehen im Stand auf dem Boden (kein Schweben), auch am Hang
    start(-150, -120, OST); s.simuliere(3, { y: 1 }); s.simuliere(1.5, {});
    aus.standfuss = Math.max(...s.beine.fuesse.map((fu) => Math.abs(fu.pos.y - K - s.gelaende.hoehe(fu.pos.x, fu.pos.z))));
    // Tageslauf: 60 s Echtzeit = 1 Spielstunde
    const h0 = s.tageslauf.zustand.stunden; start(-10, 14, OST); s.simuliere(60, {}); aus.stundeProMinute = s.tageslauf.zustand.stunden - h0;
    s.tageslauf.setzeStunden(12); aus.mittag = s.tageslauf.sonne.toArray();
    s.tageslauf.setzeStunden(0); aus.mitternacht = s.tageslauf.sonne.toArray();
    s.tageslauf.setzeStunden(6); aus.morgen = s.tageslauf.sonne.toArray();
    s.tageslauf.setzeStunden(9);
    aus.untergrund = { hof: s.gelaende.untergrund(0, 0), weg: s.gelaende.untergrund(80, 14), wasser: s.gelaende.untergrund(-125, 98) };
    aus.welt = { baeume: s.wald.anzahl, koerper: s.physik.koerper.length, cannon: s.physik.cannon.bodies.length };
    s.spiel.pausiert = false;
    return aus;
  });
  pruefe('Trägheit beim Anlaufen und Anhalten', m.tempoNach01 > 0.5 && m.tempoNach01 < m.gehen && m.tempoNachStopp < 0.05, `0,1 s: ${f2(m.tempoNach01)} m/s`);
  pruefe('Tempo: Schleichen < Gehen < Laufen', m.schleichen > 0.7 && m.schleichen < 1 && m.gehen > 1.7 && m.gehen < 2 && m.laufen > 4.4 && m.laufen < 5, `${f2(m.schleichen)} / ${f2(m.gehen)} / ${f2(m.laufen)} m/s`);
  pruefe('Laufen kostet Ausdauer, Erschöpfung bremst, Erholung im Stand', m.ausdauerNachLauf < 95 && m.erschoepft && m.tempoErschoepft < 2.2 && m.erholt > 40, `nach Erschöpfung ${f2(m.tempoErschoepft)} m/s`);
  pruefe('Sprunghöhe', m.sprungHoehe > 0.45 && m.sprungHoehe < 0.65, `${f2(m.sprungHoehe)} m`);
  pruefe('Traglast mindert Tempo und Sprunghöhe', m.gehenSchwer < m.gehen - 0.15 && m.sprungSchwer < m.sprungHoehe - 0.08, `30 kg: ${f2(m.gehenSchwer)} m/s, ${f2(m.sprungSchwer)} m`);
  pruefe('Balken bis 0,45 m werden ohne Sprung überstiegen, 0,75 m blockiert', m.ohneSprung.x > 9 && m.ohneSprung.x < 11.6, `x = ${f2(m.ohneSprung.x)}`);
  pruefe('Füße werden über Hindernisse gehoben', m.ohneSprung.fussMax > 0.45, `höchster Fußpunkt ${f2(m.ohneSprung.fussMax)} m`);
  pruefe('Übersteigen verlangsamt (Schritt für Schritt)', m.ohneSprung.langsam < 1.0, `${f2(m.ohneSprung.langsam)} m/s`);
  pruefe('Mit Sprung über 0,75 m und auf 0,9 m, 1,8 m blockiert', m.mitSprung.x > 19 && m.mitSprung.x < 20.6 && m.mitSprung.geklettert && m.mitSprung.maxY > 0.85, `x = ${f2(m.mitSprung.x)}`);
  pruefe('Treppe: jede Stufe wird betreten', [0, 18, 36, 54, 72, 90, 108, 126, 144].every((h) => m.treppe.hoehen.includes(h)), m.treppe.hoehen.join(' '));
  pruefe('Treppe: Füße sinken nicht in die Stufen', m.treppe.fussImBoden < 0.03, `${f2(m.treppe.fussImBoden)} m`);
  pruefe('Treppe hinab bis auf den Boden', m.treppeHinab.amBoden && Math.abs(m.treppeHinab.y) < 0.02 && m.treppeHinab.z < -18);
  pruefe('Zu steiler Hang ist nicht begehbar', m.steil.gesperrt === 'steil' && m.steil.y < m.steil.gipfel - 4, `Höhe ${f2(m.steil.y)} von ${f2(m.steil.gipfel)} m`);
  pruefe('Bergauf langsamer', m.bergauf < m.gehen - 0.15, `${f2(m.bergauf)} m/s`);
  pruefe('Furt ist begehbar und bremst', m.furt.x > 135 && m.furt.tief > 0.2 && m.furt.tempoMin < m.gehen - 0.2, `Tiefe ${f2(m.furt.tief)} m, ${f2(m.furt.tempoMin)} m/s`);
  pruefe('Tiefes Wasser ist gesperrt', m.bach.gesperrt === 'wasser' && m.bach.tief <= 1.1 && m.bach.x < 116);
  pruefe('Bäume sind Hindernisse', Math.abs(m.baum - 0.28) < 0.02);
  pruefe('Geländerand begrenzt', m.rand.gesperrt === 'rand' && m.rand.x <= 300);
  pruefe('Füße stehen auf dem Boden (auch am Hang)', m.standfuss < 0.02, `${(m.standfuss * 100).toFixed(1)} cm`);
  pruefe('Tageslauf: 1 Spielstunde je Echtminute', Math.abs(m.stundeProMinute - 1) < 0.01);
  pruefe('Sonnenstand: mittags im Süden, nachts unter dem Horizont, morgens im Osten', m.mittag[1] > 0.8 && m.mittag[2] > 0 && m.mitternacht[1] < -0.2 && m.morgen[0] > 0.8);
  pruefe('Untergrundarten werden erkannt', m.untergrund.hof === 'hof' && m.untergrund.weg === 'weg' && m.untergrund.wasser === 'wasser');
  pruefe('Wald vorhanden, Körper auch in cannon-es', m.welt.baeume > 1000 && m.welt.cannon > 15, `${m.welt.baeume} Bäume`);

  // Bildfolge: Beinheben am Balken (Seitenansicht)
  await z(seite, () => { const s = window.__spiel; s.spiel.pausiert = true; s.qualitaet.setzeModus('hoch'); s.kam.zustand.gier = Math.PI; s.kam.zustand.neigung = -0.1; s.setzeFigur(6.6, -8, Math.PI / 2); s.simuliere(1.15, { x: 1 }); });
  await warte(900); await seite.screenshot({ path: `${AUFNAHMEN}/06-beinheben.png` });
  await z(seite, () => { const s = window.__spiel; s.kam.zustand.gier = Math.PI / 2; s.setzeFigur(-9, -9.3, Math.PI); s.simuliere(2.2, { x: -1 }); });
  await warte(900); await seite.screenshot({ path: `${AUFNAHMEN}/07-treppe.png` });
  await z(seite, () => { const s = window.__spiel; s.qualitaet.setzeModus('niedrig'); s.setzeFigur(-8, 6, 1.9); s.kam.zustand.gier = 1.9; s.spiel.pausiert = false; });

  // Zeitraffer
  console.log('\n— Zeit, Speichern, Neustart —');
  await seite.keyboard.press('KeyM'); await seite.click('button[data-s="zeit"]');
  await seite.click('button[data-a="warten"][data-w="0"]');
  pruefe('Zeitraffer startet (Anzeige sichtbar)', await bis(seite, () => window.__spiel.tageslauf.imZeitraffer) && await seite.isVisible('#zeitraffer'));
  const fertig = await bis(seite, () => !window.__spiel.tageslauf.imZeitraffer, null, 40000);
  const uhr = await z(seite, () => window.__spiel.tageslauf.zustand.stunden % 24);
  pruefe('Warten bis Mitternacht endet zur richtigen Zeit', fertig && (uhr < 0.1 || uhr > 23.9), `Uhr ${f2(uhr)}`);
  await z(seite, () => { window.__spiel.kam.zustand.neigung = 0.5; });
  await warte(700); await seite.screenshot({ path: `${AUFNAHMEN}/08-nacht.png` });
  pruefe('Nachts ist es dunkel, Sterne sichtbar', await z(seite, () => { const s = window.__spiel; return s.himmel.sonnenlicht.intensity < 0.5 && s.szene.children.some((k) => k.isPoints && k.visible); }));
  await seite.keyboard.press('KeyM'); await seite.click('button[data-s="zeit"]'); await seite.click('button[data-a="rasten"]');
  await bis(seite, () => window.__spiel.tageslauf.imZeitraffer);
  await seite.click('#zr-abbrechen');
  pruefe('Zeitraffer lässt sich abbrechen', await bis(seite, () => !window.__spiel.tageslauf.imZeitraffer, null, 3000) && await z(seite, () => window.__spiel.tageslauf.zustand.stunden % 24 < 0.9));

  // Automatisches Speichern, Erinnerung, Speicherfehler
  await z(seite, () => { const s = window.__spiel; localStorage.removeItem('mittelalterspiel.stand.auto'); s.spiel.pausiert = true; s.setzeFigur(25, 30, 0.5); s.simuliere(61, {}); s.spiel.pausiert = false; });
  const auto = await z(seite, () => JSON.parse(localStorage.getItem('mittelalterspiel.stand.auto') || 'null'));
  pruefe('Automatisches Speichern nach einer Minute', auto && auto.v === 1 && Math.abs(auto.spieler.x - 25) < 0.01);
  await z(seite, () => { const s = window.__spiel; s.speicher.status.letzterExport = null; s.spiel.pausiert = true; s.simuliere(s.CONFIG.speichern.erinnerungMinuten * 60 + 1, {}); s.spiel.pausiert = false; });
  pruefe('Erinnerung an den Spielstand-Code', await bis(seite, () => [...document.querySelectorAll('.meldung')].some((e) => /Spielstand-Code/.test(e.textContent)), null, 3000));
  await z(seite, () => { Storage.prototype._echt = Storage.prototype.setItem; Storage.prototype.setItem = () => { throw new Error('QuotaExceededError (Test)'); }; });
  await seite.keyboard.press('KeyM'); await seite.click('button[data-a="speichern"]');
  const sf = await z(seite, () => ({ fehler: window.__spiel.speicher.status.fehler, meldung: [...document.querySelectorAll('.meldung.schlecht')].some((e) => /nicht möglich/.test(e.textContent)) }));
  pruefe('Speicherfehler wird abgefangen und gemeldet', /QuotaExceeded/.test(sf.fehler || '') && sf.meldung, sf.fehler);
  await z(seite, () => { Storage.prototype.setItem = Storage.prototype._echt; });
  await seite.click('button[data-a="weiter"]');

  // Neu laden: Fortsetzen aus dem automatischen Spielstand
  await z(seite, () => { const s = window.__spiel; s.setzeFigur(-33, 44, 0.5); s.speichere('auto'); });
  await seite.reload();
  await seite.waitForFunction(() => window.__spiel, null, { timeout: 60000 });
  pruefe('Nach dem Neuladen wird „Fortsetzen“ angeboten', await seite.isVisible('#s-fortsetzen'));
  await seite.click('#s-fortsetzen');
  const pf = await z(seite, () => window.__spiel.f.pos.toArray());
  pruefe('Fortsetzen stellt den Spielstand wieder her', Math.abs(pf[0] + 33) < 0.01 && Math.abs(pf[2] - 44) < 0.01);
  pruefe('Einstellungen überdauern das Neuladen', await z(seite, () => window.__spiel.einstellungen.lautstaerke === 0.3 && window.__spiel.qualitaet.zustand.modus === 'niedrig'));
  pruefe('Computer: keine Konsolenfehler', fehler.length === 0, fehler.slice(0, 3).join(' | '));
  await browser.close();

  // ======================= Tablet: Touch =======================
  console.log('\n— Tablet (Touch) —');
  ({ browser, kontext, seite, fehler } = await oeffne({ touch: true, breite: 1024, hoehe: 768 }));
  const cdp = await kontext.newCDPSession(seite);
  const touch = (type, punkte) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: punkte.map(([x, y, id]) => ({ x, y, id })) });
  const meta = await z(seite, () => document.querySelector('meta[name=viewport]').content);
  pruefe('Viewport sperrt Zoom und nutzt die Safe-Area', /user-scalable=no/.test(meta) && /viewport-fit=cover/.test(meta));
  pruefe('Vollbild als Home-Bildschirm-App vorbereitet', await z(seite, () => !!document.querySelector('meta[name="apple-mobile-web-app-capable"][content="yes"]') && !!document.querySelector('link[rel=manifest]')));
  pruefe('Gesten gesperrt (touch-action: none)', await z(seite, () => getComputedStyle(document.querySelector('#leinwand')).touchAction === 'none' && getComputedStyle(document.body).touchAction === 'none'));
  await seite.tap('#s-neu');
  await z(seite, () => window.__spiel.qualitaet.setzeModus('niedrig'));
  pruefe('Touch erkannt, Bildschirmtasten sichtbar', await z(seite, () => window.__spiel.eingabe.zustand.geraet === 'touch') && await seite.isVisible('#k-springen') && await seite.isVisible('#k-laufen'));
  pruefe('Ton startet erst nach der ersten Berührung', await z(seite, () => !!window.__spiel.ton.kontext));
  pruefe('Kurzhinweis für Touch erscheint', await bis(seite, () => /Links ziehen/.test(document.querySelector('#hinweis').textContent)));
  await z(seite, () => { window.__spiel.einstellungen.hinweise = false; window.__spiel.ui.verbergeHinweis(); });

  // Virtueller Stick
  const t0 = await z(seite, () => window.__spiel.f.pos.toArray());
  await touch('touchStart', [[160, 560, 1]]);
  await touch('touchMove', [[160, 520, 1]]);
  await touch('touchMove', [[160, 490, 1]]);
  pruefe('Virtueller Stick erscheint an der Berührung', await seite.isVisible('#stick'));
  pruefe('Gehen mit dem Stick', await bis(seite, (p) => Math.hypot(window.__spiel.f.pos.x - p[0], window.__spiel.f.pos.z - p[2]) > 1.2, t0));
  await seite.screenshot({ path: `${AUFNAHMEN}/09-touch.png` });
  // Zweiter Finger: Kamera wischen, während der Stick gehalten wird
  const STICK = [160, 490, 1];
  const tg0 = await z(seite, () => window.__spiel.kam.zustand.gier);
  await touch('touchStart', [STICK, [700, 400, 2]]);
  await touch('touchMove', [STICK, [760, 390, 2]]);
  await touch('touchMove', [STICK, [820, 380, 2]]);
  await warte(200);
  const tg1 = await z(seite, () => window.__spiel.kam.zustand.gier);
  pruefe('Kamerawischen mit zweitem Finger bei gehaltenem Stick', Math.abs(tg1 - tg0) > 0.3 && await z(seite, () => window.__spiel.f.tempo > 0.5), `Drehung ${f2(tg1 - tg0)} rad`);
  await touch('touchEnd', []);
  pruefe('Loslassen des Sticks hält die Figur an', await bis(seite, () => window.__spiel.f.tempo < 0.05) && !(await seite.isVisible('#stick')));

  // Bildschirmtasten mit einem zweiten Finger, während der Stick gehalten wird.
  // (Die Testschnittstelle kann Finger nur gemeinsam lösen, daher je Taste ein neuer Griff.)
  const mitStick = async (sel) => {
    const r = await seite.locator(sel).boundingBox();
    await touch('touchStart', [[160, 560, 1]]);
    await touch('touchMove', [STICK]);
    await touch('touchStart', [STICK, [r.x + r.width / 2, r.y + r.height / 2, 3]]);
  };
  await mitStick('#k-laufen');
  pruefe('Taste „Laufen“ schaltet den Laufschritt', await bis(seite, () => window.__spiel.f.laeuft && window.__spiel.f.tempo > 3.5) && await z(seite, () => document.querySelector('#k-laufen').classList.contains('an')));
  await touch('touchEnd', []);
  await mitStick('#k-springen');
  pruefe('Taste „Sprung“ bei gehaltenem Stick', await bis(seite, () => !window.__spiel.f.amBoden, null, 4000));
  await touch('touchEnd', []);
  await mitStick('#k-schleichen');
  pruefe('Taste „Schleichen“ (schaltet „Laufen“ ab)', await bis(seite, () => window.__spiel.f.schleicht && window.__spiel.f.tempo < 1 && window.__spiel.f.tempo > 0.5) && await z(seite, () => !document.querySelector('#k-laufen').classList.contains('an')));
  await touch('touchEnd', []);
  await seite.tap('#k-schleichen');
  await bis(seite, () => window.__spiel.f.tempo < 0.05);
  await seite.tap('#k-sicht');
  pruefe('Taste „Sicht“ wechselt die Perspektive', await z(seite, () => window.__spiel.kam.zustand.modus === 'ego'));
  await seite.tap('#k-sicht');
  await seite.tap('#k-menue');
  pruefe('Taste „Menü“ öffnet das Menü', await seite.isVisible('#menue'));
  await seite.tap('button[data-s="steuerung"]');
  await seite.screenshot({ path: `${AUFNAHMEN}/10-steuerung.png` });
  await seite.tap('button[data-s="haupt"]');
  await seite.tap('button[data-a="hauptmenue"]');
  pruefe('Zurück zum Startbildschirm, Spielstand vorhanden', await seite.isVisible('#s-fortsetzen'));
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
