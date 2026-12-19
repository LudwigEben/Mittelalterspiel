// Bewegung der Leute im Gasthaus (Nebenzweig gasthaus, Etappe G2): Haltung je Bild aus einem Ablauf.
// Jede Figur hat eine Haltung (Lage, Blickrichtung, Sitzen oder Stehen, Gang, Neigung des Oberkörpers, Kopf, zwei
// Handziele). Die Abläufe (ablaeufe.js) sind Generatoren: Sie setzen Ziele und geben je Bild einmal ab („yield“).
// Hilfen: tu (Ziele weich über eine Dauer ansteuern), gehe (über Wegpunkte gehen), warte (ruhig stehen oder sitzen).
// Handziele stehen relativ zum Körper (x nach links, y Höhe über dem Boden, z nach vorn); feste Punkte im Raum werden
// je Bild umgerechnet. So tragen die Hände beim Gehen mit, und eine Hand an einem festen Ding bleibt dort.
// Die Arme folgen den Zielen mit derselben Rechnung wie die Spielfigur (figuren.js, greife); gehaltene Dinge folgen
// den Händen (dinge.js). Sprechblasen über K.bewohner.sage wie bei den Dorfbewohnern.
import * as THREE from 'three';
import { hebeEllbogen } from './figuren.js';
import { hyp } from './mathe.js';

const P = Math.PI;
const weich = (t) => { t = Math.max(0, Math.min(1, t)); return t * t * (3 - 2 * t); };
const mische = (a, b, t) => a + (b - a) * t;
const winkelDiff = (a, b) => { let d = (b - a) % (2 * P); if (d > P) d -= 2 * P; if (d < -P) d += 2 * P; return d; };
const klemme = (v, a, b) => Math.max(a, Math.min(b, v));

// K: Kontext; haus: baueGasthaus; leute: erzeugeLeute (figuren.js); dinge: erzeugeDinge; C: CONFIG.gasthaus.leute
// hoerbar(): Kann die Spielfigur die Leute sehen und hören? Sonst erscheinen keine Sprechblasen (sie stünden sonst
// durch die Mauer hindurch im Bild).
export function erzeugeBewegung({ K, haus, leute, dinge, C, hoerbar = () => true }) {
  const personen = new Map(), blasen = new Set();
  const V = () => new THREE.Vector3();
  const wv = V(), wv2 = V(), kopfW = V(), quat = new THREE.Quaternion();

  // --- Umrechnung: Körperrahmen ↔ Gebäude ↔ Welt ---
  function zuGebaeude(p, l, aus) {
    const g = p.pose.gier, c = Math.cos(g), s = Math.sin(g);
    return aus.set(p.pose.x + c * l.x + s * l.z, l.y, p.pose.z - s * l.x + c * l.z);
  }
  function zuKoerper(p, b, aus) {
    const g = p.pose.gier, c = Math.cos(g), s = Math.sin(g), dx = b.x - p.pose.x, dz = b.z - p.pose.z;
    return aus.set(c * dx - s * dz, b.y, s * dx + c * dz);
  }
  const zuWelt = (b, aus) => { const w = haus.welt(b.x, b.z); return aus.set(w.x, haus.y0 + b.y, w.z); };
  const ausWelt = (w, aus) => { const l = haus.lokal(w.x, w.z); return aus.set(l.x, w.y - haus.y0, l.z); };

  // --- Personen ---
  for (const p of leute.liste) {
    const d = p.daten, s = p.modell.wurzel.scale.y;
    const pose = {
      x: d.x, z: d.z, gier: d.gier || 0, sitzt: d.haltung === 'sitzt', geht: 0, phase: Math.random() * 6, neigung: d.neigung || 0,
      kopfGier: 0, nicken: 0, kopfRoll: 0, hoehe: 0, hand: [V(), V()], gewicht: [1, 1], ellbogen: [0, 0],
    };
    const q = { ...p, s, pose, sitzH: d.sitz || 0.46, dt: 0, uhr: 0, lauf: null, blick: null, blickGewicht: 0, blase: { pos: V(), haelt: 0, angesprochen: 0, modell: p.modell },
      haendeRuhe: d.haende, halten: [null, null], spricht: 0, lacht: 0, atem: Math.random() * 6, fehlweite: [0, 0] };
    Object.assign(p, q);
    for (let i = 0; i < 2; i++) pose.hand[i].copy(ruhe(p, i));
    personen.set(p.id, p); blasen.add(p.blase);
  }
  // Ruhelage einer Hand im Körperrahmen (i: 0 links, 1 rechts): hängend im Stehen, auf dem Oberschenkel im Sitzen
  function ruhe(p, i, aus = V()) {
    const l = i === 0 ? 1 : -1, s = p.s;
    if (p.pose.sitzt) return aus.set(l * 0.15, p.sitzH + 0.2, 0.3);
    // (hängende Hände liegen knapp unter der Reichweite des Arms; Mega-Auftrag 9.2: Schulter und Armlänge der Figur)
    const A = p.modell.arme[0], L = A.userData.arm, tief = L ? 0.92 + A.position.y - L.l1 - L.l2 + 0.07 : 0.955;
    if (p.pose.geht > 0.3) return aus.set(l * 0.25 * s, (tief + 0.015) * s, 0.05 + 0.13 * Math.sin(p.pose.phase + (i ? 0 : P)) * p.pose.geht);
    return aus.set(l * 0.255 * s, tief * s, 0.06);
  }
  // Hand der Person in der Welt (für gehaltene Dinge): Mitte der Hand am Unterarm
  function handHalter(p, i) {
    const arm = p.arme[i === 0 ? 1 : 0];
    return { welt: (aus) => arm.griff.getWorldPosition(aus), gier: () => p.pose.gier + haus.dreh, seite: i === 0 ? -1 : 1, person: p, hand: i };
  }

  // --- Hilfen für die Abläufe (Generatoren) ---
  // Wert eines Ziels: Zahl, Punkt oder Funktion von u (0 … 1)
  const wert = (x, u) => (typeof x === 'function' ? x(u) : x);
  // Punkt im Raum (Gebäude) als Handziel; körperrelative Ziele: rel([x, y, z])
  const raum = (x, y, z) => ({ raum: true, v: new THREE.Vector3(x, y, z) });
  const rel = (x, y, z) => ({ rel: true, v: new THREE.Vector3(x, y, z) });
  // Ziel einer Hand im Körperrahmen (jedes Bild neu, damit feste Punkte im Raum fest bleiben)
  function handZiel(p, z, i, u, aus) {
    const x = wert(z, u);
    if (x === null) return ruhe(p, i, aus);
    if (x.rel) return aus.copy(x.v);
    if (x.raum) return zuKoerper(p, x.v, aus);
    if (x.welt) return zuKoerper(p, ausWelt(x.v, wv2), aus);
    if (x.isVector3) return zuKoerper(p, x, aus);       // Punkt im Gebäude
    return aus.copy(x);
  }
  const t0 = [V(), V()], zz = V();
  // Ziele über eine Dauer weich ansteuern. z: { neigung, kopfGier, nicken, kopfRoll, gier, x, z, hand: [ziel|null, ziel|null],
  // gewicht: [0…1, 0…1] }; o: { ein (s, Überblendung der Hände; Standard: ganze Dauer), linear, bogen (m), jeBild(u) }
  function* tu(p, dauer, z = {}, o = {}) {
    const A = { neigung: p.pose.neigung, kopfGier: p.pose.kopfGier, nicken: p.pose.nicken, kopfRoll: p.pose.kopfRoll, gier: p.pose.gier, x: p.pose.x, z: p.pose.z,
      hand: [p.pose.hand[0].clone(), p.pose.hand[1].clone()], gewicht: [...p.pose.gewicht], ellbogen: [...p.pose.ellbogen] };
    const ein = o.ein ?? dauer;
    let t = 0;
    for (;;) {
      const u = dauer > 0 ? Math.min(1, t / dauer) : 1, k = o.linear ? u : weich(u), kh = ein > 0 ? weich(Math.min(1, t / ein)) : 1;
      for (const n of ['neigung', 'kopfGier', 'nicken', 'kopfRoll', 'x', 'z']) if (z[n] !== undefined) p.pose[n] = mische(A[n], wert(z[n], u), k);
      if (z.gier !== undefined) p.pose.gier = A.gier + winkelDiff(A.gier, wert(z.gier, u)) * k;
      if (z.hand) for (let i = 0; i < 2; i++) if (z.hand[i] !== undefined) {
        handZiel(p, z.hand[i], i, u, zz); p.pose.hand[i].lerpVectors(A.hand[i], zz, kh);
        // Bogen: Die Hand hebt sich unterwegs (über Kanten von Tisch und Brett hinweg)
        if (o.bogen) p.pose.hand[i].y += o.bogen * Math.sin(Math.PI * kh);
      }
      if (z.gewicht) for (let i = 0; i < 2; i++) if (z.gewicht[i] !== undefined) p.pose.gewicht[i] = mische(A.gewicht[i], z.gewicht[i], k);
      if (z.ellbogen) for (let i = 0; i < 2; i++) if (z.ellbogen[i] !== undefined) p.pose.ellbogen[i] = mische(A.ellbogen[i], z.ellbogen[i], k);
      if (o.jeBild) o.jeBild(u, k);
      if (u >= 1) return;
      yield;
      t += p.dt;
    }
  }
  // Hände (und Kopf) halten, bis bis() wahr ist oder die Höchstdauer um ist
  function* halte(p, bis, max = 30, o = {}) {
    let t = 0;
    while (!bis() && t < max) { if (o.jeBild) o.jeBild(t); yield; t += p.dt; }
  }
  // Über Wegpunkte (Gebäude: [x, z]) gehen; am Ende in Richtung gier drehen. o: { hand: [ziel, ziel] beim Tragen, tempo }
  function* gehe(p, punkte, gierEnde = null, o = {}) {
    const tempo = (o.tempo || C.tempo) * p.s;
    for (const [px, pz] of punkte) {
      let dx = px - p.pose.x, dz = pz - p.pose.z, d = hyp(dx, dz);
      if (d < 0.04) continue;
      // Erst zur Richtung drehen (im Stand, wenn der Winkel groß ist)
      const soll = Math.atan2(dx, dz);
      if (Math.abs(winkelDiff(p.pose.gier, soll)) > 1.1) yield* tu(p, Math.abs(winkelDiff(p.pose.gier, soll)) * 0.28, { gier: soll, hand: o.hand || [null, null] });
      while (d > 0.03) {
        const schritt = Math.min(d, tempo * p.dt * Math.min(1, 0.4 + p.pose.geht));
        p.pose.x += (dx / d) * schritt; p.pose.z += (dz / d) * schritt;
        p.pose.gier += winkelDiff(p.pose.gier, Math.atan2(dx, dz)) * (1 - Math.exp(-p.dt * 8));
        p.pose.geht = Math.min(1, p.pose.geht + p.dt * 4);
        p.pose.neigung += (0.05 - p.pose.neigung) * (1 - Math.exp(-p.dt * 5));
        for (let i = 0; i < 2; i++) { handZiel(p, o.hand ? o.hand[i] : null, i, 1, zz); p.pose.hand[i].lerp(zz, 1 - Math.exp(-p.dt * 10)); }
        yield;
        dx = px - p.pose.x; dz = pz - p.pose.z; d = hyp(dx, dz);
      }
    }
    // auslaufen und zur Zielrichtung drehen
    const gz = gierEnde === null ? p.pose.gier : gierEnde;
    yield* tu(p, 0.3 + Math.abs(winkelDiff(p.pose.gier, gz)) * 0.25, { gier: gz, hand: o.hand || [null, null] }, { jeBild: () => { p.pose.geht = Math.max(0, p.pose.geht - p.dt * 5); } });
    p.pose.geht = 0;
  }
  // Ruhig verweilen (Atmen, leichte Bewegung); o wie bei tu
  function* warte(p, sek, z = {}, o = {}) { yield* tu(p, sek, z, { ein: Math.min(0.5, sek), ...o }); }

  // --- Blick und Sprechen ---
  // blick: Punkt in der Welt, zu dem der Kopf sich wendet (null: geradeaus); Gewicht weich
  function blicke(p, punkt) { p.blick = punkt; }
  function sprich(p, text, o = {}) {
    const B = K.bewohner;
    if (!B || !B.sage || !text || !hoerbar()) return false;
    const sp = B.sprech;
    // Andere sprechen gerade (Dorfbewohner, Gespräch mit dem Spieler): Nebensätze warten
    if (!o.vorrang && sp && sp.rest > 0.3 && sp.bewohner && sp.bewohner !== p.blase) return false;
    B.sage(p.blase, text);
    if (o.sek) sp.rest = o.sek;
    p.spricht = o.sek || (K.CONFIG.bewohner ? K.CONFIG.bewohner.sprechSek : 4);
    return true;
  }

  // --- Darstellung je Bild ---
  const ziel = V(), welt = V(), qWelt = new THREE.Quaternion();
  function zeichne(p, dt) {
    const m = p.modell, ps = p.pose, s = p.s;
    const w = haus.welt(ps.x, ps.z), gw = ps.gier + haus.dreh;
    // Atmen: Oberkörper hebt und senkt sich leicht
    p.atem += dt * (ps.geht > 0.3 ? 0 : 1.6);
    const atem = Math.sin(p.atem) * 0.012;
    const lach = p.lacht > 0 ? Math.sin(p.lacht * 26) * 0.05 * Math.min(1, p.lacht) : 0;
    if (ps.sitzt) m.wurzel.position.set(w.x, haus.y0 + p.sitzH - 0.92 * s + 0.08, w.z);
    else m.wurzel.position.set(w.x, haus.y0 + (ps.geht > 0.3 ? Math.abs(Math.sin(ps.phase)) * 0.025 * ps.geht : 0), w.z);
    m.wurzel.rotation.set(0, gw, 0);
    if (ps.geht > 0) ps.phase += dt * 6.2 * ps.geht;
    K.bewohner.stelleBeine(m, ps.phase, ps.geht > 0.3, ps.sitzt);
    m.koerper.position.y = 0; m.koerper.rotation.x = 0;
    p.ober.rotation.set(ps.neigung + atem + lach * 0.6, 0, 0);
    // Kopf: Ablauf plus Blick zum Punkt (gewichtet)
    let kg = ps.kopfGier, kn = ps.nicken - ps.neigung * 0.55;
    p.blickGewicht += ((p.blick ? 1 : 0) - p.blickGewicht) * (1 - Math.exp(-dt * 4));
    if (p.blickGewicht > 0.01 && (p.blick || p.blickAlt)) {
      const b = p.blick || p.blickAlt;
      p.blickAlt = b;
      m.kopf.getWorldPosition(kopfW);
      const soll = winkelDiff(gw, Math.atan2(b.x - kopfW.x, b.z - kopfW.z)), neig = Math.atan2(kopfW.y + 0.1 - b.y, hyp(b.x - kopfW.x, b.z - kopfW.z));
      kg = mische(kg, klemme(soll, -1.2, 1.2), p.blickGewicht);
      kn = mische(kn, klemme(neig, -0.5, 0.6) - ps.neigung * 0.6, p.blickGewicht);
    }
    m.kopf.rotation.set(kn - lach, kg, ps.kopfRoll);
    m.wurzel.updateMatrixWorld(true);
    // Arme zu den Handzielen
    for (let i = 0; i < 2; i++) {
      zuGebaeude(p, ps.hand[i], ziel);
      zuWelt(ziel, welt);
      const arm = p.arme[i === 0 ? 1 : 0];
      leute.greife(p, arm, welt, ps.gewicht[i]);
      if (ps.ellbogen[i] > 0.01) hebeEllbogen(arm.schulter, arm.ellbogen, arm.griff, ps.ellbogen[i]);
      // (Abstand zwischen Hand und Ziel: für Tests; groß heißt: Ziel außer Reichweite)
      p.fehlweite[i] = arm.griff.getWorldPosition(wv).distanceTo(welt);
    }
    // Sprechblase über dem Kopf (K.bewohner zeichnet sie bei pos + 1,95 m)
    m.kopf.getWorldPosition(kopfW);
    p.blase.pos.set(kopfW.x, kopfW.y + 0.32 - 1.95, kopfW.z);
    if (p.spricht > 0) p.spricht -= dt;
    if (p.lacht > 0) p.lacht -= dt;
  }

  // --- Schritt je Bild: Abläufe weiterführen, Figuren stellen ---
  function aktualisiere(dt, sichtbar) {
    // (erst die Zeit für alle, dann die Abläufe: Ein Ablauf darf mehrere Figuren führen, etwa die Gäste am Tisch)
    for (const p of personen.values()) { p.dt = dt; p.uhr += dt; }
    // (Sprechblase einer Person ausblenden, sobald man sie nicht mehr sieht)
    const sp = K.bewohner && K.bewohner.sprech;
    if (sp && sp.bewohner && blasen.has(sp.bewohner) && !hoerbar()) { sp.bewohner = null; sp.rest = 0; }
    if (!sichtbar) return;
    for (const p of personen.values()) {
      if (!p.lauf) continue;
      try { const r = p.lauf.next(); if (r.done) p.lauf = null; } catch (f) { console.error(`Gasthaus, Ablauf „${p.id}“:`, f); p.lauf = null; p.fehler = String(f); }
    }
    for (const p of personen.values()) if (p.modell.wurzel.visible) zeichne(p, dt);
  }

  // Die Spielfigur geht nicht durch die Leute: Steht sie in einer Person, wird sie hinausgeschoben (wie bei den
  // Dorfbewohnern, K.bewohner.stosse), aber nicht in eine Wand (physik.blockiert). pos: Lage der Figur (wird geändert)
  function stosse(pos, y, r, physik) {
    if (Math.abs(y - haus.y0) > 1.2) return;            // (Obergeschoss: dort sind keine Leute)
    for (const p of personen.values()) {
      if (!p.modell.wurzel.visible) continue;
      const w = haus.welt(p.pose.x, p.pose.z), dx = pos.x - w.x, dz = pos.z - w.z, d = hyp(dx, dz);
      if (d >= r || d < 1e-4) continue;
      const nx = pos.x + (dx / d) * (r - d), nz = pos.z + (dz / d) * (r - d);
      if (!physik || !physik.blockiert(nx, nz, y, 0.1)) { pos.x = nx; pos.z = nz; }
    }
  }

  return {
    personen, aktualisiere, zeichne, stosse, tu, gehe, warte, halte, blicke, sprich, ruhe, handHalter, raum, rel, zuGebaeude, zuKoerper, zuWelt, ausWelt,
    get zustand() {
      const z = {};
      for (const p of personen.values()) z[p.id] = { x: +p.pose.x.toFixed(2), z: +p.pose.z.toFixed(2), gier: +p.pose.gier.toFixed(2), geht: p.pose.geht > 0.3, schritt: p.schritt || null, teil: p.teil || null, fehler: p.fehler || null, fehlweite: p.fehlweite.map((x) => +x.toFixed(3)), halten: p.halten.map((d) => (d ? d.art : null)) };
      return z;
    },
  };
}
