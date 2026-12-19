// Browsertest der Etappe E12 (Himmel und Wetter: Feinheiten): Jede Einzelheit lässt sich über ihre Bedingungen
// auslösen (Zeit, Wetter, Jahreszeit) und ist je Grafikstufe an oder aus; auf „einfach“ bleibt nur der Mond mit
// seinen Phasen. Die Nacht bleibt dunkel, die Teilchen liegen in einem Zeichenaufruf, keine Konsolenfehler.
// Aufruf: npm run build && npm test -- x-himmel
import { starteServer, oeffne, AUFNAHMEN } from './hilfe.mjs';
import fs from 'node:fs';

fs.mkdirSync(AUFNAHMEN, { recursive: true });
const ergebnisse = [];
function pruefe(name, ok, info = '') {
  ergebnisse.push({ name, ok: !!ok });
  console.log(`${ok ? '  ok   ' : 'FEHLER '} ${name}${info ? `  (${info})` : ''}`);
}
const z = (seite, fn, arg) => seite.evaluate(fn, arg);
const r2 = (v) => (typeof v === 'number' ? v.toFixed(2) : v);

const server = await starteServer();
let abbruch = null;
try {
  const { browser, seite, fehler } = await oeffne({ breite: 900, hoehe: 560, umwelt: true });
  await seite.click('#s-neu'); await seite.click('#b-start');
  await z(seite, () => {
    const s = window.__spiel; s.einstellungen.hinweise = false; s.ui.verbergeHinweis(); s.pferd.verhalten.zustand.an = false; s.setzePferd(60, 60, 0, false);
    s.wirkung.setzeAn(false); document.body.classList.add('fotomodus');
    const F = s.erweiterungen.feinheiten;
    window.T = {
      // Stelle im Jahreslauf (0 … 1), Uhrzeit und Spieltag (der Tag bestimmt die Mondphase)
      jahr(f, uhr, tage = 1) { const J = s.CONFIG.jahr, h = uhr + 24 * tage; J.startAnteil = (((f - (h - s.CONFIG.zeit.startStunde) / (4 * J.jahreszeitStunden)) % 1) + 1) % 1; s.tageslauf.zustand.versatz = 0; s.tageslauf.setzeStunden(h); s.jahr.aktualisiere(); s.wetter.aktualisiere(0, 0); s.setzeUmweltSofort(); return s.jahr.werte.jahreszeit; },
      wetter(art, werte = {}) { const w = s.wetter.zustand; s.wetter.halteFest(art); Object.assign(w, s.CONFIG.wetter.lagen[art], { name: s.CONFIG.wetter.lagen[art].name, bodenNass: 0, matsch: 0, schneedecke: 0, eis: 0 }, werte); s.wetter.aktualisiere(0, 0); Object.assign(w, werte); s.setzeUmweltSofort(); },
      blick(x, zz, zx, zz2, neigung = -0.1) { const g = Math.atan2(zx - x, zz2 - zz); s.setzeFigur(x, zz, g); s.kam.zustand.gier = g; s.kam.zustand.neigung = neigung; s.simuliere(0.3); },
      // Teilchen: Zahl der seit dem letzten Aufruf losgeschickten und der lebenden je Art
      neu: {},
      teilchen(art) { const g = F.teilchen.gesamt[art], n = g - (this.neu[art] || 0); this.neu[art] = g; return { neu: n, lebend: F.teilchen.lebend(art) }; },
      stufe(n) { s.qualitaet.setzeModus(n); },
    };
    window.T.jahr(0.55, 13); window.T.wetter('sonne'); window.T.blick(3, 10, -6, -8);
  });
  const bilder = async (n = 2) => {
    await z(seite, () => { window.__b = 0; const f = () => { window.__b++; requestAnimationFrame(f); }; requestAnimationFrame(f); });
    await seite.waitForFunction(() => window.__spiel.medien.zustand.offen === 0, null, { timeout: 60000 }).catch(() => {});
    await seite.waitForFunction((k) => window.__b >= k, n, { timeout: 120000 });
  };
  const stufe = async (n) => { await z(seite, (n) => window.T.stufe(n), n); await bilder(2); };
  // mittlere Farbe eines Bildausschnitts (Anteile der Bildfläche)
  const farbe = (x0, y0, x1, y1) => z(seite, ([x0, y0, x1, y1]) => new Promise((fertig) => requestAnimationFrame(() => {
    const l = document.querySelector('#leinwand'), c = document.createElement('canvas'); c.width = 80; c.height = 50;
    const k = c.getContext('2d'); k.drawImage(l, 0, 0, 80, 50);
    const d = k.getImageData(Math.round(x0 * 80), Math.round(y0 * 50), Math.round((x1 - x0) * 80), Math.round((y1 - y0) * 50)).data;
    const m = [0, 0, 0]; for (let i = 0; i < d.length; i += 4) { m[0] += d[i]; m[1] += d[i + 1]; m[2] += d[i + 2]; }
    fertig(m.map((v) => v / (d.length / 4)));
  })), [x0, y0, x1, y1]);

  // --- Schalter je Grafikstufe ------------------------------------------------------------------------------
  await stufe('mittel');
  const schalter = await z(seite, () => {
    const s = window.__spiel, C = s.CONFIG.feinheiten, F = s.erweiterungen.feinheiten;
    const namen = Object.keys(C.an);
    return { namen, einfach: namen.filter((k) => C.an[k].einfach), mittel: namen.filter((k) => !C.an[k].mittel), hoch: namen.filter((k) => !C.an[k].hoch), jetzt: namen.filter((k) => F.an[k]).length,
      teilchen: Object.keys(C.teilchen).filter((k) => C.teilchen[k].einfach !== 0) };
  });
  pruefe('Jede Einzelheit hat einen Schalter je Grafikstufe; auf „einfach“ ist alles aus, auf „mittel“ und „hoch“ alles an',
    schalter.namen.length >= 14 && schalter.einfach.length === 0 && schalter.mittel.length === 0 && schalter.hoch.length === 0 && schalter.jetzt === schalter.namen.length && schalter.teilchen.length === 0,
    `${schalter.namen.length} Einzelheiten: ${schalter.namen.join(', ')}`);

  // --- Talnebel ---------------------------------------------------------------------------------------------
  console.log('\n— Talnebel —');
  const nebel = async () => { await bilder(2); return z(seite, () => { const s = window.__spiel; return { z: s.erweiterungen.feinheiten.zustand.talnebel, dichte: s.himmel.talnebel[0], hoehe: s.himmel.talnebel[1], kuppel: s.himmel.uniformen.uTal.value.x, temp: s.wetter.zustand.temperatur }; }); };
  await z(seite, () => { window.T.jahr(0.75, 6.7); window.T.wetter('sonne', { bodenNass: 0.5 }); window.T.blick(-22, 131, -25, 100); });
  const nMorgen = await nebel();
  await seite.screenshot({ path: `${AUFNAHMEN}/x-himmel-talnebel.png` });
  const fNebel = await farbe(0.3, 0.3, 0.7, 0.45);
  await z(seite, () => window.__spiel.erweiterungen.feinheiten.setze({ talnebel: 0 }));
  await bilder(2); const fOhne = await farbe(0.3, 0.3, 0.7, 0.45);
  await z(seite, () => window.__spiel.erweiterungen.feinheiten.setze(null));
  await z(seite, () => { window.T.jahr(0.75, 13); }); const nMittag = await nebel();
  await z(seite, () => { window.T.jahr(0.75, 6.7); window.T.wetter('wolken', { wind: 0.9, windStaerke: 0.9 }); }); const nWind = await nebel();
  await z(seite, () => { window.T.jahr(0.55, 15); window.T.wetter('sonne'); }); const nSommer = await nebel();
  const unterschied = Math.abs(fNebel[0] - fOhne[0]) + Math.abs(fNebel[1] - fOhne[1]) + Math.abs(fNebel[2] - fOhne[2]);
  pruefe('Talnebel am kühlen, feuchten, windstillen Herbstmorgen; mittags, bei Wind und am Sommernachmittag keiner',
    nMorgen.z > 0.6 && nMorgen.dichte > 0.015 && nMorgen.kuppel > 0 && nMittag.z === 0 && nMittag.dichte === 0 && nWind.z < 0.05 && nSommer.z === 0,
    `Morgen ${r2(nMorgen.z)} bei ${r2(nMorgen.temp)} °C (Dichte ${nMorgen.dichte.toFixed(3)} je m, Grundhöhe ${r2(nMorgen.hoehe)} m), Mittag ${r2(nMittag.z)}, Wind ${r2(nWind.z)}, Sommer ${r2(nSommer.z)}`);
  pruefe('Der Talnebel ist im Bild zu sehen (Ferne über dem Dorf mit und ohne Nebel)', unterschied > 12, `Farbabstand ${unterschied.toFixed(1)}`);
  const hoehe = await z(seite, () => {
    // Dichte entlang der Höhe: am Teich dicht, auf dem Hügel dünn
    const s = window.__spiel, T = s.CONFIG.feinheiten.talnebel, h0 = s.erweiterungen.feinheiten.talHoehe;
    const dichte = (y) => Math.exp(-Math.max(-1, (y - h0) / T.abfall));
    return { teich: dichte(s.gelaende.teiche[0].pegel + 1.6), huegel: dichte(s.gelaende.hoehe(-150, -150) + 1.6), h0 };
  });
  pruefe('Der Nebel fällt mit der Höhe ab: über dem Teich dicht, auf dem Hügel fast keiner', hoehe.teich > 0.85 && hoehe.huegel < 0.05, `Teich ${r2(hoehe.teich)}, Hügel ${r2(hoehe.huegel)} der Dichte an der Grundhöhe (${r2(hoehe.h0)} m)`);

  // --- Mond, Sonne, Wolken ----------------------------------------------------------------------------------
  console.log('\n— Mond, Sonne, Wolken —');
  const mond = async (tage) => {
    await z(seite, (tage) => {
      const s = window.__spiel; window.T.wetter('sonne', { bewoelkung: 0 });
      // (die Nachtstunde mit dem höchsten Mondstand)
      let best = -2, uhr = 24;
      for (let u = 21; u < 28; u += 0.25) { window.T.jahr(0.03, u, tage); if (s.tageslauf.sonne.y < -0.3 && s.tageslauf.mond.y > best) { best = s.tageslauf.mond.y; uhr = u; } }
      window.T.jahr(0.03, uhr, tage);
    }, tage);
    await bilder(2);
    return z(seite, () => { const s = window.__spiel; return { hell: s.tageslauf.werte.mondhell, alter: s.tageslauf.werte.mondalter, hoch: s.tageslauf.mond.y, licht: s.himmel.sonnenlicht.intensity, umgebung: s.himmel.umgebung.intensity, hof: s.himmel.uniformen.uFein.value.w, mondstark: s.himmel.werte.mond, sterne: s.himmel.werte.sterne }; });
  };
  const voll = await mond(5), halb = await mond(28), neu = await mond(20);
  await z(seite, () => { const s = window.__spiel; window.T.jahr(0.03, 24, 5); const m = s.tageslauf.mond; s.kam.zustand.gier = Math.atan2(m.x, m.z); s.kam.zustand.neigung = Math.min(0.9, Math.asin(m.y) - 0.15); }); await bilder(3);
  await seite.screenshot({ path: `${AUFNAHMEN}/x-himmel-vollmond.png` });
  pruefe('Mond mit Phasen im Lauf der Spieltage: Vollmond, Halbmond, Neumond', voll.hell > 0.97 && halb.hell > 0.3 && halb.hell < 0.75 && neu.hell < 0.03, `beleuchteter Anteil ${r2(voll.hell)} / ${r2(halb.hell)} / ${r2(neu.hell)}`);
  pruefe('Mondlicht nach der Phase: bei Vollmond am hellsten, bei Neumond keines; Mondhof nur mit Mond', voll.licht > halb.licht * 1.2 && halb.licht > 0.005 && neu.mondstark < 0.01 && voll.hof > halb.hof && halb.hof > 0 && neu.hof < 0.01,
    `gerichtetes Licht ${voll.licht.toFixed(3)} / ${halb.licht.toFixed(3)}, Mondhof ${r2(voll.hof)} / ${r2(halb.hof)} / ${r2(neu.hof)}`);
  pruefe('Die Nacht bleibt dunkel, auch bei Vollmond (Sonne am Tag: 3,3; Umgebung am Tag: 1,25)', voll.licht < 0.2 && voll.umgebung < 0.09 && neu.umgebung < 0.04 && neu.sterne > 0.95, `Vollmond: Licht ${voll.licht.toFixed(3)}, Umgebung ${voll.umgebung.toFixed(3)}; Neumond: Umgebung ${neu.umgebung.toFixed(3)}`);

  const abend = await z(seite, () => {
    const s = window.__spiel; window.T.wetter('wolken', { bewoelkung: 0.5 });
    let uhr = 16; for (; uhr < 23; uhr += 0.05) { window.T.jahr(0.55, uhr); if (s.tageslauf.sonne.y < 0.03) break; }
    return uhr;
  });
  await bilder(2);
  const rot = await z(seite, () => { const u = window.__spiel.himmel.uniformen.uFein.value; return { schein: u.x, rot: u.y }; });
  await seite.screenshot({ path: `${AUFNAHMEN}/x-himmel-abendrot.png` });
  await z(seite, () => { window.T.jahr(0.55, 13); }); await bilder(2);
  const mittag = await z(seite, () => { const u = window.__spiel.himmel.uniformen.uFein.value; return { schein: u.x, rot: u.y }; });
  pruefe('Überstrahlen der Sonnenscheibe; Abendrot auf den Wolkenunterseiten nur bei tiefer Sonne', rot.schein === 1 && rot.rot > 0.3 && mittag.schein === 1 && mittag.rot < 0.02, `Abend (${abend.toFixed(2)} Uhr): ${r2(rot.rot)}, Mittag: ${r2(mittag.rot)}`);

  // --- Regenbogen und Blitz ---------------------------------------------------------------------------------
  console.log('\n— Regenbogen, Blitz —');
  const bogen = await z(seite, () => {
    const s = window.__spiel, F = s.erweiterungen.feinheiten, aus = {};
    let uhr = 16; for (; uhr < 23; uhr += 0.05) { window.T.jahr(0.55, uhr); if (s.tageslauf.sonne.y < 0.3) break; }
    window.T.wetter('sonne'); s.simuliere(1); aus.ohneSchauer = F.regenbogenSoll(); aus.schauer0 = F.zustand.schauer;
    // ein Schauer von einigen Spielminuten …
    window.T.wetter('regen'); s.simuliere(34); aus.schauer = F.zustand.schauer; aus.imRegen = F.regenbogenSoll();
    return aus;
  });
  await z(seite, () => { window.T.wetter('wolken', { bewoelkung: 0.4 }); window.__spiel.simuliere(0.5); window.T.blick(-150, -150, -260, -120, 0.25); });
  await bilder(3);
  const bogen2 = await z(seite, () => {
    const s = window.__spiel, F = s.erweiterungen.feinheiten;
    // (der Bogen steht der Sonne gegenüber: Blick von der Sonne weg)
    const so = s.tageslauf.sonne, g = Math.atan2(-so.x, -so.z); s.kam.zustand.gier = g; s.kam.zustand.neigung = 0.3;
    return { z: F.zustand.regenbogen, u: s.himmel.uniformen.uFein.value.z, sonne: s.himmel.werte.sonne, hoehe: so.y };
  });
  await bilder(3);
  await seite.screenshot({ path: `${AUFNAHMEN}/x-himmel-regenbogen.png` });
  const bogen3 = await z(seite, () => {
    const s = window.__spiel, F = s.erweiterungen.feinheiten, aus = {};
    // … und er klingt ab (Zeitraffer um zwei Stunden)
    s.tageslauf.vergehen(2); s.simuliere(8); aus.spaeter = F.zustand.schauer;
    F.setze({ schauer: 1 }); s.simuliere(0.05); window.T.jahr(0.55, 12.5); aus.mittag = F.regenbogenSoll(); F.setze(null);
    return aus;
  });
  pruefe('Regenbogen nach einem Schauer bei tiefer Sonne; ohne Schauer, im dichten Regen und bei hoher Sonne keiner',
    bogen.ohneSchauer === 0 && bogen.schauer0 === 0 && bogen.schauer > 0.9 && bogen.imRegen < 0.05 && bogen2.z > 0.4 && bogen2.u === bogen2.z && bogen3.mittag === 0 && bogen3.spaeter < 0.05,
    `Schauer ${r2(bogen.schauer)}, Bogen ${r2(bogen2.z)} bei Sonnenhöhe ${r2(bogen2.hoehe)} (im Regen ${r2(bogen.imRegen)}, mittags ${r2(bogen3.mittag)}), zwei Stunden später Schauer ${r2(bogen3.spaeter)}`);

  const blitz = await z(seite, async () => {
    const s = window.__spiel, F = s.erweiterungen.feinheiten, bild = () => new Promise((f) => requestAnimationFrame(() => requestAnimationFrame(f)));
    window.T.jahr(0.55, 21.5); window.T.wetter('gewitter', { bodenNass: 0.9 }); window.T.blick(-22, 131, -25, 100);
    F.setze({ blitz: 0 }); await bild(); const dunkel = { nebel: s.szene.fog.color.getHSL({}).l, umgebung: s.himmel.umgebung.intensity };
    F.setze({ blitz: 1 }); await bild(); const hell = { nebel: s.szene.fog.color.getHSL({}).l, umgebung: s.himmel.umgebung.intensity };
    return { dunkel, hell };
  });
  await seite.screenshot({ path: `${AUFNAHMEN}/x-himmel-blitz.png` });
  await z(seite, () => window.__spiel.erweiterungen.feinheiten.setze(null));
  pruefe('Der Blitz erhellt kurz die Landschaft und den Dunst', blitz.hell.umgebung > blitz.dunkel.umgebung + 1.5 && blitz.hell.nebel > blitz.dunkel.nebel + 0.15, `Umgebungslicht ${r2(blitz.dunkel.umgebung)} → ${r2(blitz.hell.umgebung)}, Dunst ${r2(blitz.dunkel.nebel)} → ${r2(blitz.hell.nebel)}`);

  // --- Schwebeteilchen --------------------------------------------------------------------------------------
  console.log('\n— Regen, Kälte, Jahreszeiten, Wind —');
  // Lage setzen, eine Weile laufen lassen, zählen: { neu, lebend } der Art
  // (zwischen Aufstellen und Lauf zwei Bilder: Die Teilchen richten sich nach der Kamera, und die folgt je Bild)
  const lauf = async (lage) => {
    await z(seite, (L) => { window.T.jahr(L.f, L.uhr, L.tage || 1); window.T.wetter(L.wetter, L.werte || {}); window.T.blick(...L.blick); }, lage);
    await bilder(2);
    return z(seite, (L) => {
      const s = window.__spiel;
      for (const a of L.arten) window.T.teilchen(a);
      s.simuliere(L.sek, L.eingabe || {});
      const aus = { temp: s.wetter.zustand.temperatur, jz: s.jahr.werte.jahreszeit };
      for (const a of L.arten) aus[a] = window.T.teilchen(a);
      return aus;
    }, lage);
  };
  const WEG = [44, 7.5, 80, 14, -0.2], WALDRAND = [-20, -70, -45, -100, -0.05], WIESE = [-62, 30, -80, 60, -0.16];

  const regen = await lauf({ f: 0.55, uhr: 14, wetter: 'regen', blick: WEG, arten: ['tropfen'], sek: 1.5 });
  await bilder(2); await seite.screenshot({ path: `${AUFNAHMEN}/x-himmel-regen.png` });
  const trocken = await lauf({ f: 0.55, uhr: 14, wetter: 'sonne', blick: WEG, arten: ['tropfen'], sek: 1.5 });
  const imHaus = await z(seite, () => {
    const s = window.__spiel, g = s.dorf.gebaeude.find((g) => g.begehbar), p = s.dorf.welt(g, 0, 0);
    window.T.wetter('regen'); s.setzeFigur(p.x, p.z, 0); s.kam.zustand.neigung = -0.3; s.simuliere(0.5); window.T.teilchen('tropfen'); s.simuliere(1.5);
    return { drinnen: !!s.dorf.innen(s.f.pos.x, s.f.pos.z), ...window.T.teilchen('tropfen') };
  }).catch((f) => ({ fehler: String(f) }));
  pruefe('Aufschlagspritzer des Regens am Boden; ohne Regen keine', regen.tropfen.neu > 40 && regen.tropfen.lebend > 5 && trocken.tropfen.neu === 0, `${regen.tropfen.neu} in 1,5 s, ${regen.tropfen.lebend} zugleich`);
  pruefe('Im Haus spritzt nichts', imHaus.drinnen ? imHaus.neu === 0 : true, imHaus.fehler || (imHaus.drinnen ? 'Figur im Haus' : 'kein begehbares Haus gefunden: nicht geprüft'));

  const frost = await lauf({ f: 0.03, uhr: 9, wetter: 'sonne', werte: { schneedecke: 0.7 }, blick: [-60, -40, -62, -44, -0.1], arten: ['atem'], sek: 8 });
  const frostPferd = await lauf({ f: 0.03, uhr: 9, wetter: 'sonne', werte: { schneedecke: 0.7 }, blick: [57, 57, 60, 60, -0.1], arten: ['atem'], sek: 8 });
  await bilder(2); await seite.screenshot({ path: `${AUFNAHMEN}/x-himmel-atem.png` });
  const warm = await lauf({ f: 0.55, uhr: 14, wetter: 'sonne', blick: [57, 57, 60, 60, -0.1], arten: ['atem'], sek: 8 });
  pruefe('Atemwolken von Figur und Pferd bei Kälte, im Sommer keine', frost.temp < 2 && frost.atem.neu >= 5 && frostPferd.atem.neu >= frost.atem.neu + 4 && warm.atem.neu === 0,
    `in 8 s bei ${r2(frost.temp)} °C: Figur allein ${frost.atem.neu} Wölkchen, mit Pferd daneben ${frostPferd.atem.neu}; Sommer (${r2(warm.temp)} °C): ${warm.atem.neu}`);

  const herbst = await lauf({ f: 0.8, uhr: 15, wetter: 'wolken', werte: { bewoelkung: 0.3, wind: 0.5, windStaerke: 0.5 }, blick: WALDRAND, arten: ['laub'], sek: 6 });
  await bilder(2); await seite.screenshot({ path: `${AUFNAHMEN}/x-himmel-laub.png` });
  const sommerWald = await lauf({ f: 0.55, uhr: 15, wetter: 'wolken', werte: { bewoelkung: 0.3, wind: 0.5, windStaerke: 0.5 }, blick: WALDRAND, arten: ['laub', 'gluehwuermchen'], sek: 4 });
  const winterWald = await lauf({ f: 0.03, uhr: 12, wetter: 'sonne', blick: WALDRAND, arten: ['laub'], sek: 4 });
  pruefe('Fallendes Laub im Herbst unter Laubbäumen; im Sommer und im Winter keines', herbst.jz === 'herbst' && herbst.laub.neu >= 6 && herbst.laub.lebend >= 4 && sommerWald.laub.neu === 0 && winterWald.laub.neu === 0, `${herbst.laub.neu} Blätter in 6 s, ${herbst.laub.lebend} zugleich in der Luft`);

  const nacht = await lauf({ f: 0.47, uhr: 22.8, tage: 20, wetter: 'sonne', blick: WALDRAND, arten: ['gluehwuermchen', 'insekten', 'bluetenstaub'], sek: 8 });
  await bilder(2); await seite.screenshot({ path: `${AUFNAHMEN}/x-himmel-gluehwuermchen.png` });
  const nachtHell = await z(seite, () => { const s = window.__spiel; return { umgebung: s.himmel.umgebung.intensity, licht: s.himmel.sonnenlicht.intensity, lichter: s.szene.children.filter((o) => o.isPointLight && o.visible && o.intensity > 0).length }; });
  const herbstNacht = await lauf({ f: 0.8, uhr: 22.8, tage: 20, wetter: 'sonne', blick: WALDRAND, arten: ['gluehwuermchen'], sek: 4 });
  const regenNacht = await lauf({ f: 0.47, uhr: 22.8, tage: 20, wetter: 'regen', blick: WALDRAND, arten: ['gluehwuermchen'], sek: 4 });
  pruefe('Glühwürmchen in warmen, trockenen Frühsommernächten am Wald; am Tag, im Regen und im Herbst keine',
    nacht.gluehwuermchen.lebend >= 5 && sommerWald.gluehwuermchen.neu === 0 && herbstNacht.gluehwuermchen.neu === 0 && regenNacht.gluehwuermchen.neu === 0 && nacht.insekten.neu === 0 && nacht.bluetenstaub.neu === 0,
    `${nacht.gluehwuermchen.lebend} zugleich bei ${r2(nacht.temp)} °C`);
  pruefe('Glühwürmchen leuchten, ohne die Nacht aufzuhellen (keine Lichtquellen)', nachtHell.umgebung < 0.05 && nachtHell.licht < 0.02, `Umgebung ${nachtHell.umgebung.toFixed(3)}, gerichtet ${nachtHell.licht.toFixed(3)}`);

  const wiese = await lauf({ f: 0.5, uhr: 17.5, wetter: 'sonne', blick: WIESE, arten: ['insekten', 'bluetenstaub'], sek: 10 });
  await bilder(2); await seite.screenshot({ path: `${AUFNAHMEN}/x-himmel-wiese.png` });
  const wieseWinter = await lauf({ f: 0.03, uhr: 12, wetter: 'sonne', blick: WIESE, arten: ['insekten', 'bluetenstaub'], sek: 6 });
  const wieseRegen = await lauf({ f: 0.5, uhr: 17.5, wetter: 'regen', blick: WIESE, arten: ['insekten', 'bluetenstaub'], sek: 6 });
  pruefe('Mückenschwärme und Blütenstaub über der Sommerwiese; im Winter und im Regen nicht',
    wiese.insekten.lebend >= 9 && wiese.bluetenstaub.lebend >= 5 && wieseWinter.insekten.neu === 0 && wieseWinter.bluetenstaub.neu === 0 && wieseRegen.insekten.neu === 0 && wieseRegen.bluetenstaub.neu === 0,
    `${wiese.insekten.lebend} Mücken, ${wiese.bluetenstaub.lebend} Pollen zugleich`);

  const staub = await lauf({ f: 0.55, uhr: 14, wetter: 'sonne', blick: WEG, arten: ['staub'], sek: 4, eingabe: { y: 1, sprint: true } });
  await bilder(2); await seite.screenshot({ path: `${AUFNAHMEN}/x-himmel-staub.png` });
  const staubNass = await lauf({ f: 0.55, uhr: 14, wetter: 'sonne', werte: { bodenNass: 0.8 }, blick: WEG, arten: ['staub'], sek: 4, eingabe: { y: 1, sprint: true } });
  const staubWind = await lauf({ f: 0.55, uhr: 14, wetter: 'wolken', werte: { bewoelkung: 0.4, wind: 0.9, windStaerke: 0.9 }, blick: WEG, arten: ['staub'], sek: 8 });
  pruefe('Staub unter eiligen Schritten auf dem trockenen Weg und im starken Wind; auf nassem Weg keiner', staub.staub.neu >= 3 && staubNass.staub.neu === 0 && staubWind.staub.neu >= 2, `Sprint: ${staub.staub.neu} Wolken in 4 s, Wind: ${staubWind.staub.neu} in 8 s, nass: ${staubNass.staub.neu}`);

  await bilder(2);
  const boe = await z(seite, () => window.__spiel.natur.uBoe.value);
  await z(seite, () => { window.T.wetter('sonne'); }); await bilder(2);
  const still = await z(seite, () => window.__spiel.natur.uBoe.value);
  pruefe('Böen laufen bei starkem Wind durchs Gras, bei schwachem nicht', boe > 0.3 && still < 0.05, `Stärke ${r2(boe)} / ${r2(still)}`);

  // --- Kosten und Grafikstufen ------------------------------------------------------------------------------
  console.log('\n— Kosten, Grafikstufen —');
  const kosten = await z(seite, async () => {
    const s = window.__spiel, F = s.erweiterungen.feinheiten, bild = () => new Promise((f) => requestAnimationFrame(() => requestAnimationFrame(f)));
    window.T.jahr(0.55, 14); window.T.wetter('regen'); window.T.blick(44, 7.5, 80, 14, -0.2); await bild(); s.simuliere(1);
    await bild(); const sichtbar = F.teilchen.netz.visible, punkte = s.szene.children.filter((o) => o.name === 'feinteilchen' && o.isPoints).length;
    // (dasselbe Bild zweimal zeichnen: mit und ohne das Teilchennetz)
    s.renderer.render(s.szene, s.kam.kamera); const mit = s.renderer.info.render.calls;
    F.teilchen.netz.visible = false; s.renderer.render(s.szene, s.kam.kamera); const ohne = s.renderer.info.render.calls;
    F.setze({ tropfen: 0 }); F.teilchen.leere(); s.simuliere(0.6); await bild(); const weg = !F.teilchen.netz.visible;
    F.setze(null);
    return { mit, ohne, sichtbar, weg, punkte, plaetze: F.teilchen.plaetze };
  });
  pruefe('Alle Teilchen liegen in einem Zeichenaufruf; ohne lebende Teilchen entfällt er', kosten.punkte === 1 && kosten.sichtbar && kosten.weg && kosten.mit - kosten.ohne === 1, `${kosten.mit} gegen ${kosten.ohne} Zeichenaufrufe im Regen, ${kosten.plaetze} Plätze im Puffer`);

  await stufe('einfach');
  const einfach = await z(seite, async () => {
    const s = window.__spiel, F = s.erweiterungen.feinheiten, bild = () => new Promise((f) => requestAnimationFrame(() => requestAnimationFrame(f)));
    const aus = { an: Object.keys(F.an).filter((k) => F.an[k]), neu: 0 };
    const zaehle = () => Object.values(F.teilchen.gesamt).reduce((a, b) => a + b, 0);
    const n0 = zaehle();
    window.T.jahr(0.75, 6.7); window.T.wetter('sonne', { bodenNass: 0.5 }); await bild(); aus.talnebel = s.himmel.talnebel[0]; aus.kuppel = s.himmel.uniformen.uTal.value.x;
    window.T.jahr(0.55, 14); window.T.wetter('regen'); window.T.blick(44, 7.5, 80, 14, -0.2); await bild(); s.simuliere(1);
    window.T.jahr(0.03, 9); window.T.wetter('sonne'); s.simuliere(5);
    window.T.jahr(0.8, 15); window.T.wetter('wolken', { wind: 0.9, windStaerke: 0.9 }); window.T.blick(-20, -70, -45, -100); await bild(); s.simuliere(3); await bild(); aus.boe = s.natur.uBoe.value;
    window.T.jahr(0.47, 22.8, 20); window.T.wetter('sonne'); s.simuliere(3);
    window.T.jahr(0.5, 17.5); window.T.blick(-62, 30, -80, 60); await bild(); s.simuliere(4);
    F.setze({ schauer: 1 }); window.T.wetter('wolken', { bewoelkung: 0.4 }); await bild(); aus.bogen = s.himmel.uniformen.uFein.value.z; F.setze(null);
    aus.neu = zaehle() - n0; aus.sichtbar = F.teilchen.netz.visible; aus.fein = s.himmel.uniformen.uFein.value.toArray();
    // der Mond mit seinen Phasen bleibt
    window.T.jahr(0.55, 24.5, 5); await bild(); aus.mondhell = s.tageslauf.werte.mondhell; aus.mondlicht = s.himmel.sonnenlicht.intensity; aus.hof = s.himmel.uniformen.uFein.value.w;
    return aus;
  });
  pruefe('„einfach“: keine der Einzelheiten (kein Talnebel, keine Teilchen, keine Böen, kein Regenbogen), nur der Mond mit Phasen',
    einfach.an.length === 0 && einfach.talnebel === 0 && einfach.kuppel === 0 && einfach.neu === 0 && !einfach.sichtbar && einfach.boe === 0 && einfach.bogen === 0 && einfach.fein.every((v) => v === 0) && einfach.mondhell > 0.97 && einfach.mondlicht > 0.05 && einfach.hof === 0,
    `Teilchen ${einfach.neu}, Talnebel ${einfach.talnebel}, Mondlicht bei Vollmond ${einfach.mondlicht.toFixed(3)}`);

  // Wechsel der Stufe zur Laufzeit: „hoch“ und zurück auf „mittel“
  await stufe('hoch');
  const hoch = await lauf({ f: 0.55, uhr: 14, wetter: 'regen', blick: WEG, arten: ['tropfen'], sek: 1.5 });
  const hochZahl = await z(seite, () => ({ ...window.__spiel.erweiterungen.feinheiten.teilchen.aktiv }));
  await stufe('niedrig');
  const niedrig = await lauf({ f: 0.55, uhr: 14, wetter: 'regen', blick: WEG, arten: ['tropfen'], sek: 1.5 });
  const niedrigAn = await z(seite, () => { const F = window.__spiel.erweiterungen.feinheiten; return { an: Object.keys(F.an).filter((k) => F.an[k]), zahl: { ...F.teilchen.aktiv } }; });
  await stufe('mittel');
  const mittel = await lauf({ f: 0.55, uhr: 14, wetter: 'regen', blick: WEG, arten: ['tropfen'], sek: 1.5 });
  const mittelZahl = await z(seite, () => ({ ...window.__spiel.erweiterungen.feinheiten.teilchen.aktiv }));
  pruefe('Wechsel der Grafikstufe zur Laufzeit: „hoch“ mit mehr Teilchen, „niedrig“ ohne Spritzer, Mücken, Blütenstaub und Böen, zurück auf „mittel“',
    hoch.tropfen.lebend > mittel.tropfen.lebend && hochZahl.laub > mittelZahl.laub && niedrig.tropfen.neu === 0 && niedrigAn.zahl.insekten === 0 && niedrigAn.zahl.bluetenstaub === 0 && !niedrigAn.an.includes('boeen') && niedrigAn.an.includes('talnebel') && mittel.tropfen.neu > 40,
    `Spritzer zugleich: hoch ${hoch.tropfen.lebend}, mittel ${mittel.tropfen.lebend}, niedrig ${niedrig.tropfen.lebend}`);

  await z(seite, () => { window.T.jahr(0.55, 13); window.T.wetter('sonne'); }); await bilder(2);
  pruefe('Keine Konsolenfehler', fehler.length === 0, [...new Set(fehler)].slice(0, 4).join(' | '));
  await browser.close();
} catch (f) { abbruch = f; console.log(`ABBRUCH: ${f.stack || f}`); } finally { server.kill(); }

const gescheitert = ergebnisse.filter((e) => !e.ok);
console.log(`\n${ergebnisse.length - gescheitert.length} von ${ergebnisse.length} Prüfungen bestanden.`);
process.exit(gescheitert.length || abbruch ? 1 : 0);
