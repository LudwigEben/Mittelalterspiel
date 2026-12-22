// Licht (Etappe E2): Tonwertabstimmung mit Belichtung nach Tageszeit, weiche Schattenkanten und der Takt, in dem
// die Schatten neu berechnet werden (schattenTakt der Grafikstufe). Die Farben von Sonnen- und Himmelslicht
// setzt umwelt/himmel.js; der Himmel läuft durch dieselbe Tonwertabstimmung.
import * as THREE from 'three';

const ARTEN = { aus: THREE.NoToneMapping, linear: THREE.LinearToneMapping, neutral: THREE.NeutralToneMapping, aces: THREE.ACESFilmicToneMapping, agx: THREE.AgXToneMapping };

export default {
  id: 'licht',
  reihenfolge: 10,
  erzeuge(K) {
    const C = K.CONFIG.licht, B = C.belichtung, r = K.renderer;
    let takt = 1, zaehler = 0, art = 'aus';
    const glatt = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
    function belichtung() {
      const w = K.himmel.werte, wz = K.wetter.zustand;
      let e = B.nacht + (B.tag - B.nacht) * w.tag + B.daemmerung * w.daemmerung;
      e *= 1 - B.schnee * wz.schneedecke * w.tag;
      e *= 1 + B.trueb * glatt(0.5, 1, wz.bewoelkung) * w.tag;
      return e;
    }
    return {
      qualitaet(q, name) {
        art = C.tonwert[name] || 'aus';
        r.toneMapping = ARTEN[art] ?? THREE.NoToneMapping;
        // Schatten nur jedes takt-te Bild neu berechnen (die Karte bleibt dazwischen stehen)
        takt = Math.max(1, Math.round(q.schattenTakt || 1)); zaehler = 0;
        r.shadowMap.autoUpdate = takt <= 1; r.shadowMap.needsUpdate = true;
        K.himmel.sonnenlicht.shadow.radius = C.schattenWeich[name] || 1;
      },
      bild() {
        r.toneMappingExposure = belichtung();
        if (takt > 1 && ++zaehler % takt === 0) r.shadowMap.needsUpdate = true;
      },
      get zustand() { return { tonwert: art, belichtung: r.toneMappingExposure, takt, schattenAuto: r.shadowMap.autoUpdate, schattenWeich: K.himmel.sonnenlicht.shadow.radius }; },
      belichtung,
    };
  },
};
