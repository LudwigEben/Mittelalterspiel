// Ton-Grundlage: Web-Audio-Kontext, Gesamtlautstärke, Stummschaltung.
// Der Kontext startet erst nach der ersten Berührung (Vorgabe von iPad/Safari).
// Die eigentlichen Geräusche (Schritte, Wind, Wetter) folgen in Stufe 2.
import { CONFIG } from '../config.js';

export function erzeugeTon() {
  const z = { lautstaerke: CONFIG.ton.lautstaerke, stumm: false, bereit: false, zustand: 'aus', geweckt: 0, sitzung: null };
  let kontext = null, haupt = null;

  function pegel() { return z.stumm ? 0 : z.lautstaerke; }

  // Etappe M2: Auf dem iPad ist Web-Audio sonst stumm, solange das Gerät stumm geschaltet ist. Die Wiedergabe-Sitzung
  // „playback“ (Safari ab iPadOS 16.4) spielt wie Musik- und Spiele-Apps trotzdem; leiser oder still stellt man das Spiel
  // mit dem eigenen Regler bzw. „Ton aus“. Ältere Systeme kennen das nicht: Dort zeigen die Einstellungen einen Hinweis.
  try { if (navigator.audioSession && CONFIG.ton.sitzung) { navigator.audioSession.type = CONFIG.ton.sitzung; z.sitzung = navigator.audioSession.type; } } catch { /* nicht verfügbar */ }

  // (unterbrochen: „interrupted“ nach Anruf, App-Wechsel oder Sperre; „suspended“ von selbst angehalten)
  function wecke() {
    if (!kontext || kontext.state === 'running' || kontext.state === 'closed') return;
    z.geweckt++;
    kontext.resume().catch(() => {});
  }
  function starte() {
    if (kontext) { wecke(); return; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    try {
      kontext = new AC();
      haupt = kontext.createGain();
      haupt.gain.value = pegel();
      haupt.connect(kontext.destination);
      z.bereit = true; z.zustand = kontext.state;
      kontext.addEventListener('statechange', () => { z.zustand = kontext.state; });
    } catch { kontext = null; }
  }
  for (const typ of ['pointerdown', 'touchend', 'keydown']) {
    addEventListener(typ, starte, { passive: true });
  }
  // Rückkehr in die Seite (App-Wechsel, Sperre): Ton wieder starten; gelingt das ohne Berührung nicht, dann bei der
  // nächsten Berührung (siehe starte)
  document.addEventListener('visibilitychange', () => { if (!document.hidden) wecke(); });
  addEventListener('pageshow', wecke);
  addEventListener('focus', wecke);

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
    zustand: z, pruefton, wecke,
    get sitzungMoeglich() { return !!navigator.audioSession; },
    setzeLautstaerke(v) { z.lautstaerke = Math.max(0, Math.min(1, v)); aktualisierePegel(); },
    setzeStumm(s) { z.stumm = !!s; aktualisierePegel(); },
    get kontext() { return kontext; },
    get ausgang() { return haupt; },
  };
}
