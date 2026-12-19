// Musik (Etappe E11, Mega-Auftrag N5): Gesang aus den Kirchen. Die Tonfolgen stehen in src/daten/musik.js, die Anlässe
// in src/daten/kirchenmusik.js.
export default {
  musik: {
    standard: 0.7,          // Startwert des Reglers „Musik“
    pegel: 0.9,             // Pegel der Stimme bei vollem Regler (vor Entfernung, Gesamtlautstärke und Stummschaltung)
    weite: 70, nah: 6,      // m: so weit dringt der Gesang aus der Kirche, voller Pegel bis „nah“
    tiefpass: 1700,         // Hz: Die Stimme kommt durch Mauer und Tür, die Höhen bleiben drinnen
    // (Mega-Auftrag N5.6) draußen bei geschlossener bzw. offener Tür: Pegel und Tiefpass; drinnen voller Pegel ohne Filter
    raum: { zu: { pegel: 0.6, tiefpass: 1500 }, auf: { pegel: 0.9, tiefpass: 3200 }, innen: { pegel: 1 } },
    rate: 22050,            // Abtastrate der erzeugten Stimme (halbe Rechenzeit; über 4 kHz liegt ohnehin nichts)
    // Stimme: Sekunden je einfachem Ton, Dehnung der gedehnten Töne, Versatz in Halbtönen gegenüber der Notation
    // (eine Oktave tiefer: Männerlage; die Notation des Chorals legt keine absolute Tonhöhe fest), Nachhall des Raums,
    // höchster Oberton (Hz; darüber lässt der Tiefpass ohnehin nichts durch); silben: Vokale der lateinischen Silben,
    // konsonanten: dazu angedeutete Konsonanten (N5.4; false: nur die Vokalfärbung)
    stimme: { einheit: 0.36, dehnung: 2, versatz: -12, hall: 1.3, hallAnteil: 0.28, grenze: 3200, silben: true, konsonanten: true },
    pause: { k: 0.3, m: 0.75, g: 1.5 },      // s Atem am Viertelstrich, am halben Strich und am Doppelstrich
    zwischenSek: 4,         // s Stille zwischen zwei Stücken einer Folge
    nachGlockeSek: 4,       // s Stille nach dem letzten Glockenschlag, dann setzt die Stimme ein
    // (N5.7) Erzeugung im Worker: Bögen im Voraus; wartet ein Bogen länger als warteSek, bleibt er stumm (die Zeit läuft)
    worker: true, vorausBoegen: 1, warteSek: 1.5,
    // (N5.6) Mund des Sängers je Vokal (Anteil der vollen Öffnung) und Kopf (rad, nach oben)
    mund: { a: 1, o: 0.8, e: 0.65, u: 0.5, i: 0.45, n: 0.15, konsonant: 0.3 }, kopfHeben: 0.06,
  },
};
