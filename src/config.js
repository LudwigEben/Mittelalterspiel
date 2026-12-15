// Zentrale Konfiguration: alle Stellschrauben des Spiels an einer Stelle.
// Spielinhalte (Orte, Hindernisse, Texte) stehen in src/daten/.

export const VERSION = '0.1.1';
export const STUFE = 1;
export const SPIELSTAND_VERSION = 1;

export const CONFIG = {
  figur: {
    groesse: 1.78,          // m (ab Stufe 3 im Figurenbaukasten wählbar)
    radius: 0.28,           // m, Kollisionsradius
    masse: 72,              // kg Körpermasse
  },

  // Vorläufige Gewichtsklassen der Ausrüstung zum Testen (Einstellungen → „Ausrüstung“).
  // Sie werden in Stufe 3 durch den Figurenbaukasten ersetzt.
  // kg: Gewicht der Ausrüstung; schwimmKosten: Faktor auf den Ausdauerverbrauch beim Schwimmen;
  // schwimmTempo: Faktor auf das Schwimmtempo.
  ausruestung: {
    start: 'ohne',
    klassen: {
      ohne:   { name: 'ohne',   kg: 0,  schwimmKosten: 1,   schwimmTempo: 1 },
      leicht: { name: 'leicht', kg: 14, schwimmKosten: 2.4, schwimmTempo: 0.8 },
      schwer: { name: 'schwer', kg: 32, schwimmKosten: 14,  schwimmTempo: 0.5 },
    },
  },

  bewegung: {
    gehen: 1.9,             // m/s
    laufen: 4.8,            // m/s, auf festem Boden unbegrenzt möglich
    sprint: 6.8,            // m/s, kostet Ausdauer
    schleichen: 0.9,        // m/s, geduckt
    beschleunigung: 13,     // m/s² am Boden
    bremsen: 15,            // m/s² am Boden ohne Eingabe
    beschleunigungLuft: 2.5,// m/s² in der Luft
    drehrate: 10,           // 1/s, Drehung der Figur in die gewünschte Richtung (Anteil der Abweichung je Sekunde)
    drehMin: 4,             // rad/s, Mindest-Drehtempo
    drehMax: 9,             // rad/s, Höchst-Drehtempo (halbe Drehung in etwa 0,4 s)
    wendeTempo: 1.2,        // m/s, unterhalb davon dreht sich die Figur erst und geht dann los
    wendeWinkelMin: 0.5,    // rad, ab dieser Abweichung wird das Losgehen gebremst …
    wendeWinkelMax: 1.2,    // rad, … und ab dieser ganz zurückgehalten, bis die Figur gedreht ist
    schwerkraft: 9.81,      // m/s²
    sprunghoehe: 0.6,       // m ohne Last
    stufenhoehe: 0.45,      // m, bis hierhin steigt die Figur ohne Sprung (etwa Kniehöhe)
    abstiegshoehe: 0.5,     // m, bis hierhin steigt die Figur ab, ohne zu fallen
    kletterDauer: 0.42,     // s, Hochziehen auf eine Kante, die im Sprung in Stufenhöhe erreicht wird
    stufenTempoGehen: 0.8,  // m/s, Höchsttempo auf Stufen und beim Übersteigen (Schritt für Schritt)
    stufenTempoLaufen: 1.5,
    stufenVorausProTempo: 0.17, // s, so weit voraus (Tempo × Wert) wird vor Stufen und Hindernissen abgebremst
    stufenVorausMax: 0.9,   // m, höchstens so viel zusätzlich zur Grundweite von 0,45 m
    maxNeigungGrad: 40,     // steilere Hänge sind nicht begehbar
    hangBremse: 0.9,        // Tempoverlust je 100 % Steigung bergauf
    hangSchub: 0.25,        // Tempogewinn bergab (begrenzt)
    rutschTempo: 2.2,       // m/s, Abrutschen an zu steilen Hängen
    fussRand: 0.1,          // m, Toleranz beim Stehen auf Kanten
  },

  // Ausdauer: Gehen und Laufen kosten auf festem Boden nichts. Es kosten nur
  // Sprint, Laufen auf schwierigem Untergrund, Schwimmen, Springen und Hochziehen.
  ausdauer: {
    max: 100,
    sprintProSek: 4.5,      // Verbrauch im Sprint (ohne Ausrüstung etwa 22 s)
    erholungStehen: 14,     // Erholung je Sekunde
    erholungGehen: 9,
    erholungLaufen: 4,
    sprungKosten: 7,
    kletterKosten: 4,
    hangFaktor: 2.0,        // Mehrverbrauch im Sprint je 100 % Steigung
    erschoepftBis: 25,      // nach völliger Erschöpfung erst ab diesem Wert wieder Sprint
  },

  gewicht: {
    tempoVerlustProKg: 0.005,   // Anteil je kg Ausrüstung
    sprungVerlustProKg: 0.009,
    ausdauerProKg: 0.012,       // Mehrverbrauch je kg (Sprint, schwieriger Untergrund, Sprung)
  },

  // Untergrundarten. widerstand: Tempoverlust (0 … 1); ausdauerLaufen: Verbrauch je Sekunde
  // beim Laufen (Gehen kostet nichts); erschoepft: zusätzlicher Tempoverlust bei leerer Ausdauer.
  // Flachwasser wirkt anteilig nach Wassertiefe (voll an der Schwimmtiefe).
  // Matsch und Schnee sind vorbereitet und kommen ab Stufe 2 im Gelände vor.
  untergrund: {
    fest: { widerstand: 0, ausdauerLaufen: 0, erschoepft: 0 },   // gilt für alle nicht genannten Arten
    arten: {
      sand:        { widerstand: 0.22, ausdauerLaufen: 2.5, erschoepft: 0.3 },
      matsch:      { widerstand: 0.3,  ausdauerLaufen: 3,   erschoepft: 0.35 },
      schnee:      { widerstand: 0.35, ausdauerLaufen: 3.5, erschoepft: 0.4 },
      flachwasser: { widerstand: 0.7,  ausdauerLaufen: 4,   erschoepft: 0.3 },
    },
    pruefAbstand: 0.4,      // m, nach dieser Strecke wird der Untergrund neu bestimmt
  },

  wasser: {
    schwimmTiefe: 1.2,      // m, ab dieser Wassertiefe schwimmt die Figur von selbst
    schwimmHysterese: 0.12, // m, erst so viel flacher steht sie wieder
    schwimmTempo: 1.1,      // m/s ohne Ausrüstung
    schwimmBeschleunigung: 2.6,
    schwimmBremsen: 1.8,
    schwimmKostenProSek: 1.5,   // Ausdauer je Sekunde ohne Ausrüstung (etwa 65 s)
    schwimmRuheAnteil: 0.5,     // Anteil davon beim Treiben auf der Stelle
    sinkDauer: 1.4,         // s, Untergehen bei leerer Ausdauer, danach zurück ans Ufer
    sinkTempo: 0.5,         // m/s
    rettungAusdauer: 35,    // Ausdauer nach dem Zurücksetzen ans Ufer
    uferTiefeMax: 0.05,     // m, bis zu dieser Wassertiefe gilt ein Standpunkt als sicheres Ufer
    hueftTiefe: 0.2,        // m, Becken unter der Wasseroberfläche beim Schwimmen
    augenUeberWasser: 0.14, // m, Kamerahöhe über dem Wasser (Ego) beim Schwimmen
    augenVor: 0.85,         // m, Kamera vor dem Becken (Ego) beim Schwimmen, damit der Rumpf nicht die Sicht verdeckt
    schulterUeberWasser: 0.6,
  },

  beine: {
    // Gangarten. Zwischen den Stützwerten wird nach dem tatsächlichen Tempo gemischt.
    // schritt: Schrittlänge als Anteil der Körpergröße; stand: Anteil des Schrittzyklus,
    // in dem ein Fuß am Boden ist (unter 0,5 gibt es eine Flugphase);
    // hub: Fußhub als Anteil der Körpergröße; arm: Armschwung (rad); neigung: Rumpfneigung (rad);
    // wippen: Auf und Ab des Beckens als Anteil der Körpergröße.
    gang: {
      stand:      { schritt: 0.10, stand: 0.60, hub: 0.018, arm: 0.0,  neigung: 0.0,  wippen: 0.0 },
      schleichen: { schritt: 0.24, stand: 0.60, hub: 0.03,  arm: 0.08, neigung: 0.0,  wippen: 0.006 },
      gehen:      { schritt: 0.38, stand: 0.50, hub: 0.035, arm: 0.26, neigung: 0.03, wippen: 0.010 },
      laufen:     { schritt: 0.76, stand: 0.22, hub: 0.17,  arm: 0.5,  neigung: 0.11, wippen: 0.018 },
      sprint:     { schritt: 0.96, stand: 0.18, hub: 0.24,  arm: 0.75, neigung: 0.19, wippen: 0.02 },
    },
    gangRate: 9,            // 1/s, wie schnell die Gangwerte dem Tempo folgen
    schwungWeich: 0.25,     // Anteil des weichen Fußwegs im Schwung zusätzlich zum Standanteil
    hubFruehLaufen: 0.6,    // unter 1: Der Fuß erreicht im Lauf früh seinen höchsten Punkt (Anfersen)
    fussNeigung: 0.35,      // rad, Abrollen des Fußes im Schwung
    fussNeigungLaufen: 1.6, // zusätzlicher Anteil der Spitzenneigung beim Anfersen im Lauf
    freiraum: 0.06,         // m, Abstand über Hindernissen beim Übersteigen
    standbreite: 0.1,       // m, seitlicher Abstand der Füße von der Körpermitte
    beckenTiefMax: 0.16,    // m, so weit senkt sich das Becken höchstens, um einen Standfuß zu erreichen
    nachziehAb: 0.1,        // m, bleibt ein Standfuß so weit hinter der Standstrecke zurück, hebt er vorzeitig ab
    aufsetzDauer: 0.09,     // s, zügiges Aufsetzen, wenn die Schwungzeit schon vorbei ist
    ruheSchwelle: 0.14,     // m, ab dieser Abweichung setzt die Figur im Stand nach
    ruheTiefMax: 0.2,       // m, so viel tiefer als die Figur darf ein Fuß im Stand höchstens stehen
    ruheSchrittDauer: 0.24, // s
    // Drehen im Stand: kleine Schritte, je Schritt höchstens drehSchritt
    drehSchwelle: 0.38,     // rad, ab dieser Abweichung von der Körperrichtung setzt ein Fuß um
    drehSchritt: 0.9,       // rad
    drehSchrittDauer: 0.14, // s (bei schnellem Drehen kürzer)
    drehRuheNach: 0.6,      // s Stillstand, danach richten sich die Füße genau aus
    // Schleichen
    duckTiefe: 0.14,        // Anteil der Körpergröße, um den das Becken sinkt
    duckNeigung: 0.42,      // rad, Rumpf nach vorn
    duckRate: 7,            // 1/s, Tempo des Duckens
    // Schwimmen
    schwimmNeigung: 1.15,   // rad, Rumpf nahezu waagerecht
    schwimmZugProSek: 0.75, // Armzüge je Sekunde bei vollem Tempo
  },

  kamera: {
    sichtfeld: 68,
    schulterAbstand: 3.1,
    schulterSeite: 0.5,
    schulterHoehe: 0.92,    // Anteil der Körpergröße
    schleichAbsenkung: 0.17,// Anteil der Körpergröße, um den die Kamera beim Schleichen sinkt
    empfindlichkeitMaus: 0.0024,
    empfindlichkeitTouch: 0.0052,
    neigungMin: -1.25,
    neigungMax: 1.2,
  },

  zeit: {
    echtSekundenProSpielstunde: 240, // 1 Spielstunde = 4 Echtminuten, 1 Spieltag = 96 Echtminuten
    stundenDauerWahl: [1, 2, 4, 6, 8], // Echtminuten je Spielstunde zur Auswahl in den Einstellungen
    startStunde: 8,
    startTagImJahr: 150,    // Ende Mai (Jahreszeiten folgen in Stufe 2)
    breitengrad: 50.2,      // etwa Mittelrhein/Wetterau
    zeitrafferStundenProSek: 1.6,
    zeitrafferMaxSek: 6,    // längere Wartezeiten laufen entsprechend schneller
    mondzyklusTage: 29.53,
  },

  // Nacht: Grundhelligkeit ohne Fackel. Die Werte werden mit dem Regler
  // „Nachthelligkeit“ (Einstellungen) multipliziert.
  nacht: {
    umgebung: 0.022,        // Umgebungslicht in mondloser Nacht (Tag: 1,25)
    umgebungMond: 0.04,     // zusätzlich bei Vollmond
    mondlicht: 0.14,        // gerichtetes Mondlicht bei Vollmond (Sonne: 3,3)
    daemmerung: 0.3,        // zusätzliches Umgebungslicht in der Dämmerung (sanfter Übergang)
    daemmerungAb: -0.3,     // Sonnenhöhe (Sinus), ab der die Dämmerung aufhellt (etwa 17° unter dem Horizont)
    helligkeit: 1,          // Startwert des Reglers
    helligkeitMin: 0.4,
    helligkeitMax: 3,
    dunkelAb: 0.25,         // Tagesanteil (0 … 1), unter dem der Fackelhinweis erscheint
  },

  // Fackel (vorläufig als Umschalter; als Gegenstand ab Stufe 4)
  fackel: {
    staerke: 9,             // Lichtstärke
    reichweite: 15,         // m, dahinter kein Licht
    abfall: 1.5,            // Exponent des Lichtabfalls
    farbe: 0xffa24a,
    flackern: 0.16,         // Anteil der Helligkeitsschwankung
    flackerTempo: 11,       // 1/s
    hoeheUeberHand: 0.32,   // m, Lichtpunkt über der Hand
    // Armhaltung (rad): Schulter nach vorn, Ellbogen gebeugt, Arm nach außen; eigene Werte für die Ego-Sicht
    arm: { schulter: -1.05, ellbogen: -0.75, aussen: 0.09 },
    armEgo: { schulter: -0.95, ellbogen: -0.55, aussen: 0.5 },
  },

  qualitaet: {
    stufen: {
      niedrig: { name: 'niedrig', sichtweite: 190, schatten: 0,    schattenRadius: 0,  pixel: 1.0,  pflanzen: 1200, partikel: 500 },
      mittel:  { name: 'mittel',  sichtweite: 300, schatten: 1024, schattenRadius: 36, pixel: 1.5,  pflanzen: 4500, partikel: 1200 },
      hoch:    { name: 'hoch',    sichtweite: 430, schatten: 2048, schattenRadius: 60, pixel: 2.0,  pflanzen: 9000, partikel: 2200 },
    },
    reihenfolge: ['niedrig', 'mittel', 'hoch'],
    start: 'mittel',
    auto: {
      zielTablet: 30,       // Bilder pro Sekunde
      zielComputer: 60,
      messfensterSek: 3,
      hochNachSek: 12,      // so lange muss die Bildrate komfortabel sein, bevor hochgestuft wird
      sperreNachAbstufungSek: 180,
    },
  },

  speichern: {
    schluessel: 'mittelalterspiel.stand',
    einstellungenSchluessel: 'mittelalterspiel.einstellungen',
    autoIntervallSek: 60,
    erinnerungMinuten: 30,
  },

  ton: { lautstaerke: 0.7 },

  graswelt: { kachel: 64 },   // m, Kantenlänge des mitwandernden Grasfelds
};
