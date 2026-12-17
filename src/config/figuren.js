// Figuren (Experiment, Etappe E10): Mantel in Bewegung, Kinder im Dorf
export default {
  figuren: {
    mantel: {
      jeTempo: 0.055,       // Ausschlag des Mantels nach hinten je m/s (rad)
      hoechstens: 0.42,     // größter Ausschlag (rad)
      wind: 0.07,           // Flattern im Wind bei voller Windstärke (rad)
      schritt: 0.025,       // Mitschwingen im Schritt (rad)
      rate: 5,              // Trägheit des Tuchs (je Sekunde)
    },
    // Kinder spielen am Tag unter der Linde Fangen (erfunden; ihr Zustand wird nicht gespeichert)
    kinder: [
      { id: 'kind1', frau: false, kleid: 0x7d6a4a, haar: 0x8a6a42, massstab: 0.66 },
      { id: 'kind2', frau: true, kleid: 0x6b7a66, haar: 0x5a4130, haarfarbe: 0x9a7444, massstab: 0.62 },
      { id: 'kind3', frau: false, kleid: 0x8a8272, haar: 0x3a2a20, massstab: 0.56 },
    ],
    anzahl: { einfach: 2, niedrig: 2, mittel: 3, hoch: 3 },      // Kinder je Grafikstufe
    spielplatz: { x: -4, z: 9, radius: 6.5 },                    // Lage relativ zur Dorfmitte
    tagVon: 7.5, tagBis: 18.5,                                   // Uhrzeit, zu der sie draußen sind
    regenHeim: 0.3,                                              // ab dieser Regenstärke bleiben sie im Haus
    sicht: { einfach: 45, niedrig: 60, mittel: 90, hoch: 130 },  // m
    tempo: 2.5, tempoFaenger: 2.9, tempoBummeln: 1.5,            // m/s
    fangAbstand: 0.8, pauseSek: [1.2, 3.5],
    // Etappe M3: ansprechen (Reichweite wie bei den Bewohnern), zuhören (s), Körperradius für die Kollision (m)
    ansprechWeite: 1.8, zuhoerenSek: 4.5, radius: 0.2,
  },
};
