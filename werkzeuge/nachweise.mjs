// Nachweise externer Dateien (Experiment).
// Quelle der Wahrheit: quellen/nachweise/*.json (je Datei ein Feld von Einträgen):
//   { "datei": "texturen/wiese_farbe.jpg" (Pfad unter public/medien/; ein * am Ende steht für mehrere Dateien),
//     "titel", "urheber", "quelle" (Adresse), "lizenz", "lizenzAdresse", "abruf" (JJJJ-MM-TT),
//     "nennung" (true, wenn die Lizenz eine Namensnennung verlangt), "bearbeitung" (wahlweise) }
// Das Werkzeug führt sie zusammen, schreibt public/medien/nachweise.json (für die Seite „Über das Spiel“) und
// CREDITS.md. Mit --pruefe wird nichts geschrieben: Es scheitert, wenn eine Datei unter public/medien/ keinen
// Nachweis hat, ein Nachweis auf keine Datei passt, Pflichtangaben fehlen oder die erzeugten Dateien veraltet sind.
// Mit --wurzel <verzeichnis> lässt sich ein anderes Projektverzeichnis prüfen (für Tests).
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const args = process.argv.slice(2);
const pruefe = args.includes('--pruefe');
const wi = args.indexOf('--wurzel');
const WURZEL = wi >= 0 ? path.resolve(args[wi + 1]) : path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const MEDIEN = path.join(WURZEL, 'public', 'medien'), QUELLEN = path.join(WURZEL, 'quellen', 'nachweise');
const ZIEL_JSON = path.join(MEDIEN, 'nachweise.json'), ZIEL_MD = path.join(WURZEL, 'CREDITS.md');
const PFLICHT = ['datei', 'titel', 'urheber', 'quelle', 'lizenz', 'abruf'];

function dateienUnter(verzeichnis, basis = verzeichnis) {
  if (!fs.existsSync(verzeichnis)) return [];
  return fs.readdirSync(verzeichnis, { withFileTypes: true }).flatMap((e) => {
    const p = path.join(verzeichnis, e.name);
    return e.isDirectory() ? dateienUnter(p, basis) : [path.relative(basis, p).split(path.sep).join('/')];
  });
}
const fehler = [];
const eintraege = [];
for (const name of fs.existsSync(QUELLEN) ? fs.readdirSync(QUELLEN).filter((n) => n.endsWith('.json')).sort() : []) {
  let liste;
  try { liste = JSON.parse(fs.readFileSync(path.join(QUELLEN, name), 'utf8')); }
  catch (f) { fehler.push(`${name}: nicht lesbar (${f.message})`); continue; }
  if (!Array.isArray(liste)) { fehler.push(`${name}: erwartet wird ein Feld von Einträgen`); continue; }
  for (const e of liste) {
    for (const k of PFLICHT) if (!e[k] || typeof e[k] !== 'string') fehler.push(`${name}: Eintrag „${e.datei || '?'}“ ohne Angabe „${k}“`);
    if (e.abruf && !/^\d{4}-\d{2}-\d{2}$/.test(e.abruf)) fehler.push(`${name}: „${e.datei}“: Abrufdatum nicht im Format JJJJ-MM-TT`);
    eintraege.push({ ...e, fragment: name });
  }
}
const passt = (muster, datei) => (muster.endsWith('*') ? datei.startsWith(muster.slice(0, -1)) : muster === datei);
const dateien = dateienUnter(MEDIEN).filter((d) => d !== 'nachweise.json').sort();
for (const d of dateien) if (!eintraege.some((e) => e.datei && passt(e.datei, d))) fehler.push(`Datei ohne Nachweis: public/medien/${d}`);
for (const e of eintraege) if (e.datei && !dateien.some((d) => passt(e.datei, d))) fehler.push(`Nachweis ohne Datei: ${e.datei} (${e.fragment})`);

eintraege.sort((a, b) => String(a.datei).localeCompare(String(b.datei)));
const json = `${JSON.stringify(eintraege.map(({ fragment, ...e }) => e), null, 1)}\n`;
const zelle = (t) => String(t ?? '').replace(/\|/g, '\\|').replace(/\n/g, ' ');
const md = `# Nachweise externer Dateien

Alle externen Dateien liegen im Repository unter \`public/medien/\`. Zur Laufzeit wird nichts von fremden Servern geladen.
Diese Datei wird erzeugt (\`npm run nachweise\`); die Angaben stehen in \`quellen/nachweise/\`.

| Datei | Titel | Urheber | Quelle | Lizenz | Abruf | Bearbeitung |
| --- | --- | --- | --- | --- | --- | --- |
${eintraege.map((e) => `| \`${zelle(e.datei)}\` | ${zelle(e.titel)} | ${zelle(e.urheber)} | ${zelle(e.quelle)} | ${e.lizenzAdresse ? `[${zelle(e.lizenz)}](${e.lizenzAdresse})` : zelle(e.lizenz)} | ${zelle(e.abruf)} | ${zelle(e.bearbeitung || '')} |`).join('\n') || '| (noch keine) | | | | | | |'}
`;
if (pruefe) {
  const lies = (p) => (fs.existsSync(p) ? fs.readFileSync(p, 'utf8') : null);
  if (lies(ZIEL_JSON) !== json) fehler.push('public/medien/nachweise.json ist veraltet (npm run nachweise)');
  if (lies(ZIEL_MD) !== md) fehler.push('CREDITS.md ist veraltet (npm run nachweise)');
} else if (!fehler.length) {
  fs.mkdirSync(MEDIEN, { recursive: true });
  fs.writeFileSync(ZIEL_JSON, json); fs.writeFileSync(ZIEL_MD, md);
}
if (fehler.length) { console.error(`Nachweise: ${fehler.length} Fehler\n - ${fehler.join('\n - ')}`); process.exit(1); }
console.log(`Nachweise: ${eintraege.length} Einträge für ${dateien.length} Dateien${pruefe ? ' geprüft' : ' geschrieben'}.`);
