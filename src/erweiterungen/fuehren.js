// Pferd am Zügel führen (Etappe M3). Zu Fuß neben dem Kopf des Pferdes erscheint „Am Zügel nehmen“: Die Figur
// greift die Zügel unter dem Kinn, danach folgt ihr das Pferd, wohin sie geht (überall, wo es gehen kann, auch am
// Hang). Es springt nicht herum: Bei lockerem Zügel bleibt es stehen und wendet nur den Kopf; spannt sich der
// Zügel, folgt nach einem Augenblick der Körper (src/pferd/pferdverhalten.js, amZuegel). Die Zügel laufen vom
// Gebiss in die rechte Hand der Figur. „Zügel loslassen“ (Aktionsknopf) beendet es; ebenso Aufsitzen, Schwimmen
// oder ein zu großer Abstand (das Pferd kommt nicht weiter). Zweck: das Pferd wegführen, an einen Platz stellen,
// über einen schmalen Steg oder eine steile Stelle bringen, ohne aufzusitzen.
import * as THREE from 'three';
import { hyp } from '../kern/mathe.js';

const klemme = (v, a, b) => Math.max(a, Math.min(b, v));
const weich = (t) => { t = klemme(t, 0, 1); return t * t * (3 - 2 * t); };

export default {
  id: 'fuehren', reihenfolge: 126,
  erzeuge(K) {
    const C = K.CONFIG.fuehren, f = K.f, pz = K.pferd.zustand, V = K.pferd.verhalten, I = K.interaktion;
    const zustand = { fuehrt: false, gefuehrt: 0, losgelassen: null };
    const frei = () => K.reiten.zustand.zustand === 'frei';
    const tasche = () => K.erweiterungen.tasche || null;

    // Punkte am Pferdekopf (Welt): Gebiss links und rechts; Mitte darunter, wo die Hand die Zügel fasst
    const gebiss = [new THREE.Vector3(), new THREE.Vector3()], griff = new THREE.Vector3();
    function kopfPunkte() {
      const mo = K.pferd.modell, MP = mo.masse;
      mo.kopf.updateWorldMatrix(true, false);
      for (let i = 0; i < 2; i++) gebiss[i].copy(MP.gebiss[i]).applyMatrix4(mo.kopf.matrixWorld);
      griff.addVectors(gebiss[0], gebiss[1]).multiplyScalar(0.5);
      griff.y -= 0.12;
      return griff;
    }
    // Standpunkt zum Greifen: links neben dem Kopf, mit Blick zum Kopf
    function anker() {
      const fx = Math.sin(pz.gier), fz = Math.cos(pz.gier), lx = Math.cos(pz.gier), lz = -Math.sin(pz.gier);
      const hx = pz.pos.x + fx * 1.2, hz = pz.pos.z + fz * 1.2;
      const x = hx + lx * 0.62 - fx * 0.2, z = hz + lz * 0.62 - fz * 0.2;
      return { x, z, gier: Math.atan2(hx - x, hz - z) };
    }

    // --- Ziel am Pferdekopf: „Am Zügel nehmen“ ---
    const ziel = I.fuegeZielHinzu({ art: 'zuegel', id: 'pferd-zuegel', x: 0, y: -999, z: 0, r: C.nehmenWeite, vorrang: -3.2, aktiv: false });   // (hinter „Apfel geben“, das bei einem Apfel zuerst kommt)
    I.registriere('zuegel', {
      symbol: 'zuegel',
      text() {
        if (!frei() || zustand.fuehrt || V.zustand.angebunden || pz.schwimmt || pz.tempo > 0.5 || f.schwimmt) return null;
        return 'Am Zügel nehmen';
      },
      anker: () => anker(),
      naehe: 0.35,
      ablauf(c) {
        if (c.phase === 'beginn') {
          // (eine Sache in der rechten Hand kommt in die Tasche: die Hand braucht die Zügel)
          const ta = tasche();
          if (ta && ta.zustand && ta.zustand.hand) ta.leereHand();
          c.weiter('greifen');
        }
        const S = c.pose, r = c.rechts(), k = Math.sin(Math.PI * 0.5 * Math.min(1, c.t / (C.greifDauer * 0.6)));
        S.hand[r].copy(kopfPunkte()); S.handGewicht[r] = k;
        S.neigung = 0.08 * k;
        if (c.t >= C.greifDauer) { beginne(); return true; }
        return false;
      },
    });
    // --- „Zügel loslassen“: überall, solange die Figur führt ---
    const los = I.fuegeZielHinzu({ art: 'zuegellos', id: 'zuegel-los', x: 0, y: 0, z: 0, r: 99, ueberall: true, vorrang: 4, aktiv: false });
    I.registriere('zuegellos', {
      symbol: 'zuegel',
      text: () => (zustand.fuehrt && frei() ? 'Zügel loslassen' : null),
      ablauf() { beende('los'); return true; },
    });

    function beginne() {
      zustand.fuehrt = true; zustand.gefuehrt++; zustand.losgelassen = null;
      V.fuehre(true);
      K.ui.meldung('Sie führen das Pferd am Zügel.', 'gut', 2500);
      K.ereignisse.melde('pferd', { art: 'gefuehrt' });
    }
    // grund: 'los' (von Hand), 'aufgesessen', 'wasser', 'weit'
    function beende(grund) {
      if (!zustand.fuehrt) return;
      zustand.fuehrt = false; zustand.losgelassen = grund;
      V.fuehre(false);
      if (grund === 'weit') K.ui.meldung('Das Pferd kommt nicht nach. Sie lassen die Zügel los.', '', 3500);
      else if (grund === 'wasser') K.ui.meldung('Im tiefen Wasser lassen Sie die Zügel los.', '', 3000);
      else if (grund === 'los') K.ui.meldung('Sie lassen die Zügel los.', '', 2000);
      K.ereignisse.melde('pferd', { art: 'losgelassen', grund });
    }
    K.ereignisse.an('reiten', (d) => { if (d.art === 'aufgesessen') beende('aufgesessen'); });
    K.ereignisse.an('spiel', () => { if (zustand.fuehrt) { zustand.fuehrt = false; V.fuehre(false); } });

    // Hand der Figur am Zügel (rechts) und Zügel in der Hand
    const schulter = new THREE.Vector3(), handPunkt = new THREE.Vector3(), richtung = new THREE.Vector3();
    let halten = 0;
    function zuegelHand(i, aus) {
      if (halten <= 0) return null;
      const arm = K.figur.armRechts;
      arm.ellbogen.updateWorldMatrix(true, false);
      return aus.set(0, -0.165 * K.figur.masse.groesse, 0).applyMatrix4(arm.ellbogen.matrixWorld);
    }

    return {
      zustand, beende,
      get fuehrt() { return zustand.fuehrt; },
      schritt(dt, lage) {
        // Ziel am Kopf mitführen
        const fx = Math.sin(pz.gier), fz = Math.cos(pz.gier);
        ziel.aktiv = frei() && !zustand.fuehrt && !lage.reitet;
        if (ziel.aktiv) { ziel.x = pz.pos.x + fx * 1.2; ziel.z = pz.pos.z + fz * 1.2; ziel.y = pz.pos.y; }
        los.aktiv = zustand.fuehrt; los.x = f.pos.x; los.y = f.pos.y; los.z = f.pos.z;
        if (zustand.fuehrt) {
          if (!frei() || lage.reitet) beende('aufgesessen');
          else if (f.schwimmt || pz.schwimmt) beende('wasser');
          else if (hyp(f.pos.x - pz.pos.x, f.pos.z - pz.pos.z) > C.maxAbstand) beende('weit');
        }
        halten = klemme(halten + (zustand.fuehrt ? dt : -dt) * 4, 0, 1);
        if (halten > 0.5) K.figur.greifeMit('rechts', 'faust', { d: 0.018 });   // (Etappe F3: Zügel in der Faust)
        K.reiten.setzeZuegelHand(halten > 0 ? zuegelHand : null);
        // Arm: Die rechte Hand hält die Zügel, zum Pferd hin gestreckt (nicht während eines anderen Ablaufs)
        if (halten > 0 && frei() && !(I.aktiv && I.zustand.pose)) {
          const fi = K.figur, arm = fi.armRechts;
          kopfPunkte();
          arm.schulter.updateWorldMatrix(true, false);
          schulter.setFromMatrixPosition(arm.schulter.matrixWorld);
          richtung.subVectors(griff, schulter);
          const d = richtung.length() || 1;
          const reich = 0.31 * fi.masse.groesse;
          handPunkt.copy(schulter).addScaledVector(richtung, Math.min(d, reich) / d);
          handPunkt.y = Math.min(handPunkt.y, schulter.y - 0.12 * fi.masse.groesse);
          K.beine.greife(arm, handPunkt, 0.88 * weich(halten));
        }
      },
      neu() { if (zustand.fuehrt) beende('los'); zustand.losgelassen = null; },
    };
  },
};
