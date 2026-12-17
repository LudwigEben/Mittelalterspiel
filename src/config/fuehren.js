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
    figurTempo: 1.6,    // m/s: so schnell geht die Figur, während sie führt (Schritt, kein Sprint)
  },
};
