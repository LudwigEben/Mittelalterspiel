// Figuren (Experiment, Etappe E10): Stoffstruktur der Figuren je Grafikstufe (auf „einfach“ ohne Texturen),
// Mantel der Spielfigur in Bewegung (Lauf, Ritt, Wind) und Kinder, die am Tag unter der Linde Fangen spielen.
import { setzeStoff, stoffZustand } from '../figur/gestalt.js';

export default {
  id: 'figuren', reihenfolge: 60,
  erzeuge(K) {
    const C = K.CONFIG.figuren, M = K.DORF.mitte, B = K.CONFIG.bewohner;
    let zeit = 0, schwung = 0, anzahl = C.anzahl.mittel, sicht = C.sicht.mittel;
    let saat = 4711;
    const zufall = () => { saat = (saat * 16807) % 2147483647; return saat / 2147483647; };
    const winkelDiff = (a, b) => { let d = (b - a) % (Math.PI * 2); if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2; return d; };

    // --- Mantel: schwingt an der Schulterlinie nach hinten, je schneller die Figur ist; im Wind flattert er ---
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

    // --- Kinder ---
    const kinder = C.kinder.map((d, nr) => {
      const modell = K.bewohner.baueFigur({ ...d, kind: true });
      modell.wurzel.visible = false;
      K.bewohner.gruppe.add(modell.wurzel);
      return { id: d.id, nr, modell, x: M.x + C.spielplatz.x + nr * 1.4 - 1.4, z: M.z + C.spielplatz.z + (nr % 2) * 1.2, y: 0, gier: nr * 2, phase: nr, ziel: null, pause: nr * 0.7, tempo: 0, sichtbar: false };
    });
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
        if (fort && Math.hypot(x - fort.x, z - fort.z) < 3 && i < 7) continue;        // weg vom Fänger
        return { x, z };
      }
      return { x: k.x, z: k.z };
    }
    function laufe(k, p, tempo, dt) {
      const dx = p.x - k.x, dz = p.z - k.z, d = Math.hypot(dx, dz);
      if (d < 0.25) return true;
      let vx = dx / d, vz = dz / d;
      // Steht die Figur im Weg, weicht das Kind seitlich aus
      const fx = K.f.pos.x - k.x, fz = K.f.pos.z - k.z, fd = Math.hypot(fx, fz);
      if (fd < 1.3 && fx * vx + fz * vz > 0) { const s = Math.sign(vx * fz - vz * fx) || 1, qx = vz * s, qz = -vx * s; vx += qx; vz += qz; const n = Math.hypot(vx, vz) || 1; vx /= n; vz /= n; }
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
      const f = K.f.pos, nah = Math.hypot(f.x - M.x, f.z - M.z) < K.CONFIG.dorf.aktivRadius, da = nah && draussen();
      for (const k of kinder) {
        const an = da && k.nr < anzahl && Math.hypot(f.x - k.x, f.z - k.z) < sicht;
        if (an !== k.sichtbar) { k.sichtbar = an; k.modell.wurzel.visible = an; }
        if (!an) continue;
        K.bewohner.setzeSchatten(k.modell, (f.x - k.x) ** 2 + (f.z - k.z) ** 2 < B.schattenWeite ** 2);
        k.tempo = 0; k.pause -= dt;
        const jagt = k.nr === faenger, opfer = kinder[0].nr === faenger ? kinder[1] : kinder[0];
        if (k.pause <= 0) {
          if (jagt && opfer.sichtbar) {
            // Fangen: Wer gefangen ist, wird zum Fänger und wartet einen Augenblick
            if (laufe(k, opfer, C.tempoFaenger, dt) || Math.hypot(opfer.x - k.x, opfer.z - k.z) < C.fangAbstand) { faenger = opfer.nr; opfer.pause = 1.6; opfer.ziel = null; k.ziel = neuerPunkt(k, opfer); k.pause = 0.3; }
          } else {
            if (!k.ziel) k.ziel = neuerPunkt(k, k.nr < 2 ? kinder[faenger] : null);
            if (laufe(k, k.ziel, k.nr < 2 ? C.tempo : C.tempoBummeln, dt)) { k.ziel = null; if (k.nr >= 2 || zufall() < 0.3) k.pause = C.pauseSek[0] + (C.pauseSek[1] - C.pauseSek[0]) * zufall(); }
          }
        } else if (jagt) k.gier += winkelDiff(k.gier, Math.atan2(opfer.x - k.x, opfer.z - k.z)) * (1 - Math.exp(-dt * 5));
        // Darstellung
        const m = k.modell, geht = k.tempo > 0.1;
        k.phase += dt * (geht ? 4 + k.tempo * 3.2 : 1.2);
        k.y = K.gelaende.hoehe(k.x, k.z);
        K.bewohner.stelleBeine(m, k.phase, geht, false);
        const s = Math.sin(k.phase);
        m.arme.forEach((a, i) => { const ziel = geht ? (i ? 1 : -1) * s * 0.7 : 0.05 * Math.sin(k.phase + i); a.rotation.x += (ziel - a.rotation.x) * (1 - Math.exp(-dt * 10)); });
        m.koerper.position.y = geht ? Math.abs(s) * 0.04 : 0;
        m.koerper.rotation.x = geht ? 0.12 : 0;
        m.wurzel.position.set(k.x, k.y, k.z); m.wurzel.rotation.y = k.gier;
      }
    }

    return {
      schritt(dt, lage) { zeit += dt; bewegeMantel(dt, lage); bewegeKinder(dt); },
      qualitaet(q, name) { setzeStoff((q.texturen ?? 1024) > 0); anzahl = C.anzahl[name] ?? 3; sicht = C.sicht[name] ?? 90; },
      neu() { faenger = 1; saat = 4711; kinder.forEach((k) => { k.ziel = null; k.pause = k.nr * 0.7; }); },
      kinder,
      get zustand() { return { stoff: stoffZustand(), faenger, kinder: kinder.map((k) => ({ id: k.id, sichtbar: k.sichtbar, x: k.x, z: k.z, tempo: k.tempo })), mantel: schwung }; },
    };
  },
};
