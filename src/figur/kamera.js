// Kamera: Ego- und Schulterperspektive, jederzeit umschaltbar.
import * as THREE from 'three';
import { CONFIG } from '../config.js';
import { klemme, mische } from '../kern/rauschen.js';

export function erzeugeKamera(physik) {
  const K = CONFIG.kamera, Wa = CONFIG.wasser;
  const kamera = new THREE.PerspectiveCamera(K.sichtfeld, 1, 0.12, 600);
  const z = { modus: 'schulter', gier: 0, neigung: -0.12, abstand: K.schulterAbstand };
  const blick = new THREE.Vector3(), anker = new THREE.Vector3(), ziel = new THREE.Vector3();

  function drehe(dGier, dNeigung) {
    z.gier = (z.gier + dGier) % (Math.PI * 2);
    z.neigung = klemme(z.neigung + dNeigung, K.neigungMin, K.neigungMax);
  }
  function wechsle() { z.modus = z.modus === 'ego' ? 'schulter' : 'ego'; return z.modus; }

  function aktualisiere(dt, f, groesse, augenhoehe) {
    const cn = Math.cos(z.neigung);
    blick.set(Math.sin(z.gier) * cn, Math.sin(z.neigung), Math.cos(z.gier) * cn);
    // Beim Schleichen liegt die Kamera tiefer, beim Schwimmen knapp über dem Wasser
    const duck = f.duck * K.schleichAbsenkung * groesse;
    const wasser = f.pos.y + Wa.schwimmTiefe;
    if (z.modus === 'ego') {
      const y = mische(f.sichtY + augenhoehe - duck, wasser + Wa.augenUeberWasser, f.schwimmAnteil);
      const vor = mische(0.1, Wa.augenVor, f.schwimmAnteil);
      kamera.position.set(f.pos.x + Math.sin(z.gier) * vor, y, f.pos.z + Math.cos(z.gier) * vor);
      ziel.copy(kamera.position).add(blick);
      kamera.lookAt(ziel);
      return;
    }
    // Schulterperspektive: Anker über der rechten Schulter, Kamera dahinter
    const rx = -Math.cos(z.gier), rz = Math.sin(z.gier);
    const ankerY = mische(f.sichtY + groesse * K.schulterHoehe - duck, wasser + Wa.schulterUeberWasser, f.schwimmAnteil);
    anker.set(f.pos.x + rx * K.schulterSeite, ankerY, f.pos.z + rz * K.schulterSeite);
    // Seitlicher Anker darf nicht in einer Wand stecken
    if (physik.punktVerdeckt(anker.x, anker.y, anker.z, 0.15)) anker.set(f.pos.x, anker.y, f.pos.z);
    // Abstand verkürzen, wenn Gelände oder Hindernisse im Weg sind
    let frei = K.schulterAbstand;
    const schritte = 10;
    for (let i = 1; i <= schritte; i++) {
      const d = (i / schritte) * K.schulterAbstand;
      if (physik.punktVerdeckt(anker.x - blick.x * d, anker.y - blick.y * d, anker.z - blick.z * d)) {
        frei = Math.max(0.35, ((i - 1) / schritte) * K.schulterAbstand);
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
