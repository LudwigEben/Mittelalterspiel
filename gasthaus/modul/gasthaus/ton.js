// Geräusche des Gasthauses (Nebenzweig gasthaus, Etappe G2). Alle eigenen Klänge entstehen beim ersten Gebrauch
// prozedural (Rauschen, Filter, Teiltöne) als Puffer im Audio-Kontext des Spiels und laufen über die Klangmaschine
// des Spiels (K.erweiterungen.klang.maschine, src/ton/klang.js): räumlich, mit Stimmenbegrenzung. Aufnahmen des Spiels
// (Tür, Knarren, Feuer) werden genutzt, wo es sie gibt. Ohne Klangmaschine bleibt alles still.
//  - Einzelklänge: Ring, Riegel, Hahn, Zapfen, Gießen, Abstellen, Nehmen, Trinken, Münze, Anstoßen, Löffel, Tuch,
//    Schlag (Anstechen), Lachen, Knacken (Funken)
//  - Schleifen: Gemurmel (klar im Haus, gedämpft draußen), Herdfeuer (nur ohne die Feuer des Dorfs, etwa in der Vorschau)
// Zweck: Man hört, was im Haus geschieht, und draußen, dass drinnen Leute sitzen.
const SR_STANDARD = 44100;

// --- Bausteine der Erzeugung (auf Feldern mit Abtastwerten) ---
function zufallsquelle(saat) { let s = saat >>> 0 || 1; return () => { s ^= s << 13; s >>>= 0; s ^= s >> 17; s ^= s << 5; s >>>= 0; return (s / 4294967296) * 2 - 1; }; }
// Zweipoliger Filter (RBJ): art 'band' | 'tief' | 'hoch'
function filter(art, f, q, sr) {
  const w = (2 * Math.PI * f) / sr, a = Math.sin(w) / (2 * q), c = Math.cos(w);
  let b0, b1, b2;
  if (art === 'band') { b0 = a; b1 = 0; b2 = -a; } else if (art === 'tief') { b0 = (1 - c) / 2; b1 = 1 - c; b2 = (1 - c) / 2; } else { b0 = (1 + c) / 2; b1 = -(1 + c); b2 = (1 + c) / 2; }
  const a0 = 1 + a, a1 = -2 * c, a2 = 1 - a;
  let x1 = 0, x2 = 0, y1 = 0, y2 = 0;
  const k = { b0: b0 / a0, b1: b1 / a0, b2: b2 / a0, a1: a1 / a0, a2: a2 / a0 };
  const fn = (x) => { const y = k.b0 * x + k.b1 * x1 + k.b2 * x2 - k.a1 * y1 - k.a2 * y2; x2 = x1; x1 = x; y2 = y1; y1 = y; return y; };
  // Frequenz nachführen (für gleitende Filter)
  fn.setze = (f2, q2 = q) => { const w2 = (2 * Math.PI * f2) / sr, a2_ = Math.sin(w2) / (2 * q2), c2 = Math.cos(w2), n = 1 + a2_; if (art === 'band') { k.b0 = a2_ / n; k.b1 = 0; k.b2 = -a2_ / n; } else if (art === 'tief') { k.b0 = (1 - c2) / 2 / n; k.b1 = (1 - c2) / n; k.b2 = (1 - c2) / 2 / n; } else { k.b0 = (1 + c2) / 2 / n; k.b1 = -(1 + c2) / n; k.b2 = (1 + c2) / 2 / n; } k.a1 = -2 * c2 / n; k.a2 = (1 - a2_) / n; };
  return fn;
}
const huelle = (t, an, ab) => (t < 0 ? 0 : t < an ? t / an : Math.exp(-(t - an) / ab));
function normiere(d, spitze = 0.7) { let m = 0; for (const x of d) m = Math.max(m, Math.abs(x)); if (m > 0) for (let i = 0; i < d.length; i++) d[i] *= spitze / m; return d; }
// sanft ein- und ausblenden (gegen Knacken an den Enden)
function raender(d, sr, ein = 0.003, aus = 0.02) { const a = Math.floor(ein * sr), b = Math.floor(aus * sr); for (let i = 0; i < a; i++) d[i] *= i / a; for (let i = 0; i < b; i++) d[d.length - 1 - i] *= i / b; return d; }

// Schlag (Holz, Ton): Rauschimpuls durch einen Bandpass, dazu ein tiefer Körperton
function schlag(d, sr, t0, { f = 900, q = 4, ab = 0.025, koerper = 0, kab = 0.05, staerke = 1, saat = 1 }) {
  const r = zufallsquelle(saat), bp = filter('band', f, q, sr), i0 = Math.floor(t0 * sr), n = Math.min(d.length - i0, Math.floor((ab * 8 + 0.01) * sr));
  for (let i = 0; i < n; i++) {
    const t = i / sr, e = huelle(t, 0.0012, ab);
    let x = bp(r()) * e * 3;
    if (koerper) x += Math.sin(2 * Math.PI * koerper * t) * huelle(t, 0.002, kab) * 0.6;
    d[i0 + i] += x * staerke;
  }
}
// Metall: Teiltöne mit eigenem Abklingen
function metall(d, sr, t0, teile, staerke = 1) {
  const i0 = Math.floor(t0 * sr);
  for (const [f, a, ab] of teile) { const n = Math.min(d.length - i0, Math.floor(ab * 7 * sr)); for (let i = 0; i < n; i++) { const t = i / sr; d[i0 + i] += Math.sin(2 * Math.PI * f * t) * a * huelle(t, 0.0008, ab) * staerke; } }
}
// Flüssigkeit: gefiltertes Rauschen mit wanderndem Band und kleinen Blasen (ansteigend, wenn sich das Gefäß füllt)
function fluss(d, sr, t0, dauer, { saat = 3, steigt = 0.6, blasen = 22, pegel = 1 } = {}) {
  const r = zufallsquelle(saat), bp = filter('band', 800, 1.4, sr), i0 = Math.floor(t0 * sr), n = Math.min(d.length - i0, Math.floor(dauer * sr));
  let f = 800, ziel = 900, blase = null;
  for (let i = 0; i < n; i++) {
    const t = i / sr, u = t / dauer;
    if (i % 220 === 0) { ziel = (650 + 650 * Math.abs(r())) * (1 + steigt * u); bp.setze(f, 1.6); }
    f += (ziel - f) * 0.004;
    const e = Math.min(1, t / 0.08) * Math.min(1, (dauer - t) / 0.12);
    let x = bp(r()) * e * 1.2;
    if (!blase && Math.abs(r()) < blasen / sr) blase = { t: 0, f: (350 + 700 * Math.abs(r())) * (1 + steigt * u), a: 0.25 + 0.3 * Math.abs(r()) };
    if (blase) { blase.t += 1 / sr; x += Math.sin(2 * Math.PI * blase.f * (1 + 2.5 * blase.t / 0.02) * blase.t) * blase.a * huelle(blase.t, 0.001, 0.006); if (blase.t > 0.03) blase = null; }
    d[i0 + i] += x * pegel;
  }
}
// Stimme: Sägezahn mit Formanten (Vokal), Tonhöhe gleitet; für Lachen und Gemurmel
function stimme(d, sr, t0, dauer, { f0 = 130, f1 = 700, f2 = 1200, pegel = 1, gleit = -0.2, hauch = 0.25, saat = 5 } = {}) {
  const r = zufallsquelle(saat), b1 = filter('band', f1, 6, sr), b2 = filter('band', f2, 8, sr), bh = filter('band', 1600, 1.2, sr);
  const i0 = Math.floor(t0 * sr), n = Math.min(d.length - i0, Math.floor(dauer * sr));
  let ph = 0;
  for (let i = 0; i < n; i++) {
    const t = i / sr, u = t / dauer, f = f0 * (1 + gleit * u);
    ph += f / sr; if (ph >= 1) ph -= 1;
    const quelle = 2 * ph - 1, e = Math.min(1, t / 0.02) * Math.min(1, (dauer - t) / 0.05);
    const h = t < 0.035 ? (1 - t / 0.035) : 0;
    d[i0 + i] += (b1(quelle) * 1.4 + b2(quelle) * 0.7) * e * pegel + bh(r()) * (hauch * e + h * 0.8) * pegel;
  }
}

// --- Die Klänge ---
export const KLAENGE = {
  gh_ring: (sr) => { const d = new Float32Array(Math.floor(0.6 * sr)); metall(d, sr, 0, [[1340, 0.5, 0.18], [2310, 0.35, 0.12], [3540, 0.25, 0.08], [4790, 0.15, 0.05]]); metall(d, sr, 0.11, [[1360, 0.22, 0.12], [2330, 0.15, 0.08]]); schlag(d, sr, 0.0, { f: 3000, q: 2, ab: 0.004, staerke: 0.4 }); return d; },
  gh_riegel: (sr) => { const d = new Float32Array(Math.floor(0.25 * sr)); schlag(d, sr, 0.0, { f: 1100, q: 4, ab: 0.022, koerper: 240, kab: 0.04, saat: 2 }); schlag(d, sr, 0.07, { f: 1400, q: 5, ab: 0.015, staerke: 0.55, saat: 3 }); return d; },
  gh_riegelZu: (sr) => { const d = new Float32Array(Math.floor(0.2 * sr)); schlag(d, sr, 0.0, { f: 1600, q: 5, ab: 0.018, koerper: 300, kab: 0.03, saat: 4 }); metall(d, sr, 0.002, [[2800, 0.12, 0.03]]); return d; },
  gh_hahn: (sr) => { const d = new Float32Array(Math.floor(0.22 * sr)); const r = zufallsquelle(7), bp = filter('band', 900, 3, sr); for (let i = 0; i < d.length; i++) { const t = i / sr; d[i] = bp(r()) * (0.6 + 0.4 * Math.sin(2 * Math.PI * 34 * t)) * Math.min(1, t / 0.01) * Math.min(1, (0.2 - t) / 0.04); } return d; },
  gh_zapfen: (sr) => { const d = new Float32Array(Math.floor(1.9 * sr)); fluss(d, sr, 0.0, 1.85, { saat: 11, steigt: 0.7, blasen: 30 }); return d; },
  gh_giessen: (sr) => { const d = new Float32Array(Math.floor(1.6 * sr)); fluss(d, sr, 0.2, 1.3, { saat: 13, steigt: 0.5, blasen: 18 }); return d; },
  gh_abstellen: (sr) => { const d = new Float32Array(Math.floor(0.2 * sr)); schlag(d, sr, 0, { f: 820, q: 3, ab: 0.018, koerper: 150, kab: 0.05, saat: 17 }); return d; },
  gh_nehmen: (sr) => { const d = new Float32Array(Math.floor(0.15 * sr)); schlag(d, sr, 0, { f: 1300, q: 2, ab: 0.012, koerper: 0, staerke: 0.6, saat: 19 }); return d; },
  gh_trinken: (sr) => {
    const d = new Float32Array(Math.floor(1.5 * sr));
    for (const [t, f] of [[0.15, 190], [0.6, 175], [1.05, 165]]) {
      const i0 = Math.floor(t * sr), bp = filter('band', 420, 3, sr), r = zufallsquelle(Math.floor(f));
      for (let i = 0; i < Math.floor(0.14 * sr); i++) { const u = i / sr; d[i0 + i] += (Math.sin(2 * Math.PI * f * (1 - 1.6 * u) * u) * 0.8 + bp(r()) * 0.6) * huelle(u, 0.012, 0.035); }
    }
    return d;
  },
  gh_muenze: (sr) => { const d = new Float32Array(Math.floor(0.3 * sr)); metall(d, sr, 0, [[3150, 0.4, 0.07], [4870, 0.3, 0.05], [6620, 0.2, 0.035], [8100, 0.12, 0.025]]); schlag(d, sr, 0, { f: 5000, q: 2, ab: 0.003, staerke: 0.3 }); return d; },
  gh_anstossen: (sr) => { const d = new Float32Array(Math.floor(0.25 * sr)); schlag(d, sr, 0, { f: 1250, q: 5, ab: 0.02, koerper: 640, kab: 0.06, saat: 23 }); schlag(d, sr, 0.004, { f: 2100, q: 6, ab: 0.012, staerke: 0.5, saat: 29 }); return d; },
  gh_loeffel: (sr) => { const d = new Float32Array(Math.floor(0.3 * sr)); const r = zufallsquelle(31), bp = filter('band', 2300, 2, sr); for (let i = 0; i < d.length; i++) { const t = i / sr; d[i] = bp(r()) * Math.sin(Math.PI * Math.min(1, t / 0.18)) * 0.6; } schlag(d, sr, 0.2, { f: 700, q: 4, ab: 0.015, staerke: 0.5, saat: 37 }); return d; },
  gh_tuch: (sr) => { const d = new Float32Array(Math.floor(1.6 * sr)); const r = zufallsquelle(41), bp = filter('band', 3200, 0.8, sr); for (let i = 0; i < d.length; i++) { const t = i / sr; d[i] = bp(r()) * (0.5 + 0.5 * Math.sin(2 * Math.PI * 3.6 * t)) * Math.min(1, t / 0.1) * Math.min(1, (1.6 - t) / 0.2) * 0.5; } return d; },
  gh_schlag: (sr) => { const d = new Float32Array(Math.floor(0.4 * sr)); schlag(d, sr, 0, { f: 650, q: 3, ab: 0.03, koerper: 105, kab: 0.09, saat: 43 }); return d; },
  gh_knack_1: (sr) => { const d = new Float32Array(Math.floor(0.08 * sr)); schlag(d, sr, 0, { f: 2600, q: 1.2, ab: 0.004, saat: 47 }); schlag(d, sr, 0.012, { f: 1800, q: 1.2, ab: 0.003, staerke: 0.4, saat: 53 }); return d; },
  gh_knack_2: (sr) => { const d = new Float32Array(Math.floor(0.08 * sr)); schlag(d, sr, 0, { f: 3400, q: 1.5, ab: 0.003, saat: 59 }); return d; },
  gh_knack_3: (sr) => { const d = new Float32Array(Math.floor(0.1 * sr)); schlag(d, sr, 0, { f: 1500, q: 1, ab: 0.006, koerper: 180, kab: 0.01, saat: 61 }); schlag(d, sr, 0.03, { f: 2900, q: 1.4, ab: 0.002, staerke: 0.5, saat: 67 }); return d; },
  // Lachen: „ha“-Silben mit fallender Tonhöhe und Hauch
  gh_lachen_1: (sr) => { const d = new Float32Array(Math.floor(1.2 * sr)); let t = 0.02; for (let k = 0; k < 6; k++) { stimme(d, sr, t, 0.11, { f0: 175 - k * 9, f1: 720, f2: 1180, gleit: -0.12, hauch: 0.35, saat: 70 + k }); t += 0.17 + 0.01 * k; } return d; },
  gh_lachen_2: (sr) => { const d = new Float32Array(Math.floor(1.0 * sr)); let t = 0.02; for (let k = 0; k < 5; k++) { stimme(d, sr, t, 0.12, { f0: 135 - k * 7, f1: 680, f2: 1100, gleit: -0.1, hauch: 0.3, saat: 80 + k }); t += 0.18; } return d; },
  // Gemurmel: mehrere Stimmen mit Silben und Satzpausen (unverständlich), etwa acht Sekunden zum Schleifen
  gh_murmeln: (sr) => murmeln(sr, 8, false),
  gh_murmeln_dumpf: (sr) => murmeln(sr, 8, true),
  // Herdfeuer (Ersatz, wenn keine Aufnahme da ist): Grollen und Knacken
  gh_herd: (sr) => {
    const L = 6, d = new Float32Array(Math.floor(L * sr)), r = zufallsquelle(97), tp = filter('tief', 260, 0.7, sr);
    let braun = 0;
    for (let i = 0; i < d.length; i++) { braun = braun * 0.995 + r() * 0.05; d[i] = tp(braun) * 0.8; }
    const r2 = zufallsquelle(101);
    for (let k = 0; k < L * 14; k++) schlag(d, sr, Math.abs(r2()) * (L - 0.1), { f: 1500 + 2500 * Math.abs(r2()), q: 1.2, ab: 0.002 + 0.005 * Math.abs(r2()), staerke: 0.2 + 0.8 * Math.abs(r2()) ** 2, saat: 200 + k });
    return d;
  },
};
function murmeln(sr, L, dumpf) {
  const d = new Float32Array(Math.floor(L * sr)), r = zufallsquelle(dumpf ? 131 : 131);
  const VOKALE = [[730, 1090], [530, 1840], [400, 2000], [570, 840], [440, 1020], [300, 870], [660, 1720]];
  const stimmen = [{ f0: 118, p: 1 }, { f0: 140, p: 0.8 }, { f0: 104, p: 0.9 }, { f0: 210, p: 0.6 }, { f0: 126, p: 0.7 }];
  for (const [n, s] of stimmen.entries()) {
    let t = Math.abs(r()) * 0.8;
    while (t < L - 0.3) {
      // ein Satz aus 4 bis 12 Silben, danach eine Pause
      const silben = 4 + Math.floor(Math.abs(r()) * 9);
      for (let k = 0; k < silben && t < L - 0.25; k++) {
        const v = VOKALE[Math.floor(Math.abs(r()) * VOKALE.length)], dauer = 0.1 + Math.abs(r()) * 0.12;
        stimme(d, sr, t, dauer, { f0: s.f0 * (1 + 0.08 * r()), f1: v[0], f2: v[1], gleit: 0.08 * r(), hauch: 0.15, pegel: s.p * (0.7 + 0.3 * Math.abs(r())), saat: 300 + n * 50 + k });
        t += dauer + 0.02 + Math.abs(r()) * 0.05;
      }
      t += 0.4 + Math.abs(r()) * 1.3;
    }
  }
  // weicher machen: Tiefpass (draußen stark gedämpft, durch Wand und Laden)
  const tp = filter('tief', dumpf ? 420 : 2600, 0.7, sr), tp2 = filter('tief', dumpf ? 420 : 2600, 0.7, sr);
  for (let i = 0; i < d.length; i++) d[i] = tp2(tp(d[i]));
  return d;
}

// --- Anbindung an die Klangmaschine ---
// teile: { K, C (CONFIG.gasthaus.ton) }
export function erzeugeGasthausTon({ K, C }) {
  const maschine = () => (K.erweiterungen && K.erweiterungen.klang && K.erweiterungen.klang.maschine) || null;
  const z = { bereit: false, erzeugt: 0, offen: Object.keys(KLAENGE), schleifen: false };
  // Varianten (eine davon wird zufällig gespielt). Sie stehen nicht als Satz in der Klangmaschine: Deren Sätze bestehen
  // aus Dateien des Spiels, und sein Klangtest prüft das (tests/x-klang.mjs).
  const SAETZE = { gh_knack: ['gh_knack_1', 'gh_knack_2', 'gh_knack_3'], gh_lachen: ['gh_lachen_1', 'gh_lachen_2'] };
  // Je Bild höchstens einen Klang erzeugen (kein Stocken), sobald der Audio-Kontext besteht
  function erzeuge() {
    const m = maschine(), k = K.ton && K.ton.kontext;
    if (!m || !k || !z.offen.length) return;
    const id = z.offen.shift(), sr = k.sampleRate || SR_STANDARD;
    try {
      const daten = KLAENGE[id](sr);
      raender(daten, sr); normiere(daten, id.startsWith('gh_murmeln') ? 0.5 : 0.75);
      const puffer = k.createBuffer(1, daten.length, sr);
      puffer.copyToChannel ? puffer.copyToChannel(daten, 0) : puffer.getChannelData(0).set(daten);
      m.registrierePuffer(id, puffer);
      z.erzeugt++;
    } catch (f) { console.error(`Gasthaus, Klang „${id}“:`, f); }
    if (!z.offen.length) z.bereit = true;
  }
  function schleifen() {
    const m = maschine();
    if (!m || z.schleifen) return;
    m.schleife('gh_murmeln', { id: 'gh_murmeln', bus: 'nah', raeumlich: true });
    m.schleife('gh_murmeln_dumpf', { id: 'gh_murmeln_dumpf', bus: 'nah', raeumlich: true });
    m.schleife('gh_herdfeuer', { id: 'gh_herd', bus: 'nah', raeumlich: true });
    m.schleife('gh_herdaufnahme', { id: 'feuer', bus: 'nah', raeumlich: true });
    z.schleifen = true;
  }
  // Einzelklang am Ort (Welt). pegel 0 … 1; nach: Verzögerung (s); ton: Tonhöhe
  let gedaempft = 0;
  function spiele(name, ort, pegel = 1, nach = 0, ton = 1) {
    const m = maschine();
    // (eigene Klänge erst, wenn alle erzeugt sind: sonst fragte die Maschine die Medien nach Dateien, die es nicht gibt)
    if (!m || (name.startsWith('gh_') && !z.bereit)) return null;
    const v = SAETZE[name];
    if (v) name = v[Math.floor(Math.random() * v.length)];
    return m.spiele(name, { ort: ort ? { x: ort.x, y: ort.y, z: ort.z } : null, weite: C.weite, nah: 1.2, bus: 'nah', pegel: pegel * C.pegel * (1 - gedaempft * C.wandDaempfung), nach, ton, tiefpass: gedaempft > 0.5 ? C.wandTiefpass : 0 });
  }
  // Je Bild: erzeugen, Schleifen führen. lage: { drin (Hörer im Haus), offen (Tür 0 … 1), mitte (Welt), herd (Welt),
  //   eigenesFeuer (kein Feuer des Dorfs: Herd selbst hörbar machen), nah (in der Nähe des Hauses) }
  function aktualisiere(dt, lage) {
    erzeuge();
    const m = maschine();
    if (!m) return;
    if (z.bereit) schleifen();
    gedaempft = lage.drin ? 0 : 1 - lage.offen * 0.7;
    if (!z.schleifen) return;
    const M = C.murmeln, R = { x: lage.mitte.x, y: lage.mitte.y, z: lage.mitte.z, weite: M.weite, nah: 2.5 };
    const klar = lage.nah ? (lage.drin ? M.innen : M.innen * lage.offen * 0.6) : 0;
    const dumpf = lage.nah && !lage.drin ? M.aussen * (1 - lage.offen * 0.5) : 0;
    m.setzeSchleife('gh_murmeln', klar * lage.leute, R);
    m.setzeSchleife('gh_murmeln_dumpf', dumpf * lage.leute, R);
    // Herdfeuer: Aufnahme des Spiels, sonst der eigene Ersatz
    const fr = { x: lage.herd.x, y: lage.herd.y, z: lage.herd.z, weite: 12, nah: 1.5 };
    const feuer = lage.eigenesFeuer && lage.nah ? C.herd * (lage.drin ? 1 : 0.25 + 0.5 * lage.offen) : 0;
    const aufnahme = m.bereit('feuer');
    m.setzeSchleife('gh_herdaufnahme', aufnahme ? feuer : 0, fr);
    m.setzeSchleife('gh_herdfeuer', aufnahme ? 0 : feuer * 0.6, fr);
  }
  return { spiele, aktualisiere, get zustand() { return { bereit: z.bereit, erzeugt: z.erzeugt, offen: z.offen.length, schleifen: z.schleifen, gedaempft: +gedaempft.toFixed(2) }; } };
}
