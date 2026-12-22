// Browsertest der Etappe M6 „Häuser, Dorf, Gasthof“: alle Gebäude begehbar (Türen, Tore, Innenräume nur in der
// Nähe), Hausrat, Tiere nachts im Stall, offene Schmiede, Kirche (Chorturm, Chor als Innenraum, Glockenseil im Chor,
// Glocke im Turm, Mauerbank), Äcker mit Flechtzaun, Toren und Jahreslauf, Gasthaus (drinnen, Bestellen und Bezahlen),
// Feier mit „Eine Runde ausgeben“, Zeichenaufrufe im Dorf, keine Konsolenfehler.
// Aufruf: npm run build && node tests/x-haeuser.mjs
import { starteServer, oeffne, warte, AUFNAHMEN } from './hilfe.mjs';
import fs from 'node:fs';

fs.mkdirSync(AUFNAHMEN, { recursive: true });
const ergebnisse = [];
function pruefe(name, ok, info = '') {
  ergebnisse.push({ name, ok: !!ok });
  console.log(`${ok ? '  ok   ' : 'FEHLER '} ${name}${info ? `  (${info})` : ''}`);
}
const z = (seite, fn, arg) => seite.evaluate(fn, arg);
const f2 = (v) => Number(v).toFixed(2);

const HILFEN = () => {
  const s = window.__spiel;
  const T = window.T = {
    haus: (id) => s.dorf.gebaeude.find((g) => g.id === id),
    w: (id, x, zz) => s.dorf.welt(T.haus(id), x, zz),
    lokal: (id) => s.dorf.lokal(T.haus(id), s.f.pos.x, s.f.pos.z),
    geh(x, zz, sek = 6, nah = 0.2) {
      let d = Math.hypot(x - s.f.pos.x, zz - s.f.pos.z);
      for (let t = 0; t < sek && d > nah; t += 0.1) {
        s.kam.zustand.gier = Math.atan2(x - s.f.pos.x, zz - s.f.pos.z);
        s.simuliere(0.1, { x: 0, y: 1, tempoMax: 2.6 });
        d = Math.hypot(x - s.f.pos.x, zz - s.f.pos.z);
      }
      s.simuliere(0.3);
      return d;
    },
    gehIn: (id, x, zz, sek, nah) => { const p = T.w(id, x, zz); return T.geh(p.x, p.z, sek, nah); },
    text: () => s.interaktion.zustand.text,
    kandidat: () => (s.interaktion.zustand.kandidat ? s.interaktion.zustand.kandidat.id : null),
    lauf(max = 8) {
      const phasen = [];
      s.aktion('aktion');
      let t = 0;
      for (; t < max && s.interaktion.aktiv; t += 1 / 60) {
        const p = s.interaktion.zustand.phase;
        if (phasen[phasen.length - 1] !== p) phasen.push(p);
        s.simuliere(1 / 60);
      }
      return { t, phasen, aktiv: s.interaktion.aktiv };
    },
    // warten, bis das genannte Ziel am nächsten liegt
    warteAuf(id, max = 6) { for (let t = 0; t < max && T.kandidat() !== id; t += 0.25) s.simuliere(0.25); return T.kandidat() === id; },
    innen: () => { const h = s.dorf.innen(s.f.pos.x, s.f.pos.z); return h ? h.id : null; },
    jahr(f, uhr) { const J = s.CONFIG.jahr, h = uhr + 24; J.startAnteil = (((f - (h - s.CONFIG.zeit.startStunde) / (4 * J.jahreszeitStunden)) % 1) + 1) % 1; s.tageslauf.zustand.versatz = 0; s.tageslauf.setzeStunden(h); s.jahr.aktualisiere(); s.wetter.aktualisiere(0, 0); s.setzeUmweltSofort(); return s.jahr.werte.jahreszeit; },
  };
  s.einstellungen.hinweise = false; s.ui.verbergeHinweis(); s.pferd.verhalten.zustand.an = false; s.wetter.halteFest('sonne'); s.qualitaet.setzeModus('mittel');
  s.setzePferd(60, 60, 0, false);
};

const server = await starteServer();
let abbruch = null;
try {
  const { browser, seite, fehler } = await oeffne({ breite: 1024, hoehe: 700, umwelt: true });
  await seite.click('#s-neu'); await seite.click('#b-start');
  await z(seite, HILFEN);

  // ----- Alle Gebäude begehbar -----
  console.log('\n— Alle Gebäude begehbar —');
  const begehbar = await z(seite, () => {
    const s = window.__spiel, T = window.T, aus = { alle: s.dorf.gebaeude.map((g) => `${g.id}:${g.begehbar ? 'ja' : 'nein'}`), haeuser: {} };
    s.aktion('zumDorf'); s.simuliere(0.3);
    for (const id of ['wohnhaus2', 'wohnhaus3', 'wohnhaus4', 'scheune', 'stall', 'kapelle']) {
      const g = T.haus(id), r = {};
      const p = T.w(id, g.tuer.x, g.t / 2 + 1.6); s.setzeFigur(p.x, p.z, g.dreh + Math.PI); s.simuliere(0.2);
      T.gehIn(id, g.tuer.x, g.t / 2 + 0.9, 2);
      r.vorher = T.innen(); r.text = T.text(); r.kandidat = T.kandidat();
      const l = T.lauf(); r.offen = s.dorf.objekte.get(`${id}-tuer`).wert;
      T.gehIn(id, g.tuer.x, g.t / 2 - g.w - 1.4, 4); r.drin = T.innen();
      aus.haeuser[id] = r;
    }
    // Schmiede: unter dem Dach drinnen (kein Regen), die offene Seite bleibt offen
    const g = T.haus('schmiede'), p = T.w('schmiede', 1.2, 1.2); s.setzeFigur(p.x, p.z, 0); s.simuliere(0.3);
    aus.schmiede = { drin: T.innen(), offen: !!g.offen };
    return aus;
  });
  // (Mega-Auftrag N3: dazu das Pfarrhaus)
  pruefe('Alle elf Gebäude des Dorfs sind begehbar', begehbar.alle.length === 11 && begehbar.alle.every((a) => a.endsWith('ja')), begehbar.alle.join(' '));
  for (const [id, r] of Object.entries(begehbar.haeuser)) {
    pruefe(`${id}: vor der Tür „Tür öffnen“, die Tür geht auf, drinnen zählt als Innenraum`, r.vorher === null && r.text === 'Tür öffnen' && r.offen > 0.9 && r.drin === id, `${r.kandidat}; Tür ${f2(r.offen)}; drinnen: ${r.drin}`);
  }
  pruefe('Schmiede: unter dem Dach zählt als drinnen, sie bleibt offen', begehbar.schmiede.drin === 'schmiede' && begehbar.schmiede.offen, JSON.stringify(begehbar.schmiede));
  await warte(300); await seite.screenshot({ path: `${AUFNAHMEN}/x-haeuser-01-schmiede.png` });

  // ----- Hausrat und Innenräume -----
  console.log('\n— Hausrat und Innenräume —');
  const rat = await z(seite, () => {
    const s = window.__spiel, T = window.T, aus = {};
    const blockiert = (id, x, zz) => { const g = T.haus(id), p = T.w(id, x, zz); return s.physik.blockiert(p.x, p.z, g.y0 + 0.05, 0.05); };
    aus.webstuhl = blockiert('wohnhaus2', 1.45, -2.05); aus.muehle = blockiert('wohnhaus2', 2.35, -0.6); aus.werkbank = blockiert('wohnhaus3', -1.45, -1.72);
    aus.backtrog = blockiert('wohnhaus4', 2.4, 1.0); aus.garben = blockiert('scheune', -2.55, -0.35); aus.krippe = blockiert('stall', -1.5, -1.76);
    aus.frei = !blockiert('wohnhaus2', 0.4, 1.4);
    // Innenräume nur in der Nähe sichtbar: fern vom Dorf keiner, im Dorf die nahen
    s.setzeFigur(s.DORF.mitte.x + 150, s.DORF.mitte.z, 0); s.simuliere(0.3);
    aus.fern = s.dorf.gebaeude.filter((g) => g.innenGruppe && g.innenGruppe.visible).length;
    const p = T.w('wohnhaus3', 0, 0); s.setzeFigur(p.x, p.z, 0); s.simuliere(0.3);
    aus.nah = s.dorf.gebaeude.filter((g) => g.innenGruppe && g.innenGruppe.visible).map((g) => g.id);
    aus.mitInnen = s.dorf.gebaeude.filter((g) => g.innenGruppe).length;
    return aus;
  });
  pruefe('Hausrat steht im Weg: Webstuhl, Handmühle, Werkbank, Backtrog, Garben, Krippe; daneben ist Platz', rat.webstuhl && rat.muehle && rat.werkbank && rat.backtrog && rat.garben && rat.krippe && rat.frei, JSON.stringify(rat));
  pruefe('Innenräume nur in der Nähe: fern vom Dorf keiner sichtbar, am Haus des Böttchers nur die nahen', rat.fern === 0 && rat.nah.includes('wohnhaus3') && rat.nah.length < rat.mitInnen, `${rat.mitInnen} Innenräume; nah: ${rat.nah.join(', ')}`);

  // ----- Stall bei Nacht -----
  console.log('\n— Stall bei Nacht —');
  const stall = await z(seite, () => {
    const s = window.__spiel, T = window.T, g = T.haus('stall');
    const p = T.w('stall', 0, 1.0); s.setzeFigur(p.x, p.z, g.dreh + Math.PI); s.simuliere(0.2);
    const tag = Math.floor(s.tageslauf.zustand.stunden / 24); s.tageslauf.setzeStunden(tag * 24 + 23.5); s.simuliere(0.5);
    s.erweiterungen.tiere.verhalten.neu(); s.simuliere(1);
    const tiere = s.erweiterungen.tiere.tiere.filter((t) => t.an && t.gr.stall);
    return tiere.map((t) => ({ id: t.id, zustand: t.zustand, versteckt: t.versteckt, drin: (s.dorf.innen(t.pos.x, t.pos.z) || {}).id || null, hoch: +(t.pos.y - g.y0).toFixed(2), liegt: t.liegt }));
  });
  await warte(500); await seite.screenshot({ path: `${AUFNAHMEN}/x-haeuser-02-stall-nacht.png` });
  pruefe('Nachts liegen die Stalltiere sichtbar im Stall (Rinder, Schweine, Schafe; die Hühner auf der Stange)',
    stall.length >= 6 && stall.every((t) => t.zustand === 'stall' && !t.versteckt && t.drin === 'stall') && stall.filter((t) => t.id.startsWith('huehner')).every((t) => t.hoch > 1),
    stall.map((t) => `${t.id}:${t.drin}:${t.hoch}`).join(' '));

  // ----- Kirche -----
  console.log('\n— Kirche —');
  const kirche = await z(seite, () => {
    const s = window.__spiel, T = window.T, g = T.haus('kapelle'), aus = {};
    s.tageslauf.setzeStunden(Math.floor(s.tageslauf.zustand.stunden / 24) * 24 + 24 + 11);
    aus.mass = { b: g.b, t: g.t, wand: g.wandH, turm: g.turm.hoehe, art: g.art, name: g.name };
    // Chor im Turm zählt als drinnen; Glockenseil im Chor; Glocke im Turm
    const chor = T.w('kapelle', 0, -g.t / 2 - g.turm.seite / 2); aus.chorDrin = (s.dorf.innen(chor.x, chor.z) || {}).id || null;
    const e = s.erweiterungen.gelaeut, kl = s.erweiterungen.klang;
    aus.seil = e && e.unten ? (s.dorf.innen(e.unten.x, e.unten.z) || {}).id || null : null;
    aus.glocke = kl && kl.glocke && kl.glocke.ort ? +(kl.glocke.ort.y - g.y0).toFixed(1) : null;
    // Vom Saal durch den Triumphbogen in den Chor, zum Seil: „Glocke läuten“
    const a = T.w('kapelle', 0, 3); s.setzeFigur(a.x, a.z, g.dreh + Math.PI, g.y0 + 0.05); s.simuliere(0.3);
    T.gehIn('kapelle', 0, -g.t / 2 - 1.2, 6);
    aus.imChor = { innen: T.innen(), hoehe: +(s.f.pos.y - g.y0).toFixed(2) };
    s.setzeFigur(e.stand.x, e.stand.z, s.dorf.gebaeude.find((q) => q.id === 'kapelle').seil.gier, g.y0 + 0.32); s.simuliere(0.3);
    aus.warte = T.warteAuf('glockenseil'); aus.text = T.text();
    // Mauerbank: hinsetzen
    const sitz = s.dorf.sitze.get('kirche-bank-n1');
    s.setzeFigur(sitz.ax, sitz.az, sitz.gier, g.y0 + 0.05); s.simuliere(0.3);
    aus.bank = { warte: T.warteAuf('kirche-bank-n1'), text: T.text() };
    const l = T.lauf(4); aus.bank.sitzt = s.interaktion.aktiv && s.interaktion.zustand.phase; s.aktion('aktion'); for (let i = 0; i < 120 && s.interaktion.aktiv; i++) s.simuliere(1 / 30);
    return aus;
  });
  pruefe('Kirche: Saal 7,6 × 12 m, 6 m Mauerhöhe, Chorturm 16 m', kirche.mass.art === 'kirche' && kirche.mass.name === 'Kirche' && kirche.mass.b >= 7 && kirche.mass.t >= 11 && kirche.mass.wand >= 5.5 && kirche.mass.turm >= 14, JSON.stringify(kirche.mass));
  pruefe('Der Chor im Turm zählt als drinnen; das Glockenseil hängt im Chor, die Glocke in der Glockenstube', kirche.chorDrin === 'kapelle' && kirche.seil === 'kapelle' && kirche.glocke > 12, `Chor ${kirche.chorDrin}, Seil ${kirche.seil}, Glocke ${kirche.glocke} m hoch`);
  pruefe('Vom Saal über die Stufen in den Chor; am Seil „Glocke läuten“', kirche.imChor.innen === 'kapelle' && kirche.imChor.hoehe > 0.25 && kirche.warte && kirche.text === 'Glocke läuten', `${JSON.stringify(kirche.imChor)}; ${kirche.text}`);
  pruefe('Auf der steinernen Mauerbank lässt es sich sitzen (kein Gestühl)', kirche.bank.warte && kirche.bank.text === 'Hinsetzen' && kirche.bank.sitzt, JSON.stringify(kirche.bank));
  await z(seite, () => { const s = window.__spiel, g = window.T.haus('kapelle'), a = window.T.w('kapelle', 0.3, 4.6); s.setzeFigur(a.x, a.z, g.dreh + Math.PI, g.y0 + 0.05); s.kam.zustand.gier = g.dreh + Math.PI; s.kam.zustand.neigung = 0.02; if (s.kam.zustand.modus !== 'ego') s.aktion('perspektive'); s.simuliere(0.5); });
  await warte(600); await seite.screenshot({ path: `${AUFNAHMEN}/x-haeuser-03-kirche.png` });
  await z(seite, () => { const s = window.__spiel; if (s.kam.zustand.modus === 'ego') s.aktion('perspektive'); });

  // ----- Äcker -----
  console.log('\n— Äcker —');
  const acker = await z(seite, () => {
    const s = window.__spiel, T = window.T, F0 = s.erweiterungen.dorfflur.zustand.zaun, aus = { stuecke: F0.stuecke, lauf: {} };
    // gegen den Zaun laufen, dann durch das Nordtor
    const zz0 = F0.rechteck[2];
    s.setzeFigur(-40, zz0 - 2, 0); for (let t = 0; t < 3; t += 0.1) { s.kam.zustand.gier = 0; s.simuliere(0.1, { x: 0, y: 1, tempoMax: 2.6 }); } aus.zaun = +(s.f.pos.z - zz0).toFixed(2);
    s.setzeFigur(-25, zz0 - 2, 0); for (let t = 0; t < 3; t += 0.1) { s.kam.zustand.gier = 0; s.simuliere(0.1, { x: 0, y: 1, tempoMax: 2.6 }); } aus.tor = +(s.f.pos.z - zz0).toFixed(2);
    return aus;
  });
  const jahreslauf = {};
  for (const [name, f] of [['fruehling', 0.3], ['sommer', 0.55], ['herbst', 0.72], ['ernte', 0.8917], ['winter', 0.03]]) {
    await z(seite, (f) => window.T.jahr(f, 13), f);
    await warte(250);
    jahreslauf[name] = await z(seite, () => { const F = window.__spiel.erweiterungen.dorfflur.zustand; return { zeit: +F.zeit.toFixed(2), so: F.arten.sommerung, wi: F.arten.winterung, br: F.arten.brache, hocken: F.hocken }; });
    if (name === 'ernte') { await z(seite, () => { const s = window.__spiel; s.setzeFigur(-22, 146.5, 0.25); s.kam.zustand.gier = 0.25; s.simuliere(0.3); }); await warte(500); await seite.screenshot({ path: `${AUFNAHMEN}/x-haeuser-04-ernte.png` }); }
  }
  const rot = (h) => (h >> 16) & 255, gruen = (h) => (h >> 8) & 255;
  const J = jahreslauf;
  pruefe('Äcker mit Flechtzaun: Der Zaun hält auf, durch das Tor geht es hinein', acker.stuecke > 20 && acker.zaun < 0 && acker.tor > 3, `${acker.stuecke} Zaunstücke; am Zaun ${acker.zaun} m, durchs Tor ${acker.tor} m`);
  pruefe('Frühling: kleine grüne Pflänzchen', J.fruehling.so.hoehe > 0.03 && J.fruehling.so.hoehe < 0.3 && gruen(J.fruehling.so.halm) > rot(J.fruehling.so.halm), JSON.stringify(J.fruehling.so));
  pruefe('Sommer: hohes grünes Getreide', J.sommer.so.hoehe > 0.6 && J.sommer.wi.hoehe > 0.8 && gruen(J.sommer.so.halm) > rot(J.sommer.so.halm), `${J.sommer.so.hoehe} / ${J.sommer.wi.hoehe} m`);
  pruefe('Herbst: reifes, gelbes Korn', J.herbst.so.hoehe > 0.8 && rot(J.herbst.so.halm) > gruen(J.herbst.so.halm), JSON.stringify(J.herbst.so));
  pruefe('Kurz vor dem Winter geerntet: Stoppeln und Garbenhocken', J.ernte.so.hoehe < 0.2 && J.ernte.hocken > 20, `${J.ernte.so.hoehe} m, ${J.ernte.hocken} Hocken`);
  pruefe('Winter: kahle Erde, keine Halme, keine Hocken', J.winter.so.hoehe === 0 && J.winter.wi.hoehe === 0 && J.winter.so.deckung < 0.05 && J.winter.hocken === 0, JSON.stringify(J.winter.wi));

  // ----- Gasthaus -----
  console.log('\n— Gasthaus —');
  const gast = await z(seite, () => {
    const s = window.__spiel, G = s.erweiterungen.gasthaus, h = G.haus, O = G.daten.orte, aus = {};
    window.T.jahr(0.55, 15);
    const p = h.welt(0.6, 2.3); s.setzeFigur(p.x, p.z, h.dreh + Math.PI); s.simuliere(0.5);
    aus.drin = window.T.innen();
    const q = h.welt(O.gastStand.x, O.gastStand.z + 0.55); s.setzeFigur(q.x, q.z, O.gastStand.gier + h.dreh);
    aus.warte = window.T.warteAuf('gasthaus-schank'); aus.text = window.T.text();
    aus.pf0 = s.erweiterungen.auftraege.zustand.pf;
    s.aktion('aktion'); for (let t = 0; t < 4 && !document.querySelector('#gasthaus-auswahl:not(.versteckt)'); t += 1 / 30) s.simuliere(1 / 30);
    aus.auswahl = [...document.querySelectorAll('#gasthaus-auswahl button')].map((b) => b.textContent.trim()).slice(0, 3);
    return aus;
  });
  if (gast.auswahl.length) await seite.locator('#gasthaus-auswahl button').first().dispatchEvent('pointerdown');
  const bedient = await z(seite, () => {
    const s = window.__spiel, G = s.erweiterungen.gasthaus; let t = 0;
    for (; t < 60 && !G.schank.zustand.bereit; t += 0.5) s.simuliere(0.5);
    return { pf: s.erweiterungen.auftraege.zustand.pf, bereit: G.schank.zustand.bereit, sek: t };
  });
  pruefe('Gasthaus: Gastraum zählt als drinnen; am Schanktisch „Bestellen“', gast.drin === 'gasthaus' && gast.warte && gast.text === 'Bestellen', `${gast.drin}; ${gast.text}; Auswahl ${gast.auswahl.join(' | ')}`);
  pruefe('Bestellen und bezahlen mit Pfennigen; der Wirt stellt das Getränk auf den Schanktisch', bedient.pf < gast.pf0 && !!bedient.bereit, `${gast.pf0} → ${bedient.pf} Pfennige; ${bedient.bereit} nach ${bedient.sek} s`);

  // ----- Feier -----
  console.log('\n— Feier im Gasthaus —');
  const feier = await z(seite, () => {
    const s = window.__spiel, F = s.erweiterungen.gasthausfeier, G = s.erweiterungen.gasthaus, h = G.haus, aus = {};
    const tag = Math.floor(s.tageslauf.zustand.stunden / 24) + 1, gerade = tag % 2 === 0 ? tag : tag + 1;
    s.tageslauf.setzeStunden((gerade - 1) * 24 + 20); s.simuliere(0.5);
    aus.aktiv = F.zustand.aktiv; aus.grund = F.zustand.grund; aus.murmeln = +(s.CONFIG.gasthaus.ton.murmeln.innen).toFixed(2);
    // am Schanktisch: „Eine Runde ausgeben“
    const S = G.daten.schanktisch, p = h.welt(S.x, S.z + S.t / 2 + 0.45); s.setzeFigur(p.x, p.z, h.dreh + Math.PI); s.simuliere(0.3);
    s.erweiterungen.auftraege.zustand.pf = Math.max(s.erweiterungen.auftraege.zustand.pf, 10);
    const pf = s.erweiterungen.auftraege.zustand.pf, ruf = s.erweiterungen.auftraege.zustand.ruf;
    // (die Runde steht in der Auswahlleiste neben „Bestellen“)
    const i = s.interaktion.angebote.findIndex((t) => t.id === 'gasthaus-runde');
    aus.angebot = i >= 0 ? s.interaktion.beschrifte(s.interaktion.angebote[i]) : null;
    if (i >= 0) s.interaktion.waehle(i);
    for (let k = 0; k < 90 && s.interaktion.aktiv; k++) s.simuliere(1 / 30);
    s.simuliere(0.3);
    aus.nochmal = s.interaktion.angebote.some((t) => t.id === 'gasthaus-runde' && s.interaktion.beschrifte(t));
    aus.pf = [pf, s.erweiterungen.auftraege.zustand.pf]; aus.ruf = [ruf, s.erweiterungen.auftraege.zustand.ruf]; aus.gegeben = F.zustand.gegeben;
    for (let i = 0; i < 40; i++) s.simuliere(0.5);
    aus.lacher = F.zustand.lacher;
    // nach der Feier: wieder leiser
    s.tageslauf.setzeStunden((gerade - 1) * 24 + 23.9); s.simuliere(0.5); aus.danach = { aktiv: F.zustand.aktiv, murmeln: +(s.CONFIG.gasthaus.ton.murmeln.innen).toFixed(2) };
    return aus;
  });
  pruefe('An einem geraden Abend wird gefeiert: Anlass, lauteres Gemurmel, öfter Lachen; danach wieder leise', feier.aktiv && !!feier.grund && feier.murmeln > feier.danach.murmeln && feier.lacher >= 2 && !feier.danach.aktiv, `${feier.grund}; Gemurmel ${feier.murmeln} → ${feier.danach.murmeln}; ${feier.lacher} Lacher`);
  pruefe('„Eine Runde ausgeben“: kostet Pfennige und bringt Ruf im Dorf, einmal je Feier', /Runde ausgeben/.test(feier.angebot || '') && feier.gegeben && feier.pf[1] === feier.pf[0] - 4 && feier.ruf[1] > feier.ruf[0] && !feier.nochmal, `${feier.angebot}; Pfennige ${feier.pf.join(' → ')}, Ruf ${feier.ruf.join(' → ')}`);

  // ----- Zeichenaufrufe im Dorf -----
  console.log('\n— Leistung —');
  const leistung = await z(seite, () => new Promise((fertig) => {
    const s = window.__spiel, M = s.DORF.mitte; s.tageslauf.setzeStunden(Math.floor(s.tageslauf.zustand.stunden / 24) * 24 + 24 + 12);
    s.setzeFigur(M.x + 0.5, M.z - 9, 0); s.kam.zustand.gier = 0; s.simuliere(0.5);
    requestAnimationFrame(() => requestAnimationFrame(() => { const i = s.renderer.info.render; fertig({ aufrufe: i.calls, dreiecke: i.triangles }); }));
  }));
  console.log(`        Zeichenaufrufe im Dorf: ${leistung.aufrufe}, Dreiecke: ${leistung.dreiecke}`);
  pruefe('Das Dorf bleibt im Rahmen: höchstens 320 Zeichenaufrufe in der Dorfmitte (vorher etwa 200)', leistung.aufrufe <= 320, `${leistung.aufrufe} Aufrufe, ${leistung.dreiecke} Dreiecke`);

  pruefe('Keine Konsolenfehler', fehler.length === 0, fehler.slice(0, 3).join(' | '));
  await browser.close();
} catch (e) {
  abbruch = e;
  console.error(e);
} finally {
  server.kill();
}
const schlecht = ergebnisse.filter((e) => !e.ok);
console.log(`\n${ergebnisse.length - schlecht.length} von ${ergebnisse.length} Prüfungen bestanden.`);
if (schlecht.length) { console.log('Nicht bestanden:'); for (const e of schlecht) console.log(` - ${e.name}`); }
process.exit(abbruch || schlecht.length ? 1 : 0);
