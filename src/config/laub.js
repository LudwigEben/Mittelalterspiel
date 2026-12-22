// Herbstlaub (Mega-Auftrag N1): ein gemeinsames Modell für Krone, fallende Blätter und Laubschicht am Boden
// (src/umwelt/laub.js). Die Zeiten sind Anteile des Jahres (wie CONFIG.jahr.grenzen; eine Jahreszeit ist 0,25).
export default {
  laub: {
    // Krone: Färbung von Herbstbeginn an, Laubfall danach bis kurz vor Winterbeginn (je Baum versetzt, siehe
    // src/welt/baeume.js); am Herbstende ist jeder Laubbaum kahl
    faerbenAb: -0.01, faerbenBis: 0.1,       // nach Herbstbeginn (NATUR.uHerbst 0 … 1)
    fallenAb: 0.05, fallenBis: -0.02,        // nach Herbstbeginn bzw. vor Winterbeginn (NATUR.uKahl 0 … 1)
    // Fallende Blätter: je Baum so viele über den ganzen Laubfall (verteilt nach dem Fortschritt des Baums), nur nahe
    // der Kamera; höchstens so viele zugleich (CONFIG.feinheiten.zahl.laub); Größe gut zwei Drittel der bisherigen
    jeBaum: 90,
    fallUmkreis: 30,
    groesse: [0.17, 0.27],
    // Laubschicht am Boden: Halbmesser im Verhältnis zum Halbmesser der Krone, Blätter je m² bei voller Schicht
    schichtRadius: 1.15,
    dichte: 36,
    blatt: [0.08, 0.14],                     // Länge eines liegenden Blatts samt Stiel (m)
    nahe: 40,                                // m: einzelne Blätter nur so nah an der Figur, weiter nur die Tönung des Bodens
    neuOrdnenAb: 6,                          // m Weg der Figur, ab dem die Blätter neu verteilt werden
    // Obergrenze der liegenden Blätter (Instanzen; die nächsten Bäume zuerst). „einfach“ hat keine Bodentexturen und damit
    // keine Tönung: Dort liegen nur wenige Blätter um die Figur
    blaetter: { einfach: 600, niedrig: 1800, mittel: 3500, hoch: 6000 },
    baeumeShader: { einfach: 0, niedrig: 12, mittel: 24, hoch: 24 },   // so viele nahe Bäume tönen den Boden (höchstens 24)
    // Frühling: Die Schicht taut nass heraus und vergeht bis zum Sommerbeginn
    vergehtAb: 0.02, vergehtBis: 0.23,       // nach Frühlingsbeginn (eine Jahreszeit ist 0,25: vor Sommerbeginn vergangen)
    nassFruehling: 0.45,                     // Abdunklung der tauenden Schicht
    braeunen: 0.55,                          // die Farbe des Laubs am Boden wird mit der Zeit brauner (Anteil im Winter)
    schneeDeckt: [0.25, 0.6],                // Schneedecke, bei der die Schicht zu verschwinden beginnt bzw. ganz bedeckt ist
    // Rascheln beim Gehen durch Laub (src/ton): ab dieser Dichte unter der Figur, Lautstärke nach Tempo
    rascheln: { ab: 0.15, laut: 0.55, pferd: 0.6, regenDaempft: 0.55 },
  },
};
