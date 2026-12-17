// Anzeigen im Spielbild (Etappe E11): Option „Anzeigen ausblenden, wenn nichts zu tun ist“
export default {
  anzeigen: {
    ruheNachSek: 4,        // so lange ohne Anlass, dann treten die Anzeigen zurück
    ausdauerVoll: 0.985,   // Anteil der Ausdauer, ab dem der Balken als voll gilt
    tippenMs: 260,         // kürzeres Antippen des Spielbilds holt die Anzeigen zurück (Wischen nicht)
    tippenWeg: 12,         // Bildpunkte: weiter bewegt ist es ein Wischen
  },
};
