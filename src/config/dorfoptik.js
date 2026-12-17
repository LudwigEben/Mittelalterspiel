// Dorf-Optik (Experiment, Etappe E5): Oberflächen, Dächer, Wetter auf den Häusern
export default {
  dorfoptik: {
    // Kantenlänge je Lage der Feldtextur (0 = ohne Texturen: Flächenfarben wie bisher)
    kante: { einfach: 0, niedrig: 256, mittel: 512, hoch: 512 },
    anisotropie: { einfach: 1, niedrig: 1, mittel: 2, hoch: 4 },
    // Dächer: Steigung (Firsthöhe je halbe Spannweite), Dicke der Deckung, Überstand an Traufe und Giebel (m)
    dach: {
      stroh: { steil: 1.12, dicke: 0.32, traufe: 0.6, giebel: 0.45, first: 0.55 },
      schindel: { steil: 0.84, dicke: 0.09, traufe: 0.42, giebel: 0.32, first: 0.22 },
    },
    sockel: 0.3,            // Abdunklung am Wandfuß (Spritzwasser, Schmutz) …
    sockelHoehe: 0.8,       // … bis zu dieser Höhe (m)
    nassWand: 0.3,          // Abdunklung nasser Wände (unten und in Schlieren stärker)
    nassDach: 0.4,          // Abdunklung nasser Dächer und anderer Flächen unter freiem Himmel
    schneeAb: 0.3,          // Neigung (Normale nach oben), ab der Schnee liegen bleibt …
    schneeVoll: 0.6,        // … und ab der er deckt
    // Nächtlicher Schein aus Türritzen, Läden und Rauchlöchern der Wohnhäuser
    schein: {
      stufen: { einfach: 0, niedrig: 1, mittel: 1, hoch: 1 },
      ab: 0.05,             // Sonnenhöhe (Sinus), unter der der Schein beginnt …
      voll: -0.1,           // … und bei der er voll ist
      staerke: 1.0,
      flackern: 0.07,
    },
    // Flur: Ackerstreifen (Lage und Fruchtfolge in src/daten/dorfflur.js)
    flur: {
      woelbung: 0.2,        // m, Höhe der Streifenmitte über dem Gelände (Wölbacker; flach gehalten, weil die Füße dem Gelände folgen)
      // Rand des Streifens knapp über dem Gelände, fein geteilt (Etappe M4; vorher −0,05 m und 2 m: Der Rand schnitt
      // das Geländenetz und lief gezackt)
      rand: 0.015,          // m über dem Gelände
      schritt: 0.5,         // m, Teilung des Bodennetzes längs
      spalten: 6,           // Teilung quer
      halme: { einfach: 0, niedrig: 700, mittel: 1300, hoch: 2000 },   // Karten mit Halmen (0 = keine)
      halmBreite: 2.2,      // m, Breite einer Karte
      halmKachel: 2.0,      // m, Breite des Halmbilds
      alphaTest: 0.4,
      wind: 0.2,            // Ausschlag je Meter Halmhöhe bei voller Windstärke
    },
  },
};
