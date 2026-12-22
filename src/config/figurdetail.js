// Spielfigur (Experiment, Etappe F): Feinheiten von Gesicht und Haar je Grafikstufe, Regler des Baukastens.
// (Ein Fragment der Konfiguration, siehe config.js; Hände, Atmen, Blinzeln und Stoff ergänzen spätere Teilschritte.)
export default {
  figurdetail: {
    // Kopf je Stufe (das Grundnetz hat eigene Feinheiten, src/figur/kopfnetz.js): Punkte je Ring des Augapfels, Brauen [Glieder,
    // Härchen], Büschel eines Vollbarts
    kopf: {
      hoch:    { auge: 12, braue: [10, 12], bart: 640 },
      mittel:  { auge: 10, braue: [8, 8], bart: 260 },
      niedrig: { auge: 8, braue: [6, 0], bart: 0 },
      einfach: { auge: 6, braue: [4, 0], bart: 0 },
    },
    // Kopfbau: Streckung des Grundnetzes; Anteil der Formen für Alter und Kind; Formen, die bei Frauen zurücktreten; Verschattung
    // tiefer Stellen (Helligkeit); Lippenfarbe (Verhältnis zur Haut); Höhe von Ober- und Unterlippe; Brauen
    // (ab der Augenmitte: innen, Länge, Höhe, Bogen, Dicke); Bart (Dicke voll/Kinn/Oberlippe, Verlängerung unter dem Kinn);
    // Mimik (größter Weg: Kiefer, Brauen, Mundwinkel) – Längen als Anteil der Körpergröße; Lid je rad Blick, Öffnung in Ruhe, Breite der Wimpern
    kopfbau: {
      breite: 1.05, hoehe: 1.0, tiefe: 1.0, alt: 0.8, kind: 0.75, maennlich: ['eckig', 'kinnKnochen', 'kinnVor', 'brauenVor', 'hoecker'],
      schatten: 0.5, lippe: [0.93, 0.66, 0.64], lippeFrau: [0.97, 0.6, 0.6], oberlippe: 0.0036, unterlippe: 0.0072,
      braue: { innen: -0.0098, lang: 0.0225, hoehe: 0.0108, bogen: 0.0026, dick: 0.0036 },
      bart: { voll: 0.0034, kinn: 0.0036, schnurr: 0.0016, langVoll: 0.007, langKinn: 0.011 },
      mimik: [0.0075, 0.0024, 0.002], lidFolgt: 1.1, lidOffen: 0.1, wimper: 0.0013,
    },
    // Haarform: Haaransatz [Richtung ab vorn, Winkel vom Wirbel] (rad); Dicke des Haars über dem Schädel (Anteil von H; unter dem
    // Helm, sonst) und am Ansatz; Überhang kurzer Büschel in die Stirn (rad, von … bis) und ihr Zug zur Seite (rad)
    haarform: {
      ansatz: [[0, 1.5], [0.55, 1.47], [0.85, 1.56], [1.2, 1.84], [1.6, 1.78], [2.2, 1.83], [Math.PI, 1.86]],
      dicke: [0.0035, 0.0075], dickeRand: 0.002, stirn: [0.06, 0.24], scheitelzug: 0.3,
    },
    // Haar: Büschel je Stufe (höchstens) und Glieder je Büschel (lange Büschel zwei mehr)
    bueschel: { hoch: 120, mittel: 80, niedrig: 40, einfach: 12 },
    bueschelGlieder: { hoch: 4, mittel: 4, niedrig: 3, einfach: 2 },
    // Regler des Baukastens (−1 … +1): Änderung bei vollem Ausschlag (Anteil des Grundwerts)
    regler: { augenAbstand: 0.12, augenGroesse: 0.15, nasenLaenge: 0.13, nasenBreite: 0.2, mundBreite: 0.18, kinnBreite: 0.25 },
    // Hände (Etappe F3): Ecken je Ring eines Fingerglieds (auf „einfach“ weniger Glieder je Ring und Ringe), Dauer
    // eines Haltungswechsels (s)
    hand: { segmente: { hoch: 6, mittel: 5, niedrig: 5, einfach: 4 }, wechselSek: 0.15 },
    // Körperbewegung (Etappe F5; nur Haltung und Drehung, keine Gangwerte): Drehung des Beckens und gegenläufig des
    // Schultergürtels um die Hochachse im Gang [langsam, Lauf, Zuschlag im Sprint] (rad); Ellbogenbeugung im Lauf
    // (rad, vorher 1,0); Sprint: Neigung bei voller Geschwindigkeit und beim Antritt (rad; vorher immer 0,44) und
    // Beschleunigung, ab der die volle Antrittsneigung gilt (m/s²); Atmen: Hub von Brust und Schultern (m, Spitze zu Spitze) und Atemzüge je Sekunde in
    // Ruhe; Blinzeln: Abstand (s) und Dauer eines Lidschlags (s); auf „einfach“ ohne Blinzeln
    // Stoff in Bewegung (Etappe F6): Gitter je Stufe [Spalten, Zeilen] für Mantel und Rocksaum und Rechenrate (Teilschritte
    // je Sekunde; „niedrig“ kleineres Gitter mit halber Rate, „einfach“ ohne Simulation); Steifigkeit der Federn,
    // Dämpfung je Teilschritt, Luftwiderstand (1/s; bestimmt, wie weit der Mantel im Lauf und Wind nach hinten weht),
    // größte Geschwindigkeit gegen die Luft (m/s; begrenzt das Flattern im Galopp auf etwa galoppWinkelMax), Wind (m/s
    // bei voller Stärke), Halbmesser der Körper für die Kollision (Anteil von H), Abstand zum Pferd und Sattelhöhe (m),
    // Sprung, nach dem das Tuch in Ruhe neu beginnt (m je Bild); höchstens drei Teilschritte je Bild decken bei 60 je
    // Sekunde die längste Bildzeit der Spielschleife (0,05 s)
    tuch: {
      // (Mega-Auftrag N3: Abstand der Kasel über Albe und Stola zusätzlich zur Stoffstärke, m)
      stolaAbstand: 0.011,
      // (Mega-Auftrag 3.4: Rock des Waffenrocks bzw. Überrocks aus zwei Bahnen, je ein Gitter [Spalten, Zeilen])
      // (ersterLauf: Ecken gleich nach dem Gitter auf Abstand; dreiecke: Schritte gegen Kanten und Flächen, 'arme' nur der
      // Mantel gegen die Arme; der Schlusslauf
      // der Ecken läuft immer; einfach: ohne Bewegung, nur die Schlusskorrektur der Ruheform, Mega-Auftrag 3.4)
      stufen: {
        hoch: { mantel: [10, 6], bahn: [5, 4], rate: 60, ersterLauf: true, dreiecke: true },
        mittel: { mantel: [10, 6], bahn: [5, 4], rate: 60, ersterLauf: false, dreiecke: true },
        // (niedrig: Mantel mit sechs Zeilen wie auf „mittel“; bei vier Zeilen hingen die beiden festen Zeilen zu weit hinab,
        // und die Ecken darunter gerieten beim Schwingen an Kragen und Oberteil)
        niedrig: { mantel: [7, 6], bahn: [4, 3], rate: 30, ersterLauf: false, dreiecke: 'arme' },
        // (ohne Bewegung: Ruheform am Körper, nur die Schlusskorrektur; der Mantel schwingt nicht, sonst träfe sein Kragen
        // das Haar im Nacken)
        einfach: { mantel: [4, 6], bahn: [3, 2], rate: 30, ersterLauf: false, dreiecke: false, statisch: true },
      },
      // Mega-Auftrag 3.2: Mindestabstand jeder Stoffschicht zu dem, was darunter liegt (m; Prüfgrenze 1 cm, mit
      // Zuschlag für Facetten und Zwischenwerte), und der Schulterkappen zum Oberarm
      schicht: { stoff: 0.016, kappe: 0.014 },
      steifigkeit: 0.95, iterationen: 3, daempfung: 0.05, luftwiderstand: 0.55, windRelativMax: 15, windTempo: 7, hoechstSchritte: 3,
      galoppWinkelMax: 40,
      radien: { oberschenkel: 0.05, unterschenkel: 0.04, arm: 0.03, rumpf: 0.1 },
      abstandPferd: 0.025, sattelHoehe: 0.09, sprungAb: 0.9, pferdNahe: 2.5,
      // (Mega-Auftrag 3.5: Zuschlag für Muskeln, Decke und Gurt, die über die Ellipsen des Rumpfs hinausragen, m)
      zuschlagPferd: 0.03,
      // (im Sattel: Längsbiegung des Mantels nur gegen Dehnung bis zu diesem Tempo des Pferdes, m/s; darüber Galopp)
      sattelWeichBis: 6.5, sattelBiegung: 0.2,
      // Gürtelwaffen weichen dem Bein aus (Mega-Auftrag 3.2): Rückschwung je Sekunde (Abklingrate), größter Schwung (rad)
      waffeZurueck: 2.5, waffeHoechst: 1.1, waffeVorHinten: 0.35, waffeVersatz: 0.1,
      // (im Sattel: Grundlage der Gürtelwaffe [nach hinten rad, nach außen rad, vom Gürtel m])
      waffeReiten: [0.45, 0.3, 0.05],
      // Zuschlag beim letzten Eckenlauf des gezeichneten Netzes (m)
      zuschlagSchluss: 0.003,
      // Rocksaum: Anteil des Luftwiderstands (schwerer, enger am Körper) und wie viel enger als in Ruhe er werden darf
      saumLuft: 0.35, saumEnger: 0.004,
      // Dynamische Falten: Falten je Gitterkante, größte Tiefe (Anteil von H), kleinste berücksichtigte Stauchung
      falten: { jeKante: 1, hoechst: 0.016, stauchungMin: 0.35 },
    },
    bewegung: {
      becken: [0.05, 0.085, 0.02], schultern: [0.04, 0.09, 0.04],
      ellbogenLauf: 1.25,
      sprintNeigungVoll: 0.3, antrittNeigung: 0.5, antrittBeschl: 4,
      atemHub: 0.014, atemRate: 0.25,
      blinzelnSek: [3, 6], lidschlagSek: 0.13,
      // Kopf (Mega-Auftrag 5.1): Nicken (rad) und Wippen gegen den Rumpf (m), zweimal je Doppelschritt, je
      // [Schleichen, Laufen, Sprint]; der Kopf folgt dem Aufsetzen um verzug (Anteil des Doppelschritts). (Wippen im
      // Sprint höchstens etwa 1,2 cm: tiefer drückt die vorgeneigte Haltung die Haarkappe in den Mantelkragen.) In Kurven
      // dreht er voraus: Drehrate × vorausZeit (s) plus vorausAnteil der Abweichung zur Wunschrichtung, höchstens
      // vorausMax (rad), angenähert mit vorausRate (1/s). Im Sattel: gedämpfte Feder (Eigenfrequenz rad/s, Dämpfungsmaß),
      // angeregt vom Auf und Ab des Sattels (rad/s² je m/s²), weich begrenzt auf anteilPferd × Nicken des Pferdekopfs; hub (m)
      // Last in einer Hand (Mega-Auftrag 6.1, voller Eimer): Neigung des Rumpfs zur Gegenseite (rad) bei vollKg und mehr,
      // Abspreizen des tragenden und des freien Arms (rad)
      last: { neigung: 0.09, vollKg: 9, spreizen: 0.23, gegenarm: 0.28 },
      kopf: {
        nicken: [0.017, 0.03, 0.06], hub: [0.005, 0.01, 0.0115], verzug: 0.05,
        vorausZeit: 0.3, vorausAnteil: 0.5, vorausMax: 0.44, vorausRate: 8,
        reiten: { feder: 11, daempfung: 0.5, anregung: 0.45, anteilPferd: 0.5, hub: 0.01 },
      },
    },
  },
};
