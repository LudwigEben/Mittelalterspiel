// Klang (Experiment, Etappe E1): Wiedergabe echter Aufnahmen. Pegel 0 … 1 vor Gesamtlautstärke und Stummschaltung;
// die Dauergeräusche laufen zusätzlich über den Regler „Umgebung“. Welche Datei zu welchem Klang gehört, steht in
// src/daten/klang.js, die Dateien selbst im Medien-Verzeichnis src/daten/medien/klang.js.
export default {
  klang: {
    bezugDb: -22,             // Pegel, auf den die Einzelklänge beim Bau gebracht werden (werkzeuge/klang); sehr spitze
    ausgleichMax: 2,          // Klänge bleiben darunter und werden bei der Wiedergabe höchstens um diesen Faktor angehoben
    // je Grafikstufe: gleichzeitige Einzelklänge; zweite Schleifenebene (Laub, kahle Äste, beide Regenstärken zugleich)
    stimmen: { einfach: 8, niedrig: 12, mittel: 18, hoch: 24 },
    zweiteEbene: { einfach: false, niedrig: true, mittel: true, hoch: true },
    umgebungStandard: 0.8,    // Startwert des Reglers „Umgebung“ (Anteil der Dauergeräusche)
    begrenzer: { schwelle: -9, verhaeltnis: 10, anstieg: 0.004, abfall: 0.25 },   // schützt vor Übersteuern, wenn viel zugleich klingt
    laden: { startSek: 1.2, parallel: 3 },      // Dateien nach dem Start im Hintergrund holen (so viele zugleich)
    streuung: { pegel: 0.16, ton: 0.055 },      // zufällige Abweichung je Wiedergabe (Anteil): nie zweimal genau gleich
    // Räumliche Quellen: voller Pegel bis „nah“ (m), danach quadratisch fallend bis zur Hörweite der Quelle;
    // Links/Rechts nach der Richtung zur Kamera (unter panAb Metern geht die Seitenlage gegen die Mitte: Eine nahe
    // Quelle füllt den Raum und sitzt nicht in einem Ohr)
    raum: { nah: 2.5, panStaerke: 0.8, panAb: 5 },
    // Im Haus: gemeinsamer Tiefpass für alle Außengeräusche (Hz, Pegel); offene Tür oder Laden lassen mehr herein.
    // wand: Dämpfung von Klängen aus einem anderen Raum (Feuer im Haus von draußen gehört)
    innen: { frequenz: 650, frequenzOffen: 2400, pegel: 0.55, pegelOffen: 0.8, zeit: 0.3, wand: 0.4 },
    schleife: {
      blende: 1.6,            // s, weiche Überblendung am Schleifenende (gleiche Leistung)
      vorlauf: 1.2,           // s, so früh wird der nächste Durchlauf eingeplant
      pegelZeit: 0.7,         // s, Zeitkonstante der Pegelwechsel
      taktSek: 0.1,           // s, so oft werden Pegel und Seitenlage nachgeführt
      haltSek: 5,             // s Stille, nach denen eine Schleife anhält
      vergessenSek: 300,      // s ohne Gebrauch, nach denen der entschlüsselte Ton wieder freigegeben wird
    },

    // Umgebung: Höchstpegel der Dauergeräusche und ihre Abhängigkeiten
    umgebung: {
      voegel: 0.8,            // Amselgesang am Tag …
      voegelSaison: { fruehling: 1, sommer: 0.85, herbst: 0.3, winter: 0.05 },
      voegelDaemmerung: 0.45, // … in der Morgen- und Abenddämmerung um so viel kräftiger (Anteil)
      voegelNebel: 0.5,       // Minderung bei dichtem Nebel (Anteil)
      grillen: 0.5,           // Grillen in Sommernächten …
      grillenSaison: { fruehling: 0.12, sommer: 1, herbst: 0.18, winter: 0 },
      grillenAbGrad: 8, grillenVollGrad: 14,    // … nur wenn es warm genug ist (°C)
      wind: 1.0, windHoch: 1.5,                 // Pegel = wind × Windstärke ^ windHoch
      laub: 0.8, aeste: 0.7, blattHoch: 1.2,    // zweite Ebene im Wald: belaubt bzw. kahl
      waldOhneEbene: 0.35,    // ohne zweite Ebene (Stufe „einfach“): der Wind ist im Wald um so viel kräftiger (Anteil)
      regenLeicht: 0.7, regenStark: 0.95,
      regenAb: 0.02, regenStarkAb: 0.45, regenStarkVoll: 0.85,   // Regenfall (0 … 1): Übergang von leicht zu stark
      bach: 0.85, bachWeite: 30, bachNah: 3,    // räumlich am nächsten Punkt des Bachs
      teich: 0.6, teichWeite: 20, teichNah: 2, teichWind: 0.65,  // Schwappen am Ufer, mit dem Wind kräftiger (Anteil)
      feuer: 0.5, feuerNah: 1.2,   // Feuerstelle (Hörweite: CONFIG.dorf.feuer.knisternWeite)
      fackel: 0.1,            // brennende Fackel in der Hand
      wasserTakt: 0.25,       // s, so oft werden Wald- und Wassernähe neu bestimmt
    },

    schritt: { pegel: 0.36, leise: 0.15 },     // Pegel × (leise + (1 − leise) × Stärke des Tritts): Schleichen ist deutlich leiser
    pferd: {
      huf: 0.5, schnauben: 0.3, wiehern: 0.7,
      weite: 48,              // m, Hörweite des Pferdes
      wiehernBeimAufsitzen: 0.3, wiehernNachSek: 0.9,   // Wahrscheinlichkeit; Verzögerung nach dem Aufsitzen
    },
    dorf: {
      tuer: 0.3, truhe: 0.25, laden: 0.36, hammer: 0.5, winde: 0.4, platsch: 0.3,
      weite: 18, hammerWeite: 36,         // m
      zuNachSek: { tuer: 0.22, truhe: 0.2, laden: 0.18 },   // der Schlag fällt mit dem Ende der Bewegung zusammen
    },
    // Hoftiere an Stall und Scheune: nur am Tag und nur in Hörweite
    tiere: { weite: 75, nah: 4, tagAb: 0.4, hahnPegel: 0.5, hahnTagAb: 0.3 },
    // Glocke der Kapelle (prozedural erzeugt). Läuten am Morgen und am Abend; siehe Etappennotiz zum Quellenstatus.
    glocke: {
      stunden: [6, 18], schlaege: 26, abstandSek: 0.68, streuung: 0.07,
      pegel: 0.6, weite: 320, nah: 14,
      schlagton: 990,         // Hz, kleine Glocke von etwa 40 cm Durchmesser
      dauer: 3.2,             // s, Länge eines Schlags
    },
    // Einzelne Vogelrufe am Tag (räumlich, im Takt des bestehenden Vogelzählers) und Rufe in der Nacht
    vogel: { pegel: 0.32, abstand: [14, 60], weite: 110 },
    nacht: { pegel: 0.55, abstand: [45, 120], weite: 260, alleSek: [35, 110], nachtAb: 0.75, saison: { fruehling: 0.6, sommer: 0.3, herbst: 1, winter: 0.8 } },
    // Donner: Pegel × (fern + (1 − fern) × Nähe²); ab nahAb der Schlag, darunter nur das Grollen (gedämpft, leiser)
    donner: { pegel: 0.95, fern: 0.12, nahAb: 0.6, grollen: 0.6, tiefpassFern: 900, tiefpassNah: 9000 },
  },
};
