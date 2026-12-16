// Oberflächen des Dorfs (Etappe E5): Lagen der Feldtextur public/medien/texturen/dorf_flaechen.webp
// (Raster 4 × 3, erzeugt von werkzeuge/dorf/baue.py; Reihenfolge wie dort). meter: Kantenlänge einer Kachel in
// der Welt; farbe: mittlere Farbe der Lage (Ausgabe des Werkzeugs) – auf der Stufe „einfach“ die Farbe der Fläche,
// sonst teilt der Shader die Textur durch sie, sodass eine abweichende Flächenfarbe die Textur tönt.
export const FLAECHEN = {
  lehm:      { lage: 0,  meter: 2.2, farbe: '#c9b58f' },   // Lehmputz mit Strohhäcksel und Schwundrissen
  bohlen:    { lage: 1,  meter: 2.0, farbe: '#7d6952' },   // Bohlen, acht je Kachel
  balken:    { lage: 2,  meter: 1.4, farbe: '#6b543d' },   // behauenes Holz mit Rissen (Maserung entlang v)
  stein:     { lage: 3,  meter: 2.0, farbe: '#8f8879' },   // Bruchstein in unregelmäßigen Lagen
  stroh:     { lage: 4,  meter: 2.4, farbe: '#a38f5e' },   // Strohdeckung in Lagen
  schindel:  { lage: 5,  meter: 2.0, farbe: '#6b6153' },   // Holzschindeln, acht Reihen je Kachel
  tuer:      { lage: 6,  meter: 1.0, farbe: '#6c543d' },   // Bohlentür mit Eisenbändern (ein Feld = ein Blatt)
  flecht:    { lage: 7,  meter: 1.2, farbe: '#64543d' },   // Flechtwerk (Ruten um Staken)
  lehmboden: { lage: 8,  meter: 2.2, farbe: '#7b664c' },   // gestampfter Lehm mit Stroh
  heu:       { lage: 9,  meter: 1.6, farbe: '#837449' },   // loses Heu und Stroh
  acker:     { lage: 10, meter: 2.4, farbe: '#67513b' },   // gepflügte Erde, Furchen entlang v
  kalk:      { lage: 11, meter: 2.4, farbe: '#dbd3c1' },   // Kalkputz
};
export const FLAECHEN_RASTER = { spalten: 4, zeilen: 3, kante: 512 };
