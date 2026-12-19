// Gemeinsame Hilfen für die Browsertests: Vorschau-Server starten, Seite öffnen.
import { spawn } from 'node:child_process';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

// Playwright ist in der Cloud-Umgebung global vorinstalliert (kein Eintrag in package.json).
const { chromium } = createRequire(import.meta.url)('playwright');

const WURZEL = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
export const AUFNAHMEN = path.join(WURZEL, 'tests', 'aufnahmen');
// (TEST_PORT erlaubt parallele Testläufe in mehreren Arbeitsverzeichnissen)
export const PORT = process.env.TEST_PORT || '4173';
export const ADRESSE = `http://localhost:${PORT}/Mittelalterspiel/experiment/`;

// (Mega-Auftrag S2: TEST_STATISCH=<Ordner> startet statt der Vite-Vorschau einen einfachen Dateiserver auf diesen Ordner,
// der die gebaute Seite unter /Mittelalterspiel/experiment/ enthält; Vite erlaubt nur eine Vorschau je Projekt, so laufen
// mehrere Testdateien nebeneinander)
export async function starteServer() {
  const prozess = process.env.TEST_STATISCH
    ? spawn('python3', ['-m', 'http.server', PORT, '--directory', process.env.TEST_STATISCH], { stdio: 'ignore' })
    : spawn(process.execPath, [path.join(WURZEL, 'node_modules/vite/bin/vite.js'), 'preview', '--port', PORT, '--strictPort'], { cwd: WURZEL, stdio: 'ignore' });
  // (bis zu einer Minute: Läuft daneben ein anderer Test, startet der Server auf diesem Rechner sehr langsam)
  for (let i = 0; i < 240; i++) {
    try { const a = await fetch(ADRESSE); if (a.ok) return prozess; } catch { /* noch nicht bereit */ }
    await new Promise((r) => setTimeout(r, 250));
  }
  prozess.kill();
  throw new Error('Vorschau-Server startet nicht.');
}

// umwelt: false hält für die Tests der Grundbewegung das Wetter fest (heiter) und schaltet die Wirkung von
// Wetter und Jahreszeit auf Boden und Figur ab; die Stufe 2 prüft sie in einer eigenen Testdatei.
// hunde: false (Grundwert) lässt die Wachhunde der Häuser (Etappe M5) beruhigt beginnen, damit Tests, die Häuser
// betreten, nicht an ihnen hängen bleiben; die Tests der Hunde selbst setzen hunde: true.
// alltag: false (Grundwert) schaltet den Tagesplan der Bewohner (Etappe M8) ab: Sie bleiben bei ihren festen Abläufen
// aus Stufe 4a, die Dorffeuer brennen immer, die Herde geht allein; der Test des Alltags setzt alltag: true.
// ausstattung: 'knappe' (Grundwert) lässt neue Spiele in den Tests wie bis Etappe M10 mit der Ausstattung des Knappen
// beginnen (die Tests prüfen damit Schwimmen, Reiten, Kleidung usw. wie bisher); 'standard' zeigt die Standardausstattung
// der Etappe F4, wie sie im Spiel gilt (tests/x-figur-f.mjs).
// steuerung: 'alt' (Grundwert) beginnt ohne gespeicherte Einstellungen mit dem Standard bis Etappe F: kamerabezogene
// Steuerung, „Kamera folgt der Blickrichtung“ aus (die älteren Tests prüfen diese Steuerung mit Stick-Eingaben);
// 'neu' zeigt die Standards des Mega-Auftrags R1 (beide an; tests/x-rueckmeldung.mjs).
export async function oeffne({ touch = false, breite = 1180, hoehe = 820, umwelt = false, hunde = false, alltag = false, ausstattung = 'knappe', steuerung = 'alt' } = {}) {
  const browser = await chromium.launch();
  const kontext = await browser.newContext({
    viewport: { width: breite, height: hoehe }, hasTouch: touch, isMobile: touch,
    deviceScaleFactor: 1, permissions: ['clipboard-read', 'clipboard-write'],
  });
  const seite = await kontext.newPage();
  if (!hunde) await seite.addInitScript(() => { window.__testHundeRuhig = true; });
  if (!alltag) await seite.addInitScript(() => { window.__testAlltagAus = true; });
  if (ausstattung === 'knappe') await seite.addInitScript(() => { window.__testAusstattung = 'knappe'; });
  if (steuerung === 'alt') {
    await seite.addInitScript(() => {
      const k = 'mittelalterspiel-experiment.einstellungen';
      try { if (!localStorage.getItem(k)) localStorage.setItem(k, JSON.stringify({ kameraFolgt: false, figurSteuerung: false, stand: 2 })); } catch { /* ohne Speicher */ }
    });
  }
  const fehler = [];
  seite.on('console', (m) => { if (m.type() === 'error') fehler.push(`Konsole: ${m.text()}`); });
  seite.on('pageerror', (f) => fehler.push(`Seitenfehler: ${f.message}`));
  await seite.goto(ADRESSE);
  await seite.waitForFunction(() => window.__spiel, null, { timeout: 60000 });
  if (!umwelt) await seite.evaluate(() => { const s = window.__spiel; s.wirkung.setzeAn(false); s.wetter.halteFest('sonne'); });
  return { browser, kontext, seite, fehler };
}

export const warte = (ms) => new Promise((r) => setTimeout(r, ms));
