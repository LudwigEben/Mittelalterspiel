// Aufträge, Ruf und kleine Wirtschaft (Experiment, Etappe E8): Stellschrauben. Inhalte: src/daten/auftraege.js
export default {
  auftraege: {
    startPfennige: 2,
    gespraech: {
      weite: 3.6,            // m, weiter entfernt endet das Gespräch
      zeichenSek: 0.055,     // s je Zeichen: so lange bleibt ein Satz in der Sprechblase (mindestens sprechSek der Bewohner)
      hoechstSek: 11,
    },
    ruf: {
      min: -20, max: 40,
      gabe: 1,               // Ruf für einen gereichten Gegenstand
      gabenJeTag: 3,         // höchstens so viele Gaben zählen je Spieltag
      diebstahl: -4,         // fremde Dinge aus Häusern und Truhen, wenn es jemand sieht
      zeugenWeite: 16,       // m, so weit sieht ein Bewohner (freie Sicht vorausgesetzt)
      bettAb: 'bekannt',     // ab dieser Stufe darf man im Bett des Holzhauses schlafen
      rabattAb: 'geachtet',  // ab dieser Stufe kostet alles über einem Pfennig einen Pfennig weniger
    },
    // Essen: schnellere Erholung der Ausdauer für einige Minuten (Echtzeit), kein Hungerzwang
    satt: { sekunden: { brot: 300, apfel: 120 }, faktor: 1.6, hoechstSek: 600 },
    // Sammelstellen: Bruchholz am Waldrand, Fallobst unter den Apfelbäumen (wachsen am nächsten Spieltag nach)
    holz: { stellen: 6, abstand: 14, von: 44, bis: 140 },
    apfelbaeume: [{ x: 22, z: -3 }, { x: -21.5, z: -3.5 }],   // relativ zur Dorfmitte
    aepfelJeBaum: 3,
    // Wasser tragen: Der volle Eimer verträgt kein Rennen und kein Springen
    wasser: { sprungAb: 1.6, pferdTempo: 3.2 },
    // Fährte zum verlorenen Beutel: Beginn am Weg nördlich des Dorfs, Richtung und Länge (Weltkoordinaten)
    faehrte: { x: -17.5, z: 56.5, richtung: [-0.94, -0.34], laenge: [21, 17, 13, 26], schritt: 0.62, sichtAb: 60 },
    feuerwache: { ab: 20, bis: 4, morgen: 6 },   // Uhrzeiten
    hirte: { x: 109, z: 23.5, kleid: 0x8c877c, haar: 0x5a4a38 },
    trog: { x: -9.9, z: 12.5 },                   // Standplatz des Pferdes am Ende der Tränke (relativ zur Dorfmitte)
    pferdTrinktSek: 2.5,
  },
};
