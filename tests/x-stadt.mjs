// Browsertest des Mega-Auftrags, Teil S (Stadt Wendelsfurt). Prüfungen mit Zahlen je Teilschritt:
// S1 Entwurf und erste Gestalt: Plan (Häuser frei von Straßen, Plätzen, festen Bauten und Mauer, ohne Überlappung;
// Breiten der Straßen; jedes Tor über Pferdestraßen mit der Hauptstraße verbunden), Bau (Gebäude, Abschnitte, Dreiecke,
// Bauzeit), Gelände (Steigung der Pferdestraßen), zu Fuß durch das Südtor, Kollision an Hauswänden, Dorf unverändert,
// Kodex, Budget am Markt je Grafikstufe, Konsole.
// S2 Bau: Wehrgang (Treppen hinauf, entlang, Absturzsicherung zur Stadt und nach außen, Sprung, Türme), Kopffreiheit
// (Raster auf Wehrgang, Treppen, Turmböden, Tordurchfahrten und in den begehbaren Häusern, Tabelle), Brunnen der Stadt
// mit dem Ablauf des Dorfbrunnens (R5), begehbares Haus (Tür, drinnen, Truhe), Bohlenwege, Wäscheleinen (Mindesthöhe,
// Sichtweite), Licht bei Nacht (Fackeln, Punktlicht, Schein), Fernansicht mit Überblenden, Kamera in jeder Gasse
// (Schulter und Ego), Geräusche, Kodex, Budget je Stufe, Konsole.
// Aufruf: npm run build && TEST_OHNE_BAU=1 TEST_PORT=4187 node tests/x-stadt.mjs   (einzelne Teile: TEIL=S1)
// (TEST_STATISCH=<Ordner>: statt der Vite-Vorschau einen einfachen Dateiserver auf diesen Ordner, der die Seite unter
// /Mittelalterspiel/experiment/ enthält; für Läufe neben einem anderen Testlauf desselben Projekts)
import { spawn } from 'node:child_process';
import { starteServer, oeffne, PORT } from './hilfe.mjs';
import { STADT } from '../src/daten/stadt.js';
import { planeStadt, stadtWege } from '../src/stadt/plan.js';
import { EINTRAEGE } from '../src/daten/kodex.js';
import { messeKopffreiheit } from './kopffreiheit.mjs';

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

  if (teil('S2')) {
    console.log('\n— S2 Bau: Wehrgang, Kopffreiheit, Brunnen, Häuser, Gassen, Wäsche, Licht, Fernansicht, Kamera, Ton —');
    const r2 = await oeffne({ breite: 1000, hoehe: 700, ausstattung: 'standard' });
    const s2 = r2.seite;
    await s2.click('#s-neu'); await s2.click('#b-start');
    await s2.waitForFunction(() => window.__spiel.spiel.laeuft, null, { timeout: 90000 });
    await z(s2, () => { const s = window.__spiel; s.einstellungen.hinweise = false; s.ui.verbergeHinweis(); s.wetter.halteFest('sonne'); s.pferd.verhalten.zustand.an = false; s.tageslauf.setzeStunden(24 + 11); s.qualitaet.setzeModus('mittel'); });
    // (lange Abläufe in Stücken mit Pausen: der Speicher des Testbrowsers wächst bei langer, ununterbrochener Simulation)
    await z(s2, () => {
      window.__sim = (sek, e, cb) => { const s = window.__spiel; for (let t = 0; t < sek - 1e-6; t += 0.5) s.simuliere(Math.min(0.5, sek - t), e, cb); };
    });

    // ---------------------------------------------------------------- Wehrgang: Treppen hinauf
    // (Simulation in Stücken von höchstens 1,5 s je Aufruf, dazwischen kurze Pausen)
    const stueckweise = async (sek, eingabe, messen) => {
      const werte = [];
      for (let t = 0; t < sek - 1e-6; t += 1.5) {
        werte.push(await z(s2, ([d, e, m]) => { const s = window.__spiel; let w = m === 'max' ? -Infinity : Infinity; s.simuliere(d, e, () => { w = m === 'max' ? Math.max(w, s.f.pos.y) : Math.min(w, s.f.pos.y); }); return w; }, [Math.min(1.5, sek - t), eingabe, messen]));
        await warte(15);
      }
      return messen === 'max' ? Math.max(...werte) : Math.min(...werte);
    };
    const treppen = [];
    const zahlTreppen = await z(s2, () => window.__spiel.erweiterungen.stadt.bau.mauer.treppen.length);
    for (let i = 0; i < zahlTreppen; i++) {
      const T = await z(s2, (i) => {
        const s = window.__spiel, T = s.erweiterungen.stadt.bau.mauer.treppen[i];
        const gier = Math.atan2(T.kopf.x - T.fuss.x, T.kopf.z - T.fuss.z);
        s.setzeFigur(T.fuss.x, T.fuss.z, gier); s.kam.zustand.gier = gier; s.kam.zustand.modus = 'schulter'; s.figur.setzeEgo(false);
        s.simuliere(0.3);
        return { stufen: T.stufen, oben: T.oben, unten: s.f.pos.y };
      }, i);
      const hoch = await stueckweise(9, { y: 1 }, 'max');
      treppen.push({ stufen: T.stufen, oben: +T.oben.toFixed(2), unten: +T.unten.toFixed(2), hoch: +hoch.toFixed(2), fehlt: +(T.oben - hoch).toFixed(2) });
    }
    pruefe('S2 Wehrgang: Jede Treppe führt zu Fuß bis auf den Gang (Höhe erreicht bis auf 0,3 m)', treppen.length >= 3 && treppen.every((t) => t.fehlt < 0.3), treppen.map((t) => `${t.stufen} Stufen, ${t.unten} → ${t.hoch} m (Gang ${t.oben})`).join('; '));

    // ---------------------------------------------------------------- Wehrgang: entlang, Absturzsicherung, Sprung, Turm
    const gangAus = [];
    const zahlGang = await z(s2, () => window.__spiel.erweiterungen.stadt.bau.mauer.info.gang.length);
    for (const k of [Math.floor(zahlGang * 0.15), Math.floor(zahlGang * 0.45), Math.floor(zahlGang * 0.75)]) {
      const e = { k };
      for (const [name, sek, springen] of [['entlang', 3, false], ['stadt', 3, false], ['aussen', 3, false], ['sprung', 1.5, true]]) {
        const st = await z(s2, ([k, name, springen]) => {
          const s = window.__spiel, I = s.erweiterungen.stadt.bau.mauer.info, g = I.gang[k], c = Math.cos(g.dreh), sn = Math.sin(g.dreh);
          const zI = -g.aussen * (I.staerke / 2 + I.wg.breite / 2), p = { x: g.x + zI * 0.6 * sn, z: g.z + zI * 0.6 * c };
          const stadtwaerts = Math.atan2(-g.aussen * sn, -g.aussen * c);
          const gier = name === 'entlang' ? Math.atan2(c, -sn) : name === 'aussen' ? stadtwaerts + Math.PI : stadtwaerts;
          s.setzeFigur(p.x, p.z, gier, g.y + 0.05); s.kam.zustand.gier = gier; s.simuliere(0.4);
          window.__start = { x: s.f.pos.x, z: s.f.pos.z };
          if (springen) { s.simuliere(0.2, { y: 1 }); s.aktion('springen'); }
          return { y: g.y };
        }, [k, name, springen]);
        const tief = await stueckweise(sek, { y: 1 }, 'min');
        const ende = await z(s2, () => { const s = window.__spiel; return { weg: Math.hypot(s.f.pos.x - window.__start.x, s.f.pos.z - window.__start.z), y: s.f.pos.y }; });
        e[name] = { weg: +ende.weg.toFixed(1), tief: +(tief - st.y).toFixed(2), ende: +(ende.y - st.y).toFixed(2) };
      }
      gangAus.push(e);
    }
    const turm = [];
    for (let i = 0; i < 5; i++) {
      // vom Gang hinter dem Turm (auf den Bohlen) geradeaus nach außen durch die Lücke in der Brüstung
      await z(s2, (i) => {
        const s = window.__spiel, t = s.erweiterungen.stadt.bau.mauer.tuerme[i];
        s.setzeFigur(t.innen.x, t.innen.z, t.gier, t.krone + 0.05); s.kam.zustand.gier = t.gier; s.simuliere(0.3);
      }, i);
      await stueckweise(1.5, { y: 1 }, 'min');
      turm.push(await z(s2, (i) => { const s = window.__spiel, t = s.erweiterungen.stadt.bau.mauer.tuerme[i]; return { rest: +Math.hypot(s.f.pos.x - t.boden.x, s.f.pos.z - t.boden.z).toFixed(2), hoehe: +(s.f.pos.y - t.krone).toFixed(2) }; }, i));
    }
    pruefe('S2 Wehrgang: begehbar entlang der Mauer; Geländer zur Stadt und Brüstung nach außen halten (kein Absturz, auch nicht im Sprung)',
      gangAus.every((q) => q.entlang.weg > 2.5 && q.entlang.tief > -0.35 && q.stadt.tief > -0.35 && q.aussen.tief > -0.35 && q.sprung.tief > -0.35 && q.sprung.ende > -0.35),
      gangAus.map((q) => `Stück ${q.k}: entlang ${q.entlang.weg} m (tiefster Punkt ${q.entlang.tief} m), zur Stadt ${q.stadt.tief} m, nach außen ${q.aussen.tief} m, Sprung ${q.sprung.tief} m`).join('; '));
    pruefe('S2 Mauertürme: von den Bohlen hinter jedem Turm durch die Lücke der Brüstung auf den Turmboden (auf Ganghöhe)', turm.length === 5 && turm.every((t) => t.rest < 1.8 && Math.abs(t.hoehe) < 0.35), turm.map((t) => `${t.rest} m vor der Mitte, Höhe ${t.hoehe} m`).join('; '));

    // ---------------------------------------------------------------- Kopffreiheit (Raster, Tabelle)
    const mauerFrei = await z(s2, (opt) => {
      const s = window.__spiel, S = s.erweiterungen.stadt, P = s.physik, M = S.bau.mauer, I = M.info, grenze = opt.grenze, ZELLE = 0.5, raster = new Map();
      const V = s.f.pos.constructor, a = new V(), b = new V(), c = new V();
      const nimm = (geo, mw) => {
        const p = geo.attributes.position, idx = geo.index, n = idx ? idx.count : p.count;
        for (let t = 0; t < n; t += 3) {
          a.fromBufferAttribute(p, idx ? idx.getX(t) : t).applyMatrix4(mw); b.fromBufferAttribute(p, idx ? idx.getX(t + 1) : t + 1).applyMatrix4(mw); c.fromBufferAttribute(p, idx ? idx.getX(t + 2) : t + 2).applyMatrix4(mw);
          const d = [a.x, a.y, a.z, b.x, b.y, b.z, c.x, c.y, c.z];
          const x0 = Math.floor(Math.min(a.x, b.x, c.x) / ZELLE), x1 = Math.floor(Math.max(a.x, b.x, c.x) / ZELLE), z0 = Math.floor(Math.min(a.z, b.z, c.z) / ZELLE), z1 = Math.floor(Math.max(a.z, b.z, c.z) / ZELLE);
          if ((x1 - x0 + 1) * (z1 - z0 + 1) > 4000) continue;
          for (let i = x0; i <= x1; i++) for (let j = z0; j <= z1; j++) { const k = i * 100003 + j; let l = raster.get(k); if (!l) raster.set(k, (l = [])); l.push(d); }
        }
      };
      S.gruppe.traverse((o) => { if (o.isMesh && !/fern|schein|fackel/.test(o.name)) { o.updateWorldMatrix(true, false); nimm(o.geometry, o.matrixWorld); } });
      const ueber = (x, y, z) => {
        const l = raster.get(Math.floor(x / ZELLE) * 100003 + Math.floor(z / ZELLE)); let h = Infinity;
        if (!l) return h;
        for (const d of l) {
          const det = (d[5] - d[8]) * (d[0] - d[6]) + (d[6] - d[3]) * (d[2] - d[8]);
          if (Math.abs(det) < 1e-12) continue;
          const u = ((d[5] - d[8]) * (x - d[6]) + (d[6] - d[3]) * (z - d[8])) / det, v = ((d[8] - d[2]) * (x - d[6]) + (d[0] - d[6]) * (z - d[8])) / det, w = 1 - u - v;
          if (u < -1e-6 || v < -1e-6 || w < -1e-6) continue;
          const yy = u * d[1] + v * d[4] + w * d[7];
          if (yy > y && yy < h) h = yy;
        }
        return h;
      };
      const frei = (x, y, z) => { let m = Infinity; for (const [dx, dz] of [[0, 0], [0.08, 0], [-0.08, 0], [0, 0.08], [0, -0.08]]) m = Math.min(m, ueber(x + dx, y + 1.0, z + dz) - y); return m; };
      const neu = () => ({ min: Infinity, punkte: 0, unter: 0 });
      // (nur Stellen, an denen die Figur stehen kann: Radius 0,27 m frei von Brüstung, Geländer, Wänden; wie in den Häusern)
      const zaehle = (e, f, x, y, z) => { if (P.blockiert(x, z, y, 0.27)) return; e.punkte++; e.min = Math.min(e.min, f); if (f < grenze) e.unter++; };
      const aus = { gang: neu(), treppe: neu(), turm: neu(), tor: neu() };
      // Wehrgang: Raster 0,5 m entlang, drei Linien quer (Bohlen, Mitte, Stein vor der Brüstung)
      for (const g of I.gang) {
        const c = Math.cos(g.dreh), sn = Math.sin(g.dreh), W = (lx, lz) => ({ x: g.x + lx * c + lz * sn, z: g.z - lx * sn + lz * c });
        const zi = -g.aussen * (I.staerke / 2 + I.wg.breite - 0.3), za = g.aussen * (I.staerke / 2 - I.zinneTiefe - 0.3);
        for (let lx = -g.L / 2 + 0.3; lx <= g.L / 2 - 0.3; lx += 0.5) for (const lz of [zi, (zi + za) / 2, za]) {
          const w = W(lx, lz), y = P.bodenhoehe(w.x, w.z, g.y + 0.3, 0);
          if (y < g.y - 0.35) continue;
          zaehle(aus.gang, frei(w.x, y, w.z), w.x, y, w.z);
        }
      }
      // Treppen: jede Stufe, Mitte und 0,3 m zu jeder Seite
      for (const T of M.treppen) {
        const dx = T.kopf.x - T.fuss.x, dz = T.kopf.z - T.fuss.z, l = Math.hypot(dx, dz), nx = -dz / l, nz = dx / l;
        for (let i = 0; i <= T.stufen; i++) for (const q of [-0.3, 0, 0.3]) {
          const u = i / T.stufen, x = T.fuss.x + dx * u + nx * q, z = T.fuss.z + dz * u + nz * q;
          const y = P.bodenhoehe(x, z, T.oben + 0.3, 0);
          zaehle(aus.treppe, frei(x, y, z), x, y, z);
        }
      }
      // Turmböden: Mitte und 0,8 m in vier Richtungen
      for (const t of M.tuerme) for (const [dx, dz] of [[0, 0], [0.8, 0], [-0.8, 0], [0, 0.8], [0, -0.8]]) {
        const x = t.boden.x + dx, z = t.boden.z + dz, y = P.bodenhoehe(x, z, t.krone + 0.3, 0);
        if (Math.abs(y - t.krone) > 0.35) continue;
        zaehle(aus.turm, frei(x, y, z), x, y, z);
      }
      // Tordurchfahrten: Raster 0,5 m über Breite und Tiefe
      for (const t of S.plan.tore) {
        const [dw] = t.durchfahrt, c = Math.cos(t.gier), sn = Math.sin(t.gier);
        for (let lz = -t.tiefe / 2; lz <= t.tiefe / 2 + 1e-6; lz += 0.5) for (const lx of [-dw / 2 + 0.35, 0, dw / 2 - 0.35]) {
          const x = t.x + lx * c + lz * sn, z = t.z - lx * sn + lz * c, y = P.bodenhoehe(x, z, s.gelaende.hoehe(x, z) + 0.5, 0);
          zaehle(aus.tor, frei(x, y, z), x, y, z);
        }
      }
      for (const e of Object.values(aus)) e.min = Number.isFinite(e.min) ? +e.min.toFixed(3) : 99;
      return aus;
    }, { grenze: 2.15 });
    const hausFrei = await messeKopffreiheit(s2, { grenze: 2.15, quelle: 'stadt' });
    const tabelle = [...Object.entries(mauerFrei).map(([k, e]) => `${k} ${e.min} m (${e.punkte} Stellen)`), ...Object.entries(hausFrei).map(([k, e]) => `${k.replace('stadt-', '')} ${e.min} m (${e.punkte})`)];
    console.log(`    Kopffreiheit (kleinste freie Höhe, Raster): ${tabelle.join('; ')}`);
    const hausWerte = Object.values(hausFrei);
    pruefe('S2 Kopffreiheit ≥ 2,15 m an allen begehbaren Stellen: Wehrgang, Treppen, Turmböden, Tordurchfahrten, begehbare Häuser (Raster 0,25 bis 0,5 m)',
      Object.values(mauerFrei).every((e) => e.punkte > 0 && e.unter === 0 && e.min >= 2.15) && hausWerte.length >= 6 && hausWerte.every((e) => e.punkte > 20 && e.anzahlUnter === 0 && e.min >= 2.15),
      `Wehrgang ${mauerFrei.gang.min}, Treppen ${mauerFrei.treppe.min}, Türme ${mauerFrei.turm.min}, Tore ${mauerFrei.tor.min}, Häuser ${Math.min(...hausWerte.map((e) => e.min))} m; unter 2,15: ${Object.values(mauerFrei).reduce((n, e) => n + e.unter, 0) + hausWerte.reduce((n, e) => n + e.anzahlUnter, 0)}`);

    // ---------------------------------------------------------------- Brunnen der Stadt (Ablauf des Dorfbrunnens, R5)
    await z(s2, () => {
      const s = window.__spiel, D = s.dorf;
      const ziele = s.erweiterungen.stadt.brunnen.map((b) => b.ziel).filter((t) => t && t.art === 'brunnen');
      const q = ziele[0], b = q.brunnen, inv = s.inventar.zustand.sachen;
      for (const a of ['eimer', 'wassereimer']) while (inv[a]) s.inventar.gib(a);
      if (!inv.becher) s.inventar.nimm('becher');
      if (s.fackel.zustand.an) s.aktion('fackel');
      window.__bm = { ziele: ziele.length, q, b, dorfEimer: D.brunnen.eimer.position.y, getrunken: 0, kurbel: 0, tiefster: b.eimer.position.y, t: 0 };
      s.ereignisse.an('getrunken', () => { window.__bm.getrunken++; });
      s.setzeFigur(q.ax, q.az, q.gier); s.kam.zustand.gier = q.gier; s.simuliere(0.3);
      s.aktion('aktion');
    });
    for (let stueck = 0; stueck < 30; stueck++) {
      const weiter = await z(s2, () => {
        const s = window.__spiel, I = s.interaktion, D = s.dorf, B = s.CONFIG.dorf.brunnen, m = window.__bm, b = m.b, V = s.f.pos.constructor, k = new V(), h = new V();
        for (let n = 0; n < 90 && I.aktiv; n++) {
          s.simuliere(1 / 60); m.t += 1 / 60;
          const ph = I.zustand.phase, tt = I.zustand.t;
          m.tiefster = Math.min(m.tiefster, b.eimer.position.y);
          if ((ph === 'ab' && tt > 0.45) || ph === 'auf') {
            s.figur.wurzel.updateMatrixWorld(true);
            D.kurbelGriff(k, B.griff[0]); m.kurbel = Math.max(m.kurbel, s.figur.hand.getWorldPosition(h).distanceTo(k));
            D.kurbelGriff(k, B.griff[1]); m.kurbel = Math.max(m.kurbel, s.figur.handLinks.getWorldPosition(h).distanceTo(k));
          }
        }
        return I.aktiv;
      });
      await warte(15);
      if (!weiter) break;
    }
    const brunnen = await z(s2, () => {
      const s = window.__spiel, I = s.interaktion, D = s.dorf, m = window.__bm, b = m.b;
      return { ziele: m.ziele, phasen: (I.zustand.phasen || []).join('>'), aktiv: I.aktiv, t: +m.t.toFixed(1), kurbel: +(m.kurbel * 1000).toFixed(2), tief: +(b.ruhe - m.tiefster).toFixed(2), ruhe: +(Math.abs(b.eimer.position.y - b.ruhe) * 1000).toFixed(2), dorf: +(Math.abs(D.brunnen.eimer.position.y - m.dorfEimer) * 1000).toFixed(2), getrunken: m.getrunken };
    });
    pruefe('S2 Brunnen der Stadt mit dem Ablauf des Dorfbrunnens (R5): Kurbel mit beiden Händen, Eimer hinab und herauf, trinken; Dorfbrunnen unberührt',
      brunnen.ziele === 4 && brunnen.phasen === 'ablegen>ab>auf>greifen>schoepfen>heben>trinken>zurueck' && brunnen.kurbel < 3 && brunnen.tief > 0.3 && brunnen.ruhe < 1 && brunnen.dorf < 1 && brunnen.getrunken === 1 && !brunnen.aktiv,
      `${brunnen.ziele} Brunnen; ${brunnen.phasen} (${brunnen.t} s), Hände an der Kurbel ≤ ${brunnen.kurbel} mm, Eimer ${brunnen.tief} m hinab, danach Ruhe ${brunnen.ruhe} mm, Dorfeimer ${brunnen.dorf} mm, getrunken ${brunnen.getrunken}`);

    // ---------------------------------------------------------------- Begehbares Haus: Tür, drinnen, Truhe
    const haus = [];
    for (let hi = 0; hi < 6; hi++) haus.push(...await z(s2, (hi) => {
      const s = window.__spiel, S = s.erweiterungen.stadt, inst = S.innen, I = s.interaktion, aus = [];
      for (const g of inst.gebaeude.filter((q) => q.begehbar).slice(hi, hi + 1)) {
        const tuer = inst.ziele.find((t) => t.art === 'tuer' && t.obj && t.obj.g === g);
        if (!tuer) { aus.push({ id: g.id, fehlt: 'Tür' }); continue; }
        // von außen an die Tür (Standpunkt außen), öffnen, hinein
        const a = tuer.anker.find((q) => !q.innen);
        s.setzeFigur(a.x, a.z, a.gier); s.kam.zustand.gier = a.gier; s.simuliere(0.3);
        s.aktion('aktion');
        for (let n = 0; n < 240 && I.aktiv; n++) s.simuliere(1 / 60);
        const offen = tuer.obj.wert;
        const gier = Math.atan2(g.wx - s.f.pos.x, g.wz - s.f.pos.z);
        s.kam.zustand.gier = gier; window.__sim(1.6, { y: 1 });
        const drin = s.dorf.innen(s.f.pos.x, s.f.pos.z);
        // Truhe in diesem Haus öffnen
        const truhe = inst.ziele.find((t) => t.art === 'truhe' && Math.hypot(t.x - g.wx, t.z - g.wz) < Math.max(g.b, g.t) / 2 + 0.5);
        let truheWert = null;
        if (truhe) {
          s.setzeFigur(truhe.ax, truhe.az, truhe.gier); s.kam.zustand.gier = truhe.gier; s.simuliere(0.3);
          s.aktion('aktion');
          for (let n = 0; n < 240 && I.aktiv; n++) s.simuliere(1 / 60);
          truheWert = truhe.obj.wert;
          s.aktion('aktion'); for (let n = 0; n < 240 && I.aktiv; n++) s.simuliere(1 / 60);
        }
        const bett = inst.ziele.some((t) => t.art === 'bett' && Math.hypot(t.x - g.wx, t.z - g.wz) < Math.max(g.b, g.t) / 2 + 0.5);
        aus.push({ id: g.id, name: g.name || '', offen: +offen.toFixed(2), drin: drin === g, truhe: truheWert, bett });
      }
      return aus;
    }, hi));
    pruefe('S2 Begehbare Häuser (alle sechs): Tür öffnet, die Figur ist drinnen (Wetter, Ton, Spuren), Truhe öffnet, Bett vorhanden',
      haus.length === 6 && haus.every((q) => Math.abs(q.offen) > 0.9 && q.drin && q.truhe === 1 && q.bett),
      haus.map((q) => `${q.id} (${q.name}): Tür ${q.offen}, drinnen ${q.drin}, Truhe ${q.truhe}, Bett ${q.bett}`).join('; '));

    // ---------------------------------------------------------------- Bohlenwege und Gassenboden
    const bohlen = await z(s2, () => {
      const s = window.__spiel, S = s.erweiterungen.stadt, G = s.gelaende, st = S.plan.strassen.find((q) => q.id === 'webergasse');
      const [ax, az] = st.welt[2], [bx, bz] = st.welt[3], x = (ax + bx) / 2, zz = (az + bz) / 2;
      s.setzeFigur(x, zz, 0); s.simuliere(0.5);
      return { ueber: +(s.f.pos.y - G.hoehe(x, zz)).toFixed(3), info: S.zustand.bohlen, gassen: !!(G.stadtWegNetz && G.stadtWegNetz.geometry.attributes.position.count > 0), untergrund: G.untergrund(x, zz) };
    });
    pruefe('S2 Gassen: eigenes Band (Lehm und Kies mit Rinne); Bohlenwege tragen die Figur (sie steht auf den Bohlen)', bohlen.gassen && bohlen.info.stuecke > 40 && bohlen.ueber > 0.07 && bohlen.ueber < 0.2,
      `${bohlen.info.gassen} Gassen mit Bohlen, ${bohlen.info.stuecke} Stücke (${bohlen.info.laenge.toFixed(0)} m); Figur ${bohlen.ueber} m über dem Gelände; Untergrund ${bohlen.untergrund}`);

    // ---------------------------------------------------------------- Wäscheleinen
    const waesche = await z(s2, () => {
      const s = window.__spiel, S = s.erweiterungen.stadt, W = s.CONFIG.stadt.waesche;
      const leinen = S.waesche.map((w) => ({ gasse: w.gasse, leine: +(w.info.tiefsteLeine - w.boden).toFixed(2), waesche: +(w.info.tiefsteWaesche - w.boden).toFixed(2), stuecke: w.info.stuecke }));
      // sichtbar nur in der Nähe: unter einer Leine und am Markt fern davon
      const q = S.waesche[0];
      s.setzeFigur(q.mitte.x, q.mitte.z + 1, 0); s.simuliere(0.3); S.bild(0.016);
      const nah = S.zustand.waescheSichtbar;
      s.setzeFigur(S.plan.kreuz.x, S.plan.kreuz.z + 6, 0); s.simuliere(0.3); S.bild(0.016);
      const fern = S.zustand.waescheSichtbar;
      return { leinen, min: W.leineMin, nah, fern, gassen: new Set(leinen.map((l) => l.gasse)).size, reiter: s.CONFIG.kamera && s.CONFIG.kamera.reiten ? s.CONFIG.kamera.reiten.hoehe : null };
    });
    pruefe('S2 Wäscheleinen: sechs bis zehn Leinen in mindestens drei Gassen, Leine überall ≥ 4,8 m und Wäsche ≥ 4,2 m über der Gasse (Reiter und Kamera kommen durch), sichtbar nur in der Nähe',
      waesche.leinen.length >= 6 && waesche.leinen.length <= 10 && waesche.gassen >= 3 && waesche.leinen.every((l) => l.leine >= 4.79 && l.waesche >= 4.2 && l.stuecke >= 2) && waesche.nah >= 1 && waesche.nah < waesche.leinen.length,
      `${waesche.leinen.length} Leinen in ${waesche.gassen} Gassen; tiefste Leine ${Math.min(...waesche.leinen.map((l) => l.leine))} m, tiefste Wäsche ${Math.min(...waesche.leinen.map((l) => l.waesche))} m; sichtbar nah ${waesche.nah}, am Markt ${waesche.fern}`);

    // ---------------------------------------------------------------- Licht bei Nacht
    const licht = await z(s2, () => {
      const s = window.__spiel, S = s.erweiterungen.stadt, t = S.tor('sued');
      const lage = () => { const L = []; s.szene.traverse((o) => { if (o.isPointLight && o.intensity > 0.5) L.push(o); }); return { brennen: S.licht.zustand.brennen, imFeuer: s.dorf.feuer.filter((f) => f.fackel).length, lichter: L.filter((l) => S.licht.fackeln.some((f) => Math.hypot(f.x - l.position.x, f.z - l.position.z) < 0.5)).length, schein: S.licht.zustand.scheinSichtbar, punktlichter: (() => { let n = 0; s.szene.traverse((o) => { if (o.isPointLight) n++; }); return n; })() }; };
      // (je Bild: Schein des Dorfs und der Stadt; in der Simulation ohne Bild von Hand)
      const bild = () => { s.erweiterungen.dorfoptik.bild(0.016); S.bild(0.016); };
      s.tageslauf.setzeStunden(24 * 2 + 12); s.setzeFigur(t.x, t.z + 12, Math.PI); window.__sim(2); bild();
      const tag = lage();
      s.tageslauf.setzeStunden(24 * 2 + 22.5); window.__sim(2); bild();
      const nacht = lage();
      let fackelKodex = !!s.erweiterungen.kodex.zustand.frei.nachtlicht;
      s.tageslauf.setzeStunden(24 * 3 + 11); window.__sim(1); bild();
      return { tag, nacht, fackelKodex, fackeln: S.licht.fackeln.length };
    });
    pruefe('S2 Licht bei Nacht: zwölf Fackeln an den Toren brennen nur nachts, nahe Fackeln erhalten Punktlicht aus dem Vorrat des Dorfs (keine zusätzlichen Lichter), Schein aus Fenstern und Türen',
      licht.fackeln === 12 && licht.tag.brennen === 0 && licht.tag.imFeuer === 0 && licht.nacht.brennen === 12 && licht.nacht.imFeuer >= 2 && licht.nacht.lichter >= 1 && licht.nacht.schein && !licht.tag.schein && licht.nacht.punktlichter === licht.tag.punktlichter,
      `Tag: ${licht.tag.brennen} brennen, Schein ${licht.tag.schein}; Nacht: ${licht.nacht.brennen} brennen, ${licht.nacht.imFeuer} bei den Feuern, ${licht.nacht.lichter} mit Punktlicht, Schein ${licht.nacht.schein}; Punktlichter in der Szene ${licht.nacht.punktlichter}; Kodex ${licht.fackelKodex}`);

    // ---------------------------------------------------------------- Fernansicht mit Überblenden
    const fern = await z(s2, () => {
      const s = window.__spiel, S = s.erweiterungen.stadt, M = S.plan.mitte, c = s.kam.kamera, werte = [];
      const stelle = (d) => { s.setzeFigur(M.x - d, M.z + 20, 0); c.position.set(M.x - d, s.gelaende.hoehe(M.x - d, M.z + 20) + 2, M.z + 20); };
      stelle(150); for (let i = 0; i < 10; i++) S.bild(0.1);
      const nah = { ...S.zustand };
      stelle(330); for (let i = 0; i < 12; i++) { S.bild(0.1); werte.push(S.zustand.blende); }
      const weit = { ...S.zustand };
      stelle(150); const zurueck = []; for (let i = 0; i < 12; i++) { S.bild(0.1); zurueck.push(S.zustand.blende); }
      return { nah: { sichtbar: nah.sichtbar, fern: nah.fern, blende: nah.blende }, weit: { sichtbar: weit.sichtbar, fern: weit.fern, blende: weit.blende }, werte, zurueck, dreiecke: S.zustand.fernDreiecke };
    });
    const zwischen = fern.werte.filter((v) => v > 0.02 && v < 0.98).length, steigt = fern.werte.every((v, i) => i === 0 || v >= fern.werte[i - 1]);
    pruefe('S2 Fernansicht: ab etwa 295 m löst sich die Stadt über 0,8 s in einen Umriss (unter 3000 Dreiecken) auf, beim Näherkommen zurück; kein Umspringen',
      fern.nah.blende === 0 && fern.nah.sichtbar > 0 && !fern.nah.fern && fern.weit.blende === 1 && fern.weit.sichtbar === 0 && fern.weit.fern && zwischen >= 5 && steigt && fern.zurueck[fern.zurueck.length - 1] === 0 && fern.dreiecke < 3000,
      `nah: ${fern.nah.sichtbar} Abschnitte; weit: Umriss ${fern.dreiecke} Dreiecke; Übergang ${fern.werte.map((v) => v.toFixed(2)).join(' ')}; zurück ${fern.zurueck.map((v) => v.toFixed(2)).join(' ')}`);

    // ---------------------------------------------------------------- Kamera in jeder Gasse (Schulter und Ego)
    const stellen = await z(s2, () => {
      const S = window.__spiel.erweiterungen.stadt, aus = [];
      for (const st of S.plan.strassen) for (let i = 0; i < st.welt.length - 1; i++) {
        const [ax, az] = st.welt[i], [bx, bz] = st.welt[i + 1], l = Math.hypot(bx - ax, bz - az), n = Math.max(1, Math.floor(l / 12));
        for (let k = 0; k < n; k++) {
          const u = (k + 0.5) / n, x = ax + (bx - ax) * u, zz = az + (bz - az) * u;
          if (S.plan.innen(x, zz)) aus.push({ id: st.id, x, z: zz, laengs: Math.atan2(bx - ax, bz - az) });
        }
      }
      return aus;
    });
    const kamera = {};
    for (const st of stellen) {
      const e = await z(s2, (st) => {
        const s = window.__spiel, P = s.physik, c = s.kam.kamera, V = c.position.constructor, kopf = new V(), r = new V(), aus = { verdeckt: 0, ego: 0, min: Infinity };
        // (die Kamera folgt sonst je Bild; in der Simulation wird sie je Schritt nachgeführt)
        const M = s.figur.masse, kam = () => s.kam.aktualisiere(1 / 60, s.f, M.groesse, M.augen, null);
        for (const gier of [st.laengs, st.laengs + Math.PI / 2, st.laengs - Math.PI / 2]) {
          s.kam.zustand.modus = 'schulter'; s.figur.setzeEgo(false);
          s.setzeFigur(st.x, st.z, gier); s.kam.zustand.gier = gier; s.simuliere(1.0, {}, kam);
          // freie Sicht von der Nahgrenze des Bildes bis zum Kopf der Figur
          kopf.set(s.f.pos.x, s.f.pos.y + 1.6, s.f.pos.z);
          const dir = r.copy(kopf).sub(c.position), d = dir.length(); dir.normalize();
          aus.min = Math.min(aus.min, d);
          for (let t = c.near + 0.05; t < d - 0.35; t += 0.1) if (P.punktInHindernis(c.position.x + dir.x * t, c.position.y + dir.y * t, c.position.z + dir.z * t, 0.02)) { aus.verdeckt++; break; }
          // Ego: das Auge nicht in einem Hindernis
          s.kam.zustand.modus = 'ego'; s.figur.setzeEgo(true); s.simuliere(0.25, {}, kam);
          if (P.punktInHindernis(c.position.x, c.position.y, c.position.z, 0.02)) aus.ego++;
        }
        s.kam.zustand.modus = 'schulter'; s.figur.setzeEgo(false);
        return aus;
      }, st);
      const q = kamera[st.id] || (kamera[st.id] = { id: st.id, stellen: 0, verdeckt: 0, egoDrin: 0, minAbstand: Infinity });
      q.stellen += 3; q.verdeckt += e.verdeckt; q.egoDrin += e.ego; q.minAbstand = +Math.min(q.minAbstand, e.min).toFixed(2);
      await warte(10);
    }
    const kameraListe = Object.values(kamera);
    const kamStellen = kameraListe.reduce((n, q) => n + q.stellen, 0), kamVerdeckt = kameraListe.reduce((n, q) => n + q.verdeckt, 0), kamEgo = kameraListe.reduce((n, q) => n + q.egoDrin, 0);
    pruefe('S2 Kamera in jeder Gasse: Schulterkamera mit freier Sicht auf die Figur (sonst Blick durch das Hindernis), Ego-Sicht nie in einer Wand; längs und zu beiden Seiten',
      kameraListe.length === STADT.strassen.length && kameraListe.every((q) => q.stellen > 0) && kamVerdeckt === 0 && kamEgo === 0,
      `${kamStellen} Stellen in ${kameraListe.length} Gassen; verdeckt ${kamVerdeckt}, Ego in der Wand ${kamEgo}; kleinster Kameraabstand ${Math.min(...kameraListe.map((q) => q.minAbstand))} m (${kameraListe.map((q) => `${q.id} ${q.stellen}`).join(', ')})`);

    // ---------------------------------------------------------------- Geräusche
    await z(s2, () => { const s = window.__spiel, S = s.erweiterungen.stadt; s.tageslauf.setzeStunden(24 * 4 + 11); s.setzeFigur(S.plan.kreuz.x + 6, S.plan.kreuz.z + 8, 0); });
    for (let i = 0; i < 10; i++) { await z(s2, () => { const s = window.__spiel; for (let k = 0; k < 4; k++) { s.simuliere(0.5); s.erweiterungen.stadt.bild(0.5); } }); await warte(15); }
    const ton = await z(s2, () => {
      const s = window.__spiel, S = s.erweiterungen.stadt, T = S.ton.zustand;
      const tag = { aktiv: T.aktiv, markt: T.markt, versuche: T.versuche, je: { ...T.versuche_je } };
      s.tageslauf.setzeStunden(24 * 4 + 23); for (let i = 0; i < 4; i++) { s.simuliere(0.5); S.bild(0.5); }
      return { tag, nacht: { markt: T.markt }, orte: Object.fromEntries(Object.entries(S.ton.orte).map(([k, v]) => [k, v.length])) };
    });
    pruefe('S2 Geräusche der Stadt: Markt bei Tag (nachts still), Werkstätten, Hoftiere, Türen und Hund an passenden Orten (Klangmaschine des Spiels)',
      ton.tag.aktiv && ton.tag.markt > 0.3 && ton.nacht.markt === 0 && ton.tag.versuche >= 3 && Object.keys(ton.tag.je).length >= 2,
      `Markt bei Tag ${ton.tag.markt.toFixed(2)}, nachts ${ton.nacht.markt}; Einzelklänge in 20 s: ${ton.tag.versuche} (${Object.entries(ton.tag.je).map(([k, v]) => `${k} ${v}`).join(', ')}); Orte ${Object.entries(ton.orte).map(([k, v]) => `${k} ${v}`).join(', ')}`);

    // ---------------------------------------------------------------- Kodex
    const kodex = await z(s2, () => { const K = window.__spiel.erweiterungen.kodex.zustand.frei; return ['gassen', 'stadtbrunnen', 'waesche', 'nachtlicht'].map((id) => [id, !!K[id]]); });
    const ko2 = ['gassen', 'stadtbrunnen', 'waesche', 'nachtlicht'].map((id) => EINTRAEGE.find((e) => e.id === id)).filter(Boolean);
    const woerter = (e) => `${e.text} ${e.abweichung || ''}`.trim().split(/\s+/).length;
    pruefe('S2 Kodex: Gassen, Brunnen der Stadt, Wäsche (umstritten, Abweichung), Licht bei Nacht; beim Erleben freigeschaltet', ko2.length === 4 && ko2.every((e) => woerter(e) <= 60 && e.status) && kodex.every(([, v]) => v),
      `${ko2.map((e) => `${e.id}:${e.status}:${woerter(e)} Wörter`).join(', ')}; frei: ${kodex.map(([k, v]) => `${k} ${v}`).join(', ')}`);

    // ---------------------------------------------------------------- Budget je Stufe (Markt, Webergasse unter Wäsche, vor dem Südtor)
    const budget = [];
    for (const st of ['einfach', 'niedrig', 'mittel', 'hoch']) {
      const b = await z(s2, ({ st }) => {
        const s = window.__spiel, G = s.gelaende, S = s.erweiterungen.stadt, M = S.plan.mitte, aus = {};
        s.qualitaet.setzeModus(st); s.tageslauf.setzeStunden(24 * 5 + 11);
        for (const [name, von, nach] of [['markt', [M.x + 11, M.z + 30], [M.x - 22, M.z - 34]], ['gasse', [M.x - 34, M.z + 22], [M.x - 33, M.z - 10]], ['tor', [M.x + 4, M.z + 86], [M.x + 4, M.z + 60]]]) {
          s.setzeFigur(von[0], von[1], Math.PI); s.simuliere(0.3);
          const c = s.kam.kamera; c.position.set(von[0], G.hoehe(von[0], von[1]) + 1.7, von[1]); c.lookAt(nach[0], G.hoehe(nach[0], nach[1]) + 4, nach[1]);
          S.bild(1);
          s.renderer.info.reset(); s.renderer.render(s.szene, c);
          aus[name] = [s.renderer.info.render.calls, s.renderer.info.render.triangles];
        }
        return aus;
      }, { st });
      budget.push({ st, ...b });
      await warte(300);
    }
    console.log(`    Budget je Stufe (Zeichenaufrufe / Dreiecke): ${budget.map((b) => `${b.st}: Markt ${b.markt.join('/')}, Gasse ${b.gasse.join('/')}, vor dem Tor ${b.tor.join('/')}`).join('; ')}`);
    const ziel = { einfach: [70, 450000], niedrig: [90, 500000], mittel: [150, 700000], hoch: [220, 1000000] };
    pruefe('S2 Budget je Stufe gemessen (Markt, Gasse, vor dem Tor) und im Ziel des Entwurfs (Zeichenaufrufe; Dreiecke)', budget.every((b) => ['markt', 'gasse', 'tor'].every((k) => b[k][0] <= ziel[b.st][0] && b[k][1] <= ziel[b.st][1])),
      budget.map((b) => `${b.st} ≤ ${ziel[b.st][0]}/${ziel[b.st][1]}: ${Math.max(b.markt[0], b.gasse[0], b.tor[0])}/${Math.max(b.markt[1], b.gasse[1], b.tor[1])}`).join(', '));
    pruefe('Keine Konsolenfehler (S2)', r2.fehler.length === 0, r2.fehler.slice(0, 3).join(' | '));
    await r2.browser.close();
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
