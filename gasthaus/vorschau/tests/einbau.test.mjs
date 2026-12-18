// Einbautest des Gasthauses (Nebenzweig gasthaus, Etappe G3). Er prüft den Einbau nach gasthaus/EINBAU.md in einer
// Kopie des Spiels, nie im Repository (Vorbild: tests/hilfe.mjs des Spiels):
//  1. Stand von experiment (Vorgabe origin/experiment; sonst EINBAU_STAND=<Zweig oder Commit>) mit git archive in einen
//     neuen temporären Ordner entpacken (os.tmpdir(), außerhalb des Repositorys),
//  2. die Dateien nach der Tabelle in EINBAU.md kopieren und alle Diffs aus EINBAU.md mit git apply anwenden,
//  3. node_modules des Repositorys verlinken, Nachweise erzeugen und prüfen (npm run nachweise), bauen (vite build),
//  4. das Spiel im Testbrowser öffnen und prüfen: Standort, Kollision, Tür, „drinnen“ (Ortswechsel, kein Regen),
//     Ereignisse, Bestellen, Bezahlen und Trinken, Gegenstand der Tasche, Ausweichen, Kodex, Spielstand,
//     Grafikstufen, keine Fehler in der Konsole; dazu einige Bildschirmaufnahmen (gasthaus/vorschau/einbau/),
//  5. wahlweise Tests des Spiels in der Kopie (EINBAU_SPIELTESTS=x-kodex,stufe4a oder alle). Scheitert einer, läuft er
//     zum Vergleich in einer Kopie ohne Gasthaus (abschaltbar mit EINBAU_OHNE_VERGLEICH=1); als Fehler zählt nur,
//     was allein mit Gasthaus scheitert.
// Danach wird der Ordner gelöscht (EINBAU_BEHALTEN=1 lässt ihn stehen). Ergebnis: tests/einbau-ergebnis.json.
// Aufruf: node gasthaus/vorschau/tests/einbau.test.mjs      (TEST_PORT, Vorgabe 4197)
import { execSync, spawn, spawnSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { fileURLToPath, pathToFileURL } from 'node:url';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const { chromium } = createRequire(import.meta.url)('playwright');
const HIER = path.dirname(fileURLToPath(import.meta.url));
const WURZEL = path.resolve(HIER, '../../..');
const GH = path.join(WURZEL, 'gasthaus');
const STAND = process.env.EINBAU_STAND || 'origin/experiment';
const PORT = process.env.TEST_PORT || '4197';
const BILDER = path.join(GH, 'vorschau', 'einbau');
const BEGINN = Date.now();

const ergebnisse = [], werte = {};
function pruefe(name, ok, info = '') {
  ergebnisse.push({ name, ok: !!ok, info: typeof info === 'string' ? info : JSON.stringify(info) });
  console.log(`${ok ? 'OK    ' : 'FEHLER'} ${name}${info !== '' ? `  (${typeof info === 'string' ? info : JSON.stringify(info)})` : ''}`);
  return !!ok;
}
const warte = (ms) => new Promise((r) => setTimeout(r, ms));
const r2 = (x) => Math.round(x * 100) / 100;

// ------------------------------------------------------------------ 1. Kopie des Spiels
const kennung = execSync(`git rev-parse --short ${STAND}`, { cwd: WURZEL }).toString().trim();
const KOPIE = fs.mkdtempSync(path.join(os.tmpdir(), 'gasthaus-einbau-'));
if (KOPIE.startsWith(WURZEL + path.sep)) throw new Error('Der temporäre Ordner liegt im Repository.');
console.log(`Stand: ${STAND} (${kennung}), Kopie: ${KOPIE}`);
werte.stand = kennung;
execSync(`git archive --format=tar ${STAND} | tar -x -C "${KOPIE}"`, { cwd: WURZEL, shell: '/bin/bash' });

let server = null, browser = null, abbruch = null;
try {
  // ---------------------------------------------------------------- 2. Dateien kopieren, Diffs anwenden
  const einbau = fs.readFileSync(path.join(GH, 'EINBAU.md'), 'utf8');
  const tabelle = [];
  for (const z of einbau.split('\n')) {
    const m = /^\|\s*`(gasthaus\/[^`]+)`[^|]*\|\s*`([^`]+)`/.exec(z);
    if (m) tabelle.push([m[1], m[2]]);
  }
  const kopiert = [], vorhanden = [];
  for (const [quelle, ziel] of tabelle) {
    let dateien;
    if (quelle.includes('*')) {
      const ordner = path.join(WURZEL, path.dirname(quelle)), muster = new RegExp(`^${path.basename(quelle).replace(/\./g, '\\.').replace(/\*/g, '.*')}$`);
      dateien = fs.existsSync(ordner) ? fs.readdirSync(ordner).filter((n) => muster.test(n) && fs.statSync(path.join(ordner, n)).isFile()).map((n) => path.join(path.dirname(quelle), n)) : [];
    } else dateien = [quelle];
    for (const d of dateien) {
      const nach = ziel.endsWith('/') ? path.join(ziel, path.basename(d)) : ziel;
      const voll = path.join(KOPIE, nach);
      if (fs.existsSync(voll)) vorhanden.push(nach);
      fs.mkdirSync(path.dirname(voll), { recursive: true });
      fs.copyFileSync(path.join(WURZEL, d), voll);
      kopiert.push(nach);
    }
  }
  pruefe('Tabelle in EINBAU.md gelesen, Dateien kopiert', tabelle.length >= 7 && kopiert.length >= 16, `${tabelle.length} Zeilen, ${kopiert.length} Dateien`);
  pruefe('Keine kopierte Datei überschreibt eine Datei des Spiels', !vorhanden.length, vorhanden.join(', '));
  const diffs = [...einbau.matchAll(/```diff\n([\s\S]*?)```/g)].map((m) => (m[1].endsWith('\n') ? m[1] : `${m[1]}\n`));
  fs.writeFileSync(path.join(KOPIE, 'gasthaus-einbau.diff'), diffs.join(''));
  const ap = spawnSync('git', ['apply', '--whitespace=nowarn', '-v', 'gasthaus-einbau.diff'], { cwd: KOPIE, encoding: 'utf8' });
  const dateienDiff = [...diffs.join('').matchAll(/^\+\+\+ b\/(.+)$/gm)].map((m) => m[1]);
  pruefe('Diffs aus EINBAU.md lassen sich anwenden', ap.status === 0 && diffs.length >= 4, ap.status === 0 ? `${diffs.length} Diffs: ${dateienDiff.join(', ')}` : (ap.stderr || '').trim().slice(0, 400));
  fs.rmSync(path.join(KOPIE, 'gasthaus-einbau.diff'));
  if (ap.status !== 0) throw new Error('Die Diffs passen nicht mehr zum Stand des Spiels.');

  // ---------------------------------------------------------------- 3. Nachweise, Bau
  fs.symlinkSync(path.join(WURZEL, 'node_modules'), path.join(KOPIE, 'node_modules'), 'dir');
  const nw = spawnSync(process.execPath, ['werkzeuge/nachweise.mjs'], { cwd: KOPIE, encoding: 'utf8' });
  const nwp = spawnSync(process.execPath, ['werkzeuge/nachweise.mjs', '--pruefe'], { cwd: KOPIE, encoding: 'utf8' });
  pruefe('npm run nachweise läuft durch, die Prüfung der Nachweise besteht', nw.status === 0 && nwp.status === 0, `${(nwp.stdout || '').trim().split('\n').pop()}${nwp.status ? ` ${(nwp.stderr || '').trim().slice(0, 300)}` : ''}`);
  const t0 = Date.now();
  const bau = spawnSync(process.execPath, ['node_modules/vite/bin/vite.js', 'build'], { cwd: KOPIE, encoding: 'utf8' });
  const warnungen = `${bau.stdout}\n${bau.stderr}`.split('\n').filter((l) => /warn|error|fehler/i.test(l) && !/chunk|chunkSizeWarningLimit|Some chunks|dynamic import|manualChunks|build\.rollupOptions|output\.codeSplitting/i.test(l));
  pruefe('Das Spiel mit Gasthaus baut ohne Fehler', bau.status === 0, `${((Date.now() - t0) / 1000).toFixed(0)} s${warnungen.length ? `; Meldungen: ${warnungen.slice(0, 3).join(' | ')}` : ''}`);
  if (bau.status !== 0) { console.log(bau.stderr); throw new Error('Bau gescheitert'); }

  // Daten der Kopie (für den Standort): Dorf, Welt, Tiere, Kinder, Gasthaus
  const lade = (p) => import(pathToFileURL(path.join(KOPIE, p)).href);
  const { DORF } = await lade('src/daten/dorf.js');
  const { WELT } = await lade('src/daten/welt.js');
  const { GRUPPEN, WEIDE } = await lade('src/daten/tiere.js');
  const { GASTHAUS } = await lade('src/daten/gasthaus.js');
  const figurenCfg = (await lade('src/config/figuren.js')).default;

  // ---------------------------------------------------------------- 4. Spiel im Browser
  server = spawn(process.execPath, ['node_modules/vite/bin/vite.js', 'preview', '--port', PORT, '--strictPort'], { cwd: KOPIE, stdio: 'ignore' });
  const ADRESSE = `http://localhost:${PORT}/Mittelalterspiel/experiment/`;
  let bereit = false;
  for (let i = 0; i < 240 && !bereit; i++) { try { const a = await fetch(ADRESSE); bereit = a.ok; } catch { /* noch nicht */ } if (!bereit) await warte(250); }
  if (!bereit) throw new Error(`Vorschau-Server startet nicht (Port ${PORT}).`);
  browser = await chromium.launch();
  const kontext = await browser.newContext({ viewport: { width: 1180, height: 820 }, deviceScaleFactor: 1 });
  const seite = await kontext.newPage();
  const fehler = [], fremd = [];
  seite.on('console', (m) => { if (m.type() === 'error') fehler.push(`Konsole: ${m.text()}`); });
  seite.on('pageerror', (f) => fehler.push(`Seitenfehler: ${f.message}`));
  seite.on('request', (q) => { const u = q.url(); if (!u.startsWith(`http://localhost:${PORT}/`) && !u.startsWith('data:') && !u.startsWith('blob:')) fremd.push(u); });
  const z = (fn, arg) => seite.evaluate(fn, arg);
  await seite.goto(ADRESSE);
  await seite.waitForFunction(() => window.__spiel, null, { timeout: 120000 });
  await seite.click('#s-neu'); await seite.click('#b-start');
  await seite.waitForFunction(() => window.__spiel.spiel.laeuft, null, { timeout: 60000 });
  await warte(500);
  const start = await z(() => {
    const s = window.__spiel, g = s.erweiterungen.gasthaus;
    window.E = { ort: [], gasthaus: [], handel: [], kodex: [] };
    for (const n of Object.keys(window.E)) s.ereignisse.an(n, (d) => window.E[n].push({ ...d, ziel: undefined, bewohner: undefined }));
    s.einstellungen.hinweise = false; if (s.ui.verbergeHinweis) s.ui.verbergeHinweis();
    s.pferd.verhalten.zustand.an = false; s.setzePferd(60, 60, 0, false);
    s.wetter.halteFest('sonne'); s.qualitaet.setzeModus('mittel'); s.tageslauf.setzeStunden(13);
    return { da: !!g, angemeldet: g && g.innenAngemeldet, liste: Object.keys(s.erweiterungen), mitte: g && g.haus.mitte, dorf: s.DORF.mitte, stufe: s.stufe && s.stufe.name };
  });
  pruefe('Das Spiel startet, die Erweiterung „gasthaus“ ist geladen', start.da, `${start.liste.length} Erweiterungen`);
  pruefe('Das Gasthaus meldet seinen Gastraum bei K.dorf.innen an (Einhängestelle aus EINBAU.md)', start.angemeldet);
  pruefe('Keine Fehler in der Konsole beim Start', !fehler.length, fehler.slice(0, 3).join(' | '));

  // ----- Standort -----
  console.log('\n— Standort —');
  const L = GASTHAUS.lage, M = DORF.mitte, dreh = L.dreh || 0, cos = Math.cos(dreh), sin = Math.sin(dreh);
  const hx = M.x + L.x, hz = M.z + L.z;
  const lokal = (x, zz) => { const dx = x - hx, dz = zz - hz; return { x: dx * cos - dz * sin, z: dx * sin + dz * cos }; };
  pruefe('Das Haus steht an der Lage aus den Daten (relativ zur Dorfmitte)', Math.abs(start.mitte.x - hx) < 1e-6 && Math.abs(start.mitte.z - hz) < 1e-6, `Dorfmitte (${M.x}, ${M.z}), Lage (${L.x}, ${L.z}), Welt (${hx}, ${hz})`);
  // Grundstück in Gebäudekoordinaten: Haus und Außenanlagen
  const B = GASTHAUS.b / 2, T = GASTHAUS.t / 2;
  const g0 = { x0: -B, x1: B, z0: -T, z1: T };
  const ausdehnung = (o) => {
    if (o.art === 'vordach') return [o.x - o.breite / 2, o.x + o.breite / 2, T, T + o.tief];
    if (o.art === 'bank') return [o.x - o.l / 2, o.x + o.l / 2, o.z - 0.3, o.z + 0.3];
    if (o.art === 'fass') return [o.x - 0.4, o.x + 0.4, o.z - 0.4, o.z + 0.4];
    if (o.art === 'anbinde') return [o.x - 1.45, o.x + 1.45, o.z - 0.15, o.z + 0.15];
    if (o.art === 'troege') return [o.x - 0.95, o.x + 0.95, o.z - 0.3, o.z + 0.3];
    if (o.art === 'holzstoss') return [o.x - 0.5, o.x + 0.5, o.z - o.l / 2 - 0.1, o.z + o.l / 2 + 0.1];
    return null;
  };
  for (const o of GASTHAUS.aussen) { const a = ausdehnung(o); if (!a) continue; g0.x0 = Math.min(g0.x0, a[0]); g0.x1 = Math.max(g0.x1, a[1]); g0.z0 = Math.min(g0.z0, a[2]); g0.z1 = Math.max(g0.z1, a[3]); }
  werte.grundstueck = { x0: r2(g0.x0), x1: r2(g0.x1), z0: r2(g0.z0), z1: r2(g0.z1) };
  // Abstand eines Punkts (Welt) vom Grundstück (0 = darin)
  const abstand = (x, zz) => { const l = lokal(x, zz), dx = Math.max(g0.x0 - l.x, 0, l.x - g0.x1), dz = Math.max(g0.z0 - l.z, 0, l.z - g0.z1); return Math.hypot(dx, dz); };
  const rechteckPunkte = (cx, cz, hb, ht, d = 0, schritt = 0.5) => { const p = []; const c = Math.cos(d), s = Math.sin(d); for (let a = -hb; a <= hb + 1e-6; a += schritt) for (let b = -ht; b <= ht + 1e-6; b += schritt) p.push([cx + a * c + b * s, cz - a * s + b * c]); return p; };
  const linienPunkte = (punkte, schritt = 0.5) => { const p = []; for (let i = 0; i < punkte.length - 1; i++) { const [ax, az] = punkte[i], [bx, bz] = punkte[i + 1], n = Math.max(1, Math.ceil(Math.hypot(bx - ax, bz - az) / schritt)); for (let k = 0; k <= n; k++) p.push([ax + (bx - ax) * k / n, az + (bz - az) * k / n]); } return p; };
  const naechster = (pkt, rand = 0) => pkt.reduce((m, [x, zz]) => Math.min(m, abstand(x, zz) - rand), Infinity);
  const abst = {};
  // Häuser des Weilers (mit Dachüberstand: 0,6 m)
  abst.haeuser = Math.min(...DORF.gebaeude.map((q) => naechster(rechteckPunkte(M.x + q.x, M.z + q.z, q.b / 2 + 0.6, q.t / 2 + 0.6, q.dreh || 0))));
  // Außenanlagen des Weilers (Zaun, Garten, Holzstoß, Brunnen, Feuer, Bank, Heuhaufen, Backofen …): Punkte mit Umkreis
  const aussenPunkte = [];
  for (const o of DORF.aussen) {
    if (o.art === 'garten') aussenPunkte.push(...rechteckPunkte(M.x + o.x, M.z + o.z, o.b / 2, o.t / 2, o.dreh || 0));
    else if (o.art === 'zaun') { const c = Math.cos(o.dreh || 0), s = Math.sin(o.dreh || 0); aussenPunkte.push(...linienPunkte([[M.x + o.x - (o.l / 2) * c, M.z + o.z + (o.l / 2) * s], [M.x + o.x + (o.l / 2) * c, M.z + o.z - (o.l / 2) * s]])); }
    else aussenPunkte.push([M.x + o.x, M.z + o.z]);
  }
  abst.aussenanlagen = naechster(aussenPunkte, 1.5);
  abst.dorfbaeume = Math.min(...(DORF.baeume || []).map((q) => abstand(M.x + q.x, M.z + q.z) - 3 * (q.groesse || 1)));
  // Wege (Welt, mit halber Breite) und Wege der Bewohner
  abst.wege = Math.min(...WELT.wege.map((w) => naechster(linienPunkte(w.punkte), w.breite / 2)));
  const gasse = WELT.wege.find((w) => w.id === 'dorfgasse');
  if (gasse) werte.gasse = r2(naechster(linienPunkte(gasse.punkte), gasse.breite / 2));
  const routen = [];
  for (const b of DORF.bewohner || []) {
    const r = b.routine || {};
    if (r.punkte) routen.push(...linienPunkte(r.punkte.map(([x, zz]) => [M.x + x, M.z + zz])));
    if (r.von && r.zu) routen.push(...linienPunkte([[M.x + r.von[0], M.z + r.von[1]], [M.x + r.zu[0], M.z + r.zu[1]]]));
    if (r.x !== undefined) routen.push([M.x + r.x, M.z + r.z]);
  }
  abst.bewohnerwege = naechster(routen, 0.6);
  // Wasser
  abst.baeche = Math.min(...(WELT.baeche || []).map((b) => naechster(linienPunkte(b.punkte, 2), b.breite / 2)));
  abst.teiche = Math.min(...(WELT.teiche || []).map((t) => abstand(t.x, t.z) - t.radius));
  // Tiere (Weide, Gruppen) und Spielplatz der Kinder
  const tierPunkte = [...rechteckPunkte((WEIDE.x0 + WEIDE.x1) / 2, (WEIDE.z0 + WEIDE.z1) / 2, (WEIDE.x1 - WEIDE.x0) / 2, (WEIDE.z1 - WEIDE.z0) / 2, 0, 1)];
  let tierAbstand = Infinity;
  for (const q of GRUPPEN) {
    const k = q.kreis || q.heim;
    if (k) tierAbstand = Math.min(tierAbstand, abstand(k[0], k[1]) - k[2]);
    if (q.rechteck) tierAbstand = Math.min(tierAbstand, naechster(rechteckPunkte((q.rechteck[0] + q.rechteck[1]) / 2, (q.rechteck[2] + q.rechteck[3]) / 2, (q.rechteck[1] - q.rechteck[0]) / 2, (q.rechteck[3] - q.rechteck[2]) / 2, 0, 1)));
  }
  abst.tiere = Math.min(tierAbstand, naechster(tierPunkte));
  const sp = figurenCfg && figurenCfg.figuren ? figurenCfg.figuren.spielplatz : null;
  abst.spielplatz = sp ? abstand(M.x + sp.x, M.z + sp.z) - sp.radius : null;
  abst.startpunkte = Math.min(abstand(WELT.start.x, WELT.start.z), ...(WELT.pferde || []).map((p) => abstand(p.x, p.z)), abstand(M.x + DORF.ankunft.x, M.z + DORF.ankunft.z));
  // Laufzeit: Wald, Sammelstellen und Orte der Aufträge, Gelände und Wasser auf dem Grundstück
  const lauf = await z(([g0]) => {
    const s = window.__spiel, g = s.erweiterungen.gasthaus, h = g.haus, G = s.gelaende;
    const imGrundstueck = (x, zz, rand = 0) => { const l = h.lokal(x, zz); return l.x > g0.x0 - rand && l.x < g0.x1 + rand && l.z > g0.z0 - rand && l.z < g0.z1 + rand; };
    const baeume = (s.wald && s.wald.baeume ? s.wald.baeume : []).filter((b) => imGrundstueck(b.x, b.z, 2)).length;
    const A = s.erweiterungen.auftraege;
    const orte = [...(A && A.stellen ? A.stellen : []), ...(A && A.fund ? [A.fund] : []), ...(A && A.baeume ? A.baeume : [])].filter((o) => o && imGrundstueck(o.x, o.z, 1)).length;
    let hMin = Infinity, hMax = -Infinity, vMin = Infinity, vMax = -Infinity, wasser = 0, wald = 0;
    const MS = h.masse;
    for (let lx = g0.x0; lx <= g0.x1 + 1e-6; lx += 0.5) for (let lz = g0.z0; lz <= g0.z1 + 1e-6; lz += 0.5) {
      const w = h.welt(lx, lz), y = G.hoehe(w.x, w.z);
      if (Math.abs(lx) <= MS.Bh && Math.abs(lz) <= MS.Th) { hMin = Math.min(hMin, y); hMax = Math.max(hMax, y); } else { vMin = Math.min(vMin, y); vMax = Math.max(vMax, y); }
      if (G.wassertiefe(w.x, w.z) > 0) wasser++;
      wald = Math.max(wald, G.waldwert(w.x, w.z));
    }
    const sachen = (s.dorf.sachen || []).filter((q) => q && q.x !== undefined && imGrundstueck(q.x, q.z, 0.5) && !(q.haus)).length;
    return { baeume, orte, unterHaus: hMax - hMin, vorplatz: Math.max(vMax, hMax) - Math.min(vMin, hMin), wasser, wald, sachen, innenEbene: G.inEbene ? G.inEbene(h.mitte.x, h.mitte.z) : null, schwelle: s.WELT.wald.schwelle };
  }, [g0]);
  werte.abstaende = Object.fromEntries(Object.entries(abst).map(([k, v]) => [k, v === null ? null : r2(v)]));
  werte.gelaende = { unterHaus: r2(lauf.unterHaus), vorplatz: r2(lauf.vorplatz) };
  werte.mitte = r2(Math.hypot(L.x, L.z));
  pruefe('Standort: Häuser des Weilers mindestens 2 m vom Grundstück (mit Dachüberstand)', abst.haeuser >= 2, `${r2(abst.haeuser)} m`);
  pruefe('Standort: Außenanlagen (Zaun, Garten, Holzstoß, Brunnen …) mindestens 2 m entfernt', abst.aussenanlagen >= 2, `${r2(abst.aussenanlagen)} m`);
  pruefe('Standort: Bäume des Dorfs mindestens 2 m entfernt (Krone), kein Baum des Walds auf dem Grundstück', abst.dorfbaeume >= 2 && lauf.baeume === 0, `${r2(abst.dorfbaeume)} m; Waldbäume: ${lauf.baeume}`);
  pruefe('Standort: kein Weg und kein Weg eines Bewohners über das Grundstück', abst.wege > 0 && abst.bewohnerwege > 0, `Wege ${r2(abst.wege)} m, Bewohner ${r2(abst.bewohnerwege)} m`);
  pruefe('Standort: Bäche und Teiche mindestens 10 m entfernt, kein Wasser auf dem Grundstück', abst.baeche >= 10 && abst.teiche >= 10 && lauf.wasser === 0, `Bach ${r2(abst.baeche)} m, Teich ${r2(abst.teiche)} m`);
  pruefe('Standort: Weide, Tiergruppen und Spielplatz der Kinder mindestens 2 m entfernt', abst.tiere >= 2 && (abst.spielplatz === null || abst.spielplatz >= 2), `Tiere ${r2(abst.tiere)} m, Spielplatz ${abst.spielplatz === null ? 'nicht gefunden' : `${r2(abst.spielplatz)} m`}`);
  pruefe('Standort: Startpunkte von Figur und Pferd, Ankunft im Dorf nicht auf dem Grundstück', abst.startpunkte > 1, `${r2(abst.startpunkte)} m`);
  pruefe('Standort: keine Sammelstelle, kein Ort eines Auftrags und kein Gegenstand des Dorfs auf dem Grundstück', lauf.orte === 0 && lauf.sachen === 0, `Orte ${lauf.orte}, Gegenstände ${lauf.sachen}`);
  pruefe('Standort: ebener Boden (unter dem Haus ≤ 0,6 m, Vorplatz ≤ 1 m Höhenunterschied), kein Wald', lauf.unterHaus <= 0.6 && lauf.vorplatz <= 1 && lauf.wald < lauf.schwelle, `unter dem Haus ${r2(lauf.unterHaus)} m, Vorplatz ${r2(lauf.vorplatz)} m, Waldwert ${r2(lauf.wald)}`);

  // ----- Kollision und Tür -----
  console.log('\n— Kollision und Tür —');
  const kol = await z(() => {
    const s = window.__spiel, g = s.erweiterungen.gasthaus, h = g.haus, Mm = h.masse, ty = h.y0 + 1.0;
    const pt = (lx, lz) => h.welt(lx, lz);
    const tm = h.tuer.masse, mitteTuer = tm.angel + tm.breite / 2;
    const wand = [pt(0, -Mm.Th + Mm.W / 2), pt(-Mm.Bh + Mm.W / 2, 0), pt(Mm.Bh - Mm.W / 2, 0), pt(-3, Mm.Th - Mm.W / 2)].map((p) => s.physik.blockiert(p.x, p.z, ty, 0.1));
    const sp = h.tuer.sperre;      // (Sperre der Tür: Quader in der Ebene des Türblatts)
    return { wand, zu: s.physik.blockiert(sp.x, sp.z, ty, 0.1), ziele: g.tuer.ziele.map((t) => ({ id: t.id, x: t.x, z: t.z })), dreh: h.dreh, mitteTuer, Th: Mm.Th };
  });
  pruefe('Mauern sperren (vier Stichproben)', kol.wand.every(Boolean), JSON.stringify(kol.wand));
  pruefe('Die geschlossene Tür sperrt den Durchgang', kol.zu);
  // Vor die Tür stellen und öffnen
  const tuer = await z(() => {
    const s = window.__spiel, g = s.erweiterungen.gasthaus, h = g.haus, tm = h.tuer.masse;
    const p = h.welt(tm.angel + tm.breite / 2, h.masse.Th + 1.3);
    s.setzeFigur(p.x, p.z, h.dreh + Math.PI); s.kam.zustand.gier = h.dreh + Math.PI;
    let kandidat = null;
    for (let t = 0; t < 3 && kandidat !== 'gasthaus-tuer-aussen'; t += 0.25) { s.simuliere(0.25); kandidat = s.interaktion.zustand.kandidat ? s.interaktion.zustand.kandidat.id : null; }
    const text = s.interaktion.zustand.text, symbol = s.interaktion.symbolVon ? s.interaktion.symbolVon(s.interaktion.zustand.kandidat) : null;
    s.aktion('aktion');
    const phasen = [];
    for (let t = 0; t < 10 && s.interaktion.aktiv; t += 1 / 60) { s.simuliere(1 / 60); const ph = s.interaktion.zustand.phase; if (ph && !phasen.includes(ph)) phasen.push(ph); }
    s.simuliere(1.5);
    const sp = h.tuer.sperre, TU = g.daten.tuer, eng = TU.breite - s.CONFIG.gasthaus.tuer.durchgang;
    // Mitte des freien Durchgangs in der Mauer: Die Figur passt hindurch, das Pferd nicht (wie bei den Haustüren des Weilers)
    const gm = h.welt(TU.x + eng / 2, h.masse.Th - h.masse.W / 2);
    const figurDurch = !s.physik.blockiert(gm.x, gm.z, h.y0 + 0.6, s.CONFIG.figur.radius), pferdDurch = !s.physik.blockiert(gm.x, gm.z, h.y0 + 0.6, s.CONFIG.pferd.radius);
    return { figurDurch, pferdDurch, kandidat, text, symbol, phasen, wert: g.tuer.zustand.wert, offenFrei: !s.physik.blockiert(sp.x, sp.z, h.y0 + 1, 0.1), ereignis: window.E.gasthaus.filter((e) => e.art === 'tuer').length };
  });
  pruefe('Vor der Tür: Ziel „Tür öffnen“ (Symbol Tür)', tuer.kandidat === 'gasthaus-tuer-aussen' && tuer.text === 'Tür öffnen', `${tuer.kandidat}, ${tuer.text}, ${tuer.symbol}`);
  pruefe('Tür öffnet sich (Ring greifen, Riegel heben, aufdrücken, loslassen), Durchgang frei, Ereignis „tuer“', tuer.wert > 0.95 && tuer.offenFrei && tuer.ereignis > 0, `${tuer.phasen.join(' → ')}; Stellung ${tuer.wert}`);
  pruefe('Offene Tür: Die Figur passt durch den Durchgang, das Pferd nicht', tuer.figurDurch && !tuer.pferdDurch, `Figur ${tuer.figurDurch ? 'frei' : 'gesperrt'}, Pferd ${tuer.pferdDurch ? 'frei' : 'gesperrt'}`);

  // ----- Drinnen -----
  console.log('\n— Drinnen —');
  const drinnen = await z(() => {
    const s = window.__spiel, g = s.erweiterungen.gasthaus, h = g.haus;
    s.wetter.setzeSofort ? s.wetter.setzeSofort('regen') : s.wetter.halteFest('regen');
    s.wirkung.zustand.nass = 0;
    const p = h.welt(0.6, 2.3);
    s.setzeFigur(p.x, p.z, h.dreh + Math.PI);
    s.simuliere(0.5);
    const innen = s.dorf.innen(s.f.pos.x, s.f.pos.z);
    const ort = window.E.ort.slice(-1)[0] || null;
    s.simuliere(25);
    const nassDrin = s.wirkung.zustand.nass;
    const betreten = window.E.gasthaus.some((e) => e.art === 'betreten');
    // draußen im Regen zum Vergleich
    const q = h.welt(0, h.masse.Th + 9);
    s.setzeFigur(q.x, q.z, 0);
    s.simuliere(0.5);
    const ortRaus = window.E.ort.slice(-1)[0] || null;
    s.simuliere(25);
    const nassDraussen = s.wirkung.zustand.nass;
    s.wetter.setzeSofort ? s.wetter.setzeSofort('sonne') : s.wetter.halteFest('sonne');
    s.wirkung.zustand.nass = 0;
    return { innen: innen ? innen.id : null, ort, ortRaus, nassDrin, nassDraussen, betreten, tiereMeiden: !!(s.dorf.innen(h.mitte.x, h.mitte.z)) };
  });
  pruefe('Im Gastraum: K.dorf.innen meldet „gasthaus“, Ereignis „ort“ mit haus: gasthaus, Ereignis „betreten“', drinnen.innen === 'gasthaus' && drinnen.ort && drinnen.ort.haus === 'gasthaus' && drinnen.betreten, JSON.stringify(drinnen.ort));
  pruefe('Beim Hinausgehen: Ereignis „ort“ mit haus: null', drinnen.ortRaus && drinnen.ortRaus.haus === null && drinnen.ortRaus.vorher === 'gasthaus', JSON.stringify(drinnen.ortRaus));
  pruefe('Im Regen wird die Figur drinnen nicht nass, draußen schon', drinnen.nassDrin < 0.02 && drinnen.nassDraussen > 0.05, `drinnen ${r2(drinnen.nassDrin)}, draußen ${r2(drinnen.nassDraussen)}`);

  // ----- Bestellen, Bezahlen, Trinken (mit Apfel in der Hand) -----
  console.log('\n— Bestellen und Trinken —');
  const zumSchank = () => z(() => {
    const s = window.__spiel, g = s.erweiterungen.gasthaus, h = g.haus, O = g.daten.orte;
    const p = h.welt(O.gastStand.x, O.gastStand.z + 0.55);
    s.setzeFigur(p.x, p.z, O.gastStand.gier + h.dreh);
    let k = null;
    for (let t = 0; t < 4 && k !== 'gasthaus-schank'; t += 0.25) { s.simuliere(0.25); k = s.interaktion.zustand.kandidat ? s.interaktion.zustand.kandidat.id : null; }
    return { kandidat: k, text: s.interaktion.zustand.text, symbol: s.interaktion.symbolVon ? s.interaktion.symbolVon(s.interaktion.zustand.kandidat) : null };
  });
  const amSchank = await zumSchank();
  pruefe('Am Schanktisch: Ziel „Bestellen“', amSchank.kandidat === 'gasthaus-schank' && amSchank.text === 'Bestellen', `${amSchank.text}, Symbol ${amSchank.symbol}`);
  const vorher = await z(() => { const s = window.__spiel; s.aktion('aktion'); for (let t = 0; t < 4 && !document.querySelector('#gasthaus-auswahl:not(.versteckt)'); t += 1 / 30) s.simuliere(1 / 30); return { pf: s.erweiterungen.auftraege.zustand.pf, offen: !!document.querySelector('#gasthaus-auswahl:not(.versteckt)'), knoepfe: [...document.querySelectorAll('#gasthaus-auswahl button')].map((b) => b.textContent) }; });
  pruefe('Das Auswahlfeld des Wirts öffnet sich mit Waren und Preisen', vorher.offen && vorher.knoepfe.length >= 8, vorher.knoepfe.slice(0, 3).join(' | '));
  await seite.locator('#gasthaus-auswahl button').first().dispatchEvent('pointerdown');
  const bestellt = await z(() => {
    const s = window.__spiel, g = s.erweiterungen.gasthaus;
    const pf = s.erweiterungen.auftraege.zustand.pf, handel = window.E.handel.slice(-1)[0] || null;
    let t = 0;
    for (; t < 60 && !g.schank.zustand.bereit; t += 0.5) s.simuliere(0.5);
    return { pf, handel, sek: t, bereit: g.schank.zustand.bereit, ereignisse: window.E.gasthaus.map((e) => e.art) };
  });
  pruefe('Bezahlt mit den Pfennigen des Spiels (Erweiterung „auftraege“), Ereignis „handel“', bestellt.pf === vorher.pf - 1 && bestellt.handel && bestellt.handel.sache === 'bier' && bestellt.handel.wer === 'wirt', `${vorher.pf} → ${bestellt.pf}; ${JSON.stringify(bestellt.handel)}`);
  pruefe('Der Wirt zapft und stellt das Bier auf den Schanktisch', bestellt.bereit === 'bier', `nach ${bestellt.sek} s; ${[...new Set(bestellt.ereignisse)].join(', ')}`);
  const trinken = await z(() => {
    const s = window.__spiel, g = s.erweiterungen.gasthaus, T = s.erweiterungen.tasche;
    s.inventar.nimm('apfel'); if (T) T.nimmInHand('apfel');
    for (let t = 0; t < 2 && s.interaktion.zustand.kandidat?.id !== 'gasthaus-schank'; t += 0.25) s.simuliere(0.25);
    const text = s.interaktion.zustand.text, symbol = s.interaktion.symbolVon ? s.interaktion.symbolVon(s.interaktion.zustand.kandidat) : null;
    const handVorher = T ? T.zustand.hand : null;
    s.aktion('aktion');
    let rand = 0, hand = 0, handFrei = true, n = 0;
    const phasen = [];
    for (let t = 0; t < 15 && s.interaktion.aktiv; t += 1 / 60) {
      s.simuliere(1 / 60);
      const ph = s.interaktion.zustand.phase;
      if (ph && !phasen.includes(ph)) phasen.push(ph);
      if (T && ph && ph !== 'hin' && ph !== 'drehen' && T.zustand.hand) handFrei = false;
      if (ph === 'trinken') { const m = g.schank.messe(); rand = Math.max(rand, m.randMund || 0); hand = Math.max(hand, m.handZiel || 0); n++; }
    }
    s.simuliere(0.3);
    return { text, symbol, handVorher, handNachher: T ? T.zustand.hand : null, handFrei, rand, hand, n, phasen, getrunken: window.E.gasthaus.some((e) => e.art === 'getrunken'), bereit: g.schank.zustand.bereit };
  });
  pruefe('Ziel „Bier trinken“ (Symbol Becher)', trinken.text === 'Bier trinken', `${trinken.text}, ${trinken.symbol}`);
  pruefe('Trinken: Rand des Bechers am Mund (≤ 1,5 cm), Hand an ihrem Ziel (≤ 2,5 cm), Ereignis „getrunken“', trinken.n > 10 && trinken.rand <= 0.015 && trinken.hand <= 0.025 && trinken.getrunken && !trinken.bereit, `Rand ${trinken.rand.toFixed(3)} m, Hand ${trinken.hand.toFixed(3)} m; ${trinken.phasen.join(' → ')}`);
  pruefe('Apfel in der Hand: während des Trinkens weggesteckt, danach wieder in der Hand', trinken.handVorher === 'apfel' && trinken.handFrei && trinken.handNachher === 'apfel', `${trinken.handVorher} → ${trinken.handNachher}`);

  // ----- Ausweichen: Die Figur geht nicht durch die Leute -----
  const stoss = await z(() => {
    const s = window.__spiel, g = s.erweiterungen.gasthaus, h = g.haus;
    if (s.erweiterungen.tasche) s.erweiterungen.tasche.leereHand();
    const p = g.bewegung.personen.get('reisender'), w = h.welt(p.pose.x, p.pose.z + 0.15);
    s.setzeFigur(w.x, w.z, h.dreh);
    s.simuliere(0.3);
    const v = h.welt(p.pose.x, p.pose.z);
    return Math.hypot(s.f.pos.x - v.x, s.f.pos.z - v.z);
  });
  pruefe('Die Figur geht nicht durch die Leute (wird aus dem Reisenden hinausgeschoben)', stoss > 0.4, `${stoss.toFixed(2)} m`);

  // ----- Spielstand -----
  console.log('\n— Spielstand —');
  await zumSchank();
  await z(() => { const s = window.__spiel; s.aktion('aktion'); for (let t = 0; t < 4 && !document.querySelector('#gasthaus-auswahl:not(.versteckt)'); t += 1 / 30) s.simuliere(1 / 30); });
  await seite.locator('#gasthaus-auswahl button').first().dispatchEvent('pointerdown');
  const stand = await z(() => {
    const s = window.__spiel, g = s.erweiterungen.gasthaus, aus = {};
    for (let t = 0; t < 60 && !g.schank.zustand.bereit; t += 0.5) s.simuliere(0.5);
    // Abbruch mitten im Trinken (wie beim Laden): Der Becher kommt zurück auf den Schanktisch, die Bestellung bleibt
    for (let t = 0; t < 2 && s.interaktion.zustand.kandidat?.id !== 'gasthaus-schank'; t += 0.25) s.simuliere(0.25);
    s.aktion('aktion');
    for (let t = 0; t < 8 && s.interaktion.zustand.phase !== 'trinken'; t += 1 / 60) s.simuliere(1 / 60);
    aus.abbruchPhase = s.interaktion.zustand.phase;
    s.simuliere(0.3);
    s.interaktion.abbrechen(); s.simuliere(0.2);
    aus.abbruch = { bereit: g.schank.zustand.bereit, lage: g.schank.messe().lage, aktiv: s.interaktion.aktiv };
    g.tuer.setze(1);
    aus.pf = s.erweiterungen.auftraege.zustand.pf; aus.bereit = g.schank.zustand.bereit; aus.lies = g.lies();
    const code = s.speicher.exportiere(s.standDaten());
    s.neuesSpiel(); s.simuliere(0.5);
    aus.neu = { bereit: g.schank.zustand.bereit, auftrag: g.schank.zustand.auftrag, tuer: g.tuer.zustand.wert, kodex: !!s.erweiterungen.kodex.zustand.frei.gasthaus };
    s.wendeStandAn(s.speicher.importiere(code)); s.simuliere(0.2);
    aus.geladen = { pf: s.erweiterungen.auftraege.zustand.pf, bereit: g.schank.zustand.bereit, tuer: g.tuer.zustand.wert, kodex: !!s.erweiterungen.kodex.zustand.frei.gasthaus };
    // das geladene Bier gleich trinken
    const O = g.daten.orte, h = g.haus, p = h.welt(O.gastStand.x, O.gastStand.z + 0.55);
    s.setzeFigur(p.x, p.z, O.gastStand.gier + h.dreh);
    for (let t = 0; t < 3 && s.interaktion.zustand.kandidat?.id !== 'gasthaus-schank'; t += 0.25) s.simuliere(0.25);
    aus.text = s.interaktion.zustand.text;
    const vor = window.E.gasthaus.filter((e) => e.art === 'getrunken').length;
    s.aktion('aktion');
    for (let t = 0; t < 15 && s.interaktion.aktiv; t += 1 / 30) s.simuliere(1 / 30);
    aus.getrunken = window.E.gasthaus.filter((e) => e.art === 'getrunken').length > vor;
    return aus;
  });
  pruefe('Abbruch mitten im Trinken: Der Becher steht wieder auf dem Schanktisch, die Bestellung bleibt', stand.abbruchPhase === 'trinken' && stand.abbruch.bereit === 'bier' && stand.abbruch.lage === 'frei' && !stand.abbruch.aktiv, `${stand.abbruchPhase}; ${JSON.stringify(stand.abbruch)}`);
  pruefe('Speichern: Tür offen und bezahltes Bier stehen im Spielstand', stand.lies.tuer === 1 && stand.lies.ware === 'bier', JSON.stringify(stand.lies));
  pruefe('Neues Spiel: keine Bestellung, Tür zu', !stand.neu.bereit && !stand.neu.auftrag && stand.neu.tuer === 0, JSON.stringify(stand.neu));
  pruefe('Laden: Bier steht wieder auf dem Schanktisch (ohne zu bezahlen), Tür offen, Pfennige wie gespeichert', stand.geladen.bereit === 'bier' && stand.geladen.tuer === 1 && stand.geladen.pf === stand.pf && stand.geladen.kodex, JSON.stringify(stand.geladen));
  pruefe('Das geladene Bier lässt sich trinken', stand.text === 'Bier trinken' && stand.getrunken, stand.text);

  // ----- Kodex -----
  const kodex = await z(() => {
    const s = window.__spiel, e = s.erweiterungen.kodex, ids = ['gasthaus', 'hauszeichen', 'schanktisch', 'getraenke', 'gefaesse', 'preise', 'herdfeuer', 'riegel', 'hornfenster'];
    return { frei: ids.filter((id) => e.zustand.frei[id]), fehlt: ids.filter((id) => !e.zustand.frei[id]), alle: e.eintraege.length, kaputt: e.pruefeAusloeser ? e.pruefeAusloeser() : [] };
  });
  pruefe('Kodex: alle neun Einträge des Gasthauses sind durch Erleben freigeschaltet', kodex.fehlt.length === 0, `frei: ${kodex.frei.length}; fehlt: ${kodex.fehlt.join(', ')}`);
  pruefe('Kodex: Auslöser aller Einträge gültig (Prüfung des Spiels), Einträge insgesamt ≤ 70', !kodex.kaputt.length && kodex.alle <= 70, `${kodex.alle} Einträge; ${kodex.kaputt.join(', ')}`);

  // ----- Grafikstufen und Bilder -----
  console.log('\n— Grafikstufen und Bilder —');
  fs.mkdirSync(BILDER, { recursive: true });
  const stufen = {};
  for (const name of ['einfach', 'niedrig', 'mittel', 'hoch']) {
    await z((n) => { const s = window.__spiel, g = s.erweiterungen.gasthaus, h = g.haus, p = h.welt(1.0, 1.6); s.qualitaet.setzeModus(n); s.setzeFigur(p.x, p.z, h.dreh - Math.PI / 2); s.kam.zustand.gier = h.dreh - Math.PI / 2; }, name);
    await warte(900);
    stufen[name] = await z(() => { const g = window.__spiel.erweiterungen.gasthaus.zustand; return { leute: g.leute, rauch: g.stufe.rauch, funken: g.stufe.funken, sicht: g.sicht }; });
  }
  pruefe('Grafikstufen: Leute, Rauch und Funken je Stufe wie in der Konfiguration, Innenraum sichtbar', stufen.einfach.leute === 4 && stufen.hoch.leute === 6 && stufen.einfach.funken === 0 && stufen.hoch.funken === 28 && Object.values(stufen).every((q) => q.sicht), JSON.stringify(stufen));
  await z(() => { window.__spiel.qualitaet.setzeModus('mittel'); window.__spiel.tageslauf.setzeStunden(15.5); });
  const aufnahme = async (name, fn, arg) => { await z(fn, arg); await warte(2500); await seite.screenshot({ path: path.join(BILDER, `${name}.jpg`), type: 'jpeg', quality: 78 }); };
  // (Figur an einen Punkt, Blick zu einem Ziel; Kamera hinter der Figur)
  const blick = ([px, pz, zx, zz, neig]) => { const s = window.__spiel, w = Math.atan2(zx - px, zz - pz); s.setzeFigur(px, pz, w); s.kam.zustand.gier = w; s.kam.zustand.neigung = neig; };
  const H = await z(() => { const h = window.__spiel.erweiterungen.gasthaus.haus, M = window.__spiel.DORF.mitte; return { mitte: h.mitte, tuer: h.welt(0, h.masse.Th), vorn: h.welt(4, h.masse.Th + 10), innen: h.welt(1.8, 1.2), schank: h.welt(-1.9, -1.55), strasse: { x: M.x - 2, z: M.z + 12 } }; });
  await aufnahme('1-von-der-dorfstrasse', blick, [H.strasse.x, H.strasse.z, H.tuer.x, H.tuer.z, -0.04]);
  await aufnahme('2-vorplatz', blick, [H.vorn.x, H.vorn.z, H.mitte.x, H.mitte.z, -0.05]);
  await aufnahme('3-gastraum', blick, [H.innen.x, H.innen.z, H.schank.x, H.schank.z, -0.12]);
  // Übersicht von oben (eigene Kamera, ein Bild direkt aus dem Renderer)
  const oben = await z(() => {
    const s = window.__spiel, h = s.erweiterungen.gasthaus.haus, M = s.DORF.mitte, cam = s.kam.kamera.clone();
    cam.position.set(M.x - 6, h.y0 + 46, M.z + 38); cam.lookAt(M.x - 14, h.y0, M.z + 3); cam.updateMatrixWorld(true);
    s.renderer.render(s.szene, cam);
    return s.renderer.domElement.toDataURL('image/jpeg', 0.8);
  });
  fs.writeFileSync(path.join(BILDER, '4-uebersicht.jpg'), Buffer.from(oben.split(',')[1], 'base64'));
  pruefe('Bildschirmaufnahmen gespeichert (gasthaus/vorschau/einbau/)', fs.readdirSync(BILDER).filter((n) => n.endsWith('.jpg')).length >= 4);
  pruefe('Keine Fehler in der Konsole während des ganzen Tests', !fehler.length, fehler.slice(0, 3).join(' | '));
  pruefe('Kein Abruf von fremden Servern', !fremd.length, fremd.slice(0, 3).join(', '));
  await browser.close(); browser = null;
  server.kill(); server = null;

  // ---------------------------------------------------------------- 5. Tests des Spiels in der Kopie (wahlweise)
  const wahl = (process.env.EINBAU_SPIELTESTS || '').trim();
  if (wahl) {
    console.log('\n— Tests des Spiels in der Kopie —');
    const alle = fs.readdirSync(path.join(KOPIE, 'tests')).filter((n) => /^(stufe|x-).*\.mjs$/.test(n)).map((n) => n.replace(/\.mjs$/, ''));
    const namen = wahl === 'alle' ? alle : wahl.split(',').map((n) => n.trim()).filter((n) => alle.includes(n));
    werte.spieltests = {};
    // Ein Test des Spiels in einem Ordner; Ergebnis: bestanden?, Schlusszeile, Fehlerzeilen, Dauer
    const spieltest = (ordner, n) => {
      const t1 = Date.now();
      const lauf = spawnSync(process.execPath, [path.join('tests', `${n}.mjs`)], { cwd: ordner, encoding: 'utf8', env: { ...process.env, TEST_PORT: PORT }, timeout: 40 * 60 * 1000 });
      const zeilen = `${lauf.stdout || ''}`.split('\n');
      const schluss = (zeilen.filter((l) => /Prüfungen bestanden|bestanden|gescheitert/.test(l)).pop() || '').trim();
      const fehlerZeilen = zeilen.filter((l) => /^FEHLER/.test(l.trim())).map((l) => l.trim().slice(0, 220));
      return { ok: lauf.status === 0, sek: Math.round((Date.now() - t1) / 1000), schluss, fehler: fehlerZeilen };
    };
    // Vergleich: Scheitert ein Test, läuft er noch einmal in einer Kopie ohne Gasthaus (derselbe Stand)
    let ROH = null;
    const ohneGasthaus = () => {
      if (ROH) return ROH;
      ROH = fs.mkdtempSync(path.join(os.tmpdir(), 'gasthaus-ohne-'));
      execSync(`git archive --format=tar ${STAND} | tar -x -C "${ROH}"`, { cwd: WURZEL, shell: '/bin/bash' });
      fs.symlinkSync(path.join(WURZEL, 'node_modules'), path.join(ROH, 'node_modules'), 'dir');
      spawnSync(process.execPath, ['werkzeuge/nachweise.mjs'], { cwd: ROH });
      spawnSync(process.execPath, ['node_modules/vite/bin/vite.js', 'build'], { cwd: ROH });
      return ROH;
    };
    try {
      for (const n of namen) {
        const mit = spieltest(KOPIE, n);
        let info = `${mit.schluss} (${mit.sek} s)`;
        if (!mit.ok && !process.env.EINBAU_OHNE_VERGLEICH) {
          const ohne = spieltest(ohneGasthaus(), n);
          mit.ohne = ohne;
          // (gleiche Fehlerzeilen ohne Gasthaus: Der Fehler liegt nicht am Gasthaus)
          const nurMit = mit.fehler.filter((l) => !ohne.fehler.includes(l));
          mit.nurMitGasthaus = nurMit;
          info += `; ohne Gasthaus: ${ohne.ok ? 'bestanden' : ohne.schluss}; nur mit Gasthaus gescheitert: ${nurMit.length ? nurMit.join(' | ') : 'nichts'}`;
          werte.spieltests[n] = mit;
          pruefe(`Test des Spiels: ${n} (Fehler, die nur mit Gasthaus auftreten)`, !nurMit.length, info);
        } else {
          werte.spieltests[n] = mit;
          pruefe(`Test des Spiels: ${n}`, mit.ok, `${info}${mit.fehler.length ? ` ${mit.fehler.slice(0, 4).join(' | ')}` : ''}`);
        }
      }
    } finally {
      if (ROH && !process.env.EINBAU_BEHALTEN) fs.rmSync(ROH, { recursive: true, force: true });
    }
  }
} catch (f) {
  abbruch = f;
  console.log(`\nABBRUCH: ${f && f.stack ? f.stack : f}`);
} finally {
  if (browser) await browser.close().catch(() => {});
  if (server) server.kill();
  if (process.env.EINBAU_BEHALTEN) console.log(`Kopie bleibt stehen: ${KOPIE}`);
  else fs.rmSync(KOPIE, { recursive: true, force: true });
}
werte.dauerSek = Math.round((Date.now() - BEGINN) / 1000);
const gescheitert = ergebnisse.filter((e) => !e.ok);
fs.writeFileSync(path.join(HIER, 'einbau-ergebnis.json'), JSON.stringify({ zeit: new Date().toISOString(), stand: STAND, kennung, werte, abbruch: abbruch ? String(abbruch) : null, ergebnisse }, null, 1));
console.log(`\n${ergebnisse.length - gescheitert.length} von ${ergebnisse.length} Prüfungen bestanden${abbruch ? ' (abgebrochen)' : ''}. Dauer ${werte.dauerSek} s.`);
process.exit(gescheitert.length || abbruch ? 1 : 0);
