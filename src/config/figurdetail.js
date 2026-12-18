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
    // Körperbewegung (Etappe F5; nur Haltung und Drehung, keine Gangwerte): Drehung des Beckens und gegenläufig des
    // Schultergürtels um die Hochachse im Gang [langsam, Lauf, Zuschlag im Sprint] (rad); Ellbogenbeugung im Lauf
    // (rad, vorher 1,0); Sprint: Neigung bei voller Geschwindigkeit und beim Antritt (rad; vorher immer 0,44) und
    // Beschleunigung, ab der die volle Antrittsneigung gilt (m/s²); Atmen: Hub von Brust und Schultern (m, Spitze zu Spitze) und Atemzüge je Sekunde in
    // Ruhe; Blinzeln: Abstand (s) und Dauer eines Lidschlags (s); auf „einfach“ ohne Blinzeln
    bewegung: {
      becken: [0.05, 0.085, 0.02], schultern: [0.04, 0.09, 0.04],
      ellbogenLauf: 1.25,
      sprintNeigungVoll: 0.3, antrittNeigung: 0.5, antrittBeschl: 4,
      atemHub: 0.014, atemRate: 0.25,
      blinzelnSek: [3, 6], lidschlagSek: 0.13,
    },
  },
};
