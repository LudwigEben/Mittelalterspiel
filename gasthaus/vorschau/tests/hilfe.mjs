// Hilfen für die Tests der Vorschau (Nebenzweig gasthaus, Etappe G2): baut die Einzeldatei, öffnet sie im
// Headless-Browser über file:// und sperrt jeden Abruf aus dem Netz (die Vorschau muss ohne Netz laufen).
// Die Simulation läuft in festen Schritten (K.simuliere), unabhängig von der Bildrate des Headless-Browsers.
import { execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { fileURLToPath, pathToFileURL } from 'node:url';
import path from 'node:path';
import fs from 'node:fs';

const { chromium } = createRequire(import.meta.url)('playwright');
export const WURZEL = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..');
export const DATEI = path.join(WURZEL, 'gasthaus', 'vorschau', 'gasthaus-vorschau.html');
const VITE = path.join(WURZEL, 'node_modules', 'vite', 'bin', 'vite.js');

export function baue() {
  execFileSync(process.execPath, [VITE, 'build', '--config', path.join(WURZEL, 'gasthaus', 'vorschau', 'vorschau.config.js'), '--logLevel', 'warn'], { cwd: WURZEL, stdio: 'inherit' });
}

// o: { breite, hoehe, touch, skala }
export async function oeffne(o = {}) {
  if (!fs.existsSync(DATEI)) throw new Error('Vorschau fehlt: erst bauen');
  const browser = await chromium.launch();
  const kontext = await browser.newContext({ viewport: { width: o.breite || 1180, height: o.hoehe || 820 }, deviceScaleFactor: o.skala || 1, hasTouch: !!o.touch, isMobile: !!o.touch });
  const seite = await kontext.newPage();
  const fehler = [], abrufe = [];
  seite.on('console', (m) => { if (m.type() === 'error') fehler.push(`Konsole: ${m.text()}`); });
  seite.on('pageerror', (f) => fehler.push(`Seitenfehler: ${f.message}`));
  await kontext.route('**/*', (r) => {
    const u = r.request().url();
    if (u.startsWith('file:') || u.startsWith('data:') || u.startsWith('blob:')) return r.continue();
    abrufe.push(u); return r.abort();
  });
  await seite.goto(pathToFileURL(DATEI).href);
  await seite.waitForFunction(() => window.__gasthaus && window.__vorschau, null, { timeout: 90000 });
  return { browser, kontext, seite, fehler, abrufe };
}

// Kleine Prüfsammlung: ok(name, bedingung, info)
export function pruefer() {
  const ergebnisse = [];
  return {
    ok(name, bed, info = '') { ergebnisse.push({ name, ok: !!bed, info: typeof info === 'string' ? info : JSON.stringify(info) }); console.log(`${bed ? 'OK    ' : 'FEHLER'} ${name}${info !== '' ? ` (${typeof info === 'string' ? info : JSON.stringify(info)})` : ''}`); },
    get ergebnisse() { return ergebnisse; },
    get fehlgeschlagen() { return ergebnisse.filter((e) => !e.ok); },
  };
}

// Im Browser: Figur an einen Punkt in Gebäudekoordinaten setzen (Blickrichtung lokal)
export const setzeFigur = (seite, x, z, gier = Math.PI) => seite.evaluate(([x, z, gier]) => {
  const K = window.__vorschau, h = window.__gasthaus.haus, w = h.welt(x, z);
  K.interaktion.abbrechen();
  K.bewegung.setze(w.x, w.z, gier + h.dreh, null);
  K.beine.setzeZurueck(K.f);
}, [x, z, gier]);
export const sim = (seite, sek, ein = {}) => seite.evaluate(([s, e]) => window.__vorschau.simuliere(s, e), [sek, ein]);

// Feste Kamera für Einzelbilder (Gebäudekoordinaten); null: wieder die Kamera des Spiels
export async function kamera(seite, pos, ziel, fov = 55) {
  await seite.evaluate(([pos, ziel, fov]) => {
    const K = window.__vorschau, h = window.__gasthaus.haus;
    if (!K._kamOrig) K._kamOrig = K.kam.aktualisiere;
    if (!pos) { K.kam.aktualisiere = K._kamOrig; K.kam.kamera.fov = 60; K.kam.kamera.updateProjectionMatrix(); return; }
    K.kam.aktualisiere = () => {};
    K.kam.kamera.position.copy(h.punkt(...pos)); K.kam.kamera.fov = fov; K.kam.kamera.updateProjectionMatrix(); K.kam.kamera.lookAt(h.punkt(...ziel));
  }, [pos, ziel, fov]);
}
// Ein Bild zeichnen lassen (die Simulation steht dabei)
export async function zeichne(seite, n = 3) {
  await seite.evaluate(async (n) => {
    const K = window.__vorschau; K.halte(true);
    for (let i = 0; i < n; i++) await new Promise((r) => requestAnimationFrame(r));
  }, n);
}
export const warte = (ms) => new Promise((r) => setTimeout(r, ms));
