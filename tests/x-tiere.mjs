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
  const { browser, seite, fehler } = await oeffne({ breite: 1024, hoehe: 700, umwelt: true, hunde: true });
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
    const an = E.tiere.filter((t) => t.an && ['huehner', 'schafe', 'rinder', 'schweine', 'hund'].includes(t.gr.id));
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
    // (ein Huhn kann auf seinem Weg noch einmal nahe vorbeikommen: abwarten, bis alle Abstand halten)
    for (let i = 0; i < 80 && naechstes() < 1.5; i++) s.simuliere(0.1);
    aus.flucht = E.verhalten.zaehler.flucht - f0; aus.schnell = schnell; aus.abstand = naechstes();
    aus.imHof = h.every((t) => E.verhalten.imAreal(t.gr, t.pos.x, t.pos.z, -0.6));
    return aus;
  });
  pruefe('Hühner laufen vor der Figur davon und bleiben im Hof', weichen.flucht >= 1 && weichen.schnell > 1.2 && weichen.abstand > 1.2 && weichen.imHof, `${weichen.flucht} weichen, bis ${weichen.schnell.toFixed(1)} m/s, nächstes Huhn ${weichen.abstand.toFixed(1)} m`);

  const stall = await z(seite, () => {
    const s = window.__spiel, T = window.T, E = s.erweiterungen.tiere, aus = {};
    const stalltiere = E.tiere.filter((t) => t.an && t.gr.stall);
    // Abend: Die Tiere gehen den Weg zum Stalltor und verschwinden
    T.start(-25, 92); T.jahr(0.55, 17.5); T.neu(); aus.vorher = stalltiere.filter((t) => t.zustand === 'stall').length;
    // (Etappe M6: Im begehbaren Stall liegen die Tiere sichtbar auf ihren Plätzen; „im Stall“ heißt jetzt Zustand „stall“)
    T.jahr(0.55, 22.5); aus.sonne = s.tageslauf.sonne.y;
    let unterwegs = 0; for (let i = 0; i < 300 && stalltiere.some((t) => t.zustand !== 'stall'); i++) { s.simuliere(0.5); unterwegs = Math.max(unterwegs, stalltiere.filter((t) => t.zustand === 'heim' && t.tempo > 0.2).length); }
    aus.imStall = stalltiere.filter((t) => t.zustand === 'stall').length; aus.alle = stalltiere.length; aus.unterwegs = unterwegs;
    // Morgen: Sie kommen wieder heraus
    T.jahr(0.55, 8);
    for (let i = 0; i < 400 && stalltiere.some((t) => t.versteckt || t.zustand === 'stall' || t.zustand === 'raus'); i++) s.simuliere(0.5);
    aus.draussen = stalltiere.filter((t) => !t.versteckt && E.verhalten.imAreal(t.gr, t.pos.x, t.pos.z, -1)).length;
    // Starker Regen: Die Hühner suchen den Stall auf, die Schafe bleiben
    T.wetter('regen', { regenfall: 0.9, regen: 0.9 });
    for (let i = 0; i < 200 && T.gruppe('huehner').some((t) => t.zustand !== 'stall'); i++) s.simuliere(0.5);
    aus.huehnerRegen = T.gruppe('huehner').filter((t) => t.zustand === 'stall').length; aus.schafeRegen = T.gruppe('schafe').filter((t) => t.zustand === 'stall').length;
    T.wetter('sonne'); T.neu();
    return aus;
  });
  pruefe('Am Abend gehen Hühner, Schafe, Rinder und Schweine in den Stall, am Morgen kommen sie wieder heraus', stall.vorher === 0 && stall.sonne < -0.05 && stall.imStall === stall.alle && stall.unterwegs >= 3 && stall.draussen === stall.alle, `abends ${stall.imStall} von ${stall.alle} im Stall (bis zu ${stall.unterwegs} zugleich auf dem Weg), morgens ${stall.draussen} draußen`);
  pruefe('Bei starkem Regen suchen die Hühner den Stall auf, die Schafe bleiben auf der Weide', stall.huehnerRegen >= 5 && stall.schafeRegen === 0, `${stall.huehnerRegen} Hühner im Stall, ${stall.schafeRegen} Schafe`);

  // (Etappe M5: Wachhunde an den Türen der begehbaren Häuser; vorher ein Hofhund, der zur Figur kam und nachts bellte)
  const hund = await z(seite, () => {
    const s = window.__spiel, T = window.T, E = s.erweiterungen.tiere, aus = {}, h = T.gruppe('hund')[0], heim = h.gr.heim, tuer = h.gr.tuer, H = s.CONFIG.tiere.hund;
    aus.zahl = E.tiere.filter((t) => t.an && t.art === 'hund').length; aus.haeuser = [...new Set(E.tiere.filter((t) => t.an && t.art === 'hund').map((t) => t.gr.haus))].length;
    T.jahr(0.55, 11); T.wetter('sonne'); T.start(tuer.x + 40, tuer.z); T.neu(); s.simuliere(1);
    aus.liegt = h.zustand === 'liegt' && h.liegt > 0.9;
    // Die Figur kommt auf die Tür zu: Er springt auf, bellt und stellt sich zwischen sie und die Tür
    const b0 = E.verhalten.zaehler.bellen;
    T.start(tuer.x + (H.wacheAb - 4), tuer.z);
    for (let i = 0; i < 60; i++) s.simuliere(0.1);
    aus.bellt = h.zustand; aus.bellen = E.verhalten.zaehler.bellen - b0; aus.laut = E.verhalten.zaehler.letzterLaut && E.verhalten.zaehler.letzterLaut.satz;
    const fx = s.f.pos.x - tuer.x, fz = s.f.pos.z - tuer.z, l = Math.hypot(fx, fz);
    aus.zwischen = ((h.pos.x - tuer.x) * fx + (h.pos.z - tuer.z) * fz) / l; aus.vorTuer = Math.hypot(h.pos.x - tuer.x, h.pos.z - tuer.z);
    // Geht die Figur weg, legt er sich wieder an seinen Platz
    T.start(tuer.x + H.wacheAb + 12, tuer.z);
    for (let i = 0; i < 200 && h.zustand !== 'liegt'; i++) s.simuliere(0.5);
    aus.heim = h.zustand; aus.vomHof = Math.hypot(h.pos.x - heim[0], h.pos.z - heim[1]);
    return aus;
  });
  pruefe('Drei Hofhunde, je einer an einem Haus; einer liegt an seiner Tür', hund.zahl === 3 && hund.haeuser === 3 && hund.liegt, `${hund.zahl} Hunde an ${hund.haeuser} Häusern`);
  pruefe('Nähert sich die Figur der Tür, bellt er und stellt sich zwischen sie und die Tür; danach legt er sich wieder hin', hund.bellt === 'bellt' && hund.bellen >= 2 && hund.laut === 'hund' && hund.zwischen > 0.2 && hund.vorTuer < 2.2 && hund.heim === 'liegt' && hund.vomHof < 1.5,
    `${hund.bellen}-mal gebellt, ${hund.vorTuer.toFixed(1)} m vor der Tür, danach ${hund.heim} (${hund.vomHof.toFixed(1)} m vom Platz)`);

  console.log('\n— Wild, Enten, Vögel —');
  const wild = await z(seite, () => {
    const s = window.__spiel, T = window.T, E = s.erweiterungen.tiere, G = s.gelaende, aus = {};
    const rw = T.gruppe('rotwild'), k = rw[0].gr.kreis, A = rw[0].A, ab = (t) => Math.hypot(t.pos.x - s.f.pos.x, t.pos.z - s.f.pos.z);
    // Abend: Das Rotwild steht im Revier am Waldrand; die Figur ist weit weg
    T.jahr(0.55, 19.2); T.wetter('sonne'); T.start(40, 60); T.neu(); s.simuliere(20);
    aus.zahl = rw.length; aus.arten = [...new Set(rw.map((t) => t.art))].sort().join();
    aus.imRevier = rw.every((t) => Math.hypot(t.pos.x - k[0], t.pos.z - k[1]) < k[2] + 1); aus.boden = Math.max(...rw.map((t) => Math.abs(t.pos.y - G.hoehe(t.pos.x, t.pos.z))));
    aus.ruhig = rw.every((t) => ['frisst', 'steht', 'geht'].includes(t.zustand));
    // Die Figur taucht in Sichtweite auf: Das Wild sichert, flieht aber noch nicht
    const sued = () => rw.reduce((a, t) => (t.pos.z > a.pos.z ? t : a));     // (das südlichste Tier: Von dort nähert sich die Figur)
    let m = sued().pos; T.start(m.x, m.z + A.flucht + 1); s.simuliere(1.5);
    aus.sichert = rw.filter((t) => t.zustand === 'sichert').length; aus.nochDa = rw.every((t) => t.zustand !== 'flieht');
    // Sie läuft heran: Flucht im Galopp, weg von der Figur
    T.neu(); s.simuliere(0.5); m = sued().pos; T.start(m.x, m.z + 13); const d0 = Math.min(...rw.map(ab));
    let schnell = 0; for (let i = 0; i < 80; i++) { s.simuliere(0.1); schnell = Math.max(schnell, ...rw.map((t) => t.tempo)); }
    // (Etappe M9: Das Rotwild flieht ins nahe Dickicht und steht dort in der Deckung; durch das Dickicht kommt es)
    const geflohen = (t) => t.zustand === 'flieht' || t.zustand === 'fern' || t.zustand === 'deckung';
    aus.flieht = rw.filter(geflohen).length; aus.schnell = schnell; aus.d0 = d0; aus.d1 = Math.min(...rw.filter(geflohen).map(ab));
    aus.deckung = rw.filter((t) => t.zustand === 'deckung').length;
    aus.frei = rw.every((t) => !s.physik.blockiert(t.pos.x, t.pos.z, t.pos.y, 0.05, 'dickicht') && G.wassertiefe(t.pos.x, t.pos.z) < 0.6);
    // Nach einer Weile kehrt es ins Revier zurück (die Figur ist fort)
    T.start(0, 20); for (let i = 0; i < 500 && !rw.every((t) => Math.hypot(t.pos.x - k[0], t.pos.z - k[1]) < k[2] + 2); i++) s.simuliere(0.5);
    aus.zurueck = rw.filter((t) => Math.hypot(t.pos.x - k[0], t.pos.z - k[1]) < k[2] + 2).length;
    // Schleichen: In derselben Entfernung, in der das Wild vor der laufenden Figur flieht, bleibt es stehen
    T.neu(); s.simuliere(0.5); m = sued().pos; T.start(m.x, m.z + 19); s.simuliere(3, { x: 0, y: 0, schleichen: true });
    aus.schleichAbstand = Math.min(...rw.map(ab)); aus.schleichBleibt = rw.every((t) => t.zustand !== 'flieht' && t.zustand !== 'fern');
    s.simuliere(2, { x: 0, y: 0 }); aus.dannFlucht = rw.some((t) => t.zustand === 'flieht' || t.zustand === 'fern');
    // Am hellen Tag steht es in der Deckung, in der Dämmerung eher im Freien
    const wald = () => { let n = 0; for (let i = 0; i < 12; i++) { T.neu(); n += rw.filter((t) => G.waldwert(t.pos.x, t.pos.z) > s.WELT.wald.schwelle).length; } return n / (12 * rw.length); };
    T.start(60, 120); T.jahr(0.55, 13); aus.waldTag = wald(); T.jahr(0.55, 19.2); aus.waldAbend = wald();
    // Fuchs: tags im Bau, in der Dämmerung unterwegs; Hasen auf der Wiese
    const fu = T.gruppe('fuchs')[0], ha = T.gruppe('hasen');
    T.jahr(0.55, 13); T.neu(); aus.fuchsTag = fu.versteckt; T.jahr(0.55, 19.4); T.neu(); s.simuliere(20); aus.fuchsAbend = !fu.versteckt; aus.fuchsBoden = Math.abs(fu.pos.y - G.hoehe(fu.pos.x, fu.pos.z));
    T.jahr(0.55, 11); T.neu(); const h = ha[0]; T.start(h.pos.x + 5, h.pos.z + 3); let hoch = 0, hs = 0; for (let i = 0; i < 50; i++) { s.simuliere(0.1); hoch = Math.max(hoch, h.hebung); hs = Math.max(hs, h.tempo); }
    aus.hasen = ha.length; aus.haseFlieht = ab(h); aus.haseTempo = hs; aus.haseSprung = hoch;
    return aus;
  });
  pruefe('Rotwild (ein Hirsch, Hirschkühe) steht abends im Revier am Waldrand auf dem Boden', wild.zahl === 3 && wild.arten === 'hirsch,hirschkuh' && wild.imRevier && wild.boden < 0.02 && wild.ruhig, `${wild.zahl} Tiere (${wild.arten})`);
  pruefe('Kommt die Figur in Sicht, sichert es; läuft sie heran, flieht es im Galopp über freies Gelände (seit M9 ins nahe Dickicht)', wild.sichert >= 1 && wild.nochDa && wild.flieht >= 1 && wild.schnell > 6 && wild.d1 > wild.d0 + 15 && wild.frei, `${wild.sichert} sichern; ${wild.flieht} fliehen mit ${wild.schnell.toFixed(1)} m/s von ${wild.d0.toFixed(0)} auf ${wild.d1.toFixed(0)} m, ${wild.deckung} in der Deckung`);
  pruefe('Nach der Flucht kehrt es ins Revier zurück', wild.zurueck === wild.zahl, `${wild.zurueck} von ${wild.zahl}`);
  pruefe('Wer schleicht, kommt näher heran: Das Wild flieht erst später', wild.schleichAbstand < 22 && wild.schleichBleibt && wild.dannFlucht, `schleichend auf ${wild.schleichAbstand.toFixed(0)} m, aufgerichtet Flucht`);
  pruefe('Am hellen Tag hält sich das Wild in der Deckung, in der Dämmerung tritt es ins Freie', wild.waldTag > wild.waldAbend + 0.2, `im Wald: tags ${(wild.waldTag * 100).toFixed(0)} %, abends ${(wild.waldAbend * 100).toFixed(0)} %`);
  pruefe('Der Fuchs liegt tags im Bau und streift in der Dämmerung; Hasen flüchten in weiten Sätzen', wild.fuchsTag && wild.fuchsAbend && wild.fuchsBoden < 0.02 && wild.hasen === 3 && wild.haseFlieht > 14 && wild.haseTempo > 6 && wild.haseSprung > 0.08, `Hase ${wild.haseFlieht.toFixed(0)} m entfernt, ${wild.haseTempo.toFixed(1)} m/s, Satzhöhe ${wild.haseSprung.toFixed(2)} m`);

  const enten = await z(seite, () => {
    const s = window.__spiel, T = window.T, G = s.gelaende, aus = {}, en = T.gruppe('enten'), W = s.WELT.teiche[0];
    T.jahr(0.55, 11); T.wetter('sonne'); T.start(W.x + W.radius + 40, W.z); T.neu();
    let wasser = true, pegel = 0, weg = 0; const p0 = en.map((t) => ({ x: t.pos.x, z: t.pos.z }));
    for (let i = 0; i < 120; i++) { s.simuliere(0.5); for (const t of en) { if (G.wassertiefe(t.pos.x, t.pos.z) < 0.2 || Math.hypot(t.pos.x - W.x, t.pos.z - W.z) > W.radius) wasser = false; pegel = Math.max(pegel, Math.abs(t.pos.y - G.wasserpegel(t.pos.x, t.pos.z))); } }
    en.forEach((t, i) => { weg = Math.max(weg, Math.hypot(t.pos.x - p0[i].x, t.pos.z - p0[i].z)); });
    aus.zahl = en.length; aus.arten = [...new Set(en.map((t) => t.art))].sort().join(); aus.wasser = wasser; aus.pegel = pegel; aus.weg = weg;
    // Die Figur tritt ans Ufer: Die nächste Ente schwimmt davon
    const t = en[0], w = Math.atan2(t.pos.x - W.x, t.pos.z - W.z); T.start(W.x + Math.sin(w) * (W.radius + 1), W.z + Math.cos(w) * (W.radius + 1));
    const d0 = Math.hypot(t.pos.x - s.f.pos.x, t.pos.z - s.f.pos.z); s.simuliere(12); aus.d0 = d0; aus.d1 = Math.hypot(t.pos.x - s.f.pos.x, t.pos.z - s.f.pos.z);
    aus.nochWasser = en.every((q) => G.wassertiefe(q.pos.x, q.pos.z) >= 0.2);
    return aus;
  });
  pruefe('Enten (Erpel und Ente) schwimmen auf dem Teich, bleiben im tiefen Wasser und weichen der Figur am Ufer', enten.zahl === 4 && enten.arten === 'ente,erpel' && enten.wasser && enten.pegel < 0.02 && enten.weg > 1 && (enten.d0 > 12 || enten.d1 > enten.d0 + 3) && enten.nochWasser, `${enten.zahl} Enten, bis ${enten.weg.toFixed(1)} m geschwommen; Abstand ${enten.d0.toFixed(0)} → ${enten.d1.toFixed(0)} m`);

  const himmel = await z(seite, () => {
    const s = window.__spiel, T = window.T, V = s.erweiterungen.tiere.voegel, G = s.gelaende, aus = {}, M = s.DORF.mitte;
    const sicht = () => { const n = {}; for (const v of V.liste) if (v.sichtbar) n[v.art] = (n[v.art] || 0) + 1; return n; };
    const hoehe = (art) => Math.min(...V.liste.filter((v) => v.sichtbar && v.art === art).map((v) => v.pos.y - G.hoehe(v.pos.x, v.pos.z)));
    T.jahr(0.55, 12); T.wetter('sonne'); T.start(M.x, M.z - 9); V.neu(); s.simuliere(6);
    aus.sommer = sicht(); aus.kraehenHoehe = hoehe('kraehe'); aus.greifHoehe = hoehe('greif'); aus.schwalbenHoehe = hoehe('schwalbe');
    const k = V.liste.find((v) => v.art === 'kraehe'), p0 = k.pos.clone(); s.simuliere(2); aus.flug = k.pos.distanceTo(p0); aus.schlag = k.phase;
    T.start(150, -100); s.simuliere(1); aus.fernVomDorf = sicht().schwalbe || 0;
    T.jahr(0.03, 12); T.start(M.x, M.z - 9); s.simuliere(1); aus.winter = sicht();
    T.jahr(0.8, 13); V.neu(); V.starteSchwarm(); s.simuliere(6); aus.herbst = sicht();
    const st = V.liste.filter((v) => v.sichtbar && v.art === 'schwarm'); aus.schwarmWeite = Math.max(...st.map((v) => v.pos.distanceTo(st[0].pos))); aus.schwarmHoehe = hoehe('schwarm');
    T.jahr(0.55, 24); s.simuliere(1); aus.nacht = Object.values(sicht()).reduce((a, b) => a + b, 0);
    T.jahr(0.55, 12); V.neu();
    return aus;
  });
  pruefe('Am Himmel kreisen Krähen und ein Bussard; im Sommer jagen Schwalben über dem Dorf (nur dort)', himmel.sommer.kraehe === 5 && himmel.sommer.greif === 1 && himmel.sommer.schwalbe === 7 && himmel.kraehenHoehe > 12 && himmel.greifHoehe > 50 && himmel.schwalbenHoehe > 1.5 && himmel.flug > 8 && himmel.fernVomDorf === 0, `${JSON.stringify(himmel.sommer)}; Krähen ab ${himmel.kraehenHoehe.toFixed(0)} m, Bussard ${himmel.greifHoehe.toFixed(0)} m, Schwalben ab ${himmel.schwalbenHoehe.toFixed(1)} m`);
  pruefe('Im Winter fehlen die Schwalben, im Herbst zieht ein Starenschwarm; nachts fliegt nichts', !himmel.winter.schwalbe && himmel.winter.kraehe === 5 && himmel.herbst.schwarm === 40 && himmel.schwarmWeite < 60 && himmel.schwarmHoehe > 15 && himmel.nacht === 0, `Winter ${JSON.stringify(himmel.winter)}, Herbst ${JSON.stringify(himmel.herbst)}, Schwarm ${himmel.schwarmWeite.toFixed(0)} m breit in ${himmel.schwarmHoehe.toFixed(0)} m Höhe, nachts ${himmel.nacht}`);

  console.log('\n— Fährten —');
  const spur = await z(seite, () => {
    const s = window.__spiel, T = window.T, E = s.erweiterungen.tiere, aus = {}, rw = T.gruppe('rotwild');
    // Sommer, trockener Boden: keine Fährten
    T.jahr(0.55, 19.2); T.wetter('sonne'); T.start(60, 120); T.neu(); s.spuren.leere(); const g0 = s.spuren.gesamtTiere; s.simuliere(30); aus.trocken = s.spuren.gesamtTiere - g0;
    // Winter mit Schneedecke: Das Wild zieht und hinterlässt Schalenabdrücke; die Fährte führt zum Tier
    T.jahr(0.03, 15.6); T.wetter('sonne', { schneedecke: 0.9 }); T.neu(); s.spuren.leere(); aus.untergrund = s.gelaende.untergrund(rw[0].pos.x, rw[0].pos.z);
    const m = { x: rw.reduce((a, t) => a + t.pos.x, 0) / rw.length, z: rw.reduce((a, t) => a + t.pos.z, 0) / rw.length };
    T.start(m.x, m.z + 14); s.simuliere(6); T.start(60, 120);
    const alle = s.spuren.listeTiere(), t = rw[0], eigene = alle.filter((e) => e.tier === t.id);
    aus.zahl = alle.length; aus.arten = [...new Set(alle.map((e) => e.art))].sort().join(); aus.eigene = eigene.length;
    const letzte = eigene[eigene.length - 1], erste = eigene[0];
    aus.endeBeimTier = letzte ? Math.hypot(letzte.x - t.pos.x, letzte.z - t.pos.z) : 99; aus.laenge = erste ? Math.hypot(erste.x - letzte.x, erste.z - letzte.z) : 0;
    let luecke = 0; for (let i = 1; i < eigene.length; i++) luecke = Math.max(luecke, Math.hypot(eigene[i].x - eigene[i - 1].x, eigene[i].z - eigene[i - 1].z));
    aus.luecke = luecke; aus.staerke = letzte ? letzte.staerke : 0; aus.imStand = s.spuren.lies().length; aus.gezeichnet = 0;
    // Der Hund hinterlässt Pfoten, das Schaf Schalen
    const h = T.gruppe('hund')[0]; T.jahr(0.03, 12); T.neu(); T.start(h.gr.heim[0] + 6, h.gr.heim[1] + 9); s.simuliere(6);
    aus.pfoten = s.spuren.listeTiere().filter((e) => e.tier === h.id && e.art === 'pfote').length; aus.hundBoden = s.gelaende.untergrund(h.pos.x, h.pos.z);
    return aus;
  });
  await seite.waitForFunction(() => window.__spiel.spuren.sichtbarTiere > 0, null, { timeout: 20000 }).catch(() => {});
  spur.gezeichnet = await z(seite, () => window.__spiel.spuren.sichtbarTiere);
  pruefe('Auf trockenem Sommerboden bleiben keine Fährten', spur.trocken === 0, `${spur.trocken}`);
  pruefe('Im Schnee hinterlässt das Wild Schalenabdrücke; die frische Fährte führt lückenlos zum Tier', spur.untergrund === 'schnee' && spur.arten.includes('paarhufer') && spur.eigene >= 12 && spur.endeBeimTier < 1.6 && spur.laenge > 8 && spur.luecke < 2.2 && spur.staerke > 0.5, `${spur.eigene} Abdrücke über ${spur.laenge.toFixed(0)} m, Ende ${spur.endeBeimTier.toFixed(1)} m vor dem Tier, größter Abstand ${spur.luecke.toFixed(1)} m`);
  pruefe('Der Hund hinterlässt Pfotenabdrücke; Fährten werden gezeichnet und stehen nicht im Spielstand', spur.pfoten >= 4 && spur.gezeichnet > 0 && spur.imStand === 0, `${spur.pfoten} Pfoten (${spur.hundBoden}), ${spur.gezeichnet} gezeichnet`);
  await z(seite, () => { window.T.jahr(0.55, 11); window.T.wetter('sonne'); window.T.neu(); window.__spiel.spuren.leere(); });

  console.log('\n— Laute, Streicheln und Füttern —');
  const zuw = await z(seite, () => {
    const s = window.__spiel, T = window.T, E = s.erweiterungen.tiere, aus = {}, h = T.gruppe('hund')[0], heim = h.gr.heim, kl = s.erweiterungen.klang;
    const fuehre = () => { let text = null; s.simuliere(0.3); text = s.interaktion.zustand.text; s.aktion('aktion'); let hand = 0; for (let t = 0; t < 8 && s.interaktion.aktiv; t += 1 / 30) { s.simuliere(1 / 30); } return text; };
    // Die Rufe der Hoftiere (Klang, E1) erklingen dort, wo ein Tier der Art steht
    T.jahr(0.55, 11); T.wetter('sonne'); T.start(-25, 92); T.neu(); s.simuliere(3);
    const schafRuf = kl.tiere.find((q) => q.art === 'schaf'), schafe = T.gruppe('schafe');
    aus.rufAmTier = Math.min(...schafe.map((t) => Math.hypot(t.pos.x - schafRuf.ort.x, t.pos.z - schafRuf.ort.z)));
    // (Etappe M5) Wachhund beruhigen: Hand hinhalten (er schnuppert und wird still), dann streicheln; mit Brot füttern
    const tuer = h.gr.tuer; T.start(tuer.x + 3.2, tuer.z + 0.3); s.simuliere(3);
    const g0 = E.zuwendung.gestreichelt;
    aus.textHand = fuehre(); aus.stillNach = h.zustand;
    s.simuliere(0.3); T.start(h.pos.x + 1.4, h.pos.z + 0.2); s.simuliere(0.2);
    aus.textHund = fuehre(); aus.gestreichelt = E.zuwendung.gestreichelt - g0; aus.hundBleibt = Math.hypot(h.pos.x - s.f.pos.x, h.pos.z - s.f.pos.z); aus.bekannt = h.daten.bekannt > 100;
    s.inventar.nimm('brot'); s.simuliere(0.5); const f0 = E.zuwendung.gefuettert;
    aus.textBrot = fuehre(); aus.gefuettert = E.zuwendung.gefuettert - f0; aus.brotWeg = !s.inventar.zustand.sachen.brot;
    // beruhigt: Er bellt nicht mehr, wenn die Figur wieder an die Tür kommt
    T.start(tuer.x + 30, tuer.z); s.simuliere(1); const b0 = E.verhalten.zaehler.bellen; T.start(tuer.x + 6, tuer.z); s.simuliere(6); aus.bellen = E.verhalten.zaehler.bellen - b0;
    T.jahr(0.55, 11); T.neu();
    // Schaf streicheln (die Figur steht auf der Weide)
    const sch = schafe[0]; T.start(sch.pos.x + 1.25, sch.pos.z + 1.0); const g1 = E.zuwendung.gestreichelt, p0 = { x: sch.pos.x, z: sch.pos.z };
    aus.textSchaf = fuehre(); aus.schafGestreichelt = E.zuwendung.gestreichelt - g1; aus.schafBleibt = Math.hypot(sch.pos.x - p0.x, sch.pos.z - p0.z);
    // Pferd: mit einem Apfel füttern (ohne Apfel gibt es das Bedienelement nicht)
    s.setzePferd(20, 40, 0, false); T.start(20.9, 42.4, Math.PI); s.simuliere(0.3); aus.ohneApfel = s.interaktion.zustand.text;
    s.inventar.nimm('apfel'); s.pferd.zustand.ausdauer = 10; const f1 = E.zuwendung.gefuettert;
    aus.textPferd = fuehre(); aus.pferdGefuettert = E.zuwendung.gefuettert - f1; aus.apfelWeg = !s.inventar.zustand.sachen.apfel; aus.ausdauer = s.pferd.zustand.ausdauer / s.pferd.zustand.ausdauerMax;
    s.setzePferd(60, 60, 0, false);
    return aus;
  });
  pruefe('Die Rufe der Hoftiere erklingen am Tier (Klang-Wiedergabe aus E1)', zuw.rufAmTier < 1.5, `Schafruf ${zuw.rufAmTier.toFixed(1)} m vom nächsten Schaf`);
  pruefe('Der Wachhund lässt sich beruhigen (Hand hinhalten, streicheln), dann mit Brot füttern; danach bellt er nicht mehr', zuw.textHand === 'Hand hinhalten' && zuw.stillNach === 'wacht' && zuw.textHund === 'Hund streicheln' && zuw.gestreichelt === 1 && zuw.hundBleibt < 2.4 && zuw.textBrot === 'Dem Hund Brot geben' && zuw.gefuettert === 1 && zuw.brotWeg && zuw.bekannt && zuw.bellen === 0, `„${zuw.textHund}“, „${zuw.textBrot}“, nachts ${zuw.bellen}-mal gebellt`);
  pruefe('Schafe lassen sich streicheln und halten dabei still', zuw.textSchaf === 'Schaf streicheln' && zuw.schafGestreichelt === 1 && zuw.schafBleibt < 0.6, `„${zuw.textSchaf}“, ${zuw.schafBleibt.toFixed(2)} m bewegt`);
  pruefe('Das Pferd nimmt einen Apfel aus dem Beutel (nur mit Apfel angeboten) und erholt sich', zuw.ohneApfel !== 'Apfel geben' && zuw.textPferd === 'Apfel geben' && zuw.pferdGefuettert === 1 && zuw.apfelWeg && zuw.ausdauer > 0.95, `ohne Apfel „${zuw.ohneApfel}“, mit „${zuw.textPferd}“`);

  console.log('\n— Grafikstufen —');
  const stufen = await z(seite, async () => {
    const s = window.__spiel, T = window.T, E = s.erweiterungen.tiere, C = s.CONFIG.tiere, aus = {};
    T.start(-27, 81, -2.4);
    for (const name of ['einfach', 'niedrig', 'mittel', 'hoch', 'einfach', 'mittel']) {
      s.qualitaet.setzeModus(name); s.simuliere(0.2);
      await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
      const zahl = {}; let passt = true;
      // (je Gruppe: Seit der Etappe M5 teilen sich die drei Wachhunde den Schlüssel „hund“)
      for (const t of E.tiere) if (t.an) zahl[t.gr.id] = (zahl[t.gr.id] || 0) + 1;
      for (const [id, v] of Object.entries(zahl)) { const gr = E.tiere.find((t) => t.gr.id === id).gr; if (v !== C.anzahl[gr.anzahl][name]) passt = false; }
      aus[name] = { passt, gesamt: Object.values(zahl).reduce((a, b) => a + b, 0), gezeigt: E.gezeigt.gesamt, netze: [...E.herden.values()].filter((h) => h.netz.visible).length };
    }
    return aus;
  });
  pruefe('Die Zahl der Tiere folgt der Grafikstufe (Obergrenzen aus der Konfiguration), auch nach mehrfachem Wechsel', Object.values(stufen).every((x) => x.passt) && stufen.einfach.gesamt < stufen.hoch.gesamt, Object.entries(stufen).map(([n, x]) => `${n} ${x.gesamt}`).join(', '));
  const modelle = await z(seite, async () => {
    const s = window.__spiel, T = window.T, E = s.erweiterungen.tiere, aus = {};
    const r = T.gruppe('rinder')[0]; T.start(r.pos.x + 6, r.pos.z + 5);
    for (let i = 0; i < 300 && !E.tiere.filter((t) => t.an && t.A.modell).every((t) => t.modell); i++) await new Promise((q) => setTimeout(q, 100));
    const bilder = async () => { for (let i = 0; i < 3; i++) await new Promise((q) => requestAnimationFrame(q)); };
    s.simuliere(0.2); await bilder();
    aus.geladen = E.tiere.filter((t) => t.an && t.A.modell && t.modell).length; aus.mittel = { skelette: E.gezeigt.skelette, sichtbar: r.modell && r.modell.halter.visible, rindNetz: E.herden.get('rind') ? E.herden.get('rind').netz.count : 0, bewegung: r.modell && r.modell.name };
    s.qualitaet.setzeModus('einfach'); s.simuliere(0.2); await bilder();
    aus.einfach = { skelette: E.gezeigt.skelette, sichtbar: !!(r.modell && r.modell.halter.visible), rindNetz: E.herden.get('rind') ? E.herden.get('rind').netz.count : 0 };
    s.qualitaet.setzeModus('mittel'); s.simuliere(0.2); await bilder(); aus.wieder = E.gezeigt.skelette;
    aus.medienFehler = s.medien.zustand.fehler.length;
    return aus;
  });
  pruefe('Rind, Hirsch und Fuchs tragen ab „niedrig“ ein Modell mit Skelett; „einfach“ zeigt die einfachen Formen', modelle.geladen >= 5 && modelle.mittel.skelette >= 1 && modelle.mittel.sichtbar && modelle.mittel.rindNetz === 0 && modelle.einfach.skelette === 0 && !modelle.einfach.sichtbar && modelle.einfach.rindNetz >= 1 && modelle.wieder >= 1 && modelle.medienFehler === 0, `${modelle.geladen} Modelle geladen; mittel ${JSON.stringify(modelle.mittel)}, einfach ${JSON.stringify(modelle.einfach)}`);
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
