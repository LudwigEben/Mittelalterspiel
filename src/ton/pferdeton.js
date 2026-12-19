// Prozedurale Geräusche des Pferdes: Hufschlag je Untergrund, Schnauben, Wiehern, Atmen,
// Zaumzeug und Sattel. Alles läuft über die Gesamtlautstärke des Spiels (ton.ausgang).
// Experiment (Etappe E1): Hufschlag, Schnauben und Wiehern kommen als echte Aufnahmen, sobald sie geladen sind
// (setzeAufnahme, siehe src/erweiterungen/klang.js); sonst gilt der prozedurale Klang hier. Die Zähler bleiben.
import { CONFIG } from '../config.js';

// Klang je Untergrundart
const KLANG = {
  gras: 'gras', waldboden: 'gras', weg: 'erde', hof: 'erde', ufer: 'erde', sand: 'erde', matsch: 'erde',
  fels: 'stein', hindernis: 'stein', wasser: 'wasser', flachwasser: 'wasser', schnee: 'schnee',
};

export function erzeugePferdeton(ton) {
  const T = CONFIG.pferd.ton;
  const zaehler = { huf: 0, schnauben: 0, wiehern: 0, atem: 0, zaumzeug: 0, sattel: 0, letzterKlang: null };
  let rauschen = null;
  // Aufnahmen: { huf(untergrund, staerke, naehe), schnauben(naehe), wiehern(naehe) → true, wenn gespielt }
  let aufnahme = null;

  function kontext() {
    const k = ton.kontext;
    if (!k || !ton.ausgang || ton.zustand.stumm) return null;
    if (!rauschen || rauschen.sampleRate !== k.sampleRate) {
      rauschen = k.createBuffer(1, k.sampleRate, k.sampleRate);
      const d = rauschen.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    }
    return k;
  }
  // Gefiltertes Rauschen mit Hüllkurve
  function rausch(k, t, { dauer, typ = 'lowpass', freq, freqEnde, q = 0.7, pegel, anstieg = 0.004 }) {
    const q1 = k.createBufferSource(); q1.buffer = rauschen; q1.loop = true;
    const filter = k.createBiquadFilter(); filter.type = typ; filter.Q.value = q;
    filter.frequency.setValueAtTime(freq, t);
    if (freqEnde) filter.frequency.exponentialRampToValueAtTime(freqEnde, t + dauer);
    const g = k.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(pegel, t + anstieg);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dauer);
    q1.connect(filter).connect(g).connect(ton.ausgang);
    q1.start(t, Math.random() * 0.8); q1.stop(t + dauer + 0.02);
    return g;
  }
  // Ton mit fallender Tonhöhe (dumpfer Schlag) oder Klingen
  function tonhoehe(k, t, { von, bis, dauer, pegel, form = 'sine' }) {
    const o = k.createOscillator(); o.type = form;
    o.frequency.setValueAtTime(von, t);
    o.frequency.exponentialRampToValueAtTime(Math.max(20, bis), t + dauer);
    const g = k.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(pegel, t + 0.003);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dauer);
    o.connect(g).connect(ton.ausgang);
    o.start(t); o.stop(t + dauer + 0.02);
  }

  // Hufschlag: staerke 0 … 1 (Galopp lauter), naehe 0 … 1 (Abstand zur Kamera)
  function huf(untergrund, staerke = 0.5, naehe = 1) {
    const klang = KLANG[untergrund] || 'erde';
    zaehler.huf++; zaehler.letzterKlang = klang;
    if (aufnahme && aufnahme.huf && aufnahme.huf(untergrund, staerke, naehe)) return klang;
    const k = kontext();
    if (!k) return klang;
    const t = k.currentTime, p = T.lautstaerke * naehe * (0.35 + 0.65 * staerke);
    if (klang === 'stein') {
      rausch(k, t, { dauer: 0.045, typ: 'bandpass', freq: 2100, q: 2.5, pegel: 0.5 * p });
      tonhoehe(k, t, { von: 190, bis: 110, dauer: 0.05, pegel: 0.25 * p });
    } else if (klang === 'wasser') {
      rausch(k, t, { dauer: 0.26, typ: 'bandpass', freq: 1300, freqEnde: 380, q: 0.9, pegel: 0.45 * p, anstieg: 0.012 });
      rausch(k, t + 0.03, { dauer: 0.32, typ: 'highpass', freq: 3200, q: 0.5, pegel: 0.12 * p, anstieg: 0.03 });
    } else if (klang === 'schnee') {
      rausch(k, t, { dauer: 0.14, typ: 'bandpass', freq: 700, q: 0.8, pegel: 0.3 * p, anstieg: 0.02 });
    } else if (klang === 'gras') {
      rausch(k, t, { dauer: 0.07, freq: 330, pegel: 0.4 * p });
      tonhoehe(k, t, { von: 85, bis: 48, dauer: 0.1, pegel: 0.5 * p });
    } else {
      rausch(k, t, { dauer: 0.075, freq: 520, pegel: 0.5 * p });
      tonhoehe(k, t, { von: 105, bis: 55, dauer: 0.095, pegel: 0.6 * p });
    }
    return klang;
  }

  // Schnauben: Luftstoß mit Flattern der Nüstern
  function schnauben(naehe = 1) {
    zaehler.schnauben++;
    if (aufnahme && aufnahme.schnauben && aufnahme.schnauben(naehe)) return;
    const k = kontext();
    if (!k) return;
    const t = k.currentTime;
    const g = rausch(k, t, { dauer: 0.6, typ: 'bandpass', freq: 780, freqEnde: 520, q: 1.1, pegel: 0.4 * T.lautstaerke * naehe, anstieg: 0.03 });
    const lfo = k.createOscillator(), tiefe = k.createGain();
    lfo.frequency.value = 27; tiefe.gain.value = 0.22 * T.lautstaerke * naehe;
    lfo.connect(tiefe).connect(g.gain);
    lfo.start(t); lfo.stop(t + 0.65);
  }

  // Wiehern: erst hoch, dann abfallend, mit Tremolo
  function wiehern(naehe = 1) {
    zaehler.wiehern++;
    if (aufnahme && aufnahme.wiehern && aufnahme.wiehern(naehe)) return;
    const k = kontext();
    if (!k) return;
    const t = k.currentTime, dauer = 1.35, p = 0.2 * T.lautstaerke * naehe;
    const filter = k.createBiquadFilter(); filter.type = 'bandpass'; filter.frequency.value = 1500; filter.Q.value = 1.4;
    const g = k.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(p, t + 0.08);
    g.gain.setValueAtTime(p, t + 0.7);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dauer);
    const vib = k.createOscillator(), vt = k.createGain();
    vib.frequency.setValueAtTime(8, t); vib.frequency.linearRampToValueAtTime(14, t + dauer); vt.gain.value = 70;
    vib.connect(vt);
    for (const verstimmt of [1, 1.012, 2.02]) {
      const o = k.createOscillator(); o.type = 'sawtooth';
      o.frequency.setValueAtTime(760 * verstimmt, t);
      o.frequency.linearRampToValueAtTime(1500 * verstimmt, t + 0.16);
      o.frequency.exponentialRampToValueAtTime(520 * verstimmt, t + dauer);
      vt.connect(o.frequency);
      const og = k.createGain(); og.gain.value = verstimmt > 2 ? 0.25 : 0.5;
      o.connect(og).connect(filter);
      o.start(t); o.stop(t + dauer + 0.05);
    }
    filter.connect(g).connect(ton.ausgang);
    vib.start(t); vib.stop(t + dauer + 0.05);
    rausch(k, t, { dauer: dauer * 0.8, typ: 'bandpass', freq: 1800, q: 0.8, pegel: p * 0.35, anstieg: 0.05 });
  }

  // Atemstoß (im Galopp im Takt der Sprünge)
  function atem(staerke = 0.5, naehe = 1) {
    zaehler.atem++;
    const k = kontext();
    if (!k) return;
    rausch(k, k.currentTime, { dauer: 0.2, typ: 'bandpass', freq: 520, q: 0.7, pegel: T.atem * T.lautstaerke * naehe * staerke, anstieg: 0.05 });
  }
  // Zaumzeug: leises Klirren
  function zaumzeug(staerke = 0.5, naehe = 1) {
    zaehler.zaumzeug++;
    const k = kontext();
    if (!k) return;
    const t = k.currentTime;
    for (let i = 0; i < 2; i++) tonhoehe(k, t + i * 0.035, { von: 2600 + Math.random() * 1700, bis: 2400, dauer: 0.07, pegel: T.zaumzeug * T.lautstaerke * naehe * staerke * 0.35, form: 'triangle' });
  }
  // Sattel: Knarzen des Leders
  function sattel(staerke = 0.5, naehe = 1) {
    zaehler.sattel++;
    const k = kontext();
    if (!k) return;
    rausch(k, k.currentTime, { dauer: 0.14, typ: 'bandpass', freq: 240 + Math.random() * 120, q: 7, pegel: T.sattel * T.lautstaerke * naehe * staerke, anstieg: 0.03 });
  }

  return { huf, schnauben, wiehern, atem, zaumzeug, sattel, zaehler, klang: (u) => KLANG[u] || 'erde', setzeAufnahme(a) { aufnahme = a || null; } };
}
