// Aktionen gegenüber Figuren (Etappe M1): Hand schütteln und umarmen. Inhalte: src/daten/aktionen.js
export default {
  aktionen: {
    armLaenge: 0.535,       // m, Schulter bis Handmitte der Gegenfiguren (vor dem Maßstab der Figur)
    handschlag: {
      abstand: 0.8,         // m zwischen beiden
      dauer: 1.9,           // s
      hoehe: 0.58,          // Anteil der Körpergröße der Figur: Höhe, in der sich die Hände treffen
      hub: 0.035,           // m, Auf und Ab beim Schütteln
      takt: 14,             // rad/s
      ruf: 0.25,            // Ruf beim ersten Händedruck mit jemandem aus dem Dorf (kennenlernen; Skala −10 … +10)
    },
    umarmen: {
      abstand: 0.6,         // m (Mega-Auftrag 4.4: mindestens 0,6 m Mittelpunktabstand; vorher 0,46)
      dauer: 2.4,           // s
    },
  },
};
