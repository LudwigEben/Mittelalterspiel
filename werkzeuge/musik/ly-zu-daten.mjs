// Liest die Tonfolge aus den LilyPond-Dateien der Quelle (quellen/musik/*.ly, dort vom Werkzeug der Quelle aus den
// gabc-Umschriften erzeugt) und schreibt sie nach src/daten/musik.js. Es wird nichts ergänzt und nichts verändert:
// je Note Tonhöhe (MIDI-Nummer in der notierten Lage) und Länge (Viertel = einfach, Halbe = gedehnt, als „+“), dazu
// die Gliederungsstriche als Atempausen (k = Viertelstrich, m = halber Strich, g = Doppelstrich).
// Aufruf: node werkzeuge/musik/ly-zu-daten.mjs            (schreibt src/daten/musik.js)
//         node werkzeuge/musik/ly-zu-daten.mjs --pruefe   (meldet, ob die Datendatei zu den Quellen passt; Rückgabewert 1 sonst)
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const WURZEL = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const ZIEL = path.join(WURZEL, 'src/daten/musik.js');
// Angaben zu den Stücken: nur, was die Quelle selbst nennt (Dateikopf der gabc-Datei, ATTRIBUTION.md)
const STUECKE = [
  { id: 'salveRegina', datei: 'salve-regina.ly', titel: 'Salve Regina', art: 'Antiphon, 1. Modus', fundstelle: 'GregoBase 2715 (Umschrift Andrew Hinkley) nach Liber Usualis 1961, S. 276' },
];
const STUFE = { c: 0, d: 2, e: 4, f: 5, g: 7, a: 9, b: 11 };
const PAUSE = { "'": 'k', ',': 'k', '|': 'm', '||': 'g', '|.': 'g' };

export function lies(datei) {
  const text = fs.readFileSync(datei, 'utf8').replace(/%.*$/gm, '');
  const koerper = text.slice(text.indexOf('\\chantMusic'));
  const aus = [];
  for (const m of koerper.matchAll(/\\bar\s+"([^"]*)"|(?<![\\a-zA-Z])([a-g])(es|is)?('+|,+)?([1248])(?![0-9a-zA-Z])/g)) {
    if (m[1] !== undefined) {
      const p = PAUSE[m[1]];
      if (!p) throw new Error(`Unbekannter Strich: ${m[1]}`);
      aus.push(p);
      continue;
    }
    if (m[5] !== '4' && m[5] !== '2') throw new Error(`Unerwartete Notenlänge: ${m[0]}`);
    const okt = m[4] ? (m[4][0] === "'" ? m[4].length : -m[4].length) : 0;
    aus.push(`${48 + STUFE[m[2]] + (m[3] === 'es' ? -1 : m[3] === 'is' ? 1 : 0) + 12 * okt}${m[5] === '2' ? '+' : ''}`);
  }
  return aus.join(' ');
}

function erzeuge() {
  const teile = STUECKE.map((s) => {
    const toene = lies(path.join(WURZEL, 'quellen/musik', s.datei));
    return `  ${s.id}: {\n    titel: '${s.titel}', art: '${s.art}',\n    fundstelle: '${s.fundstelle}',\n    quelle: 'quellen/musik/${s.datei}',\n    toene: '${toene}',\n  },`;
  });
  return `// Melodien (Etappe E11). ERZEUGT von werkzeuge/musik/ly-zu-daten.mjs aus quellen/musik/*.ly: nicht von Hand ändern.\n// Herkunft, Lizenz (CC0) und Fundstellen: quellen/musik/LIESMICH.md. toene: MIDI-Nummern in der notierten Lage,\n// „+“ = gedehnter Ton, k/m/g = Atempause am Viertelstrich, halben Strich und Doppelstrich.\nexport const STUECKE = {\n${teile.join('\n')}\n};\n`;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const soll = erzeuge();
  if (process.argv.includes('--pruefe')) {
    const ist = fs.existsSync(ZIEL) ? fs.readFileSync(ZIEL, 'utf8') : '';
    console.log(ist === soll ? 'Musikdaten: stimmen mit den Quellen überein.' : 'Musikdaten: weichen von den Quellen ab (werkzeuge/musik/ly-zu-daten.mjs ausführen).');
    process.exit(ist === soll ? 0 : 1);
  }
  fs.writeFileSync(ZIEL, soll);
  console.log(`geschrieben: ${path.relative(WURZEL, ZIEL)} (${STUECKE.map((s) => `${s.id}: ${lies(path.join(WURZEL, 'quellen/musik', s.datei)).split(' ').filter((t) => /^\d/.test(t)).length} Töne`).join(', ')})`);
}
