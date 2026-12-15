// Spuren: Fuß- und Hufabdrücke als Daten (Ringpuffer). In dieser Stufe werden die Abdrücke nur
// erfasst; Darstellung, Verwischen durch Regen und Zudecken durch Schnee folgen mit Stufe 2.
import { CONFIG } from '../config.js';

export function erzeugeSpuren() {
  const S = CONFIG.spuren;
  const puffer = new Array(S.max).fill(null);
  let naechster = 0, anzahl = 0, gesamt = 0;

  // Hinterlässt dieser Untergrund einen Abdruck? Liefert die Eindrücktiefe (m) oder 0.
  function tiefe(untergrund) { return S.tiefe[untergrund] || 0; }
  const istHart = (untergrund) => S.hart.includes(untergrund);

  // art: 'huf' | 'fuss'; seite: +1 links, −1 rechts; gewicht: kg (für die Tiefe, ab Stufe 2)
  function melde({ art, x, y, z, gier = 0, seite = 1, untergrund, gewicht = 0, zeit = 0 }) {
    const t = tiefe(untergrund);
    if (t <= 0) return null;
    const eintrag = { art, x, y, z, gier, seite, untergrund, tiefe: t, gewicht, zeit };
    puffer[naechster] = eintrag;
    naechster = (naechster + 1) % S.max;
    anzahl = Math.min(S.max, anzahl + 1); gesamt++;
    return eintrag;
  }
  // Abdrücke in der Reihenfolge ihres Entstehens (älteste zuerst)
  function liste() {
    const aus = [];
    for (let i = 0; i < anzahl; i++) aus.push(puffer[(naechster - anzahl + i + S.max) % S.max]);
    return aus;
  }
  function leere() { puffer.fill(null); naechster = 0; anzahl = 0; }

  return { melde, liste, leere, tiefe, istHart, get anzahl() { return anzahl; }, get gesamt() { return gesamt; } };
}
