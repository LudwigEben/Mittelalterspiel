// Standbilder des Gasthauses aus dem echten 3D-Modell im Spiel (Etappe G1). Baut „Spiel mit Gasthaus“, öffnet es im
// Headless-Browser, hält Wetter und Tageszeit fest, setzt die Kamera frei (Ego-Figur ausgeblendet) und nimmt die
// Ansichten bei Tag und am Abend auf. Ausgabe: gasthaus/vorschau/standbilder/*.png (1600 Bildpunkte breit) und
// zahlen.json (Zeichenaufrufe, Dreiecke, Texturspeicher je Bild).
// Aufruf aus dem Wurzelverzeichnis: node gasthaus/vorschau/aufnahmen.mjs [Ansichten mit Komma] [Lagen mit Komma] [Stufe]
import fs from 'node:fs';
import path from 'node:path';
import { baue, starteServer, oeffne, WURZEL } from './hilfe.mjs';

const ZIEL = process.env.ZIEL || path.join(WURZEL, 'gasthaus', 'vorschau', 'standbilder');
const [ansichtenA = 'alle', lagenA = 'tag,abend', stufe = 'hoch'] = process.argv.slice(2);
fs.mkdirSync(ZIEL, { recursive: true });

// Ansichten in Gebäudekoordinaten (x entlang der Front, z nach vorn, y über dem Boden): Kamera, Blickziel, Bildwinkel
export const ANSICHTEN = {
  front: { titel: 'Vorderseite', kam: [-3.2, 1.7, 17.5], ziel: [-0.6, 4.0, 0], fov: 60 },
  schraeg_links: { titel: 'Schräg von vorn links', kam: [-14, 2.2, 13.5], ziel: [0.5, 4.0, 0], fov: 60 },
  schraeg_rechts: { titel: 'Schräg von vorn rechts', kam: [9.5, 1.8, 17.5], ziel: [-0.8, 3.8, 0], fov: 58 },
  rueckseite: { titel: 'Rückseite', kam: [-10.5, 2.1, -16.5], ziel: [0.5, 4.0, 0], fov: 60 },
  herdstelle: { titel: 'Herdstelle', kam: [4.4, 1.55, 2.9], ziel: [2.3, 0.75, -0.5], fov: 72, innen: true },
  schanktisch: { titel: 'Schanktisch mit Wandbrettern', kam: [-3.05, 1.62, 0.05], ziel: [-1.55, 1.15, -2.8], fov: 70, innen: true },
  treppe: { titel: 'Treppe zum Obergeschoss', kam: [-1.85, 1.65, 3.15], ziel: [-4.7, 1.75, 0.1], fov: 72, innen: true },
  gastraum: { titel: 'Gastraum', kam: [4.65, 2.15, -3.15], ziel: [-1.6, 0.8, 1.4], fov: 76, innen: true },
  tuer_innen: { titel: 'Tür von innen', kam: [-2.6, 1.62, -1.0], ziel: [-0.2, 1.05, 3.5], fov: 70, innen: true },
  tisch: { titel: 'Tisch mit Gedeck', kam: [-0.85, 1.42, 0.25], ziel: [-2.35, 0.72, 1.1], fov: 64, innen: true },
  obergeschoss: { titel: 'Obergeschoss (Schlaf- und Vorratsraum)', kam: [-4.3, 4.45, -2.6], ziel: [2.6, 3.4, 2.0], fov: 74, innen: true, oben: true },
};
// Lagen: Stelle im Jahreslauf (0 … 1), Uhrzeit oder Sonnenhöhe (Sinus), Wetter
export const LAGEN = {
  tag: { titel: 'Tag', f: 0.55, uhr: 15.6, wetter: 'sonne' },
  abend: { titel: 'Abend', f: 0.55, sonne: 0.012, wetter: 'sonne' },
  nacht: { titel: 'Nacht', f: 0.55, uhr: 23.5, wetter: 'sonne' },
  winter: { titel: 'Winter mit Schnee', f: 0.03, uhr: 12, wetter: 'sonne', werte: { schneedecke: 0.85, eis: 0.9 } },
  regen: { titel: 'Regen', f: 0.55, uhr: 14, wetter: 'regen', werte: { bodenNass: 0.95, matsch: 0.6 } },
};
const wahl = (a, T) => (a === 'alle' ? Object.keys(T) : a.split(',').filter((k) => T[k]));

if (!process.env.OHNE_BAU) baue();
const server = await starteServer();
const zahlen = {};
try {
  const { browser, seite, fehler } = await oeffne({ breite: 1600, hoehe: 1000 });
  await seite.evaluate((stufe) => {
    const s = window.__spiel;
    s.einstellungen.hinweise = false; if (s.ui.verbergeHinweis) s.ui.verbergeHinweis();
    document.body.classList.add('fotomodus');
    s.wirkung.setzeAn(false);
    if (s.pferd && s.pferd.verhalten) s.pferd.verhalten.zustand.an = false;
    s.qualitaet.setzeModus(stufe);
    window.T = {
      jahr(f, uhr, tage = 1) {
        const J = s.CONFIG.jahr, h = uhr + 24 * tage;
        J.startAnteil = (((f - (h - s.CONFIG.zeit.startStunde) / (4 * J.jahreszeitStunden)) % 1) + 1) % 1;
        s.tageslauf.setzeStunden(h); s.jahr.aktualisiere(); s.wetter.aktualisiere(0, 0); s.setzeUmweltSofort();
        return s.jahr.werte.jahreszeit;
      },
      wetter(art, werte = {}) {
        const w = s.wetter.zustand; s.wetter.halteFest(art);
        Object.assign(w, s.CONFIG.wetter.lagen[art], { name: s.CONFIG.wetter.lagen[art].name, bodenNass: 0, matsch: 0, schneedecke: 0, eis: 0 }, werte);
        s.wetter.aktualisiere(0, 0); Object.assign(w, werte); s.setzeUmweltSofort();
      },
    };
  }, stufe);
  for (const lage of wahl(lagenA, LAGEN)) {
    const L = LAGEN[lage];
    await seite.evaluate((L) => {
      const s = window.__spiel; let uhr = L.uhr;
      if (L.sonne !== undefined) for (uhr = 16; uhr < 23.5; uhr += 0.02) { window.T.jahr(L.f, uhr); if (s.tageslauf.sonne.y < L.sonne) break; }
      window.T.jahr(L.f, uhr); window.T.wetter(L.wetter, L.werte || {});
      window.__uhr = uhr;
    }, L);
    for (const name of wahl(ansichtenA, ANSICHTEN)) {
      const A = ANSICHTEN[name];
      await seite.evaluate((A) => {
        const s = window.__spiel, g = window.__gasthaus.haus;
        // Figur ins Haus bzw. neben die Kamera (die Lichter des Dorfs folgen der Figur), unsichtbar
        const fp = A.innen ? g.punkt(0.6, A.oben ? 2.85 : 0, 1.2) : g.punkt(A.kam[0] * 0.5, 0, A.kam[2] * 0.5);
        s.setzeFigur(fp.x, fp.z, 0); s.simuliere(0.2);
        const k = s.kam.kamera, p = g.punkt(...A.kam), z = g.punkt(...A.ziel);
        s.kam.aktualisiere = () => {};
        k.position.copy(p); k.lookAt(z); k.fov = A.fov; k.near = 0.05; k.updateProjectionMatrix();
        s.figur.wurzel.visible = false; s.figur.beinGruppe.visible = false;
        window.__bilder = 0; const zaehle = () => { window.__bilder++; requestAnimationFrame(zaehle); }; requestAnimationFrame(zaehle);
      }, A);
      await seite.waitForFunction(() => window.__spiel.medien.zustand.offen === 0, null, { timeout: 120000 }).catch(() => {});
      await seite.waitForFunction(() => window.__bilder >= 12, null, { timeout: 240000 }).catch(() => {});
      await seite.evaluate(() => { const f = window.__spiel.figur; f.wurzel.visible = false; f.beinGruppe.visible = false; });
      await seite.waitForFunction(() => window.__bilder >= 16, null, { timeout: 120000 }).catch(() => {});
      const datei = path.join(ZIEL, `${name}-${lage}${stufe === 'hoch' ? '' : `-${stufe}`}.png`);
      await seite.screenshot({ path: datei });
      const info = await seite.evaluate(() => { const s = window.__spiel, i = s.renderer.info; return { aufrufe: i.render.calls, dreiecke: i.render.triangles, texturen: i.memory.textures, geometrien: i.memory.geometries, uhr: +window.__uhr.toFixed(2), sonne: +s.tageslauf.sonne.y.toFixed(3), gasthaus: window.__gasthaus.zustand }; });
      zahlen[`${name}-${lage}${stufe === 'hoch' ? '' : `-${stufe}`}`] = info;
      console.log(`${path.basename(datei)}: ${info.aufrufe} Aufrufe, ${info.dreiecke} Dreiecke, Uhr ${info.uhr}, Sonne ${info.sonne}`);
    }
  }
  if (fehler.length) console.log('FEHLER:\n' + [...new Set(fehler)].slice(0, 12).join('\n'));
  zahlen.fehler = [...new Set(fehler)];
  await browser.close();
} finally { server.kill(); }
fs.writeFileSync(path.join(ZIEL, 'zahlen.json'), JSON.stringify(zahlen, null, 1));
