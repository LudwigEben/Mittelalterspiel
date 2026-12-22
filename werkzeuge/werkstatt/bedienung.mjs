// Kennzahlen der Bedienung ohne Browser: Anlaufen, Bremsen, Wenden, Drehen, Sprung, Balken, Kameranachführung und
// Perspektivwechsel, gemessen mit den Modulen des Spiels auf dem Prüfplatz der Werkstatt (Zeitschritt 1/60 s).
// Aufruf: node werkzeuge/werkstatt/bedienung.mjs
import { createServer } from 'vite';

export async function messeBedienung() {
  const lader = await createServer({ server: { middlewareMode: true }, appType: 'custom', logLevel: 'error' });
  const lade = (p) => lader.ssrLoadModule(p);
  const { CONFIG } = await lade('/src/config.js'), { erzeugePruefgelaende } = await lade('/src/werkstatt/platz.js'), { erzeugePhysikwelt } = await lade('/src/physik/physikwelt.js');
  const { erzeugeFigurbewegung } = await lade('/src/physik/figurbewegung.js'), { erzeugeKamera } = await lade('/src/figur/kamera.js'), { erzeugeFuehrung } = await lade('/src/figur/fuehrung.js');
  const { BALKEN } = await lade('/src/werkstatt/einrichtung.js');
  const gelaende = erzeugePruefgelaende(), physik = erzeugePhysikwelt(gelaende), L = BALKEN;
  physik.quader({ x: L.x, z: L.z, hx: L.halb, hz: L.dick / 2, y0: L.unter, y1: L.unter + L.dick, cannonKoerper: false });
  const bew = erzeugeFigurbewegung(gelaende, physik), f = bew.zustand, kam = erzeugeKamera(physik, gelaende);
  const ein = { kameraFolgt: true, figurSteuerung: true, kameraDaempfung: CONFIG.kamera.folgen.daempfung };
  const F = erzeugeFuehrung({ kam, f, einstellungen: ein }), dt = 1 / 60;
  const start = (x = -20, z = -30, g = 0) => { bew.setze(x, z, g); f.gier = g; kam.zustand.gier = g; f.ausdauer = f.ausdauerMax; f.erschoepft = false; kam.aktualisiere(0, f, 1.78, 1.66); };
  const lauf = (sek, e, je) => { for (let t = dt; t <= sek + 1e-9; t += dt) { const q = { x: 0, y: 0, sprint: false, schleichen: false, blickX: 0, blickY: 0, ...e, springen: !!e.springen && t < dt * 1.5 }; F.fuehreKamera(dt, q); F.bewegeFigur(bew, dt, q, kam.zustand.modus === 'ego'); kam.aktualisiere(dt, f, 1.78, 1.66); if (je) je(t); } };
  const m = {};
  for (const [n, e, v] of [['lauf', { y: 1 }, 4.8], ['sprint', { y: 1, sprint: true }, 7.7]]) {
    start(); let t90 = null, erst = 0, va = 0, aMax = 0; lauf(2, e, (t) => { if (t < dt * 1.5) erst = f.tempo; if (t90 === null && f.tempo >= 0.9 * v) t90 = t; aMax = Math.max(aMax, (f.tempo - va) / dt); va = f.tempo; });
    const z0 = f.pos.z; let steht = null, sprung = 0, ende = 0; va = f.tempo; lauf(2, {}, (t) => { if (steht === null && f.tempo < 0.02) steht = t; sprung = Math.max(sprung, va - f.tempo); if (steht !== null && !ende) ende = va - f.tempo; va = f.tempo; });
    m[n] = { bis90: t90, erstesBild: erst, beschlMax: aMax, bremsZeit: steht, bremsWeg: f.pos.z - z0, bremsMax: sprung / dt, bremsBeimStehen: ende / dt };
  }
  // Drehen: Rate über die Zeit bei vollem Stick zur Seite, im Stand und im Lauf
  start(); let g0 = f.gier, raten = []; lauf(1, { x: 1 }, () => { raten.push((f.gier - g0) / dt); g0 = f.gier; }); m.drehen = { erstesBild: raten[0], bei100ms: raten[5], voll: raten[59] };
  { let r = raten[59]; g0 = f.gier; raten = []; lauf(0.5, {}, () => { raten.push((f.gier - g0) / dt); g0 = f.gier; }); m.drehen.nachlauf = raten.reduce((a, b) => a + b * dt, 0); m.drehen.ruckEnde = Math.abs(r - raten[0]) / dt; }
  // Kehrtwende bei kamerabezogener Steuerung
  ein.figurSteuerung = false; ein.kameraFolgt = false; start(); lauf(1.5, { y: 1 }); { let t1 = null, t2 = null; lauf(2, { y: -1 }, (t) => { if (t1 === null && Math.cos(f.gier) < -0.97) t1 = t; if (t2 === null && f.geschw.z < -4.3) t2 = t; }); m.kehrtwende = { gedreht: t1, volleFahrt: t2 }; }
  ein.figurSteuerung = true; ein.kameraFolgt = true;
  // Sprung
  start(); { let ab = null, auf = null, hoch = 0; lauf(1.6, { springen: true }, (t) => { if (ab === null && !f.amBoden) ab = t; if (ab !== null && auf === null && f.amBoden) auf = t; hoch = Math.max(hoch, f.pos.y); }); m.sprung = { absprung: ab, luft: auf - ab, hoehe: hoch }; }
  // Balken: geduckt hindurch, aufrecht nicht; darunter bleibt die Figur geduckt
  start(L.x, L.z - 1.5); lauf(2, { y: 1 }); m.balken = { aufrecht: f.pos.z > L.z }; start(L.x, L.z - 1.5); lauf(0.5, { schleichen: true }); lauf(4, { y: 1, schleichen: true }); m.balken.geduckt = f.pos.z > L.z + 0.4;
  start(L.x, L.z - 1.2); lauf(0.6, { schleichen: true }); for (let i = 0; i < 300 && f.pos.z < L.z - 0.02; i++) lauf(dt, { y: 1, schleichen: true }); const zu = f.pos.z; lauf(0.6, {}); m.balken.bleibtGeduckt = Math.abs(zu - L.z) < 0.1 && f.duck > 0.9 && Math.abs(f.pos.z - zu) < 0.3; lauf(3, { y: 1 }); m.balken.richtetSichAuf = f.duck < 0.1 && f.pos.z > L.z + 1;
  // Kamera folgt: Beschleunigung der Drehung beim Einsetzen
  start(); lauf(1.5, { y: 1 }); { let k = kam.zustand.gier, w = 0, aMax = 0; lauf(1.5, { y: 1, x: 1 }, () => { const n = kam.zustand.gier, wn = (n - k) / dt; aMax = Math.max(aMax, Math.abs(wn - w) / dt); w = wn; k = n; }); m.kamera = { beschlMax: aMax, rueckstandGrad: (f.gier - kam.zustand.gier) * 57.3 }; }
  start(); lauf(1, { y: 1 }); kam.drehe(1.2, 0); lauf(dt, { y: 1, blickX: 0.001 }); { let k = kam.zustand.gier, w = 0, aMax = 0, da = null; lauf(5, { y: 1 }, (t) => { const n = kam.zustand.gier, wn = (n - k) / dt; aMax = Math.max(aMax, Math.abs(wn - w) / dt); w = wn; k = n; if (da === null && Math.abs(n - f.gier) < 0.1) da = t; }); m.kameraZurueck = { beschlMax: aMax, hinterDerFigurNach: da }; }
  // Perspektivwechsel: größter Weg der Kamera in einem Bild
  start(); lauf(0.5, {}); { const p = kam.kamera.position.clone(); let weg = 0, dauer = 0; kam.wechsle(); lauf(1, {}, (t) => { const d = kam.kamera.position.distanceTo(p); weg = Math.max(weg, d); if (d > 0.002) dauer = t; p.copy(kam.kamera.position); }); m.perspektive = { groessterSprung: weg, dauer }; }
  await lader.close();
  return m;
}
if (process.argv[1].endsWith('/bedienung.mjs')) {
  const m = await messeBedienung();
  for (const [k, w] of Object.entries(m)) console.log(k.padEnd(14), Object.entries(w).map(([a, b]) => `${a} ${typeof b === 'number' ? b.toFixed(3) : b}`).join(' · '));
  process.exit(0);
}
