// Texturen der Etappe E5 (Dorf-Optik), erzeugt von werkzeuge/dorf/baue.py (siehe quellen/nachweise/dorf.json).
// dorf_flaechen wird nicht als gewöhnliche Textur geladen: src/dorf/flaechen.js zerlegt das Bild in die Lagen
// einer Feldtextur.
export default {
  dorf_flaechen: { art: 'bild', datei: 'texturen/dorf_flaechen.webp', gruppe: 'dorf' },
  dorf_getreide: { art: 'textur', datei: 'texturen/dorf_getreide.webp', farbraum: 'srgb', ersatz: '#c8b060', gruppe: 'dorf' },
};
