// Browsertest der Etappe M1 (Bedienung und Steuerung): Tasche und Hand, Aktionsknopf mit Auswahlleiste und Symbolen,
// Aktionsregister (Hand schütteln, umarmen), Zoom mit zwei Fingern und Mausrad, figurbezogene Steuerung (zu Fuß und zu
// Pferd), „Kamera folgt der Blickrichtung“ ohne Rückkopplung, Testhilfe „Zeit, Wetter und Ruf“, Erklärung des Kodex
// und die Bedienungsbefunde der Gegenprüfung (Knöpfe bei gehaltenem Stick, Meldungen über Tafeln, „Über das Spiel“,
// Mühle, Startbildschirm, Fotomodus, Größe der Bedienelemente, Anbindebalken, Truhe durch die Wand).
// Aufruf: npm run build && TEST_OHNE_BAU=1 node tests/x-bedienung.mjs
import { starteServer, oeffne, warte, AUFNAHMEN } from './hilfe.mjs';
import fs from 'node:fs';

fs.mkdirSync(AUFNAHMEN, { recursive: true });
const ergebnisse = [];
function pruefe(name, ok, info = '') {
  ergebnisse.push({ name, ok: !!ok });
  console.log(`${ok ? '  ok   ' : 'FEHLER '} ${name}${info ? `  (${info})` : ''}`);
}
const z = (seite, fn, arg) => seite.evaluate(fn, arg);
const f2 = (v) => (typeof v === 'number' ? v.toFixed(2) : String(v));
const bis = async (seite, fn, arg, ms = 8000) => seite.waitForFunction(fn, arg, { timeout: ms }).then(() => true, () => false);

const server = await starteServer();
let abbruch = null;
try {
  // ================================================================== Tastatur und Maus
  {
    const { browser, seite, fehler } = await oeffne({ breite: 1180, hoehe: 820 });
    await seite.click('#s-neu'); await seite.click('#b-start');
    await z(seite, () => { const s = window.__spiel; s.einstellungen.hinweise = false; s.ui.verbergeHinweis(); s.pferd.verhalten.zustand.an = false; s.setzePferd(60, 60, 0, false); s.qualitaet.setzeModus('mittel'); });

    console.log('\n— Symbole, Tasche, Hand —');
    const sym = await z(seite, () => {
      const aus = [];
      for (const n of ['tasche', 'sprechen', 'handschlag', 'umarmen', 'streicheln', 'geben', 'becher', 'feuer', 'holz', 'axt', 'angel', 'glocke', 'tuer', 'truhe', 'laden', 'sitzen', 'schlafen', 'leiter', 'eimer', 'brett', 'zuegel', 'essen', 'krug', 'apfel', 'messer', 'fisch']) {
        const v = getComputedStyle(document.documentElement).getPropertyValue(`--sym-${n}`);
        const svg = decodeURIComponent((/data:image\/svg\+xml,(.*)"\)/.exec(v) || [])[1] || '');
        const d = new DOMParser().parseFromString(svg, 'image/svg+xml');
        if (!svg || d.querySelector('parsererror')) aus.push(n);
      }
      return aus;
    });
    pruefe('Symbole des Aktionsknopfs und der Tasche sind gültige Zeichnungen', sym.length === 0, sym.join(', '));

    const t0 = await z(seite, () => {
      const s = window.__spiel, k = document.querySelector('#k-tasche'), r = k.getBoundingClientRect(), leiste = document.querySelector('#hud-rechts');
      return { da: !!k && leiste.contains(k), erster: leiste.firstElementChild === k, b: r.width, h: r.height, becher: s.inventar.zustand.sachen.becher || 0 };
    });
    pruefe('Knopf „Tasche“ steht in der Leiste oben rechts (mindestens 44 Bildpunkte)', t0.da && t0.erster && t0.b >= 44 && t0.h >= 44, `${f2(t0.b)} × ${f2(t0.h)} px`);
    pruefe('Der Becher gehört zur Grundausstattung', t0.becher === 1);
    await seite.keyboard.press('KeyT');
    const t1 = await z(seite, () => ({ seite: window.__spiel.ui.seite, pause: window.__spiel.spiel.pausiert, kacheln: [...document.querySelectorAll('.tasche .kachel span')].map((e) => e.textContent), pf: document.querySelector('#tasche-pfennige') && document.querySelector('#tasche-pfennige').textContent }));
    pruefe('Taste T öffnet die Tasche (Spiel ruht): Fackel und Becher als Kacheln, Pfennige', t1.seite === 'tasche' && t1.pause && t1.kacheln.includes('Fackel') && t1.kacheln.includes('Becher') && /Pfennig/.test(t1.pf || ''), `${t1.kacheln.join(', ')}; ${t1.pf}`);
    // Krug in die Hand nehmen, Fackel anzünden: beides zugleich
    await z(seite, () => { window.__spiel.inventar.nimm('krug'); window.__spiel.ui.aktualisiereInventar(); });
    await seite.click('.tasche .kachel[data-w="krug"]');
    await seite.click('#tasche-wahl button[data-a="handNimm"]');
    await seite.click('.tasche .kachel[data-w="fackel"]');
    await seite.click('#tasche-wahl button[data-a="fackelTasche"]');
    const t2 = await z(seite, () => ({ hand: window.__spiel.erweiterungen.tasche.zustand.hand, text: document.querySelector('#tasche-hand').textContent, fackel: window.__spiel.fackel.zustand.an }));
    pruefe('Aus der Tasche: Krug in die rechte Hand, Fackel anzünden', t2.hand === 'krug' && /Krug/.test(t2.text) && t2.fackel, t2.text);
    await seite.click('.tasche .kopf button[data-a="weiter"]');
    await z(seite, () => window.__spiel.simuliere(0.5));
    const t3 = await z(seite, () => {
      const s = window.__spiel, n = s.erweiterungen.tasche.netz, V = s.figur.hand.position.constructor;
      const h = new V(), r = new V(), l = new V();
      s.figur.wurzel.updateMatrixWorld(true);
      s.figur.hand.getWorldPosition(h); s.figur.rumpf.getWorldPosition(r); s.figur.handLinks.getWorldPosition(l);
      const fx = Math.sin(s.f.gier), fz = Math.cos(s.f.gier);
      return { netz: !!n && n.parent === s.figur.hand && n.visible, fackelLinks: s.fackel.gruppe.parent === s.figur.handLinks, vorn: (h.x - r.x) * fx + (h.z - r.z) * fz, offen: !s.ui.menueOffen, linksHoch: l.y - s.f.pos.y };
    });
    pruefe('Der Krug liegt sichtbar in der rechten Hand, der Arm trägt ihn vor dem Körper; die Fackel brennt in der linken', t3.netz && t3.fackelLinks && t3.vorn > 0.12 && t3.offen, `Hand ${f2(t3.vorn)} m vor dem Rumpf, linke Hand ${f2(t3.linksHoch)} m hoch`);
    await z(seite, () => { const s = window.__spiel; s.ui.setzeFackel(s.fackel.setze(false)); s.kam.zustand.gier = s.f.gier + 2.2; s.kam.zustand.neigung = -0.05; });
    await warte(400); await seite.screenshot({ path: `${AUFNAHMEN}/m1-01-krug.png` });

    // Gegenstand in der Hand öffnet Aktionen: Brot essen, Holzscheit: Feuer anlegen
    const t4 = await z(seite, () => {
      const s = window.__spiel, T = s.erweiterungen.tasche, aus = {};
      s.setzeFigur(-40, 40, 0); s.simuliere(0.2);
      s.inventar.nimm('brot'); T.nimmInHand('brot'); s.simuliere(0.3);
      aus.essen = s.interaktion.angebote.map((t) => s.interaktion.beschrifte(t));
      const idx = s.interaktion.angebote.findIndex((t) => t.art === 'handessen');
      s.interaktion.waehle(idx);
      for (let t = 0; t < 4 && s.interaktion.aktiv; t += 1 / 60) s.simuliere(1 / 60);
      s.simuliere(0.2);
      aus.brot = s.inventar.zustand.sachen.brot || 0; aus.satt = s.erweiterungen.auftraege.zustand.satt; aus.hand = T.zustand.hand;
      s.inventar.nimm('holzscheit'); T.nimmInHand('holzscheit'); s.simuliere(0.3);
      aus.feuer = s.interaktion.angebote.map((t) => s.interaktion.beschrifte(t));
      return aus;
    });
    pruefe('Brot in der Hand: Der Aktionsknopf bietet „Brot essen“; danach ist es gegessen und die Hand leer', t4.essen.includes('Brot essen') && t4.brot === 0 && t4.satt > 0 && t4.hand === null, `${t4.essen.join(', ')}; satt ${f2(t4.satt)} s`);
    pruefe('Holzscheit in der Hand: „Feuer anlegen“ erscheint am Aktionsknopf', t4.feuer.includes('Feuer anlegen'), t4.feuer.join(', '));

    // Trinken am Teich
    const t5 = await z(seite, () => {
      const s = window.__spiel, T = s.erweiterungen.tasche, g = s.gelaende, P = s.WELT.teiche[0];
      T.leereHand();
      // vom Teich nach Osten: der letzte trockene Punkt am Ufer
      let x = P.x;
      while (x < P.x + P.radius + 10 && g.wassertiefe(x, P.z) > 0) x += 0.2;
      s.setzeFigur(x + 0.5, P.z, -Math.PI / 2); s.simuliere(0.3);
      s.f.ausdauer = 30;
      const angebote = s.interaktion.angebote.map((t) => s.interaktion.beschrifte(t));
      const idx = s.interaktion.angebote.findIndex((t) => t.art === 'trinken');
      s.interaktion.waehle(idx);
      let kniet = 0;
      for (let t = 0; t < 6 && s.interaktion.aktiv; t += 1 / 60) { s.simuliere(1 / 60); kniet = Math.max(kniet, s.f.pos.y + s.figur.masse.huefte - s.figur.rumpf.getWorldPosition(new (s.figur.hand.position.constructor)()).y); }
      return { angebote, ausdauer: s.f.ausdauer, aktiv: s.interaktion.aktiv, kniet };
    });
    pruefe('Am Teichufer: „Wasser trinken“; die Figur kniet, schöpft mit dem Becher, die Ausdauer steigt', t5.angebote.includes('Wasser trinken') && t5.ausdauer > 55 && !t5.aktiv && t5.kniet > 0.2, `${t5.angebote.join(', ')}; Ausdauer ${f2(t5.ausdauer)}, Becken ${f2(t5.kniet)} m tiefer`);

    console.log('\n— Aktionsknopf, Auswahlleiste, Aktionsregister —');
    const a1 = await z(seite, () => {
      const s = window.__spiel, b = s.bewohner.liste.find((q) => q.id === 'alte');
      s.setzeFigur(b.pos.x - 1.2, b.pos.z - 0.3, 1.3); s.simuliere(0.3);
      const k = document.querySelector('#k-aktion'), leiste = [...document.querySelectorAll('#k-auswahl button')];
      return { text: k.textContent, sym: k.style.getPropertyValue('--sym'), leiste: leiste.map((x) => x.textContent), symLeiste: leiste.map((x) => x.style.getPropertyValue('--sym')), aktionen: s.interaktion.aktionen.map((a) => a.id) };
    });
    pruefe('Bei einer Bewohnerin: Knopf „Ansprechen“ mit Sprechblase, Leiste mit „Hand schütteln“ und „Umarmen“ (Tasten 1, 2)', /^Ansprechen/.test(a1.text) && /sprechen/.test(a1.sym) && a1.leiste.length === 2 && /Hand schütteln \(1\)/.test(a1.leiste[0]) && /Umarmen \(2\)/.test(a1.leiste[1]) && /handschlag/.test(a1.symLeiste[0]), `${a1.text} | ${a1.leiste.join(' | ')}`);
    pruefe('Aktionsregister: nur friedliche Aktionen eingetragen', a1.aktionen.join(',') === 'handschlag,umarmen', a1.aktionen.join(', '));
    // Umarmen vor dem Kennenlernen: abgelehnt; Taste 1: Hand schütteln
    await seite.keyboard.press('Digit2');
    await z(seite, () => { const s = window.__spiel; for (let t = 0; t < 4 && s.interaktion.aktiv; t += 1 / 60) s.simuliere(1 / 60); });
    const a2 = await z(seite, () => ({ satz: window.__spiel.bewohner.sprech.text, umarmt: Object.keys(window.__spiel.erweiterungen.aktionen.zustand.umarmt) }));
    pruefe('Umarmen, bevor man sich kennt: Mechthild lehnt freundlich ab', a2.umarmt.length === 0 && /kennen|weit/.test(a2.satz), a2.satz);
    await z(seite, () => window.__spiel.simuliere(0.4));
    await seite.keyboard.press('Digit1');
    const a3 = await z(seite, () => {
      const s = window.__spiel, b = s.bewohner.liste.find((q) => q.id === 'alte'), aus = { arten: [], abstand: Infinity, armZ: 0 };
      const V = s.figur.hand.position.constructor, h = new V(), bh = new V();
      for (let t = 0; t < 5 && s.interaktion.aktiv; t += 1 / 60) {
        s.simuliere(1 / 60);
        if (!aus.arten.includes(s.interaktion.zustand.ablauf)) aus.arten.push(s.interaktion.zustand.ablauf);
        if (s.interaktion.zustand.phase === 'schuetteln' && s.interaktion.zustand.t > 0.6 && s.interaktion.zustand.t < 1.2) {
          s.figur.wurzel.updateMatrixWorld(true); b.modell.wurzel.updateMatrixWorld(true);
          s.figur.hand.getWorldPosition(h); b.modell.arme[0].localToWorld(bh.set(0, -0.535, 0));
          aus.abstand = Math.min(aus.abstand, h.distanceTo(bh)); aus.armZ = Math.max(aus.armZ, Math.abs(b.modell.arme[0].rotation.x));
        }
      }
      return { ...aus, satz: s.bewohner.sprech.text, bekannt: !!s.erweiterungen.aktionen.zustand.bekannt.alte, meldung: [...document.querySelectorAll('.meldung')].map((m) => m.textContent).join(' | ') };
    });
    pruefe('Taste 1: Hand schütteln als Bewegung, die Hände treffen sich; danach kennt man sich', a3.arten.includes('aktion:handschlag') && a3.abstand < 0.12 && a3.armZ > 0.4 && a3.bekannt && /kennengelernt/.test(a3.meldung), `Hände ${f2(a3.abstand)} m auseinander; „${a3.satz}“`);
    const a4 = await z(seite, () => {
      const s = window.__spiel, vorher = s.inventar.zustand.sachen.apfel || 0;
      s.simuliere(0.4);
      const idx = s.interaktion.angebote.findIndex((t) => t.art === 'aktion:umarmen');
      s.interaktion.waehle(idx);
      let arme = 0;
      for (let t = 0; t < 5 && s.interaktion.aktiv; t += 1 / 60) { s.simuliere(1 / 60); const b = s.bewohner.liste.find((q) => q.id === 'alte'); arme = Math.max(arme, Math.abs(b.modell.arme[1].rotation.x)); }
      s.simuliere(0.2);
      return { apfel: (s.inventar.zustand.sachen.apfel || 0) - vorher, arme, satz: s.bewohner.sprech.text, umarmt: !!s.erweiterungen.aktionen.zustand.umarmt.alte };
    });
    pruefe('Danach nimmt Mechthild die Umarmung an (beide Arme), und sie gibt einen Apfel mit', a4.umarmt && a4.arme > 0.6 && a4.apfel === 1, `„${a4.satz}“`);
    const a5 = await z(seite, () => {
      const s = window.__spiel, b = s.bewohner.liste.find((q) => q.id === 'baeuerin1');
      s.setzeFigur(b.pos.x - 1, b.pos.z, Math.PI / 2); s.simuliere(0.2);
      const idx = s.interaktion.angebote.findIndex((t) => t.art === 'aktion:umarmen');
      if (idx < 0) return { idx };
      s.interaktion.waehle(idx);
      for (let t = 0; t < 5 && s.interaktion.aktiv; t += 1 / 60) s.simuliere(1 / 60);
      return { idx, satz: s.bewohner.sprech.text, umarmt: !!s.erweiterungen.aktionen.zustand.umarmt.baeuerin1 };
    });
    pruefe('Gertrud lässt sich nicht umarmen und sagt es', a5.idx > 0 && !a5.umarmt && /Was fällt Euch ein/.test(a5.satz || ''), a5.satz);

    // Truhe und Bett nicht durch die Hauswand
    const w1 = await z(seite, () => {
      const s = window.__spiel, d = s.dorf, aus = [];
      for (const t of d.ziele) {
        if (t.art !== 'truhe' && t.art !== 'bett') continue;
        const g = d.innen(t.x, t.z);
        if (!g) continue;
        const l = d.lokal(g, t.x, t.z);
        // auf die nächste Wand zu, dann 0,3 m hinter die Wand nach draußen
        const ax = g.ix - Math.abs(l.x), az = g.iz - Math.abs(l.z);
        const lx = ax < az ? Math.sign(l.x) * (g.ix + g.w + 0.3) : l.x, lz = ax < az ? l.z : Math.sign(l.z) * (g.iz + g.w + 0.3);
        const p = d.welt(g, lx, lz);
        if (s.physik.blockiert(p.x, p.z, s.gelaende.hoehe(p.x, p.z), 0.25) || Math.hypot(p.x - t.x, p.z - t.z) > (t.r || 1.25) + 0.2) continue;
        s.setzeFigur(p.x, p.z, Math.atan2(t.x - p.x, t.z - p.z)); s.simuliere(0.15);
        aus.push({ id: t.id, abstand: Math.hypot(p.x - t.x, p.z - t.z), draussen: !d.innen(s.f.pos.x, s.f.pos.z), angeboten: s.interaktion.angebote.includes(t) });
      }
      return aus;
    });
    const durchWand = w1.filter((q) => q.draussen && q.angeboten);
    pruefe('Truhe und Bett lassen sich nicht mehr von außen durch die Hauswand anwählen', w1.length > 0 && durchWand.length === 0, `${w1.length} Stellen geprüft${durchWand.length ? `, durch die Wand: ${durchWand.map((q) => q.id).join(', ')}` : ''}`);

    console.log('\n— Zoom —');
    const zm = await z(seite, () => {
      const s = window.__spiel, k = s.kam, aus = {};
      s.setzeFigur(-40, 40, 0); k.zustand.modus = 'schulter'; k.zustand.gier = 0; k.setzeZoom(1);
      s.simuliere(0.1); for (let i = 0; i < 60; i++) k.aktualisiere(1 / 30, s.f, s.figur.masse.groesse, s.figur.masse.augen, null);
      const ab = () => Math.hypot(k.kamera.position.x - s.f.pos.x, k.kamera.position.z - s.f.pos.z);
      aus.normal = ab(); aus.fovNormal = k.kamera.fov;
      k.setzeZoom(0.55); for (let i = 0; i < 90; i++) k.aktualisiere(1 / 30, s.f, s.figur.masse.groesse, s.figur.masse.augen, null);
      aus.weg = ab();
      k.setzeZoom(1.7); for (let i = 0; i < 90; i++) k.aktualisiere(1 / 30, s.f, s.figur.masse.groesse, s.figur.masse.augen, null);
      aus.heran = ab(); aus.fernHeran = k.zustand.fern;
      k.setzeZoom(4.5); for (let i = 0; i < 120; i++) k.aktualisiere(1 / 30, s.f, s.figur.masse.groesse, s.figur.masse.augen, null);
      aus.fern = ab(); aus.fov = k.kamera.fov; aus.fernblick = k.zustand.fernblick; aus.hoehe = k.kamera.position.y - s.f.pos.y;
      return aus;
    });
    pruefe('Zoom: weiter weg (bis ~5,6 m), heran (bis 1,8 m), dann Fernblick aus Augenhöhe mit engem Bildwinkel', zm.weg > zm.normal + 2 && zm.heran < zm.normal - 1 && zm.fernHeran < 0.05 && zm.fernblick && zm.fern < 0.3 && zm.fov < 30 && zm.hoehe > 1.5, `Abstand ${f2(zm.normal)} → weg ${f2(zm.weg)}, heran ${f2(zm.heran)}, fern ${f2(zm.fern)} m; Bildwinkel ${f2(zm.fovNormal)}° → ${f2(zm.fov)}°`);
    await seite.mouse.move(600, 400);
    await z(seite, () => window.__spiel.kam.setzeZoom(1));
    await seite.mouse.wheel(0, -400);
    const rad = await bis(seite, () => window.__spiel.kam.zustand.zoom > 1.5);
    await seite.mouse.wheel(0, 900);
    const rad2 = await bis(seite, () => window.__spiel.kam.zustand.zoom < 0.8);
    pruefe('Mausrad zoomt heran und weg', rad && rad2, f2(await z(seite, () => window.__spiel.kam.zustand.zoom)));
    await seite.mouse.wheel(0, -2400); await warte(1200);
    const kopf = await z(seite, () => ({ kopf: window.__spiel.figur.kopf.visible, fern: window.__spiel.kam.zustand.fernblick }));
    pruefe('Im Fernblick verdeckt die Figur nichts (Kopf ausgeblendet wie in der Ego-Sicht)', kopf.fern && !kopf.kopf);
    await seite.screenshot({ path: `${AUFNAHMEN}/m1-02-fernblick.png` });
    await z(seite, () => window.__spiel.kam.setzeZoom(1));
    const normal = await bis(seite, () => window.__spiel.figur.kopf.visible && !window.__spiel.kam.zustand.fernblick, null, 4000);
    pruefe('Zurück auf Normalsicht: Kopf wieder sichtbar', normal, await z(seite, () => { const k = window.__spiel.kam.zustand; return `Zoom ${k.zoom}/${k.zoomIst.toFixed(2)}, fern ${k.fern.toFixed(2)}, ${k.modus}, Kopf ${window.__spiel.figur.kopf.visible}`; }));

    console.log('\n— Figurbezogene Steuerung, Kamera folgt —');
    const st = await z(seite, () => {
      const s = window.__spiel, aus = {};
      s.aktion('einstellung', { name: 'figursteuerung', wert: true });
      s.setzeFigur(-40, 40, 0); s.kam.zustand.modus = 'schulter'; s.kam.zustand.gier = 0; s.simuliere(0.3);
      const p0 = s.f.pos.clone(), g0 = s.f.gier;
      s.simuliere(1, { x: 1, y: 0 });
      aus.drehung = s.f.gier - g0; aus.wegDrehen = Math.hypot(s.f.pos.x - p0.x, s.f.pos.z - p0.z);
      const g1 = s.f.gier, p1 = s.f.pos.clone();
      s.simuliere(1.5, { x: 0, y: 1 });
      const dx = s.f.pos.x - p1.x, dz = s.f.pos.z - p1.z;
      aus.vorwaerts = dx * Math.sin(g1) + dz * Math.cos(g1); aus.seitlich = Math.abs(dx * Math.cos(g1) - dz * Math.sin(g1));
      s.simuliere(1, {});
      const g2 = s.f.gier, p2 = s.f.pos.clone();
      let vMax = 0;
      s.simuliere(1.5, { x: 0, y: -1 }, (f) => { vMax = Math.max(vMax, f.tempo); });
      const ex = s.f.pos.x - p2.x, ez = s.f.pos.z - p2.z;
      aus.rueck = ex * Math.sin(g2) + ez * Math.cos(g2); aus.blickGleich = Math.abs(s.f.gier - g2); aus.vMax = vMax;
      // die Kamera schwenkt gedämpft hinter die Figur
      s.kam.zustand.gier = s.f.gier + 1.2;
      return aus;
    });
    await warte(2600);
    const kamNach = await z(seite, () => { const s = window.__spiel; let d = s.kam.zustand.gier - s.f.gier; d = Math.atan2(Math.sin(d), Math.cos(d)); return d; });
    pruefe('Figurbezogen: Stick rechts dreht die Figur auf der Stelle nach rechts', st.drehung < -1 && st.wegDrehen < 0.5, `${f2(st.drehung)} rad, ${f2(st.wegDrehen)} m`);
    pruefe('Figurbezogen: Stick hoch geht in Blickrichtung der Figur', st.vorwaerts > 4 && st.seitlich < 0.3, `${f2(st.vorwaerts)} m`);
    pruefe('Figurbezogen: Stick runter geht rückwärts, die Figur behält die Blickrichtung (langsam)', st.rueck < -1.2 && st.blickGleich < 0.01 && st.vMax < 1.9, `${f2(st.rueck)} m, höchstens ${f2(st.vMax)} m/s`);
    pruefe('Figurbezogen: Die Kamera schwenkt gedämpft hinter die Figur', Math.abs(kamNach) < 0.35, `Abweichung ${f2(kamNach)} rad`);

    const pr = await z(seite, () => {
      const s = window.__spiel, pz = s.pferd.zustand, aus = {};
      s.setzePferd(-40, 40, 0, true); s.simuliere(0.5);
      const p0 = pz.pos.clone(), g0 = pz.gier;
      s.simuliere(2.5, { x: 0, y: -1 });
      aus.rueck = (pz.pos.x - p0.x) * Math.sin(g0) + (pz.pos.z - p0.z) * Math.cos(g0); aus.rueckBlick = Math.abs(pz.gier - g0);
      s.simuliere(1, {});
      const g1 = pz.gier;
      s.simuliere(3, { x: 1, y: 0.75 });
      aus.lenkt = pz.gier - g1; aus.tempo = pz.tempo;
      s.setzePferd(60, 60, 0, false);
      return aus;
    });
    pruefe('Figurbezogen zu Pferd: Stick runter, das Pferd tritt langsam zurück', pr.rueck < -0.6 && pr.rueck > -2.5 && pr.rueckBlick < 0.05, `${f2(pr.rueck)} m`);
    pruefe('Figurbezogen zu Pferd: Stick vorn rechts lenkt im Bogen nach rechts', pr.lenkt < -0.5 && pr.tempo > 0.5, `${f2(pr.lenkt)} rad bei ${f2(pr.tempo)} m/s`);

    // Kamera folgt der Blickrichtung (kamerabezogene Steuerung): keine Rückkopplung bei schräg gehaltenem Stick
    await z(seite, () => { const s = window.__spiel; s.aktion('einstellung', { name: 'figursteuerung', wert: false }); s.aktion('einstellung', { name: 'kamerafolgt', wert: true }); s.setzeFigur(-40, 40, 0); s.kam.zustand.gier = 0; });
    const kf = await seite.evaluate(async () => {
      const s = window.__spiel, e = s.eingabe.zustand;
      // (Stick 20° rechts der Blickrichtung, über die echte Eingabe: Die Kamera folgt im Bildtakt)
      const lies = s.eingabe.lies;
      s.eingabe.lies = () => { const z2 = lies(); z2.x = Math.sin(0.35); z2.y = Math.cos(0.35); return z2; };
      await new Promise((r) => setTimeout(r, 1200));
      const g1 = s.f.gier, k1 = s.kam.zustand.gier;
      await new Promise((r) => setTimeout(r, 4000));
      const aus = { figur: s.f.gier - g1, kamera: s.kam.zustand.gier - k1, folgt: s.folgeGewicht };
      s.eingabe.lies = lies; void e;
      return aus;
    });
    pruefe('„Kamera folgt der Blickrichtung“: Bei schräg gehaltenem Stick kreist die Figur nicht (keine Rückkopplung), die Kamera folgt', Math.abs(kf.figur) < 0.12 && Math.abs(kf.kamera) > 0.05, `Figur dreht ${f2(kf.figur)} rad in 4 s, Kamera ${f2(kf.kamera)} rad`);
    await seite.screenshot({ path: `${AUFNAHMEN}/m1-06-kamera-folgt-fuss.png` });
    const kfp = await seite.evaluate(async () => {
      const s = window.__spiel, lies = s.eingabe.lies;
      s.setzePferd(-40, 40, 0, true); s.kam.zustand.gier = 0;
      s.eingabe.lies = () => { const z2 = lies(); z2.x = Math.sin(0.35); z2.y = Math.cos(0.35); return z2; };
      // (das Pferd lenkt erst ein: 20° rechts; danach darf es nicht weiter drehen. Wie lange das Einlenken in
      // Echtzeit dauert, hängt von der Bildrate des Testbrowsers ab: warten, bis es nicht mehr dreht, höchstens 25 s)
      await new Promise((r) => setTimeout(r, 3000));
      for (let t0 = performance.now(), alt = s.pferd.zustand.gier; performance.now() - t0 < 25000;) {
        await new Promise((r) => setTimeout(r, 800));
        const g = s.pferd.zustand.gier;
        if (Math.abs(g - alt) < 0.005) break;
        alt = g;
      }
      const g1 = s.pferd.zustand.gier, k1 = s.kam.zustand.gier;
      await new Promise((r) => setTimeout(r, 2500));
      const aus = { pferd: s.pferd.zustand.gier - g1, kamera: s.kam.zustand.gier - k1, gesamt: s.pferd.zustand.gier };
      s.eingabe.lies = lies;
      return aus;
    });
    await seite.screenshot({ path: `${AUFNAHMEN}/m1-07-kamera-folgt-pferd.png` });
    await z(seite, () => { const s = window.__spiel; s.setzePferd(60, 60, 0, false); s.aktion('einstellung', { name: 'kamerafolgt', wert: false }); });
    const kamPferd = await z(seite, () => window.__spiel.kam.zustand.gier);
    pruefe('„Kamera folgt der Blickrichtung“ zu Pferd: Das Pferd lenkt auf die Stickrichtung ein und bleibt dort (keine Rückkopplung), die Kamera folgt', Math.abs(kfp.pferd) < 0.04 && Math.abs(kfp.gesamt + 0.35) < 0.06 && Math.abs(kamPferd + 0.35) < 0.08, `Pferd zuletzt ${f2(kfp.pferd)} rad, insgesamt ${f2(kfp.gesamt)} rad, Kamera ${f2(kamPferd)} rad`);

    console.log('\n— Zeit, Wetter und Ruf (Testhilfe), Kodex —');
    await seite.keyboard.press('KeyM');
    pruefe('Hauptmenü: Punkt „Zeit, Wetter und Ruf (Testhilfe)“', await z(seite, () => !!document.querySelector('button[data-s="zeitwetter"]')));
    await seite.click('button[data-s="zeitwetter"]');
    const vor = await z(seite, () => ({ uhr: window.__spiel.tageslauf.werte.uhr, js: window.__spiel.jahr.werte.jahreszeit }));
    await seite.click('button[data-a="tzJahreszeit"][data-w="winter"]');
    const zw1 = await z(seite, () => ({ js: window.__spiel.jahr.werte.jahreszeit, uhr: window.__spiel.tageslauf.werte.uhr, schnee: window.__spiel.wetter.zustand.schneedecke, wetter: [...document.querySelectorAll('button[data-a="tzWetter"]')].map((b) => b.dataset.w) }));
    pruefe('Winter wählen: sofort Winter mit Schnee, die Uhrzeit bleibt; Schnee steht nur im Winter zur Wahl', zw1.js === 'winter' && Math.abs(zw1.uhr - vor.uhr) < 0.05 && zw1.schnee > 0.5 && zw1.wetter.includes('schnee') && !zw1.wetter.includes('regen'), `${vor.js} → ${zw1.js}, ${f2(vor.uhr)} → ${f2(zw1.uhr)} Uhr; Wetter: ${zw1.wetter.join(', ')}`);
    await seite.click('button[data-a="tzUhr"][data-w="23"]');
    const zw2 = await z(seite, () => ({ js: window.__spiel.jahr.werte.jahreszeit, uhr: window.__spiel.tageslauf.werte.uhr }));
    pruefe('Nacht wählen: 23 Uhr, die Jahreszeit bleibt', zw2.js === 'winter' && Math.abs(zw2.uhr - 23) < 0.05, `${zw2.js}, ${f2(zw2.uhr)} Uhr`);
    await seite.click('button[data-a="jahreszeitWeiter"]');
    const zw3 = await z(seite, () => ({ js: window.__spiel.jahr.werte.jahreszeit, uhr: window.__spiel.tageslauf.werte.uhr, raffer: window.__spiel.tageslauf.imZeitraffer, wetter: [...document.querySelectorAll('button[data-a="tzWetter"]')].map((b) => b.dataset.w) }));
    pruefe('„Zur nächsten Jahreszeit“: Frühling, ohne Zeitraffer und ohne die Uhrzeit zu verstellen', zw3.js === 'fruehling' && Math.abs(zw3.uhr - 23) < 0.05 && !zw3.raffer && !zw3.wetter.includes('schnee'), `${zw3.js}, ${f2(zw3.uhr)} Uhr`);
    await seite.click('button[data-a="tzJahreszeit"][data-w="sommer"]'); await seite.click('button[data-a="tzUhr"][data-w="12"]'); await seite.click('button[data-a="tzWetter"][data-w="regen"]');
    const zw4 = await z(seite, () => ({ js: window.__spiel.jahr.werte.jahreszeit, uhr: window.__spiel.tageslauf.werte.uhr, art: window.__spiel.wetter.zustand.art, regen: window.__spiel.wetter.zustand.regen, fest: window.__spiel.wetter.zustand.fest }));
    pruefe('Mittag im Sommer, Regen: sofort', zw4.js === 'sommer' && Math.abs(zw4.uhr - 12) < 0.05 && zw4.art === 'regen' && zw4.regen > 0.6 && zw4.fest === 'regen', `${zw4.js}, ${f2(zw4.uhr)} Uhr, ${zw4.art} (${f2(zw4.regen)})`);
    await seite.click('button[data-a="tzWetter"][data-w="auto"]');
    const ruf = await z(seite, () => {
      const el = document.querySelector('#e-tzRuf'), s = window.__spiel;
      el.value = String(el.min); el.dispatchEvent(new Event('change', { bubbles: true }));
      const tief = { ruf: s.erweiterungen.auftraege.zustand.ruf, stufe: s.erweiterungen.auftraege.rufStufe().id, text: document.querySelector('#tz-ruf-stufe').textContent };
      el.value = String(el.max); el.dispatchEvent(new Event('change', { bubbles: true }));
      const hoch = { ruf: s.erweiterungen.auftraege.zustand.ruf, stufe: s.erweiterungen.auftraege.rufStufe().id };
      el.value = '0'; el.dispatchEvent(new Event('change', { bubbles: true }));
      return { tief, hoch, gespeichert: 'tzRuf' in s.einstellungen, min: el.min, max: el.max };
    });
    // (Etappe M7: Skala −10 … +10; die äußersten Stufen heißen jetzt „verhasst“ und „hochgeachtet“)
    pruefe('Ruf-Testwerkzeug: Der Ruf lässt sich auf jeden Wert setzen (alle Stufen)', ruf.tief.stufe === 'verhasst' && ruf.tief.ruf === Number(ruf.min) && ruf.hoch.stufe === 'hochgeachtet' && ruf.hoch.ruf === Number(ruf.max) && !ruf.gespeichert, `${ruf.min} („${ruf.tief.text}“) bis ${ruf.max}`);
    await seite.screenshot({ path: `${AUFNAHMEN}/m1-03-zeitwetter.png` });
    // Kodex: Erklärung beim ersten Öffnen, danach nicht mehr
    await seite.click('button[data-a="weiter"]');
    await seite.keyboard.press('KeyK');
    const ko1 = await z(seite, () => ({ seite: window.__spiel.ui.seite, text: (document.querySelector('#kodex-erklaerung') || {}).textContent || '' }));
    await seite.click('#kodex-erklaerung button');
    const ko2 = await z(seite, () => !document.querySelector('#kodex-erklaerung'));
    await seite.keyboard.press('KeyK'); await seite.keyboard.press('KeyK');
    const ko3 = await z(seite, () => window.__spiel.ui.seite === 'kodex' && !document.querySelector('#kodex-erklaerung'));
    pruefe('Kodex: Beim ersten Öffnen eine kurze Erklärung (freiwillig, entdecken, nichts abgefragt), danach nicht mehr', ko1.seite === 'kodex' && /freiwilliges Nachschlagewerk/.test(ko1.text) && /abgefragt/.test(ko1.text) && ko2 && ko3, ko1.text.slice(0, 70));
    await seite.keyboard.press('KeyK');

    console.log('\n— Spielstand —');
    const sp = await z(seite, () => {
      const s = window.__spiel, T = s.erweiterungen.tasche;
      s.inventar.nimm('krug'); T.nimmInHand('krug'); s.tageslauf.setzeJahresanteil(0.95); s.zeitSprung();
      const code = s.speicher.exportiere(s.standDaten());
      s.neuesSpiel();
      const neu = { hand: T.zustand.hand, becher: s.inventar.zustand.sachen.becher || 0, bekannt: Object.keys(s.erweiterungen.aktionen.zustand.bekannt).length };
      s.wendeStandAn(s.speicher.importiere(code));
      return { neu, hand: T.zustand.hand, js: s.jahr.werte.jahreszeit, bekannt: Object.keys(s.erweiterungen.aktionen.zustand.bekannt), becher: s.inventar.zustand.sachen.becher };
    });
    pruefe('Spielstand: Gegenstand in der Hand, Bekanntschaften und die verschobene Jahreszeit bleiben erhalten', sp.hand === 'krug' && sp.js === 'winter' && sp.bekannt.includes('alte') && sp.becher === 1 && sp.neu.hand === null && sp.neu.bekannt === 0 && sp.neu.becher === 1, JSON.stringify(sp));

    const unerwartet = fehler.filter((t) => !/favicon/.test(t));
    pruefe('Keine Konsolenfehler (Tastatur und Maus)', unerwartet.length === 0, unerwartet.slice(0, 3).join(' | '));
    await browser.close();
  }

  // ================================================================== Touch (iPad)
  {
    const { browser, kontext, seite, fehler } = await oeffne({ touch: true, breite: 1180, hoehe: 820 });
    const cdp = await kontext.newCDPSession(seite);
    const touch = (type, punkte) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: punkte.map(([x, y, id]) => ({ x, y, id })) });
    console.log('\n— Startbildschirm (Touch) —');
    await seite.waitForSelector('#s-code:not(.versteckt)', { timeout: 60000 }).catch(() => {});
    await seite.tap('#s-code');
    const st1 = await z(seite, () => ({ seite: window.__spiel.ui.seite, start: getComputedStyle(document.querySelector('#start > .tafel')).visibility }));
    pruefe('Startbildschirm: Die Code-Seite deckt ihn ganz ab', st1.seite === 'code' && st1.start === 'hidden', st1.start);
    await seite.fill('#code-feld', 'MAX1.unsinn.abc');
    await seite.tap('button[data-a="codeEinlesen"]');
    const st2 = await z(seite, () => {
      const m = [...document.querySelectorAll('.meldung')].pop();
      if (!m) return { text: '' };
      m.style.pointerEvents = 'auto';
      const r = m.getBoundingClientRect(), oben = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
      m.style.pointerEvents = '';
      return { text: m.textContent, sichtbar: !!oben && m.contains(oben) };
    });
    pruefe('Startbildschirm: Fehler beim Einlesen eines Codes sind sichtbar', st2.sichtbar && /beschädigt|lesen|kein Spielstand/.test(st2.text), st2.text);
    await seite.tap('#menue-tafel button[data-s="zurueck"]');
    const st3 = await z(seite, () => ({ menue: window.__spiel.ui.menueOffen, start: getComputedStyle(document.querySelector('#start > .tafel')).visibility }));
    pruefe('Zurück zum Startbildschirm: wieder sichtbar', !st3.menue && st3.start === 'visible');
    await seite.tap('#s-neu'); await seite.tap('#b-start');
    await z(seite, () => { const s = window.__spiel; s.einstellungen.hinweise = false; s.ui.verbergeHinweis(); s.pferd.verhalten.zustand.an = false; s.setzePferd(60, 60, 0, false); s.qualitaet.setzeModus('niedrig'); });

    console.log('\n— Knöpfe bei gehaltenem Stick (Touch) —');
    const sr = await z(seite, () => { const r = document.querySelector('#stick').getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; });
    const mitte = async (sel) => z(seite, (q) => { const r = document.querySelector(q).getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; }, sel);
    await touch('touchStart', [[sr.x, sr.y - 30, 1]]);
    await touch('touchMove', [[sr.x, sr.y - 50, 1]]);
    const m = await mitte('#k-menue');
    await touch('touchStart', [[sr.x, sr.y - 50, 1], [m[0], m[1], 2]]);
    await touch('touchEnd', [[sr.x, sr.y - 50, 1]]);
    pruefe('Menü-Knopf reagiert, während ein Finger den Stick hält', await bis(seite, () => window.__spiel.ui.menueOffen && window.__spiel.spiel.pausiert, null, 3000));
    await touch('touchEnd', []);
    await z(seite, () => window.__spiel.aktion('weiter'));
    // Zeitraffer abbrechen bei gehaltenem Stick
    await z(seite, () => window.__spiel.aktion('rasten', 6));
    await bis(seite, () => window.__spiel.tageslauf.imZeitraffer && !document.querySelector('#zeitraffer').classList.contains('versteckt'), null, 3000);
    const ab = await mitte('#zr-abbrechen');
    await touch('touchStart', [[sr.x, sr.y - 30, 1]]);
    await touch('touchStart', [[sr.x, sr.y - 30, 1], [ab[0], ab[1], 2]]);
    await touch('touchEnd', [[sr.x, sr.y - 30, 1]]);
    pruefe('„Abbrechen“ im Zeitraffer reagiert, während ein Finger den Stick hält', await bis(seite, () => !window.__spiel.tageslauf.imZeitraffer, null, 3000));
    await touch('touchEnd', []);

    // Tasche mit gehaltenem Stick öffnen; Meldungen liegen über der Tafel
    const tk = await mitte('#k-tasche');
    await touch('touchStart', [[sr.x, sr.y - 30, 1]]);
    await touch('touchStart', [[sr.x, sr.y - 30, 1], [tk[0], tk[1], 2]]);
    await touch('touchEnd', [[sr.x, sr.y - 30, 1]]); await touch('touchEnd', []);
    pruefe('Knopf „Tasche“ reagiert bei gehaltenem Stick', await bis(seite, () => window.__spiel.ui.seite === 'tasche', null, 3000));
    await z(seite, () => window.__spiel.aktion('ablegen', 'becher'));
    const ml = await z(seite, () => {
      window.__spiel.ui.meldung('Probe über der Tafel', '', 4000);
      const el = [...document.querySelectorAll('.meldung')].pop();
      el.style.pointerEvents = 'auto';
      const r = el.getBoundingClientRect(), oben = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
      el.style.pointerEvents = '';
      const t = document.querySelector('#menue-tafel').getBoundingClientRect();
      return { sichtbar: el.contains(oben), ueberTafel: r.top < t.bottom && r.bottom > t.top, becher: [...document.querySelectorAll('.meldung')].some((q) => /Gürtel/.test(q.textContent)) };
    });
    pruefe('Bei offener Tasche sind Meldungen sichtbar (nicht hinter der Tafel); der Becher bleibt am Gürtel', ml.sichtbar && ml.becher, `überdeckt die Tafel: ${ml.ueberTafel}`);
    await seite.screenshot({ path: `${AUFNAHMEN}/m1-04-tasche.png` });
    await seite.tap('.tasche .kopf button[data-a="weiter"]');

    console.log('\n— Zoom mit zwei Fingern (Touch) —');
    const gierVor = await z(seite, () => { window.__spiel.kam.setzeZoom(1); window.__spiel.setzeFigur(-40, 40, 0); return window.__spiel.kam.zustand.gier; });
    const W = 1180, H = 820;
    await touch('touchStart', [[W / 2 - 40, H / 2, 3]]);
    await touch('touchStart', [[W / 2 - 40, H / 2, 3], [W / 2 + 40, H / 2, 4]]);
    for (let i = 1; i <= 6; i++) await touch('touchMove', [[W / 2 - 40 - i * 20, H / 2, 3], [W / 2 + 40 + i * 20, H / 2, 4]]);
    const zoomZwei = await z(seite, () => ({ zoom: window.__spiel.kam.zustand.zoom, gier: window.__spiel.kam.zustand.gier }));
    await touch('touchEnd', [[W / 2 + 160, H / 2, 4]]); await touch('touchEnd', []);
    // (Mega-Auftrag 2.3: Spreizen über die halbe Bildbreite verdoppelt den Faktor; vorher galt das Verhältnis der
    // Fingerabstände, hier 80 → 320 Bildpunkte, also Faktor 4. Erwartet jetzt 2^(240/590) ≈ 1,33)
    pruefe('Zwei Finger auseinander: heranzoomen, ohne die Kamera zu drehen', Math.abs(zoomZwei.zoom - Math.pow(2, 240 / (W * 0.5))) < 0.06 && Math.abs(zoomZwei.gier - gierVor) < 0.02, `Zoom ${f2(zoomZwei.zoom)}, Drehung ${f2(zoomZwei.gier - gierVor)} rad`);
    // Stick und Zoom zugleich: Die Figur läuft weiter
    const p0 = await z(seite, () => window.__spiel.f.pos.toArray());
    await touch('touchStart', [[sr.x, sr.y - 30, 1]]);
    await touch('touchMove', [[sr.x, sr.y - 55, 1]]);
    await touch('touchStart', [[sr.x, sr.y - 55, 1], [W / 2 - 150, H / 2, 3]]);
    await touch('touchStart', [[sr.x, sr.y - 55, 1], [W / 2 - 150, H / 2, 3], [W / 2 + 150, H / 2, 4]]);
    for (let i = 1; i <= 5; i++) await touch('touchMove', [[sr.x, sr.y - 55, 1], [W / 2 - 150 + i * 20, H / 2, 3], [W / 2 + 150 - i * 20, H / 2, 4]]);
    await warte(500);
    const gemeinsam = await z(seite, (p) => ({ weg: Math.hypot(window.__spiel.f.pos.x - p[0], window.__spiel.f.pos.z - p[2]), zoom: window.__spiel.kam.zustand.zoom }), p0);
    await touch('touchEnd', []);
    // (2.3: Kneifen um 200 Bildpunkte ergibt den Faktor 2^(−200/590) ≈ 0,79; vorher 100/300)
    pruefe('Stick und Zoom zugleich: Die Figur läuft, der Zoom geht zurück', gemeinsam.weg > 1 && gemeinsam.zoom < zoomZwei.zoom * 0.85, `${f2(gemeinsam.weg)} m, Zoom ${f2(zoomZwei.zoom)} → ${f2(gemeinsam.zoom)}`);
    await z(seite, () => window.__spiel.kam.setzeZoom(1));

    console.log('\n— Aktionsknopf und Leiste (Touch), Mühle, Fotomodus —');
    await z(seite, () => { const s = window.__spiel, b = s.bewohner.liste.find((q) => q.id === 'knecht'); s.setzeFigur(b.pos.x + 1.1, b.pos.z, -Math.PI / 2); b.haelt = 5; s.simuliere(0.3); });
    await warte(300);
    const leiste = await z(seite, () => [...document.querySelectorAll('#k-auswahl button')].map((b) => { const r = b.getBoundingClientRect(); return { t: b.textContent, h: r.height, b: r.width, oben: r.bottom <= document.querySelector('#k-aktion').getBoundingClientRect().top + 1 }; }));
    pruefe('Touch: Auswahlleiste über dem Aktionsknopf, ohne Tastenangaben, Knöpfe mindestens 44 Bildpunkte hoch', leiste.length === 2 && leiste.every((q) => q.h >= 44 && q.oben && !/\(\d\)/.test(q.t)), leiste.map((q) => `${q.t} ${f2(q.h)} px`).join(', '));
    await seite.screenshot({ path: `${AUFNAHMEN}/m1-05-leiste.png` });
    await seite.tap('#k-auswahl button[data-nr="1"]');
    pruefe('Antippen in der Leiste startet „Hand schütteln“', await bis(seite, () => window.__spiel.interaktion.zustand.ablauf === 'aktion:handschlag', null, 3000));
    await z(seite, () => { const s = window.__spiel; for (let t = 0; t < 5 && s.interaktion.aktiv; t += 1 / 60) s.simuliere(1 / 60); });

    // Mühle: Menü über dem Brett, Brett ruht in der Pause
    const mu = await z(seite, () => {
      const s = window.__spiel, M = s.erweiterungen.muehle;
      M.oeffne(); M.beginne(0);
      s.aktion('menue');
      const r = M.feld.querySelector('.brett').getBoundingClientRect(), oben = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
      const vorher = JSON.stringify(M.partie.feld), getippt = M.tippe(0);
      return { menueOben: !!oben && !!oben.closest('#menue'), getippt, gleich: JSON.stringify(M.partie.feld) === vorher };
    });
    pruefe('Mühle: Das Menü liegt über dem Brett, das Brett reagiert in der Pause nicht', mu.menueOben && !mu.getippt && mu.gleich);
    await z(seite, () => { const s = window.__spiel; s.aktion('weiter'); s.erweiterungen.muehle.schliesse(); });
    // Über das Spiel: Zurück bleibt beim Rollen sichtbar
    await z(seite, () => { window.__spiel.aktion('menue'); window.__spiel.ui.zeigeMenue('ueber'); });
    await warte(600);
    const ue = await z(seite, () => { const t = document.querySelector('#menue-tafel'); t.scrollTop = t.scrollHeight; const b = document.querySelector('#ueber-zurueck').getBoundingClientRect(); return { lang: t.scrollHeight > t.clientHeight * 2, sichtbar: b.top >= 0 && b.bottom <= innerHeight && b.height >= 44 }; });
    pruefe('„Über das Spiel“: Der Knopf „Zurück“ bleibt am Seitenende oben sichtbar', ue.sichtbar, `Seite ${ue.lang ? 'lang' : 'kurz'}`);
    await seite.tap('#ueber-zurueck');
    // Größe der Bedienelemente
    const gross = await z(seite, () => {
      const zuKlein = [];
      const pruefeSeite = (name) => { for (const b of document.querySelectorAll('#menue-tafel button, #menue-tafel select, #menue-tafel input[type=range]')) { const r = b.getBoundingClientRect(); if (r.width && r.height && (r.height < 44 || r.width < 44)) zuKlein.push(`${name}: ${b.textContent || b.id} ${Math.round(r.width)}×${Math.round(r.height)}`); } };
      const s = window.__spiel;
      for (const n of ['haupt', 'einstellungen', 'tasche', 'zeitwetter', 'journal', 'kodex', 'code', 'zeit', 'steuerung']) { s.ui.zeigeMenue(n); pruefeSeite(n); }
      s.aktion('weiter');
      for (const b of document.querySelectorAll('#hud button')) { const r = b.getBoundingClientRect(); if (r.width && r.height && (r.height < 44 || r.width < 44) && !b.closest('#muehle')) zuKlein.push(`HUD: ${b.textContent} ${Math.round(r.width)}×${Math.round(r.height)}`); }
      return zuKlein;
    });
    pruefe('Bedienelemente im Spielbild und in den Menüs sind mindestens 44 Bildpunkte groß', gross.length === 0, gross.slice(0, 4).join('; '));
    // Fotomodus: M beendet ihn
    await z(seite, () => window.__spiel.aktion('fotomodus'));
    await seite.keyboard.press('KeyM');
    pruefe('Fotomodus: Taste M beendet ihn, statt ein unsichtbares Menü zu öffnen', await z(seite, () => !window.__spiel.erweiterungen.fotomodus.an && !window.__spiel.ui.menueOffen));

    console.log('\n— Anbindebalken —');
    const an = await z(seite, () => {
      const s = window.__spiel, R = s.erweiterungen.pferdruf, b = R.balken[0], aus = {};
      // Pferd am Standplatz angebunden; die Figur jenseits des Balkens
      s.setzePferd(b.platz.x, b.platz.z, Math.atan2(-b.nx, -b.nz), false); R.binde(b); s.simuliere(0.3);
      s.setzeFigur(b.x - b.nx * 1.1, b.z - b.nz * 1.1, Math.atan2(b.nx, b.nz)); s.simuliere(0.3);
      const jenseits = { auf: s.reiten.pruefeAufsitzen(), angebote: s.interaktion.angebote.map((t) => s.interaktion.beschrifte(t)), knopf: !document.querySelector('#k-pferd').classList.contains('versteckt') };
      // auf der Seite des Pferdes, am Knoten des Balkens
      s.setzeFigur(b.anker.x, b.anker.z, b.anker.gier); s.simuliere(0.3);
      const diesseits = { auf: s.reiten.pruefeAufsitzen(), angebote: s.interaktion.angebote.map((t) => s.interaktion.beschrifte(t)) };
      R.binde(null); s.setzePferd(60, 60, 0, false);
      return { jenseits, diesseits };
    });
    pruefe('Anbindebalken: Von der anderen Seite des Balkens erscheinen weder „Aufsitzen“ noch „Pferd losbinden“', !an.jenseits.auf.ok && !an.jenseits.knopf && !an.jenseits.angebote.some((t) => /Pferd/.test(t)), an.jenseits.angebote.join(', '));
    pruefe('Anbindebalken: Auf der Seite des Pferdes geht beides', an.diesseits.auf.ok && an.diesseits.angebote.some((t) => /losbinden/.test(t)), `${an.diesseits.angebote.join(', ')}; Aufsitzen ${JSON.stringify(an.diesseits.auf)}`);

    const unerwartet = fehler.filter((t) => !/favicon/.test(t));
    pruefe('Keine Konsolenfehler (Touch)', unerwartet.length === 0, unerwartet.slice(0, 3).join(' | '));
    await browser.close();
  }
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
