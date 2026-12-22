// Kleine Überraschungen im Weiler (Etappe M8): ein Storchenpaar auf dem First der Scheune (Frühling und Sommer; der
// eine steht im Nest, der andere kreist über dem Dorf und landet wieder), die Dorfkatze, die tagsüber auf der Bank vor
// dem Wohnhaus in der Sonne liegt und sich streicheln lässt (dann läuft sie der Figur ein Stück nach), und der
// Blasebalg in der Schmiede: Wer ihn zieht, während Wernher arbeitet, facht die Esse an (einmal am Tag gibt das etwas
// Ruf). Dazu kommt Juttas Pfennig unter dem Stein am Brunnen (Erweiterung „kinderspiele“).
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { hyp } from '../kern/mathe.js';

const winkelDiff = (a, b) => { let d = (b - a) % (Math.PI * 2); if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2; return d; };

export default {
  id: 'ueberraschungen',
  reihenfolge: 324,
  erzeuge(K) {
    const C = K.CONFIG.ueberraschungen, M = K.DORF.mitte, D = K.dorf, f = K.f, gel = K.gelaende, I = K.interaktion;
    const heute = () => Math.floor(K.tageslauf.zustand.stunden / 24);
    const uhr = () => ((K.tageslauf.zustand.stunden % 24) + 24) % 24;
    const jz = () => K.jahr.werte.jahreszeit;
    const melde = (text, art = '', dauer = 4500) => K.ui.meldung(text, art, dauer);
    const af = () => K.erweiterungen.auftraege;
    const mat = new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true });
    function farbig(g, hex) {
      g = g.index ? g.toNonIndexed() : g;
      if (g.attributes.uv) g.deleteAttribute('uv');
      const c = new THREE.Color(hex), n = g.attributes.position.count, a = new Float32Array(n * 3);
      for (let i = 0; i < n; i++) { a[i * 3] = c.r; a[i * 3 + 1] = c.g; a[i * 3 + 2] = c.b; }
      g.setAttribute('color', new THREE.BufferAttribute(a, 3));
      return g;
    }
    const gruppe = new THREE.Group(); gruppe.name = 'ueberraschungen'; K.szene.add(gruppe);
    let z = { blasebalg: -1, gestreichelt: 0 };

    // ------------------------------------------------------------------ Störche auf der Scheune
    // Höhe des Firsts: senkrecht von oben auf das Dorfnetz gemessen
    const scheune = D.gebaeude.find((g) => g.id === 'scheune');
    const nestOrt = (() => {
      const p = { x: scheune.wx, z: scheune.wz }, ray = new THREE.Raycaster(new THREE.Vector3(p.x, scheune.y0 + 30, p.z), new THREE.Vector3(0, -1, 0));
      D.netz.updateMatrixWorld(true);
      const t = ray.intersectObject(D.netz, false)[0];
      return { x: p.x, y: t ? t.point.y : scheune.y0 + 6.2, z: p.z };
    })();
    const nest = new THREE.Mesh(mergeGeometries([
      farbig(new THREE.CylinderGeometry(0.55, 0.42, 0.26, 10).translate(0, 0.13, 0), 0x5e4a34),
      farbig(new THREE.CylinderGeometry(0.4, 0.4, 0.03, 10).translate(0, 0.27, 0), 0x3e3024),
      ...[0, 1, 2, 3, 4, 5].map((i) => farbig(new THREE.CylinderGeometry(0.015, 0.015, 0.9, 3).rotateZ(Math.PI / 2 - 0.15).rotateY(i * 1.05).translate(0, 0.2, 0), 0x6e5a40)),
    ]), mat);
    nest.position.set(nestOrt.x, nestOrt.y - 0.05, nestOrt.z); nest.castShadow = true;
    gruppe.add(nest);
    function baueStorch() {
      const g = new THREE.Group(), weiss = 0xf2f0ea, schwarz = 0x1e1c1c, rot = 0xc8402a;
      const koerper = new THREE.Mesh(mergeGeometries([
        farbig(new THREE.SphereGeometry(0.2, 8, 6).scale(1, 0.85, 1.6).translate(0, 0.78, 0), weiss),
        farbig(new THREE.CylinderGeometry(0.045, 0.06, 0.42, 6).rotateX(-0.35).translate(0, 1.02, 0.26), weiss),
        farbig(new THREE.SphereGeometry(0.07, 7, 5).translate(0, 1.22, 0.33), weiss),
        farbig(new THREE.ConeGeometry(0.025, 0.24, 5).rotateX(Math.PI / 2 + 0.25).translate(0, 1.18, 0.5), rot),
        farbig(new THREE.BoxGeometry(0.3, 0.06, 0.12).translate(0, 0.74, -0.32), schwarz),
        farbig(new THREE.CylinderGeometry(0.012, 0.012, 0.6, 4).translate(0.06, 0.3, 0), rot),
        farbig(new THREE.CylinderGeometry(0.012, 0.012, 0.6, 4).translate(-0.06, 0.3, 0), rot),
      ]), mat);
      const fluegel = [-1, 1].map((s) => {
        const w = new THREE.Group(); w.position.set(s * 0.15, 0.82, 0);
        w.add(new THREE.Mesh(mergeGeometries([farbig(new THREE.BoxGeometry(0.62, 0.03, 0.34).translate(s * 0.31, 0, 0), weiss), farbig(new THREE.BoxGeometry(0.3, 0.032, 0.36).translate(s * 0.62, 0, -0.02), schwarz)]), mat));
        w.rotation.z = -s * 1.35;     // (angelegt)
        g.add(w);
        return w;
      });
      g.add(koerper); g.scale.setScalar(0.95);
      koerper.castShadow = true;
      return { g, fluegel, phase: Math.random() * 6 };
    }
    const stoerche = [baueStorch(), baueStorch()];
    stoerche.forEach((s, i) => { s.g.position.set(nestOrt.x + (i ? 0.18 : -0.18), nestOrt.y + 0.2, nestOrt.z); s.g.rotation.y = i ? 2.4 : -0.6; gruppe.add(s.g); });
    const flug = { aktiv: false, t: 0, pause: 25 };
    function stoercheSchritt(dt) {
      const da = (jz() === 'fruehling' || jz() === 'sommer') && hyp(f.pos.x - nestOrt.x, f.pos.z - nestOrt.z) < C.storch.sicht;
      for (const s of stoerche) s.g.visible = da;
      if (!da) return;
      const s0 = stoerche[0], s1 = stoerche[1], tag = uhr() > 6 && uhr() < 20.5;
      // der eine dreht sich ab und zu im Nest um
      s0.phase += dt;
      if (Math.sin(s0.phase * 0.21) > 0.999) s0.g.rotation.y += 0.02;
      // der andere kreist am Tag über dem Dorf und landet wieder
      if (!flug.aktiv) {
        flug.pause -= dt;
        s1.g.position.set(nestOrt.x + 0.18, nestOrt.y + 0.2, nestOrt.z);
        for (const w of s1.fluegel) w.rotation.z = -Math.sign(w.position.x) * 1.35;
        if (flug.pause <= 0 && tag) { flug.aktiv = true; flug.t = 0; }
        return;
      }
      flug.t += dt;
      const T = C.storch.flugSek, u = flug.t / T;
      if (u >= 1) { flug.aktiv = false; flug.pause = C.storch.pauseSek[0] + Math.random() * (C.storch.pauseSek[1] - C.storch.pauseSek[0]); return; }
      // Bahn: aufsteigen, Kreise über dem Dorf, zurück zum Nest
      const w = u * Math.PI * 2 * C.storch.kreise, r = C.storch.radius * Math.sin(Math.PI * u), h = 10 * Math.sin(Math.PI * u);
      const x = M.x + Math.sin(w) * r + (nestOrt.x - M.x) * (1 - Math.sin(Math.PI * u)), zz = M.z + Math.cos(w) * r + (nestOrt.z - M.z) * (1 - Math.sin(Math.PI * u));
      const vx = x - s1.g.position.x, vz = zz - s1.g.position.z;
      s1.g.position.set(x, nestOrt.y + 0.2 + h, zz);
      if (hyp(vx, vz) > 1e-4) s1.g.rotation.y = Math.atan2(vx, vz);
      const schlag = u < 0.12 || u > 0.88 ? Math.sin(flug.t * 9) * 0.5 : Math.sin(flug.t * 2.2) * 0.12;
      for (const fl of s1.fluegel) fl.rotation.z = Math.sign(fl.position.x) * schlag;
    }

    // ------------------------------------------------------------------ Die Dorfkatze
    const bank = D.sitze.get('bank1-b') || null;
    const katze = (() => {
      const g = new THREE.Group(), fell = 0x7a6a58, dunkel = 0x4a3e34;
      const rumpf = new THREE.Mesh(mergeGeometries([
        farbig(new THREE.SphereGeometry(0.12, 8, 6).scale(1, 0.8, 1.9).translate(0, 0.16, 0), fell),
        farbig(new THREE.SphereGeometry(0.085, 8, 6).translate(0, 0.25, 0.25), fell),
        farbig(new THREE.ConeGeometry(0.03, 0.07, 4).translate(0.045, 0.34, 0.24), dunkel),
        farbig(new THREE.ConeGeometry(0.03, 0.07, 4).translate(-0.045, 0.34, 0.24), dunkel),
        farbig(new THREE.SphereGeometry(0.012, 4, 3).translate(0.03, 0.27, 0.33), 0xc8b040),
        farbig(new THREE.SphereGeometry(0.012, 4, 3).translate(-0.03, 0.27, 0.33), 0xc8b040),
        farbig(new THREE.CylinderGeometry(0.018, 0.026, 0.34, 5).rotateX(-1.1).translate(0, 0.24, -0.33), dunkel),
      ]), mat);
      const beine = [[0.06, 0.13], [-0.06, 0.13], [0.06, -0.13], [-0.06, -0.13]].map(([x, zz]) => {
        const b = new THREE.Mesh(farbig(new THREE.CylinderGeometry(0.018, 0.016, 0.14, 4).translate(0, -0.07, 0), fell), mat);
        b.position.set(x, 0.14, zz); g.add(b); return b;
      });
      rumpf.castShadow = true; g.add(rumpf);
      gruppe.add(g);
      return { g, rumpf, beine, x: 0, z: 0, y: 0, gier: 0, phase: 0, modus: 'liegt', uhr: 0, tempo: 0 };
    })();
    function katzePlatz() {
      if (!bank) return { x: M.x - 7.9, z: M.z - 14.6, y: gel.hoehe(M.x - 7.9, M.z - 14.6) + 0.45, gier: Math.PI / 2 };
      return { x: bank.sx, z: bank.sz, y: bank.sy - 0.02, gier: bank.gier + Math.PI / 2 };
    }
    { const p = katzePlatz(); katze.x = p.x; katze.z = p.z; katze.y = p.y; katze.gier = p.gier; if (bank) bank.besetzt = true; }
    const katzeZiel = I.fuegeZielHinzu({ art: 'katze', id: 'katze', x: katze.x, y: katze.y - 0.45, z: katze.z, r: 1.6 });
    I.registriere('katze', {
      symbol: 'streicheln', naehe: 0.7,
      text: () => (katze.g.visible && katze.modus !== 'geht' ? 'Katze streicheln' : null),
      ablauf(c) {
        const S = c.pose, r = c.rechts(), k = Math.sin(Math.PI * Math.min(1, c.t / C.katze.streichelSek));
        const streich = Math.sin(c.t * 6) * 0.08;
        S.hand[r].set(katze.x + Math.sin(katze.gier) * streich, katze.y + 0.3, katze.z + Math.cos(katze.gier) * streich); S.handGewicht[r] = k;
        S.neigung = 0.35 * k;
        if (c.t >= C.katze.streichelSek * 0.5 && !c.daten.getan) {
          c.daten.getan = true; z.gestreichelt++;
          melde('Die Katze schnurrt und reibt den Kopf an Ihrer Hand.', 'gut', 3500);
          katze.modus = 'folgt'; katze.uhr = C.katze.folgtSek;
          K.ereignisse.melde('ueberraschung', { art: 'katze' });
        }
        return c.t >= C.katze.streichelSek;
      },
    });
    function katzeSchritt(dt) {
      const tag = uhr() > 7 && uhr() < 19.5 && !((K.wetter.zustand.regenfall || 0) > 0.25), nah = hyp(f.pos.x - katze.x, f.pos.z - katze.z) < C.katze.sicht;
      katze.g.visible = tag && nah;
      katzeZiel.aktiv = katze.g.visible;
      if (!katze.g.visible) { if (katze.modus !== 'liegt') { const p = katzePlatz(); Object.assign(katze, { x: p.x, z: p.z, y: p.y, gier: p.gier, modus: 'liegt' }); if (bank) bank.besetzt = true; } return; }
      katze.phase += dt;
      let ziel = null, tempo = 0;
      if (katze.modus === 'folgt') {
        katze.uhr -= dt;
        if (bank) bank.besetzt = false;
        const dx = f.pos.x - katze.x, dz = f.pos.z - katze.z, d = hyp(dx, dz);
        if (d > 1.6) { ziel = { x: f.pos.x - (dx / d) * 1.2, z: f.pos.z - (dz / d) * 1.2 }; tempo = Math.min(3.2, 0.8 + d * 0.6); }
        if (katze.uhr <= 0 || d > 25) katze.modus = 'zurueck';
      } else if (katze.modus === 'zurueck') {
        const p = katzePlatz();
        if (hyp(p.x - katze.x, p.z - katze.z) < 0.15) { Object.assign(katze, { x: p.x, z: p.z, y: p.y, gier: p.gier, modus: 'liegt' }); if (bank) bank.besetzt = true; }
        else { ziel = p; tempo = 1.0; }
      }
      if (ziel) {
        const dx = ziel.x - katze.x, dz = ziel.z - katze.z, d = hyp(dx, dz), s = Math.min(d, tempo * dt);
        const nx = katze.x + (dx / d) * s, nz = katze.z + (dz / d) * s;
        if (!K.physik.blockiert(nx, nz, gel.hoehe(nx, nz), 0.12)) { katze.x = nx; katze.z = nz; }
        katze.y = gel.hoehe(katze.x, katze.z); katze.gier += winkelDiff(katze.gier, Math.atan2(dx, dz)) * Math.min(1, dt * 8);
        katze.tempo = tempo;
      } else katze.tempo = 0;
      const geht = katze.tempo > 0.05;
      katze.beine.forEach((b, i) => { b.visible = geht || katze.modus !== 'liegt'; b.rotation.x = geht ? Math.sin(katze.phase * 10 + (i % 3 ? Math.PI : 0)) * 0.6 : 0; });
      katze.rumpf.position.y = katze.modus === 'liegt' ? -0.1 : 0;
      katze.rumpf.scale.y = katze.modus === 'liegt' ? 0.85 + 0.03 * Math.sin(katze.phase * 1.4) : 1;    // (atmet)
      katze.g.position.set(katze.x, katze.y, katze.z); katze.g.rotation.y = katze.gier;
      katzeZiel.x = katze.x; katzeZiel.z = katze.z; katzeZiel.y = katze.y - (katze.modus === 'liegt' ? 0.45 : 0);
    }

    // ------------------------------------------------------------------ Blasebalg in der Schmiede
    const schmiede = D.gebaeude.find((g) => g.id === 'schmiede'), S0 = K.DORF.schmiede;
    // (Ziel vor dem Balg, auf der Seite des Ambosses)
    const balg = D.welt(schmiede, S0.esse.x + 1.12, S0.esse.z - 0.1 + 0.62), esse = D.feuer.find((q) => q.id === 'esse');
    const griff = [-0.18, 0.18].map((dx) => D.welt(schmiede, S0.esse.x + 1.12 + dx, S0.esse.z - 0.05));
    const balgZiel = I.fuegeZielHinzu({ art: 'blasebalg', id: 'blasebalg', x: balg.x, y: schmiede.y0, z: balg.z, r: 1.5 });
    let anfachen = 0;
    I.registriere('blasebalg', {
      symbol: 'hand', naehe: 0.55,
      text: () => 'Blasebalg ziehen',
      ablauf(c) {
        const S = c.pose, r = c.rechts(), takt = (c.t / 0.9) % 1, k = Math.min(1, c.t / 0.3) * (1 - Math.max(0, (c.t - C.balg.dauer + 0.3) / 0.3));
        const druck = takt < 0.5 ? takt * 2 : 2 - takt * 2;
        S.hand[r].set(griff[0].x, schmiede.y0 + 1.12 - druck * 0.2, griff[0].z); S.handGewicht[r] = k;
        S.hand[1 - r].set(griff[1].x, schmiede.y0 + 1.1 - druck * 0.2, griff[1].z); S.handGewicht[1 - r] = k;
        S.neigung = 0.3 * k; S.y -= druck * 0.06 * k;
        anfachen = Math.max(anfachen, 0.6 + 0.4 * druck);
        if (c.t >= C.balg.dauer * 0.6 && !c.daten.getan) {
          c.daten.getan = true;
          const schmied = K.bewohner.liste.find((b) => b.id === 'schmied'), arbeitet = schmied && schmied.sichtbar && hyp(schmied.pos.x - balg.x, schmied.pos.z - balg.z) < 4;
          if (arbeitet) {
            K.bewohner.sage(schmied, C.balg.saetze[(z.gestreichelt + heute()) % C.balg.saetze.length]);
            if (z.blasebalg !== heute() && af()) { z.blasebalg = heute(); af().aendereRuf(C.balg.ruf); melde('Wernher nickt Ihnen zu. Hilfe in der Schmiede spricht sich herum.', 'gut', 5000); }
          } else melde('Die Glut leuchtet auf. Gearbeitet wird gerade nicht.', '', 3500);
          K.ereignisse.melde('ueberraschung', { art: 'blasebalg', schmied: !!arbeitet });
        }
        return c.t >= C.balg.dauer;
      },
    });
    function balgSchritt(dt) {
      if (!esse) return;
      anfachen = Math.max(0, anfachen - dt * 0.8);
      esse.flamme.scale.setScalar(1 + anfachen * 0.9);
    }

    return {
      stoerche, nest, nestOrt, katze, katzeZiel, balgZiel, flug,
      get zustand() { return z; },
      schritt(dt, lage) { if (lage.pausiert) return; stoercheSchritt(dt); katzeSchritt(dt); balgSchritt(dt); },
      neu() { z = { blasebalg: -1, gestreichelt: 0 }; katze.modus = 'zurueck'; },
      lies: () => ({ v: 1, blasebalg: z.blasebalg }),
      wende(d) { z = { blasebalg: -1, gestreichelt: 0 }; if (d && Number.isFinite(d.blasebalg)) z.blasebalg = d.blasebalg; },
    };
  },
};
