// Kamera: Ego- und Schulterperspektive, jederzeit umschaltbar.
import * as THREE from 'three';
import { CONFIG } from '../config.js';
import { klemme, mische } from '../kern/rauschen.js';

export function erzeugeKamera(physik) {
  const K = CONFIG.kamera, Wa = CONFIG.wasser, R = K.reiten;
  let sichtfeld = K.sichtfeld;
  const kamera = new THREE.PerspectiveCamera(K.sichtfeld, 1, 0.12, 600);
  const z = { modus: 'schulter', gier: 0, neigung: -0.12, abstand: K.schulterAbstand };
  const blick = new THREE.Vector3(), anker = new THREE.Vector3(), ziel = new THREE.Vector3();

  function drehe(dGier, dNeigung) {
    z.gier = (z.gier + dGier) % (Math.PI * 2);
    z.neigung = klemme(z.neigung + dNeigung, K.neigungMin, K.neigungMax);
  }
  function wechsle() { z.modus = z.modus === 'ego' ? 'schulter' : 'ego'; return z.modus; }

  // reit (beim Reiten): { anteil: 0 … 1, basisY: Höhe des Beckens im Sattel ohne Wippen,
  //   augen: Augenhöhe über dem Becken, wippen: Auf und Ab des Pferdes (m), galopp: 0 … 1 }
  function aktualisiere(dt, f, groesse, augenhoehe, reit = null) {
    const ra = reit ? reit.anteil : 0;
    // Die Kamera schwankt dezent mit dem Gang (begrenzt), der Blickwinkel weitet sich im Galopp leicht
    const schwank = reit ? klemme(reit.wippen * R.schwanken, -R.schwankenMax, R.schwankenMax) * ra : 0;
    const feldZiel = K.sichtfeld + (reit ? R.sichtfeldGalopp * reit.galopp * ra : 0);
    sichtfeld += (feldZiel - sichtfeld) * (1 - Math.exp(-dt * 2.5));
    if (Math.abs(kamera.fov - sichtfeld) > 0.03) { kamera.fov = sichtfeld; kamera.updateProjectionMatrix(); }
    const cn = Math.cos(z.neigung);
    blick.set(Math.sin(z.gier) * cn, Math.sin(z.neigung), Math.cos(z.gier) * cn);
    // Beim Schleichen liegt die Kamera tiefer, beim Schwimmen knapp über dem Wasser
    const duck = f.duck * K.schleichAbsenkung * groesse;
    const wasser = f.pos.y + Wa.schwimmTiefe;
    if (z.modus === 'ego') {
      let y = mische(f.sichtY + augenhoehe - duck, wasser + Wa.augenUeberWasser, f.schwimmAnteil);
      if (ra > 0) y = mische(y, reit.basisY + reit.augen, ra) + schwank;
      const vor = mische(0.1, Wa.augenVor, f.schwimmAnteil);
      kamera.position.set(f.pos.x + Math.sin(z.gier) * vor, y, f.pos.z + Math.cos(z.gier) * vor);
      ziel.copy(kamera.position).add(blick);
      kamera.lookAt(ziel);
      return;
    }
    // Schulterperspektive: Anker über der rechten Schulter, Kamera dahinter
    const rx = -Math.cos(z.gier), rz = Math.sin(z.gier);
    // Beim Reiten liegt die Schulterkamera höher und weiter hinten
    let ankerY = mische(f.sichtY + groesse * K.schulterHoehe - duck, wasser + Wa.schulterUeberWasser, f.schwimmAnteil);
    if (ra > 0) ankerY = mische(ankerY, f.sichtY + R.hoehe, ra) + schwank;
    const seite = mische(K.schulterSeite, R.seite, ra), abstandSoll = mische(K.schulterAbstand, R.abstand, ra);
    anker.set(f.pos.x + rx * seite, ankerY, f.pos.z + rz * seite);
    // Seitlicher Anker darf nicht in einer Wand stecken
    if (physik.punktVerdeckt(anker.x, anker.y, anker.z, 0.15)) anker.set(f.pos.x, anker.y, f.pos.z);
    // Abstand verkürzen, wenn Gelände oder Hindernisse im Weg sind
    let frei = abstandSoll;
    const schritte = 10;
    for (let i = 1; i <= schritte; i++) {
      const d = (i / schritte) * abstandSoll;
      if (physik.punktVerdeckt(anker.x - blick.x * d, anker.y - blick.y * d, anker.z - blick.z * d)) {
        frei = Math.max(0.35, ((i - 1) / schritte) * abstandSoll);
        break;
      }
    }
    // schnell heran, langsam wieder zurück
    z.abstand += (frei - z.abstand) * (1 - Math.exp(-dt * (frei < z.abstand ? 30 : 5)));
    kamera.position.copy(anker).addScaledVector(blick, -z.abstand);
    ziel.copy(anker).addScaledVector(blick, 10);
    kamera.lookAt(ziel);
  }

  function setzeGroesse(b, h) { kamera.aspect = b / h; kamera.updateProjectionMatrix(); }
  function setzeSichtweite(w) { kamera.far = w + 40; kamera.updateProjectionMatrix(); }

  return { kamera, zustand: z, drehe, wechsle, aktualisiere, setzeGroesse, setzeSichtweite };
}
