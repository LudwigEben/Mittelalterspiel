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
      // Mega-Auftrag N4: geschlossener Bestand. Deckfläche mit Halmstruktur in decke.anteil der Halmhöhe auf allen Stufen
      // (ab Halmhöhe ab m; über die nächsten ueber m steigt sie ungleichmäßig aus dem Boden), an den Rändern der Streifen
      // eine Schürze bis zum Boden. Um die Kamera dichte Büschel aus drei gekreuzten Karten (radius m, abstand m zwischen
      // zwei Büscheln, höchstens max je Stufe; neu verteilt, sobald sich die Kamera um neuAb m bewegt hat; in den letzten
      // rand m des Umkreises sinken sie in die Deckfläche; ohne Textur halme gezeichnete Halme je Karte)
      decke: { anteil: 0.86, ab: 0.25, ueber: 0.12, schritt: 1.0 },
      buesche: { einfach: { radius: 4, abstand: 0.55, max: 160 }, niedrig: { radius: 6, abstand: 0.5, max: 520 }, mittel: { radius: 10, abstand: 0.4, max: 2100 }, hoch: { radius: 13, abstand: 0.36, max: 4100 } },
      // (nah: unter diesem waagrechten Abstand zur Kamera sinken die Büschel ein, ab der Hälfte ganz: Sie lägen sonst
      // bildfüllend vor der Kamera)
      busch: { breite: 0.5, hoehe: [0.86, 1.08], neuAb: 1.5, rand: 2.5, halme: 7, nah: 1.0 },
      // Schneise (Mega-Auftrag N4.3): Breite = Körperbreite aus den Kollisionsgrößen (Figur und Leute 2 × CONFIG.figur.radius,
      // Pferd 2 × CONFIG.pferd.radius, Tiere die Breite ihrer Gestalt) plus zugabe m; kern: Anteil des Halbmessers mit
      // voller Wirkung (dazwischen weicher Rand); liegt: Höhe der gelegten Halme als Anteil der Umgebung; Ringpuffer max
      // Stücke, im Spielstand die jüngsten speichern; ein neues Stück nach schritt m, bis vor m voraus; nur ab Halmhöhe ab
      // m; Raster der Maske rasterM m, geladen höchstens alle hochladenSek s; leute, tiere: Bewohner und Kinder bzw. Tiere
      // legen ebenfalls Schneisen. Die Halme richten sich nicht wieder auf (ein Wiederaufrichten wäre ungeprüft).
      schneise: { zugabe: 0.04, kern: 0.6, liegt: 0.2, max: 600, speichern: 240, schritt: 0.3, vor: 0.25, ab: 0.35, rasterM: 0.2, hochladenSek: 0.15, leute: true, tiere: true },
      // Rascheln je Tritt durch stehendes Getreide (Mega-Auftrag N4.5): ab Tempo ab m/s; Stärke laut bei 3 m/s (mit dem
      // Tempo hoch 0,7), zu Pferd mal pferd; bei voller Nässe um nass dumpfer; in schon gelegten Halmen um gelegt leiser
      rascheln: { ab: 0.4, laut: 0.55, pferd: 1.4, nass: 0.7, gelegt: 0.6 },
      // Obergrenze der Flur je Stufe (alle Netze der Flur samt Schatten, im Getreide gemessen; Test N4)
      budget: { einfach: { aufrufe: 6, dreiecke: 45000 }, niedrig: { aufrufe: 7, dreiecke: 55000 }, mittel: { aufrufe: 8, dreiecke: 80000 }, hoch: { aufrufe: 8, dreiecke: 90000 } },
    },
  },
};
