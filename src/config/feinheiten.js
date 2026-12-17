// Himmel und Wetter: Feinheiten (Experiment, Etappe E12). Billige Einzelheiten, die Tageszeit, Wetter und
// Jahreszeit erlebbar machen. Jede ist je Grafikstufe an (1) oder aus (0); auf „einfach“ bleibt nur der Mond mit
// seinen Phasen (er gehört zum Himmel selbst).
export default {
  feinheiten: {
    an: {
      talnebel:       { einfach: 0, niedrig: 1, mittel: 1, hoch: 1 },   // Morgennebel in den Senken
      sonnenschein:   { einfach: 0, niedrig: 1, mittel: 1, hoch: 1 },   // sanftes Überstrahlen der Sonnenscheibe
      wolkenrot:      { einfach: 0, niedrig: 1, mittel: 1, hoch: 1 },   // Abendrot auf den Wolkenunterseiten
      mondhof:        { einfach: 0, niedrig: 1, mittel: 1, hoch: 1 },   // Schein um den Mond nach der Phase
      regenbogen:     { einfach: 0, niedrig: 1, mittel: 1, hoch: 1 },
      blitzlicht:     { einfach: 0, niedrig: 1, mittel: 1, hoch: 1 },   // der Blitz hellt Dunst und Regenschleier auf
      tropfen:        { einfach: 0, niedrig: 0, mittel: 1, hoch: 1 },   // Aufschlagspritzer des Regens am Boden
      atem:           { einfach: 0, niedrig: 1, mittel: 1, hoch: 1 },   // Atemwolken bei Kälte
      laub:           { einfach: 0, niedrig: 1, mittel: 1, hoch: 1 },   // fallendes Laub im Herbst
      gluehwuermchen: { einfach: 0, niedrig: 1, mittel: 1, hoch: 1 },
      insekten:       { einfach: 0, niedrig: 0, mittel: 1, hoch: 1 },   // Mückenschwärme über Sommerwiesen
      bluetenstaub:   { einfach: 0, niedrig: 0, mittel: 1, hoch: 1 },
      boeen:          { einfach: 0, niedrig: 0, mittel: 1, hoch: 1 },   // Böen laufen sichtbar durchs Gras
      staub:          { einfach: 0, niedrig: 1, mittel: 1, hoch: 1 },   // Staub unter Schritten und Hufen auf trockenem Weg
    },
    // Talnebel: am kühlen, feuchten, windstillen Morgen; die Sonne löst ihn auf. Die Dichte fällt mit der Höhe ab.
    talnebel: {
      dichte: 0.034,          // je Meter an der Grundhöhe bei voller Stärke (Sichtweite dort etwa 90 m)
      abfall: 5.5,            // m, über diese Höhe sinkt die Dichte auf gut ein Drittel
      ueberWasser: 1.0,       // m, Grundhöhe über dem tiefsten Wasserspiegel
      sonneVon: -0.32, sonneVoll: -0.12,   // Sonnenhöhe (Sinus): Der Nebel bildet sich vor der Morgendämmerung …
      sonneLoestAb: 0.14, sonneWeg: 0.42,  // … und löst sich mit steigender Sonne auf
      feuchte: { fruehling: 0.8, sommer: 0.45, herbst: 1, winter: 0.5 },
      feuchteNass: 0.5,       // Zuschlag bei nassem Boden (nach Regen auch im Sommer)
      kuehlBis: 12, warmAb: 19,   // °C: darunter voll, darüber kein Nebel
      windBis: 0.3, windWeg: 0.6, // Wind vertreibt ihn
    },
    wolkenrot: 0.6,           // Stärke des Abendrots auf den Wolkenunterseiten
    blitzNebel: 0.55,         // so weit hellt der Blitz den Dunst auf
    // Regenbogen: nach einem Schauer, wenn die tief stehende Sonne wieder durchkommt
    regenbogen: {
      schauerAbRegen: 0.3,    // ab dieser Regenstärke gilt es als Schauer
      aufbauStunden: 0.12,    // Spielstunden Regen, bis die Luft „voll“ ist
      abklingStunden: 0.5,    // so lange hängt der Regen nach dem Schauer noch in der Luft
      sonneBis: 0.5, sonneWeg: 0.64,   // Sonnenhöhe (Sinus): darüber läge der Bogen unter dem Horizont
      sonneAb: 0.35,          // Anteil des Sonnenlichts, der durch die Wolken kommen muss
      regenBis: 0.5,          // im dichten Regen selbst ist er nicht zu sehen
      staerke: 1,
    },
  },
};
