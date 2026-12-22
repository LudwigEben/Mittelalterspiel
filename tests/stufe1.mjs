// Browsertest der Stufe 1 samt Korrekturen (Headless-Chromium über Playwright). Das Pferd: tests/stufe1b.mjs.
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
  try { await seite.waitForFunction(fn, arg, { timeout: ms * 5, polling: 50 }); return true; } catch { return false; }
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
  await seite.click('#s-neu'); await seite.click('#b-start');
  pruefe('Spiel startet, HUD sichtbar', await seite.isVisible('#uhr') && await z(seite, () => window.__spiel.spiel.laeuft));
  await z(seite, () => { window.__spiel.qualitaet.setzeModus('niedrig'); });
  pruefe('Eingabegerät Tastatur erkannt, Touch-Tasten verborgen', await z(seite, () => window.__spiel.eingabe.zustand.geraet === 'tastatur') && !(await seite.isVisible('#k-springen')));

  // Hinweise
  pruefe('Kurzhinweis für Tastatur erscheint', await bis(seite, () => /W A S D/.test(document.querySelector('#hinweis').textContent) && !document.querySelector('#hinweis').classList.contains('versteckt')));

  // Gehen mit W
  const p0 = await z(seite, () => window.__spiel.f.pos.toArray());
  await seite.keyboard.down('KeyW');
  const gegangen = await bis(seite, (p) => Math.hypot(window.__spiel.f.pos.x - p[0], window.__spiel.f.pos.z - p[2]) > 1.5, p0);
  pruefe('Laufen mit W (Standard, ohne weitere Taste)', gegangen && await bis(seite, () => window.__spiel.f.laeuft && window.__spiel.f.tempo > 4.5), `Tempo ${f2(await z(seite, () => window.__spiel.f.tempo))} m/s`);
  // Sprint mit R (Umschalter), fällt beim Anhalten wieder ab
  await z(seite, () => { const s = window.__spiel; s.kam.zustand.gier = Math.PI / 2; s.setzeFigur(-25, -2, Math.PI / 2); });
  await seite.keyboard.press('KeyR');
  pruefe('Sprint mit R ist schneller als Laufen', await bis(seite, () => window.__spiel.f.sprintet && window.__spiel.f.tempo > 7.2), `Tempo ${f2(await z(seite, () => window.__spiel.f.tempo))} m/s`);
  await z(seite, () => { window.__spiel.f.ausdauer = 0.5; });
  pruefe('Leere Ausdauer: sofort und vollständig zurück auf Lauftempo, Sprint-Zustand endet', await bis(seite, () => { const s = window.__spiel; return s.f.gang === 'laufen' && !s.eingabe.sprintSchalter && s.f.tempo > 4.5 && s.f.tempo < 5; }, null, 3000), `Gang ${await z(seite, () => window.__spiel.f.gang)}, ${f2(await z(seite, () => window.__spiel.f.tempo))} m/s`);
  await seite.keyboard.press('KeyR');
  pruefe('Unter der Mindestschwelle ist kein neuer Sprint möglich', await z(seite, () => { const s = window.__spiel; return s.f.erschoepft && !s.eingabe.sprintSchalter && s.eingabe.sprintSperre && s.f.ausdauer < s.CONFIG.ausdauer.sprintAb; }));
  await seite.keyboard.up('KeyW');
  pruefe('Nach dem Loslassen bleibt die Figur stehen', await bis(seite, () => window.__spiel.f.tempo < 0.05));
  await z(seite, () => { window.__spiel.f.ausdauer = 100; window.__spiel.f.erschoepft = false; });
  // Sprint-Nachlauf: Der Sprint-Zustand übersteht kurzes Loslassen und Stehenbleiben
  await bis(seite, () => !window.__spiel.eingabe.sprintSperre);
  await seite.keyboard.press('KeyR'); await warte(900);
  pruefe('Sprint im Stand eingeschaltet bleibt bereit', await z(seite, () => window.__spiel.eingabe.sprintSchalter));
  await seite.keyboard.down('KeyW');
  pruefe('… und wirkt beim Loslaufen', await bis(seite, () => window.__spiel.f.sprintet && window.__spiel.f.tempo > 5.6));
  await seite.keyboard.up('KeyW');
  await bis(seite, () => window.__spiel.f.tempo < 0.05); await warte(1200);
  pruefe('Nachlauf: Nach kurzem Stillstand ist der Sprint-Zustand noch aktiv', await z(seite, () => window.__spiel.eingabe.sprintSchalter && window.__spiel.CONFIG.bewegung.sprintNachlaufSek === 10));
  await z(seite, () => { window.__spiel.f.ausdauer = 100; });
  await seite.keyboard.down('KeyW');
  pruefe('Nachlauf: Erneute Bewegungseingabe sprintet ohne Tastendruck weiter', await bis(seite, () => window.__spiel.f.sprintet && window.__spiel.f.tempo > 5.6));
  await seite.keyboard.up('KeyW');
  await z(seite, () => { window.__spiel.CONFIG.bewegung.sprintNachlaufSek = 1.5; });
  pruefe('Nachlauf: Nach Ablauf der Frist (hier 1,5 s statt 10 s) endet der Sprint-Zustand', await bis(seite, () => !window.__spiel.eingabe.sprintSchalter, null, 6000));
  await z(seite, () => { window.__spiel.CONFIG.bewegung.sprintNachlaufSek = 10; window.__spiel.f.ausdauer = 100; });
  await seite.keyboard.press('KeyR'); await seite.keyboard.press('KeyC');
  pruefe('Wechsel auf Schleichen beendet den Sprint-Zustand', await z(seite, () => !window.__spiel.eingabe.sprintSchalter && window.__spiel.eingabe.schleichSchalter));
  await seite.keyboard.press('KeyC');
  await seite.keyboard.press('KeyR'); await seite.keyboard.press('KeyR');
  pruefe('Erneutes Drücken der Sprint-Taste beendet den Sprint-Zustand', await z(seite, () => !window.__spiel.eingabe.sprintSchalter));
  await seite.keyboard.down('KeyW');
  // Schleichen mit C
  await seite.keyboard.press('KeyC');
  pruefe('Schleichen mit C (geduckt)', await bis(seite, () => window.__spiel.f.schleicht && window.__spiel.f.tempo < 1.0 && window.__spiel.f.tempo > 0.5 && window.__spiel.f.duck > 0.9));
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

  // Fackel
  await seite.keyboard.press('KeyF');
  pruefe('Fackel mit F ein', await bis(seite, () => window.__spiel.fackel.zustand.an && window.__spiel.fackel.licht.intensity > 4) && await z(seite, () => document.querySelector('#k-fackel').classList.contains('an')));
  await seite.click('#k-fackel');
  pruefe('Fackel mit der Schaltfläche aus', await bis(seite, () => !window.__spiel.fackel.zustand.an && window.__spiel.fackel.licht.intensity < 0.2));

  // Perspektive
  await seite.keyboard.press('KeyV');
  pruefe('Wechsel in die Ego-Perspektive (V)', await bis(seite, () => window.__spiel.kam.zustand.modus === 'ego' && !window.__spiel.figur.kopf.visible));
  await warte(400); await seite.screenshot({ path: `${AUFNAHMEN}/02-ego.png` });
  await seite.keyboard.press('KeyV');
  pruefe('Zurück in die Schulterperspektive', await bis(seite, () => window.__spiel.kam.zustand.modus === 'schulter' && window.__spiel.figur.kopf.visible));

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
  pruefe('Manuelles Speichern im Browser', await z(seite, () => !!localStorage.getItem('mittelalterspiel-experiment.stand.manuell')));
  await z(seite, () => { const s = window.__spiel; s.setzeFigur(40, 40, 0); });
  await seite.click('button[data-a="laden"]');
  const pl = await z(seite, () => window.__spiel.f.pos.toArray());
  pruefe('Laden stellt die Position wieder her', Math.hypot(pl[0] - pm[0], pl[2] - pm[2]) < 0.01);

  // Spielstand-Code: Export, Import, beschädigter Code
  await seite.keyboard.press('KeyM');
  await seite.click('button[data-s="code"]');
  await seite.click('button[data-a="codeErzeugen"]');
  const code = await seite.inputValue('#code-feld');
  pruefe('Spielstand-Code wird erzeugt (mit Versionsnummer)', /^MAX1\.[\w-]+\.[a-z0-9]+$/.test(code), `${code.length} Zeichen`);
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
  // (Etappe M4: Zahl der Grasbüschel je Stufe aus der Konfiguration; sie ist mit dem größeren Grasfeld gestiegen)
  const qh = await z(seite, () => { const s = window.__spiel; return { stufe: s.qualitaet.zustand.stufe, modus: s.qualitaet.zustand.modus, fern: s.kam.kamera.far, schatten: s.himmel.sonnenlicht.castShadow, karte: s.himmel.sonnenlicht.shadow.mapSize.x, gras: s.gras.netz.count, grasSoll: s.CONFIG.qualitaet.stufen.hoch.pflanzen }; });
  pruefe('Qualität „hoch“ von Hand', qh.stufe === 'hoch' && qh.modus === 'hoch' && qh.schatten && qh.karte === 2048 && qh.gras === qh.grasSoll && qh.fern === 470, JSON.stringify(qh));
  await warte(600); await seite.screenshot({ path: `${AUFNAHMEN}/04-einstellungen.png` });
  await seite.selectOption('#e-qualitaet', 'niedrig');
  const qn = await z(seite, () => { const s = window.__spiel; return { stufe: s.qualitaet.zustand.stufe, fern: s.kam.kamera.far, schatten: s.himmel.sonnenlicht.castShadow, gras: s.gras.netz.count, grasSoll: s.CONFIG.qualitaet.stufen.niedrig.pflanzen }; });
  pruefe('Qualität „niedrig“ von Hand', qn.stufe === 'niedrig' && !qn.schatten && qn.gras === qn.grasSoll && qn.fern === 230, JSON.stringify(qn));
  await seite.fill('#e-laut', '0.3'); await seite.dispatchEvent('#e-laut', 'change');
  await seite.check('#e-stumm');
  const ton = await z(seite, () => { const t = window.__spiel.ton; return { ...t.zustand, kontext: !!t.kontext, pegel: t.ausgang ? t.ausgang.gain.value : null }; });
  pruefe('Lautstärke und Stummschaltung', ton.lautstaerke === 0.3 && ton.stumm === true && ton.kontext, JSON.stringify(ton));
  await seite.uncheck('#e-stumm');
  await seite.selectOption('#e-tag', '2');
  pruefe('Dauer der Spielstunde einstellbar', await z(seite, () => window.__spiel.CONFIG.zeit.echtSekundenProSpielstunde === 120));
  await seite.selectOption('#e-tag', '4');
  pruefe('Standard: 1 Spielstunde = 4 Echtminuten', await z(seite, () => window.__spiel.CONFIG.zeit.echtSekundenProSpielstunde === 240 && /Standard/.test(document.querySelector('#e-tag option[value="4"]').textContent)));
  await seite.fill('#e-nacht', '2'); await seite.dispatchEvent('#e-nacht', 'change');
  pruefe('Regler für die Nachthelligkeit', await z(seite, () => window.__spiel.einstellungen.nachtHelligkeit === 2));
  await seite.fill('#e-nacht', '1'); await seite.dispatchEvent('#e-nacht', 'change');
  await seite.uncheck('#e-hinweise');
  pruefe('Hinweise abschaltbar', await z(seite, () => window.__spiel.einstellungen.hinweise === false) && !(await seite.isVisible('#hinweis')));
  pruefe('Einstellungen werden gespeichert', await z(seite, () => JSON.parse(localStorage.getItem('mittelalterspiel-experiment.einstellungen')).lautstaerke === 0.3));
  await seite.click('button[data-s="haupt"]');

  // Diagnose
  await seite.click('button[data-a="diagnose"]');
  await seite.click('button[data-a="weiter"]');
  await z(seite, () => console.error('Testmeldung für den Fehlerbericht'));
  await warte(700);
  const diag = await seite.textContent('#diag-text');
  pruefe('Diagnoseanzeige zeigt Bildrate, Qualität, Speicherstand, Fehler', /Bildrate/.test(diag) && /Qualität: niedrig/.test(diag) && /Speicherstand/.test(diag) && /Testmeldung/.test(diag));
  pruefe('Diagnoseanzeige nennt den Baustand (Datum, Uhrzeit, Commit)', /Stand \d{4}-\d{2}-\d{2} \d{2}:\d{2} UTC( · [0-9a-f]{7,})?/.test(diag), (diag.split('\n')[0] || '').slice(0, 80));
  await seite.screenshot({ path: `${AUFNAHMEN}/05-diagnose.png` });
  await seite.click('#diag-kopieren'); await warte(300);
  const bericht = await z(seite, () => navigator.clipboard.readText());
  pruefe('Fehlerbericht in die Zwischenablage kopiert', /Fehlerbericht Mittelalterspiel/.test(bericht) && /Testmeldung/.test(bericht) && /Gerät:/.test(bericht));
  await seite.keyboard.press('KeyI');
  pruefe('Diagnose mit I ausblendbar', !(await seite.isVisible('#diagnose')));
  fehler.splice(0, fehler.length, ...fehler.filter((t) => !/Testmeldung/.test(t)));

  // Automatische Qualität (nur prüfbar, wenn der Headless-Browser langsam genug ist)
  await z(seite, () => { const s = window.__spiel; s.qualitaet.setzeModus('auto'); s.qualitaet.setzeStufe('hoch'); });
  // (Frist statt fester Pause: Auf einem langsamen Rechner dauern schon wenige Bilder länger als 4,5 s)
  await warte(4500); await bis(seite, () => window.__spiel.qualitaet.zustand.stufe !== 'hoch', null, 30000);
  const qa = await z(seite, () => ({ ...window.__spiel.qualitaet.zustand }));
  if (qa.fps < qa.ziel * 0.9) pruefe('Automatik stuft bei niedriger Bildrate ab', qa.stufe !== 'hoch', `${qa.fps.toFixed(0)} B/s → ${qa.stufe}`);
  else console.log(`  –     Automatik-Abstufung nicht prüfbar (Headless-Browser zu schnell: ${qa.fps.toFixed(0)} B/s)`);
  await z(seite, () => window.__spiel.qualitaet.setzeModus('niedrig'));

  // ----- Bewegungsphysik mit festem Zeitschritt (unabhängig von der Bildrate) -----
  console.log('\n— Bewegung und Gelände (Simulation mit festem Zeitschritt) —');
  const m = await z(seite, () => {
    const s = window.__spiel, f = s.f, C = s.CONFIG, aus = {};
    s.spiel.pausiert = true;
    const L = s.gelaende.hoehe(0, 0), M = s.figur.masse, K = M.knoechel;
    const OST = Math.PI / 2, NORD = Math.PI, WEST = -Math.PI / 2;
    const start = (x, zz, gier, ego = false) => { s.kam.zustand.modus = ego ? 'ego' : 'schulter'; s.figur.setzeEgo(ego); s.kam.zustand.gier = gier; s.setzeFigur(x, zz, gier); f.ausdauer = 100; f.erschoepft = false; f.lastKg = ({ ohne: 0, leicht: 14, schwer: 32 })['ohne']; };
    s.setzePferd(60, 60, 0, false);      // das Pferd steht bei diesen Messungen abseits
    start(-10, 14, OST); s.simuliere(0.1, { y: 1, tempoMax: 1.9 }); aus.tempoNach01 = f.tempo;
    s.simuliere(2, { y: 1, tempoMax: 1.9 }); aus.gehen = f.tempo;
    s.simuliere(2, { y: 1 }); aus.laufen = f.tempo;
    s.simuliere(1, { y: 0.2 }); aus.laufenLeicht = f.tempo;          // leichte Auslenkung: dasselbe Lauftempo
    start(-24, -2, OST); s.simuliere(3, { y: 0.2, sprint: true }); aus.sprintLeicht = f.tempo;
    s.simuliere(2, { y: 1, schleichen: true }); aus.schleichen = f.tempo;
    s.simuliere(0.2, {}); aus.tempoNachStopp = f.tempo;
    start(-24, -2, OST); s.simuliere(3, { y: 1, sprint: true }); aus.sprint = f.tempo;

    // Ausdauer: Gehen und Laufen kosten auf festem Boden nichts, nur der Sprint
    start(-200, 200, OST); f.ausdauer = 60; s.simuliere(20, { y: 1, laufen: true }); aus.ausdauerLaufen = f.ausdauer;
    start(-200, 200, OST); f.ausdauer = 60; s.simuliere(5, { y: 1, tempoMax: 1.9 }); aus.ausdauerGehen = f.ausdauer;
    start(-200, 200, OST); let leerNach = null, gangDanach = null, tempoDanach = 0;
    s.simuliere(32, { y: 1, sprint: true }, (f, b, t) => { if (leerNach === null && f.erschoepft) leerNach = t; if (leerNach !== null && gangDanach === null && t > leerNach + 1) { gangDanach = f.gang; tempoDanach = f.tempo; } });
    aus.sprintLeer = { nach: leerNach, gangDanach, tempoDanach };
    start(-200, 200, OST); f.lastKg = ({ ohne: 0, leicht: 14, schwer: 32 })['schwer']; leerNach = null;
    s.simuliere(32, { y: 1, sprint: true }, (f, b, t) => { if (leerNach === null && f.erschoepft) leerNach = t; }); aus.sprintLeerSchwer = leerNach;
    const erholung = (e) => { start(-200, 200, OST); f.ausdauer = 0; f.erschoepft = true; let t1 = null; s.simuliere(40, e, (f, b, t) => { if (t1 === null && f.ausdauer >= 99.9) t1 = t; }); return t1; };
    aus.erholung = { stehen: erholung({}), gehen: erholung({ y: 1, schleichen: true }), laufen: erholung({ y: 1 }) };

    // Steigung und Gefälle am Reithang: bergauf langsamer, Gehen und Laufen ohne Ausdauerkosten,
    // Sprint bergauf teurer; bergab etwas schneller, im sehr steilen Gefälle wieder gebremst
    { const hang = s.WELT.huegel[4], g = { x: 0, z: 0 };
      const steigung = () => { s.gelaende.gefaelle(f.pos.x, f.pos.z, g); return g.x * f.rx + g.z * f.rz; };
      const messe = (zz, gier, sek, e, a0) => { start(hang.x, zz, gier); f.ausdauer = a0; const w = { steil: 0, vBergauf: 9, vSanft: 0, vSteil: 9, kosten: 0, n: 0 }; let vor = f.ausdauer;
        s.simuliere(sek, e, () => { const st = steigung(); w.steil = Math.max(w.steil, Math.abs(st));
          if (st > 0.25) { w.vBergauf = Math.min(w.vBergauf, f.tempo); w.kosten += vor - f.ausdauer; w.n++; }
          if (st < -0.08 && st > -0.25) w.vSanft = Math.max(w.vSanft, f.tempo);
          if (st < -0.4) w.vSteil = Math.min(w.vSteil, f.tempo); vor = f.ausdauer; });
        w.jeSek = w.kosten / Math.max(1, w.n) * 60; w.ausdauer = f.ausdauer; return w; };
      aus.hang = { gehenAuf: messe(hang.z + 70, NORD, 30, { y: 1, tempoMax: 1.9 }, 60), laufenAuf: messe(hang.z + 70, NORD, 16, { y: 1, laufen: true }, 60), sprintAuf: messe(hang.z + 70, NORD, 9, { y: 1, sprint: true }, 100),
        gehenAb: messe(hang.z - 3, 0, 30, { y: 1, tempoMax: 1.9 }, 100), laufenAb: messe(hang.z - 3, 0, 14, { y: 1, laufen: true }, 100), werte: { ...C.bewegung.hang } };
      start(-200, 200, OST); s.simuliere(2, { y: 1, sprint: true }); const a1 = f.ausdauer; s.simuliere(2, { y: 1, sprint: true }); aus.hang.sprintEbenJeSek = (a1 - f.ausdauer) / 2; }

    // Sprung und Gewicht der Ausrüstung
    start(-10, 14, OST); let maxY = 0;
    { const stand = s.beine.hueftY - f.sichtY; let tief = 0, ab = null, neig = 0;
      s.simuliere(1.2, { springen: true }, (f, b, t) => { maxY = Math.max(maxY, f.pos.y - L); if (ab === null) { if (!f.amBoden) ab = t; else { tief = Math.max(tief, stand - (b.hueftY - f.sichtY)); neig = Math.max(neig, s.figur.rumpf.rotation.x); } } });
      aus.sprungHoehe = maxY; aus.hocke = { tief, ab, neig }; }
    start(-10, 14, OST); f.lastKg = ({ ohne: 0, leicht: 14, schwer: 32 })['schwer']; s.simuliere(2, { y: 1, tempoMax: 1.9 }); aus.gehenSchwer = f.tempo; maxY = 0;
    start(-10, 14, OST); f.lastKg = ({ ohne: 0, leicht: 14, schwer: 32 })['schwer']; s.simuliere(1.2, { springen: true }, (f) => { maxY = Math.max(maxY, f.pos.y - L); }); aus.sprungSchwer = maxY;

    // Schwierige Untergründe: Sand (Sandbahn) und Flachwasser (Furt)
    const sb = s.WELT.flaechen[0];
    start(sb.x - 3, sb.z, OST); s.simuliere(2.5, { y: 1, schleichen: true }); aus.sandGehen = { tempo: f.tempo, art: f.untergrund, ausdauer: f.ausdauer };
    start(sb.x - 4, sb.z, OST); f.ausdauer = 50; s.simuliere(1.4, { y: 1, laufen: true }); aus.sandLaufen = { tempo: f.tempo, ausdauer: f.ausdauer };
    start(sb.x - 4, sb.z, OST); f.ausdauer = 0; f.erschoepft = true; s.simuliere(1.2, { y: 1, laufen: true }); aus.sandErschoepft = { tempo: f.tempo, gang: f.gang };
    aus.untergrundArten = { ...C.untergrund.arten };

    // Schleichen: Becken und Kamera liegen tiefer
    const haltung = (e, ego) => { start(-24, -2, OST, ego); s.simuliere(2, e); s.kam.aktualisiere(0.016, f, M.groesse, M.augen); return { huefte: s.beine.hueftY - f.sichtY, kamera: s.kam.kamera.position.y - f.sichtY, neigung: s.figur.rumpf.rotation.x }; };
    aus.haltung = { gehen: haltung({ y: 1, tempoMax: 1.9 }, false), schleichen: haltung({ y: 1, schleichen: true }, false), gehenEgo: haltung({ y: 1, tempoMax: 1.9 }, true), schleichenEgo: haltung({ y: 1, schleichen: true }, true) };

    // Messung der Körperhaltung: Eintauchen in den Boden, Absacken des Beckens, Spreizung
    const boden = (x, zz, y) => s.physik.bodenhoehe(x, zz, y + 0.3, 0.02);
    function messe(ab = 0.3) {
      const w = { knie: 9, sohle: 9, spitze: 9, sack: 0, schweb: 0, spreiz: 0, schritt: 0, neigung: 0, rock: 9 };
      const mess = (t) => {
        if (t < ab) return;
        s.figur.beine.forEach((b, i) => {
          const Kn = b.unter.position, A = b.fuss.position, fu = s.beine.fuesse[i];
          w.knie = Math.min(w.knie, Kn.y - boden(Kn.x, Kn.z, Kn.y));
          w.sohle = Math.min(w.sohle, A.y - K - boden(A.x, A.z, A.y));
          const g = b.fuss.rotation.y, n = b.fuss.rotation.x;
          // (Figurenwerkstatt W3: Spitze der Sohle in ihrer wirklichen Lage; die Sohle dreht sich mit dem Fuß, vorher
          // wurde sie stets senkrecht unter dem Knöchel angenommen)
          const so = 0.038 * M.groesse, weit = Math.cos(n) * M.zehe - Math.sin(n) * so;
          const sx = A.x + Math.sin(g) * weit, sz = A.z + Math.cos(g) * weit, sy = A.y - Math.sin(n) * M.zehe - Math.cos(n) * so;
          const senkrecht = sy - boden(sx, sz, sy);
          if (senkrecht < 0) { let quer = 0.2; for (let d = 0.01; d <= 0.2; d += 0.01) { if (boden(sx - Math.sin(g) * d, sz - Math.cos(g) * d, sy) <= sy + 0.004) { quer = d; break; } } w.spitze = Math.min(w.spitze, -Math.min(-senkrecht, quer)); }
          else w.spitze = Math.min(w.spitze, senkrecht);
          if (!fu.schwingt && f.amBoden) { w.schweb = Math.max(w.schweb, A.y - fu.pos.y - M.zehe * Math.sin(fu.abroll)); w.spreiz = Math.max(w.spreiz, Math.hypot(fu.pos.x - f.pos.x, fu.pos.z - f.pos.z)); }
          if (fu.schwingt && fu.ruhe) w.schritt = Math.max(w.schritt, Math.hypot(fu.ziel.x - fu.start.x, fu.ziel.z - fu.start.z));
        });
        w.sack = Math.max(w.sack, f.sichtY + M.huefte - s.beine.hueftY);
        w.neigung = Math.max(w.neigung, Math.abs(s.figur.rumpf.rotation.x));
        const ry = s.beine.hueftY - 0.16 * M.groesse;
        for (let q = 0; q < 6; q++) w.rock = Math.min(w.rock, ry - boden(f.pos.x + Math.cos(q) * 0.2, f.pos.z + Math.sin(q) * 0.2, ry));
      };
      return { w, mess };
    }
    const lauf = (x, zz, gier, sek, e, ab) => { start(x, zz, gier); const mm = messe(ab); s.simuliere(sek, e, (f, b, t) => mm.mess(t)); return { ...mm.w, schrittlaenge: s.beine.schrittlaenge, tempo: f.tempo }; };
    aus.gang = {
      schleichen: lauf(-24, -2, OST, 4, { y: 1, schleichen: true }), gehen: lauf(-24, -2, OST, 4, { y: 1, tempoMax: 1.9 }),
      laufen: lauf(-24, -2, OST, 4, { y: 1, laufen: true }), sprint: lauf(-24, -2, OST, 4, { y: 1, sprint: true }),
      bergauf: lauf(-120, -150, WEST, 6, { y: 1, laufen: true }), bergab: lauf(-170, -150, OST, 6, { y: 1, sprint: true }),
      balken: lauf(1, -8, OST, 10, { y: 1, tempoMax: 1.9 }), balkenLaufen: lauf(1, -8, OST, 6, { y: 1, laufen: true }), treppe: lauf(-9, -8.5, NORD, 18, { y: 1, tempoMax: 1.9 }),
    };
    aus.koerpergroesse = M.groesse;
    // Schrittzyklus: Lage von Fuß und Knie vor und hinter dem Becken (Symmetrie, Abdruck hinter dem Körper)
    const zyklus = (e) => { start(-26, -2, OST); s.simuliere(1.5, e); f.ausdauer = 100;
      const w = { vorn: -9, hinten: 9, ab: [], knieHinten: 9, knieVorn: -9, streckung: 0 }, war = s.beine.fuesse.map((q) => q.schwingt);
      s.simuliere(2, e, () => { f.ausdauer = 100; s.figur.beine.forEach((b, i) => { const A = b.fuss.position, Hh = b.ober.position, Kn = b.unter.position, fu = s.beine.fuesse[i];
        const rel = (A.x - Hh.x) * Math.sin(f.gier) + (A.z - Hh.z) * Math.cos(f.gier), kn = (Kn.x - Hh.x) * Math.sin(f.gier) + (Kn.z - Hh.z) * Math.cos(f.gier);
        w.vorn = Math.max(w.vorn, rel); w.hinten = Math.min(w.hinten, rel); w.knieVorn = Math.max(w.knieVorn, kn); w.knieHinten = Math.min(w.knieHinten, kn);
        if (!war[i] && fu.schwingt) { w.ab.push(rel); w.streckung = Math.max(w.streckung, A.distanceTo(Hh) / M.bein); } war[i] = fu.schwingt; }); });
      w.abheben = w.ab.reduce((x, y) => x + y, 0) / Math.max(1, w.ab.length); delete w.ab; return w; };
    aus.zyklus = { gehen: zyklus({ y: 1, tempoMax: 1.9 }), laufen: zyklus({ y: 1, laufen: true }), sprint: zyklus({ y: 1, sprint: true }) };
    // Drehen: Becken und Füße gemeinsam, Oberkörper leicht gedämpft, wenige Ausgleichsschritte, kein Ruckeln
    const drehe = (ego, ablauf) => { start(-24, -2, OST, ego); s.simuliere(0.3, {});
      const w = { fussNach: 0, rumpfNach: 0, schritte: 0, ruck: 0, beckenRuck: 0 }, war = s.beine.fuesse.map((q) => q.schwingt), alt = s.figur.beine.map((b) => b.fuss.position.clone()); let hAlt = s.beine.hueftY - f.sichtY, pAlt = f.pos.clone();
      ablauf(() => { s.beine.fuesse.forEach((q, i) => { if (!q.schwingt) w.fussNach = Math.max(w.fussNach, Math.abs(Math.atan2(Math.sin(q.gier - f.gier), Math.cos(q.gier - f.gier)))); if (!war[i] && q.schwingt) w.schritte++; war[i] = q.schwingt;
          const g = s.figur.beine[i].fuss.position, dx = g.x - alt[i].x - (f.pos.x - pAlt.x), dz = g.z - alt[i].z - (f.pos.z - pAlt.z); w.ruck = Math.max(w.ruck, Math.hypot(dx, g.y - alt[i].y, dz)); alt[i].copy(g); });
        w.rumpfNach = Math.max(w.rumpfNach, Math.abs(s.figur.rumpf.rotation.y)); const h = s.beine.hueftY - f.sichtY; w.beckenRuck = Math.max(w.beckenRuck, Math.abs(h - hAlt)); hAlt = h; pAlt.copy(f.pos); });
      return w; };
    aus.drehung = {
      ego180: drehe(true, (cb) => s.simuliere(1.6, {}, (ff, bb, t) => { if (t < 0.5) s.kam.zustand.gier = OST + Math.PI * Math.min(1, (t + 1 / 60) / 0.5); cb(); })),
      schulter180: drehe(false, (cb) => { s.simuliere(0.5, { y: -1, tempoMax: 1.9 }, cb); s.simuliere(1, {}, cb); }),
      // Folge mit Übergängen: gehen, stehen, drehen, laufen, anhalten, kehrt, schleichen
      folge: drehe(false, (cb) => { s.simuliere(1.2, { y: 1, tempoMax: 1.9 }, cb); s.simuliere(0.6, {}, cb); s.simuliere(0.4, { x: 1, tempoMax: 1.9 }, cb); s.simuliere(1.2, { x: 1, laufen: true }, cb); s.simuliere(0.5, {}, cb); s.simuliere(1.5, { x: -1, tempoMax: 1.9 }, cb); s.simuliere(1, { y: 1, schleichen: true }, cb); s.simuliere(0.6, {}, cb); }),
    };
    // Stand an Kanten: Podest, Block, Balken (die Figur darf nicht einsinken)
    const kante = (x, zz, gier) => { s.kam.zustand.modus = 'schulter'; s.setzeFigur(x, zz, gier); const mm = messe(0.4); s.simuliere(1.5, {}, (f, b, t) => mm.mess(t)); return { ...mm.w, hoehe: f.pos.y - L }; };
    start(-9, -8.5, NORD); s.simuliere(9, { y: 1, tempoMax: 1.9 });
    aus.kante = { podest: kante(-7.75, -14.4, NORD), block: kante(17.38, -8, 0), balken: kante(8.24, -8, 0) };

    // Drehen im Stand
    const dreh = (ego, ablauf) => { start(-24, -2, OST, ego); const mm = messe(0); const p0 = f.pos.clone(); ablauf((t) => mm.mess(t)); return { ...mm.w, versatz: f.pos.distanceTo(p0), gier: f.gier - OST, fussGier: Math.max(...s.beine.fuesse.map((q) => Math.abs(Math.atan2(Math.sin(q.gier - f.gier), Math.cos(q.gier - f.gier))))) }; };
    aus.drehen = {
      ego: dreh(true, (cb) => s.simuliere(2.5, {}, (f, b, t) => { if (t < 0.5) s.kam.zustand.gier = OST + Math.PI * Math.min(1, (t + 1 / 60) / 0.5); cb(t); })),
      stossZurueck: dreh(false, (cb) => { s.simuliere(0.25, { y: -1, tempoMax: 1.9 }, (f, b, t) => cb(t)); s.simuliere(1.5, {}, (f, b, t) => cb(t)); }),
      stossSeite: dreh(false, (cb) => { s.simuliere(0.15, { x: 1, tempoMax: 1.9 }, (f, b, t) => cb(t)); s.simuliere(1.5, {}, (f, b, t) => cb(t)); }),
    };
    // Kehrtwende und Losgehen: die Figur dreht erst und geht dann in die neue Richtung
    { start(-24, -2, OST); let rueckwaerts = 0, tLos = null; const mm = messe(0);
      s.simuliere(2.5, { y: -1, tempoMax: 1.9 }, (f, b, t) => { mm.mess(t); if (f.tempo > 0.3) { rueckwaerts = Math.max(rueckwaerts, -(f.rx * Math.sin(f.gier) + f.rz * Math.cos(f.gier))); if (tLos === null) tLos = t; } });
      aus.kehrt = { ...mm.w, rueckwaerts, tLos, x: f.pos.x, gier: Math.abs(Math.atan2(Math.sin(f.gier - WEST), Math.cos(f.gier - WEST))) }; }

    // Hindernisreihe ohne Sprung
    start(1, -8, OST); let fussMax = 0, langsam = 9;
    s.simuliere(12, { y: 1, tempoMax: 1.9 }, (f, b) => { for (const fu of b.fuesse) fussMax = Math.max(fussMax, fu.pos.y - L - K); if (f.aufStufen) langsam = Math.min(langsam, f.tempo); });
    aus.ohneSprung = { x: f.pos.x, fussMax, langsam };
    // mit Sprung
    start(1, -8, OST); let geklettert = false; maxY = 0;
    s.simuliere(16, { y: 1, springenBei: (f, t) => f.amBoden && f.tempo < 0.5 && t > 0.5 }, (f) => { geklettert = geklettert || f.klettert; maxY = Math.max(maxY, f.amBoden ? f.pos.y - L : 0); });
    aus.mitSprung = { x: f.pos.x, geklettert, maxY };
    // Treppe
    start(-9, -8.5, NORD); const hoehen = new Set(); let fussImBoden = 0;
    s.simuliere(10, { y: 1, tempoMax: 1.9 }, (f, b) => { for (const fu of b.fuesse) { if (!fu.schwingt && f.amBoden) hoehen.add(Math.round((fu.pos.y - L - K) * 100)); const bod = s.physik.bodenhoehe(fu.pos.x, fu.pos.z, f.pos.y + 0.47, 0.02); fussImBoden = Math.max(fussImBoden, bod + K - fu.pos.y); } });
    aus.treppe = { z: f.pos.z, y: f.pos.y - L, hoehen: [...hoehen].sort((a, b) => a - b), fussImBoden };
    s.simuliere(8, { y: 1, tempoMax: 1.9 }); aus.treppeHinab = { z: f.pos.z, y: f.pos.y - s.gelaende.hoehe(f.pos.x, f.pos.z), amBoden: f.amBoden };
    // Steilhang
    start(58, -50, NORD); let gesperrt = null;
    s.simuliere(12, { y: 1, laufen: true }, (f) => { gesperrt = gesperrt || f.gesperrt; });
    aus.steil = { y: f.pos.y, gesperrt, gipfel: s.gelaende.hoehe(58, -74) };
    start(-120, -150, WEST); s.simuliere(3, { y: 1, tempoMax: 1.9 }); aus.bergauf = f.tempo;

    // Furt (Flachwasser): bremst, Laufen kostet dort Ausdauer
    start(104, 17, OST); let tief = 0, tempoMin = 9;
    s.simuliere(22, { y: 1, tempoMax: 1.9 }, (f, b, t) => { tief = Math.max(tief, f.wattiefe); if (t > 1 && f.wattiefe > 0.2) tempoMin = Math.min(tempoMin, f.tempo); });
    aus.furt = { x: f.pos.x, tief, tempoMin, ausdauer: f.ausdauer };
    start(110, 18, OST); f.ausdauer = 50; let verbrauch = 0, vorher = 50, geschwommen = false;
    s.simuliere(6, { y: 1, laufen: true }, (f) => { if (f.wattiefe > 0.1 && f.ausdauer < vorher) verbrauch += vorher - f.ausdauer; vorher = f.ausdauer; geschwommen = geschwommen || f.schwimmt; }); aus.furtLaufen = { verbrauch, geschwommen, x: f.pos.x };

    // Schwimmen: ab der Schwimmtiefe von selbst; Ausdauer je nach Ausrüstung
    const schwimme = (klasse, x, zz, sek) => { start(x, zz, OST); f.lastKg = ({ ohne: 0, leicht: 14, schwer: 32 })[klasse]; const p0 = f.pos.clone();
      const w = { zeit: 0, strecke: 0, tempo: 0, tiefBeimStart: null, gerettet: false, gesunken: false, minAusdauer: 100, neigung: 0, kopfUeberWasser: -9, meldung: false, sicher: null, nachRettung: null,
        armMin: 9, armMax: -9, wechsel: 0, bilder: 0, beinMin: 9, beinMax: -9, rollMin: 9, rollMax: -9, zuege: 0, hoehenSprung: 0, fussSprung: 0, kopfMin: 9 };
      let s0 = null, ph0 = null, yAlt = f.sichtY; const fAlt = s.figur.beine.map((q) => q.fuss.position.clone()), pAlt = f.pos.clone();   // gezeichnete Füße
      s.simuliere(sek, { y: 1, tempoMax: 1.9 }, (f) => {
        // Übergänge: weder die Figur noch die Füße springen
        w.hoehenSprung = Math.max(w.hoehenSprung, Math.abs(f.sichtY - yAlt)); yAlt = f.sichtY;
        if (w.bilderGesamt === undefined) { w.bilderGesamt = 0; s.figur.beine.forEach((b, i) => fAlt[i].copy(b.fuss.position)); pAlt.copy(f.pos); }   // erstes Bild: nur merken
        w.bilderGesamt++;
        s.figur.beine.forEach((b, i) => { const q = b.fuss.position; w.fussSprung = Math.max(w.fussSprung, Math.hypot(q.x - fAlt[i].x - (f.pos.x - pAlt.x), q.y - fAlt[i].y, q.z - fAlt[i].z - (f.pos.z - pAlt.z))); fAlt[i].copy(q); }); pAlt.copy(f.pos);
        if (f.schwimmt && f.schwimmAnteil > 0.95) { const L = s.figur.arme[0].schulter.rotation.x, R = s.figur.arme[1].schulter.rotation.x;
          if (ph0 === null) ph0 = s.beine.schwimmPhase; w.zuege = s.beine.schwimmPhase - ph0;
          w.armMin = Math.min(w.armMin, L); w.armMax = Math.max(w.armMax, L); w.bilder++; if ((L > 0) !== (R > 0)) w.wechsel++;
          const d = s.beine.fuesse[0].pos.y - s.beine.fuesse[1].pos.y; w.beinMin = Math.min(w.beinMin, d); w.beinMax = Math.max(w.beinMax, d);
          const ro = s.figur.rumpf.rotation.y; w.rollMin = Math.min(w.rollMin, ro); w.rollMax = Math.max(w.rollMax, ro); }
        if (f.schwimmt) { w.zeit += 1 / 60; if (!s0) { s0 = f.pos.clone(); w.tiefBeimStart = s.gelaende.wassertiefe(f.pos.x, f.pos.z); } w.strecke = Math.max(w.strecke, f.pos.distanceTo(s0)); w.tempo = Math.max(w.tempo, f.tempo); w.neigung = Math.max(w.neigung, s.figur.rumpf.rotation.x);
          if (w.zeit > 1.5) { s.figur.wurzel.updateMatrixWorld(true); const kp = f.pos.clone(); s.figur.kopf.getWorldPosition(kp); w.kopfUeberWasser = Math.max(w.kopfUeberWasser, kp.y - f.wasserY); w.kopfMin = Math.min(w.kopfMin, kp.y - f.wasserY); } }
        w.gesunken = w.gesunken || f.sinkt; w.minAusdauer = Math.min(w.minAusdauer, f.ausdauer);
        if (f.gerettet && !w.gerettet) { w.gerettet = true; w.nachRettung = { tiefe: s.gelaende.wassertiefe(f.pos.x, f.pos.z), ausdauer: f.ausdauer, weg: f.pos.distanceTo(p0) }; }
      });
      w.x = f.pos.x; f.lastKg = ({ ohne: 0, leicht: 14, schwer: 32 })['ohne']; return w; };
    aus.schwimmen = { bachOhne: schwimme('ohne', 95, 60, 40), bachLeicht: schwimme('leicht', 95, 60, 40), bachSchwer: schwimme('schwer', 95, 60, 24), teichOhne: schwimme('ohne', -165, 98, 110), teichLeicht: schwimme('leicht', -165, 98, 70) };
    aus.schwimmTiefe = C.wasser.schwimmTiefe;
    // Sprung ins tiefe Wasser führt ins Schwimmen
    start(-125, 98, OST); s.simuliere(0.5, {}); aus.imTeich = { schwimmt: f.schwimmt, amBoden: f.amBoden };

    // Baum und Rand
    const baum = s.physik.koerper.find((k) => k.typ === 'zylinder' && Math.abs(k.x) < 200 && Math.abs(k.z) < 200 && s.gelaende.wassertiefe(k.x - 3, k.z) === 0);
    start(baum.x - 3, baum.z, OST); s.simuliere(4, { y: 1, tempoMax: 1.9 });
    aus.baum = Math.hypot(f.pos.x - baum.x, f.pos.z - baum.z) - baum.r;
    start(296, 150, OST); gesperrt = null; s.simuliere(4, { y: 1, tempoMax: 1.9 }, (f) => { gesperrt = gesperrt || f.gesperrt; }); aus.rand = { x: f.pos.x, gesperrt };
    // Füße stehen im Stand auf dem Boden (kein Schweben), auch am Hang
    start(-150, -120, OST); s.simuliere(3, { y: 1, tempoMax: 1.9 }); s.simuliere(1.5, {});
    aus.standfuss = Math.max(...s.beine.fuesse.map((fu) => Math.abs(fu.pos.y - K - s.gelaende.hoehe(fu.pos.x, fu.pos.z))));

    // Tageslauf: 240 s Echtzeit = 1 Spielstunde, ein Spieltag = 96 Minuten
    const h0 = s.tageslauf.zustand.stunden; start(-10, 14, OST); s.simuliere(240, {}); aus.stundeIn240s = s.tageslauf.zustand.stunden - h0;
    aus.minutenProTag = C.zeit.echtSekundenProSpielstunde * 24 / 60;
    s.tageslauf.setzeStunden(12); aus.mittag = s.tageslauf.sonne.toArray();
    s.tageslauf.setzeStunden(0); aus.mitternacht = s.tageslauf.sonne.toArray();
    s.tageslauf.setzeStunden(6); aus.morgen = s.tageslauf.sonne.toArray();
    // Licht im Tageslauf: Dämmerung als sanfter Übergang, dunkle Nacht
    const licht = (h) => { s.tageslauf.setzeStunden(h); s.himmel.aktualisiere(s.kam.kamera, f.pos); return s.himmel.umgebung.intensity + s.himmel.sonnenlicht.intensity; };
    // (für diese Messung ein Tag Ende Mai ohne geraffte Jahreszeiten; die Jahreszeiten prüft tests/stufe2.mjs)
    const jahrAlt = { ...C.jahr }; C.jahr.jahreszeitStunden = 2190; C.jahr.startAnteil = 150 / 365;
    aus.licht = [12, 19, 20, 20.5, 21, 21.5, 22, 23, 24].map((h) => [h, licht(h)]);
    s.himmel.setzeNachthelligkeit(2); aus.lichtHeller = licht(24); s.himmel.setzeNachthelligkeit(1);
    Object.assign(C.jahr, jahrAlt);
    // Sternenhimmel dreht sich mit der Spielzeit
    const sterne = s.szene.children.find((k) => k.isPoints);
    s.tageslauf.setzeStunden(24); s.himmel.aktualisiere(s.kam.kamera, f.pos); const q0 = sterne.quaternion.clone();
    s.tageslauf.setzeStunden(25); s.himmel.aktualisiere(s.kam.kamera, f.pos); aus.sternGradProStunde = q0.angleTo(sterne.quaternion) * 180 / Math.PI;
    s.tageslauf.setzeStunden(9);
    aus.untergrund = { hof: s.gelaende.untergrund(0, 0), weg: s.gelaende.untergrund(80, 14), wasser: s.gelaende.untergrund(-125, 98), sand: s.gelaende.untergrund(sb.x, sb.z) };
    aus.welt = { baeume: s.wald.anzahl, koerper: s.physik.koerper.length, cannon: s.physik.cannon.bodies.length };
    start(-8, 6, 1.9);
    s.spiel.pausiert = false;
    return aus;
  });
  const G = m.gang, H = m.koerpergroesse;
  pruefe('Trägheit beim Anlaufen und Anhalten', m.tempoNach01 > 0.5 && m.tempoNach01 < m.gehen && m.tempoNachStopp < 0.05, `0,1 s: ${f2(m.tempoNach01)} m/s`);
  pruefe('Tempo: Schleichen < Laufen < Sprint (Sprint 10 bis 15 % schneller als zuvor)', m.schleichen > 0.7 && m.schleichen < 1 && m.laufen > 4.4 && m.laufen < 5 && m.sprint > 6.8 * 1.1 - 0.05 && m.sprint < 6.8 * 1.15 + 0.05, `${f2(m.schleichen)} / ${f2(m.laufen)} / ${f2(m.sprint)} m/s`);
  pruefe('Keine Abstufung nach Stickauslenkung: leichte Auslenkung ergibt volles Lauf- und Sprinttempo', Math.abs(m.laufenLeicht - m.laufen) < 0.05 && Math.abs(m.sprintLeicht - m.sprint) < 0.05, `${f2(m.laufenLeicht)} / ${f2(m.sprintLeicht)} m/s`);
  pruefe('Gehen und Laufen kosten auf festem Boden keine Ausdauer', m.ausdauerLaufen >= 60 && m.ausdauerGehen >= 60, `nach 20 s Laufen ${f2(m.ausdauerLaufen)}`);
  pruefe('Sprint leert die Ausdauer in etwa einer halben Minute', m.sprintLeer.nach > 12 && m.sprintLeer.nach < 32, `${f2(m.sprintLeer.nach)} s`);
  pruefe('Leere Ausdauer: Rückfall auf normales Laufen', m.sprintLeer.gangDanach === 'laufen' && m.sprintLeer.tempoDanach > 3.5 && m.sprintLeer.tempoDanach < 5.0, `${m.sprintLeer.gangDanach}, ${f2(m.sprintLeer.tempoDanach)} m/s`);
  pruefe('Ausrüstungsgewicht wirkt nicht auf den Sprint', Math.abs(m.sprintLeerSchwer - m.sprintLeer.nach) < 0.05, `${f2(m.sprintLeerSchwer)} s mit schwerer Ausrüstung`);
  pruefe('Erholung zügig (Stehen < Schleichen < Laufen)', m.erholung.stehen < 10 && m.erholung.gehen < 15 && m.erholung.laufen < 32 && m.erholung.stehen < m.erholung.gehen && m.erholung.gehen < m.erholung.laufen, `${f2(m.erholung.stehen)} / ${f2(m.erholung.gehen)} / ${f2(m.erholung.laufen)} s`);
  pruefe('Sprunghöhe (10 bis 15 % höher als zuvor)', m.sprungHoehe > 0.62 && m.sprungHoehe < 0.69, `${f2(m.sprungHoehe)} m`);
  pruefe('Sprung: kurze, tiefe Hocke vor dem Absprung', m.hocke.tief > 0.18 && m.hocke.neig > 0.15 && m.hocke.ab > 0.08 && m.hocke.ab < 0.2, `Becken ${f2(m.hocke.tief)} m tiefer, Absprung nach ${f2(m.hocke.ab)} s`);
  pruefe('Ausrüstungsgewicht wirkt nicht auf Tempo und Sprunghöhe (vorerst nur beim Schwimmen)', Math.abs(m.gehenSchwer - m.gehen) < 0.01 && Math.abs(m.sprungSchwer - m.sprungHoehe) < 0.01, `${f2(m.gehenSchwer)} m/s, ${f2(m.sprungSchwer)} m`);
  pruefe('Sand: Schleichen langsamer, aber ohne Ausdauerverbrauch', m.sandGehen.art === 'sand' && m.sandGehen.tempo < m.schleichen - 0.1 && m.sandGehen.ausdauer >= 100, `${f2(m.sandGehen.tempo)} m/s`);
  pruefe('Sand: Laufen kostet mäßig Ausdauer', m.sandLaufen.tempo < m.laufen - 0.6 && m.sandLaufen.ausdauer < 49.5 && m.sandLaufen.ausdauer > 44, `${f2(m.sandLaufen.tempo)} m/s, Ausdauer ${f2(m.sandLaufen.ausdauer)}`);
  pruefe('Sand: bei leerer Ausdauer stärker verlangsamt', m.sandErschoepft.gang === 'laufen' && m.sandErschoepft.tempo < m.sandLaufen.tempo - 0.25, `${f2(m.sandErschoepft.tempo)} m/s`);
  pruefe('Untergrundarten mit Widerstandswerten (Schnee und Matsch vorbereitet)', ['sand', 'matsch', 'schnee', 'flachwasser'].every((a) => m.untergrundArten[a] && m.untergrundArten[a].widerstand > 0 && m.untergrundArten[a].ausdauerLaufen > 0));
  pruefe('Schleichen: Becken deutlich tiefer, Rumpf geneigt', m.haltung.gehen.huefte - m.haltung.schleichen.huefte > 0.18 && m.haltung.schleichen.neigung > 0.3, `Becken ${f2(m.haltung.gehen.huefte - m.haltung.schleichen.huefte)} m tiefer`);
  pruefe('Schleichen: Kamera liegt tiefer (Schulter und Ego)', m.haltung.gehen.kamera - m.haltung.schleichen.kamera > 0.2 && m.haltung.gehenEgo.kamera - m.haltung.schleichenEgo.kamera > 0.2, `${f2(m.haltung.gehen.kamera - m.haltung.schleichen.kamera)} / ${f2(m.haltung.gehenEgo.kamera - m.haltung.schleichenEgo.kamera)} m`);

  const HG = m.hang;
  pruefe('Gelände bietet deutliche Steigung (Reithang)', HG.gehenAuf.steil > 0.35, `bis ${(HG.gehenAuf.steil * 100).toFixed(0)} %`);
  pruefe('Bergauf langsamer; Gehen und Laufen kosten bergauf keine Ausdauer', HG.gehenAuf.vBergauf < m.gehen * 0.85 && HG.laufenAuf.vBergauf < m.laufen * 0.85 && HG.gehenAuf.ausdauer >= 60 && HG.laufenAuf.ausdauer >= 60, `Gehen ${f2(HG.gehenAuf.vBergauf)} m/s, Laufen ${f2(HG.laufenAuf.vBergauf)} m/s`);
  pruefe('Sprint kostet bergauf mehr Ausdauer als auf ebenem Boden', HG.sprintAuf.n > 10 && HG.sprintAuf.jeSek > HG.sprintEbenJeSek * 1.3, `${f2(HG.sprintAuf.jeSek)} gegen ${f2(HG.sprintEbenJeSek)} je s`);
  pruefe('Bergab etwas schneller, ohne Ausdauerkosten', HG.gehenAb.vSanft > m.gehen * 1.02 && HG.gehenAb.vSanft < m.gehen * 1.12 && HG.laufenAb.vSanft > m.laufen * 1.02 && HG.laufenAb.ausdauer >= 100, `Gehen ${f2(HG.gehenAb.vSanft)} m/s, Laufen ${f2(HG.laufenAb.vSanft)} m/s`);
  pruefe('Sehr steiles Gefälle bremst wieder', HG.laufenAb.vSteil < m.laufen * 0.97 && HG.gehenAb.vSteil < m.gehen * 0.97, `Gehen ${f2(HG.gehenAb.vSteil)} m/s, Laufen ${f2(HG.laufenAb.vSteil)} m/s`);
  pruefe('Hangwerte stehen in der Konfiguration', ['abNeigung', 'bremseBergauf', 'schubBergab', 'schubMax', 'steilAb', 'steilBremse', 'kostenBergauf'].every((k) => typeof HG.werte[k] === 'number'));

  console.log('\n— Animation —');
  const ZY = m.zyklus;
  pruefe('Beinschwung annähernd symmetrisch (vorn so weit wie hinten) in allen Gangarten', Object.values(ZY).every((c) => Math.abs(c.vorn + c.hinten) < 0.35 * Math.max(c.vorn, -c.hinten) && c.vorn > 0.25 && c.hinten < -0.25), Object.entries(ZY).map(([n, c]) => `${n} +${f2(c.vorn)}/${f2(c.hinten)}`).join(', '));
  pruefe('Abdruck hinter dem Körper: Fuß hebt hinter dem Becken ab, das Bein ist gestreckt, das Knie kommt hinter die Hüfte', Object.values(ZY).every((c) => c.abheben < -0.26 && c.streckung > 0.95 && c.knieHinten < -0.08), Object.entries(ZY).map(([n, c]) => `${n}: ab ${f2(c.abheben)}, Knie ${f2(c.knieHinten)}`).join('; '));
  pruefe('Ausschlag wächst mit der Gangart', ZY.gehen.vorn - ZY.gehen.hinten <= ZY.sprint.vorn - ZY.sprint.hinten + 0.02);
  const DR = m.drehung;
  pruefe('Drehen um 180°: Füße drehen mit dem Becken, nicht verzögert', DR.ego180.fussNach < 0.02 && DR.schulter180.fussNach < 0.4, `Rückstand der Füße ${f2(DR.ego180.fussNach)} / ${f2(DR.schulter180.fussNach)} rad`);
  pruefe('Oberkörper folgt nur leicht gedämpft', DR.ego180.rumpfNach > 0.03 && DR.ego180.rumpfNach <= 0.23 && DR.schulter180.rumpfNach <= 0.23, `höchstens ${f2(Math.max(DR.ego180.rumpfNach, DR.schulter180.rumpfNach))} rad`);
  pruefe('Große Drehung mit wenigen Ausgleichsschritten', DR.ego180.schritte >= 1 && DR.ego180.schritte <= 4 && DR.schulter180.schritte >= 1 && DR.schulter180.schritte <= 4, `${DR.ego180.schritte} / ${DR.schulter180.schritte} Schritte`);
  pruefe('Kein Ruckeln an Übergängen (Gehen, Stehen, Drehen, Laufen, Kehrt, Schleichen)', DR.folge.ruck < 0.17 && DR.folge.beckenRuck < 0.035 && DR.ego180.ruck < 0.1, `größter Fußversatz je Bild ${f2(DR.folge.ruck)} m, Becken ${f2(DR.folge.beckenRuck)} m`);
  // (Etappe M3: Die Sprintschritte sind auf Wunsch größer, daher bis 1,3 statt 1,2 Körpergrößen)
  pruefe('Schrittlänge steigt mit der Gangart und passt zur Körpergröße', G.schleichen.schrittlaenge < G.gehen.schrittlaenge && G.gehen.schrittlaenge < G.laufen.schrittlaenge && G.laufen.schrittlaenge < G.sprint.schrittlaenge && G.gehen.schrittlaenge < 0.42 * H && G.sprint.schrittlaenge < 1.3 * H, `${f2(G.schleichen.schrittlaenge)} / ${f2(G.gehen.schrittlaenge)} / ${f2(G.laufen.schrittlaenge)} / ${f2(G.sprint.schrittlaenge)} m`);
  const eben = [G.schleichen, G.gehen, G.laufen, G.sprint];
  pruefe('Keine Ausfallschritte: Standfüße bleiben nah am Körper', eben.every((g) => g.spreiz < 0.62), eben.map((g) => f2(g.spreiz)).join(' / ') + ' m');
  pruefe('Becken sackt beim Gehen, Laufen und Sprint nicht ab', G.gehen.sack < 0.14 && G.laufen.sack < 0.19 && G.sprint.sack < 0.19, `${f2(G.gehen.sack)} / ${f2(G.laufen.sack)} / ${f2(G.sprint.sack)} m`);
  const alle = Object.values(G);
  pruefe('Füße und Knie tauchen nicht in Boden, Balken oder Stufen ein', alle.every((g) => g.sohle > -0.02 && g.spitze > -0.035 && g.knie > 0.03), Object.entries(G).map(([n, g]) => `${n} ${f2(g.sohle)}/${f2(g.spitze)}/${f2(g.knie)}`).join(' '));
  pruefe('Standfüße bleiben am Boden (kein Schweben)', alle.every((g) => g.schweb < 0.15), `höchstens ${f2(Math.max(...alle.map((g) => g.schweb)))} m`);
  pruefe('Rocksaum bleibt über dem Boden (auch am Hang und an Hindernissen)', alle.every((g) => g.rock > 0.1), `mindestens ${f2(Math.min(...alle.map((g) => g.rock)))} m`);
  const kanten = Object.values(m.kante);
  pruefe('An Kanten von Podest, Block und Balken sinkt die Figur nicht ein', kanten.every((k) => k.sack < 0.05 && k.schweb < 0.03 && k.rock > 0.5) && m.kante.block.hoehe > 0.85, kanten.map((k) => f2(k.sack)).join(' / ') + ' m');
  const D = m.drehen;
  pruefe('Drehen im Stand (Ego): kleine Schritte, kein Kippen, kein Absacken', D.ego.schritt > 0.02 && D.ego.schritt < 0.3 && D.ego.neigung < 0.02 && D.ego.sack < 0.03 && D.ego.fussGier < 0.12 && D.ego.versatz < 0.01, `größter Schritt ${f2(D.ego.schritt)} m`);
  pruefe('Kurzer Richtungsstoß (Schulter): Drehung ohne Ausfallschritt', [D.stossZurueck, D.stossSeite].every((d) => d.neigung < 0.04 && d.sack < 0.05 && d.spreiz < 0.3 && d.versatz < 0.2) && Math.abs(D.stossZurueck.gier) > 1.5, `Drehung ${f2(D.stossZurueck.gier)} rad, Versatz ${f2(D.stossZurueck.versatz)} m`);
  pruefe('Kehrtwende: erst drehen, dann in Zielrichtung losgehen', m.kehrt.rueckwaerts < 0.75 && m.kehrt.tLos < 0.45 && m.kehrt.x < -26 && m.kehrt.gier < 0.05 && m.kehrt.sack < 0.14 && m.kehrt.spreiz < 0.5, `los nach ${f2(m.kehrt.tLos)} s`);

  console.log('\n— Hindernisse, Gelände, Wasser —');
  pruefe('Balken bis 0,45 m werden ohne Sprung überstiegen, 0,75 m blockiert', m.ohneSprung.x > 9 && m.ohneSprung.x < 11.6, `x = ${f2(m.ohneSprung.x)}`);
  pruefe('Füße werden über Hindernisse gehoben', m.ohneSprung.fussMax > 0.45, `höchster Fußpunkt ${f2(m.ohneSprung.fussMax)} m`);
  pruefe('Übersteigen verlangsamt (Schritt für Schritt)', m.ohneSprung.langsam < 1.7, `${f2(m.ohneSprung.langsam)} m/s`);
  pruefe('Mit Sprung über 0,75 m und auf 0,9 m, 1,8 m blockiert', m.mitSprung.x > 19 && m.mitSprung.x < 20.6 && m.mitSprung.geklettert && m.mitSprung.maxY > 0.85, `x = ${f2(m.mitSprung.x)}`);
  pruefe('Treppe: jede Stufe wird betreten', [0, 18, 36, 54, 72, 90, 108, 126, 144].every((h) => m.treppe.hoehen.includes(h)), m.treppe.hoehen.join(' '));
  pruefe('Treppe: Füße sinken nicht in die Stufen', m.treppe.fussImBoden < 0.03, `${f2(m.treppe.fussImBoden)} m`);
  pruefe('Treppe hinab bis auf den Boden', m.treppeHinab.amBoden && Math.abs(m.treppeHinab.y) < 0.02 && m.treppeHinab.z < -18);
  pruefe('Zu steiler Hang ist nicht begehbar', m.steil.gesperrt === 'steil' && m.steil.y < m.steil.gipfel - 4, `Höhe ${f2(m.steil.y)} von ${f2(m.steil.gipfel)} m`);
  pruefe('Bergauf langsamer', m.bergauf < m.gehen - 0.15, `${f2(m.bergauf)} m/s`);
  pruefe('Furt ist begehbar und bremst, Gehen kostet dort nichts', m.furt.x > 135 && m.furt.tief > 0.2 && m.furt.tempoMin < m.gehen - 0.2 && m.furt.ausdauer >= 100, `Tiefe ${f2(m.furt.tief)} m, ${f2(m.furt.tempoMin)} m/s`);
  pruefe('Flachwasser: Laufen kostet Ausdauer, kein Schwimmen in der Furt', m.furtLaufen.verbrauch > 0.5 && m.furtLaufen.verbrauch < 15 && !m.furtLaufen.geschwommen, `Verbrauch ${f2(m.furtLaufen.verbrauch)}`);
  const W = m.schwimmen;
  pruefe('Tiefes Wasser: Übergang ins Schwimmen von selbst ab der Schwimmtiefe', W.bachOhne.zeit > 3 && Math.abs(W.bachOhne.tiefBeimStart - m.schwimmTiefe) < 0.12 && m.imTeich.schwimmt, `ab ${f2(W.bachOhne.tiefBeimStart)} m`);
  pruefe('Schwimmhaltung: Körper waagerecht, Kopf überwiegend über Wasser', W.teichOhne.neigung > 1.1 && W.teichOhne.kopfMin > -0.02 && W.teichOhne.kopfUeberWasser < 0.35, `Kopfmitte ${f2(W.teichOhne.kopfMin)} bis ${f2(W.teichOhne.kopfUeberWasser)} m über dem Wasser`);
  const TO = W.teichOhne;
  pruefe('Kraul: Arme im Wechsel, Zug unter Wasser und Rückführung über Wasser', TO.armMax - TO.armMin > 5.5 && TO.wechsel / TO.bilder > 0.6, `Armkreis ${f2(TO.armMax - TO.armMin)} rad, ${(TO.wechsel / TO.bilder * 100).toFixed(0)} % gegenläufig`);
  pruefe('Beinschlag kräftig im Wechsel auf und ab, leichte Rollbewegung', TO.beinMax > 0.25 && TO.beinMin < -0.25 && TO.rollMax - TO.rollMin > 0.3 && TO.rollMax - TO.rollMin < 0.8, `Füße ±${f2(TO.beinMax)} m, Rollen ${f2(TO.rollMax - TO.rollMin)} rad`);
  pruefe('Armtakt passt zur Schwimmgeschwindigkeit', TO.zuege / TO.zeit > 0.6 && W.bachSchwer.zuege / Math.max(0.1, W.bachSchwer.zeit) < TO.zuege / TO.zeit * 0.85, `${f2(TO.zuege / TO.zeit)} Zyklen je s, mit schwerer Ausrüstung ${f2(W.bachSchwer.zuege / Math.max(0.1, W.bachSchwer.zeit))}`);
  pruefe('Übergang ins Schwimmen und zurück ohne Springen der Figur', W.bachOhne.hoehenSprung < 0.03 && W.bachOhne.fussSprung < 0.26 && TO.hoehenSprung < 0.03 && TO.fussSprung < 0.26, `Höhe ${f2(Math.max(W.bachOhne.hoehenSprung, TO.hoehenSprung))} m, Füße ${f2(Math.max(W.bachOhne.fussSprung, TO.fussSprung))} m je Bild`);
  pruefe('Ohne Ausrüstung: Bach durchschwommen', W.bachOhne.x > 125 && !W.bachOhne.gerettet && W.bachOhne.minAusdauer > 70, `${f2(W.bachOhne.strecke)} m in ${f2(W.bachOhne.zeit)} s, Ausdauer mindestens ${f2(W.bachOhne.minAusdauer)}`);
  pruefe('Ohne Ausrüstung: Teich durchschwommen', W.teichOhne.x > -100 && !W.teichOhne.gerettet && W.teichOhne.strecke > 40, `${f2(W.teichOhne.strecke)} m in ${f2(W.teichOhne.zeit)} s, Ausdauer mindestens ${f2(W.teichOhne.minAusdauer)}`);
  pruefe('Leichte Ausrüstung: Bach ja, Teich nein', !W.bachLeicht.gerettet && W.bachLeicht.x > 125 && W.bachLeicht.minAusdauer < W.bachOhne.minAusdauer && W.teichLeicht.gerettet, `Teich: untergegangen nach ${f2(W.teichLeicht.strecke)} m`);
  pruefe('Schwere Ausrüstung: nach kurzer Strecke untergegangen', W.bachSchwer.gesunken && W.bachSchwer.gerettet && W.bachSchwer.strecke < 4.5 && W.bachSchwer.tempo < W.bachOhne.tempo, `nach ${f2(W.bachSchwer.strecke)} m`);
  pruefe('Nach dem Untergehen zurück am sicheren Ufer', W.bachSchwer.nachRettung && W.bachSchwer.nachRettung.tiefe <= 0.05 && W.bachSchwer.nachRettung.ausdauer > 20 && W.teichLeicht.nachRettung.tiefe <= 0.05, `Wassertiefe dort ${f2(W.bachSchwer.nachRettung ? W.bachSchwer.nachRettung.tiefe : -1)} m`);
  pruefe('Bäume sind Hindernisse', Math.abs(m.baum - 0.28) < 0.02);
  pruefe('Geländerand begrenzt', m.rand.gesperrt === 'rand' && m.rand.x <= 300);
  pruefe('Füße stehen auf dem Boden (auch am Hang)', m.standfuss < 0.02, `${(m.standfuss * 100).toFixed(1)} cm`);

  console.log('\n— Tageslauf und Nacht —');
  pruefe('Tageslauf: 1 Spielstunde je 4 Echtminuten, 1 Spieltag = 96 Minuten', Math.abs(m.stundeIn240s - 1) < 0.01 && m.minutenProTag === 96);
  pruefe('Sonnenstand: mittags im Süden, nachts unter dem Horizont, morgens im Osten', m.mittag[1] > 0.8 && m.mittag[2] > 0 && m.mitternacht[1] < -0.2 && m.morgen[0] > 0.8);
  const lichtBei = (h) => m.licht.find((e) => e[0] === h)[1];
  pruefe('Nacht ist deutlich dunkler (23 Uhr unter 5 % des Tageslichts)', lichtBei(23) < lichtBei(12) * 0.05 && lichtBei(24) < lichtBei(12) * 0.045, `23 Uhr: ${(lichtBei(23) / lichtBei(12) * 100).toFixed(1)} % des Mittagslichts`);
  pruefe('Dämmerung: Helligkeit fällt stetig, ohne Sprung', m.licht.slice(1).every((e, i) => e[1] <= m.licht[i][1] + 1e-6) && lichtBei(20.5) > lichtBei(23) * 2 && lichtBei(21.5) > lichtBei(23) * 1.3, m.licht.map((e) => `${e[0]}h ${e[1].toFixed(2)}`).join(', '));
  pruefe('Regler hellt die Nacht auf', m.lichtHeller > lichtBei(24) * 1.6);
  pruefe('Sternenhimmel dreht sich mit der Spielzeit', Math.abs(m.sternGradProStunde - 15.04) < 0.2, `${f2(m.sternGradProStunde)}° je Spielstunde, also ${f2(m.sternGradProStunde / 4)}° je Echtminute`);
  pruefe('Untergrundarten werden erkannt', m.untergrund.hof === 'hof' && m.untergrund.weg === 'weg' && m.untergrund.wasser === 'wasser' && m.untergrund.sand === 'sand');
  pruefe('Wald vorhanden, Körper auch in cannon-es', m.welt.baeume > 1000 && m.welt.cannon > 15, `${m.welt.baeume} Bäume`);

  // Bildfolge: Beinheben am Balken (Seitenansicht)
  await z(seite, () => { const s = window.__spiel; s.spiel.pausiert = true; s.qualitaet.setzeModus('hoch'); s.kam.zustand.gier = Math.PI; s.kam.zustand.neigung = -0.1; s.setzeFigur(6.6, -8, Math.PI / 2); s.simuliere(1.15, { x: 1, tempoMax: 1.9 }); });
  await warte(900); await seite.screenshot({ path: `${AUFNAHMEN}/06-beinheben.png` });
  await z(seite, () => { const s = window.__spiel; s.kam.zustand.gier = Math.PI / 2; s.setzeFigur(-9, -9.3, Math.PI); s.simuliere(2.2, { x: -1, tempoMax: 1.9 }); });
  await warte(900); await seite.screenshot({ path: `${AUFNAHMEN}/07-treppe.png` });
  await z(seite, () => { const s = window.__spiel; s.kam.zustand.gier = Math.PI; s.kam.zustand.neigung = -0.08; s.setzeFigur(-24, -2, Math.PI / 2); s.simuliere(2.2, { x: 1, sprint: true }); });
  await warte(900); await seite.screenshot({ path: `${AUFNAHMEN}/11-sprint.png` });
  await z(seite, () => { const s = window.__spiel; s.setzeFigur(-24, -2, Math.PI / 2); s.simuliere(2.2, { x: 1, schleichen: true }); });
  await warte(900); await seite.screenshot({ path: `${AUFNAHMEN}/12-schleichen.png` });
  await z(seite, () => { const s = window.__spiel; s.kam.zustand.neigung = -0.2; s.setzeFigur(-150, 98, Math.PI / 2); s.simuliere(7, { x: 1, tempoMax: 1.9 }); });
  await warte(900); await seite.screenshot({ path: `${AUFNAHMEN}/13-schwimmen.png` });
  await z(seite, () => { const s = window.__spiel; s.qualitaet.setzeModus('niedrig'); s.setzeFigur(-8, 6, 1.9); s.kam.zustand.gier = 1.9; s.kam.zustand.neigung = -0.1; s.spiel.pausiert = false; });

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
  pruefe('Nachts ist es dunkel, Sterne sichtbar', await z(seite, () => { const s = window.__spiel; return s.himmel.sonnenlicht.intensity < 0.2 && s.himmel.umgebung.intensity < 0.1 && s.szene.children.some((k) => k.isPoints && k.visible); }));
  // Helligkeit des Bildes ohne und mit Fackel (untere Bildhälfte = Boden vor der Figur)
  const helligkeit = async () => { await warte(900); return z(seite, () => new Promise((fertig) => requestAnimationFrame(() => { const l = document.querySelector('#leinwand'); const c = document.createElement('canvas'); c.width = 64; c.height = 40; const k = c.getContext('2d'); k.drawImage(l, 0, 0, 64, 40); const d = k.getImageData(0, 22, 64, 18).data; let sum = 0; for (let i = 0; i < d.length; i += 4) sum += (d[i] + d[i + 1] + d[i + 2]) / 3; fertig(sum / (d.length / 4)); }))); };
  await z(seite, () => { window.__spiel.kam.zustand.neigung = -0.25; });
  const dunkel = await helligkeit();
  await seite.keyboard.press('KeyF');
  await bis(seite, () => window.__spiel.fackel.licht.intensity > 5);
  const hell = await helligkeit();
  pruefe('Nacht ohne Licht fast schwarz, Fackel erhellt den Umkreis', dunkel < 26 && hell > dunkel * 1.8 && hell > 18, `Bildhelligkeit ${dunkel.toFixed(1)} → ${hell.toFixed(1)} von 255`);
  pruefe('Fackel flackert', await z(seite, async () => { const l = window.__spiel.fackel.licht; const werte = []; for (let i = 0; i < 12; i++) { await new Promise((r) => setTimeout(r, 60)); werte.push(l.intensity); } return Math.max(...werte) - Math.min(...werte) > 0.3; }));
  await seite.screenshot({ path: `${AUFNAHMEN}/14-nacht-fackel.png` });
  await seite.keyboard.press('KeyF');
  await z(seite, () => { window.__spiel.kam.zustand.neigung = 0.5; });
  await seite.keyboard.press('KeyM'); await seite.click('button[data-s="zeit"]'); await seite.click('button[data-a="warten"][data-w="6"]');
  await bis(seite, () => window.__spiel.tageslauf.imZeitraffer);
  await seite.click('#zr-abbrechen');
  pruefe('Zeitraffer lässt sich abbrechen', await bis(seite, () => !window.__spiel.tageslauf.imZeitraffer, null, 3000) && await z(seite, () => window.__spiel.tageslauf.zustand.stunden % 24 < 5), `Uhr ${f2(await z(seite, () => window.__spiel.tageslauf.zustand.stunden % 24))}`);
  await seite.keyboard.press('KeyM'); await seite.click('button[data-s="zeit"]'); await seite.click('button[data-a="rasten"]');
  pruefe('Rasten (eine Stunde) läuft im Zeitraffer ab', await bis(seite, () => window.__spiel.tageslauf.imZeitraffer, null, 3000) && await bis(seite, () => !window.__spiel.tageslauf.imZeitraffer, null, 15000));

  // Automatisches Speichern, Erinnerung, Speicherfehler
  await z(seite, () => { const s = window.__spiel; localStorage.removeItem('mittelalterspiel-experiment.stand.auto'); s.spiel.pausiert = true; s.setzeFigur(25, 30, 0.5); s.simuliere(61, {}); s.spiel.pausiert = false; });
  const auto = await z(seite, () => JSON.parse(localStorage.getItem('mittelalterspiel-experiment.stand.auto') || 'null'));
  pruefe('Automatisches Speichern nach einer Minute', auto && auto.v === 7 && Math.abs(auto.spieler.x - 25) < 0.01 && auto.pferd && auto.spieler.ausdauerMax === 100);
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
  await seite.tap('#s-neu'); await seite.tap('#b-start');
  await z(seite, () => window.__spiel.qualitaet.setzeModus('niedrig'));
  pruefe('Touch erkannt, Bildschirmtasten sichtbar', await z(seite, () => window.__spiel.eingabe.zustand.geraet === 'touch') && await seite.isVisible('#k-springen') && await seite.isVisible('#k-sprint') && await z(seite, () => !document.querySelector('#k-laufen')));
  pruefe('Ton startet erst nach der ersten Berührung', await z(seite, () => !!window.__spiel.ton.kontext));
  pruefe('Kurzhinweis für Touch erscheint', await bis(seite, () => /Stick unten links/.test(document.querySelector('#hinweis').textContent)));
  await z(seite, () => { window.__spiel.einstellungen.hinweise = false; window.__spiel.ui.verbergeHinweis(); });

  // Fest verankerter Stick unten links
  const sr = await z(seite, () => { const r = document.querySelector('#stick').getBoundingClientRect(), c = window.__spiel.CONFIG.touch.stick; return { x: r.left + r.width / 2, y: r.top + r.height / 2, radius: c.radius, fang: c.fangRadius, links: c.mitteLinks, unten: c.mitteUnten, b: innerWidth, h: innerHeight }; });
  pruefe('Stick ist fest unten links verankert (Lage und Größe aus der Konfiguration)', await seite.isVisible('#stick') && Math.abs(sr.x - sr.links) < 1.5 && Math.abs(sr.h - sr.y - sr.unten) < 1.5, `Mitte ${sr.x.toFixed(0)} / ${(sr.h - sr.y).toFixed(0)} px vom Rand`);
  const OBEN = [sr.x, sr.y - sr.radius, 1];
  const t0 = await z(seite, () => window.__spiel.f.pos.toArray());
  await touch('touchStart', [[sr.x, sr.y - 18, 1]]);
  await touch('touchMove', [[sr.x, sr.y - 40, 1]]);
  await touch('touchMove', [OBEN]);
  pruefe('Gehen mit dem Stick', await bis(seite, (p) => Math.hypot(window.__spiel.f.pos.x - p[0], window.__spiel.f.pos.z - p[2]) > 1.2, t0));
  const sr2 = await z(seite, () => { const r = document.querySelector('#stick').getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2, knopf: document.querySelector('#stick-knopf').style.transform }; });
  pruefe('Der Stick bewegt sich nicht mit dem Finger, nur der Knopf', Math.abs(sr2.x - sr.x) < 0.5 && Math.abs(sr2.y - sr.y) < 0.5 && /translate\(0px, -6\d/.test(sr2.knopf), sr2.knopf);
  await seite.screenshot({ path: `${AUFNAHMEN}/09-touch.png` });
  // Zweiter Finger: Kamera wischen, während der Stick gehalten wird
  const STICK = OBEN;
  const tg0 = await z(seite, () => window.__spiel.kam.zustand.gier);
  await touch('touchStart', [STICK, [700, 400, 2]]);
  await touch('touchMove', [STICK, [760, 390, 2]]);
  await touch('touchMove', [STICK, [820, 380, 2]]);
  await warte(200);
  const tg1 = await z(seite, () => window.__spiel.kam.zustand.gier);
  pruefe('Stick und Kamera gleichzeitig mit zwei Fingern', Math.abs(tg1 - tg0) > 0.3 && await z(seite, () => window.__spiel.f.tempo > 0.5), `Drehung ${f2(tg1 - tg0)} rad`);
  await touch('touchEnd', []);
  // Der Stickfinger bleibt beim Stick, auch wenn er die Stickfläche verlässt
  await touch('touchStart', [[sr.x, sr.y - 18, 1]]);
  await touch('touchMove', [OBEN]);
  await touch('touchMove', [[sr.x + 260, sr.y - 300, 1]]);
  const tg2 = await z(seite, () => window.__spiel.kam.zustand.gier);
  await touch('touchMove', [[sr.x + 320, sr.y - 300, 1]]);
  await warte(250);
  pruefe('Stickfinger außerhalb der Stickfläche steuert weiter die Figur, nicht die Kamera', await z(seite, (g) => window.__spiel.f.tempo > 0.5 && Math.abs(window.__spiel.kam.zustand.gier - g) < 1e-6, tg2));
  await touch('touchEnd', []);
  pruefe('Loslassen des Sticks hält die Figur an', await bis(seite, () => window.__spiel.f.tempo < 0.05) && await seite.isVisible('#stick'));
  // Berührungen außerhalb von Stick und Tasten steuern ausschließlich die Kamera
  const nurKamera = [];
  for (const [name, x, y] of [['links oben', 70, 160], ['Bildmitte', sr.b / 2, sr.h / 2], ['knapp neben dem Stick', sr.x + sr.fang + 24, sr.y], ['über dem Stick', sr.x, sr.y - sr.fang - 24]]) {
    const vor = await z(seite, () => ({ p: window.__spiel.f.pos.toArray(), g: window.__spiel.kam.zustand.gier }));
    await touch('touchStart', [[x, y, 5]]);
    await touch('touchMove', [[x + 40, y, 5]]);
    await touch('touchMove', [[x + 80, y, 5]]);
    await warte(350);
    const nach = await z(seite, () => ({ p: window.__spiel.f.pos.toArray(), g: window.__spiel.kam.zustand.gier, tempo: window.__spiel.f.tempo, stick: window.__spiel.eingabe.stickFinger }));
    await touch('touchEnd', []);
    nurKamera.push({ name, dreh: Math.abs(nach.g - vor.g), weg: Math.hypot(nach.p[0] - vor.p[0], nach.p[2] - vor.p[2]), stick: nach.stick });
  }
  pruefe('Berührungen außerhalb des Sticks drehen nur die Kamera und bewegen nie die Figur', nurKamera.every((e) => e.dreh > 0.3 && e.weg < 0.01 && e.stick === null), nurKamera.map((e) => `${e.name}: ${f2(e.dreh)} rad, ${f2(e.weg)} m`).join('; '));
  // Ein Kamerafinger, der in den Stick hineingezogen wird, bleibt Kamerafinger
  await touch('touchStart', [[sr.x + sr.fang + 40, sr.y - 10, 6]]);
  await touch('touchMove', [[sr.x + 20, sr.y - 30, 6]]);
  await touch('touchMove', [[sr.x, sr.y - sr.radius, 6]]);
  await warte(350);
  pruefe('Ein Finger lässt sich nicht von der Kamera in den Stick hineinziehen', await z(seite, () => window.__spiel.f.tempo < 0.05 && window.__spiel.eingabe.stickFinger === null && window.__spiel.eingabe.kameraFinger !== null));
  await touch('touchEnd', []);

  // Bildschirmtasten mit einem zweiten Finger, während der Stick gehalten wird.
  // (Die Testschnittstelle kann Finger nur gemeinsam lösen, daher je Taste ein neuer Griff.)
  const mitStick = async (sel) => {
    const r = await seite.locator(sel).boundingBox();
    await touch('touchStart', [[sr.x, sr.y - 18, 1]]);
    await touch('touchMove', [STICK]);
    await touch('touchStart', [STICK, [r.x + r.width / 2, r.y + r.height / 2, 3]]);
  };
  await z(seite, () => { const s = window.__spiel; s.kam.zustand.gier = 1.44; s.setzeFigur(-148, 232.3, 1.44); });   // gerades Stück des Rundwegs
  await touch('touchStart', [[sr.x, sr.y - 18, 1]]);
  pruefe('Stick leicht ausgelenkt: Laufen als Standard ohne Knopf', await bis(seite, () => window.__spiel.f.laeuft && window.__spiel.f.tempo > 4.5), `${f2(await z(seite, () => window.__spiel.f.tempo))} m/s`);
  await touch('touchEnd', []);
  await mitStick('#k-sprint');
  pruefe('Taste „Sprint“ (Umschalter) bei gehaltenem Stick', await bis(seite, () => window.__spiel.f.sprintet && window.__spiel.f.tempo > 7.2) && await z(seite, () => document.querySelector('#k-sprint').classList.contains('an')));
  await touch('touchEnd', []);
  await bis(seite, () => window.__spiel.f.tempo < 0.05); await warte(1300);
  pruefe('Sprint-Nachlauf: nach kurzem Stillstand noch aktiv', await z(seite, () => window.__spiel.eingabe.sprintSchalter && document.querySelector('#k-sprint').classList.contains('an')));
  await z(seite, () => { window.__spiel.f.ausdauer = 100; });
  await touch('touchStart', [[sr.x, sr.y - 18, 1]]); await touch('touchMove', [STICK]);
  pruefe('Sprint-Nachlauf: erneute Stickbewegung sprintet ohne Antippen weiter', await bis(seite, () => window.__spiel.f.sprintet && window.__spiel.f.tempo > 7.2));
  // Leere Ausdauer: sofort Lauftempo, Sprint-Zustand endet, Taste gesperrt
  await z(seite, () => { window.__spiel.f.ausdauer = 0.5; });
  pruefe('Touch: leere Ausdauer führt sofort auf Lauftempo, Sprint-Taste ist gesperrt', await bis(seite, () => { const s = window.__spiel, k = document.querySelector('#k-sprint'); return s.f.gang === 'laufen' && s.f.tempo > 4.5 && s.f.tempo < 5 && !s.eingabe.sprintSchalter && !k.classList.contains('an') && k.classList.contains('gesperrt'); }, null, 3000), `${f2(await z(seite, () => window.__spiel.f.tempo))} m/s`);
  await touch('touchEnd', []);
  await seite.tap('#k-sprint');
  pruefe('Touch: Antippen der gesperrten Sprint-Taste startet keinen Sprint', await z(seite, () => !window.__spiel.eingabe.sprintSchalter));
  await z(seite, () => { window.__spiel.f.ausdauer = 100; window.__spiel.f.erschoepft = false; });
  await bis(seite, () => !document.querySelector('#k-sprint').classList.contains('gesperrt'));
  // Sprint-Nachlauf mit leerer Ausdauer: Sprint steht noch bereit, die Figur steht, die Ausdauer wird geleert
  await seite.tap('#k-sprint');
  const bereit = await z(seite, () => window.__spiel.eingabe.sprintSchalter);
  await z(seite, () => { const s = window.__spiel; s.f.ausdauer = 0; s.f.erschoepft = true; });
  await touch('touchStart', [[sr.x, sr.y - 18, 1]]); await touch('touchMove', [STICK]);
  const nachlauf = await z(seite, async () => { const s = window.__spiel; let max = 0, sprint = false; const t0 = performance.now(); while (performance.now() - t0 < 1500) { await new Promise((r) => requestAnimationFrame(r)); max = Math.max(max, s.f.tempo); sprint = sprint || s.f.sprintet || s.eingabe.sprintSchalter; } return { max, sprint, gang: s.f.gang }; });
  pruefe('Sprint-Nachlauf bei leerer Ausdauer: kein Sprint, nur Lauftempo', bereit && !nachlauf.sprint && nachlauf.max > 4 && nachlauf.max < 5.1 && nachlauf.gang === 'laufen', `höchstens ${f2(nachlauf.max)} m/s`);
  await touch('touchEnd', []);
  await z(seite, () => { window.__spiel.f.ausdauer = 100; window.__spiel.f.erschoepft = false; });
  const lage = await z(seite, () => { const r = (id) => document.querySelector(id).getBoundingClientRect(); const a = r('#k-sprint'), c = r('#k-springen'), d = r('#k-schleichen'); const frei = (p, q) => p.right <= q.left || q.right <= p.left || p.bottom <= q.top || q.bottom <= p.top; return { frei: frei(a, c) && frei(a, d) && frei(c, d), neben: a.right <= c.left + 1 }; });
  pruefe('Sprint-Taste liegt links neben „Sprung“ und überdeckt keine andere Taste', lage.frei && lage.neben);
  await mitStick('#k-springen');
  pruefe('Taste „Sprung“ bei gehaltenem Stick', await bis(seite, () => !window.__spiel.f.amBoden, null, 4000));
  await touch('touchEnd', []);
  await mitStick('#k-schleichen');
  pruefe('Taste „Schleichen“', await bis(seite, () => window.__spiel.f.schleicht && window.__spiel.f.tempo < 1 && window.__spiel.f.tempo > 0.5));
  await touch('touchEnd', []);
  await seite.tap('#k-schleichen');
  await bis(seite, () => window.__spiel.f.tempo < 0.05);
  await seite.tap('#k-sicht');
  pruefe('Taste „Sicht“ wechselt die Perspektive', await z(seite, () => window.__spiel.kam.zustand.modus === 'ego'));
  await seite.tap('#k-sicht');
  await seite.tap('#k-fackel');
  pruefe('Taste „Fackel“ schaltet das Licht', await bis(seite, () => window.__spiel.fackel.zustand.an && window.__spiel.fackel.licht.intensity > 4));
  await seite.tap('#k-fackel');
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
