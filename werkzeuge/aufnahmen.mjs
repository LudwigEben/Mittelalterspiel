// Bildschirmaufnahmen des Spiels im Headless-Browser, zum Ansehen und Vergleichen (kein Test).
// Aufruf (aus dem Wurzelverzeichnis, nach „npm run build“):
//   TEST_PORT=4180 node werkzeuge/aufnahmen.mjs <Zielordner> <Stufen> <Orte> <Lagen>
// Stufen, Orte und Lagen jeweils mit Komma getrennt; „alle“ ist erlaubt. Ein eigener Ort: @x,z,zuX,zuZ[,Neigung[,ego]]
// Beispiel: node werkzeuge/aufnahmen.mjs /tmp/bilder/a1 einfach,hoch wald,dorf tag,abend,schnee
// Am Ende entsteht im Zielordner zusätzlich ein Übersichtsblatt (blatt.jpg), wenn ImageMagick vorhanden ist.
// Je Aufnahme werden Zeichenaufrufe, Dreiecke und Texturen ausgegeben (renderer.info).
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { starteServer, oeffne } from '../tests/hilfe.mjs';

const [ziel = 'aufnahmen', stufenA = 'hoch', orteA = 'start', lagenA = 'tag'] = process.argv.slice(2);
fs.mkdirSync(ziel, { recursive: true });

// Standorte: Figur bei (x, z), Blick zu „zu“, Kameraneigung (negativ: nach unten)
const ORTE = {
  start: { x: 3, z: 10, zu: [-6, -8], neigung: -0.1 },
  wald: { x: -40, z: -98, zu: [-58, -112], neigung: -0.12 },
  waldrand: { x: -20, z: -70, zu: [-45, -100], neigung: -0.05 },
  weg: { x: 44, z: 7.5, zu: [80, 14], neigung: -0.2 },
  ufer: { x: -99, z: 77, zu: [-125, 98], neigung: -0.22 },
  hang: { x: 38, z: -56, zu: [58, -74], neigung: 0.02 },
  dorf: { x: -22, z: 131, zu: [-25, 100], neigung: -0.08 },
  bach: { x: 112, z: 18, zu: [124, 20], neigung: -0.3 },
  sand: { x: -1, z: 27, zu: [-10, 20], neigung: -0.3 },
  fern: { x: -150, z: -150, zu: [0, 0], neigung: -0.05 },
  linde: { x: -23, z: 100.5, zu: [-30.6, 110.2], neigung: 0.2 },
  wiese: { x: -62, z: 30, zu: [-80, 60], neigung: -0.16 },
  buchen: { x: -150, z: -120, zu: [-170, -150], neigung: 0.05 },
  ego: { x: 44, z: 7.5, zu: [80, 14], neigung: -0.35, ego: true },
};
// Lagen: f = Stelle im Jahreslauf (0 … 1; die Ausgabe nennt die Jahreszeit), Uhrzeit oder Sonnenhöhe, Wetterlage
const LAGEN = {
  tag: { f: 0.55, uhr: 13, wetter: 'sonne' },
  morgen: { f: 0.55, uhr: 7, wetter: 'sonne' },
  abend: { f: 0.55, sonne: 0.1, wetter: 'sonne' },
  nacht: { f: 0.55, uhr: 24, wetter: 'sonne' },
  regen: { f: 0.55, uhr: 14, wetter: 'regen', werte: { bodenNass: 0.95, matsch: 0.8 } },
  nass: { f: 0.55, uhr: 15, wetter: 'sonne', werte: { bodenNass: 0.9, matsch: 0.6 } },
  gewitter: { f: 0.55, uhr: 16, wetter: 'gewitter', werte: { bodenNass: 0.95, matsch: 0.8 } },
  schnee: { f: 0.03, uhr: 12, wetter: 'schnee', werte: { schneedecke: 0.9, eis: 0.9 } },
  winter: { f: 0.03, uhr: 12, wetter: 'sonne', werte: { schneedecke: 0.85, eis: 0.9 } },
  // (Eis auf den Gewässern gibt es nur mit eingeschalteter Wirkung der Umwelt)
  eis: { f: 0.03, uhr: 12, wetter: 'sonne', wirkung: true, werte: { schneedecke: 0.3, eis: 0.95 } },
  eisrand: { f: 0.97, uhr: 12, wetter: 'wolken', wirkung: true, werte: { eis: 0.32 } },
  wind: { f: 0.55, uhr: 13, wetter: 'wolken', werte: { windStaerke: 0.95, wind: 0.95 } },
  mond: { f: 0.55, uhr: 24, wetter: 'sonne', mond: true },
  tauen: { f: 0.03, uhr: 12, wetter: 'wolken', werte: { schneedecke: 0.42, bodenNass: 0.6, matsch: 0.5 } },
  fruehling: { f: 0.3, uhr: 11, wetter: 'sonne' },
  herbst: { f: 0.8, uhr: 14, wetter: 'sonne' },
  nebel: { f: 0.3, uhr: 8, wetter: 'nebel' },
  wolken: { f: 0.55, uhr: 13, wetter: 'wolken' },
  // Feinheiten (Etappe E12). tage: Spieltag (bestimmt die Mondphase); fein: festgehaltene Werte der Erweiterung;
  // vorlauf: Sekunden Spiel vor der Aufnahme (eingabe: Stick und Tasten dabei)
  talnebel: { f: 0.75, uhr: 6.7, wetter: 'sonne', werte: { bodenNass: 0.5 } },
  fruehnebel: { f: 0.3, uhr: 6.4, wetter: 'sonne' },
  abendwolken: { f: 0.55, sonne: 0.03, wetter: 'wolken', werte: { bewoelkung: 0.5 } },
  regenbogen: { f: 0.55, sonne: 0.3, wetter: 'wolken', werte: { bewoelkung: 0.42, bodenNass: 0.9 }, fein: { schauer: 1 } },
  schauer: { f: 0.55, uhr: 14, wetter: 'regen', werte: { bodenNass: 0.95, matsch: 0.6 }, vorlauf: 1 },
  vollmond: { f: 0.55, uhr: 24, wetter: 'sonne', tage: 5, mond: true },
  neumond: { f: 0.55, uhr: 24, wetter: 'sonne', tage: 20 },
  sichel: { f: 0.55, sonne: -0.1, wetter: 'sonne', tage: 23 },
  schneetreiben: { f: 0.03, uhr: 11, wetter: 'schnee', werte: { schneedecke: 0.8, eis: 0.9, wind: 0.7, windStaerke: 0.8, regen: 0.9 }, vorlauf: 5 },
  frost: { f: 0.03, uhr: 9, wetter: 'sonne', werte: { schneedecke: 0.7, eis: 0.9 }, vorlauf: 2.45 },
  staub: { f: 0.55, uhr: 14, wetter: 'sonne', vorlauf: 2.2, eingabe: { y: 1, sprint: true } },
  herbstlaub: { f: 0.8, uhr: 15, wetter: 'wolken', werte: { bewoelkung: 0.3, wind: 0.5, windStaerke: 0.55 }, vorlauf: 8 },
  sommernacht: { f: 0.47, uhr: 22.8, wetter: 'sonne', tage: 20, vorlauf: 14 },
  sommerwiese: { f: 0.5, sonne: 0.2, wetter: 'sonne', vorlauf: 14 },
  boeen: { f: 0.5, uhr: 14, wetter: 'wolken', werte: { bewoelkung: 0.4, wind: 0.85, windStaerke: 0.9 }, fein: { boeen: 1 }, vorlauf: 3 },
  blitz: { f: 0.55, uhr: 21.2, wetter: 'gewitter', werte: { bodenNass: 0.95 }, fein: { blitz: 0.9 }, vorlauf: 1 },
};
function ort(name) {
  if (!name.startsWith('@')) return ORTE[name];
  const [x, z, zx, zz, neigung = -0.1, ego] = name.slice(1).split(',');
  return { x: +x, z: +z, zu: [+zx, +zz], neigung: +neigung, ego: ego === 'ego' };
}
function wahl(a, T) {
  if (a === 'alle') return Object.keys(T);
  const aus = [];
  // (die Zahlen und „ego“ hinter einem @-Ort gehören zu ihm)
  for (const t of a.split(',')) { if (aus.length && aus[aus.length - 1].startsWith('@') && (t === 'ego' || /^-?[\d.]+$/.test(t))) aus[aus.length - 1] += `,${t}`; else aus.push(t); }
  return aus;
}
const dateiname = (s) => s.replace(/[^\w.-]+/g, '_');

const server = await starteServer();
const bilder = [];
try {
  const { browser, seite, fehler } = await oeffne({ breite: 1000, hoehe: 620, umwelt: true });
  await seite.click('#s-neu'); await seite.click('#b-start');
  await seite.evaluate(() => {
    const s = window.__spiel; s.einstellungen.hinweise = false; s.ui.verbergeHinweis();
    s.pferd.verhalten.zustand.an = false; s.setzePferd(8, 14, 0.6, false);
    document.body.classList.add('fotomodus'); s.wirkung.setzeAn(false);
    window.T = {
      jahr(f, uhr, tage = 1) {
        const J = s.CONFIG.jahr, h = uhr + 24 * tage;
        J.startAnteil = (((f - (h - s.CONFIG.zeit.startStunde) / (4 * J.jahreszeitStunden)) % 1) + 1) % 1;
        s.tageslauf.setzeStunden(h); s.jahr.aktualisiere(); s.wetter.aktualisiere(0, 0); s.setzeUmweltSofort();
        return s.jahr.werte.jahreszeit;
      },
      wetter(art, werte = {}) {
        const w = s.wetter.zustand; s.wetter.halteFest(art);
        Object.assign(w, s.CONFIG.wetter.lagen[art], { name: s.CONFIG.wetter.lagen[art].name, bodenNass: 0, matsch: 0, schneedecke: 0, eis: 0 }, werte);
        s.wetter.aktualisiere(0, 0); Object.assign(w, werte); s.setzeUmweltSofort();
      },
    };
  });
  for (const stufe of stufenA.split(',')) {
    await seite.evaluate((n) => window.__spiel.qualitaet.setzeModus(n), stufe);
    for (const lage of wahl(lagenA, LAGEN)) {
      const L = LAGEN[lage];
      if (!L) { console.log(`unbekannte Lage: ${lage}`); continue; }
      const info = await seite.evaluate((L) => {
        const s = window.__spiel; let uhr = L.uhr;
        if (L.sonne !== undefined) { for (uhr = 16; uhr < 23; uhr += 0.05) { window.T.jahr(L.f, uhr, L.tage); if (s.tageslauf.sonne.y < L.sonne) break; } }
        // (mond: die Nachtstunde mit dem höchsten Mondstand suchen)
        if (L.mond) { let best = -1; for (let u = 21; u < 28; u += 0.25) { window.T.jahr(L.f, u, L.tage); if (s.tageslauf.sonne.y < -0.3 && s.tageslauf.mond.y > best) { best = s.tageslauf.mond.y; uhr = u; } } }
        s.wirkung.setzeAn(!!L.wirkung);
        const jz = window.T.jahr(L.f, uhr, L.tage); window.T.wetter(L.wetter, L.werte || {});
        const fein = s.erweiterungen.feinheiten;
        if (fein) { fein.setze(null); fein.wende(); if (L.fein) fein.setze(L.fein); }
        return `${jz} ${uhr.toFixed(2)} Uhr`;
      }, L);
      for (const name of wahl(orteA, ORTE)) {
        const O = ort(name);
        if (!O) { console.log(`unbekannter Ort: ${name}`); continue; }
        await seite.evaluate((O) => {
          const s = window.__spiel, g = Math.atan2(O.zu[0] - O.x, O.zu[1] - O.z);
          if ((s.kam.zustand.modus === 'ego') !== !!O.ego) s.aktion('perspektive');
          s.setzeFigur(O.x, O.z, g); s.kam.zustand.gier = g; s.kam.zustand.neigung = O.neigung; s.simuliere(0.3);
          window.__bilder = 0; const zaehle = () => { window.__bilder++; requestAnimationFrame(zaehle); }; requestAnimationFrame(zaehle);
        }, O);
        await seite.waitForFunction(() => window.__spiel.medien.zustand.offen === 0, null, { timeout: 90000 }).catch(() => {});
        await seite.waitForFunction(() => window.__bilder >= 5, null, { timeout: 90000 }).catch(() => {});
        // (vorlauf: Sekunden, die das Spiel an Ort und Stelle weiterläuft, damit Laub, Glühwürmchen und dergleichen da sind)
        if (L.vorlauf) {
          await seite.evaluate((L) => { window.__spiel.simuliere(L.vorlauf, L.eingabe || {}); window.__bilder = 0; }, L);
          await seite.waitForFunction(() => window.__bilder >= 2, null, { timeout: 90000 }).catch(() => {});
        }
        const datei = path.join(ziel, `${dateiname(name)}-${lage}-${stufe}.jpg`);
        await seite.screenshot({ path: datei, type: 'jpeg', quality: 88 });
        bilder.push(datei);
        const r = await seite.evaluate(() => { const i = window.__spiel.renderer.info; return `${i.render.calls} Aufrufe, ${i.render.triangles} Dreiecke, ${i.memory.textures} Texturen, ${i.memory.geometries} Geometrien`; });
        console.log(`${path.basename(datei)}: ${info}; ${r}`);
      }
    }
  }
  if (fehler.length) console.log('FEHLER:\n' + [...new Set(fehler)].slice(0, 12).join('\n'));
  await browser.close();
} finally { server.kill(); }

// Übersichtsblatt: je Zeile ein Ort, je Spalte eine Lage bzw. Stufe (in Aufnahmereihenfolge)
if (bilder.length > 1) {
  try {
    const spalten = Math.min(4, Math.ceil(Math.sqrt(bilder.length)));
    execFileSync('montage', [...bilder, '-tile', `${spalten}x`, '-geometry', '500x310+2+2', path.join(ziel, 'blatt.jpg')], { stdio: 'ignore' });
    console.log(`Übersicht: ${path.join(ziel, 'blatt.jpg')}`);
  } catch { /* ohne ImageMagick kein Blatt */ }
}
