// Wald und Wiese (Experiment, Etappe E3): ausgearbeitete Bäume in der Nähe, einfache in der Ferne
export default {
  wald: {
    // Abstand von der Kamera in Metern, bis zu dem die Bäume mit Rinde und Laubkarten stehen (0 = nur die einfachen
    // Formen). Etappe M4: deutlich weiter (vorher 26 / 42 / 68) und mit Überblendung statt hartem Umschalten
    nah: { einfach: 0, niedrig: 38, mittel: 60, hoch: 92 },
    blende: 0.3,            // Anteil des Abstands, über den ausgearbeiteter Baum und Bildtafel ineinander übergehen
    nachfuehren: 0.14,      // nach diesem Anteil des Abstands wird die Auswahl der nahen Bäume erneuert
    schatten: { einfach: 0, niedrig: 0, mittel: 1, hoch: 1 },   // werfen die Laubkarten Schatten?
    alphaTest: 0.4,
    // Fernstufe: Kantenlänge eines Baumbilds in Bildpunkten (0 = keine Tafeln, einfache Formen in der Ferne)
    tafel: { einfach: 0, niedrig: 128, mittel: 256, hoch: 256 },
    tafelAlpha: 0.4,        // (Mega-Auftrag 8.2: wie die Laubkarten der nahen Bäume, vorher 0,3: Die Tafeln wirkten größer)
    // Helligkeit der Tafeln je Farbe, angeglichen an die nahen Bäume (Mega-Auftrag 8.2, gemessen an vier Stellen mit und
    // gegen die Sonne: dieselben Bäume nah und als Tafel)
    tafelTon: { laub: [0.57, 0.63, 0.64], nadel: [0.78, 0.82, 0.85] },
    wind: 0.42,             // m, Ausschlag der Kronenspitze bei voller Windstärke
    flattern: 0.16,         // m, Bewegung einzelner Laubkarten
    schneeKrone: 0.85,      // Deckkraft des Schnees auf Kronen
    frischBis: 0.6,         // Anteil des Frühlings, bis zu dem das Laub hellgrün ist
  },
  // Unterwuchs: Büsche im Umkreis der Kamera, Krautschicht (Farn, Blumen, Pilze, Grasbüschel) als mitwanderndes Feld
  unterwuchs: {
    buschWeite: { einfach: 0, niedrig: 50, mittel: 75, hoch: 115 },   // m, Umkreis der Büsche (0 = keine)
    // (Etappe M4) Zum Rand hin lichter statt zugleich aus dem Boden wachsend: jede Pflanze endet bei einem eigenen
    // Anteil des Halbmessers zwischen den ersten beiden Werten und wächst auf den letzten Metern davor (dritter Wert)
    // (Mega-Auftrag 8.2: Überblenden über mindestens 20 m und durch Auflösen; vorher [0,72; 0,97; 4] und [0,42; 0,97; 3])
    // (der erste Wert je Grafikstufe, damit das Überblenden überall mindestens 20 m lang ist)
    buschBlende: [{ niedrig: 0.55, mittel: 0.6, hoch: 0.6 }, 0.97, 12],
    feldBlende: [{ niedrig: 0.39, mittel: 0.5, hoch: 0.55 }, 0.97, 8],
    fernBlumen: 0.8,          // so deutlich zeigt der Boden jenseits der Krautschicht helle Blumenflecken
    buschRaster: 8,           // m, ein möglicher Busch je Rasterzelle
    buschRand: 0.4,           // Anteil besetzter Zellen am Waldrand …
    buschWald: 0.07,          // … im Wald
    buschWiese: 0.012,        // … und auf der Wiese
    holunder: 0.32,           // Anteil Holunder unter den Büschen (sonst Hasel)
    // Pflanzen der Krautschicht und Kantenlänge des mitwandernden Felds (Etappe M4: größer, vorher 180 / 460 / 950
    // Pflanzen auf 46 m; die Dichte in der Nähe bleibt etwa gleich)
    feld: { einfach: 0, niedrig: 420, mittel: 1700, hoch: 4200 },
    feldKachel: { einfach: 46, niedrig: 70, mittel: 88, hoch: 100 },
    muster: 17,               // m, Größe der Teppiche und Bestände
    alphaTest: 0.42,
    wind: 0.1,                // Ausschlag je Meter Wuchshöhe bei voller Windstärke
    herbst: 0.65,             // so stark vergilbt die Krautschicht im Herbst
  },
};
