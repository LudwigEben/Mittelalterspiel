// Browsertest des Mega-Auftrags, Teil R (Korrekturen aus dem Spieltest vom 18.12.2026). Prüfungen mit Zahlen je
// Teilschritt: R1 Steuerung und Kamera (Standards, Übernahme älterer Einstellungen, rückwärts, drehen, Rückschwenk
// nach Bewegung am Stück, Wisch bricht ab, Zoom, Kamerakollision, Dämpfung); R2 Abstand der Stoffschichten je Lage und
// Grafikstufe (tests/schichten.mjs), Schultern, Waffenrock mit Schlitzen, Mantel beim Reiten, Löffel; R3 Kopffreiheit in
// allen begehbaren Gebäuden (tests/kopffreiheit.mjs), Kollision mit Pferd, Tieren und Personen; R4 Kopf der Spielfigur
// (tests/kopfbewegung.mjs) und Bewegung der Dorfbewohner (Gehen, Tragen, Arbeiten, Übergänge, Zeichenaufrufe); R5 Brunnen
// (Phasenfolge, Handpunkte an Kurbel, Henkel und Gefäß, Abbruch in jeder Phase, Tragen des vollen Eimers) und Ablegen
// bzw. Einstecken (Eimer, Spielstand, Obergrenze, Knopf bei gehaltenem Stick); R6 Pferd am Zügel (Lage neben der Figur,
// Zügellänge, Hand, Haustür), Lenken (Wendung des Kopfes, Zügel der Lenkseite) und Rückwärtsrichten (Glätte, Fußfolge);
// R7 Gewässerbett, Steine und Schaum, Überblenden von Wiese und Fernbäumen, Dorfwege, gepunktete Linie; R8 Bewohner
// aus dem Figurbau (Bau aus Daten, Finger, Haarbüschel, Stufen nach Entfernung mit Überblendung, Grenzen, Durchdringung je
// Haltung, Mund, Brauen, Lächeln, Gesten, Entsorgen, Konsole auf allen Stufen, Bildserien).
// Aufruf: npm run build && TEST_OHNE_BAU=1 TEST_PORT=4186 node tests/x-rueckmeldung.mjs
// (nur einzelne Teilschritte: TEIL=R3 oder TEIL=R2,R3)
import { starteServer, oeffne } from './hilfe.mjs';
import { messeSchichtenImBrowser } from './schichten.mjs';
import { EINTRAEGE } from '../src/daten/kodex.js';
import { messeKopffreiheitImBrowser } from './kopffreiheit.mjs';
import { messeKopfImBrowser } from './kopfbewegung.mjs';
import { GASTHAUS } from '../src/daten/gasthaus.js';
import { messeSpruengeImBrowser } from './spruenge.mjs';

const ergebnisse = [];
function pruefe(name, ok, info = '') {
  ergebnisse.push({ name, ok: !!ok });
  console.log(`${ok ? '  ok   ' : 'FEHLER '} ${name}${info ? `  (${info})` : ''}`);
}
const z = (seite, fn, arg) => seite.evaluate(fn, arg);
const f2 = (x) => (Number.isFinite(x) ? x.toFixed(3) : String(x));
const grad = (r) => (r * 180 / Math.PI).toFixed(1);
const SCHLUESSEL = 'mittelalterspiel-experiment.einstellungen';
const teil = (n) => !process.env.TEIL || process.env.TEIL.split(',').includes(n);

const server = await starteServer();
let abbruch = null;
try {
  if (teil('R1')) {
  const { browser, seite, fehler } = await oeffne({ breite: 1180, hoehe: 820, steuerung: 'neu' });

  // ----- R1 Steuerung und Kamera -----
  console.log('\n— R1 Steuerung und Kamera —');
  const std = await z(seite, () => { const e = window.__spiel.einstellungen; return { folgt: e.kameraFolgt, figur: e.figurSteuerung, stand: e.stand, daempfung: e.kameraDaempfung }; });
  pruefe('Neues Spiel ohne gespeicherte Einstellungen: „Kamera folgt“ und „Steuerung nach Blickrichtung der Figur“ an', std.folgt === true && std.figur === true && std.stand === 2, JSON.stringify(std));
  // Übernahme: ein älterer Speicher (ohne stand) mit dem alten Standard „aus“ erhält den neuen Standard; eine neue
  // Wahl („aus“ mit stand 2) bleibt
  const lade = async (inhalt) => {
    await seite.evaluate(({ k, v }) => localStorage.setItem(k, JSON.stringify(v)), { k: SCHLUESSEL, v: inhalt });
    await seite.reload(); await seite.waitForFunction(() => window.__spiel, null, { timeout: 60000 });
    return z(seite, () => { const e = window.__spiel.einstellungen; return { folgt: e.kameraFolgt, figur: e.figurSteuerung, empf: e.empfindlichkeit }; });
  };
  const alt = await lade({ kameraFolgt: false, figurSteuerung: false, empfindlichkeit: 1.3 });
  const gewaehlt = await lade({ kameraFolgt: false, figurSteuerung: false, empfindlichkeit: 1.3, stand: 2 });
  const altAn = await lade({ kameraFolgt: true, figurSteuerung: false, empfindlichkeit: 1.3, stand: 2 });
  pruefe('Älterer Speicher mit dem alten Standard „aus“: einmalig neuer Standard; übrige Werte bleiben', alt.folgt && alt.figur && alt.empf === 1.3, JSON.stringify(alt));
  pruefe('Eigene Wahl nach der Umstellung bleibt erhalten (aus bleibt aus, an bleibt an)', !gewaehlt.folgt && !gewaehlt.figur && altAn.folgt && !altAn.figur);
  await seite.evaluate((k) => localStorage.removeItem(k), SCHLUESSEL);
  await seite.reload(); await seite.waitForFunction(() => window.__spiel, null, { timeout: 60000 });
  await seite.click('#s-neu'); await seite.click('#b-start');
  await seite.waitForFunction(() => window.__spiel.spiel.laeuft, null, { timeout: 60000 });

  const r1 = await z(seite, () => {
    const s = window.__spiel, f = s.f, aus = {}, K = s.kam.zustand;
    const diff = (a, b) => Math.atan2(Math.sin(a - b), Math.cos(a - b));
    s.einstellungen.hinweise = false; s.ui.verbergeHinweis(); s.pferd.verhalten.zustand.an = false; s.setzePferd(60, 60, 0, false);
    // Stick nach hinten: rückwärts bei gleicher Blickrichtung, Kamera bleibt hinter der Figur; kein Sprint rückwärts
    s.setzeFigur(-24, -2, 0.4); K.gier = 0.4; K.modus = 'schulter'; s.simuliere(0.5, { kamera: true });
    const x0 = f.pos.x, z0 = f.pos.z;
    s.simuliere(2, { y: -1, kamera: true });
    const weg = (f.pos.x - x0) * Math.sin(0.4) + (f.pos.z - z0) * Math.cos(0.4);
    aus.rueck = { gier: diff(f.gier, 0.4), weg, kam: diff(K.gier, f.gier) };
    let vMax = 0; s.simuliere(2, { y: -1, sprint: true, kamera: true }, () => { vMax = Math.max(vMax, f.tempo); });
    aus.rueckSprint = vMax;
    // Stick zur Seite: Die Figur dreht sich, die Kamera folgt (nicht von Hand gedreht)
    s.setzeFigur(-24, -2, 0.4); K.gier = 0.4; s.simuliere(0.3, { kamera: true });
    s.simuliere(1, { x: 1, kamera: true });
    aus.seite = { figur: diff(f.gier, 0.4), kam: diff(K.gier, 0.4), weg: Math.hypot(f.pos.x + 24, f.pos.z + 2) };
    // Rückschwenk: von Hand gedreht bleibt die Kamera, solange die Figur steht oder einzelne Schritte macht
    s.setzeFigur(-24, -2, 0.4); K.gier = 0.4; s.simuliere(0.5, { kamera: true });
    s.simuliere(1 / 60, { blickX: 1.2, kamera: true });
    const kg = K.gier;
    s.simuliere(10, { kamera: true });
    aus.stand10 = diff(K.gier, kg);
    s.simuliere(0.35, { y: 1, kamera: true }); s.simuliere(1.5, { kamera: true });
    aus.schritt = diff(K.gier, kg);
    // Laufen am Stück: nach etwa 2 s schwenkt sie zügig hinter die Figur
    const verlauf = []; let t = 0;
    s.simuliere(4, { y: 1, kamera: true }, () => { t += 1 / 60; verlauf.push([t, diff(K.gier, f.gier)]); });
    const erst = verlauf.find((v) => Math.abs(diff(v[1], verlauf[0][1])) > 0.02);
    aus.lauf = { beginn: erst ? erst[0] : null, ende: verlauf[verlauf.length - 1][1], anfang: verlauf[0][1] };
    // Stehen setzt den Zähler zurück: 1,5 s laufen, 0,6 s stehen, 1,5 s laufen: kein Rückschwenk; weitere 1 s: Rückschwenk
    s.setzeFigur(-24, -2, 0.4); K.gier = 0.4; s.simuliere(0.5, { kamera: true });
    s.simuliere(1 / 60, { blickX: 1.0, kamera: true }); const kg2 = K.gier;
    s.simuliere(1.5, { y: 1, kamera: true }); s.simuliere(0.6, { kamera: true }); s.simuliere(1.5, { y: 1, kamera: true });
    aus.zurueckgesetzt = diff(K.gier, kg2);
    s.simuliere(1.2, { y: 1, kamera: true });
    aus.danach = diff(K.gier, kg2);
    // Nach einem Wisch: Rückwärtsgehen und Drehen mit dem Stick zur Seite schwenken die Kamera nicht (auch nach 3 s)
    s.setzeFigur(-24, -2, 0.4); K.gier = 0.4; s.simuliere(0.5, { kamera: true });
    s.simuliere(1 / 60, { blickX: 1.0, kamera: true }); const kg4 = K.gier;
    s.simuliere(3, { y: -1, kamera: true }); aus.rueckNachWisch = diff(K.gier, kg4);
    s.simuliere(1.5, { x: 1, kamera: true }); aus.seiteNachWisch = diff(K.gier, kg4);
    // Ein Wisch während des Rückschwenks bricht ihn ab
    s.setzeFigur(-24, -2, 0.4); K.gier = 0.4; s.simuliere(0.5, { kamera: true });
    s.simuliere(1 / 60, { blickX: 1.2, kamera: true });
    s.simuliere(2.4, { y: 1, kamera: true });
    s.simuliere(1 / 60, { blickX: 0.3, kamera: true }); const kg3 = K.gier;
    s.simuliere(1.0, { y: 1, kamera: true });
    aus.abbruch = diff(K.gier, kg3);
    // Reiten: Stick nach hinten lässt das Pferd langsam zurücktreten, die Kamera bleibt hinter ihm
    s.setzePferd(-26, -2, Math.PI / 2, true); K.gier = Math.PI / 2; s.simuliere(1, { kamera: true });
    const pz = s.pferd.zustand, px0 = pz.pos.x, pz0 = pz.pos.z; let pv = 0, rueck = false;
    s.simuliere(2, { y: -1, kamera: true }, () => { pv = Math.max(pv, pz.tempo); rueck = rueck || !!pz.rueckwaerts; });
    aus.pferd = { tempo: pv, rueck, weg: (pz.pos.x - px0) * Math.sin(pz.gier) + (pz.pos.z - pz0) * Math.cos(pz.gier), gier: diff(pz.gier, Math.PI / 2), kam: diff(K.gier, pz.gier) };
    s.setzePferd(60, 60, 0, false);
    // Ego-Sicht: Stick zur Seite dreht die Sicht
    s.setzeFigur(-24, -2, 0.4); K.gier = 0.4; K.modus = 'ego'; s.simuliere(0.3, { kamera: true });
    s.simuliere(0.5, { x: 1, kamera: true }); aus.ego = diff(K.gier, 0.4); K.modus = 'schulter';
    return aus;
  });
  pruefe('Stick nach hinten: rückwärts bei gleicher Blickrichtung, die Kamera bleibt hinter der Figur', Math.abs(r1.rueck.gier) < 0.02 && r1.rueck.weg < -2 && Math.abs(r1.rueck.kam) < 0.05, `Blick ${grad(r1.rueck.gier)}°, Weg ${f2(r1.rueck.weg)} m, Kamera ${grad(r1.rueck.kam)}°`);
  pruefe('Kein Sprint rückwärts (höchstens 1,7 m/s)', r1.rueckSprint <= 1.75, f2(r1.rueckSprint) + ' m/s');
  pruefe('Stick zur Seite: Die Figur dreht sich, die Kamera folgt', Math.abs(r1.seite.figur) > 1.2 && Math.abs(r1.seite.kam) > 0.3 && r1.seite.weg < 0.3, `Figur ${grad(r1.seite.figur)}°, Kamera ${grad(r1.seite.kam)}°, Weg ${f2(r1.seite.weg)} m`);
  pruefe('Von Hand gedreht: Steht die Figur, bleibt die Kamera (nach 10 s unverändert)', Math.abs(r1.stand10) < 0.005, grad(r1.stand10) + '°');
  pruefe('Ein einzelner Schritt löst keinen Rückschwenk aus', Math.abs(r1.schritt) < 0.005, grad(r1.schritt) + '°');
  pruefe('Nach etwa 2 s Laufen am Stück schwenkt sie zügig hinter die Figur', r1.lauf.beginn !== null && r1.lauf.beginn >= 1.9 && r1.lauf.beginn <= 2.6 && Math.abs(r1.lauf.ende) < 0.15, `Beginn nach ${f2(r1.lauf.beginn)} s, Abweichung ${grad(r1.lauf.anfang)}° → ${grad(r1.lauf.ende)}°`);
  pruefe('Stehen setzt den Zähler zurück (1,5 s + 1,5 s Laufen mit Halt dazwischen: kein Rückschwenk; danach schon)', Math.abs(r1.zurueckgesetzt) < 0.005 && Math.abs(r1.danach) > 0.1, `${grad(r1.zurueckgesetzt)}°, danach ${grad(r1.danach)}°`);
  pruefe('Nach einem Wisch: Rückwärtsgehen (3 s) und Drehen mit dem Stick zur Seite schwenken die Kamera nicht', Math.abs(r1.rueckNachWisch) < 0.005 && Math.abs(r1.seiteNachWisch) < 0.005, `${grad(r1.rueckNachWisch)}° / ${grad(r1.seiteNachWisch)}°`);
  pruefe('Ein Wisch während des Rückschwenks bricht ihn ab', Math.abs(r1.abbruch) < 0.005, grad(r1.abbruch) + '° in 1 s nach dem Wisch');
  pruefe('Reiten: Stick nach hinten, das Pferd tritt langsam zurück, die Kamera bleibt hinter ihm', r1.pferd.rueck && r1.pferd.tempo > 0.2 && r1.pferd.tempo <= 0.75 && r1.pferd.weg < -0.4 && Math.abs(r1.pferd.gier) < 0.05 && Math.abs(r1.pferd.kam) < 0.05, `höchstens ${f2(r1.pferd.tempo)} m/s, Weg ${f2(r1.pferd.weg)} m, Drehung ${grad(r1.pferd.gier)}°, Kamera ${grad(r1.pferd.kam)}°`);
  pruefe('Ego-Sicht: Stick zur Seite dreht die Sicht', Math.abs(r1.ego) > 0.5, grad(r1.ego) + '°');

  // Zoom: Spreizen über die halbe Bildbreite verdoppelt den Faktor; schneller und weiter hinaus; Kamerakollision
  const pinch = await z(seite, async () => {
    const s = window.__spiel, el = document.getElementById('leinwand') || document.querySelector('canvas'), W = innerWidth;
    s.kam.setzeZoom(1); await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
    const vor = s.kam.zustand.zoom;
    const ev = (typ, id, x, y) => el.dispatchEvent(new PointerEvent(typ, { pointerId: id, clientX: x, clientY: y, pointerType: 'touch', isPrimary: id === 11, bubbles: true }));
    ev('pointerdown', 11, 500, 420); ev('pointerdown', 12, 700, 420);
    for (let i = 1; i <= 10; i++) ev('pointermove', 12, 700 + (W / 2) * i / 10, 420);
    ev('pointerup', 12, 700 + W / 2, 420); ev('pointerup', 11, 500, 420);
    for (let i = 0; i < 40 && Math.abs(s.kam.zustand.zoom - vor) < 1e-6; i++) await new Promise((r) => setTimeout(r, 100));
    return { vor, nach: s.kam.zustand.zoom };
  });
  pruefe('Zwei Finger über die halbe Bildbreite gespreizt: Faktor etwa verdoppelt', Math.abs(pinch.nach / pinch.vor - 2) < 0.2, `${f2(pinch.vor)} → ${f2(pinch.nach)}`);
  const zoom = await z(seite, () => {
    const s = window.__spiel, k = s.kam, C = s.CONFIG, aus = {};
    const schritt = (n) => { for (let i = 0; i < n; i++) k.aktualisiere(1 / 60, s.f, s.figur.masse.groesse, s.figur.masse.augen); };
    s.setzeFigur(-24, -2, 0.4); k.zustand.gier = 0.4; k.zustand.modus = 'schulter'; k.setzeZoom(1); schritt(120);
    const a1 = k.zustand.abstand;
    k.setzeZoom(C.zoom.min); schritt(9); aus.zoomIst = k.zustand.zoomIst; schritt(51);
    aus.weit = { vorher: a1, nach1s: k.zustand.abstand, min: C.zoom.min, reitenMin: C.zoom.reitenMin };
    // im Wohnhaus: Die Kamera rückt an der Wand heran (Mindestabstand, bei Bedarf Blick durch die Wand)
    const g = s.dorf.gebaeude.find((x) => x.id === 'wohnhaus1'), m = s.dorf.welt(g, 0, 0);
    s.setzeFigur(m.x, m.z, g.dreh); k.zustand.gier = g.dreh; k.setzeZoom(C.zoom.min); schritt(180);
    const soll = C.kamera.schulterAbstand / C.zoom.min;
    aus.haus = { abstand: k.zustand.abstand, frei: k.zustand.frei, soll, minAb: C.kamera.minAbstand, innen: !!s.dorf.innen(s.f.pos.x, s.f.pos.z) };
    // am Hang (steilste begehbare Stelle in Dorfnähe, Blick hangab): Die Kamera bleibt über dem Gelände
    let best = null;
    for (let x = -300; x <= 300; x += 6) for (let zz = -300; zz <= 300; zz += 6) {
      if (s.gelaende.wassertiefe(x, zz) > 0 || s.physik.blockiert(x, zz, s.gelaende.hoehe(x, zz), 0.6)) continue;
      const gx = (s.gelaende.hoehe(x + 1, zz) - s.gelaende.hoehe(x - 1, zz)) / 2, gz = (s.gelaende.hoehe(x, zz + 1) - s.gelaende.hoehe(x, zz - 1)) / 2, n = Math.hypot(gx, gz);
      if (n < 0.62 && (!best || n > best.n)) best = { x, z: zz, n, gier: Math.atan2(-gx, -gz) };
    }
    s.setzeFigur(best.x, best.z, best.gier); k.zustand.gier = best.gier; k.zustand.neigung = 0.5; k.setzeZoom(C.zoom.min); schritt(180);
    const q = k.kamera.position; aus.hang = { ueber: q.y - s.gelaende.hoehe(q.x, q.z), steig: best.n, x: best.x, z: best.z };
    k.zustand.neigung = -0.08; k.setzeZoom(1); schritt(60);
    return aus;
  });
  pruefe('Zoom folgt schneller (nach 0,15 s mindestens 90 % des Wegs)', zoom.zoomIst < 0.3 + (1 - 0.3) * 0.1 + 0.01, `Faktor nach 0,15 s ${f2(zoom.zoomIst)} (Ziel ${zoom.weit.min})`);
  pruefe('Weiter hinaus: kleinste Zoomstufe 0,3 (Reiten 0,45), Abstand nach 1 s mehr als dreimal so groß', zoom.weit.min === 0.3 && zoom.weit.reitenMin === 0.45 && zoom.weit.nach1s > zoom.weit.vorher * 2.9, `${f2(zoom.weit.vorher)} m → ${f2(zoom.weit.nach1s)} m`);
  pruefe('Kamerakollision bleibt bei kleinster Zoomstufe: im Haus rückt sie heran (Mindestabstand), am Hang bleibt sie über dem Gelände', zoom.haus.innen && zoom.haus.abstand <= Math.max(zoom.haus.minAb, zoom.haus.frei - 0.1) + 0.15 && zoom.haus.abstand < zoom.haus.soll * 0.5 && zoom.hang.ueber >= 0.25, `Haus: ${f2(zoom.haus.abstand)} m statt ${f2(zoom.haus.soll)} m (frei ${f2(zoom.haus.frei)} m); Hang (Steigung ${f2(zoom.hang.steig)}) ${f2(zoom.hang.ueber)} m über dem Boden`);

  // Dämpfung: Regler in den Einstellungen; doppelte Dämpfung folgt etwa halb so schnell
  const daempf = await z(seite, () => {
    const s = window.__spiel, K = s.kam.zustand, aus = {};
    const diff = (a, b) => Math.atan2(Math.sin(a - b), Math.cos(a - b));
    // (nach 3 s Laufen am Stück folgt die Kamera; dann um 1 rad versetzt und 0,3 s weiter: wie weit holt sie auf?)
    for (const d of [1, 2]) {
      s.einstellungen.kameraDaempfung = d;
      s.setzeFigur(-24, -2, 0.4); K.gier = 0.4; s.simuliere(0.5, { kamera: true });
      s.simuliere(3, { y: 1, kamera: true });
      K.gier = s.f.gier + 1.0; s.simuliere(0.3, { y: 1, kamera: true });
      aus[d] = 1.0 - Math.abs(diff(K.gier, s.f.gier));
    }
    s.einstellungen.kameraDaempfung = s.CONFIG.kamera.folgen.daempfung;
    aus.standard = s.CONFIG.kamera.folgen.daempfung;
    return aus;
  });
  const regler = await z(seite, () => !!document.querySelector('#e-daempfung') || window.__spiel.ui.seiten?.includes?.('einstellungen'));
  pruefe('Kamera-Dämpfung: Standard 1,5-mal die bisherige Zeitkonstante; höhere Dämpfung folgt langsamer', daempf.standard === 1.5 && daempf[2] < daempf[1] * 0.75 && daempf[2] > 0.02, `aufgeholt in 0,3 s: Dämpfung 1 ${grad(daempf[1])}°, 2 ${grad(daempf[2])}°`);
  pruefe('Regler „Kamera-Dämpfung“ in den Einstellungen', regler !== false);

  pruefe('Keine Konsolenfehler (R1)', fehler.length === 0, fehler.slice(0, 3).join(' | '));
  await browser.close();
  }

  // ----- R2 Durchdringungen und Kleidung -----
  if (teil('R2')) {
  console.log('\n— R2 Durchdringungen und Kleidung —');
  const r2 = await oeffne({ breite: 800, hoehe: 600, ausstattung: 'standard' });
  const s2 = r2.seite;
  await s2.click('#s-neu'); await s2.click('#b-start');
  await s2.waitForFunction(() => window.__spiel.spiel.laeuft, null, { timeout: 60000 });
  await s2.evaluate(`window.__messe = ${messeSchichtenImBrowser.toString()};`);
  // Lagen (3.2): je Lage über einen Zyklus in Schritten gemessen; Zahl der Ecken unter 1 cm (Höchstwert), kleinster
  // Abstand (negativ: eingedrungen)
  const lagen = (stufe, nur) => z(s2, ({ stufe, nur }) => {
    const s = window.__spiel, aus = {}, OST = Math.PI / 2;
    s.einstellungen.hinweise = false; s.ui.verbergeHinweis(); s.pferd.verhalten.zustand.an = false; s.wetter.halteFest('sonne'); s.qualitaet.setzeModus(stufe); s.spiel.pausiert = true;
    if (s.reiten.zustand.zustand !== 'frei') { s.setzePferd(60, 60, 0, false); s.simuliere(0.5); }
    const probe = (name, vor, e, dauer, schritt, opt = {}) => {
      if (nur && !nur.includes(name)) return;
      vor();
      const w = { zahl: 0, min: 9, je: {}, auf: 0, aufMin: 9 };
      for (let t = 0; t < dauer; t += schritt) {
        s.simuliere(schritt, typeof e === 'function' ? e(t) : e);
        const m = window.__messe({ grenze: 0.01, pferd: !!opt.pferd });
        w.zahl = Math.max(w.zahl, m.zahl); w.min = Math.min(w.min, m.min); w.auf = Math.max(w.auf, m.auf); if (m.aufMin !== null) w.aufMin = Math.min(w.aufMin, m.aufMin);
        for (const [k, v] of Object.entries(m.je)) w.je[k] = Math.max(w.je[k] || 0, v);
      }
      aus[name] = w;
    };
    const frei = () => { s.setzePferd(60, 60, 0, false); s.setzeFigur(-200, 200, OST); s.simuliere(1.5); };
    probe('stehen', frei, {}, 1.0, 0.2);
    probe('gehen', () => { frei(); s.simuliere(1, { y: 1, tempoMax: 1.6 }); }, { y: 1, tempoMax: 1.6 }, 1.2, 0.1);
    probe('laufen', () => { frei(); s.simuliere(1, { y: 1 }); }, { y: 1 }, 1.0, 0.1);
    probe('sprint', () => { frei(); s.simuliere(1, { y: 1, sprint: true }); }, { y: 1, sprint: true }, 1.0, 0.1);
    probe('schleichen', () => { frei(); s.simuliere(1, { y: 1, schleichen: true }); }, { y: 1, schleichen: true }, 1.2, 0.1);
    probe('hocke', () => { frei(); }, { schleichen: true }, 1.0, 0.2);
    probe('sprung', () => { frei(); s.simuliere(0.5, { y: 1 }); }, (t) => ({ y: 1, springen: t < 0.05 }), 1.0, 0.05);
    probe('sitzen', () => {
      const sitz = s.dorf.sitze.get('kirche-bank-n1'), g = s.dorf.gebaeude.find((q) => q.id === 'kapelle');
      s.setzeFigur(sitz.ax, sitz.az, sitz.gier, g.y0 + 0.05); s.simuliere(0.3);
      for (let t = 0; t < 6 && !(s.interaktion.zustand.kandidat && s.interaktion.zustand.kandidat.id === 'kirche-bank-n1'); t += 0.25) s.simuliere(0.25);
      s.aktion('aktion'); for (let t = 0; t < 6 && s.interaktion.zustand.phase !== 'sitzen'; t += 1 / 30) s.simuliere(1 / 30);
    }, {}, 1.0, 0.2);
    if (s.interaktion.aktiv) { s.aktion('aktion'); for (let i = 0; i < 180 && s.interaktion.aktiv; i++) s.simuliere(1 / 30); }
    probe('treppe', () => { frei(); const t = s.WELT.treppen.find((q) => q.id === 'treppe-flach'); s.setzeFigur(t.x, t.z + 3.2, Math.PI); s.simuliere(0.5); }, { y: 1, tempoMax: 2.2 }, 2.4, 0.15);
    probe('leiter', () => {
      const l = s.dorf.ziele.find((q) => q.art === 'leiter' && q.ende === 'unten');
      s.setzeFigur(l.x + Math.sin(l.gier || 0) * 0.6, l.z + Math.cos(l.gier || 0) * 0.6, (l.gier || 0) + Math.PI, l.y ?? null); s.simuliere(0.3);
      for (let t = 0; t < 5 && !(s.interaktion.zustand.kandidat && s.interaktion.zustand.kandidat.art === 'leiter'); t += 0.25) s.simuliere(0.25);
      s.aktion('aktion'); s.simuliere(1.2);
    }, {}, 1.6, 0.2);
    if (s.interaktion.aktiv) { for (let i = 0; i < 300 && s.interaktion.aktiv; i++) s.simuliere(1 / 30); }
    probe('schwimmen', () => { s.setzeFigur(95, 60, OST); s.simuliere(5, { y: 1, tempoMax: 1.9 }); }, { y: 1, tempoMax: 1.9 }, 1.2, 0.15);
    probe('aufsitzen', () => { frei(); s.setzePferd(-30, 30, 0.3, false); const p = s.pferd.zustand; s.setzeFigur(p.pos.x + Math.cos(p.gier) * 1.4, p.pos.z - Math.sin(p.gier) * 1.4, 0); s.reiten.sitzeAuf(); s.simuliere(0.6); }, {}, 2.2, 0.1, { pferd: true });
    for (let i = 0; i < 200 && s.reiten.zustand.zustand !== 'reitet' && s.reiten.zustand.zustand !== 'frei'; i++) s.simuliere(1 / 30);
    probe('reiten-stand', () => { s.setzePferd(-200, 200, OST, true); s.simuliere(1.5); }, {}, 1.0, 0.2, { pferd: true });
    probe('reiten-schritt', () => { s.setzePferd(-200, 200, OST, true); s.simuliere(1.5, { y: 0.4 }); }, { y: 0.4 }, 1.2, 0.1, { pferd: true });
    probe('reiten-trab', () => { s.setzePferd(-200, 200, OST, true); s.simuliere(2, { y: 1 }); }, { y: 1 }, 1.0, 0.1, { pferd: true });
    probe('reiten-galopp', () => { s.setzePferd(-200, 200, OST, true); s.simuliere(3, { y: 1, sprint: true }); }, { y: 1, sprint: true }, 1.0, 0.1, { pferd: true });
    s.setzePferd(60, 60, 0, false); s.simuliere(0.5);
    return aus;
  }, { stufe, nur });
  const ALLE = null, AUSWAHL = ['gehen', 'sprint', 'schleichen', 'sprung', 'aufsitzen', 'reiten-galopp'];
  for (const [stufe, nur] of [['mittel', ALLE], ['hoch', AUSWAHL], ['niedrig', AUSWAHL]]) {
    const L = await lagen(stufe, nur);
    for (const [name, w] of Object.entries(L)) pruefe(`Schichten (${stufe}, ${name}): keine Ecke von Mantel oder Waffenrock näher als 1 cm an dem, was darunter liegt; Gürtelwaffen über dem Waffenrock ohne Durchdringung`, w.zahl === 0 && w.auf === 0, `${w.zahl} Ecken; kleinster Abstand ${f2(w.min)} m${w.zahl ? ' ' + JSON.stringify(w.je) : ''}; Waffe über Waffenrock: kleinster Abstand ${f2(w.aufMin)} m, eingedrungen ${w.auf}`);
  }
  const E = await lagen('einfach', AUSWAHL);
  for (const [name, w] of Object.entries(E)) pruefe(`Schichten (einfach, ${name}): ohne Durchdringung`, w.min >= 0 && w.auf === 0, `kleinster Abstand ${f2(w.min)} m; unter 1 cm: ${w.zahl}; Waffe über Waffenrock eingedrungen ${w.auf}`);

  // Schultern (3.3): Strahlen von oben, vorn und hinten auf die Schulterkuppe treffen zuerst Stoff, kein Kettenhemd
  const kuppe = await z(s2, () => {
    const s = window.__spiel, fi = s.figur;
    const V = s.f.pos.constructor;
    fi.wurzel.updateWorldMatrix(true, true);
    const netze = []; fi.wurzel.traverse((o) => { if (o.isMesh && o.visible) { let sicht = true; for (let q = o; q; q = q.parent) if (!q.visible) sicht = false; if (sicht) netze.push(o); } });
    const ray = new s.Raycaster();
    const treffer = [];
    for (const a of fi.arme) {
      const P = new V(); a.schulter.getWorldPosition(P);
      // (Kuppe: über dem Schultergelenk; Richtungen von oben, vorn und hinten im Raum der Figur)
      const g = s.f.gier, vor = new V(Math.sin(g), 0, Math.cos(g));
      for (const [name, d] of [['oben', new V(0, -1, 0)], ['vorn', vor.clone().negate()], ['hinten', vor.clone()]]) {
        const start = P.clone().addScaledVector(d, -0.6).add(new V(0, 0.03, 0));
        ray.set(start, d); ray.far = 0.9;
        const h = ray.intersectObjects(netze, false)[0];
        // (die Kappe ist Teil des Oberarmnetzes: Ecken ab userData.kappe.start)
        const k = h && h.object.userData.kappe, teil = !h ? '-' : k && h.face && h.face.a >= k.start ? 'schulterkappe' : h.object.name || (h.object.parent && h.object.parent.name) || 'netz';
        treffer.push(`${a.seite > 0 ? 'links' : 'rechts'}-${name}:${teil}`);
      }
    }
    return treffer;
  });
  const KETTE = /^(brust|oberarm|unterarm)$/;
  pruefe('Schultern: von oben, vorn und hinten zuerst Stoff (Schulterkappe, Waffenrock oder Mantel), kein Kettenmuster', kuppe.every((t) => !KETTE.test(t.split(':')[1])), kuppe.join(', '));

  // Waffenrock mit Schlitzen (3.4): zwei Bahnen, vorn und hinten bis zur Hüfte geschlitzt, Kreuze auf dem Oberteil
  const rock = await z(s2, () => {
    const r = window.__spiel.figur.rock, d = r && r.userData;
    return { name: r && r.name, bahnen: d && d.bahnen ? d.bahnen.map((b) => ({ a0: +b.a0.toFixed(2), a1: +b.a1.toFixed(2), oben: +b.yOben.toFixed(3), unten: +b.yUnten.toFixed(3) })) : null, oberteil: !!(d && d.rock && d.rock.oberteil) };
  });
  pruefe('Waffenrock aus zwei Bahnen mit Schlitz vorn und hinten bis zur Hüfte, Oberteil darüber', rock.name === 'waffenrock' && rock.bahnen && rock.bahnen.length === 2 && rock.oberteil, JSON.stringify(rock.bahnen));

  // Mantel beim Reiten (3.5): Saum seitlich nicht breiter als Rumpf des Pferdes plus Bein des Reiters (0,15 m)
  const mantel = await z(s2, () => {
    const s = window.__spiel, aus = {};
    s.qualitaet.setzeModus('mittel');
    const messe = () => {
      const m = s.figur.mantel, d = m.userData.tuch, p = m.geometry.attributes.position, mo = s.pferd.modell, k = mo.massstab;
      m.updateWorldMatrix(true, false); mo.rumpf.updateWorldMatrix(true, false);
      const inv = mo.rumpf.matrixWorld.clone().invert(), v = new (m.position.constructor)();
      let ymin = Infinity; for (let i = 0; i < d.anzahl; i++) ymin = Math.min(ymin, p.getY(i));
      let ueber = -1;
      for (let i = 0; i < d.anzahl; i++) {
        if (p.getY(i) > ymin + 0.06) continue;
        v.set(p.getX(i), p.getY(i), p.getZ(i)).applyMatrix4(m.matrixWorld).applyMatrix4(inv);
        const zz = v.z / k; if (zz < -0.84 || zz > 0.84) continue;
        ueber = Math.max(ueber, Math.abs(v.x) - mo.rumpfBei(zz).rx * k);
      }
      return +ueber.toFixed(3);
    };
    // (Beine des Reiters: wie weit Knie samt Oberschenkel seitlich über den Rumpf des Pferdes hinausreichen)
    const beine = () => {
      const mo = s.pferd.modell, k = mo.massstab, inv = mo.rumpf.matrixWorld.clone().invert(), H = s.figur.masse.groesse, v = new (s.f.pos.constructor)();
      let ueber = 0;
      for (const b of s.figur.beine) { b.unter.getWorldPosition(v); v.applyMatrix4(inv); const zz = Math.max(-0.84, Math.min(0.84, v.z / k)); ueber = Math.max(ueber, Math.abs(v.x) + 0.048 * H - mo.rumpfBei(zz).rx * k); }
      return +ueber.toFixed(3);
    };
    s.setzePferd(-200, 200, Math.PI / 2, true); s.simuliere(2); aus.stand = messe(); aus.beine = beine();
    s.simuliere(2, { y: 1 }); aus.trab = messe();
    s.setzePferd(60, 60, 0, false); s.simuliere(0.5);
    return aus;
  });
  pruefe('Mantel im Sattel: Saum seitlich nicht breiter als Rumpf des Pferdes plus Beine des Reiters (Stand, Trab)', mantel.stand <= mantel.beine + 0.02 && mantel.trab <= mantel.beine + 0.02, `Überstand Stand ${f2(mantel.stand)} m, Trab ${f2(mantel.trab)} m; Beine ${f2(mantel.beine)} m`);

  // Löffel (3.6): Eintopf am Schanktisch; Kuppen am Stiel, Schale vor dem Mund
  const loeffel = await z(s2, () => {
    const s = window.__spiel, G = s.erweiterungen.gasthaus, h = G.haus, O = G.daten.orte, aus = { kuppen: 0, schale: Infinity, faust: false };
    s.spiel.pausiert = false; s.tageslauf.setzeStunden(24 + 15); s.erweiterungen.auftraege.zustand.pf = 200;
    const q = h.welt(O.gastStand.x, O.gastStand.z + 0.55); s.setzeFigur(q.x, q.z, O.gastStand.gier + h.dreh); s.simuliere(0.5);
    const kand = () => s.interaktion.zustand.kandidat && s.interaktion.zustand.kandidat.id === 'gasthaus-schank';
    for (let t = 0; t < 3 && !kand(); t += 0.1) s.simuliere(0.1);
    s.aktion('aktion'); for (let t = 0; t < 4 && !G.schank.zustand.offen; t += 1 / 30) s.simuliere(1 / 30);
    G.schank.waehle({ art: 'eintopf', preis: 1 });
    for (let t = 0; t < 90 && !G.schank.zustand.bereit; t += 0.5) s.simuliere(0.5);
    aus.bereit = G.schank.zustand.bereit;
    for (let k = 0; k < 3 && !kand(); k++) s.simuliere(0.2);
    s.aktion('aktion');
    const arm = s.figur.arme.find((a) => a.seite === -1);
    let warHeben = false;
    for (let i = 0; i < 400 && s.interaktion.aktiv; i++) {
      s.simuliere(1 / 30); s.figur.wendeGriffAn(true, 1 / 30);
      const ph = s.interaktion.zustand.phase, m = G.schank.messe();
      // (nach dem Wechsel der Handform, etwa 0,15 s: dann liegt die Faust)
      if (arm.form === 'faust' && arm.hand.zustand.t >= 1) { aus.faust = true; aus.kuppen = Math.max(aus.kuppen, ...arm.hand.kuppen().map(Math.abs)); }
      if (ph === 'heben') warHeben = true;
      // (am Ende des Hebens: die Schale am Mund)
      if (warHeben && ph !== 'heben') { if (m.schaleMund !== undefined) aus.schale = Math.min(aus.schale, m.schaleMund); warHeben = false; }
      if (ph === 'heben' && m.schaleMund !== undefined) aus.schaleZuletzt = m.schaleMund;
    }
    if (aus.schale === Infinity && aus.schaleZuletzt !== undefined) aus.schale = aus.schaleZuletzt;
    return aus;
  });
  pruefe('Löffel: Faustgriff, Kuppen am Stiel innerhalb 3 mm', loeffel.faust && loeffel.kuppen <= 0.003, `größter Abstand ${f2(loeffel.kuppen)} m; ${loeffel.bereit}`);
  pruefe('Löffel: Schale am Ende des Hebens am Punkt 5 mm vor dem Mund (höchstens 3 mm daneben)', loeffel.schale <= 0.003, `${f2(loeffel.schale)} m`);
  const kodex = (EINTRAEGE.find((k) => k.id === 'waffenrock') || {}).abweichung || '';
  pruefe('Kodex „waffenrock“: Schlitz als ungeprüft vermerkt (Feld abweichung)', /geschlitzt/.test(kodex) && /ungeprüft/.test(kodex), kodex.slice(0, 60) + '…');
  pruefe('Keine Konsolenfehler (R2)', r2.fehler.length === 0, r2.fehler.slice(0, 3).join(' | '));
  await r2.browser.close();
  }

  // ----- R3 Gebäude und Kollisionen -----
  if (teil('R3')) {
  console.log('\n— R3 Gebäude und Kollisionen —');
  const r3 = await oeffne({ breite: 900, hoehe: 640 });
  const s3 = r3.seite;
  await s3.click('#s-neu'); await s3.click('#b-start');
  await s3.waitForFunction(() => window.__spiel.spiel.laeuft, null, { timeout: 60000 });
  await s3.evaluate(() => { const s = window.__spiel; s.einstellungen.hinweise = false; s.ui.verbergeHinweis(); s.pferd.verhalten.zustand.an = false; s.wetter.halteFest('sonne'); s.qualitaet.setzeModus('mittel'); });
  // Kopffreiheit (4.1): kleinste freie Höhe je Gebäude über allen begehbaren Stellen (Raster 0,25 m)
  await s3.evaluate(`window.__kopf = ${messeKopffreiheitImBrowser.toString()};`);
  const kopf = await z(s3, () => window.__kopf({ grenze: 2.15 }));
  console.log('    Kopffreiheit (kleinste freie Höhe je Gebäude, m): ' + Object.entries(kopf).map(([id, e]) => `${id} ${e.min} (${e.punkte} Stellen)`).join(', '));
  for (const [id, e] of Object.entries(kopf)) pruefe(`Kopffreiheit ${id}: an allen begehbaren Stellen mindestens 2,15 m`, e.punkte > 0 && e.unter.length === 0, `kleinste ${e.min} m bei ${e.punkte} Stellen${e.unter.length ? '; darunter: ' + JSON.stringify(e.unter.slice(0, 4)) : ''}`);
  // Pferd (4.2): Die Figur läuft aus mehreren Richtungen gegen das stehende Pferd (Kamera hinter der Figur, damit „vorwärts“
  // auf das Pferd zu führt)
  const pferd = await z(s3, () => {
    const s = window.__spiel, P = s.CONFIG.pferd, F = s.CONFIG.figur, pz = s.pferd.zustand;
    s.setzePferd(-30, 20, 0, false); s.simuliere(0.3);
    let min = Infinity, nah = 0;
    for (const w of [0, Math.PI / 2, Math.PI, -Math.PI / 2, 0.6]) {
      const ax = pz.pos.x + Math.sin(w) * 3, az = pz.pos.z + Math.cos(w) * 3;
      s.setzeFigur(ax, az, w + Math.PI); s.kam.zustand.gier = w + Math.PI; s.simuliere(0.2);
      let lauf = Infinity;
      s.simuliere(2.5, { y: 1 }, () => {
        const fx = Math.sin(pz.gier), fz = Math.cos(pz.gier);
        for (const ab of [P.kreisAbstand, 0, -P.kreisAbstand]) lauf = Math.min(lauf, Math.hypot(s.f.pos.x - (pz.pos.x + fx * ab), s.f.pos.z - (pz.pos.z + fz * ab)));
      });
      min = Math.min(min, lauf);
      if (lauf < P.radius + F.radius + 0.2) nah++;
    }
    return { min, summe: P.radius + F.radius, nah };
  });
  pruefe('Figur gegen das stehende Pferd: Mittelpunktabstand nie unter der Summe der Kollisionsradien (5 Anläufe bis ans Pferd)', pferd.nah === 5 && pferd.min >= pferd.summe - 0.01, `kleinster Abstand ${f2(pferd.min)} m, Summe ${f2(pferd.summe)} m, ${pferd.nah} von 5 Anläufen am Pferd`);
  // Tiere (4.3): Rind, Schaf, Schwein, Hund halten kurz still; die Figur läuft quer auf Kopfende, Mitte und Kruppe zu
  // (freie Anlaufrichtung ohne Zaun oder Wand); das Tier darf wie bisher zur Seite treten. Gemessen wird der Abstand zur
  // Mittellinie des Rumpfs als Kapsel (Länge ohne Kopf, an den Enden um die halbe Breite gerundet)
  const tiere = await z(s3, () => {
    const s = window.__spiel, E = s.erweiterungen.tiere, P = s.physik, aus = {};
    for (const art of ['rind', 'schaf', 'schwein', 'hofhund']) {
      const t = E.tiere.find((q) => q.an && q.A && (q.art === art || q.A.name.toLowerCase() === art || q.A.modell === art || (art === 'hofhund' && q.A.wesen === 'hund')) && q.A.gestalt);
      if (!t) { aus[art] = null; continue; }
      let min = Infinity, laeufe = 0, nah = 0;
      for (const ab of [0.4, 0, -0.4]) {
        for (let k = 0; k < 32; k++) {
          const sx = Math.sin(t.gier), sz = Math.cos(t.gier), L = t.A.gestalt.laenge * ab, cx = t.pos.x + sx * L, cz = t.pos.z + sz * L;
          const weite = k < 16 ? 2.2 : 1.5, w = (t.gier || 0) + Math.PI / 2 + ((k % 16) * Math.PI) / 8, x0 = cx + Math.sin(w) * weite, z0 = cz + Math.cos(w) * weite;
          // (Weg frei bis 0,6 m vor die Körpermitte; ein Zaun oder eine Hütte gleich neben dem Tier stört nicht)
          let frei = s.gelaende.wassertiefe(x0, z0) === 0;
          for (let i = 0; i <= 12 && frei; i++) { const a = (i / 12) * (1 - 0.6 / weite), px = x0 + (cx - x0) * a, pz = z0 + (cz - z0) * a; if (P.blockiert(px, pz, s.gelaende.hoehe(px, pz), 0.32)) frei = false; }
          if (!frei) continue;
          t.daten.halt = 3;
          s.setzeFigur(x0, z0, w + Math.PI); s.kam.zustand.gier = w + Math.PI; s.simuliere(0.2);
          s.simuliere(1.6, { y: 1 }, () => {
            const hl = Math.max(0, t.A.gestalt.laenge / 2 - t.A.gestalt.breite / 2), qx = Math.sin(t.gier), qz = Math.cos(t.gier), lx = s.f.pos.x - t.pos.x, lz = s.f.pos.z - t.pos.z, u = Math.max(-hl, Math.min(hl, lx * qx + lz * qz));
            const d = Math.hypot(lx - qx * u, lz - qz * u);
            min = Math.min(min, d);
            if (d < t.A.gestalt.breite / 2 + 0.6) nah = Math.max(nah, 1);
          });
          t.daten.halt = 0; laeufe++;
          break;
        }
      }
      aus[art] = { min: +min.toFixed(3), breite: t.A.gestalt.breite, laeufe, nah };
    }
    return aus;
  });
  for (const [art, w] of Object.entries(tiere)) pruefe(`Figur gegen ${art}: kein Durchlaufen (Abstand zur Mittellinie des Rumpfs mindestens halbe Breite + 0,2 m; 3 Anläufe bis ans Tier)`, w && w.laeufe === 3 && w.nah && w.min >= w.breite / 2 + 0.2, w ? `kleinster Abstand ${f2(w.min)} m (halbe Breite ${f2(w.breite / 2)} m), ${w.laeufe} Anläufe` : 'nicht gefunden');
  // Personen (4.4): Ein Bewohner hält still; die Figur läuft aus drei Richtungen auf ihn zu. Der Mittelpunktabstand
  // bleibt mindestens 0,6 m, und „Ansprechen“ wird danach angeboten; Umarmen steht auf 0,6 m
  const personen = await z(s3, () => {
    const s = window.__spiel, aus = { min: Infinity, ansprechen: 0, laeufe: 0 };
    const list = (s.bewohner && s.bewohner.liste) || [];
    const b = list.find((q) => q.sichtbar && !q.liegt && !q.sitzt && Math.hypot(q.pos.x - s.dorf.daten.mitte.x, q.pos.z - s.dorf.daten.mitte.z) < 40);
    if (!b) return { fehlt: true };
    for (let k = 0; k < 16 && aus.laeufe < 3; k++) {
      const w = (k * Math.PI) / 8 + (k % 2) * 0.3, x0 = b.pos.x + Math.sin(w) * 2.2, z0 = b.pos.z + Math.cos(w) * 2.2;
      let frei = true;
      for (let i = 0; i <= 10 && frei; i++) { const px = x0 + ((b.pos.x - x0) * i) / 10, pz = z0 + ((b.pos.z - z0) * i) / 10; if (s.physik.blockiert(px, pz, s.gelaende.hoehe(px, pz), 0.3)) frei = false; }
      if (!frei) continue;
      b.haelt = 4;
      s.setzeFigur(x0, z0, w + Math.PI); s.kam.zustand.gier = w + Math.PI; s.simuliere(0.2);
      s.simuliere(1.6, { y: 1 }, () => { aus.min = Math.min(aus.min, Math.hypot(s.f.pos.x - b.pos.x, s.f.pos.z - b.pos.z)); });
      aus.laeufe++;
      if ((s.interaktion.angebote || []).some((t) => t.art === 'bewohner' && t.bewohner === b)) aus.ansprechen++;
    }
    aus.min = +aus.min.toFixed(3);
    aus.umarmen = s.CONFIG.aktionen.umarmen.abstand;
    aus.personenAbstand = s.CONFIG.bewohner.personenAbstand;
    return aus;
  });
  pruefe('Personen: Mittelpunktabstand zur Figur mindestens 0,6 m beim Zugehen; danach wird „Ansprechen“ angeboten; Umarmen auf 0,6 m', !personen.fehlt && personen.laeufe === 3 && personen.min >= 0.6 - 0.01 && personen.min < 0.75 && personen.ansprechen === personen.laeufe && personen.umarmen >= 0.6, JSON.stringify(personen));
  pruefe('Keine Konsolenfehler (R3)', r3.fehler.length === 0, r3.fehler.slice(0, 3).join(' | '));
  await r3.browser.close();
  }
  // ----- R4 Kopf der Figur und Bewohnerbewegung -----
  if (teil('R4')) {
  console.log('\n— R4 Kopf der Figur und Bewohnerbewegung —');
  const r4 = await oeffne({ breite: 900, hoehe: 640 });
  const s4 = r4.seite;
  await s4.click('#s-neu'); await s4.click('#b-start');
  await s4.waitForFunction(() => window.__spiel.spiel.laeuft, null, { timeout: 60000 });
  await s4.evaluate(() => { const s = window.__spiel; s.einstellungen.hinweise = false; s.ui.verbergeHinweis(); s.pferd.verhalten.zustand.an = false; s.wetter.halteFest('sonne'); s.qualitaet.setzeModus('mittel'); });
  // 5.1 Kopf der Spielfigur
  const kopf = await s4.evaluate(`(${messeKopfImBrowser.toString()})()`);
  const kfg = await z(s4, () => { const C = window.__spiel.CONFIG; return { anteil: C.figurdetail.bewegung.kopf.reiten.anteilPferd, galopp: C.pferd.kopf.nickenGalopp, schritt: C.pferd.kopf.nickenSchritt, trab: C.pferd.kopf.nickenTrab }; });
  console.log(`    Kopf: Laufen ${grad(kopf.laufen.nicken)}° / ${(kopf.laufen.hub * 100).toFixed(2)} cm, Sprint ${grad(kopf.sprint.nicken)}° / ${(kopf.sprint.hub * 100).toFixed(2)} cm, Kurve Vorlauf ${grad(kopf.kurve.vorlauf)}° (Kopf auf 45° nach ${f2(kopf.kurve.tKopf)} s, Körper nach ${f2(kopf.kurve.tKoerper)} s), Sattel ohne Galopp ${grad(kopf.trab.nicken)}°, Galopp ${grad(kopf.galopp.nicken)}°`);
  pruefe('Kopf beim Laufen: Nicken 1 bis 2 Grad, Wippen etwa 1 cm', kopf.laufen.nicken >= 0.0175 && kopf.laufen.nicken <= 0.035 && kopf.laufen.hub >= 0.008 && kopf.laufen.hub <= 0.012, `${grad(kopf.laufen.nicken)}°, ${(kopf.laufen.hub * 100).toFixed(2)} cm`);
  pruefe('Kopf im Sprint kräftiger (mindestens das 1,5-Fache, höchstens 4 Grad)', kopf.sprint.nicken >= 1.5 * kopf.laufen.nicken && kopf.sprint.nicken <= 0.07 && kopf.sprint.hub > kopf.laufen.hub, `${grad(kopf.sprint.nicken)}°, ${(kopf.sprint.hub * 100).toFixed(2)} cm`);
  pruefe('Kurve: Der Kopf ist vor dem Körper in der neuen Richtung (10 bis 26 Grad voraus)', kopf.kurve.tKopf !== null && kopf.kurve.tKoerper !== null && kopf.kurve.tKopf < kopf.kurve.tKoerper && kopf.kurve.vorlauf >= 0.17 && kopf.kurve.vorlauf <= 0.455, `Vorlauf ${grad(kopf.kurve.vorlauf)}°, Kopf ${f2(kopf.kurve.tKopf)} s, Körper ${f2(kopf.kurve.tKoerper)} s`);
  pruefe('Im Sattel schwingt der Kopf gedämpft mit, nie weiter als das halbe Nicken des Pferdekopfs', kopf.galopp.nicken > 0.009 && kopf.galopp.nicken <= kfg.anteil * kfg.galopp + 1e-3 && kopf.trab.nicken <= kfg.anteil * Math.max(kfg.schritt, kfg.trab) + 1e-3, `Galopp ${grad(kopf.galopp.nicken)}° (Grenze ${grad(kfg.anteil * kfg.galopp)}°), ohne Galopp ${grad(kopf.trab.nicken)}°`);
  // 5.2 Bewohner (die Figur steht dafür in der Dorfmitte: Nur Bewohner in Sichtweite werden bewegt)
  await z(s4, () => { const s = window.__spiel, M = s.DORF.mitte; s.setzeFigur(M.x + 1, M.z - 2, 0); s.kam.zustand.gier = 0; for (let t = 0; t < 1; t += 0.1) s.simuliere(0.1); });
  // Aufbau: Hüftgelenk, Ellbogen, alle Körperteile als ein Netz mit Knochen
  const bau = await z(s4, () => window.__spiel.bewohner.liste.map((b) => {
    let netze = 0, haut = 0, knochen = 0, gelenke = false;
    const m = b.modell;
    m.wurzel.traverse((o) => { if (o.isMesh && o.visible) { netze++; if (o.isSkinnedMesh) { haut++; knochen = o.skeleton.bones.length; gelenke = m.ellbogen.every((e) => o.skeleton.bones.includes(e)) && o.skeleton.bones.includes(m.ober); } } });
    return { id: b.id, netze, haut, knochen, gelenke };
  }));
  pruefe('Bewohner: Hüftgelenk und Ellbogen als Knochen, alle Körperteile als ein Netz (höchstens 3 sichtbare Netze samt Werkzeug und Zange)', bau.every((b) => b.haut === 1 && b.gelenke && b.knochen >= 10 && b.netze <= 3), bau.map((b) => `${b.id} ${b.netze} Netze/${b.knochen} Knochen`).join(', '));
  // Gehen je Person: Armschwung, Ellbogen, Hüfte, Knie, Rumpf, Kopf
  const gang = await z(s4, () => {
    const s = window.__spiel, aus = {};
    for (const id of ['knecht', 'magd', 'alte']) {
      const b = s.bewohner.liste.find((q) => q.id === id), m = b.modell;
      const ziel = { x: b.pos.x + Math.sin(b.gier) * 14, z: b.pos.z + Math.cos(b.gier) * 14 };
      b.lenkung = () => ziel;
      for (let t = 0; t < 0.8; t += 1 / 60) s.simuliere(1 / 60);
      const w = { arm: [9, -9], ell: 0, n: 0, huefte: [9, -9], knie: 0, ober: 0, kopf: [9, -9] };
      for (let t = 0; t < 1.6; t += 1 / 60) {
        s.simuliere(1 / 60);
        const a = m.arme[0].rotation.x; w.arm[0] = Math.min(w.arm[0], a); w.arm[1] = Math.max(w.arm[1], a);
        w.ell += -m.ellbogen[0].rotation.x; w.n++;
        const h = -m.beine[0].ober.rotation.x; w.huefte[0] = Math.min(w.huefte[0], h); w.huefte[1] = Math.max(w.huefte[1], h);
        w.knie = Math.max(w.knie, m.beine[0].unter.rotation.x); w.ober += m.ober.rotation.x;
        const k = m.kopf.rotation.x + m.ober.rotation.x * 0.6; w.kopf[0] = Math.min(w.kopf[0], k); w.kopf[1] = Math.max(w.kopf[1], k);
      }
      b.lenkung = null;
      aus[id] = { arm: (w.arm[1] - w.arm[0]) / 2, ell: w.ell / w.n, huefte: w.huefte[1] - w.huefte[0], knie: w.knie, ober: w.ober / w.n, kopf: (w.kopf[1] - w.kopf[0]) / 2, tempo: b.tempo };
    }
    return aus;
  });
  const gz = (g) => `Arm ±${grad(g.arm)}°, Ellbogen ${grad(g.ell)}°, Hüfte ${grad(g.huefte)}°, Knie bis ${grad(g.knie)}°, Rumpf ${grad(g.ober)}°, Kopf ±${grad(g.kopf)}°`;
  console.log('    Gehen: ' + Object.entries(gang).map(([id, g]) => `${id}: ${gz(g)}`).join(' | '));
  pruefe('Bewohner gehen mit dem Gang der Spielfigur: Armschwung 8 bis 26 Grad, gebeugter Ellbogen, Hüfte und Knie im Takt, Rumpf leicht vor, Kopf nickt', ['knecht', 'magd'].every((id) => { const g = gang[id]; return g.arm >= 0.14 && g.arm <= 0.45 && g.ell >= 0.08 && g.huefte >= 0.3 && g.knie >= 0.5 && g.ober > 0.01 && g.kopf >= 0.008 && g.kopf <= 0.04; }), `knecht: ${gz(gang.knecht)}`);
  pruefe('Unterschiede je Person: Die Alte geht mit kürzeren Schritten, weniger Armschwung und vorgeneigt', gang.alte.huefte < gang.magd.huefte && gang.alte.arm < gang.magd.arm && gang.alte.ober > gang.magd.ober + 0.05, `Alte ${gz(gang.alte)} | Magd ${gz(gang.magd)}`);
  // Tragen: Eimer links, Rumpf neigt zur anderen Seite, Arm gestreckt und abgespreizt
  const trag = await z(s4, () => {
    const s = window.__spiel, b = s.bewohner.liste.find((q) => q.id === 'baeuerin1'), m = b.modell;
    b.eimer.visible = true;
    const ziel = { x: b.pos.x + Math.sin(b.gier) * 14, z: b.pos.z + Math.cos(b.gier) * 14 };
    b.lenkung = () => ziel;
    for (let t = 0; t < 1; t += 1 / 60) s.simuliere(1 / 60);
    let seite = 0, spreiz = 0, ell = 0, n = 0;
    for (let t = 0; t < 1.2; t += 1 / 60) { s.simuliere(1 / 60); seite += m.ober.rotation.z; spreiz += m.arme[1].rotation.z; ell += -m.ellbogen[1].rotation.x; n++; }
    b.lenkung = null;
    return { seite: seite / n, spreiz: spreiz / n, ell: ell / n };
  });
  pruefe('Wasser tragen: Eimer links mit gestrecktem, abgespreiztem Arm, der Rumpf neigt zum Ausgleich zur anderen Seite', trag.seite >= 0.05 && trag.spreiz >= 0.15 && trag.ell < 0.15, `Rumpf ${grad(trag.seite)}° zur Seite, Arm ${grad(trag.spreiz)}° abgespreizt, Ellbogen ${grad(trag.ell)}°`);
  // Arbeiten: sichtbare Bewegung statt Stehen und Zucken; zweite Hand am Stiel
  const arbeit = await z(s4, () => {
    const s = window.__spiel, b = s.bewohner.liste.find((q) => q.id === 'bauer2'), m = b.modell, aus = {};
    for (const art of ['hacke', 'beil', 'dreschen', 'weben', 'ruehren']) {
      b.fuehrung = (bb) => { bb.pose = 'arbeitet'; bb.arbeit = art; bb.tempo = 0; return true; };
      for (let t = 0; t < 1.2; t += 1 / 60) s.simuliere(1 / 60);
      const w = { arm: [9, -9], ober: [9, -9], griff: 0 };
      for (let t = 0; t < 2.5; t += 1 / 60) {
        s.simuliere(1 / 60);
        const a = m.arme[0].rotation.x, o = m.ober.rotation.x;
        w.arm[0] = Math.min(w.arm[0], a); w.arm[1] = Math.max(w.arm[1], a); w.ober[0] = Math.min(w.ober[0], o); w.ober[1] = Math.max(w.ober[1], o);
        if (b.bw && b.bw.griffAbstand !== null && b.bw.griffAbstand !== undefined) w.griff = Math.max(w.griff, b.bw.griffAbstand);
      }
      aus[art] = { arm: w.arm[1] - w.arm[0], ober: w.ober[1] - w.ober[0], griff: w.griff };
    }
    b.fuehrung = undefined; b.pose = null; b.arbeit = null;
    for (let t = 0; t < 1; t += 1 / 60) s.simuliere(1 / 60);
    return aus;
  });
  console.log('    Arbeiten: ' + Object.entries(arbeit).map(([art, w]) => `${art} Schulter ${grad(w.arm)}°, Rumpf ${grad(w.ober)}°${w.griff ? `, zweite Hand ${(w.griff * 1000).toFixed(1)} mm` : ''}`).join(' | '));
  pruefe('Arbeiten mit Schwung: Hacke, Beil und Flegel über mindestens 70 Grad der Schulter und 15 Grad des Rumpfs', ['hacke', 'beil', 'dreschen'].every((a) => arbeit[a].arm >= 1.2 && arbeit[a].ober >= 0.26), ['hacke', 'beil', 'dreschen'].map((a) => `${a} ${grad(arbeit[a].arm)}°/${grad(arbeit[a].ober)}°`).join(', '));
  pruefe('Weben und Rühren mit sichtbarer Bewegung (Schulter mindestens 10 Grad)', arbeit.weben.arm >= 0.17 && arbeit.ruehren.arm >= 0.17, `Weben ${grad(arbeit.weben.arm)}°, Rühren ${grad(arbeit.ruehren.arm)}°`);
  pruefe('Zweite Hand am Stiel von Hacke, Beil und Flegel (höchstens 2 cm daneben)', ['hacke', 'beil', 'dreschen'].every((a) => arbeit[a].griff > 0 && arbeit[a].griff <= 0.02), ['hacke', 'beil', 'dreschen'].map((a) => `${a} ${(arbeit[a].griff * 1000).toFixed(1)} mm`).join(', '));
  // Schmied: Der Schlag klingt, wenn der Hammer auf dem Amboss ist
  const schmied = await z(s4, () => {
    const s = window.__spiel, b = s.bewohner.liste.find((q) => q.id === 'schmied'), m = b.modell, aus = [];
    let alt = b.schlag;
    for (let t = 0; t < 6; t += 1 / 60) { s.simuliere(1 / 60); if (b.schlag < alt) aus.push(m.arme[0].rotation.x); alt = b.schlag; }
    return aus;
  });
  pruefe('Schmied: Beim Klang des Hammers ist der Arm in der Schlaghaltung (höchstens 9 Grad daneben)', schmied.length >= 3 && schmied.every((a) => Math.abs(a - -0.95) <= 0.16), `${schmied.length} Schläge, Schulter ${schmied.map((a) => grad(a)).join(', ')}°`);
  // Übergänge: Gehen → Arbeit → Stehen ohne Sprung in den Gelenken
  const ueber = await z(s4, () => {
    const s = window.__spiel, b = s.bewohner.liste.find((q) => q.id === 'knecht'), m = b.modell;
    // (Gelenke mit einer Achse als Winkel; Ellbogen und Hände als Wege im Raum der Figur, denn die Drehung eines fast
    // gestreckten Arms um die eigene Achse sieht man nicht; Grenze 0,2 rad bzw. 0,12 m je Bild)
    const V = s.f.pos.constructor, p = new V();
    const werte = () => {
      const w = [m.ellbogen[0].rotation.x, m.ellbogen[1].rotation.x, m.ober.rotation.x, m.ober.rotation.y, m.ober.rotation.z, m.beine[0].ober.rotation.x, m.beine[1].ober.rotation.x, m.beine[0].unter.rotation.x, m.beine[1].unter.rotation.x, m.kopf.rotation.x, m.kopf.rotation.y, m.koerper.position.y * 5];
      m.wurzel.updateMatrixWorld(true);
      for (const g of [m.armGelenke[0].ellbogen, m.armGelenke[1].ellbogen, m.armGelenke[0].griff, m.armGelenke[1].griff]) { g.getWorldPosition(p); m.wurzel.worldToLocal(p); w.push(p.x / 0.6, p.y / 0.6, p.z / 0.6); }
      return w;
    };
    const namen = ['Ellbogen rechts', 'Ellbogen links', 'Rumpf vor', 'Rumpf Drehung', 'Rumpf Seite', 'Hüfte rechts', 'Hüfte links', 'Knie rechts', 'Knie links', 'Kopf Nicken', 'Kopf Drehung', 'Hub', ...['Ellbogen r', 'Ellbogen l', 'Hand r', 'Hand l'].flatMap((n) => [`${n} x`, `${n} y`, `${n} z`])];
    let alt = werte(), groesst = 0, wo = '';
    const schritt = (sek, name) => {
      for (let t = 0; t < sek; t += 1 / 60) {
        s.simuliere(1 / 60);
        const w = werte();
        for (let i = 0; i < w.length; i++) { const d = Math.abs(w[i] - alt[i]); if (d > groesst) { groesst = d; wo = `${name}, ${namen[i]} bei ${t.toFixed(3)} s (u ${b.bw ? b.bw.u.toFixed(2) : '-'}, Arbeit ${b.bw ? b.bw.w.arbeit.toFixed(2) : '-'})`; } }
        alt = w;
      }
    };
    const ziel = { x: b.pos.x + Math.sin(b.gier) * 14, z: b.pos.z + Math.cos(b.gier) * 14 };
    // (geprüft werden die ersten 0,6 s nach jedem Wechsel; dazwischen läuft die Arbeit mit ihrem eigenen Schwung)
    b.lenkung = () => ziel; schritt(1.2, 'gehen');
    b.lenkung = null; b.fuehrung = (bb) => { bb.pose = 'arbeitet'; bb.arbeit = 'hacke'; bb.tempo = 0; return true; }; schritt(0.6, 'zur Arbeit');
    const imWechsel = { groesst, wo }; groesst = 0; schritt(1.4, 'Arbeit'); const arbeit = groesst; groesst = imWechsel.groesst;
    b.fuehrung = (bb) => { bb.pose = null; bb.arbeit = null; bb.tempo = 0; return true; }; schritt(0.6, 'zum Stehen');
    b.fuehrung = undefined;
    return { groesst: Math.max(groesst, imWechsel.groesst), wo: groesst > imWechsel.groesst ? wo : imWechsel.wo, arbeit };
  });
  pruefe('Übergänge Gehen → Arbeit → Stehen weich (in den ersten 0,6 s nach dem Wechsel kein Gelenk mehr als 0,2 rad, keine Hand und kein Ellbogen mehr als 0,12 m je Bild bei 60 Bildern je Sekunde)', ueber.groesst <= 0.2, `größter Schritt ${f2(ueber.groesst)} (rad bzw. Weg/0,6 m; ${ueber.wo}); im Schwung der Arbeit selbst bis ${f2(ueber.arbeit)}`);
  // Sitzen am Feuer und Sprechen
  const ruhe = await z(s4, () => {
    const s = window.__spiel, aus = {}, b = s.bewohner.liste.find((q) => q.id === 'bauer1'), m = b.modell;
    for (let t = 0; t < 0.5; t += 1 / 60) s.simuliere(1 / 60);
    aus.huefte = -m.beine[0].ober.rotation.x; aus.knie = m.beine[0].unter.rotation.x; aus.hand = m.arme[0].rotation.x;
    const a = s.bewohner.liste.find((q) => q.id === 'alte');
    s.bewohner.sprich(a);
    let arm = 0;
    for (let t = 0; t < 1.2; t += 1 / 60) { s.simuliere(1 / 60); arm = Math.min(arm, a.modell.arme[1].rotation.x); }
    aus.sprechen = arm;
    return aus;
  });
  pruefe('Sitzen am Feuer (Hüfte und Knie gebeugt, Hände auf den Oberschenkeln); beim Sprechen erklärt eine Hand', Math.abs(ruhe.huefte - 1.5) < 0.1 && Math.abs(ruhe.knie - 1.45) < 0.1 && ruhe.hand < -0.3 && ruhe.sprechen < -0.3, JSON.stringify(Object.fromEntries(Object.entries(ruhe).map(([k, v]) => [k, +v.toFixed(2)]))));
  pruefe('Keine Konsolenfehler (R4)', r4.fehler.length === 0, r4.fehler.slice(0, 3).join(' | '));
  await r4.browser.close();
  }
  if (teil('R5')) {
  console.log('\n— R5 Brunnen und Ablegen —');
  const r5 = await oeffne({ breite: 900, hoehe: 640 });
  const s5 = r5.seite;
  await s5.click('#s-neu'); await s5.click('#b-start');
  await s5.waitForFunction(() => window.__spiel.spiel.laeuft, null, { timeout: 60000 });
  await z(s5, () => {
    const s = window.__spiel; s.einstellungen.hinweise = false; s.ui.verbergeHinweis(); s.pferd.verhalten.zustand.an = false; s.wetter.halteFest('sonne');
    // Ein Gang zum Brunnen mit Messung: Abstände der Handpunkte zu Kurbelgriff, Henkel und Gefäß (mm), Lage der Schale
    // im Eimer, Lippe des Gefäßes am Mund; mit: { eimer, fackel, becher }; abbruch: { phase, anteil, art: 'knopf'|'hart' }
    window.__brunnen = (mit, abbruch = null) => {
      const S = window.__spiel, I = S.interaktion, D = S.dorf, b = D.brunnen, B = S.CONFIG.dorf.brunnen, V = S.f.pos.constructor, ta = S.erweiterungen.tasche;
      const inv = S.inventar.zustand.sachen;
      for (const a of ['eimer', 'wassereimer']) while (inv[a]) S.inventar.gib(a);
      if (mit.eimer) S.inventar.nimm(mit.eimer);
      if (mit.becher === false) { while (inv.becher) S.inventar.gib('becher'); } else if (!inv.becher) S.inventar.nimm('becher');
      const q = D.ziele.find((t) => t.art === 'brunnen');
      S.setzeFigur(q.ax, q.az, q.gier); S.kam.zustand.gier = q.gier; S.simuliere(0.3);
      if (!!mit.fackel !== S.fackel.zustand.an) S.aktion('fackel');
      S.simuliere(0.2);
      S.aktion('aktion');
      const m = { kurbel: 0, henkel: 0, gefaess: 0, schaleTief: 9, schaleMitte: 9, lippeMund: 0, kipp: 0, t: 0, abgebrochen: false, eimerRand: false, fackelGesteckt: false, eimerAbgestellt: false };
      const k = new V(), h = new V(), p = new V(), mund = new V();
      const handR = () => S.figur.hand.getWorldPosition(h), handL = () => S.figur.handLinks.getWorldPosition(h);
      for (let n = 0; n < 60 * 45 && I.aktiv; n++) {
        S.simuliere(1 / 60); m.t += 1 / 60;
        const ph = I.zustand.phase, t = I.zustand.t, W = I.zustand.wb;
        if (!W) continue;
        if (abbruch && !m.abgebrochen && ph === abbruch.phase && t >= abbruch.anteil * (B.dauer[ph] || 1)) {
          m.abgebrochen = true; m.abbruchBei = ph;
          if (abbruch.art === 'hart') { I.abbrechen(); break; }
          S.aktion('aktion');
          continue;
        }
        S.figur.wurzel.updateMatrixWorld(true);
        if (W.gepflanzt) m.fackelGesteckt = true;
        if (W.abgestellt) m.eimerAbgestellt = true;
        if (b.frei) m.eimerRand = true;
        // Kurbel: beide Hände, sobald sie gegriffen haben
        if ((ph === 'ab' && t > 0.45) || ph === 'auf') {
          D.kurbelGriff(k, B.griff[0]); m.kurbel = Math.max(m.kurbel, handR().distanceTo(k));
          D.kurbelGriff(k, B.griff[1]); m.kurbel = Math.max(m.kurbel, handL().distanceTo(k));
        }
        // Henkel: die linke Hand, wenn sie den Eimer hält
        if ((ph === 'greifen' && t >= 0.3 * B.dauer.greifen) || ph === 'giessen' || ph === 'schoepfen') { D.henkelPunkt(k); m.henkel = Math.max(m.henkel, handL().distanceTo(k)); }
        // Gefäß: in der Hand (Haltepunkt), Schale im Eimer, Lippe am Mund
        const netz = W.gefaess === 'kelle' ? (b.kelleInHand ? b.kelle : null) : ta.netz;
        if (netz && W.genommen && (ph === 'schoepfen' || ph === 'heben' || ph === 'trinken')) {
          netz.updateWorldMatrix(true, false); netz.getWorldPosition(p);
          m.gefaess = Math.max(m.gefaess, handR().distanceTo(p));
          const g = I.GEFAESS[W.gefaess];
          if (ph === 'schoepfen') {
            // (nur über der Öffnung des Eimers: Halbmesser innen etwa 0,14 m)
            netz.localToWorld(p.copy(g.schale)); b.eimer.updateWorldMatrix(true, false); b.eimer.worldToLocal(p);
            if (Math.hypot(p.x, p.z) < 0.14 && p.y < m.schaleTief) { m.schaleTief = p.y; m.schaleMitte = Math.hypot(p.x, p.z); }
          }
          if (ph === 'trinken' && t > 0.1) { netz.localToWorld(p.copy(g.lippe)); I.mundPunkt(mund); m.lippeMund = Math.max(m.lippeMund, p.distanceTo(mund)); m.kipp = Math.max(m.kipp, W.kipp || 0); }
        }
      }
      // Lage danach: Ablauf beendet, Eimer hängt in Ruhe, Fackel und eigener Eimer in der Hand, Kelle am Haken; die Figur
      // steht frei und geht weg (Stick zur Seite, fort vom Brunnen)
      m.aktiv = I.aktiv; m.phasen = (I.zustand.phasen || []).join('>');
      if (!m.phasen && I.zustand.wb === null) m.phasen = '';
      m.ruhe = Math.abs(b.eimer.position.y - b.ruhe) * 1000; m.frei = b.frei; m.kelle = b.kelleInHand;
      m.fackelHand = !S.fackel.zustand.abgelegt; m.fackelAn = S.fackel.zustand.an;
      m.eimerHand = !(S.interaktion.eimerAbgestellt); m.eimerInv = (inv.eimer || 0) + (inv.wassereimer || 0);
      m.hand = ta.zustand.hand;
      m.blockiert = S.physik.blockiert(S.f.pos.x, S.f.pos.z, S.f.pos.y, 0.25);
      const x0 = S.f.pos.x, z0 = S.f.pos.z, wx = x0 - b.mx, wz = z0 - b.mz, wl = Math.hypot(wx, wz);
      S.kam.zustand.gier = Math.atan2(wx / wl, wz / wl);
      S.simuliere(1.2, { x: 0, y: 1 });
      m.weg = Math.hypot(S.f.pos.x - x0, S.f.pos.z - z0);
      for (const a of ['kurbel', 'henkel', 'gefaess', 'lippeMund']) m[a] = +(m[a] * 1000).toFixed(2);
      return m;
    };
  });
  const voll = await z(s5, () => window.__brunnen({ eimer: 'eimer', fackel: true }));
  const leer = await z(s5, () => window.__brunnen({}));
  const kelle = await z(s5, () => window.__brunnen({ becher: false, fackel: false }));
  console.log(`    mit Eimer und Fackel: ${voll.phasen}, ${voll.t.toFixed(1)} s; ohne alles: ${leer.phasen}, ${leer.t.toFixed(1)} s; ohne Becher: ${kelle.phasen}`);
  console.log(`    Handpunkte (mm): Kurbel ${voll.kurbel} / ${leer.kurbel} / ${kelle.kurbel}, Henkel ${voll.henkel} / ${leer.henkel} / ${kelle.henkel}, Gefäß ${voll.gefaess} / ${leer.gefaess} / ${kelle.gefaess}; Schale im Eimer ${f2(voll.schaleTief)} m (Wasser 0,22), Lippe am Mund ${voll.lippeMund} / ${kelle.lippeMund} mm`);
  pruefe('Phasenfolge mit Eimer und Fackel: ablegen > ab > auf > greifen > giessen > schoepfen > heben > trinken > zurueck > aufnehmen', voll.phasen === 'ablegen>ab>auf>greifen>giessen>schoepfen>heben>trinken>zurueck>aufnehmen' && voll.fackelGesteckt && voll.eimerAbgestellt && voll.eimerRand, voll.phasen);
  pruefe('Phasenfolge ohne Mitgebrachtes: ablegen > ab > auf > greifen > schoepfen > heben > trinken > zurueck', leer.phasen === 'ablegen>ab>auf>greifen>schoepfen>heben>trinken>zurueck', `${leer.phasen}, ${leer.t.toFixed(1)} s`);
  pruefe('Beide Hände an der Kurbel (Faustmitte am Griff unter 3 mm, über den ganzen Kurbelweg)', Math.max(voll.kurbel, leer.kurbel, kelle.kurbel) < 3, `${voll.kurbel} / ${leer.kurbel} / ${kelle.kurbel} mm`);
  pruefe('Linke Hand am Henkel, solange sie den Eimer hält (unter 3 mm)', Math.max(voll.henkel, leer.henkel, kelle.henkel) < 3, `${voll.henkel} / ${leer.henkel} / ${kelle.henkel} mm`);
  pruefe('Becher bzw. Kelle in der rechten Hand (Haltepunkt unter 3 mm)', Math.max(voll.gefaess, leer.gefaess, kelle.gefaess) < 3, `${voll.gefaess} / ${leer.gefaess} / ${kelle.gefaess} mm`);
  pruefe('Das Gefäß taucht in den Eimer (Schale unter der Wasserlinie, nahe der Mitte)', voll.schaleTief < 0.22 && voll.schaleMitte < 0.08 && kelle.schaleTief < 0.22 && kelle.schaleMitte < 0.08, `Becher ${f2(voll.schaleTief)} m, ${f2(voll.schaleMitte)} m von der Mitte; Kelle ${f2(kelle.schaleTief)} m`);
  pruefe('Beim Trinken liegt die Lippe des Gefäßes am Mund (unter 15 mm), das Gefäß ist geneigt', voll.lippeMund < 15 && kelle.lippeMund < 15 && voll.kipp > 1 && kelle.kipp > 0.8, `${voll.lippeMund} / ${kelle.lippeMund} mm, Neigung ${f2(voll.kipp)} / ${f2(kelle.kipp)} rad`);
  pruefe('Ohne Becher nimmt die Figur die Kelle vom Haken und hängt sie zurück', kelle.phasen.includes('schoepfen>heben>trinken>zurueck') && !kelle.kelle && kelle.kipp > 0.8);
  pruefe('Ende: Eimer hängt in Ruhe, Fackel brennt in der Hand, eigener Eimer (gefüllt) wieder in der Hand, die Figur geht frei weg', !voll.aktiv && voll.ruhe < 1 && !voll.frei && voll.fackelHand && voll.fackelAn && voll.eimerHand && voll.eimerInv === 1 && !voll.blockiert && voll.weg > 0.5 && !leer.blockiert && leer.weg > 0.5,
    `Ruhe ${f2(voll.ruhe)} mm, weg ${f2(voll.weg)} m`);
  // Abbruch in jeder Phase: über den Knopf (sauber zurück) und hart (etwa beim Laden); danach nichts festgesteckt
  const phasen = ['ablegen', 'ab', 'auf', 'greifen', 'giessen', 'schoepfen', 'heben', 'trinken', 'zurueck', 'aufnehmen'];
  const abbr = [];
  for (const ph of phasen) for (const art of ['knopf', 'hart']) {
    if (art === 'knopf' && (ph === 'zurueck' || ph === 'aufnehmen')) continue;
    const e = await z(s5, ([ph, art]) => window.__brunnen({ eimer: 'eimer', fackel: true }, { phase: ph, anteil: 0.5, art }), [ph, art]);
    abbr.push({ ph, art, ok: e.abgebrochen && !e.aktiv && e.ruhe < 1 && !e.frei && e.fackelHand && e.fackelAn && e.eimerHand && e.eimerInv === 1 && !e.kelle && !e.blockiert && e.weg > 0.5 && e.hand !== 'becher', e });
  }
  const schlecht = abbr.filter((a) => !a.ok);
  pruefe(`Abbruch in jeder Phase (${abbr.length} Fälle, Knopf und hart): Eimer in Ruhe, alles wieder in der Hand, die Figur steckt nicht fest`, schlecht.length === 0,
    schlecht.length ? schlecht.slice(0, 3).map((a) => `${a.ph}/${a.art}: ${JSON.stringify({ ab: a.e.abgebrochen, aktiv: a.e.aktiv, ruhe: +a.e.ruhe.toFixed(1), frei: a.e.frei, fackel: a.e.fackelHand, eimer: a.e.eimerHand, kelle: a.e.kelle, block: a.e.blockiert, weg: +a.e.weg.toFixed(2), hand: a.e.hand })}`).join(' | ') : `${abbr.length} Fälle`);
  // Auftragseimer: voll mit einer Hand getragen, der Körper gleicht aus
  const tragen = await z(s5, () => {
    const S = window.__spiel, inv = S.inventar.zustand.sachen, aus = {};
    for (const a of ['eimer', 'wassereimer']) while (inv[a]) S.inventar.gib(a);
    const M = S.DORF.mitte; S.setzeFigur(M.x + 3, M.z + 6, 0); S.simuliere(0.4);
    const miss = () => { let r = 0, sp = 0, n = 0; S.simuliere(1.2, { x: 0, y: 1 }, () => { r += S.figur.rumpf.rotation.z; sp += S.figur.armRechts.schulter.rotation.z; n++; }); return { r: r / n, sp: sp / n }; };
    S.simuliere(0.8, { x: 0, y: 1 });     // (erst wenn die Figur geradeaus läuft: beim Losgehen neigt sie sich seit W3 in die Wende)
    aus.ohne = miss();
    S.inventar.nimm('wassereimer'); S.simuliere(0.5);
    aus.mit = miss();
    S.inventar.gib('wassereimer');
    return aus;
  });
  pruefe('Voller Eimer in der rechten Hand: Der Oberkörper neigt sich zur Gegenseite, der Arm ist abgespreizt', tragen.mit.r < -0.04 && Math.abs(tragen.ohne.r) < 0.01 && tragen.mit.sp < tragen.ohne.sp - 0.05, `Neigung ${grad(tragen.mit.r)}° (ohne ${grad(tragen.ohne.r)}°), Abspreizen ${grad(tragen.mit.sp)}° (ohne ${grad(tragen.ohne.sp)}°)`);

  // 6.2 Ablegen und Einstecken
  const ablegen = await z(s5, () => {
    const S = window.__spiel, T = S.erweiterungen.tasche, D = S.dorf, aus = {};
    // (nach dem Laden ist das Inventar ein neues Objekt: jedes Mal neu lesen)
    const inv = () => S.inventar.zustand.sachen;
    const M = S.DORF.mitte; S.setzeFigur(M.x + 3, M.z + 6, 0); S.simuliere(0.3);
    for (const a of ['eimer', 'wassereimer']) while (inv()[a]) S.inventar.gib(a);
    // voller Eimer: Knopf „Ablegen“ (das Wasser bleibt drin), wieder aufnehmen
    S.inventar.nimm('wassereimer'); S.simuliere(0.3);
    T.zeigeHand(0.016);
    aus.knopfSichtbar = !document.querySelector('#k-hand').classList.contains('versteckt') && !document.querySelector('#k-ablegen').classList.contains('versteckt');
    aus.einsteckenVerborgen = document.querySelector('#k-einstecken').classList.contains('versteckt');
    T.handKnopf('ablegen');
    const s = D.sachen.filter((q) => !q.fest && q.da && q.art === 'wassereimer');
    aus.liegt = s.length; aus.inv = inv().wassereimer || 0;
    const stand = S.standDaten(); aus.gespeichert = (stand.dorf.abgelegt || []).filter((a) => (a.art || a[0]) === 'wassereimer').length;
    // Laden: der abgelegte Eimer liegt wieder da
    S.wendeStandAn(JSON.parse(JSON.stringify(stand)));
    aus.nachLaden = D.sachen.filter((q) => !q.fest && q.da && q.art === 'wassereimer').length;
    const e = D.sachen.find((q) => !q.fest && q.da && q.art === 'wassereimer');
    if (e) { S.setzeFigur(e.x, e.z - 0.9, 0); S.simuliere(0.2); const t = D.ziele.find((q) => q.sache === e) || null; aus.ziel = !!t; S.interaktion.suche(); S.aktion('aktion'); S.simuliere(3); }
    aus.wieder = inv().wassereimer || 0;
    // Obergrenze: 30 Brote ablegen, der Auftragseimer bleibt liegen
    T.handKnopf('ablegen');
    for (let i = 0; i < 30; i++) { S.inventar.nimm('brot'); S.interaktion.lege('brot'); }
    aus.zahl = D.sachen.filter((q) => !q.fest && q.da).length; aus.max = S.CONFIG.dorf.abgelegtMax;
    aus.eimerNoch = D.sachen.filter((q) => !q.fest && q.da && q.art === 'wassereimer').length;
    // Einstecken: ein Brot in der Hand geht zurück in die Tasche
    S.inventar.nimm('brot'); T.nimmInHand('brot'); S.simuliere(0.2); T.handKnopf('einstecken'); aus.eingesteckt = T.zustand.hand === null && (inv().brot || 0) >= 1;
    return aus;
  });
  pruefe('Voller Eimer: Knopf „Ablegen“ neben dem Aktionsknopf (kein „Einstecken“); er steht vor den Füßen, das Wasser bleibt drin', ablegen.knopfSichtbar && ablegen.einsteckenVerborgen && ablegen.liegt === 1 && ablegen.inv === 0 && ablegen.wieder === 1, JSON.stringify(ablegen));
  pruefe('Abgelegter Eimer im Spielstand, nach dem Laden wieder da; Obergrenze der abgelegten Dinge bleibt', ablegen.gespeichert === 1 && ablegen.nachLaden === 1 && ablegen.zahl <= ablegen.max && ablegen.eimerNoch === 1, `${ablegen.zahl} von höchstens ${ablegen.max}`);
  pruefe('„Einstecken“ steckt den Gegenstand in die Tasche', ablegen.eingesteckt);
  pruefe('Keine Konsolenfehler (R5)', r5.fehler.length === 0, r5.fehler.slice(0, 3).join(' | '));
  await r5.browser.close();

  // Knopf „Ablegen“ bei gehaltenem Stick (Berührung, nicht Klick)
  const t5 = await oeffne({ touch: true, breite: 1180, hoehe: 820 });
  const cdp = await t5.kontext.newCDPSession(t5.seite);
  const touch = (type, punkte) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: punkte.map(([x, y, id]) => ({ x, y, id })) });
  await t5.seite.tap('#s-neu'); await t5.seite.tap('#b-start');
  await t5.seite.waitForFunction(() => window.__spiel.spiel.laeuft, null, { timeout: 60000 });
  await z(t5.seite, () => { const s = window.__spiel; s.einstellungen.hinweise = false; s.ui.verbergeHinweis(); s.pferd.verhalten.zustand.an = false; const M = s.DORF.mitte; s.setzeFigur(M.x + 3, M.z + 6, 0); s.inventar.nimm('eimer'); s.simuliere(0.3); });
  await new Promise((r) => setTimeout(r, 300));
  const sr = await z(t5.seite, () => { const r = document.querySelector('#stick').getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; });
  const ab = await z(t5.seite, () => { const r = document.querySelector('#k-ablegen').getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2, r.width]; });
  await touch('touchStart', [[sr.x, sr.y - 30, 1]]);
  await touch('touchMove', [[sr.x, sr.y - 45, 1]]);
  await touch('touchStart', [[sr.x, sr.y - 45, 1], [ab[0], ab[1], 2]]);
  const sofort = await z(t5.seite, () => (window.__spiel.inventar.zustand.sachen.eimer || 0));
  await touch('touchEnd', [[sr.x, sr.y - 45, 1]]); await touch('touchEnd', []);
  pruefe('„Ablegen“ löst bei der Berührung aus, während ein Finger den Stick hält', ab[2] > 0 && sofort === 0, `Eimer danach in der Tasche: ${sofort}`);
  pruefe('Keine Konsolenfehler (R5, Touch)', t5.fehler.length === 0, t5.fehler.slice(0, 3).join(' | '));
  await t5.browser.close();
  }
  if (teil('R6')) {
  console.log('\n— R6 Pferd führen, lenken, rückwärts —');
  const r6 = await oeffne({ breite: 900, hoehe: 640, steuerung: 'neu' });
  const s6 = r6.seite;
  await s6.click('#s-neu'); await s6.click('#b-start');
  await s6.waitForFunction(() => window.__spiel.spiel.laeuft, null, { timeout: 60000 });
  await z(s6, () => { const s = window.__spiel; s.einstellungen.hinweise = false; s.ui.verbergeHinweis(); s.wetter.halteFest('sonne'); });
  // 7.1 Führen: Lage des Pferdekopfs (Mitte des Gebisses) zur Figur, Winkel, Zügellänge, Hand, Ruck
  const fuehr = await z(s6, () => {
    const S = window.__spiel, pz = S.pferd.zustand, mo = S.pferd.modell, MP = mo.masse, V = S.f.pos.constructor, F = S.CONFIG.fuehren;
    S.pferd.verhalten.zustand.an = true;
    S.setzePferd(-200, 200, 0, false); S.simuliere(0.5, {});
    S.setzeFigur(pz.pos.x + Math.cos(pz.gier) * 1.0 + Math.sin(pz.gier) * 1.2, pz.pos.z - Math.sin(pz.gier) * 1.0 + Math.cos(pz.gier) * 1.2, pz.gier + 0.5); S.simuliere(0.3, {});
    S.interaktion.suche();
    const i = S.interaktion.angebote.findIndex((t) => S.interaktion.beschrifte(t) === 'Am Zügel nehmen');
    const aus = { angebot: i >= 0 };
    S.interaktion.waehle(i);
    for (let t = 0; t < 6 && S.interaktion.aktiv; t += 1 / 60) S.simuliere(1 / 60, {});
    aus.fuehrt = S.erweiterungen.fuehren.fuehrt;
    const a = new V(), b = new V(), kopf = new V(), sch = new V(), hand = new V();
    const lage = () => {
      mo.kopf.updateWorldMatrix(true, false);
      a.copy(MP.gebiss[0]).applyMatrix4(mo.kopf.matrixWorld); b.copy(MP.gebiss[1]).applyMatrix4(mo.kopf.matrixWorld); kopf.addVectors(a, b).multiplyScalar(0.5);
      const g = S.f.gier, ux = Math.sin(g), uz = Math.cos(g), rx = -Math.cos(g), rz = Math.sin(g);
      const dx = kopf.x - S.f.pos.x, dz = kopf.z - S.f.pos.z;
      let w = pz.gier - g; w = Math.atan2(Math.sin(w), Math.cos(w));
      S.figur.armRechts.schulter.getWorldPosition(sch); hand.copy(S.reiten.fuehrEnden[0]);
      return { laengs: dx * ux + dz * uz, seit: dx * rx + dz * rz, winkel: w * 180 / Math.PI, zuegel: Math.max(S.reiten.fuehrLaenge[0], S.reiten.fuehrLaenge[1]),
        handUnter: sch.y - hand.y, handVor: (hand.x - S.f.pos.x) * ux + (hand.z - S.f.pos.z) * uz };
    };
    const abschnitte = [['anlauf', 1.0, {}], ['gerade', 6, { y: 1 }], ['kurveLinks', 5, { y: 1, x: -0.15 }], ['gerade2', 4, { y: 1 }], ['kurveRechts', 5, { y: 1, x: 0.15 }], ['eng', 4, { y: 1, x: -0.35 }], ['gerade3', 4, { y: 1 }], ['halt', 3, {}], ['wieder', 3, { y: 1 }], ['trab', 4, { y: 1, sprint: true }], ['halt2', 3, {}]];
    let zMin = 9, zMax = 0, ruck = 0, vAlt = pz.tempo, rueck = false, anlaufTempo = 0, handUnter = [9, 0], handVor = 9;
    for (const [name, dauer, e] of abschnitte) {
      const m = { laengs: [9, -9], seit: [9, -9], winkel: [999, -999], pferdV: 0, figurV: 0 };
      for (let t = 0; t < dauer; t += 1 / 60) {
        S.simuliere(1 / 60, e);
        ruck = Math.max(ruck, Math.abs(pz.tempo - vAlt) * 60); vAlt = pz.tempo;
        rueck = rueck || pz.rueckwaerts;
        if (name === 'anlauf' && t < F.anlauf) anlaufTempo = Math.max(anlaufTempo, pz.tempo);
        const l = lage();
        zMin = Math.min(zMin, l.zuegel); zMax = Math.max(zMax, l.zuegel); m.zMax = Math.max(m.zMax || 0, l.zuegel);
        if (t < Math.min(1.5, dauer * 0.4)) continue;     // eingeschwungen messen
        for (const k of ['laengs', 'seit', 'winkel']) { m[k][0] = Math.min(m[k][0], l[k]); m[k][1] = Math.max(m[k][1], l[k]); }
        if (e.y) { handUnter[0] = Math.min(handUnter[0], l.handUnter); handUnter[1] = Math.max(handUnter[1], l.handUnter); handVor = Math.min(handVor, l.handVor); m.handVor = Math.min(m.handVor ?? 9, l.handVor); }
        m.pferdV = Math.max(m.pferdV, pz.tempo); m.figurV = Math.max(m.figurV, S.f.tempo);
      }
      m.gang = pz.gang; m.tempoEnde = +pz.tempo.toFixed(2);
      aus[name] = m;
    }
    Object.assign(aus, { zMin, zMax, ruck, rueck, anlaufTempo, handUnter, handVor, fuehrtNoch: S.erweiterungen.fuehren.fuehrt });
    // Wo es nicht hinkann: Die Figur geht in ein Haus, das Pferd bleibt ruhig stehen
    const g = S.dorf.gebaeude.find((q) => q.id === 'wohnhaus1'), tuer = S.dorf.ziele.find((q) => q.art === 'tuer' && q.obj && q.obj.g === g);
    aus.haus = null;
    if (tuer) {
      S.dorf.setzeOffen(tuer.obj.id, 1, true);
      const [ax] = tuer.anker, aussen = S.dorf.innen(ax.x, ax.z) ? tuer.anker[1] : ax, innen = aussen === ax ? tuer.anker[1] : ax;
      const w = Math.atan2(innen.x - aussen.x, innen.z - aussen.z);
      S.setzePferd(aussen.x - Math.sin(w) * 1.4 - Math.cos(w) * 0.7, aussen.z - Math.cos(w) * 1.4 + Math.sin(w) * 0.7, w, false); S.simuliere(0.3, {});
      S.setzeFigur(pz.pos.x + Math.cos(pz.gier) * 0.7 + Math.sin(pz.gier) * 1.2, pz.pos.z - Math.sin(pz.gier) * 0.7 + Math.cos(pz.gier) * 1.2, pz.gier); S.simuliere(0.3, {});
      S.interaktion.suche();
      const j = S.interaktion.angebote.findIndex((t) => S.interaktion.beschrifte(t) === 'Am Zügel nehmen');
      if (j >= 0) { S.interaktion.waehle(j); for (let t = 0; t < 6 && S.interaktion.aktiv; t += 1 / 60) S.simuliere(1 / 60, {}); }
      const p0 = pz.pos.clone(); let vMaxSpaet = 0, innenPferd = false;
      S.kam.zustand.gier = w;
      for (let t = 0; t < 5; t += 1 / 60) {
        // (Figur geht durch die Tür ins Haus)
        S.simuliere(1 / 60, { y: 1 });
        if (t > 2.5) vMaxSpaet = Math.max(vMaxSpaet, pz.tempo);
        innenPferd = innenPferd || !!S.dorf.innen(pz.pos.x, pz.pos.z);
      }
      aus.haus = { gefuehrt: j >= 0, figurInnen: !!S.dorf.innen(S.f.pos.x, S.f.pos.z), innenPferd, vMaxSpaet: +vMaxSpaet.toFixed(2), weg: +p0.distanceTo(pz.pos).toFixed(2), losgelassen: S.erweiterungen.fuehren.zustand.losgelassen };
    }
    return aus;
  });
  const bereich = (m) => `längs ${m.laengs[0].toFixed(2)}…${m.laengs[1].toFixed(2)} m, seitlich ${m.seit[0].toFixed(2)}…${m.seit[1].toFixed(2)} m, Winkel ${m.winkel[0].toFixed(1)}…${m.winkel[1].toFixed(1)}°`;
  console.log(`    Führen: gerade ${bereich(fuehr.gerade)}; Kurve ${bereich(fuehr.kurveLinks)}; eng ${bereich(fuehr.eng)}; Halt ${bereich(fuehr.halt)}; Trab ${bereich(fuehr.trab)} (${fuehr.trab.pferdV} m/s, ${fuehr.trab.gang}); Halt aus dem Trab ${bereich(fuehr.halt2)}`);
  const ruhig = (m, wMax) => m.laengs[0] >= -0.35 && m.laengs[1] <= 0.45 && m.seit[0] >= 0.55 && m.seit[1] <= 0.92 && Math.abs(m.winkel[0]) <= wMax && Math.abs(m.winkel[1]) <= wMax;
  pruefe('Führen: „Am Zügel nehmen“ links neben dem Kopf; zu Beginn steht das Pferd und wendet nur den Kopf', fuehr.angebot && fuehr.fuehrt && fuehr.anlaufTempo < 0.05, `Tempo im Anlauf ${f2(fuehr.anlaufTempo)} m/s`);
  const ruhigListe = ['gerade', 'kurveLinks', 'kurveRechts', 'gerade2', 'gerade3', 'wieder', 'halt'];
  pruefe('Geradeaus, in weiten Kurven und nach dem Anhalten: Kopf des Pferdes neben der Schulter der Figur (längs −0,35 bis 0,45 m, seitlich 0,55 bis 0,92 m, Winkel unter 3°)', ruhigListe.every((k) => ruhig(fuehr[k], 3)), ruhigListe.filter((k) => !ruhig(fuehr[k], 3)).map((k) => `${k}: ${bereich(fuehr[k])}`).join('; ') || 'alle Abschnitte');
  pruefe('Enge Kurve: das Pferd bleibt in der Seitenlage und beschreibt einen Bogen (Winkel unter 15°)', ruhig(fuehr.eng, 15), bereich(fuehr.eng));
  pruefe('Läuft die Figur (Sprint-Knopf), trabt das Pferd daneben; hält sie, hält es neben ihr', fuehr.trab.gang === 'trab' && ruhig(fuehr.trab, 3) && fuehr.halt2.tempoEnde === 0 && ruhig(fuehr.halt2, 3), `Trab ${fuehr.trab.pferdV} m/s neben ${fuehr.trab.figurV} m/s; danach ${bereich(fuehr.halt2)}`);
  pruefe('Zügel konstant lang (Schwankung höchstens 10 %), hängt im Bogen; die Hand vor der Brust, nie nach hinten', fuehr.zMax / fuehr.zMin <= 1.1 && fuehr.handUnter[0] > 0.05 && fuehr.handUnter[1] < 0.5 && fuehr.handVor > 0.08, `Zügel ${f2(fuehr.zMin)}…${f2(fuehr.zMax)} m (je Abschnitt bis ${['anlauf', 'gerade', 'eng', 'halt', 'trab', 'halt2'].map((k) => `${k} ${f2(fuehr[k].zMax)}`).join(', ')}); Hand ${f2(fuehr.handUnter[0])}…${f2(fuehr.handUnter[1])} m unter der Schulter, mindestens ${f2(fuehr.handVor)} m vor der Figur (${['gerade', 'eng', 'wieder', 'trab'].map((k) => `${k} ${f2(fuehr[k].handVor)}`).join(', ')})`);
  pruefe('Ohne Ruck, am Zügel nie rückwärts', fuehr.ruck < 9 && !fuehr.rueck, `größte Tempoänderung ${f2(fuehr.ruck)} m/s²`);
  pruefe('Durch eine Haustür kommt es nicht mit: Es bleibt ruhig draußen stehen', fuehr.haus && fuehr.haus.gefuehrt && fuehr.haus.figurInnen && !fuehr.haus.innenPferd && fuehr.haus.vMaxSpaet < 0.15, JSON.stringify(fuehr.haus));

  // 7.2 Lenken: Wendung des Kopfes gegen den Rumpf (vorher und nachher), Kopf vor dem Körper, Zügel der Lenkseite
  const lenk = await z(s6, () => {
    const S = window.__spiel, pz = S.pferd.zustand, mo = S.pferd.modell, KO = S.CONFIG.pferd.kopf, V = S.f.pos.constructor;
    S.pferd.verhalten.zustand.an = false;
    const wd = (a, b) => { let d = (b - a) % (2 * Math.PI); if (d > Math.PI) d -= 2 * Math.PI; if (d < -Math.PI) d += 2 * Math.PI; return d; };
    const kopfGier = () => { mo.kopf.updateWorldMatrix(true, false); const w = mo.kopf.localToWorld(new V().copy(mo.masse.maul)); const h = new V(); mo.hals.getWorldPosition(h); return Math.atan2(w.x - h.x, w.z - h.z); };
    const hand = (i) => { const e = S.figur.arme[i].ellbogen; e.updateWorldMatrix(true, false); return e.localToWorld(new V(0, -0.165 * S.figur.masse.groesse, 0)); };
    const neu = { lenkHals: KO.lenkHals, lenkKopf: KO.lenkKopf, lenkVoraus: KO.lenkVoraus, lenkMax: KO.lenkMax };
    const lauf = (wie) => {
      Object.assign(KO, wie);
      S.setzePferd(-200, 200, Math.PI / 2, true); S.simuliere(0.5);
      S.simuliere(2.5, { y: 0.45 });
      const g0 = pz.gier, k0 = wd(g0, kopfGier());
      const links = S.figur.arme.findIndex((a) => a.seite === 1);
      // Hand links gegenüber dem Sattel vor dem Lenken
      const vorH = hand(links), sattelVor = (vorH.x - pz.pos.x) * Math.sin(pz.gier) + (vorH.z - pz.pos.z) * Math.cos(pz.gier);
      let maxRel = 0, tKopf = null, tKoerper = null, handZurueck = 0;
      for (let t = 0; t < 1.5; t += 1 / 60) {
        S.simuliere(1 / 60, { y: 0.45, x: -1 });
        maxRel = Math.max(maxRel, Math.abs(wd(pz.gier, kopfGier()) - k0));
        if (tKopf === null && Math.abs(wd(g0, kopfGier())) > 0.15) tKopf = t;
        if (tKoerper === null && Math.abs(wd(g0, pz.gier)) > 0.15) tKoerper = t;
        const h = hand(links), vor = (h.x - pz.pos.x) * Math.sin(pz.gier) + (h.z - pz.pos.z) * Math.cos(pz.gier);
        handZurueck = Math.max(handZurueck, sattelVor - vor);
      }
      return { maxRel, tKopf, tKoerper, handZurueck };
    };
    const vorher = lauf({ lenkHals: 0.55, lenkKopf: 0.6, lenkVoraus: 0, lenkMax: 99 });
    const nachher = lauf(neu);
    Object.assign(KO, neu);
    return { vorher, nachher };
  });
  console.log(`    Lenken: Kopf gegen Rumpf vorher ${grad(lenk.vorher.maxRel)}°, nachher ${grad(lenk.nachher.maxRel)}°; Kopf ${f2(lenk.nachher.tKopf)} s, Körper ${f2(lenk.nachher.tKoerper)} s; linke Hand ${f2(lenk.nachher.handZurueck * 100)} cm zurück`);
  pruefe('Lenken: Kopf und Hals wenden sich deutlich in die Lenkrichtung (etwa doppelt, höchstens etwa 35°), zuerst der Kopf, dann der Körper', lenk.nachher.maxRel >= 1.8 * lenk.vorher.maxRel && lenk.nachher.maxRel <= 0.62 && lenk.nachher.tKopf !== null && lenk.nachher.tKoerper !== null && lenk.nachher.tKopf < lenk.nachher.tKoerper, `${grad(lenk.vorher.maxRel)}° → ${grad(lenk.nachher.maxRel)}°`);
  pruefe('Der Reiter nimmt den Zügel der Lenkseite an (Hand zurück)', lenk.nachher.handZurueck > 0.02, `${f2(lenk.nachher.handZurueck * 100)} cm`);

  // 7.3 Rückwärts: Glätte des Wegs, Fußfolge, Gleiten, Hufhub, ruhiger Rumpf, kein Nicken, weiche Übergänge
  const rueck = await z(s6, () => {
    const S = window.__spiel, pz = S.pferd.zustand, B = S.pferd.animation.beine, mo = S.pferd.modell;
    S.pferd.verhalten.zustand.an = false;
    const aus = {};
    for (const [name, eing] of [['gleich', () => ({ y: -1 })], ['schwelle', (i) => ({ y: -0.32 + 0.05 * Math.sin(i * 0.7) })], ['schraeg', (i) => ({ x: 0.7, y: -0.62 + 0.04 * Math.sin(i * 0.9) })]]) {
      S.setzePferd(-200, 200, Math.PI / 2, true); S.simuliere(1.0);
      const auf = [[], [], [], []], start = B.map((b) => b.pos.clone()), war = B.map((b) => b.schwingt), boden = B.map((b) => b.pos.y);
      let gleiten = 0, still = 0, stillMax = 0, t = 0, hub = 0, vSprung = 0, vAlt = 0, yMin = 9, yMax = -9, nMin = 9, nMax = -9;
      for (let i = 0; i < 300; i++) {
        const ax = pz.pos.x, az = pz.pos.z;
        S.simuliere(1 / 60, eing(i)); t += 1 / 60;
        const d = Math.hypot(pz.pos.x - ax, pz.pos.z - az);
        if (i > 40) { if (d < 0.0005) still += 1 / 60; else { stillMax = Math.max(stillMax, still); still = 0; } }
        vSprung = Math.max(vSprung, Math.abs(pz.tempo - vAlt)); vAlt = pz.tempo;
        if (i > 90) { const y = mo.koerper.position.y - pz.pos.y; yMin = Math.min(yMin, y); yMax = Math.max(yMax, y); nMin = Math.min(nMin, mo.hals.rotation.x); nMax = Math.max(nMax, mo.hals.rotation.x); }
        B.forEach((b, j) => {
          if (war[j] && !b.schwingt) { auf[j].push(t); start[j].copy(b.pos); }
          if (!war[j] && !b.schwingt && i > 40) gleiten = Math.max(gleiten, Math.hypot(b.pos.x - start[j].x, b.pos.z - start[j].z));
          if (!b.schwingt) boden[j] = b.pos.y; else hub = Math.max(hub, b.pos.y - boden[j]);
          war[j] = b.schwingt;
        });
      }
      stillMax = Math.max(stillMax, still);
      const paar = (a, b) => { let m = 0; for (const ta of auf[a].slice(1, -1)) { let best = 9; for (const tb of auf[b]) best = Math.min(best, Math.abs(tb - ta)); m = Math.max(m, best); } return m; };
      // (eingeschwungen: vorletzter und letzter Tritt vorn links; dazwischen der nächste Tritt vorn rechts)
      const n0 = auf[0].length, t1 = auf[0][n0 - 2], t2 = auf[0][n0 - 1];
      const takt = n0 > 3 ? t2 - t1 : 1, zwischen = auf[1].find((x) => x > t1 && x < t2);
      const versatz = n0 > 3 && zwischen !== undefined ? zwischen - t1 : 0;
      aus[name] = { stillMax, weg: Math.hypot(pz.pos.x + 200, pz.pos.z - 200), schritte: auf.map((q) => q.length), paarA: paar(0, 3), paarB: paar(1, 2), versatzAnteil: versatz / takt, gleiten, hub, vSprung, rumpfHub: yMax - yMin, halsNicken: nMax - nMin, rw: pz.rueckwaerts };
    }
    // Übergang zurück in den Stand: weich (kein Sprung im Tempo), danach steht es
    S.setzePferd(-200, 200, Math.PI / 2, true); S.simuliere(0.5); S.simuliere(3, { y: -1 });
    let vSprung = 0, vAlt = pz.tempo, tStand = null;
    for (let t = 0; t < 2; t += 1 / 60) { S.simuliere(1 / 60, {}); vSprung = Math.max(vSprung, Math.abs(pz.tempo - vAlt)); vAlt = pz.tempo; if (tStand === null && pz.tempo === 0) tStand = t; }
    aus.anhalten = { vSprung, tStand };
    return aus;
  });
  const g = rueck.gleich;
  console.log(`    Rückwärts: ${f2(g.weg)} m in 5 s, Stillstand höchstens ${f2(g.stillMax)} s (Schwelle ${f2(rueck.schwelle.stillMax)} s, schräg ${f2(rueck.schraeg.stillMax)} s); Paare vorn links/hinten rechts ${f2(g.paarA)} s, vorn rechts/hinten links ${f2(g.paarB)} s auseinander, Versatz der Paare ${f2(g.versatzAnteil)} Takt; Gleiten ${f2(g.gleiten * 1000)} mm; Hufhub ${f2(g.hub * 100)} cm; Rumpf ${f2(g.rumpfHub * 100)} cm, Hals ${f2(g.halsNicken)} rad`);
  pruefe('Rückwärts: Weg glatt, kein Stillstand über 0,1 s bei durchgehender Eingabe (auch an der Schwelle und schräg nach hinten)', ['gleich', 'schwelle', 'schraeg'].every((k) => rueck[k].stillMax <= 0.1 && rueck[k].weg > 2.5 && rueck[k].rw), ['gleich', 'schwelle', 'schraeg'].map((k) => `${k} ${f2(rueck[k].stillMax)} s, ${f2(rueck[k].weg)} m`).join('; '));
  pruefe('Rückwärts: diagonale Beinpaare im Zweitakt (Paare zugleich, die Paare um einen halben Takt versetzt)', g.paarA < 0.05 && g.paarB < 0.05 && Math.abs(g.versatzAnteil - 0.5) < 0.1 && g.schritte.every((n) => n >= 3), `Paare ${f2(g.paarA)} / ${f2(g.paarB)} s, Versatz ${f2(g.versatzAnteil)} Takt, Tritte ${g.schritte.join(', ')}`);
  pruefe('Rückwärts: Hufe heben sich (kein Schleifen), kein Gleiten in der Standphase, Rumpf ruhig, kein Nicken', g.hub > 0.05 && g.gleiten < 0.005 && g.rumpfHub < 0.02 && g.halsNicken < 0.03, `Hub ${f2(g.hub * 100)} cm, Gleiten ${f2(g.gleiten * 1000)} mm, Rumpf ${f2(g.rumpfHub * 100)} cm, Hals ${f2(g.halsNicken)} rad`);
  pruefe('Rückwärts: weich anfahren und anhalten (Tempo ändert sich je Bild höchstens um 0,05 m/s)', g.vSprung <= 0.05 && rueck.anhalten.vSprung <= 0.05 && rueck.anhalten.tStand !== null, `anfahren ${f2(g.vSprung)} m/s je Bild, anhalten ${f2(rueck.anhalten.vSprung)} m/s je Bild, steht nach ${f2(rueck.anhalten.tStand)} s`);
  pruefe('Keine Konsolenfehler (R6)', r6.fehler.length === 0, r6.fehler.slice(0, 3).join(' | '));
  await r6.browser.close();
  }
  if (teil('R7')) {
  console.log('\n— R7 Gelände, Wasser, Übergänge, Linie —');
  const r7 = await oeffne({ breite: 900, hoehe: 600, umwelt: true, alltag: true, ausstattung: 'standard' });
  const s7 = r7.seite;
  await s7.click('#s-neu'); await s7.click('#b-start');
  await s7.waitForFunction(() => window.__spiel.spiel.laeuft, null, { timeout: 60000 });
  await z(s7, () => { const s = window.__spiel; s.einstellungen.hinweise = false; s.ui.verbergeHinweis(); s.wetter.halteFest('sonne'); s.qualitaet.setzeModus('mittel'); s.tageslauf.setzeStunden(12); });
  await s7.waitForTimeout(1500);
  const bilder7 = {};
  // Hilfe im Browser: freie Kamera, Bild als JPEG; die Spielkamera steht für die mitwandernden Felder an derselben Stelle
  const kamera7 = `(S, x, y, z, zx, zy, zz, fov = 60) => { const c = S.kam.kamera.clone(); c.fov = fov; c.aspect = 1.5; c.updateProjectionMatrix(); c.position.set(x, y, z); c.lookAt(zx, zy, zz); c.updateMatrixWorld(true); return c; }`;

  // ---------------------------------------------------------------- 8.4 Gepunktete Linie
  const linie = await z(s7, () => {
    const S = window.__spiel;
    S.simuliere(30, {}, null, 1 / 30);
    S.szene.updateMatrixWorld(true);
    const m = S.f.pos.constructor, e = [];
    let entartet = 0, amUrsprung = 0, linien = 0, punkte = 0, instanzen = 0;
    const M4 = S.kam.kamera.matrixWorld.clone();
    S.szene.traverse((o) => {
      let sicht = true; for (let q = o; q; q = q.parent) if (!q.visible) sicht = false;
      if (!sicht) return;
      if ((o.isLine || o.isLineSegments) && !/himmel|stern/i.test(o.name)) linien++;
      if (o.isPoints && !/himmel|stern|regen|schnee|niederschlag/i.test(o.name + (o.parent ? o.parent.name : ''))) punkte++;
      if (!o.isInstancedMesh) return;
      for (let i = 0; i < o.count; i++) {
        o.getMatrixAt(i, M4); const a = M4.elements; instanzen++;
        const sx = Math.hypot(a[0], a[1], a[2]), sy = Math.hypot(a[4], a[5], a[6]), sz = Math.hypot(a[8], a[9], a[10]);
        if (sx < 1e-6 || sy < 1e-6 || sz < 1e-6) { entartet++; if (e.length < 4) e.push(o.name); }
        const w = new m(a[12], a[13], a[14]).applyMatrix4(o.matrixWorld);
        if (Math.abs(w.x) < 0.01 && Math.abs(w.z) < 0.01) amUrsprung++;
      }
    });
    return { entartet, amUrsprung, linien, punkte, instanzen, beispiele: e };
  });
  // Teilungen in den Vertex-Shadern: jede Teilung durch eine Länge oder ein Skalarprodukt ist nach unten begrenzt
  const fs7 = await import('node:fs'), path7 = await import('node:path');
  let ungeschuetzt = 0; const stellen = [];
  const durchsuche = (d) => { for (const n of fs7.readdirSync(d)) { const p = path7.join(d, n); if (fs7.statSync(p).isDirectory()) durchsuche(p); else if (n.endsWith('.js')) fs7.readFileSync(p, 'utf8').split('\n').forEach((zeile, i) => { if (/\/\s*(dot|length)\s*\(|\/\s*tafelMass\b/.test(zeile)) { ungeschuetzt++; stellen.push(`${n}:${i + 1}`); } }); } };
  durchsuche(new URL('../src', import.meta.url).pathname);
  console.log(`    Instanzen gezeichnet: ${linie.instanzen}, davon mit Größe 0: ${linie.entartet} (vorher 4070: Gras 3321, Krautschicht 597, Baumstümpfe 152), am Weltursprung: ${linie.amUrsprung}; Linien ${linie.linien}, Punktwolken ${linie.punkte}; ungeschützte Teilungen ${ungeschuetzt}`);
  pruefe('8.4 Keine gezeichnete Instanz mit Größe 0 und keine am Weltursprung (dort stand die senkrechte Linie der Fotos)', linie.entartet === 0 && linie.amUrsprung === 0, `${linie.entartet} entartet (${linie.beispiele.join(', ')}), ${linie.amUrsprung} am Ursprung`);
  pruefe('8.4 Keine Linien- oder Punktobjekte im Bild (außer Himmel und Niederschlag), keine ungeschützte Teilung im Shader', linie.linien === 0 && linie.punkte === 0 && ungeschuetzt === 0, `${linie.linien} Linien, ${linie.punkte} Punktwolken, ${ungeschuetzt} Teilungen ${stellen.slice(0, 3).join(' ')}`);
  // Bilder an den Orten der Fotos (nachgestellte Kamera); rot: die Senkrechte am Weltursprung, wo die Linie stand
  const orte84 = [['1237 Dorf', -27, 1.9, 121, 3.6, -0.2], ['1243 Kirche', -4, 1.7, 131, Math.atan2(-5.5, -9), 0.8], ['1249 Weg nach Süden', -25.5, 2.6, 92, 2.94, -0.2]];
  bilder7.linie = [];
  for (const [name, x, h, zz, g, p] of orte84) {
    await z(s7, ({ x, zz, g }) => { const S = window.__spiel; S.setzeFigur(x - Math.sin(g) * 5, zz - Math.cos(g) * 5, g); S.kam.zustand.gier = g; }, { x, zz, g });
    await s7.waitForTimeout(1200);
    bilder7.linie.push([name, await z(s7, ({ x, h, zz, g, p, k }) => {
      const S = window.__spiel, kam = eval(k), y = S.gelaende.hoehe(x, zz) + h;
      const c = kam(S, x, y, zz, x + Math.sin(g) * Math.cos(p), y + Math.sin(p), zz + Math.cos(g) * Math.cos(p), 68);
      S.himmel.aktualisiere(c, S.f.pos); S.renderer.render(S.szene, c);
      const W = S.renderer.domElement.width, H = S.renderer.domElement.height, pkt = [];
      for (let hh = 0; hh <= 400; hh += 10) { const v = c.position.clone().set(0, hh, 0).project(c); if (v.z < 1) pkt.push([(v.x + 1) / 2 * W, (1 - v.y) / 2 * H]); }
      return { url: S.renderer.domElement.toDataURL('image/jpeg', 0.85), pkt };
    }, { x, h, zz, g, p, k: kamera7 })]);
  }

  // ---------------------------------------------------------------- 8.1 Gewässerbett, Steine, Schaum
  const st = await z(s7, () => {
    const S = window.__spiel, E = S.erweiterungen.flusssteine, Z = E.zustand, C = S.CONFIG.gewaesser.steine, G = S.gelaende;
    const steine = Z.steine, netz = S.szene.getObjectByName('flusssteine');
    let imWasser = 0, wegMin = Infinity;
    for (const q of steine) { if (q.grund < q.pegel && q.oben > q.pegel && q.oben <= q.pegel + C.ueber[1] + 1e-6) imWasser++; wegMin = Math.min(wegMin, G.wegAbstand(q.x, q.z) - q.r); }
    return { n: steine.length, furt: steine.filter((q) => q.an === 'furt').length, imWasser, wegMin, netze: netz ? 1 : 0, count: netz ? netz.count : 0, groesse: [Math.min(...steine.map((q) => q.r)), Math.max(...steine.map((q) => q.r))], ueber: [Math.min(...steine.map((q) => q.oben - q.pegel)), Math.max(...steine.map((q) => q.oben - q.pegel))], wegFrei: C.wegFrei };
  });
  console.log(`    Steine: ${st.n} (an Furten ${st.furt}), alle im Wasser: ${st.imWasser}, ragen ${f2(st.ueber[0])} bis ${f2(st.ueber[1])} m heraus, Halbmesser ${f2(st.groesse[0])} bis ${f2(st.groesse[1])} m; Abstand zum Wegrand mindestens ${f2(st.wegMin)} m; ein Netz mit ${st.count} Instanzen`);
  pruefe('8.1 Einzelne Steine ragen aus dem Bach, gehäuft an den Furten, ein Netz (ein Zeichenaufruf), Abstand zu den Wegen', st.n >= 12 && st.furt >= 8 && st.imWasser === st.n && st.netze === 1 && st.count === st.n && st.wegMin >= st.wegFrei - 0.01, `${st.n} Steine, ${st.furt} an Furten, Wegabstand ${f2(st.wegMin)} m`);
  // Furten bleiben begehbar: zu Fuß über jede Furt entlang des Wegs, der sie quert
  const furten = await z(s7, () => {
    const S = window.__spiel, W = S.WELT, G = S.gelaende, aus = [];
    for (const f of W.baeche[0].furten) {
      // Richtung des Wegs an der Furt
      let best = null;
      for (const w of G.wege) for (const s of w.linie.seg) { const u = Math.max(0, Math.min(1, ((f.x - s.ax) * s.dx + (f.z - s.az) * s.dz) / (s.len * s.len))), d = Math.hypot(f.x - s.ax - s.dx * u, f.z - s.az - s.dz * u); if (!best || d < best.d) best = { d, rx: s.dx / s.len, rz: s.dz / s.len, px: s.ax + s.dx * u, pz: s.az + s.dz * u }; }
      const g = Math.atan2(best.rx, best.rz), x0 = best.px - best.rx * 10, z0 = best.pz - best.rz * 10, x1 = best.px + best.rx * 10, z1 = best.pz + best.rz * 10;
      S.setzeFigur(x0, z0, g); S.kam.zustand.gier = g; S.simuliere(0.3, {});
      let t = 0; for (; t < 20; t += 0.5) { S.kam.zustand.gier = Math.atan2(x1 - S.f.pos.x, z1 - S.f.pos.z); S.simuliere(0.5, { y: 1 }); if (Math.hypot(S.f.pos.x - x1, S.f.pos.z - z1) < 1.2) break; }
      aus.push({ rest: Math.hypot(S.f.pos.x - x1, S.f.pos.z - z1), t, tiefe: S.gelaende.wasserpegel(best.px, best.pz) - S.gelaende.grundhoehe(best.px, best.pz) });
    }
    S.simuliere(0.5, {});
    return aus;
  });
  console.log(`    Furten zu Fuß gequert: ${furten.map((q) => `${f2(q.t)} s, Rest ${f2(q.rest)} m, Tiefe ${f2(q.tiefe)} m`).join('; ')}`);
  pruefe('8.1 Die Furten bleiben begehbar (Flachwasser, 20 m über jede Furt ohne Hindernis)', furten.length >= 2 && furten.every((q) => q.rest < 1.2 && q.tiefe < 0.6), furten.map((q) => f2(q.rest)).join(', '));
  // Schaum: Helligkeit im Kranz um einen Stein mit und ohne Schaum (dieselbe Kamera)
  const schaum = await z(s7, ({ k }) => {
    const S = window.__spiel, E = S.erweiterungen.flusssteine;
    const q = E.zustand.steine.filter((s) => s.an === 'furt').sort((a, b) => b.r - a.r)[0];
    S.setzeFigur(q.x - 5, q.z - 5, 0); S.simuliere(0.2, {});
    const kam = eval(k), y = q.pegel + 2.6, c = kam(S, q.x - q.rz * 4 + q.rx * 0.01, y, q.z - q.rx * 4, q.x, q.pegel, q.z, 50);
    S.kam.kamera.position.copy(c.position); E.bild(0.016);
    const W = S.renderer.domElement.width, H = S.renderer.domElement.height, gl = S.renderer.getContext();
    const lies = () => { S.himmel.aktualisiere(c, S.f.pos); S.renderer.render(S.szene, c); const p = new Uint8Array(W * H * 4); gl.readPixels(0, 0, W, H, gl.RGBA, gl.UNSIGNED_BYTE, p); return p; };
    const ring = (p) => { let s2 = 0, n = 0; for (let a = 0; a < 64; a++) for (const f of [1.15, 1.25]) { const w = a / 64 * Math.PI * 2, v = c.position.clone().set(q.x + Math.cos(w) * q.wasserlinie * f, q.pegel, q.z + Math.sin(w) * q.wasserlinie * f).project(c); const px = Math.round((v.x + 1) / 2 * W), py = Math.round((v.y + 1) / 2 * H); if (px < 0 || py < 0 || px >= W || py >= H) continue; const i = (py * W + px) * 4; s2 += 0.3 * p[i] + 0.55 * p[i + 1] + 0.15 * p[i + 2]; n++; } return s2 / Math.max(1, n); };
    const mit = ring(lies()), url = S.renderer.domElement.toDataURL('image/jpeg', 0.85);
    // ohne Schaum: Stärke der Steine im Shader auf 0
    const sp = []; S.szene.traverse((o) => { if (o.name && o.name.startsWith('wasser-bach') && o.material && o.material.uniforms === undefined) sp.push(o); });
    const WASSER_U = S.renderer.properties.get(sp[0].material).uniforms;
    const alt = WASSER_U.uWasserStein.value.map((v) => v.w); WASSER_U.uWasserStein.value.forEach((v) => { v.w = 0; });
    const ohne = ring(lies());
    WASSER_U.uWasserStein.value.forEach((v, i) => { v.w = alt[i]; });
    return { mit, ohne, url, r: q.r, wasserlinie: q.wasserlinie };
  }, { k: kamera7 });
  console.log(`    Schaumkranz am Stein (Halbmesser ${f2(schaum.r)} m, an der Wasserlinie ${f2(schaum.wasserlinie)} m): Helligkeit ${f2(schaum.mit)} mit, ${f2(schaum.ohne)} ohne Schaum`);
  pruefe('8.1 Schaumkranz an den Steinen (heller als das Wasser daneben)', schaum.mit > schaum.ohne + 20, `${f2(schaum.mit)} gegen ${f2(schaum.ohne)}`);
  // Grund: Teich Schlamm (braun, glatt), Bach Kiesel (unruhig); Trübung nach der Tiefe
  const grund = await z(s7, ({ k }) => {
    const S = window.__spiel, G = S.gelaende, kam = eval(k), W = S.renderer.domElement.width, H = S.renderer.domElement.height, gl = S.renderer.getContext();
    const von = (x, zz, ohneWasser) => {
      // (Kamera über dem Wasserspiegel, senkrecht nach unten)
      const y = G.grundhoehe(x, zz), wp = G.wasserpegel(x, zz), yc = Math.max(y + 1.6, wp + 1.2), c = kam(S, x, yc, zz + 0.0001, x, y, zz, 40); c.up.set(0, 0, -1); c.lookAt(x, y, zz); c.updateMatrixWorld(true);
      const aus = []; S.szene.traverse((o) => { if (o.visible && o.name && ((ohneWasser && (o.name.startsWith('wasser') || o.name === 'flusssteine')) || o.name === 'ufer' || o.name === 'gras' || o.name === 'krautschicht' || /^tiere/.test(o.name))) { o.visible = false; aus.push(o); } });
      S.himmel.aktualisiere(c, S.f.pos); S.renderer.render(S.szene, c); aus.forEach((o) => { o.visible = true; });
      const p = new Uint8Array(W * H * 4); gl.readPixels(0, 0, W, H, gl.RGBA, gl.UNSIGNED_BYTE, p);
      let r = 0, g = 0, b = 0, l = 0, l2 = 0, n = 0;
      for (let i = 0; i < W * H; i += 3) { const L = 0.3 * p[i * 4] + 0.55 * p[i * 4 + 1] + 0.15 * p[i * 4 + 2]; r += p[i * 4]; g += p[i * 4 + 1]; b += p[i * 4 + 2]; l += L; l2 += L * L; n++; }
      return { r: r / n, g: g / n, b: b / n, l: l / n, streu: Math.sqrt(Math.max(0, l2 / n - (l / n) ** 2)), url: S.renderer.domElement.toDataURL('image/jpeg', 0.8) };
    };
    // Teich: Stelle in 0,5 m Tiefe; Bach: Furt
    const T = S.WELT.teiche[0]; let tx = T.x, tz = T.z;
    for (let d = 0; d < T.radius + 4; d += 0.5) { const x = T.x + d, w = G.wasserpegel(x, T.z) - G.grundhoehe(x, T.z); if (w < 0.5) { tx = x - 0.5; break; } }
    const teich = von(tx, tz, true), bach = von(121.5, 20, true);
    // Trübung: Teichgrund mit Wasser in drei Tiefen
    const tiefen = [];
    for (const soll of [0.3, 1.0, 2.0]) { let x = T.x; for (let d = 0; d < T.radius + 4; d += 0.25) { const xx = T.x + d, w = G.wasserpegel(xx, T.z) - G.grundhoehe(xx, T.z); if (w <= soll) { x = xx; break; } } const m = von(x, T.z, false); tiefen.push({ soll, tiefe: G.wasserpegel(x, T.z) - G.grundhoehe(x, T.z), l: m.l, br: m.b / Math.max(1, m.r) }); }
    return { teich, bach, tiefen };
  }, { k: kamera7 });
  console.log(`    Teichgrund: Farbe ${[grund.teich.r, grund.teich.g, grund.teich.b].map((v) => v.toFixed(0)).join('/')}, Streuung ${f2(grund.teich.streu)}; Bachbett (Furt): Streuung ${f2(grund.bach.streu)}; Teich mit Wasser nach Tiefe (Helligkeit, Blau/Rot): ${grund.tiefen.map((q) => `${f2(q.tiefe)} m: ${f2(q.l)}, ${f2(q.br)}`).join('; ')}`);
  pruefe('8.1 Teichgrund ist Schlamm (braun: Rot über Blau, ruhig), Bachbett Kiesel (unruhiges Muster aus Steinen)', grund.teich.r > grund.teich.b * 1.3 && grund.teich.streu < grund.bach.streu * 0.6 && grund.bach.streu > 12, `Teich R/B ${f2(grund.teich.r / grund.teich.b)}, Streuung Teich ${f2(grund.teich.streu)}, Bach ${f2(grund.bach.streu)}`);
  const tf = grund.tiefen;
  pruefe('8.1 Trübung und Farbe nach der Tiefe (in 2 m mindestens ein Viertel dunkler als im Flachen, Farbe zur Tiefe hin blaugrüner)', tf[2].l <= 0.75 * Math.min(tf[0].l, tf[1].l) && tf[2].br > tf[1].br && tf[1].br > tf[0].br - 0.02, `Helligkeit ${tf.map((q) => f2(q.l)).join(' / ')}, Blau/Rot ${tf.map((q) => f2(q.br)).join(' / ')}`);
  bilder7.gewaesser = [['Bachbett (von oben)', grund.bach.url], ['Teichgrund (von oben)', grund.teich.url], ['Stein mit Schaum', schaum.url]];

  // ---------------------------------------------------------------- 8.2 Wiese, Blumen, Fernbäume
  const band = await z(s7, () => {
    const S = window.__spiel, GW = S.CONFIG.graswelt, U = S.CONFIG.unterwuchs, aus = [];
    const wert = (v, st) => (typeof v === 'number' ? v : v[st] ?? v.mittel);
    for (const st of ['einfach', 'niedrig', 'mittel', 'hoch']) {
      const R = GW.kachel[st] / 2, gv = wert(GW.blende.von, st);
      aus.push({ st, art: 'Gras', breite: (GW.blende.bis - gv) * R, ab: gv * R, weg: GW.blende.weg });
      if (U.feld[st]) { const Rk = U.feldKachel[st] / 2, kv = wert(U.feldBlende[0], st); aus.push({ st, art: 'Kräuter und Blumen', breite: (U.feldBlende[1] - kv) * Rk, ab: kv * Rk, weg: U.feldBlende[2] }); }
      if (U.buschWeite[st]) { const Rb = U.buschWeite[st], bv = wert(U.buschBlende[0], st); aus.push({ st, art: 'Büsche', breite: (U.buschBlende[1] - bv) * Rb, ab: bv * Rb, weg: U.buschBlende[2] }); }
    }
    return aus;
  });
  console.log(`    Überblenden (Stufe, Art: ab m, über m, Übergang je Pflanze m): ${band.map((b) => `${b.st} ${b.art} ${b.ab.toFixed(0)}/${b.breite.toFixed(1)}/${b.weg}`).join('; ')}`);
  pruefe('8.2 Gras, Kräuter und Büsche werden über mindestens 20 m lichter (alle Grafikstufen), statt an einer Linie zu enden', band.every((b) => b.breite >= 20), band.filter((b) => b.breite < 20).map((b) => `${b.st} ${b.art} ${b.breite.toFixed(1)}`).join(', ') || 'alle ≥ 20 m');
  const dauer = band.filter((b) => b.st === 'mittel').map((b) => ({ art: b.art, gehen: b.weg / 4.5, galopp: b.weg / 10.5 }));
  console.log(`    Dauer des Einblendens je Pflanze (mittel): ${dauer.map((d) => `${d.art} ${f2(d.gehen)} s zu Fuß, ${f2(d.galopp)} s im Galopp`).join('; ')} (vorher Gras 0,38 s, Kräuter 0,29 s, Büsche 0,38 s im Galopp)`);
  pruefe('8.2 Einblenden durch Auflösen über mindestens 0,7 s im Galopp (vorher 0,3 bis 0,4 s Wachsen)', dauer.every((d) => d.galopp >= 0.7), dauer.map((d) => f2(d.galopp)).join(', '));
  // Sprünge: feste Kamera, nur die Mitte der Felder wandert mit Geh- bzw. Galopptempo (tests/spruenge.mjs)
  const spruenge = await messeSpruengeImBrowser(s7);
  console.log(`    Sichtbare Sprünge bei Gras, Kräutern und Büschen (zusammenhängende Änderungen ab 6 Bildpunkten) je Bild: zu Fuß ${f2(spruenge.gehen.flecken)}, im Galopp ${f2(spruenge.galopp.flecken)}; in Baumkronen (Übergang zur Bildtafel) ${f2(spruenge.gehen.baum)} und ${f2(spruenge.galopp.baum)} Bildpunkte je Bild`);
  // (Vergleich: dieselbe Messung, tests/spruenge.mjs, mit dem Stand vor R7 ergab zu Fuß 0,039 und im Galopp 0,144 Flecken
  // je Bild, in den Baumkronen 27 und 49 Bildpunkte; Grenze mit 10 % Spielraum für das Rauschen der Messung)
  pruefe('8.2 Sprünge bei Gras, Kräutern und Büschen nicht mehr als vor R7 (vorher 0,039 zu Fuß und 0,144 im Galopp je Bild)', spruenge.gehen.flecken <= 0.039 * 1.1 && spruenge.galopp.flecken <= 0.144 * 1.1, `${f2(spruenge.gehen.flecken)} / ${f2(spruenge.galopp.flecken)}`);
  // Fernbäume: dieselben Bäume ausgearbeitet und als Tafel; Farbe im gemeinsamen Bereich, Deckung (IoU)
  const baeume = [];
  for (const [x, zz, g] of [[20, 55, 0.9], [-60, 30, 4.0], [60, 120, 0.3], [-100, -40, 1.0]]) {
    await z(s7, ({ x, zz, g }) => { const S = window.__spiel; S.setzeFigur(x, zz, g); S.kam.zustand.gier = g; }, { x, zz, g });
    await s7.waitForTimeout(1500);
    baeume.push(await z(s7, ({ x, zz, g, k }) => {
      const S = window.__spiel, W = S.renderer.domElement.width, H = S.renderer.domElement.height, gl = S.renderer.getContext(), y = S.gelaende.hoehe(x, zz) + 1.8;
      const c = eval(k)(S, x, y, zz, x + Math.sin(g) * 30, y + 2.5, zz + Math.cos(g) * 30, 40);
      let U = null; S.szene.traverse((o) => { if (!U && o.material && o.material.userData && o.material.userData.eigen && o.material.userData.eigen.uWaldBlende) U = o.material.userData.eigen.uWaldBlende; });
      const alt = U.value.clone();
      const lies = (z1, z2, ohne) => { U.value.set(x, zz, z1, z2); const gr = ohne ? ['wald-nah', 'wald-fern', 'wald'].map((n) => S.szene.getObjectByName(n)).filter(Boolean) : [], sv = gr.map((q) => q.visible); gr.forEach((q) => { q.visible = false; }); S.himmel.aktualisiere(c, S.f.pos); S.renderer.render(S.szene, c); gr.forEach((q, i) => { q.visible = sv[i]; }); const p = new Uint8Array(W * H * 4); gl.readPixels(0, 0, W, H, gl.RGBA, gl.UNSIGNED_BYTE, p); return p; };
      const N = lies(1e6, 2e6), F = lies(-2, -1), L = lies(1e6, 2e6, true);
      U.value.copy(alt);
      let nN = 0, nF = 0, nB = 0, nU = 0; const sn = [0, 0, 0], sf = [0, 0, 0];
      const mn = new Uint8Array(W * H); for (let i = 0; i < W * H; i++) { const d = (q) => Math.abs(q[i * 4] - L[i * 4]) + Math.abs(q[i * 4 + 1] - L[i * 4 + 1]) + Math.abs(q[i * 4 + 2] - L[i * 4 + 2]); mn[i] = (d(N) > 30 ? 1 : 0) + (d(F) > 30 ? 2 : 0); }
      // Bereich der nahen Bäume (um 4 Bildpunkte geweitet)
      const R = new Uint8Array(W * H); for (let yy = 0; yy < H; yy++) for (let xx = 0; xx < W; xx++) if (mn[yy * W + xx] & 1) for (let dy = -4; dy <= 4; dy++) for (let dx = -4; dx <= 4; dx++) { const a = xx + dx, b = yy + dy; if (a >= 0 && b >= 0 && a < W && b < H) R[b * W + a] = 1; }
      for (let i = 0; i < W * H; i++) { if (!R[i]) continue; const m = mn[i]; if (m & 1) nN++; if (m & 2) nF++; if (m === 3) { nB++; for (let q = 0; q < 3; q++) { sn[q] += N[i * 4 + q]; sf[q] += F[i * 4 + q]; } } if (m) nU++; }
      return { nah: nN, fern: nF, iou: nB / Math.max(1, nU), verh: sn.map((v, q) => (nB ? v / Math.max(1, sf[q]) : null)) };
    }, { x, zz, g, k: kamera7 }));
  }
  const bm = baeume.filter((q) => q.nah > 2000);
  const mittelV = [0, 1, 2].map((q) => bm.reduce((a, b) => a + b.verh[q], 0) / bm.length);
  console.log(`    Nahe Bäume gegen Bildtafeln (Helligkeit nah/Tafel je Farbe, Deckung): ${bm.map((q) => `${q.verh.map((v) => v.toFixed(2)).join('/')} IoU ${q.iou.toFixed(2)}`).join('; ')}; Mittel ${mittelV.map((v) => v.toFixed(2)).join('/')} (vorher an diesen Stellen 1,0 bis 2,45: Tafeln im Gegenlicht viel dunkler)`);
  pruefe('8.2 Fernbäume gleichen den Nahbäumen in Farbe (je Stelle Rot und Grün 0,75 bis 1,3, im Mittel ±10 %) und Form (Deckung ≥ 0,7)', bm.length >= 3 && bm.every((q) => q.verh[0] > 0.75 && q.verh[0] < 1.3 && q.verh[1] > 0.75 && q.verh[1] < 1.3 && q.iou >= 0.7) && Math.abs(mittelV[0] - 1) <= 0.1 && Math.abs(mittelV[1] - 1) <= 0.1, `Mittel ${mittelV.map((v) => v.toFixed(2)).join('/')}`);
  // Bildserien: zu Fuß und im Galopp über die Wiese (Spielkamera)
  bilder7.gehen = []; bilder7.galopp = [];
  for (const [art, liste] of [['gehen', bilder7.gehen], ['galopp', bilder7.galopp]]) {
    await z(s7, ({ art }) => {
      const S = window.__spiel;
      if (art === 'galopp') { S.setzePferd(-14, 53, 2.54, true); S.kam.zustand.gier = 2.54; }
      else { if (S.reiten.zustand.zustand !== 'frei') S.setzePferd(-30, 40, 0, false); S.setzeFigur(-14, 53, 2.54); S.kam.zustand.gier = 2.54; }
    }, { art });
    await s7.waitForTimeout(1500);
    for (let i = 0; i < 4; i++) {
      liste.push([`${art === 'gehen' ? 'zu Fuß' : 'Galopp'} ${i * 1.0} s`, await z(s7, ({ art, i }) => {
        const S = window.__spiel;
        if (i > 0) { const e = art === 'galopp' ? { y: 1, sprint: true } : { y: 1 }; for (let t = 0; t < 1; t += 1 / 30) { S.kam.zustand.gier = 2.54; S.simuliere(1 / 30, e); S.gras.aktualisiere(1 / 30, S.f.pos); for (const x of Object.values(S.erweiterungen)) if (x && typeof x.bild === 'function') { try { x.bild(1 / 30, { aktiv: true }); } catch (f) { /* */ } } } }
        S.himmel.aktualisiere(S.kam.kamera, S.f.pos); S.renderer.render(S.szene, S.kam.kamera);
        return { url: S.renderer.domElement.toDataURL('image/jpeg', 0.8), pkt: [] };
      }, { art, i })]);
    }
  }

  // ---------------------------------------------------------------- 8.3 Wege im Dorf
  // (Tür des Gasthauses: aus seinen Daten, Lage relativ zur Dorfmitte, Tür an der Südseite)
  const gastTuer = { x: GASTHAUS.lage.x + GASTHAUS.tuer.x, z: GASTHAUS.lage.z + GASTHAUS.t / 2 + 0.8 };
  const wege = await z(s7, (gastTuer) => {
    const S = window.__spiel, G = S.gelaende, M = S.DORF.mitte, R = S.DORF.radius + S.DORF.rand, P = S.physik;
    const imDorf = (x, zz) => Math.hypot(x - M.x, zz - M.z) < R;
    const ids = S.DORF.wege.map((w) => w.id), wege = G.wege.filter((w) => ids.includes(w.id));
    // Abtastung je Weg: Punkte mit Breite
    const abt = wege.map((w) => { const pts = []; for (const s of w.linie.seg) for (let u = 0; u < 1; u += 0.25) pts.push({ x: s.ax + s.dx * u, z: s.az + s.dz * u, hb: (w.breite / 2) * (s.fa + (s.fb - s.fa) * u), rx: s.dx / s.len, rz: s.dz / s.len, w: w.id }); const l = w.linie.seg[w.linie.seg.length - 1]; pts.push({ x: l.bx, z: l.bz, hb: (w.breite / 2) * l.fb, rx: l.dx / l.len, rz: l.dz / l.len, w: w.id }); return pts; });
    // (a) größter gerader Abschnitt im Dorf (Richtung bleibt innerhalb von 2°)
    const gerade = wege.map((w) => { let best = 0, lauf = 0, r0 = null; for (const s of w.linie.seg) { if (!imDorf((s.ax + s.bx) / 2, (s.az + s.bz) / 2)) { lauf = 0; r0 = null; continue; } const r = Math.atan2(s.dx, s.dz); if (r0 !== null && Math.abs(Math.atan2(Math.sin(r - r0), Math.cos(r - r0))) < 2 * Math.PI / 180) lauf += s.len; else { lauf = s.len; r0 = r; } best = Math.max(best, lauf); } return { id: w.id, gerade: best }; });
    // (b) Winkel der Einmündungen: Anfang eines Wegs auf einem anderen
    const muendung = [];
    for (const w of wege) {
      const s0 = w.linie.seg[0];
      for (const v of wege) {
        if (v === w) continue;
        let best = null; for (const s of v.linie.seg) { const u = Math.max(0, Math.min(1, ((s0.ax - s.ax) * s.dx + (s0.az - s.az) * s.dz) / (s.len * s.len))), d = Math.hypot(s0.ax - s.ax - s.dx * u, s0.az - s.az - s.dz * u); if (!best || d < best.d) best = { d, rx: s.dx / s.len, rz: s.dz / s.len, hb: (v.breite / 2) * (s.fa + (s.fb - s.fa) * u) }; }
        if (best && best.d <= best.hb + 0.6) {
          // Richtung über die ersten 2,5 m des abzweigenden Wegs
          let L = 0, ex = s0.ax, ez = s0.az; for (const s of w.linie.seg) { ex = s.bx; ez = s.bz; L += s.len; if (L >= 2.5) break; }
          const dx = ex - s0.ax, dz = ez - s0.az, dl = Math.hypot(dx, dz), c = Math.abs((dx * best.rx + dz * best.rz) / dl);
          muendung.push({ w: w.id, auf: v.id, winkel: Math.acos(Math.min(1, c)) * 180 / Math.PI });
        }
      }
    }
    // (c) Breite: Spanne je Weg, Aufweitung vor den Türen
    const breiten = wege.map((w) => { const f = w.linie.seg.flatMap((s) => [s.fa, s.fb]); return { id: w.id, min: Math.min(...f) * w.breite, max: Math.max(...f) * w.breite, grund: w.breite }; });
    const tueren = []; for (const t of S.dorf.ziele) if (t.art === 'tuer') { const a = t.anker && t.anker.find((q) => !q.innen); tueren.push({ id: t.id, x: a ? a.x : t.x, z: a ? a.z : t.z }); }
    tueren.push({ id: 'gasthaus-tuer', x: M.x + gastTuer.x, z: M.z + gastTuer.z });
    const naechster = (x, zz) => { let b = null; for (const pts of abt) for (const p of pts) { const d = Math.hypot(p.x - x, p.z - zz); if (!b || d < b.d) b = { d, p }; } return b; };
    // (Abstand der Tür zum Wegrand; Aufweitung: größte Breite, deren Rand höchstens 2 m vor der Tür liegt)
    const anTuer = tueren.map((t) => { let rand = Infinity, weit = 0; for (const pts of abt) for (const p of pts) { const d = Math.hypot(p.x - t.x, p.z - t.z) - p.hb; rand = Math.min(rand, d); if (d <= 2) weit = Math.max(weit, p.hb * 2); } return { id: t.id, rand, weit }; });
    // (d) kleinster Abstand des Wegrands zu Hindernissen (Gebäude, Zäune, Brunnen …) im Dorf
    let minH = Infinity, wo = '';
    for (const pts of abt) for (const p of pts) {
      if (!imDorf(p.x, p.z)) continue;
      for (const k of P.koerper) {
        if (k.aus || k.decke || Math.hypot(k.x - p.x, k.z - p.z) > 15) continue;
        let d;
        if (k.typ === 'zylinder') d = Math.hypot(k.x - p.x, k.z - p.z) - k.r;
        else { const dx = p.x - k.x, dz = p.z - k.z, lx = dx * k.cos - dz * k.sin, lz = dx * k.sin + dz * k.cos, qx = Math.max(0, Math.abs(lx) - k.hx), qz = Math.max(0, Math.abs(lz) - k.hz); d = Math.hypot(qx, qz); }
        d -= p.hb;
        if (d < minH) { minH = d; wo = `${p.w} bei ${p.x.toFixed(1)}, ${p.z.toFixed(1)}`; }
      }
    }
    // (e) Verbindung: Netz aus den Abtastpunkten, Wege verbunden, wo sie sich berühren; von der Ankunft zu jeder Tür
    const alle = abt.flat(), n = alle.length, nb = alle.map(() => []);
    for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) { const a = alle[i], b = alle[j], d = Math.hypot(a.x - b.x, a.z - b.z); if ((a.w === b.w && d < 1.2) || (a.w !== b.w && d < a.hb + b.hb)) { nb[i].push(j); nb[j].push(i); } }
    const ank = { x: M.x + S.DORF.ankunft.x, z: M.z + S.DORF.ankunft.z };
    let start = 0, sd = Infinity; alle.forEach((p, i) => { const d = Math.hypot(p.x - ank.x, p.z - ank.z); if (d < sd) { sd = d; start = i; } });
    const erreicht = new Uint8Array(n); const q = [start]; erreicht[start] = 1; while (q.length) { const i = q.pop(); for (const j of nb[i]) if (!erreicht[j]) { erreicht[j] = 1; q.push(j); } }
    const verbunden = tueren.map((t) => { let ok = false; alle.forEach((p, i) => { if (erreicht[i] && Math.hypot(p.x - t.x, p.z - t.z) - p.hb < 1.6) ok = true; }); return { id: t.id, ok }; });
    // frei begehbar: keine Mitte eines Wegs in einem Hindernis
    let blockiert = 0; for (const p of alle) if (imDorf(p.x, p.z) && P.blockiert(p.x, p.z, G.hoehe(p.x, p.z), 0.04)) blockiert++;
    return { gerade, muendung, breiten, anTuer, minH, wo, verbunden, blockiert, ankunft: sd };
  }, gastTuer);
  console.log(`    Größter gerader Abschnitt je Weg im Dorf: ${wege.gerade.map((g) => `${g.id} ${g.gerade.toFixed(1)} m`).join(', ')} (vorher Dorfstraße 58 m, Gasse 21 m, Gasthausweg 21 m)`);
  console.log(`    Einmündungen: ${wege.muendung.map((m) => `${m.w}→${m.auf} ${m.winkel.toFixed(0)}°`).join(', ')}`);
  console.log(`    Breiten: ${wege.breiten.map((b) => `${b.id} ${b.min.toFixed(2)} bis ${b.max.toFixed(2)} m`).join(', ')}; vor den Türen (Breite, Wegrand bis zur Tür): ${wege.anTuer.map((t) => `${t.id.replace('-tuer', '')} ${t.weit.toFixed(1)} m, ${t.rand.toFixed(1)} m`).join('; ')}`);
  console.log(`    Kleinster Abstand des Wegrands zu Gebäuden, Zäunen und Hindernissen: ${f2(wege.minH)} m (${wege.wo}); Wegmitte in Hindernissen: ${wege.blockiert}`);
  pruefe('8.3 Kein Abschnitt eines Dorfwegs über 15 m gerade', wege.gerade.every((g) => g.gerade <= 15), wege.gerade.map((g) => g.gerade.toFixed(1)).join(', '));
  pruefe('8.3 Abzweigungen münden schräg ein (nicht 70° bis 110°)', wege.muendung.length >= 8 && wege.muendung.every((m) => m.winkel < 70 || m.winkel > 110), wege.muendung.map((m) => m.winkel.toFixed(0)).join(', '));
  const dw = wege.breiten.find((b) => b.id === 'dorfweg');
  const haupt = wege.breiten.filter((b) => ['dorfweg', 'dorfgasse', 'gasthausweg'].includes(b.id));
  pruefe('8.3 Breite schwankt (Straße, Gasse, Gasthausweg mindestens 15 % unter und über der Grundbreite) und ist vor allen Türen aufgeweitet (mindestens 1,4-fach eines Zuwegs)', haupt.every((b) => b.min <= b.grund * 0.85 && b.max >= b.grund * 1.15) && wege.anTuer.every((t) => t.weit >= 1.3 * 1.4 - 0.01), `Dorfstraße ${dw.min.toFixed(2)} bis ${dw.max.toFixed(2)} m, schmalste Aufweitung ${Math.min(...wege.anTuer.map((t) => t.weit)).toFixed(2)} m`);
  pruefe('8.3 Wege halten Abstand zu Gebäuden, Zäunen und Hindernissen; Mitte überall frei', wege.minH >= 0 && wege.blockiert === 0, `${f2(wege.minH)} m, ${wege.blockiert} blockiert`);
  pruefe('8.3 Von der Ankunft im Dorf führt ein durchgehender Weg zu jeder Tür', wege.verbunden.every((v) => v.ok) && wege.ankunft < 2.5, wege.verbunden.filter((v) => !v.ok).map((v) => v.id).join(', ') || `alle ${wege.verbunden.length} Türen`);
  // Draufsicht
  bilder7.dorf = await z(s7, ({ k }) => {
    const S = window.__spiel, M = S.DORF.mitte;
    S.setzeFigur(M.x + 60, M.z + 60, 0);
    const c = eval(k)(S, M.x, 300, M.z + 0.001, M.x, 0, M.z, 20); c.aspect = 1.5; c.up.set(0, 0, -1); c.lookAt(M.x, 0, M.z); c.updateProjectionMatrix(); c.updateMatrixWorld(true);
    S.himmel.aktualisiere(c, S.f.pos); const nebel = S.szene.fog; S.szene.fog = null; S.renderer.render(S.szene, c); S.szene.fog = nebel;
    return S.renderer.domElement.toDataURL('image/jpeg', 0.9);
  }, { k: kamera7 });
  pruefe('Keine Konsolenfehler (R7)', r7.fehler.length === 0, r7.fehler.slice(0, 3).join(' | '));
  await r7.browser.close();
  // Kontaktbögen (PIL im Aufrufer: hier nur die Rohbilder in den Notizordner)
  // (Rohbilder außerhalb des Repositorys; die Kontaktbögen in experiment/notizen/mega-bilder/ entstehen daraus)
  const ordner = `${process.env.BILDER_ROH || (await import('node:os')).tmpdir() + '/mega-r7'}/`;
  fs7.mkdirSync(ordner, { recursive: true });
  const schreib = (n, url) => fs7.writeFileSync(ordner + n + '.jpg', Buffer.from(url.split(',')[1], 'base64'));
  bilder7.linie.forEach(([n, b], i) => { schreib(`linie-${i}`, b.url); fs7.writeFileSync(ordner + `linie-${i}.json`, JSON.stringify({ name: n, pkt: b.pkt })); });
  bilder7.gewaesser.forEach(([n, u], i) => schreib(`gewaesser-${i}`, u));
  bilder7.gehen.forEach(([n, b], i) => schreib(`gehen-${i}`, b.url));
  bilder7.galopp.forEach(([n, b], i) => schreib(`galopp-${i}`, b.url));
  schreib('dorf', bilder7.dorf);
  }
  if (teil('R8')) {
  console.log('\n— R8 Bewohner aus dem Figurbau —');
  const fs8 = await import('node:fs');
  const r8 = await oeffne({ breite: 900, hoehe: 600, umwelt: false, ausstattung: 'standard' });
  const s8 = r8.seite;
  await s8.click('#s-neu'); await s8.click('#b-start');
  await s8.waitForFunction(() => window.__spiel.spiel.laeuft, null, { timeout: 60000 });
  await z(s8, () => { const s = window.__spiel; s.einstellungen.hinweise = false; s.ui.verbergeHinweis(); s.wetter.halteFest('sonne'); s.qualitaet.setzeModus('mittel'); s.tageslauf.setzeStunden(11); });
  await s8.waitForTimeout(1500);
  // Hilfen im Browser: Bilder der Erweiterung von Hand weiterschalten (Kamera an einer festen Stelle), Bild aufnehmen
  const hilfe8 = `({
    fb: () => window.__spiel.erweiterungen.figurbau,
    rig: (id) => { const S = window.__spiel, b = S.bewohner.liste.find((x) => x.id === id); return b ? b.modell : S.bewohner.alle.find((m) => (m.daten.id || m.daten.rolle) === id); },
    zu: (m) => window.__spiel.erweiterungen.figurbau.personen.find((q) => q.m === m),
    // Kamera d Meter vor der Person (in ihrer Blickrichtung, Höhe h), n Bilder zu dt Sekunden; sim: Spiel mitlaufen lassen
    // (die Spielfigur steht unter der Kamera: Die Bewohner richten ihre Sichtbarkeit nach ihr)
    vor: (m, d, h = 1.6) => { const S = window.__spiel, w = m.wurzel.position, g = m.wurzel.rotation.y, x = w.x + Math.sin(g) * (d + 0.4), zz = w.z + Math.cos(g) * (d + 0.4); S.setzeFigur(x, zz, g + Math.PI); S.kam.kamera.position.set(w.x + Math.sin(g) * d, w.y + h, w.z + Math.cos(g) * d); S.kam.kamera.lookAt(w.x, w.y + 1, w.z); S.kam.kamera.updateMatrixWorld(true); },
    bilder: (n, dt = 0.05, sim = true, jeBild = null) => { const S = window.__spiel, fb = S.erweiterungen.figurbau; const k = S.kam.kamera.position.clone(); for (let i = 0; i < n; i++) { if (sim) S.simuliere(dt, {}, null, dt); S.kam.kamera.position.copy(k); fb.bild(dt, { aktiv: true }); if (jeBild) jeBild(i); } },
    dreiecke: (g) => (g.index ? g.index.count : g.attributes.position.count) / 3,
  })`;

  // ---------------------------------------------------------------- 9.2 Jede Person aus Daten, Finger, Haar
  const bau8 = await z(s8, ({ h }) => {
    const S = window.__spiel, H8 = eval(h), fb = H8.fb(), aus = [];
    for (const m of S.bewohner.alle) {
      const d = m.daten, p = m.person;
      const P = fb.baueTest(m, 'nah', 'mittel'), Q = fb.baueTest(m, 'mittel');
      const F = P.F, H = F.masse.groesse, pos = F.rock.geometry.attributes.position;
      let minY = 0; for (let i = 0; i < F.rock.userData.rock.anzahl; i++) minY = Math.min(minY, pos.getY(i));
      aus.push({
        id: d.id || d.rolle || 'person', frau: !!d.frau, kind: !!d.kind, person: !!F.person, kopf: p.person.kopf, gewand: p.person.gewand, H: +H.toFixed(3), rock: +(-minY / H).toFixed(3),
        kopfMass: +F.kopf.scale.x.toFixed(2), huefteGeruest: +(m.wurzel.scale.x * 0.92).toFixed(4), huefteFigur: +F.masse.huefte.toFixed(4),
        finger: F.arme.map((a) => a.hand.glieder), bueschel: F.details.bueschel, bueschelMittel: Q.F.details.bueschel, nah: P.netze.length, mittel: Q.netze.length,
      });
      P.entsorge(); Q.entsorge();
    }
    return aus;
  }, { h: hilfe8 });
  // (Mega-Auftrag N3.3: Der Pfarrer trägt nach Recherche die lange Kotte des Klerikers; er zählt hier nicht zu den
  // Männern in knielanger Kotte, sein Gewand muss bis zum Knöchel reichen)
  const geistlich = bau8.filter((b) => b.gewand === 'lang'), frauen = bau8.filter((b) => b.frau && !b.kind), maenner = bau8.filter((b) => !b.frau && !b.kind && b.gewand !== 'lang'), kinder = bau8.filter((b) => b.kind);
  pruefe(`9.2 Jede Person aus Daten gebaut (${bau8.length}: ${frauen.length} Frauen, ${maenner.length} Männer, ${kinder.length} Kinder)`, bau8.length >= 17 && bau8.every((b) => b.person) && frauen.length >= 4 && kinder.length >= 3, bau8.map((b) => b.id).join(', '));
  pruefe('9.2 Frauen im Kleid bis zum Knöchel, Männer in knielanger Kotte (der Pfarrer nach N3.3 in langer Kotte bis zum Knöchel)', frauen.every((b) => b.gewand === 'kleid' && b.rock >= 0.4) && maenner.every((b) => b.gewand === 'kotte' && b.rock <= 0.3) && geistlich.length === 1 && geistlich.every((b) => !b.frau && b.rock >= 0.4), `Rocklänge/H Frauen ${frauen.map((b) => b.rock).join(' ')}, Männer ${[...new Set(maenner.map((b) => b.rock))].join(' ')}, Pfarrer ${geistlich.map((b) => b.rock).join(' ')}`);
  pruefe('9.2 Frauen mit bedecktem Haar (Kopftuch, Rise), Mädchen mit Zöpfen, Kinder mit Kinderkopf', frauen.every((b) => ['kopftuch', 'rise', 'schleier', 'gebende', 'haube'].includes(b.kopf) && b.bueschel === 0) && kinder.every((b) => b.kopfMass >= 1.1 && b.H <= 1.3), `${frauen.map((b) => `${b.id}:${b.kopf}`).join(' ')}; Kinder ${kinder.map((b) => `${b.H} m, Kopf ×${b.kopfMass}`).join(' | ')}`);
  pruefe('9.2 Gerüst mit den Maßen der Figur (Hüfthöhe gleich, ±1 mm)', bau8.every((b) => Math.abs(b.huefteGeruest - b.huefteFigur) <= 0.001), bau8.map((b) => `${b.id} ${b.huefteFigur}`).slice(0, 6).join(', '));
  pruefe('9.5 Finger: je Hand vier Finger mit drei Gliedern und Daumen mit zwei', bau8.every((b) => b.finger.every((g) => g.finger === 12 && g.daumen === 2)), JSON.stringify(bau8[0].finger));
  const haar8 = await z(s8, ({ h }) => {
    const S = window.__spiel, H8 = eval(h), fb = H8.fb(), m = H8.rig('schmied'), aus = {};
    for (const st of ['hoch', 'mittel', 'niedrig', 'einfach']) { const P = fb.baueTest(m, 'nah', st); aus[st] = P.F.details.bueschel; P.entsorge(); }
    const Q = fb.baueTest(m, 'mittel'); aus.mittelStufe = Q.F.details.bueschel; Q.entsorge();
    aus.soll = S.CONFIG.figurdetail.bueschel;
    return aus;
  }, { h: hilfe8 });
  pruefe('9.5 Haarbüschel je Stufe wie bei der Spielfigur, mittlere Entfernung nur Kappe', ['hoch', 'mittel', 'niedrig', 'einfach'].every((st) => haar8[st] === haar8.soll[st]) && haar8.mittelStufe === 0, `hoch ${haar8.hoch}, mittel ${haar8.mittel}, niedrig ${haar8.niedrig}, einfach ${haar8.einfach}; 12–40 m: ${haar8.mittelStufe}`);

  // ---------------------------------------------------------------- 9.4 Stufen nach Entfernung, Überblendung, Grenzen
  const stufen8 = await z(s8, ({ h }) => {
    const S = window.__spiel, H8 = eval(h), m = H8.rig('alte'), aus = { folge: [], luecken: 0, uebergaenge: [] };
    let neuSeit = null, t = 0;
    const beobachte = () => {
      const zz = H8.zu(m), rigSichtbar = zz.koerper && zz.koerper.some((o) => o.visible), nah = zz.nah && zz.nah.gruppe.visible, mit = zz.mittel && zz.mittel.gruppe.visible;
      if (!rigSichtbar && !nah && !mit) aus.luecken++;
      if (zz.neu && neuSeit === null) neuSeit = t;
      if (!zz.neu && neuSeit !== null) { aus.uebergaenge.push(+(t - neuSeit).toFixed(2)); neuSeit = null; }
      t += 0.05;
      return zz;
    };
    for (const d of [70, 30, 6, 30, 70]) {
      H8.vor(m, d);
      H8.bilder(40, 0.05, true, () => beobachte());
      const zz = H8.zu(m);
      aus.folge.push(`${d} m: ${zz.zeigt}`);
    }
    return aus;
  }, { h: hilfe8 });
  pruefe('9.4 Stufen nach Entfernung (70 m einfach, 30 m mittel, 6 m voll und zurück)', stufen8.folge.join('|') === '70 m: fern|30 m: mittel|6 m: nah|30 m: mittel|70 m: fern', stufen8.folge.join(', '));
  pruefe('9.4 Überblendung ohne Sprung: in keinem Bild fehlt die Person, jeder Wechsel dauert ≥ 0,3 s', stufen8.luecken === 0 && stufen8.uebergaenge.length >= 4 && stufen8.uebergaenge.every((d) => d >= 0.3), `Lücken ${stufen8.luecken}, Übergänge ${stufen8.uebergaenge.join(' ')} s`);

  // Grenzen je Person (Zeichenaufrufe ohne Schatten = Netze; Dreiecke) und höchstens vier Stoffsimulationen
  const budget8 = await z(s8, ({ h }) => {
    const S = window.__spiel, H8 = eval(h), fb = H8.fb(), aus = { nah: {}, mittel: { netze: 0, dreiecke: 0 }, fern: { netze: 0, dreiecke: 0 } };
    for (const st of ['hoch', 'mittel', 'niedrig', 'einfach']) {
      let netze = 0, dreiecke = 0;
      // (Mega-Auftrag N3.3: Mantel bzw. Kasel des Pfarrers sind Stoffsimulationen mit eigenem Netz (gezählt unter
      // „höchstens vier Stoffsimulationen“), das Manipel hängt frei am Arm; diese Teile zählen gesondert, höchstens zwei)
      for (const m of S.bewohner.alle) { const P = fb.baueTest(m, 'nah', st); let n = 0, d = 0, g = 0; P.gruppe.traverse((o) => { if (o.isMesh) { if (P.F.person && P.F.person.gewand === 'lang' && (o.userData.tuch || o.name === 'manipel')) g++; else n++; d += H8.dreiecke(o.geometry); } }); netze = Math.max(netze, n); dreiecke = Math.max(dreiecke, d); aus.geistlich = Math.max(aus.geistlich || 0, g); P.entsorge(); }
      aus.nah[st] = { netze, dreiecke };
    }
    for (const m of S.bewohner.alle) {
      const Q = fb.baueTest(m, 'mittel'); let n = 0, d = 0; Q.gruppe.traverse((o) => { if (o.isMesh) { n++; d += H8.dreiecke(o.geometry); } }); aus.mittel.netze = Math.max(aus.mittel.netze, n); aus.mittel.dreiecke = Math.max(aus.mittel.dreiecke, d); Q.entsorge();
      let n2 = 0, d2 = 0; m.wurzel.traverse((o) => { if (o.isMesh && o.userData.koerper) { n2++; d2 += H8.dreiecke(o.geometry); } }); aus.fern.netze = Math.max(aus.fern.netze, n2); aus.fern.dreiecke = Math.max(aus.fern.dreiecke, d2);
    }
    return aus;
  }, { h: hilfe8 });
  const GRENZE8 = { hoch: 14000, mittel: 12000, niedrig: 9000, einfach: 7000 };
  pruefe('9.4 Grenzen je Person nah: höchstens 6 Netze (mit Schatten 12 Aufrufe) und die Dreiecke der Spielfigur je Stufe (Stoffteile des Pfarrers nach N3.3 gesondert, höchstens 2)', ['hoch', 'mittel', 'niedrig', 'einfach'].every((st) => budget8.nah[st].netze <= 6 && budget8.nah[st].dreiecke <= GRENZE8[st]) && (budget8.geistlich || 0) <= 2, ['hoch', 'mittel', 'niedrig', 'einfach'].map((st) => `${st} ${budget8.nah[st].netze}/${budget8.nah[st].dreiecke}`).join(', '));
  pruefe('9.4 Grenzen je Person mittel (1 Netz, ≤ 7000 Dreiecke) und fern (≤ 2 Netze, ≤ 3000 Dreiecke)', budget8.mittel.netze === 1 && budget8.mittel.dreiecke <= 7000 && budget8.fern.netze <= 2 && budget8.fern.dreiecke <= 3000, `mittel ${budget8.mittel.netze}/${budget8.mittel.dreiecke}, fern ${budget8.fern.netze}/${budget8.fern.dreiecke}`);

  // Gesamtsicht im Dorf (zwischen Kindern, Alter und Bäuerin): Zeichenaufrufe mit und ohne die neuen Figuren
  const sicht8 = await z(s8, ({ h }) => {
    const S = window.__spiel, H8 = eval(h), fb = H8.fb(), aus = {};
    for (const st of ['mittel', 'hoch']) {
      S.qualitaet.setzeModus(st);
      for (const an of [false, true]) {
        fb.setzeAn(an);
        S.setzeFigur(-26, 105, 0); S.kam.zustand.gier = 0; S.kam.zustand.neigung = -0.08;
        S.simuliere(0.5, {}, null, 1 / 30);
        S.kam.aktualisiere(0.5, S.f, S.figur.masse.groesse, S.figur.masse.augen, null);
        const k = S.kam.kamera.position.clone();
        H8.bilder(60, 0.05, true);
        S.kam.kamera.position.copy(k);
        S.renderer.render(S.szene, S.kam.kamera);
        const r = S.renderer.info.render;
        aus[`${st}/${an ? 'an' : 'aus'}`] = { aufrufe: r.calls, dreiecke: r.triangles, nah: fb.zustand.personen.filter((p) => p.zeigt === 'nah').length, mittel: fb.zustand.personen.filter((p) => p.zeigt === 'mittel').length, tuch: fb.zustand.mess.tuchJetzt };
      }
    }
    S.qualitaet.setzeModus('mittel');
    return aus;
  }, { h: hilfe8 });
  const mehr8 = (st) => sicht8[`${st}/an`].aufrufe - sicht8[`${st}/aus`].aufrufe;
  pruefe('9.4 Gesamtsicht Dorf: höchstens 70 Zeichenaufrufe mehr als mit den alten Gestalten (Schatten eingerechnet)', mehr8('mittel') <= 70 && mehr8('hoch') <= 70, ['mittel', 'hoch'].map((st) => `${st}: ${sicht8[`${st}/aus`].aufrufe} → ${sicht8[`${st}/an`].aufrufe} Aufrufe, ${sicht8[`${st}/aus`].dreiecke} → ${sicht8[`${st}/an`].dreiecke} Dreiecke, ${sicht8[`${st}/an`].nah} voll, ${sicht8[`${st}/an`].mittel} mittel`).join('; '));
  const tuch8 = await z(s8, () => window.__spiel.erweiterungen.figurbau.zustand.mess);
  pruefe('9.4 Höchstens vier Stoffsimulationen der Bewohner zugleich', tuch8.tuchHoechst <= 4 && tuch8.tuchHoechst >= 1, `höchstens ${tuch8.tuchHoechst} je Bild`);

  // ---------------------------------------------------------------- 9.5 Durchdringung je Haltung (Gehen, Arbeiten, Sitzen)
  // Ecken des Gewands (mit der Verformung des Shaders, wie tests/schichten.mjs) in Ober- und Unterschenkeln oder Armen
  const durch8 = await z(s8, ({ h }) => {
    const S = window.__spiel, H8 = eval(h), V = S.f.pos.constructor;
    const sst = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
    const mix = (a, b, t) => a + (b - a) * t;
    function shader(u, x, y, z) {
      const R = u.uStoffR.value, P = u.uStoffP.value, Q = u.uStoffQ.value, Hh = u.uStoffH.value, K = u.uStoffK.value, A = u.uStoffA.value;
      let k = sst(R.y, R.z, y);
      if (k > 0) { const a = R.x * k, c = Math.cos(a), sn = Math.sin(a); const qx = c * x + sn * z, qy = y + R.w * k; let qz = -sn * x + c * z; qz += R.w * 0.5 * k * sst(0, 0.08, qz); x = qx; y = qy; z = qz; }
      const tief = 1 - sst(P.z, P.y, y), links = sst(-Q.x, Q.x, x / Math.max(Math.sqrt(x * x + z * z), 1e-3));
      const bein = (i) => { const hh = Hh[i], kk = K[i], an = A[i]; if (y >= kk.y) { const t = Math.max(0, Math.min(1, (hh.y - y) / Math.max(hh.y - kk.y, 1e-3))); return [mix(hh.x, kk.x, t), mix(hh.z, kk.z, t)]; } const t = Math.max(0, Math.min(1, (kk.y - y) / Math.max(kk.y - an.y, 1e-3))); return [mix(kk.x, an.x, t), mix(kk.z, an.z, t)]; };
      const B = u.uStoffB ? u.uStoffB.value : 0;
      if (B > 0) {
        // (Sitzen, stoff.js stoffSitzen: Verschiebung, Biegung um Hüfte und Knie, aus den Oberschenkeln gedrückt)
        const p0 = new V(x, y, z), d = new V();
        if (tief > 0) {
          for (let i = 0; i < 2; i++) { const [bx, bz] = bein(i), g = i === 0 ? links : 1 - links; d.x += (bx - Hh[i].x) * g; d.z += (bz - Hh[i].z) * g; }
          d.multiplyScalar(tief * P.x);
          const q = new V();
          for (let i = 0; i < 2; i++) {
            const hh = Hh[i], kk = K[i], lo = hh.distanceTo(kk), s = hh.y - y, wk = sst(lo - 0.04, lo + 0.04, s);
            const k0 = hh.clone(); k0.y -= lo;
            const vo = p0.clone().sub(hh), vu = p0.clone().sub(k0); vo.z *= 0.45; vu.z *= 0.45;
            const qo = vo.applyMatrix3(u.uStoffM.value[i]).add(hh), qu = vu.applyMatrix3(u.uStoffN.value[i]).add(kk);
            q.addScaledVector(qo.lerp(qu, wk), i === 0 ? links : 1 - links);
          }
          d.lerp(q.sub(p0).multiplyScalar(tief), B * sst(-0.3, 0.45, z / Math.max(Math.sqrt(x * x + z * z), 1e-3)));
        }
        const aussen = (p, i) => { const hh = Hh[i], ab = K[i].clone().sub(hh), t = Math.max(0, Math.min(1, p.clone().sub(hh).dot(ab) / Math.max(ab.lengthSq(), 1e-6))), c = hh.clone().addScaledVector(ab, t), dd = p.clone().sub(c), l = dd.length(), r = u.uStoffT.value; return l >= r || l < 1e-5 ? p : c.add(dd.multiplyScalar(r / l)); };
        const a = aussen(aussen(p0.clone().add(d), 0), 1);
        const e = d.clone().lerp(a.sub(p0), B);
        return [x + e.x, y + e.y, z + e.z];
      }
      if (tief > 0) {
        let dx = 0, dz = 0;
        for (let i = 0; i < 2; i++) { const [bx, bz] = bein(i), g = i === 0 ? links : 1 - links; dx += (bx - Hh[i].x) * g; dz += (bz - Hh[i].z) * g; }
        if (P.w > 0.5) dz = Math.min(dz, 0);
        dx += Q.y * tief * tief;
        x += dx * tief * P.x; z += dz * tief * P.x;
      }
      return [x, y, z];
    }
    const strecke = (p, a, b) => { const ab = b.clone().sub(a), t = Math.max(0, Math.min(1, p.clone().sub(a).dot(ab) / Math.max(ab.lengthSq(), 1e-9))); return p.distanceTo(a.clone().addScaledVector(ab, t)); };
    function miss(P) {
      const F = P.F, Hg = F.masse.groesse, R = F.masse.radien;
      P.gruppe.updateMatrixWorld(true); F.stoff.aktualisiere(0);
      const u = F.stoff.eintraege.find((e) => e.netz === F.rock).u, pos = F.rock.geometry.attributes.position, n = F.rock.userData.rock.anzahl;
      const kaps = [];
      // (Glieder als Kapseln mit 85 % ihres größten Halbmessers; ohne die Gelenkkugeln an Hüfte und Schulter, wo Bein und Arm im
      // Rumpf bzw. in der Schulternaht des Gewands beginnen)
      for (const b of F.beine) { const hp = b.ober.getWorldPosition(new V()), kp = b.unter.getWorldPosition(new V()), ap = b.fuss.getWorldPosition(new V()); kaps.push([hp.clone().lerp(kp, 0.15), kp, R.oberschenkel * 0.85], [kp, ap, R.unterschenkel * 0.85]); }
      for (const a of F.arme) { const sp = a.schulter.getWorldPosition(new V()), ep = a.ellbogen.getWorldPosition(new V()), hp = a.ellbogen.localToWorld(new V(0, -0.142 * Hg, 0)); kaps.push([sp.clone().lerp(ep, 0.4), ep, R.oberarm * 0.85], [ep, hp, R.unterarm * 0.85]); }
      let zahl = 0, tief = 0;
      for (let i = 0; i < n; i++) {
        const [x, y, zz] = shader(u, pos.getX(i), pos.getY(i), pos.getZ(i));
        const w = F.rock.localToWorld(new V(x, y, zz));
        for (const [A, B, r] of kaps) { const d = strecke(w, A, B); if (d < r - 0.005) { zahl++; tief = Math.max(tief, r - d); break; } }
      }
      return { zahl, tief };
    }
    const aus = {};
    for (const [name, id, bed] of [['Gehen (Kotte)', 'knecht', (b) => b.tempo > 0.1], ['Gehen (Kleid)', 'magd', (b) => b.tempo > 0.1], ['Arbeiten', 'schmied', () => true], ['Sitzen', 'bauer1', () => true], ['Stehen (Kleid)', 'baeuerin2', () => true]]) {
      const m = H8.rig(id), b = S.bewohner.liste.find((x) => x.id === id);
      let schlimm = { zahl: 0, tief: 0 }, gemessen = 0;
      for (let k = 0; k < 40 && gemessen < 14; k++) {
        H8.vor(m, 5);
        H8.bilder(2, 0.05, true);
        const zz = H8.zu(m);
        if (zz.zeigt !== 'nah' || !zz.nah || !bed(b)) continue;
        const r = miss(zz.nah); gemessen++;
        if (r.zahl > schlimm.zahl || (r.zahl === schlimm.zahl && r.tief > schlimm.tief)) schlimm = r;
      }
      aus[name] = { ...schlimm, gemessen };
    }
    return aus;
  }, { h: hilfe8 });
  pruefe('9.5 Durchdringung je Haltung: keine Ecke des Gewands steckt mehr als 5 mm in Bein oder Arm', Object.values(durch8).every((r) => r.gemessen >= 5 && r.zahl === 0), Object.entries(durch8).map(([n, r]) => `${n}: ${r.zahl} Ecken, ${(r.tief * 1000).toFixed(1)} mm (${r.gemessen} Bilder)`).join('; '));

  // ---------------------------------------------------------------- 9.3 Mimik und Gesten
  const mimik8 = await z(s8, ({ h }) => {
    const S = window.__spiel, H8 = eval(h), fb = H8.fb(), m = H8.rig('alte'), b = S.bewohner.liste.find((x) => x.id === 'alte');
    H8.vor(m, 3, 1.5); H8.bilder(40, 0.05, false);
    const aus = { zeigt: H8.zu(m).zeigt };
    const satz = (text, n = 70) => {
      S.bewohner.sage(b, text);
      const reihe = [];
      H8.vor(m, 3, 1.5);
      H8.bilder(n, 0.04, true, () => { const zz = H8.zu(m), mi = zz.mimik, F = zz.nah && zz.nah.F; reihe.push({ mund: mi.mund, brauen: mi.brauen, freude: mi.freude, gesteW: mi.gesteW, neigen: mi.neigen, uni: zz.nah ? zz.nah.mimik.value.toArray() : null, rechts: F ? F.arme.find((a) => a.seite === -1).schulter.rotation.x : 0 }); });
      return reihe;
    };
    const zaehle = (r) => { let n = 0, auf = false; for (const q of r) { if (!auf && q.mund > 0.25) { n++; auf = true; } else if (auf && q.mund < 0.1) auf = false; } return n; };
    const t1 = 'Die Kirche steht länger, als ich lebe.';
    const r1 = satz(t1, 120);
    aus.silben = fb.silben(t1); aus.oeffnungen = zaehle(r1); aus.mundMax = Math.max(...r1.map((q) => q.mund)); aus.mundEnde = r1[r1.length - 1].mund;
    aus.uniGleich = r1.every((q) => !q.uni || Math.abs(q.uni[0] - q.mund) < 1e-9);
    aus.neigen = Math.max(...r1.map((q) => Math.abs(q.neigen)));
    const r2 = satz('Wohin führt Euch der Weg?');
    aus.brauen = Math.max(...r2.map((q) => q.brauen));
    const r3 = satz('Danke. Das kann ich gut brauchen.');
    aus.freude = Math.max(...r3.map((q) => q.freude)); aus.brauenOhneFrage = Math.max(...r3.slice(30).map((q) => q.brauen));
    const r4 = satz('Das Holz dort ist für den Herd gedacht.');
    aus.geste = fb.deute('Das Holz dort ist für den Herd gedacht.', 'bauer').geste; aus.gesteW = Math.max(...r4.map((q) => q.gesteW)); aus.armVor = Math.min(...r4.map((q) => q.rechts));
    aus.gesten = ['Vorsicht an der Esse, die Glut ist heiß.', 'Am Feuer ist noch Platz.', 'Viel los ist hier nie.'].map((t) => fb.deute(t, null).geste);
    // Zuhören: hält an, ohne zu sprechen; nickt gelegentlich
    H8.bilder(80, 0.05, true);
    b.haelt = 8;
    let nick = 0;
    H8.bilder(120, 0.05, true, () => { b.haelt = Math.max(b.haelt, 2); nick = Math.max(nick, H8.zu(m).mimik.nick); });
    aus.nick = nick;
    return aus;
  }, { h: hilfe8 });
  pruefe('9.3 Mund bewegt sich mit den Silben der Sprechblase und schließt danach', mimik8.zeigt === 'nah' && Math.abs(mimik8.oeffnungen - mimik8.silben) <= 2 && mimik8.mundMax > 0.6 && mimik8.mundEnde < 0.02 && mimik8.uniGleich, `${mimik8.silben} Silben, ${mimik8.oeffnungen} Öffnungen, größte ${mimik8.mundMax.toFixed(2)}, am Ende ${mimik8.mundEnde.toFixed(3)}`);
  pruefe('9.3 Brauen heben sich bei Fragen, Lächeln bei Dank', mimik8.brauen > 0.6 && mimik8.freude > 0.6 && mimik8.brauenOhneFrage < 0.1, `Brauen ${mimik8.brauen.toFixed(2)} (ohne Frage ${mimik8.brauenOhneFrage.toFixed(2)}), Lächeln ${mimik8.freude.toFixed(2)}`);
  pruefe('9.3 Gesten nach Satz (zeigen, abwehren, einladen, Achselzucken), Kopf zum Zuhörer geneigt, Nicken beim Zuhören', mimik8.geste === 'zeigen' && mimik8.gesteW > 0.6 && mimik8.armVor < -0.8 && mimik8.gesten.join(',') === 'abwehren,einladen,achselzucken' && mimik8.neigen > 0.05 && mimik8.nick > 0.05, `Zeigen ${mimik8.gesteW.toFixed(2)} (Schulter ${grad(mimik8.armVor)}°), ${mimik8.gesten.join(', ')}, Neigung ${grad(mimik8.neigen)}°, Nicken ${grad(mimik8.nick)}°`);

  // ---------------------------------------------------------------- 9.5 Entsorgen ohne Wachstum, Konsole auf allen Stufen
  const speicher8 = await z(s8, ({ h }) => {
    const S = window.__spiel, H8 = eval(h), fb = H8.fb(), m = H8.rig('baeuerin2'), werte = [];
    for (let i = 0; i < 6; i++) {
      H8.vor(m, 5); H8.bilder(20, 0.05, false); S.renderer.render(S.szene, S.kam.kamera);
      H8.vor(m, 90); H8.bilder(30, 0.05, false); S.renderer.render(S.szene, S.kam.kamera);
      const mem = S.renderer.info.memory; werte.push({ geo: mem.geometries, tex: mem.textures, gebaut: fb.zustand.mess.gebaut.nah, entsorgt: fb.zustand.mess.entsorgt.nah });
    }
    return werte;
  }, { h: hilfe8 });
  const s0 = speicher8[1], s1 = speicher8[speicher8.length - 1];
  pruefe('9.5 entsorge(): nach wiederholtem Neubau kein Wachstum (Geometrien, Texturen)', s1.geo - s0.geo <= 2 && s1.tex - s0.tex <= 0 && s1.gebaut - s0.gebaut >= 4 && s1.entsorgt - s0.entsorgt >= 4, `Geometrien ${speicher8.map((q) => q.geo).join(' ')}, Texturen ${s0.tex} → ${s1.tex}, gebaut/entsorgt ${s1.gebaut}/${s1.entsorgt}`);
  for (const st of ['einfach', 'niedrig', 'hoch', 'mittel']) {
    await z(s8, ({ h, st }) => { const S = window.__spiel, H8 = eval(h); S.qualitaet.setzeModus(st); for (const id of ['schmied', 'alte', 'kind2']) { H8.vor(H8.rig(id), 4); H8.bilder(25, 0.05, true); S.renderer.render(S.szene, S.kam.kamera); } }, { h: hilfe8, st });
  }
  pruefe('9.5 Keine Konsolenfehler auf allen Grafikstufen (R8)', r8.fehler.length === 0, r8.fehler.slice(0, 3).join(' | '));

  // ---------------------------------------------------------------- Bildserien (Rohbilder; Kontaktbögen im Aufrufer)
  const bild8 = `(S, m, d, h, w, fov, zh) => { const p = m.wurzel.position, g = m.wurzel.rotation.y + w; const c = S.kam.kamera.clone(); c.near = 0.05; c.fov = fov; c.aspect = 1.5; c.updateProjectionMatrix(); c.position.set(p.x + Math.sin(g) * d, p.y + h, p.z + Math.cos(g) * d); c.lookAt(p.x, p.y + zh, p.z); c.updateMatrixWorld(true); S.himmel.aktualisiere(c, S.f.pos); S.renderer.render(S.szene, c); return S.renderer.domElement.toDataURL('image/jpeg', 0.88); }`;
  const roh8 = await z(s8, ({ h, k }) => {
    const S = window.__spiel, H8 = eval(h), aufn = eval(k), aus = [];
    S.qualitaet.setzeModus('hoch');
    for (const [id, d, hh, w, zh] of [['schmied', 2.2, 1.5, 0.3, 1.0], ['alte', 1.8, 1.45, 0.2, 1.05], ['baeuerin2', 2.0, 1.4, 0.5, 0.95], ['bauer1', 2.4, 1.2, 0.3, 0.75], ['bauer2', 2.0, 1.55, 0.4, 1.05], ['knecht', 2.4, 1.5, 0.5, 1.0], ['kind2', 1.8, 1.0, 2.8, 0.7], ['kind1', 1.8, 1.0, 0.2, 0.7], ['magd', 2.0, 1.45, 0.4, 0.95]]) {
      const m = H8.rig(id);
      H8.vor(m, 4); H8.bilder(40, 0.05, false);
      aus.push([`nah-${id}`, aufn(S, m, d, hh, w, 40, zh)]);
    }
    // dieselbe Person in vier Entfernungen (volle, mittlere, einfache Gestalt), schmaler Bildwinkel
    const m = H8.rig('baeuerin2');
    for (const d of [6, 20, 32, 60]) { H8.vor(m, d); H8.bilder(40, 0.05, false); aus.push([`stufe-${d}`, aufn(S, m, d, 1.6, 0, Math.max(1.5, 2 * Math.atan(1.25 / d) * 180 / Math.PI), 0.9)]); }
    // Mimik: neutral, Mund offen, Brauen, Lächeln (Werte von Hand gesetzt, Bild der vollen Figur)
    const a = H8.rig('alte'); H8.vor(a, 3); H8.bilder(40, 0.05, false);
    const P = H8.zu(a).nah;
    for (const [n, v] of [['neutral', [0, 0, 0]], ['mund', [0.9, 0, 0]], ['brauen', [0, 1, 0]], ['laecheln', [0, 0, 1]]]) { P.mimik.value.set(...v); aus.push([`mimik-${n}`, aufn(S, a, 0.75, 1.5, 0, 30, 1.45)]); }
    S.qualitaet.setzeModus('mittel');
    return aus;
  }, { h: hilfe8, k: bild8 });
  await r8.browser.close();
  const ordner8 = `${process.env.BILDER_ROH || (await import('node:os')).tmpdir() + '/mega-r8'}/`;
  fs8.mkdirSync(ordner8, { recursive: true });
  for (const [n, url] of roh8) fs8.writeFileSync(ordner8 + n + '.jpg', Buffer.from(url.split(',')[1], 'base64'));
  }
} catch (f) {
  abbruch = f;
} finally {
  server.kill();
}
if (abbruch) { console.error('ABBRUCH:', abbruch); process.exitCode = 1; }
const n = ergebnisse.filter((e) => e.ok).length;
console.log(`\n${n} von ${ergebnisse.length} Prüfungen bestanden.`);
if (n !== ergebnisse.length) { console.log('Nicht bestanden:'); for (const e of ergebnisse) if (!e.ok) console.log(' - ' + e.name); process.exitCode = 1; }
