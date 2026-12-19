// Browsertest der Etappe E5 (Dorf-Optik): Oberflächen je Grafikstufe (auf „einfach“ ohne Texturen), Wechsel der
// Stufe zur Laufzeit, Texturkoordinaten und Lagen im Dorfnetz, Schnee auf den Dächern, nasse Wände, Formen
// (Rauchlöcher, Apsis der Kapelle, Esse), Hof und Flur, Äcker im Jahreslauf, nächtlicher Schein, Zeichenaufrufe
// im Rahmen, Ziele der Interaktion unverändert, keine Konsolenfehler.
// Aufruf: npm run build && npm test -- x-dorf-optik
import { starteServer, oeffne, AUFNAHMEN } from './hilfe.mjs';
import fs from 'node:fs';

fs.mkdirSync(AUFNAHMEN, { recursive: true });
const ergebnisse = [];
function pruefe(name, ok, info = '') {
  ergebnisse.push({ name, ok: !!ok });
  console.log(`${ok ? '  ok   ' : 'FEHLER '} ${name}${info ? `  (${info})` : ''}`);
}
const z = (seite, fn, arg) => seite.evaluate(fn, arg);
// Zeichenaufrufe der Dorfgruppe vor der Etappe (Stufe „mittel“, Standort vor dem Dorf, Innenräume außer Sicht)
const AUFRUFE_VORHER = 32;
// (Zuwachs durch spätere Etappen: M5 die Kurbel des Brunnens; M6 die gemeinsamen Netze der Läden und der üblichen
// Türen, drei Tore mit je zwei Flügeln, das Portal der Kirche und der Zaun der Flur, Innenräume nur bei offener Tür;
// Mega-Auftrag N3: Am Messpunkt stehen das neue Pfarrhaus und die Kirche dicht bei der Figur, ihre Innenräume sind zu
// sehen: Innenraum und Truhe des Pfarrhauses, Malerei, Ornamentbänder und Kerzenflammen der Kirche)
// (Mega-Auftrag N4: + 1 für die Deckfläche des Getreides, die N4.2 auch auf „einfach“ verlangt; am Messort sichtbar)
const ZUWACHS = 1 + 7 + 5 + 1;

const server = await starteServer();
let abbruch = null;
try {
  const { browser, seite, fehler } = await oeffne({ breite: 900, hoehe: 560, umwelt: true });
  await seite.click('#s-neu'); await seite.click('#b-start');
  await z(seite, () => {
    const s = window.__spiel; s.einstellungen.hinweise = false; s.ui.verbergeHinweis(); s.pferd.verhalten.zustand.an = false; s.setzePferd(60, 60, 0, false);
    s.wirkung.setzeAn(false); document.body.classList.add('fotomodus');
    window.T = {
      jahr(f, uhr) { const J = s.CONFIG.jahr, h = uhr + 24; J.startAnteil = (((f - (h - s.CONFIG.zeit.startStunde) / (4 * J.jahreszeitStunden)) % 1) + 1) % 1; s.tageslauf.zustand.versatz = 0; s.tageslauf.setzeStunden(h); s.jahr.aktualisiere(); s.wetter.aktualisiere(0, 0); s.setzeUmweltSofort(); return s.jahr.werte.jahreszeit; },
      wetter(art, werte = {}) { const w = s.wetter.zustand; s.wetter.halteFest(art); Object.assign(w, s.CONFIG.wetter.lagen[art], { name: s.CONFIG.wetter.lagen[art].name, bodenNass: 0, matsch: 0, schneedecke: 0, eis: 0 }, werte); s.wetter.aktualisiere(0, 0); Object.assign(w, werte); s.setzeUmweltSofort(); },
      blick(x, zz, zx, zz2, neigung = 0) { const g = Math.atan2(zx - x, zz2 - zz); s.setzeFigur(x, zz, g); s.kam.zustand.gier = g; s.kam.zustand.neigung = neigung; s.simuliere(0.3); },
      optik() { return { ...s.erweiterungen.dorfoptik.zustand, stufe: s.qualitaet.zustand.stufe, texturenAn: s.medien.zustand.texturenAn }; },
      // sichtbare Netze der Dorfgruppe (jedes ist ein Zeichenaufruf)
      aufrufe() { let n = 0; for (const name of ['dorf', 'dorf-flur']) { const g = s.szene.getObjectByName(name); if (g) g.traverseVisible((o) => { if (o.isMesh) n++; }); } return n; },
      // Bildpunkt eines Punkts der Welt (Anteile der Bildfläche) oder null, wenn er nicht im Bild liegt
      bildpunkt(x, y, zz) { const v = new s.kam.kamera.position.constructor(x, y, zz).project(s.kam.kamera); return v.z < 1 && Math.abs(v.x) < 0.95 && Math.abs(v.y) < 0.95 ? [(v.x + 1) / 2, (1 - v.y) / 2] : null; },
    };
    window.T.jahr(0.55, 13); window.T.wetter('sonne');
  });
  const bilder = async (n = 3) => {
    await z(seite, () => { window.__b = 0; const f = () => { window.__b++; requestAnimationFrame(f); }; requestAnimationFrame(f); });
    await seite.waitForFunction(() => window.__spiel.medien.zustand.offen === 0, null, { timeout: 60000 }).catch(() => {});
    await seite.waitForFunction((k) => window.__b >= k, n, { timeout: 120000 });
  };
  // mittlere Farbe um einen Bildpunkt (Anteile der Bildfläche)
  const farbe = (p, r = 0.012) => z(seite, ([p, r]) => new Promise((fertig) => requestAnimationFrame(() => {
    const l = document.querySelector('#leinwand'), c = document.createElement('canvas'); c.width = 300; c.height = 186;
    const k = c.getContext('2d'); k.drawImage(l, 0, 0, 300, 186);
    const b = Math.max(2, Math.round(r * 2 * 300)), d = k.getImageData(Math.round(p[0] * 300 - b / 2), Math.round(p[1] * 186 - b / 2), b, b).data;
    const m = [0, 0, 0]; for (let i = 0; i < d.length; i += 4) { m[0] += d[i]; m[1] += d[i + 1]; m[2] += d[i + 2]; }
    fertig(m.map((v) => v / (d.length / 4)));
  })), [p, r]);
  const hell = (f) => (f[0] + f[1] + f[2]) / 3;
  const stufe = async (name) => { await z(seite, (n) => window.__spiel.qualitaet.setzeModus(n), name); await bilder(3); };

  // --- Netz: Texturkoordinaten, Lagen, Formen -----------------------------------------------------------------
  const netz = await z(seite, () => {
    const s = window.__spiel, n = s.dorf.netz, a = n.geometry.attributes.dorfUv, lagen = new Set();
    let geschuetzt = 0;
    for (let i = 0; i < a.count; i++) { lagen.add(Math.round(a.getZ(i))); if (a.getW(i) > 50) geschuetzt++; }
    const haus = (id) => s.dorf.gebaeude.find((g) => g.id === id);
    return {
      attribute: Object.keys(n.geometry.attributes).sort().join(','), ecken: a.count, lagen: [...lagen].sort((p, q) => p - q), geschuetzt,
      loecher: s.dorf.rauchloecher.length, feuer: s.dorf.feuer.length,
      first: s.dorf.gebaeude.map((g) => +(g.first - g.wandH).toFixed(2)), kapelleLaengs: haus('kapelle').firstLaengs,
      ziele: s.dorf.ziele.length, zieleArt: s.dorf.ziele.reduce((m, q) => { m[q.art] = (m[q.art] || 0) + 1; return m; }, {}),
      materialien: [s.dorf.netz.material === s.dorf.materialien.aussen, s.szene.getObjectByName('dorf-innen').material === s.dorf.materialien.innen],
      tueren: (s.szene.getObjectByName('dorf-tueren') || { count: 0 }).count, laeden: (s.szene.getObjectByName('dorf-laeden') || { count: 0 }).count,
    };
  });
  pruefe('Dorfnetz trägt Farben, Texturkoordinaten und Lagen', netz.attribute === 'color,dorfUv,normal,position' && netz.ecken > 3000, `${netz.attribute}; ${netz.ecken} Ecken`);
  // (Etappe M6: Alle Gebäude sind begehbar; Türblätter und Läden liegen in eigenen gemeinsamen Netzen)
  pruefe('Lagen: Lehm, Bohlen, Balken, Stein, Stroh, Schindeln, Flechtwerk kommen vor; Türen und Läden in je einem Netz', [0, 1, 2, 3, 4, 5, 7].every((l) => netz.lagen.includes(l)) && netz.lagen.includes(-1) && netz.tueren >= 6 && netz.laeden >= 12, `${netz.lagen.join(' ')}; ${netz.tueren} Türen, ${netz.laeden} Läden`);
  pruefe('Teile unter Dach sind vor Wetter geschützt, der Rest nicht', netz.geschuetzt > 100 && netz.geschuetzt < netz.ecken * 0.6, `${netz.geschuetzt} von ${netz.ecken}`);
  // (Mega-Auftrag N3: dazu das Pfarrhaus mit Herd und Rauchloch)
  pruefe('Rauchloch im First der Wohnhäuser und der Schmiede (kein Schornstein)', netz.loecher === 8 && netz.feuer === 10, `${netz.loecher} Rauchlöcher, ${netz.feuer} Feuer`);
  pruefe('Dächer mit Firsthöhe; der First der Kirche läuft längs', netz.first.every((h) => h > 1.5 && h < 4.2) && netz.kapelleLaengs === true, netz.first.join(' '));
  pruefe('Außen- und Innennetze haben getrennte Materialien (Wetter nur außen)', netz.materialien.every(Boolean));
  // (feste Ziele des Dorfs; lose Gegenstände kommen mit späteren Etappen hinzu, seit E9 zwei Angeln)
  // (Etappe M6: zehn begehbare Gebäude mit ihren Türen, Läden, Truhen, Betten, Sitzen und Herdfeuern)
  pruefe('Ziele der Interaktion wie erwartet', netz.zieleArt.tuer === 10 && netz.zieleArt.laden === 14 && netz.zieleArt.truhe === 8 && netz.zieleArt.leiter === 2 && netz.zieleArt.sitz === 34 && netz.zieleArt.bett === 7 && netz.zieleArt.brunnen === 1 && netz.zieleArt.feuer === 10 && netz.zieleArt.sache >= 16, JSON.stringify(netz.zieleArt));

  // --- Grafikstufen ---------------------------------------------------------------------------------------
  await z(seite, () => window.T.blick(-22, 131, -25, 100, -0.08));
  await stufe('mittel');
  await seite.waitForFunction(() => window.T.optik().texturen, null, { timeout: 60000 }).catch(() => {});
  const mittel = await z(seite, () => ({ ...window.T.optik(), aufrufe: window.T.aufrufe(), gpu: window.__spiel.renderer.info.memory.textures }));
  pruefe('„mittel“: Feldtextur mit zwölf Lagen von 512 Bildpunkten, beide Materialien nutzen sie', mittel.texturen && mittel.kante === 512 && mittel.lagen === 12 && mittel.material.every(Boolean), JSON.stringify(mittel));
  pruefe('Zeichenaufrufe im Dorf höchstens 20 % über dem Stand vor der Etappe (samt Zuwachs aus M5 und M6)', mittel.aufrufe <= (AUFRUFE_VORHER + ZUWACHS) * 1.2, `${mittel.aufrufe} (vorher ${AUFRUFE_VORHER}, Zuwachs ${ZUWACHS})`);
  await seite.screenshot({ path: `${AUFNAHMEN}/x-dorf-mittel.png` });
  await stufe('einfach');
  const einfach = await z(seite, () => ({ ...window.T.optik(), aufrufe: window.T.aufrufe(), gpu: window.__spiel.renderer.info.memory.textures }));
  pruefe('„einfach“: keine Feldtextur, Materialien ohne Textur', !einfach.texturen && !einfach.texturenAn && einfach.material.every((m) => !m), JSON.stringify(einfach));
  // (Etappe M5: die Kurbel des Brunnens dreht sich als eigenes Netz: ein Aufruf mehr)
  pruefe('„einfach“: nicht mehr Zeichenaufrufe im Dorf als vor der Etappe (samt Zuwachs aus M5 und M6)', einfach.aufrufe <= AUFRUFE_VORHER + ZUWACHS, `${einfach.aufrufe}`);
  await seite.screenshot({ path: `${AUFNAHMEN}/x-dorf-einfach.png` });
  await stufe('niedrig');
  await seite.waitForFunction(() => window.T.optik().texturen, null, { timeout: 60000 }).catch(() => {});
  const niedrig = await z(seite, () => window.T.optik());
  pruefe('„niedrig“: Feldtextur in halber Größe', niedrig.texturen && niedrig.kante === 256, JSON.stringify(niedrig));
  await stufe('hoch');
  await seite.waitForFunction(() => window.T.optik().kante === 512, null, { timeout: 60000 }).catch(() => {});
  const hoch = await z(seite, () => window.T.optik());
  pruefe('Wechsel der Stufe zur Laufzeit: „hoch“ wieder mit voller Feldtextur', hoch.texturen && hoch.kante === 512, JSON.stringify(hoch));
  await stufe('mittel');
  await seite.waitForFunction(() => window.T.optik().kante === 512, null, { timeout: 60000 }).catch(() => {});

  // --- Wetter: Schnee auf dem Dach, nasse Wand ------------------------------------------------------------------
  // Blick von Norden auf das Wohnhaus an der Gasse: ein Punkt auf der Dachfläche, einer auf der Wand
  await z(seite, () => {
    const s = window.__spiel, g = s.dorf.gebaeude.find((q) => q.id === 'wohnhaus2');
    if (s.kam.zustand.modus !== 'ego') s.aktion('perspektive');
    window.T.blick(-25, 72, g.wx, g.wz, 0.05);
  });
  await bilder(3);
  const punkte = await z(seite, () => {
    const s = window.__spiel, g = s.dorf.gebaeude.find((q) => q.id === 'wohnhaus2');
    s.kam.kamera.updateMatrixWorld(true);
    // Dachfläche der Türseite (lokal +z) auf halber Höhe der Dachhaut; Wand der Türseite auf 1,4 m Höhe
    const d = s.dorf.welt(g, -1.5, g.t / 4 + 0.2), w = s.dorf.welt(g, -1.6, g.t / 2 + 0.02);
    return { dach: window.T.bildpunkt(d.x, g.y0 + g.wandH + (g.first - g.wandH) * 0.5, d.z), wand: window.T.bildpunkt(w.x, g.y0 + 1.4, w.z) };
  });
  pruefe('Dach und Wand des Wohnhauses liegen im Bild', punkte.dach && punkte.wand, JSON.stringify(punkte));
  if (punkte.dach && punkte.wand) {
    await bilder(3);
    const dach0 = await farbe(punkte.dach), wand0 = await farbe(punkte.wand);
    await z(seite, () => window.T.wetter('sonne', { schneedecke: 0.9 })); await bilder(3);
    const dach1 = await farbe(punkte.dach), wand1 = await farbe(punkte.wand);
    await seite.screenshot({ path: `${AUFNAHMEN}/x-dorf-schnee.png` });
    pruefe('Schnee liegt auf dem Dach (deutlich heller, nicht mehr strohgelb)', hell(dach1) > hell(dach0) + 30 && dach1[2] >= dach1[0] - 4, `${dach0.map(Math.round)} → ${dach1.map(Math.round)}`);
    pruefe('Die Wand bleibt ohne Schnee', Math.abs(hell(wand1) - hell(wand0)) < 30, `${wand0.map(Math.round)} → ${wand1.map(Math.round)}`);
    await z(seite, () => window.T.wetter('sonne', { bodenNass: 0.95 })); await bilder(3);
    const dach2 = await farbe(punkte.dach), wand2 = await farbe(punkte.wand);
    pruefe('Nässe dunkelt Dach und Wand ab', hell(dach2) < hell(dach0) - 8 && hell(wand2) < hell(wand0) - 3, `Dach ${Math.round(hell(dach0))} → ${Math.round(hell(dach2))}, Wand ${Math.round(hell(wand0))} → ${Math.round(hell(wand2))}`);
    await z(seite, () => window.T.wetter('sonne'));
  }
  await z(seite, () => { const s = window.__spiel; if (s.kam.zustand.modus === 'ego') s.aktion('perspektive'); });
  // --- Hof und Flur ---------------------------------------------------------------------------------------
  const hof = await z(seite, () => {
    const s = window.__spiel, arten = s.DORF.aussen.reduce((m, o) => { m[o.art] = (m[o.art] || 0) + 1; return m; }, {});
    const F = s.erweiterungen.dorfflur.zustand, G = s.gelaende, fl = s.WELT.flaechen.find((f) => f.id === 'flur');
    const baeume = s.wald.baeume.filter((b) => Math.abs(b.x - fl.x) < fl.halb[0] && Math.abs(b.z - fl.z) < fl.halb[1]).length;
    return { arten, F, untergrund: G.untergrund(fl.x, fl.z), daneben: G.untergrund(fl.x, fl.z - fl.halb[1] - 3), baeume, netze: s.szene.getObjectByName('dorf-flur').children.map((n) => n.name).join(',') };
  });
  pruefe('Hof: Krautgarten, Bienenkörbe, Heu- und Dunghaufen, Backofen, Karren, Trog, Anbindebalken', ['garten', 'bienen', 'dung', 'backofen', 'karren', 'trog', 'anbinde'].every((a) => hof.arten[a] === 1) && hof.arten.heuhaufen === 2, JSON.stringify(hof.arten));
  pruefe('Flur: elf Streifen (Winterfrucht, Sommerfrucht, Brache), weiche Erde ohne Bäume, daneben Wiese',
    hof.F.streifen.length === 11 && ['winterung', 'sommerung', 'brache'].every((a) => hof.F.streifen.includes(a)) && hof.untergrund === 'ufer' && hof.daneben === 'gras' && hof.baeume === 0, `${hof.F.streifen.join(' ')}; ${hof.untergrund}/${hof.daneben}; ${hof.baeume} Bäume`);
  // (Etappe M6: dazu der Flechtzaun und die Garbenhocken der Ernte)
  // (Mega-Auftrag N4: dazu je ein Netz für die Deckfläche und die Büschel um die Kamera)
  pruefe('Flur: je ein Netz für Boden, Deckfläche, Büschel, Zaun, Garbenhocken und Halme (auf „mittel“ 1300 Karten)', hof.netze === 'flur-boden,flur-decke,flur-buesche,flur-zaun,flur-hocken,flur-halme' && hof.F.halme === 1300 && hof.F.textur, `${hof.netze}; ${hof.F.halme}`);
  const rot = (h) => (h >> 16) & 255, gruen = (h) => (h >> 8) & 255, blau = (h) => h & 255;
  const lauf = {}, bild = {};
  await z(seite, () => { const s = window.__spiel; if (s.kam.zustand.modus !== 'ego') s.aktion('perspektive'); window.T.blick(-40, 165, -10, 185, -0.2); });
  for (const [name, f] of [['fruehling', 0.3], ['sommer', 0.55], ['herbst', 0.72], ['winter', 0.03]]) {
    await z(seite, (f) => window.T.jahr(f, 13), f); await bilder(3);
    lauf[name] = await z(seite, () => window.__spiel.erweiterungen.dorfflur.zustand.arten);
    bild[name] = await farbe([0.3, 0.85], 0.05);
    if (name === 'sommer') await seite.screenshot({ path: `${AUFNAHMEN}/x-dorf-flur-sommer.png` });
  }
  const so = lauf.sommer.sommerung, fr = lauf.fruehling.sommerung, he = lauf.herbst.sommerung;
  // (Etappe M6: Jahreslauf nach Vorgabe: im Frühling Keimlinge, im Sommer hohes grünes Getreide, im Herbst reifes Korn,
  // kurz vor dem Winter geerntet, im Winter kahle Erde; vorher war das Korn im Sommer gelb und im Herbst schon Stoppel)
  pruefe('Äcker im Jahreslauf: im Frühjahr kleine grüne Pflänzchen', fr.hoehe > 0.03 && fr.hoehe < 0.3 && gruen(fr.halm) > rot(fr.halm), JSON.stringify(fr));
  pruefe('… im Sommer hohes grünes Getreide', so.hoehe > 0.6 && gruen(so.halm) > rot(so.halm) && lauf.sommer.winterung.hoehe > 0.8, JSON.stringify(so));
  pruefe('… im Herbst reifes gelbes Korn', he.hoehe > 0.8 && rot(he.halm) > gruen(he.halm) && rot(he.halm) > blau(he.halm) * 2 && he.deckung > 0.3, JSON.stringify(he));
  pruefe('… im Winter kahle Erde: keine Halme; die Brache trägt nie Halme',
    lauf.winter.sommerung.hoehe === 0 && lauf.winter.winterung.hoehe === 0 && Object.values(lauf).every((l) => l.brache.hoehe === 0), JSON.stringify(lauf.winter));
  pruefe('Das Bild folgt: im Frühjahr und Sommer grün, im Herbst gelb', bild.fruehling[1] > bild.fruehling[0] && bild.sommer[1] > bild.sommer[0] && bild.herbst[0] > bild.herbst[2] + 50 && bild.herbst[0] >= bild.herbst[1] - 10, `Frühjahr ${bild.fruehling.map(Math.round)}, Sommer ${bild.sommer.map(Math.round)}, Herbst ${bild.herbst.map(Math.round)}`);
  await z(seite, () => { const s = window.__spiel; if (s.kam.zustand.modus === 'ego') s.aktion('perspektive'); window.T.jahr(0.55, 13); });
  await stufe('einfach');
  const flurEinfach = await z(seite, () => window.__spiel.erweiterungen.dorfflur.zustand);
  pruefe('„einfach“: Äcker ohne Halme und ohne Textur', flurEinfach.halme === 0 && !flurEinfach.textur, `${flurEinfach.halme}`);
  await stufe('mittel');
  // --- Innenräume und nächtlicher Schein -----------------------------------------------------------------
  const innen = await z(seite, () => {
    const s = window.__spiel, arten = {};
    for (const g of s.DORF.gebaeude) for (const m of g.moebel || []) arten[m.art] = (arten[m.art] || 0) + 1;
    const netze = []; s.dorf.gruppe.traverse((o) => { if (o.name === 'dorf-innen') netze.push(o.geometry.attributes.position.count); });
    const tags = window.T.optik();
    window.T.jahr(0.55, 24);
    return { arten, netze, tags };
  });
  // (Etappe M6: alle Wohnhäuser, Scheune, Stall und Kirche mit Innenraum; nur die offene Schmiede nicht)
  pruefe('Innenräume: Regalbrett, Kienspanhalter und Kräuter in den Wohnhäusern, je Gebäude ein Netz', innen.arten.regal >= 6 && innen.arten.kienspan >= 6 && innen.arten.kraeuter >= 6 && innen.netze.length === 10 && innen.netze.every((n) => n > 1000), `${JSON.stringify(innen.arten)}; ${innen.netze}`);
  await bilder(3);
  const nacht = await z(seite, () => ({ ...window.T.optik(), aufrufe: window.T.aufrufe() }));
  pruefe('Nachts scheint es aus Türritzen und Rauchlöchern, am Tag nicht', !innen.tags.scheinSichtbar && innen.tags.schein === 0 && nacht.scheinSichtbar && nacht.schein > 0.9, `Tag ${innen.tags.schein}, Nacht ${nacht.schein}`);
  pruefe('Zeichenaufrufe im Dorf bleiben auch nachts im Rahmen', nacht.aufrufe <= (AUFRUFE_VORHER + ZUWACHS) * 1.2, `${nacht.aufrufe}`);
  await z(seite, () => window.T.blick(-25, 78, -14, 82, 0.02)); await bilder(3);
  await seite.screenshot({ path: `${AUFNAHMEN}/x-dorf-nacht.png` });
  await stufe('einfach');
  const nachtEinfach = await z(seite, () => window.T.optik());
  pruefe('„einfach“: kein nächtlicher Schein', !nachtEinfach.scheinSichtbar && nachtEinfach.schein === 0);
  await stufe('mittel');
  await z(seite, () => window.T.jahr(0.55, 13));


  pruefe('keine Konsolenfehler', fehler.length === 0, fehler.slice(0, 3).join(' | '));
  await browser.close();
} catch (f) { abbruch = f; console.log(`ABBRUCH: ${f && f.stack || f}`); } finally { server.kill(); }

const gescheitert = ergebnisse.filter((e) => !e.ok);
console.log(`\n${ergebnisse.length - gescheitert.length} von ${ergebnisse.length} Prüfungen bestanden.`);
if (abbruch || gescheitert.length) process.exit(1);
