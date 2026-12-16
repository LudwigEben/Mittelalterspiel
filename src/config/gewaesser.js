// Wasser (Experiment, Etappe E4): Aussehen von Teich und Bach (src/welt/wasser.js, Erweiterung „wasser“).
// Der Detailgrad je Grafikstufe steht als „wasser“ in CONFIG.qualitaet.stufen (0 = einfache Fläche,
// 1 = Shader mit berechneten Wellen, 2 = Wellen aus einer Normalen-Textur, die beim Start berechnet wird).
export default {
  gewaesser: {
    flach: 0x7f8a5c,        // Farbe des Wassers über flachem Grund (trüb grünlich) …
    tief: 0x143233,         // … und in der Tiefe des Teichs
    bachTief: 0x24423c,     // der Bach ist klarer und heller
    dichte: 1.5,            // je Meter Weg durch das Wasser: Deckkraft 1 − e^(−Weg · dichte)
    farbTiefe: 1.3,         // je Meter Tiefe: Übergang von der flachen zur tiefen Farbe
    rand: 0.045,            // m Wassertiefe, über die der Uferrand weich ausläuft
    saum: 0.07,             // m Wassertiefe, bis zu der der Schaumsaum reicht
    saumTeich: 0.3,         // Deckkraft des Saums am Teich …
    saumBach: 0.6,          // … und am Bach
    spiegel: 0.92,          // Anteil der Himmelsspiegelung bei flachem Blick
    uferSpiegel: 0.85,      // so stark spiegeln sich bei flachem Blick die dunklen Ufer statt des Horizonts
    uferFarbe: 0x1b2613,    // Farbe dieser Spiegelung bei Tag (Bäume, Böschung)
    glanz: 240,             // Schärfe des Glitzerns von Sonne und Mond
    glanzStaerke: 0.85,
    glanzNacht: 2.4,        // das Mondlicht ist schwach: sein Glitzern wird angehoben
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
  },
};
