// Browsertest der Etappe M2 (Robustheit auf dem iPad): verlorener und zurückgekehrter Grafikkontext (Fernstufe des
// Walds neu gezeichnet, Meldung „Neu laden“, wenn er nicht zurückkehrt), Ton nach Unterbrechung („suspended“ und
// „interrupted“, Wiedergabe-Sitzung trotz Stummschalter), Tipp zum Home-Bildschirm, Automatik der Grafikstufe
// (Startstufe auf Berührungsgeräten, kein Abstufen nach einem einzelnen Ruckler, Hochstufen, gedrosselte Bildrate im
// Stromsparmodus, feinere Pixel auf „niedrig“ bei doppelter Pixeldichte), Sicherheitsabstand der Sprechblase und des
// Auswahlfelds, Seitenbreiten ohne :has(), Pergament aus Bildkacheln, Ladeanzeige mit Fortschritt und Startzeiten,
// keine Aufrufe von Math.hypot mehr im Quelltext.
// Aufruf: npm run build && TEST_OHNE_BAU=1 node tests/x-robustheit.mjs
import { starteServer, oeffne, warte, AUFNAHMEN, ADRESSE } from './hilfe.mjs';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import fs from 'node:fs';
import path from 'node:path';

const { chromium } = createRequire(import.meta.url)('playwright');
const WURZEL = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
fs.mkdirSync(AUFNAHMEN, { recursive: true });
const ergebnisse = [];
function pruefe(name, ok, info = '') {
  ergebnisse.push({ name, ok: !!ok });
  console.log(`${ok ? '  ok   ' : 'FEHLER '} ${name}${info ? `  (${info})` : ''}`);
}
const z = (seite, fn, arg) => seite.evaluate(fn, arg);
const bis = async (seite, fn, arg, ms = 8000) => seite.waitForFunction(fn, arg, { timeout: ms }).then(() => true, () => false);
// (Texte des Startbildschirms mitschreiben, solange er aufgebaut wird)
const MITSCHRIFT = () => {
  window.__ladetexte = [];
  new MutationObserver(() => {
    const t = document.getElementById('start-text');
    if (t && window.__ladetexte[window.__ladetexte.length - 1] !== t.textContent) window.__ladetexte.push(t.textContent);
  }).observe(document, { subtree: true, childList: true, characterData: true });
};

// ------------------------------------------------------------------ Quelltext (ohne Browser)
console.log('\n— Quelltext —');
{
  const funde = [];
  const geh = (d) => { for (const n of fs.readdirSync(d, { withFileTypes: true })) { const p = path.join(d, n.name); if (n.isDirectory()) geh(p); else if (/\.(js|css)$/.test(n.name)) { const s = fs.readFileSync(p, 'utf8'); if (/Math\.hypot\(/.test(s)) funde.push(`${path.relative(WURZEL, p)}: Math.hypot`); if (/\.css$/.test(n.name) && /:has\(/.test(s)) funde.push(`${path.relative(WURZEL, p)}: :has()`); } } };
  geh(path.join(WURZEL, 'src'));
  pruefe('Kein Math.hypot in den Spielschleifen und kein :has() in den Stilen', funde.length === 0, funde.slice(0, 4).join(', '));
}

const server = await starteServer();
let abbruch = null;
try {
  // ================================================================== Computer (Tastatur und Maus)
  {
    const html = await (await fetch(ADRESSE)).text();
    pruefe('Ladeanzeige steht schon im Seitenquelltext (sichtbar, bevor das Programm geladen ist)', /id="vorlader"/.test(html) && /Das Spiel wird geladen/.test(html) && /@keyframes vorlader/.test(html));

    const browser = await chromium.launch();
    const kontext = await browser.newContext({ viewport: { width: 1180, height: 820 }, deviceScaleFactor: 1 });
    await kontext.addInitScript(MITSCHRIFT);
    const seite = await kontext.newPage();
    const fehler = [];
    seite.on('console', (m) => { if (m.type() === 'error') fehler.push(`Konsole: ${m.text()}`); });
    seite.on('pageerror', (f) => fehler.push(`Seitenfehler: ${f.message}`));
    await seite.goto(ADRESSE);
    await seite.waitForFunction(() => window.__spiel && window.__spiel.startZeit.bereit, null, { timeout: 90000 });

    console.log('\n— Ladeanzeige und Startzeiten —');
    const lade = await z(seite, () => {
      const s = window.__spiel, st = s.startZeit;
      return { vorlader: !!document.getElementById('vorlader'), texte: window.__ladetexte.slice(), abschnitte: st.abschnitte.map((a) => a[0]), bereit: st.bereit, erstesBild: st.erstesBild,
        tipp: document.getElementById('start-tipp').textContent, bericht: (s.diagnose.bericht().split('\n').find((z) => z.startsWith('Start (s):')) || '') };
    });
    const schritte = ['Gelände', 'Dorf', 'Figur', 'Tiere', 'Grafik'].filter((w) => lade.texte.some((t) => t.includes(w) && /\d+ %/.test(t)));
    pruefe('Der Startbildschirm zeigt den Fortschritt des Aufbaus in Abschnitten (mit Prozent)', schritte.length === 5, `${schritte.join(', ')} | ${lade.texte.slice(0, 7).join(' / ')}`);
    pruefe('Die Ladeanzeige der Seite ist verschwunden, die Startknöpfe kommen erst nach dem ersten gezeichneten Bild', !lade.vorlader && lade.erstesBild > 0 && lade.bereit >= lade.erstesBild, `erstes Bild ${lade.erstesBild.toFixed(2)} s, bereit ${lade.bereit.toFixed(2)} s`);
    pruefe('Startzeiten werden je Abschnitt festgehalten und stehen im Fehlerbericht', ['Gelände und Wald', 'Dorf', 'Figur, Pferd, Umwelt', 'Erweiterungen', 'erstes Bild', 'Medien'].every((n) => lade.abschnitte.includes(n)) && /Gelände und Wald \+\d+,\d/.test(lade.bericht) && /bereit bei \d+,\d/.test(lade.bericht), lade.bericht);
    pruefe('Tipp: Das Spiel vom Home-Bildschirm hat einen eigenen Speicher, der Stand kommt über den Spielstand-Code hinüber', /eigenen, leeren Speicher/.test(lade.tipp) && /Spielstand-Code/.test(lade.tipp) && /Kopieren/.test(lade.tipp) && /einlesen/.test(lade.tipp));

    console.log('\n— Pergament und Seitenbreiten —');
    const blatt = await z(seite, () => {
      const r = getComputedStyle(document.documentElement), t = document.querySelector('#start .tafel');
      let hat = 0;
      for (const b of document.styleSheets) { let regeln; try { regeln = b.cssRules; } catch { continue; } for (const x of regeln) if (x.selectorText && x.selectorText.includes(':has(')) hat++; }
      return { koernung: r.getPropertyValue('--koernung').trim().slice(0, 30), flecken: r.getPropertyValue('--flecken').trim().slice(0, 30), bild: getComputedStyle(t).backgroundImage.includes('data:image/png'), svg: /feTurbulence/.test(getComputedStyle(t).backgroundImage), hat };
    });
    pruefe('Pergament: Körnung und Flecken sind gezeichnete Bildkacheln statt eines SVG-Rauschfilters', /^url\("?data:image\/png/.test(blatt.koernung) && /^url\("?data:image\/png/.test(blatt.flecken) && blatt.bild && !blatt.svg, JSON.stringify(blatt));
    pruefe('Keine Stilregel mit :has() (Safari vor 15.4)', blatt.hat === 0, String(blatt.hat));

    await seite.click('#s-neu'); await seite.click('#b-start');
    await z(seite, () => { const s = window.__spiel; s.einstellungen.hinweise = false; s.ui.verbergeHinweis(); s.pferd.verhalten.zustand.an = false; s.wetter.halteFest('sonne'); });
    const breiten = await z(seite, async () => {
      const s = window.__spiel, aus = {}, tafel = document.getElementById('menue-tafel');
      for (const seite of ['haupt', 'steuerung', 'kodex', 'ueber', 'tasche', 'code']) {
        s.ui.zeigeMenue(seite);
        await new Promise((r) => requestAnimationFrame(r));
        aus[seite] = { inhalt: tafel.dataset.inhalt, breite: Math.round(tafel.getBoundingClientRect().width) };
      }
      s.ui.schliesseMenue();
      return aus;
    });
    const erwartet = { haupt: 'menue-haupt', steuerung: 'steuerung', kodex: 'kodex', ueber: 'ueber', tasche: 'tasche', code: '' };
    pruefe('Menüseiten tragen ihre Breite über ein Merkmal (ersetzt :has()), breite Seiten sind breiter als die übrigen', Object.entries(erwartet).every(([k, v]) => breiten[k].inhalt === v) && breiten.kodex.breite > breiten.code.breite && breiten.tasche.breite > breiten.code.breite && breiten.haupt.breite >= 640, JSON.stringify(breiten));

    console.log('\n— Sicherheitsabstand (Safe-Area) —');
    const rand = await z(seite, () => {
      const s = window.__spiel, d = document.documentElement.style;
      d.setProperty('--sl', '60px'); d.setProperty('--sr', '40px'); d.setProperty('--so', '30px'); d.setProperty('--su', '20px');
      dispatchEvent(new Event('resize'));
      const sr = s.ui.sicherRand();
      s.ui.setzeSprechblase('Ein ziemlich langer Satz, damit die Blase breit wird', 5, 5);
      const a = document.getElementById('sprechblase').getBoundingClientRect();
      s.ui.setzeSprechblase('Ein ziemlich langer Satz, damit die Blase breit wird', innerWidth - 2, innerHeight - 2);
      const b = document.getElementById('sprechblase').getBoundingClientRect();
      s.ui.setzeSprechblase(null);
      return { sr, a: [a.left, a.top].map(Math.round), b: [innerWidth - b.right, innerHeight - b.bottom].map(Math.round) };
    });
    pruefe('Die Sicherheitsabstände werden aus der Safe-Area gelesen', rand.sr.l === 60 && rand.sr.r === 40 && rand.sr.o === 30 && rand.sr.u === 20, JSON.stringify(rand.sr));
    pruefe('Die Sprechblase bleibt an allen Rändern innerhalb des sicheren Bereichs', rand.a[0] >= 66 && rand.a[1] >= 36 && rand.b[0] >= 46 && rand.b[1] >= 26, JSON.stringify(rand));
    // Auswahlfeld eines Gesprächs am linken Rand: neben den Schmied stellen und ansprechen, Kamera so, dass er links steht
    const feld = await z(seite, async () => {
      const s = window.__spiel, e = s.erweiterungen.auftraege, b = s.bewohner.liste.find((x) => x.id === 'schmied');
      b.angesprochen = 0;
      for (let i = 0; i < 6; i++) {
        const w = i * 1.05 + 0.4, x = b.pos.x + Math.sin(w) * 1.3, zz = b.pos.z + Math.cos(w) * 1.3;
        if (s.physik.blockiert(x, zz, s.gelaende.hoehe(x, zz), 0.3)) continue;
        s.setzeFigur(x, zz, Math.atan2(b.pos.x - x, b.pos.z - zz), b.pos.y); s.kam.zustand.gier = s.f.gier;
        for (let t = 0; t < 3 && !(s.interaktion.zustand.kandidat && s.interaktion.zustand.kandidat.id === 'schmied'); t += 0.25) s.simuliere(0.25);
        if (s.interaktion.zustand.kandidat && s.interaktion.zustand.kandidat.id === 'schmied') break;
      }
      s.aktion('aktion');
      for (let t = 0; t < 3 && s.interaktion.aktiv; t += 1 / 60) s.simuliere(1 / 60);
      s.simuliere(0.1);
      // Blick so drehen, dass der Schmied am linken Bildrand steht
      s.kam.zustand.gier = s.f.gier - 0.75;
      await new Promise((r) => setTimeout(r, 900));
      const f = document.getElementById('auswahl'), r = f.getBoundingClientRect();
      return { offen: !!e.gespraech.b, sichtbar: !f.classList.contains('versteckt'), links: Math.round(r.left), oben: Math.round(r.top), rechts: Math.round(innerWidth - r.right), unten: Math.round(innerHeight - r.bottom) };
    });
    await seite.screenshot({ path: `${AUFNAHMEN}/m2-01-sicherheitsabstand.png` });
    pruefe('Das Auswahlfeld eines Gesprächs hält den Sicherheitsabstand ein', feld.offen && feld.sichtbar && feld.links >= 69 && feld.oben >= 93 && feld.rechts >= 49 && feld.unten >= 29, JSON.stringify(feld));
    await z(seite, () => {
      const s = window.__spiel, d = document.documentElement.style;
      for (const n of ['--sl', '--sr', '--so', '--su']) d.removeProperty(n);
      dispatchEvent(new Event('resize'));
      s.setzeFigur(s.dorf.ankunft.x, s.dorf.ankunft.z, s.dorf.ankunft.gier); s.simuliere(0.5);
    });

    console.log('\n— Ton nach Unterbrechung —');
    await seite.mouse.click(600, 400);   // (Berührung startet den Ton)
    await bis(seite, () => window.__spiel.ton.kontext && window.__spiel.ton.kontext.state === 'running', null, 4000);
    const ton = await z(seite, async () => {
      const s = window.__spiel, k = s.ton.kontext, aus = { anfang: k.state };
      await k.suspend(); aus.angehalten = k.state;
      const vor = s.ton.zustand.geweckt;
      document.dispatchEvent(new Event('visibilitychange'));
      await new Promise((r) => setTimeout(r, 300));
      aus.zurueck = k.state; aus.geweckt = s.ton.zustand.geweckt - vor;
      // „interrupted“ (iPad: Anruf, Sperre, App-Wechsel) lässt sich nur nachstellen: Zustand und resume() ersetzt
      let rufe = 0;
      const resume = k.resume;
      Object.defineProperty(k, 'state', { configurable: true, get: () => 'interrupted' });
      k.resume = () => { rufe++; return Promise.resolve(); };
      dispatchEvent(new Event('pageshow')); aus.nachRueckkehr = rufe;
      document.getElementById('leinwand').dispatchEvent(new PointerEvent('pointerdown', { bubbles: true }));
      aus.nachBeruehrung = rufe;
      delete k.state; k.resume = resume;
      aus.ende = k.state;
      s.ui.zeigeMenue('einstellungen'); aus.hinweis = document.getElementById('e-ton-hinweis').textContent; s.ui.schliesseMenue();
      return aus;
    });
    pruefe('Angehaltener Ton („suspended“) läuft bei der Rückkehr in die Seite wieder', ton.angehalten === 'suspended' && ton.zurueck === 'running' && ton.geweckt >= 1, JSON.stringify(ton));
    pruefe('Unterbrochener Ton („interrupted“) wird bei der Rückkehr und bei der nächsten Berührung neu gestartet', ton.nachRueckkehr >= 1 && ton.nachBeruehrung >= 2 && ton.ende === 'running', JSON.stringify(ton));
    pruefe('Ohne Wiedergabe-Sitzung (älteres Safari) nennen die Einstellungen den Stummschalter', /stumm geschaltet/.test(ton.hinweis), ton.hinweis);

    console.log('\n— Grafikkontext verloren und zurück —');
    await z(seite, () => { const s = window.__spiel; s.aktion('einstellung', { name: 'qualitaet', wert: 'mittel' }); });
    const gebacken = await bis(seite, () => !!window.__spiel.erweiterungen.wald.zustand.fern.masse, null, 30000);
    await z(seite, () => {
      const s = window.__spiel, A = s.dorf.ankunft;
      s.setzeFigur(A.x, A.z, A.gier); s.kam.zustand.gier = A.gier + Math.PI; s.simuliere(0.3);
      window.__masseVor = s.erweiterungen.wald.zustand.fern.masse;
      window.__grafik = [];
      s.ereignisse.an('grafik', (d) => window.__grafik.push(d.art));
    });
    await warte(800);
    await seite.screenshot({ path: `${AUFNAHMEN}/m2-02-vor-verlust.png` });
    const verlust = await z(seite, async () => {
      const s = window.__spiel, gl = s.renderer.getContext(), ext = gl.getExtension('WEBGL_lose_context'), aus = {};
      window.__ext = ext;
      const gesichert = s.speicher.status.letzter;
      ext.loseContext();
      await new Promise((r) => setTimeout(r, 400));
      aus.verloren = s.grafikKontext.verloren; aus.pausiert = s.spiel.pausiert; aus.gesichert = s.speicher.status.letzter !== gesichert && s.speicher.status.art === 'auto';
      aus.meldungFrueh = !!document.getElementById('grafik-weg');
      ext.restoreContext();
      await new Promise((r) => setTimeout(r, 400));
      aus.zurueck = !s.grafikKontext.verloren && !gl.isContextLost(); aus.laeuft = !s.spiel.pausiert;
      return aus;
    });
    const neuGebacken = await bis(seite, () => { const m = window.__spiel.erweiterungen.wald.zustand.fern.masse; return !!m && m !== window.__masseVor; }, null, 30000);
    await warte(1200);
    const nach = await z(seite, () => { const s = window.__spiel; return { aufrufe: s.renderer.info.render.calls, dreiecke: s.renderer.info.render.triangles, fern: s.erweiterungen.wald.zustand.fern.sichtbar, ereignisse: window.__grafik.slice() }; });
    await seite.screenshot({ path: `${AUFNAHMEN}/m2-03-nach-rueckkehr.png` });
    pruefe('Verlust: Das Spiel ruht und sichert sich, eine Meldung erscheint noch nicht', gebacken && verlust.verloren && verlust.pausiert && verlust.gesichert && !verlust.meldungFrueh, JSON.stringify(verlust));
    pruefe('Rückkehr: Das Spiel läuft weiter und zeichnet wieder', verlust.zurueck && verlust.laeuft && nach.aufrufe > 20 && nach.dreiecke > 1000 && nach.ereignisse.join() === 'verloren,wiederhergestellt', JSON.stringify(nach));
    pruefe('Rückkehr: Die Bilder der fernen Bäume werden neu gezeichnet und sind zu sehen', neuGebacken && nach.fern > 0, `neu gezeichnet ${neuGebacken}, sichtbare Kacheln ${nach.fern}`);

    const ohne = await z(seite, async () => {
      const s = window.__spiel, ext = window.__ext, aus = {};
      ext.loseContext();
      await new Promise((r) => setTimeout(r, s.CONFIG.grafikKontext.meldungNachMs + 700));
      const m = document.getElementById('grafik-weg');
      aus.meldung = !!m && getComputedStyle(m).display !== 'none'; aus.text = m ? m.textContent : ''; aus.knopf = m ? m.querySelector('button').textContent : '';
      if (m) { const r = m.getBoundingClientRect(); aus.ganz = r.width >= innerWidth - 2 && r.height >= innerHeight - 2; }
      return aus;
    });
    await seite.screenshot({ path: `${AUFNAHMEN}/m2-04-grafik-angehalten.png` });
    const weg = await z(seite, async () => { window.__ext.restoreContext(); await new Promise((r) => setTimeout(r, 500)); return { meldung: !!document.getElementById('grafik-weg'), verloren: window.__spiel.grafikKontext.verloren }; });
    pruefe('Kehrt die Grafik nicht zurück, erscheint statt eines stehenden Bildes eine Meldung mit „Neu laden“', ohne.meldung && ohne.ganz && /Grafik angehalten/.test(ohne.text) && ohne.knopf === 'Neu laden', JSON.stringify(ohne));
    pruefe('Kommt sie später doch zurück, verschwindet die Meldung', !weg.meldung && !weg.verloren, JSON.stringify(weg));

    console.log('\n— Automatik der Grafikstufe (Computer, Ziel 60 Bilder) —');
    const auto = await z(seite, () => {
      const s = window.__spiel, Q = s.qualitaet, A = s.CONFIG.qualitaet.auto, aus = {};
      const lauf = (fps, sek) => { const dt = 1 / fps; for (let t = 0; t < sek; t += dt) Q.messe(dt, false, false); return Q.zustand.stufe; };
      Q.setzeModus('auto'); Q.setzeStufe('mittel');
      aus.inRuhe = lauf(20, A.ruheNachWechselSek - 0.5);                 // nach dem Wechsel wird nicht gemessen
      aus.einFenster = lauf(20, 0.6 + A.messfensterSek);                 // ein schlechtes Messfenster: noch kein Abstufen
      aus.zweiFenster = lauf(20, A.messfensterSek + 0.1);                // zwei in Folge: abstufen
      Q.setzeStufe('mittel'); lauf(60, A.ruheNachWechselSek + 0.1);
      lauf(20, A.messfensterSek + 0.05); aus.ruckler = lauf(60, A.messfensterSek * 2);   // einzelner Ruckler, danach flüssig
      Q.setzeStufe('mittel'); lauf(60, A.ruheNachWechselSek + 0.1);
      aus.hoch = lauf(60, A.hochNachSek + A.messfensterSek * 2);        // flüssig: hochstufen
      aus.vierLangsam = (() => { Q.setzeStufe('hoch'); lauf(60, A.ruheNachWechselSek + 0.1); for (let i = 0; i < A.langsamBilder - 1; i++) Q.messe(A.langsamAbSek + 0.1, false, false); return Q.zustand.stufe; })();
      Q.messe(A.langsamAbSek + 0.1, false, false); aus.fuenfLangsam = Q.zustand.stufe;   // fünf sehr langsame Bilder in Folge: sofort
      Q.setzeModus('mittel');
      return aus;
    });
    pruefe('Nach einem Stufenwechsel ruht die Messung; ein einzelnes schlechtes Messfenster stuft nicht ab, zwei in Folge schon', auto.inRuhe === 'mittel' && auto.einFenster === 'mittel' && auto.zweiFenster === 'niedrig', JSON.stringify(auto));
    pruefe('Ein kurzer Ruckler (etwa beim Übersetzen neuer Shader) stuft ein flüssiges Gerät nicht herunter', auto.ruckler === 'mittel', auto.ruckler);
    pruefe('Bei flüssiger Bildrate stuft die Automatik bis „hoch“ hoch', auto.hoch === 'hoch', auto.hoch);
    pruefe('Dauerhaft sehr langsame Bilder stufen sofort ab (nach fünf in Folge, nicht nach vier)', auto.vierLangsam === 'hoch' && auto.fuenfLangsam === 'mittel', `${auto.vierLangsam} → ${auto.fuenfLangsam}`);

    const unerwartet = fehler.filter((t) => !/favicon|CONTEXT_LOST|context lost|Context Lost/i.test(t));
    pruefe('Keine Konsolenfehler (Computer)', unerwartet.length === 0, unerwartet.slice(0, 3).join(' | '));
    await browser.close();
  }

  // ================================================================== Berührungsgerät mit doppelter Pixeldichte (wie das iPad)
  {
    console.log('\n— Berührungsgerät (doppelte Pixeldichte, Wiedergabe-Sitzung) —');
    const browser = await chromium.launch();
    const kontext = await browser.newContext({ viewport: { width: 1024, height: 700 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 });
    // (Safari ab iPadOS 16.4 kennt navigator.audioSession; Chromium nicht: nachgestellt)
    await kontext.addInitScript(() => { Object.defineProperty(navigator, 'audioSession', { configurable: true, value: { type: 'auto' } }); });
    const seite = await kontext.newPage();
    const fehler = [];
    seite.on('console', (m) => { if (m.type() === 'error') fehler.push(`Konsole: ${m.text()}`); });
    seite.on('pageerror', (f) => fehler.push(`Seitenfehler: ${f.message}`));
    await seite.goto(ADRESSE);
    await seite.waitForFunction(() => window.__spiel && window.__spiel.startZeit.bereit, null, { timeout: 90000 });
    const anfang = await z(seite, () => { const s = window.__spiel; return { stufe: s.qualitaet.zustand.stufe, modus: s.qualitaet.zustand.modus, gemerkt: s.einstellungen.autoStufe || null, sitzung: navigator.audioSession.type, ton: s.ton.zustand.sitzung }; });
    pruefe('Erster Start auf einem Berührungsgerät beginnt auf „mittel“ (nicht mehr auf „niedrig“)', anfang.stufe === 'mittel' && anfang.modus === 'auto', JSON.stringify(anfang));
    pruefe('Der Ton meldet eine Wiedergabe-Sitzung an: Er spielt auch bei stumm geschaltetem iPad', anfang.sitzung === 'playback' && anfang.ton === 'playback', JSON.stringify(anfang));
    await seite.tap('#s-neu'); await seite.tap('#b-start');
    await z(seite, () => { const s = window.__spiel; s.einstellungen.hinweise = false; s.ui.verbergeHinweis(); s.pferd.verhalten.zustand.an = false; s.wetter.halteFest('sonne'); });
    const touch = await z(seite, () => {
      const s = window.__spiel, Q = s.qualitaet, A = s.CONFIG.qualitaet.auto, aus = {};
      const lauf = (fps, sek) => { const dt = 1 / fps; for (let t = 0; t < sek; t += dt) Q.messe(dt, false, false); return Q.zustand.stufe; };
      // Stromsparmodus: Safari drosselt auf 30 Bilder je Sekunde; die Stufe bleibt, wie sie ist
      Q.setzeModus('auto'); Q.setzeStufe('mittel');
      aus.ziel = Q.zustand.ziel;
      aus.gedrosselt = lauf(30, A.ruheNachWechselSek + 60);
      aus.flott = lauf(60, A.hochNachSek + A.messfensterSek * 2);
      // Pixeldichte: „niedrig“ zeichnet auf doppelt dichten Bildschirmen feiner, „mittel“ wie bisher
      Q.setzeModus('niedrig'); aus.niedrig = s.renderer.getPixelRatio();
      Q.setzeModus('einfach'); aus.einfach = s.renderer.getPixelRatio();
      Q.setzeModus('mittel'); aus.mittel = s.renderer.getPixelRatio();
      return aus;
    });
    pruefe('Stromsparmodus (auf 30 Bilder gedrosselt): kein Ab- oder Hochstufen; danach bei 60 Bildern hoch', touch.ziel === 30 && touch.gedrosselt === 'mittel' && touch.flott === 'hoch', JSON.stringify(touch));
    // (Mega-Auftrag 0.8 nach Teil R: „niedrig“ 1,15 statt 1,25 auf Retina, ohne 0,9 statt 1; weiter feiner als ohne Retina)
    pruefe('„niedrig“ zeichnet bei doppelter Pixeldichte feiner (1,15 statt 0,9), „einfach“ und „mittel“ unverändert', touch.niedrig === 1.15 && touch.einfach === 0.85 && touch.mittel === 1.5, JSON.stringify(touch));
    await warte(500);
    await seite.screenshot({ path: `${AUFNAHMEN}/m2-05-tablet.png` });
    await z(seite, () => window.__spiel.ui.zeigeMenue('einstellungen'));
    const hinweis = await z(seite, () => document.getElementById('e-ton-hinweis').textContent);
    pruefe('Mit Wiedergabe-Sitzung sagen die Einstellungen, dass der Ton auch stumm geschaltet spielt', /auch, wenn das iPad stumm geschaltet ist/.test(hinweis), hinweis);
    await seite.screenshot({ path: `${AUFNAHMEN}/m2-06-einstellungen.png` });
    const unerwartet = fehler.filter((t) => !/favicon/.test(t));
    pruefe('Keine Konsolenfehler (Berührungsgerät)', unerwartet.length === 0, unerwartet.slice(0, 3).join(' | '));
    await browser.close();
  }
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
