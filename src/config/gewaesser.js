// Wasser (Experiment, Etappe E4): Aussehen von Teich und Bach (src/welt/wasser.js, Erweiterung „wasser“).
// Der Detailgrad je Grafikstufe steht als „wasser“ in CONFIG.qualitaet.stufen (0 = einfache Fläche,
// 1 = Shader mit berechneten Wellen, 2 = Wellen aus einer Normalen-Textur, die beim Start berechnet wird).
export default {
  gewaesser: {
    flach: 0x7f8a5c,        // Farbe des Wassers über flachem Grund (trüb grünlich) …
    tief: 0x143233,         // … und in der Tiefe des Teichs
    bachTief: 0x24423c,     // der Bach ist klarer und heller
    dichte: 1.5,            // je Meter Weg durch das Wasser: Deckkraft 1 − e^(−Weg · dichte)
    bachDichte: 0.9,        // im Bach (klares Wasser: Kies und Geröll sind im Flachen zu sehen; Etappe M4)
    farbTiefe: 1.3,         // je Meter Tiefe: Übergang von der flachen zur tiefen Farbe
    rand: 0.07,             // m Wassertiefe, über die der Uferrand weich ausläuft (Etappe M4, vorher 0,045) …
    randAb: 0.025,          // … ab dieser Tiefe: Die Wasserkante liegt knapp innerhalb der Schnittlinie mit dem Gelände
    saum: 0.07,             // m Wassertiefe, bis zu der der Schaumsaum reicht
    saumTeich: 0.3,         // Deckkraft des Saums am Teich …
    saumBach: 0.45,         // … und am Bach
    schnellen: 0.4,         // Deckkraft der Schaumstreifen, wo der Bach schnell und flach fließt (Furten)
    spiegel: 0.92,          // Anteil der Himmelsspiegelung bei flachem Blick
    uferSpiegel: 0.85,      // so stark spiegeln sich bei flachem Blick die dunklen Ufer statt des Horizonts
    uferFarbe: 0x1b2613,    // Farbe dieser Spiegelung bei Tag (Bäume, Böschung)
    glanz: 240,             // Schärfe des Glitzerns von Sonne und Mond
    glanzStaerke: 0.85,
    glanzMax: 1.1, glanzMaxNacht: 6,   // Obergrenze des Glanzlichts bei Tag und bei Nacht (vor der Tonwertabstimmung)
    glanzNacht: 2.4,        // das Mondlicht ist schwach: sein Glitzern (und dessen Obergrenze) wird angehoben
    // Wellen: Steilheit bei Windstille und Zuwachs bei vollem Wind (Teich), Grundwert im Bach
    wellenRuhe: 0.05, wellenWind: 0.5, wellenBach: 0.22, wellenRegen: 0.1,
    wellenTempo: [0.45, 1.6],   // Tempo der Wellenbewegung bei Windstille und bei vollem Wind
    drift: 0.35,            // m/s, so schnell wandert das Wellenmuster des Teichs bei vollem Wind
    strom: 0.75,            // m/s, Fließtempo des Bachs im tiefen Lauf
    stromFurt: 2.6,         // höchstens so viel schneller fließt er über flachem Grund
    regenRinge: 1.0,        // Stärke der Tropfenringe bei vollem Regen
    // Eis: wächst vom Ufer zur Mitte. Eisanteil, ab dem es am Ufer beginnt und bei dem die Fläche geschlossen ist
    eisAb: 0.06, eisZu: 0.6, eisTiefe: 3.4,
    eisFarbe: 0xc9d9e1, eisDuenn: 0x6f8d96,
    textur: 256,            // Kantenlänge der berechneten Normalen-Textur (Detailgrad 2)
    schatten: { einfach: 0, niedrig: 0, mittel: 1, hoch: 1 },   // fallen Schatten auf das Wasser?
    // Steine im Bach (Mega-Auftrag 8.1, Erweiterung „flusssteine“): je Furt und vereinzelt im flachen Lauf
    steine: {
      jeFurt: 5, verstreut: 12,
      tiefe: [0.12, 0.85],    // m Wassertiefe, in der Steine an Furten liegen …
      tiefeLauf: [0.25, 1.2], // … und im übrigen Lauf (dort größere Brocken nahe den Ufern)
      ueber: [0.06, 0.3],     // m, so weit ragen sie aus dem Wasser
      groesse: [0.3, 0.7],    // m, waagrechter Halbmesser …
      breiteZuHoehe: 0.6,     // … mindestens so viel mal die Höhe des Steins
      eingesunken: 0.08,      // m, so tief liegt der Fuß im Kies
      wegFrei: 1.8,           // m Abstand vom Rand eines Wegs (dazu der Halbmesser): Furten bleiben frei begehbar
      abstand: 1.0,           // m Abstand zwischen zwei Steinen (zwischen ihren Rändern)
      naehe: 110,             // m: im Umkreis der Kamera zeichnet das Wasser Schaum und Wellen (höchstens acht Steine)
      schaum: 0.85,           // Deckkraft des Schaums
      schaumLauf: 0.6,        // Stärke an Steinen im ruhigeren Lauf (an Furten 1)
      kielwasser: 5.0,        // Länge des Kielwassers (in Halbmessern des Steins), über die es vergeht
    },
  },
  // Ufer (Erweiterung „ufer“): Schilf, Rohrkolben und Binsen in Büscheln, Seerosenblätter auf dem Teich,
  // springende Fische in der Dämmerung, Libellen im Sommer. Auf „einfach“ entfällt alles.
  ufer: {
    anzahl: { einfach: 0, niedrig: 420, mittel: 900, hoch: 1500 },   // Büschel und Blattgruppen insgesamt (ein Zeichenaufruf)
    textur: { einfach: 0, niedrig: 256, mittel: 512, hoch: 512 },    // Kantenlänge des gezeichneten Pflanzenbilds
    alphaTest: 0.4,
    // Wuchszonen nach Wassertiefe in m (negativ = über dem Wasserspiegel)
    schilf: { tiefe: [-0.12, 0.6], hoehe: [1.9, 2.9], breite: 0.62 },
    rohrkolben: { tiefe: [-0.05, 0.45], hoehe: [1.5, 2.1], breite: 0.6, anteil: 0.22 },   // Anteil unter dem Röhricht
    binsen: { tiefe: [-0.3, 0.15], hoehe: [0.6, 1.05], breite: 1.1 },
    seerosen: { tiefe: [0.55, 1.9], groesse: [1.3, 2.3] },
    fleck: 13,              // m, Größe der Röhricht-Bestände (dazwischen bleibt das Ufer frei)
    roehricht: 0.42,        // Anteil des Teichufers mit Röhricht
    bachBinsen: 0.3,        // Anteil der Bachufer mit Binsen
    wegFrei: 3.5,           // m, an Wegen und Furten wächst nichts
    wind: 0.55,             // m, so weit schwingen die Halmspitzen bei vollem Wind
    fische: { je: [3, 11], naehe: 70, staerke: 0.75 },   // Ringe springender Fische: Sekunden Abstand, nur im Umkreis der Figur
    libellen: { einfach: 0, niedrig: 0, mittel: 4, hoch: 7 },
    libelle: { revier: 4.5, hoehe: [0.35, 1.5], tempo: [3.5, 7], rast: [0.4, 2.4], naehe: 55, groesse: 1.6 },
  },
};
