// Prozedurale Geräusche der Umwelt: Schritte der Figur je Untergrund, Wind, Regen, Donner, das Rauschen
// von Bach und Teichufer sowie Vogelstimmen. Alles entsteht aus Rauschen und einfachen Tönen (Web-Audio)
// und läuft über die Gesamtlautstärke des Spiels.
// Experiment (Etappe E1): Über setzeAufnahme() hängen sich echte Aufnahmen ein (src/erweiterungen/klang.js). Die
// prozeduralen Klänge hier bleiben der Rückfall, solange eine Datei noch nicht geladen ist oder fehlt; die Zähler
// zählen in beiden Fällen dieselben Ereignisse.
import { CONFIG } from '../config.js';

// Klang der Schritte je Untergrundart
const KLANG = {
  gras: 'gras', waldboden: 'laub', weg: 'erde', hof: 'erde', ufer: 'erde', sand: 'sand', matsch: 'matsch',
  fels: 'stein', hindernis: 'holz', eis: 'stein', wasser: 'wasser', flachwasser: 'wasser', schnee: 'schnee',
};

export function erzeugeUmweltton(ton) {
  const T = CONFIG.umweltton;
  const zaehler = { schritt: 0, donner: 0, vogel: 0, letzterKlang: null, wind: 0, regen: 0, bach: 0 };
  let rauschen = null, dauer = null, vogelUhr = 4;
  // Aufnahmen: { schritt(klang, staerke, untergrund), donner(naehe), vogel() → true, wenn die Aufnahme gespielt hat;
  //   dauer() → { wind, regen, bach: Anteil 0 … 1, den die Aufnahmen übernehmen; anteil: Regler „Umgebung“ } }
  let aufnahme = null;

  function kontext() {
    const k = ton.kontext;
    if (!k || !ton.ausgang) return null;
    if (!rauschen || rauschen.sampleRate !== k.sampleRate) {
      rauschen = k.createBuffer(1, k.sampleRate * 2, k.sampleRate);
      const d = rauschen.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    }
    return k;
  }
  function rausch(k, t, { dauer: da, typ = 'lowpass', freq, freqEnde, q = 0.7, pegel, anstieg = 0.004 }) {
    const quelle = k.createBufferSource(); quelle.buffer = rauschen; quelle.loop = true;
    const filter = k.createBiquadFilter(); filter.type = typ; filter.Q.value = q;
    filter.frequency.setValueAtTime(freq, t);
    if (freqEnde) filter.frequency.exponentialRampToValueAtTime(freqEnde, t + da);
    const g = k.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(pegel, t + anstieg);
    g.gain.exponentialRampToValueAtTime(0.0001, t + da);
    quelle.connect(filter).connect(g).connect(ton.ausgang);
    quelle.start(t, Math.random() * 1.5); quelle.stop(t + da + 0.03);
  }
  function tonhoehe(k, t, { von, bis, dauer: da, pegel, form = 'sine' }) {
    const o = k.createOscillator(), g = k.createGain();
    o.type = form; o.frequency.setValueAtTime(von, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, bis), t + da);
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(pegel, t + 0.006); g.gain.exponentialRampToValueAtTime(0.0001, t + da);
    o.connect(g).connect(ton.ausgang); o.start(t); o.stop(t + da + 0.02);
  }

  // Schritt der Figur; staerke 0 … 1 (Schleichen leise, Sprint kräftig)
  function schritt(untergrund, staerke = 0.5) {
    zaehler.schritt++; zaehler.letzterKlang = KLANG[untergrund] || 'erde';
    if (aufnahme && aufnahme.schritt && aufnahme.schritt(zaehler.letzterKlang, staerke, untergrund)) return;
    const k = kontext();
    if (!k || ton.zustand.stumm) return;
    const t = k.currentTime, p = T.schritt * (0.35 + 0.65 * staerke), art = zaehler.letzterKlang;
    if (art === 'gras') rausch(k, t, { dauer: 0.11, freq: 900, freqEnde: 400, pegel: p * 0.5 });
    else if (art === 'laub') { rausch(k, t, { dauer: 0.1, freq: 700, freqEnde: 300, pegel: p * 0.45 }); rausch(k, t + 0.01, { dauer: 0.07, typ: 'highpass', freq: 3200, pegel: p * 0.22 }); }
    else if (art === 'erde') { tonhoehe(k, t, { von: 140, bis: 60, dauer: 0.07, pegel: p * 0.45 }); rausch(k, t, { dauer: 0.06, freq: 1400, pegel: p * 0.3 }); }
    else if (art === 'stein') { tonhoehe(k, t, { von: 320, bis: 150, dauer: 0.04, pegel: p * 0.35, form: 'triangle' }); rausch(k, t, { dauer: 0.035, typ: 'bandpass', freq: 2600, q: 1.5, pegel: p * 0.55 }); }
    else if (art === 'holz') { tonhoehe(k, t, { von: 240, bis: 110, dauer: 0.08, pegel: p * 0.6, form: 'triangle' }); rausch(k, t, { dauer: 0.03, freq: 1800, pegel: p * 0.25 }); }
    else if (art === 'sand') rausch(k, t, { dauer: 0.14, typ: 'bandpass', freq: 1700, q: 0.6, pegel: p * 0.4, anstieg: 0.02 });
    else if (art === 'matsch') { rausch(k, t, { dauer: 0.16, freq: 500, freqEnde: 180, pegel: p * 0.7, anstieg: 0.015 }); tonhoehe(k, t + 0.05, { von: 180, bis: 320, dauer: 0.06, pegel: p * 0.18 }); }
    else if (art === 'schnee') { rausch(k, t, { dauer: 0.15, typ: 'bandpass', freq: 2300, freqEnde: 1300, q: 1.1, pegel: p * 0.55, anstieg: 0.02 }); }
    else if (art === 'wasser') { rausch(k, t, { dauer: 0.22, typ: 'bandpass', freq: 1300, freqEnde: 600, q: 0.8, pegel: p * 0.6, anstieg: 0.01 }); }
  }

  function donner(naehe = 0.5) {
    zaehler.donner++;
    if (aufnahme && aufnahme.donner && aufnahme.donner(naehe)) return;
    const k = kontext();
    if (!k || ton.zustand.stumm) return;
    const t = k.currentTime, p = T.donner * (0.35 + 0.65 * naehe);
    if (naehe > 0.6) rausch(k, t, { dauer: 0.25, typ: 'highpass', freq: 900, pegel: p * 0.7 });      // naher Schlag
    rausch(k, t, { dauer: 2.6 + 2 * (1 - naehe), freq: 240, freqEnde: 50, pegel: p, anstieg: 0.05 });
    rausch(k, t + 0.5, { dauer: 2.2, freq: 120, freqEnde: 40, pegel: p * 0.7, anstieg: 0.3 });
  }

  function vogel() {
    zaehler.vogel++;
    if (aufnahme && aufnahme.vogel && aufnahme.vogel()) return;
    const k = kontext();
    if (!k || ton.zustand.stumm) return;
    const t = k.currentTime, grund = 2200 + Math.random() * 1800, zahl = 2 + Math.floor(Math.random() * 4);
    for (let i = 0; i < zahl; i++) tonhoehe(k, t + i * (0.09 + Math.random() * 0.05), { von: grund * (0.9 + Math.random() * 0.3), bis: grund * (1.1 + Math.random() * 0.5), dauer: 0.07, pegel: T.vogel * (0.5 + Math.random() * 0.5) });
  }

  // Dauergeräusche (Wind, Regen, Wasser): je eine Rauschquelle mit Filter, die Lautstärke folgt der Umwelt
  function starteDauer(k) {
    const mache = (typ, freq, q) => {
      const quelle = k.createBufferSource(); quelle.buffer = rauschen; quelle.loop = true;
      const filter = k.createBiquadFilter(); filter.type = typ; filter.frequency.value = freq; filter.Q.value = q;
      const g = k.createGain(); g.gain.value = 0;
      quelle.connect(filter).connect(g).connect(ton.ausgang); quelle.start(k.currentTime, Math.random());
      return { filter, g };
    };
    dauer = { kontext: k, wind: mache('bandpass', 420, 0.6), regen: mache('highpass', 2400, 0.4), bach: mache('bandpass', 950, 0.5) };
  }

  // wind, regen: 0 … 1; wasserNaehe: 0 … 1 (Bach oder Teichufer in der Nähe); voegel: 0 … 1 (Tag, Frühling und Sommer, kein Regen)
  function aktualisiere(dt, { wind, regen, wasserNaehe, voegel }) {
    zaehler.wind = wind; zaehler.regen = regen; zaehler.bach = wasserNaehe;
    const k = kontext();
    if (k && (!dauer || dauer.kontext !== k)) starteDauer(k);
    if (k && dauer) {
      // (was die Aufnahmen übernehmen, entfällt hier; der Regler „Umgebung“ gilt auch für den Rückfall)
      const d = aufnahme && aufnahme.dauer ? aufnahme.dauer() : null;
      const t = k.currentTime, an = (ton.zustand.stumm ? 0 : 1) * (d ? d.anteil : 1), rest = (v) => Math.max(0, 1 - (v || 0));
      dauer.wind.soll = an * T.wind * wind * wind * rest(d && d.wind); dauer.regen.soll = an * T.regen * regen * rest(d && d.regen); dauer.bach.soll = an * T.bach * wasserNaehe * rest(d && d.bach);
      dauer.wind.g.gain.setTargetAtTime(dauer.wind.soll, t, 0.4);
      dauer.wind.filter.frequency.setTargetAtTime(300 + 500 * wind, t, 0.6);
      dauer.regen.g.gain.setTargetAtTime(dauer.regen.soll, t, 0.5);
      dauer.bach.g.gain.setTargetAtTime(dauer.bach.soll, t, 0.5);
    }
    if (voegel > 0.05) {
      vogelUhr -= dt * voegel;
      if (vogelUhr <= 0) { vogelUhr = T.vogelAlleSek[0] + Math.random() * (T.vogelAlleSek[1] - T.vogelAlleSek[0]); vogel(); }
    }
  }

  return {
    schritt, donner, vogel, aktualisiere, zaehler, klang: (u) => KLANG[u] || 'erde', setzeAufnahme(a) { aufnahme = a || null; },
    // Sollpegel der prozeduralen Dauergeräusche (für Tests: zeigt, ob der Rückfall klingt)
    dauerPegel: () => (dauer ? { wind: dauer.wind.soll || 0, regen: dauer.regen.soll || 0, bach: dauer.bach.soll || 0 } : null),
  };
}
