// Reiten: Auf- und Absitzen, Sitz der Figur im Sattel, Abstand der Figur zum Pferd zu Fuß.
// Kampf vom Pferd, Pflege und Ausrüstung folgen in Stufe 8.
import * as THREE from 'three';
import { CONFIG } from '../config.js';
import { klemme, mische, glattstufe, winkelDiff } from '../kern/rauschen.js';

export function erzeugeReiten({ figur, beine, figurbewegung, pferd, gelaende, physik }) {
  const P = CONFIG.pferd, AU = P.aufsitzen, F = CONFIG.figur, MF = figur.masse, MP = pferd.modell.masse;
  const f = figurbewegung.zustand, pz = pferd.bewegung.zustand;
  const z = {
    zustand: 'frei',        // 'frei' | 'aufsitzen' | 'reitet' | 'absitzen'
    anteil: 0,              // 0 zu Fuß … 1 im Sattel (für die Kamera)
    seite: 1,               // Seite des Pferdes, von der auf- oder abgestiegen wird (+1 links)
    sitzY: 0,               // Höhe des Beckens im Sattel (folgt dem Pferd leicht gefedert)
    willAbsteigen: false,   // Absteigen verlangt, das Pferd hält zuerst an
  };
  let t = 0, dauerHeran = 0.3, schritte = 1;   // Herantreten: Dauer (s) und Zahl der Schritte
  const start = { huefte: new THREE.Vector3(), gier: 0, fuss: [new THREE.Vector3(), new THREE.Vector3()] };
  const sattel = new THREE.Vector3(), seitlich = new THREE.Vector3(), v = new THREE.Vector3();
  const buegel = [new THREE.Vector3(), new THREE.Vector3()];
  const sitz = { x: 0, y: 0, z: 0, gier: 0, neigung: 0, spreiz: 1, arm: 0, wippen: 0, fuss: [{ x: 0, y: 0, z: 0, neigung: 0 }, { x: 0, y: 0, z: 0, neigung: 0 }] };
  const weich = (u) => u * u * (3 - 2 * u);

  const links = (aus) => aus.set(Math.cos(pz.gier), 0, -Math.sin(pz.gier));
  // Standpunkt neben dem Pferd (auf dem Boden)
  function nebenPferd(seite, aus) {
    links(aus).multiplyScalar(seite * AU.seitenAbstand).add(pz.pos);
    aus.y = physik.bodenhoehe(aus.x, aus.z, pz.pos.y + 0.5);
    return aus;
  }
  function standFrei(p) {
    return !physik.blockiert(p.x, p.z, p.y, 0.25) && gelaende.wassertiefe(p.x, p.z) < CONFIG.wasser.schwimmTiefe - 0.2
      && Math.abs(p.y - pz.pos.y) < 0.6 && Math.abs(p.x) < gelaende.daten.begehbar && Math.abs(p.z) < gelaende.daten.begehbar;
  }

  // Kann die Figur jetzt aufsitzen? nah: in Reichweite; ok: erlaubt; grund: warum nicht
  const g = { x: 0, z: 0 };
  function pruefeAufsitzen() {
    const nah = z.zustand === 'frei' && Math.hypot(f.pos.x - pz.pos.x, f.pos.z - pz.pos.z) <= AU.abstand && Math.abs(f.pos.y - pz.pos.y) < 1.2;
    if (!nah) return { nah: false, ok: false, grund: null };
    if (f.schwimmt || f.sinkt || gelaende.wassertiefe(pz.pos.x, pz.pos.z) > AU.wasserMax || gelaende.wassertiefe(f.pos.x, f.pos.z) > AU.wasserMax + 0.2) return { nah, ok: false, grund: 'wasser' };
    gelaende.gefaelle(pz.pos.x, pz.pos.z, g);
    if (Math.hypot(g.x, g.z) > AU.neigungMax) return { nah, ok: false, grund: 'steil' };
    if (!f.amBoden || f.klettert || pz.tempo > AU.tempoMax || pz.springt) return { nah, ok: false, grund: null };
    return { nah, ok: true, grund: null };
  }

  function sitzeAuf() {
    if (!pruefeAufsitzen().ok) return false;
    // von der Seite, auf der die Figur steht
    links(v);
    z.seite = (f.pos.x - pz.pos.x) * v.x + (f.pos.z - pz.pos.z) * v.z >= 0 ? 1 : -1;
    start.huefte.set(f.pos.x, beine.hueftY, f.pos.z);
    start.gier = f.gier;
    beine.fuesse.forEach((fu, i) => start.fuss[i].copy(fu.pos));
    // Je weiter die Figur vom Pferd entfernt steht, desto mehr Schritte braucht sie bis zum Sattel
    nebenPferd(z.seite, seitlich);
    const weg = Math.hypot(seitlich.x - f.pos.x, seitlich.z - f.pos.z);
    schritte = Math.max(1, Math.round(weg / AU.schrittweite));
    dauerHeran = klemme(weg / AU.geheTempo, 0.25, 1.4);
    z.zustand = 'aufsitzen'; t = 0;
    return true;
  }

  // Absteigen: 'ok' | 'haelt' (das Pferd hält erst an) | 'wasser' | 'eng'
  function steigeAb() {
    if (z.zustand !== 'reitet') return null;
    if (pz.schwimmt) return 'wasser';
    if (pz.tempo > AU.tempoMax || pz.springt) { z.willAbsteigen = true; return 'haelt'; }
    for (const seite of [1, -1]) {
      if (standFrei(nebenPferd(seite, seitlich))) { z.seite = seite; z.zustand = 'absitzen'; z.willAbsteigen = false; t = 0; return 'ok'; }
    }
    z.willAbsteigen = false;
    return 'eng';
  }

  // Sattel und Steigbügel in Weltkoordinaten
  function lesePferd() {
    pferd.animation.punkt(MP.sattel, sattel);
    pferd.animation.punkt(MP.buegel[0], buegel[0]);
    pferd.animation.punkt(MP.buegel[1], buegel[1]);
  }
  function sitzImSattel(dt) {
    z.sitzY += (sattel.y - z.sitzY) * (1 - Math.exp(-dt * 26));
    if (Math.abs(sattel.y - z.sitzY) > 0.12) z.sitzY = sattel.y - Math.sign(sattel.y - z.sitzY) * 0.12;
    const galopp = pferd.animation.galoppAnteil, trab = klemme((pz.tempo - P.schritt) / (P.trab - P.schritt), 0, 1) * (1 - galopp);
    sitz.x = sattel.x; sitz.y = z.sitzY; sitz.z = sattel.z; sitz.gier = pz.gier;
    sitz.neigung = 0.04 + 0.1 * trab + 0.3 * galopp + (pz.springt ? 0.3 * Math.sin(Math.PI * pz.sprungAnteil) : 0) - pz.neigung * 0.3;
    sitz.spreiz = 1.9; sitz.arm = 1;
    sitz.wippen = klemme(pferd.animation.wippen * 2.2, -0.2, 0.2);
    for (let i = 0; i < 2; i++) { sitz.fuss[i].x = buegel[i].x; sitz.fuss[i].y = buegel[i].y + MF.knoechel; sitz.fuss[i].z = buegel[i].z; sitz.fuss[i].neigung = -0.12; }
  }

  // Verlauf des Auf- (u: 0 → 1) und Absitzens (u: 1 → a): erst neben das Pferd treten, dann in den Sattel schwingen
  const A_TEIL = 0.34;
  function uebergang(u, dt) {
    lesePferd();
    nebenPferd(z.seite, seitlich);
    const stehHuefte = seitlich.y + MF.huefte;
    const erster = z.seite > 0 ? 0 : 1;                       // der dem Pferd abgewandte Fuß steigt zuerst in den Bügel
    if (u <= A_TEIL) {
      // herantreten
      const w = mische(u / A_TEIL, weich(u / A_TEIL), 0.5);
      sitz.x = mische(start.huefte.x, seitlich.x, w); sitz.z = mische(start.huefte.z, seitlich.z, w);
      sitz.y = mische(start.huefte.y, stehHuefte, w);
      sitz.gier = start.gier + winkelDiff(start.gier, pz.gier) * w;
      sitz.neigung = 0; sitz.spreiz = 1; sitz.arm = 0; sitz.wippen = 0;
      for (let i = 0; i < 2; i++) {
        // die Füße gehen abwechselnd in kleinen Schritten mit
        const kk = klemme((u / A_TEIL) * schritte - i * 0.5, 0, schritte), ganz = Math.floor(kk), br = weich(klemme((kk - ganz) * 2, 0, 1));
        const s = Math.min(1, (ganz + br) / schritte), heben = Math.sin(Math.PI * br);
        const seiteFuss = i === 0 ? 1 : -1;
        const zx = seitlich.x + Math.cos(pz.gier) * seiteFuss * CONFIG.beine.standbreite, zz = seitlich.z - Math.sin(pz.gier) * seiteFuss * CONFIG.beine.standbreite;
        const zy = physik.bodenhoehe(zx, zz, seitlich.y + 0.4) + MF.knoechel;
        sitz.fuss[i].x = mische(start.fuss[i].x, zx, s); sitz.fuss[i].z = mische(start.fuss[i].z, zz, s);
        sitz.fuss[i].y = mische(start.fuss[i].y, zy, s) + 0.06 * heben; sitz.fuss[i].neigung = 0;
      }
    } else {
      // in den Sattel schwingen
      const w = (u - A_TEIL) / (1 - A_TEIL), ww = weich(w);
      sitz.x = mische(seitlich.x, sattel.x, ww); sitz.z = mische(seitlich.z, sattel.z, ww);
      sitz.y = mische(stehHuefte, sattel.y, ww) + 0.2 * Math.sin(Math.PI * w);
      sitz.gier = pz.gier;
      sitz.neigung = 0.4 * Math.sin(Math.PI * w); sitz.spreiz = mische(1, 1.9, ww); sitz.arm = ww; sitz.wippen = 0;
      for (let i = 0; i < 2; i++) {
        const seiteFuss = i === 0 ? 1 : -1;
        const bx = seitlich.x + Math.cos(pz.gier) * seiteFuss * CONFIG.beine.standbreite, bz = seitlich.z - Math.sin(pz.gier) * seiteFuss * CONFIG.beine.standbreite;
        const by = physik.bodenhoehe(bx, bz, seitlich.y + 0.4) + MF.knoechel;
        const zy = buegel[i].y + MF.knoechel;
        if (i === erster) {
          // erster Fuß in den Bügel auf der Aufsitzseite
          const s = weich(klemme(w / 0.45, 0, 1));
          sitz.fuss[i].x = mische(bx, buegel[i].x, s); sitz.fuss[i].z = mische(bz, buegel[i].z, s);
          sitz.fuss[i].y = mische(by, zy, s) + 0.1 * Math.sin(Math.PI * s);
        } else {
          // das andere Bein schwingt hinter dem Sattel über den Pferderücken
          const s = weich(klemme((w - 0.3) / 0.7, 0, 1));
          const hx = sattel.x - Math.sin(pz.gier) * 0.45, hz = sattel.z - Math.cos(pz.gier) * 0.45, hy = sattel.y + 0.42;
          const a = (1 - s) * (1 - s), b = 2 * s * (1 - s), c = s * s;
          sitz.fuss[i].x = a * bx + b * hx + c * buegel[i].x; sitz.fuss[i].z = a * bz + b * hz + c * buegel[i].z;
          sitz.fuss[i].y = a * by + b * (hy * 2 - (by + zy) / 2) + c * zy;
        }
        sitz.fuss[i].neigung = -0.12 * ww;
      }
      z.sitzY = sitz.y;
    }
    z.anteil = glattstufe(A_TEIL * 0.5, 1, u);
    beine.sitze(dt, sitz);
  }

  // Figur dem Pferd nachführen (für Kamera, Speichern und Anzeige)
  function folgePferd() {
    f.pos.set(pz.pos.x, pz.pos.y, pz.pos.z);
    f.sichtY = pz.pos.y + pz.sprungY;
    f.gier = pz.gier; f.tempo = pz.tempo; f.rx = Math.sin(pz.gier); f.rz = Math.cos(pz.gier);
    f.geschw.set(0, 0, 0);
    f.amBoden = !pz.springt && !pz.schwimmt; f.schwimmt = false; f.sinkt = false; f.duck = 0; f.schwimmAnteil = 0;
    f.schleicht = false; f.laeuft = false; f.sprintet = false; f.gang = 'reiten'; f.wattiefe = 0; f.gesperrt = pz.gesperrt;
  }

  // Aufruf je Bild nach der Bewegung des Pferdes und (zu Fuß) der Figur. Liefert ein Ereignis oder null:
  // 'aufgesessen' | 'abgestiegen'
  function aktualisiere(dt) {
    let ereignis = null;
    if (z.zustand === 'aufsitzen') {
      // erst herantreten (Dauer nach Entfernung), dann in den Sattel schwingen
      t += dt;
      const u = t < dauerHeran ? A_TEIL * t / dauerHeran : A_TEIL + (1 - A_TEIL) * (t - dauerHeran) / AU.dauer;
      uebergang(Math.min(1, u), dt);
      f.pos.set(sitz.x, f.pos.y, sitz.z); f.tempo = 0;
      if (u >= 1) { z.zustand = 'reitet'; z.anteil = 1; ereignis = 'aufgesessen'; folgePferd(); }
    } else if (z.zustand === 'absitzen') {
      t += dt / AU.absitzDauer;
      const u = mische(1, A_TEIL, Math.min(1, t));
      uebergang(u, dt);
      z.anteil = 1 - Math.min(1, t);
      if (t >= 1) {
        z.zustand = 'frei'; z.anteil = 0; ereignis = 'abgestiegen';
        nebenPferd(z.seite, seitlich);
        figurbewegung.setze(seitlich.x, seitlich.z, pz.gier);
        beine.setzeZurueck(f);
      }
    } else if (z.zustand === 'reitet') {
      lesePferd();
      sitzImSattel(dt);
      beine.sitze(dt, sitz);
      folgePferd();
      z.anteil = 1;
      if (z.willAbsteigen && pz.tempo <= AU.tempoMax && !pz.springt) { const e = steigeAb(); if (e && e !== 'ok' && e !== 'haelt') ereignis = `absteigen-${e}`; }
    }
    return ereignis;
  }

  // Zu Fuß: Die Figur läuft nicht durch das Pferd hindurch
  function stossAb() {
    if (z.zustand !== 'frei') return;
    const fx = Math.sin(pz.gier), fz = Math.cos(pz.gier), abstand = P.radius + F.radius - 0.08;
    if (Math.abs(f.pos.y - pz.pos.y) > 1.6) return;
    for (const ab of [P.kreisAbstand, 0, -P.kreisAbstand]) {
      const dx = f.pos.x - (pz.pos.x + fx * ab), dz = f.pos.z - (pz.pos.z + fz * ab), d = Math.hypot(dx, dz);
      if (d < abstand && d > 1e-4) { f.pos.x += (dx / d) * (abstand - d); f.pos.z += (dz / d) * (abstand - d); }
    }
  }

  // Direkt in den Sattel setzen (geladener Spielstand) oder absetzen
  function setze(reitet) {
    z.willAbsteigen = false;
    if (reitet) {
      z.zustand = 'reitet'; z.anteil = 1;
      pferd.animation.setzeZurueck(pz);
      lesePferd(); z.sitzY = sattel.y;
      sitzImSattel(0.016); beine.sitze(1, sitz); folgePferd();
    } else { z.zustand = 'frei'; z.anteil = 0; }
  }

  return { zustand: z, pruefeAufsitzen, sitzeAuf, steigeAb, aktualisiere, stossAb, setze, sitz };
}
