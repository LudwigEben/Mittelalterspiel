// Leistung an festen Messorten (Mega-Auftrag, Abschnitt 0.8): Bilder je Sekunde der Spielschleife im Testbrowser,
// Zeichenaufrufe und Dreiecke des letzten Bildes, je Grafikstufe (Automatik aus). Kein Nachweis für das iPad.
// Aufruf (nach „npm run build“): TEST_PORT=4190 node werkzeuge/leistung.mjs [Ausgabe.json] [Stufen, Komma] [Orte, Komma]
// Orte: dorfmitte, wald, fluss (später stadt). Je Ort und Stufe: 2 s Einschwingen, dann 3 Messfenster zu je 3 s;
// genannt wird der Mittelwert der Fenster.
import fs from 'node:fs';
import { starteServer, oeffne } from '../tests/hilfe.mjs';

const [aus = '', stufenArg = 'niedrig,mittel,hoch', orteArg = ''] = process.argv.slice(2);
// [x, z, Blickrichtung] je Messort (Schulterkamera, Blick leicht nach unten)
const ORTE = { dorfmitte: [-25, 86, 0], wald: [-40, -88, Math.PI], fluss: [108, 20, Math.PI / 2], stadt: null,
  // (Mega-Auftrag 9.4: zwischen Kindern, Alter und Bäuerin, mehrere Personen unter 12 m)
  dorfleute: [-26, 105, 0] };
const orte = (orteArg ? orteArg.split(',') : ['dorfmitte', 'wald', 'fluss']).filter((o) => ORTE[o]);
const warte = (ms) => new Promise((r) => setTimeout(r, ms));
const server = await starteServer();
const ergebnis = {};
try {
  const { browser, seite, fehler } = await oeffne({ breite: 1180, hoehe: 820, ausstattung: 'standard' });
  await seite.click('#s-neu'); await seite.click('#b-start');
  await warte(1500);
  await seite.evaluate(() => {
    const s = window.__spiel; s.einstellungen.hinweise = false; s.ui.verbergeHinweis(); s.pferd.verhalten.zustand.an = false;
    s.wetter.setzeSofort('sonne'); s.tageslauf.setzeStunden(24 + 11);
    window.__bilder = 0; const zaehle = () => { window.__bilder++; requestAnimationFrame(zaehle); }; requestAnimationFrame(zaehle);
  });
  for (const st of stufenArg.split(',')) {
    for (const ort of orte) {
      const [x, z, g] = ORTE[ort];
      await seite.evaluate(({ st, x, z, g }) => {
        const s = window.__spiel; s.qualitaet.setzeModus(st); s.setzePferd(x + 40, z + 40, 0, false);
        s.setzeFigur(x, z, g); s.kam.zustand.modus = 'schulter'; s.kam.zustand.gier = g; s.kam.zustand.neigung = -0.08;
      }, { st, x, z, g });
      await warte(2000);
      const fenster = [];
      for (let i = 0; i < 3; i++) {
        await seite.evaluate(() => { window.__bilder = 0; window.__t0 = performance.now(); });
        await warte(3000);
        fenster.push(await seite.evaluate(() => window.__bilder / ((performance.now() - window.__t0) / 1000)));
      }
      const info = await seite.evaluate(() => { const r = window.__spiel.renderer.info.render; return { aufrufe: r.calls, dreiecke: r.triangles }; });
      const fps = fenster.reduce((a, b) => a + b, 0) / fenster.length;
      ergebnis[`${ort}/${st}`] = { fps: +fps.toFixed(2), ...info };
      console.log(`${ort.padEnd(10)} ${st.padEnd(8)} ${fps.toFixed(2).padStart(6)} B/s  ${String(info.aufrufe).padStart(5)} Aufrufe  ${String(info.dreiecke).padStart(8)} Dreiecke`);
    }
  }
  if (fehler.length) console.log('Konsole:', fehler.slice(0, 3).join(' | '));
  await browser.close();
} finally { server.kill(); }
if (aus) fs.writeFileSync(aus, JSON.stringify(ergebnis, null, 1));
