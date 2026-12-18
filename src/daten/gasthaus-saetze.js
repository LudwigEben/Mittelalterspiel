// Sätze im Gasthaus (Nebenzweig gasthaus): Sprechblasen der Leute, Gespräche der Gäste, Gerüchte und Hinweise auf
// Aufträge. Frei erfunden, kurz, heutiges Deutsch mit der Anrede „Ihr“ wie im übrigen Spiel. Quellenstatus: erfunden.
export const SAETZE = {
  wirt: {
    gruss: ['Kommt herein, am Feuer ist noch Platz.', 'Gott zum Gruß. Was darf es sein?', 'Setzt Euch, wo Ihr wollt.'],
    bestellt: 'Kommt sofort.',
    serviert: ['Bitte sehr.', 'Wohl bekomm’s.', 'Lasst es Euch schmecken.'],
    zuTeuer: 'Das reicht nicht. Kommt wieder, wenn Ihr mehr habt.',
    nichts: 'Wie Ihr wollt.',
    beschaeftigt: 'Einen Augenblick, ich bin gleich bei Euch.',
    abschied: ['Kommt gut nach Hause.', 'Bis zum nächsten Mal.'],
    // Gespräch mit dem Reisenden am Schanktisch (abwechselnd: Reisender, Wirt)
    reisender: [
      ['Wie ist der Weg nach Süden?', 'Trocken bis zur Furt. Nach Regen geht man besser oben am Hang.'],
      ['Gibt es hier ein Lager für die Nacht?', 'Oben im Stroh. Zwei Pfennige mit Decke.'],
      ['Noch einen Becher, Wirt.', 'Kommt sofort.'],
      ['Was gibt es Neues im Dorf?', 'Der Schmied sucht wieder Holz. Und am Bach liegt mehr Schlamm als Wasser.'],
    ],
    // Gerüchte: Der Wirt erzählt sie dem Reisenden; Hinweise auf Aufträge des Dorfs (siehe src/daten/auftraege.js)
    geruechte: [
      'Am Bach soll einer einen Beutel verloren haben.',
      'Die Alte backt morgens Brot. Wer früh kommt, bekommt es warm.',
      'Nachts schleicht ein Fuchs um die Hühner.',
      'Wer das Feuer im Dorf hütet, dem gibt man gern ein Abendbrot.',
    ],
    zapfen: 'Das Fass ist bald leer. Ich stech ein neues an.',
  },
  magd: {
    eintopf: ['Vorsicht, heiß!', 'Frisch vom Herd.'],
    tisch: ['Noch einen Krug?', 'So, wieder sauber.', 'Lasst Euch Zeit.'],
  },
  // Gespräch der beiden Gäste am Tisch: Zeilen abwechselnd gast1, gast2; lacht: Wer danach lacht
  gaeste: [
    { gast1: 'Und dann fiel er der Länge nach in den Trog.', gast2: 'Ha! Das hätte ich sehen wollen.', lacht: 'beide' },
    { gast2: 'Dein Ochse zieht schief, sagt der Nachbar.', gast1: 'Der Ochse zieht gerade. Der Pflug ist schief.', lacht: 'gast2' },
    { gast1: 'Auf Eure Gesundheit.', gast2: 'Und auf eine gute Ernte.', anstossen: true },
    { gast2: 'Morgen regnet es, sagt mein Knie.', gast1: 'Dein Knie hat öfter recht als der Pfarrer.', lacht: 'beide' },
  ],
  lachen: ['Ha!', 'Hahaha!', 'Ha, ha!'],
  herdgast: ['Ein gutes Feuer.', 'Die Kälte sitzt mir noch in den Knochen.', 'Hier bleibe ich, bis es dunkel ist.'],
  // Hinweis für eine spätere Etappe (nicht gebaut): Der Wirt bedient Verrufene nicht (Ruf im Dorf, siehe RUF_STUFEN
  // in src/daten/auftraege.js). Satz für diesen Fall:
  verrufen: 'Euch schenke ich nichts aus. Geht.',
};
