// Wald und Wiese (Experiment, Etappe E3): ausgearbeitete Bäume in der Nähe, einfache in der Ferne
export default {
  wald: {
    // Umkreis in Metern, in dem die Bäume mit Rinde und Laubkarten stehen (0 = nur die einfachen Formen)
    nah: { einfach: 0, niedrig: 26, mittel: 42, hoch: 68 },
    nachfuehren: 0.14,      // nach diesem Anteil des Umkreises wird die Auswahl der nahen Bäume erneuert
    schatten: { einfach: 0, niedrig: 0, mittel: 1, hoch: 1 },   // werfen die Laubkarten Schatten?
    alphaTest: 0.4,
    // Fernstufe: Kantenlänge eines Baumbilds in Bildpunkten (0 = keine Tafeln, einfache Formen in der Ferne)
    tafel: { einfach: 0, niedrig: 128, mittel: 256, hoch: 256 },
    tafelAlpha: 0.3,
    wind: 0.42,             // m, Ausschlag der Kronenspitze bei voller Windstärke
    flattern: 0.16,         // m, Bewegung einzelner Laubkarten
    schneeKrone: 0.85,      // Deckkraft des Schnees auf Kronen
    frischBis: 0.6,         // Anteil des Frühlings, bis zu dem das Laub hellgrün ist
  },
  // Unterwuchs: Büsche im Umkreis der Kamera, Krautschicht (Farn, Blumen, Pilze, Grasbüschel) als mitwanderndes Feld
  unterwuchs: {
    buschWeite: { einfach: 0, niedrig: 50, mittel: 75, hoch: 115 },   // m, Umkreis der Büsche (0 = keine)
    buschRaster: 8,           // m, ein möglicher Busch je Rasterzelle
    buschRand: 0.4,           // Anteil besetzter Zellen am Waldrand …
    buschWald: 0.07,          // … im Wald
    buschWiese: 0.012,        // … und auf der Wiese
    holunder: 0.32,           // Anteil Holunder unter den Büschen (sonst Hasel)
    feld: { einfach: 0, niedrig: 180, mittel: 460, hoch: 950 },       // Pflanzen der Krautschicht
    feldKachel: 46,           // m, Kantenlänge des mitwandernden Felds
    muster: 17,               // m, Größe der Teppiche und Bestände
    alphaTest: 0.42,
    wind: 0.1,                // Ausschlag je Meter Wuchshöhe bei voller Windstärke
    herbst: 0.65,             // so stark vergilbt die Krautschicht im Herbst
  },
};
