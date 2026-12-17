// Browsertest der Stufe 2 (Umwelt): Jahreszeiten, Wetter, Himmel, Rückwirkung auf die Bewegung,
// Fußspuren und Hufabdrücke, synthetische Geräusche, Spielstand im Format 3.
// Aufruf: npm run build && npm test
import { starteServer, oeffne, warte, AUFNAHMEN } from './hilfe.mjs';
import fs from 'node:fs';

fs.mkdirSync(AUFNAHMEN, { recursive: true });
const ergebnisse = [];
function pruefe(name, ok, info = '') {
  ergebnisse.push({ name, ok: !!ok });
  console.log(`${ok ? '  ok   ' : 'FEHLER '} ${name}${info ? `  (${info})` : ''}`);
}
const z = (seite, fn, arg) => seite.evaluate(fn, arg);
const f2 = (v) => Number(v).toFixed(2);
// Fortsetzungscode aus der Vorversion 0.2.1 (Format 2): Figur bei (−33, 44), Ausdauer 61, Fackel an,
// Pferd (Rappe mit weißer Mähne) bei (70, 40) mit Ausdauer 37, Spielzeit Tag 2, 6:30 Uhr
const VORVERSION = 'MAS2.eyJ2IjoyLCJzcGllbCI6IjAuMi4xIiwiemVpdHB1bmt0IjoxNzk3MzYwNDUyODYzLCJ3ZWx0IjoidWVidW5nc2dlbGFlbmRlIiwic3BpZWxlciI6eyJ4IjotMzMsInoiOjQ0LCJnaWVyIjowLjUsImF1c2RhdWVyIjo2MSwiYXVzZGF1ZXJNYXgiOjEwMCwiZmFja2VsIjp0cnVlfSwicGZlcmQiOnsidm9yaGFuZGVuIjp0cnVlLCJ4Ijo3MCwieiI6NDAsImdpZXIiOjAuNywiYXVmZ2VzZXNzZW4iOmZhbHNlLCJhdXNkYXVlciI6MzcsImF1c2RhdWVyTWF4IjoxMDAsImZlbGwiOiJyYXBwZSIsIm1hZWhuZSI6IndlaXNzIn0sImthbWVyYSI6eyJtb2R1cyI6InNjaHVsdGVyIiwiZ2llciI6MS45LCJuZWlndW5nIjotMC4xfSwiemVpdCI6eyJzdHVuZGVuIjozMC41fSwic3BpZWx6ZWl0IjowLjE1MDAwMDAwMDAwMDAwMDAyfQ.1ikzutp';

const server = await starteServer();
let abbruch = null;
try {
  const { browser, seite, fehler } = await oeffne({ breite: 960, hoehe: 600, umwelt: true });
  await seite.click('#s-neu'); await seite.click('#b-start');
  // Hilfen in der Seite: Jahresanteil und Uhrzeit einstellen, Wetterlage sofort herstellen
  await z(seite, () => {
    const s = window.__spiel; s.qualitaet.setzeModus('mittel'); s.einstellungen.hinweise = false; s.ui.verbergeHinweis(); s.pferd.verhalten.zustand.an = false;
    window.T = {
      // (Jahresanteil und Uhrzeit frei wählbar: Dafür wird der Jahresanteil des Spielbeginns verschoben)
      startAnteil0: s.CONFIG.jahr.startAnteil,
      jahr(f, uhr) { const J = s.CONFIG.jahr, h = uhr + 24; J.startAnteil = (((f - (h - s.CONFIG.zeit.startStunde) / (4 * J.jahreszeitStunden)) % 1) + 1) % 1; s.tageslauf.zustand.versatz = 0; s.tageslauf.setzeStunden(h); s.jahr.aktualisiere(); s.wetter.aktualisiere(0, 0); s.setzeUmweltSofort(); return s.jahr.werte.jahreszeit; },
      wetter(art, werte = {}) { const w = s.wetter.zustand; s.wetter.halteFest(art); Object.assign(w, s.CONFIG.wetter.lagen[art], { name: s.CONFIG.wetter.lagen[art].name, bodenNass: 0, matsch: 0, schneedecke: 0, eis: 0 }, werte); s.wetter.aktualisiere(0, 0); Object.assign(w, werte); s.setzeUmweltSofort(); s.bewegung.pruefeUntergrund(); },
      start(x, zz, gier) { s.kam.zustand.modus = 'schulter'; s.kam.zustand.gier = gier; s.setzeFigur(x, zz, gier); s.f.ausdauer = 100; s.f.erschoepft = false; s.wirkung.wende({}); },
      bild() { s.umweltBild(0.016); return s.himmel.aktualisiere(s.kam.kamera, s.f.pos); },
    };
    s.setzePferd(60, 60, 0, false);
  });

  // ======================= Jahreszeiten =======================
  console.log('\n— Jahreszeiten —');
  const jz = await z(seite, () => {
    const s = window.__spiel, C = s.CONFIG, aus = {};
    aus.dauer = C.jahr.jahreszeitStunden; aus.echtMinuten = C.jahr.jahreszeitStunden * C.zeit.echtSekundenProSpielstunde / 60;
    // Folge der Jahreszeiten über ein Jahr
    const folge = []; for (let h = 8; h <= 8 + 4 * C.jahr.jahreszeitStunden + 0.5; h += 0.5) { s.tageslauf.setzeStunden(h); s.jahr.aktualisiere(); const j = s.jahr.werte.jahreszeit; if (folge[folge.length - 1] !== j) folge.push(j); }
    aus.folge = folge;
    // Tageslänge und Sonnenhöhe im Jahreslauf
    const tag = (f) => { let hell = 0, max = -1; for (let u = 0; u < 24; u += 0.1) { const J = C.jahr, alt = { ...J }; J.jahreszeitStunden = 1e6; J.startAnteil = f; s.tageslauf.setzeStunden(u); if (s.tageslauf.sonne.y > 0) hell += 0.1; max = Math.max(max, s.tageslauf.sonne.y); Object.assign(J, alt); } return { hell, max }; };
    aus.sommer = tag(0.47); aus.winter = tag(0.97);
    // Pflanzen: Laub, Herbstfärbung, kahle Bäume; Temperatur
    const bei = (f) => { window.T.jahr(f, 13); window.T.wetter('sonne'); s.simuliere(0.05, {}); window.T.bild(); return { name: s.jahr.werte.name, laub: s.jahr.werte.laub, herbst: s.natur.uHerbst.value, kahl: s.natur.uKahl.value, ton: s.natur.uTon.value.toArray(), temp: s.wetter.zustand.temperatur }; };
    aus.fruehling = bei(0.3); aus.hochsommer = bei(0.55); aus.herbst = bei(0.85); aus.tiefwinter = bei(0.05);
    return aus;
  });
  pruefe('Dauer einer Jahreszeit steht in der Konfiguration (kurzer Startwert für mehrere Wechsel je Sitzung)', jz.dauer > 0 && jz.echtMinuten <= 45, `${jz.dauer} Spielstunden = ${jz.echtMinuten} Echtminuten`);
  pruefe('Die vier Jahreszeiten folgen aufeinander', jz.folge.join(',').includes('fruehling,sommer,herbst,winter,fruehling'), jz.folge.join(' → '));
  pruefe('Tageslänge und Sonnenhöhe folgen dem Jahreslauf', jz.sommer.hell > jz.winter.hell + 6 && jz.sommer.max > jz.winter.max + 0.5, `Sommer ${jz.sommer.hell.toFixed(1)} h hell, Winter ${jz.winter.hell.toFixed(1)} h`);
  pruefe('Laub: im Sommer voll, im Herbst gefärbt, im Winter kahl', jz.hochsommer.kahl < 0.05 && jz.hochsommer.herbst < 0.05 && jz.herbst.herbst > 0.8 && jz.tiefwinter.kahl > 0.95 && jz.fruehling.kahl < 0.3, `Herbstfärbung ${f2(jz.herbst.herbst)}, kahl im Winter ${f2(jz.tiefwinter.kahl)}`);
  pruefe('Wiesen: Farbton wechselt mit der Jahreszeit', Math.abs(jz.hochsommer.ton[0] - jz.tiefwinter.ton[0]) > 0.15 && Math.abs(jz.fruehling.ton[1] - jz.hochsommer.ton[1]) > 0.02);
  pruefe('Temperatur: Sommer warm, Winter um den Gefrierpunkt', jz.hochsommer.temp > 22 && jz.tiefwinter.temp < 3 && jz.fruehling.temp > jz.tiefwinter.temp + 5, `${jz.tiefwinter.temp.toFixed(1)} / ${jz.fruehling.temp.toFixed(1)} / ${jz.hochsommer.temp.toFixed(1)} / ${jz.herbst.temp.toFixed(1)} °C (Winter, Frühling, Sommer, Herbst)`);
  for (const [name, f, wetter, werte] of [['40-fruehling', 0.3, 'sonne', {}], ['41-sommer', 0.5, 'wolken', { bewoelkung: 0.45 }], ['42-herbst', 0.82, 'sonne', {}], ['43-winter', 0.03, 'schnee', { schneedecke: 0.95, eis: 1 }]]) {
    await z(seite, ({ f, wetter, werte }) => { const s = window.__spiel; window.T.jahr(f, 13); window.T.wetter(wetter, werte); window.T.start(-8, 20, 2.6); s.kam.zustand.neigung = -0.02; }, { f, wetter, werte });
    await warte(900); await seite.screenshot({ path: `${AUFNAHMEN}/${name}.png` });
  }
  // Zur nächsten Jahreszeit (Testhilfe „Zeit, Wetter und Ruf“; Etappe M1: sofort und ohne die Uhrzeit zu verstellen)
  await z(seite, () => { window.T.jahr(0.3, 10); window.T.wetter('sonne'); window.__spiel.wetter.halteFest(null); });
  const uhrVor = await z(seite, () => window.__spiel.tageslauf.werte.uhr);
  await seite.keyboard.press('KeyM'); await seite.click('button[data-s="zeitwetter"]'); await seite.click('button[data-a="jahreszeitWeiter"]');
  await seite.click('button[data-a="weiter"]');
  const gewechselt = await seite.waitForFunction(() => window.__spiel.jahr.werte.jahreszeit === 'sommer' && !window.__spiel.tageslauf.imZeitraffer, null, { timeout: 15000 }).then(() => true, () => false);
  const uhrNach = await z(seite, () => window.__spiel.tageslauf.werte.uhr);
  pruefe('„Zur nächsten Jahreszeit“ führt sofort in den Sommer, die Uhrzeit bleibt, Wetter und Welt laufen weiter', gewechselt && Math.abs(uhrNach - uhrVor) < 0.2 && await z(seite, () => /Sommer/.test(document.querySelector('#umwelt').textContent)), await z(seite, () => document.querySelector('#umwelt').textContent));

  // ======================= Wetter =======================
  console.log('\n— Wetter —');
  const wt = await z(seite, () => {
    const s = window.__spiel, C = s.CONFIG, w = s.wetter.zustand, aus = {}; s.spiel.pausiert = true;
    // Natürlicher Verlauf über viele Spieltage: alle Wetterlagen kommen vor, die Übergänge sind glaubhaft
    s.wetter.halteFest(null); window.T.jahr(0.33, 8);
    const arten = {}, folge = []; let sprung = 0, alt = { ...w }, unpassend = 0, schneeWarm = 0;
    const h0 = s.tageslauf.zustand.stunden;
    for (let i = 0; i < 6400; i++) {
      s.tageslauf.setzeStunden(h0 + i * 0.05); s.jahr.aktualisiere(); s.wetter.aktualisiere(0.05, 0.05 * 240);
      arten[w.art] = (arten[w.art] || 0) + 1;
      if (folge[folge.length - 1] !== w.art) { const vor = folge[folge.length - 1]; if (vor && !C.wetter.folge[vor].includes(w.art) && !(vor === 'schnee' && w.art === 'regen') && !((vor === 'regen' || vor === 'gewitter') && w.art === 'schnee')) unpassend++; folge.push(w.art); }
      for (const k of ['bewoelkung', 'regen', 'nebel', 'wind']) sprung = Math.max(sprung, Math.abs(w[k] - alt[k]));
      if (w.schneefall > 0.3 && w.temperatur > 2.5) schneeWarm++;
      alt = { ...w };
    }
    aus.natur = { arten, wechsel: folge.length, sprung, unpassend, schneeWarm };
    // Weicher Übergang von Sonne zu Regen (Simulation in Echtzeit)
    window.T.jahr(0.45, 12); window.T.wetter('sonne'); window.T.start(-200, 200, 1.57);
    s.wetter.halteFest('regen'); let dMax = 0, b0 = w.bewoelkung, t90 = null;
    s.simuliere(150, {}, (f, b, t) => { dMax = Math.max(dMax, Math.abs(w.bewoelkung - b0)); b0 = w.bewoelkung; if (t90 === null && w.regen > 0.6) t90 = t; });
    aus.uebergang = { dMax, t90, regen: w.regen, name: w.name, tropfen: 0, nass: w.bodenNass };
    s.spiel.pausiert = false; return aus;
  });
  pruefe('Alle Wetterlagen kommen im Lauf der Jahreszeiten vor', ['sonne', 'wolken', 'regen', 'gewitter', 'nebel', 'schnee'].every((a) => wt.natur.arten[a] > 0), Object.entries(wt.natur.arten).map(([a, n]) => `${a} ${Math.round(n * 0.05)} h`).join(', '));
  pruefe('Glaubhafte Übergänge: nur zu passenden Folgelagen, ohne Sprünge, Schnee nur bei Kälte', wt.natur.unpassend === 0 && wt.natur.sprung < 0.25 && wt.natur.schneeWarm === 0 && wt.natur.wechsel > 30, `${wt.natur.wechsel} Wechsel in 320 Spielstunden, größte Änderung je Schritt ${f2(wt.natur.sprung)}`);
  pruefe('Wetterwechsel läuft weich über etwa eine Minute', wt.uebergang.dMax < 0.01 && wt.uebergang.t90 > 25 && wt.uebergang.t90 < 140 && wt.uebergang.name === 'Regen', `Regen nach ${f2(wt.uebergang.t90)} s`);
  await warte(600);
  const regen = await z(seite, () => { const s = window.__spiel; return { tropfen: s.niederschlag.tropfen, flocken: s.niederschlag.flocken, nass: s.wetter.zustand.bodenNass, sicht: s.himmel.werte.sicht, regenton: s.umweltton.zaehler.regen, anzeige: document.querySelector('#umwelt').textContent }; });
  pruefe('Regen: Tropfen, nasser Boden, kürzere Sicht, Anzeige', regen.tropfen > 200 && regen.flocken === 0 && regen.nass > 0.3 && regen.regenton > 0.5 && /Regen/.test(regen.anzeige), `${regen.tropfen} Tropfen, Bodennässe ${f2(regen.nass)}, „${regen.anzeige}“`);
  await z(seite, () => { window.T.start(-8, 20, 2.6); window.__spiel.kam.zustand.neigung = 0.05; }); await warte(700); await seite.screenshot({ path: `${AUFNAHMEN}/44-regen.png` });
  // Gewitter: Blitz und Donner (Echtzeit)
  await z(seite, () => { const s = window.__spiel; s.CONFIG.wetter.blitzAlleSek = [0.4, 0.9]; s.CONFIG.wetter.donnerNachSek = [0.2, 0.6]; window.T.wetter('gewitter', { bodenNass: 1 }); });
  const gew = await z(seite, async () => { const s = window.__spiel; let blitz = 0, hell = 0; const d0 = s.umweltton.zaehler.donner, t0 = performance.now(); while (performance.now() - t0 < 90000 && !(s.umweltton.zaehler.donner > d0 && blitz > 0.5)) { await new Promise((r) => requestAnimationFrame(r)); blitz = Math.max(blitz, s.wetter.zustand.blitz); hell = Math.max(hell, s.himmel.umgebung.intensity); } return { blitz, hell, donner: s.umweltton.zaehler.donner - d0, wind: s.wetter.zustand.windStaerke }; });
  pruefe('Gewitter: Blitze erhellen die Welt, der Donner folgt, starker Wind', gew.blitz > 0.5 && gew.hell > 1.6 && gew.donner >= 1 && gew.wind > 0.5, `${gew.donner} Donner`);
  await seite.screenshot({ path: `${AUFNAHMEN}/45-gewitter.png` });
  // Nebel, Schnee, Wind
  const nebel = await z(seite, async () => { const s = window.__spiel; window.T.jahr(0.8, 9); window.T.wetter('sonne'); for (let i = 0; i < 4; i++) await new Promise((r) => requestAnimationFrame(r)); const klar = s.himmel.werte.sicht; window.T.wetter('nebel'); for (let i = 0; i < 4; i++) await new Promise((r) => requestAnimationFrame(r)); return { klar, nebel: s.himmel.werte.sicht, nah: s.szene.fog.near }; });
  pruefe('Nebel begrenzt die Sicht deutlich', nebel.nebel < nebel.klar * 0.3 && nebel.nah < 10, `${nebel.klar.toFixed(0)} m → ${nebel.nebel.toFixed(0)} m`);
  await warte(400); await seite.screenshot({ path: `${AUFNAHMEN}/46-nebel.png` });
  const schnee = await z(seite, () => {
    const s = window.__spiel, w = s.wetter.zustand; s.spiel.pausiert = true; window.T.jahr(0.03, 11); window.T.wetter('schnee'); window.T.start(-200, 200, 1.57);
    const aus = { temp: w.temperatur, vorher: w.schneedecke }; s.simuliere(1, {});
    // zwei Spielstunden Schneefall
    for (let i = 0; i < 40; i++) s.wetter.aktualisiere(0.05, 1);
    s.simuliere(0.5, {}); aus.decke = w.schneedecke; aus.fall = w.schneefall; aus.untergrund = s.gelaende.untergrund(-200, 200); aus.figur = s.f.untergrund;
    // Tauwetter im Frühling: Die Schneedecke schwindet, der Boden wird matschig
    window.T.jahr(0.27, 13); s.wetter.halteFest('sonne'); for (let i = 0; i < 24; i++) s.wetter.aktualisiere(0.05, 1);
    aus.getaut = w.schneedecke; aus.matsch = w.matsch; aus.tempTau = w.temperatur; s.spiel.pausiert = false; return aus;
  });
  await z(seite, () => { window.T.jahr(0.03, 11); window.T.wetter('schnee', { schneedecke: 0.7 }); }); await warte(500);
  const flocken = await z(seite, () => window.__spiel.niederschlag.flocken);
  pruefe('Schnee: Flocken fallen, die Schneedecke wächst, der Boden gilt als Schnee', schnee.temp < 1 && schnee.fall > 0.4 && schnee.decke > 0.6 && schnee.untergrund === 'schnee' && flocken > 200, `Schneedecke ${f2(schnee.decke)} nach 2 Stunden, ${flocken} Flocken`);
  pruefe('Tauwetter: Die Schneedecke schwindet, der Boden wird matschig', schnee.tempTau > 3 && schnee.getaut < 0.05 && schnee.matsch > 0.3, `bei ${schnee.tempTau.toFixed(1)} °C: Schnee ${f2(schnee.getaut)}, Matsch ${f2(schnee.matsch)}`);
  const wind = await z(seite, async () => { const s = window.__spiel; window.T.jahr(0.45, 12); window.T.wetter('sonne'); for (let i = 0; i < 3; i++) await new Promise((r) => requestAnimationFrame(r)); const still = s.natur.uWind.value.y, tonStill = s.umweltton.zaehler.wind, z0 = s.himmel.uniformen.uZug.value.clone(); window.T.wetter('gewitter'); const t0 = s.natur.uZeit.value; for (let i = 0; i < 12; i++) await new Promise((r) => requestAnimationFrame(r)); return { still, sturm: s.natur.uWind.value.y, tonStill, tonSturm: s.umweltton.zaehler.wind, zeit: s.natur.uZeit.value - t0, zug: s.himmel.uniformen.uZug.value.distanceTo(z0) }; });
  pruefe('Wind: Gras und Bäume wiegen sich stärker, die Wolken ziehen, das Windgeräusch schwillt an', wind.sturm > wind.still * 2.5 && wind.tonSturm > wind.tonStill * 2.5 && wind.zeit > 0 && wind.zug > 0, `Windstärke ${f2(wind.still)} → ${f2(wind.sturm)}`);

  // ======================= Rückwirkung auf die Bewegung =======================
  console.log('\n— Rückwirkung auf Figur und Pferd —');
  const rw = await z(seite, () => {
    const s = window.__spiel, f = s.f, w = s.wetter.zustand, C = s.CONFIG, T = window.T, aus = {}; s.spiel.pausiert = true;
    const OST = Math.PI / 2;
    // Bremsweg aus dem Sprint und Haftung
    const bremsweg = () => { T.start(-200, 200, OST); s.simuliere(3, { y: 1, sprint: true }); const p0 = f.pos.clone(), v0 = f.tempo; s.simuliere(4, {}); return { weg: f.pos.distanceTo(p0), v0, griff: f.griff, art: f.untergrund }; };
    T.jahr(0.45, 9); T.wetter('wolken'); aus.trocken = bremsweg();
    T.wetter('wolken', { bodenNass: 1 }); aus.nass = bremsweg();
    T.wetter('wolken', { bodenNass: 1, matsch: 0.9 }); aus.matsch = bremsweg();
    // Matsch und Schnee: langsamer, Laufen kostet Ausdauer
    const lauf = () => { T.start(-200, 200, OST); f.ausdauer = 80; s.simuliere(3, { y: 1 }); return { tempo: f.tempo, ausdauer: f.ausdauer, art: f.untergrund }; };
    T.wetter('wolken'); aus.laufTrocken = lauf();
    T.wetter('wolken', { bodenNass: 1, matsch: 0.9 }); aus.laufMatsch = lauf();
    T.jahr(0.03, 12); T.wetter('wolken', { schneedecke: 0.8 }); aus.laufSchnee = lauf();
    // Eis: Der Teich friert zu und trägt; die Figur rutscht
    const t = s.gelaende.teiche[0];
    aus.schwelle = C.wetter.eisTraegtAb; T.wetter('wolken', { eis: C.wetter.eisTraegtAb - 0.02 }); aus.eisKnapp = s.gelaende.eisTraegt;
    T.wetter('wolken', { eis: 0.4 }); aus.eisDuenn = { traegt: s.gelaende.eisTraegt, tiefe: s.gelaende.wassertiefe(t.x, t.z) };
    T.wetter('wolken', { eis: 1 }); T.start(t.x + t.radius + 1, t.z, -OST); s.simuliere(6, { y: 1 });
    aus.eis = { traegt: s.gelaende.eisTraegt, tiefe: s.gelaende.wassertiefe(t.x, t.z), aufEis: f.untergrund, schwimmt: f.schwimmt, hoch: f.pos.y - t.pegel, griff: f.griff, x: f.pos.x - t.x };
    { const p0 = f.pos.clone(); s.simuliere(5, {}); aus.eis.rutschweg = f.pos.distanceTo(p0); }
    // Das Eis taut: Die Figur bricht ein und schwimmt
    T.wetter('wolken', { eis: 0.2 }); s.simuliere(1.5, {}); aus.eisTaut = { schwimmt: f.schwimmt, traegt: s.gelaende.eisTraegt };
    // Hitze: Sprint teurer, Erholung langsamer; schwere Ausrüstung verschärft das
    const sprint = (ausr) => { T.start(-200, 200, OST); f.lastKg = ({ ohne: 0, leicht: 14, schwer: 32 })[ausr]; s.simuliere(1, { y: 1, sprint: true }); const a0 = f.ausdauer; s.simuliere(4, { y: 1, sprint: true }); const v = (a0 - f.ausdauer) / 4; f.ausdauer = 20; f.erschoepft = false; const b0 = f.ausdauer; s.simuliere(2, {}); const e = (f.ausdauer - b0) / 2; f.lastKg = ({ ohne: 0, leicht: 14, schwer: 32 })['ohne']; return { verbrauch: v, erholung: e, hitze: s.wirkung.zustand.hitze, temp: w.temperatur }; };
    T.jahr(0.3, 9); T.wetter('wolken'); aus.mild = sprint('ohne');
    T.jahr(0.56, 15); T.wetter('sonne'); aus.heiss = sprint('ohne'); aus.heissSchwer = sprint('schwer');
    // Auskühlen: Kälte, Nässe und Wind kühlen aus; die Fackel und Bewegung wärmen
    const kuehl = (nass, fackel, e) => { T.start(-200, 200, OST); s.wirkung.wende({ nass }); s.fackel.setze(fackel); s.simuliere(60, e); const r = { kaelte: s.wirkung.zustand.kaelte, gefuehlt: s.wirkung.zustand.gefuehlt, erholung: s.wirkung.zustand.erholung, tempo: s.wirkung.zustand.tempo }; s.fackel.setze(false); return r; };
    T.jahr(0.03, 12); T.wetter('wolken', { schneedecke: 0.5 });
    aus.kalt = kuehl(0, false, {}); aus.kaltNass = kuehl(1, false, {}); aus.kaltFackel = kuehl(0, true, {}); aus.kaltLauf = kuehl(0, false, { y: 1, sprint: true });
    T.jahr(0.5, 13); T.wetter('sonne'); aus.warm = kuehl(0, false, {});
    // Regen durchnässt die Figur und löscht die Fackel
    T.jahr(0.45, 12); T.wetter('regen'); T.start(-200, 200, OST); s.ui.setzeFackel(s.fackel.setze(true)); s.simuliere(40, {});
    aus.regen = { nass: s.wirkung.zustand.nass, fackel: s.fackel.zustand.an };
    T.wetter('sonne'); s.simuliere(120, {}); aus.trocknet = s.wirkung.zustand.nass;
    // Pferd: rutschiger Boden verlängert das Auslaufen, Hitze verteuert den Galopp
    const pferd = () => { s.setzePferd(-148, 232.3, 1.44, true); s.kam.zustand.gier = 1.44; s.simuliere(5, { y: 1, trab: true, galopp: true }); const p = s.pferd.zustand, p0 = p.pos.clone(), a0 = p.ausdauer; s.simuliere(4, {}); const r = { weg: p.pos.distanceTo(p0), griff: p.griff, art: p.untergrund }; s.simuliere(3, { y: 1, trab: true, galopp: true }); const a1 = p.ausdauer; s.simuliere(3, { y: 1, trab: true, galopp: true }); r.verbrauch = (a1 - p.ausdauer) / 3; s.setzePferd(60, 60, 0, false); return r; };
    T.jahr(0.3, 9); T.wetter('wolken'); aus.pferdTrocken = pferd();
    T.wetter('wolken', { bodenNass: 1, matsch: 0.9 }); aus.pferdMatsch = pferd();
    T.jahr(0.56, 15); T.wetter('sonne'); aus.pferdHitze = pferd();
    T.jahr(0.45, 12); T.wetter('sonne'); T.start(0, 0, 0);
    s.spiel.pausiert = false; return aus;
  });
  pruefe('Nasser Boden mindert die Haftung: Die Figur rutscht beim Anhalten', rw.nass.griff < rw.trocken.griff - 0.3 && rw.nass.weg > rw.trocken.weg * 1.4, `Bremsweg ${f2(rw.trocken.weg)} m trocken, ${f2(rw.nass.weg)} m nass`);
  pruefe('Matsch und Schnee wirken als schwieriger Untergrund (langsamer, Laufen kostet Ausdauer)', rw.laufMatsch.art === 'matsch' && rw.laufSchnee.art === 'schnee' && rw.laufMatsch.tempo < rw.laufTrocken.tempo - 0.8 && rw.laufSchnee.tempo < rw.laufTrocken.tempo - 0.8 && rw.laufMatsch.ausdauer < 76 && rw.laufSchnee.ausdauer < 76 && rw.laufTrocken.ausdauer >= 80, `${f2(rw.laufTrocken.tempo)} / ${f2(rw.laufMatsch.tempo)} / ${f2(rw.laufSchnee.tempo)} m/s`);
  pruefe('Eis im Winter: Dünnes Eis trägt nicht, dickes trägt Figur', !rw.eisDuenn.traegt && !rw.eisKnapp && rw.eisDuenn.tiefe > 1 && rw.eis.traegt && rw.eis.tiefe === 0 && rw.eis.aufEis === 'eis' && !rw.eis.schwimmt && Math.abs(rw.eis.hoch) < 0.02 && rw.eis.x < 20, `Eisstärke 0,4 trägt nicht, 1,0 trägt (Schwelle ${rw.schwelle}); auf dem Eis ${f2(rw.eis.hoch)} m über dem Wasserspiegel`);
  pruefe('Auf dem Eis rutscht die Figur weit; taut es, bricht sie ein und schwimmt', rw.eis.griff < 0.2 && rw.eis.rutschweg > rw.trocken.weg * 2 && rw.eisTaut.schwimmt && !rw.eisTaut.traegt, `Rutschweg ${f2(rw.eis.rutschweg)} m`);
  pruefe('Hitze-Regel abgeschafft: Sprint und Erholung an einem heißen Tag wie an einem milden, auch mit schwerer Ausrüstung', rw.heiss.temp > 24 && Math.abs(rw.heiss.verbrauch - rw.mild.verbrauch) < 0.02 && Math.abs(rw.heiss.erholung - rw.mild.erholung) < 0.02 && Math.abs(rw.heissSchwer.verbrauch - rw.mild.verbrauch) < 0.02 && Math.abs(rw.pferdHitze.verbrauch - rw.pferdTrocken.verbrauch) < 0.02, `${rw.heiss.temp.toFixed(0)} °C: Sprint ${f2(rw.heiss.verbrauch)} je s, Erholung ${f2(rw.heiss.erholung)} je s, Galopp ${f2(rw.pferdHitze.verbrauch)} je s`);
  pruefe('Kälte kühlt die Figur aus, Nässe verschärft es, Fackel und Bewegung wärmen', rw.kalt.kaelte > 0.05 && rw.kaltNass.kaelte > rw.kalt.kaelte * 1.5 && rw.kaltFackel.kaelte < rw.kalt.kaelte && rw.kaltLauf.kaelte < rw.kalt.kaelte && rw.warm.kaelte === 0 && rw.kaltNass.erholung < 1 && rw.kaltNass.tempo < 1, `nach 60 s: ${f2(rw.kalt.kaelte)} trocken, ${f2(rw.kaltNass.kaelte)} nass, ${f2(rw.kaltFackel.kaelte)} mit Fackel, ${f2(rw.kaltLauf.kaelte)} im Sprint`);
  pruefe('Regen durchnässt die Figur, die Fackel brennt weiter; in der Sonne trocknet die Figur', rw.regen.nass > 0.4 && rw.regen.fackel && rw.trocknet < rw.regen.nass - 0.3, `Nässe ${f2(rw.regen.nass)} → ${f2(rw.trocknet)}`);
  pruefe('Pferd: Matsch verlangsamt und verlängert das Auslaufen', rw.pferdMatsch.art === 'matsch' && rw.pferdMatsch.griff < 0.6 && rw.pferdMatsch.weg > rw.pferdTrocken.weg, `Auslaufweg ${f2(rw.pferdTrocken.weg)} → ${f2(rw.pferdMatsch.weg)} m`);

  // ======================= Fußspuren und Hufabdrücke =======================
  console.log('\n— Fußspuren und Hufabdrücke —');
  const sp = await z(seite, () => {
    const s = window.__spiel, f = s.f, T = window.T, C = s.CONFIG, aus = {}; s.spiel.pausiert = true;
    const OST = Math.PI / 2, sb = s.WELT.flaechen[0];
    const gehe = (x, zz, sek, e = { y: 1 }, ausr = 'ohne') => { T.start(x, zz, OST); f.lastKg = ({ ohne: 0, leicht: 14, schwer: 32 })[ausr]; s.spuren.leere(); const k0 = { ...s.umweltton.zaehler }; s.simuliere(sek, e); s.simuliere(0.6, {}); const l = s.spuren.liste(); f.lastKg = ({ ohne: 0, leicht: 14, schwer: 32 })['ohne']; return { zahl: l.length, links: l.filter((q) => q.seite > 0).length, rechts: l.filter((q) => q.seite < 0).length, staerke: l.length ? l.reduce((a, q) => a + q.staerke, 0) / l.length : 0, art: l[0] ? l[0].untergrund : null, fuss: l.every((q) => q.art === 'fuss'), sichtbar: s.spuren.sichtbar, schritte: s.umweltton.zaehler.schritt - k0.schritt, klang: s.umweltton.zaehler.letzterKlang, abstand: l.length > 2 ? Math.hypot(l[2].x - l[1].x, l[2].z - l[1].z) : 0 }; };
    T.jahr(0.45, 12); T.wetter('wolken');
    aus.sand = gehe(sb.x - 4, sb.z, 1.6); aus.sandSchwer = gehe(sb.x - 4, sb.z, 1.6, { y: 1 }, 'schwer');
    aus.gras = gehe(-200, 200, 2);
    aus.hof = gehe(-8, 2, 1.5);
    T.wetter('wolken', { bodenNass: 0.9 }); aus.feucht = gehe(-200, 200, 2);
    T.wetter('wolken', { bodenNass: 1, matsch: 0.9 }); aus.matsch = gehe(-200, 200, 2);
    T.jahr(0.03, 12); T.wetter('wolken', { schneedecke: 0.8 }); aus.schnee = gehe(-200, 200, 2); aus.schneeSchwer = gehe(-200, 200, 2, { y: 1 }, 'schwer');
    aus.schleichen = gehe(-200, 200, 3, { y: 1, schleichen: true });
    // Pferd: Hufabdrücke im Schnee, auf dem Hof stattdessen Hufschlag
    s.spuren.leere(); s.setzePferd(-190, 200, OST, true); s.kam.zustand.gier = OST; s.simuliere(3, { y: 1, trab: true });
    { const l = s.spuren.liste(); aus.huf = { zahl: l.length, huf: l.every((q) => q.art === 'huf'), staerke: l.reduce((a, q) => a + q.staerke, 0) / Math.max(1, l.length) }; }
    T.wetter('wolken'); s.spuren.leere(); const h0 = s.pferdeton.zaehler.huf; s.setzePferd(-10, 2, OST, true); s.simuliere(2, { y: 1, trab: false }); aus.hufHof = { zahl: s.spuren.anzahl, schlaege: s.pferdeton.zaehler.huf - h0, klang: s.pferdeton.zaehler.letzterKlang };
    s.setzePferd(60, 60, 0, false);
    // Begrenzte Zahl (Ringpuffer)
    T.wetter('wolken', { schneedecke: 0.8 }); s.spuren.leere(); T.start(-200, 200, OST);
    for (let i = 0; i < C.spuren.max + 150; i++) s.spuren.melde({ art: 'fuss', x: -200 + i * 0.01, y: f.pos.y, z: 200, gier: 0, seite: i % 2 ? 1 : -1, untergrund: 'schnee' });
    s.spuren.aktualisiere(0.01, s.wetter.zustand); aus.puffer = { zahl: s.spuren.anzahl, sichtbar: s.spuren.sichtbar, max: C.spuren.max };
    // Neuschnee deckt zu, Regen verwischt, Tauwetter weicht auf
    const altern = (art, werte, untergrund) => { T.wetter('wolken', untergrund === 'schnee' ? { schneedecke: 0.8 } : { bodenNass: 1, matsch: 0.9 }); gehe(-200, 200, 2); const vor = s.spuren.liste().reduce((a, q) => a + q.staerke, 0); T.wetter(art, werte); s.simuliere(25, {}); return { vor, nach: s.spuren.liste().reduce((a, q) => a + q.staerke, 0) }; };
    aus.ruhig = altern('wolken', { schneedecke: 0.8 }, 'schnee');
    aus.neuschnee = altern('schnee', { schneedecke: 0.8 }, 'schnee');
    T.jahr(0.45, 12); aus.regen = altern('regen', { bodenNass: 1, matsch: 0.9 }, 'matsch');
    T.jahr(0.27, 13); T.wetter('sonne', { schneedecke: 0.8 }); gehe(-200, 200, 2); { const vor = s.spuren.liste().reduce((a, q) => a + q.staerke, 0); s.simuliere(25, {}); aus.tauen = { vor, nach: s.spuren.liste().reduce((a, q) => a + q.staerke, 0), tau: s.wetter.zustand.tauwetter }; }
    s.spiel.pausiert = false; return aus;
  });
  pruefe('Sand: je Schritt ein Abdruck, links und rechts im Wechsel', sp.sand.art === 'sand' && sp.sand.zahl >= 4 && Math.abs(sp.sand.links - sp.sand.rechts) <= 1 && sp.sand.fuss && sp.sand.sichtbar === sp.sand.zahl && sp.sand.abstand > 0.5, `${sp.sand.zahl} Abdrücke, Schrittabstand ${f2(sp.sand.abstand)} m`);
  pruefe('Trockenes Gras und harter Hof: keine Abdrücke, dafür der Tritt zu hören', sp.gras.zahl === 0 && sp.hof.zahl === 0 && sp.hof.schritte >= 4 && sp.hof.klang === 'erde' && sp.gras.klang === 'gras', `${sp.hof.schritte} Tritte auf dem Hof`);
  pruefe('Feuchter Boden, Matsch und Schnee: Abdrücke, je weicher desto deutlicher', sp.feucht.zahl >= 4 && sp.matsch.art === 'matsch' && sp.schnee.art === 'schnee' && sp.feucht.staerke < sp.matsch.staerke && sp.matsch.staerke <= sp.schnee.staerke && sp.schnee.klang === 'schnee' && sp.matsch.klang === 'matsch', `Deutlichkeit ${f2(sp.feucht.staerke)} / ${f2(sp.matsch.staerke)} / ${f2(sp.schnee.staerke)}`);
  pruefe('Mit schwerer Ausrüstung drücken sich die Füße tiefer ein', sp.sandSchwer.staerke > sp.sand.staerke * 1.2 && sp.schneeSchwer.staerke >= sp.schnee.staerke - 0.002, `Sand: ${f2(sp.sand.staerke)} ohne, ${f2(sp.sandSchwer.staerke)} mit schwerer Ausrüstung; Schnee: ${sp.schnee.staerke.toFixed(3)} und ${sp.schneeSchwer.staerke.toFixed(3)}`);
  pruefe('Pferd: Hufabdrücke im Schnee, auf dem harten Hof Hufschlag statt Abdruck', sp.huf.zahl >= 8 && sp.huf.huf && sp.huf.staerke > 0.9 && sp.hufHof.zahl === 0 && sp.hufHof.schlaege >= 4, `${sp.huf.zahl} Hufabdrücke, ${sp.hufHof.schlaege} Hufschläge auf dem Hof`);
  pruefe('Zahl der Abdrücke ist begrenzt (Ringpuffer)', sp.puffer.zahl === sp.puffer.max && sp.puffer.sichtbar <= sp.puffer.max, `${sp.puffer.zahl} von ${sp.puffer.max}`);
  pruefe('Neuschnee deckt die Spuren zu, Regen verwischt sie, Tauwetter weicht sie auf', sp.ruhig.nach > sp.ruhig.vor * 0.9 && sp.neuschnee.nach < sp.neuschnee.vor * 0.6 && sp.regen.nach < sp.regen.vor * 0.7 && sp.tauen.tau && sp.tauen.nach < sp.tauen.vor * 0.75, `Rest nach 25 s: ruhig ${f2(sp.ruhig.nach / sp.ruhig.vor)}, Neuschnee ${f2(sp.neuschnee.nach / sp.neuschnee.vor)}, Regen ${f2(sp.regen.nach / sp.regen.vor)}, Tauwetter ${f2(sp.tauen.nach / sp.tauen.vor)}`);
  await z(seite, () => { const s = window.__spiel, T = window.T; s.spiel.pausiert = true; T.jahr(0.03, 12); T.wetter('wolken', { schneedecke: 0.85 }); s.spuren.leere(); s.setzePferd(-196, 197, 1.2, true); s.kam.zustand.gier = 1.2; s.simuliere(2.5, { y: 1, trab: true }); s.reiten.setze(false); s.pferd.verhalten.zustand.an = false; T.start(-200, 200, 1.2); s.simuliere(3, { y: 1 }); s.kam.zustand.gier = 1.2 + Math.PI; s.kam.zustand.neigung = -0.55; s.spiel.pausiert = false; });
  await warte(700); await seite.screenshot({ path: `${AUFNAHMEN}/47-spuren-im-schnee.png` });

  // ======================= Himmel =======================
  console.log('\n— Sonnenuntergang und Sternenhimmel —');
  const hi = await z(seite, async () => {
    const s = window.__spiel, T = window.T, aus = {};
    const bilder = async (n) => { for (let i = 0; i < n; i++) await new Promise((r) => requestAnimationFrame(r)); };
    T.jahr(0.45, 12); T.wetter('wolken', { bewoelkung: 0.5 }); await bilder(3);
    const mittag = { glut: s.himmel.uniformen.uDaemmerung.value, licht: s.himmel.sonnenlicht.color.toArray(), hoch: s.tageslauf.sonne.y, wolken: s.himmel.uniformen.uWolken.value };
    // Sonnenuntergang: Stunde suchen, zu der die Sonne knapp über dem Horizont steht
    let abend = 18; for (let h = 15; h < 23; h += 0.02) { s.tageslauf.setzeStunden(h); if (s.tageslauf.sonne.y < 0.03) { abend = h; break; } }
    s.jahr.aktualisiere(); await bilder(3);
    const so = s.tageslauf.sonne, L = s.himmel.sonnenlicht;
    aus.abend = { stunde: abend, glut: s.himmel.uniformen.uDaemmerung.value, staerke: s.himmel.uniformen.uAbendrot.value, licht: L.color.toArray(), lichtHoch: (L.position.y - L.target.position.y) / L.position.distanceTo(L.target.position), schatten: L.castShadow, hell: L.intensity, glutfarbe: s.himmel.uniformen.uGlut.value.toArray(), gier: Math.atan2(so.x, so.z) };
    aus.mittag = mittag;
    s.kam.zustand.gier = aus.abend.gier; s.kam.zustand.neigung = 0.2;
    return aus;
  });
  await warte(700); await seite.screenshot({ path: `${AUFNAHMEN}/48-sonnenuntergang.png` });
  await z(seite, () => { const s = window.__spiel; s.kam.zustand.gier += Math.PI; s.kam.zustand.neigung = -0.12; }); await warte(500); await seite.screenshot({ path: `${AUFNAHMEN}/49-abendlicht-lange-schatten.png` });
  pruefe('Sonnenuntergang: kräftiges Abendrot, beleuchtete Wolken, warmes Licht', hi.abend.glut > 0.75 && hi.abend.staerke >= 1.2 && hi.mittag.glut < 0.05 && hi.abend.licht[0] > hi.abend.licht[2] * 2 && hi.abend.glutfarbe[0] > hi.abend.glutfarbe[2] * 3 && hi.mittag.wolken > 0.3, `Sonnenuntergang um ${hi.abend.stunde.toFixed(2)} Uhr, Lichtfarbe ${hi.abend.licht.map((v) => v.toFixed(2)).join('/')}`);
  pruefe('Lange Schatten bei tief stehender Sonne', hi.abend.lichtHoch < 0.12 && hi.abend.schatten && hi.abend.hell > 0.1, `Lichteinfall ${(Math.asin(hi.abend.lichtHoch) * 180 / Math.PI).toFixed(1)}° über dem Horizont`);
  const st = await z(seite, async () => {
    const s = window.__spiel, T = window.T, aus = {};
    const bilder = async (n) => { for (let i = 0; i < n; i++) await new Promise((r) => requestAnimationFrame(r)); };
    T.jahr(0.45, 1); T.wetter('sonne', { bewoelkung: 0 }); await bilder(3);
    aus.klar = { sterne: s.himmel.werte.sterne, zahl: s.himmel.sternzahl, sichtbar: s.himmel.sterne.visible, helle: s.himmel.sterne.children[0].geometry.attributes.position.count };
    const q0 = s.himmel.sterne.quaternion.clone(); s.tageslauf.setzeStunden(s.tageslauf.zustand.stunden + 2); await bilder(2); aus.dreht = q0.angleTo(s.himmel.sterne.quaternion);
    T.wetter('regen'); await bilder(3); aus.bedeckt = s.himmel.werte.sterne;
    // Sternschnuppen (für den Test in kurzer Folge)
    T.wetter('sonne', { bewoelkung: 0 }); const alt = s.CONFIG.himmel.schnuppeAlleSek; s.CONFIG.himmel.schnuppeAlleSek = [0.3, 0.6];
    const n0 = s.himmel.werte.schnuppen, t0 = performance.now(); let gesehen = false;
    while (performance.now() - t0 < 60000 && s.himmel.werte.schnuppen < n0 + 2) { await bilder(1); gesehen = gesehen || s.himmel.schnuppe.visible; }
    aus.schnuppen = s.himmel.werte.schnuppen - n0; aus.gesehen = gesehen; aus.abstand = alt; s.CONFIG.himmel.schnuppeAlleSek = alt;
    s.kam.zustand.gier = 3.1; s.kam.zustand.neigung = 0.8;
    return aus;
  });
  await warte(600); await seite.screenshot({ path: `${AUFNAHMEN}/50-sternenhimmel.png` });
  pruefe('Dichter Sternenhimmel in klarer Nacht, mit Sternbildern; er dreht sich mit der Zeit', st.klar.sterne > 0.95 && st.klar.zahl >= 3000 && st.klar.sichtbar && st.klar.helle >= 20 && st.dreht > 0.3, `${st.klar.zahl} Sterne, ${st.klar.helle} helle Sterne (Großer Wagen, Polarstern, Kassiopeia, Orion)`);
  pruefe('Wolken verdecken die Sterne', st.bedeckt < 0.1);
  pruefe('Sternschnuppen in klarer Nacht', st.schnuppen >= 1 && st.gesehen, `im Spiel alle ${st.abstand[0]} bis ${st.abstand[1]} s`);

  // ======================= Geräusche =======================
  console.log('\n— Synthetische Geräusche —');
  const gt = await z(seite, async () => {
    const s = window.__spiel, T = window.T, f = s.f, aus = { klang: {} }; s.spiel.pausiert = true;
    const sb = s.WELT.flaechen[0], fu = s.WELT.baeche[0].furten[0], OST = Math.PI / 2;
    const klang = (x, zz, e = { y: 1 }) => { T.start(x, zz, OST); s.simuliere(1.6, e); return s.umweltton.zaehler.letzterKlang; };
    T.jahr(0.45, 12); T.wetter('wolken');
    aus.klang.gras = klang(-200, 200); aus.klang.hof = klang(-8, 2); aus.klang.sand = klang(sb.x - 3, sb.z); aus.klang.wasser = klang(fu.x - 3, fu.z);
    aus.klang.wald = klang(-40, -80); aus.klang.holz = klang(1, -8);
    T.jahr(0.03, 12); T.wetter('wolken', { schneedecke: 0.8 }); aus.klang.schnee = klang(-200, 200);
    aus.kontext = !!s.ton.kontext;
    s.spiel.pausiert = false;
    // Wasserrauschen am Bach, Vogelstimmen an einem Frühlingstag (Echtzeit)
    const bilder = async (n) => { for (let i = 0; i < n; i++) await new Promise((r) => requestAnimationFrame(r)); };
    T.jahr(0.3, 10); T.wetter('sonne'); T.start(fu.x - 6, fu.z, OST); await new Promise((r) => setTimeout(r, 700)); await bilder(2); aus.bach = s.umweltton.zaehler.bach;
    T.start(-200, 200, OST); await new Promise((r) => setTimeout(r, 700)); await bilder(2); aus.bachFern = s.umweltton.zaehler.bach;
    const alt = s.CONFIG.umweltton.vogelAlleSek; s.CONFIG.umweltton.vogelAlleSek = [0.2, 0.4]; const v0 = s.umweltton.zaehler.vogel, tv = performance.now(); while (performance.now() - tv < 12000 && s.umweltton.zaehler.vogel < v0 + 2) await bilder(2); aus.voegel = s.umweltton.zaehler.vogel - v0;
    T.jahr(0.3, 1); await bilder(3); const v1 = s.umweltton.zaehler.vogel; await new Promise((r) => setTimeout(r, 1500)); aus.voegelNachts = s.umweltton.zaehler.vogel - v1; s.CONFIG.umweltton.vogelAlleSek = alt;
    return aus;
  });
  pruefe('Schritte klingen je Untergrund verschieden', gt.klang.gras === 'gras' && gt.klang.hof === 'erde' && gt.klang.sand === 'sand' && gt.klang.wasser === 'wasser' && gt.klang.schnee === 'schnee' && gt.klang.wald === 'laub', Object.entries(gt.klang).map(([k, v]) => `${k}: ${v}`).join(', '));
  pruefe('Wasser rauscht in der Nähe von Bach und Teich', gt.bach > 0.5 && gt.bachFern === 0, `am Bach ${f2(gt.bach)}`);
  pruefe('Vogelstimmen am Tag im Frühling, nachts nicht', gt.voegel >= 2 && gt.voegelNachts === 0, `${gt.voegel} Rufe`);
  pruefe('Ton läuft über den Web-Audio-Kontext (startet nach der ersten Berührung)', gt.kontext);

  // ======================= Spielstand =======================
  console.log('\n— Spielstand (Format 3) —');
  const ss = await z(seite, () => {
    const s = window.__spiel, T = window.T; s.spiel.pausiert = true;
    T.jahr(0.03, 12); T.wetter('schnee', { schneedecke: 0.7, eis: 0.9, bodenNass: 0.2 }); s.wetter.halteFest(null);
    T.start(-200, 200, 1.57); s.spuren.leere(); s.simuliere(2, { y: 1 }); s.wirkung.wende({ nass: 0.5, kaelte: 0.4 });
    const vor = { stunden: s.tageslauf.zustand.stunden, jahreszeit: s.jahr.werte.jahreszeit, art: s.wetter.zustand.art, schnee: s.wetter.zustand.schneedecke, eis: s.wetter.zustand.eis, spuren: s.spuren.anzahl, nass: s.wirkung.zustand.nass };
    const code = s.speicher.exportiere(s.standDaten());
    s.tageslauf.setzeStunden(vor.stunden + 16); s.jahr.aktualisiere(); T.wetter('sonne'); s.wetter.halteFest(null); s.spuren.leere(); s.wirkung.wende({});
    s.wendeStandAn(s.speicher.importiere(code));
    const nach = { stunden: s.tageslauf.zustand.stunden, jahreszeit: s.jahr.werte.jahreszeit, art: s.wetter.zustand.art, schnee: s.wetter.zustand.schneedecke, eis: s.wetter.zustand.eis, spuren: s.spuren.anzahl, sichtbar: s.spuren.sichtbar, nass: s.wirkung.zustand.nass, traegt: s.gelaende.eisTraegt, untergrund: s.gelaende.untergrund(-200, 200) };
    s.spiel.pausiert = false; return { code: code.slice(0, 5), laenge: code.length, vor, nach };
  });
  pruefe('Spielstand im Format 3 behält Jahreszeit, Wetter, Schnee, Eis, Spuren und den Zustand der Figur', ss.code === 'MAX1.' && Math.abs(ss.vor.stunden - ss.nach.stunden) < 1e-6 && ss.nach.jahreszeit === 'winter' && ss.nach.art === 'schnee' && Math.abs(ss.nach.schnee - ss.vor.schnee) < 0.01 && ss.nach.traegt && ss.nach.untergrund === 'schnee' && ss.nach.spuren === ss.vor.spuren && ss.nach.spuren > 3 && ss.nach.sichtbar === ss.nach.spuren && Math.abs(ss.nach.nass - 0.5) < 0.01, `${ss.laenge} Zeichen, ${ss.nach.spuren} Abdrücke`);
  await z(seite, () => { window.__spiel.wetter.halteFest(null); window.__spiel.CONFIG.jahr.startAnteil = window.T.startAnteil0; });
  await seite.keyboard.press('KeyM'); await seite.click('button[data-s="code"]');
  await seite.fill('#code-feld', VORVERSION); await seite.click('button[data-a="codeEinlesen"]');
  const alt = await z(seite, () => { const s = window.__spiel, f = s.f, p = s.pferd.zustand, w = s.wetter.zustand; return { x: f.pos.x, z: f.pos.z, ausdauer: f.ausdauer, fackel: s.fackel.zustand.an, px: p.pos.x, pz: p.pos.z, pa: p.ausdauer, fell: s.pferd.farbe.fell, maehne: s.pferd.farbe.maehne, stunden: s.tageslauf.zustand.stunden, wetter: w.art, schnee: w.schneedecke, eis: w.eis, nass: s.wirkung.zustand.nass, spuren: s.spuren.anzahl, laeuft: s.spiel.laeuft, jahreszeit: s.jahr.werte.name }; });
  pruefe('Fortsetzungscode der Vorversion 0.2.1 (Format 2) wird geladen', alt.laeuft && Math.abs(alt.x + 33) < 0.01 && Math.abs(alt.z - 44) < 0.01 && alt.ausdauer >= 61 && alt.ausdauer < 75 && alt.fackel && Math.abs(alt.px - 70) < 0.01 && alt.pa >= 37 && alt.pa < 45 && alt.fell === 'rappe' && alt.maehne === 'weiss' && Math.abs(alt.stunden - 30.5) < 0.01, `Figur ${alt.x.toFixed(0)}/${alt.z.toFixed(0)}, Pferd ${alt.px.toFixed(0)}/${alt.pz.toFixed(0)}, Tag 2, ${alt.jahreszeit}`);
  pruefe('Fehlende Felder erhalten Standardwerte (Wetter heiter, kein Schnee, keine Spuren, Figur trocken)', alt.wetter === 'sonne' && alt.schnee === 0 && alt.eis < 0.01 && alt.nass === 0 && alt.spuren === 0, `${alt.jahreszeit}, ${alt.wetter}`);

  const last = await z(seite, async () => { const s = window.__spiel; window.T.jahr(0.03, 12); window.T.wetter('schnee', { schneedecke: 0.8 }); window.T.start(-8, 20, 2.6); for (let i = 0; i < 20; i++) await new Promise((r) => requestAnimationFrame(r)); return { aufrufe: s.renderer.info.render.calls, dreiecke: s.renderer.info.render.triangles }; });
  console.log(`  (Zeichenaufrufe im Schneetreiben bei mittlerer Qualität: ${last.aufrufe}, Dreiecke: ${last.dreiecke})`);
  pruefe('Keine Konsolenfehler (Stufe 2)', fehler.length === 0, fehler.slice(0, 3).join(' | '));
  await browser.close();
} catch (f) {
  abbruch = f;
  console.log(`\nABBRUCH: ${f.message}`);
} finally {
  server.kill();
}

const gescheitert = ergebnisse.filter((e) => !e.ok);
console.log(`\n${ergebnisse.length - gescheitert.length} von ${ergebnisse.length} Prüfungen bestanden.`);
if (gescheitert.length) console.log('Nicht bestanden:\n' + gescheitert.map((e) => ` - ${e.name}`).join('\n'));
process.exit(gescheitert.length || abbruch ? 1 : 0);
