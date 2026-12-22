// Geräusche des Dorfs (Stufe 4a), prozedural über Web-Audio: Tür, Truhe, Fensterladen, Knistern der Feuer,
// Hammer des Schmieds, Brunnen. Die Lautstärke richtet sich nach der Nähe (0 … 1).
// Experiment (Etappe E1): Mit setzeAufnahme() übernehmen echte Aufnahmen (räumlich, am Ort des Geschehens); die
// prozeduralen Klänge hier bleiben der Rückfall. Die Zähler zählen in beiden Fällen.
import { CONFIG } from '../config.js';

export function erzeugeDorfton(ton) {
  const C = CONFIG.dorfton;
  const zaehler = { tuer: 0, truhe: 0, laden: 0, hammer: 0, brunnen: 0, platsch: 0, knistern: 0 };
  let puffer = null, knisterUhr = 0;
  // Aufnahmen: { spiele(art, naehe, auf, ort) → true, wenn gespielt; feuer() → Anteil 0 … 1 der Feuerschleife }
  let aufnahme = null;
  function kontext() {
    const k = ton.kontext;
    return !k || ton.zustand.stumm || k.state !== 'running' ? null : k;
  }
  function rausch(k, t, { dauer, typ = 'bandpass', freq, freqEnde, q = 0.8, pegel }) {
    if (!puffer) { puffer = k.createBuffer(1, k.sampleRate, k.sampleRate); const d = puffer.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
    const q0 = k.createBufferSource(), f = k.createBiquadFilter(), g = k.createGain();
    q0.buffer = puffer; q0.loop = true;
    f.type = typ; f.Q.value = q; f.frequency.setValueAtTime(freq, t);
    if (freqEnde) f.frequency.exponentialRampToValueAtTime(freqEnde, t + dauer);
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(pegel, t + 0.005); g.gain.exponentialRampToValueAtTime(0.0001, t + dauer);
    q0.connect(f).connect(g).connect(ton.ausgang);
    q0.start(t, Math.random() * 0.5); q0.stop(t + dauer + 0.02);
  }
  function klang(k, t, { von, bis, dauer, pegel, form = 'sine' }) {
    const o = k.createOscillator(), g = k.createGain();
    o.type = form; o.frequency.setValueAtTime(von, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, bis), t + dauer);
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(pegel, t + 0.008); g.gain.exponentialRampToValueAtTime(0.0001, t + dauer);
    o.connect(g).connect(ton.ausgang);
    o.start(t); o.stop(t + dauer + 0.02);
  }
  // art: 'tuer' | 'truhe' | 'laden' | 'hammer' | 'brunnen' | 'platsch'; naehe 0 … 1; auf: öffnen (sonst schließen);
  // ort: { x, y, z } des Geschehens (für die räumliche Wiedergabe der Aufnahmen)
  function spiele(art, naehe = 1, auf = true, ort = null) {
    if (zaehler[art] !== undefined) zaehler[art]++;
    if (aufnahme && aufnahme.spiele && aufnahme.spiele(art, naehe, auf, ort)) return;
    const k = kontext();
    if (!k || naehe <= 0.01) return;
    const t = k.currentTime, n = naehe * naehe;
    if (art === 'tuer' || art === 'truhe' || art === 'laden') {
      const p = C[art] * n;
      // Knarren beim Bewegen, dumpfer Schlag beim Schließen
      klang(k, t, { von: auf ? 95 : 150, bis: auf ? 150 : 90, dauer: 0.42, pegel: p * 0.12, form: 'sawtooth' });
      rausch(k, t, { dauer: 0.4, freq: 700, freqEnde: 1300, q: 3, pegel: p * 0.12 });
      if (!auf) { klang(k, t + 0.42, { von: 130, bis: 55, dauer: 0.14, pegel: p * 0.8 }); rausch(k, t + 0.42, { dauer: 0.06, freq: 1500, pegel: p * 0.3 }); }
    } else if (art === 'hammer') {
      const p = C.hammer * n;
      klang(k, t, { von: 2050, bis: 1980, dauer: 0.22, pegel: p * 0.35, form: 'triangle' });
      klang(k, t, { von: 3370, bis: 3300, dauer: 0.12, pegel: p * 0.14 });
      rausch(k, t, { dauer: 0.03, freq: 2600, pegel: p * 0.5 });
    } else if (art === 'brunnen') {
      for (let i = 0; i < 3; i++) klang(k, t + i * 0.55, { von: 210 + i * 14, bis: 260, dauer: 0.3, pegel: C.brunnen * n * 0.1, form: 'sawtooth' });
    } else if (art === 'platsch') rausch(k, t, { dauer: 0.45, typ: 'lowpass', freq: 1400, freqEnde: 350, pegel: C.brunnen * n * 0.7 });
  }
  // Knistern eines Feuers in der Nähe (je Bild aufrufen)
  function knistern(dt, naehe) {
    if (naehe <= 0.02) return;
    knisterUhr -= dt;
    if (knisterUhr > 0) return;
    knisterUhr = 0.04 + Math.random() * 0.3;
    zaehler.knistern++;
    // (knistert schon die Aufnahme, entfällt der prozedurale Knackser)
    const rest = 1 - (aufnahme && aufnahme.feuer ? aufnahme.feuer() : 0);
    const k = kontext();
    if (!k || rest < 0.05) return;
    rausch(k, k.currentTime, { dauer: 0.015 + Math.random() * 0.04, typ: 'highpass', freq: 1800 + Math.random() * 3000, pegel: C.feuer * rest * naehe * naehe * (0.3 + Math.random() * 0.7) });
  }
  return { spiele, knistern, zaehler, setzeAufnahme(a) { aufnahme = a || null; } };
}
