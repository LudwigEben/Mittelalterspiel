// Setzt die PDF der Standbilder (Etappe G1) aus einer HTML-Seite mit Playwright: Titelseite, je Ansicht Tag und Abend,
// Abweichungstabelle, Fundstellen, Zahlen, Prüfdurchgänge. Bilder aus gasthaus/vorschau/standbilder/*.png (für die
// PDF als JPEG verkleinert), Zahlen aus gasthaus/vorschau/zahlen.json und standbilder/zahlen.json.
// Aufruf: node gasthaus/vorschau/pdf.mjs   →  gasthaus/vorschau/gasthaus-standbilder.pdf
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { WURZEL } from './hilfe.mjs';
import { TABELLE, FUNDSTELLEN, DURCHGAENGE } from './inhalt.mjs';

const { chromium } = createRequire(import.meta.url)('playwright');
const V = path.join(WURZEL, 'gasthaus', 'vorschau'), BILDER = path.join(V, 'standbilder');
const ZIEL = path.join(V, 'gasthaus-standbilder.pdf');
const TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'gasthaus-pdf-'));
const git = (a) => { try { return execFileSync('git', a, { cwd: WURZEL }).toString().trim(); } catch { return '?'; } };

const ANSICHTEN = [
  ['front', 'Vorderseite (Süden)'], ['schraeg_links', 'Schräg von vorn links'], ['schraeg_rechts', 'Schräg von vorn rechts'], ['rueckseite', 'Rückseite und Westgiebel'],
  ['herdstelle', 'Herdstelle'], ['schanktisch', 'Schanktisch mit Wandbrettern'], ['treppe', 'Treppe zum Obergeschoss'], ['gastraum', 'Gastraum'],
  ['tuer_innen', 'Tür von innen'], ['tisch', 'Tisch mit Gedeck'], ['obergeschoss', 'Obergeschoss (zusätzlich): Schlaf- und Vorratsraum'],
];
// Zusätzliche Seiten: Grafikstufen und Wetter (je zwei Bilder)
const EXTRA = [
  { titel: 'Grafikstufe „einfach“ (ohne Texturen und Schatten, Tag)', bilder: [['front-tag-einfach', 'Vorderseite'], ['gastraum-tag-einfach', 'Gastraum']] },
  { titel: 'Grafikstufe „niedrig“ (Texturen, ohne Schatten, Tag)', bilder: [['front-tag-niedrig', 'Vorderseite'], ['gastraum-tag-niedrig', 'Gastraum']] },
  { titel: 'Wetter: Winter mit Schnee (Stufe „hoch“)', bilder: [['front-winter', 'Vorderseite'], ['schraeg_links-winter', 'Schräg von vorn links']] },
  { titel: 'Wetter: Regen, nasse Wände und Dächer (Stufe „hoch“)', bilder: [['front-regen', 'Vorderseite'], ['schraeg_links-regen', 'Schräg von vorn links']] },
];
const esc = (t) => String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
// (Zusatzbilder zu Grafikstufen und Wetter liegen als JPEG unter standbilder/zusatz/)
function jpeg(name) {
  const png = path.join(BILDER, `${name}.png`), zusatz = path.join(BILDER, 'zusatz', `${name}.jpg`), ziel = path.join(TMP, `${name}.jpg`);
  const quelle = fs.existsSync(png) ? png : zusatz;
  if (!fs.existsSync(quelle)) return null;
  execFileSync('convert', [quelle, '-resize', '1500x', '-quality', '78', '-strip', '-interlace', 'none', ziel]);
  return `data:image/jpeg;base64,${fs.readFileSync(ziel).toString('base64')}`;
}
const zahlenBild = fs.existsSync(path.join(BILDER, 'zahlen.json')) ? JSON.parse(fs.readFileSync(path.join(BILDER, 'zahlen.json'), 'utf8')) : {};
const zahlen = fs.existsSync(path.join(V, 'zahlen.json')) ? JSON.parse(fs.readFileSync(path.join(V, 'zahlen.json'), 'utf8')) : null;

const stand = {
  datum: new Date().toLocaleDateString('de-DE', { day: '2-digit', month: '2-digit', year: 'numeric' }),
  zweig: git(['rev-parse', '--abbrev-ref', 'HEAD']), commit: git(['rev-parse', '--short', 'HEAD']),
  basis: git(['merge-base', 'HEAD', 'origin/experiment']).slice(0, 7), experiment: git(['rev-parse', '--short', 'origin/experiment']),
};

let html = `<!doctype html><html lang="de"><head><meta charset="utf-8"><style>
@page { size: A4; margin: 14mm 13mm 14mm 13mm; }
body { font-family: 'DejaVu Serif', Georgia, serif; color: #2a2118; font-size: 10.5pt; line-height: 1.38; margin: 0; }
h1 { font-size: 22pt; color: #7a2a18; margin: 0 0 4mm; font-weight: normal; }
h2 { font-size: 14pt; color: #7a2a18; margin: 0 0 3mm; font-weight: normal; border-bottom: 0.4pt solid #b9a27a; padding-bottom: 1mm; }
h3 { font-size: 11pt; margin: 3mm 0 1mm; color: #4a3828; page-break-after: avoid; break-after: avoid; }
.seite { page-break-after: always; }
.seite:last-child { page-break-after: auto; }
.bild { margin: 0 0 3mm; }
.bild img { width: 100%; display: block; border: 0.3pt solid #8a7a62; }
.bild .unter { font-size: 9pt; color: #5a4a38; margin-top: 1mm; }
table { border-collapse: collapse; width: 100%; font-size: 8.4pt; line-height: 1.28; }
th, td { border: 0.3pt solid #a8957a; padding: 1.2mm 1.5mm; vertical-align: top; text-align: left; }
th { background: #efe6d2; }
tr { page-break-inside: avoid; }
.klein { font-size: 8.6pt; color: #4a3c2c; }
.fakten td:first-child { width: 42mm; color: #5a4a38; }
.fakten td { border: none; padding: 0.6mm 1mm; font-size: 10pt; }
ul { margin: 1mm 0 2mm 5mm; padding-left: 3mm; }
li { margin: 0.6mm 0; }
.status { white-space: nowrap; }
.zahl { text-align: right; }
table.eng td, table.eng th { padding: 0.55mm 1.4mm; }
</style></head><body>`;

// --- Titelseite ---
html += `<div class="seite"><h1>Gasthaus des Weilers</h1>
<p style="font-size:13pt;margin:0 0 6mm">Standbilder aus dem 3D-Modell · Etappe G1 (Aussehen, ohne Bewegung)</p>
<table class="fakten">
<tr><td>Stand</td><td>${esc(stand.datum)}, Zweig ${esc(stand.zweig)}, Fassung der Etappe G1</td></tr>
<tr><td>Gebaut gegen</td><td>experiment ${esc(stand.basis)} (Ausgangsstand des Zweigs); experiment steht inzwischen auf ${esc(stand.experiment)} und ist nicht eingebaut</td></tr>
<tr><td>Bildquelle</td><td>das echte Modell im Spiel (Erweiterung unter gasthaus/modul/, zur Laufzeit ins Spiel gehängt), aufgenommen im Headless-Browser (Software-Grafik), Grafikstufe „hoch“, 1600 × 1000 Bildpunkte, Kamera frei gesetzt, Spielfigur ausgeblendet</td></tr>
<tr><td>Tageszeit</td><td>Tag: Sommer, 15.36 Uhr, heiter. Abend: Sommer, kurz vor Sonnenuntergang, heiter</td></tr>
<tr><td>Standort</td><td>nur für die Vorschau: Westrand des Weilers, Tür nach Süden; der Vorschlag für den Einbau folgt in G3</td></tr>
<tr><td>Bauweise</td><td>Erdgeschoss aus Bruchstein mit Eckquadern, Obergeschoss Ständerfachwerk mit gekalkten Lehmgefachen, steiles Schindeldach mit tief heruntergezogener Traufe, Rauchöffnungen in den Giebeln, Vordach, Fensterläden mit Horn- bzw. Pergamentscheiben, Kranz als Hauszeichen</td></tr>
<tr><td>Innen</td><td>Gastraum mit Lehmboden und Binsen, offene Herdstelle mit Kessel, Rauchloch in der Decke, Schanktisch aus Brettern auf Fässern, Fasslager, Wandbretter, zwei Tische auf Böcken, steile Treppe zur Luke; Obergeschoss mit Strohlagern, Vorräten und Räucherstange</td></tr>
<tr><td>Leute (Ruhehaltung)</td><td>Wirt, Schankmagd, Gast am Herdfeuer, zwei Gäste am Tisch, ein Reisender am Schanktisch</td></tr>
<tr><td>Fremde Dateien</td><td>keine; Oberflächen aus der Feldtextur des Dorfs (Etappe E5), alles Übrige im Code erzeugt</td></tr>
</table>
<p class="klein" style="margin-top:6mm">Die Zähler zur Leistung stammen aus dem Testbrowser und sind kein Nachweis für das iPad. Die historischen Angaben sind in der Tabelle eingestuft. Gelesen sind die beiden Aufsätze von Beat Kümin; die Heidelberger Aufsätze sperrt der Server gegen automatische Zugriffe, von ihnen sind nur die Zusammenfassungen der Websuche gelesen.</p>
</div>`;

// --- Bilder: je Ansicht Tag und Abend ---
for (const [name, titel] of ANSICHTEN) {
  const t = jpeg(`${name}-tag`), a = jpeg(`${name}-abend`);
  if (!t && !a) continue;
  const zt = zahlenBild[`${name}-tag`], za = zahlenBild[`${name}-abend`];
  html += `<div class="seite"><h2>${esc(titel)}</h2>`;
  if (t) html += `<div class="bild"><img src="${t}"><div class="unter">Tag${zt ? ` · ${zt.aufrufe} Zeichenaufrufe, ${(zt.dreiecke / 1000).toFixed(0)} Tsd. Dreiecke im Bild (ganzes Spiel)` : ''}</div></div>`;
  if (a) html += `<div class="bild"><img src="${a}"><div class="unter">Abend${za ? ` · ${za.aufrufe} Zeichenaufrufe, ${(za.dreiecke / 1000).toFixed(0)} Tsd. Dreiecke im Bild` : ''}</div></div>`;
  html += '</div>';
}

for (const e of EXTRA) {
  const bilder = e.bilder.map(([n, t]) => [jpeg(n), t]).filter(([b]) => b);
  if (!bilder.length) continue;
  html += `<div class="seite"><h2>${esc(e.titel)}</h2>${bilder.map(([b, t]) => `<div class="bild"><img src="${b}"><div class="unter">${esc(t)}</div></div>`).join('')}</div>`;
}

// --- Abweichungstabelle ---
html += `<div class="seite"><h2>Abweichungen von der Referenz und von der Wirklichkeit</h2>
<table><tr><th style="width:24%">Referenz</th><th style="width:34%">im Spiel</th><th style="width:26%">Grund</th><th style="width:16%">Status</th></tr>
${TABELLE.map(([r, s, g, st]) => `<tr><td>${esc(r)}</td><td>${esc(s)}</td><td>${esc(g)}</td><td>${esc(st)}</td></tr>`).join('')}
</table>
<h3>Fundstellen (Nummern in eckigen Klammern)</h3>
<table class="klein">${FUNDSTELLEN.map((f) => `<tr><td style="width:6mm">[${f.nr}]</td><td>${esc(f.text)}<br><span style="word-break:break-all">${esc(f.url)}</span></td></tr>`).join('')}</table>
<p class="klein">Gelesen im Volltext: [5] und [11] (Beat Kümin, warwick.ac.uk). Die Aufsätze [1] bis [4] liegen bei der Universitätsbibliothek Heidelberg, deren Server automatische Abrufe mit einer Abfrage sperrt (Anubis); diese Sperre habe ich nicht umgangen. Von [1] bis [4] und [6] bis [10] sind nur die Zusammenfassungen der Websuche gelesen. „gesichert“ steht nur bei Angaben, die eine gelesene Fundstelle ausdrücklich stützt; „ungeprüft“ heißt: plausibel, aber nicht an einer gelesenen Quelle geprüft.</p></div>`;

// --- Zahlen ---
if (zahlen) {
  const orte = { aussen: 'vor der Front', innen: 'im Gastraum', fern: '70 m entfernt' };
  html += `<div class="seite"><h2>Zahlen (Testbrowser, Software-Grafik)</h2>
<h3>Netze des Gasthauses (Dreiecke)</h3><table class="klein eng"><tr><th>Netz</th><th class="zahl">Netze</th><th class="zahl">Dreiecke</th></tr>
${Object.entries(zahlen.netze).sort((a, b) => b[1].dreiecke - a[1].dreiecke).map(([k, v]) => `<tr><td>${esc(k)}</td><td class="zahl">${v.netze}</td><td class="zahl">${v.dreiecke.toLocaleString('de-DE')}</td></tr>`).join('')}
<tr><th>zusammen</th><th class="zahl">${Object.values(zahlen.netze).reduce((a, v) => a + v.netze, 0)}</th><th class="zahl">${Object.values(zahlen.netze).reduce((a, v) => a + v.dreiecke, 0).toLocaleString('de-DE')}</th></tr></table>
<h3>Zeichenaufrufe und Dreiecke im Bild ohne und mit Gasthaus</h3>
<table class="klein eng"><tr><th>Stufe</th><th>Standort</th><th class="zahl">Aufrufe ohne</th><th class="zahl">Aufrufe mit</th><th class="zahl">mehr</th><th class="zahl">Dreiecke ohne</th><th class="zahl">Dreiecke mit</th><th class="zahl">mehr</th></tr>
${Object.entries(zahlen.orte).map(([k, v]) => { const [st, o] = k.split('/'); return `<tr><td>${st}</td><td>${orte[o] || o}</td><td class="zahl">${v.ohne.aufrufe}</td><td class="zahl">${v.mit.aufrufe}</td><td class="zahl">${v.plus.aufrufe}</td><td class="zahl">${v.ohne.dreiecke.toLocaleString('de-DE')}</td><td class="zahl">${v.mit.dreiecke.toLocaleString('de-DE')}</td><td class="zahl">${v.plus.dreiecke.toLocaleString('de-DE')}</td></tr>`; }).join('')}
</table>
<h3>Texturspeicher</h3><p class="klein">Neu ist nur die Lichtscheibe um die Flammen (64 × 64 Bildpunkte, rund 21 kB). Die Oberflächen nutzen die schon geladene Feldtextur des Dorfs, die Leute die Stoffkachel der Dorfbewohner (gemessen an den Materialien des Gasthauses: ${zahlen.texturen.zahl} Texturen, ${zahlen.texturen.kb} kB, davon eine schon vorhanden). Neu im Bild: Schatten des Hauses (auf „mittel“ und „hoch“), ein Punktlicht für Talglichter und Kienspäne (im ganzen Spiel vorhanden, nur in der Nähe hell) und das Licht des Herdfeuers aus dem Vorrat des Dorfs. Von außen bei geschlossener Tür wird das Innere nicht gezeichnet.</p>
<p class="klein">Gemessen am ${esc(zahlen.erzeugt)} mit 1280 × 800 Bildpunkten. „mehr“ = Unterschied mit und ohne Gasthaus an derselben Stelle. Die Zahlen sagen nichts über die Bildrate auf dem iPad.</p></div>`;
}

// --- Prüfdurchgänge ---
html += `<div class="seite"><h2>Prüfung der Bilder</h2>${DURCHGAENGE.map((d) => `<h3>${esc(d.titel)}</h3><ul>${d.punkte.map((p) => `<li>${esc(p)}</li>`).join('')}</ul>`).join('')}</div>`;
html += '</body></html>';

fs.writeFileSync(path.join(TMP, 'seite.html'), html);
const browser = await chromium.launch();
const seite = await browser.newPage();
await seite.goto(`file://${path.join(TMP, 'seite.html')}`);
await seite.pdf({ path: ZIEL, format: 'A4', printBackground: true, margin: { top: '14mm', bottom: '14mm', left: '13mm', right: '13mm' } });
await browser.close();
fs.rmSync(TMP, { recursive: true, force: true });
console.log(`PDF: ${ZIEL} (${(fs.statSync(ZIEL).size / 1048576).toFixed(2)} MB)`);
