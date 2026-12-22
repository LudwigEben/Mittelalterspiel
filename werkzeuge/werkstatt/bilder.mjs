// Aufnahmen der Figurenwerkstatt. Aufruf (nach npm run build):
//   TEST_PORT=4210 node werkzeuge/werkstatt/bilder.mjs <Ordner> <Bild,…>
// Bildnamen: siehe BILDER; „-folge“ ergibt ein Blatt mit acht Phasen eines Schrittes.
import { mkdirSync, writeFileSync } from 'node:fs';
import { starteServer } from '../../tests/hilfe.mjs';
import { oeffneWerkstatt } from '../../tests/werkstatt-hilfe.mjs';

const [ordner = 'bilder', liste = 'ganz'] = process.argv.slice(2);
mkdirSync(ordner, { recursive: true });

// tu(W): im Browser; stellt die Lage her. blick: Studiokamera (Ziel, Abstand, Winkel gegen die Figur, Neigung)
const S = 1 / 60;
const BILDER = {
  ganz: { blick: ['ganz', 3.6, 0.45, 0.06] }, vorn: { blick: ['ganz', 3.2, 0, 0.03] }, seite: { blick: ['ganz', 3.2, 1.57, 0.03] }, hinten: { blick: ['ganz', 3.2, 3.14, 0.03] },
  ober: { blick: ['ober', 1.75, 0.35, 0.05] }, gesicht: { blick: ['gesicht', 0.62, 0.0, 0.0] }, gesicht34: { blick: ['gesicht', 0.62, 0.6, 0.0] }, profil: { blick: ['gesicht', 0.7, 1.57, 0.0] },
  augen: { blick: ['gesicht', 0.3, 0.15, 0.03] },
  haende: { blick: ['haende', 0.5, 0.9, 0.1] }, fuesse: { blick: ['fuesse', 1.1, 0.7, 0.2] },
  'lauf-folge': { e: { y: 1 }, sek: 2, folge: 0.68, blick: ['ganz', 3.4, 1.57, 0.03] }, 'sprint-folge': { e: { y: 1, sprint: true }, sek: 2, folge: 0.52, blick: ['ganz', 3.4, 1.57, 0.03] },
  'lauf-vorn-folge': { e: { y: 1 }, sek: 2, folge: 0.68, blick: ['ganz', 3.4, 0, 0.03] }, 'lauf-hinten-folge': { e: { y: 1 }, sek: 2, folge: 0.68, blick: ['ganz', 3.4, 3.14, 0.1] },
  'schleich-folge': { e: { y: 1, schleichen: true }, sek: 2, folge: 1.1, blick: ['ganz', 3.4, 1.57, 0.03] },
  'geh-folge': { e: { y: 1, tempoMax: 1.6 }, sek: 1, folge: 2.4, blick: ['ganz', 3.4, 2.4, 0.06] },
  'sprung-folge': { e: { y: 1 }, sek: 1.5, folge: 1.15, springt: true, blick: ['ganz', 4.2, 1.57, 0.03] },
  'standsprung-folge': { e: {}, sek: 0.5, folge: 1.25, springt: true, blick: ['ganz', 4, 1.57, 0.03] },
  'brems-folge': { e: { y: 1, sprint: true }, sek: 2, folge: 0.9, dann: {}, blick: ['ganz', 3.8, 1.57, 0.03] },
  'steht-folge': { e: { y: 1, sprint: true }, sek: 2, folge: 3.2, dann: {}, blick: ['ganz', 3.8, 1.57, 0.03] },
  'setz-folge': { ort: [-4.9, -1.9, Math.PI], sitz: true, sek: 0.6, folge: 3.4, blick: ['ganz', 2.6, 1.2, 0.15] },
  'anlauf-folge': { e: {}, sek: 0.5, folge: 0.9, dann: { y: 1 }, blick: ['ganz', 3.8, 1.57, 0.03] },
  'kurve-folge': { e: { y: 1, sprint: true }, sek: 1.5, folge: 1.0, dann: { y: 1, x: 0.9, sprint: true }, blick: ['ganz', 4, 3.14, 0.1] },
  'treppe-folge': { ort: [-3.5, 4.2, 0], e: { y: 1 }, sek: 0.35, folge: 0.9, blick: ['ganz', 3.6, 1.57, 0.05] },
  'rampe-folge': { ort: [8, 4.5, 0], e: { y: 1 }, sek: 0.6, folge: 0.9, blick: ['ganz', 3.6, 1.57, 0.05] },
  'schwimm-folge': { ort: [9, -14, Math.PI], e: { y: 1 }, sek: 1, folge: 1.6, blick: ['ganz', 3.6, 1.57, 0.3] },
  'sitz-folge': { ort: [-4.9, -1.9, Math.PI], sitz: true, sek: 0, folge: 2.4, blick: ['ganz', 3.0, 1.0, 0.1] },
  sitzt: { ort: [-4.9, -1.9, Math.PI], sitz: true, sek: 4, blick: ['ganz', 3.0, 0.8, 0.1] },
  wind: { wind: 1, sek: 3, blick: ['ganz', 3.4, 0.6, 0.05] },
};
const server = await starteServer();
const { browser, seite } = await oeffneWerkstatt({ breite: 760, hoehe: 760 });
await seite.evaluate(() => { __werkstatt.zustand.haelt = true; document.getElementById('ui').style.display = 'none'; });
for (const name of liste.split(',')) {
  const b = BILDER[name];
  if (!b) { console.log('unbekannt:', name); continue; }
  const n = b.folge ? 8 : 1, bilder = [];
  for (let i = 0; i < n; i++) {
    await seite.evaluate(({ b, i, n, S }) => {
      const W = __werkstatt, [ansicht, abstand, winkel, neigung] = b.blick, T = W.studio.zustand;
      if (i === 0) {
        if (W.interaktion.aktiv) W.interaktion.abbrechen();
        const [x, z, g] = b.ort || [-20, -30, 0];
        W.bewegung.setze(x, z, g); W.f.gier = g; W.beine.setzeZurueck(W.f); W.zustand.wind = b.wind || 0;
        W.setzeAnsicht(ansicht); W.kam.zustand.gier = g;
        W.simuliere(0.5);
        if (b.sitz) W.interaktion.starte();
        W.simuliere(b.sek ?? 1.2, b.e || {});
      } else W.simuliere(Math.round(b.folge / (n - 1) / S) * S, { ...(b.dann || b.e || {}), springen: !!b.springt && i === 1 });
      Object.assign(T, { zielGier: W.f.gier + winkel, gier: W.f.gier + winkel, zielAbstand: abstand, abstand, zielNeigung: neigung, neigung });
      W.studio.springe(); W.zeichne(0, 0);
    }, { b, i, n, S });
    bilder.push(await seite.screenshot({ type: 'jpeg', quality: 88 }));
  }
  if (n === 1) writeFileSync(`${ordner}/${name}.jpg`, bilder[0]);
  else {
    // acht Bilder zu einem Blatt
    const blatt = await seite.evaluate(async (l) => {
      const c = document.createElement('canvas'); c.width = 2000; c.height = 1000; const k = c.getContext('2d');
      for (let i = 0; i < l.length; i++) { const m = new Image(); m.src = `data:image/jpeg;base64,${l[i]}`; await m.decode(); k.drawImage(m, (i % 4) * 500, Math.floor(i / 4) * 500, 500, 500); }
      return c.toDataURL('image/jpeg', 0.88).split(',')[1];
    }, bilder.map((x) => x.toString('base64')));
    writeFileSync(`${ordner}/${name}.jpg`, Buffer.from(blatt, 'base64'));
  }
  console.log(name);
}
await browser.close(); server.kill(); process.exit(0);
