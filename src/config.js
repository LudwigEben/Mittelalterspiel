// Zentrale Konfiguration: alle Stellschrauben des Spiels an einer Stelle.
// Spielinhalte (Orte, Hindernisse, Texte) stehen in src/daten/.

export const VERSION = '0.1.0';
export const STUFE = 1;
export const SPIELSTAND_VERSION = 1;

export const CONFIG = {
  figur: {
    groesse: 1.78,          // m (ab Stufe 3 im Figurenbaukasten wählbar)
    radius: 0.28,           // m, Kollisionsradius
    masse: 72,              // kg Körpermasse
    traglast: 5,            // kg, einfache Kleidung des Knappen (ab Stufe 3 aus dem Inventar)
  },

  bewegung: {
    gehen: 1.9,             // m/s
    laufen: 4.8,            // m/s
    schleichen: 0.9,        // m/s
    beschleunigung: 13,     // m/s² am Boden
    bremsen: 15,            // m/s² am Boden ohne Eingabe
    beschleunigungLuft: 2.5,// m/s² in der Luft
    drehrate: 9,            // 1/s, wie schnell sich die Figur in Laufrichtung dreht
    schwerkraft: 9.81,      // m/s²
    sprunghoehe: 0.6,       // m ohne Last
    stufenhoehe: 0.45,      // m, bis hierhin steigt die Figur ohne Sprung (etwa Kniehöhe)
    abstiegshoehe: 0.5,     // m, bis hierhin steigt die Figur ab, ohne zu fallen
    kletterDauer: 0.42,     // s, Hochziehen auf eine Kante, die im Sprung in Stufenhöhe erreicht wird
        stufenTempoGehen: 0.8,  // m/s, Höchsttempo auf Stufen und beim Übersteigen (Schritt für Schritt)
    stufenTempoLaufen: 1.5,
    maxNeigungGrad: 40,     // steilere Hänge sind nicht begehbar
    hangBremse: 0.9,        // Tempoverlust je 100 % Steigung bergauf
    hangSchub: 0.25,        // Tempogewinn bergab (begrenzt)
    rutschTempo: 2.2,       // m/s, Abrutschen an zu steilen Hängen
    fussRand: 0.1,          // m, Toleranz beim Stehen auf Kanten
  },

  ausdauer: {
    max: 100,
    laufenProSek: 6,
    erholungGehen: 5,
    erholungStehen: 11,
    sprungKosten: 7,
    kletterKosten: 4,
    hangFaktor: 2.0,        // Mehrverbrauch je 100 % Steigung
    erschoepftBis: 25,      // nach völliger Erschöpfung erst ab diesem Wert wieder laufen
  },

  gewicht: {
    tempoVerlustProKg: 0.005,   // Anteil je kg Traglast
    sprungVerlustProKg: 0.009,
    ausdauerProKg: 0.012,
  },

  wasser: {
    watTiefeMax: 1.1,       // m, tieferes Wasser ist in Stufe 1 gesperrt (Schwimmen/Ertrinken: Stufe 4)
    bremse: 0.7,            // Tempoverlust bei maximaler Wattiefe
  },

  beine: {
    schrittGrund: 0.42,     // m, Schrittlänge = Grund + Tempo * proTempo
    schrittProTempo: 0.22,
    schrittKnick: 2.2,      // m/s, darüber wächst die Schrittlänge langsamer (Laufschritt)
    schrittProTempoLauf: 0.1,
    schwungAnteil: 0.46,    // Anteil des Schrittzyklus, in dem ein Fuß in der Luft ist
    hubGehen: 0.07,         // m, Fußhub ohne Hindernis
    hubLaufen: 0.17,
    freiraum: 0.07,         // m, Abstand über Hindernissen beim Übersteigen
    standbreite: 0.1,       // m, seitlicher Abstand der Füße von der Körpermitte
    wippen: 0.022,          // m, Auf und Ab des Beckens
    ruheSchwelle: 0.14,     // m, ab dieser Abweichung setzt die Figur im Stand nach
    ruheSchrittDauer: 0.26, // s
  },

  kamera: {
    sichtfeld: 68,
    schulterAbstand: 3.1,
    schulterSeite: 0.5,
    schulterHoehe: 0.92,    // Anteil der Körpergröße
    empfindlichkeitMaus: 0.0024,
    empfindlichkeitTouch: 0.0052,
    neigungMin: -1.25,
    neigungMax: 1.2,
  },

  zeit: {
    echtSekundenProSpielstunde: 60, // Standard: 1 Spielstunde = 1 Echtminute
    startStunde: 8,
    startTagImJahr: 150,    // Ende Mai (Jahreszeiten folgen in Stufe 2)
    breitengrad: 50.2,      // etwa Mittelrhein/Wetterau
    zeitrafferStundenProSek: 1.6,
    zeitrafferMaxSek: 6,    // längere Wartezeiten laufen entsprechend schneller
    mondzyklusTage: 29.53,
  },

  qualitaet: {
    stufen: {
      niedrig: { name: 'niedrig', sichtweite: 190, schatten: 0,    schattenRadius: 0,  pixel: 1.0,  pflanzen: 1200, partikel: 500 },
      mittel:  { name: 'mittel',  sichtweite: 300, schatten: 1024, schattenRadius: 36, pixel: 1.5,  pflanzen: 4500, partikel: 1200 },
      hoch:    { name: 'hoch',    sichtweite: 430, schatten: 2048, schattenRadius: 60, pixel: 2.0,  pflanzen: 9000, partikel: 2200 },
    },
    reihenfolge: ['niedrig', 'mittel', 'hoch'],
    start: 'mittel',
    auto: {
      zielTablet: 30,       // Bilder pro Sekunde
      zielComputer: 60,
      messfensterSek: 3,
      hochNachSek: 12,      // so lange muss die Bildrate komfortabel sein, bevor hochgestuft wird
      sperreNachAbstufungSek: 180,
    },
  },

  speichern: {
    schluessel: 'mittelalterspiel.stand',
    einstellungenSchluessel: 'mittelalterspiel.einstellungen',
    autoIntervallSek: 60,
    erinnerungMinuten: 30,
  },

  ton: { lautstaerke: 0.7 },

  graswelt: { kachel: 64 },   // m, Kantenlänge des mitwandernden Grasfelds
};
