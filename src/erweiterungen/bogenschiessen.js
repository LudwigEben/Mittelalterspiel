// Bogenschießstand (Etappe M8, Minispiel): nordöstlich des Übungsplatzes ein Gestell mit Leihbögen und drei Scheiben
// aus Stroh in 12, 20 und 28 m. Für einen Pfennig gibt es einen Bogen und fünf Pfeile. Die Figur steht an der
// Schusslinie, der Blick geht in die Ich-Sicht, gezielt wird mit der Kamera, geschossen mit dem Aktionsknopf (auf dem
// Rechner: E). Die Pfeile fliegen auf einer Bahn mit Schwerkraft und treiben im Wind; gezählt werden die Ringe (innen 5).
// Sinn: Übung (bester Wert wird gespeichert) und Pfennige: ab 12 Ringen gibt es Geld zurück, ab 22 auch etwas Ruf
// (einmal am Tag). Zielübung, kein Kampf.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { hyp, hyp3 } from '../kern/mathe.js';

export default {
  id: 'bogenschiessen',
  reihenfolge: 326,
  erzeuge(K) {
    const C = K.CONFIG.bogen, gel = K.gelaende, f = K.f, I = K.interaktion;
    const af = () => K.erweiterungen.auftraege;
    const heute = () => Math.floor(K.tageslauf.zustand.stunden / 24);
    const melde = (text, art = '', dauer = 4500) => K.ui.meldung(text, art, dauer);
    const pfText = (n) => `${n} ${n === 1 ? 'Pfennig' : 'Pfennige'}`;
    const dx = Math.sin(C.stand.gier), dz = Math.cos(C.stand.gier), qx = dz, qz = -dx;
    const S0 = { x: C.stand.x, z: C.stand.z, y: gel.hoehe(C.stand.x, C.stand.z) };
    const mat = new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true });
    function farbig(g, hex) {
      g = g.index ? g.toNonIndexed() : g;
      if (g.attributes.uv) g.deleteAttribute('uv');
      const c = new THREE.Color(hex), n = g.attributes.position.count, a = new Float32Array(n * 3);
      for (let i = 0; i < n; i++) { a[i * 3] = c.r; a[i * 3 + 1] = c.g; a[i * 3 + 2] = c.b; }
      g.setAttribute('color', new THREE.BufferAttribute(a, 3));
      return g;
    }
    const gruppe = new THREE.Group(); gruppe.name = 'bogenstand'; K.szene.add(gruppe);
    const frisch = () => ({ bester: 0, runden: 0, rufTag: -1 });
    let z = frisch(), runde = null;

    // ------------------------------------------------------------------ Stand: Gestell mit Bögen, Köcher, Schusslinie
    const HOLZ = 0x6b5034, HELL = 0x9a7a52;
    const gx = S0.x - qx * 1.8 - dx * 0.6, gz = S0.z - qz * 1.8 - dz * 0.6, gy = gel.hoehe(gx, gz);
    {
      const teile = [], drehe = (g) => g.rotateY(C.stand.gier).translate(gx, gy, gz);
      for (const s of [-0.7, 0.7]) teile.push(farbig(drehe(new THREE.CylinderGeometry(0.05, 0.06, 1.7, 6).translate(s, 0.85, 0)), HOLZ));
      teile.push(farbig(drehe(new THREE.BoxGeometry(1.6, 0.08, 0.08).translate(0, 1.55, 0)), HOLZ), farbig(drehe(new THREE.BoxGeometry(1.6, 0.06, 0.3).translate(0, 0.5, 0.1)), HELL));
      // zwei Bögen, angelehnt
      for (const s of [-0.3, 0.25]) teile.push(farbig(drehe(new THREE.TorusGeometry(0.75, 0.018, 4, 14, 1.9).rotateZ(-0.95 + Math.PI / 2).rotateY(Math.PI / 2).translate(s, 0.85, 0.05)), 0x5a3e26));
      // Köcher mit Pfeilen
      teile.push(farbig(drehe(new THREE.CylinderGeometry(0.07, 0.06, 0.55, 8).translate(0.55, 0.85, 0.12)), 0x6e4a30));
      for (let i = 0; i < 5; i++) teile.push(farbig(drehe(new THREE.CylinderGeometry(0.006, 0.006, 0.3, 3).translate(0.52 + (i % 3) * 0.025, 1.2, 0.1 + Math.floor(i / 3) * 0.03)), 0xd8d0c0));
      // Schusslinie: ein flacher Balken am Boden
      teile.push(farbig(new THREE.BoxGeometry(0.12, 0.06, 3.2).rotateY(C.stand.gier + Math.PI / 2).translate(S0.x + dx * 0.55, S0.y + 0.02, S0.z + dz * 0.55), HOLZ));
      const netz = new THREE.Mesh(mergeGeometries(teile), mat);
      netz.castShadow = true; netz.receiveShadow = true; gruppe.add(netz);
      K.physik.quader({ x: gx, z: gz, y0: gy - 0.3, y1: gy + 1.7, hx: 0.8, hz: 0.2, dreh: C.stand.gier, cannonKoerper: false });
    }

    // ------------------------------------------------------------------ Scheiben aus Stroh mit gemalten Ringen
    const RINGFARBEN = [0xe6dcc0, 0x2d2622, 0xe6dcc0, 0x2d2622, 0xa8382a];
    const scheiben = C.scheiben.map((d, i) => {
      const x = S0.x + dx * d + qx * (i - 1) * 2.4, zz = S0.z + dz * d + qz * (i - 1) * 2.4, y = gel.hoehe(x, zz), R = C.radius, teile = [];
      const drehe = (g) => g.rotateY(C.stand.gier).translate(x, y, zz);
      teile.push(farbig(drehe(new THREE.CylinderGeometry(R, R, 0.24, 20).rotateX(Math.PI / 2).translate(0, 1.15, 0)), 0xc9ad68));
      for (let k = 0; k < C.ringe; k++) teile.push(farbig(drehe(new THREE.CircleGeometry(R * (1 - k / C.ringe) * 0.96, 24).rotateY(Math.PI).translate(0, 1.15, -0.121 - k * 0.002)), RINGFARBEN[k]));
      for (const s of [-1, 1]) teile.push(farbig(drehe(new THREE.CylinderGeometry(0.04, 0.05, 1.6, 5).rotateX(-0.25).translate(s * 0.35, 0.78, 0.25)), HOLZ));
      const netz = new THREE.Mesh(mergeGeometries(teile), mat);
      netz.castShadow = true; netz.receiveShadow = true; gruppe.add(netz);
      K.physik.quader({ x, z: zz, y0: y - 0.3, y1: y + 1.75, hx: R, hz: 0.16, dreh: C.stand.gier, cannonKoerper: false });
      const normale = new THREE.Vector3(-dx, 0, -dz);
      return { d, mitte: new THREE.Vector3(x, y + 1.15, zz).addScaledVector(normale, 0.12), normale };
    });

    // ------------------------------------------------------------------ Pfeile
    const pfeilGeo = mergeGeometries([
      farbig(new THREE.CylinderGeometry(0.0055, 0.0055, 0.74, 4).rotateX(Math.PI / 2), 0xb8a888),
      farbig(new THREE.ConeGeometry(0.013, 0.06, 4).rotateX(Math.PI / 2).translate(0, 0, 0.4), 0x4a4a50),
      farbig(new THREE.BoxGeometry(0.002, 0.03, 0.09).translate(0, 0.012, -0.31), 0xe8e0d0),
      farbig(new THREE.BoxGeometry(0.03, 0.002, 0.09).translate(0.012, 0, -0.31), 0xa8382a),
    ]);
    const pfeile = [];
    const VZ = new THREE.Vector3(0, 0, 1), hilf = new THREE.Vector3();
    function holePfeil() {
      let p = pfeile.find((q) => !q.netz.visible);
      if (!p) { p = { netz: new THREE.Mesh(pfeilGeo, mat), pos: new THREE.Vector3(), v: new THREE.Vector3(), fliegt: false, t: 0 }; p.netz.castShadow = true; gruppe.add(p.netz); pfeile.push(p); }
      return p;
    }
    function richte(p) { p.netz.position.copy(p.pos); if (p.v.lengthSq() > 1e-6) p.netz.quaternion.setFromUnitVectors(VZ, hilf.copy(p.v).normalize()); }
    // (Richtung wie die Kamera sie aus Gier und Neigung bildet; Start am Auge der Figur)
    function schiesse() {
      const kz = K.kam.zustand, cn = Math.cos(kz.neigung), dir = new THREE.Vector3(Math.sin(kz.gier) * cn, Math.sin(kz.neigung), Math.cos(kz.gier) * cn);
      const p = holePfeil(), auge = f.pos.y + (K.figur && K.figur.masse && K.figur.masse.augen ? K.figur.masse.augen : 1.62);
      p.pos.set(f.pos.x, auge, f.pos.z).addScaledVector(dir, 0.6); p.pos.y -= 0.06;
      p.v.copy(dir).multiplyScalar(C.tempo); p.fliegt = true; p.t = 0; p.netz.visible = true; richte(p);
      K.ereignisse.melde('bogen', { art: 'schuss' });
    }
    function treffer(p, ringe) {
      p.fliegt = false;
      if (!runde) return;
      runde.punkte += ringe; runde.treffer.push(ringe);
      melde(ringe ? `Treffer: ${ringe} ${ringe === 1 ? 'Ring' : 'Ringe'} (zusammen ${runde.punkte})` : 'Daneben.', ringe >= 4 ? 'gut' : '', 2200);
      K.ereignisse.melde('bogen', { art: 'treffer', ringe });
    }
    function pfeilSchritt(dt) {
      const w = K.wetter.zustand, wx = Math.sin(w.windRichtung || 0) * (w.windStaerke || 0) * C.wind, wz = Math.cos(w.windRichtung || 0) * (w.windStaerke || 0) * C.wind;
      for (const p of pfeile) {
        if (!p.fliegt) continue;
        const alt = hilf.copy(p.pos);
        const ax = alt.x, ay = alt.y, az = alt.z;
        p.t += dt;
        p.v.y -= C.schwerkraft * dt; p.v.x += wx * dt; p.v.z += wz * dt;
        p.pos.addScaledVector(p.v, dt);
        // Scheiben: Durchgang durch die Vorderfläche
        for (const s of scheiben) {
          const da = (ax - s.mitte.x) * s.normale.x + (ay - s.mitte.y) * s.normale.y + (az - s.mitte.z) * s.normale.z;
          const db = (p.pos.x - s.mitte.x) * s.normale.x + (p.pos.y - s.mitte.y) * s.normale.y + (p.pos.z - s.mitte.z) * s.normale.z;
          if (da > 0 && db <= 0) {
            const u = da / (da - db), hx = ax + (p.pos.x - ax) * u, hy = ay + (p.pos.y - ay) * u, hz = az + (p.pos.z - az) * u;
            const r = hyp3(hx - s.mitte.x, hy - s.mitte.y, hz - s.mitte.z);
            if (r <= C.radius) {
              p.pos.set(hx, hy, hz).addScaledVector(s.normale, -0.08);
              richte(p);
              treffer(p, Math.max(1, C.ringe - Math.floor((r / C.radius) * C.ringe)));
              break;
            }
          }
        }
        if (!p.fliegt) continue;
        const boden = gel.hoehe(p.pos.x, p.pos.z);
        if (p.pos.y < boden + 0.05 || p.t > 4) { p.fliegt = false; if (p.t > 4) p.netz.visible = false; else { p.pos.y = boden + 0.12; richte(p); } treffer(p, 0); continue; }
        richte(p);
      }
    }

    // ------------------------------------------------------------------ Ich-Sicht: Bogen im Bild und Zielmarke
    // Bogen im Bild: senkrecht in der linken Hand, der Bogenrücken nach vorn, die Sehne zum Auge hin (im Raum der Kamera)
    const BR = 0.5, BA = 1.6;
    const bogenBild = new THREE.Mesh(mergeGeometries([
      farbig(new THREE.TorusGeometry(BR, 0.011, 5, 20, BA).rotateZ(Math.PI - BA / 2).rotateY(-Math.PI / 2), 0x8a6440),
      farbig(new THREE.CylinderGeometry(0.02, 0.02, 0.11, 6).translate(0, 0, -BR), 0x4a3424),
      farbig(new THREE.CylinderGeometry(0.0016, 0.0016, 2 * BR * Math.sin(BA / 2), 3).translate(0, 0, -BR * Math.cos(BA / 2)), 0xe8e0d0),
    ]), mat);
    // (Die Kamera hängt nicht im Szenengraphen: Der Bogen wird je Bild vor die Kamera gesetzt.)
    bogenBild.visible = false; bogenBild.frustumCulled = false; gruppe.add(bogenBild);
    const BOGEN_LAGE = new THREE.Vector3(-0.17, -0.1, 0.06), BOGEN_DREH = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, 0.12, 0.18));
    function bogenBildSetzen() {
      if (!bogenBild.visible || !K.kam) return;
      const k = K.kam.kamera;
      bogenBild.position.copy(BOGEN_LAGE).applyQuaternion(k.quaternion).add(k.position);
      bogenBild.quaternion.copy(k.quaternion).multiply(BOGEN_DREH);
      kreuz.position.copy(KREUZ_LAGE).applyQuaternion(k.quaternion).add(k.position); kreuz.quaternion.copy(k.quaternion);
    }
    // Zielmarke: ein heller Ring mitten im Bild (im 3D-Bild vor der Kamera, immer obenauf)
    // (heller Ring mit dunklem Rand, damit er auch vor einer Scheibe zu sehen ist; beidseitig gezeichnet)
    const ringGeo = mergeGeometries([farbig(new THREE.RingGeometry(0.0084, 0.0104, 28), 0x1c140c), farbig(new THREE.RingGeometry(0.0056, 0.0084, 28), 0xfff2c8), farbig(new THREE.CircleGeometry(0.0011, 8), 0xfff2c8)]);
    const kreuz = new THREE.Mesh(ringGeo, new THREE.MeshBasicMaterial({ vertexColors: true, depthTest: false, depthWrite: false, side: THREE.DoubleSide, fog: false, toneMapped: false }));
    kreuz.renderOrder = 999; kreuz.frustumCulled = false; kreuz.visible = false; gruppe.add(kreuz);
    const KREUZ_LAGE = new THREE.Vector3(0, 0, -0.5);
    function zeigeBogen(an) { kreuz.visible = an; bogenBild.visible = an; }

    function abschluss() {
      if (!runde) return;
      const r = runde; runde = null;
      zeigeBogen(false);
      z.runden++; z.bester = Math.max(z.bester, r.punkte);
      let lohn = null;
      for (const l of C.lohn) if (r.punkte >= l.ab) lohn = l;
      const teile = [`Runde vorbei: ${r.punkte} von ${C.pfeile * C.ringe} Ringen (bester Wert ${z.bester}).`];
      if (lohn && af()) {
        af().zustand.pf += lohn.pf; teile.push(`Dafür gibt es ${pfText(lohn.pf)}.`);
        if (lohn.ruf && z.rufTag !== heute()) { z.rufTag = heute(); af().aendereRuf(lohn.ruf); teile.push('Man spricht über Ihre Treffsicherheit.'); }
      } else teile.push('Für einen Preis braucht es 12 Ringe.');
      melde(teile.join(' '), lohn ? 'gut' : '', 8000);
      K.ereignisse.melde('bogen', { art: 'ende', punkte: r.punkte, lohn: lohn ? lohn.pf : 0 });
      K.speichere('auto');
    }

    I.fuegeZielHinzu({ art: 'bogenstand', id: 'bogenstand', x: gx, y: gy, z: gz, r: 2.2 });
    I.registriere('bogenstand', {
      symbol: 'bogen',
      text: () => (runde ? null : `Bogenschießen (${pfText(C.preis)})`),
      anker: () => ({ x: S0.x, z: S0.z, gier: C.stand.gier }),
      ablauf(c) {
        const P = c.pose, r = c.rechts();
        if (c.phase === 'beginn') {
          const a = af();
          if (a && a.zustand.pf < C.preis) { melde(`Für den Bogen fehlt Ihnen ${pfText(C.preis - a.zustand.pf)}.`, 'schlecht'); return true; }
          if (a) a.zustand.pf -= C.preis;
          for (const p of pfeile) { p.fliegt = false; p.netz.visible = false; }
          runde = { pfeile: C.pfeile, punkte: 0, treffer: [], nachladen: 0.9 };
          c.ego(true, C.stand.gier); zeigeBogen(true);
          melde('Zielen mit dem Blick, schießen mit dem Knopf. Auf die Weite fallen die Pfeile, und der Wind treibt sie ab.', '', 7000);
          K.ereignisse.melde('bogen', { art: 'start' });
          c.weiter('ziel');
          return false;
        }
        if (c.phase === 'ziel') {
          if (!runde) return true;
          runde.nachladen = Math.max(0, runde.nachladen - c.dt);
          c.setzeText(runde.pfeile > 0 ? `Schießen (${runde.pfeile})` : 'Warten …');
          // (beide Hände am Bogen)
          P.hand[r].set(f.pos.x + dx * 0.35 + qx * 0.05, f.pos.y + 1.4, f.pos.z + dz * 0.35 + qz * 0.05); P.handGewicht[r] = 0.8;
          P.hand[1 - r].set(f.pos.x + dx * 0.6 - qx * 0.05, f.pos.y + 1.42, f.pos.z + dz * 0.6 - qz * 0.05); P.handGewicht[1 - r] = 0.8;
          if (c.gedrueckt && runde.pfeile > 0 && runde.nachladen <= 0) { schiesse(); runde.pfeile--; runde.nachladen = C.nachladenSek; }
          const fertig = runde.pfeile === 0 && !pfeile.some((p) => p.fliegt);
          if (fertig || (c.t > 1 && hyp(c.stick.x, c.stick.y) > 0.6)) { abschluss(); c.weiter('ende'); }
          return false;
        }
        if (c.phase === 'ende') { if (c.t > 0.25) { c.ego(false); return true; } return false; }
        return true;
      },
      ende(c) { if (runde) abschluss(); zeigeBogen(false); if (c && c.ego) c.ego(false); },
    });

    return {
      stand: S0, scheiben, pfeile, schiesse,
      get zustand() { return z; }, get runde() { return runde; },
      schritt(dt, lage) { if (!lage.pausiert) pfeilSchritt(dt); },
      bild() { bogenBildSetzen(); },
      neu() { z = frisch(); runde = null; zeigeBogen(false); for (const p of pfeile) { p.fliegt = false; p.netz.visible = false; } },
      lies: () => ({ v: 1, bester: z.bester, runden: z.runden, rufTag: z.rufTag }),
      wende(d) { z = frisch(); if (d && d.v === 1) { z.bester = Math.max(0, Number(d.bester) || 0); z.runden = Math.max(0, Number(d.runden) || 0); if (Number.isFinite(d.rufTag)) z.rufTag = d.rufTag; } },
    };
  },
};
