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
      'Mein Vater sagt, ein Ritter muss früh aufstehen. Ich stehe immer früh auf. Fast immer.',
      'Ich habe einen Stock, der ist fast so lang wie ein Schwert.',
      'Wenn die Glocke läutet, muss ich mit in die Kirche. Da muss man still sitzen.',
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
      'Mutter webt jeden Nachmittag. Klack, klack, klack.',
      'Der Schmied schlägt zwölfmal, dann trinkt er. Ich habe es gezählt.',
      'Bis zur Furt sind es dreihundert Schritte. Meine Schritte.',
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
      'Die Katze schläft immer auf der Bank, wo die Sonne hinscheint.',
      'Abends bringt Vater die Schafe rein. Ich darf das Gatter halten.',
      'Ich kann schon bis zehn zählen. Jutta kann bis tausend.',
    ],
  },
};

// Sätze je nach Lage (vor den eigenen Sätzen)
export const KINDERLAGE = {
  faenger: ['Jetzt nicht, ich muss fangen!', 'Ich bin dran! Gleich hab ich sie.'],
  reitet: ['Ist das dein Pferd? Wie heißt es?', 'Darf ich mal aufsitzen? Nur einmal!', 'Pass auf, dass es nicht auf mich tritt.'],
  // (Etappe M8: je nach Jahreszeit und dem, was die Figur dabeihat)
  winter: ['Der Teich ist zugefroren! Hält das Eis dich?', 'Meine Finger sind ganz rot vor Kälte.', 'Im Winter gibt es nur Brei. Jeden Tag Brei.'],
  herbst: ['Die Äpfel fallen schon. Die kleinen schmecken am besten.', 'Bald wird gedroschen. Das ist laut.'],
  fisch: ['Hast du den Fisch selbst gefangen? Womit?', 'Der riecht aber!'],
  fackel: ['Wozu brauchst du am Tag eine Fackel?', 'Pass auf, dass du nichts anzündest!'],
};

// Kleine Spiele mit der Figur (Etappe M8, Auftrag 4.9): einmal am Tag je Kind; danach danken die Eltern mit einem
// Geschenk oder einem Hinweis. Orte relativ zur Dorfmitte.
export const ELTERN = { kind1: 'bauer2', kind2: 'magd', kind3: 'baeuerin2' };
export const KINDERSPIEL = {
  kind1: {
    art: 'wettlauf', frage: 'Wer zuerst an der Kirchentür ist! Machst du mit?', ja: 'Los!', nein: 'Jetzt nicht.', ziel: [0.9, 21.4],
    gewonnen: ['Du bist schnell. Aber ich werde schneller.', 'Das war Glück. Morgen gewinne ich.'],
    verloren: ['Erster! Ich bin Erster!', 'Siehst du? Ich werde Ritter.'],
    dank: 'Hanno redet von nichts anderem als von Eurem Wettlauf. Hier, nehmt ein Brot.', gabe: { brot: 1 },
  },
  kind2: {
    art: 'verstecken', frage: 'Spielen wir Verstecken? Du zählst bis zwanzig!', ja: 'Ich zähle.', nein: 'Jetzt nicht.',
    verstecke: [[19.6, 9.5], [16.8, 25.0], [-21.4, -20.4], [-11.4, 21.6], [18.9, -26.4]],
    gefunden: 'Gefunden! Du bist gut im Suchen.', zeit: 'Hier bin ich! Du hast mich nicht gefunden.',
    geheimnis: 'Ich verrate dir was: Unter dem flachen Stein am Brunnen liegt ein Pfennig. Den darfst du haben.',
    dank: 'Jutta sagt, Ihr habt mit ihr gespielt. Danke. Wenn Ihr in den Westwald geht: Dort lagern Leute, die man besser meidet.', gabe: {},
  },
  kind3: {
    art: 'apfel', frage: 'Hast du einen Apfel? Für mich und das Kalb.', ja: 'Hier, ein Apfel für dich.', nein: 'Leider nicht.',
    danke: 'Danke! Ein halber für mich, ein halber fürs Kalb.', keiner: 'Schade. Gertrud hat Äpfel am Baum, im Herbst.',
    dank: 'Kuno strahlt, Ihr habt ihm einen Apfel geschenkt. Das vergessen wir nicht. Hier, ein Brot.', gabe: { brot: 1 }, ruf: 0.25,
  },
};
export const SPIELTEXT = { zaehlen: 'Sie halten sich die Augen zu und zählen bis zwanzig …', schade: 'Schade.', los: 'Auf die Plätze … los!' };
