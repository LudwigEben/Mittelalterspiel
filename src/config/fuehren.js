// Pferd am Zügel führen (Etappe M3)
export default {
  fuehren: {
    lose: 2.1,          // m vom Pferd zur Figur: bis hierhin ist der Zügel locker (das Pferd steht)
    nahStehen: 1.3,     // m: so nah wendet es nicht einmal hinterher
    wendenAb: 0.9,      // rad: Zeigt der Kopf weiter zur Seite, wendet es auch bei lockerem Zügel gemächlich
    wendeTempo: 0.42,   // m/s beim Wenden
    verzug: 0.45,       // s: so lange nach dem Spannen des Zügels folgt erst der Körper
    trabAb: 3.0,        // m zurück: ab hier trabt es nach
    nachziehen: 1.3,    // 1/s: Tempo je Meter, den es zurückliegt
    kopfWinkel: 0.9,    // rad Abweichung, bei der der Kopf ganz zur Seite gewandt ist
    maxAbstand: 5.5,    // m: weiter entfernt lässt die Figur die Zügel los
    nehmenWeite: 1.7,   // m vom Pferdekopf: hier lässt sich das Pferd am Zügel nehmen
    greifDauer: 0.7,    // s: zum Zügel greifen
    figurTempo: 1.6,    // m/s: so schnell geht die Figur, während sie führt (Schritt)
    // Mega-Auftrag 7.1: Die Figur geht links neben dem Kopf des Pferdes. seite: Abstand des Pferdekopfs zur Seite (m);
    // kopfVor: Kopfpunkt so weit vor der Figur (m, auf Höhe ihrer Schulter); kopfAbstand: Kopfpunkt vor der Mitte des
    // Pferdes (m); anlauf: so lange steht es nach dem Nehmen der Zügel und wendet nur den Kopf (s); platzNah: so nah an
    // seinem Platz gilt es als angekommen (m); nachziehen: Tempo je Meter Rückstand (1/s); voraus: Zielpunkt so weit
    // voraus auf der Bahn des Platzes (m, dazu 0,4 s Weg); figurTempoSprint: so schnell läuft die Figur mit dem
    // Sprint-Knopf, das Pferd trabt daneben (m/s, ohne Ausdauerkosten); zuegelLaenge: vom Gebiss bis zur Hand (m),
    // der Zügel hängt im Bogen; hand: Lage der Hand vor der Brust (m vor, unter der Schulter, zur Pferdeseite)
    seite: 0.7, kopfVor: 0.12, kopfAbstand: 1.3, anlauf: 0.6, platzNah: 0.3, nachziehen: 2.4, voraus: 1.1,
    figurTempoSprint: 4.2, zuegelLaenge: 0.75, hand: { vor: 0.3, unter: 0.24, seite: 0.22 },
    // Anhalten am Zügel: Auslauf des Pferdes kürzer als unter dem Reiter (Anteil), damit es neben der Figur stehen bleibt
    auslauf: 0.5,
    // die Figur hält am Zügel weicher an (m/s²), damit das Pferd neben ihr zum Stehen kommt
    figurBremsen: 6,
  },
};
