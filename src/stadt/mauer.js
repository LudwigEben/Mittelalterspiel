// Stadtmauer mit begehbarem Wehrgang (Mega-Auftrag S2, ST5.4): Mauerstücke folgen dem Gelände (Stufen am Hang höchstens
// CONFIG.stadt.wehrgangStufe), auf der Krone ein Wehrgang aus Stein und Bohlen (innen auf Streben verbreitert) mit
// Brüstung und Zinnen außen, Geländer innen (Absturzsicherung durch Kollision) und Pultdach (begrenzt den Sprung);
// Treppen innen an der Mauer hinauf (Stufen 0,2 m); Mauertürme ragen nach außen vor und sind zur Stadt offen, ihr Boden
// liegt auf der Höhe des Wehrgangs (Durchgang durch eine Lücke in der Brüstung); an den Tortürmen endet der Wehrgang.
//
// Gebaut mit den Hilfen des Stadtbaus (src/stadt/bau.js): B.teil(g, geo, farbe, ton, o), B.ablage(x, z), B.box, B.hoehe,
// B.kollision (Liste). Örtlich je Mauerstück: x entlang der Mauer, z quer (+z nach außen), y = 0 auf Meereshöhe 0.
const P = Math.PI;
const hyp = (a, b) => Math.sqrt(a * a + b * b);

export function baueMauer(P0, B, C) {
  const M = P0.mauerDaten, zn = M.zinne, S = M.staerke, box = B.box;
  const wg = { breite: 0.95, gelaender: 1.05, dach: 2.75 };     // Bohlen innen, Geländerhöhe, Dachhöhe über dem Gang
  const krone0 = M.wehrgang + 0.6;                                 // Gang über dem Grund (Mittel quer zur Mauer)
  const stufeMax = C.wehrgangStufe ?? 0.22;
  const info = { stuecke: 0, treppen: 0, stufen: 0, gang: [], kronen: [], wg, staerke: S, zinneTiefe: zn.tiefe };
  // Treppen: Lage an der Mauer (Abschnitt, Anteil); Länge in Richtung des Abschnitts
  const treppen = (M.treppen || []).map((t) => ({ ...t, a: P0.abschnitte[t.nach] }));

  // --- ein Mauerstück von (ax, az) nach (bx, bz) ---
  function stueck(ab, u0, u1, o = {}) {
    const a = ab, ax = a.a.x + a.rx * u0, az = a.a.z + a.rz * u0, bx = a.a.x + a.rx * u1, bz = a.a.z + a.rz * u1;
    const dx = bx - ax, dz = bz - az, L = hyp(dx, dz);
    if (L < 0.2) return null;
    const mx = (ax + bx) / 2, mz = (az + bz) / 2, dreh = Math.atan2(dx, dz) + P / 2;
    let bodenMin = Infinity, summe = 0;
    for (const u of [0, 0.5, 1]) for (const q of [-1, 1]) {
      const h = B.hoehe(ax + dx * u + a.nx * q * S / 2, az + dz * u + a.nz * q * S / 2);
      bodenMin = Math.min(bodenMin, h); summe += h;
    }
    const krone = summe / 6 + krone0, fuss = bodenMin - 0.8;
    const g = { wx: mx, wz: mz, y0: 0, dreh, ton: 1, ablage: B.ablage(mx, mz) };
    const aussen = (a.nx * Math.sin(dreh) + a.nz * Math.cos(dreh)) < 0 ? 1 : -1;
    const W = (lx, lz) => ({ x: mx + lx * Math.cos(dreh) + lz * Math.sin(dreh), z: mz - lx * Math.sin(dreh) + lz * Math.cos(dreh) });
    const quader = (lx, lz, hx, hz, y0, y1, extra = {}) => { const w = W(lx, lz); B.kollision.push({ typ: 'quader', x: w.x, z: w.z, y0, y1, hx, hz, dreh, ...extra }); };
    // Mauerkörper (seine Oberkante ist der steinerne Teil des Gangs)
    B.teil(g, box(L + 0.05, krone - fuss, S, 0, (krone + fuss) / 2, 0), 'stein', 1);
    quader(0, 0, L / 2, S / 2, fuss, krone);
    // Brüstung außen mit Zinnen (Lücke an einem Turm: der Gang führt hinaus auf den Turmboden)
    const zA = aussen * (S / 2 - zn.tiefe / 2), schritt = zn.breite + zn.luecke;
    const brueste = (x0, x1) => {
      const l = x1 - x0; if (l < 0.1) return;
      const xm = (x0 + x1) / 2;
      B.teil(g, box(l + 0.02, 0.55, zn.tiefe, xm, krone + 0.275, zA), 'stein', 0.97);
      const zahl = Math.max(1, Math.floor(l / schritt));
      for (let i = 0; i < zahl; i++) B.teil(g, box(zn.breite, zn.hoehe, zn.tiefe, x0 + (l - zahl * schritt) / 2 + schritt * (i + 0.5), krone + 0.55 + zn.hoehe / 2, zA), 'stein', 0.95);
      quader(xm, zA, l / 2, zn.tiefe / 2, krone, krone + 0.55 + zn.hoehe);
    };
    if (o.lueckeAussen) { brueste(-L / 2, o.lueckeAussen[0]); brueste(o.lueckeAussen[1], L / 2); } else brueste(-L / 2, L / 2);
    // Bohlen innen auf Streben
    const zI = -aussen * (S / 2 + wg.breite / 2);
    B.teil(g, box(L + 0.05, 0.12, wg.breite, 0, krone - 0.06, zI), 'bohlen', 0.9, { quer: true });
    quader(0, zI, L / 2, wg.breite / 2, krone - 0.3, krone);
    for (let x = -L / 2 + 0.3; x <= L / 2; x += 2.2) {
      B.teil(g, box(0.14, 1.4, 0.14).rotateX(aussen * 0.6).translate(x, krone - 0.75, -aussen * (S / 2 + 0.35)), 'balken', 0.9);
    }
    // Geländer innen (mit Lücke, wo eine Treppe ankommt), Pfosten tragen das Pultdach
    const zG = zI - aussen * (wg.breite / 2 - 0.05);
    const gelaender = (x0, x1) => {
      const l = x1 - x0; if (l < 0.1) return;
      B.teil(g, box(l, 0.1, 0.1, (x0 + x1) / 2, krone + wg.gelaender, zG), 'balken', 0.9);
      B.teil(g, box(l, 0.08, 0.08, (x0 + x1) / 2, krone + wg.gelaender * 0.5, zG), 'balken', 0.85);
      quader((x0 + x1) / 2, zG, l / 2, 0.08, krone, krone + wg.gelaender + 0.05);
    };
    if (o.lueckeInnen) { gelaender(-L / 2, o.lueckeInnen[0]); gelaender(o.lueckeInnen[1], L / 2); } else gelaender(-L / 2, L / 2);
    for (let x = -L / 2 + 0.3; x <= L / 2; x += 2.2) B.teil(g, box(0.12, wg.dach - 0.1, 0.12, x, krone + (wg.dach - 0.1) / 2, zG), 'balken', 0.9);
    const breiteDach = S + wg.breite + 0.5;
    B.teil(g, box(L + 0.05, 0.1, breiteDach).rotateX(-aussen * 0.28).translate(0, krone + wg.dach, -aussen * (wg.breite / 2 - 0.1)), 'schindel', 0.95, { quer: true });
    // (das Dach begrenzt den Sprung; als Decke, damit es nie zur Seite schiebt)
    quader(0, -aussen * (wg.breite / 2 - 0.1), L / 2, breiteDach / 2, krone + wg.dach - 0.05, krone + wg.dach + 0.15, { decke: true });
    info.stuecke++;
    info.kronen.push(krone);
    return { krone, mx, mz, dreh, aussen, L, g, W };
  }

  // --- Treppe innen an der Mauer: steigt entlang der Mauer bis zum Gang ---
  function treppe(t, s) {
    // Fuß der Treppe: um die Treppenlänge entlang der Mauer zurück; die Treppe liegt innen neben den Bohlen. Die Zahl
    // der Stufen folgt der Höhe über dem Grund am Fuß (zweimal genähert, weil der Fuß von der Länge abhängt)
    const hoch = s.krone, auftritt = 0.28, zT = -s.aussen * (S / 2 + wg.breite + 0.55), g = s.g;
    let stufen = Math.ceil((hoch - B.hoehe(s.mx, s.mz) + 0.05) / 0.2), B0 = 0;
    for (let k = 0; k < 2; k++) { const f = s.W(s.L / 2 - stufen * auftritt, zT); B0 = B.hoehe(f.x, f.z); stufen = Math.max(4, Math.ceil((hoch - B0 + 0.05) / 0.2)); }
    const laenge = stufen * auftritt, steigung = (hoch - B0) / stufen;
    const quaderT = (lx, lz, hx, hz, y0, y1) => { const w = s.W(lx, lz); B.kollision.push({ typ: 'quader', x: w.x, z: w.z, y0, y1, hx, hz, dreh: s.dreh }); };
    for (let i = 0; i < stufen; i++) {
      // Stufe i: x von L/2 − (i+1)·auftritt (oben am Ende des Stücks) zurück
      const x = s.L / 2 - laenge + (i + 0.5) * auftritt, y = B0 + steigung * (i + 1);
      B.teil(g, box(auftritt + 0.01, 0.12, 1.0, x, y - 0.06, zT), 'bohlen', 0.9, { quer: true });
      quaderT(x, zT, auftritt / 2, 0.5, B0 - 0.4, y);
      // Geländer an der offenen Seite (zur Stadt)
      quaderT(x, zT - s.aussen * 0.52, auftritt / 2, 0.05, y, y + 1.0);
    }
    // Wangen und Pfosten
    const zW = zT - s.aussen * 0.52;
    const lW = hyp(laenge, hoch - B0), wW = Math.atan2(hoch - B0, laenge);
    B.teil(g, box(lW, 0.14, 0.1).rotateZ(wW).translate(s.L / 2 - laenge / 2, (B0 + hoch) / 2 + 0.85, zW), 'balken', 0.9);
    B.teil(g, box(lW, 0.24, 0.1).rotateZ(wW).translate(s.L / 2 - laenge / 2, (B0 + hoch) / 2 - 0.15, zW), 'balken', 0.85);
    info.treppen++; info.stufen += stufen;
    return { stufen, laenge, oben: hoch, fuss: s.W(s.L / 2 - laenge - 0.6, zT), kopf: s.W(s.L / 2 - 0.2, zT) };
  }

  // --- Mauerring: Stücke je Abschnitt, Lücken an Toren und Türmen ---
  const treppenErgebnis = [];
  for (const a of P0.abschnitte) {
    const tA = P0.tore.find((t) => t.x === a.a.x && t.z === a.a.z), tB = P0.tore.find((t) => t.x === a.b.x && t.z === a.b.z);
    const v0 = tA ? tA.breite / 2 - 0.2 : 0, v1 = tB ? tB.breite / 2 - 0.2 : 0;
    // Steigung des Abschnitts: Stücke so kurz, dass die Stufe im Gang klein bleibt
    const h0 = B.hoehe(a.a.x + a.rx * v0, a.a.z + a.rz * v0), h1 = B.hoehe(a.b.x - a.rx * v1, a.b.z - a.rz * v1);
    const L = a.laenge - v0 - v1, st = Math.abs(h1 - h0) / Math.max(1, L);
    const lStueck = Math.min(C.mauerStueck, st > 1e-3 ? stufeMax / st : C.mauerStueck);
    const n = Math.max(1, Math.ceil(L / lStueck));
    const t = treppen.find((q) => q.a === a);
    for (let i = 0; i < n; i++) {
      const u0 = v0 + (L * i) / n, u1 = v0 + (L * (i + 1)) / n;
      // Turm am Anfang oder Ende des Abschnitts: Lücke in der Brüstung für den Übergang auf den Turm, höchstens so lang wie
      // der Turmboden breit ist (Rand 0,3 m). (Die örtliche x-Achse eines Stücks zeigt zu seinem Anfang: Der Anfang liegt
      // bei +L/2, das Ende bei −L/2.)
      const tuA = i === 0 && P0.tuerme.find((q) => q.x === a.a.x && q.z === a.a.z), tuB = i === n - 1 && P0.tuerme.find((q) => q.x === a.b.x && q.z === a.b.z);
      const lu = (u1 - u0);
      let lueckeAussen = null;
      if (tuA) lueckeAussen = [lu / 2 - Math.min(lu, tuA.breite / 2 - 1.3), lu / 2 + 0.01];
      if (tuB) lueckeAussen = [-lu / 2 - 0.01, -lu / 2 + Math.min(lu, tuB.breite / 2 - 1.3)];
      // Treppe: kommt am Ende des Stücks an, in dem der Anteil „bei“ liegt
      const hier = t && (t.bei * a.laenge >= u0 && t.bei * a.laenge < u1);
      const s = stueck(a, u0, u1, { lueckeAussen, lueckeInnen: hier ? [lu / 2 - 1.3, lu / 2 + 0.01] : null });
      if (s && hier) treppenErgebnis.push({ ...treppe(t, s), abschnitt: a.i });
      if (s) info.gang.push({ x: s.mx, z: s.mz, y: s.krone, dreh: s.dreh, aussen: s.aussen, L: s.L });
    }
  }

  // --- Mauertürme: ragen nach außen vor (Front +z), zur Stadt offen, Boden auf Ganghöhe, Zinnen ---
  const turmInfo = [];
  for (const t of P0.tuerme) {
    const b = t.breite, d = t.tiefe, w = 1.0, H = t.hoehe;
    // Ganghöhe am Turm: Mittel der Kronen der anschließenden Stücke (nächste Gangpunkte)
    const nahe = info.gang.map((q) => ({ q, d: hyp(q.x - t.x, q.z - t.z) })).sort((p, q) => p.d - q.d).slice(0, 2);
    const krone = nahe.length ? nahe.reduce((s, p) => s + p.q.y, 0) / nahe.length : B.hoehe(t.x, t.z) + krone0;
    const lz0 = S / 2, lz1 = S / 2 + d;                     // von der Außenflucht der Mauer nach außen
    const zM = (lz0 + lz1) / 2, g = { wx: t.x, wz: t.z, y0: 0, dreh: t.gier, ton: 1, ablage: B.ablage(t.x, t.z) };
    const W = (lx, lz) => ({ x: t.x + lx * Math.cos(t.gier) + lz * Math.sin(t.gier), z: t.z - lx * Math.sin(t.gier) + lz * Math.cos(t.gier) });
    const quader = (lx, lz, hx, hz, y0, y1) => { const q = W(lx, lz); B.kollision.push({ typ: 'quader', x: q.x, z: q.z, y0, y1, hx, hz, dreh: t.gier }); };
    let fuss = Infinity;
    for (const [lx, lz] of [[-b / 2, lz0], [b / 2, lz0], [-b / 2, lz1], [b / 2, lz1]]) { const q = W(lx, lz); fuss = Math.min(fuss, B.hoehe(q.x, q.z)); }
    fuss -= 0.8;
    const oben = krone + (H - krone0);
    B.teil(g, box(b, oben - fuss, w, 0, (oben + fuss) / 2, lz1 - w / 2), 'stein', 1);
    quader(0, lz1 - w / 2, b / 2, w / 2, fuss, oben + 1.3);
    for (const sg of [1, -1]) {
      B.teil(g, box(w, oben - fuss, d, sg * (b / 2 - w / 2), (oben + fuss) / 2, zM), 'stein', 1);
      quader(sg * (b / 2 - w / 2), zM, w / 2, d / 2, fuss, oben + 1.3);
    }
    // Boden auf Ganghöhe (Bohlen) über dem Turmschaft; unten ein Sockel, der den Schaft schließt
    B.teil(g, box(b - 2 * w, krone - fuss, d - w, 0, (krone + fuss) / 2, zM - w / 2), 'stein', 0.95);
    B.teil(g, box(b - 2 * w + 0.02, 0.14, d - w + 0.02, 0, krone - 0.07, zM - w / 2), 'bohlen', 0.85, { quer: true });
    // (der Boden reicht als Körper bis zur Innenflucht der Mauer zurück: Wo die Mauerstücke schräg an den Turm stoßen,
    // bleibt so zwischen Gang, Lücke in der Brüstung und Turmboden kein Loch)
    const zHinten = -S / 2, zVorn = lz1 - w;
    quader(0, (zHinten + zVorn) / 2, b / 2 - w, (zVorn - zHinten) / 2, fuss, krone);
    // Zinnen auf den drei Wänden
    for (let i = 0; i < 3; i++) B.teil(g, box(1.1, 1.3, 0.6, -b / 2 + 0.75 + i * ((b - 1.5) / 2), oben + 0.65, lz1 - 0.3), 'stein', 0.95);
    for (const sg of [1, -1]) B.teil(g, box(0.6, 1.3, 1.1, sg * (b / 2 - 0.3), oben + 0.65, zM), 'stein', 0.95);
    turmInfo.push({ x: t.x, z: t.z, krone, gier: t.gier, boden: W(0, zM - w / 2), innen: W(0, -S / 2 - 0.5) });
  }
  return { treppen: treppenErgebnis, tuerme: turmInfo, info };
}
