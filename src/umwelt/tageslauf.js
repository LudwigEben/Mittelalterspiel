// Tageslauf: Spielzeit, Sonnen- und Mondstand, Zeitraffer.
// Vereinfachungen: Sonne nach Deklination und Stundenwinkel für den eingestellten
// Breitengrad; Mond mit mittlerem Phasenzyklus, ohne Bahnneigung.
import * as THREE from 'three';
import { CONFIG } from '../config.js';

const GRAD = Math.PI / 180;

export function erzeugeTageslauf() {
  const Z = CONFIG.zeit;
  const zustand = {
    stunden: Z.startStunde,     // Spielstunden seit Mitternacht des ersten Tages
    raffer: null,               // { ziel, rate } während des Zeitraffers
    versatz: 0,                 // Spielstunden, um die der Jahreslauf verschoben ist (Testhilfe „Jahreszeit wählen“, Etappe M1)
  };
  const sonne = new THREE.Vector3(), mond = new THREE.Vector3();
  const phi = Z.breitengrad * GRAD;

  function richtung(deklination, stundenwinkel, aus) {
    const ost = -Math.cos(deklination) * Math.sin(stundenwinkel);
    const hoch = Math.sin(phi) * Math.sin(deklination) + Math.cos(phi) * Math.cos(deklination) * Math.cos(stundenwinkel);
    const nord = Math.cos(phi) * Math.sin(deklination) - Math.sin(phi) * Math.cos(deklination) * Math.cos(stundenwinkel);
    return aus.set(ost, hoch, -nord).normalize();
  }

  // Jahresanteil 0 … 1 (0 = 1. Januar)
  function jahresanteil() {
    const J = CONFIG.jahr;
    const f = J.startAnteil + (zustand.stunden - Z.startStunde + zustand.versatz) / (4 * J.jahreszeitStunden);
    return ((f % 1) + 1) % 1;
  }
  function berechne() {
    // Die Jahreszeiten sind gerafft: Der Jahresanteil läuft mit der Spielzeit (siehe CONFIG.jahr)
    const tagImJahr = jahresanteil() * 365;
    const uhr = ((zustand.stunden % 24) + 24) % 24;
    const dekl = -23.44 * GRAD * Math.cos((2 * Math.PI * (tagImJahr + 10)) / 365);
    const hw = (uhr - 12) * 15 * GRAD;
    richtung(dekl, hw, sonne);

    const mondalter = ((zustand.stunden / 24 + 9) % Z.mondzyklusTage) / Z.mondzyklusTage; // 0 = Neumond
    const elong = mondalter * 2 * Math.PI;
    const sonnenlaenge = (2 * Math.PI * (tagImJahr - 80)) / 365;
    const deklMond = 23.44 * GRAD * Math.sin(sonnenlaenge + elong);
    richtung(deklMond, hw - elong, mond);
    return { uhr, tagImJahr, mondalter, mondhell: (1 - Math.cos(elong)) / 2 };
  }
  let werte = berechne();

  function aktualisiere(dt) {
    if (zustand.raffer) {
      const r = zustand.raffer;
      zustand.stunden = Math.min(r.ziel, zustand.stunden + r.rate * dt);
      if (zustand.stunden >= r.ziel) zustand.raffer = null;
    } else {
      zustand.stunden += dt / Z.echtSekundenProSpielstunde;
    }
    werte = berechne();
  }

  // Zeitraffer um eine Zahl von Stunden
  function vergehen(stunden) {
    if (stunden <= 0) return;
    const rate = Math.max(Z.zeitrafferStundenProSek, stunden / Z.zeitrafferMaxSek);
    zustand.raffer = { ziel: zustand.stunden + stunden, rate };
  }
  // Zeitraffer bis zur nächsten vollen Uhrzeit (0–24)
  function warteBis(uhrzeit) {
    const jetzt = ((zustand.stunden % 24) + 24) % 24;
    let diff = uhrzeit - jetzt;
    if (diff <= 0.05) diff += 24;
    vergehen(diff);
  }
  function abbrechen() { zustand.raffer = null; }

  function text() {
    const tag = Math.floor(zustand.stunden / 24) + 1;
    const uhr = ((zustand.stunden % 24) + 24) % 24;
    const h = Math.floor(uhr), m = Math.floor((uhr - h) * 60);
    return `Tag ${tag}, ${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
  }

  return {
    zustand, sonne, mond, jahresanteil,
    get werte() { return werte; },
    get imZeitraffer() { return !!zustand.raffer; },
    aktualisiere, vergehen, warteBis, abbrechen, text,
    setzeStunden(s) { zustand.stunden = s; zustand.raffer = null; werte = berechne(); },
    // Jahreslauf verschieben, ohne die Uhrzeit zu ändern (Etappe M1); anteil: gewünschter Jahresanteil (0 … 1)
    setzeJahresanteil(anteil) {
      const J = CONFIG.jahr, L = 4 * J.jahreszeitStunden;
      const v = (anteil - J.startAnteil) * L - (zustand.stunden - Z.startStunde);
      zustand.versatz = ((v % L) + L) % L; werte = berechne();
    },
    // Uhrzeit setzen, ohne die Jahreszeit zu ändern (vorwärts, höchstens ein Tag)
    setzeUhrzeit(uhr) {
      const jetzt = ((zustand.stunden % 24) + 24) % 24, d = (((uhr - jetzt) % 24) + 24) % 24;
      zustand.stunden += d; zustand.versatz -= d; zustand.raffer = null; werte = berechne();
    },
  };
}
