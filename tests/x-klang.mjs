// Browsertest der Etappe E1 (Klang): echte Aufnahmen über die Wiedergabe in src/ton/klang.js.
// Geprüft wird, was sich ohne Ohr prüfen lässt: Laden, Wahl der Klänge je Untergrund, Sollpegel der Schleifen nach
// Wetter, Jahreszeit, Tageszeit und Nähe, räumliche Quellen (Pegel und Seite, auch am Tonausgang gemessen), Tiefpass
// im Haus, Stummschaltung und Regler, Rückfall auf die prozeduralen Klänge, Hoftiere, Glocke, Grafikstufe „einfach“.
// Aufruf: npm run build && npm test -- x-klang
import { starteServer, oeffne, warte, AUFNAHMEN } from './hilfe.mjs';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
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
const f2 = (v) => (typeof v === 'number' ? v.toFixed(2) : String(v));

// Hilfen in der Seite: Jahresanteil und Uhrzeit, Wetterlage, Standort; Messung am Tonausgang (links, rechts, Höhen)
function HILFEN() {
  const s = window.__spiel;
  s.qualitaet.setzeModus('mittel'); s.einstellungen.hinweise = false; s.ui.verbergeHinweis(); s.pferd.verhalten.zustand.an = false;
  const k = s.erweiterungen.klang, m = k.maschine;
  window.T = {
    jahr(f, uhr) { const J = s.CONFIG.jahr, h = uhr + 24; J.startAnteil = (((f - (h - s.CONFIG.zeit.startStunde) / (4 * J.jahreszeitStunden)) % 1) + 1) % 1; s.tageslauf.zustand.versatz = 0; s.tageslauf.setzeStunden(h); s.jahr.aktualisiere(); s.wetter.aktualisiere(0, 0); s.setzeUmweltSofort(); return s.jahr.werte.jahreszeit; },
    wetter(art, werte = {}) { const w = s.wetter.zustand; s.wetter.halteFest(art); Object.assign(w, s.CONFIG.wetter.lagen[art], { name: s.CONFIG.wetter.lagen[art].name, bodenNass: 0, matsch: 0, schneedecke: 0, eis: 0 }, werte); s.wetter.aktualisiere(0, 0); Object.assign(w, werte); s.setzeUmweltSofort(); s.bewegung.pruefeUntergrund(); },
    start(x, zz, gier = 0) { if (s.reiten.zustand.zustand !== 'frei') s.setzePferd(60, 60, 0, false); s.kam.zustand.modus = 'schulter'; s.kam.zustand.gier = gier; s.setzeFigur(x, zz, gier); s.f.ausdauer = 100; s.f.erschoepft = false; s.wirkung.wende({}); m.setzeHoerer(s.f.pos.x, s.f.pos.y + 1.66, s.f.pos.z, gier); },
    haus(id, lx, lz, gier = 0) { const g = s.dorf.gebaeude.find((q) => q.id === id), p = s.dorf.welt(g, lx, lz); this.start(p.x, p.z, gier); return g; },
    bilder: async (n = 2) => { for (let i = 0; i < n; i++) await new Promise((r) => requestAnimationFrame(r)); },
    schlaf: (ms) => new Promise((r) => setTimeout(r, ms)),
    // Sollwerte in kurzer Form
    soll() { const q = k.sollwerte(), aus = {}; for (const [n, v] of Object.entries(q)) aus[n] = v && typeof v === 'object' ? { ...v } : v; return aus; },
  };
  // Messung am Ausgang des Spiels: Leistung links und rechts sowie Anteil der Höhen (über 3 kHz). Gezählt wird im
  // Tonfaden (AudioWorklet), lückenlos und unabhängig davon, wie lange ein Bild dauert: Ein Abtasten aus der
  // Bildschleife verpasst auf einem langsamen Rechner die kurzen Klänge.
  const ak = s.ton.kontext;
  const MESS = `class Mess extends AudioWorkletProcessor {
    constructor() {
      super(); this.null();
      const w = 2 * Math.PI * 3000 / sampleRate, c = Math.cos(w), al = Math.sin(w) / (2 * 0.7071), a0 = 1 + al;
      this.b0 = (1 + c) / 2 / a0; this.b1 = -(1 + c) / a0; this.b2 = this.b0; this.a1 = -2 * c / a0; this.a2 = (1 - al) / a0;
      this.port.onmessage = (e) => { if (e.data === 'null') this.null(); else this.port.postMessage({ l: this.l, r: this.r, hoch: this.hoch, n: this.n }); };
    }
    null() { this.l = 0; this.r = 0; this.hoch = 0; this.n = 0; this.x1 = 0; this.x2 = 0; this.y1 = 0; this.y2 = 0; }
    process(ein) {
      const e = ein[0]; if (!e || !e[0]) return true;
      const a = e[0], b = e[1] || e[0];
      for (let i = 0; i < a.length; i++) {
        this.l += a[i] * a[i]; this.r += b[i] * b[i];
        const x = (a[i] + b[i]) * 0.5, y = this.b0 * x + this.b1 * this.x1 + this.b2 * this.x2 - this.a1 * this.y1 - this.a2 * this.y2;
        this.x2 = this.x1; this.x1 = x; this.y2 = this.y1; this.y1 = y; this.hoch += y * y;
      }
      this.n += a.length; return true;
    }
  }
  registerProcessor('mess', Mess);`;
  // (der Zähler wird gleich hier angelegt: Bis zur ersten Messung ist er bereit)
  let mess = null;
  const bereit = ak.audioWorklet.addModule(URL.createObjectURL(new Blob([MESS], { type: 'application/javascript' }))).then(() => {
    mess = new AudioWorkletNode(ak, 'mess', { numberOfInputs: 1, numberOfOutputs: 0, channelCount: 2, channelCountMode: 'explicit', channelInterpretation: 'discrete' });
    s.ton.ausgang.connect(mess);
  });
  window.T.messe = async (ms = 450) => {
    if (!mess) await bereit;
    mess.port.postMessage('null');
    await new Promise((q) => setTimeout(q, ms));
    const w = await new Promise((q) => { mess.port.onmessage = (e) => q(e.data); mess.port.postMessage('lies'); });
    // (auf die Soll-Dauer bezogen: Dauert das Warten auf einem langsamen Rechner länger, kommt nur Stille hinzu)
    const soll = ms / 1000 * ak.sampleRate;
    return { links: Math.sqrt(w.l / soll), rechts: Math.sqrt(w.r / soll), hoehen: w.hoch / ((w.l + w.r) * 0.5 + 1e-30), proben: w.n };
  };
  s.setzePferd(60, 60, 0, false);
  // (Für die Tonprüfung wird der Boden nicht gezeichnet: Ohne Grafikkarte dauert ein Bild mit Bodentexturen so lange,
  // dass die Messung am Tonausgang die kurzen Klänge verpasst.)
  s.gelaende.netz.visible = false; s.gelaende.wegNetz.visible = false;
}

const server = await starteServer();
let abbruch = null;
try {
  const { browser, seite, fehler } = await oeffne({ breite: 1024, hoehe: 700, umwelt: true });
  // Vor der ersten Berührung gibt es keinen Ton; die Dateien stehen nicht in der Gruppe „start“
  const vorher = await z(seite, () => { const s = window.__spiel, v = Object.values(s.medien.verzeichnis).filter((e) => e.gruppe === 'klang'); return { kontext: !!s.ton.kontext, klang: v.length, start: v.filter((e) => e.gruppe === 'start').length, schleifen: v.filter((e) => e.schleife).length, erweiterung: !!s.erweiterungen.klang }; });
  await seite.click('#s-neu'); await seite.click('#b-start');
  await z(seite, HILFEN);

  // ======================= Laden =======================
  console.log('\n— Dateien und Laden —');
  await seite.waitForFunction(() => { const l = window.__spiel.erweiterungen.klang.maschine.ladeZustand(); return l.geladen >= 90 && l.wartend === 0 && l.unterwegs === 0; }, null, { timeout: 120000 }).catch(() => {});
  const lade = await z(seite, () => {
    const s = window.__spiel, k = s.erweiterungen.klang, m = k.maschine, v = s.medien.verzeichnis;
    const einzel = Object.keys(v).filter((id) => v[id].gruppe === 'klang' && !v[id].schleife), schleifen = Object.keys(v).filter((id) => v[id].schleife);
    return { lade: m.ladeZustand(), fehler: [...s.medien.zustand.fehler], einzel: einzel.length, fertig: einzel.filter((id) => s.medien.tonFertig(id)).length,
      schleifen: schleifen.length, schleifenFertig: schleifen.filter((id) => s.medien.tonFertig(id)), saetze: [...m.saetze.keys()].length, kontext: s.ton.kontext.state,
      // (Etappe M6: Die Sätze des Gasthauses, gh_…, sind im Programm erzeugte Klänge, keine Dateien)
      leer: [...m.saetze.entries()].filter(([n, ids]) => !n.startsWith('gh_') && ids.some((id) => !v[id])).map(([n]) => n) };
  });
  pruefe('Der Ton startet erst nach der ersten Berührung; die Tondateien gehören nicht zur Gruppe „start“', !vorher.kontext && vorher.erweiterung && vorher.klang >= 100 && vorher.start === 0 && lade.kontext === 'running', `${vorher.klang} Dateien, davon ${vorher.schleifen} Schleifen`);
  pruefe('Alle Einzelklänge laden und entschlüsseln im Hintergrund ohne Fehler', lade.fehler.length === 0 && lade.lade.fehlt.length === 0 && lade.fertig === lade.einzel && lade.einzel >= 90 && lade.leer.length === 0, `${lade.fertig} von ${lade.einzel} Einzelklängen, ${lade.saetze} Sätze`);
  pruefe('Schleifen werden nur vorab geholt und erst bei Bedarf entschlüsselt', lade.schleifen === 10 && lade.schleifenFertig.length < 10 && !lade.schleifenFertig.includes('aeste'), `entschlüsselt: ${lade.schleifenFertig.join(', ') || 'keine'}`);
  // Dateien auf der Platte: Format, Dauer der Schleifen, Gesamtgröße
  {
    const ordner = path.join(HIER, '..', 'public', 'medien', 'ton'), dateien = fs.readdirSync(ordner).filter((n) => n.endsWith('.mp3'));
    const summe = dateien.reduce((a, n) => a + fs.statSync(path.join(ordner, n)).size, 0);
    const probe = spawnSync('ffprobe', ['-version']);
    let ok = true, info = `${dateien.length} Dateien, ${(summe / 1048576).toFixed(2)} MB`;
    if (probe.status === 0) {
      const schlecht = [];
      for (const n of dateien) {
        const a = spawnSync('ffprobe', ['-v', 'error', '-show_entries', 'stream=codec_name,sample_rate,channels,bit_rate:format=duration', '-of', 'json', path.join(ordner, n)], { encoding: 'utf8' });
        const j = JSON.parse(a.stdout || '{}'), st = (j.streams || [])[0] || {}, dauer = Number((j.format || {}).duration);
        const schleife = /^(voegel|grillen|wind|laub|aeste|regen_leicht|regen_stark|bach|teich|feuer)\.mp3$/.test(n);
        if (st.codec_name !== 'mp3' || Number(st.sample_rate) !== 44100 || Number(st.bit_rate) > 129000 || Number(st.bit_rate) < 95000 || (schleife ? dauer < 15 || dauer > 40 : st.channels !== 1 || dauer > 11)) schlecht.push(n);
      }
      ok = schlecht.length === 0; if (!ok) info += `; abweichend: ${schlecht.slice(0, 5).join(', ')}`;
    } else info += ' (ffprobe fehlt: Format ungeprüft)';
    pruefe('Tondateien: MP3 mit 44,1 kHz und 96 bis 128 kbit/s, Schleifen 15 bis 40 s, zusammen höchstens 8 MB', ok && summe <= 8 * 1048576 && dateien.length >= 100, info);
  }

  // ======================= Schritte =======================
  console.log('\n— Schritte, Pferd, Varianten —');
  const schritte = await z(seite, () => {
    const s = window.__spiel, T = window.T, k = s.erweiterungen.klang, m = k.maschine, aus = { je: {}, gehen: {} }; s.spiel.pausiert = true;
    T.jahr(0.45, 12); T.wetter('wolken'); T.start(-200, 200);
    // Zuordnung je Untergrund (die Klangart vergibt das alte Modul, den Satz die Erweiterung)
    for (const u of ['gras', 'waldboden', 'weg', 'hof', 'ufer', 'sand', 'matsch', 'fels', 'eis', 'schnee', 'hindernis', 'flachwasser']) {
      const r0 = m.zaehler.rueckfall, g0 = m.zaehler.gespielt; s.umweltton.schritt(u, 0.6);
      aus.je[u] = { art: k.zaehler.letzterSchritt, satz: m.zaehler.gespielt > g0 ? m.zaehler.letzter.satz : null, klang: s.umweltton.zaehler.letzterKlang, rueckfall: m.zaehler.rueckfall - r0, bus: m.zaehler.letzter && m.zaehler.letzter.bus };
    }
    // im Gehen: Wiese, Übungsplatz, Wald; im Holzhaus Holz, im Erdgeschoss des Steinhauses Stein, im Obergeschoss Holz
    const OST = Math.PI / 2, gehe = (x, zz) => { T.start(x, zz, OST); const z0 = s.umweltton.zaehler.schritt; s.simuliere(1.6, { y: 1 }); return { art: k.zaehler.letzterSchritt, schritte: s.umweltton.zaehler.schritt - z0 }; };
    aus.gehen.gras = gehe(-200, 200); aus.gehen.hof = gehe(-8, 2); aus.gehen.wald = gehe(-40, -80);
    const tritt = () => { s.umweltton.schritt('hindernis', 0.5); return k.zaehler.letzterSchritt; };
    T.haus('leiterhaus', 0.8, 1.2); aus.holzhaus = tritt();
    const st = T.haus('steinhaus', 0.2, -1.2); aus.steinhaus = tritt();
    s.setzeFigur(s.f.pos.x, s.f.pos.z, 0, st.y0 + st.ober.hoehe + 0.02); aus.steinhausOben = tritt();
    T.start(-9, -14.4); s.setzeFigur(-9, -14.4, 0, s.gelaende.hoehe(-9, -14.4) + 1.44); aus.podest = tritt();
    T.start(4, -8); aus.balken = tritt();
    // Schleichen ist leiser, ein kräftiger Tritt lauter (ohne Zufallsabweichung gemessen)
    const S = s.CONFIG.klang.streuung, alt = { ...S }; S.pegel = 0; S.ton = 0;
    T.start(-200, 200); s.umweltton.schritt('gras', 0.12); aus.leise = m.zaehler.letzter.pegel; s.umweltton.schritt('gras', 1); aus.laut = m.zaehler.letzter.pegel; Object.assign(S, alt);
    // Varianten: nie zweimal dieselbe hintereinander, alle kommen vor; Tonhöhe und Pegel weichen leicht ab
    const folge = [], raten = new Set(), pegel = new Set();
    for (let i = 0; i < 60; i++) { const q = m.spiele('schritt_erde', { pegel: 0.5, bus: 'nah' }); folge.push(q.id); raten.add(q.rate.toFixed(4)); pegel.add(q.pegel.toFixed(4)); }
    aus.varianten = { zahl: new Set(folge).size, doppelt: folge.filter((id, i) => i > 0 && id === folge[i - 1]).length, raten: raten.size, pegel: pegel.size, satz: m.saetze.get('schritt_erde').length };
    const rmin = Math.min(...[...raten].map(Number)), rmax = Math.max(...[...raten].map(Number));
    aus.varianten.spanne = [rmin, rmax];
    return aus;
  });
  const J = schritte.je;
  pruefe('Je Untergrund der passende Schrittklang (Gras, Laub, Erde, Sand, Matsch, Kies, Stein, Schnee, Holz); Wasser bleibt prozedural',
    J.gras.satz === 'schritt_gras' && J.waldboden.satz === 'schritt_laub' && J.weg.satz === 'schritt_erde' && J.hof.satz === 'schritt_erde' && J.ufer.satz === 'schritt_erde' && J.sand.satz === 'schritt_sand'
    && J.matsch.satz === 'schritt_matsch' && J.fels.satz === 'schritt_kies' && J.eis.satz === 'schritt_stein' && J.schnee.satz === 'schritt_schnee' && J.hindernis.satz === 'schritt_holz' && J.flachwasser.satz === null && J.flachwasser.art === null,
    Object.entries(J).map(([u, d]) => `${u}: ${d.satz ? d.satz.replace('schritt_', '') : 'prozedural'}`).join(', '));
  pruefe('Die Klangarten der alten Zählung bleiben (gras, laub, erde, sand, matsch, stein, schnee, holz, wasser); kein Rückfall, Schritte klingen ungedämpft',
    J.gras.klang === 'gras' && J.waldboden.klang === 'laub' && J.hof.klang === 'erde' && J.sand.klang === 'sand' && J.matsch.klang === 'matsch' && J.fels.klang === 'stein' && J.schnee.klang === 'schnee' && J.hindernis.klang === 'holz' && J.flachwasser.klang === 'wasser'
    && Object.values(J).every((d) => d.rueckfall === 0) && J.gras.bus === 'nah');
  pruefe('Im Gehen: Wiese Gras, Übungsplatz Erde, Wald Laub; im Holzhaus Holz, im Steinhaus unten Stein und oben Holz, auf dem Steinpodest Stein, auf dem Balken Holz',
    schritte.gehen.gras.art === 'gras' && schritte.gehen.gras.schritte >= 3 && schritte.gehen.hof.art === 'erde' && schritte.gehen.wald.art === 'laub' && schritte.holzhaus === 'holz' && schritte.steinhaus === 'stein' && schritte.steinhausOben === 'holz' && schritte.podest === 'stein' && schritte.balken === 'holz',
    `${schritte.gehen.gras.schritte} Schritte in 1,6 s; ${schritte.holzhaus}/${schritte.steinhaus}/${schritte.steinhausOben}/${schritte.podest}/${schritte.balken}`);
  pruefe('Schleichen ist deutlich leiser als ein kräftiger Tritt', schritte.leise > 0 && schritte.leise < schritte.laut * 0.5, `${f2(schritte.leise)} gegen ${f2(schritte.laut)}`);
  const V = schritte.varianten;
  pruefe('Varianten: nie zweimal dieselbe hintereinander, alle kommen vor, Tonhöhe und Pegel weichen leicht ab', V.doppelt === 0 && V.zahl === V.satz && V.satz >= 4 && V.raten > 30 && V.pegel > 30 && V.spanne[0] > 0.9 && V.spanne[1] < 1.1, `${V.zahl} Varianten, Tonhöhe ${f2(V.spanne[0])} bis ${f2(V.spanne[1])}`);

  const pferd = await z(seite, () => {
    const s = window.__spiel, T = window.T, k = s.erweiterungen.klang, m = k.maschine, aus = { je: {} }, t = s.pferdeton;
    s.setzePferd(-200, 190, 0, false); T.start(-200, 200);
    for (const u of ['gras', 'weg', 'hof', 'fels', 'sand', 'schnee', 'matsch', 'flachwasser']) {
      const h0 = t.zaehler.huf, g0 = m.zaehler.gespielt; const klang = t.huf(u, 0.6, 1);
      aus.je[u] = { satz: k.zaehler.letzterHuf, gespielt: m.zaehler.gespielt - g0, gezaehlt: t.zaehler.huf - h0, klang, tiefpass: m.zaehler.letzter.tiefpass, pegel: m.zaehler.letzter.pegel, abstand: m.zaehler.letzter.abstand };
    }
    const z0 = { ...t.zaehler }; t.schnauben(1); aus.schnauben = m.zaehler.letzter.satz; t.wiehern(1); aus.wiehern = m.zaehler.letzter.satz;
    aus.gezaehlt = [t.zaehler.schnauben - z0.schnauben, t.zaehler.wiehern - z0.wiehern];
    // Wiehern beim Aufsitzen: gelegentlich (hier: immer bzw. nie)
    const P = s.CONFIG.klang.pferd, alt = P.wiehernBeimAufsitzen; s.spiel.pausiert = false;
    P.wiehernBeimAufsitzen = 1; let w0 = t.zaehler.wiehern; s.ereignisse.melde('reiten', { art: 'aufgesessen' }); s.simuliere(0.5); aus.sofort = t.zaehler.wiehern - w0; s.simuliere(1.0); aus.immer = t.zaehler.wiehern - w0;
    P.wiehernBeimAufsitzen = 0; w0 = t.zaehler.wiehern; s.ereignisse.melde('reiten', { art: 'aufgesessen' }); s.simuliere(1.5); aus.nie = t.zaehler.wiehern - w0; P.wiehernBeimAufsitzen = alt;
    // im Trab über den Hof: Hufschläge im Takt der Hufereignisse, harter Klang
    s.setzePferd(-10, 2, Math.PI / 2, true); const h0 = t.zaehler.huf, g0 = m.zaehler.gespielt; s.simuliere(2, { y: 1, trab: true });
    aus.trab = { schlaege: t.zaehler.huf - h0, gespielt: m.zaehler.gespielt - g0, satz: k.zaehler.letzterHuf, klang: t.zaehler.letzterKlang };
    s.setzePferd(60, 60, 0, false); s.spiel.pausiert = true;
    return aus;
  });
  const PJ = pferd.je;
  pruefe('Hufschlag je Untergrund: weich auf Gras und Sand, hart auf Weg, Hof und Fels, gedämpft im Schnee; im Wasser prozedural; die Zähler zählen weiter',
    PJ.gras.satz === 'huf_weich' && PJ.sand.satz === 'huf_weich' && PJ.weg.satz === 'huf_hart' && PJ.hof.satz === 'huf_hart' && PJ.fels.satz === 'huf_hart' && PJ.schnee.satz === 'huf_weich' && PJ.schnee.tiefpass > 0 && PJ.matsch.tiefpass > 0
    && PJ.flachwasser.satz === null && PJ.flachwasser.gespielt === 0 && Object.values(PJ).every((d) => d.gezaehlt === 1) && PJ.gras.klang === 'gras' && PJ.weg.klang === 'erde' && PJ.fels.klang === 'stein' && PJ.flachwasser.klang === 'wasser',
    Object.entries(PJ).map(([u, d]) => `${u}: ${d.satz || 'prozedural'}`).join(', '));
  pruefe('Schnauben und Wiehern als Aufnahme; beim Aufsitzen wiehert das Pferd gelegentlich (mit kurzer Verzögerung)', pferd.schnauben === 'schnauben' && pferd.wiehern === 'wiehern' && pferd.gezaehlt.join() === '1,1' && pferd.sofort === 0 && pferd.immer === 1 && pferd.nie === 0);
  pruefe('Im Trab über den Hof: Hufschlag im Takt der Hufereignisse, keine Dauerschleife', pferd.trab.schlaege >= 6 && pferd.trab.gespielt >= pferd.trab.schlaege && pferd.trab.satz === 'huf_hart' && pferd.trab.klang === 'erde', `${pferd.trab.schlaege} Schläge in 2 s`);

  // ======================= Schleifen: Sollwerte =======================
  console.log('\n— Umgebung: Schleifen nach Wetter, Jahreszeit, Tageszeit und Nähe —');
  const soll = await z(seite, () => {
    const s = window.__spiel, T = window.T, aus = {}, wz = s.wetter.zustand;
    const fu = s.WELT.baeche[0].furten[0], te = s.WELT.teiche[0], M = s.DORF.mitte;
    const bei = (f, uhr, wetter = 'sonne', werte = {}, ort = [-200, 200]) => { T.jahr(f, uhr); T.wetter(wetter, werte); T.start(ort[0], ort[1]); return T.soll(); };
    // Vögel: Tageszeit, Jahreszeit, Regen, Nebel
    aus.fruehlingTag = bei(0.3, 11); aus.fruehlingNacht = bei(0.3, 1); aus.sommerTag = bei(0.55, 11); aus.herbstTag = bei(0.75, 12); aus.winterTag = bei(0.03, 12);
    aus.regenTag = bei(0.3, 11, 'regen'); aus.nebelTag = bei(0.3, 11, 'nebel'); aus.morgen = bei(0.3, 5.6);
    // Grillen: Sommernacht, nicht am Tag, nicht im Winter
    aus.sommerNacht = bei(0.55, 23.5); aus.winterNacht = bei(0.03, 23.5); aus.sommerNachtRegen = bei(0.55, 23.5, 'regen');
    aus.temperaturSommernacht = wz.temperatur;
    // Wind: nach Windstärke; im Wald Laub (Sommer) bzw. kahle Äste (Winter)
    aus.still = bei(0.5, 12, 'sonne', { windStaerke: 0.05, wind: 0.05 }); aus.sturm = bei(0.5, 12, 'wolken', { windStaerke: 0.9, wind: 0.9 });
    aus.waldSommer = bei(0.5, 12, 'wolken', { windStaerke: 0.6, wind: 0.6 }, [-40, -80]); aus.waldWinter = bei(0.03, 12, 'wolken', { windStaerke: 0.6, wind: 0.6 }, [-40, -80]);
    aus.feldSommer = bei(0.5, 12, 'wolken', { windStaerke: 0.6, wind: 0.6 });
    // Regen in zwei Stärken; Schnee rauscht nicht
    aus.niesel = bei(0.45, 14, 'regen', { regen: 0.2, regenfall: 0.2, niederschlag: 0.2 }); aus.guss = bei(0.45, 14, 'gewitter', { regen: 1, regenfall: 1, niederschlag: 1 });
    aus.schnee = bei(0.03, 12, 'schnee'); aus.schneefall = wz.schneefall;
    // Bach und Teich: nach Nähe, mit Ort; unter tragendem Eis still
    aus.amBach = bei(0.3, 11, 'sonne', {}, [fu.x - 6, fu.z]); aus.bachAbstand = Math.hypot(aus.amBach.bach ? aus.amBach.bach.x - s.f.pos.x : 99, aus.amBach.bach ? aus.amBach.bach.z - s.f.pos.z : 99);
    aus.fernVomBach = bei(0.3, 11); aus.amTeich = bei(0.3, 11, 'sonne', {}, [te.x + te.radius + 2, te.z]);
    aus.eis = bei(0.03, 12, 'wolken', { eis: 1 }, [fu.x - 6, fu.z]); aus.eisTraegt = s.gelaende.eisTraegt;
    // Feuer: nächstes Feuer; fern davon die Fackel; sonst nichts
    aus.amFeuer = bei(0.3, 11, 'sonne', {}, [M.x - 3.5, M.z - 4.2]);
    T.start(-200, 200); aus.ohneFeuer = T.soll().feuer; s.fackel.setze(true); aus.fackel = T.soll().feuer; s.fackel.setze(false);
    T.jahr(0.3, 11); T.wetter('sonne'); T.start(-200, 200);
    return aus;
  });
  const S = soll;
  pruefe('Vögel: am Tag, nachts still; stark im Frühling und Sommer, spärlich im Herbst, fast still im Winter', S.fruehlingTag.voegel > 0.4 && S.fruehlingNacht.voegel === 0 && S.sommerTag.voegel > 0.6 * S.fruehlingTag.voegel && S.herbstTag.voegel < 0.45 * S.fruehlingTag.voegel && S.herbstTag.voegel > 0.1 * S.fruehlingTag.voegel && S.winterTag.voegel < 0.1 * S.fruehlingTag.voegel,
    `Frühling ${f2(S.fruehlingTag.voegel)}, Sommer ${f2(S.sommerTag.voegel)}, Herbst ${f2(S.herbstTag.voegel)}, Winter ${f2(S.winterTag.voegel)}, Nacht ${f2(S.fruehlingNacht.voegel)}`);
  pruefe('Vögel: leiser bei Regen und Nebel, in der Morgendämmerung schon zu hören', S.regenTag.voegel < 0.5 * S.fruehlingTag.voegel && S.nebelTag.voegel < 0.75 * S.fruehlingTag.voegel && S.nebelTag.voegel > 0 && S.morgen.voegel > 0.05, `Regen ${f2(S.regenTag.voegel)}, Nebel ${f2(S.nebelTag.voegel)}, Morgen ${f2(S.morgen.voegel)} (Tag ${f2(S.morgen.tag)})`);
  pruefe('Grillen: in der Sommernacht, nicht am Tag, nicht im Winter, nicht bei Regen', S.sommerNacht.grillen > 0.25 && S.sommerTag.grillen === 0 && S.winterNacht.grillen === 0 && S.sommerNachtRegen.grillen < 0.5 * S.sommerNacht.grillen, `Sommernacht ${f2(S.sommerNacht.grillen)} bei ${f2(S.temperaturSommernacht)} °C, bei Regen ${f2(S.sommerNachtRegen.grillen)}`);
  pruefe('Wind nach Windstärke; im Wald rauscht im Sommer das Laub, im Winter pfeift es in kahlen Ästen, auf freiem Feld keins von beiden', S.sturm.wind > 8 * S.still.wind && S.sturm.wind > 0.6 && S.waldSommer.laub > 0.2 && S.waldSommer.aeste < 0.03 && S.waldWinter.aeste > 0.2 && S.waldWinter.laub < 0.01 && S.feldSommer.laub < 0.03 && S.waldSommer.wald > 0.8 && S.feldSommer.wald < 0.1,
    `still ${f2(S.still.wind)}, Sturm ${f2(S.sturm.wind)}; Wald Sommer Laub ${f2(S.waldSommer.laub)}, Winter Äste ${f2(S.waldWinter.aeste)}`);
  pruefe('Regen in zwei Stärken; Schneefall rauscht nicht', S.niesel.regen_leicht > 0.3 && S.niesel.regen_stark === 0 && S.guss.regen_stark > 0.7 && S.guss.regen_leicht < 0.05 && S.fruehlingTag.regen_leicht === 0 && S.schnee.regen_leicht === 0 && S.schnee.regen_stark === 0 && S.schneefall > 0.3,
    `leicht ${f2(S.niesel.regen_leicht)}/${f2(S.niesel.regen_stark)}, stark ${f2(S.guss.regen_leicht)}/${f2(S.guss.regen_stark)}`);
  pruefe('Bach und Teichufer als räumliche Quellen nach Nähe zum Wasser; unter tragendem Eis still', S.amBach.bach && S.amBach.bach.pegel > 0.5 && S.bachAbstand < 9 && !S.fernVomBach.bach && !S.fernVomBach.teich && S.amTeich.teich && S.amTeich.teich.pegel > 0.1 && !S.amTeich.bach && S.eisTraegt && !S.eis.bach,
    `Bach ${S.amBach.bach ? f2(S.amBach.bach.pegel) : '—'} in ${f2(S.bachAbstand)} m, Teich ${S.amTeich.teich ? f2(S.amTeich.teich.pegel) : '—'}`);
  pruefe('Feuer als räumliche Schleife am nächsten Feuer; fern davon knistert leise die Fackel', S.amFeuer.feuer && S.amFeuer.feuer.quelle === 'feuer1' && S.amFeuer.feuer.pegel > 0.3 && S.ohneFeuer === null && S.fackel && S.fackel.quelle === 'fackel' && S.fackel.pegel < 0.5 * S.amFeuer.feuer.pegel,
    `am Feuer ${S.amFeuer.feuer ? f2(S.amFeuer.feuer.pegel) : '—'}, Fackel ${S.fackel ? f2(S.fackel.pegel) : '—'}`);

  // Die Schleifen folgen den Sollwerten (in Echtzeit): Frühlingstag → Gewitter im Wald → Sommernacht
  const lauf = async (vor, bedingung) => { await z(seite, vor); await seite.waitForFunction(bedingung, null, { timeout: 30000 }).catch(() => {}); return z(seite, () => window.__spiel.erweiterungen.klang.maschine.lies().schleifen); };
  const istTag = await lauf(() => { const T = window.T; T.jahr(0.3, 11); T.wetter('sonne'); T.start(-200, 200); },
    () => { const q = window.__spiel.erweiterungen.klang.maschine.lies().schleifen; return q.voegel.laeuft && q.voegel.ist > 0.9 * q.voegel.ziel && q.voegel.ziel > 0.4; });
  const istGewitter = await lauf(() => { const T = window.T; T.jahr(0.5, 15); T.wetter('gewitter'); T.start(-40, -80); },
    () => { const q = window.__spiel.erweiterungen.klang.maschine.lies().schleifen; return q.regen_stark.laeuft && q.regen_stark.ist > 0.6 && q.laub.laeuft && q.laub.ist > 0.3 && q.voegel.ist < 0.05; });
  const istNacht = await lauf(() => { const T = window.T; T.jahr(0.55, 23.5); T.wetter('sonne'); T.start(-200, 200); },
    () => { const q = window.__spiel.erweiterungen.klang.maschine.lies().schleifen; return q.grillen.laeuft && q.grillen.ist > 0.25 && q.regen_stark.ist < 0.03 && !q.voegel.laeuft; });
  pruefe('Die Schleifen folgen weich: Vögel am Frühlingstag; im Gewitter starker Regen, Wind und Laub statt Vögeln; in der Sommernacht Grillen',
    istTag.voegel.laeuft && istTag.voegel.ist > 0.4 && istGewitter.regen_stark.ist > 0.6 && istGewitter.wind.ist > 0.5 && istGewitter.laub.ist > 0.3 && istGewitter.voegel.ist < 0.05 && istNacht.grillen.ist > 0.25 && istNacht.regen_stark.ist < 0.03 && !istNacht.voegel.laeuft,
    `Tag: Vögel ${f2(istTag.voegel.ist)}; Gewitter: Regen ${f2(istGewitter.regen_stark.ist)}, Wind ${f2(istGewitter.wind.ist)}, Laub ${f2(istGewitter.laub.ist)}; Nacht: Grillen ${f2(istNacht.grillen.ist)}`);
  // Überblendung am Schleifenende: Der nächste Durchlauf setzt ein, bevor der laufende endet
  const naht = await z(seite, async () => {
    const s = window.__spiel, T = window.T, m = s.erweiterungen.klang.maschine, q = m.schleifen.get('grillen'), ak = s.ton.kontext, aus = { blende: s.CONFIG.klang.schleife.blende };
    // (auf einem langsamen Rechner hat die Schleife bis hierher schon einmal gewechselt: nur den laufenden Durchlauf zählen)
    q.teile = q.teile.filter((t) => t.ende > ak.currentTime).slice(-1);
    aus.dauer = s.medien.tonFertig('grillen').duration; aus.teile0 = q.teile.length;
    // (das Ende des laufenden Durchlaufs heranholen: als läge es in 0,8 s)
    q.naechster = ak.currentTime + 0.8; const t0 = performance.now();
    while (performance.now() - t0 < 40000 && q.teile.length < 2) await T.bilder(1);
    aus.teile = q.teile.length; aus.versatz = q.teile.length > 1 ? q.teile[q.teile.length - 1].ende - ak.currentTime : 0; aus.naechster = q.naechster - ak.currentTime;
    return aus;
  });
  pruefe('Schleifenende: Der nächste Durchlauf wird rechtzeitig eingeplant und überblendet weich', naht.teile0 === 1 && naht.teile >= 2 && naht.versatz > naht.dauer - 3 && naht.naechster > naht.dauer - naht.blende - 3 && naht.blende >= 1, `Schleife ${f2(naht.dauer)} s, Blende ${f2(naht.blende)} s; Durchläufe ${naht.teile0} → ${naht.teile}, Ende in ${f2(naht.versatz)} s, nächster in ${f2(naht.naechster)} s`);

  // ======================= Räumliche Quellen =======================
  console.log('\n— Räumliche Quellen, Tiefpass im Haus —');
  const raum = await z(seite, async () => {
    const s = window.__spiel, T = window.T, m = s.erweiterungen.klang.maschine, aus = {}; s.spiel.pausiert = true;
    T.jahr(0.3, 11); T.wetter('sonne', { windStaerke: 0, wind: 0 }); T.start(-200, 200, 0);
    const p = s.f.pos, y = p.y + 1.66;
    // Blick nach Süden (+z): Westen (−x) liegt rechts
    aus.pegel = [3, 10, 20, 30, 40, 60].map((d) => m.raum(p.x, y, p.z + d, 40).pegel);
    aus.rechts = m.raum(p.x - 12, y, p.z, 40).pan; aus.links = m.raum(p.x + 12, y, p.z, 40).pan; aus.vorn = m.raum(p.x, y, p.z + 12, 40).pan; aus.nahRechts = m.raum(p.x - 1, y, p.z, 40).pan;
    // dieselbe Quelle nach einer Kehrtwende: die Seiten tauschen
    m.setzeHoerer(p.x, y, p.z, Math.PI); aus.rechtsGedreht = m.raum(p.x - 12, y, p.z, 40).pan; m.setzeHoerer(p.x, y, p.z, 0);
    // am Tonausgang gemessen: Hammer rechts bzw. links, nah bzw. fern (Dauergeräusche dafür stumm)
    m.setzeUmgebung(0); await T.schlaf(400);
    const S = s.CONFIG.klang.streuung, alt = { ...S }; S.pegel = 0; S.ton = 0;
    const schlag = async (dx, dz) => { await T.schlaf(350); m.setzeHoerer(p.x, y, p.z, 0); const q = m.spiele('hammer', { pegel: 0.9, ort: { x: p.x + dx, y, z: p.z + dz }, weite: 40, rang: 9 }); const w = await T.messe(650); return { ...w, pan: q.pan, pegel: q.pegel, hoerbar: q.hoerbar }; };
    aus.mRechts = await schlag(-12, 0); aus.mLinks = await schlag(12, 0); aus.mNah = await schlag(0, 4); aus.mFern = await schlag(0, 30);
    Object.assign(S, alt);
    return aus;
  });
  const P = raum.pegel;
  pruefe('Räumliche Quelle: Der Pegel fällt mit der Entfernung und endet an der Hörweite', P[0] > 0.95 && P[1] < P[0] && P[2] < P[1] && P[3] < P[2] && P[3] > 0 && P[4] === 0 && P[5] === 0, P.map(f2).join(' > '));
  pruefe('Die Seite stimmt: rechts von der Kamera nach rechts, links nach links, voraus in der Mitte; nahe Quellen rücken zur Mitte; nach einer Kehrtwende vertauscht', raum.rechts > 0.5 && raum.links < -0.5 && Math.abs(raum.vorn) < 0.01 && raum.nahRechts > 0 && raum.nahRechts < 0.4 * raum.rechts && raum.rechtsGedreht < -0.5,
    `rechts ${f2(raum.rechts)}, links ${f2(raum.links)}, voraus ${f2(raum.vorn)}, nah rechts ${f2(raum.nahRechts)}`);
  pruefe('Am Tonausgang gemessen: Eine Quelle rechts klingt rechts lauter, eine links links; die ferne ist leiser als die nahe',
    raum.mRechts.rechts > 3e-4 && raum.mLinks.links > 3e-4 && raum.mNah.links + raum.mNah.rechts > 3e-4 && raum.mRechts.rechts > 1.8 * raum.mRechts.links && raum.mLinks.links > 1.8 * raum.mLinks.rechts && raum.mNah.links + raum.mNah.rechts > 1.5 * (raum.mFern.links + raum.mFern.rechts),
    `rechts L/R ${raum.mRechts.links.toFixed(4)}/${raum.mRechts.rechts.toFixed(4)}, links ${raum.mLinks.links.toFixed(4)}/${raum.mLinks.rechts.toFixed(4)}, nah ${(raum.mNah.links + raum.mNah.rechts).toFixed(4)}, fern ${(raum.mFern.links + raum.mFern.rechts).toFixed(4)}`);

  // ----- Tiefpass im Haus -----
  const innenSoll = async (id, lx, lz, tuer) => {
    await z(seite, ({ id, lx, lz, tuer }) => { const s = window.__spiel; if (id) { window.T.haus(id, lx, lz); s.dorf.setzeOffen(`${id}-tuer`, tuer ? 1 : 0, true); } else window.T.start(s.dorf.ankunft.x, s.dorf.ankunft.z); }, { id, lx, lz, tuer });
    await seite.waitForFunction(({ id, tuer }) => { const q = window.__spiel.erweiterungen.klang.maschine.lies(); return id ? q.innen === 1 && (tuer ? q.offen > 0.9 : q.offen < 0.1) && Math.abs(q.frequenz - q.frequenzSoll) < 0.08 * q.frequenzSoll : q.innen === 0 && q.frequenz > 15000; }, { id, tuer }, { timeout: 20000 }).catch(() => {});
    return z(seite, async () => {
      const s = window.__spiel, T = window.T, m = s.erweiterungen.klang.maschine, q = m.lies();
      // derselbe Klang über die Außenschiene: Anteil der Höhen am Ausgang
      const S = s.CONFIG.klang.streuung, alt = { ...S }; S.pegel = 0; S.ton = 0; await T.schlaf(300);
      m.spiele('schritt_kies_1', { pegel: 1, bus: 'aussen', rang: 9 }); const w = await T.messe(500); Object.assign(S, alt);
      return { innen: q.innen, offen: q.offen, frequenz: q.frequenz, pegel: q.aussenPegel, hoehen: w.hoehen, laut: w.links };
    });
  };
  const draussen = await innenSoll(null), drin = await innenSoll('wohnhaus1', 2.0, 1.7, false), drinOffen = await innenSoll('wohnhaus1', 2.0, 1.7, true);
  const drinNah = await z(seite, async () => { const s = window.__spiel, T = window.T, m = s.erweiterungen.klang.maschine; await T.schlaf(300); m.spiele('schritt_kies_1', { pegel: 1, bus: 'nah', rang: 9, streuPegel: 0, streuTon: 0 }); const w = await T.messe(500); s.dorf.setzeOffen('wohnhaus1-tuer', 0, true); return w.hoehen; });
  pruefe('Im Haus greift der gemeinsame Tiefpass für Außengeräusche (Grenzfrequenz und Pegel sinken); draußen ist er offen', draussen.innen === 0 && draussen.frequenz > 15000 && draussen.pegel === 1 && drin.innen === 1 && drin.frequenz < 1000 && drin.pegel < 0.7,
    `draußen ${Math.round(draussen.frequenz)} Hz, im Haus ${Math.round(drin.frequenz)} Hz bei Pegel ${f2(drin.pegel)}`);
  pruefe('Eine offene Tür lässt mehr herein', drinOffen.frequenz > 2 * drin.frequenz && drinOffen.pegel > drin.pegel && drinOffen.offen > 0.9, `${Math.round(drinOffen.frequenz)} Hz bei Pegel ${f2(drinOffen.pegel)}`);
  pruefe('Am Tonausgang gemessen: Im Haus fehlen einem Außengeräusch die Höhen; Klänge im selben Raum bleiben ungedämpft', draussen.hoehen > 0.005 && drin.hoehen < 0.25 * draussen.hoehen && drinNah > 3 * drin.hoehen && drin.laut < draussen.laut,
    `Anteil über 3 kHz: draußen ${(draussen.hoehen * 100).toFixed(1)} %, im Haus ${(drin.hoehen * 100).toFixed(2)} %, im selben Raum ${(drinNah * 100).toFixed(1)} %`);

  // ======================= Dorf =======================
  console.log('\n— Dorf, Hoftiere, Glocke, Rufe —');
  const dorf = await z(seite, async () => {
    const s = window.__spiel, T = window.T, k = s.erweiterungen.klang, m = k.maschine, aus = {}, d = s.dorfton, M = s.DORF.mitte;
    m.setzeUmgebung(s.CONFIG.klang.umgebungStandard); s.spiel.pausiert = false;
    T.jahr(0.3, 11); T.wetter('sonne');
    // Tür des Wohnhauses: von der Dorfmitte aus liegt sie im Westen
    const tuer = s.dorf.objekte.get('wohnhaus1-tuer').gruppe.position; T.start(tuer.x + 5, tuer.z, 0);
    const spiel = (fn) => { const z0 = { ...d.zaehler }, g0 = m.zaehler.gespielt; fn(); const q = m.zaehler.letzter; return { satz: m.zaehler.gespielt > g0 ? q.satz : null, pan: q.pan, pegel: q.pegel, bus: q.bus, abstand: q.abstand, zaehler: Object.keys(d.zaehler).filter((n) => d.zaehler[n] !== z0[n]).join() }; };
    aus.tuerAuf = spiel(() => s.dorf.setzeOffen('wohnhaus1-tuer', 1)); aus.tuerZu = spiel(() => s.dorf.setzeOffen('wohnhaus1-tuer', 0));
    aus.truheAuf = spiel(() => s.dorf.setzeOffen('wohnhaus1-truhe-6', 1)); aus.truheZu = spiel(() => s.dorf.setzeOffen('wohnhaus1-truhe-6', 0));
    aus.ladenAuf = spiel(() => s.dorf.setzeOffen('wohnhaus1-laden-0', 1)); aus.ladenZu = spiel(() => s.dorf.setzeOffen('wohnhaus1-laden-0', 0));
    const br = s.dorf.brunnen; aus.winde = spiel(() => d.spiele('brunnen', 1, true, { x: br.x, z: br.z })); aus.platsch = spiel(() => d.spiele('platsch', 1, true, { x: br.x, z: br.z }));
    // Schmied: Hammerschläge am Amboss (räumlich), solange man in der Nähe ist
    const sm = s.dorf.gebaeude.find((g) => g.art === 'schmiede'); T.start(sm.amboss.x + 6, sm.amboss.z + 1, 0);
    const h0 = d.zaehler.hammer, g0 = m.zaehler.gespielt; let hammer = null;
    for (let i = 0; i < 40; i++) { s.simuliere(0.1); if (m.zaehler.letzter && m.zaehler.letzter.satz === 'hammer') hammer = m.zaehler.letzter; }
    aus.hammer = { schlaege: d.zaehler.hammer - h0, gespielt: m.zaehler.gespielt - g0, satz: hammer && hammer.satz, abstand: hammer && hammer.abstand, pan: hammer && hammer.pan };
    // Feuerschleife am Dorffeuer: läuft räumlich, der prozedurale Knackser entfällt
    T.start(M.x - 3.5 + 4, M.z - 6, 0);
    const t0 = performance.now(); while (performance.now() - t0 < 20000 && !(m.schleifen.get('feuer').laeuft && m.deckung('feuer') > 0.9)) await T.bilder(1);
    await T.bilder(2); const fq = m.lies().schleifen.feuer; aus.feuer = { laeuft: fq.laeuft, ziel: fq.ziel, pan: fq.pan, deckung: fq.deckung, bus: fq.bus };
    return aus;
  });
  pruefe('Tür, Truhe, Fensterladen und Brunnen als Aufnahmen am Ort des Geschehens; die alten Zähler zählen weiter',
    dorf.tuerAuf.satz === 'tuer_auf' && dorf.tuerZu.satz === 'tuer_zu' && dorf.truheAuf.satz === 'truhe_auf' && dorf.truheZu.satz === 'truhe_zu' && dorf.ladenAuf.satz === 'laden_auf' && dorf.ladenZu.satz === 'laden_zu' && dorf.winde.satz === 'winde' && dorf.platsch.satz === 'platsch'
    && dorf.tuerAuf.zaehler === 'tuer' && dorf.truheZu.zaehler === 'truhe' && dorf.ladenAuf.zaehler === 'laden' && dorf.winde.zaehler === 'brunnen' && dorf.platsch.zaehler === 'platsch' && dorf.tuerAuf.pan > 0.3 && dorf.tuerAuf.abstand > 3 && dorf.tuerAuf.abstand < 8,
    `Tür ${f2(dorf.tuerAuf.abstand)} m rechts (${f2(dorf.tuerAuf.pan)})`);
  pruefe('Hammer auf Amboss: je Schlag des Schmieds eine Aufnahme, räumlich am Amboss', dorf.hammer.schlaege >= 3 && dorf.hammer.gespielt >= dorf.hammer.schlaege && dorf.hammer.satz === 'hammer' && dorf.hammer.abstand > 4 && dorf.hammer.abstand < 9 && dorf.hammer.pan > 0.3, `${dorf.hammer.schlaege} Schläge in 4 s, ${f2(dorf.hammer.abstand)} m`);
  pruefe('Feuerknistern als räumliche Schleife am nächsten Feuer', dorf.feuer.laeuft && dorf.feuer.ziel > 0.1 && dorf.feuer.pan > 0.3 && dorf.feuer.deckung > 0.9 && dorf.feuer.bus === 'nah', `Pegel ${f2(dorf.feuer.ziel)}, Seite ${f2(dorf.feuer.pan)}`);

  const tiere = await z(seite, () => {
    const s = window.__spiel, T = window.T, k = s.erweiterungen.klang, m = k.maschine, aus = {}, Z = s.CONFIG.zeit, M = s.DORF.mitte;
    const zaehle = (sek) => { const z0 = k.zaehler.hoftier, arten = new Set(); for (let i = 0; i < sek * 2; i++) { const v = k.zaehler.hoftier; s.simuliere(0.5); if (k.zaehler.hoftier > v) arten.add(k.zaehler.letztesTier); } return { rufe: k.zaehler.hoftier - z0, arten: [...arten].sort() }; };
    T.jahr(0.3, 11); T.wetter('sonne'); T.start(M.x, M.z - 9); aus.tag = zaehle(150); aus.letzter = m.zaehler.letzter && { satz: m.zaehler.letzter.satz, abstand: m.zaehler.letzter.abstand };
    aus.orte = k.tiere.map((t) => ({ art: t.art, bei: t.bei, abstand: Math.hypot(t.ort.x - M.x, t.ort.z - M.z) }));
    T.jahr(0.3, 1); aus.nacht = zaehle(150);
    T.jahr(0.3, 11); T.start(-200, -100); aus.fern = zaehle(150); aus.abstandFern = Math.hypot(s.f.pos.x - M.x, s.f.pos.z - M.z);
    // Hahn: kräht, wenn es hell wird (die Uhr läuft dafür schneller)
    const alt = Z.echtSekundenProSpielstunde; T.jahr(0.3, 4.2); T.start(M.x, M.z - 9); const h0 = k.zaehler.hahn; Z.echtSekundenProSpielstunde = 3;
    let hell = 0; for (let i = 0; i < 400 && k.zaehler.hahn === h0; i++) { s.simuliere(0.05); hell = s.tageslauf.sonne.y; }
    Z.echtSekundenProSpielstunde = alt; aus.hahn = { rufe: k.zaehler.hahn - h0, sonne: hell, uhr: s.tageslauf.werte.uhr, satz: m.zaehler.letzter.satz };
    // Nachtrufe: der Waldkauz in einer Herbstnacht, nicht am Tag
    T.jahr(0.75, 23.5); T.wetter('sonne'); T.start(-200, 200); const n0 = k.zaehler.nachtruf; s.simuliere(140); aus.kauz = { rufe: k.zaehler.nachtruf - n0, satz: m.zaehler.letzter.satz, abstand: m.zaehler.letzter.abstand };
    T.jahr(0.75, 12); const n1 = k.zaehler.nachtruf; s.simuliere(140); aus.kauzTag = k.zaehler.nachtruf - n1;
    // Vogelrufe: im Frühlingswald Waldvögel und Tauben, über dem Feld Lerche und Schwalbe, im Winter vor allem Krähen
    const rufe = (f, ort) => { T.jahr(f, 11); T.start(ort[0], ort[1]); const n = {}; for (let i = 0; i < 120; i++) { s.umweltton.vogel(); n[k.zaehler.letzterVogel] = (n[k.zaehler.letzterVogel] || 0) + 1; } return n; };
    const v0 = s.umweltton.zaehler.vogel; aus.vWald = rufe(0.3, [-40, -80]); aus.vFeld = rufe(0.3, [-200, 200]); aus.vWinter = rufe(0.03, [-200, 200]); aus.vGezaehlt = s.umweltton.zaehler.vogel - v0;
    aus.vLetzter = { abstand: m.zaehler.letzter.abstand, bus: m.zaehler.letzter.bus };
    T.jahr(0.3, 11); T.wetter('sonne'); T.start(-200, 200);
    return aus;
  });
  // (seit der Etappe E6 erklingen die Rufe am Tier selbst, also auch auf der Weide am Dorfrand: Abstand bis 60 m statt 40 m)
  pruefe('Hoftiere rufen gelegentlich am Tier bzw. an Stall und Scheune (Hühner, Schafe, Rind, Schwein), nur am Tag und nur in Hörweite', tiere.tag.rufe >= 8 && tiere.tag.rufe <= 60 && tiere.tag.arten.join() === 'huhn,rind,schaf,schwein' && tiere.nacht.rufe === 0 && tiere.fern.rufe === 0 && tiere.orte.every((o) => o.abstand > 8 && o.abstand < 60) && tiere.abstandFern > 150,
    `${tiere.tag.rufe} Rufe in 150 s am Tag (${tiere.tag.arten.join(', ')}), nachts ${tiere.nacht.rufe}, fern ${tiere.fern.rufe}`);
  pruefe('Der Hahn kräht bei Tagesanbruch', tiere.hahn.rufe === 1 && tiere.hahn.satz === 'hahn' && tiere.hahn.uhr > 4.3 && tiere.hahn.uhr < 7.5, `um ${f2(tiere.hahn.uhr)} Uhr`);
  pruefe('Nachts ruft gelegentlich der Waldkauz aus der Ferne, am Tag nicht', tiere.kauz.rufe >= 1 && tiere.kauz.rufe <= 6 && tiere.kauzTag === 0, `${tiere.kauz.rufe} Rufe in 140 s, am Tag ${tiere.kauzTag}`);
  const anteil = (n, namen) => namen.reduce((a, q) => a + (n[q] || 0), 0) / Object.values(n).reduce((a, b) => a + b, 0);
  pruefe('Vogelrufe nach Landschaft und Jahreszeit: im Wald Waldvögel und Tauben, über dem Feld Lerche und Schwalbe, im Winter Krähen; der alte Zähler zählt jeden Ruf',
    // (Schwelle 0,75 → 0,7: Der Anteil streut bei 120 Rufen um einige Prozent; der Lauf zu M5 lag bei genau 0,75)
    anteil(tiere.vWald, ['vogel_wald', 'vogel_taube']) > 0.7 && anteil(tiere.vFeld, ['vogel_lerche', 'vogel_schwalbe']) > 0.6 && anteil(tiere.vWinter, ['vogel_kraehe']) > 0.8 && tiere.vGezaehlt === 360 && tiere.vLetzter.abstand > 10 && tiere.vLetzter.bus === 'aussen',
    `Wald ${JSON.stringify(tiere.vWald)}, Feld ${JSON.stringify(tiere.vFeld)}, Winter ${JSON.stringify(tiere.vWinter)}`.replace(/vogel_/g, '').replace(/"/g, ''));

  const glocke = await z(seite, () => {
    const s = window.__spiel, T = window.T, k = s.erweiterungen.klang, m = k.maschine, aus = {}, Z = s.CONFIG.zeit, G = s.CONFIG.klang.glocke, M = s.DORF.mitte;
    aus.stunden = G.stunden; const alt = Z.echtSekundenProSpielstunde;
    // kurz vor sechs Uhr: Mit dem Stundenwechsel beginnt das Läuten
    T.jahr(0.3, 5.97); T.wetter('sonne'); T.start(M.x, M.z + 12); const g0 = k.zaehler.glocke; s.simuliere(0.3); aus.vorher = k.zaehler.glocke - g0;
    Z.echtSekundenProSpielstunde = 20; s.simuliere(1.2); Z.echtSekundenProSpielstunde = alt; aus.uhr = s.tageslauf.werte.uhr; aus.beginn = k.zaehler.glocke - g0; aus.rest = k.glocke.rest;
    const pegel = []; for (let i = 0; i < 300 && k.glocke.rest > 0; i++) { const v = k.zaehler.glocke; s.simuliere(0.1); if (k.zaehler.glocke > v) pegel.push(m.zaehler.letzter.pegel); }
    s.simuliere(2); aus.schlaege = k.zaehler.glocke - g0; aus.letzter = { satz: m.zaehler.letzter.satz, abstand: m.zaehler.letzter.abstand }; aus.mitte = Math.max(...pegel); aus.ende = pegel[pegel.length - 1];
    const p = m.zaehler.letzter && s.erweiterungen.klang.maschine.bereit('glocke'); aus.ton = p;
    // um sieben Uhr läutet es nicht; im Zeitraffer über 18 Uhr hinweg auch nicht
    T.jahr(0.3, 6.97); const g1 = k.zaehler.glocke; Z.echtSekundenProSpielstunde = 20; s.simuliere(1.5); Z.echtSekundenProSpielstunde = alt; aus.sieben = k.zaehler.glocke - g1;
    T.jahr(0.3, 17.2); const g2 = k.zaehler.glocke; s.tageslauf.vergehen(1.5); for (let i = 0; i < 200 && s.tageslauf.imZeitraffer; i++) s.simuliere(0.1); s.simuliere(1); aus.raffer = k.zaehler.glocke - g2; aus.nachRaffer = s.tageslauf.werte.uhr;
    T.jahr(0.3, 11); T.start(-200, 200);
    return aus;
  });
  pruefe('Die Glocke der Kirche läutet zur vollen Stunde am Morgen und am Abend (prozedural erzeugt, räumlich am Turm), schwingt ein und aus',
    glocke.stunden.join() === '6,18' && glocke.vorher === 0 && glocke.beginn >= 1 && glocke.uhr >= 6 && glocke.schlaege === 26 && glocke.ton && glocke.ende < 0.7 * glocke.mitte,
    `${glocke.schlaege} Schläge ab ${f2(glocke.uhr)} Uhr`);
  pruefe('Zu anderen Stunden und im Zeitraffer läutet sie nicht', glocke.sieben === 0 && glocke.raffer === 0 && glocke.nachRaffer > 18.3, `nach dem Zeitraffer ${f2(glocke.nachRaffer)} Uhr`);

  // ======================= Regler, Stummschaltung, Stufen =======================
  console.log('\n— Regler, Stummschaltung, Grafikstufe, Rückfall —');
  await z(seite, () => { window.__spiel.spiel.pausiert = false; });
  await seite.keyboard.press('KeyM'); await seite.click('button[data-s="einstellungen"]');
  const regler = await z(seite, () => { const el = document.querySelector('#e-umgebung'); return el ? { typ: el.type, wert: Number(el.value), text: el.closest('.zeile').querySelector('label').textContent, hoehe: el.getBoundingClientRect().height } : null; });
  await seite.screenshot({ path: `${AUFNAHMEN}/92-klang-einstellungen.png` });
  await seite.$eval('#e-umgebung', (el) => { el.value = '0.3'; el.dispatchEvent(new Event('change', { bubbles: true })); });
  await warte(600);
  const nachRegler = await z(seite, () => { const s = window.__spiel, m = s.erweiterungen.klang.maschine, q = m.lies(); return { anteil: m.zustand.umgebung, pegel: q.umgebungPegel, gespeichert: JSON.parse(localStorage.getItem('mittelalterspiel-experiment.einstellungen') || '{}').umgebung, rueckfall: s.umweltton.dauerPegel() }; });
  await seite.$eval('#e-umgebung', (el) => { el.value = '0.8'; el.dispatchEvent(new Event('change', { bubbles: true })); });
  await seite.$eval('#e-laut', (el) => { el.value = '0.4'; el.dispatchEvent(new Event('change', { bubbles: true })); });
  await warte(500);
  const laut = await z(seite, () => { const s = window.__spiel; return { ausgang: s.ton.ausgang.gain.value, umgebung: s.erweiterungen.klang.maschine.lies().umgebungPegel }; });
  await seite.check('#e-stumm');
  await seite.waitForFunction(() => { const s = window.__spiel, q = s.erweiterungen.klang.maschine.lies().schleifen; return s.ton.ausgang.gain.value < 0.001 && q.voegel.ist < 0.02; }, null, { timeout: 20000 }).catch(() => {});
  const stumm = await z(seite, () => { const s = window.__spiel, m = s.erweiterungen.klang.maschine, g0 = m.zaehler.gespielt; const q = m.spiele('hammer', { pegel: 0.8 }); return { ausgang: s.ton.ausgang.gain.value, voegel: m.lies().schleifen.voegel.ist, hoerbar: q && q.hoerbar, gezaehlt: m.zaehler.gespielt - g0 }; });
  await seite.uncheck('#e-stumm');
  await seite.$eval('#e-laut', (el) => { el.value = '0.7'; el.dispatchEvent(new Event('change', { bubbles: true })); });
  await seite.waitForFunction(() => { const s = window.__spiel, q = s.erweiterungen.klang.maschine.lies().schleifen; return s.ton.ausgang.gain.value > 0.6 && q.voegel.laeuft && q.voegel.ist > 0.3; }, null, { timeout: 20000 }).catch(() => {});
  const wiederAn = await z(seite, () => { const s = window.__spiel; return { ausgang: s.ton.ausgang.gain.value, voegel: s.erweiterungen.klang.maschine.lies().schleifen.voegel.ist }; });
  await seite.click('button[data-s="haupt"]'); await seite.click('button[data-a="weiter"]');
  pruefe('Einstellungen: eigener Regler „Umgebung“ (Anteil der Dauergeräusche) wirkt, wird gespeichert und gilt auch für den prozeduralen Rückfall', regler && regler.typ === 'range' && Math.abs(regler.wert - 0.8) < 0.001 && /Umgebung/.test(regler.text) && regler.hoehe > 10 && nachRegler.anteil === 0.3 && Math.abs(nachRegler.pegel - 0.3) < 0.03 && Number(nachRegler.gespeichert) === 0.3,
    regler ? `„${regler.text}“, Pegel der Schleifen ${f2(nachRegler.pegel)}` : 'Regler fehlt');
  pruefe('Gesamtlautstärke und Stummschaltung wirken auf alles: stumm schweigt der Ausgang, die Schleifen halten an, Einzelklänge entfallen; danach läuft alles weiter',
    Math.abs(laut.ausgang - 0.4) < 0.03 && Math.abs(laut.umgebung - 0.8) < 0.03 && stumm.ausgang < 0.001 && stumm.voegel < 0.02 && stumm.hoerbar === false && stumm.gezaehlt === 1 && wiederAn.ausgang > 0.6 && wiederAn.voegel > 0.3,
    `Ausgang ${f2(laut.ausgang)} → ${f2(stumm.ausgang)} → ${f2(wiederAn.ausgang)}`);

  // Grafikstufe „einfach“: weniger Stimmen, keine zweite Schleifenebene; der Klang bleibt vollständig
  const stufen = await z(seite, async () => {
    const s = window.__spiel, T = window.T, k = s.erweiterungen.klang, m = k.maschine, aus = {}, C = s.CONFIG.klang;
    const lage = () => { T.jahr(0.5, 12); T.wetter('regen', { windStaerke: 0.6, wind: 0.6, regen: 0.6, regenfall: 0.6, niederschlag: 0.6 }); T.start(-40, -80); return T.soll(); };
    s.qualitaet.setzeModus('mittel'); aus.mittel = { soll: lage(), stimmen: m.zustand.stimmenMax, ebene: m.zustand.zweiteEbene };
    s.qualitaet.setzeModus('einfach'); aus.einfach = { soll: lage(), stimmen: m.zustand.stimmenMax, ebene: m.zustand.zweiteEbene };
    await T.bilder(3); const q = m.lies().schleifen; aus.einfach.ziele = { laub: q.laub.ziel, wind: q.wind.ziel, leicht: q.regen_leicht.ziel, stark: q.regen_stark.ziel };
    // Stimmen: mehr gleichzeitige Klänge als erlaubt verdrängen die ältesten; ein unwichtigerer entfällt
    s.spiel.pausiert = true; await T.schlaf(1500);
    const v0 = m.zaehler.verdraengt, w0 = m.zaehler.verworfen; for (let i = 0; i < 14; i++) m.spiele('rind', { pegel: 0.2, rang: 3 });
    aus.stimmen = m.lies().stimmen; aus.verdraengt = m.zaehler.verdraengt - v0; m.spiele('huhn', { pegel: 0.2, rang: 1 }); aus.verworfen = m.zaehler.verworfen - w0; aus.grenze = C.stimmen;
    s.spiel.pausiert = false;
    // Wechsel der Stufe im Betrieb: Die Schleifen laufen weiter
    for (const n of ['hoch', 'einfach', 'niedrig', 'mittel']) { s.qualitaet.setzeModus(n); s.simuliere(0.2); await T.bilder(2); }
    aus.nachWechsel = { ebene: m.zustand.zweiteEbene, stimmen: m.zustand.stimmenMax, regen: m.lies().schleifen.regen_stark.laeuft || m.lies().schleifen.regen_leicht.laeuft };
    T.jahr(0.3, 11); T.wetter('sonne'); T.start(-200, 200);
    return aus;
  });
  const E = stufen.einfach, Mi = stufen.mittel;
  pruefe('Stufe „einfach“: weniger Stimmen, keine zweite Schleifenebene (Laub, zweiter Regen); der Wind bleibt im Wald hörbar, es regnet weiter',
    E.stimmen < Mi.stimmen && !E.ebene && Mi.ebene && Mi.soll.laub > 0.2 && Mi.soll.regen_leicht > 0.05 && Mi.soll.regen_stark > 0.05 && E.ziele.laub === 0 && E.soll.wind > Mi.soll.wind * 1.2 && (E.soll.regen_leicht === 0) !== (E.soll.regen_stark === 0),
    `Stimmen ${E.stimmen} statt ${Mi.stimmen}; Wind ${f2(E.soll.wind)} statt ${f2(Mi.soll.wind)}; Regen ${f2(E.soll.regen_leicht)}/${f2(E.soll.regen_stark)} statt ${f2(Mi.soll.regen_leicht)}/${f2(Mi.soll.regen_stark)}`);
  pruefe('Die Zahl gleichzeitiger Stimmen ist begrenzt; ein Wechsel der Grafikstufe im Betrieb stört den Klang nicht', stufen.stimmen <= stufen.grenze.einfach && stufen.verdraengt >= 5 && stufen.verworfen === 1 && stufen.nachWechsel.ebene && stufen.nachWechsel.stimmen === stufen.grenze.mittel && stufen.nachWechsel.regen,
    `${stufen.stimmen} Stimmen bei 14 Klängen, ${stufen.verdraengt} verdrängt`);

  // Rückfall: fehlende Datei → prozeduraler Klang (Einzelklang und Schleife)
  const rueck = await z(seite, async () => {
    const s = window.__spiel, T = window.T, k = s.erweiterungen.klang, m = k.maschine, aus = {}, v = s.medien.verzeichnis;
    s.spiel.pausiert = true; m.setzeUmgebung(0); await T.schlaf(500);
    v.klangfehlt_1 = { art: 'ton', datei: 'ton/gibt-es-nicht.mp3', gruppe: 'klang' }; v.klangfehlt_2 = { art: 'ton', datei: 'ton/gibt-es-auch-nicht.mp3', gruppe: 'klang', schleife: true };
    const alt = m.saetze.get('schritt_sand'); m.registriereSatz('schritt_sand', ['klangfehlt_1']);
    // erster Schritt: Datei wird angefordert, der prozedurale Klang erklingt
    const r0 = m.zaehler.rueckfall, z0 = s.umweltton.zaehler.schritt, g0 = m.zaehler.gespielt; s.umweltton.schritt('sand', 0.9); const w1 = await T.messe(300);
    await T.schlaf(1200); s.umweltton.schritt('sand', 0.9); const w2 = await T.messe(300);
    aus.schritt = { rueckfall: m.zaehler.rueckfall - r0, gezaehlt: s.umweltton.zaehler.schritt - z0, gespielt: m.zaehler.gespielt - g0, laut1: w1.links, laut2: w2.links, fehlt: m.ladeZustand().fehlt, medien: s.medien.zustand.fehler.filter((n) => n.startsWith('klangfehlt')) };
    m.registriereSatz('schritt_sand', alt); s.umweltton.schritt('sand', 0.9); aus.wieder = m.zaehler.letzter.satz;
    // Schleife: Solange die Aufnahme fehlt, übernimmt sie nichts (Deckung 0) und das prozedurale Rauschen bleibt
    m.setzeUmgebung(s.CONFIG.klang.umgebungStandard); s.spiel.pausiert = false;
    T.jahr(0.5, 12); T.wetter('wolken', { windStaerke: 0.8, wind: 0.8 }); T.start(-200, 200);
    const t0 = performance.now(); while (performance.now() - t0 < 90000 && !(m.deckung('wind') > 0.95)) await T.bilder(1);
    await T.bilder(3); aus.mit = { deckung: m.deckung('wind'), rueckfall: s.umweltton.dauerPegel().wind, laeuft: m.schleifen.get('wind').laeuft };
    const q = m.schleifen.get('wind'), id = q.id; q.id = 'klangfehlt_2'; q.deckung = 0;
    const t1 = performance.now(); while (performance.now() - t1 < 90000 && !(s.umweltton.dauerPegel().wind > 0.2 && m.ladeZustand().fehlt.includes('klangfehlt_2'))) await T.bilder(1);
    aus.ohne = { deckung: m.deckung('wind'), rueckfall: s.umweltton.dauerPegel().wind, fehlt: m.ladeZustand().fehlt.includes('klangfehlt_2') };
    q.id = id; T.jahr(0.3, 11); T.wetter('sonne'); T.start(-200, 200);
    return aus;
  });
  pruefe('Fehlende Datei: Der Schritt fällt auf den prozeduralen Klang zurück (am Ausgang zu hören), das Spiel läuft weiter, die Datei steht in den Fehlern',
    rueck.schritt.rueckfall === 2 && rueck.schritt.gezaehlt === 2 && rueck.schritt.gespielt === 0 && rueck.schritt.fehlt.includes('klangfehlt_1') && rueck.schritt.medien.includes('klangfehlt_1') && rueck.wieder === 'schritt_sand',
    `Ausgang ${rueck.schritt.laut1.toFixed(4)} und ${rueck.schritt.laut2.toFixed(4)}`);
  pruefe('Schleifen: Mit Aufnahme schweigt das prozedurale Rauschen, ohne sie (Datei fehlt) klingt es weiter', rueck.mit.deckung > 0.95 && rueck.mit.rueckfall < 0.02 && rueck.mit.laeuft && rueck.ohne.deckung < 0.05 && rueck.ohne.rueckfall > 0.2 && rueck.ohne.fehlt,
    `prozeduraler Wind ${f2(rueck.mit.rueckfall)} mit Aufnahme, ${f2(rueck.ohne.rueckfall)} ohne`);

  // Spielstand: Neues Spiel und Laden stören nichts; die Erweiterung speichert nichts
  const stand = await z(seite, () => {
    const s = window.__spiel, k = s.erweiterungen.klang, aus = {};
    const code = s.speicher.exportiere(s.standDaten()); aus.gespeichert = 'klang' in (s.standDaten().erweiterungen || {});
    k.laeute(5); s.neuesSpiel(); aus.nachNeu = k.glocke.rest; s.wendeStandAn(s.speicher.importiere(code)); s.simuliere(0.5, { y: 1 }); aus.laeuft = s.spiel.laeuft; aus.schritte = s.umweltton.zaehler.schritt;
    return aus;
  });
  pruefe('Neues Spiel und Laden setzen laufendes Läuten zurück; im Spielstand steht nichts vom Klang', !stand.gespeichert && stand.nachNeu === 0 && stand.laeuft && stand.schritte > 0);

  await seite.screenshot({ path: `${AUFNAHMEN}/93-klang.png` });
  const erwartet = (t) => /gibt-es-nicht|gibt-es-auch-nicht|klangfehlt|Failed to load resource/.test(t);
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
