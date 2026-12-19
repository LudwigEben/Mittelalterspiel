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
    // Schwebeteilchen (alle Arten in einem Zeichenaufruf): größte Zahl je Art und Grafikstufe
    teilchen: {
      tropfen:        { einfach: 0, niedrig: 0,  mittel: 70, hoch: 130 },
      atem:           { einfach: 0, niedrig: 12, mittel: 20, hoch: 28 },
      laub:           { einfach: 0, niedrig: 10, mittel: 18, hoch: 26 },      // (Mega-Auftrag N1: deutlich weniger zugleich)
      gluehwuermchen: { einfach: 0, niedrig: 16, mittel: 30, hoch: 48 },
      insekten:       { einfach: 0, niedrig: 0,  mittel: 48, hoch: 84 },
      bluetenstaub:   { einfach: 0, niedrig: 0,  mittel: 30, hoch: 50 },
      staub:          { einfach: 0, niedrig: 10, mittel: 20, hoch: 32 },
    },
    windDrift: 2.6,           // m/s, so schnell treiben Laub, Blütenstaub und Staub bei vollem Wind
    // Aufschlagspritzer des Regens: kleine Kronen am Boden im Umkreis vor der Kamera (nicht auf Wasser, nicht im Haus)
    tropfen: { radius: 8, voraus: 4, dauer: [0.24, 0.4], groesse: 0.3 },
    // Atemwolken von Figur und Pferd: unter „ab“ Grad schwach, unter „voll“ deutlich
    atem: { ab: 6, voll: 2, ruheSek: 3.6, eilSek: 1.3, pferdRuheSek: 2.9, pferdEilSek: 0.9, stossSek: 0.4, groesse: 0.2, pferdGroesse: 0.3, dauer: [1.5, 2.2], pferdBis: 45 },
    // Fallendes Laub im Herbst: von den Kronen der Laubbäume im Umkreis, im Wind mehr
    laub: { fall: [0.8, 1.4], dauerMax: 10 },     // (Mega-Auftrag N1: Zahl, Größe und Umkreis in CONFIG.laub)
    // Glühwürmchen: warme, trockene, windarme Nächte im Frühsommer, an Bäumen über Gras und Waldboden
    gluehwuermchen: { sommerBis: 0.6, fruehlingAb: 0.9, waermerAls: 11, nachtAb: 0.8, windBis: 0.5, umkreis: 26, dauer: [9, 16], hoehe: [0.3, 1.7], groesse: 0.45 },
    // Mückenschwärme über Sommerwiesen und am Ufer, am stärksten bei tiefer Sonne
    insekten: { waermerAls: 13, windBis: 0.5, schwarm: [12, 18], streuung: 0.4, alleSek: 2.6, weite: [5, 13], hoehe: [1.1, 2.1], dauer: [9, 13], groesse: 0.04 },
    // Blütenstaub: sonnige Tage von Spätfrühling bis Hochsommer über den Wiesen
    bluetenstaub: { fruehlingAb: 0.35, sommerBis: 0.75, jeSek: 4, weite: [1.5, 10], hoehe: [0.3, 2.4], dauer: [6, 10], groesse: [0.03, 0.055] },
    // Staub auf trockenen Wegen: unter eiligen Schritten und Hufen, bei starkem Wind auch von selbst. mit: Anteil des
    // Lauftempos, den die Wolke mitbekommt (sonst läge sie sofort hinter der Kamera)
    staub: { trockenUnter: 0.15, schrittAb: 0.45, hufAb: 0.3, groesse: 0.3, hufGroesse: 0.42, dauer: [1.1, 1.7], mit: 0.6, windAb: 0.6, windJeSek: 1.4 },
    // Böen: Wellen, die mit dem Wind durchs Gras laufen
    boeen: { windAb: 0.3, windVoll: 0.75 },
  },
};
