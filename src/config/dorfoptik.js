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
  },
};
