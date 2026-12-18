// Gasthaus (Nebenzweig gasthaus): Stellschrauben. Inhalte (Maße, Einrichtung, Leute, Sätze, Preise, Kodex) stehen in
// src/daten/gasthaus*.js (auf dem Nebenzweig: gasthaus/modul/daten/). Werte je Grafikstufe als
// { einfach, niedrig, mittel, hoch }.
export default {
  gasthaus: {
    aktivRadius: 90,        // m um das Haus: nur hier werden Feuer, Rauch, Licht und Leute berechnet
    innenSicht: 32,         // m, bis hierhin sind Innenraum und Leute sichtbar (Kamera)
    naheWeite: 14,          // m um das Haus: Ereignis „gasthaus“ (art: nahe), etwa für den Kodex-Eintrag zum Hauszeichen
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
    // --- Etappe G2: Abläufe ---
    // Tür: Öffnungswinkel (rad), Drehung des Rings und Hub des Riegels (rad), wie weit die Hand die Tür bewegt
    // (Anteil der Öffnung), Dauern der Abschnitte (s), freies Aufschwingen und Zufallen (s); sie fällt zu, wenn die
    // Figur weiter als zuAb (m) vom Durchgang entfernt ist, nach zuNachSek (s). anker: Standpunkte der Figur
    // [x, z, Blickrichtung] in Gebäudekoordinaten (außen; innen zum Öffnen; innen zum Schließen)
    tuer: {
      winkel: 1.62, ringWinkel: 0.8, riegelHub: 0.2,
      durchgang: 0.9,        // m, freier Durchgang für die Kollision (wie die Haustüren des Weilers: Das Pferd passt nicht hindurch)
      anstoss: { aussen: 0.15, innen: 0.35, zu: 0.74 },
      dauer: { greifen: 0.32, heben: 0.3, bewegen: 0.6, schieben: 0.6, los: 0.28 },
      aufDauer: 1.0, zuDauer: 1.4, zuAb: 1.4, zuNachSek: 1.2,
      anker: { aussen: [0.0, 3.92, Math.PI], innenAuf: [0.5, 2.98, -0.26], innenZu: [-0.62, 2.12, 0] },
    },
    // Schanktisch: Dauern der Abschnitte beim Trinken und Essen (s); eigene Börse, wenn das Spiel keine Pfennige
    // führt (Vorschau ohne die Erweiterung „auftraege“)
    schank: {
      eigenePfennige: 12,
      ellbogen: 0.95,       // rad: so weit hebt die Figur beim Trinken und Essen den Ellbogen seitlich an
      dauer: { greifen: 0.6, heben: 0.75, trinken: 1.9, absetzen: 0.8, los: 0.35, beissen: 0.45 },
    },
    // Gehtempo der Leute im Haus (m/s)
    gehen: { tempo: 1.0 },
    // Geräusche: Gesamtpegel der eigenen Klänge, Hörweite (m), Dämpfung durch die Wand (Anteil) und Tiefpass (Hz),
    // Gemurmel (Pegel drinnen und draußen, Hörweite), Herdfeuer (nur ohne die Feuer des Dorfs), Knarren der Dielen
    // im Obergeschoss (Anteil der Schritte)
    ton: { pegel: 1.0, weite: 14, wandDaempfung: 0.75, wandTiefpass: 700, murmeln: { innen: 0.5, aussen: 0.32, weite: 26 }, herd: 0.55, knarren: 0.35 },
    // Funken über dem Herd (je Grafikstufe; 0 = aus) und wie oft ein Scheit knackt (je Sekunde)
    funken: { einfach: 0, niedrig: 10, mittel: 18, hoch: 28 },
    knacken: 0.7,
  },
};
