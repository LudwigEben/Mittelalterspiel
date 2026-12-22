// Aussehen prüfen (unbekannte oder fehlende Angaben erhalten Standardwerte)
import { CONFIG } from '../config.js';
import { AUSSEHEN_STANDARD, HAUTTOENE, HAARFARBEN, GESICHTER, HAARLAENGEN, HAARSTILE, BAERTE, GESICHTSREGLER } from '../daten/aussehen.js';

const TABELLEN = [['haut', HAUTTOENE], ['gesicht', GESICHTER], ['haarfarbe', HAARFARBEN], ['haarlaenge', HAARLAENGEN], ['haarstil', HAARSTILE], ['bart', BAERTE]];

export function pruefeMerkmale(d = {}) {
  const m = { ...AUSSEHEN_STANDARD }, F = CONFIG.figur, zahl = (v, a, b, ersatz) => (Number.isFinite(Number(v)) && v !== null && v !== undefined && v !== '' ? Math.max(a, Math.min(b, Number(v))) : ersatz);
  m.groesse = zahl(d.groesse, F.groesseMin, F.groesseMax, m.groesse); m.statur = zahl(d.statur, 0, 1, m.statur);
  for (const [k, t] of TABELLEN) if (t[d[k]]) m[k] = d[k];
  // Feinregler des Gesichts (Etappe F2): −1 … +1, fehlend oder ungültig 0
  for (const k of Object.keys(GESICHTSREGLER)) m[k] = zahl(d[k], -1, 1, 0);
  return m;
}
