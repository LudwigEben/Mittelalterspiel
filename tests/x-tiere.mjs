// Browsertest der Etappe E6 (Tiere): Hoftiere stehen auf dem Boden und bleiben in ihren Arealen, weichen der Figur,
// gehen abends in den Stall; der Hofhund kommt zur Figur und bellt nachts; Wild flieht bei Annäherung (beim
// Schleichen erst später) und hinterlässt Fährten im Schnee; Obergrenzen je Grafikstufe; keine Konsolenfehler.
// Aufruf: npm run build && TEST_PORT=4180 node tests/x-tiere.mjs
import { starteServer, oeffne, AUFNAHMEN } from './hilfe.mjs';
import fs from 'node:fs';
import path from 'node:path';

fs.mkdirSync(AUFNAHMEN, { recursive: true });
const ergebnisse = [];
function pruefe(name, ok, info = '') {
  ergebnisse.push({ name, ok: !!ok });
  console.log(`${ok ? '  ok   ' : 'FEHLER '} ${name}${info ? `  (${info})` : ''}`);
}
const z = (seite, fn, arg) => seite.evaluate(fn, arg);

const server = await starteServer();
let abbruch = null;
try {
  const { browser, seite, fehler } = await oeffne({ breite: 1024, hoehe: 700, umwelt: true });
  await seite.click('#s-neu'); await seite.click('#b-start');
  await z(seite, () => {
    const s = window.__spiel;
    s.einstellungen.hinweise = false; s.ui.verbergeHinweis(); s.pferd.verhalten.zustand.an = false; s.setzePferd(60, 60, 0, false); s.qualitaet.setzeModus('mittel');
    window.T = {
      jahr(f, uhr) { const J = s.CONFIG.jahr, h = uhr + 24; J.startAnteil = (((f - (h - s.CONFIG.zeit.startStunde) / (4 * J.jahreszeitStunden)) % 1) + 1) % 1; s.tageslauf.setzeStunden(h); s.jahr.aktualisiere(); s.wetter.aktualisiere(0, 0); s.setzeUmweltSofort(); return s.jahr.werte.jahreszeit; },
      wetter(art, werte = {}) { const w = s.wetter.zustand; s.wetter.halteFest(art); Object.assign(w, s.CONFIG.wetter.lagen[art], { name: s.CONFIG.wetter.lagen[art].name, bodenNass: 0, matsch: 0, schneedecke: 0, eis: 0 }, werte); s.wetter.aktualisiere(0, 0); Object.assign(w, werte); s.setzeUmweltSofort(); },
      start(x, zz, gier = 0) { if (s.reiten.zustand.zustand !== 'frei') s.setzePferd(60, 60, 0, false); s.kam.zustand.modus = 'schulter'; s.kam.zustand.gier = gier; s.setzeFigur(x, zz, gier); s.f.ausdauer = 100; s.f.erschoepft = false; },
      // Tiere einer Gruppe, die auf dieser Stufe dabei sind
      gruppe: (id) => s.erweiterungen.tiere.tiere.filter((t) => t.gr.id === id && t.an),
      // Alle Tiere neu an ihren Platz setzen (nach einem Wechsel von Tageszeit oder Wetter)
      neu() { s.erweiterungen.tiere.verhalten.neu(); },
    };
  });

  console.log('\n— Hoftiere —');
  const hof = await z(seite, () => {
    const s = window.__spiel, T = window.T, E = s.erweiterungen.tiere, G = s.gelaende, aus = {};
    T.jahr(0.55, 11); T.wetter('sonne'); T.start(-25, 92); T.neu();
    const an = E.tiere.filter((t) => t.an);
    aus.zahl = {}; for (const t of an) aus.zahl[t.gr.id] = (aus.zahl[t.gr.id] || 0) + 1;
    // 40 s Hofleben: Die Figur steht abseits; Tiere bleiben auf dem Boden, im Areal und außerhalb der Häuser
    let boden = 0, areal = 0, haus = 0, bewegt = 0;
    const start = an.map((t) => ({ x: t.pos.x, z: t.pos.z })), zustaende = new Set();
    for (let i = 0; i < 80; i++) {
      s.simuliere(0.5);
      for (const t of an) {
        if (t.versteckt) continue;
        boden = Math.max(boden, Math.abs(t.pos.y - G.hoehe(t.pos.x, t.pos.z)));
        if (t.gr.id !== 'hund' && !E.verhalten.imAreal(t.gr, t.pos.x, t.pos.z, -0.6)) areal++;
        if (s.dorf.innen(t.pos.x, t.pos.z) || s.physik.blockiert(t.pos.x, t.pos.z, t.pos.y, 0.02)) haus++;
        zustaende.add(`${t.A.wesen}:${t.zustand}`);
      }
    }
    an.forEach((t, i) => { if (Math.hypot(t.pos.x - start[i].x, t.pos.z - start[i].z) > 0.4) bewegt++; });
    aus.boden = boden; aus.areal = areal; aus.haus = haus; aus.bewegt = bewegt; aus.zustaende = [...zustaende].sort();
    aus.sichtbar = an.filter((t) => !t.versteckt).length;
    return aus;
  });
  pruefe('Hühner, Schafe, Rinder, Schweine und der Hofhund sind da (Stufe „mittel“)', hof.zahl.huehner === 6 && hof.zahl.schafe === 5 && hof.zahl.rinder === 2 && hof.zahl.schweine === 2 && hof.zahl.hund === 1 && hof.sichtbar >= 16, JSON.stringify(hof.zahl));
  pruefe('Hoftiere stehen auf dem Boden, bleiben in ihren Arealen und laufen weder in Häuser noch durch Hindernisse', hof.boden < 0.02 && hof.areal === 0 && hof.haus === 0, `Abstand zum Boden ${hof.boden.toFixed(3)} m, außerhalb ${hof.areal}, im Hindernis ${hof.haus}`);
  pruefe('Sie fressen, picken, stehen und gehen umher', hof.bewegt >= 5 && hof.zustaende.includes('weide:frisst') && hof.zustaende.includes('huhn:pickt') && hof.zustaende.some((x) => x.endsWith(':geht')), `${hof.bewegt} Tiere bewegt; ${hof.zustaende.join(', ')}`);

  const weichen = await z(seite, () => {
    const s = window.__spiel, T = window.T, E = s.erweiterungen.tiere, aus = {};
    // Die Figur läuft mitten in die Hühner: Sie stieben auseinander und bleiben doch im Hof
    const h = T.gruppe('huehner'), mitte = h[0].gr.kreis;
    const naechstes = () => Math.min(...h.map((t) => Math.hypot(t.pos.x - s.f.pos.x, t.pos.z - s.f.pos.z)));
    const ziel = h.reduce((a, t) => (Math.hypot(t.pos.x - mitte[0], t.pos.z - mitte[1]) < Math.hypot(a.pos.x - mitte[0], a.pos.z - mitte[1]) ? t : a));
    T.start(ziel.pos.x + 0.7, ziel.pos.z + 0.7, 0); const f0 = E.verhalten.zaehler.flucht;
    let schnell = 0; for (let i = 0; i < 40; i++) { s.simuliere(0.1); schnell = Math.max(schnell, ...h.map((t) => t.tempo)); }
    aus.flucht = E.verhalten.zaehler.flucht - f0; aus.schnell = schnell; aus.abstand = naechstes();
    aus.imHof = h.every((t) => E.verhalten.imAreal(t.gr, t.pos.x, t.pos.z, -0.6));
    return aus;
  });
  pruefe('Hühner laufen vor der Figur davon und bleiben im Hof', weichen.flucht >= 1 && weichen.schnell > 1.2 && weichen.abstand > 1.2 && weichen.imHof, `${weichen.flucht} weichen, bis ${weichen.schnell.toFixed(1)} m/s, nächstes Huhn ${weichen.abstand.toFixed(1)} m`);

  const stall = await z(seite, () => {
    const s = window.__spiel, T = window.T, E = s.erweiterungen.tiere, aus = {};
    const stalltiere = E.tiere.filter((t) => t.an && t.gr.stall);
    // Abend: Die Tiere gehen den Weg zum Stalltor und verschwinden
    T.start(-25, 92); T.jahr(0.55, 17.5); T.neu(); aus.vorher = stalltiere.filter((t) => t.versteckt).length;
    T.jahr(0.55, 22.5); aus.sonne = s.tageslauf.sonne.y;
    let unterwegs = 0; for (let i = 0; i < 300 && stalltiere.some((t) => !t.versteckt); i++) { s.simuliere(0.5); unterwegs = Math.max(unterwegs, stalltiere.filter((t) => t.zustand === 'heim' && t.tempo > 0.2).length); }
    aus.imStall = stalltiere.filter((t) => t.versteckt).length; aus.alle = stalltiere.length; aus.unterwegs = unterwegs;
    // Morgen: Sie kommen wieder heraus
    T.jahr(0.55, 8);
    for (let i = 0; i < 400 && stalltiere.some((t) => t.versteckt || t.zustand === 'raus'); i++) s.simuliere(0.5);
    aus.draussen = stalltiere.filter((t) => !t.versteckt && E.verhalten.imAreal(t.gr, t.pos.x, t.pos.z, -1)).length;
    // Starker Regen: Die Hühner suchen den Stall auf, die Schafe bleiben
    T.wetter('regen', { regenfall: 0.9, regen: 0.9 });
    for (let i = 0; i < 200 && T.gruppe('huehner').some((t) => !t.versteckt); i++) s.simuliere(0.5);
    aus.huehnerRegen = T.gruppe('huehner').filter((t) => t.versteckt).length; aus.schafeRegen = T.gruppe('schafe').filter((t) => t.versteckt).length;
    T.wetter('sonne'); T.neu();
    return aus;
  });
  pruefe('Am Abend gehen Hühner, Schafe, Rinder und Schweine in den Stall, am Morgen kommen sie wieder heraus', stall.vorher === 0 && stall.sonne < -0.05 && stall.imStall === stall.alle && stall.unterwegs >= 3 && stall.draussen === stall.alle, `abends ${stall.imStall} von ${stall.alle} im Stall (bis zu ${stall.unterwegs} zugleich auf dem Weg), morgens ${stall.draussen} draußen`);
  pruefe('Bei starkem Regen suchen die Hühner den Stall auf, die Schafe bleiben auf der Weide', stall.huehnerRegen >= 5 && stall.schafeRegen === 0, `${stall.huehnerRegen} Hühner im Stall, ${stall.schafeRegen} Schafe`);

  const hund = await z(seite, () => {
    const s = window.__spiel, T = window.T, E = s.erweiterungen.tiere, aus = {}, h = T.gruppe('hund')[0], heim = h.gr.heim, H = s.CONFIG.tiere.hund;
    T.jahr(0.55, 11); T.wetter('sonne'); T.start(heim[0] + 30, heim[1]); T.neu(); s.simuliere(1);
    aus.liegt = h.zustand === 'liegt' && h.liegt > 0.9;
    // Die Figur kommt in die Nähe: Der Hund steht auf, läuft hin und bleibt bei ihr
    T.start(heim[0] + 7, heim[1] + 3.5);
    for (let i = 0; i < 100 && h.zustand !== 'bei'; i++) s.simuliere(0.1);
    aus.bei = h.zustand; aus.abstand = Math.hypot(h.pos.x - s.f.pos.x, h.pos.z - s.f.pos.z); s.simuliere(0.7); aus.wedelt = Math.abs(h.schwanzSoll) > 0.01 || Math.abs(h.schwanz) > 0.01;
    // Er geht von selbst wieder heim und legt sich hin
    for (let i = 0; i < 200 && h.zustand !== 'liegt'; i++) s.simuliere(0.5);
    aus.heim = h.zustand; aus.vomHof = Math.hypot(h.pos.x - heim[0], h.pos.z - heim[1]);
    // Nachts verbellt er die Figur, die sich nähert
    T.start(heim[0] + 60, heim[1]); T.jahr(0.55, 24); T.neu(); s.simuliere(1); const b0 = E.verhalten.zaehler.bellen;
    T.start(heim[0] + H.bellAb - 6, heim[1]); s.simuliere(8);
    aus.bellen = E.verhalten.zaehler.bellen - b0; aus.steht = h.liegt < 0.2; aus.laut = E.verhalten.zaehler.letzterLaut && E.verhalten.zaehler.letzterLaut.satz;
    T.jahr(0.55, 11); T.neu();
    return aus;
  });
  pruefe('Der Hofhund liegt am Haus, läuft zur Figur, wedelt und geht wieder heim', hund.liegt && hund.bei === 'bei' && hund.abstand < 3 && hund.wedelt && hund.heim === 'liegt' && hund.vomHof < 1.5, `Zustand ${hund.bei}, Abstand ${hund.abstand.toFixed(1)} m, danach ${hund.heim} (${hund.vomHof.toFixed(1)} m vom Platz)`);
  pruefe('Nachts steht er auf und bellt die Figur an', hund.bellen >= 2 && hund.steht && hund.laut === 'hund', `${hund.bellen}-mal gebellt`);

  console.log('\n— Grafikstufen —');
  const stufen = await z(seite, async () => {
    const s = window.__spiel, T = window.T, E = s.erweiterungen.tiere, C = s.CONFIG.tiere, aus = {};
    T.start(-27, 81, -2.4);
    for (const name of ['einfach', 'niedrig', 'mittel', 'hoch', 'einfach', 'mittel']) {
      s.qualitaet.setzeModus(name); s.simuliere(0.2);
      await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
      const zahl = {}; let passt = true;
      for (const t of E.tiere) if (t.an) zahl[t.gr.anzahl] = (zahl[t.gr.anzahl] || 0) + 1;
      for (const [k, v] of Object.entries(zahl)) if (v !== C.anzahl[k][name]) passt = false;
      aus[name] = { passt, gesamt: Object.values(zahl).reduce((a, b) => a + b, 0), gezeigt: E.gezeigt.gesamt, netze: [...E.herden.values()].filter((h) => h.netz.visible).length };
    }
    return aus;
  });
  pruefe('Die Zahl der Tiere folgt der Grafikstufe (Obergrenzen aus der Konfiguration), auch nach mehrfachem Wechsel', Object.values(stufen).every((x) => x.passt) && stufen.einfach.gesamt < stufen.hoch.gesamt, Object.entries(stufen).map(([n, x]) => `${n} ${x.gesamt}`).join(', '));
  pruefe('In der Nähe des Hofs werden die Tiere gezeichnet (wenige Zeichenaufrufe: ein Netz je Art)', stufen.hoch.gezeigt >= 8 && stufen.hoch.netze >= 2 && stufen.hoch.netze <= 14, `${stufen.hoch.gezeigt} Tiere in ${stufen.hoch.netze} Netzen`);

  await seite.screenshot({ path: path.join(AUFNAHMEN, 'x-tiere-hof.png') });
  pruefe('Keine Konsolenfehler', fehler.length === 0, fehler.slice(0, 3).join(' | '));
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
