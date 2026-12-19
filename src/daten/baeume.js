// Baumarten (Etappe E3): heimische Arten des mitteleuropäischen Mischwalds, wie sie um 1200 vorkamen.
// Maße in Metern für einen Baum der Größe 1 (die Bäume der Welt sind 0,8- bis 1,55-fach so groß).
// form 'krone': Stamm, Äste und eine Krone aus Laubkarten; form 'fichte': durchgehender Stamm mit Astquirlen.
// feld: Feld im Laub- bzw. Nadelbild (Etappe M3: Birke, Linde und Erle mit eigenen Feldern statt Ulme bzw. Buche); rinde: Streifen im Rindenbild (0 Eiche, 1 Buche, 2 Birke, 3 schuppig);
// rindeTon, laubTon: Faktoren auf die Farbe des Bildes (linear, dürfen über 1 liegen);
// herbst: zwei Laubfarben, zwischen denen die Blätter streuen; herbstVerzug: 0 färbt früh, 0.2 spät.
export const BAUMARTEN = {
  eiche: {
    name: 'Eiche', form: 'krone', feld: 'eiche', rinde: 0, rindeTon: [1.25, 1.2, 1.12],
    hoehe: 8.6, stammH: 2.5, stammR: 0.3, knick: 0.5, aeste: 6, astWinkel: 0.42,
    kroneR: 3.7, kroneH: 0.5, lappen: 0.22, karten: 50, karte: 2.5, haengt: 0,
    laubTon: [1.22, 1.16, 0.82], herbst: [0xb07a2c, 0x7c5226], herbstVerzug: 0.2,
  },
  buche: {
    name: 'Rotbuche', form: 'krone', feld: 'buche', rinde: 1, rindeTon: [1.25, 1.25, 1.22],
    hoehe: 10.6, stammH: 3.6, stammR: 0.25, knick: 0.2, aeste: 6, astWinkel: 0.8,
    kroneR: 3.1, kroneH: 0.53, lappen: 0.1, karten: 54, karte: 2.5, haengt: 0.15,
    laubTon: [1.15, 1.3, 0.95], herbst: [0xd88c28, 0xa8501c], herbstVerzug: 0.08,   // orange bis kupfern (N1)
  },
  birke: {
    name: 'Birke', form: 'krone', feld: 'birke', rinde: 2, rindeTon: [1.15, 1.15, 1.12],
    hoehe: 9.2, stammH: 3.0, stammR: 0.15, knick: 0.3, aeste: 5, astWinkel: 1.0,
    kroneR: 1.9, kroneH: 0.5, lappen: 0.12, karten: 34, karte: 2.0, haengt: 0.7,
    laubTon: [0.78, 0.8, 0.7], herbst: [0xe8c63a, 0xd4a82c], herbstVerzug: 0,
  },
  erle: {
    name: 'Schwarzerle', form: 'krone', feld: 'erle', rinde: 0, rindeTon: [0.8, 0.76, 0.72],
    hoehe: 8.8, stammH: 2.0, stammR: 0.2, knick: 0.12, aeste: 6, astWinkel: 0.6,
    kroneR: 2.2, kroneH: 0.5, lappen: 0.1, spitz: 0.45, karten: 40, karte: 2.2, haengt: 0,
    laubTon: [1.1, 1.05, 1.05], herbst: [0x767a34, 0x5c5228], herbstVerzug: 0.2,
  },
  linde: {
    name: 'Linde', form: 'krone', feld: 'linde', rinde: 0, rindeTon: [1.1, 1.05, 0.98],
    hoehe: 10.2, stammH: 2.4, stammR: 0.4, knick: 0.25, aeste: 7, astWinkel: 0.55,
    kroneR: 4.3, kroneH: 0.52, lappen: 0.08, karten: 78, karte: 2.7, haengt: 0.1,
    laubTon: [0.74, 0.76, 0.8], herbst: [0xe0be3c, 0xc89a2c], herbstVerzug: 0.05,
  },
  fichte: {
    name: 'Fichte', form: 'fichte', feld: 'fichte', rinde: 3, rindeTon: [0.95, 0.9, 0.88], nadel: true,
    hoehe: 12.5, stammR: 0.24, kroneR: 2.6, quirle: 12, kroneAb: 1.5, karte: 1,
    laubTon: [0.92, 1.02, 1.0],
  },
  kiefer: {
    name: 'Waldkiefer', form: 'krone', feld: 'kiefer', rinde: 3, rindeTon: [1.35, 1.1, 0.95], nadel: true,
    hoehe: 11.5, stammH: 6.6, stammR: 0.24, knick: 0.35, aeste: 5, astWinkel: 0.5,
    kroneR: 2.7, kroneH: 0.5, lappen: 0.25, flach: 0.75, karten: 30, karte: 2.5, haengt: 0,
    laubTon: [1.0, 1.12, 1.15],
  },
  // Apfelbaum (Gegenprüfung): nur die beiden Bäume am Dorfrand (src/daten/dorf.js), im Wald kommt die Art nicht vor.
  // Kein eigenes Blattbild: das ungelappte Laubfeld der Buche; niedrige, breite Krone (gebaut wird er halb so groß).
  // Er steht am Ende, damit die Saat der übrigen Arten (Stelle in BAUMFOLGE) gleich bleibt. Mit ihm sind alle acht
  // Felder des Tafelbilds der Fernstufe belegt (src/welt/baeume.js: SPALTEN × ZEILEN).
  apfel: {
    name: 'Apfelbaum', form: 'krone', feld: 'buche', rinde: 0, rindeTon: [1.05, 1.0, 0.95],
    hoehe: 8.2, stammH: 2.3, stammR: 0.3, knick: 0.45, aeste: 6, astWinkel: 0.6,
    kroneR: 4.0, kroneH: 0.5, lappen: 0.14, karten: 50, karte: 2.5, haengt: 0.1,
    laubTon: [1.12, 1.22, 0.88], herbst: [0xb0b03c, 0xa0583a], herbstVerzug: 0.15,   // gelbgrün bis gelb und rötlich (N1)
  },
};
export const BAUMFOLGE = Object.keys(BAUMARTEN);
