// Kinder am Dorfplatz (Etappe M3, Auftrag 4.9): Namen, Eigenheiten und Sätze frei erfunden. Jedes Kind hat eine eigene
// Art; dazu kommen Sätze je nach Lage (beim Fangen, wenn die Figur reitet). Kinder duzen den Knappen.
export const KINDER = {
  kind1: {
    name: 'Hanno', art: 'will Ritter werden und prahlt gern',
    saetze: [
      'Bist du ein Ritter? Noch nicht? Ich werde einer.',
      'Ich laufe schneller als Kuno. Viel schneller.',
      'Wenn ich groß bin, habe ich ein Schwert und ein Pferd mit weißen Füßen.',
      'Kannst du mir zeigen, wie man aufs Pferd springt?',
      'Wernher hat gesagt, ich darf bald den Blasebalg treten.',
    ],
  },
  kind2: {
    name: 'Jutta', art: 'zählt alles und weiß alles',
    saetze: [
      'Ich habe heute schon viermal gefangen. Hanno keinmal.',
      'Gertrud hat elf Hühner. Ich habe sie gezählt.',
      'Mutter sagt, die Linde ist älter als das ganze Dorf.',
      'Du hast Dreck an den Schuhen. Bis hier.',
      'Am Bach gibt es Krebse. Wenn man still ist, sieht man sie.',
    ],
  },
  kind3: {
    name: 'Kuno', art: 'der Kleinste, schüchtern, mag Tiere',
    saetze: [
      'Ich soll nicht mit Fremden reden.',
      'Der Hund vom Schmied beißt nicht. Nur Katzen.',
      'Hast du einen Apfel?',
      'Die anderen sind immer schneller.',
      'Das Kalb im Stall ist meins. Fast.',
    ],
  },
};

// Sätze je nach Lage (vor den eigenen Sätzen)
export const KINDERLAGE = {
  faenger: ['Jetzt nicht, ich muss fangen!', 'Ich bin dran! Gleich hab ich sie.'],
  reitet: ['Ist das dein Pferd? Wie heißt es?', 'Darf ich mal aufsitzen? Nur einmal!', 'Pass auf, dass es nicht auf mich tritt.'],
};
