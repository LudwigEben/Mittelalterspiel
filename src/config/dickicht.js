// Dichter Wald (Etappe M9): Dickichte, Freihacken mit der Axt, Nachwachsen, Wild in der Deckung. Orte und Sträucher:
// src/daten/dickicht.js.
export default {
  dickicht: {
    raster: 1.25,                // m zwischen den Sträuchern des Kerns (mit Versatz)
    sperre: 0.8,                 // m, Halbmesser der Sperre je Strauch (Figur und Pferd kommen nicht hindurch)
    rand: 1.4,                   // m, Breite des Saums aus niedrigen Ranken außen (sperrt nicht)
    sicht: { einfach: 90, niedrig: 120, mittel: 170, hoch: 230 },   // m, so weit ist ein Dickicht zu sehen
    schatten: { einfach: false, niedrig: false, mittel: true, hoch: true },   // nur die Klumpen (ohne Bilder); die Bildkarten werfen keine
    reichweite: 1.6,             // m vom Rand der Sperre: so nah muss die Figur sein, damit „Dickicht hacken“ erscheint
    hiebe: 4,                    // Hiebe je Strauch
    ausdauer: 7,                 // Ausdauer je Hieb (die Leiste fasst 100)
    verschnaufen: 1.2,           // s: so lange nach dem letzten Hieb erholt sich die Ausdauer noch nicht (beim Hacken nie)
    holz: 1,                     // Holzscheite je gefälltem Strauch
    ausholen: 0.42, hieb: 0.17, zurueck: 0.32,   // s je Abschnitt eines Hiebs
    // Nachwachsen: Aus dem Stock treiben neue Ruten aus; nach so vielen Spielstunden ist der Strauch wieder dicht und
    // sperrt (32 Stunden = ein geraffter Spieljahreslauf aus vier Jahreszeiten zu 8 Stunden). Steht dort gerade die
    // Figur oder das Pferd, wartet er.
    nachwachsen: 32,
    hinweisSek: 30,              // s zwischen zwei Hinweisen „Zu dicht“ (ohne Axt)
    // Wild in der Deckung: Rotwild und Rehe in dieser Entfernung (m) fliehen ins nächste Dickicht und bleiben dort
    // eine Weile (s); kommt die Figur näher als abstand (m), brechen sie auf der anderen Seite aus
    wild: { weite: 75, bleibSek: [45, 100], abstand: 11 },
  },
};
