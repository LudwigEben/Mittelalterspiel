// Einzelbilder der Abläufe (Nebenzweig gasthaus, Etappe G2): jeder Ablauf zu mehreren Zeitpunkten, mit fester Kamera,
// aus der Vorschau-Datei (ohne Netz). Ergebnis: je Ablauf ein Bogen (JPEG) in gasthaus/vorschau/ablaufbilder/ und eine
// Liste der Bilder (liste.json). Aufruf: node gasthaus/vorschau/ablaufbilder.mjs [Name …]   (OHNE_BAU=1: nicht bauen)
// Zum Prüfen: Hand an Ring, Riegel, Becher, Krug und Löffel; Gefäße in der Hand; Rand am Mund; Strahl beim Zapfen.
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { baue, oeffne, setzeFigur, sim, kamera, zeichne } from './tests/hilfe.mjs';
import { GASTHAUS } from '../modul/daten/gasthaus.js';

const O = GASTHAUS.orte, HIER = path.dirname(new URL(import.meta.url).pathname), ZIEL = path.join(HIER, 'ablaufbilder');
const ROH = path.join(os.tmpdir(), 'gasthaus-ablaufbilder');
fs.mkdirSync(ZIEL, { recursive: true }); fs.mkdirSync(ROH, { recursive: true });
if (!process.env.OHNE_BAU) baue();
const nur = process.argv.slice(2);
const { browser, seite, fehler } = await oeffne({ breite: 960, hoehe: 640 });
await seite.evaluate(() => { document.getElementById('los').dispatchEvent(new PointerEvent('pointerdown', { bubbles: true })); window.__vorschau.halte(true); });
await seite.addStyleTag({ content: '#ui > *:not(#blase):not(#gasthaus-auswahl) { visibility: hidden !important; } #blase { font-size: 15px; }' });
const liste = {};
let bogen = null;
async function bild(name, text) {
  await zeichne(seite, 3);
  const datei = path.join(ROH, `${bogen}_${String(liste[bogen].length + 1).padStart(2, '0')}.png`);
  await seite.screenshot({ path: datei });
  liste[bogen].push({ datei, text: text || name });
}
async function beginne(name) { bogen = name; liste[name] = []; console.log(`— ${name}`); }
async function schliesse() {
  const b = liste[bogen];
  if (!b.length) return;
  const args = [];
  for (const e of b) args.push('-label', e.text, e.datei);
  const aus = path.join(ZIEL, `${bogen}.jpg`);
  execFileSync('montage', [...args, '-tile', `${Math.min(3, b.length)}x`, '-geometry', '480x320+4+4', '-pointsize', '15', '-background', '#e8e2d6', '-quality', '82', aus]);
  liste[bogen] = b.map((e) => e.text);
}
const S = (code, arg) => seite.evaluate(code, arg);
// Simulieren, bis eine Person einen Abschnitt erreicht (oder die Höchstzeit um ist)
async function bis(id, schritt, max = 60) {
  return S(([id, schritt, max]) => { const K = window.__vorschau, p = window.__gasthaus.bewegung.personen.get(id); for (let t = 0; t < max; t += 0.1) { if (p.schritt === schritt) return t; K.simuliere(0.1); } return -1; }, [id, schritt, max]);
}
async function bisTeil(id, teil, max = 60) {
  // (steigende Flanke: Ein Teilschritt, der noch vom letzten Mal gilt, zählt nicht)
  return S(([id, teil, max]) => { const K = window.__vorschau, p = window.__gasthaus.bewegung.personen.get(id); let war = p.teil === teil; for (let t = 0; t < max; t += 1 / 30) { if (p.teil === teil && !war) return t; if (p.teil !== teil) war = false; K.simuliere(1 / 30); } return -1; }, [id, teil, max]);
}
async function bisPhase(phase, max = 10) {
  return S(([phase, max]) => { const K = window.__vorschau; for (let t = 0; t < max; t += 1 / 60) { if (K.interaktion.zustand.phase === phase) return t; K.simuliere(1 / 60); } return -1; }, [phase, max]);
}
const soll = (n) => !nur.length || nur.includes(n);
const zeit = (z) => S((z) => document.querySelector(`[data-zeit="${z}"]`).dispatchEvent(new PointerEvent('pointerdown', { bubbles: true })), z);

try {
  await zeit('tag');
  // ---------------------------------------------------------------- Tür von außen
  if (soll('tuer_aussen')) {
    await beginne('tuer_aussen');
    await setzeFigur(seite, -0.15, 4.9, Math.PI); await sim(seite, 0.2);
    await kamera(seite, [0.45, 1.7, 5.3], [0.02, 1.05, 3.65], 42);
    await bild('Vor der Tür', '1 vor der Tür');
    await S(() => window.__vorschau.interaktion.starte());
    await bisPhase('greifen'); await sim(seite, 0.3); await bild('', '2 Hand am Ring');
    await bisPhase('heben'); await sim(seite, 0.25); await bild('', '3 Ring gedreht');
    await bisPhase('bewegen'); await sim(seite, 0.45); await bild('', '4 aufgedrückt');
    await bisPhase('los'); await sim(seite, 0.25); await bild('', '5 losgelassen');
    await sim(seite, 1.0); await bild('', '6 offen');
    await schliesse();
  }
  // ---------------------------------------------------------------- Tür von innen und Zufallen
  if (soll('tuer_innen')) {
    await beginne('tuer_innen');
    await S(() => window.__gasthaus.tuer.setze(0));
    await setzeFigur(seite, 0.5, 2.6, 0); await sim(seite, 0.2);
    await kamera(seite, [1.05, 1.45, 3.2], [0.1, 1.05, 3.2], 52);
    await S(() => window.__vorschau.interaktion.starte());
    await bisPhase('greifen'); await sim(seite, 0.3); await bild('', '1 Hand am Riegel');
    await bisPhase('heben'); await sim(seite, 0.28); await bild('', '2 Riegel gehoben');
    await bisPhase('bewegen'); await sim(seite, 0.55); await bild('', '3 herangezogen');
    await sim(seite, 1.4); await bild('', '4 offen');
    // weggehen: Die Tür fällt zu
    await setzeFigur(seite, 2.5, 0.8, 0);
    await sim(seite, 1.5); await bild('', '5 fällt zu');
    await sim(seite, 0.5); await bild('', '6 fast zu');
    await sim(seite, 1.2); await bild('', '7 zu, Riegel eingefallen');
    await schliesse();
  }
  // ---------------------------------------------------------------- Bestellen, Wirt bedient (Bier)
  if (soll('bier')) {
    await beginne('bier');
    await setzeFigur(seite, O.gastStand.x, O.gastStand.z + 0.4, Math.PI); await sim(seite, 0.2);
    await S(() => window.__vorschau.interaktion.starte()); await sim(seite, 1.6);
    await kamera(seite, [-3.3, 1.75, 0.2], [-2.2, 1.15, -1.7], 50);
    await bild('', '1 Auswahl');
    await S(() => window.__gasthaus.schank.waehle({ art: 'bier', preis: 1 }));
    await bis('wirt', 'bedient', 10);
    await S(() => { const K = window.__vorschau, p = window.__gasthaus.bewegung.personen.get('wirt'); for (let t = 0; t < 20 && Math.hypot(p.pose.x + 1.32, p.pose.z + 2.92) > 0.05; t += 0.05) K.simuliere(0.05); });
    await kamera(seite, [-2.15, 1.75, -2.2], [-1.45, 1.4, -3.3], 54);
    await sim(seite, 0.3); await bild('', '2 Hand am Becher');
    await sim(seite, 0.6); await bild('', '3 Becher genommen');
    await kamera(seite, [-3.0, 1.25, -2.32], [-2.45, 1.0, -2.4], 64);
    await bisTeil('wirt', 'zapft', 25); await sim(seite, 0.05); await bild('', '4 Hahn gedreht, Strahl beginnt');
    await sim(seite, 1.0); await bild('', '5 Becher füllt sich');
    await S(() => { const K = window.__vorschau, G = window.__gasthaus; for (let t = 0; t < 20 && !G.schank.zustand.bereit; t += 0.05) { K.simuliere(0.05); if (G.bewegung.personen.get('wirt').pose.z > -2.1 && Math.abs(G.bewegung.personen.get('wirt').pose.x + 2.45) < 0.03 && G.bewegung.personen.get('wirt').pose.neigung > 0.3) break; } });
    await kamera(seite, [-3.2, 1.6, -0.55], [-2.4, 1.05, -1.65], 48);
    await bild('', '6 auf den Schanktisch');
    await S(() => { const K = window.__vorschau, G = window.__gasthaus; for (let t = 0; t < 10 && !G.schank.zustand.bereit; t += 0.05) K.simuliere(0.05); K.simuliere(0.6); });
    await bild('', '7 serviert');
    await schliesse();
  }
  // ---------------------------------------------------------------- Trinken (Hand, Becher, Mund)
  if (soll('trinken')) {
    await beginne('trinken');
    const bereit = await S(() => window.__gasthaus.schank.zustand.bereit);
    if (bereit) {
      await setzeFigur(seite, O.gastStand.x, O.gastStand.z + 0.3, Math.PI); await sim(seite, 0.2);
      await kamera(seite, [-1.6, 1.65, -1.75], [-2.45, 1.25, -1.2], 46);
      await S(() => window.__vorschau.interaktion.starte());
      await bisPhase('greifen'); await sim(seite, 0.55); await bild('', '1 greift den Becher');
      await bisPhase('heben'); await sim(seite, 0.4); await bild('', '2 hebt');
      await kamera(seite, [-2.0, 1.62, -1.65], [-2.47, 1.48, -1.0], 36);
      await bisPhase('trinken'); await sim(seite, 0.4); await bild('', '3 Rand am Mund');
      await sim(seite, 1.1); await bild('', '4 trinkt, neigt den Becher');
      await kamera(seite, [-1.6, 1.65, -1.75], [-2.45, 1.25, -1.2], 46);
      await bisPhase('absetzen'); await sim(seite, 0.5); await bild('', '5 setzt ab');
      await sim(seite, 1.0); await bild('', '6 leer auf dem Tisch');
      await kamera(seite, [-2.1, 1.66, -1.62], [-2.5, 1.5, -0.98], 30);
      await S(() => { window.__gasthaus.schank.zustand; });
    }
    await schliesse();
  }
  // ---------------------------------------------------------------- Wein: Glas vom oberen Brett, aus dem Krug gießen
  if (soll('wein')) {
    await beginne('wein');
    await setzeFigur(seite, O.gastStand.x + 0.6, O.gastStand.z + 0.6, Math.PI); await sim(seite, 0.2);
    await S(() => { const G = window.__gasthaus; G.schank.oeffne(); G.schank.waehle({ art: 'wein', preis: 3 }); });
    await kamera(seite, [-0.42, 1.55, -2.85], [-1.4, 1.42, -3.05], 56);
    await bis('wirt', 'bedient', 10);
    await S(() => { const K = window.__vorschau, p = window.__gasthaus.bewegung.personen.get('wirt'); for (let t = 0; t < 20 && Math.hypot(p.pose.x + 1.32, p.pose.z + 2.92) > 0.05; t += 0.05) K.simuliere(0.05); });
    await sim(seite, 0.55); await bild('', '1 greift das Glas (oberes Brett)');
    await sim(seite, 1.3); await bild('', '2 nimmt den Weinkrug');
    await bisTeil('wirt', 'gießt', 10); await sim(seite, 0.5); await bild('', '3 gießt');
    await sim(seite, 0.8); await bild('', '4 Wein im Glas');
    await S(() => { const K = window.__vorschau, G = window.__gasthaus; for (let t = 0; t < 25 && !G.schank.zustand.bereit; t += 0.1) K.simuliere(0.1); K.simuliere(0.5); });
    await kamera(seite, [-3.0, 1.55, -0.7], [-2.4, 1.05, -1.6], 45);
    await bild('', '5 serviert');
    // austrinken lassen (für die nächsten Bilder)
    await setzeFigur(seite, O.gastStand.x, O.gastStand.z + 0.3, Math.PI); await sim(seite, 0.2);
    await S(() => { const K = window.__vorschau; K.interaktion.starte(); K.simuliere(7); });
    await schliesse();
  }
  // ---------------------------------------------------------------- Eintopf: Magd am Herd, bringt die Schale; Essen
  if (soll('eintopf')) {
    await beginne('eintopf');
    await setzeFigur(seite, O.gastStand.x, O.gastStand.z + 0.6, Math.PI); await sim(seite, 0.2);
    await S(() => { const G = window.__gasthaus; G.schank.oeffne(); G.schank.waehle({ art: 'eintopf', preis: 1 }); });
    await bis('magd', 'eintopf', 30);
    await S(() => { const K = window.__vorschau, p = window.__gasthaus.bewegung.personen.get('magd'); for (let t = 0; t < 30 && Math.hypot(p.pose.x - 1.42, p.pose.z + 0.32) > 0.05; t += 0.05) K.simuliere(0.05); });
    await kamera(seite, [0.55, 1.65, 0.95], [1.95, 0.95, -0.4], 52);
    await sim(seite, 1.1); await bild('', '1 Schale in die linke Hand');
    await bisTeil('magd', 'rührt', 15); await sim(seite, 0.9); await bild('', '2 rührt im Kessel');
    await bisTeil('magd', 'schöpft', 15); await sim(seite, 0.5); await bild('', '3 schöpft in die Schale');
    await bisTeil('magd', 'stellt Schale', 30);
    await setzeFigur(seite, O.gastStand.x - 0.2, O.gastStand.z + 0.25, Math.PI);
    await kamera(seite, [-1.15, 1.6, -0.15], [-2.0, 1.1, -1.25], 48);
    await sim(seite, 0.6); await bild('', '4 Magd stellt die Schale hin');
    await S(() => { const K = window.__vorschau, G = window.__gasthaus; for (let t = 0; t < 10 && !G.schank.zustand.bereit; t += 0.1) K.simuliere(0.1); K.simuliere(0.3); });
    await setzeFigur(seite, O.gastStand.x, O.gastStand.z, Math.PI);
    await kamera(seite, [-1.6, 1.65, -1.75], [-2.4, 1.25, -1.2], 46);
    await S(() => window.__vorschau.interaktion.starte());
    await bisPhase('schoepfen'); await sim(seite, 0.5); await bild('', '5 Löffel in der Schale');
    await bisPhase('heben'); await sim(seite, 0.75); await bild('', '6 Löffel am Mund');
    await S(() => window.__vorschau.simuliere(6));
    await schliesse();
  }
  // ---------------------------------------------------------------- Wirt ohne Bestellung: putzen, Münzen, anstechen
  if (soll('wirt')) {
    await beginne('wirt');
    await setzeFigur(seite, 0.6, 0.3, 0);
    await kamera(seite, [-1.55, 1.55, -0.62], [-1.95, 1.15, -1.9], 50);
    await bisTeil('wirt', 'reibt', 140); await sim(seite, 0.4); await bild('', 'putzt: reibt den Becher mit dem Tuch');
    await sim(seite, 1.3); await bild('', 'putzt: weiter');
    await kamera(seite, [0.1, 1.75, -1.05], [-1.5, 1.05, -1.8], 46);
    await bisTeil('wirt', 'zählt', 140); await sim(seite, 0.3); await bild('', 'zählt: nimmt eine Münze');
    await sim(seite, 0.45); await bild('', 'zählt: legt sie auf den zweiten Stapel');
    await kamera(seite, [-3.3, 1.5, -1.9], [-2.45, 1.05, -2.4], 48);
    const t = await bisTeil('wirt', 'holt Schlägel', 160); await sim(seite, 0.6); await bild('', `sticht an: nimmt den Schlägel${t < 0 ? ' (nicht erreicht)' : ''}`);
    await bisTeil('wirt', 'schlägt', 5); await sim(seite, 0.38); await bild('', 'sticht an: holt aus');
    await sim(seite, 0.15); await bild('', 'sticht an: schlägt auf den Zapfen');
    await schliesse();
  }
  // ---------------------------------------------------------------- Magd: Krug tragen und abstellen, Tisch wischen
  if (soll('magd')) {
    await beginne('magd');
    await setzeFigur(seite, 3.6, -2.6, Math.PI);
    await kamera(seite, [4.5, 2.1, 3.2], [-0.8, 0.9, 0.4], 66);
    let t = await bis('magd', 'bringt Krug', 80);
    await sim(seite, 1.0); await bild('', '1 Krug vom Schanktisch');
    await sim(seite, 2.4); await bild('', '2 trägt den Krug');
    await kamera(seite, [-0.35, 1.5, 2.45], [-1.25, 0.88, 1.0], 48);
    await bisTeil('magd', 'stellt Krug', 20); await sim(seite, 0.5); await bild('', '3 stellt ihn auf den Tisch');
    await kamera(seite, [0.55, 1.55, 3.35], [1.75, 0.82, 2.3], 50);
    await bisTeil('magd', 'wischt', 25); await sim(seite, 0.6); await bild('', '4 wischt den Tisch');
    await sim(seite, 1.2); await bild('', '5 wischt weiter');
    await schliesse();
  }
  // ---------------------------------------------------------------- Gast am Herd
  if (soll('herdgast')) {
    await beginne('herdgast');
    await setzeFigur(seite, -3.6, 2.5, 0);
    await kamera(seite, [3.95, 1.35, 2.15], [2.35, 0.78, 0.55], 46);
    for (const [s, n, text] of [['waermt', 2.0, 'wärmt die Hand'], ['trinkt', 1.6, 'trinkt'], ['schaut', 2.5, 'schaut ins Feuer']]) { await bis('herdgast', s, 40); await sim(seite, n); await bild('', text); }
    await schliesse();
  }
  // ---------------------------------------------------------------- Gäste am Tisch
  if (soll('tisch')) {
    await beginne('tisch');
    await setzeFigur(seite, -0.6, 2.5, -Math.PI / 2);
    await kamera(seite, [-0.75, 1.45, 2.35], [-2.3, 0.95, 0.95], 50);
    await bisTeil('gast2', 'Löffel in der Schale', 40); await sim(seite, 0.1); await bild('', 'Löffel in der Schale');
    await bisTeil('gast2', 'Löffel am Mund', 5); await sim(seite, 0.1); await bild('', 'Löffel am Mund');
    await bis('gast1', 'redet', 40); await sim(seite, 1.2); await bild('', 'reden');
    await sim(seite, 3.4); await bild('', 'antworten, lachen');
    await kamera(seite, [-1.05, 1.3, 0.95], [-2.3, 1.0, 1.0], 44);
    const t = await bisTeil('gast1', 'stoßen an', 160); await sim(seite, 0.02); await bild('', `stoßen an${t < 0 ? ' (nicht erreicht)' : ''}`);
    await sim(seite, 1.6); await bild('', 'trinken');
    await schliesse();
  }
  // ---------------------------------------------------------------- Reisender am Schanktisch
  if (soll('reisender')) {
    await beginne('reisender');
    await setzeFigur(seite, 0.6, 1.2, Math.PI);
    await kamera(seite, [0.1, 1.6, -0.35], [-1.15, 1.25, -1.5], 50);
    await bis('reisender', 'trinkt', 40); await sim(seite, 1.2); await bild('', 'trinkt');
    const t = await bis('reisender', 'bestellt', 120); await sim(seite, 1.6); await bild('', `stellt den Becher hin${t < 0 ? ' (nicht erreicht)' : ''}`);
    await bis('wirt', 'fuellt', 20); await sim(seite, 1.5); await bild('', 'Wirt nimmt den Becher');
    await schliesse();
  }
  // ---------------------------------------------------------------- Licht: Tag, Abend, Nacht; Funken
  if (soll('licht')) {
    await beginne('licht');
    await setzeFigur(seite, -0.2, 11, Math.PI);
    for (const z of ['tag', 'abend', 'nacht']) {
      await zeit(z);
      await kamera(seite, [-3.6, 1.7, 15.5], [-0.4, 3.3, 0], 58); await bild('', `außen: ${z}`);
    }
    await setzeFigur(seite, -3.9, 2.6, 0);
    for (const z of ['tag', 'abend', 'nacht']) {
      await zeit(z);
      await kamera(seite, [4.6, 2.1, -3.1], [-1.6, 0.8, 1.4], 74); await bild('', `innen: ${z}`);
    }
    await kamera(seite, [3.7, 1.25, 1.55], [2.4, 0.75, -0.45], 46); await bild('', 'Herdfeuer mit Funken (Nacht)');
    await zeit('tag');
    await schliesse();
  }
} catch (f) { console.log('FEHLER', f.stack || f.message); }
// (Liste ergänzen statt ersetzen: Ein Lauf mit einzelnen Bögen behält die übrigen)
const alt = fs.existsSync(path.join(ZIEL, 'liste.json')) ? JSON.parse(fs.readFileSync(path.join(ZIEL, 'liste.json'), 'utf8')) : { boegen: {} };
fs.writeFileSync(path.join(ZIEL, 'liste.json'), JSON.stringify({ datum: new Date().toISOString(), fehler, boegen: { ...alt.boegen, ...liste } }, null, 1));
console.log('Fehler:', fehler);
await browser.close();
