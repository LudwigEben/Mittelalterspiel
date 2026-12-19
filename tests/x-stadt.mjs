// Browsertest des Mega-Auftrags, Teil S (Stadt Wendelsfurt). Prüfungen mit Zahlen je Teilschritt:
// S1 Entwurf und erste Gestalt: Plan (Häuser frei von Straßen, Plätzen, festen Bauten und Mauer, ohne Überlappung;
// Breiten der Straßen; jedes Tor über Pferdestraßen mit der Hauptstraße verbunden), Bau (Gebäude, Abschnitte, Dreiecke,
// Bauzeit), Gelände (Steigung der Pferdestraßen), zu Fuß durch das Südtor, Kollision an Hauswänden, Dorf unverändert,
// Kodex, Budget am Markt je Grafikstufe, Konsole.
// Aufruf: npm run build && TEST_OHNE_BAU=1 TEST_PORT=4187 node tests/x-stadt.mjs   (einzelne Teile: TEIL=S1)
// (TEST_STATISCH=<Ordner>: statt der Vite-Vorschau einen einfachen Dateiserver auf diesen Ordner, der die Seite unter
// /Mittelalterspiel/experiment/ enthält; für Läufe neben einem anderen Testlauf desselben Projekts)
import { spawn } from 'node:child_process';
import { starteServer, oeffne, PORT } from './hilfe.mjs';
import { STADT } from '../src/daten/stadt.js';
import { planeStadt, stadtWege } from '../src/stadt/plan.js';
import { EINTRAEGE } from '../src/daten/kodex.js';

const ergebnisse = [];
function pruefe(name, ok, info = '') {
  ergebnisse.push({ name, ok: !!ok });
  console.log(`${ok ? '  ok   ' : 'FEHLER '} ${name}${info ? `  (${info})` : ''}`);
}
const z = (seite, fn, arg) => seite.evaluate(fn, arg);
const teil = (n) => !process.env.TEIL || process.env.TEIL.split(',').includes(n);
const warte = (ms) => new Promise((r) => setTimeout(r, ms));

async function server() {
  if (!process.env.TEST_STATISCH) return starteServer();
  const p = spawn('python3', ['-m', 'http.server', PORT, '--directory', process.env.TEST_STATISCH], { stdio: 'ignore' });
  for (let i = 0; i < 120; i++) { try { const a = await fetch(`http://localhost:${PORT}/Mittelalterspiel/experiment/`); if (a.ok) return p; } catch { /* noch nicht */ } await warte(250); }
  p.kill(); throw new Error('Dateiserver startet nicht.');
}

const srv = await server();
let abbruch = null;
try {
  if (teil('S1')) {
    console.log('\n— S1 Entwurf und erste Gestalt —');
    // ---------------------------------------------------------------- Plan (Node)
    const P = planeStadt(STADT), H = P.hilfen, alle = [...P.haeuser, ...P.bauten];
    const proben = (r) => { const e = H.ecken(r, -0.05), p = [...e]; for (let i = 0; i < 4; i++) for (const u of [0.25, 0.5, 0.75]) p.push([e[i][0] + (e[(i + 1) % 4][0] - e[i][0]) * u, e[i][1] + (e[(i + 1) % 4][1] - e[i][1]) * u]); p.push([r.x, r.z]); return p; };
    let inStrasse = 0, aussen = 0, nahMauer = 0;
    for (const h of alle) {
      for (const [x, z2] of proben(h)) {
        if (P.inStrasse(x, z2)) inStrasse++;
        if (!P.innen(x, z2)) aussen++;
        else if (P.mauerAbstand(x, z2) < STADT.mauer.staerke / 2 + 1.0) nahMauer++;
      }
    }
    let ueber = 0;
    for (let i = 0; i < alle.length; i++) for (let j = i + 1; j < alle.length; j++) if (H.ueberlappen(H.ecken(alle[i], -0.02), H.ecken(alle[j], -0.02))) ueber++;
    pruefe('S1 Plan: kein Gebäude ragt in eine Straße, einen Platz, über die Mauer oder in ein anderes', inStrasse === 0 && aussen === 0 && nahMauer === 0 && ueber === 0, `${P.haeuser.length} Häuser, ${P.bauten.length} feste Bauten; in Straße ${inStrasse}, außerhalb ${aussen}, an der Mauer ${nahMauer}, Überlappungen ${ueber}`);
    const pferd = P.strassen.filter((s) => s.pferd), fuss = P.strassen.filter((s) => !s.pferd);
    const minPferd = Math.min(...pferd.map((s) => s.breite)), minFuss = Math.min(...fuss.map((s) => s.breite));
    console.log(`    Breiten: ${P.strassen.map((s) => `${s.id} ${s.breite} m${s.pferd ? ' (Pferd)' : ''}`).join(', ')}`);
    // Tore: je Tor eine Pferdestraße, die am Tor beginnt und (über Pferdestraßen) die Hauptstraße erreicht
    const nahAn = (s, x, z2, r) => H.amLinienzug(s.welt, x, z2).d < r;
    const verbunden = (a, b) => a.welt.some(([x, z2]) => { const q = H.amLinienzug(b.welt, x, z2); return q.d < (b.breite / 2) * q.f + a.breite / 2 + 0.5; });
    const haupt = P.strassen.find((s) => s.id === 'hauptstrasse');
    const torWege = P.tore.map((t) => {
      const start = pferd.filter((s) => nahAn(s, t.x, t.z, 10));
      // Breitensuche über Pferdestraßen
      const gesehen = new Set(start.map((s) => s.id)); let rand = start.slice();
      for (let k = 0; k < 6 && rand.length; k++) { const neu = []; for (const a of rand) for (const b of pferd) if (!gesehen.has(b.id) && verbunden(a, b)) { gesehen.add(b.id); neu.push(b); } rand = neu; }
      return { tor: t.id, ok: gesehen.has(haupt.id), wege: [...gesehen].join('+') };
    });
    pruefe('S1 Pferd und Kamera: Pferdestraßen mindestens 3,2 m (zu Fuß 2,6 m); jedes Tor über Pferdestraßen mit der Hauptstraße verbunden', minPferd >= 3.2 && minFuss >= 2.6 && torWege.every((q) => q.ok), `Pferd ab ${minPferd} m, zu Fuß ab ${minFuss} m; ${torWege.map((q) => `${q.tor}: ${q.ok ? q.wege : 'fehlt'}`).join('; ')}`);
    const wege = stadtWege(STADT);
    pruefe('S1 Gassen und Zufahrten stehen als Wege in den Weltdaten', wege.length === STADT.strassen.length + STADT.zufahrten.length, `${wege.length} Wege`);

    // ---------------------------------------------------------------- Browser
    const r1 = await oeffne({ breite: 1000, hoehe: 700, ausstattung: 'standard' });
    const s1 = r1.seite;
    await s1.click('#s-neu'); await s1.click('#b-start');
    await s1.waitForFunction(() => window.__spiel.spiel.laeuft, null, { timeout: 90000 });
    const bau = await z(s1, () => { const s = window.__spiel; s.einstellungen.hinweise = false; s.ui.verbergeHinweis(); s.wetter.halteFest('sonne'); s.pferd.verhalten.zustand.an = false; const S = s.erweiterungen.stadt; return S ? { ...S.zustand, tore: ['sued', 'nord', 'west'].map((t) => !!S.tor(t)), dorf: s.dorf.gebaeude.length } : null; });
    pruefe('S1 Die Stadt entsteht beim Start: mindestens 75 Gebäude in Abschnitten, Mauer mit drei Toren', bau && bau.gebaeude >= 75 && bau.netze >= 6 && bau.tore.every(Boolean), bau ? `${bau.gebaeude} Gebäude, ${bau.netze} Abschnitte, ${bau.teile} Teile, ${bau.dreiecke} Dreiecke, Bau ${bau.bauMs} ms` : 'keine Stadt');
    pruefe('S1 Das Dorf bleibt unverändert (Gebäude des Weilers)', bau && bau.dorf === 11, bau ? `${bau.dorf} Gebäude im Dorf` : '');
    // Steigung entlang der Pferdestraßen (alle 2 m, über 4 m gemittelt)
    const steigung = await z(s1, ({ strassen, ring }) => {
      const G = window.__spiel.gelaende, aus = {}, vor = {};
      const innen = (x, zz) => { let i = false; for (let a = 0, b = ring.length - 1; a < ring.length; b = a++) { const [xa, za] = ring[a], [xb, zb] = ring[b]; if ((za > zz) !== (zb > zz) && x < ((xb - xa) * (zz - za)) / (zb - za) + xa) i = !i; } return i; };
      for (const s of strassen) {
        let max = 0, maxVor = 0;
        for (let i = 0; i < s.welt.length - 1; i++) {
          const [ax, az] = s.welt[i], [bx, bz] = s.welt[i + 1], l = Math.hypot(bx - ax, bz - az), n = Math.max(1, Math.floor(l / 2));
          for (let k = 0; k < n; k++) {
            const u0 = k / n, u1 = Math.min(1, (k + 2) / n);
            const h0 = G.hoehe(ax + (bx - ax) * u0, az + (bz - az) * u0), h1 = G.hoehe(ax + (bx - ax) * u1, az + (bz - az) * u1);
            const d = l * (u1 - u0), xm = ax + (bx - ax) * (u0 + u1) / 2, zm = az + (bz - az) * (u0 + u1) / 2;
            if (d > 0.5) { if (innen(xm, zm)) max = Math.max(max, Math.abs(h1 - h0) / d); else maxVor = Math.max(maxVor, Math.abs(h1 - h0) / d); }
          }
        }
        aus[s.id] = +max.toFixed(3); if (maxVor > 0) vor[s.id] = +maxVor.toFixed(3);
      }
      return { aus, vor };
    }, { strassen: [...pferd.map((s) => ({ id: s.id, welt: s.welt })), ...STADT.zufahrten.map((q) => ({ id: q.id, welt: q.punkte }))], ring: P.vieleck });
    const maxSt = Math.max(...Object.values(steigung.aus).filter((v, i) => i < pferd.length)), maxVor = Math.max(0, ...Object.values(steigung.vor));
    pruefe('S1 Gelände: Pferdestraßen innerhalb der Mauer höchstens 12 % steil, Zufahrten und Torstraßen vor den Toren höchstens 25 %', maxSt <= 0.12 && maxVor <= 0.25, `innen ${Object.entries(steigung.aus).filter(([k]) => pferd.some((q) => q.id === k)).map(([k, v]) => `${k} ${(v * 100).toFixed(1)} %`).join(', ')}; vor den Toren ${Object.entries(steigung.vor).map(([k, v]) => `${k} ${(v * 100).toFixed(1)} %`).join(', ')}`);
    // Zu Fuß von der Südzufahrt durch das Südtor in die Hauptstraße
    const tor = P.tore.find((t) => t.id === 'sued');
    const gang = await z(s1, ({ t }) => {
      const s = window.__spiel;
      s.setzeFigur(t.x, t.z + 16, Math.PI); s.kam.zustand.gier = s.f.gier;
      s.simuliere(0.3);
      const z0 = s.f.pos.z;
      s.simuliere(9, { y: 1 });
      return { z0: +z0.toFixed(2), z1: +s.f.pos.z.toFixed(2), x1: +s.f.pos.x.toFixed(2) };
    }, { t: { x: tor.x, z: tor.z } });
    pruefe('S1 Zu Fuß durch das Südtor: die Durchfahrt ist frei, die Figur steht danach in der Hauptstraße', gang.z1 < tor.z - 8, `von z ${gang.z0} bis z ${gang.z1} (Tor bei z ${tor.z.toFixed(1)})`);
    // Kollision: auf eine Hauswand am Markt zu gehen
    const h0 = P.haeuser.find((h) => h.strasse === 'hauptstrasse' && h.art === 'haupt');
    const wand = await z(s1, ({ h }) => {
      const s = window.__spiel, fx = Math.sin(h.dreh), fz = Math.cos(h.dreh);
      const x0 = h.x + fx * (h.t / 2 + 2.5), z0 = h.z + fz * (h.t / 2 + 2.5);
      s.setzeFigur(x0, z0, Math.atan2(-fx, -fz)); s.kam.zustand.gier = s.f.gier;
      s.simuliere(0.3);
      s.simuliere(4, { y: 1 });
      const d = (s.f.pos.x - h.x) * fx + (s.f.pos.z - h.z) * fz;
      return { abstand: +(d - h.t / 2).toFixed(3) };
    }, { h: { x: h0.x, z: h0.z, t: h0.t, dreh: h0.dreh } });
    pruefe('S1 Kollision: Die Figur geht nicht durch die Hauswand', wand.abstand > 0.1, `Abstand zur Front ${wand.abstand} m`);
    // Kodex am Markt
    const kodex = await z(s1, ({ m }) => { const s = window.__spiel; s.setzeFigur(m.x + 9, m.z + 10, 0); s.simuliere(3); const K = s.erweiterungen.kodex; return { stadt: !!K.zustand.frei.stadt }; }, { m: STADT.mitte });
    const ko = ['stadt', 'stadtmauer'].map((id) => EINTRAEGE.find((e) => e.id === id)).filter(Boolean);
    const woerter = (e) => `${e.text} ${e.abweichung || ''}`.trim().split(/\s+/).length;
    pruefe('S1 Kodex: „Wendelsfurt“ (erfunden) und „Stadtmauer“ mit Quellenstatus; am Markt freigeschaltet', ko.length === 2 && ko[0].status === 'erfunden' && ko.every((e) => woerter(e) <= 60) && kodex.stadt, ko.map((e) => `${e.id}:${e.status}:${woerter(e)} Wörter`).join(', '));
    // Budget am Markt je Stufe (ein Bild mit der Kamera des Spiels; Zeichenaufrufe und Dreiecke gesamt und Abschnitte der Stadt)
    const budget = [];
    for (const st of ['einfach', 'niedrig', 'mittel', 'hoch']) {
      const b = await z(s1, ({ st, m }) => {
        const s = window.__spiel, G = s.gelaende;
        s.qualitaet.setzeModus(st);
        s.setzeFigur(m.x + 11, m.z + 30, Math.PI); s.simuliere(0.3);
        const c = s.kam.kamera; c.position.set(m.x + 11, G.hoehe(m.x + 11, m.z + 30) + 1.7, m.z + 30); c.lookAt(m.x - 22, G.hoehe(m.x - 22, m.z - 34) + 8, m.z - 34);
        s.erweiterungen.stadt.bild(0.016, {});
        s.renderer.info.reset(); s.renderer.render(s.szene, c);
        return { st, aufrufe: s.renderer.info.render.calls, dreiecke: s.renderer.info.render.triangles, abschnitte: s.erweiterungen.stadt.zustand.sichtbar };
      }, { st, m: STADT.mitte });
      budget.push(b);
      await warte(300);
    }
    console.log(`    Budget am Markt: ${budget.map((b) => `${b.st} ${b.aufrufe} Aufrufe / ${b.dreiecke} Dreiecke (${b.abschnitte} Abschnitte)`).join('; ')}`);
    pruefe('S1 Budget am Markt gemessen (Zeichenaufrufe, Dreiecke je Stufe); die Stadt selbst höchstens 20 Netze', budget.every((b) => b.aufrufe > 0) && bau.netze <= 20, budget.map((b) => `${b.st} ${b.aufrufe}/${b.dreiecke}`).join(', '));
    pruefe('Keine Konsolenfehler (S1)', r1.fehler.length === 0, r1.fehler.slice(0, 3).join(' | '));
    await r1.browser.close();
  }
} catch (f) {
  abbruch = f;
} finally {
  srv.kill();
}
if (abbruch) { console.error('ABBRUCH:', abbruch); process.exitCode = 1; }
const n = ergebnisse.filter((e) => e.ok).length;
console.log(`\n${n} von ${ergebnisse.length} Prüfungen bestanden.`);
if (n !== ergebnisse.length) { console.log('Nicht bestanden:'); for (const e of ergebnisse) if (!e.ok) console.log(' - ' + e.name); process.exitCode = 1; }
