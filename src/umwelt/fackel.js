// Fackel: vorläufig ein Umschalter (als Gegenstand ab Stufe 4).
// Punktlicht mit leichtem Flackern in der linken Hand der Figur (Etappe M1: Die Rechte bleibt frei für Gegenstände).
import * as THREE from 'three';
import { CONFIG } from '../config.js';

export function erzeugeFackel(figur) {
  const K = CONFIG.fackel, H = figur.masse.groesse;
  const gruppe = new THREE.Group();          // Ursprung in der Hand, steht etwa senkrecht
  (figur.handLinks || figur.hand).add(gruppe);
  const teile = new THREE.Group();           // sichtbare Teile (Stiel und Flamme)
  teile.visible = false;
  gruppe.add(teile);

  const stiel = new THREE.Mesh(
    new THREE.CylinderGeometry(0.012 * H, 0.016 * H, 0.3 * H, 6).translate(0, 0.08 * H, 0),
    new THREE.MeshLambertMaterial({ color: 0x4a3524 }),
  );
  const flamme = new THREE.Mesh(
    new THREE.ConeGeometry(0.035 * H, 0.12 * H, 7).translate(0, 0.06 * H, 0),
    new THREE.MeshBasicMaterial({ color: 0xffb347, fog: false }),
  );
  flamme.position.y = 0.23 * H;
  const kern = new THREE.Mesh(
    new THREE.ConeGeometry(0.018 * H, 0.07 * H, 6).translate(0, 0.035 * H, 0),
    new THREE.MeshBasicMaterial({ color: 0xfff2b0, fog: false }),
  );
  kern.position.y = 0.23 * H;
  teile.add(stiel, flamme, kern);

  // Das Licht bleibt immer in der Szene (Stärke 0, wenn aus), damit beim Umschalten
  // keine Shader neu übersetzt werden müssen.
  const licht = new THREE.PointLight(K.farbe, 0, K.reichweite, K.abfall);
  licht.position.y = 0.23 * H + K.hoeheUeberHand;
  gruppe.add(licht);

  // Durchmesser des Stiels an der Hand (Etappe F3: die Finger schließen sich um ihn)
  const GRIFF = { d: 2 * (0.016 - 0.004 * (0.07 / 0.3)) * H };
  // gefuehrt (Mega-Auftrag 6.1): Ein Ablauf führt den linken Arm (etwa am Brunnen); dann steht die Fackel nur aufrecht
  const zustand = { an: false, abgelegt: false, gefuehrt: false };
  const qHand = new THREE.Quaternion(), qSoll = new THREE.Quaternion(), achseY = new THREE.Vector3(0, 1, 0);
  let zeit = 0, staerke = 0;

  function setze(an) { zustand.an = !!an; teile.visible = zustand.an; return zustand.an; }
  function schalte() { return setze(!zustand.an); }
  // Mega-Auftrag 6.1: Die Fackel kurz abstellen (aufrecht in den Boden gesteckt, sie brennt weiter), damit beide Hände frei
  // sind, und wieder aufnehmen. szene: Elternobjekt in der Welt
  function ablegen(szene, x, y, z) {
    if (zustand.abgelegt) return;
    zustand.abgelegt = true;
    szene.add(gruppe); gruppe.position.set(x, y, z); gruppe.rotation.set(0.12, 0, 0);
  }
  function aufnehmen() {
    if (!zustand.abgelegt) return;
    zustand.abgelegt = false;
    (figur.handLinks || figur.hand).add(gruppe); gruppe.position.set(0, 0, 0); gruppe.rotation.set(0, 0, 0);
  }

  // Nach der Körperanimation aufrufen: hebt den linken Arm und lässt das Licht flackern
  function aktualisiere(dt, ego = false) {
    zeit += dt;
    const ziel = zustand.an ? 1 : 0;
    staerke += (ziel - staerke) * (1 - Math.exp(-dt * 7));
    if (staerke < 0.004) { licht.intensity = 0; return; }
    // Arm nach vorn oben, die Fackel steht etwa senkrecht (abgestellt: nur das Licht)
    const arm = figur.armLinks || figur.armRechts;
    if (zustand.abgelegt) { const fl = 1 + K.flackern * 0.55 * Math.sin(zeit * K.flackerTempo); licht.intensity = K.staerke * staerke * fl; return; }
    if (zustand.gefuehrt) {
      const hand = gruppe.parent;
      hand.updateWorldMatrix(true, false); hand.getWorldQuaternion(qHand);
      gruppe.quaternion.copy(qHand.invert()).multiply(qSoll.setFromAxisAngle(achseY, figur.wurzel.rotation.y));
      if (staerke > 0.4) figur.greifeMit(figur.armLinks ? 'links' : 'rechts', 'faust', GRIFF);
      const fl = 1 + K.flackern * 0.55 * Math.sin(zeit * K.flackerTempo); licht.intensity = K.staerke * staerke * fl;
      return;
    }
    // (in der Ego-Sicht tiefer und weiter außen, damit sie nicht die Sicht verdeckt)
    const h = ego ? K.armEgo : K.arm;
    arm.schulter.rotation.x += (h.schulter - arm.schulter.rotation.x) * staerke;
    arm.schulter.rotation.z += (arm.seite * h.aussen - arm.schulter.rotation.z) * staerke;
    arm.ellbogen.rotation.x += (h.ellbogen - arm.ellbogen.rotation.x) * staerke;
    gruppe.rotation.x = -(arm.schulter.rotation.x + arm.ellbogen.rotation.x) - figur.rumpf.rotation.x - 0.15;
    gruppe.rotation.z = -arm.schulter.rotation.z;
    if (staerke > 0.4) figur.greifeMit(figur.armLinks ? 'links' : 'rechts', 'faust', GRIFF);   // (Etappe M3: Faust um den Stiel; F3: sein Durchmesser)
    const f = 1 + K.flackern * (0.55 * Math.sin(zeit * K.flackerTempo) + 0.3 * Math.sin(zeit * K.flackerTempo * 2.31 + 1.3) + 0.15 * Math.sin(zeit * K.flackerTempo * 5.17 + 0.4));
    licht.intensity = K.staerke * staerke * f;
    flamme.scale.set(1 + (f - 1) * 0.8, 0.85 + (f - 1) * 2.2 + 0.15 * Math.sin(zeit * 17), 1 + (f - 1) * 0.8);
    kern.scale.y = 0.9 + 0.2 * Math.sin(zeit * 23 + 1);
  }

  return { zustand, licht, gruppe, setze, schalte, aktualisiere, ablegen, aufnehmen };
}
