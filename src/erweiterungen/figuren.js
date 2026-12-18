// Figuren (Experiment, Etappe E10): Stoffstruktur der Figuren je Grafikstufe (auf „einfach“ ohne Texturen),
// Mantel der Spielfigur in Bewegung (Lauf, Ritt, Wind) und Kinder, die am Tag unter der Linde Fangen spielen.
import * as THREE from 'three';
import { setzeStoff, stoffZustand } from '../figur/gestalt.js';
import { erzeugeTuch } from '../figur/tuch.js';
import { hyp } from '../kern/mathe.js';
import { KINDER, KINDERLAGE } from '../daten/kinder.js';

export default {
  id: 'figuren', reihenfolge: 60,
  erzeuge(K) {
    const C = K.CONFIG.figuren, M = K.DORF.mitte, B = K.CONFIG.bewohner;
    let zeit = 0, schwung = 0, anzahl = C.anzahl.mittel, sicht = C.sicht.mittel;
    let saat = 4711;
    const zufall = () => { saat = (saat * 16807) % 2147483647; return saat / 2147483647; };
    const winkelDiff = (a, b) => { let d = (b - a) % (Math.PI * 2); if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2; return d; };

    // --- Mantel: schwingt an der Schulterlinie nach hinten, je schneller die Figur ist; im Wind flattert er ---
    // Etappe F6: Auf „hoch“, „mittel“ und „niedrig“ bewegt die Stoffsimulation Mantel und Rocksaum (src/figur/tuch.js);
    // auf „einfach“ schwingt der Mantel wie bisher als Ganzes
    let tuch = null, tuchFigur = null, stufeName = 'mittel';
    function bewegeTuch(dt, lage) {
      const fi = K.figur;
      if (!fi) return false;
      if (tuchFigur !== fi) { tuchFigur = fi; tuch = erzeugeTuch(fi, stufeName); }
      tuch.setzeStufe(stufeName);
      if (!tuch.zustand.an) return false;
      // (Stufe „einfach“: Das Tuch hängt in Ruheform und hält nur die Abstände, Mega-Auftrag 3.2)
      if (fi.mantel) { fi.mantel.rotation.x = 0; fi.mantel.scale.z = 1; }
      const wz = K.wetter.zustand, f = K.f, frei = K.reiten.zustand.zustand === 'frei' && !f.schwimmt;
      tuch.schritt(dt, { reitet: !!lage.reitet, amPferd: K.reiten.zustand.zustand !== 'frei', pferd: K.pferd.modell, pferdTempo: K.pferd.zustand.tempo || 0, drinnen: !!lage.drinnen, windStaerke: wz.windStaerke || 0, windRichtung: wz.windRichtung || 0, boden: frei ? K.gelaende.hoehe(f.pos.x, f.pos.z) : -1e3 });
      return true;
    }
    function bewegeMantel(dt, lage) {
      const mantel = K.figur && K.figur.mantel;
      if (!mantel) return;
      const Cm = C.mantel, f = K.f, wz = K.wetter.zustand;
      const tempo = lage.reitet ? K.pferd.zustand.tempo : f.schwimmt ? 0 : f.tempo || 0;
      const wind = lage.drinnen ? 0 : wz.windStaerke || 0;
      const ziel = Math.min(Cm.hoechstens, tempo * Cm.jeTempo) + wind * Cm.wind * (0.6 + 0.4 * Math.sin(zeit * 2.3) + 0.3 * Math.sin(zeit * 5.9));
      schwung += (ziel - schwung) * (1 - Math.exp(-dt * Cm.rate));
      mantel.rotation.x = schwung + (tempo > 0.5 ? Cm.schritt * Math.sin(zeit * (lage.reitet ? 9 : 11)) : 0);
      mantel.scale.z = 1 + schwung * 0.35;          // das Tuch bauscht sich
    }

    // --- Atmen und Blinzeln (Etappe F5): Brust und Schultern heben sich sacht (nach dem Sprint schneller und tiefer),
    // die Figur blinzelt in unregelmäßigen Abständen (auf „einfach“ nicht) ---
    let atemPhase = 0, blinzelIn = 3, lidZeit = -1, blinzeln = true, zufallB = 991;
    const zufallLid = () => { zufallB = (zufallB * 16807) % 2147483647; return zufallB / 2147483647; };
    function lebe(dt) {
      const fi = K.figur;
      if (!fi || !fi.schultergurt) return;
      const T = K.CONFIG.figurdetail.bewegung, f = K.f;
      const muede = f.ausdauerMax > 0 ? 1 - f.ausdauer / f.ausdauerMax : 0;
      atemPhase += dt * T.atemRate * (1 + 1.2 * muede);
      const hub = T.atemHub * (1 + 0.5 * muede) * 0.5 * (1 - Math.cos(2 * Math.PI * atemPhase));
      fi.schultergurt.position.y = hub; fi.stoff.setzeAtem(hub);
      fi.atmen.hub = hub;
      if (!fi.lider) return;
      if (!blinzeln) { if (lidZeit >= 0) { fi.lider.setze(0); lidZeit = -1; } return; }
      if (lidZeit < 0) { blinzelIn -= dt; if (blinzelIn <= 0) lidZeit = 0; }
      if (lidZeit >= 0) {
        lidZeit += dt;
        const d = T.lidschlagSek, t = lidZeit < d / 2 ? lidZeit / (d / 2) : 1 - (lidZeit - d / 2) / (d / 2);
        fi.lider.setze(Math.max(0, Math.min(1, t)));
        if (lidZeit >= d) { fi.lider.setze(0); lidZeit = -1; blinzelIn = T.blinzelnSek[0] + (T.blinzelnSek[1] - T.blinzelnSek[0]) * zufallLid(); }
      }
    }

    // --- Kinder ---
    const kinder = C.kinder.map((d, nr) => {
      const modell = K.bewohner.baueFigur({ ...d, kind: true });
      modell.wurzel.visible = false;
      K.bewohner.gruppe.add(modell.wurzel);
      const k = { id: d.id, nr, modell, x: M.x + C.spielplatz.x + nr * 1.4 - 1.4, z: M.z + C.spielplatz.z + (nr % 2) * 1.2, y: 0, gier: nr * 2, phase: nr, ziel: null, pause: nr * 0.7, tempo: 0, sichtbar: false,
        // (Etappe M3: ansprechbar wie die Bewohner; pos und blasenHoehe für die Sprechblase, haelt: steht und hört zu)
        pos: new THREE.Vector3(), haelt: 0, angesprochen: 0, satz: nr, name: KINDER[d.id] ? KINDER[d.id].name : 'Kind', rolle: 'kind', blasenHoehe: 1.95 * modell.wurzel.scale.x + 0.08, geste: null };
      k.ziel_ = K.interaktion.fuegeZielHinzu({ art: 'kind', id: d.id, x: k.x, y: 0, z: k.z, r: C.ansprechWeite, bewohner: k, aktiv: false });
      return k;
    });
    // Ansprechen: ein Satz nach Lage und Eigenart; das Kind bleibt kurz stehen und schaut zur Figur
    let lageNr = 0;
    function sprichKind(k) {
      const D = KINDER[k.id], reitet = K.reiten.zustand.zustand === 'reitet';
      let text;
      // (Etappe M8: mehr Abwechslung: Sätze zur Jahreszeit und zu dem, was die Figur bei sich hat)
      const jz = K.jahr.werte.jahreszeit, sachen = K.inventar.zustand.sachen, lage = (l) => l[(lageNr >> 1) % l.length];
      if (reitet && (lageNr++ % 2 === 0)) text = KINDERLAGE.reitet[(lageNr >> 1) % KINDERLAGE.reitet.length];
      else if (k.nr === faenger && kinder.some((o) => o !== k && o.sichtbar) && k.satz % 3 === 0) { text = KINDERLAGE.faenger[k.satz % 2]; k.satz++; }
      else if (KINDERLAGE.fackel && K.fackel.zustand.an && lageNr++ % 3 === 0) text = lage(KINDERLAGE.fackel);
      else if (KINDERLAGE.fisch && (sachen.fisch || sachen.bratfisch) && lageNr++ % 3 === 0) text = lage(KINDERLAGE.fisch);
      else if (KINDERLAGE[jz] && (k.satz + k.nr) % 3 === 0) { text = KINDERLAGE[jz][(k.satz++ >> 0) % KINDERLAGE[jz].length]; }
      else text = D ? D.saetze[k.satz++ % D.saetze.length] : '…';
      K.bewohner.sage(k, text);
      k.haelt = Math.max(k.haelt, C.zuhoerenSek);
      K.ereignisse.melde('gesprochen', { bewohner: k, kind: true });
      return text;
    }
    K.interaktion.registriere('kind', {
      symbol: 'sprechen', text: () => 'Ansprechen', naehe: 1.1,
      ablauf(c) { sprichKind(c.ziel.bewohner); return true; },
    });
    // Die Figur läuft nicht durch Kinder hindurch (Etappe M3): Sie wird sanft zur Seite geschoben
    function stosseKinder(p, y) {
      for (const k of kinder) {
        if (!k.sichtbar || Math.abs(k.y - y) > 1.2) continue;
        // (Mega-Auftrag 4.4: auch zu Kindern mindestens der Personenabstand)
        const dx = p.x - k.x, dz = p.z - k.z, d = hyp(dx, dz), r = Math.max(K.CONFIG.bewohner.personenAbstand, C.radius + K.CONFIG.figur.radius);
        if (d >= r || d < 1e-4) continue;
        const nx = p.x + (dx / d) * (r - d), nz = p.z + (dz / d) * (r - d);
        if (!K.physik.blockiert(nx, nz, y, 0.1)) { p.x = nx; p.z = nz; }
      }
    }
    let faenger = 1;                                 // Nummer des Kinds, das gerade fängt
    const draussen = () => {
      const u = ((K.tageslauf.zustand.stunden % 24) + 24) % 24, wz = K.wetter.zustand;
      return u >= C.tagVon && u <= C.tagBis && (wz.regenfall || 0) < C.regenHeim && (wz.schneefall || 0) < C.regenHeim;
    };
    function neuerPunkt(k, fort = null) {
      const S = C.spielplatz;
      for (let i = 0; i < 10; i++) {
        const w = zufall() * Math.PI * 2, r = Math.sqrt(zufall()) * S.radius, x = M.x + S.x + Math.sin(w) * r, z = M.z + S.z + Math.cos(w) * r;
        if (K.physik.blockiert(x, z, K.gelaende.hoehe(x, z), B.radius)) continue;
        if (fort && hyp(x - fort.x, z - fort.z) < 3 && i < 7) continue;        // weg vom Fänger
        return { x, z };
      }
      return { x: k.x, z: k.z };
    }
    function laufe(k, p, tempo, dt) {
      const dx = p.x - k.x, dz = p.z - k.z, d = hyp(dx, dz);
      if (d < 0.25) return true;
      let vx = dx / d, vz = dz / d;
      // Steht die Figur im Weg, weicht das Kind seitlich aus
      const fx = K.f.pos.x - k.x, fz = K.f.pos.z - k.z, fd = hyp(fx, fz);
      if (fd < 1.3 && fx * vx + fz * vz > 0) { const s = Math.sign(vx * fz - vz * fx) || 1, qx = vz * s, qz = -vx * s; vx += qx; vz += qz; const n = hyp(vx, vz) || 1; vx /= n; vz /= n; }
      const weg = Math.min(d, tempo * dt), nx = k.x + vx * weg, nz = k.z + vz * weg, r = B.radius * 0.7;
      if (!K.physik.blockiert(nx, nz, k.y, r)) { k.x = nx; k.z = nz; }
      else if (!K.physik.blockiert(nx, k.z, k.y, r)) k.x = nx;
      else if (!K.physik.blockiert(k.x, nz, k.y, r)) k.z = nz;
      else return true;                              // festgelaufen: neues Ziel
      k.gier += winkelDiff(k.gier, Math.atan2(vx, vz)) * (1 - Math.exp(-dt * 9));
      k.tempo = tempo;
      return false;
    }
    function bewegeKinder(dt) {
      const f = K.f.pos, nah = hyp(f.x - M.x, f.z - M.z) < K.CONFIG.dorf.aktivRadius, da = nah && draussen();
      for (const k of kinder) {
        const an = da && k.nr < anzahl && hyp(f.x - k.x, f.z - k.z) < sicht;
        if (an !== k.sichtbar) { k.sichtbar = an; k.modell.wurzel.visible = an; k.ziel_.aktiv = an; }
        if (!an) continue;
        K.bewohner.setzeSchatten(k.modell, (f.x - k.x) ** 2 + (f.z - k.z) ** 2 < B.schattenWeite ** 2);
        k.tempo = 0; k.pause -= dt; k.haelt = Math.max(0, k.haelt - dt); k.angesprochen = Math.max(0, k.angesprochen - dt);
        const jagt = k.nr === faenger, opfer = kinder[0].nr === faenger ? kinder[1] : kinder[0];
        // (Etappe M8: Ein Spiel mit der Figur lenkt das Kind; lenkung(k, dt) liefert { x, z, tempo } oder { blick } oder null)
        const L = k.lenkung ? k.lenkung(k, dt) : null;
        if (L) {
          if (L.x !== undefined && laufe(k, L, L.tempo || C.tempo, dt)) k.tempo = 0;
          if (L.blick !== undefined && k.tempo < 0.1) k.gier += winkelDiff(k.gier, L.blick) * (1 - Math.exp(-dt * 6));
        } else if (k.haelt > 0) {
          // angesprochen (oder bei einer Geste): stehen bleiben und zur Figur schauen
          k.gier += winkelDiff(k.gier, Math.atan2(f.x - k.x, f.z - k.z)) * (1 - Math.exp(-dt * 6));
        } else if (k.pause <= 0) {
          if (jagt && opfer.sichtbar && !opfer.lenkung) {
            // Fangen: Wer gefangen ist, wird zum Fänger und wartet einen Augenblick
            if (laufe(k, opfer, C.tempoFaenger, dt) || hyp(opfer.x - k.x, opfer.z - k.z) < C.fangAbstand) { faenger = opfer.nr; opfer.pause = 1.6; opfer.ziel = null; k.ziel = neuerPunkt(k, opfer); k.pause = 0.3; }
          } else {
            if (!k.ziel) k.ziel = neuerPunkt(k, k.nr < 2 ? kinder[faenger] : null);
            if (laufe(k, k.ziel, k.nr < 2 ? C.tempo : C.tempoBummeln, dt)) { k.ziel = null; if (k.nr >= 2 || zufall() < 0.3) k.pause = C.pauseSek[0] + (C.pauseSek[1] - C.pauseSek[0]) * zufall(); }
          }
        } else if (jagt) k.gier += winkelDiff(k.gier, Math.atan2(opfer.x - k.x, opfer.z - k.z)) * (1 - Math.exp(-dt * 5));
        // Darstellung
        const m = k.modell, geht = k.tempo > 0.1;
        const vorher = Math.floor(k.phase / Math.PI);
        k.phase += dt * (geht ? 4 + k.tempo * 3.2 : 1.2);
        k.y = K.gelaende.hoehe(k.x, k.z);
        // (Etappe M3: Spuren im Schnee, Matsch und Sand, kleiner als die der Erwachsenen)
        if (geht && Math.floor(k.phase / Math.PI) !== vorher && hyp(f.x - k.x, f.z - k.z) < K.CONFIG.spuren.leuteWeite) {
          const seite = Math.floor(k.phase / Math.PI) % 2 ? 1 : -1, sk = m.wurzel.scale.x, c = Math.cos(k.gier), sn = Math.sin(k.gier);
          const px = k.x + c * seite * 0.1 * sk, pz = k.z - sn * seite * 0.1 * sk;
          K.spuren.melde({ art: 'leute', x: px, y: K.gelaende.hoehe(px, pz), z: pz, gier: k.gier, seite, untergrund: K.gelaende.untergrund(px, pz), groesse: sk * 1.05, zeit: K.tageslauf.zustand.stunden });
        }
        K.bewohner.stelleBeine(m, k.phase, geht, false);
        const s = Math.sin(k.phase);
        // (eine Geste, etwa der Händedruck, bestimmt die Arme selbst: K.erweiterungen.aktionen)
        if (!k.geste) m.arme.forEach((a, i) => { const ziel = geht ? (i ? 1 : -1) * s * 0.7 : 0.05 * Math.sin(k.phase + i); a.rotation.x += (ziel - a.rotation.x) * (1 - Math.exp(-dt * 10)); });
        m.koerper.position.y = geht ? Math.abs(s) * 0.04 : 0;
        m.koerper.rotation.x = geht ? 0.12 : 0;
        m.wurzel.position.set(k.x, k.y, k.z); m.wurzel.rotation.y = k.gier;
        k.pos.set(k.x, k.y, k.z); k.ziel_.x = k.x; k.ziel_.y = k.y; k.ziel_.z = k.z;
      }
      // Wer zu nahe kommt, wird sanft zur Seite geschoben (nur zu Fuß und ohne laufenden Ablauf)
      if (K.reiten.zustand.zustand === 'frei' && !K.interaktion.aktiv) stosseKinder(K.f.pos, K.f.pos.y);
    }

    return {
      schritt(dt, lage) { zeit += dt; if (!bewegeTuch(dt, lage)) bewegeMantel(dt, lage); lebe(dt); bewegeKinder(dt); },
      qualitaet(q, name) { setzeStoff((q.texturen ?? 1024) > 0); anzahl = C.anzahl[name] ?? 3; sicht = C.sicht[name] ?? 90; blinzeln = name !== 'einfach'; stufeName = name; },
      get tuch() { return tuch; },
      neu() { faenger = 1; saat = 4711; kinder.forEach((k) => { k.ziel = null; k.pause = k.nr * 0.7; k.haelt = 0; }); },
      kinder, sprichKind,
      get zustand() { return { stoff: stoffZustand(), faenger, kinder: kinder.map((k) => ({ id: k.id, sichtbar: k.sichtbar, x: k.x, z: k.z, tempo: k.tempo })), mantel: schwung, blinzeln, lid: lidZeit }; },
    };
  },
};
