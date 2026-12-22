// Freie Kamera der Werkstatt: dreht sich um einen Punkt an der Figur (ganze Figur, Oberkörper, Kopf, Hand, Füße) und
// folgt ihm. Wischen dreht, zwei Finger oder das Mausrad zoomen (dieselbe Eingabe wie im Spiel).
import * as THREE from 'three';
import { KAMERA as K, ANSICHTEN } from './einrichtung.js';

const klemme = (v, a, b) => Math.max(a, Math.min(b, v));
const weich = (dt, rate) => 1 - Math.exp(-dt * rate);

export function erzeugeStudiokamera(gelaende) {
  const kamera = new THREE.PerspectiveCamera(K.sichtfeld, 1, K.nah, 200);
  const z = { ansicht: 'ganz', gier: 0, neigung: 0.06, abstand: 3.6, zielGier: 0, zielNeigung: 0.06, zielAbstand: 3.6 };
  const punkt = new THREE.Vector3(), ziel = new THREE.Vector3();
  let neu = true;

  function zielpunkt(art, figur, f, aus) {
    const H = figur.masse.groesse, y = f.sichtY;
    if (art === 'kopf') { figur.kopf.updateWorldMatrix(true, false); return figur.kopf.localToWorld(aus.set(0, 0.0, 0.03)); }
    if (art === 'hand') { figur.hand.updateWorldMatrix(true, false); return figur.hand.getWorldPosition(aus); }
    if (art === 'fuss') return aus.set(f.pos.x, y + 0.12 * H, f.pos.z);
    figur.schultergurt.updateWorldMatrix(true, false);
    // (der Schultergurt dreht in der Taille; die Brust liegt ein Stück darüber)
    if (art === 'ober') return figur.schultergurt.localToWorld(aus.set(0, 0.26 * H, 0));
    figur.schultergurt.getWorldPosition(aus);
    return aus.set(aus.x * 0.5 + f.pos.x * 0.5, y + 0.52 * H - (f.schwimmt ? 0.1 * H : 0), aus.z * 0.5 + f.pos.z * 0.5);
  }
  // Ansicht wählen: Die Kamera stellt sich schräg vor die Figur
  function waehle(name, figurGier) {
    const A = ANSICHTEN[name];
    if (!A || !A.ziel) return;
    z.ansicht = name; z.zielAbstand = A.abstand; z.zielNeigung = A.neigung;
    let d = figurGier + A.winkel - z.zielGier; d = Math.atan2(Math.sin(d), Math.cos(d)); z.zielGier += d;
  }
  function drehe(dGier, dNeigung) { z.zielGier += dGier; z.zielNeigung = klemme(z.zielNeigung - dNeigung, K.neigungMin, K.neigungMax); }
  function zoome(faktor) { if (faktor > 0 && Number.isFinite(faktor)) z.zielAbstand = klemme(z.zielAbstand / faktor, K.abstandMin, K.abstandMax); }
  function aktualisiere(dt, figur, f) {
    const a = neu ? 1 : weich(dt, K.rate);
    z.gier += (z.zielGier - z.gier) * a; z.neigung += (z.zielNeigung - z.neigung) * a; z.abstand *= Math.exp(Math.log(z.zielAbstand / z.abstand) * a);
    zielpunkt(ANSICHTEN[z.ansicht].ziel, figur, f, punkt);
    if (neu || punkt.distanceTo(ziel) > 4) ziel.copy(punkt); else ziel.lerp(punkt, weich(dt, K.folgeRate));
    neu = false;
    const c = Math.cos(z.neigung);
    kamera.position.set(ziel.x + Math.sin(z.gier) * c * z.abstand, ziel.y + Math.sin(z.neigung) * z.abstand, ziel.z + Math.cos(z.gier) * c * z.abstand);
    kamera.position.y = Math.max(kamera.position.y, gelaende.hoehe(kamera.position.x, kamera.position.z) + 0.06);
    kamera.lookAt(ziel);
  }
  return {
    kamera, zustand: z, ziel, waehle, drehe, zoome, aktualisiere, springe() { neu = true; },
    // (rechts: Breite, die das Feld „Figur“ verdeckt; die Figur rückt in die Mitte des freien Bilds)
    setzeGroesse(b, h, rechts = 0) {
      kamera.aspect = b / h; kamera.fov = b < h ? K.sichtfeld * 1.25 : K.sichtfeld;
      if (rechts) kamera.setViewOffset(b, h, rechts / 2, 0, b, h); else kamera.clearViewOffset();
      kamera.updateProjectionMatrix();
    },
  };
}
