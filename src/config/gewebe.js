// Feiner Stoff der Spielfigur zu Fuß (Figurenwerkstatt, Schritt W4; src/figur/gewebe.js): Jede gezeichnete Ecke ist ein
// Massepunkt, das Verfahren rechnet mit vielen kleinen Teilschritten (XPBD, „Small Steps“). Nachgiebigkeiten in m je
// Gewicht eines Punkts, Längen in m, Zeiten in s. Zu Pferd und auf den übrigen Stufen gilt weiter figurdetail.tuch.
export default {
  gewebe: {
    stufen: ['hoch', 'mittel'],
    uebergang: 0.35,                                      // s, in denen das gezeichnete Netz nach dem Reiten vom groben Tuch übergeht
    schritteJeSek: 480, schritteMax: 20,
    netz: { mantel: [30, 16], bahn: [20, 13], ring: [32, 10], kette: 30 },   // [Spalten, freie Zeilen]
    // (auf diesen Stufen mit weniger Punkten und Teilschritten)
    sparsam: { mittel: { schritteJeSek: 300, netz: { mantel: [18, 10], bahn: [12, 8], ring: [24, 8], kette: 30 } } },
    // Dehnung, Scherung, Biegung (über zwei Maschen)
    nachgiebig: { mantel: [2e-6, 6e-5, 1e-4], bahn: [2e-6, 6e-5, 1.6e-4], ring: [2e-6, 6e-5, 1.6e-4] },
    spreiz: { mantel: [6, 5, 0.72, 1e-5], bahn: [5, 5, 0.72, 1e-5], ring: [5, 4, 0.72, 1e-5] },              // Biegestützen: Maschen quer und längs, kleinster Anteil der Länge, Nachgiebigkeit
    falten: { mantel: 1.35, bahn: 1.5, ring: 1.3 },       // Tiefe der Falten gegenüber dem Schnitt des Kleidungsstücks
    luft: {
      quer: { mantel: 0.45, bahn: 0.2, ring: 0.2 }, laengs: 0.25,      // Widerstand quer zur Fläche (1/m) und längs (1/s)
      mitluft: { mantel: 0.1, bahn: 0.7, ring: 0.7 },                  // Anteil der Luft, den der Körper mitnimmt
      flattern: 0.05, hoechstens: 13, windTempo: 7.5,
    },
    daempfung: 0.7, ruheDaempfung: 9, ruheAb: 0.16, ruheWind: [0.05, 0.15],       // 1/s gegen den Körper; in Ruhe; Tempo des Körpers, ab dem keine Ruhe gilt (m/s); Windstärke, bei der sie nachlässt und endet
    zaeh: { mantel: 34, bahn: 40, ring: 40 },             // 1/s, Angleichen des Tempos benachbarter Punkte
    reibung: 0.3, schub: 0.8, umStuelpen: 2.2,                       // schub: m/s, so viel Schwung gibt eine Kollision höchstens über das Tempo des Körpers hinaus; umStuelpen: m/s, so schnell gleitet Stoff auf die richtige Seite eines Glieds
    luftDaempfung: 4,                                     // 1/s im Sprung
    drehDaempfung: [0.35, 40],                            // mal (rad/s)² und höchstens (1/s): Schnelle Wenden schleudern den Stoff nicht waagrecht
    sinkDaempfung: 26,                                    // 1/s, wenn sich die Figur setzt
    abstand: { stoff: 0.018, beinUnterRock: 0.038, beinUnterRing: 0.017, arm: 0.022, waffe: 0.02, ketteBein: 0.0125, schicht: 0.014, glied: 0.019, boden: 0.012 },
    ueberlappung: 0.01,             // rad, so weit überdecken sich die Bahnen am Schlitz
    ketteInnen: 1.3, ketteLoest: 0.05, ketteGlatt: 4,   // rad, so weit reicht der Rock des Gewands innen um den Schenkel; m unter der Hüfte, bis er an ihm liegt; Durchgänge des Glättens
    halt: 90,                       // 1/s, Rückstellung der weich befestigten Zeilen an der Schulter
    sitzHalt: 14,                   // 1/s, im Sitzen: Zug des Rocks in seine Lage über den Schenkeln
    tempoMax: 14, kante: 0.006, kantenTon: 0.66,
    vorlauf: 0.35,                  // s, so lange fällt das Tuch vor dem ersten Bild
    wasser: { gewicht: 0.12, zaeh: 5 },
  },
};
