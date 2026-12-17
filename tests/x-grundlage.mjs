// Browsertest der Grundlage des Experiments: Erweiterungs-Schnittstelle, Ereignisbus, eigene Interaktionsarten,
// Menü- und Einstellungs-Register, Konfigurationsfragmente, Medien und Nachweise, Grafikstufe „einfach“,
// Fotomodus, Seite „Über das Spiel“, Spielstand-Codes (eigene und die des Hauptspiels).
// Aufruf: npm run build && npm test -- x-grundlage
import { starteServer, oeffne, warte, AUFNAHMEN } from './hilfe.mjs';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

fs.mkdirSync(AUFNAHMEN, { recursive: true });
const HIER = path.dirname(fileURLToPath(import.meta.url));
const ergebnisse = [];
function pruefe(name, ok, info = '') {
  ergebnisse.push({ name, ok: !!ok });
  console.log(`${ok ? '  ok   ' : 'FEHLER '} ${name}${info ? `  (${info})` : ''}`);
}
const z = (seite, fn, arg) => seite.evaluate(fn, arg);
// Code des Hauptspiels (Kennung MAS, Format 4): aus dem Test der Stufe 4a übernommen
const HAUPTSPIEL = /VORVERSION4 = '(MAS4\.[^']+)'/.exec(fs.readFileSync(path.join(HIER, 'stufe4a.mjs'), 'utf8'))[1];

const server = await starteServer();
let abbruch = null;
try {
  const { browser, seite, fehler } = await oeffne({ breite: 1024, hoehe: 700 });
  await seite.click('#s-neu'); await seite.click('#b-start');
  await z(seite, () => { const s = window.__spiel; s.einstellungen.hinweise = false; s.ui.verbergeHinweis(); s.pferd.verhalten.zustand.an = false; s.setzePferd(60, 60, 0, false); s.qualitaet.setzeModus('mittel'); });

  console.log('\n— Erweiterungen und Ereignisse —');
  const erw = await z(seite, () => {
    const s = window.__spiel, aus = {}, P = window.P = { schritt: 0, bild: 0, qualitaet: [], neu: 0, wende: [], wert: 0, aktion: [], ereignisse: {} };
    aus.geladen = Object.keys(s.erweiterungen);
    s.erweiterungHinzu({ id: 'probe', erzeuge: () => ({
      schritt() { P.schritt++; }, bild() { P.bild++; }, qualitaet(q, name) { P.qualitaet.push(name); }, neu() { P.neu++; P.wert = 0; },
      lies: () => ({ wert: P.wert }), wende(d) { P.wende.push(JSON.stringify(d)); P.wert = d.wert || 0; },
      aktion(name, wert) { if (name !== 'probeaktion') return false; P.aktion.push(wert); return true; },
    }) });
    for (const n of ['tritt', 'stunde', 'interaktion', 'aufgehoben', 'spiel', 'ort', 'einstellung', 'qualitaet', 'tuer', 'abgelegt']) s.ereignisse.an(n, (d) => { (P.ereignisse[n] = P.ereignisse[n] || []).push(d); });
    s.simuliere(1.0, { x: 0, y: 1 });
    aus.schritt = P.schritt; aus.tritte = (P.ereignisse.tritt || []).length; aus.tritt = P.ereignisse.tritt && P.ereignisse.tritt[0];
    s.aktion('probeaktion', 'x'); aus.aktion = P.aktion.join(',');
    aus.config = s.CONFIG.medien && s.CONFIG.medien.startHoechstSek;
    // Stundenwechsel im Zeitraffer
    s.tageslauf.vergehen(2); for (let i = 0; i < 400 && s.tageslauf.imZeitraffer; i++) s.simuliere(0.25);
    aus.stunden = (P.ereignisse.stunde || []).map((d) => d.stunde);
    return aus;
  });
  await seite.waitForFunction(() => window.P.bild >= 2, null, { timeout: 8000 }).catch(() => {});
  const bild = await z(seite, () => window.P.bild);
  pruefe('Erweiterungen sind eingebunden (Fotomodus, Über das Spiel); eine zur Laufzeit ergänzte wird in jedem Schritt und Bild aufgerufen', erw.geladen.includes('fotomodus') && erw.geladen.includes('ueber') && erw.schritt === 60 && bild >= 2 && erw.aktion === 'x', `${erw.geladen.join(', ')}; ${erw.schritt} Schritte, ${bild} Bilder`);
  pruefe('Ereignisbus: Schritte der Figur und Stundenwechsel (auch im Zeitraffer) werden gemeldet', erw.tritte >= 2 && erw.tritt && typeof erw.tritt.untergrund === 'string' && erw.stunden.length === 2 && erw.stunden[1] === (erw.stunden[0] + 1) % 24, `${erw.tritte} Tritte auf „${erw.tritt && erw.tritt.untergrund}“, Stunden ${erw.stunden.join(', ')}`);
  pruefe('Konfigurationsfragmente (src/config/) hängen in CONFIG', erw.config === 10);

  // ----- eigene Interaktionsart, eigenes Ziel -----
  const inter = await z(seite, () => {
    const s = window.__spiel, P = window.P, aus = {};
    P.lauf = { beginn: 0, ende: null };
    s.interaktion.registriere('probeart', {
      text: (ziel) => (ziel.gesperrt ? null : 'Probe ausführen'),
      ablauf(c) { if (c.phase === 'beginn') { P.lauf.beginn++; c.setzeText('Probe läuft'); c.weiter('arbeit'); } c.pose.neigung = 0.3; return c.t > 0.4 && c.phase === 'arbeit'; },
      ende(c, abgebrochen) { P.lauf.ende = abgebrochen ? 'abgebrochen' : 'fertig'; },
    });
    const ziel = s.interaktion.fuegeZielHinzu({ art: 'probeart', id: 'probeziel', x: s.f.pos.x + 1.0, y: s.f.pos.y, z: s.f.pos.z, r: 1.6 });
    s.simuliere(0.1); aus.text = s.interaktion.zustand.text; aus.knopf = document.querySelector('#k-aktion').textContent;
    s.aktion('aktion'); let unterwegs = null;
    for (let t = 0; t < 4 && s.interaktion.aktiv; t += 1 / 60) { s.simuliere(1 / 60); if (s.interaktion.zustand.phase === 'arbeit') unterwegs = s.interaktion.zustand.text; }
    aus.unterwegs = unterwegs; aus.lauf = { ...P.lauf }; aus.aktiv = s.interaktion.aktiv;
    aus.ereignisse = (P.ereignisse.interaktion || []).map((d) => `${d.phase}:${d.art}${d.fertig ? ':fertig' : ''}`);
    ziel.gesperrt = true; s.simuliere(0.1); aus.gesperrt = s.interaktion.zustand.text;
    s.interaktion.entferneZiel(ziel);
    // eingebaute Art: Gegenstand aufheben meldet „aufgehoben“
    const q = s.dorf.sachen.find((x) => x.id === 's-scheit2'); s.setzeFigur(q.x, q.z + 0.8, Math.PI); s.kam.zustand.gier = Math.PI; s.simuliere(0.2);
    s.aktion('aktion'); for (let t = 0; t < 4 && s.interaktion.aktiv; t += 1 / 60) s.simuliere(1 / 60);
    aus.aufgehoben = (P.ereignisse.aufgehoben || []).map((d) => d.art);
    return aus;
  });
  pruefe('Eigene Interaktionsart mit eigenem Ziel: Bedienelement, Ablauf mit eigener Beschriftung, sauberes Ende', inter.text === 'Probe ausführen' && inter.knopf.startsWith('Probe ausführen') && inter.unterwegs === 'Probe läuft' && inter.lauf.beginn === 1 && inter.lauf.ende === 'fertig' && !inter.aktiv && inter.gesperrt !== 'Probe ausführen', `${inter.ereignisse.join(' ')}`);
  pruefe('Beginn und Ende der Abläufe und „aufgehoben“ werden gemeldet', inter.ereignisse.includes('start:probeart') && inter.ereignisse.includes('ende:probeart:fertig') && inter.aufgehoben.includes('holzscheit'), inter.aufgehoben.join(','));

  // ----- Spielstand der Erweiterungen, Codes -----
  console.log('\n— Spielstand —');
  const stand = await z(seite, (hauptspiel) => {
    const s = window.__spiel, P = window.P, aus = {};
    P.wert = 7;
    const code = s.speicher.exportiere(s.standDaten()); aus.kennung = code.slice(0, 5);
    s.neuesSpiel(); aus.nachNeu = P.wert; aus.neu = P.neu; aus.spielNeu = (P.ereignisse.spiel || []).some((d) => d.art === 'neu');
    s.wendeStandAn(s.speicher.importiere(code)); aus.nachLaden = P.wert; aus.scheit = s.inventar.zustand.sachen.holzscheit;
    // Code des Hauptspiels (ohne Erweiterungen): lädt, Erweiterungen erhalten leere Daten
    s.wendeStandAn(s.speicher.importiere(hauptspiel));
    aus.haupt = { x: s.f.pos.x, z: s.f.pos.z, wende: P.wende[P.wende.length - 1], wert: P.wert, geladen: (P.ereignisse.spiel || []).filter((d) => d.art === 'geladen').map((d) => d.hauptspiel) };
    return aus;
  }, HAUPTSPIEL);
  pruefe('Spielstand einer Erweiterung übersteht Speichern und Laden; ein neues Spiel setzt sie zurück', stand.kennung === 'MAX1.' && stand.nachNeu === 0 && stand.neu >= 1 && stand.spielNeu && stand.nachLaden === 7 && stand.scheit === 1, `Kennung ${stand.kennung}`);
  pruefe('Ein Code des Hauptspiels (MAS) lädt im Experiment; die Erweiterungen beginnen leer', Math.abs(stand.haupt.x + 26) < 0.01 && Math.abs(stand.haupt.z - 88) < 0.01 && stand.haupt.wende === '{}' && stand.haupt.wert === 0 && stand.haupt.geladen.slice(-1)[0] === true);

  // ----- Menüseite, Einstellung, Über das Spiel, Fotomodus -----
  console.log('\n— Oberfläche —');
  await z(seite, () => {
    const s = window.__spiel;
    s.ui.registriereSeite('probe', { titel: 'Probe', hauptmenue: 'Probeseite', baue: () => '<h2>Probeseite</h2><p id="probe-text">leer</p><div class="knoepfe"><button data-a="probeaktion" data-w="knopf" type="button">Auslösen</button><button data-s="haupt" type="button">Zurück</button></div>', eingerichtet: (tafel) => { tafel.querySelector('#probe-text').textContent = 'eingerichtet'; } });
    s.ui.registriereEinstellung({ name: 'probewert', zeile: '<div class="zeile"><label for="e-probewert">Probe-Einstellung</label><input id="e-probewert" type="checkbox"></div>', standard: false });
  });
  await seite.keyboard.press('KeyM'); await seite.click('button[data-s="probe"]');
  const probeText = await seite.textContent('#probe-text');
  await seite.click('button[data-a="probeaktion"]'); await seite.click('button[data-s="haupt"]');
  await seite.click('button[data-s="einstellungen"]'); await seite.check('#e-probewert');
  const einst = await z(seite, () => ({ wert: window.__spiel.einstellungen.probewert, gespeichert: JSON.parse(localStorage.getItem('mittelalterspiel-experiment.einstellungen') || '{}').probewert, gemeldet: (window.P.ereignisse.einstellung || []).some((d) => d.name === 'probewert' && d.wert === true), aktion: window.P.aktion.join(','), einfach: !!document.querySelector('#e-qualitaet option[value="einfach"]') }));
  pruefe('Eigene Menüseite (mit Knopf im Hauptmenü) und eigene Einstellung funktionieren; „einfach“ ist als Grafikstufe wählbar', probeText === 'eingerichtet' && einst.aktion === 'x,knopf' && einst.wert === true && einst.gespeichert === true && einst.gemeldet && einst.einfach);
  await seite.click('button[data-s="haupt"]'); await seite.click('button[data-s="ueber"]');
  await seite.waitForFunction(() => !/geladen …/.test(document.querySelector('#ueber-nachweise').textContent), null, { timeout: 5000 }).catch(() => {});
  const ueber = await z(seite, () => ({ text: document.querySelector('.ueber').textContent, nachweise: document.querySelector('#ueber-nachweise').textContent }));
  pruefe('Seite „Über das Spiel“ nennt Fassung und Version und zeigt die Nachweise', /Fassung „Experiment“/.test(ueber.text) && /Version \d/.test(ueber.text) && ueber.nachweise.length > 10 && !/geladen …/.test(ueber.nachweise), ueber.nachweise.slice(0, 60));
  await seite.screenshot({ path: `${AUFNAHMEN}/90-ueber.png` });
  await seite.click('button[data-s="zurueck"]');
  await seite.click('button[data-a="fotomodus"]');
  const foto = await z(seite, () => ({ an: document.body.classList.contains('fotomodus'), ui: getComputedStyle(document.querySelector('#ui')).visibility, laeuft: window.__spiel.spiel.laeuft && !window.__spiel.spiel.pausiert, menue: window.__spiel.ui.menueOffen, knopf: getComputedStyle(document.querySelector('#foto-ende')).display }));
  await seite.screenshot({ path: `${AUFNAHMEN}/91-fotomodus.png` });
  await seite.click('#foto-ende');
  const fotoAus = await z(seite, () => ({ an: document.body.classList.contains('fotomodus'), ui: getComputedStyle(document.querySelector('#ui')).visibility }));
  pruefe('Fotomodus: Oberfläche ausgeblendet, das Spiel läuft weiter, die Schaltfläche bringt sie zurück', foto.an && foto.ui === 'hidden' && foto.laeuft && !foto.menue && foto.knopf === 'block' && !fotoAus.an && fotoAus.ui === 'visible');

  // ----- Medien und Grafikstufen -----
  console.log('\n— Medien, Nachweise, Grafikstufen —');
  // (die Einstellungsseite oben hat die Automatik wieder eingeschaltet: für die Medien eine Stufe mit Texturen festlegen)
  await z(seite, () => { window.__spiel.qualitaet.setzeModus('mittel'); window.T1 = window.__spiel.medien.textur('probeBild'); });
  await seite.waitForFunction(() => window.T1 && window.T1.userData.geladen, null, { timeout: 30000 }).catch(() => {});
  const med = await z(seite, async () => {
    const s = window.__spiel, m = s.medien, aus = {};
    aus.textur = { geladen: window.T1.userData.geladen, breite: window.T1.image.width, dieselbe: m.textur('probeBild') === window.T1 };
    const puffer = await m.ton('probeTon'); aus.ton = puffer ? { dauer: puffer.duration, fertig: m.tonFertig('probeTon') === puffer } : null;
    aus.adresse = m.adresse('x'); aus.vorgeladen = await m.lade('probe');
    s.qualitaet.setzeModus('einfach'); s.simuliere(0.1);
    aus.einfach = { textur: m.textur('probeBild'), an: m.zustand.texturenAn, schatten: s.stufe.schatten, stufe: s.qualitaet.zustand.stufe, pixel: s.renderer.getPixelRatio() };
    s.qualitaet.setzeModus('mittel'); s.simuliere(0.1);
    aus.mittel = { textur: !!m.textur('probeBild'), kante: m.zustand.kante };
    // fehlende Datei und unbekannte Kennung: Das Spiel läuft weiter, der Fehler wird geführt
    m.verzeichnis.fehlt = { art: 'textur', datei: 'bilder/gibt-es-nicht.png' };
    aus.fehltTextur = !!m.textur('fehlt'); aus.unbekannt = m.textur('gar-nicht-da');
    return aus;
  });
  await warte(600); await seite.waitForFunction(() => window.__spiel.medien.zustand.fehler.includes('fehlt'), null, { timeout: 20000 }).catch(() => {});
  const medFehler = await z(seite, () => { const s = window.__spiel; s.simuliere(0.2); return { fehler: [...s.medien.zustand.fehler], laeuft: s.spiel.laeuft }; });
  pruefe('Medien: Textur und Ton werden aus dem eigenen Pfad geladen', med.textur.geladen && med.textur.breite === 8 && med.textur.dieselbe && med.ton && Math.abs(med.ton.dauer - 0.25) < 0.02 && med.ton.fertig && med.adresse.endsWith('/Mittelalterspiel/experiment/medien/x') && med.vorgeladen === 2, med.adresse);
  pruefe('Grafikstufe „einfach“: keine Texturen, keine Schatten, verringerte Auflösung; zurück auf „mittel“ gibt es wieder Texturen', med.einfach.textur === null && !med.einfach.an && med.einfach.schatten === 0 && med.einfach.stufe === 'einfach' && med.einfach.pixel <= 0.85 && med.mittel.textur && med.mittel.kante === 1024, `Auflösung ×${med.einfach.pixel}`);
  pruefe('Fehlende Datei und unbekannte Kennung halten das Spiel nicht an und stehen in den Fehlern', med.fehltTextur && med.unbekannt === null && medFehler.fehler.includes('fehlt') && medFehler.fehler.includes('gar-nicht-da') && medFehler.laeuft, medFehler.fehler.join(', '));
  const stufen = await z(seite, async () => {
    const s = window.__spiel, aus = [];
    for (const n of ['hoch', 'niedrig', 'einfach', 'mittel', 'einfach', 'hoch', 'mittel']) { s.qualitaet.setzeModus(n); s.simuliere(0.2); await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))); aus.push(`${s.qualitaet.zustand.stufe}:${s.renderer.info.render.calls}`); }
    return aus;
  });
  pruefe('Die Grafikstufen lassen sich in beide Richtungen durchschalten', stufen.length === 7 && stufen[2].startsWith('einfach') && stufen[6].startsWith('mittel'), stufen.join(' '));
  // Gegenprüfung (Etappe Z): Schattenkarte beim Abschalten frei; nur eine geänderte Wahl der Grafik wendet die Stufe an;
  // die Automatik merkt sich ihre Stufe; Bewohner werfen nur im Nahbereich Schatten
  const sparsam = await z(seite, async () => {
    const s = window.__spiel, aus = {}, L = s.himmel.sonnenlicht, M = s.DORF.mitte, alt = { x: s.f.pos.x, z: s.f.pos.z, gier: s.f.gier, laut: s.einstellungen.lautstaerke };
    const bilder = (n) => new Promise((r) => { const f = () => (n-- > 0 ? requestAnimationFrame(f) : r()); f(); });
    s.qualitaet.setzeModus('hoch'); s.simuliere(0.1); await bilder(2);
    aus.karteHoch = !!L.shadow.map;
    s.qualitaet.setzeModus('einfach'); s.simuliere(0.1); await bilder(1);
    aus.karteEinfach = L.shadow.map === null;
    let n = 0; s.ereignisse.an('qualitaet', () => n++);
    s.aktion('einstellung', { name: 'qualitaet', wert: 'mittel' }); aus.wahl = n;
    s.aktion('einstellung', { name: 'laut', wert: 0.4 }); s.aktion('einstellung', { name: 'empf', wert: 1 }); aus.andere = n;
    s.aktion('einstellung', { name: 'qualitaet', wert: 'auto' });
    aus.auto = { n, modus: s.qualitaet.zustand.modus, stufe: s.qualitaet.zustand.stufe, gemerkt: JSON.parse(localStorage.getItem(s.CONFIG.speichern.einstellungenSchluessel)).autoStufe };
    s.aktion('einstellung', { name: 'laut', wert: alt.laut });
    s.qualitaet.setzeModus('mittel');
    s.setzeFigur(M.x, M.z, 0); s.simuliere(0.3);
    const W = s.CONFIG.bewohner.schattenWeite, da = s.bewohner.liste.filter((b) => b.sichtbar);
    const wirft = (b) => { let ja = 0, nein = 0; b.modell.wurzel.traverse((o) => { if (o.isMesh) { if (o.castShadow) ja++; else nein++; } }); return ja && !nein ? true : nein && !ja ? false : null; };
    const ab = (b) => Math.hypot(b.pos.x - s.f.pos.x, b.pos.z - s.f.pos.z);
    aus.bewohner = { da: da.length, nah: da.filter((b) => ab(b) < W - 0.5).length, fern: da.filter((b) => ab(b) > W + 0.5).length,
      stimmt: da.every((b) => Math.abs(ab(b) - W) < 0.5 || wirft(b) === ab(b) < W) };
    s.setzeFigur(alt.x, alt.z, alt.gier); s.simuliere(0.1);
    return aus;
  });
  pruefe('Abstufen gibt die Schattenkarte frei; Lautstärke und Empfindlichkeit wenden die Grafikstufe nicht neu an', sparsam.karteHoch && sparsam.karteEinfach && sparsam.wahl === 1 && sparsam.andere === 1, JSON.stringify({ karte: [sparsam.karteHoch, sparsam.karteEinfach], angewandt: [sparsam.wahl, sparsam.andere] }));
  pruefe('Die Automatik merkt sich ihre Stufe in den Einstellungen', sparsam.auto.modus === 'auto' && sparsam.auto.stufe === 'mittel' && sparsam.auto.gemerkt === 'mittel' && sparsam.auto.n === 2, JSON.stringify(sparsam.auto));
  pruefe('Bewohner werfen nur im Nahbereich Schatten', sparsam.bewohner.da >= 4 && sparsam.bewohner.nah >= 1 && sparsam.bewohner.fern >= 1 && sparsam.bewohner.stimmt, JSON.stringify(sparsam.bewohner));
  // Fehlerabschirmung: Eine Erweiterung, die in jedem Schritt scheitert, hält das Spiel nicht an
  const schirm = await z(seite, () => {
    const s = window.__spiel; let n = 0;
    s.erweiterungHinzu({ id: 'bruch', erzeuge: () => ({ schritt() { n++; throw new Error('absichtlicher Fehler der Testerweiterung'); } }) });
    const vor = window.P.schritt; s.simuliere(1.0, { x: 0, y: 1 });
    return { n, weiter: window.P.schritt - vor };
  });
  const erwartet = (t) => /absichtlicher Fehler der Testerweiterung|gibt-es-nicht|gar-nicht-da|„fehlt“|Failed to load resource/.test(t);
  const gemeldet = fehler.filter((t) => /absichtlicher Fehler/.test(t)).length;
  pruefe('Ein Fehler in einer Erweiterung hält das Spiel nicht an und wird einmal gemeldet', schirm.n === 60 && schirm.weiter === 60 && gemeldet === 1, `${gemeldet} Meldung bei ${schirm.n} Fehlern`);

  // Nachweis-Prüfung: schlägt bei einer Datei ohne Nachweis an (in einem temporären Verzeichnis)
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'nachweise-'));
  fs.mkdirSync(path.join(tmp, 'public/medien/bilder'), { recursive: true }); fs.mkdirSync(path.join(tmp, 'quellen/nachweise'), { recursive: true });
  fs.writeFileSync(path.join(tmp, 'public/medien/bilder/a.png'), 'x');
  const werkzeug = path.join(HIER, '..', 'werkzeuge', 'nachweise.mjs');
  const lauf = (...a) => spawnSync(process.execPath, [werkzeug, '--wurzel', tmp, ...a], { encoding: 'utf8' });
  const ohne = lauf('--pruefe');
  fs.writeFileSync(path.join(tmp, 'quellen/nachweise/a.json'), JSON.stringify([{ datei: 'bilder/a.png', titel: 'A', urheber: 'Jemand', quelle: 'https://example.org/a', lizenz: 'CC0 1.0', abruf: '2026-12-16' }, { datei: 'bilder/fehlt.png', titel: 'B', urheber: 'Jemand', quelle: 'https://example.org/b', lizenz: 'CC0 1.0', abruf: '2026-12-16' }]));
  const verwaist = lauf('--pruefe');
  fs.writeFileSync(path.join(tmp, 'quellen/nachweise/a.json'), JSON.stringify([{ datei: 'bilder/a.png', titel: 'A', urheber: 'Jemand', quelle: 'https://example.org/a', lizenz: 'CC0 1.0', abruf: '2026-12-16' }]));
  const veraltet = lauf('--pruefe'), schreiben = lauf(), gut = lauf('--pruefe');
  const credits = fs.existsSync(path.join(tmp, 'CREDITS.md')) ? fs.readFileSync(path.join(tmp, 'CREDITS.md'), 'utf8') : '';
  fs.rmSync(tmp, { recursive: true, force: true });
  const eigene = spawnSync(process.execPath, [werkzeug, '--pruefe'], { encoding: 'utf8' });
  pruefe('Nachweis-Werkzeug: erkennt Dateien ohne Nachweis, verwaiste Nachweise und veraltete Ausgaben; die Nachweise des Projekts sind vollständig', ohne.status === 1 && /ohne Nachweis/.test(ohne.stderr) && verwaist.status === 1 && /Nachweis ohne Datei/.test(verwaist.stderr) && veraltet.status === 1 && schreiben.status === 0 && gut.status === 0 && /Jemand/.test(credits) && eigene.status === 0, eigene.stdout.trim());

  const unerwartet = fehler.filter((t) => !erwartet(t));
  pruefe('Keine unerwarteten Konsolenfehler', unerwartet.length === 0, unerwartet.slice(0, 3).join(' | '));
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
