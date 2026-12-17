// Tätigkeiten (Experiment, Etappe E9): Stellschrauben für Lagerfeuer, Pferd rufen und anbinden, Angeln, Mühlespiel
// und das Läuten der Glocke. Inhalte (Texte, Fischarten): src/daten/taetigkeiten.js
export default {
  lagerfeuer: {
    hoechstens: 2,            // eigene Feuer zugleich (das älteste weicht dem dritten)
    stundenJeScheit: 3,       // Spielstunden Brenndauer je Holzscheit
    hoechstStunden: 9,        // mehr Vorrat fasst ein Feuer nicht
    abstand: 0.85,            // m vor der Figur entsteht das Feuer
    freiRadius: 0.7,          // m, so viel Platz muss frei sein
    hausAbstand: 2.2,         // m Mindestabstand zu Wänden, Zäunen und anderen Hindernissen (Funkenflug)
    neigungMax: 0.35,         // größtes Gefälle (Höhe je Meter)
    nachlegenNah: 2.6,        // m, so nah gilt „Feuer anlegen“ im Inventar als Nachlegen
    knapp: 1,                 // Spielstunden: darunter drängt sich „Holz nachlegen“ vor die Fackel
    // Abschnitte des Anlegens (s): hinknien, schichten, Funken schlagen, anblasen, aufstehen
    dauer: { knien: 0.55, schichten: 1.7, funken: 1.9, anblasen: 1.0, auf: 0.5, nachlegen: 1.2, setzen: 0.8 },
    schlaege: 4,              // Schläge mit dem Feuerstahl
    rastStunden: 1,           // „Rasten“ am Feuer: Zeitraffer um so viele Spielstunden
    sitzAbstand: 1.25,        // m vom Feuer zum Sitzstein
    glutStunden: 0.6,         // in der letzten Zeit brennt es kleiner
    sichtweite: 160,          // m, weiter entfernt wird es nicht gezeichnet
    rauch: 8,                 // Rauchwolken je Feuer im Vorrat (gezeigt werden so viele wie an den Feuern des Dorfs)
  },
  // Pferd rufen (Pfiff) und anbinden
  pferdruf: {
    hoerweite: 70,            // m, weiter entfernt hört das Pferd den Pfiff nicht
    ankunft: 3.0,             // m vor der Figur bleibt es stehen
    hoechstSek: 45,           // s, danach gibt es auf
    trabTempo: 4.4,           // m/s auf dem Weg zur Figur
    wasserMax: 0.8,           // m, tieferes Wasser liegt nicht auf seinem Weg
    pause: 2.5,               // s zwischen zwei Pfiffen
    knopfAb: 7,               // m, erst ab diesem Abstand zum Pferd erscheint der Knopf „Pfiff“
    // Anbinden am Balken im Dorf (Lage aus den Dorfdaten): Standplatz des Pferdes vor dem Balken, Seite ohne Tränke
    abstand: 1.75,            // m vom Balken zum Standplatz
    bindeWeite: 6,            // m, so nah am Balken muss das Pferd stehen, damit es sich anbinden lässt
    bindeSek: 14,             // s, so lange darf der Weg zum Standplatz dauern
    balkenNah: 1.45,          // m, näher tritt es nicht an den Balken
    dauer: 1.5,               // s, Knoten schlagen bzw. lösen
    gabeKopf: 0.32,           // so weit senkt es den Kopf zur Hand (1 = bis zum Boden)
    gabeSek: 2.4,
  },
};
