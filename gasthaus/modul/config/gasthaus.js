// Gasthaus (Nebenzweig gasthaus): Stellschrauben. Inhalte (Maße, Einrichtung, Leute, Sätze, Preise, Kodex) stehen in
// src/daten/gasthaus*.js (auf dem Nebenzweig: gasthaus/modul/daten/). Werte je Grafikstufe als
// { einfach, niedrig, mittel, hoch }.
export default {
  gasthaus: {
    aktivRadius: 90,        // m um das Haus: nur hier werden Feuer, Rauch, Licht und Leute berechnet
    innenSicht: 32,         // m, bis hierhin sind Innenraum und Leute sichtbar (Kamera)
    // Einzelheiten im Innenraum (Binsen auf dem Boden, Geschirr, Vorräte, Kräuter): 0 = aus
    feinheiten: { einfach: 0, niedrig: 1, mittel: 1, hoch: 1 },
    leute: { einfach: 4, niedrig: 5, mittel: 6, hoch: 6 },   // so viele Leute sind im Gastraum
    rauch: { einfach: 4, niedrig: 6, mittel: 10, hoch: 14 }, // Rauchwolken je Quelle (Herd innen, Giebelöffnungen außen)
    schein: { einfach: 0, niedrig: 1, mittel: 1, hoch: 1 },  // nächtlicher Schein aus Fenstern, Ritzen und Giebel
    // Licht im Haus: Anteil von Sonne und Himmelslicht auf den Innenflächen (Licht kommt nur durch Tür und Fenster).
    // mitSchatten: Stufen mit Schattenkarte (dort hält das Haus die Sonne selbst ab); oben: Zuschlag für das
    // Himmelslicht im Obergeschoss (mehr Fensterfläche, kein Feuer)
    innenLicht: { sonne: 0.08, sonneMitSchatten: 1.0, himmel: 0.26, oben: 2.0 },
    // Fenster mit Horn oder Pergament: Helligkeit der Scheibe von innen bei vollem Tag (Faktor auf die Farbe)
    scheibe: { tag: 0.95, nacht: 0.03 },
    // Herdfeuer: Licht aus dem Vorrat des Dorfs (kraft = Anteil der Stärke eines Dorffeuers; kraftAussen, solange die
    // Kamera draußen ist und die Tür zu: das Licht schiene sonst durch die Mauern), Wärme wie ein Dorffeuer
    herd: { kraft: 0.85, kraftAussen: 0.08, flammen: 6 },
    // Licht der Talglichter und des Kienspans (ein eigenes Punktlicht, nur in der Nähe an)
    lampe: { staerke: 2.4, reichweite: 7.5, abfall: 1.6, farbe: 0xffa860, flackern: 0.12 },
    // Augenanpassung im Haus: so viel heller wird das Bild, wenn die Kamera drinnen ist (1 = keine)
    anpassung: { faktor: 1.2, dauer: 1.8 },
    // Schein aus Fenstern und Ritzen: Sonnenhöhe (Sinus), ab der er beginnt und bei der er voll ist (im Gasthaus
    // brennt das Feuer den ganzen Tag: Der Schein beginnt früher als in den Häusern des Dorfs)
    nacht: { ab: 0.12, voll: -0.02 },
    russ: 0.85,             // Schwärzung der Balken und Wände über dem Herd (0 … 1)
  },
};
