// Einstellungen des Spielers mit ihren Standardwerten (Spiel und Figurenwerkstatt). Gespeichert werden sie nur vom Spiel.
// Mega-Auftrag R1: „Kamera folgt der Blickrichtung“ und „Steuerung nach Blickrichtung der Figur“ sind Standard.
// Ältere Speicher enthalten alle Einstellungen samt dem alten Standard „aus“, ohne Unterschied zur eigenen Wahl; sie
// erhalten einmalig den neuen Standard (stand < 2), danach gilt jede Wahl dauerhaft. Gespeichertes „an“ bleibt an.
import { CONFIG } from '../config.js';

export function leseEinstellungen(gespeichert = {}) {
  const KF = CONFIG.kamera.folgen;
  const e = {
    qualitaet: 'auto', lautstaerke: CONFIG.ton.lautstaerke, stumm: false, empfindlichkeit: 1,
    stundenDauer: CONFIG.zeit.echtSekundenProSpielstunde / 60,   // Echtminuten je Spielstunde
    nachtHelligkeit: CONFIG.nacht.helligkeit,
    hinweise: true, gesehen: {}, diagnose: false, kameraFolgt: true, figurSteuerung: true,
    kameraDaempfung: KF.daempfung,
    ...gespeichert,
  };
  if ((gespeichert.stand || 1) < 2) { e.kameraFolgt = true; e.figurSteuerung = true; }
  e.stand = 2;
  if (!(e.kameraDaempfung >= KF.daempfungMin && e.kameraDaempfung <= KF.daempfungMax)) e.kameraDaempfung = KF.daempfung;
  if (!CONFIG.zeit.stundenDauerWahl.includes(e.stundenDauer)) e.stundenDauer = CONFIG.zeit.echtSekundenProSpielstunde / 60;
  return e;
}
