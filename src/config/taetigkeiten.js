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
};
