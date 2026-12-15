// Rückwirkung von Wetter und Jahreszeit auf das Spiel: Bodenhaftung (Rutschen), Schnee und Matsch als
// schwieriger Untergrund, Hitze (Sprint teurer, Erholung langsamer), Durchnässen und Auskühlen der Figur.
import { CONFIG } from '../config.js';
import { klemme } from '../kern/rauschen.js';

export function erzeugeUmweltwirkung(wetter, tageslauf) {
  const U = CONFIG.umwelt, w = wetter.zustand;
  const z = {
    an: true,               // Wirkung eingeschaltet (für Tests der Grundbewegung abschaltbar)
    nass: 0,                // Figur: 0 trocken … 1 durchnässt
    kaelte: 0,              // Figur: 0 warm … 1 ausgekühlt
    hitze: 0,               // 0 … 1 (mit schwerer Ausrüstung darüber hinaus)
    gefuehlt: 12,           // °C, gefühlte Temperatur der Figur
    // Faktoren für die Bewegung der Figur (werden je Bild gesetzt)
    sprintKosten: 1, erholung: 1, tempo: 1,
    // Faktoren für das Pferd
    pferdGaloppKosten: 1, pferdErholung: 1,
  };

  // Untergrund mit Wetter: Schnee deckt alles zu, weicher Boden wird matschig
  function untergrund(basis) {
    if (!z.an) return basis;
    if (basis === 'wasser' || basis === 'flachwasser' || basis === 'hindernis' || basis === 'eis') return basis;
    if (w.schneedecke >= U.schneeAb) return 'schnee';
    if (w.matsch >= U.matschAb && U.matschBoden.includes(basis)) return 'matsch';
    return basis;
  }
  // Bodenhaftung 0 … 1 für eine Untergrundart
  function griff(art) {
    if (!z.an) return 1;
    let g;
    if (art === 'eis') g = U.griffEis;
    else if (art === 'schnee') g = U.griffSchnee;
    else if (art === 'matsch') g = U.griffMatsch;
    else if (art === 'wasser' || art === 'flachwasser' || art === 'sand') g = 1;
    else if (art === 'fels' || art === 'hof' || art === 'hindernis') g = 1 - U.griffNassStein * w.bodenNass;
    else g = 1 - U.griffNass * w.bodenNass;
    return Math.max(U.griffMin, g);
  }

  // f: Zustand der Figur; o: { lastKg, kleidungWaerme, regenschutz (0 … 1), fackel, reitet, rastet }
  function aktualisiere(dt, f, o) {
    if (!z.an) { z.sprintKosten = 1; z.erholung = 1; z.tempo = 1; z.pferdGaloppKosten = 1; z.pferdErholung = 1; z.kaelte = 0; z.nass = 0; z.hitze = 0; return; }
    // Hitze: verteuert den Sprint und verlangsamt die Erholung; schwere Ausrüstung verschärft das
    const hitze = klemme((w.temperatur - U.hitzeAb) / (U.hitzeVoll - U.hitzeAb), 0, 1) * (1 + (o.lastKg || 0) * U.hitzeLastProKg);
    z.hitze = hitze;
    // Durchnässen: Regen, Schwimmen, tiefes Waten; Trocknen in Sonne und Wärme schneller
    const sonne = (1 - w.bewoelkung) * Math.max(0, tageslauf.sonne.y);
    if (f.schwimmt) z.nass = 1;
    else {
      if (!o.reitet && f.wattiefe > 0.5) z.nass = Math.max(z.nass, 0.5);
      if (o.rastet) z.nass = Math.max(0, z.nass - 0.5 * dt);
      else if (w.regenfall > 0.05) z.nass = Math.min(1, z.nass + w.regenfall * U.nassProSekRegen * (1 - (o.regenschutz || 0)) * dt);
      else z.nass = Math.max(0, z.nass - U.trocknenProSek * (1 + 2 * sonne + klemme(w.temperatur / 20, 0, 1.5) + (o.fackel ? 0.5 : 0)) * dt);
      if (w.schneefall > 0.05 && !o.rastet) z.nass = Math.min(0.6, z.nass + w.schneefall * U.nassProSekRegen * 0.3 * (1 - (o.regenschutz || 0)) * dt);
    }
    // Auskühlen: Kälte, Nässe und Wind kühlen aus; Kleidung, Bewegung und die Fackel wärmen
    const bewegung = o.reitet ? 0 : f.sprintet ? U.bewegungWaerme : f.tempo > 2 ? U.bewegungWaerme * 0.5 : 0;
    z.gefuehlt = w.temperatur - U.windKaelte * w.windStaerke - U.nassKaelte * z.nass + (o.kleidungWaerme ?? U.kleidungWaerme) + bewegung + (o.fackel ? U.fackelWaerme : 0);
    if (o.rastet) z.kaelte = Math.max(0, z.kaelte - 0.5 * dt);
    else if (z.gefuehlt < U.kaelteAb) z.kaelte = Math.min(1, z.kaelte + U.kaelteProGradSek * (U.kaelteAb - z.gefuehlt) * dt);
    else z.kaelte = Math.max(0, z.kaelte - U.aufwaermenProSek * dt);
    z.sprintKosten = 1 + U.hitzeSprint * hitze;
    z.erholung = Math.max(0.15, (1 - U.hitzeErholung * Math.min(1.2, hitze)) * (1 - U.kaelteErholung * z.kaelte));
    z.tempo = 1 - U.kaelteTempo * z.kaelte;
    // Pferd: Hitze verteuert den Galopp (die Ausrüstung des Reiters zählt nicht)
    const hitzePferd = klemme((w.temperatur - U.hitzeAb) / (U.hitzeVoll - U.hitzeAb), 0, 1);
    z.pferdGaloppKosten = 1 + U.hitzeSprint * hitzePferd; z.pferdErholung = 1 - U.hitzeErholung * hitzePferd;
  }

  function lies() { return { nass: z.nass, kaelte: z.kaelte }; }
  function wende(d = {}) {
    z.nass = klemme(Number(d.nass) || 0, 0, 1); z.kaelte = klemme(Number(d.kaelte) || 0, 0, 1);
    z.sprintKosten = 1; z.erholung = 1; z.tempo = 1; z.hitze = 0;
  }
  return { zustand: z, untergrund, griff, aktualisiere, lies, wende, setzeAn(an) { z.an = !!an; } };
}
