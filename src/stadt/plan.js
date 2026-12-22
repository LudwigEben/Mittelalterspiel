// Plan der Stadt (Mega-Auftrag, Teil S): setzt den örtlichen Grundriss aus src/daten/stadt.js in die Welt und legt die
// gewöhnlichen Häuser auf schmalen Grundstücken an den Straßen an (giebelständig, Front zur Straße). Ohne three.js und
// ohne Konfiguration aus Vite, damit die Weltdaten (Wege) und Werkzeuge in Node denselben Plan rechnen.
//
// Häuser: Je Straßenseite wird entlang der Straße ein Grundstück nach dem anderen versucht (Breite 5,5 bis 8,5 m, Tiefe
// 8 bis 14 m, schmale Traufgasse dazwischen); ein Haus entfällt oder wird flacher, wenn es in eine Straße, einen Platz,
// einen festen Bau, ein anderes Haus, einen Brunnen, den Markt oder zu nahe an die Mauer reicht. Gleiche Saat, gleiche
// Stadt.

export const STADT_PLAN_VERSION = 1;

// Zufall mit Saat (gleiche Folge in Node und im Browser)
function zufall(saat) {
  let s = (saat >>> 0) || 1;
  return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
}
const hyp = (a, b) => Math.sqrt(a * a + b * b);

// Abstand eines Punkts zu einem Linienzug; liefert Abstand, Anteil der Breite an der Stelle, Fußpunkt, Richtung
function amLinienzug(punkte, x, z) {
  let best = { d: Infinity, f: 1, px: 0, pz: 0, rx: 1, rz: 0, t: 0 };
  let lauf = 0;
  for (let i = 0; i < punkte.length - 1; i++) {
    const [ax, az, fa = 1] = punkte[i], [bx, bz, fb = 1] = punkte[i + 1];
    const dx = bx - ax, dz = bz - az, l2 = dx * dx + dz * dz, l = Math.sqrt(l2);
    if (l2 < 1e-9) continue;
    const u = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / l2));
    const px = ax + dx * u, pz = az + dz * u, d = hyp(x - px, z - pz);
    if (d < best.d) best = { d, f: fa + (fb - fa) * u, px, pz, rx: dx / l, rz: dz / l, t: lauf + l * u };
    lauf += l;
  }
  return best;
}
// Punkt im Vieleck ([x, z]-Liste)
function imVieleck(vieleck, x, z) {
  let innen = false;
  for (let i = 0, j = vieleck.length - 1; i < vieleck.length; j = i++) {
    const [xi, zi] = vieleck[i], [xj, zj] = vieleck[j];
    if ((zi > z) !== (zj > z) && x < ((xj - xi) * (z - zi)) / (zj - zi) + xi) innen = !innen;
  }
  return innen;
}
// Ecken eines gedrehten Rechtecks (Mitte, Breite quer zur Front, Tiefe, dreh wie im Dorf: Front zeigt nach (sin, cos))
function ecken(r, rand = 0) {
  const c = Math.cos(r.dreh), s = Math.sin(r.dreh), hb = r.b / 2 + rand, ht = r.t / 2 + rand;
  // örtlich: x quer (rechts), z in die Tiefe (+z = Front); Welt: rotateY(dreh)
  const welt = (lx, lz) => [r.x + lx * c + lz * s, r.z - lx * s + lz * c];
  return [welt(-hb, -ht), welt(hb, -ht), welt(hb, ht), welt(-hb, ht)];
}
// Überlappen zwei konvexe Vierecke? (Trennachsen)
function ueberlappen(a, b) {
  for (const v of [a, b]) {
    for (let i = 0; i < 4; i++) {
      const [x1, z1] = v[i], [x2, z2] = v[(i + 1) % 4], nx = z2 - z1, nz = x1 - x2;
      let amin = Infinity, amax = -Infinity, bmin = Infinity, bmax = -Infinity;
      for (const [x, z] of a) { const p = x * nx + z * nz; amin = Math.min(amin, p); amax = Math.max(amax, p); }
      for (const [x, z] of b) { const p = x * nx + z * nz; bmin = Math.min(bmin, p); bmax = Math.max(bmax, p); }
      if (amax <= bmin || bmax <= amin) return false;
    }
  }
  return true;
}
// Prüfpunkte eines Rechtecks: Ecken, Kantenmitten, Mitte (und Viertel auf langen Kanten)
function pruefpunkte(e) {
  const p = [...e];
  for (let i = 0; i < 4; i++) {
    const [ax, az] = e[i], [bx, bz] = e[(i + 1) % 4];
    for (const u of [0.25, 0.5, 0.75]) p.push([ax + (bx - ax) * u, az + (bz - az) * u]);
  }
  p.push([(e[0][0] + e[2][0]) / 2, (e[0][1] + e[2][1]) / 2]);
  return p;
}

// Örtliche Punkte in die Welt
export function inDieWelt(D, x, z) { return [D.mitte.x + x, D.mitte.z + z]; }
const weltPunkte = (D, punkte) => punkte.map(([x, z, f]) => (f === undefined ? inDieWelt(D, x, z) : [...inDieWelt(D, x, z), f]));

// Wege der Stadt für die Weltdaten (src/daten/welt.js): Straßen und Gassen der Stadt als Wege des Geländes (Höhe quer
// eben, Untergrund „Weg“, kein Wald), dazu die Zufahrten
export function stadtWege(D) {
  const aus = D.strassen.map((s) => ({ id: `stadt-${s.id}`, art: 'stadt', breite: s.breite, stadt: true, punkte: weltPunkte(D, s.punkte) }));
  for (const z of D.zufahrten || []) aus.push({ id: `stadt-${z.id}`, art: 'landstrasse', breite: z.breite, glatt: true, punkte: z.punkte });
  return aus;
}

// Gesamter Plan in Weltkoordinaten. o.hoehe(x, z): Geländehöhe (wahlweise; ohne sie bleibt y offen)
export function planeStadt(D, o = {}) {
  const rnd = zufall(D.saat), M = D.mitte;
  const W = (x, z) => inDieWelt(D, x, z);
  // --- Mauerring ---
  const ring = D.mauer.punkte.map((q, i) => { const [x, z] = W(q.p[0], q.p[1]); return { i, x, z, turm: !!q.turm, tor: q.tor || null }; });
  const vieleck = ring.map((q) => [q.x, q.z]);
  const abschnitte = ring.map((a, i) => {
    const b = ring[(i + 1) % ring.length], dx = b.x - a.x, dz = b.z - a.z, l = hyp(dx, dz);
    // (innen: Normale zur Stadtmitte hin; der Ring läuft im Uhrzeigersinn, Süden ist +z)
    let nx = -dz / l, nz = dx / l;
    const mx = (a.x + b.x) / 2, mz = (a.z + b.z) / 2;
    if ((M.x - mx) * nx + (M.z - mz) * nz < 0) { nx = -nx; nz = -nz; }
    return { i, a, b, laenge: l, rx: dx / l, rz: dz / l, nx, nz };
  });
  const mauerAbstand = (x, z) => amLinienzug([...vieleck, vieleck[0]], x, z).d;
  const innen = (x, z) => imVieleck(vieleck, x, z);
  // Tore: Lage am Ringpunkt, Durchfahrt quer durch die Mauer (Richtung nach außen)
  const tore = ring.filter((q) => q.tor).map((q) => {
    const vor = abschnitte[(q.i - 1 + ring.length) % ring.length], nach = abschnitte[q.i];
    let nx = vor.nx + nach.nx, nz = vor.nz + nach.nz; const l = hyp(nx, nz); nx /= l; nz /= l;
    return { id: q.tor, x: q.x, z: q.z, aussen: [-nx, -nz], gier: Math.atan2(-nx, -nz), ...D.tore[q.tor] };
  });
  const tuerme = ring.filter((q) => q.turm).map((q) => {
    const vor = abschnitte[(q.i - 1 + ring.length) % ring.length], nach = abschnitte[q.i];
    let nx = vor.nx + nach.nx, nz = vor.nz + nach.nz; const l = hyp(nx, nz); nx /= l; nz /= l;
    return { x: q.x, z: q.z, aussen: [-nx, -nz], gier: Math.atan2(-nx, -nz), ...D.mauer.turm };
  });
  // --- Straßen, Plätze, feste Bauten ---
  const strassen = D.strassen.map((s) => ({ ...s, welt: weltPunkte(D, s.punkte) }));
  const plaetze = D.plaetze.map((p) => ({ ...p, welt: weltPunkte(D, p.punkte) }));
  const bauten = D.bauten.map((b) => { const [x, z] = W(b.x, b.z); return { ...b, x, z, ortX: b.x, ortZ: b.z }; });
  const brunnen = D.brunnen.map((b) => { const [x, z] = W(b.x, b.z); return { x, z, r: 1.3 }; });
  const staende = D.markt.staende.map(([x, z, d]) => { const [wx, wz] = W(x, z); return { x: wx, z: wz, dreh: d, b: 3.2, t: 2.0 }; });
  const [kx, kz] = W(D.markt.kreuz[0], D.markt.kreuz[1]);
  // Hindernisse für die Grundstücke
  const feste = bauten.map((b) => ecken(b, 0.6));
  const kleine = [...brunnen.map((b) => ecken({ x: b.x, z: b.z, b: 3.6, t: 3.6, dreh: 0 })), ...staende.map((s) => ecken(s, 0.8)), ecken({ x: kx, z: kz, b: 3, t: 3, dreh: 0 })];
  const inStrasse = (x, z, eigen = null, toleranz = 0.15) => {
    for (const s of strassen) {
      const a = amLinienzug(s.welt, x, z);
      if (a.d < (s.breite / 2) * a.f + (s === eigen ? 0.05 : 0.2)) return true;
    }
    for (const p of plaetze) if (imVieleck(p.welt, x, z)) return true;
    return false;
  };
  // --- Häuser an den Straßen ---
  const haeuser = [], rand = D.mauer.staerke / 2 + 2.4;
  const ist = (r) => ecken(r);
  // (zwei Durchgänge: zuerst die üblichen Grundstücke, dann schmalere und flachere in den Lücken)
  for (const [bMin, bSp, tMin, tSp] of [[5.2, 3.0, 8, 4], [4.2, 1.4, 6, 3]])
  for (const s of strassen) {
    if (s.art === 'platz') continue;
    const pk = s.welt;
    for (const seite of [1, -1]) {
      // entlang der Mittellinie in Schritten; Grundstücksbreite zufällig
      let laenge = 0; const seg = [];
      for (let i = 0; i < pk.length - 1; i++) { const l = hyp(pk[i + 1][0] - pk[i][0], pk[i + 1][1] - pk[i][1]); seg.push({ i, l, start: laenge }); laenge += l; }
      let t = 2.5;
      while (t < laenge - 2.5) {
        const b = bMin + rnd() * bSp, tief0 = tMin + rnd() * tSp, spalt = 0.5 + rnd() * 0.6;
        const mitteT = t + b / 2;
        if (mitteT > laenge - 2) break;
        const sg = seg.find((q) => mitteT >= q.start && mitteT <= q.start + q.l) || seg[seg.length - 1];
        const [ax, az, fa = 1] = pk[sg.i], [bx, bz, fb = 1] = pk[sg.i + 1], u = (mitteT - sg.start) / sg.l;
        const rx = (bx - ax) / sg.l, rz = (bz - az) / sg.l, f = fa + (fb - fa) * u;
        const nx = -rz * seite, nz = rx * seite;     // Normale zur Straßenseite
        const kante = (s.breite / 2) * f + 0.35;
        const fx = ax + (bx - ax) * u + nx * kante, fz = az + (bz - az) * u + nz * kante;
        // Front zeigt zur Straße: (sin dreh, cos dreh) = (−nx, −nz)
        const dreh = Math.atan2(-nx, -nz);
        let gesetzt = false;
        // (Front an der Straßenkante: Wo die Straße breiter wird oder sich krümmt, rücken die vorderen Ecken sonst in die
        // Straße; das Haus rückt um den Fehlbetrag zurück)
        let zurueck = 0;
        {
          const r0 = { x: fx + nx * 3, z: fz + nz * 3, b, t: 6, dreh }, e0 = ecken(r0);
          for (const [x, z] of [e0[2], e0[3], [(e0[2][0] + e0[3][0]) / 2, (e0[2][1] + e0[3][1]) / 2]]) {
            const q = amLinienzug(pk, x, z);
            zurueck = Math.max(zurueck, (s.breite / 2) * q.f + 0.2 - q.d);
          }
        }
        const gx = fx + nx * zurueck, gz = fz + nz * zurueck;
        for (let tief = tief0; tief >= 6 && !gesetzt; tief -= 0.75) {
          const r = { x: gx + nx * (tief / 2), z: gz + nz * (tief / 2), b, t: tief, dreh };
          const e = ist(r), p = pruefpunkte(e);
          if (!p.every(([x, z]) => innen(x, z) && mauerAbstand(x, z) > rand)) continue;
          if (p.some(([x, z]) => inStrasse(x, z, s))) continue;
          if (feste.some((q) => ueberlappen(q, e)) || kleine.some((q) => ueberlappen(q, e))) continue;
          const mitSpalt = ecken(r, spalt / 2);
          if (haeuser.some((h) => ueberlappen(h.ecken, mitSpalt))) continue;
          haeuser.push({ ...r, ecken: e, strasse: s.id, art: s.art, seite, anteil: mitteT / laenge, fx: gx, fz: gz, nx, nz });
          gesetzt = true;
        }
        t += gesetzt ? b + spalt : bMin < 5 ? 1.0 : 2.0;
      }
    }
  }
  // Hinterhäuser: hinter jedem Vorderhaus nach einem kleinen Hof (2,5 bis 5 m) ein schmaleres Haus auf derselben
  // Parzelle (Scheune, Werkstatt, Stall oder Steinwerk), wenn es frei steht; sonst bleibt dort Garten
  const vorder = haeuser.slice();
  for (const h of vorder) {
    const hof = 2.5 + rnd() * 2.5, b = Math.max(4.2, h.b - 0.6 - rnd() * 1.4), tief0 = 5 + rnd() * 3;
    for (let tief = tief0; tief >= 4; tief -= 0.75) {
      const ab = h.t + hof + tief / 2;
      const r = { x: h.fx + h.nx * ab, z: h.fz + h.nz * ab, b, t: tief, dreh: h.dreh };
      const e = ist(r), p = pruefpunkte(e);
      if (!p.every(([x, z]) => innen(x, z) && mauerAbstand(x, z) > rand)) continue;
      if (p.some(([x, z]) => inStrasse(x, z))) continue;
      if (feste.some((q) => ueberlappen(q, e)) || kleine.some((q) => ueberlappen(q, e))) continue;
      const mitSpalt = ecken(r, 0.4);
      if (haeuser.some((q) => q !== h && ueberlappen(q.ecken, mitSpalt))) continue;
      haeuser.push({ ...r, ecken: e, strasse: h.strasse, art: 'hinterhaus', seite: h.seite, anteil: h.anteil, vorderhaus: h });
      break;
    }
  }
  // Nummern, Geschosse, Bauweise und Nutzung (Gewerbe nach Lage, siehe Daten)
  const gewerbe = D.gewerbe || [];
  haeuser.forEach((h, i) => {
    h.id = `haus-${i + 1}`;
    const amMarkt = h.strasse === 'hauptstrasse' && h.anteil > 0.28 && h.anteil < 0.62;
    const zweistoeckig = h.art === 'hinterhaus' ? false : (h.art === 'haupt' || h.art === 'tor') ? rnd() < (amMarkt ? 0.75 : 0.5) : rnd() < 0.22;
    h.geschosse = zweistoeckig ? 2 : 1;
    const w = rnd();
    h.wand = w < 0.62 ? 'lehm' : w < 0.9 ? 'holz' : 'bohlen';
    const d = rnd();
    h.dach = d < 0.55 ? 'stroh' : 'schindel';
    h.amMarkt = amMarkt;
    h.ton = 0.9 + rnd() * 0.2;
    h.nutzung = h.art === 'hinterhaus' ? (rnd() < 0.12 ? 'steinwerk' : rnd() < 0.5 ? 'scheune' : 'werkstatt') : 'wohnhaus';
    if (h.nutzung === 'steinwerk') { h.wand = 'stein'; h.dach = 'schindel'; h.geschosse = 2; }
  });
  // Gewerbe zuteilen: je Eintrag die passendsten freien Häuser (Straße, Nähe zum Markt bzw. Tor)
  for (const g of gewerbe) {
    for (let k = 0; k < (g.zahl || 1); k++) {
      const kandidaten = haeuser.filter((h) => h.nutzung === 'wohnhaus' && (!g.strassen || g.strassen.includes(h.strasse)) && (!g.amMarkt || h.amMarkt));
      if (!kandidaten.length) break;
      const h = kandidaten[Math.floor(rnd() * kandidaten.length)];
      h.nutzung = g.id;
    }
  }
  // Begehbare Häuser (S2): je Eintrag ein passendes Vorderhaus an den bevorzugten Straßen, sonst irgendwo
  const passt = (h) => h.art !== 'hinterhaus' && !h.begehbar && h.geschosse === 1 && h.b >= 5 && h.b <= 7.6 && h.t >= 6.5 && h.t <= 9.5;
  for (const e of D.begehbar || []) {
    let k = haeuser.filter((h) => passt(h) && e.strassen.includes(h.strasse));
    if (!k.length) k = haeuser.filter(passt);
    if (!k.length) continue;
    const h = k[Math.floor(rnd() * k.length)];
    h.begehbar = e.nutzung; h.nutzung = e.nutzung;
  }
  return {
    mitte: M, mauerDaten: D.mauer, ring, vieleck, abschnitte, tore, tuerme, strassen, plaetze, bauten, brunnen, staende, kreuz: { x: kx, z: kz },
    haeuser, innen, mauerAbstand, inStrasse: (x, z) => inStrasse(x, z, null, 0),
    hilfen: { amLinienzug, imVieleck, ecken, ueberlappen },
  };
}
