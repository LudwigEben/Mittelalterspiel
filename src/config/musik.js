// Musik (Etappe E11): Gesang aus der Kapelle. Die Tonfolgen stehen in src/daten/musik.js.
export default {
  musik: {
    standard: 0.7,          // Startwert des Reglers „Musik“
    pegel: 0.9,             // Pegel der Stimme bei vollem Regler (vor Entfernung, Gesamtlautstärke und Stummschaltung)
    weite: 70, nah: 6,      // m: so weit dringt der Gesang aus der Kapelle, voller Pegel bis „nah“
    tiefpass: 1700,         // Hz: Die Stimme kommt durch Mauer und Tür, die Höhen bleiben drinnen
    rate: 22050,            // Abtastrate der erzeugten Stimme (halbe Rechenzeit; über 4 kHz liegt ohnehin nichts)
    // Stimme: Sekunden je einfachem Ton, Dehnung der gedehnten Töne, Versatz in Halbtönen gegenüber der Notation
    // (eine Oktave tiefer: Männerlage; die Notation des Chorals legt keine absolute Tonhöhe fest), Nachhall des Raums,
    // höchster Oberton (Hz; darüber lässt der Tiefpass ohnehin nichts durch)
    stimme: { einheit: 0.36, dehnung: 2, versatz: -12, hall: 1.3, hallAnteil: 0.28, grenze: 3200 },
    pause: { k: 0.3, m: 0.75, g: 1.5 },      // s Atem am Viertelstrich, am halben Strich und am Doppelstrich
    nachGlockeSek: 4,       // s Stille nach dem letzten Glockenschlag, dann setzt die Stimme ein
    // Anlässe: Stück und Zeitfenster (Uhrzeit, Spielstunden), in dem der Gesang beginnt; je Tag einmal
    anlaesse: [{ stueck: 'salveRegina', ab: 18, bis: 18.75 }],
  },
};
