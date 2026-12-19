// Liest die Tonfolge aus den LilyPond-Dateien der Quelle (quellen/musik/*.ly, dort vom Werkzeug der Quelle aus den
// gabc-Umschriften erzeugt) und schreibt sie nach src/daten/musik.js. Es wird nichts ergänzt und nichts verändert:
// je Note Tonhöhe (MIDI-Nummer in der notierten Lage) und Länge (Viertel = einfach, Halbe = gedehnt, als „+“), dazu
// die Gliederungsstriche als Atempausen (k = Viertelstrich, m = halber Strich, g = Doppelstrich).
// Mega-Auftrag N5: Stücke ohne LilyPond-Datei (aus dem GregoBase-Abzug, siehe quellen/musik/LIESMICH.md) liest das
// Werkzeug direkt aus der gabc-Umschrift (Schlüssel, Vorzeichen, Punkte, Striche wie das Werkzeug der ersten Quelle; bei
// allen Stücken mit beiden Dateien prüft es, dass beide Wege dieselbe Tonfolge ergeben, sonst bricht es ab).
// Dazu die Silben des lateinischen Texts aus der gabc-Umschrift derselben Quelle
// (public/medien/musik/*.gabc; dort steht jede Silbe mit ihren Noten): Die erste Note jeder Silbe trägt ein „^“, die
// Silben stehen in derselben Folge in „silben“; „text“ ist der ganze Text. Die Zuordnung geht über die Zahl der Noten
// je Silbe; stimmt die Summe nicht mit den Noten der LilyPond-Datei überein, bricht das Werkzeug ab.
// Aufruf: node werkzeuge/musik/ly-zu-daten.mjs            (schreibt src/daten/musik.js)
//         node werkzeuge/musik/ly-zu-daten.mjs --pruefe   (meldet, ob die Datendatei zu den Quellen passt; Rückgabewert 1 sonst)
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const WURZEL = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const ZIEL = path.join(WURZEL, 'src/daten/musik.js');
// Angaben zu den Stücken: nur, was die Quelle selbst nennt (Dateikopf der gabc-Datei, ATTRIBUTION.md der Quelle);
// alter: Angabe des Graduale Romanum im Dateikopf („commentary“, Jahrhundert der ältesten Handschrift) bzw. der
// Recherche (experiment/notizen/choral-recherche.md); deutsch: knappe eigene Übersetzung der ersten Worte
const STUECKE = [
  { id: 'salveRegina', datei: 'salve-regina.ly', titel: 'Salve Regina', art: 'Antiphon, 1. Modus', fundstelle: 'GregoBase 2715 (Umschrift Andrew Hinkley) nach Liber Usualis 1961, S. 276', alter: '11. Jh. (allgemeiner Kenntnisstand, ungeprüft)', deutsch: 'Sei gegrüßt, Königin, Mutter der Barmherzigkeit' },
  { id: 'aspergesII', datei: 'asperges-ii.ly', titel: 'Asperges me II', art: 'Antiphon zur Besprengung, 4. Modus', fundstelle: 'GregoBase 142 (Umschrift Andrew Hinkley) nach Graduale Romanum 1961, S. 4*', alter: '12. Jh. (Angabe des Graduale)', deutsch: 'Besprenge mich, Herr, mit Ysop, so werde ich rein' },
  { id: 'vidiAquam', datei: 'vidi-aquam.ly', titel: 'Vidi aquam', art: 'Antiphon zur Besprengung in der Osterzeit, 8. Modus', fundstelle: 'GregoBase 958 (Umschrift Andrew Hinkley) nach Graduale Romanum 1961, S. 2*', alter: '10. Jh. (Angabe des Graduale)', deutsch: 'Ich sah Wasser aus dem Tempel strömen' },
  { id: 'kyrieI', datei: 'kyrie-i.ly', titel: 'Kyrie I (Lux et origo)', art: 'Kyrie, 8. Modus', fundstelle: 'GregoBase 1143 (Umschrift Andrew Hinkley) nach Graduale Romanum 1961, S. 4*', alter: '10. Jh. (Angabe des Graduale)', deutsch: 'Herr, erbarme dich' },
  { id: 'gloriaI', datei: 'gloria-i.ly', titel: 'Gloria I', art: 'Gloria, 4. Modus', fundstelle: 'GregoBase 2980 (Umschrift Andrew Hinkley) nach Graduale Romanum 1961, S. 5*', alter: '10. Jh. (Angabe des Graduale)', deutsch: 'Ehre sei Gott in der Höhe' },
  { id: 'sanctusI', datei: 'sanctus-i.ly', titel: 'Sanctus I', art: 'Sanctus, 4. Modus', fundstelle: 'GregoBase 300 (Umschrift Andrew Hinkley) nach Graduale Romanum 1961, S. 6*', alter: '10. Jh. (Angabe des Graduale)', deutsch: 'Heilig, heilig, heilig' },
  { id: 'agnusI', datei: 'agnus-i.ly', titel: 'Agnus Dei I', art: 'Agnus Dei, 4. Modus', fundstelle: 'GregoBase 2977 (Umschrift Andrew Hinkley) nach Graduale Romanum 1961, S. 7*', alter: '10. Jh. (Angabe des Graduale)', deutsch: 'Lamm Gottes, du nimmst hinweg die Sünden der Welt' },
  { id: 'kyrieIX', datei: 'kyrie-ix.ly', titel: 'Kyrie IX (Cum jubilo)', art: 'Kyrie, 1. Modus', fundstelle: 'GregoBase 2976 (Umschrift Andrew Hinkley) nach Graduale Romanum 1961, S. 32*', alter: '12. Jh. (Angabe des Graduale)', deutsch: 'Herr, erbarme dich' },
  { id: 'gloriaIX', datei: 'gloria-ix.ly', titel: 'Gloria IX', art: 'Gloria, 7. Modus', fundstelle: 'GregoBase 2771 (Umschrift Andrew Hinkley) nach Graduale Romanum 1961, S. 32*', alter: '11. Jh. (Angabe des Graduale)', deutsch: 'Ehre sei Gott in der Höhe' },
  { id: 'gloriaXI', datei: 'gloria-xi.ly', titel: 'Gloria XI', art: 'Gloria, 2. Modus', fundstelle: 'GregoBase 303 (Umschrift Andrew Hinkley) nach Graduale Romanum 1961, S. 39*', alter: '10. Jh. (Angabe des Graduale)', deutsch: 'Ehre sei Gott in der Höhe' },
  { id: 'sanctusXI', datei: 'sanctus-xi.ly', titel: 'Sanctus XI', art: 'Sanctus, 2. Modus', fundstelle: 'GregoBase 1106 (Umschrift Andrew Hinkley) nach Graduale Romanum 1961, S. 40*', alter: '11. Jh. (Angabe des Graduale)', deutsch: 'Heilig, heilig, heilig' },
  { id: 'almaRedemptoris', datei: 'alma.ly', titel: 'Alma Redemptoris Mater', art: 'Antiphon, 5. Modus', fundstelle: 'GregoBase 2238 (Umschrift Andrew Hinkley) nach Liber Usualis 1961, S. 273', alter: 'spätes 11. bis 12. Jh. (Hartker-Antiphonar; umstritten)', deutsch: 'Erhabene Mutter des Erlösers' },
  { id: 'aveRegina', datei: 'ave-regina.ly', titel: 'Ave Regina caelorum', art: 'Antiphon, 6. Modus', fundstelle: 'GregoBase 2602 (Umschrift Andrew Hinkley) nach Liber Usualis 1961, S. 274', alter: '12. Jh. (Text; Melodie dieser Fassung ungeprüft)', deutsch: 'Sei gegrüßt, Königin der Himmel' },
  { id: 'reginaCaeli', datei: 'regina-caeli.ly', titel: 'Regina caeli', art: 'Antiphon, 6. Modus', fundstelle: 'GregoBase 1976 (Umschrift Andrew Hinkley) nach Liber Usualis 1961, S. 275', alter: 'um 1200 (Text; Melodie dieser Fassung ungeprüft)', deutsch: 'Freu dich, du Himmelskönigin, Halleluja' },
  // aus dem GregoBase-Abzug (bacor/gregobasecorpus, CC0), nur gabc
  { id: 'alleluiaPascha', gabc: 'alleluia-pascha.gabc', titel: 'Alleluia Pascha nostrum', art: 'Alleluia, 7. Modus', fundstelle: 'GregoBase 761 (Umschrift Andrew Hinkley) nach Graduale Romanum 1961, S. 242', alter: 'Ostermesse des alten Kernbestands (ältester Beleg ungeprüft)', deutsch: 'Halleluja. Unser Osterlamm ist geopfert, Christus' },
  { id: 'terraTremuit', gabc: 'terra-tremuit.gabc', titel: 'Terra tremuit', art: 'Offertorium, 4. Modus', fundstelle: 'GregoBase 725 (Umschrift Andrew Hinkley) nach Graduale Romanum 1961, S. 243', alter: 'Ostermesse des alten Kernbestands (ältester Beleg ungeprüft)', deutsch: 'Die Erde bebte und wurde still, als Gott sich erhob' },
  { id: 'veniCreator', gabc: 'veni-creator.gabc', titel: 'Veni Creator Spiritus', art: 'Hymnus, 8. Modus', fundstelle: 'GregoBase 2923 (Umschrift Andrew Hinkley) nach Graduale Romanum 1961, S. 150*', alter: 'Handschriften ab dem 10. Jh. (Verfasser umstritten)', deutsch: 'Komm, Schöpfer Geist' },
  { id: 'aveMarisStella', gabc: 'ave-maris-stella.gabc', titel: 'Ave maris stella', art: 'Hymnus, 1. Modus', fundstelle: 'GregoBase 2232 (Umschrift Andrew Hinkley) nach Liber Usualis 1961, S. 1259', alter: '9./10. Jh. (Nachtrag in St. Gallen, Cod. 95; Melodie dieser Fassung ungeprüft)', deutsch: 'Meerstern, sei gegrüßt' },
];
const STUFE = { c: 0, d: 2, e: 4, f: 5, g: 7, a: 9, b: 11 };
const PAUSE = { "'": 'k', ',': 'k', '|': 'm', '||': 'g', '|.': 'g' };

// Silben der gabc-Umschrift: „Sal(gf) ve(fg)“ … je Silbe Text und Zahl der Noten (Tonhöhen a bis m; Schlüssel,
// Striche, Vorzeichen, Kustoden und Zusätze in eckigen Klammern zählen nicht). Eine Silbe ohne Text setzt die vorige fort; „wort“: ob die
// Silbe ein Wort beginnt (Leerzeichen davor).
const TONSTUFEN = [0, 2, 4, 5, 7, 9, 11];
// Tonfolge direkt aus der gabc-Umschrift, in derselben Form wie aus der LilyPond-Datei (mit „^“ am Silbenanfang):
// Schlüssel cN/fN (C bzw. F auf Linie N; mit „b“: b für die ganze Stufe), Vorzeichen „x“ (b) und „y“ (Auflösung) bis zum
// nächsten Strich, „.“ = gedehnt („..“ nach zwei Noten: beide), Striche „,“ → k, „;“ und „:“ → m, „::“ → g
export function gabcToene(datei) {
  const t = fs.readFileSync(datei, 'utf8'), k = t.slice(t.indexOf('%%') + 2);
  let clef = { art: 'c', linie: 4, b: null }, b = null, stern = false;
  const aus = [], silben = [], woerter = [];
  const ton = (i) => {
    const basis = 1 + 2 * clef.linie, d = i - basis + (clef.art === 'f' ? 3 : 0), okt = Math.floor(d / 7), st = ((d % 7) + 7) % 7;
    const flach = (b !== null && i === b) || (clef.b !== null && (((i - clef.b) % 7) + 7) % 7 === 0);
    return (clef.art === 'f' ? 60 : 72) + 12 * okt + TONSTUFEN[st] - (flach ? 1 : 0);
  };
  for (const m of k.matchAll(/([^()]*)\(([^)]*)\)/g)) {
    const roh = m[1], n = m[2].replace(/\[[^\]]*\]/g, ''), tt = n.trim();
    const text = roh.replace(/<[^>]*>/g, '').replace(/[{}]/g, '').trim();
    const cl = tt.match(/^([cf])(b?)([1-5])$/);
    if (cl) { const linie = +cl[3], basis = 1 + 2 * linie, bi = cl[2] ? basis + (cl[1] === 'c' ? 6 : 2) : null; clef = { art: cl[1], linie, b: bi === null ? null : ((bi % 7) + 7) % 7 }; b = null; continue; }
    if (/^(::|:\??|;\d?|,\d?|`)$/.test(tt) || /^[:;]/.test(tt)) { aus.push(tt.startsWith('::') ? 'g' : tt.startsWith(':') || tt.startsWith(';') ? 'm' : 'k'); b = null; if (text.includes('*')) stern = true; continue; }
    const noten = [];
    for (let i = 0; i < n.length; i++) {
      const c = n[i];
      if (!/[a-mA-M]/.test(c)) { if (c === '.') { if (n[i + 1] === '.') { for (const q of noten.slice(-2)) q.lang = true; i++; } else if (noten.length) noten[noten.length - 1].lang = true; } continue; }
      const nach = n[i + 1], idx = c.toLowerCase().charCodeAt(0) - 97;
      if (nach === 'x') { b = idx; i++; continue; }
      if (nach === 'y') { if (b === idx) b = null; i++; continue; }
      if (nach === '#' || nach === '+') { i++; continue; }
      noten.push({ midi: ton(idx), lang: false });
    }
    if (!noten.length) { if (text.includes('*')) stern = true; continue; }
    // (Silbe ohne Text setzt die vorige fort; ein Sternchen ohne eigene Noten gilt für die nächste Silbe)
    const neu = !!text || !silben.length;
    noten.forEach((q, j) => aus.push(`${neu && j === 0 ? '^' : ''}${q.midi}${q.lang ? '+' : ''}`));
    if (neu) { silben.push((stern ? '*' : '') + text); woerter.push(/^\s/.test(roh) || !woerter.length); stern = false; }
  }
  return { toene: aus.join(' '), silben, woerter };
}
export function gabcSilben(datei) {
  const t = fs.readFileSync(datei, 'utf8');
  const koerper = t.slice(t.indexOf('%%') + 2);
  const aus = [];
  for (const m of koerper.matchAll(/([^()]*)\(([^)]*)\)/g)) {
    // (Vorzeichen „ix“, „iy“, „i#“ und Kustos „i+“ sind keine Noten)
    const roh = m[1], noten = m[2].replace(/\[[^\]]*\]/g, '').replace(/[a-mA-M][xy#+]/g, '');
    if (/^[cf]b?[1-5]$/.test(noten.trim())) continue;
    const n = (noten.match(/[a-mA-M]/g) || []).length;
    const text = roh.replace(/<[^>]*>/g, '').replace(/[{}]/g, '').trim();
    if (!n) continue;
    if (!text && aus.length) { aus[aus.length - 1].n += n; continue; }
    aus.push({ text, n, wort: /^\s/.test(roh) || !aus.length });
  }
  return aus;
}

// Noten, Striche und Silbenanfänge (eine Note außerhalb eines Melismas beginnt eine Silbe)
export function liesMitSilben(datei, gabc = null) {
  const text = fs.readFileSync(datei, 'utf8').replace(/%.*$/gm, '');
  const koerper = text.slice(text.indexOf('\\chantMusic'), text.indexOf('\\lyricmode') > 0 ? text.indexOf('\\lyricmode') : undefined);
  const aus = [];
  let imMelisma = false;
  // (Vorzeichen in Klammern oder erzwungen: „b'!4“, „b'?4“ — bis Mega-Auftrag N5 fielen solche Noten heraus)
  for (const m of koerper.matchAll(/\\bar\s+"([^"]*)"|\\melismaEnd|\\melisma|(?<![\\a-zA-Z])([a-g])(es|is)?('+|,+)?[!?]?([1248])(?![0-9a-zA-Z])/g)) {
    if (m[0] === '\\melisma') { imMelisma = true; continue; }
    if (m[0] === '\\melismaEnd') { imMelisma = false; continue; }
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
  void imMelisma;
  if (!gabc || !fs.existsSync(gabc)) return { toene: aus.join(' '), silben: [], woerter: [] };
  // Silbenanfänge nach der Notenzahl je Silbe der gabc-Umschrift
  const sil = gabcSilben(gabc), noten = aus.filter((q) => /^\d/.test(q)).length, summe = sil.reduce((a, q) => a + q.n, 0);
  if (summe !== noten) throw new Error(`${path.basename(datei)}: ${noten} Noten, die gabc-Umschrift zählt ${summe}`);
  let k = 0, rest = 0;
  for (let i = 0; i < aus.length; i++) {
    if (!/^\d/.test(aus[i])) continue;
    if (rest === 0) { aus[i] = `^${aus[i]}`; rest = sil[k++].n; }
    rest--;
  }
  return { toene: aus.join(' '), silben: sil.map((q) => q.text), woerter: sil.map((q) => q.wort) };
}
// (ältere Form ohne Silbenzeichen, für Prüfungen der Tonfolge)
export function lies(datei) { return liesMitSilben(datei).toene.replace(/\^/g, ''); }

// ganzer Text aus den Silben (eine Silbe mit Leerzeichen davor beginnt ein Wort)
const textAus = (silben, woerter) => silben.map((q, i) => (i && woerter[i] ? ' ' : '') + q).join('').replace(/\s+/g, ' ').trim();
const gabcVon = (s) => path.join(WURZEL, 'public/medien/musik', s.gabc || s.datei.replace(/\.ly$/, '.gabc'));
// Tonfolge eines Stücks: aus der LilyPond-Datei (mit Gegenprobe aus der gabc-Umschrift) oder nur aus der gabc-Umschrift
function stueck(s) {
  const g = gabcToene(gabcVon(s));
  if (!s.datei) return g;
  const r = liesMitSilben(path.join(WURZEL, 'quellen/musik', s.datei), gabcVon(s));
  if (r.toene.replace(/\^/g, '') !== g.toene.replace(/\^/g, '')) throw new Error(`${s.id}: LilyPond-Datei und gabc-Umschrift ergeben verschiedene Tonfolgen`);
  return r;
}

const esc = (s) => s.replace(/\\/g, '\\\\').replace(/'/g, "\\'");
function erzeuge() {
  const teile = STUECKE.map((s) => {
    const { toene, silben, woerter } = stueck(s);
    return `  ${s.id}: {\n    titel: '${esc(s.titel)}', art: '${esc(s.art)}', alter: '${esc(s.alter)}',\n    fundstelle: '${esc(s.fundstelle)}',\n    quelle: '${s.datei ? `quellen/musik/${s.datei}` : `public/medien/musik/${s.gabc}`}', deutsch: '${esc(s.deutsch)}',\n    text: '${esc(textAus(silben, woerter))}',\n    silben: [${silben.map((q) => `'${esc(q)}'`).join(', ')}],\n    toene: '${toene}',\n  },`;
  });
  return `// Melodien (Etappe E11, Mega-Auftrag N5). ERZEUGT von werkzeuge/musik/ly-zu-daten.mjs aus quellen/musik/*.ly: nicht von Hand ändern.\n// Herkunft, Lizenz (CC0) und Fundstellen: quellen/musik/LIESMICH.md. toene: MIDI-Nummern in der notierten Lage,\n// „+“ = gedehnter Ton, „^“ = erste Note einer Silbe, k/m/g = Atempause am Viertelstrich, halben Strich und Doppelstrich;\n// silben: der lateinische Text Silbe für Silbe (je „^“ eine), text: der ganze Text, alter: Datierung mit Quellenstatus.\nexport const STUECKE = {\n${teile.join('\n')}\n};\n`;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const soll = erzeuge();
  if (process.argv.includes('--pruefe')) {
    const ist = fs.existsSync(ZIEL) ? fs.readFileSync(ZIEL, 'utf8') : '';
    console.log(ist === soll ? 'Musikdaten: stimmen mit den Quellen überein.' : 'Musikdaten: weichen von den Quellen ab (werkzeuge/musik/ly-zu-daten.mjs ausführen).');
    process.exit(ist === soll ? 0 : 1);
  }
  fs.writeFileSync(ZIEL, soll);
  console.log(`geschrieben: ${path.relative(WURZEL, ZIEL)} (${STUECKE.map((s) => { const r = stueck(s); return `${s.id}: ${r.toene.split(' ').filter((t) => /^\^?\d/.test(t)).length} Töne, ${r.silben.length} Silben`; }).join(', ')})`);
}
