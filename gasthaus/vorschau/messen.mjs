// Zahlen des Gasthauses (Etappe G1): Dreiecke je Netz, Zeichenaufrufe und Dreiecke im Bild mit und ohne Gasthaus
// an drei Standorten (außen vor der Front, im Gastraum, 70 m entfernt) je Grafikstufe, dazu der Texturspeicher der
// eigenen Texturen. Die Zähler stammen aus dem Testbrowser (renderer.info) und sind kein Leistungsnachweis für das
// iPad. Ausgabe: gasthaus/vorschau/zahlen.json
// Aufruf aus dem Wurzelverzeichnis: node gasthaus/vorschau/messen.mjs
import fs from 'node:fs';
import path from 'node:path';
import { baue, starteServer, oeffne, WURZEL } from './hilfe.mjs';

const ZIEL = process.env.ZIEL || path.join(WURZEL, 'gasthaus', 'vorschau', 'zahlen.json');
const ORTE = {
  aussen: { kam: [-3.2, 1.7, 17.5], ziel: [-0.6, 4.0, 0] },
  innen: { kam: [4.65, 2.15, -3.15], ziel: [-1.6, 0.8, 1.4], innen: true },
  fern: { kam: [-30, 2.0, 62], ziel: [0, 4, 0] },
};
const STUFEN = ['einfach', 'niedrig', 'mittel', 'hoch'];

if (!process.env.OHNE_BAU) baue();
const server = await starteServer();
const aus = { erzeugt: new Date().toISOString().slice(0, 16).replace('T', ' '), orte: {}, netze: {}, texturen: {} };
try {
  const { browser, seite, fehler } = await oeffne({ breite: 1280, hoehe: 800 });
  await seite.evaluate(() => {
    const s = window.__spiel;
    s.einstellungen.hinweise = false; document.body.classList.add('fotomodus'); s.wirkung.setzeAn(false); s.wetter.halteFest('sonne');
    if (s.pferd && s.pferd.verhalten) s.pferd.verhalten.zustand.an = false;
    s.tageslauf.setzeStunden(14 + 24); s.jahr.aktualisiere(); s.setzeUmweltSofort();
  });
  for (const stufe of STUFEN) {
    await seite.evaluate((st) => window.__spiel.qualitaet.setzeModus(st), stufe);
    for (const [name, O] of Object.entries(ORTE)) {
      const werte = {};
      for (const an of [false, true]) {
        await seite.evaluate(({ O, an }) => {
          const s = window.__spiel, g = window.__gasthaus.haus;
          const fp = O.innen ? g.punkt(0.6, 0, 1.2) : g.punkt(O.kam[0] * 0.6, 0, O.kam[2] * 0.6);
          s.setzeFigur(fp.x, fp.z, 0); s.simuliere(0.2);
          const k = s.kam.kamera, p = g.punkt(...O.kam), z = g.punkt(...O.ziel);
          s.kam.aktualisiere = () => {};
          k.position.copy(p); k.lookAt(z); k.fov = 68; k.updateProjectionMatrix();
          s.figur.wurzel.visible = false; s.figur.beinGruppe.visible = false;
          g.gruppe.visible = an;
          window.__bilder = 0; const zaehle = () => { window.__bilder++; requestAnimationFrame(zaehle); }; requestAnimationFrame(zaehle);
        }, { O, an });
        await seite.waitForFunction(() => window.__spiel.medien.zustand.offen === 0, null, { timeout: 120000 }).catch(() => {});
        await seite.waitForFunction(() => window.__bilder >= 8, null, { timeout: 240000 }).catch(() => {});
        werte[an ? 'mit' : 'ohne'] = await seite.evaluate(() => { const i = window.__spiel.renderer.info; return { aufrufe: i.render.calls, dreiecke: i.render.triangles, texturen: i.memory.textures, geometrien: i.memory.geometries }; });
      }
      aus.orte[`${stufe}/${name}`] = { ...werte, plus: { aufrufe: werte.mit.aufrufe - werte.ohne.aufrufe, dreiecke: werte.mit.dreiecke - werte.ohne.dreiecke, texturen: werte.mit.texturen - werte.ohne.texturen } };
      console.log(`${stufe}/${name}: ohne ${werte.ohne.aufrufe} Aufrufe / ${werte.ohne.dreiecke} Dreiecke, mit ${werte.mit.aufrufe} / ${werte.mit.dreiecke}`);
    }
    if (stufe === 'hoch') {
      const n = await seite.evaluate(() => {
        const g = window.__gasthaus.haus, z = {};
        g.gruppe.traverse((o) => {
          if (!o.isMesh && !o.isPoints) return;
          const geo = o.geometry, d = o.isPoints ? 0 : (geo.index ? geo.index.count : geo.attributes.position.count) / 3;
          const k = (o.name || o.type);
          z[k] = z[k] || { netze: 0, dreiecke: 0, je: 0 };
          z[k].netze++; z[k].dreiecke += Math.round(d * (o.isInstancedMesh ? o.count : 1)); z[k].je = Math.round(d);
        });
        // eigene Texturen (die Feldtextur des Dorfs und die Stoffkacheln gibt es schon)
        const tex = new Set();
        g.gruppe.traverse((o) => { const m = o.material; if (!m) return; for (const t of [m.map]) if (t && t.image && t.image.width) tex.add(t); });
        const kb = [...tex].reduce((a, t) => a + (t.image.width * t.image.height * 4 * 1.33) / 1024, 0);
        return { netze: z, texturen: { zahl: tex.size, kb: Math.round(kb) } };
      });
      aus.netze = n.netze; aus.texturen = n.texturen;
    }
  }
  aus.fehler = [...new Set(fehler)];
  await browser.close();
} finally { server.kill(); }
fs.writeFileSync(ZIEL, JSON.stringify(aus, null, 1));
console.log(`geschrieben: ${ZIEL}`);
