// Bodentexturen der Etappe E2 (CC0, siehe quellen/nachweise/boden.json). Erzeugt von werkzeuge/boden/baue.py
// aus werkzeuge/boden/rezept.json: nicht von Hand ändern. mittel: mittlere Farbe (sRGB, 0 … 1);
// meter: Kantenlänge einer Kachel im Gelände; ersatz: Farbe, bis das Bild geladen ist.
export default {
  boden_wiese: { art: 'textur', datei: 'texturen/boden_wiese.jpg', klein: 'texturen/boden_wiese_512.jpg', farbraum: 'srgb', ersatz: '#5a7638', gruppe: 'boden', mittel: [0.352, 0.462, 0.219], meter: 4.5 },
  boden_kraut: { art: 'textur', datei: 'texturen/boden_kraut.jpg', klein: 'texturen/boden_kraut_512.jpg', farbraum: 'srgb', ersatz: '#556932', gruppe: 'boden', mittel: [0.332, 0.412, 0.197], meter: 5 },
  boden_wald: { art: 'textur', datei: 'texturen/boden_wald.jpg', klein: 'texturen/boden_wald_512.jpg', farbraum: 'srgb', ersatz: '#535531', gruppe: 'boden', mittel: [0.325, 0.332, 0.191], meter: 5 },
  boden_laub: { art: 'textur', datei: 'texturen/boden_laub.jpg', klein: 'texturen/boden_laub_512.jpg', farbraum: 'srgb', ersatz: '#6c5527', gruppe: 'boden-herbst', mittel: [0.425, 0.332, 0.154], meter: 3.5 },
  boden_weg: { art: 'textur', datei: 'texturen/boden_weg.jpg', klein: 'texturen/boden_weg_512.jpg', farbraum: 'srgb', ersatz: '#75623f', gruppe: 'boden', mittel: [0.459, 0.386, 0.246], meter: 5 },
  boden_matsch: { art: 'textur', datei: 'texturen/boden_matsch.jpg', klein: 'texturen/boden_matsch_512.jpg', farbraum: 'srgb', ersatz: '#574533', gruppe: 'boden', mittel: [0.342, 0.271, 0.199], meter: 4 },
  boden_fels: { art: 'textur', datei: 'texturen/boden_fels.jpg', klein: 'texturen/boden_fels_512.jpg', farbraum: 'srgb', ersatz: '#797868', gruppe: 'boden', mittel: [0.473, 0.472, 0.408], meter: 7 },
  boden_sand: { art: 'textur', datei: 'texturen/boden_sand.jpg', klein: 'texturen/boden_sand_512.jpg', farbraum: 'srgb', ersatz: '#bba576', gruppe: 'boden', mittel: [0.735, 0.648, 0.461], meter: 4 },
  boden_schnee: { art: 'textur', datei: 'texturen/boden_schnee.jpg', klein: 'texturen/boden_schnee_512.jpg', farbraum: 'srgb', ersatz: '#e7eff2', gruppe: 'boden', mittel: [0.907, 0.938, 0.949], meter: 6 },
  boden_hof: { art: 'textur', datei: 'texturen/boden_hof.jpg', klein: 'texturen/boden_hof_512.jpg', farbraum: 'srgb', ersatz: '#847757', gruppe: 'boden', mittel: [0.518, 0.465, 0.34], meter: 3.4 },
  boden_fels_n: { art: 'textur', datei: 'texturen/boden_fels_n.jpg', farbraum: 'linear', gruppe: 'boden-fein', mittel: [0.476, 0.478, 0.931], meter: 7 },
  boden_erde_n: { art: 'textur', datei: 'texturen/boden_erde_n.jpg', farbraum: 'linear', gruppe: 'boden-fein', mittel: [0.436, 0.435, 0.925], meter: 3.4 },
};
