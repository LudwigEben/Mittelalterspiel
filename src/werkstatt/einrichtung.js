// Figurenwerkstatt: Maße des Prüfplatzes, Ansichten und Prüfwerkzeuge (nur für die Prüfseite werkstatt.html).
// Lage in Metern, x nach links (von der Figur aus, Blick nach +z), z nach vorn; die Figur beginnt im Ursprung.
export const PLATZ = {
  halb: 45,                       // begehbar bis zu diesem Abstand vom Ursprung
  boden: 0x8f9296, linie: '#7c8085', linieZehn: '#5f646a', flaeche: '#a3a6aa',
  hintergrund: 0xb4bac1,
};

// Rampen: Mitte x, Beginn z, halbe Breite, Neigung (Grad), Höhe; hinauf, ebenes Stück, auf der anderen Seite hinab
export const RAMPEN = [
  { x: 15, z: 5, halb: 1.2, grad: 10, hoch: 1.0 },
  { x: 11.5, z: 5, halb: 1.2, grad: 20, hoch: 1.4 },
  { x: 8, z: 5, halb: 1.2, grad: 30, hoch: 1.6 },
  { x: 4.5, z: 5, halb: 1.2, grad: 38, hoch: 1.6 },
].map((r) => ({ ...r, eben: 1.6, lang: r.hoch / Math.tan(r.grad * Math.PI / 180) }));

// Treppe: hinauf und auf der anderen Seite hinab
export const TREPPE = { x: -3.5, z: 5, halb: 1.0, stufen: 8, hoch: 0.17, tief: 0.3, eben: 1.6 };

// Hindernisse als Quader: Mitte x und z, halbe Maße, Unter- und Oberkante
export const KLOETZE = [
  { name: '0,40 m', x: -7.5, z: 6, hx: 1.2, hz: 0.2, y0: 0, y1: 0.4 },
  { name: '0,90 m', x: -11, z: 6, hx: 1.2, hz: 0.3, y0: 0, y1: 0.9 },
];
// Niedriger Balken auf zwei Pfosten: Durchgang nur geduckt
export const BALKEN = { x: -14.5, z: 6, halb: 1.3, unter: 1.5, dick: 0.18, pfosten: 0.09 };

// Bank mit zwei Plätzen, Blick zum Ursprung hin
export const BANK = { x: -4.5, z: -3, lang: 1.6, tief: 0.34, sitz: 0.48, gier: 0 };

// Becken: Mitte x, Beginn z (Einstieg von vorn), halbe Breite, Verlauf der Tiefe über die Strecke nach hinten
export const BECKEN = {
  x: 9, z: -5, halb: 4.5, pegel: -0.12, steil: 0.6,
  verlauf: [[0, 0], [1.6, 0.6], [5, 0.6], [8, 2.1], [15, 2.1]],   // Strecke ab dem Einstieg, Tiefe des Bodens
};

// Ansichten: Zielpunkt an der Figur, Abstand (m), Neigung (rad); Winkel gegen die Blickrichtung der Figur (0 = von vorn)
export const ANSICHTEN = {
  spiel: { name: 'Spiel' },
  ganz: { name: 'Ganzkörper', ziel: 'ganz', abstand: 3.6, neigung: 0.06, winkel: 0.45 },
  ober: { name: 'Oberkörper', ziel: 'ober', abstand: 1.75, neigung: 0.05, winkel: 0.35 },
  gesicht: { name: 'Gesicht', ziel: 'kopf', abstand: 0.62, neigung: 0.0, winkel: 0.25 },
  haende: { name: 'Hände', ziel: 'hand', abstand: 0.62, neigung: 0.1, winkel: 0.9 },
  fuesse: { name: 'Füße', ziel: 'fuss', abstand: 1.15, neigung: 0.22, winkel: 0.7 },
};
export const KAMERA = {
  abstandMin: 0.22, abstandMax: 14, neigungMin: -0.5, neigungMax: 1.45, rate: 9, folgeRate: 14, sichtfeld: 38, nah: 0.03,
  drehteller: 0.6,                // rad/s
};
export const TEMPI = [[1, '1'], [0.5, '½'], [0.25, '¼'], [0, 'Standbild']];
export const WINDE = [[0, 'aus'], [0.35, 'leicht'], [1, 'stark']];
export const WINDRICHTUNG = 0.9;  // rad, wohin der Wind weht (schräg von vorn auf die Figur in Grundstellung)

// Vergleichskopf (freierkopf.js): Maße als Anteil der Körpergröße, Winkel in rad
export const FREIER_KOPF = {
  mass: [1.05, 1, 1], lage: [0, 0, 0],
  pupille: 0.2, iris: 0.5, irisfarbe: 0x5a3a20, weiss: 0xe9e4da,
  lippe: 0x9c4a3c, lippeAnteil: 0.55,
  braue: { innen: 0.0075, lang: 0.022, hoehe: 0.0125, bogen: 0.0028, dick: 0.0032 },
  mund: 0.45, laecheln: 0.8, brauen: 0.8,
};
