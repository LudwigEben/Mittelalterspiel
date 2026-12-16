// Dorfbewohner (Stufe 4a): einfache Platzhalterfiguren mit festen Abläufen (stehen, am Feuer sitzen, Wasser holen,
// schmieden, auf den Wegen gehen). Sie wenden den Kopf zur Figur, treten zur Seite und lassen sich ansprechen.
// Kein Dialogsystem, kein Handel, kein Schaden. Ihr Zustand wird nicht gespeichert.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { CONFIG } from '../config.js';

const HAUT = 0xd8a888;
const winkelDiff = (a, b) => { let d = (b - a) % (Math.PI * 2); if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2; return d; };

export function erzeugeBewohner(D, dorf, gelaende, physik, ereignis = () => {}) {
  const B = CONFIG.bewohner, M = D.mitte;
  const gruppe = new THREE.Group();
  gruppe.name = 'bewohner';
  const material = new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true });
  function farbig(geo, hex) {
    const f = new THREE.Color(hex), n = geo.attributes.position.count, a = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { a[i * 3] = f.r; a[i * 3 + 1] = f.g; a[i * 3 + 2] = f.b; }
    geo.setAttribute('color', new THREE.BufferAttribute(a, 3));
    return geo;
  }
  const walze = (r0, r1, h, y, hex, n = 7) => farbig(new THREE.CylinderGeometry(r0, r1, h, n).translate(0, y, 0), hex);
  const netz = (teile) => { const m = new THREE.Mesh(mergeGeometries(teile), material); m.castShadow = true; return m; };

  // Platzhalterfigur: Rumpf, Kopf, zwei Arme, zwei Beine mit Knie
  function baue(d) {
    const dunkel = new THREE.Color(d.kleid).multiplyScalar(0.72).getHex(), bein = d.frau ? dunkel : 0x4a4034;
    const wurzel = new THREE.Group(), koerper = new THREE.Group();
    wurzel.add(koerper);
    const rumpf = d.frau
      ? [walze(0.2, 0.34, 1.0, 0.62, d.kleid, 8), walze(0.17, 0.2, 0.36, 1.3, d.kleid, 8), walze(0.21, 0.21, 0.05, 1.0, dunkel, 8)]
      : [walze(0.19, 0.25, 0.84, 1.05, d.kleid, 8), walze(0.24, 0.24, 0.05, 1.0, 0x3a2c1e, 8)];
    koerper.add(netz(rumpf));
    const kopf = new THREE.Group();
    kopf.position.y = 1.5;
    const kopfTeile = [farbig(new THREE.SphereGeometry(0.105, 8, 6).translate(0, 0.13, 0), HAUT), walze(0.05, 0.06, 0.08, 0.02, HAUT, 6)];
    if (d.frau) kopfTeile.push(farbig(new THREE.SphereGeometry(0.12, 8, 6).scale(1, 1.05, 1).translate(0, 0.14, -0.025), d.haar), walze(0.1, 0.13, 0.16, 0.0, d.haar, 7));
    else kopfTeile.push(farbig(new THREE.SphereGeometry(0.112, 8, 6).scale(1, 0.8, 1).translate(0, 0.165, -0.02), d.haar));
    kopf.add(netz(kopfTeile)); koerper.add(kopf);
    const arme = [-1, 1].map((s) => {
      const a = new THREE.Group();
      a.position.set(s * 0.235, 1.42, 0);
      a.add(netz([walze(0.05, 0.042, 0.5, -0.25, dunkel, 6), farbig(new THREE.SphereGeometry(0.045, 6, 4).translate(0, -0.54, 0), HAUT)]));
      koerper.add(a);
      return a;
    });
    const beine = [-1, 1].map((s) => {
      const ober = new THREE.Group(), unter = new THREE.Group();
      ober.position.set(s * 0.1, 0.92, 0); unter.position.y = -0.46;
      ober.add(netz([walze(0.075, 0.06, 0.46, -0.23, bein, 6)]));
      unter.add(netz([walze(0.055, 0.045, 0.42, -0.21, bein, 6), farbig(new THREE.BoxGeometry(0.09, 0.07, 0.22).translate(0, -0.425, 0.05), 0x3a2c1e)]));
      ober.add(unter); koerper.add(ober);
      return { ober, unter };
    });
    wurzel.scale.setScalar(d.frau ? 0.95 : 1.02);
    return { wurzel, koerper, kopf, arme, beine };
  }

  const ort = (p) => ({ x: M.x + p[0], z: M.z + p[1] });
  const liste = D.bewohner.map((d, nr) => {
    const m = baue(d), r = d.routine;
    const b = {
      id: d.id, rolle: d.rolle, daten: d, modell: m, nr, pos: new THREE.Vector3(), gier: 0, zielGier: 0, tempo: 0, phase: nr * 1.7,
      art: r.art, zustand: 'ruhe', uhr: 1 + nr, weg: null, wegNr: 0, wegRichtung: 1, heim: null, ausweich: 0,
      haelt: 0, angesprochen: 0, satz: nr, kopfGier: 0, schlag: 0, sichtbar: true,
    };
    if (r.art === 'schmied') { const s = dorf.gebaeude.find((g) => g.art === 'schmiede'); b.heim = { x: s.stand.x, z: s.stand.z, gier: s.stand.gier }; b.amboss = s.amboss; }
    else if (r.art === 'sitzt') { const s = dorf.sitze.get(r.sitz); s.besetzt = true; b.heim = { x: s.sx, z: s.sz, gier: s.gier }; b.sitzY = s.sy; }
    else if (r.art === 'steht') b.heim = { x: M.x + r.x, z: M.z + r.z, gier: r.gier };
    else if (r.art === 'wasser') { b.weg = [ort(r.von), ort(r.zu)]; b.heim = { ...b.weg[0], gier: 0 }; }
    else { b.weg = r.punkte.map(ort); b.heim = { ...b.weg[0], gier: 0 }; }
    b.pos.set(b.heim.x, 0, b.heim.z); b.gier = b.zielGier = b.heim.gier;
    b.pos.y = r.art === 'sitzt' ? b.sitzY - 0.92 * m.wurzel.scale.y - 0.02 + 0.1 : gelaende.hoehe(b.pos.x, b.pos.z);
    if (r.art === 'schmied') {
      const hammer = new THREE.Mesh(mergeGeometries([farbig(new THREE.BoxGeometry(0.035, 0.3, 0.035).translate(0, -0.66, 0), 0x5a432e), farbig(new THREE.BoxGeometry(0.07, 0.08, 0.16).translate(0, -0.8, 0), 0x36363a)]), material);
      m.arme[0].add(hammer);
    } else if (r.art === 'wasser') {
      m.arme[1].add(new THREE.Mesh(farbig(new THREE.CylinderGeometry(0.13, 0.1, 0.22, 7).translate(0, -0.7, 0), 0x7a5a3a), material));
    }
    b.ziel = { art: 'bewohner', id: d.id, x: b.pos.x, y: b.pos.y, z: b.pos.z, r: B.ansprechWeite, bewohner: b, aktiv: true };
    gruppe.add(m.wurzel);
    return b;
  });
  const ziele = liste.map((b) => b.ziel);
  let anzahl = liste.length, sicht = 90;
  const sprech = { bewohner: null, text: '', rest: 0 };

  function stelle(b) {
    const m = b.modell;
    m.wurzel.position.copy(b.pos); m.wurzel.rotation.y = b.gier;
    b.ziel.x = b.pos.x; b.ziel.z = b.pos.z; b.ziel.y = b.art === 'sitzt' ? gelaende.hoehe(b.pos.x, b.pos.z) : b.pos.y;
  }
  // Schritt in Richtung eines Punkts; true: angekommen
  function gehe(b, p, dt, f) {
    const dx = p.x - b.pos.x, dz = p.z - b.pos.z, d = Math.hypot(dx, dz);
    if (d < 0.12) { b.tempo = 0; return true; }
    let vx = dx / d, vz = dz / d;
    // Steht die Figur im Weg, weicht der Bewohner seitlich aus
    const fx = f.x - b.pos.x, fz = f.z - b.pos.z, fd = Math.hypot(fx, fz);
    if (fd < B.ausweichAb + 0.4 && fx * vx + fz * vz > 0) { const s = Math.sign(vx * fz - vz * fx) || 1, qx = vz * s * 0.9, qz = -vx * s * 0.9; vx += qx; vz += qz; const n = Math.hypot(vx, vz); vx /= n; vz /= n; }
    const schritt = Math.min(d, B.tempo * dt), nx = b.pos.x + vx * schritt, nz = b.pos.z + vz * schritt;
    // (an einem Hindernis gleitet er entlang, statt stehen zu bleiben)
    if (!physik.blockiert(nx, nz, b.pos.y, B.radius)) { b.pos.x = nx; b.pos.z = nz; }
    else if (!physik.blockiert(nx, b.pos.z, b.pos.y, B.radius)) b.pos.x += Math.sign(vx || 1) * schritt;
    else if (!physik.blockiert(b.pos.x, nz, b.pos.y, B.radius)) b.pos.z += Math.sign(vz || 1) * schritt;
    b.pos.y = gelaende.hoehe(b.pos.x, b.pos.z);
    b.zielGier = Math.atan2(vx, vz); b.tempo = B.tempo;
    return false;
  }

  // f: Position der Figur, kamera: Position der Kamera
  function aktualisiere(dt, f, kamera) {
    if (sprech.rest > 0) { sprech.rest -= dt; if (sprech.rest <= 0) sprech.bewohner = null; }
    const fern = Math.hypot(kamera.x - M.x, kamera.z - M.z) > CONFIG.dorf.aktivRadius;
    for (const b of liste) {
      const m = b.modell, an = !fern && b.nr < anzahl && Math.hypot(kamera.x - b.pos.x, kamera.z - b.pos.z) < sicht;
      b.ziel.aktiv = an;
      if (an !== b.sichtbar) { b.sichtbar = an; m.wurzel.visible = an; }
      if (!an) continue;
      b.haelt = Math.max(0, b.haelt - dt); b.angesprochen = Math.max(0, b.angesprochen - dt);
      const fx = f.x - b.pos.x, fz = f.z - b.pos.z, fd = Math.hypot(fx, fz), nah = fd < B.blickAb && Math.abs(f.y - b.ziel.y) < 1.5;
      b.tempo = 0;
      let schlagen = false;
      if (b.haelt > 0) { if (b.art !== 'sitzt') b.zielGier = Math.atan2(fx, fz); }
      else if (b.art === 'schmied') { b.zielGier = b.heim.gier; schlagen = true; }
      else if (b.art === 'steht' || b.art === 'sitzt') {
        // Tritt zur Seite, wenn die Figur zu nahe kommt; kehrt danach an seinen Platz zurück
        if (b.art === 'steht') {
          if (fd < B.ausweichAb && fd > 0.01) {
            const nx = b.pos.x - (fx / fd) * B.tempo * dt, nz = b.pos.z - (fz / fd) * B.tempo * dt;
            if (Math.hypot(nx - b.heim.x, nz - b.heim.z) < B.ausweichWeg + 0.6 && !physik.blockiert(nx, nz, b.pos.y, B.radius)) { b.pos.x = nx; b.pos.z = nz; b.tempo = B.tempo; }
            b.pos.y = gelaende.hoehe(b.pos.x, b.pos.z); b.ausweich = 2.5;
          } else if (b.ausweich > 0) b.ausweich -= dt;
          else if (Math.hypot(b.pos.x - b.heim.x, b.pos.z - b.heim.z) > 0.15) gehe(b, b.heim, dt, f);
          else b.zielGier = b.heim.gier;
        }
      } else {
        // Wege: Wasser holen (hin, schöpfen, zurück, Pause) bzw. Runde über die Wegpunkte
        b.uhr -= dt;
        if (b.zustand === 'ruhe') { if (b.uhr <= 0) b.zustand = 'geht'; } else if (gehe(b, b.weg[b.wegNr], dt, f)) {
          if (b.wegNr + b.wegRichtung < 0 || b.wegNr + b.wegRichtung >= b.weg.length) b.wegRichtung = -b.wegRichtung;
          const amZiel = b.art === 'wasser' || b.wegNr === 0 || b.wegNr === b.weg.length - 1;
          b.schoepft = b.art === 'wasser' && b.wegNr === 1;
          b.wegNr += b.wegRichtung;
          if (amZiel) { b.zustand = 'ruhe'; b.uhr = B.pauseSek[0] + (B.pauseSek[1] - B.pauseSek[0]) * ((b.nr * 0.37 + b.wegNr * 0.21) % 1); }
        }
      }
      // Darstellung: Drehung, Gang, Kopf, Arme
      b.gier += winkelDiff(b.gier, b.zielGier) * (1 - Math.exp(-dt * 6));
      const geht = b.tempo > 0.1;
      b.phase += dt * (geht ? 6.2 : 1.1);
      const s = Math.sin(b.phase), sitzt = b.art === 'sitzt';
      m.beine.forEach((q, i) => {
        const v = i ? -1 : 1;
        if (sitzt) { q.ober.rotation.x = -1.5; q.unter.rotation.x = 1.45; }
        else if (geht) { q.ober.rotation.x = v * s * 0.5; q.unter.rotation.x = Math.max(0, -v * Math.cos(b.phase)) * 0.75; }
        else { q.ober.rotation.x *= 0.85; q.unter.rotation.x *= 0.85; }
      });
      const zeigt = sprech.bewohner === b ? 1 : 0;
      if (schlagen) { b.schlag += dt / B.hammerSek; if (b.schlag >= 1) { b.schlag -= 1; ereignis('hammer', b.amboss); } }
      m.arme.forEach((a, i) => {
        const v = i ? 1 : -1;
        let ziel = sitzt ? -0.75 : geht ? v * s * 0.4 : 0.04 * Math.sin(b.phase * 0.9 + i);
        if (b.art === 'wasser' && i === 1) ziel = b.zustand === 'ruhe' && b.schoepft ? -1.0 + 0.3 * Math.sin(b.phase * 4) : 0.05;
        if (zeigt && i === 1) ziel = -0.6 + 0.15 * Math.sin(b.phase * 3);
        if (schlagen) {
          // Hammerschlag: ausholen, zuschlagen (Geräusch beim Auftreffen)
          const u = b.schlag % 1;
          if (i === 0) ziel = u < 0.62 ? -0.9 - 1.5 * Math.sin((u / 0.62) * Math.PI * 0.5) : -2.4 + 1.6 * ((u - 0.62) / 0.38) ** 2 * 1.0;
          else ziel = -0.85;
          a.rotation.x = ziel;
        } else a.rotation.x += (ziel - a.rotation.x) * (1 - Math.exp(-dt * 9));
      });
      b.kopfGier += ((nah ? Math.max(-1.1, Math.min(1.1, winkelDiff(b.gier, Math.atan2(fx, fz)))) : 0) - b.kopfGier) * (1 - Math.exp(-dt * 5));
      m.kopf.rotation.y = b.kopfGier;
      m.koerper.position.y = geht ? Math.abs(s) * 0.025 : 0;
      m.koerper.rotation.x = schlagen ? 0.18 : sitzt ? 0.06 : 0;
      stelle(b);
    }
  }
  // Schiebt die Figur sanft aus den Bewohnern heraus
  function stosse(p, y) {
    for (const b of liste) {
      if (!b.sichtbar || Math.abs(b.ziel.y - y) > 1.2) continue;
      const dx = p.x - b.pos.x, dz = p.z - b.pos.z, d = Math.hypot(dx, dz), r = B.radius + CONFIG.figur.radius - 0.08;
      if (d >= r || d < 1e-4) continue;
      const nx = p.x + (dx / d) * (r - d), nz = p.z + (dz / d) * (r - d);
      if (!physik.blockiert(nx, nz, y, 0.1)) { p.x = nx; p.z = nz; }
    }
  }
  // Ansprechen: Der Bewohner wendet sich der Figur zu und sagt einen kurzen Satz
  function halte(b) { b.haelt = Math.max(b.haelt, B.sprechSek); }
  function sage(b, text) { sprech.bewohner = b; sprech.text = text; sprech.rest = B.sprechSek; b.haelt = B.sprechSek; b.angesprochen = B.sprechSek + 2; }
  function sprich(b) { const s = D.saetze[b.rolle]; sage(b, s[b.satz++ % s.length]); return sprech.text; }
  function danke(b) { const s = D.saetze.dank; sage(b, s[b.satz++ % s.length]); return sprech.text; }

  for (const b of liste) stelle(b);
  return {
    gruppe, liste, ziele, sprech, aktualisiere, stosse, halte, sprich, danke,
    // Experiment (Etappe E8): eigener Satz in der Sprechblase; Platzhalterfigur für weitere Leute (Hirte an der Furt)
    sage, baueFigur: baue,
    setzeQualitaet(q) { anzahl = q.bewohner; sicht = q.bewohnerSicht; },
  };
}
