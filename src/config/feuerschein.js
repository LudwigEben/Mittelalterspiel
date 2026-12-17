// Feuerschein (Etappe M4): Lichthof um die Flammen, auch aus großer Entfernung sichtbar
export default {
  feuerschein: {
    hoechstens: 24,           // so viele Feuer tragen einen Schein
    groesse: 0.9,             // m, Halbmesser des Hofs in der Nähe
    mindestWinkel: 0.008,     // rad: so klein wird der Schein in der Ferne höchstens (Halbmesser gut zehn Bildpunkte auf dem iPad)
    hoehe: 0.2,               // m über dem Ort des Feuers
    farbe: [1.0, 0.55, 0.2],  // Farbe (wird zum Bild addiert)
    tag: 0.12,                // Helligkeit am Tag …
    nacht: 0.85,              // … und in der Nacht
    innen: 0.45,              // Anteil für Herdfeuer im Haus (durch Tür und Läden zu sehen)
  },
};
