// Bedienung im Spielbild (Etappe M1): Lage und Größe der neuen Bedienelemente, Zoom, figurbezogene Steuerung.
// Maße in Bildpunkten vom rechten bzw. unteren Bildrand, zusätzlich zur Safe-Area des Geräts.
export default {
  bedienung: {
    // Aktionsknopf (das Bedienelement des Interaktionssystems): erscheint, sobald etwas zu tun ist, mit Symbol und
    // Beschriftung der Aktion; darüber die Auswahlleiste, wenn mehrere Aktionen möglich sind
    aktion: { rechts: 26, unten: 300, hoehe: 54, breiteMin: 140 },
    auswahl: { abstand: 8, hoehe: 48, hoechstens: 3 },
    // Tasche: Knopf in der Leiste oben rechts (stelle 0 = ganz links in der Leiste), Mindestbreite
    tasche: { stelle: 0, breite: 64 },
    // Antippen in Menüseiten: löst beim Loslassen aus, wenn sich der Finger höchstens so weit bewegt hat
    tippenWeg: 12, tippenMs: 900,
  },
  // Zoom mit zwei Fingern bzw. dem Mausrad. faktor: 1 = Normalsicht. Unter 1 rückt die Schulterkamera weiter weg;
  // über 1 rückt sie heran (bis heranBis), danach wechselt die Sicht in einen Fernblick aus Augenhöhe, und der
  // Bildwinkel wird enger (bis zum größten Faktor). Die Kamerakollision bleibt bestehen.
  zoom: {
    min: 0.3, max: 4.5,     // (Mega-Auftrag 2.3: weiter hinaus, vorher 0,55)
    heranBis: 1.7,          // bis zu diesem Faktor rückt die Schulterkamera heran (Abstand: schulterAbstand / Faktor, mindestens nahAbstand)
    nahAbstand: 1.25,       // m, kürzester Abstand der Schulterkamera beim Heranzoomen
    fernAb: 2.1,            // um diesen Faktor wechselt die Kamera in den Blick aus Augenhöhe (die Figur verdeckt nichts)
    fernUebergang: 0.35,    // Breite des Übergangs (Faktor)
    mausrad: 0.0016,        // je Rad-Einheit
    rate: 18,               // 1/s, weiches Nachführen (Mega-Auftrag 2.3: schneller, vorher 10)
    reitenMin: 0.45,        // beim Reiten weiter weg nur bis zu diesem Faktor (vorher 0,7)
    // Zwei Finger: Spreizen oder Kneifen um diesen Anteil der Bildbreite ändert den Faktor um das Doppelte
    // (unabhängig vom Anfangsabstand der Finger; vorher galt das Verhältnis der Fingerabstände)
    pinchVerdopplung: 0.5,
    zeit: 0.22,             // s, Nachführen des Kameraabstands bei einer Zoomänderung (ohne Hindernis; sonst heranZeit/zurueckZeit)
  },
  // Figurbezogene Steuerung (Einstellung, Standard aus): Stick hoch vorwärts in Blickrichtung der Figur, runter
  // rückwärts (die Figur behält die Blickrichtung), links und rechts dreht sie sich. Die Kamera folgt gedämpft.
  steuerung: {
    drehRate: 2.4,          // rad/s bei voller Auslenkung nach links oder rechts (zu Fuß)
    drehRateEgo: 2.0,       // rad/s in der Ego-Sicht
    drehForm: 1.3,          // über 1: kleine Ausschläge zur Seite drehen feiner (voller Ausschlag unverändert)
    drehEinsatz: 18, drehEnde: 75, // 1/s, so weich setzt die Drehung ein und klingt sie aus
    rueckwaerts: 1.7,       // m/s, Tempo beim Rückwärtsgehen (kein Sprint rückwärts)
    seitAb: 0.25,           // Anteil der Auslenkung zur Seite, ab dem sich die Figur dreht
    vorAb: 0.3,             // Anteil nach vorn oder hinten, ab dem sie geht
    kameraRate: 2.6,        // 1/s, Nachführen der Kamera hinter die Figur
    kameraPauseSek: 1.2,    // s nach dem Wischen, in denen die Kamera nicht nachgeführt wird
    pferdRueckwaerts: 0.7,  // m/s, das Pferd tritt langsam zurück
    // (Mega-Auftrag 7.3) Zurücktreten beginnt, wenn der Stick weiter als vorAb nach hinten zeigt und höchstens
    // rueckKegel × |nach hinten| zur Seite; es bleibt, solange er weiter als vorAb × rueckHalten nach hinten und höchstens
    // rueckKegelHalten zur Seite zeigt (Hysterese: kein Springen zwischen Zurücktreten und Antreten an der Schwelle).
    // Anfahren und Anhalten beim Zurücktreten (m/s²)
    pferdRueckHalten: 0.5, pferdRueckKegel: 1.4, pferdRueckKegelHalten: 2.8, pferdRueckAnfahren: 1.5, pferdRueckBremsen: 1.8,
    pferdDreh: 1.6,         // Lenkausschlag des Pferdes bei voller Auslenkung zur Seite (rad Abweichung)
  },
};
