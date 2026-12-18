// Tiere (Experiment, Etappe E6): Hoftiere, Wild und Vögel. Arten und Orte: src/daten/tiere.js
export default {
  tiere: {
    // Zahl der Tiere je Grafikstufe (jedes Tier mit Skelett kostet eigene Zeichenaufrufe)
    anzahl: {
      huhn: { einfach: 3, niedrig: 4, mittel: 6, hoch: 7 },
      schaf: { einfach: 3, niedrig: 4, mittel: 5, hoch: 6 },
      rind: { einfach: 1, niedrig: 1, mittel: 2, hoch: 2 },
      schwein: { einfach: 1, niedrig: 1, mittel: 2, hoch: 2 },
      hund: { einfach: 1, niedrig: 1, mittel: 1, hoch: 1 },
      hirsch: { einfach: 2, niedrig: 2, mittel: 3, hoch: 4 },
      reh: { einfach: 2, niedrig: 2, mittel: 3, hoch: 3 },      // (Etappe M9)
      hase: { einfach: 1, niedrig: 2, mittel: 3, hoch: 4 },
      fuchs: { einfach: 1, niedrig: 1, mittel: 1, hoch: 1 },
      ente: { einfach: 2, niedrig: 3, mittel: 4, hoch: 5 },
      kraehe: { einfach: 2, niedrig: 3, mittel: 5, hoch: 7 },
      greif: { einfach: 1, niedrig: 1, mittel: 1, hoch: 1 },
      schwalbe: { einfach: 0, niedrig: 4, mittel: 7, hoch: 10 },
      schwarm: { einfach: 0, niedrig: 20, mittel: 40, hoch: 70 },
    },
    // Modelle mit Skelett (Rind, Hirsch, Fuchs) statt der einfachen Formen: 0 = nie („einfach“)
    modelle: { einfach: 0, niedrig: 1, mittel: 1, hoch: 1 },
    schatten: { einfach: 0, niedrig: 0, mittel: 1, hoch: 1 },
    rechenWeite: 170,        // m: Tiere jenseits davon ruhen (weder Verhalten noch Bewegung)
    // Etappe M3: Figur und Tiere schieben sich (ueberlapp: so viel dürfen sich die Kreise schneiden, m; tierAnteil:
    // so viel der Überlappung nimmt ein leichtes Tier auf; leicht: bis zu diesem Radius gilt ein Tier als leicht)
    stoss: { ueberlapp: 0, tierAnteil: 0.6, leicht: 0.35 },     // (Mega-Auftrag 4.3: ohne Überlappung, vorher 0,05 m)
    sichtWeite: { einfach: 80, niedrig: 105, mittel: 140, hoch: 180 },   // m: jenseits davon werden sie nicht gezeichnet
    skelettWeite: 60,        // m: jenseits davon steht die Animation eines Modells still
    // Tag und Nacht nach der Sonnenhöhe: Darunter gehen Stalltiere heim, darüber kommen sie heraus
    stallAb: -0.03, hofAb: 0.03,
    regenStall: 0.45,        // ab dieser Regenstärke suchen die Hühner den Stall auf
    // Wie weit die Figur als Störung wirkt (Faktor auf die Abstände der Art)
    scheu: { schleichen: 0.45, stehen: 0.8, laufen: 1, sprint: 1.35, reiten: 1.5 },
    dreh: 2.6,               // rad/s, Wendigkeit beim Gehen
    beschleunigung: 3.2,     // m/s² beim Antritt
    hangMax: 0.85,           // steileres Gelände betreten Tiere nicht
    spurenMax: 320,          // Ringpuffer der Fährten
    spurMass: 1.5,           // Fährten sind zum Erkennen etwas vergrößert
    lautWeite: 70,           // m, Hörweite der Laute
    // Hofhund
    hund: {
      // Wachhund (Etappe M5): Türpunkt so weit vor der Tür, Liegeplatz so weit seitlich; ab wacheAb m bis zur Tür wacht
      // er, stellt sich höchstens stellAbstand m vor die Tür, knurrt, wenn die Figur näher als tuerNah an die Tür kommt
      // (alle knurrSek); nach Hand hinhalten oder Streicheln bleibt er stillSek still (dann lässt er sich streicheln)
      vorTuer: 1.2, liegeSeite: 1.7, wacheAb: 14, stellAbstand: 1.5, tuerNah: 2.4, knurrSek: 2.6, stillSek: 12, handDauer: 2.6,
      kommtAb: 13, bleibtBei: 1.3, folgtSek: 22, leine: 46,   // m, m, s, m (weiter folgt er vom Hof nicht)
      bellAb: 24, bellSek: [1.1, 2.4], bellDauer: 11, bellPegel: 0.6, bellWeite: 150,
      // gehetzt (Etappe M7, bei schlechtem Ruf): ab hetzAb m rennt er hin, bleibt hetzAbstand m vor der Figur, höchstens
      // hetzSek s lang, danach hetzPause s Ruhe
      hetzAb: 30, hetzAbstand: 2.2, hetzSek: 25, hetzPause: 20,
      wedeln: 9, wedelWeite: 0.55,     // rad/s, rad
    },
    // Vögel am Himmel
    himmel: {
      kraehenHoehe: [22, 48], kraehenRadius: [50, 130], kraehenTempo: [8, 11],
      greifHoehe: [70, 95], greifRadius: [38, 60], greifTempo: 9,
      schwalbenHoehe: [2.5, 10], schwalbenRadius: 26, schwalbenTempo: [9, 13],
      schwarmHoehe: [26, 44], schwarmTempo: 13, schwarmAlleSek: [50, 110], schwarmBreite: 15,
      dorfWeite: 170,        // m: Schwalben nur, wenn die Figur so nah am Dorf ist
    },
    // Füttern und Streicheln
    zuwendung: { naehe: 1.15, dauer: 2.2, bekanntSek: 600, namen: { hund: 'Hund', schaf: 'Schaf', rind: 'Rind' } },   // (namen: Beschriftung „… streicheln“, Etappe M1)
  },
};
