// Browsertest der Etappe F (Figur: Gestalt, Kleidung, Bewegung). Prüfungen mit Zahlen je Teilschritt:
// F1 Körperbau (Schulterbreite, Gliederstärken, Gelenkformen).
// Aufruf: npm run build && TEST_PORT=4186 node tests/x-figur-f.mjs
import { starteServer, oeffne, AUFNAHMEN } from './hilfe.mjs';
import fs from 'node:fs';

fs.mkdirSync(AUFNAHMEN, { recursive: true });
const ergebnisse = [];
function pruefe(name, ok, info = '') {
  ergebnisse.push({ name, ok: !!ok });
  console.log(`${ok ? '  ok   ' : 'FEHLER '} ${name}${info ? `  (${info})` : ''}`);
}
const z = (seite, fn, arg) => seite.evaluate(fn, arg);
const f2 = (x) => (Number.isFinite(x) ? x.toFixed(3) : String(x));

const server = await starteServer();
let abbruch = null;
try {
  const { browser, seite, fehler } = await oeffne({ breite: 1024, hoehe: 700, umwelt: true });
  await seite.click('#s-neu'); await seite.click('#b-start');
  await z(seite, () => { const s = window.__spiel; s.einstellungen.hinweise = false; s.ui.verbergeHinweis(); s.pferd.verhalten.zustand.an = false; s.setzePferd(60, 60, 0, false); });

  // ----- F1 Körperbau -----
  console.log('\n— F1 Körperbau —');
  const koerper = await z(seite, () => {
    const s = window.__spiel, m = s.figur.masse, H = m.groesse, aus = {};
    // Statur „kräftig“ entspricht dem Faktor 1,08 auf die Breite; die Spielfigur hat die Statur des Baukastens
    const st = s.figur.merkmale.statur, breit = st <= 0.5 ? 0.88 + (1.08 - 0.88) * st * 2 : 1.08 + (1.16 - 1.08) * (st - 0.5) * 2;
    aus.schulter = m.schulterBreite / (H * breit);
    aus.arm = m.radien.oberarm / m.radien.unterarm; aus.bein = m.radien.oberschenkel / m.radien.unterschenkel;
    aus.gelenke = m.gelenke; aus.namen = ['ellbogenspitze', 'kniescheibe', 'kniekehle', 'handgelenk-knochen', 'knoechel-knochen'].filter((n) => s.figur.teile().includes(n));
    aus.huefte = m.huefte / H; aus.ober = m.oberschenkel / H; aus.ellbogen = s.figur.arme[0].ellbogen.position.y / H; aus.hand = s.figur.hand.position.y / H;
    return aus;
  });
  pruefe('Schulterbreite 0,128 H je Statur (vorher 0,118 H)', Math.abs(koerper.schulter - 0.128) < 1e-4, f2(koerper.schulter));
  pruefe('Oberarm mindestens 1,3-mal so stark wie der Unterarm, Oberschenkel mindestens 1,4-mal so stark wie der Unterschenkel', koerper.arm >= 1.3 && koerper.bein >= 1.4, `${f2(koerper.arm)}, ${f2(koerper.bein)}`);
  pruefe('Gelenkformen vorhanden: Ellbogenspitze, Kniescheibe, Kniekehle, Knochen an Handgelenk und Knöchel (Höhe 2 bis 15 mm)', koerper.namen.length === 5 && Object.values(koerper.gelenke).every((w) => w > 0.002 && w < 0.015), `${koerper.namen.length} Namen; ${Object.entries(koerper.gelenke).map(([k, w]) => `${k} ${(w * 1000).toFixed(1)} mm`).join(', ')}`);
  pruefe('Bein- und Armlängen, Hüfthöhe und Haltepunkt unverändert', Math.abs(koerper.huefte - (0.04 + 0.49 * 0.985)) < 1e-6 && Math.abs(koerper.ober - 0.245) < 1e-6 && Math.abs(koerper.ellbogen + 0.17) < 1e-6 && Math.abs(koerper.hand + 0.171) < 1e-6);

  pruefe('Keine Konsolenfehler', fehler.length === 0, fehler.slice(0, 3).join(' | '));
  await browser.close();
} catch (f) {
  abbruch = f;
} finally {
  server.kill();
}
if (abbruch) { console.error('ABBRUCH:', abbruch); process.exitCode = 1; }
const n = ergebnisse.filter((e) => e.ok).length;
console.log(`\n${n} von ${ergebnisse.length} Prüfungen bestanden.`);
if (n !== ergebnisse.length) process.exitCode = 1;
