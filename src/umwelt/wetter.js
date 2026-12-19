// Wetter: Wetterlagen mit weichen Übergängen (Sonne, Wolken, Regen, Gewitter, Nebel, Schnee), Wind,
// Temperatur sowie der Zustand des Bodens (Nässe, Matsch, Schneedecke, Eis auf den Gewässern).
// Das Wetter läuft in Spielzeit und damit auch im Zeitraffer weiter.
import { CONFIG } from '../config.js';
import { klemme, zufallsgenerator } from '../kern/rauschen.js';

const FELDER = ['bewoelkung', 'regen', 'nebel', 'wind', 'gewitter'];

// ereignis(name, daten): 'blitz', 'donner' ({ naehe: 0 … 1 }), 'wechsel' ({ art })
export function erzeugeWetter(tageslauf, jahr, ereignis = () => {}) {
  const W = CONFIG.wetter, J = CONFIG.jahr;
  let rnd = zufallsgenerator(20251);
  const zwischen = ([a, b]) => a + rnd() * (b - a);
  const z = {
    art: W.start, fest: null,       // fest: zum Testen festgehaltene Wetterlage (null = von selbst)
    rest: 2,                        // Spielstunden bis zum nächsten Wechsel
    bewoelkung: 0.12, regen: 0, nebel: 0, wind: 0.2, gewitter: 0,
    niederschlag: 0, schneefall: 0, regenfall: 0,   // regen als Regen bzw. Schnee nach der Temperatur
    windRichtung: 0.8, windStaerke: 0.2,            // Richtung (rad), Stärke mit Böen (0 … 1)
    temperatur: 12,
    bodenNass: 0, matsch: 0, schneedecke: 0, eis: 0,
    blitz: 0,                       // 0 … 1, Helligkeit des Blitzes
    name: W.lagen[W.start].name,
  };
  let zeit = 0, naechsterBlitz = 6, donner = [];

  function waehleNaechste() {
    const g = W.gewichte[jahr.werte.jahreszeit];
    const kalt = z.temperatur < W.schneeUnter + 1;
    let moeglich = W.folge[z.art].filter((a) => g[a] > 0 && (a !== 'schnee' || kalt) && !((a === 'regen' || a === 'gewitter') && z.temperatur < W.schneeUnter - 2));
    if (!moeglich.length) moeglich = ['wolken'];
    let summe = 0;
    for (const a of moeglich) summe += g[a] || 0.5;
    let r = rnd() * summe;
    for (const a of moeglich) { r -= g[a] || 0.5; if (r <= 0) return a; }
    return moeglich[0];
  }
  function setze(art, rest = null) {
    if (!W.lagen[art]) return;
    if (art !== z.art) ereignis('wechsel', { art });
    z.art = art; z.name = W.lagen[art].name;
    z.rest = rest === null ? zwischen(W.lagen[art].dauer) : rest;
  }
  // Wetterlage zum Testen festhalten (null: wieder von selbst)
  function halteFest(art) { z.fest = art && W.lagen[art] ? art : null; if (z.fest) setze(z.fest); }
  // Testhilfe (Etappe M1): Wetterlage sofort und ohne Übergang (Bewölkung, Regen, Nebel, Wind, Gewitter)
  function setzeSofort(art) {
    if (!W.lagen[art]) return;
    halteFest(art);
    for (const f of FELDER) z[f] = W.lagen[art][f];
    aktualisiere(0, 0);
  }

  function temperaturJetzt() {
    const j = jahr.werte, uhr = tageslauf.werte.uhr;
    const tagesgang = J.tempTagesgang * (0.5 + 0.5 * j.sommerlich) * Math.sin(((uhr - 9) / 24) * 2 * Math.PI);
    const tag = Math.max(0, Math.sin(((uhr - 6) / 12) * Math.PI));
    return j.tempBasis + tagesgang * (1 - 0.5 * z.bewoelkung) + W.tempSonne * (1 - z.bewoelkung) * tag * j.sommerlich
      + W.tempWolken * z.bewoelkung * tag + W.tempRegen * z.regen;
  }

  // dtStunden: vergangene Spielzeit; dtSek: vergangene Echtzeit (Böen, Blitze)
  function aktualisiere(dtStunden, dtSek) {
    zeit += dtSek;
    // Lange Zeitschritte (Zeitraffer) in Teilschritten rechnen
    const teile = Math.max(1, Math.ceil(dtStunden / 0.05));
    const dh = dtStunden / teile;
    for (let i = 0; i < teile; i++) {
      z.rest -= dh;
      if (z.rest <= 0) setze(z.fest || waehleNaechste());
      // Schnee statt Regen, wenn es kalt genug ist (und umgekehrt)
      if (!z.fest) {
        if (z.art === 'schnee' && z.temperatur > W.schneeUnter + 2.5) setze('regen', z.rest);
        else if ((z.art === 'regen' || z.art === 'gewitter') && z.temperatur < W.schneeUnter - 1) setze('schnee', z.rest);
      }
      const ziel = W.lagen[z.art], k = 1 - Math.exp(-dh / W.uebergangStunden);
      for (const f of FELDER) z[f] += (ziel[f] - z[f]) * k;
      z.temperatur = temperaturJetzt();
      const alsSchnee = klemme((W.schneeUnter + 0.6 - z.temperatur) / 1.2, 0, 1);
      z.niederschlag = z.regen; z.schneefall = z.regen * alsSchnee; z.regenfall = z.regen * (1 - alsSchnee);
      // Boden: Nässe, Matsch, Schnee, Eis
      const sonne = (1 - z.bewoelkung) * Math.max(0, tageslauf.sonne.y);
      z.bodenNass = klemme(z.bodenNass + (z.regenfall * W.nassProStunde - (z.regenfall > 0.05 ? 0 : W.trockenProStunde * (0.4 + sonne + 0.6 * z.wind) * (z.temperatur > 0 ? 1 : 0.2))) * dh, 0, 1);
      const tau = z.temperatur > 0.5 && z.schneedecke > 0 ? Math.min(z.schneedecke, W.tauProStundeGrad * (z.temperatur - 0.5) * (1 + 2 * z.regenfall) * dh) : 0;
      z.schneedecke = klemme(z.schneedecke - tau + z.schneefall * W.schneeProStunde * dh, 0, 1);
      if (tau > 0) z.bodenNass = klemme(z.bodenNass + tau * 1.5, 0, 1);
      const matschZu = Math.max(0, z.bodenNass - W.matschAbNass) / (1 - W.matschAbNass) * W.matschProStunde + (tau > 0 ? W.matschProStunde * 0.6 : 0);
      z.matsch = klemme(z.matsch + (matschZu - (z.bodenNass < W.matschAbNass ? W.matschTrockenProStunde * (0.5 + sonne) : 0)) * dh, 0, z.temperatur < -2 ? 0.2 : 1);
      z.tauwetter = tau > 0;
      z.eis = klemme(z.eis + (z.temperatur < W.eisAbGrad ? W.eisProStundeGrad * (W.eisAbGrad - z.temperatur) : -W.eisTauProStundeGrad * Math.max(0, z.temperatur)) * dh, 0, 1);
    }
    // Wind: Böen und langsames Drehen
    const boe = 1 + W.windBoeen * (0.6 * Math.sin(zeit * 0.7) + 0.4 * Math.sin(zeit * 1.9 + 1.3));
    z.windStaerke = klemme(z.wind * boe, 0, 1);
    z.windRichtung += Math.sin(zeit * 0.013) * W.windDrehProStunde * dtStunden;
    // Gewitter: Blitz und zeitversetzter Donner
    z.blitz = Math.max(0, z.blitz - dtSek / W.blitzDauerSek);
    if (z.gewitter > 0.5 && dtStunden < 0.02) {
      naechsterBlitz -= dtSek;
      if (naechsterBlitz <= 0) {
        naechsterBlitz = zwischen(W.blitzAlleSek) / z.gewitter;
        z.blitz = 1;
        const nach = zwischen(W.donnerNachSek);
        donner.push({ t: nach, naehe: 1 - (nach - W.donnerNachSek[0]) / (W.donnerNachSek[1] - W.donnerNachSek[0]) });
        ereignis('blitz', {});
      }
    }
    if (donner.length) {
      for (const d of donner) d.t -= dtSek;
      const faellig = donner.filter((d) => d.t <= 0);
      if (faellig.length) { donner = donner.filter((d) => d.t > 0); for (const d of faellig) ereignis('donner', { naehe: d.naehe }); }
    }
  }

  // Zustand für den Spielstand
  function lies() {
    return { art: z.art, rest: z.rest, bewoelkung: z.bewoelkung, regen: z.regen, nebel: z.nebel, wind: z.wind, gewitter: z.gewitter,
      bodenNass: z.bodenNass, matsch: z.matsch, schneedecke: z.schneedecke, eis: z.eis, windRichtung: z.windRichtung };
  }
  // (fehlende Angaben älterer Spielstände erhalten Standardwerte)
  function wende(d = {}) {
    const zahl = (v, ersatz, a = 0, b = 1) => (Number.isFinite(Number(v)) && v !== null && v !== undefined ? klemme(Number(v), a, b) : ersatz);
    const art = W.lagen[d.art] ? d.art : W.start, L = W.lagen[art];
    z.art = z.fest || art; z.name = W.lagen[z.art].name;      // (eine zum Testen festgehaltene Wetterlage bleibt)
    z.rest = zahl(d.rest, zwischen(L.dauer), 0, 24);
    for (const f of FELDER) z[f] = zahl(d[f], L[f]);
    z.bodenNass = zahl(d.bodenNass, 0); z.matsch = zahl(d.matsch, 0); z.schneedecke = zahl(d.schneedecke, 0); z.eis = zahl(d.eis, 0);
    z.windRichtung = zahl(d.windRichtung, 0.8, -1e6, 1e6);
    z.blitz = 0; donner = [];
    z.temperatur = temperaturJetzt();
    aktualisiere(0, 0);
  }
  function setzeSaat(s) { rnd = zufallsgenerator(s); }

  z.temperatur = temperaturJetzt();
  return { zustand: z, aktualisiere, setze, halteFest, setzeSofort, lies, wende, setzeSaat };
}
