// Gelenkwinkel der Spielfigur über einen Bewegungsablauf messen (Etappe F, Gegenprobe Ist gegen Soll).
// Aufruf (nach „npm run build“): TEST_PORT=4184 node werkzeuge/figuren/winkel.mjs [Ausgabedatei.json]
// Je Lage (Stand, Schleichen, Laufen, Sprint, Reiten im Schritt, Trab, Galopp): kleinster und größter Wert über
// zwei Sekunden in Grad. Knie: Beugung zwischen Ober- und Unterschenkel; Hüfte: Beugung des Oberschenkels gegen den
// Rumpf (positiv nach vorn); Ellbogen: Beugung; Schulter: Schwung (positiv nach vorn); Rumpf: Neigung nach vorn;
// Becken und Schultern: Drehung um die Hochachse gegen die Blickrichtung; Fuß: Neigung; Brust: Hub in cm.
import fs from 'node:fs';
import { starteServer, oeffne } from '../../tests/hilfe.mjs';

const [aus = ''] = process.argv.slice(2);
const server = await starteServer();
let ergebnis = null;
try {
  const { browser, seite, fehler } = await oeffne({ breite: 640, hoehe: 480 });
  await seite.click('#s-neu'); await seite.click('#b-start');
  ergebnis = await seite.evaluate(() => {
    const s = window.__spiel;
    s.einstellungen.hinweise = false; s.ui.verbergeHinweis(); s.pferd.verhalten.zustand.an = false; s.qualitaet.setzeModus('mittel');
    const grad = (r) => (r * 180) / Math.PI;
    const v = (x, y, z) => ({ x, y, z }), dot = (a, b) => a.x * b.x + a.y * b.y + a.z * b.z;
    // Richtung der lokalen −y-Achse eines Objekts in Weltkoordinaten
    const unten = (o) => { o.updateWorldMatrix(true, false); const e = o.matrixWorld.elements, l = Math.hypot(e[4], e[5], e[6]) || 1; return v(-e[4] / l, -e[5] / l, -e[6] / l); };
    const vorn = (o) => { const e = o.matrixWorld.elements, l = Math.hypot(e[8], e[9], e[10]) || 1; return v(e[8] / l, e[9] / l, e[10] / l); };
    function messe(dauer, eingabe, reitet = false) {
      const F = s.figur, werte = {};
      const merke = (k, w) => { const m = werte[k] || (werte[k] = { min: Infinity, max: -Infinity }); m.min = Math.min(m.min, w); m.max = Math.max(m.max, w); };
      const brust0 = [];
      for (let t = 0; t < dauer; t += 1 / 60) {
        s.simuliere(1 / 60, eingabe);
        if (t < 0.6) continue;     // (Einschwingen)
        F.rumpf.updateWorldMatrix(true, true);
        const rU = unten(F.rumpf), rV = vorn(F.rumpf);
        for (const b of F.beine) {
          const o = unten(b.ober), u = unten(b.unter);
          merke('knie', grad(Math.acos(Math.max(-1, Math.min(1, dot(o, u))))));
          merke('huefte', grad(Math.atan2(dot(o, rV), dot(o, rU))));
          merke('fuss', grad(b.fuss.rotation.x));
        }
        for (const a of F.arme) {
          merke('ellbogen', grad(-a.ellbogen.rotation.x));
          merke('schulter', grad(-a.schulter.rotation.x));
        }
        merke('rumpf', grad(F.rumpf.rotation.x));
        merke('becken', grad(F.rumpf.rotation.y));
        merke('schultern', grad(F.rumpf.rotation.y + (F.schultergurt ? F.schultergurt.rotation.y : 0)));
        brust0.push(F.atmen ? F.atmen.hub : 0);
      }
      for (const k of Object.keys(werte)) { werte[k].min = Math.round(werte[k].min * 10) / 10; werte[k].max = Math.round(werte[k].max * 10) / 10; }
      if (brust0.length) werte.brustHubCm = Math.round((Math.max(...brust0) - Math.min(...brust0)) * 1000) / 10;
      werte.tempo = Math.round((reitet ? s.pferd.zustand.tempo : s.f.tempo) * 100) / 100;
      return werte;
    }
    const lagen = {};
    s.setzePferd(60, 60, 0, false); s.setzeFigur(4, 10, 2.4); s.simuliere(0.5);
    lagen.stand = messe(3, {});
    s.setzeFigur(4, 10, 2.4); s.simuliere(0.3);
    lagen.schleichen = messe(2.6, { y: 1, schleichen: true });
    s.setzeFigur(4, 10, 2.4); s.simuliere(0.3);
    lagen.laufen = messe(2.6, { y: 1 });
    s.setzeFigur(4, 10, 2.4); s.f.ausdauer = s.f.ausdauerMax; s.simuliere(0.3);
    lagen.sprint = messe(2.6, { y: 1, sprint: true });
    // Reiten
    s.setzeFigur(20, 22, 0.6); s.setzePferd(8, 14, 0.6, true); s.simuliere(0.5);
    lagen.reitenSchritt = messe(2.6, { y: 0.4 }, true);
    s.setzePferd(8, 14, 0.6, true); s.simuliere(0.3);
    lagen.reitenTrab = messe(2.6, { y: 1 }, true);
    s.setzePferd(8, 14, 0.6, true); s.pferd.zustand.ausdauer = 100; s.simuliere(0.3);
    lagen.reitenGalopp = messe(3.2, { y: 1, sprint: true }, true);
    s.setzePferd(60, 60, 0, false);
    return lagen;
  });
  if (fehler.length) console.log('Konsolenfehler:', fehler.slice(0, 3).join(' | '));
  await browser.close();
} finally { server.kill(); }
const zeilen = [];
for (const [lage, w] of Object.entries(ergebnis)) {
  zeilen.push(`${lage} (Tempo ${w.tempo} m/s): ` + Object.entries(w).filter(([k]) => k !== 'tempo').map(([k, x]) => (typeof x === 'object' ? `${k} ${x.min}…${x.max}` : `${k} ${x}`)).join(', '));
}
console.log(zeilen.join('\n'));
if (aus) fs.writeFileSync(aus, JSON.stringify(ergebnis, null, 1));
