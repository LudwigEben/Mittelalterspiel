// Ton-Grundlage: Web-Audio-Kontext, Gesamtlautstärke, Stummschaltung.
// Der Kontext startet erst nach der ersten Berührung (Vorgabe von iPad/Safari).
// Die eigentlichen Geräusche (Schritte, Wind, Wetter) folgen in Stufe 2.
import { CONFIG } from '../config.js';

export function erzeugeTon() {
  const z = { lautstaerke: CONFIG.ton.lautstaerke, stumm: false, bereit: false };
  let kontext = null, haupt = null;

  function pegel() { return z.stumm ? 0 : z.lautstaerke; }

  function starte() {
    if (kontext) { if (kontext.state === 'suspended') kontext.resume().catch(() => {}); return; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    try {
      kontext = new AC();
      haupt = kontext.createGain();
      haupt.gain.value = pegel();
      haupt.connect(kontext.destination);
      z.bereit = true;
    } catch { kontext = null; }
  }
  for (const typ of ['pointerdown', 'touchend', 'keydown']) {
    addEventListener(typ, starte, { passive: true });
  }

  function aktualisierePegel() {
    if (haupt) haupt.gain.setTargetAtTime(pegel(), kontext.currentTime, 0.03);
  }

  // Kurzer Prüfton, damit sich Lautstärke und Stummschaltung kontrollieren lassen
  function pruefton() {
    if (!kontext || z.stumm) return;
    const t = kontext.currentTime;
    const osz = kontext.createOscillator(), g = kontext.createGain();
    osz.type = 'triangle';
    osz.frequency.setValueAtTime(392, t);
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(0.25, t + 0.02);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.35);
    osz.connect(g).connect(haupt);
    osz.start(t); osz.stop(t + 0.4);
  }

  return {
    zustand: z, pruefton,
    setzeLautstaerke(v) { z.lautstaerke = Math.max(0, Math.min(1, v)); aktualisierePegel(); },
    setzeStumm(s) { z.stumm = !!s; aktualisierePegel(); },
    get kontext() { return kontext; },
    get ausgang() { return haupt; },
  };
}
