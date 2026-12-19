// Rückwirkung von Wetter und Jahreszeit auf das Spiel: Bodenhaftung (Rutschen), Schnee und Matsch als
// schwieriger Untergrund, Durchnässen und Auskühlen der Figur (Kälte, Nässe, Wind; Kleidung und Feuer wärmen).
import { CONFIG } from '../config.js';
import { schmelzeBei } from './schmelze.js';
import { klemme } from '../kern/rauschen.js';
import { bodenBei, matschLokal } from './naesse.js';

export function erzeugeUmweltwirkung(wetter, tageslauf) {
  const U = CONFIG.umwelt, w = wetter.zustand;
  const z = {
    an: true,               // Wirkung eingeschaltet (für Tests der Grundbewegung abschaltbar)
    nass: 0,                // Figur: 0 trocken … 1 durchnässt
    kaelte: 0,              // Figur: 0 warm … 1 ausgekühlt
    gefuehlt: 12,           // °C, gefühlte Temperatur der Figur
    // Faktoren für die Bewegung der Figur (werden je Bild gesetzt)
    erholung: 1, tempo: 1,
  };

  // (Mega-Auftrag N2) Gelände für die örtliche Verteilung von Nässe, Matsch und Pfützen (src/umwelt/naesse.js)
  let gelaende = null;
  const FELD = { mulde: 0, feld: 0 }, LEER = { art: null, mulde: 0, feld: 0, nass: 0, film: 0, matsch: 0, pfuetze: 0, tiefe: 0 };
  // Zustand des Bodens an einer Stelle: { art, nass, matsch, pfuetze (Anteil), tiefe (m) }
  function boden(x, zz, aus = {}) {
    if (!z.an || !gelaende) return Object.assign(aus, LEER);
    return bodenBei(gelaende, w, x, zz, aus);
  }
  // Untergrund mit Wetter: Schnee deckt alles zu, weicher Boden wird matschig (seit N2 nach dem Matsch an dieser Stelle)
  function untergrund(basis, x, zz) {
    if (!z.an) return basis;
    if (basis === 'wasser' || basis === 'flachwasser' || basis === 'hindernis' || basis === 'eis') return basis;
    // (Etappe M5: Um ein Feuer ist der Schnee weggetaut; dort ist der Boden nass)
    if (w.schneedecke >= U.schneeAb && x !== undefined && schmelzeBei(x, zz) > 0.6) return U.matschBoden.includes(basis) ? 'matsch' : basis;
    if (w.schneedecke >= U.schneeAb) return 'schnee';
    if (U.matschBoden.includes(basis)) {
      const m = gelaende && x !== undefined ? matschLokal(w.matsch, basis, gelaende.nassFeld(x, zz, FELD).mulde) : w.matsch;
      if (m >= U.matschAb) return 'matsch';
    }
    return basis;
  }
  // Bodenhaftung 0 … 1 für eine Untergrundart; nass: Nässe an der Stelle (seit N2; ohne Angabe die des Wetters)
  function griff(art, nass = w.bodenNass) {
    if (!z.an) return 1;
    let g;
    if (art === 'eis') g = U.griffEis;
    else if (art === 'schnee') g = U.griffSchnee;
    else if (art === 'matsch') g = U.griffMatsch;
    else if (art === 'wasser' || art === 'flachwasser' || art === 'sand') g = 1;
    else if (art === 'fels' || art === 'hof' || art === 'hindernis') g = 1 - U.griffNassStein * nass;
    else g = 1 - U.griffNass * nass;
    return Math.max(U.griffMin, g);
  }

  // f: Zustand der Figur; o: { kleidungWaerme, regenschutz (0 … 1), fackel, reitet, rastet, innen (im Haus), feuer (Nähe 0 … 1) }
  function aktualisiere(dt, f, o) {
    if (!z.an) { z.erholung = 1; z.tempo = 1; z.kaelte = 0; z.nass = 0; return; }
    // Durchnässen: Regen, Schwimmen, tiefes Waten; Trocknen in Sonne und Wärme schneller
    const sonne = (1 - w.bewoelkung) * Math.max(0, tageslauf.sonne.y);
    if (f.schwimmt) z.nass = 1;
    else {
      if (!o.reitet && f.wattiefe > 0.5) z.nass = Math.max(z.nass, 0.5);
      if (o.rastet) z.nass = Math.max(0, z.nass - 0.5 * dt);
      else if (w.regenfall > 0.05 && !o.innen) z.nass = Math.min(1, z.nass + w.regenfall * U.nassProSekRegen * (1 - (o.regenschutz || 0)) * dt);
      else z.nass = Math.max(0, z.nass - U.trocknenProSek * (1 + (o.innen ? 0 : 2 * sonne) + klemme(w.temperatur / 20, 0, 1.5) + (o.fackel ? 0.5 : 0)) * dt - U.feuerTrocknen * (o.feuer || 0) * dt);
      if (w.schneefall > 0.05 && !o.rastet && !o.innen) z.nass = Math.min(0.6, z.nass + w.schneefall * U.nassProSekRegen * 0.3 * (1 - (o.regenschutz || 0)) * dt);
    }
    // Auskühlen: Kälte, Nässe und Wind kühlen aus; Kleidung, Bewegung und die Fackel wärmen
    const bewegung = o.reitet ? 0 : f.sprintet ? U.bewegungWaerme : f.tempo > 2 ? U.bewegungWaerme * 0.5 : 0;
    // (im Haus kein Wind; ein Feuer in der Nähe wärmt deutlich stärker als die Fackel)
    z.gefuehlt = w.temperatur - (o.innen ? 0 : U.windKaelte * w.windStaerke) - U.nassKaelte * z.nass + U.feuerWaerme * (o.feuer || 0) + (o.kleidungWaerme ?? U.kleidungWaerme) + bewegung + (o.fackel ? U.fackelWaerme : 0);
    if (o.rastet) z.kaelte = Math.max(0, z.kaelte - 0.5 * dt);
    else if (z.gefuehlt < U.kaelteAb) z.kaelte = Math.min(1, z.kaelte + U.kaelteProGradSek * (U.kaelteAb - z.gefuehlt) * dt);
    else z.kaelte = Math.max(0, z.kaelte - U.aufwaermenProSek * dt);
    if (o.feuer > 0) z.kaelte = Math.max(0, z.kaelte - U.feuerAufwaermen * o.feuer * dt);
    z.erholung = 1 - U.kaelteErholung * z.kaelte;
    z.tempo = 1 - U.kaelteTempo * z.kaelte;
  }

  function lies() { return { nass: z.nass, kaelte: z.kaelte }; }
  function wende(d = {}) {
    z.nass = klemme(Number(d.nass) || 0, 0, 1); z.kaelte = klemme(Number(d.kaelte) || 0, 0, 1);
    z.erholung = 1; z.tempo = 1;
  }
  return { zustand: z, untergrund, griff, boden, aktualisiere, lies, wende, setzeAn(an) { z.an = !!an; }, setzeGelaende(g) { gelaende = g; } };
}
