// Zeichenzeit je Bild an einem Messort (Mega-Auftrag 0.8, Hilfsmessung): die Szene wird mit der Spielkamera mehrmals
// gezeichnet und jeweils bis zum Ende der Grafikbefehle gewartet (ein Bildpunkt wird zurückgelesen). Das trennt die Grafiklast von der
// Rechenlast der Spielschleife und schwankt deutlich weniger als die Bildrate. Wahlweise mit ausgeblendeten Teilen.
// Aufruf (nach „npm run build“): [JAHR=0.79] node werkzeuge/zeichenzeit.mjs [Stufen, Komma] [Ort] [Varianten, Komma]
// Varianten: alles, nass, ohneLaub, ohneLaubBoden, ohneLaubBaeume, ohneLaubBlaetter, ohneWege, ohneGras, ohneUnterwuchs, ohneBewohner, ohneBoden, ohneFernWiese, ohneDorf, ohneWald,
// ohneFlur, ohneDecke (Deckfläche und Büschel), ohneBuesche
// (FLURZEIT=3.5: Zeit der Flur setzen, 0 Winterbeginn … 3,5 reifes Korn; Ort „flur“ steht im Wintergetreide)
import { starteServer, oeffne } from '../tests/hilfe.mjs';

const [stufenArg = 'niedrig,mittel,hoch', ortArg = 'dorfmitte', variantenArg = 'alles'] = process.argv.slice(2);
const ORTE = { dorfmitte: [-25, 86, 0], wald: [-40, -88, Math.PI], fluss: [108, 20, Math.PI / 2], dorfleute: [-26, 105, 0], flur: [-38, 160, 0] };
const warte = (ms) => new Promise((r) => setTimeout(r, ms));
const server = await starteServer();
try {
  const { browser, seite } = await oeffne({ breite: 1180, hoehe: 820, ausstattung: 'standard' });
  await seite.click('#s-neu'); await seite.click('#b-start');
  await warte(1500);
  await seite.evaluate(() => { const s = window.__spiel; s.einstellungen.hinweise = false; s.ui.verbergeHinweis(); s.pferd.verhalten.zustand.an = false; s.wetter.setzeSofort('sonne'); s.tageslauf.setzeStunden(24 + 11); });
  // (JAHR=Anteil des Jahres, etwa 0,79 für die Herbstmitte: Jahreszeit für die Messung setzen)
  if (process.env.JAHR) await seite.evaluate((f) => { const s = window.__spiel, J = s.CONFIG.jahr, h = 24 + 11; J.startAnteil = (((f - (h - s.CONFIG.zeit.startStunde) / (4 * J.jahreszeitStunden)) % 1) + 1) % 1; s.tageslauf.zustand.versatz = 0; s.tageslauf.setzeStunden(h); s.jahr.aktualisiere(); s.setzeUmweltSofort(); }, +process.env.JAHR);
  if (process.env.FLURZEIT) await seite.evaluate((t) => { const s = window.__spiel, J = s.CONFIG.jahr, h = 24 + 11, F = s.erweiterungen.dorfflur;
    const setze = (f) => { J.startAnteil = (((f - (h - s.CONFIG.zeit.startStunde) / (4 * J.jahreszeitStunden)) % 1) + 1) % 1; s.tageslauf.zustand.versatz = 0; s.tageslauf.setzeStunden(h); s.jahr.aktualisiere(); s.setzeUmweltSofort(); F.bild(0.016); };
    setze(0.5); const t0 = F.zustand.zeit; setze((((0.5 + (t - t0) / 4) % 1) + 1) % 1); }, +process.env.FLURZEIT);
  const [x, z, g] = ORTE[ortArg];
  for (const st of stufenArg.split(',')) {
    await seite.evaluate(({ st, x, z, g }) => { const s = window.__spiel; s.qualitaet.setzeModus(st); s.setzePferd(x + 40, z + 40, 0, false); s.setzeFigur(x, z, g); s.kam.zustand.modus = 'schulter'; s.kam.zustand.gier = g; s.kam.zustand.neigung = -0.08; }, { st, x, z, g });
    await warte(4000);
    // (im Wechsel: je Runde jede Variante einmal, damit langsame Schwankungen des Rechners alle gleich treffen)
    const erg = await seite.evaluate(({ varianten, runden }) => {
      const s = window.__spiel, sz = s.szene, gl = s.renderer.getContext(), px = new Uint8Array(4);
      let U = null; sz.traverse((o) => { if (!U && o.material && o.material.userData && o.material.userData.uniformen && o.material.userData.uniformen.uBodenFerne) U = o.material.userData.uniformen; });
      const alt = U ? { f: U.uBodenFerne.value.clone(), b: U.uBodenBlumen.value } : null;
      let laubAlt = null, nassAlt = null;
      const AUS = { ohneWege: ['wege'], ohneGras: ['gras'], ohneUnterwuchs: ['unterwuchs'], ohneBewohner: ['bewohner', 'bewohner-personen'], ohneBoden: ['gelaende-gruppe'], ohneDorf: ['dorf'], ohneWald: ['wald-nah', 'wald-fern'],
        ohneFlur: ['dorf-flur'], ohneDecke: ['flur-decke', 'flur-buesche'], ohneBuesche: ['flur-buesche'] };
      const setze = (v, an) => {
        for (const n of AUS[v] || []) { const o = sz.getObjectByName(n); if (o) o.visible = !an; }
        if (v === 'ohneFernWiese' && U) { if (an) { U.uBodenFerne.value.set(1e5, 2e5, 1e5, 2e5); U.uBodenBlumen.value = 0; } else { U.uBodenFerne.value.copy(alt.f); U.uBodenBlumen.value = alt.b; } }
        // (Mega-Auftrag N1: Laubschicht im Boden und liegende Blätter aus)
        if ((v === 'ohneLaub' || v === 'ohneLaubBoden') && U && U.uLaubZahl) {
          if (an) { laubAlt = [U.uLaubZahl.value, U.uLaubBoden.value]; U.uLaubZahl.value = 0; U.uLaubBoden.value = 0; } else if (laubAlt) { U.uLaubZahl.value = laubAlt[0]; U.uLaubBoden.value = laubAlt[1]; }
        }
        // (Mega-Auftrag N2: Boden voll nass mit Matsch, Starkregen und Pfützen)
        if ((v === 'nassOhneRegen' || v === 'nassOhnePfuetzen' || v === 'nassOhneMatsch') && U && U.uBodenNass) {
          if (an) { nassAlt = ['uBodenNass', 'uBodenMatsch', 'uBodenStark', 'uBodenRegen', 'uBodenPfuetzeAn'].map((k) => U[k].value); U.uBodenNass.value = 1; U.uBodenMatsch.value = v === 'nassOhneMatsch' ? 0 : 0.9; U.uBodenStark.value = v === 'nassOhneRegen' ? 0 : 1; U.uBodenRegen.value = 0; U.uBodenPfuetzeAn.value = v === 'nassOhnePfuetzen' || v === 'nassOhneMatsch' ? 0 : 1; }
          else if (nassAlt) ['uBodenNass', 'uBodenMatsch', 'uBodenStark', 'uBodenRegen', 'uBodenPfuetzeAn'].forEach((k, i) => { U[k].value = nassAlt[i]; });
        }
        if (v === 'nass' && U && U.uBodenNass) {
          if (an) { nassAlt = ['uBodenNass', 'uBodenMatsch', 'uBodenStark', 'uBodenRegen', 'uBodenPfuetzeAn'].map((k) => U[k].value); U.uBodenNass.value = 1; U.uBodenMatsch.value = 0.9; U.uBodenStark.value = 1; U.uBodenRegen.value = 1; U.uBodenPfuetzeAn.value = 1; }
          else if (nassAlt) ['uBodenNass', 'uBodenMatsch', 'uBodenStark', 'uBodenRegen', 'uBodenPfuetzeAn'].forEach((k, i) => { U[k].value = nassAlt[i]; });
        }
        if (v === 'ohneLaubBaeume' && U && U.uLaubZahl) { if (an) { laubAlt = [U.uLaubZahl.value, U.uLaubBoden.value]; U.uLaubZahl.value = 0; } else if (laubAlt) U.uLaubZahl.value = laubAlt[0]; }
        if (v === 'ohneLaub' || v === 'ohneLaubBlaetter') { const n = sz.getObjectByName('laubschicht'); if (n) n.visible = !an && n.count > 0; }
      };
      const zeichne = () => { const t0 = performance.now(); s.renderer.render(sz, s.kam.kamera); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); return performance.now() - t0; };
      const t = Object.fromEntries(varianten.map((v) => [v, []]));
      for (const v of varianten) { setze(v, true); zeichne(); setze(v, false); }
      for (let r = 0; r < runden; r++) for (const v of varianten) { setze(v, true); t[v].push(zeichne()); setze(v, false); }
      const median = (a) => { const b = [...a].sort((p, q) => p - q); return b[b.length >> 1]; };
      return Object.fromEntries(varianten.map((v) => [v, median(t[v])]));
    }, { varianten: variantenArg.split(','), runden: +(process.env.RUNDEN || 9) });
    const zeile = Object.entries(erg).map(([v, ms]) => `${v} ${ms.toFixed(0)} ms`);
    console.log(`${ortArg} ${st.padEnd(8)} ${zeile.join(' | ')}`);
  }
  await browser.close();
} finally { server.kill(); }
