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
    // Abschnitte des Anlegens (s; Etappe M5 länger und mit mehr Handgriffen): hinknien, Platz bereiten (Boden freiräumen,
    // Steine setzen), Reisig legen, Scheite schichten, je Versuch Funken schlagen, anblasen, aufstehen
    dauer: { knien: 0.6, platz: 3.4, reisig: 2.4, schichten: 2.8, funken: 2.2, anblasen: 3.4, auf: 0.6, nachlegen: 1.2, setzen: 0.8 },
    schlaege: 4,              // Schläge mit dem Feuerstahl je Versuch
    // Der Zunder fängt nicht sofort: Chance je Versuch (der letzte Versuch gelingt immer); bei Regen oder Schnee seltener
    zuendChance: [0, 0.45, 0.8, 1], naesseMalus: 0.25,
    erstickt: 0.3,            // Chance, dass die junge Flamme beim ersten Anblasen wieder erstickt (dann noch einmal)
    // Schneeschmelze um brennende Feuer (m, s): Halbmesser, Anfang, bis zum vollen Kreis, bis der Schnee zurück ist;
    // im Zeitraffer entsprechend schneller
    schmelze: { radius: 9, anfang: 0.8, wachsenSek: 90, zurueckSek: 240, raffer: 30 },
    rastStunden: 1,           // „Rasten“ am Feuer: Zeitraffer um so viele Spielstunden
    sitzAbstand: 1.25,        // m vom Feuer zum Sitzstein
    glutStunden: 0.6,         // in der letzten Zeit brennt es kleiner
    sichtweite: 160,          // m, weiter entfernt wird es nicht gezeichnet
    rauch: 8,                 // Rauchwolken je Feuer im Vorrat (gezeigt werden so viele wie an den Feuern des Dorfs)
  },
  // Angeln am Teich und am Bach, Braten am Feuer
  angeln: {
    wurfweiten: [5, 3.8, 2.8],   // m, so weit vor der Figur wird nach Wasser gesucht (die weiteste passende Stelle zählt)
    tiefeMin: 0.22,           // m Wassertiefe an der Stelle des Schwimmers
    watMax: 0.3,              // m, tiefer im Wasser stehend wird nicht geangelt
    rute: 2.7,                // m Länge der Rute
    warten: [7, 18],          // s bis zum Biss (bei Tag und trockenem Wetter)
    // Dämmerung: Es beißt schneller; nachts langsamer (und andere Arten, siehe Daten); bei Regen schneller
    faktor: { daemmerung: 0.6, nacht: 1.5, regen: 0.7 },
    daemmerung: [[4.5, 7.5], [18, 21]], nacht: [21, 4.5],   // Uhrzeiten
    regenAb: 0.15,
    dauer: { ausholen: 0.55, wurf: 0.45, drill: 1.2, fang: 1.0, einholen: 0.8 },
    zupfer: [2.5, 6],         // s zwischen kleinen Ringen am Schwimmer (ein Fisch stupst den Köder an)
    bratSek: 5,               // s über dem Feuer, bis der Fisch gar ist
    bratNah: 2.0,             // m, so nah am Feuer erscheint „Fisch braten“
    saat: 1184,
  },
  // Mühlespiel gegen den Bauern am Feuer: Spieltisch (Baumscheibe auf einem Klotz) und Sitzklotz neben seinem Platz
  muehle: {
    gegner: 'bauer1',         // Kennung des Dorfbewohners (er sitzt am Feuer auf dem Platz dahinter)
    tisch: { x: -1.85, z: -7.32 },   // relativ zur Dorfmitte
    sitz: { x: -1.85, z: -8.38 },    // Klotz des Spielers; er blickt über das Brett nach Süden
    tischHoehe: 0.5, sitzHoehe: 0.42,
    einsatz: 1,               // Pfennige (wahlweise ohne Einsatz)
    fehler: 0.24,             // Anteil der Züge, bei denen der Gegner nicht aufpasst
    bedenkzeit: [0.9, 1.6],   // s, bis er zieht
    weite: 7,                 // m, weiter entfernt sitzt er nicht am Platz: kein Spiel
    dreh: 0.95,               // rad, so weit wendet er den Oberkörper zum Brett
    dauer: { setzen: 0.8 },
    sichtweite: 70,
  },
  // Glocke der Kirche läuten: Seil (bis Etappe M6 am Portal der Kapelle, Lage relativ zur Tür; jetzt im Chor, siehe
  // dorf/dorf.js), Schläge je Läuten, Wirkung auf die Bewohner
  gelaeut: {
    seil: { x: 0.85, vor: 0.16, unten: 0.95 },   // m neben der Türmitte, vor der Giebelwand, unteres Ende über dem Boden
    schlaege: 12,             // Schläge, wenn man bis zum Ende zieht
    ausklang: 2,              // so viele Schläge folgen noch, wenn man aufhört
    hub: 0.45,                // m, so weit geht das Seil beim Zug herab
    blickWeite: 60,           // m, in diesem Umkreis sehen die Bewohner zur Kirche
    blickSek: 5,              // s nach dem letzten Schlag sehen sie noch herüber
    dauer: { greifen: 0.45 },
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
