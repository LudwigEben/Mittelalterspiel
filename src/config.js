// Zentrale Konfiguration: alle Stellschrauben des Spiels an einer Stelle.
// Spielinhalte (Orte, Hindernisse, Texte) stehen in src/daten/.

export const VERSION = '0.19.0';
export const STUFE = '4a';
export const SPIELSTAND_VERSION = 7;
// Experiment (getrennte Fassung neben dem Hauptspiel): eigene Kennung, eigenes Format der Spielstand-Codes
export const FASSUNG = 'Experiment';
export const EXPERIMENT_FORMAT = 1;
// Baustand: wird beim Build automatisch gesetzt (Datum, Uhrzeit, Kurzkennung des Commits)
export const BAUSTAND = typeof __BAUSTAND__ === 'string' ? __BAUSTAND__ : 'Entwicklung';

export const CONFIG = {
  figur: {
    groesse: 1.78,          // m, Standard; im Figurenbaukasten wählbar (wird beim Bau der Figur gesetzt)
    groesseMin: 1.6, groesseMax: 1.95,
    radius: 0.28,           // m, Kollisionsradius
    masse: 72,              // kg Körpermasse
  },

  // Gewicht von Kleidung, Rüstung und Waffen (Inventar): wirkt vorerst nur beim Schwimmen der Figur zu Fuß.
  // Stützwerte: kg Gesamtgewicht, kosten: Faktor auf den Ausdauerverbrauch beim Schwimmen,
  // tempo: Faktor auf das Schwimmtempo; dazwischen wird gemischt.
  last: {
    kg:     [0, 6,    14,  22,  32],
    kosten: [1, 1.15, 2.4, 6,   14],
    tempo:  [1, 0.97, 0.8, 0.65, 0.5],
    schwerAb: 18,           // kg, ab hier gilt die Ausrüstung als schwer (Meldung beim Untergehen)
  },

  bewegung: {
    gehen: 1.9,             // m/s, nur noch Stützwert der Animation (langsames Gehen ist nicht mehr wählbar)
    laufen: 4.8,            // m/s, Standard bei jeder Stickbewegung; auf festem Boden unbegrenzt möglich
    sprint: 7.7,            // m/s, kostet Ausdauer
    schleichen: 0.9,        // m/s, geduckt
    beschleunigung: 15,     // m/s² am Boden
    bremsen: 17,            // m/s² am Boden ohne Eingabe
    beschleunigungLuft: 2.5,// m/s² in der Luft
    sanftAb: 1.3,           // m/s: fehlt weniger bis zum Zieltempo, klingt die Beschleunigung aus (kein Ruck am Ende) …
    sanftMin: 0.2,          // … bis auf diesen Anteil
    duckKopf: 0.17,         // Anteil der Körpergröße, um den der Kopf beim Schleichen tiefer liegt (Durchgang unter Balken)
    drehrate: 10,           // 1/s, Drehung der Figur in die gewünschte Richtung (Anteil der Abweichung je Sekunde)
    drehMin: 4,             // rad/s, Mindest-Drehtempo
    drehMax: 9,             // rad/s, Höchst-Drehtempo (halbe Drehung in etwa 0,4 s)
    wendeTempo: 1.2,        // m/s, unterhalb davon dreht sich die Figur erst und geht dann los
    wendeWinkelMin: 0.5,    // rad, ab dieser Abweichung wird das Losgehen gebremst …
    wendeWinkelMax: 1.2,    // rad, … und ab dieser ganz zurückgehalten, bis die Figur gedreht ist
    schwerkraft: 9.81,      // m/s²
    sprunghoehe: 0.68,      // m ohne Last
    sprungHockeSek: 0.12,   // s, kurze Hocke (Schwung holen) zwischen Antippen und Absprung
    stufenhoehe: 0.45,      // m, bis hierhin steigt die Figur ohne Sprung (etwa Kniehöhe)
    abstiegshoehe: 0.5,     // m, bis hierhin steigt die Figur ab, ohne zu fallen
    kletterDauer: 0.42,     // s, Hochziehen auf eine Kante, die im Sprung in Stufenhöhe erreicht wird
    stufenTempoGehen: 0.8,  // m/s, Höchsttempo auf Stufen und beim Übersteigen (Schritt für Schritt)
    stufenTempoLaufen: 1.5,
    stufenVorausProTempo: 0.17, // s, so weit voraus (Tempo × Wert) wird vor Stufen und Hindernissen abgebremst
    stufenVorausMax: 0.9,   // m, höchstens so viel zusätzlich zur Grundweite von 0,45 m
    maxNeigungGrad: 40,     // steilere Hänge sind nicht begehbar
    // Steigung und Gefälle (Neigung als Verhältnis Höhe/Strecke: 0,1 = 10 %)
    hang: {
      abNeigung: 0.03,        // erst ab dieser Neigung wirken Steigung und Gefälle
      bremseBergauf: 1.9,     // Tempoverlust je 100 % Steigung
      minAnteilBergauf: 0.25, // langsamer als dieser Anteil wird es bergauf nicht
      schubBergab: 0.5,       // Tempogewinn je 100 % Gefälle
      schubMax: 0.1,          // höchstens so viel schneller (10 %)
      steilAb: 0.3,           // ab diesem Gefälle wird wieder gebremst
      steilBremse: 1.2,       // Tempoverlust je 100 % Gefälle über steilAb
      minAnteilBergab: 0.5,
      kostenBergauf: 2.0,     // Mehrverbrauch im Sprint je 100 % Steigung (Gehen und Laufen kosten nichts)
    },
    sprintNachlaufSek: 10,  // s ohne Bewegungseingabe, nach denen der Sprint-Zustand endet
    rutschTempo: 2.2,       // m/s, Abrutschen an zu steilen Hängen
    fussRand: 0.1,          // m, Toleranz beim Stehen auf Kanten
  },

  // Ausdauer: Laufen kostet auf festem Boden nichts. Es kosten nur
  // Sprint, Laufen auf schwierigem Untergrund, Schwimmen, Springen und Hochziehen.
  ausdauer: {
    max: 100,               // Startwert der maximalen Ausdauer (wächst später durch Training, Stufe 8)
    sprintProSek: 4.5,      // Verbrauch im Sprint (ohne Ausrüstung etwa 22 s)
    erholungStehen: 14,     // Erholung je Sekunde
    erholungSitzenFaktor: 1.25,   // im Sitzen und Liegen etwas schneller (Etappe M3)
    erholungGehen: 9,       // beim Schleichen
    erholungLaufen: 4,
    sprungKosten: 7,
    kletterKosten: 4,
    sprintAb: 25,           // Mindestschwelle: nach leerer Ausdauer ist erst ab diesem Wert wieder ein Sprint möglich
  },

  // Das Gewicht der Ausrüstung wirkt vorerst nur beim Schwimmen der Figur (siehe ausruestung.klassen),
  // nicht auf Gehen, Laufen, Sprint und Springen und nicht auf das Pferd. Die Werte je kg bleiben
  // als Stellschrauben erhalten und stehen bis auf Weiteres auf 0.
  gewicht: {
    tempoVerlustProKg: 0,       // Anteil je kg Ausrüstung
    sprungVerlustProKg: 0,
    ausdauerProKg: 0,           // Mehrverbrauch je kg (Sprint, schwieriger Untergrund, Sprung)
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
    hueftTiefe: 0.15,       // m, Becken unter der Wasseroberfläche beim Schwimmen
    augenUeberWasser: 0.14, // m, Kamerahöhe über dem Wasser (Ego) beim Schwimmen
    augenVor: 0.85,         // m, Kamera vor dem Becken (Ego) beim Schwimmen, damit der Rumpf nicht die Sicht verdeckt
    schulterUeberWasser: 0.6,
  },

  beine: {
    // Gangarten. Zwischen den Stützwerten wird nach dem tatsächlichen Tempo gemischt.
    // schritt: Schrittlänge als Anteil der Körpergröße; stand: Anteil des Schrittzyklus,
    // in dem ein Fuß am Boden ist (unter 0,5 gibt es eine Flugphase);
    // hub: Fußhub als Anteil der Körpergröße; arm: Armschwung (rad); neigung: Rumpfneigung (rad);
    // wippen: Auf und Ab des Beckens als Anteil der Körpergröße;
    // versatz: Anteil, um den die Standstrecke nach hinten verschoben ist (Abdruck hinter dem Körper).
    gang: {
      stand:      { schritt: 0.10, stand: 0.60, hub: 0.018, arm: 0.0,  neigung: 0.0,  wippen: 0.0,   versatz: 0.0 },
      schleichen: { schritt: 0.24, stand: 0.60, hub: 0.03,  arm: 0.08, neigung: 0.0,  wippen: 0.006, versatz: 0.0 },
      gehen:      { schritt: 0.38, stand: 0.50, hub: 0.035, arm: 0.26, neigung: 0.03, wippen: 0.010, versatz: 0.04 },
      laufen:     { schritt: 0.76, stand: 0.24, hub: 0.13,  arm: 0.5,  neigung: 0.11, wippen: 0.018, versatz: 0.1 },
      // (Etappe M3: Oberkörper weiter vorn, größere Schritte, kürzerer Bodenkontakt, kräftigerer Armschwung;
      // vorher Schritt 1,17, Stand 0,225, Hub 0,23, Arm 1,05, Neigung 0,31. Der kürzere Bodenkontakt hält den
      // Standfuß trotz längerer Schritte nah am Körper: kein Ausfallschritt.)
      sprint:     { schritt: 1.25, stand: 0.2,  hub: 0.26, arm: 1.3,  neigung: 0.44, wippen: 0.02,  versatz: 0.15 },
    },
    gangRate: 9,            // 1/s, wie schnell die Gangwerte dem Tempo folgen
    bewegtAb: 0.35,         // m/s, ab diesem Tempo beginnt der Schrittzyklus …
    bewegtBis: 0.15,        // … und unter diesem endet er (kein Hin- und Herspringen dazwischen)
    schwungWeich: 0.25,     // Anteil des weichen Fußwegs im Schwung zusätzlich zum Standanteil
    hubFormLaufen: 1.7,     // über 1: Der Fuß bleibt nach dem Abdrücken zunächst flach und hebt sich dann (Anfersen)
    fussDrehMax: 0.35,      // rad, so weit bleibt ein Standfuß in einer Wende höchstens hinter dem Becken zurück
    fussNeigung: 0.35,      // rad, Abrollen des Fußes im Schwung
    fussNeigungLaufen: 1.6, // zusätzlicher Anteil der Spitzenneigung beim Anfersen im Lauf
    // Abdrücken: Steht der Fuß hinter dem Becken, hebt sich die Ferse so weit, dass das Bein gestreckt bleibt
    abrollAb: 0.04,         // Anteil der Körpergröße hinter dem Becken, ab dem die Ferse heben darf
    abrollWinkel: 1.05,     // rad, größter Winkel des Fußes beim Abrollen
    abrollStreckung: 0.985, // Anteil der Beinlänge, auf den sich das Bein beim Abdrücken streckt
    freiraum: 0.06,         // m, Abstand über Hindernissen beim Übersteigen
    standbreite: 0.1,       // m, seitlicher Abstand der Füße von der Körpermitte
    beckenTiefMax: 0.16,    // m, so weit senkt sich das Becken höchstens, um einen Standfuß zu erreichen
    nachziehAb: 0.1,        // m, bleibt ein Standfuß so weit hinter der Standstrecke zurück, hebt er vorzeitig ab
    aufsetzTempo: 8,        // m/s, so schnell holt der Fuß dabei höchstens auf
    aufsetzDauer: 0.09,     // s, zügiges Aufsetzen, wenn die Schwungzeit schon vorbei ist
    ruheSchwelle: 0.14,     // m, ab dieser Abweichung von seinem Platz setzt ein Fuß im Stand nach
    ruheGenau: 0.09,        // m, nach kurzem Stillstand richten sich die Füße genauer aus
    ruheTiefMax: 0.2,       // m, so viel tiefer als die Figur darf ein Fuß im Stand höchstens stehen
    ruheSchrittDauer: 0.24, // s
    // Drehen im Stand: Becken und Füße drehen gemeinsam (die Füße auf dem Ballen),
    // bei großen Winkeln mit Ausgleichsschritten; der Oberkörper folgt leicht gedämpft
    drehSchrittDauer: 0.13, // s
    drehSchrittHub: 0.03,   // Anteil der Körpergröße
    drehVorhalt: 1.1,       // rad, so weit setzt ein Ausgleichsschritt höchstens voraus
    drehRuheNach: 0.5,      // s Stillstand, danach richten sich die Füße genau aus
    rumpfDrehRate: 16,      // 1/s, Nachführen des Oberkörpers
    rumpfDrehMax: 0.22,     // rad, so weit bleibt der Oberkörper höchstens zurück
    // Schleichen
    duckTiefe: 0.17,        // Anteil der Körpergröße, um den das Becken sinkt
    duckNeigung: 0.5,      // rad, Rumpf nach vorn
    duckRate: 7,            // 1/s, Tempo des Duckens
    // Sprint: Arme eng angewinkelt am Körper, kräftiger Schwung
    sprintEllbogen: 0.78,   // rad, zusätzliche Beugung der Ellbogen im Sprint (über die Laufhaltung hinaus; vorher 0,62)
    sprintArmEng: 0.0,      // rad, Abspreizen der Arme im Sprint (Laufen: 0,09; vorher 0,01)
    // Sprung: kurze, tiefe Hocke vor dem Absprung
    sprungHockeTiefe: 0.2,  // Anteil der Körpergröße, um den das Becken in der Hocke sinkt
    sprungHockeNeigung: 0.4,// rad, Rumpf nach vorn
    sprungHockeRate: 38,    // 1/s, Tempo des Beckens in die Hocke und beim Abdrücken
    // Schwimmen (Kraul mit erhobenem Kopf)
    schwimmNeigung: 1.27,   // rad, Rumpf nahezu waagerecht
    schwimmZugProSek: 0.8,  // Armzyklen je Sekunde bei vollem Schwimmtempo (ein Zyklus = beide Arme)
    schwimmRuheTakt: 0.3,   // Anteil des Takts beim Treiben auf der Stelle
    schwimmZugAnteil: 0.6,  // Anteil des Zyklus, in dem ein Arm unter Wasser zieht
    schwimmRollen: 0.26,    // rad, Rollen um die Längsachse
    beinschlagProZug: 3,    // Beinschläge je Armzyklus und Bein
    beinschlagHub: 0.12,    // Anteil der Körpergröße, Ausschlag der Füße nach oben und unten
    wasserUebergang: 0.35,  // s, in denen die Beine nach dem Schwimmen unter den Körper kommen
    wasserBeinTempo: 3.2,   // m/s, höchstes Tempo der Füße bei diesen Übergängen
    watNeigungAb: 0.7,      // m Wassertiefe, ab der sich die Figur beim Waten nach vorn neigt
    watNeigung: 0.3,        // rad kurz vor der Schwimmtiefe
  },

  // ---------------------------------------------------------------------------------------
  // Pferd (Stufe 1b: nur Fortbewegung). Dieselbe Steuerung wie zu Fuß: Stick und Kamera,
  // der Sprint-Knopf setzt das Pferd in den Galopp.
  pferd: {
    widerrist: 1.5,         // m, Höhe des Rückens (bestimmt die Größe des Modells)
    radius: 0.48,           // m, Kollisionsradius (zwei Kreise: Brust und Kruppe)
    kreisAbstand: 0.55,     // m, Abstand der beiden Kreise von der Körpermitte
    // Höchsttempo je Gangart (m/s)
    schritt: 1.8,
    trab: 5.2,
    galopp: 12.5,
    trabAbAuslenkung: 0.72, // Stick: darunter Schritt, darüber Trab (Tastatur: Umschalt = Trab)
    schrittMinAnteil: 0.45, // Anteil des Schritt-Tempos bei kleinster Auslenkung
    beschleunigung: 4.2,    // m/s²
    bremsen: 6.5,           // m/s², wenn ein langsamerer Gang gewünscht ist
    // Auslaufen ohne Bewegungseingabe: zügig, aber ohne Ruck bis zum Stand. Dauer (s) aus vollem
    // Tempo der Gangart; dazwischen wird nach dem Tempo gemischt.
    auslauf: { schritt: 0.25, trab: 0.7, galopp: 1.2 },
    // Lenken: Das Pferd dreht sich nicht auf der Stelle, sondern läuft einen Bogen
    wendeRadiusMin: 1.3,    // m, engster Bogen im Schritt
    querBeschleunigung: 6.5,// m/s², begrenzt die Drehung bei hohem Tempo (Galopp: Bogen von gut 20 m)
    drehMax: 1.5,           // rad/s
    drehZug: 3.5,           // 1/s, wie zügig das Pferd in die gewünschte Richtung einlenkt
    kehrtAb: 2.3,           // rad, ab dieser Abweichung gilt die Wende als Kehrtwende (Drehrichtung bleibt)
    wendeBremsAb: 0.7,      // rad Abweichung von der gewünschten Richtung, ab der es langsamer wird …
    wendeBremsBis: 1.9,     // … und bei der es den kleinsten Anteil erreicht
    wendeAnteil: 0.45,      // kleinster Anteil des Gangtempos in der engen Wende
    wendeTempoBlockiert: 0.8, // m/s, mit diesem Tempo wendet es, wenn es vor einem Hindernis steht
    maxNeigungGrad: 33,     // steilere Hänge sind nicht begehbar
    // Steigung und Gefälle (wie bei der Figur, eigene Werte); kostenBergauf gilt nur für den Galopp
    hang: {
      abNeigung: 0.03, bremseBergauf: 2.1, minAnteilBergauf: 0.22,
      schubBergab: 0.4, schubMax: 0.08, steilAb: 0.25, steilBremse: 1.6, minAnteilBergab: 0.4,
      kostenBergauf: 2.5,
    },
    // Eigene Ausdauer des Pferdes: Schritt und Trab kosten nichts, nur der Galopp
    ausdauer: {
      max: 100,
      galoppProSek: 2.2,    // Verbrauch im Galopp (leer nach etwa 45 s, rund 550 m)
      erholungStand: 9,     // Erholung je Sekunde
      erholungSchritt: 6,
      erholungTrab: 2.5,
      galoppAb: 25,         // Mindestschwelle: nach leerer Ausdauer erst ab diesem Wert wieder Galopp
      sprungKosten: 2,
      schwimmProSek: 2.4,   // Verbrauch beim Schwimmen
    },
    // Schwieriger Untergrund (Werte je Art: CONFIG.untergrund): Faktoren für das Pferd
    untergrund: { widerstand: 0.8, trabKosten: 0.8, galoppKosten: 1.6 },
    wasser: {
      schwimmTiefe: 1.4,    // m, ab dieser Wassertiefe schwimmt das Pferd
      schwimmHysterese: 0.12,
      schwimmTempo: 1.5,    // m/s
      erschoepftTempo: 0.9, // m/s bei leerer Ausdauer: Es geht nicht unter, sondern erreicht langsam das Ufer
      spritzerAb: 0.04,     // m Wassertiefe, ab der die Hufe Wasser aufspritzen
      spritzerJeHuf: 7,     // Tropfen je Hufschlag (im Galopp mehr)
    },
    // Treppen und Stufen: Das Pferd geht sie Schritt für Schritt wie die Figur
    treppe: {
      stufeMax: 0.3,        // m, höchste Stufe, die es hinaufsteigt
      abstiegMax: 0.32,     // m, höchste Stufe, die es hinabsteigt (höhere Kanten betritt es nicht)
      tempo: 1.5,           // m/s, Höchsttempo auf Stufen
      glaetten: 12,         // 1/s, Glätten der Körperhöhe über die Stufen
    },
    sprung: {
      stufe: 0.3,           // m, bis zu dieser Höhe steigt das Pferd ohne Sprung darüber
      hoeheMax: 1.05,       // m, höchstes Hindernis, das es überspringt; höhere blocken
      tiefeMax: 1.6,        // m, größte Tiefe eines überspringbaren Hindernisses
      tempoMin: 3.2,        // m/s, darunter (im Schritt) springt es nicht
      vorausSek: 0.55,      // s, so weit voraus (Tempo × Wert) erkennt es Hindernisse
      vorausMin: 2.2,       // m
      freiraum: 0.3,        // m über dem Hindernis
      rand: 1.0,            // m Abstand vor und hinter dem Hindernis (Absprung und Landung)
      dauerMin: 0.6,        // s, kürzeste Dauer eines Sprungs
      hoeheKnopf: 0.9,      // m, Sprunghöhe mit dem Springen-Knopf ohne Hindernis
      landeFrei: 1.4,       // m hinter dem Hindernis muss frei sein
    },
    aufsitzen: {
      abstand: 2.3,         // m, bis zu diesem Abstand erscheint das Bedienelement
      // Dauer der Abschnitte (s), zusammen etwa 2 s: zum Pferd drehen und Hände an den Sattel, Fuß in den
      // Steigbügel, hochziehen, Bein über den Pferderücken schwingen, setzen. Absteigen läuft rückwärts ab.
      dauer: { drehen: 0.32, fuss: 0.36, hoch: 0.46, schwung: 0.58, setzen: 0.28 },
      geheTempo: 2.2,       // m/s beim Herantreten an die linke Pferdeseite
      umgehung: 1.8,        // m vor bzw. hinter der Pferdemitte führt der Weg um das Pferd herum
      heranMaxSek: 7,       // s, danach bricht das Herantreten ab
      seitenAbstand: 0.85,  // m neben dem Pferd steht die Figur vor dem Aufsitzen und nach dem Absteigen
      // steilere Hänge: kein Aufsitzen (Etappe M3, Auftrag 4.3: überall, wo das Pferd stehen kann; vorher 0,3, was
      // etwa an Bachufern das Aufsitzen verhinderte). null = Grenze des Pferdes (maxNeigungGrad, gut 0,65)
      neigungMax: null,
      wasserRand: 0.1,      // m: Aufsitzen und Absteigen sind im Wasser möglich, solange es so viel flacher ist als die Schwimmtiefe der Figur
      tempoMax: 0.35,       // m/s, das Pferd muss stehen
    },
    // Abspringen aus der Bewegung mit Sturzrolle (gesteuerter Ablauf, ohne Schaden)
    abspringen: {
      tempoAb: 0.6,         // m/s, ab diesem Tempo des Pferdes springt die Figur ab, statt abzusteigen
      wasserMax: 0.15,      // m, die Sturzrolle gibt es nur an Land: in tieferem Wasser hält das Pferd zuerst an
      tempoMax: 7.5,        // m/s, höchstens so viel Tempo des Pferdes nimmt die Figur mit
      tempoAnteil: 0.8,     // Anteil des Tempos, den sie mitnimmt
      seitTempo: 2.2,       // m/s zur Seite
      flugDauer: 0.48,      // s vom Sattel bis zum Boden
      rollDauer: 0.55,      // s, Grunddauer der Rolle …
      rollDauerProTempo: 0.09, // … zuzüglich je m/s Absprungtempo
      rollStreckeMin: 1.3,  // m, kürzeste Rolle
      streckeProUmdrehung: 2.3, // m, darüber hinaus rollt die Figur ein weiteres Mal
      flugNeigung: 1.15,    // rad, so weit ist der Körper beim Aufkommen schon nach vorn gedreht
      hockNeigung: 0.4,     // rad, Vorlage in der Hocke am Ende der Rolle
      neigung: 1.2,         // rad, Neigung zur Seite: Die Figur rollt über Schulter und Rücken, nie über den Kopf
      verdrehung: 0.3,      // rad, der Körper ist dabei leicht eingedreht
      rumpfBeugung: 0.8,    // rad, runder Rücken
      kinn: 0.55,           // rad, Kopf zur Brust gezogen
      aufstehDauer: 0.6,    // s
      radius: 0.35,         // m, Kollisionsradius während der Rolle
      kameraSek: 0.7,       // s, in denen die Kamera vom Pferd zur Figur wechselt
    },
    // Gangarten des Pferdes (Animation). zyklus: Strecke eines Bewegungszyklus (m);
    // stand: Anteil des Zyklus, in dem ein Huf am Boden ist; aufsetzen: Zeitpunkt im Zyklus, zu dem
    // die Hufe aufsetzen (vorn links, vorn rechts, hinten links, hinten rechts);
    // hub: Hufhub (m); wippen: Auf und Ab des Körpers (m); nicken: Kopf- und Körperneigung (rad)
    gang: {
      stand:   { zyklus: 1.2, stand: 0.70, aufsetzen: [0.25, 0.75, 0.0, 0.5],  hub: 0.06, wippen: 0.0,   nicken: 0.0 },
      schritt: { zyklus: 1.6, stand: 0.60, aufsetzen: [0.25, 0.75, 0.0, 0.5],  hub: 0.11, wippen: 0.012, nicken: 0.05 },  // Viertakt
      trab:    { zyklus: 2.6, stand: 0.36, aufsetzen: [0.5, 1.0, 0.0, 0.5],    hub: 0.17, wippen: 0.045, nicken: 0.015 }, // Zweitakt, diagonale Beinpaare
      galopp:  { zyklus: 4.4, stand: 0.21, aufsetzen: [0.2, 1.38, 0.0, 0.18],  hub: 0.26, wippen: 0.075, nicken: 0.085 }, // Dreitakt mit Schwebephase
      // Zurücktreten (Mega-Auftrag 7.3): diagonale Beinpaare im Zweitakt ohne Schwebe (beide Paare stehen kurz zugleich),
      // kurze Tritte, Hufe deutlich angehoben, der Rumpf ruhig
      rueck:   { zyklus: 0.7, stand: 0.62, aufsetzen: [0.5, 0.0, 0.0, 0.5],    hub: 0.06, wippen: 0.004, nicken: 0.0 },
    },
    beinStreckung: 1.09,    // um so viel dürfen sich die Beine über ihre Länge hinaus strecken (Fesselgelenk)
    gangRate: 5,            // 1/s, wie schnell die Gangwerte dem Tempo folgen (weiche Wechsel)
    // Eigenbewegungen im Stand
    ruhe: {
      atemProSek: 0.24, atemHub: 0.014,
      schweifAlleSek: [4, 11],  // Abstand zwischen zwei Schweifschlägen (von, bis)
      ohrAlleSek: [1.5, 6],
      kopfAlleSek: [12, 24],    // Kopfsenken (nur ohne Reiter)
      kopfDauerSek: [3, 6],
      schnaubenAlleSek: [14, 40],
    },
    // Verhalten ohne Reiter (Zeitangaben in s als Spanne von … bis)
    verhalten: {
      radius: 8,            // m, Areal um die Stelle des Absteigens bzw. die Ausgangsposition
      aktivRadius: 60,      // m, nur in dieser Nähe zum Spieler wird das Verhalten berechnet
      ruheAbstand: 3.6,     // m, nähert sich der Spieler so weit, bleibt das Pferd ruhig stehen
      zielAnteil: 0.7,      // Anteil des Radius, in dem es seine Ziele wählt
      rand: 1.0,            // m, so viel Abstand hält es zum Rand des Areals
      ankunft: 0.9,         // m, so nah am Ziel bleibt es stehen
      traenkeAbstand: 1.0,  // m, so nah an der Wasserstelle bleibt es stehen und trinkt (das Maul reicht dann ins Wasser)
      auslenkung: 0.5,      // gedachte Stickauslenkung beim Wandern
      schrittTempo: 1.0,    // m/s, gemächlicher Schritt
      trabTempo: 3.7,       // m/s, kurzer ruhiger Trab
      trabAnteil: 0.14,     // Anteil der Wanderungen, die mit einem kurzen Trab beginnen
      trabSek: [1.2, 2.2],
      wendeAb: 0.9,         // rad Abweichung vom Ziel, ab der es nahezu auf der Stelle wendet
      wendeTempo: 0.3,      // m/s dabei
      voraus: 1.3,          // m, so weit voraus prüft es den Boden
      wasserMax: 0.45,      // m, tieferes Wasser betritt es nicht
      trinkTiefe: [0.03, 0.4], // m, Wassertiefe einer Stelle zum Trinken
      trinkenAmWasser: 0.75,  // Anteil: Steht es am oder im flachen Wasser, trinkt es meist
      trinkenPause: 45,       // s, so lange trinkt es danach nicht wieder
      trinkenNachAbsteigen: [20, 30], // s nach dem Absteigen, bis es zur Wasserstelle geht (falls eine im Areal liegt; Etappe M5, vorher 15)
      // Trinken (Etappe M5): Es taucht das Maul mehrmals ein, je einige Sekunden, dazwischen hebt es den Kopf ein wenig
      tauchRunden: [2, 5], tauchSek: [2, 3], tauchPause: [0.9, 1.8],
      tauchTiefe: [0.12, 0.15],   // m unter der Wasserfläche: ein Fünftel bis ein Viertel des Kopfes
      // Reicht das gesenkte Maul nicht ins Wasser (so tief muss es dort sein), tritt es mit diesem Tempo höchstens so
      // weit näher (m/s, m)
      maulTiefeMin: 0.18, nachrueckenTempo: 0.35, nachrueckenMax: 1.4, maulVor: 0.52,
      // am Trog im Dorf (Wasser in halber Höhe): Maul weiter vorn, Weg zum Trog bis zu (m)
      maulVorTrog: 1.0, nachrueckenTrog: 2.6,
      stehen: [5, 12], grasen: [9, 20], umsehen: [6, 12], trinken: [5, 9],
      wandernMax: 16,       // s, danach bricht es eine Wanderung ab
      trinkenSpaetestens: 90, // s, nach dieser Zeit ohne Trinken geht es zur Wasserstelle (falls eine im Areal liegt)
      blickWechsel: [1.4, 3.2],
      anteile: { trinken: 0.2, grasen: 0.45, wandern: 0.2 },     // auf Wiese und Weide; Rest: stehen
      wald: { umsehen: 0.5, wandern: 0.2 },                      // im Wald; Rest: stehen
    },
    // Kopf und Hals: Nicken im Takt des Gangs, Wendung in die Kurve, Ausgleich beim Anhalten
    kopf: {
      nickenSchritt: 0.085, // rad, Pendeln des Halses im Schritt (zweimal je Zyklus)
      nickenTrab: 0.045,    // rad, mäßiges Nicken im Trab
      nickenGalopp: 0.2,    // rad, deutliches Nicken im Galopp (einmal je Sprung)
      kopfNach: 0.55,       // Anteil, mit dem der Kopf dem Hals leicht verzögert nachschwingt
      kopfVerzug: 0.09,     // Anteil des Zyklus, um den der Kopf dem Hals nachläuft
      lenken: 0.42,         // rad, größte Wendung von Hals und Kopf in die Kurve
      // Zurücktreten (Mega-Auftrag 7.3): Hals etwas gehoben, Nase etwas herangenommen (rad)
      rueckHals: 0.1, rueckKopf: 0.1,
      // Lenken (Mega-Auftrag 7.2): Kopf und Hals folgen zum Anteil lenkVoraus der Lenkabsicht (voll bei lenkVoll rad
      // Abweichung) und sonst dem Drehen des Körpers; Anteile von Hals und Kopf an der Wendung (vorher 0,55 und 0,6);
      // größte Wendung des Kopfes gegen den Rumpf (rad, etwa 35 Grad)
      lenkVoraus: 0.6, lenkVoll: 0.9, lenkHals: 1.1, lenkKopf: 1.2, lenkMax: 0.61,
      lenkRate: 4.5,        // 1/s
      bremsen: 0.022,       // rad je m/s² Verzögerung: Kopf und Hals gehen beim Anhalten hoch und zurück
      bremsenMax: 0.3,      // rad
      bremsRate: 7,         // 1/s
    },
    ton: { lautstaerke: 0.9, zaumzeug: 0.25, sattel: 0.2, atem: 0.3 },
  },

  // Spuren (Fuß- und Hufabdrücke). tiefe: Eindrücktiefe je Untergrundart (m); sie bestimmt, wie deutlich
  // ein Abdruck zu sehen ist. Auf hartem Untergrund gibt es keinen Abdruck, sondern ein Geräusch.
  spuren: {
    max: 600,               // Ringpuffer: so viele Abdrücke bleiben höchstens erhalten
    leuteMax: 240,          // eigener Ringpuffer für die Spuren der Dorfbewohner und Kinder (Etappe M3)
    leuteWeite: 45,         // m: nur so nah an der Figur hinterlassen Bewohner und Kinder Spuren
    tiefe: { sand: 0.03, matsch: 0.05, schnee: 0.07, ufer: 0.025, flachwasser: 0 },
    tiefeFeucht: 0.018,     // feuchter Boden (Gras, Waldboden, Weg) bei voller Nässe
    feuchtAb: 0.3,          // ab dieser Bodennässe entstehen dort Abdrücke
    tiefeVoll: 0.06,        // ab dieser Tiefe ist ein Abdruck voll sichtbar
    gewichtProKg: 0.012,    // Zuwachs der Tiefe je kg Ausrüstung (Anteil)
    pferdFaktor: 1.5,       // Hufe drücken tiefer ein
    // Untergründe, auf denen statt eines Abdrucks ein harter Tritt bzw. Hufschlag zu hören ist
    hart: ['weg', 'hof', 'fels', 'hindernis', 'eis'],
    // Verblassen je Echtsekunde (Anteil): im Lauf der Zeit, bei Regen, bei Neuschnee, bei Tauwetter
    verblassen: { zeit: 0.0008, regen: 0.03, neuschnee: 0.05, tauen: 0.02 },
    dunkel: 0.5,            // größte Abdunklung des Bodens im Abdruck
  },

  // Wasserspritzer (Tropfen) von Figur und Pferd
  spritzer: { max: 260, schwerkraft: 9, dauer: 0.7, groesse: 0.09 },

  // Das Wasser reagiert auf Figur und Pferd: Wellenringe und Spritzer (Zahl begrenzt)
  wasserEffekte: {
    ringeMax: 56,           // so viele Ringe gleichzeitig (Ringpuffer)
    ringDauer: 1.8,         // s, bis ein Ring verblasst ist
    ringStart: 0.14,        // m, Anfangsradius
    ringWachstum: 1.5,      // m, Zuwachs des Radius über die Lebensdauer
    ringStaerke: 0.42,      // Helligkeit der Ringe
    ringAb: 0.03,           // m Wassertiefe, ab der Schritte Ringe und Spritzer auslösen
    tropfenJeTritt: 6,      // Tropfen je Schritt im flachen Wasser (im Lauf mehr)
    tropfenArmzug: 4,       // Tropfen je Armzug beim Schwimmen
    tropfenBeinschlag: 2,   // Tropfen je Beinschlag
    beinschlagSek: 0.2,     // s zwischen zwei Spritzern des Beinschlags bei vollem Schwimmtempo
    ringSekRuhe: 1.3,       // s zwischen zwei Ringen um die Figur beim Treiben auf der Stelle
    ringSekBewegt: 0.45,    // … und beim Schwimmen
    tropfenLandung: 18,     // Tropfen beim Sprung ins Wasser
    pferdRingSek: 0.34,     // s zwischen zwei Ringen um das schwimmende Pferd
    pferdTropfen: 5,        // Tropfen dabei
  },

  // Touch-Bedienung (Maße in Bildpunkten, Abstände zusätzlich zur Safe-Area des Geräts)
  touch: {
    stick: {
      mitteLinks: 112,      // Mitte des Sticks vom linken Bildrand
      mitteUnten: 112,      // Mitte des Sticks vom unteren Bildrand
      radius: 62,           // sichtbarer Ring und größte Auslenkung
      fangRadius: 86,       // Berührfläche; außerhalb davon steuert eine Berührung die Kamera
      knopfRadius: 27,
      totzone: 0.14,        // Auslenkung (Anteil), unter der der Stick als Ruhe gilt
    },
  },

  kamera: {
    sichtfeld: 68,
    schulterAbstand: 3.1,
    schulterSeite: 0.5,
    schulterHoehe: 0.92,    // Anteil der Körpergröße
    schleichAbsenkung: 0.17,// Anteil der Körpergröße, um den die Kamera beim Schleichen sinkt
    // Hindernisse hinter der Figur: Die Kamera rückt weich gedämpft heran, aber nie näher als der
    // Mindestabstand. Steht dann noch etwas im Weg, blickt sie hindurch (Nahgrenze des Bildes).
    minAbstand: 1.7,        // m, Mindestabstand zur Figur
    heranZeit: 0.3,         // s, weiche Annäherung an ein Hindernis (ohne Ruck: Die Bewegung setzt sanft ein)
    zurueckZeit: 0.7,       // s, zurück auf den vollen Abstand
    durchblickRate: 12,     // 1/s, Nachführen der Nahgrenze
    nahGrenze: 0.12,        // m, Nahgrenze des Bildes ohne Hindernis
    figurFrei: 0.75,        // m vor der Figur bleiben immer sichtbar (die Nahgrenze schneidet nie in die Figur)
    bodenAbstand: 0.3,      // m, so hoch bleibt die Kamera mindestens über dem Gelände
    seitenRate: 6,          // 1/s, seitlicher Versatz weicht einer Wand weich aus
    // Reiten: Die Schulterkamera liegt höher und weiter hinten und schwankt dezent mit dem Gang
    reiten: {
      abstand: 5.6,         // m hinter dem Reiter
      minAbstand: 3.4,      // m, Mindestabstand an Hindernissen
      hoehe: 2.75,          // m über dem Boden
      seite: 0.75,          // m seitlich
      schwanken: 0.3,       // Anteil der Körperbewegung des Pferdes, den die Kamera mitmacht
      schwankenMax: 0.07,   // m, größte Auslenkung der Kamera
      sichtfeldGalopp: 7,   // Grad, um die sich der Blickwinkel im vollen Galopp weitet
    },
    // „Kamera folgt der Blickrichtung“ (Einstellungen, seit dem Mega-Auftrag R1 Standard an): Die Kamera schwenkt
    // gedämpft hinter die Figur bzw. das Pferd. Bei kamerabezogener Steuerung folgt sie nur, wenn der Stick nach vorn
    // zeigt: Stick zur Seite oder nach hinten dreht die Kamera nicht (sonst liefe die Figur endlos im Kreis). Von Hand
    // gedreht (Wischen) bleibt sie, wohin sie gedreht wurde, bis die Figur rueckNachSek am Stück in Bewegung ist.
    folgen: {
      rate: 2.2,            // 1/s, Grundrate des Schwenks (geteilt durch die Dämpfung)
      daempfung: 1.5,       // Faktor der Zeitkonstante (Mega-Auftrag 2.5: 1,5-mal so weich wie bis Etappe F); Einstellung „Kamera-Dämpfung“
      daempfungMin: 0.5, daempfungMax: 3,
      tempoMax: 2.8,        // rad/s, höchstes Drehtempo (mehr als die Drehrate der Figur, sonst bleibt die Kamera immer weiter zurück)
      einsatz: 0.12,        // s, so weich setzt das Schwenken ein
      aufholenAb: 0.35, aufholen: 0.9, // ab diesem Rückstand (rad) holt die Kamera stärker auf (Zuschlag je rad)
      vornAb: 0.5,          // Anteil der Stickrichtung nach vorn (Kosinus), unter dem die Kamera nicht folgt (0,5 = 60°)
      pauseSek: 1.5,        // s nach dem Wischen, in denen die Kamera nicht folgt
      rueckNachSek: 2.0,    // s Bewegung am Stück, nach denen die frei gedrehte Kamera hinter die Figur zurückschwenkt
      rueckGewicht: 1.6,    // Stärke dieses Rückschwenks gegenüber dem gewöhnlichen Folgen (sanft, aber zügig)
      tempoStill: 0.3,      // m/s: darunter gilt die Figur als stehend …
      stillSek: 0.25,       // … wenn das so lange anhält (Einzelschritte und Ruckeln setzen den Zähler nicht zurück)
      hinterRad: 0.06,      // rad: so nah hinter der Figur gilt der Rückschwenk als erledigt
    },
    wechselZeit: 0.32,      // s, Gleiten zwischen Ego- und Schulterperspektive
    wechselKopf: 0.8,       // Anteil dieses Wegs, ab dem die Kamera im Kopf der Figur ist (er wird dann ausgeblendet)
    empfindlichkeitMaus: 0.0024,
    empfindlichkeitTouch: 0.0052,
    neigungMin: -1.25,
    neigungMax: 1.2,
  },

  zeit: {
    echtSekundenProSpielstunde: 240, // 1 Spielstunde = 4 Echtminuten, 1 Spieltag = 96 Echtminuten
    stundenDauerWahl: [1, 2, 4, 6, 8], // Echtminuten je Spielstunde zur Auswahl in den Einstellungen
    startStunde: 8,
    breitengrad: 50.2,      // etwa Mittelrhein/Wetterau
    zeitrafferStundenProSek: 1.6,
    zeitrafferMaxSek: 6,    // längere Wartezeiten laufen entsprechend schneller
    mondzyklusTage: 29.53,
  },

  // Jahreslauf. Die Jahreszeiten sind gerafft: Eine Jahreszeit dauert jahreszeitStunden Spielstunden
  // (vorläufiger Startwert, die endgültige Festlegung steht aus). Ein Jahr sind vier Jahreszeiten.
  jahr: {
    jahreszeitStunden: 8,   // Spielstunden je Jahreszeit (bei 4 Echtminuten je Spielstunde: 32 Echtminuten)
    startAnteil: 0.33,      // Jahresanteil zu Spielbeginn (0 = 1. Januar; 0,33 = Anfang Mai)
    // Jahreszeiten nach dem Jahresanteil: Frühling ab März, Sommer ab Juni, Herbst ab September, Winter ab Dezember
    grenzen: { fruehling: 2 / 12, sommer: 5 / 12, herbst: 8 / 12, winter: 11 / 12 },
    tempMittel: 9.5,        // °C, Jahresmittel der Tagesmitteltemperatur
    tempHub: 11,            // °C, Abweichung im Hochsommer und im tiefen Winter
    tempWaermster: 0.56,    // Jahresanteil des wärmsten Tags (Ende Juli)
    tempTagesgang: 6,       // °C, Schwankung zwischen Nacht und Nachmittag im Sommer (im Winter die Hälfte)
  },

  // Wetter. Dauer je Wetterlage in Spielstunden (von, bis); Übergänge laufen weich über uebergangStunden.
  // gewichte: Häufigkeit der Wetterlagen je Jahreszeit.
  wetter: {
    start: 'sonne',
    uebergangStunden: 0.22, // so lange dauert ein Wetterwechsel (bei 4 Echtminuten je Stunde: knapp eine Minute)
    lagen: {
      sonne:    { name: 'heiter',   dauer: [1.5, 4],   bewoelkung: 0.12, regen: 0,   nebel: 0,   wind: 0.2,  gewitter: 0 },
      wolken:   { name: 'bewölkt',  dauer: [1, 3],     bewoelkung: 0.7,  regen: 0,   nebel: 0,   wind: 0.4,  gewitter: 0 },
      regen:    { name: 'Regen',    dauer: [0.7, 2.2], bewoelkung: 0.95, regen: 0.7, nebel: 0.1, wind: 0.5,  gewitter: 0 },
      gewitter: { name: 'Gewitter', dauer: [0.4, 1],   bewoelkung: 1,    regen: 1,   nebel: 0.1, wind: 0.9,  gewitter: 1 },
      nebel:    { name: 'Nebel',    dauer: [0.8, 2],   bewoelkung: 0.55, regen: 0,   nebel: 1,   wind: 0.05, gewitter: 0 },
      schnee:   { name: 'Schnee',   dauer: [0.8, 2.5], bewoelkung: 0.95, regen: 0.6, nebel: 0.2, wind: 0.35, gewitter: 0 },
    },
    // mögliche Folgelagen (glaubhafte Übergänge): auf Sonne folgt kein Gewitter ohne Wolken
    folge: {
      sonne: ['wolken', 'nebel'], wolken: ['sonne', 'regen', 'schnee', 'nebel'], regen: ['wolken', 'gewitter', 'regen'],
      gewitter: ['regen', 'wolken'], nebel: ['sonne', 'wolken'], schnee: ['wolken', 'schnee'],
    },
    gewichte: {
      fruehling: { sonne: 4, wolken: 4, regen: 3, gewitter: 1, nebel: 1.5, schnee: 0 },
      sommer:    { sonne: 6, wolken: 3, regen: 2, gewitter: 2, nebel: 0.5, schnee: 0 },
      herbst:    { sonne: 3, wolken: 4, regen: 4, gewitter: 0.5, nebel: 3, schnee: 0 },
      winter:    { sonne: 3, wolken: 4, regen: 0, gewitter: 0, nebel: 2, schnee: 5 },
    },
    schneeUnter: 1.0,       // °C, darunter fällt Niederschlag als Schnee
    tempWolken: -2,         // °C bei voller Bewölkung am Tag (nachts wärmt die Wolkendecke etwas)
    tempSonne: 4,           // °C zusätzlich bei klarem Himmel an einem Sommernachmittag
    tempRegen: -2,          // °C bei Regen
    // Boden: Nässe, Matsch, Schneedecke und Eis (alle 0 … 1), Änderung je Spielstunde
    nassProStunde: 2.4,     // Zunahme der Bodennässe bei vollem Regen
    trockenProStunde: 0.35, // Abtrocknen bei Sonne und Wind
    matschAbNass: 0.55,     // ab dieser Nässe wird der Boden matschig
    matschProStunde: 1.2,   // Zunahme des Matschs bei sehr nassem Boden und bei Tauwetter
    matschTrockenProStunde: 0.25,
    schneeProStunde: 1.1,   // Zunahme der Schneedecke bei vollem Schneefall
    tauProStundeGrad: 0.12, // Abnahme der Schneedecke je Stunde und Grad über dem Gefrierpunkt
    eisProStundeGrad: 0.2,  // Zunahme des Eises je Stunde und Grad unter eisAbGrad
    eisAbGrad: -1,          // °C, darunter frieren die Gewässer zu
    eisTauProStundeGrad: 0.15,
    eisTraegtAb: 0.7,       // ab diesem Anteil trägt das Eis Figur und Pferd
    // Gewitter: Blitze (Abstand in Echtsekunden) und Donner
    blitzAlleSek: [4, 14], blitzDauerSek: 0.28, donnerNachSek: [0.4, 3.5],
    windBoeen: 0.35,        // Anteil der Schwankung des Winds
    windDrehProStunde: 0.8, // rad, so schnell dreht der Wind höchstens
  },

  // Rückwirkung von Wetter und Jahreszeit auf die Bewegung
  umwelt: {
    // Bodenhaftung (1 = voll): Auf nassem Boden, Matsch, Schnee und Eis rutschen Figur und Pferd
    griffNass: 0.45,        // Verlust der Haftung auf ganz nassem Boden (Gras, Erde, Weg)
    griffNassStein: 0.3,    // … auf nassem Fels und Pflaster
    griffMatsch: 0.5, griffSchnee: 0.7, griffEis: 0.14,
    griffMin: 0.1,
    schneeAb: 0.2,          // ab dieser Schneedecke gilt der Boden als Schnee (schwieriger Untergrund)
    matschAb: 0.45,         // ab diesem Wert gilt weicher Boden als Matsch
    matschBoden: ['gras', 'waldboden', 'weg', 'ufer', 'hof'],   // Untergründe, die matschig werden (Mega-Auftrag N2: auch der Hof)
    // Auskühlen der Figur: Kälte, Nässe und Wind kühlen aus, Kleidung schützt
    kaelteAb: 9,            // °C gefühlte Temperatur, unter der die Figur auskühlt
    kaelteProGradSek: 0.0006, // Auskühlen je Sekunde und Grad darunter
    aufwaermenProSek: 0.012,  // Erholung je Sekunde, wenn es warm genug ist
    windKaelte: 5,          // °C gefühlte Abkühlung bei vollem Wind
    nassKaelte: 9,          // °C gefühlte Abkühlung, wenn die Figur durchnässt ist
    bewegungWaerme: 4,      // °C gefühlte Erwärmung im Sprint (Laufen die Hälfte)
    fackelWaerme: 3,        // °C mit brennender Fackel
    feuerWaerme: 16,        // °C dicht an einer Feuerstelle (nimmt mit dem Abstand ab)
    feuerTrocknen: 0.03,    // Trocknen je Sekunde dicht am Feuer
    feuerAufwaermen: 0.05,  // Erholung von der Kälte je Sekunde dicht am Feuer
    kleidungWaerme: 4,      // °C Schutz der einfachen Kleidung des Knappen (ab Stufe 3 je Kleidungsstück)
    nassProSekRegen: 0.02,  // Durchnässen der Figur je Sekunde bei vollem Regen
    trocknenProSek: 0.004,  // Trocknen je Sekunde (in Sonne und Wärme schneller)
    kaelteErholung: 0.6,    // Minderung der Erholung der Ausdauer bei voller Auskühlung (Anteil)
    kaelteTempo: 0.1,       // Tempoverlust bei voller Auskühlung (Anteil)
    kaelteMeldungAb: 0.5,   // ab diesem Wert erscheint „Sie frieren“
    nebelSicht: 0.16,       // Anteil der Sichtweite im dichten Nebel
    regenSicht: 0.55,       // Anteil der Sichtweite im starken Regen
  },

  // Himmel: Wolken, Abendrot, Sterne, Sternschnuppen
  himmel: {
    wolkenTempo: 0.012,     // Zug der Wolken (mit dem Wind schneller)
    abendrot: 1.6,          // Stärke der Farben bei Sonnenauf- und -untergang
    sterne: { einfach: 700, niedrig: 1400, mittel: 3200, hoch: 5200 },   // Zahl der Sterne je Qualitätsstufe
    milchstrasse: 0.38,     // Anteil der Sterne im Band der Milchstraße
    schnuppeAlleSek: [7, 26], // Abstand zwischen zwei Sternschnuppen in klarer Nacht (Echtsekunden)
    schnuppeDauer: [0.45, 0.9],
    wolkenOktaven: { einfach: 2, niedrig: 2, mittel: 3, hoch: 4 },
    niederschlag: { einfach: 180, niedrig: 350, mittel: 800, hoch: 1500 }, // Zahl der Tropfen bzw. Flocken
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

  // Dorf (Stufe 4a): Gebäude, Feuerstellen, Türen, Läden, Truhen. Obergrenzen mit Blick auf das Tablet.
  dorf: {
    // Wege im Dorf (Mega-Auftrag 8.3): Grundbreite je Art in m; die Breite schwankt entlang des Wegs um diesen Anteil
    // (dazu die Aufweitungen der Stützpunkte vor Türen, am Brunnen und an der Kirche, src/daten/dorf.js)
    wegBreite: { dorfweg: 2.4, dorfgasse: 1.8, gasthausweg: 1.8, zuweg: 1.3 },
    wegSchwankung: 0.25,
    aktivRadius: 110,       // m um die Dorfmitte: nur hier werden Feuer, Rauch und Innenräume berechnet
    innenSicht: 30,         // m, bis hierhin ist ein Innenraum sichtbar
    innenNah: 6,            // m über die halbe Hauslänge hinaus: so nah ist er auch bei geschlossener Tür sichtbar (Etappe M6)
    lichterMax: 3,          // Punktlichter der Feuer im Vorrat (die nächsten Feuer leuchten)
    rauchJeFeuerMax: 8,
    // je Qualitätsstufe: Lichter der Feuer, Rauchwolken je Feuer, Zahl der Dorfbewohner, ihre Sichtweite (m)
    stufen: {
      einfach: { lichter: 1, rauch: 2, bewohner: 5, bewohnerSicht: 45 },
      niedrig: { lichter: 1, rauch: 3, bewohner: 6, bewohnerSicht: 60 },
      mittel:  { lichter: 2, rauch: 5, bewohner: 8, bewohnerSicht: 90 },
      hoch:    { lichter: 3, rauch: 8, bewohner: 8, bewohnerSicht: 130 },
    },
    abgelegtMax: 24,        // so viele abgelegte Gegenstände bleiben liegen (der älteste verschwindet)
    tuer: { breite: 0.9, hoehe: 2.2, winkel: 1.62, dauer: 0.6 },    // m, m, rad, s (Mega-Auftrag 4.1: Höhe 2,2 statt 2,05)
    ladenWinkel: 1.9, ladenDauer: 0.5, truheWinkel: 1.25, truheDauer: 0.5,
    // (Etappe M4: Reichweite 13 → 22 m und Abfall 1,5 → 1,6: Das Licht läuft weich aus und erreicht die Häuser)
    feuer: {
      staerke: 15, reichweite: 22, abfall: 1.6, farbe: 0xff9a45, flackern: 0.2, flackerTempo: 9,
      waermeRadius: 3.6,    // m, bis hierhin wärmt und trocknet ein Feuer (volle Wirkung bis 1 m)
      knisternWeite: 14,    // m, bis hierhin ist das Knistern zu hören
    },
    // Brunnen (Etappe M5): Welle mit Kurbel (Höhe, Länge des Kurbelarms), höchster Stand des Eimers (Boden, über dem
    // Rand von 0,8 m), Standplatz der Figur an der Kurbel (lokal),
    // Abstand des abgesetzten Eimers von der Mitte (auf dem Rand), Erfrischung, Dauer der Abschnitte (s)
    brunnen: {
      wellenHoehe: 1.5, kurbelArm: 0.26, eimerHoch: 1.02, randAbstand: 0.62, ausdauer: 35,
      // Mega-Auftrag 6.1. Alle Punkte im Raum des Brunnens (x längs der Welle, Kurbel bei +x; Höhe über dem Boden, m):
      // stand: Platz an der Kurbel (Blick quer zur Welle, lokal −z); seil: dort läuft das Seil von der Welle (der Eimer
      // hängt über dieser Stelle); rand: Platz des Brunnen-Eimers auf dem Rand (vor der Figur, wenn sie sich zum Brunnen
      // wendet); eigen: Platz des mitgebrachten Eimers auf dem Rand (neben dem Pfosten); fackel: Stelle am Boden, an der die
      // Fackel steckt (abseits des Brunnens); haken: Haken der Schöpfkelle am Pfosten (Höhe des Griffs)
      stand: [1.0, 0.55], seil: 0.38, rand: [0.54, 0.3], randHoehe: 0.8, eigen: [0.618, -0.03], fackel: [1.3, 0.26], haken: [0.85, 1.14, 0.075],
      // Winkel der Kurbel (rad), wenn der Eimer in der Ruhelage hängt; so liegt der Griff vorn unten, wenn der Eimer oben
      // ist und eine Hand die Kurbel hält
      kurbelNull: 2.72,
      // Wendungen der Figur (rad, links positiv): zum Rand (Schöpfen, Trinken, eigener Eimer) und zur Fackel
      wendeRand: 0.95, wendeFackel: -0.95,
      // Abschnitte (s): Hände frei machen (wenden, Fackel stecken, Eimer abstellen, zurückwenden), hinab- und
      // hinaufkurbeln (beide Hände), Eimer am Henkel auf den Rand, beim Auftrag in den eigenen Eimer gießen, Becher bzw.
      // Kelle nehmen und eintauchen, zum Mund, trinken, zurück und hinablassen, Abgelegtes wieder aufnehmen; einholen: beim
      // Abbrechen den Eimer zurückkurbeln (s je m Seil)
      dauer: { wenden: 0.45, stecken: 1.0, abstellen: 0.7, einstecken: 0.5, ab: 2.2, auf: 3.2, greifen: 2.0, giessen: 1.5, schoepfen: 1.4, heben: 0.8, trinken: 1.5, zurueck: 3.4, einholen: 2.4 },
      // Griff der Hände an der Kurbel (m längs des Griffs, rechts außen, links innen); Kurbeln: Vorbeugen (rad) und
      // Vorschieben des Beckens (m), beides wächst, je weiter der Griff vorn ist (Mitschwingen)
      griff: [0.0, -0.1], beugen: [0.12, 0.42], schieben: 0.08,
      // Der Körper folgt den Händen: Anteil der Armlänge, bis zu dem die Hand ihr Ziel erreicht, ohne dass sich der
      // Körper nachbeugt; Grenzen für Becken (vor, seitlich, m), Neigung (rad) und Kniebeuge (m)
      reichweite: 0.9, folgen: { vor: [-0.12, 0.2], seit: 0.12, neigung: [-0.1, 1.0], knie: 0.45 },
      // beim Stecken der Fackel in den Boden (tief bücken: mehr in die Knie, Arm ganz gestreckt)
      folgenBoden: { vor: [-0.12, 0.3], seit: 0.12, neigung: [-0.1, 1.05], knie: 0.55, reichweite: 0.99 },
    },
    // Licht der Feuer (Etappe M4): Wechselt ein Licht das Feuer, blendet es aus und am neuen Feuer ein (s);
    // die Auswahl wird alle wahlTakt s erneuert; ein Feuer mit Licht zählt so viel näher (halten), damit es nicht
    // ständig wechselt; bis vollBis m Abstand zur Figur volles Licht, bis ausBei m weich schwächer werdend
    feuerLicht: { blende: 0.9, wahlTakt: 0.3, halten: 0.6, vollBis: 30, ausBei: 75 },
    rauchHoehe: 5.5, rauchTempo: 0.16, rauchWind: 7,   // m, Umläufe je Sekunde, m Abdrift bei vollem Wind
    innenTon: 0.3,          // Anteil von Regen- und Windgeräusch im Haus
  },

  // Interaktion (Stufe 4a): Bedienelement an Dingen und Figuren, Abläufe mit festen Ankerpunkten
  interaktion: {
    reichweite: 1.25,       // m, Grundwert (einzelne Ziele haben eigene Werte)
    stockwerk: 1.2,         // m, größter Höhenunterschied zwischen Figur und Ziel
    hinTempo: 1.9,          // m/s, Tempo auf dem Weg zum Ankerpunkt
    hinMaxSek: 2.6,         // s, danach gilt der Ankerpunkt als nicht erreichbar
    ankerNah: 0.1,          // m, so nah gilt der Ankerpunkt als erreicht
    ankerWeit: 0.6,         // m, aus dieser Nähe wird die Figur notfalls weich an den Punkt geführt
    drehSek: 0.22,
    dauer: {                // s, Abschnitte der Abläufe
      buecken: 0.42, aufrichten: 0.36, setzen: 0.62, aufstehen: 0.55, greifen: 0.28, loslassen: 0.25,
      hinlegen: 1.1, aufwachen: 1.0, herantreten: 0.35, ziehen: 2.4, trinken: 1.3, anzuenden: 0.6, reichen: 0.9, obenSteigen: 0.6,
    },
    leiterTempo: 0.85,      // m/s entlang der Leiter
    sprosse: 0.3,           // m, Abstand der Sprossen
    freiSuche: 2.5,         // m, so weit wird nach einem freien Platz gesucht, wenn die Figur festsitzt
  },

  // Dorfbewohner (Stufe 4a): einfache Platzhalterfiguren mit festen Abläufen
  bewohner: {
    tempo: 1.15,            // m/s
    radius: 0.3,            // m
    personenAbstand: 0.6,   // m, kleinster Mittelpunktabstand zur Spielfigur (Mega-Auftrag 4.4)
    blickAb: 4.5,           // m, ab hier wendet ein Bewohner den Kopf zur Figur
    ausweichAb: 0.95,       // m, ab hier tritt er zur Seite
    ausweichWeg: 0.7,       // m
    sprechSek: 4.5,         // s, Dauer der Sprechblase
    ansprechWeite: 2.0,     // m
    pauseSek: [3, 8],       // s, Pause an den Wegpunkten
    hammerSek: 0.95,        // s je Hammerschlag
    schattenWeite: 15,      // m um die Kamera: nur so nah werfen Bewohner und Kinder Schatten (Experiment)
  },

  qualitaet: {
    stufen: {
      // Experiment: Stufe „einfach“ für schwache Geräte (keine Texturen, keine Schatten, verringerte Auflösung).
      // texturen: größte Kantenlänge der Texturen (0 = keine); anisotropie; nachbearbeitung (0/1);
      // schattenTakt: jedes wievielte Bild die Schatten neu berechnet werden; wasser, vegetation: Detailgrad 0–2
      einfach: { name: 'einfach', sichtweite: 150, schatten: 0,    schattenRadius: 0,  pixel: 0.85, pflanzen: 700,  partikel: 250,  texturen: 0,    anisotropie: 1, nachbearbeitung: 0, schattenTakt: 1, wasser: 0, vegetation: 0 },
      // (pixelRetina, Etappe M2: auf Bildschirmen mit doppelter Pixeldichte etwas feiner, damit die Kanten nicht grob wirken;
      // echte Kantenglättung ließe sich nur beim Anlegen der Grafik wählen und gälte dann für alle Stufen)
      // (Mega-Auftrag 0.8, nach Teil R: „niedrig“ 0,9 statt 1,0 und auf Retina 1,15 statt 1,25; die breiteren Dorfwege aus R7
      // und die Bewohner aus R8 kosten an der Dorfmitte mehr als 15 Prozent, vereinfacht wird zuerst die niedrigere Stufe)
      niedrig: { name: 'niedrig', sichtweite: 190, schatten: 0,    schattenRadius: 0,  pixel: 0.9,  pixelRetina: 1.15, pflanzen: 2400, partikel: 500,  texturen: 512,  anisotropie: 2, nachbearbeitung: 0, schattenTakt: 1, wasser: 1, vegetation: 1 },
      mittel:  { name: 'mittel',  sichtweite: 300, schatten: 1024, schattenRadius: 36, pixel: 1.5,  pflanzen: 12000, partikel: 1200, texturen: 1024, anisotropie: 4, nachbearbeitung: 0, schattenTakt: 2, wasser: 1, vegetation: 1 },
      hoch:    { name: 'hoch',    sichtweite: 430, schatten: 2048, schattenRadius: 60, pixel: 2.0,  pflanzen: 33000, partikel: 2200, texturen: 1024, anisotropie: 8, nachbearbeitung: 1, schattenTakt: 1, wasser: 2, vegetation: 2 },
    },
    reihenfolge: ['einfach', 'niedrig', 'mittel', 'hoch'],
    start: 'mittel',
    startTablet: 'mittel',    // Touch-Geräte ohne gemerkte Stufe beginnen hier und stufen sich hoch (Etappe M2: vorher „niedrig“)
    auto: {
      zielTablet: 30,       // Bilder pro Sekunde
      zielComputer: 60,
      messfensterSek: 3,
      hochNachSek: 12,      // so lange muss die Bildrate komfortabel sein, bevor hochgestuft wird
      sperreNachAbstufungSek: 90,
      langsamBilder: 5,     // so viele Bilder in Folge über langsamAbSek stufen sofort ab (Experiment; Etappe M2: 5 statt 3)
      langsamAbSek: 0.6,
      ruheNachWechselSek: 6, // so lange ruht die Messung nach einem Stufenwechsel (neue Shader, Texturen; Etappe M2: 6 statt 3)
      ruheHoechstSek: 12,   // so lange ruht sie höchstens, während Medien nachgeladen werden
      startRuheSek: 12,     // so lange ruht sie nach dem Spielbeginn (Aufbau, erste Shader)
      schlechtFenster: 2,   // so viele Messfenster in Folge unter dem Ziel, bevor abgestuft wird (ein einzelner Ruckler stuft nicht ab)
    },
  },

  // Verlorener Grafikkontext (Etappe M2): so lange nach dem Verlust (sichtbare Seite) erscheint „Neu laden“
  grafikKontext: { meldungNachMs: 4000 },
  // Start (Etappe M2): so lange wartet die Ladeanzeige höchstens auf das erste gezeichnete Bild
  ladung: { erstesBildHoechstMs: 15000 },

  speichern: {
    // eigene Schlüssel: Experiment und Hauptspiel teilen sich im Browser dieselbe Herkunft und dürfen sich
    // keine Spielstände überschreiben
    schluessel: 'mittelalterspiel-experiment.stand',
    einstellungenSchluessel: 'mittelalterspiel-experiment.einstellungen',
    autoIntervallSek: 60,
    erinnerungMinuten: 30,
  },

  // sitzung: Wiedergabe-Sitzung in Safari (iPadOS 16.4 und neuer): 'playback' spielt auch bei stumm geschaltetem Gerät
  ton: { lautstaerke: 0.7, sitzung: 'playback' },
  // Geräusche der Umwelt (Pegel 0 … 1)
  umweltton: { schritt: 0.5, donner: 0.9, wind: 0.5, regen: 0.35, bach: 0.22, vogel: 0.08, vogelAlleSek: [3, 12], bachWeite: 26 },
  dorfton: { tuer: 0.5, truhe: 0.4, laden: 0.35, feuer: 0.3, hammer: 0.5, brunnen: 0.4 },

  // Grasfeld: kachel = Kantenlänge des mitwandernden Felds (m). Experiment (E3): Horste (horst = Größe der Flecken
  // in m, horstStaerke = Abweichung der Wuchshöhe) und fleckiger Farbton zwischen saftig und trocken (Faktoren)
  // Grasfeld um die Figur: Kantenlänge der mitwandernden Kachel je Grafikstufe (Etappe M4, vorher überall 64 m;
  // die Zahl der Büschel steht als „pflanzen“ bei den Qualitätsstufen) und das allmähliche Ausdünnen zur Ferne:
  // Jedes Büschel endet bei einem eigenen Anteil des Halbmessers zwischen von und bis und wächst auf weg Metern
  graswelt: {
    kachel: { einfach: 56, niedrig: 84, mittel: 104, hoch: 124 },
    // (Mega-Auftrag 8.2: weiter außen und über längere Wege; vorher von 0,4, weg 4 m) Jedes Büschel endet bei einem
    // eigenen Anteil des Halbmessers zwischen von und bis und löst sich auf den letzten weg Metern davor auf
    // (je Stufe so, dass das Überblenden mindestens 20 m lang ist: (bis − von) · Kachel / 2)
    // (auf niedrig, mittel und hoch nimmt die Dichte damit über mindestens 20 m von 90 auf 10 Prozent ab)
    blende: { von: { einfach: 0.25, niedrig: 0.38, mittel: 0.48, hoch: 0.55 }, bis: 0.97, weg: 8 },
    fernTon: [1.1, 1.12, 0.97],   // Farbton, den der Boden in der Ferne von Gras und Kräutern übernimmt (gemessen: +7 bis +13 % Rot und Grün bei flachem Blick)
    horst: 9, horstStaerke: 0.9, farbfleck: 23, saftig: [0.8, 0.95, 0.78], trocken: [1.22, 1.1, 0.8],
  },
};

// Experiment: Fragmente der Konfiguration. Jede Datei src/config/*.js exportiert als Standard ein Objekt mit
// eigenen Abschnitten ({ abschnitt: { … } }); sie werden hier in CONFIG eingehängt. CONFIG bleibt das eine zentrale
// Objekt. Ein Fragment darf nichts aus dieser Datei importieren (Kreisbezug).
const fragmente = import.meta.glob('./config/*.js', { eager: true });
for (const [pfad, modul] of Object.entries(fragmente)) {
  for (const [name, wert] of Object.entries(modul.default || {})) {
    if (name in CONFIG) throw new Error(`Konfiguration: Den Abschnitt „${name}“ (${pfad}) gibt es schon.`);
    CONFIG[name] = wert;
  }
}
