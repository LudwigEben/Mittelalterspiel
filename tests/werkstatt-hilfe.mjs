// Hilfe für Tests und Aufnahmen der Figurenwerkstatt: Seite öffnen (Server: tests/hilfe.mjs, starteServer)
import { createRequire } from 'node:module';
import { ADRESSE } from './hilfe.mjs';

const { chromium } = createRequire(import.meta.url)('playwright');

// speicher: Einträge, die vor dem Start im Browserspeicher liegen
export async function oeffneWerkstatt({ touch = false, breite = 1180, hoehe = 820, speicher = null, massstab = 1 } = {}) {
  const browser = await chromium.launch();
  const kontext = await browser.newContext({ viewport: { width: breite, height: hoehe }, hasTouch: touch, isMobile: touch, deviceScaleFactor: massstab, permissions: ['clipboard-read', 'clipboard-write'] });
  const seite = await kontext.newPage(); seite.setDefaultTimeout(15000);
  const fehler = [], warnungen = [];
  if (speicher) await seite.addInitScript((s) => { for (const [k, v] of Object.entries(s)) localStorage.setItem(k, v); }, speicher);
  // Schreibzugriffe auf den Browserspeicher zählen (die Werkstatt darf nur lesen)
  await seite.addInitScript(() => {
    window.__schreibt = [];
    for (const n of ['setItem', 'removeItem', 'clear']) { const alt = Storage.prototype[n]; Storage.prototype[n] = function (...a) { window.__schreibt.push(`${n} ${a[0] || ''}`); return alt.apply(this, a); }; }
  });
  seite.on('console', (m) => { if (m.type() === 'error') fehler.push(`Konsole: ${m.text()}`); else if (m.type() === 'warning' && !/GPU stall|GL Driver/.test(m.text())) warnungen.push(m.text()); });
  seite.on('pageerror', (f) => fehler.push(`Seitenfehler: ${f.message}`));
  await seite.goto(`${ADRESSE}werkstatt.html`);
  await seite.waitForFunction(() => window.__werkstatt, null, { timeout: 60000 });
  return { browser, kontext, seite, fehler, warnungen };
}
