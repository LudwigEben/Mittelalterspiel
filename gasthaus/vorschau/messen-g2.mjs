// Zahlen der Etappe G2 (Nebenzweig gasthaus): Zeichenaufrufe und Dreiecke der Vorschau je Grafikstufe, draußen vor
// dem Haus und drinnen im Gastraum, jeweils mit und ohne Gasthaus (Unterschied = Anteil des Gasthauses mit Leuten,
// Dingen, Funken, Rauch und Licht). Kein Leistungsnachweis für das iPad: Bilder je Sekunde misst nur das Gerät selbst.
// Aufruf: node gasthaus/vorschau/messen-g2.mjs   (OHNE_BAU=1: vorhandene Einzeldatei)
import fs from 'node:fs';
import path from 'node:path';
import { baue, oeffne, kamera, zeichne } from './tests/hilfe.mjs';
if (!process.env.OHNE_BAU) baue();
const { browser, seite, fehler } = await oeffne({ breite: 1180, hoehe: 820 });
await seite.evaluate(() => { document.getElementById('los').dispatchEvent(new PointerEvent('pointerdown', { bubbles: true })); window.__vorschau.halte(true); });
const ANSICHTEN = { aussen: [[-3.6, 1.7, 15.5], [-0.4, 3.3, 0], 58], innen: [[4.6, 2.1, -3.1], [-1.6, 0.8, 1.4], 74] };
const zahlen = { datum: new Date().toISOString(), stufen: {} };
for (const stufe of ['einfach', 'niedrig', 'mittel', 'hoch']) {
  zahlen.stufen[stufe] = {};
  for (const [name, [pos, ziel, fov]] of Object.entries(ANSICHTEN)) {
    await seite.evaluate(([stufe, name]) => {
      const K = window.__vorschau, h = window.__gasthaus.haus;
      if (K.stufe.name !== stufe) { const b = document.getElementById('k-grafik'); for (let i = 0; i < 4 && K.stufe.name !== stufe; i++) b.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true })); }
      const w = h.welt(name === 'innen' ? -3.9 : -0.2, name === 'innen' ? 2.6 : 11);
      K.bewegung.setze(w.x, w.z, Math.PI, null);
    }, [stufe, name]);
    await kamera(seite, pos, ziel, fov);
    const z = {};
    for (const mit of [true, false]) {
      await seite.evaluate((mit) => { window.__gasthaus.haus.gruppe.visible = mit; }, mit);
      await zeichne(seite, 4);
      z[mit ? 'mit' : 'ohne'] = await seite.evaluate(() => { const r = window.__vorschau.renderer; r.info.autoReset = true; return { aufrufe: r.info.render.calls, dreiecke: r.info.render.triangles }; });
    }
    await seite.evaluate(() => { window.__gasthaus.haus.gruppe.visible = true; });
    z.gasthaus = { aufrufe: z.mit.aufrufe - z.ohne.aufrufe, dreiecke: z.mit.dreiecke - z.ohne.dreiecke };
    zahlen.stufen[stufe][name] = z;
    console.log(stufe, name, JSON.stringify(z));
  }
}
zahlen.dinge = await seite.evaluate(() => window.__gasthaus.dinge.liste.length);
zahlen.datei = +(fs.statSync(path.join(path.dirname(new URL(import.meta.url).pathname), 'gasthaus-vorschau.html')).size / 1048576).toFixed(2);
zahlen.fehler = fehler;
fs.writeFileSync(path.join(path.dirname(new URL(import.meta.url).pathname), 'zahlen-g2.json'), JSON.stringify(zahlen, null, 1));
await browser.close();
