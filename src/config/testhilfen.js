// Testhilfe „Zeit, Wetter und Ruf“ (Etappe M1)
export default {
  testhilfen: {
    jahreszeitMitte: 0.125,     // Jahresanteil nach Beginn der Jahreszeit, auf den „Jahreszeit wählen“ springt (Mitte)
    winterSchnee: 0.85,         // Schneedecke beim Sprung in den Winter
    winterEis: 0.85,            // Eis auf den Gewässern (trägt ab CONFIG.wetter.eisTraegtAb)
    tageszeiten: [[7, 'Morgen'], [12, 'Mittag'], [19, 'Abend'], [23, 'Nacht']],
    // wählbare Wetterlagen je Jahreszeit (Schnee nur im Winter, kein Regen und kein Gewitter im Winter)
    wetter: {
      fruehling: ['sonne', 'wolken', 'regen', 'gewitter', 'nebel'],
      sommer: ['sonne', 'wolken', 'regen', 'gewitter', 'nebel'],
      herbst: ['sonne', 'wolken', 'regen', 'nebel'],
      winter: ['sonne', 'wolken', 'nebel', 'schnee'],
    },
  },
};
