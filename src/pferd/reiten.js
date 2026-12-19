// Reiten: Herantreten an die linke Pferdeseite, mehrteiliges Aufsitzen und Absteigen, Abspringen
// aus der Bewegung mit Sturzrolle, Sitz der Figur im Sattel, Abstand der Figur zum Pferd zu Fuß.
// Kampf vom Pferd, Pflege und Ausrüstung folgen in Stufe 8.
import * as THREE from 'three';
import { erzeugeZuegelBogen } from './zuegelbogen.js';
import { CONFIG } from '../config.js';
import { klemme, mische, glattstufe, winkelDiff } from '../kern/rauschen.js';
import { hyp } from '../kern/mathe.js';

export function erzeugeReiten({ figur, beine, figurbewegung, pferd, gelaende, physik }) {
  const P = CONFIG.pferd, AU = P.aufsitzen, AB = P.abspringen, D = AU.dauer, F = CONFIG.figur, B = CONFIG.bewegung;
  // Aufsitzen und Absteigen gehen überall, wo das Pferd stehen kann (Etappe M3)
  const NEIGUNG_MAX = AU.neigungMax ?? Math.tan((P.maxNeigungGrad * Math.PI) / 180);
  const MF = figur.masse, MP = pferd.modell.masse, GR = MF.groesse, k = pferd.modell.massstab;
  const STAND = CONFIG.beine.standbreite;
  const f = figurbewegung.zustand, pz = pferd.bewegung.zustand;
  // Abschnitte des Aufsitzens (Zeitpunkte in s): zum Pferd drehen und Hände an den Sattel, Fuß in den
  // Steigbügel, hochziehen, Bein über den Pferderücken schwingen, setzen
  const T1 = D.drehen, T2 = T1 + D.fuss, T3 = T2 + D.hoch, T4 = T3 + D.schwung, T5 = T4 + D.setzen;
  const z = {
    zustand: 'frei',        // 'frei' | 'heran' | 'aufsitzen' | 'reitet' | 'absitzen' | 'abspringen'
    anteil: 0,              // 0 zu Fuß … 1 im Sattel (für die Kamera)
    seite: 1,               // Seite des Pferdes, von der auf- oder abgestiegen wird (+1 links, wie üblich)
    sitzY: 0,               // Höhe des Beckens im Sattel (folgt dem Pferd leicht gefedert)
    willAbsteigen: false,   // Absteigen verlangt, das Pferd hält zuerst an (im Wasser, ohne Platz zum Abspringen)
    nachSprung: false,      // Absteigen während eines Sprungs des Pferdes verlangt: gleich nach der Landung
    dauer: T5,              // s, Dauer des Aufsitzens ohne Herantreten
    rolle: null,            // Angaben zur laufenden Sturzrolle (Tests)
  };
  let t = 0;
  const weg = [];           // Wegpunkte beim Herantreten
  const start = { x: 0, z: 0, gier: 0, fuss: [new THREE.Vector3(), new THREE.Vector3()] };
  const sattel = new THREE.Vector3(), seitlich = new THREE.Vector3(), v = new THREE.Vector3(), L3 = new THREE.Vector3();
  const buegel = [new THREE.Vector3(), new THREE.Vector3()], zwiesel = [new THREE.Vector3(), new THREE.Vector3()], kruppe = new THREE.Vector3();
  const ZWIESEL = [new THREE.Vector3(0, 0.5 * k, 0.2 * k), new THREE.Vector3(0, 0.52 * k, -0.28 * k)];   // vorn, hinten
  const KRUPPE = new THREE.Vector3(0, 1.04 * k, -0.74 * k);     // über der Kruppe: dort schwingt das Bein hinüber (mit Abstand zu Sattel und Pferderücken)
  const SEITE_HOCH = 0.54 * k;                                  // so weit neben der Pferdemitte steht das Becken im Steigbügel
  const stand = [new THREE.Vector3(), new THREE.Vector3()], haenge = new THREE.Vector3(), p0 = new THREE.Vector3();
  const sitz = {
    x: 0, y: 0, z: 0, gier: 0, neigung: 0, spreiz: 1, arm: 0, wippen: 0, zug: 0,
    fuss: [{ x: 0, y: 0, z: 0, neigung: 0 }, { x: 0, y: 0, z: 0, neigung: 0 }],
    hand: [zwiesel[0], zwiesel[1]], handGewicht: [0, 0],
  };
  const eingabe = { x: 0, y: 0, laufen: false, sprint: false, schleichen: false, springen: false, tempoMax: 0 };
  const weich = (u) => u * u * (3 - 2 * u);

  const links = (aus) => aus.set(Math.cos(pz.gier), 0, -Math.sin(pz.gier));
  // Standpunkt neben dem Pferd (auf dem Boden)
  function nebenPferd(seite, aus) {
    links(aus).multiplyScalar(seite * AU.seitenAbstand).add(pz.pos);
    aus.y = physik.bodenhoehe(aus.x, aus.z, pz.pos.y + 0.5);
    return aus;
  }
  // größte Wassertiefe, in der die Figur auf- und absteigen kann
  const watTiefe = () => CONFIG.wasser.schwimmTiefe - AU.wasserRand;
  function standFrei(p) {
    return !physik.blockiert(p.x, p.z, p.y, 0.25) && gelaende.wassertiefe(p.x, p.z) < watTiefe()
      && Math.abs(p.y - pz.pos.y) < 0.6 && Math.abs(p.x) < gelaende.daten.begehbar && Math.abs(p.z) < gelaende.daten.begehbar;
  }

  // Kann die Figur jetzt aufsitzen? nah: in Reichweite; ok: erlaubt; grund: warum nicht
  const g = { x: 0, z: 0 };
  function pruefeAufsitzen() {
    const nah = z.zustand === 'frei' && hyp(f.pos.x - pz.pos.x, f.pos.z - pz.pos.z) <= AU.abstand && Math.abs(f.pos.y - pz.pos.y) < 1.2;
    if (!nah) return { nah: false, ok: false, grund: null };
    // Im Wasser ist es möglich, solange die Figur dort waten kann (nicht, wo sie schwimmen würde)
    if (f.schwimmt || f.sinkt || pz.schwimmt || gelaende.wassertiefe(pz.pos.x, pz.pos.z) > watTiefe() || gelaende.wassertiefe(f.pos.x, f.pos.z) > watTiefe()) return { nah, ok: false, grund: 'wasser' };
    gelaende.gefaelle(pz.pos.x, pz.pos.z, g);
    if (hyp(g.x, g.z) > NEIGUNG_MAX) return { nah, ok: false, grund: 'steil' };
    if (!f.amBoden || f.klettert || pz.tempo > AU.tempoMax || pz.springt) return { nah, ok: false, grund: null };
    // (Etappe M1: nur, wenn der Weg an die Pferdeseite frei ist; jenseits des Anbindebalkens etwa nicht)
    if (!erreichbar()) return { nah, ok: false, grund: null };
    return { nah, ok: true, grund: null };
  }
  // Wegpunkte zur Seite des Aufsitzens (um das Pferd herum, wenn die Figur auf der anderen Seite steht)
  function route(seite, aus) {
    links(L3);
    const fx = Math.sin(pz.gier), fz = Math.cos(pz.gier);
    const rx = f.pos.x - pz.pos.x, rz = f.pos.z - pz.pos.z;
    const quer = (rx * L3.x + rz * L3.z) * seite, laengs = rx * fx + rz * fz;
    aus.length = 0;
    if (quer < 0.35) {
      // um das nähere Ende des Pferdes herum (hinten bzw. vorn mit Abstand)
      const ende = (laengs >= 0 ? 1 : -1) * AU.umgehung;
      if (Math.abs(laengs) < AU.umgehung - 0.3 && quer < -0.2) aus.push({ x: pz.pos.x + fx * ende - L3.x * seite * 0.85, z: pz.pos.z + fz * ende - L3.z * seite * 0.85 });
      aus.push({ x: pz.pos.x + fx * ende + L3.x * seite * 0.85, z: pz.pos.z + fz * ende + L3.z * seite * 0.85 });
    }
    nebenPferd(seite, seitlich);
    aus.push({ x: seitlich.x, z: seitlich.z });
    return aus;
  }
  const probeWeg = [], probe = new THREE.Vector3();
  function wegFrei(seite) {
    route(seite, probeWeg);
    let ax = f.pos.x, az = f.pos.z;
    for (const p of probeWeg) {
      const l = hyp(p.x - ax, p.z - az), n = Math.max(1, Math.ceil(l / 0.25));
      for (let i = 1; i <= n; i++) { const x = ax + ((p.x - ax) * i) / n, zz = az + ((p.z - az) * i) / n; if (physik.blockiert(x, zz, f.pos.y, 0.12)) return false; }
      ax = p.x; az = p.z;
    }
    return true;
  }
  // Seite zum Aufsitzen: links, wie üblich; ist dort kein Platz oder kommt die Figur nicht hin, von rechts.
  // (0: keine Seite frei; null: frei, aber nicht erreichbar)
  function waehleSeite() {
    let frei = false;
    for (const s of [1, -1]) {
      if (!standFrei(nebenPferd(s, probe))) continue;
      frei = true;
      if (wegFrei(s)) return s;
    }
    return frei ? null : 0;
  }
  function erreichbar() { return waehleSeite() !== null; }

  // Aufsitzen beginnen: Die Figur tritt an die linke Pferdeseite (ist dort kein Platz, an die rechte).
  // Steht sie auf der anderen Seite, wird sie um das Pferd herumgeführt.
  function sitzeAuf() {
    if (!pruefeAufsitzen().ok) return false;
    const seite = waehleSeite();
    z.seite = seite || (standFrei(nebenPferd(1, seitlich)) ? 1 : standFrei(nebenPferd(-1, seitlich)) ? -1 : 0);
    if (!z.seite) return 'eng';
    route(z.seite, weg);
    z.zustand = 'heran'; t = 0;
    return true;
  }

  // Ist neben dem Pferd Platz zum Abspringen? (Flugbahn frei, kein tiefes Wasser)
  function absprungFrei(seite) {
    links(L3);
    const fx = Math.sin(pz.gier), fz = Math.cos(pz.gier), vf = Math.min(pz.tempo, AB.tempoMax) * AB.tempoAnteil;
    for (const u of [0.5, 1]) {
      const x = pz.pos.x + (fx * vf + L3.x * seite * AB.seitTempo) * AB.flugDauer * u, zz = pz.pos.z + (fz * vf + L3.z * seite * AB.seitTempo) * AB.flugDauer * u;
      if (Math.abs(x) > gelaende.daten.begehbar - 1 || Math.abs(zz) > gelaende.daten.begehbar - 1) return false;
      if (physik.blockiert(x, zz, gelaende.hoehe(x, zz), AB.radius) || gelaende.wassertiefe(x, zz) > AB.wasserMax) return false;
    }
    return true;
  }

  // Absteigen: 'ok' (im Stand) | 'sprung' (Abspringen aus der Bewegung) | 'haelt' (das Pferd hält erst an) | 'wasser' | 'eng'
  function steigeAb() {
    if (z.zustand !== 'reitet') return null;
    if (pz.schwimmt || gelaende.wassertiefe(pz.pos.x, pz.pos.z) > watTiefe()) return 'wasser';
    if (pz.springt) { z.nachSprung = true; return 'haelt'; }
    z.nachSprung = false;
    if (pz.tempo > AB.tempoAb) {
      // In Bewegung: seitlich abspringen und abrollen. Im Wasser und ohne Platz hält das Pferd zuerst an.
      if (pz.wattiefe <= AB.wasserMax) for (const seite of [1, -1]) if (absprungFrei(seite)) { springeAb(seite); return 'sprung'; }
      z.willAbsteigen = true; return 'haelt';
    }
    if (pz.tempo > AU.tempoMax) { z.willAbsteigen = true; return 'haelt'; }
    for (const seite of [1, -1]) {
      if (standFrei(nebenPferd(seite, seitlich))) { z.seite = seite; z.zustand = 'absitzen'; z.willAbsteigen = false; t = 0; return 'ok'; }
    }
    z.willAbsteigen = false;
    return 'eng';
  }

  // Sattel, Steigbügel und Sattelzwiesel in Weltkoordinaten
  function lesePferd() {
    const a = pferd.animation;
    a.punkt(MP.sattel, sattel);
    a.punkt(MP.buegel[0], buegel[0]); a.punkt(MP.buegel[1], buegel[1]);
    // (die Hände greifen den Sattel an der Kante, die der Figur zugewandt ist)
    ZWIESEL[0].x = ZWIESEL[1].x = z.seite * 0.1 * k;
    a.punkt(ZWIESEL[0], zwiesel[0]); a.punkt(ZWIESEL[1], zwiesel[1]); a.punkt(KRUPPE, kruppe);
  }
  function sitzImSattel(dt) {
    z.sitzY += (sattel.y - z.sitzY) * (1 - Math.exp(-dt * 26));
    if (Math.abs(sattel.y - z.sitzY) > 0.12) z.sitzY = sattel.y - Math.sign(sattel.y - z.sitzY) * 0.12;
    const galopp = pferd.animation.galoppAnteil, trab = klemme((pz.tempo - P.schritt) / (P.trab - P.schritt), 0, 1) * (1 - galopp);
    sitz.x = sattel.x; sitz.y = z.sitzY; sitz.z = sattel.z; sitz.gier = pz.gier;
    sitz.neigung = 0.04 + 0.1 * trab + 0.3 * galopp + (pz.springt ? 0.3 * Math.sin(Math.PI * pz.sprungAnteil) : 0) - pz.neigung * 0.3;
    sitz.spreiz = 1.9; sitz.arm = 1;
    sitz.handGewicht[0] = 0; sitz.handGewicht[1] = 0;
    sitz.wippen = klemme(pferd.animation.wippen * 2.2, -0.2, 0.2);
    // (Mega-Auftrag 7.2: Der Reiter nimmt den Zügel der Seite an, in die das Pferd den Kopf wendet; links positiv)
    sitz.zug = klemme(pferd.animation.lenk / P.kopf.lenken, -1, 1);
    // (Mega-Auftrag 5.1: Der Kopf des Reiters nickt höchstens halb so weit wie der Kopf des Pferdes in dieser Gangart)
    const KO = P.kopf, schritt = klemme(pz.tempo / 1.2, 0, 1) * Math.max(0, 1 - trab - galopp);
    sitz.kopfMax = CONFIG.figurdetail.bewegung.kopf.reiten.anteilPferd * (KO.nickenSchritt * schritt + KO.nickenTrab * trab + KO.nickenGalopp * galopp);
    for (let i = 0; i < 2; i++) { sitz.fuss[i].x = buegel[i].x; sitz.fuss[i].y = buegel[i].y + MF.knoechel; sitz.fuss[i].z = buegel[i].z; sitz.fuss[i].neigung = -0.12; sitz.fuss[i].knieHoch = 0; }
  }

  // Haltung beim Aufsitzen zum Zeitpunkt tt (0 … T5). Das Absteigen im Stand läuft rückwärts ab.
  // mitStart: Die Figur kommt aus ihrer tatsächlichen Stellung am Ende des Herantretens.
  function haltung(tt, dt, mitStart) {
    lesePferd();
    const s = z.seite, gp = pz.gier, fx = Math.sin(gp), fz = Math.cos(gp);
    links(L3);
    nebenPferd(s, seitlich);
    const gierF = gp - s * Math.PI / 2;                 // die Figur blickt zum Pferd
    const flx = Math.cos(gierF), flz = -Math.sin(gierF);   // links der Figur
    const iB = s > 0 ? 0 : 1, iS = 1 - iB;              // Fuß für den Steigbügel (zum Pferdekopf hin), Schwungbein
    for (let i = 0; i < 2; i++) {
      const sf = i === 0 ? 1 : -1;
      stand[i].set(seitlich.x + flx * sf * STAND, 0, seitlich.z + flz * sf * STAND);
      stand[i].y = physik.bodenhoehe(stand[i].x, stand[i].z, seitlich.y + 0.4) + MF.knoechel;
    }
    const u1 = klemme(tt / T1, 0, 1), u2 = klemme((tt - T1) / D.fuss, 0, 1), u3 = klemme((tt - T2) / D.hoch, 0, 1);
    const u4 = klemme((tt - T3) / D.schwung, 0, 1), u5 = klemme((tt - T4) / D.setzen, 0, 1);
    const w1 = weich(u1), w2 = weich(u2), w3 = weich(u3), w4 = weich(u4), w5 = weich(u5);

    // Becken: neben dem Pferd stehend, leicht zum Pferd geneigt, im Steigbügel stehend, im Sattel
    const stehY = seitlich.y + MF.huefte;
    // (das Becken senkt sich erst in den Sattel, wenn das Schwungbein den Pferderücken überquert hat)
    const senken = weich(klemme((u4 - 0.45) / 0.55, 0, 1));
    const quer = mische(mische(mische(AU.seitenAbstand, AU.seitenAbstand - 0.1, w2), SEITE_HOCH, w3), 0, w4);
    const laengs = mische(0, MP.sattel.z, w3);
    let bx = pz.pos.x + L3.x * s * quer + fx * laengs, bz = pz.pos.z + L3.z * s * quer + fz * laengs;
    let by = mische(mische(mische(stehY, stehY - 0.07, w2), sattel.y + 0.24, w3), sattel.y, senken) + 0.06 * Math.sin(Math.PI * u4);
    let gier = gierF + s * (Math.PI / 2) * w4;
    if (mitStart && u1 < 1) {
      bx = mische(start.x, bx, w1); bz = mische(start.z, bz, w1);
      gier = start.gier + winkelDiff(start.gier, gierF) * w1;
    }
    sitz.x = bx; sitz.y = by; sitz.z = bz; sitz.gier = gier;
    sitz.neigung = mische(mische(mische(mische(0, 0.16, w1), 0.28, w2), 0.52, w3), 0.14, w4) * (1 - 0.7 * w5);
    sitz.spreiz = mische(1, 1.9, weich(klemme(u4 * 1.7, 0, 1))); sitz.arm = w5; sitz.wippen = 0; sitz.zug = 0;
    // Hände: beide an den Sattel (die Hand zum Pferdekopf hin an den vorderen, die andere an den hinteren
    // Zwiesel); die hintere Hand löst sich, bevor das Bein hinüberschwingt
    const vorn = s > 0 ? 0 : 1;
    sitz.hand[vorn] = zwiesel[0]; sitz.hand[1 - vorn] = zwiesel[1];
    sitz.handGewicht[vorn] = w1 * (1 - w5);
    sitz.handGewicht[1 - vorn] = w1 * (1 - glattstufe(0.05, 0.45, u4));

    // Fuß für den Steigbügel
    const fb = sitz.fuss[iB], by2 = buegel[iB].y + MF.knoechel;
    if (mitStart && u1 < 1) {
      const a = weich(klemme(u1 * 2, 0, 1));
      fb.x = mische(start.fuss[iB].x, stand[iB].x, a); fb.z = mische(start.fuss[iB].z, stand[iB].z, a);
      fb.y = mische(start.fuss[iB].y, stand[iB].y, a) + 0.05 * Math.sin(Math.PI * a);
    } else {
      fb.x = mische(stand[iB].x, buegel[iB].x, w2); fb.z = mische(stand[iB].z, buegel[iB].z, w2);
      fb.y = mische(stand[iB].y, by2, w2) + 0.14 * Math.sin(Math.PI * u2);
    }
    fb.neigung = -0.12 * w2;
    // Schwungbein: drückt sich ab, hängt beim Hochziehen unter dem Becken und schwingt dann
    // hinter dem Sattel über den Pferderücken in den anderen Steigbügel
    const fs = sitz.fuss[iS], sfS = iS === 0 ? 1 : -1;
    const haengeBei = (px, py, pzz, gi, aus) => aus.set(px + Math.cos(gi) * sfS * 0.09 - Math.sin(gi) * 0.06, py - 0.8 * MF.bein, pzz - Math.sin(gi) * sfS * 0.09 - Math.cos(gi) * 0.06);
    if (mitStart && u1 < 1) {
      const a = weich(klemme(u1 * 2 - 1, 0, 1));
      fs.x = mische(start.fuss[iS].x, stand[iS].x, a); fs.z = mische(start.fuss[iS].z, stand[iS].z, a);
      fs.y = mische(start.fuss[iS].y, stand[iS].y, a) + 0.05 * Math.sin(Math.PI * a);
    } else if (u4 <= 0) {
      const a = weich(klemme((u3 - 0.3) / 0.7, 0, 1));
      haengeBei(bx, by, bz, gier, haenge);
      fs.x = mische(stand[iS].x, haenge.x, a); fs.y = mische(stand[iS].y, haenge.y, a); fs.z = mische(stand[iS].z, haenge.z, a);
    } else {
      // Bogen vom Hängen (Ende des Hochziehens) über die Kruppe in den Steigbügel der anderen Seite
      haengeBei(pz.pos.x + L3.x * s * SEITE_HOCH + fx * MP.sattel.z, sattel.y + 0.24, pz.pos.z + L3.z * s * SEITE_HOCH + fz * MP.sattel.z, gierF, p0);
      const a = mische(u4, w4, 0.6), q0 = (1 - a) * (1 - a), q1 = 2 * a * (1 - a), q2 = a * a;
      const zy = buegel[iS].y + MF.knoechel;
      fs.x = q0 * p0.x + q1 * (2 * kruppe.x - (p0.x + buegel[iS].x) / 2) + q2 * buegel[iS].x;
      fs.y = q0 * p0.y + q1 * (2 * kruppe.y - (p0.y + zy) / 2) + q2 * zy;
      fs.z = q0 * p0.z + q1 * (2 * kruppe.z - (p0.z + buegel[iS].z) / 2) + q2 * buegel[iS].z;
    }
    fs.neigung = -0.12 * w4;
    // (das Knie des Schwungbeins zeigt beim Überqueren nach oben, das des Bügelbeins bleibt außen am Pferdeleib)
    fs.knieHoch = 1.6 * Math.sin(Math.PI * u4); fb.knieHoch = 0.5 * w3 * (1 - w5);
    z.sitzY = by;
    z.anteil = glattstufe(T2, T5, tt);
    beine.sitze(dt, sitz);
    // Figur für Kamera und Anzeige nachführen (Höhe wechselt weich vom Boden neben dem Pferd zum Pferd)
    f.pos.set(bx, mische(seitlich.y, pz.pos.y, z.anteil), bz);
    f.sichtY = f.pos.y; f.gier = gier; f.tempo = 0; f.geschw.set(0, 0, 0); f.amBoden = true; f.duck = 0; f.hocke = 0;
  }

  // Figur dem Pferd nachführen (für Kamera, Speichern und Anzeige)
  function folgePferd() {
    f.pos.set(pz.pos.x, pz.pos.y, pz.pos.z);
    f.sichtY = (pz.sichtY !== undefined ? pz.sichtY : pz.pos.y) + pz.sprungY;
    f.gier = pz.gier; f.tempo = pz.tempo; f.rx = Math.sin(pz.gier); f.rz = Math.cos(pz.gier);
    f.geschw.set(0, 0, 0);
    f.amBoden = !pz.springt && !pz.schwimmt; f.schwimmt = false; f.sinkt = false; f.duck = 0; f.schwimmAnteil = 0; f.hocke = 0;
    f.schleicht = false; f.laeuft = false; f.sprintet = false; f.gang = 'reiten'; f.wattiefe = 0; f.gesperrt = pz.gesperrt;
  }

  // ---------------------------------------------------------------------------------------
  // Abspringen aus der Bewegung: Die Figur springt seitlich ab, fällt auf Schulter, Arm und Rücken und
  // rollt diagonal über Schulter und Rücken ab (Kopf zur Brust gezogen), dann steht sie auf.
  // Gesteuerter Ablauf (keine freie Physik); die Figur folgt dem Gelände und weicht Hindernissen aus.
  const R = {
    t: 0, s: 1, dx: 0, dz: 1, psi: 0, v: 0, T: 1, L: 2, n: 1, x: 0, z: 0, weg: 0, boden: 0, gier0: 0, y0: 0, hoch: 0.4, hLetzt: 0.4,
    lokal: [new THREE.Vector3(), new THREE.Vector3()], arm0: [{ x: 0, e: 0 }, { x: 0, e: 0 }],
  };
  const TUCK = [new THREE.Vector3(0.1, -0.3, 0.27), new THREE.Vector3(-0.1, -0.3, 0.27)];   // angezogene Füße (im Körper)
  const Q = new THREE.Quaternion(), q1 = new THREE.Quaternion(), ACHSE_X = new THREE.Vector3(1, 0, 0), ACHSE_Y = new THREE.Vector3(0, 1, 0), ACHSE_Z = new THREE.Vector3(0, 0, 1);
  const kp = new THREE.Vector3(), becken = new THREE.Vector3(), pp = { x: 0, z: 0 };
  const koerper = { pos: becken, quat: Q, rumpf: 0, kopf: 0, fuss: [new THREE.Vector3(), new THREE.Vector3()], arme: [{ x: 0, z: 0.1, e: 0 }, { x: 0, z: 0.1, e: 0 }] };
  const fussLokal = [new THREE.Vector3(), new THREE.Vector3()];

  function springeAb(seite) {
    lesePferd();
    links(L3);
    const fx = Math.sin(pz.gier), fz = Math.cos(pz.gier);
    const vf = Math.min(pz.tempo, AB.tempoMax) * AB.tempoAnteil, vs = AB.seitTempo;
    const dx = fx * vf + L3.x * seite * vs, dz = fz * vf + L3.z * seite * vs, vL = hyp(dx, dz);
    R.s = seite; R.dx = dx / vL; R.dz = dz / vL; R.psi = Math.atan2(R.dx, R.dz); R.v = vL;
    R.T = AB.rollDauer + AB.rollDauerProTempo * vL;
    R.L = Math.max(AB.rollStreckeMin, (vL * R.T) / 2);
    R.n = Math.max(1, Math.round(R.L / AB.streckeProUmdrehung));
    R.x = sitz.x; R.z = sitz.z; R.y0 = z.sitzY; R.gier0 = pz.gier; R.t = 0; R.weg = 0;
    R.boden = physik.bodenhoehe(R.x, R.z, pz.pos.y + 0.5);
    R.hoch = 0.4; R.hLetzt = 0.4;
    // Füße und Arme gehen aus der Reithaltung weich in die Rollhaltung über
    q1.setFromAxisAngle(ACHSE_Y, -pz.gier);
    beine.fuesse.forEach((fu, i) => R.lokal[i].set(fu.pos.x - sitz.x, fu.pos.y - z.sitzY, fu.pos.z - sitz.z).applyQuaternion(q1));
    figur.arme.forEach((a, i) => { R.arm0[i].x = a.schulter.rotation.x; R.arm0[i].e = a.ellbogen.rotation.x; });
    z.seite = seite; z.zustand = 'abspringen'; z.willAbsteigen = false;
    z.rolle = { tempo: pz.tempo, strecke: R.L, dauer: AB.flugDauer + R.T + AB.aufstehDauer, umdrehungen: R.n, kopfFrei: 9, kopfStuetzt: 0, tiefster: 9 };
  }

  // Punkte des Körpers (im Körper, mit Radius), die den Boden berühren können
  const RK = 0.072 * GR;
  function stuetzhoehe(rumpf, mitBeinen) {
    // Höhe des Beckens über dem Boden, bei der der tiefste Punkt des Körpers gerade aufliegt
    const c = Math.cos(rumpf), sn = Math.sin(rumpf);
    let noetig = -9, kopfUnten = 0;
    const pruefe = (x, y, zz, r, istKopf) => {
      const h = r - kp.set(x, y, zz).applyQuaternion(Q).y;
      if (istKopf) kopfUnten = h;
      if (h > noetig) noetig = h;
    };
    const torso = (x, y, zz, r, istKopf = false) => pruefe(x, y * c - zz * sn, y * sn + zz * c, r, istKopf);
    torso(0, 0.425 * GR, 0, RK, true);                                 // Kopf
    torso(0.125 * GR, 0.295 * GR, 0, 0.06 * GR); torso(-0.125 * GR, 0.295 * GR, 0, 0.06 * GR);   // Schultern
    torso(0, 0.2 * GR, -0.045 * GR, 0.065 * GR);                       // Rücken
    torso(0.2 * GR, 0.2 * GR, 0.02 * GR, 0.035 * GR); torso(-0.2 * GR, 0.2 * GR, 0.02 * GR, 0.035 * GR);   // Oberarme
    pruefe(0, 0, 0, 0.085 * GR, false);                                // Becken
    // Arme (Ellbogen und Hand): Über den runden führenden Arm rollt die Figur ab
    for (let i = 0; i < 2; i++) {
      const a = koerper.arme[i], se = i === 0 ? 1 : -1, az = se * a.z, lo = 0.17 * GR, lu = 0.165 * GR;
      const ex = se * 0.118 * GR + lo * Math.sin(az), ey = 0.295 * GR - lo * Math.cos(az) * Math.cos(a.x), ez = -lo * Math.cos(az) * Math.sin(a.x);
      torso(ex, ey, ez, 0.03 * GR);
      torso(ex + lu * Math.cos(a.e) * Math.sin(az), ey + lu * (-Math.cos(a.e) * Math.cos(az) * Math.cos(a.x) + Math.sin(a.e) * Math.sin(a.x)),
        ez + lu * (-Math.cos(a.e) * Math.cos(az) * Math.sin(a.x) - Math.sin(a.e) * Math.cos(a.x)), 0.03 * GR);
    }
    if (mitBeinen) {
      for (let i = 0; i < 2; i++) {
        const q = fussLokal[i];
        pruefe(q.x, q.y, q.z, 0.055 * GR, false);                      // Fuß
        pruefe(q.x, q.y * 0.5 + 0.14, q.z * 0.5 + 0.2, 0.05 * GR, false);   // Knie
      }
    }
    return { noetig, kopf: kopfUnten };
  }

  function rolle(dt) {
    R.t += dt;
    const TA = AB.flugDauer, TB = R.T, TC = AB.aufstehDauer, s = R.s;
    const uA = klemme(R.t / TA, 0, 1), uB = klemme((R.t - TA) / TB, 0, 1), uC = klemme((R.t - TA - TB) / TC, 0, 1);
    const wA = weich(uA), wC = weich(uC), lauf = 2 * uB - uB * uB;
    // Weg: im Flug mit dem Absprungtempo, in der Rolle auslaufend; Hindernisse lenken ab, das Gelände trägt
    const soll = R.v * Math.min(R.t, TA) + R.L * lauf, schritt = soll - R.weg;
    R.weg = soll;
    const grenze = gelaende.daten.begehbar - 0.5;
    pp.x = klemme(R.x + R.dx * schritt, -grenze, grenze); pp.z = klemme(R.z + R.dz * schritt, -grenze, grenze);
    physik.loeseSeitlich(pp, AB.radius, R.boden, R.boden + 1.0, B.stufenhoehe, null);
    R.x = pp.x; R.z = pp.z;
    const boden = physik.bodenhoehe(R.x, R.z, R.boden + B.stufenhoehe + 0.1);
    R.boden += (boden - R.boden) * Math.min(1, dt * 25);
    // Drehung des Körpers: Rolle um die Querachse zur Bewegungsrichtung, dabei zur Seite geneigt
    // (über die Schulter statt über den Kopf) und leicht verdreht
    const ende = 2 * Math.PI * R.n;
    const theta = uA < 1 ? AB.flugNeigung * uA * uA : uC <= 0 ? AB.flugNeigung + (ende + AB.hockNeigung - AB.flugNeigung) * lauf : ende + AB.hockNeigung * (1 - wC);
    const seitlichGeneigt = AB.neigung * glattstufe(0.1, 1, uA) * (1 - glattstufe(0.6, 0.96, uB));
    const verdreht = AB.verdrehung * wA * (1 - wC);
    const gier = R.gier0 + winkelDiff(R.gier0, R.psi) * wA;
    Q.setFromAxisAngle(ACHSE_Y, gier);
    Q.multiply(q1.setFromAxisAngle(ACHSE_X, theta)).multiply(q1.setFromAxisAngle(ACHSE_Z, s * seitlichGeneigt)).multiply(q1.setFromAxisAngle(ACHSE_Y, s * verdreht));
    const tuck = wA * (1 - wC);
    koerper.rumpf = mische(0.3, AB.rumpfBeugung, tuck) * (1 - wC) + 0.0;
    koerper.kopf = AB.kinn * tuck;
    // Füße: aus der Reithaltung angezogen, beim Aufstehen auf den Boden gesetzt
    const an = weich(klemme(uA * 1.5, 0, 1));
    for (let i = 0; i < 2; i++) fussLokal[i].lerpVectors(R.lokal[i], TUCK[i], an);
    // Arme: der führende Arm rund nach vorn (über ihn und die Schulter rollt die Figur), der andere angelegt
    const fuehrt = s > 0 ? 0 : 1;
    for (let i = 0; i < 2; i++) {
      const a = koerper.arme[i], zx = i === fuehrt ? -2.25 : -1.0, ze = i === fuehrt ? -0.75 : -1.9;
      a.x = mische(mische(R.arm0[i].x, zx, wA), 0, wC); a.e = mische(mische(R.arm0[i].e, ze, wA), -0.18, wC);
      a.z = mische(0.09, i === fuehrt ? 0.3 : -0.15, tuck);
    }
    // Höhe: Der tiefste Punkt des Körpers liegt auf dem Boden auf
    const st = stuetzhoehe(koerper.rumpf, true);
    R.hoch = Math.max(st.noetig, R.hoch + (st.noetig - R.hoch) * Math.min(1, dt * 30));
    let hoehe;
    if (uA < 1) hoehe = mische(R.y0 - R.boden, R.hoch, uA * uA);
    else if (uC <= 0) { hoehe = R.hoch; R.hLetzt = R.hoch; }
    else hoehe = mische(R.hLetzt, MF.huefte, wC);
    becken.set(R.x, R.boden + hoehe, R.z);
    const sp = Math.sin(R.psi), cp = Math.cos(R.psi);
    for (let i = 0; i < 2; i++) {
      const ziel = koerper.fuss[i].copy(fussLokal[i]).applyQuaternion(Q).add(becken);
      if (uC > 0) {
        const sf = i === 0 ? 1 : -1, zx = R.x + cp * sf * STAND, zz = R.z - sp * sf * STAND;
        kp.set(zx, physik.bodenhoehe(zx, zz, R.boden + 0.4) + MF.knoechel, zz);
        ziel.lerp(kp, weich(klemme(uC * 2.4, 0, 1)));
      }
    }
    beine.koerper(dt, koerper);
    // Messwerte: Der Kopf berührt den Boden nie und trägt die Figur nie
    if (uA >= 1 && uC <= 0) {
      const frei = st.noetig - st.kopf;       // so weit bleibt der Kopf über dem Boden
      z.rolle.kopfFrei = Math.min(z.rolle.kopfFrei, frei);
      if (frei < 0.01) z.rolle.kopfStuetzt++;
    }
    // Figur für Kamera und Anzeige nachführen
    f.pos.set(R.x, R.boden, R.z); f.sichtY = R.boden; f.gier = gier; f.geschw.set(0, 0, 0);
    f.tempo = uA < 1 ? R.v : uC <= 0 ? (2 * R.L * (1 - uB)) / TB : 0; f.rx = R.dx; f.rz = R.dz;
    f.amBoden = uA >= 1; f.duck = 0; f.hocke = 0; f.gang = 'laufen';
    z.anteil = Math.max(0, z.anteil - dt / AB.kameraSek);
    return uC >= 1;
  }

  // Zügel: vom Gebiss des Pferdes zu den Händen des Reiters; ohne Reiter liegen sie am Sattel.
  // Sie folgen dem Kopf des Pferdes.
  const zA = new THREE.Vector3(), zB = new THREE.Vector3(), zH = new THREE.Vector3(), UNTEN = new THREE.Vector3(0, -1, 0);
  // Etappe M3: Wer das Pferd am Zügel führt, hält die Zügel in der Hand: fn(i, aus) → Weltpunkt oder null.
  // Mega-Auftrag 7.1: Dann hat der Zügel eine feste Länge und hängt im Bogen (src/pferd/zuegelbogen.js).
  let zuegelHand = null, bogen = null;
  const fuehrLaenge = [0, 0], fuehrEnden = [new THREE.Vector3(), new THREE.Vector3()];
  function zeichneZuegel() {
    const mo = pferd.modell;
    mo.kopf.updateWorldMatrix(true, false);
    const inHand = z.zustand === 'reitet' ? 1 : z.zustand === 'aufsitzen' || z.zustand === 'absitzen' ? sitz.arm : 0;
    for (let i = 0; i < 2; i++) {
      zA.copy(MP.gebiss[i]).applyMatrix4(mo.kopf.matrixWorld);
      pferd.animation.punkt(MP.zuegelRuhe[i], zB);
      let gefuehrt = false;
      if (inHand > 0) {
        const e = figur.arme[i].ellbogen;
        e.updateWorldMatrix(true, false);
        zB.lerp(zH.set(0, -0.165 * GR, 0).applyMatrix4(e.matrixWorld), inHand);
      } else if (zuegelHand) {
        const h = zuegelHand(i, zH);
        if (h) { zB.copy(h); gefuehrt = true; }
      }
      const m = mo.zuegel[i];
      if (gefuehrt) {
        if (!bogen) bogen = [0, 1].map((j) => erzeugeZuegelBogen(mo.zuegel[j].material, mo.zuegel[j].parent));
        fuehrLaenge[i] = bogen[i].setze(zA, zB, CONFIG.fuehren.zuegelLaenge); fuehrEnden[i].copy(zB);
        bogen[i].netz.visible = true; m.visible = false;
        continue;
      }
      if (bogen) bogen[i].netz.visible = false;
      m.visible = true; fuehrLaenge[i] = 0;
      const lang = zA.distanceTo(zB);
      m.position.copy(zA); m.scale.y = lang;
      m.quaternion.setFromUnitVectors(UNTEN, zB.sub(zA).multiplyScalar(1 / Math.max(lang, 1e-4)));
    }
  }

  // Aufruf je Bild nach der Bewegung des Pferdes und (zu Fuß) der Figur. Liefert ein Ereignis oder null:
  // 'aufgesessen' | 'abgestiegen' | 'absprung' (Beginn) | 'abgesprungen' (Figur steht wieder) | 'absteigen-eng' | 'absteigen-wasser'
  function aktualisiere(dt) {
    const ereignis = schritt(dt);
    zeichneZuegel();
    return ereignis;
  }
  function schritt(dt) {
    let ereignis = null;
    if (z.zustand === 'heran') {
      // Herantreten: Die Figur geht selbst (mit Schritten und Kollision) zu den Wegpunkten
      t += dt;
      const p = weg[0], dx = p.x - f.pos.x, dz = p.z - f.pos.z, d = hyp(dx, dz), letzter = weg.length === 1;
      if (t > AU.heranMaxSek || pz.tempo > AU.tempoMax || f.schwimmt || !f.amBoden) { z.zustand = 'frei'; return null; }
      if (d < (letzter ? 0.1 : 0.4)) {
        weg.shift();
        if (!weg.length) {
          start.x = f.pos.x; start.z = f.pos.z; start.gier = f.gier;
          beine.fuesse.forEach((fu, i) => start.fuss[i].copy(fu.pos));
          z.zustand = 'aufsitzen'; t = 0;
        }
      }
      if (z.zustand === 'heran') {
        const q = weg[0], ex = q.x - f.pos.x, ez = q.z - f.pos.z, e = hyp(ex, ez) || 1;
        eingabe.x = -ex / e; eingabe.y = ez / e;
        eingabe.tempoMax = weg.length === 1 ? Math.min(AU.geheTempo, Math.max(0.45, e * 4.5)) : AU.geheTempo;
        figurbewegung.aktualisiere(dt, eingabe, 0, false);
        stossAb(true);
        beine.aktualisiere(dt, f);
      }
    }
    if (z.zustand === 'aufsitzen') {
      t += dt;
      haltung(Math.min(T5, t), dt, true);
      if (t >= T5) { z.zustand = 'reitet'; z.anteil = 1; ereignis = 'aufgesessen'; folgePferd(); }
    } else if (z.zustand === 'absitzen') {
      t += dt;
      haltung(Math.max(0, T5 - t), dt, false);
      if (t >= T5) {
        z.zustand = 'frei'; z.anteil = 0; ereignis = 'abgestiegen';
        nebenPferd(z.seite, seitlich);
        figurbewegung.setze(seitlich.x, seitlich.z, pz.gier - z.seite * Math.PI / 2);
        beine.setzeZurueck(f);
      }
    } else if (z.zustand === 'abspringen') {
      if (rolle(dt)) {
        z.zustand = 'frei'; z.anteil = 0; ereignis = 'abgesprungen';
        figurbewegung.setze(R.x, R.z, R.psi);
        beine.setzeZurueck(f);
      }
    } else if (z.zustand === 'reitet') {
      lesePferd();
      sitzImSattel(dt);
      beine.sitze(dt, sitz);
      folgePferd();
      z.anteil = 1;
      if (!pz.springt && (z.nachSprung || (z.willAbsteigen && pz.tempo <= AU.tempoMax))) {
        const e = steigeAb();
        if (e === 'sprung') ereignis = 'absprung';
        else if (e && e !== 'ok' && e !== 'haelt') ereignis = `absteigen-${e}`;
      }
    }
    return ereignis;
  }

  // Zu Fuß: Die Figur läuft nicht durch das Pferd hindurch
  function stossAb(heran = false) {
    if (z.zustand !== 'frei' && !heran) return;
    // (Mega-Auftrag 4.2: Summe der Kollisionsradien ohne Überlappung; vorher 8 cm darunter)
    const fx = Math.sin(pz.gier), fz = Math.cos(pz.gier), abstand = P.radius + F.radius;
    if (Math.abs(f.pos.y - pz.pos.y) > 1.6) return;
    for (const ab of [P.kreisAbstand, 0, -P.kreisAbstand]) {
      const dx = f.pos.x - (pz.pos.x + fx * ab), dz = f.pos.z - (pz.pos.z + fz * ab), d = hyp(dx, dz);
      if (d < abstand && d > 1e-4) { f.pos.x += (dx / d) * (abstand - d); f.pos.z += (dz / d) * (abstand - d); }
    }
  }

  // Direkt in den Sattel setzen (geladener Spielstand) oder absetzen
  function setze(reitet) {
    z.willAbsteigen = false; z.nachSprung = false;
    if (reitet) {
      z.zustand = 'reitet'; z.anteil = 1;
      pferd.animation.setzeZurueck(pz);
      lesePferd(); z.sitzY = sattel.y;
      sitzImSattel(0.016); beine.sitze(1, sitz); folgePferd();
    } else { z.zustand = 'frei'; z.anteil = 0; }
  }

  return { zustand: z, pruefeAufsitzen, sitzeAuf, steigeAb, aktualisiere, stossAb, setze, sitz, setzeZuegelHand(fn) { zuegelHand = fn; }, fuehrLaenge, fuehrEnden, zeichneZuegel };
}
