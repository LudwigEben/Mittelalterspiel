// Personen aus Daten (Mega-Auftrag 9.2): Dorfbewohner, Leute im Gasthaus, Räuber, Kinder und Hirte entstehen mit dem
// Figurbau der Spielfigur (erzeugeFigur). Diese Datei übersetzt die Angaben einer Person (Geschlecht, Alter, Rolle,
// Farben von Gewand, Haar und Kopfbedeckung) in Aussehen, Kleidung und Personenmerkmale des Figurbaus. Was die Daten
// offenlassen (Größe, Statur, Gesicht und seine Regler), folgt fest aus der Kennung der Person: Dieselbe Person sieht
// in jedem Spiel gleich aus.
import { HAUTTOENE, HAARFARBEN, GESICHTER, GESICHTSREGLER, AUSSEHEN_STANDARD } from '../daten/aussehen.js';
import { PERSONEN } from '../daten/bewegungen.js';

const STATUR = { schmal: 0.2, mittel: 0.35, kraeftig: 0.55 };

// nächster Eintrag einer Farbtabelle zu einer Farbe (Abstand im Farbraum)
function naechster(tabelle, hex) {
  const r = (hex >> 16) & 255, g = (hex >> 8) & 255, b = hex & 255;
  let best = null, bd = Infinity;
  for (const [k, v] of Object.entries(tabelle)) {
    const f = v.farbe, d = (((f >> 16) & 255) - r) ** 2 + (((f >> 8) & 255) - g) ** 2 + ((f & 255) - b) ** 2;
    if (d < bd) { bd = d; best = k; }
  }
  return best;
}
// fester Wert 0 … 1 aus der Kennung und einer Zahl
function hashe(text, k) {
  let h = 2166136261 ^ k;
  for (let i = 0; i < text.length; i++) { h ^= text.charCodeAt(i); h = Math.imul(h, 16777619); }
  h ^= h >>> 13; h = Math.imul(h, 0x5bd1e995); h ^= h >>> 15;
  return (h >>> 0) / 4294967296;
}

// d: Angaben wie in DORF.bewohner (frau, kind, alt, rolle, kleid, haar, haarfarbe, haut, kopf, kapuze, rise, bart, schurz,
// schuerze, aermel, massstab, groesse, statur, gesicht); Alter und Statur auch aus PERSONEN (src/daten/bewegungen.js).
// Mega-Auftrag N3 (Pfarrer): lang (knöchellanges Gewand), tonsur, ueberkleid (Farbe), ueberSaum (Länge als Anteil der
// Größe), und für die Messe albe, amikt, stola, manipel (Farben), kasel ({ farbe, gold, akzent }), borte (Farbe der Borten).
// Liefert { merkmale, kleidung, person } für erzeugeFigur.
export function personAusDaten(d, id = '') {
  const kennung = String(id || d.id || `${d.rolle || ''}-${d.kleid || 0}-${d.haar || 0}`);
  const z = (k) => hashe(kennung, k);
  const pp = PERSONEN[d.id] || {};
  const frau = !!d.frau, kind = !!d.kind, alt = !!(d.alt || pp.alter === 'alt' || d.rolle === 'alte');
  const wahl = (liste, k) => liste[Math.min(liste.length - 1, Math.floor(z(k) * liste.length))];
  // Größe: Erwachsene 1,53 bis 1,63 m (Frauen) bzw. 1,64 bis 1,76 m (Männer), Kinder 1,15 bis 1,40 m; ein Maßstab in den
  // Daten (Kinder, Wirt) gilt weiter (Maßstab 1 der alten Gestalt entspricht etwa 1,70 m)
  const grund = kind ? 1.15 + 0.25 * z(1) : frau ? 1.53 + 0.1 * z(1) : 1.64 + 0.12 * z(1);
  const groesse = d.groesse ?? (d.massstab ? d.massstab * 1.7 : Math.max(1.05, Math.min(1.95, grund * (alt ? 0.97 : 1))));
  // Haar: bei Frauen steht in haar die Farbe des Kopftuchs (Daten der Stufe 4a), die eigene Haarfarbe in haarfarbe
  const haarHex = frau && !kind ? d.haarfarbe : d.haar;
  const haarfarbe = alt ? 'grau' : haarHex !== undefined ? naechster(HAARFARBEN, haarHex) : wahl(['braun', 'dunkelbraun', 'hellbraun', 'blond'], 4);
  const regler = {};
  for (const k of Object.keys(GESICHTSREGLER)) regler[k] = d[k] ?? Math.round((z(10 + k.length) - 0.5) * 100) / 100;
  const merkmale = {
    ...AUSSEHEN_STANDARD, ...regler, groesse,
    statur: d.statur ?? (pp.statur ? STATUR[pp.statur] ?? 0.35 : kind ? 0.25 : 0.2 + 0.35 * z(2)),
    haut: d.hautTon || (d.haut !== undefined ? naechster(HAUTTOENE, d.haut) : wahl(['hell', 'rosig', 'mittel', 'mittel', 'gebraeunt'], 3)),
    gesicht: d.gesicht && GESICHTER[d.gesicht] ? d.gesicht : wahl(Object.keys(GESICHTER), 5),
    haarfarbe,
    // (Mädchen tragen das Haar in Zöpfen: dann ohne offenen Vorhang)
    haarlaenge: d.haarlaenge ?? (frau && kind ? 'kurz' : frau ? 'lang' : kind ? 'mittel' : wahl(['kurz', 'kurz', 'mittel'], 6)),
    haarstil: wahl(['glatt', 'gewellt', 'glatt'], 7),
    bart: d.bart && !frau && !kind ? (alt ? 'vollbart' : wahl(['vollbart', 'vollbart', 'kinnbart', 'schnurrbart'], 8)) : 'ohne',
  };
  // Kleidung: Gewand in der Farbe der Daten (Zahl statt Name einer Stofffarbe), dazu Beinlinge, Schuhe, Gürtel
  const ALBE = 0xe9e4d6;
  const kleidung = { kotte: d.albe ? ALBE : d.kleid ?? 0x7a6248, beinlinge: d.beinling ?? 0x4a4034, schuhe: 'leder', guertel: d.albe ? 0xe4dece : 'leder', ueberrock: d.ueberkleid ?? null, waffenrock: null, kapuze: null, mantel: d.mantel ?? null };
  if (d.tonsur) merkmale.tonsur = true;
  // (Kapuze aufgesetzt: der Kragen liegt auf den Schultern wie bei der Spielfigur, die Haube sitzt auf dem Kopf)
  const dunkel = (hex, f) => { const r = Math.round(((hex >> 16) & 255) * f), g = Math.round(((hex >> 8) & 255) * f), b = Math.round((hex & 255) * f); return (r << 16) | (g << 8) | b; };
  // (rise: Tuch auch um Kinn und Hals, wie es ältere Frauen tragen)
  const kopf = d.kopf || (frau && !kind ? (d.rise ? 'rise' : 'kopftuch') : 'ohne');
  if (kopf === 'kapuze') kleidung.kapuze = d.kapuze ?? dunkel(kleidung.kotte, 0.62);
  const person = {
    frau, kind, alt, rolle: d.rolle || null,
    gewand: frau ? 'kleid' : d.lang ? 'lang' : 'kotte',
    // (Mega-Auftrag N3: Kleidung des Pfarrers)
    albe: !!d.albe, zingulum: !!d.albe, amikt: !!d.amikt, stola: d.stola ?? null, manipel: d.manipel ?? null, kasel: d.kasel ?? null,
    borte: d.borte ?? null, ueberSaum: d.ueberSaum ?? null,
    kopf,
    // Farbe der Kopfbedeckung: Kopftuch und Schleier aus den Daten, Kapuze eigen oder dunkler als das Gewand
    tuch: kopf === 'kapuze' ? kleidung.kapuze : frau ? (d.haar ?? 0xd9d2c0) : null,
    // (Lederschurz des Schmieds: dunkler als die Kotte)
    schurz: d.schurz ? (d.schurz === true ? 0x3b2a1c : d.schurz) : null,
    schuerze: d.schuerze ?? null,
    aermel: d.aermel === 'kurz' ? 'kurz' : 'lang',
    zoepfe: frau && kind,
    kopfMass: kind ? 1.16 : 1,          // Kinder haben einen im Verhältnis größeren Kopf
    buckel: alt ? 0.16 : 0,             // Alte gehen leicht gebeugt
  };
  return { merkmale, kleidung, person };
}
