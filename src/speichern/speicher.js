// Speichern: Spielstand im Browser (automatisch und manuell) und als Text-Code
// zum Kopieren und Einfügen. Alle Zugriffe sind gegen Fehler abgesichert
// (z. B. privater Modus, voller oder gelöschter Speicher).
import { CONFIG, SPIELSTAND_VERSION, EXPERIMENT_FORMAT, VERSION } from '../config.js';
import { GESICHTSREGLER } from '../daten/aussehen.js';

// Codes des Experiments beginnen mit MAX, Codes des Hauptspiels mit MAS. Das Experiment liest beide;
// das Hauptspiel weist Codes des Experiments ab.
const PRAEFIX = 'MAX', PRAEFIX_HAUPTSPIEL = 'MAS';

function pruefsumme(text) {
  let h = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) { h ^= text.charCodeAt(i); h = Math.imul(h, 0x01000193); }
  return (h >>> 0).toString(36);
}
function zuBase64(text) {
  const bytes = new TextEncoder().encode(text);
  let bin = '';
  for (const b of bytes) bin += String.fromCharCode(b);
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}
function vonBase64(code) {
  const bin = atob(code.replace(/-/g, '+').replace(/_/g, '/'));
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return new TextDecoder().decode(bytes);
}

// Ältere Spielstände auf die aktuelle Version heben (ab Stufe 2 mit Inhalt)
function migriere(stand) {
  if (typeof stand.v !== 'number') throw new Error('Spielstand ohne Versionsnummer.');
  // Stände des Experiments tragen zusätzlich die Formatnummer x. Ein Stand des Hauptspiels (ohne x) wird nach
  // Möglichkeit übernommen, auch aus einem neueren Format: Unbekannte Angaben entfallen, fehlende erhalten Standardwerte.
  if (typeof stand.x === 'number' && stand.x > EXPERIMENT_FORMAT) throw new Error(`Der Spielstand stammt aus einer neueren Fassung des Experiments (Format ${stand.x}).`);
  if (typeof stand.x !== 'number') stand.hauptspiel = true;
  // Version 6 (Etappe F2): sechs Feinregler des Gesichts; ältere Stände erhalten die Grundform (0)
  if (stand.v < 6 && stand.figur && typeof stand.figur === 'object') for (const k of Object.keys(GESICHTSREGLER)) if (!(k in stand.figur)) stand.figur[k] = 0;
  // Version 7 (Mega-Auftrag N4.3): Schneisen im Getreide unter erweiterungen.dorfflur; ältere Stände haben keine (nichts zu tun)
  return stand;
}

export function erzeugeSpeicher() {
  const S = CONFIG.speichern;
  const status = { letzter: null, art: null, groesse: 0, fehler: null, verfuegbar: true, letzterExport: null };

  function lese(schluessel) {
    try { return localStorage.getItem(schluessel); }
    catch (f) { status.verfuegbar = false; status.fehler = `Lesen: ${f.message}`; return null; }
  }
  function schreibe(schluessel, text) {
    try { localStorage.setItem(schluessel, text); status.verfuegbar = true; return true; }
    catch (f) { status.fehler = `Schreiben: ${f.message}`; return false; }
  }

  function huelle(daten) {
    return { v: SPIELSTAND_VERSION, x: EXPERIMENT_FORMAT, spiel: VERSION, zeitpunkt: Date.now(), ...daten };
  }

  // art: 'auto' | 'manuell'
  function speichere(art, daten) {
    const text = JSON.stringify(huelle(daten));
    const ok = schreibe(`${S.schluessel}.${art}`, text);
    if (ok) { status.letzter = Date.now(); status.art = art; status.groesse = text.length; status.fehler = null; }
    return ok;
  }

  function lade(art) {
    const text = lese(`${S.schluessel}.${art}`);
    if (!text) return null;
    try { return migriere(JSON.parse(text)); }
    catch (f) { status.fehler = `Spielstand (${art}) unlesbar: ${f.message}`; return null; }
  }

  // Jüngster vorhandener Spielstand
  function ladeNeuesten() {
    const a = lade('auto'), m = lade('manuell');
    if (a && m) return a.zeitpunkt >= m.zeitpunkt ? a : m;
    return a || m;
  }

  function exportiere(daten) {
    const nutzlast = zuBase64(JSON.stringify(huelle(daten)));
    status.letzterExport = Date.now();
    return `${PRAEFIX}${EXPERIMENT_FORMAT}.${nutzlast}.${pruefsumme(nutzlast)}`;
  }

  function importiere(code) {
    const sauber = String(code).replace(/\s+/g, '');
    const teile = sauber.split('.');
    if (teile.length !== 3 || !(teile[0].startsWith(PRAEFIX) || teile[0].startsWith(PRAEFIX_HAUPTSPIEL))) throw new Error('Das ist kein Spielstand-Code dieses Spiels.');
    if (pruefsumme(teile[1]) !== teile[2]) throw new Error('Der Code ist unvollständig oder beschädigt.');
    let stand;
    try { stand = JSON.parse(vonBase64(teile[1])); }
    catch { throw new Error('Der Code lässt sich nicht lesen.'); }
    return migriere(stand);
  }

  function ladeEinstellungen() {
    const text = lese(S.einstellungenSchluessel);
    if (!text) return {};
    try { return JSON.parse(text) || {}; } catch { return {}; }
  }
  function speichereEinstellungen(e) { return schreibe(S.einstellungenSchluessel, JSON.stringify(e)); }

  function loesche() {
    try { localStorage.removeItem(`${S.schluessel}.auto`); localStorage.removeItem(`${S.schluessel}.manuell`); }
    catch (f) { status.fehler = `Löschen: ${f.message}`; }
  }

  return { status, speichere, lade, ladeNeuesten, exportiere, importiere, ladeEinstellungen, speichereEinstellungen, loesche };
}
