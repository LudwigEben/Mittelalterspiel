// Netze und Dreiecke der Spielfigur je Teil (Werkzeug der Etappe F, kein Test).
// Aufruf (nach „npm run build“): TEST_PORT=4183 node werkzeuge/figuren/netze.mjs <Stufe> [Ausstattung]
// Ausstattung: standard (Kettenhemd, Waffenrock, Mantel, Übungsschwert), knappe oder ritter.
import { starteServer, oeffne } from '../../tests/hilfe.mjs';

const [stufe = 'hoch', wahl = 'standard'] = process.argv.slice(2);
const KLEIDER = {
  standard: { kleidung: { kotte: 'waidblau', beinlinge: 'braun', schuhe: 'leder', guertel: 'leder', ueberrock: null, waffenrock: 'weiss', kapuze: null, mantel: 'waidblau' }, an: ['kettenhemd', 'uebungsschwert'] },
  knappe: { kleidung: { kotte: 'krapprot', beinlinge: 'braun', mantel: null, kapuze: null, ueberrock: null, waffenrock: null }, an: ['uebungsschwert'] },
  ritter: { kleidung: { waffenrock: 'weiss', mantel: null, kapuze: null, ueberrock: null }, an: ['gambeson', 'kettenhemd', 'kettenhaube', 'helm', 'schwert', 'schild'] },
};
const server = await starteServer();
try {
  const { browser, seite, fehler } = await oeffne({ breite: 640, hoehe: 480 });
  await seite.click('#s-neu'); await seite.click('#b-start');
  const aus = await seite.evaluate(({ stufe, K }) => {
    const s = window.__spiel;
    s.qualitaet.setzeModus(stufe);
    for (const id of [...s.inventar.zustand.ausruestung]) s.aendereInventar({ art: 'teil', id, wert: false });
    for (const [id, wert] of Object.entries(K.kleidung)) s.aendereInventar({ art: 'kleidung', id, wert });
    for (const id of K.an) s.aendereInventar({ art: 'teil', id, wert: true });
    s.simuliere(0.3);
    const liste = [];
    for (const w of [s.figur.wurzel, s.figur.beinGruppe]) w.traverse((o) => {
      if (!o.isMesh || !o.visible) return;
      const g = o.geometry, d = (g.index ? g.index.count : g.attributes.position.count) / 3;
      liste.push({ name: o.name || o.parent.name || '?', dreiecke: Math.round(d), ecken: g.attributes.position.count });
    });
    return liste;
  }, { stufe, K: KLEIDER[wahl] });
  let summe = 0;
  for (const n of aus) { summe += n.dreiecke; console.log(`${n.name.padEnd(22)} ${String(n.dreiecke).padStart(6)} Dreiecke ${String(n.ecken).padStart(6)} Ecken`); }
  console.log(`${aus.length} Netze, ${summe} Dreiecke (${wahl}, ${stufe})`);
  if (fehler.length) console.log('FEHLER:\n' + fehler.slice(0, 8).join('\n'));
  await browser.close();
} finally { server.kill(); }
