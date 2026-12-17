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
    ruf: {
      min: -20, max: 40,
      gabe: 1,               // Ruf für einen gereichten Gegenstand
      gabenJeTag: 4,         // höchstens so viele Gaben zählen je Spieltag
      diebstahl: -3,         // fremde Dinge aus Häusern und Truhen, wenn es jemand sieht
      zeugenWeite: 16,       // m, so weit sieht ein Bewohner (freie Sicht vorausgesetzt)
      bettAb: 'bekannt',     // ab dieser Stufe darf man im Bett des Holzhauses schlafen
      rabattAb: 'geachtet',  // ab dieser Stufe kostet alles über einem Pfennig einen Pfennig weniger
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
