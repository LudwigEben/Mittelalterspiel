// Spielfigur (Experiment, Etappe F): Feinheiten von Gesicht und Haar je Grafikstufe, Regler des Baukastens.
// (Ein Fragment der Konfiguration, siehe config.js; Hände, Atmen, Blinzeln und Stoff ergänzen spätere Teilschritte.)
export default {
  figurdetail: {
    // Kopf als Gitter: Spalten im Gesicht (vorn, ±69°) und am Hinterkopf, Zeilen am Scheitel, an der Stirn, im Gesicht
    // (Brauen bis Kinn) und unter dem Kinn; Punkte je Ring des Augapfels und Spalten der Lider; Nase [Spalten,
    // Zeilen]; Mund [Spalten, Feinheit (1: mehr Zeilen in Lippen und Lippenrinne)]; Ohr [Punkte am Umriss, Feinheit
    // (1: alle Ringe)]; Brauen [Glieder, Härchen]. Auf „einfach“ reicht ein schlichter Kopf.
    kopf: {
      hoch:    { vorn: 20, hinten: 9, scheitel: 4, stirn: 2, gesicht: 18, unten: 2, auge: 12, nase: [12, 9], mund: [14, 1], ohr: [12, 1], braue: [10, 12] },
      mittel:  { vorn: 16, hinten: 8, scheitel: 4, stirn: 2, gesicht: 14, unten: 2, auge: 10, nase: [10, 8], mund: [12, 1], ohr: [10, 1], braue: [8, 8] },
      niedrig: { vorn: 12, hinten: 7, scheitel: 3, stirn: 1, gesicht: 10, unten: 1, auge: 8, nase: [8, 6], mund: [10, 0], ohr: [8, 0], braue: [6, 0] },
      einfach: { vorn: 10, hinten: 6, scheitel: 3, stirn: 1, gesicht: 7, unten: 1, auge: 6, nase: [6, 4], mund: [8, 0], ohr: [7, 0], braue: [4, 0] },
    },
    // Haar: Büschel je Stufe (höchstens) und Glieder je Büschel (lange Büschel zwei mehr)
    bueschel: { hoch: 120, mittel: 80, niedrig: 40, einfach: 12 },
    bueschelGlieder: { hoch: 4, mittel: 4, niedrig: 3, einfach: 2 },
    // Regler des Baukastens (−1 … +1): Änderung bei vollem Ausschlag (Anteil des Grundwerts)
    regler: { augenAbstand: 0.12, augenGroesse: 0.15, nasenLaenge: 0.2, nasenBreite: 0.2, mundBreite: 0.18, kinnBreite: 0.25 },
    // Hände (Etappe F3): Ecken je Ring eines Fingerglieds (auf „einfach“ weniger Glieder je Ring und Ringe), Dauer
    // eines Haltungswechsels (s)
    hand: { segmente: { hoch: 6, mittel: 5, niedrig: 5, einfach: 4 }, wechselSek: 0.15 },
    // Blinzeln (Teilschritt F5 nutzt es): Dauer eines Lidschlags (s)
    lidschlagSek: 0.13,
  },
};
