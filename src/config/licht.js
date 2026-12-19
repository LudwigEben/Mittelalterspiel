// Licht (Experiment, Etappe E2): Tonwertabstimmung, Belichtung nach Tageszeit, weiche Schatten, Himmelslicht
export default {
  licht: {
    // Tonwertabstimmung je Grafikstufe: 'neutral' (Khronos, farbtreu mit weichen Lichtern), 'aces', 'agx' oder
    // 'linear' (nur die Belichtung, ohne Mehrkosten: für „einfach“)
    tonwert: { einfach: 'linear', niedrig: 'neutral', mittel: 'neutral', hoch: 'neutral' },
    belichtung: {
      tag: 1.0,
      nacht: 1.0,           // die Nacht bleibt dunkel (ihre Helligkeit regelt die Einstellung „Nachthelligkeit“)
      daemmerung: 0.55,     // Zuschlag um Sonnenauf- und -untergang: Das warme Licht kommt zur Geltung
      schnee: 0.04,         // Abschlag bei geschlossener Schneedecke am Tag (sonst überstrahlt der Schnee)
      trueb: 0.2,           // Zuschlag unter geschlossener Wolkendecke
    },
    schattenWeich: { einfach: 0, niedrig: 0, mittel: 1.5, hoch: 1.6 },  // Unschärfe der Schattenkanten (Bildpunkte der Karte)
    himmelAnteil: 0.55,     // so weit folgt das Himmelslicht der Farbe des Himmels (0 … 1) …
    himmelTrueb: 0.8,       // … und unter geschlossener Wolkendecke fast ganz (graues statt bläuliches Licht)
    himmelHorizont: 0.4,    // Mischung aus Zenit und Horizont für das Himmelslicht …
    himmelHorizontAbend: 0.35, // … und Zuschlag in der Dämmerung (mehr vom warmen Horizont)
    sonneMinHoehe: 0.05,    // das Licht fällt nie flacher ein (Sinus); lange Schatten bei tief stehender Sonne bleiben
    bodenWarm: 0.8,         // so weit färbt das Sonnenlicht das vom Boden zurückgeworfene Licht
    schneeRueckstrahlung: 0.8,
  },
};
