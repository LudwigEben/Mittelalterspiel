// Aufträge, Ruf und kleine Wirtschaft (Experiment, Etappe E8): Stellschrauben. Inhalte: src/daten/auftraege.js
export default {
  auftraege: {
    startPfennige: 2,
    sichtweite: 90,          // m, weiter entfernt werden Bruchholz, Fallobst, Früchte und der Beutel nicht gezeichnet
    gespraech: {
      weite: 3.6,            // m, weiter entfernt endet das Gespräch
      zeichenSek: 0.055,     // s je Zeichen: so lange bleibt ein Satz in der Sprechblase (mindestens sprechSek der Bewohner)
      hoechstSek: 11,
    },
    // Ruf im Dorf (Etappe M7: Skala −10 bis +10, Start 0; vorher −20 bis +40). Stufen mit Untergrenze (ab); Namen und
    // Schwellen der Reaktionen (Kennung einer Stufe: ab bzw. bis zu dieser Stufe). Ältere Spielstände rechnet die
    // Erweiterung „auftraege“ beim Laden um (negativ halbiert, positiv geviertelt).
    ruf: {
      min: -10, max: 10, start: 0,
      stufen: [
        { id: 'verhasst', name: 'verhasst', ab: -10 },
        { id: 'verrufen', name: 'verrufen', ab: -7.5 },
        { id: 'zwielichtig', name: 'zwielichtig', ab: -3.5 },
        { id: 'fremd', name: 'unbekannt', ab: -0.5 },
        { id: 'bekannt', name: 'bekannt', ab: 0.5 },
        { id: 'geachtet', name: 'geachtet', ab: 3.5 },
        { id: 'vertraut', name: 'vertraut', ab: 6.5 },
        { id: 'hochgeachtet', name: 'hochgeachtet', ab: 7.5 },
      ],
      gabe: 0.25,            // Ruf für einen gereichten Gegenstand
      gabenJeTag: 4,         // höchstens so viele Gaben zählen je Spieltag
      diebstahl: -1,         // fremde Dinge aus Häusern und Truhen, wenn es jemand sieht
      ablehnen: -0.25,       // einem aus dem Dorf die Hilfe abschlagen (einmal je Auftrag)
      abbrechen: -0.5,       // einen angenommenen Auftrag aus dem Dorf abbrechen
      zeugenWeite: 16,       // m, so weit sieht ein Bewohner (freie Sicht vorausgesetzt)
      bettAb: 'bekannt',     // ab dieser Stufe darf man im Bett des Holzhauses schlafen
      rabattAb: 'geachtet',  // ab dieser Stufe kostet alles über einem Pfennig einen Pfennig weniger
      aufschlagBis: 'zwielichtig',   // bis zu dieser Stufe kostet alles einen Pfennig mehr
      handelAb: 'zwielichtig',       // darunter handelt im Dorf niemand mit der Figur
      auftraegeAb: 'fremd',          // darunter vergibt im Dorf niemand Aufträge
      hinweiseAb: 'geachtet',        // ab hier geben die Leute Hinweise und warnen
      tuerenZuBis: 'verrufen',       // bis hier sind die Wohnhäuser verriegelt, die Hunde lassen die Figur nicht vorbei
      hundeHetzenBis: 'verhasst',    // bis hier werden die Hunde auf die Figur gehetzt (sie bellen und folgen, beißen nicht)
      vertreibenBis: 'verhasst',     // bis hier treten die Leute der Figur entgegen und weisen sie aus dem Dorf
    },
    // Essen: schnellere Erholung der Ausdauer für einige Minuten (Echtzeit), kein Hungerzwang
    satt: { sekunden: { brot: 300, apfel: 120, bratfisch: 420 }, faktor: 1.6, hoechstSek: 600 },
    // Sammelstellen: Bruchholz am Waldrand, Fallobst unter den Apfelbäumen (wachsen am nächsten Spieltag nach)
    // (Bruchholz: Waldrand westlich der Äcker, um diesen Punkt in Weltkoordinaten; die Apfelbäume stehen in den Dorfdaten)
    holz: { stellen: 6, abstand: 11, x: -108, z: 168, bis: 48 },
    aepfelJeBaum: 3,
    // Wasser tragen: Der volle Eimer verträgt kein Rennen und kein Springen
    wasser: { sprungAb: 1.6, pferdTempo: 3.2 },
    // Fährte zum verlorenen Beutel: Beginn am Weg nördlich des Dorfs, Richtung und Länge (Weltkoordinaten); sie führt
    // durch die feuchte Senke der Weltdaten (Fläche „senke“), der Beutel liegt an ihrem Ende im Schlamm
    faehrte: { x: -14, z: 53, richtung: [-0.76, -0.65], laenge: [14.5, 12, 9.5], bogen: 0.9, schritt: 0.62, sichtAb: 60 },
    feuerwache: { ab: 20, bis: 4, morgen: 6, feuer: { x: -3.5, z: -6 }, abstand: 1.15 },   // Uhrzeiten; Feuer (relativ zur Dorfmitte), Standplatz nördlich davon
    hirte: { x: 109, z: 23.5, kleid: 0x8c877c, haar: 0x5a4a38, sichtweite: 140 },
    trog: { x: -9.9, z: 12.5 },                   // Standplatz des Pferdes am Ende der Tränke (relativ zur Dorfmitte)
    pferdTrinktSek: 2.5,
  },
};
