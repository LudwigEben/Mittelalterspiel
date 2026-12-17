// Himmel und Wetter: Feinheiten (Etappe E12). Bedingungen und Zustand der kleinen Einzelheiten: Talnebel am Morgen,
// Überstrahlen der Sonne, Abendrot auf den Wolken, Mondhof, Regenbogen nach dem Schauer, Blitzlicht im Dunst.
// Gezeichnet werden sie im Himmel (umwelt/himmel.js) und über die gemeinsame Nebel-Einhängung aller Materialien;
// hier steht, wann sie auftreten. Jede Einzelheit ist je Grafikstufe an oder aus (CONFIG.feinheiten.an).
export default {
  id: 'feinheiten',
  reihenfolge: 60,
  erzeuge(K) {
    const C = K.CONFIG.feinheiten, H = K.himmel.fein;
    const an = {};
    for (const k of Object.keys(C.an)) an[k] = false;
    const z = { talnebel: 0, regenbogen: 0, schauer: 0 };
    const fest = {};          // zum Testen und für Aufnahmen festgehaltene Werte (setze)
    const klemme = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
    const glatt = (a, b, x) => { const t = klemme((x - a) / (b - a)); return t * t * (3 - 2 * t); };
    // Grundhöhe des Talnebels: knapp über dem tiefsten Wasserspiegel der Welt
    let talHoehe = Infinity;
    for (const t of K.gelaende.teiche) talHoehe = Math.min(talHoehe, t.pegel);
    if (!Number.isFinite(talHoehe)) talHoehe = K.gelaende.hoehe(0, 0);
    talHoehe += C.talnebel.ueberWasser;

    // Talnebel: kühler, feuchter, windstiller Morgen; mit steigender Sonne löst er sich auf (0 … 1)
    function talnebelSoll() {
      const T = C.talnebel, s = K.tageslauf.sonne.y, w = K.wetter.zustand, j = K.jahr.werte;
      if (K.tageslauf.werte.uhr > 12) return 0;
      const zeit = glatt(T.sonneVon, T.sonneVoll, s) * (1 - glatt(T.sonneLoestAb, T.sonneWeg, s));
      const feucht = klemme(T.feuchte[j.jahreszeit] + T.feuchteNass * w.bodenNass);
      const kuehl = 1 - glatt(T.kuehlBis, T.warmAb, w.temperatur);
      const still = 1 - glatt(T.windBis, T.windWeg, w.wind);
      return zeit * feucht * kuehl * still * (1 - glatt(0.2, 0.6, w.regen));
    }
    // Regenbogen: Es hat eben geregnet (schauer), die Sonne steht tief und scheint wieder
    function regenbogenSoll() {
      const R = C.regenbogen, s = K.tageslauf.sonne.y, w = K.wetter.zustand;
      const sonne = glatt(R.sonneAb, R.sonneAb + 0.25, K.himmel.werte.sonne) * glatt(0.02, 0.1, s) * (1 - glatt(R.sonneBis, R.sonneWeg, s));
      return klemme(z.schauer * sonne * (1 - glatt(R.regenBis, R.regenBis + 0.3, w.regenfall)) * R.staerke);
    }

    let stundenAlt = K.tageslauf.zustand.stunden;
    function schritt() {
      // Schauer: füllt sich im Regen und klingt danach ab (in Spielzeit, also auch im Zeitraffer)
      const R = C.regenbogen, st = K.tageslauf.zustand.stunden, dh = klemme(st - stundenAlt, 0, 2); stundenAlt = st;
      if (fest.schauer === undefined) z.schauer = klemme(z.schauer + (K.wetter.zustand.regenfall > R.schauerAbRegen ? dh / R.aufbauStunden : -dh / R.abklingStunden));
      else z.schauer = fest.schauer;
    }
    function bild() {
      z.talnebel = an.talnebel ? (fest.talnebel ?? talnebelSoll()) : 0;
      z.regenbogen = an.regenbogen ? (fest.regenbogen ?? regenbogenSoll()) : 0;
      H.talnebel = z.talnebel * C.talnebel.dichte; H.talHoehe = talHoehe; H.talAbfall = C.talnebel.abfall;
      H.regenbogen = z.regenbogen;
    }
    return {
      schritt, bild, an, zustand: z, talnebelSoll, regenbogenSoll,
      get talHoehe() { return talHoehe; },
      qualitaet(q, name) {
        for (const k of Object.keys(C.an)) an[k] = !!C.an[k][name];
        H.sonnenschein = an.sonnenschein ? 1 : 0; H.wolkenrot = an.wolkenrot ? C.wolkenrot : 0;
        H.mondhof = an.mondhof ? 1 : 0; H.blitzNebel = an.blitzlicht ? C.blitzNebel : 0;
      },
      neu() { z.schauer = 0; stundenAlt = K.tageslauf.zustand.stunden; },
      // Werte festhalten (Tests, Aufnahmen): { talnebel, regenbogen, schauer }; null gibt alles wieder frei
      setze(werte) { if (!werte) { for (const k of Object.keys(fest)) delete fest[k]; } else Object.assign(fest, werte); },
    };
  },
};
