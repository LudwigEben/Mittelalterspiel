// Hilfen für Aufnahmen und Tests des Gasthauses im Headless-Browser (Vorbild: tests/hilfe.mjs).
// baue(): „Spiel mit Gasthaus“ bauen (Ausgabe außerhalb des Repositorys); starteServer(): Vorschau-Server;
// oeffne(): Seite öffnen und warten, bis das Spiel samt Gasthaus aufgebaut ist.
import { spawn, execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import os from 'node:os';
import path from 'node:path';

// Playwright ist in der Cloud-Umgebung global vorinstalliert (kein Eintrag in package.json).
const { chromium } = createRequire(import.meta.url)('playwright');

export const WURZEL = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
export const KONFIG = path.join(WURZEL, 'gasthaus', 'vorschau', 'spiel.config.js');
export const AUSGABE = process.env.AUSGABE || path.join(os.tmpdir(), 'gasthaus-spiel');
export const PORT = process.env.TEST_PORT || '4190';
export const ADRESSE = `http://localhost:${PORT}/Mittelalterspiel/experiment/gasthaus/vorschau/spiel.html`;
const VITE = path.join(WURZEL, 'node_modules', 'vite', 'bin', 'vite.js');

export function baue() {
  execFileSync(process.execPath, [VITE, 'build', '--config', KONFIG, '--logLevel', 'warn'], { cwd: WURZEL, env: { ...process.env, AUSGABE }, stdio: 'inherit' });
}

export async function starteServer() {
  const prozess = spawn(process.execPath, [VITE, 'preview', '--config', KONFIG, '--port', PORT, '--strictPort'], { cwd: WURZEL, env: { ...process.env, AUSGABE }, stdio: 'ignore' });
  for (let i = 0; i < 240; i++) {
    try { const a = await fetch(ADRESSE); if (a.ok) return prozess; } catch { /* noch nicht bereit */ }
    await new Promise((r) => setTimeout(r, 250));
  }
  prozess.kill();
  throw new Error('Vorschau-Server startet nicht.');
}

// Öffnet das Spiel, beginnt ein neues Spiel und wartet auf das Gasthaus.
export async function oeffne({ breite = 1280, hoehe = 800, skala = 1, touch = false } = {}) {
  const browser = await chromium.launch();
  const kontext = await browser.newContext({ viewport: { width: breite, height: hoehe }, deviceScaleFactor: skala, hasTouch: touch, isMobile: touch });
  const seite = await kontext.newPage();
  const fehler = [];
  seite.on('console', (m) => { if (m.type() === 'error') fehler.push(`Konsole: ${m.text()}`); });
  seite.on('pageerror', (f) => fehler.push(`Seitenfehler: ${f.message}`));
  await seite.goto(ADRESSE);
  await seite.waitForFunction(() => window.__spiel, null, { timeout: 120000 });
  await seite.click('#s-neu'); await seite.click('#b-start');
  await seite.waitForFunction(() => window.__gasthaus, null, { timeout: 60000 });
  return { browser, kontext, seite, fehler };
}

export const warte = (ms) => new Promise((r) => setTimeout(r, ms));
