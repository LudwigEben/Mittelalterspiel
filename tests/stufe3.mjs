// Browsertest der Stufe 3 (Figurenbaukasten): Aussehen, Kleidung, Inventar, Gewicht und Ausrüstungswahl.
// Aufruf: npm run build && npm test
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
// Fortsetzungscode aus der Vorversion 0.2.1 (Format 2, ohne Aussehen und Inventar)
const VORVERSION = 'MAS2.eyJ2IjoyLCJzcGllbCI6IjAuMi4xIiwiemVpdHB1bmt0IjoxNzk3MzYwNDUyODYzLCJ3ZWx0IjoidWVidW5nc2dlbGFlbmRlIiwic3BpZWxlciI6eyJ4IjotMzMsInoiOjQ0LCJnaWVyIjowLjUsImF1c2RhdWVyIjo2MSwiYXVzZGF1ZXJNYXgiOjEwMCwiZmFja2VsIjp0cnVlfSwicGZlcmQiOnsidm9yaGFuZGVuIjp0cnVlLCJ4Ijo3MCwieiI6NDAsImdpZXIiOjAuNywiYXVmZ2VzZXNzZW4iOmZhbHNlLCJhdXNkYXVlciI6MzcsImF1c2RhdWVyTWF4IjoxMDAsImZlbGwiOiJyYXBwZSIsIm1hZWhuZSI6IndlaXNzIn0sImthbWVyYSI6eyJtb2R1cyI6InNjaHVsdGVyIiwiZ2llciI6MS45LCJuZWlndW5nIjotMC4xfSwiemVpdCI6eyJzdHVuZGVuIjozMC41fSwic3BpZWx6ZWl0IjowLjE1MDAwMDAwMDAwMDAwMDAyfQ.1ikzutp';

const server = await starteServer();
let abbruch = null;
try {
  let { browser, kontext, seite, fehler } = await oeffne({ breite: 1024, hoehe: 700 });
  // Regler und Auswahlfelder des Baukastens setzen
  const setze = async (werte) => { for (const [id, v] of Object.entries(werte)) await z(seite, ({ id, v }) => { const e = document.querySelector(`#b-${id}`); e.value = v; e.dispatchEvent(new Event(e.tagName === 'SELECT' ? 'change' : 'input', { bubbles: true })); }, { id, v }); };
  const vorschau = () => z(seite, () => { const b = window.__spiel.baukasten.zustand, f = b.figur; const farbe = (n) => { let c = null; f.wurzel.traverse((o) => { if (o.name === n && o.material) c = o.material.color.getHex(); }); return c; };
    let kopf = null; f.wurzel.traverse((o) => { if (o.name === 'kopf') { o.geometry.computeBoundingBox(); kopf = o.geometry.boundingBox.max.x; } });
    return { groesse: f.masse.groesse, schulter: f.masse.schulterBreite, teile: f.teile(), haut: farbe('kopf'), haar: farbe('haar-kappe'), kotte: farbe('brust'), kopfBreite: kopf, drehung: b.drehung, bilder: b.bilder, wert: document.querySelector('#b-groesse-wert').textContent, statur: document.querySelector('#b-statur-wert').textContent }; });

  // ======================= Figurenbaukasten =======================
  console.log('\n— Figurenbaukasten vor Spielbeginn —');
  await seite.click('#s-neu');
  const offen = await z(seite, () => { const b = document.querySelector('#baukasten'); const n = (id) => document.querySelectorAll(`#b-${id} option`).length; const g = document.querySelector('#b-groesse'); return { sichtbar: !b.classList.contains('versteckt'), laeuft: window.__spiel.spiel.laeuft, min: g.min, max: g.max, schritt: g.step, wahl: { haut: n('haut'), gesicht: n('gesicht'), haarfarbe: n('haarfarbe'), haarlaenge: n('haarlaenge'), haarstil: n('haarstil'), bart: n('bart') }, kleidung: document.querySelectorAll('[id^="b-kl-"]').length }; });
  pruefe('„Neues Spiel“ öffnet den Figurenbaukasten, das Spiel beginnt noch nicht', offen.sichtbar && !offen.laeuft);
  pruefe('Auswahl: Körpergröße 1,60 bis 1,95 m stufenlos, Statur, Hautton, Gesicht, Haarfarbe, Haarlänge, Haarstil, Bart', offen.min === '1.6' && offen.max === '1.95' && Number(offen.schritt) <= 0.01 && offen.wahl.haut >= 5 && offen.wahl.gesicht >= 4 && offen.wahl.haarfarbe >= 6 && offen.wahl.haarlaenge === 3 && offen.wahl.haarstil >= 3 && offen.wahl.bart >= 3, JSON.stringify(offen.wahl));
  pruefe('Kleidung: Kotte, Beinlinge, Schuhe, Gürtel, Überrock, Waffenrock mit Kreuz, Kapuze, Mantel', offen.kleidung === 8);
  await warte(300);
  const v0 = await vorschau();
  await seite.screenshot({ path: `${AUFNAHMEN}/60-baukasten.png` });
  pruefe('3D-Vorschau zeigt den Knappen in einfacher Kleidung mit Übungswaffe', v0.bilder >= 1 && Math.abs(v0.groesse - 1.78) < 0.001 && v0.teile.includes('uebungsschwert') && !v0.teile.includes('mantel') && !v0.teile.includes('helm'));
  await setze({ groesse: 1.6 }); const klein = await vorschau();
  await setze({ groesse: 1.95 }); const gross = await vorschau();
  await setze({ groesse: 1.73 }); const mitte = await vorschau();
  pruefe('Körpergröße wirkt stufenlos auf die Figur', Math.abs(klein.groesse - 1.6) < 0.001 && Math.abs(gross.groesse - 1.95) < 0.001 && Math.abs(mitte.groesse - 1.73) < 0.001 && /1,73 m/.test(mitte.wert), `${klein.wert} / ${mitte.wert} / ${gross.wert}`);
  await setze({ statur: 0 }); const duenn = await vorschau();
  await setze({ statur: 0.5 }); const kraeftig = await vorschau();
  await setze({ statur: 1 }); const dick = await vorschau();
  pruefe('Statur von dünn über kräftig bis korpulent', duenn.schulter < kraeftig.schulter && kraeftig.schulter < dick.schulter && dick.teile.includes('bauch') && !duenn.teile.includes('bauch') && duenn.statur === 'dünn' && dick.statur === 'korpulent', `Schulterbreite ${f2(duenn.schulter)} / ${f2(kraeftig.schulter)} / ${f2(dick.schulter)} m`);
  await setze({ haut: 'dunkel', haarfarbe: 'blond', gesicht: 'rund' }); const a1 = await vorschau();
  await setze({ haut: 'hell', haarfarbe: 'schwarz', gesicht: 'schmal' }); const a2 = await vorschau();
  pruefe('Hautton, Haarfarbe und Gesicht ändern die Figur', a1.haut !== a2.haut && a1.haar !== a2.haar && a1.kopfBreite > a2.kopfBreite * 1.08);
  await setze({ haarlaenge: 'lang', haarstil: 'gewellt', bart: 'vollbart' }); const h1 = await vorschau();
  await setze({ haarlaenge: 'kurz', haarstil: 'pony', bart: 'kinnbart' }); const h2 = await vorschau();
  await setze({ haarlaenge: 'mittel', haarstil: 'glatt', bart: 'ohne' }); const h3 = await vorschau();
  pruefe('Haarlänge, Haarstil und Bart (wahlweise)', h1.teile.includes('haar-lang') && h1.teile.includes('haar-welle') && h1.teile.includes('bart-voll') && h2.teile.includes('haar-pony') && !h2.teile.includes('haar-lang') && h2.teile.includes('bart-kinn') && h3.teile.includes('haar-lang') && !h3.teile.some((t) => t.startsWith('bart')));
  await setze({ 'kl-kotte': 'krapprot', 'kl-mantel': 'dunkelblau', 'kl-kapuze': 'gruen', 'kl-ueberrock': 'waugelb' }); const k1 = await vorschau();
  await setze({ 'kl-mantel': 'ohne', 'kl-kapuze': 'ohne', 'kl-ueberrock': 'ohne', 'kl-kotte': 'waidblau' }); const k2 = await vorschau();
  pruefe('Kleidung in zeitpassenden Farben: Mantel, Kapuze und Überrock an- und ablegbar', k1.teile.includes('mantel') && k1.teile.includes('kapuze') && k1.teile.includes('ueberrock') && k1.kotte === 0x9b3f2e && k2.kotte === 0x596f8c && !k2.teile.includes('mantel') && !k2.teile.includes('kapuze') && !k2.teile.includes('ueberrock'));
  // Drehbare Vorschau: mit der Maus ziehen
  const lw = await seite.locator('#b-leinwand').boundingBox();
  await seite.mouse.move(lw.x + lw.width / 2, lw.y + lw.height / 2); await seite.mouse.down(); await seite.mouse.move(lw.x + lw.width / 2 + 90, lw.y + lw.height / 2, { steps: 4 }); await seite.mouse.up();
  const gedreht = await vorschau();
  pruefe('Vorschau lässt sich drehen', Math.abs(gedreht.drehung - k2.drehung) > 0.8 && gedreht.bilder > k2.bilder, `${f2(gedreht.drehung - k2.drehung)} rad`);
  // Wahl für das Spiel
  await setze({ groesse: 1.92, statur: 0.75, haut: 'gebraeunt', gesicht: 'kantig', haarfarbe: 'rotblond', haarlaenge: 'lang', haarstil: 'gewellt', bart: 'schnurrbart', 'kl-kotte': 'gruen', 'kl-beinlinge': 'grauwolle', 'kl-mantel': 'krapprot' });
  await warte(200); await seite.screenshot({ path: `${AUFNAHMEN}/61-baukasten-gewaehlt.png` });
  await seite.click('#b-start');
  const spiel = await z(seite, () => { const s = window.__spiel, f = s.figur; s.einstellungen.hinweise = false; s.ui.verbergeHinweis(); s.pferd.verhalten.zustand.an = false; return { laeuft: s.spiel.laeuft, zu: document.querySelector('#baukasten').classList.contains('versteckt'), groesse: f.masse.groesse, config: s.CONFIG.figur.groesse, m: s.merkmale, teile: f.teile(), kleidung: s.inventar.zustand.kleidung, ausruestung: s.inventar.zustand.ausruestung, kg: s.f.lastKg, inSzene: !!f.wurzel.parent }; });
  pruefe('„Spiel beginnen“ übernimmt die gewählte Figur ins Spiel', spiel.laeuft && spiel.zu && Math.abs(spiel.groesse - 1.92) < 0.001 && Math.abs(spiel.config - 1.92) < 0.001 && spiel.m.haarfarbe === 'rotblond' && spiel.m.bart === 'schnurrbart' && spiel.teile.includes('mantel') && spiel.teile.includes('haar-welle') && spiel.kleidung.kotte === 'gruen' && spiel.inSzene);
  pruefe('Der Knappe beginnt mit einfacher Ausstattung (Kleidung und Übungswaffe)', spiel.ausruestung.length === 1 && spiel.ausruestung[0] === 'uebungsschwert' && spiel.kg > 4 && spiel.kg < 7, `${spiel.kg.toFixed(1)} kg`);
  await warte(500); await seite.screenshot({ path: `${AUFNAHMEN}/62-figur-im-spiel.png` });

  // ======================= Körpergröße im Spiel =======================
  console.log('\n— Die Figur im Spiel —');
  const koerper = await z(seite, () => {
    const s = window.__spiel, f = s.f, aus = {}; s.spiel.pausiert = true; s.setzePferd(60, 60, 0, false);
    const mess = (groesse) => {
      s.neuesSpiel({ merkmale: { groesse } }); s.setzePferd(60, 60, 0, false); s.pferd.verhalten.zustand.an = false;
      s.kam.zustand.gier = Math.PI / 2; s.setzeFigur(-26, -2, Math.PI / 2); f.lastKg = 0;
      const w = { groesse: s.figur.masse.groesse, huefte: s.beine.hueftY - f.sichtY };
      s.simuliere(2.5, { y: 1 }); w.tempo = f.tempo; w.schritt = s.beine.schrittlaenge;
      let tief = 0; s.simuliere(1.5, { y: 1 }, () => { for (const b of s.figur.beine) tief = Math.max(tief, s.physik.bodenhoehe(b.fuss.position.x, b.fuss.position.z, b.fuss.position.y + 1) - b.fuss.position.y); }); w.imBoden = tief;
      s.simuliere(0.5, {}); let hoch = 0; const y0 = f.pos.y; s.simuliere(1.2, { springen: true }, () => { hoch = Math.max(hoch, f.pos.y - y0); }); w.sprung = hoch;
      s.kam.zustand.modus = 'ego'; s.figur.setzeEgo(true); s.kam.aktualisiere(0.016, f, s.figur.masse.groesse, s.figur.masse.augen, null); w.augen = s.kam.kamera.position.y - f.sichtY; s.kam.zustand.modus = 'schulter'; s.figur.setzeEgo(false);
      // Aufsitzen
      s.setzePferd(-30, 30, 0.3, false); const p = s.pferd.zustand; s.setzeFigur(p.pos.x + Math.cos(p.gier) * 1.4, p.pos.z - Math.sin(p.gier) * 1.4, 0); s.reiten.sitzeAuf(); let t = 0; while (s.reiten.zustand.zustand !== 'reitet' && t < 10) { s.simuliere(0.1, {}); t += 0.1; }
      w.reitet = s.reiten.zustand.zustand === 'reitet'; w.imBuegel = Math.hypot(s.figur.beine[0].fuss.position.x - p.pos.x, s.figur.beine[0].fuss.position.z - p.pos.z);
      s.reiten.setze(false);
      return w;
    };
    aus.klein = mess(1.6); aus.gross = mess(1.95); s.spiel.pausiert = false; return aus;
  });
  pruefe('Körpergröße wirkt im Spiel: Hüfthöhe, Augenhöhe und Schrittlänge', koerper.gross.huefte > koerper.klein.huefte + 0.12 && koerper.gross.augen > koerper.klein.augen + 0.25 && Math.abs(koerper.klein.augen - 0.935 * 1.6) < 0.06 && koerper.gross.schritt > koerper.klein.schritt * 1.15, `Augenhöhe ${f2(koerper.klein.augen)} / ${f2(koerper.gross.augen)} m, Schritt ${f2(koerper.klein.schritt)} / ${f2(koerper.gross.schritt)} m`);
  pruefe('Tempo und Sprung bleiben gleich; die Füße stehen bei jeder Größe auf dem Boden', Math.abs(koerper.klein.tempo - koerper.gross.tempo) < 0.05 && Math.abs(koerper.klein.sprung - koerper.gross.sprung) < 0.02 && koerper.klein.imBoden < 0.05 && koerper.gross.imBoden < 0.05, `${f2(koerper.klein.tempo)} m/s, Sprung ${f2(koerper.klein.sprung)} m`);
  pruefe('Aufsitzen gelingt mit kleiner und großer Figur', koerper.klein.reitet && koerper.gross.reitet && koerper.klein.imBuegel < 0.7 && koerper.gross.imBuegel < 0.7);

  // ======================= Inventar und Ausrüstungswahl =======================
  console.log('\n— Inventar, Gewicht und Ausrüstungswahl —');
  await z(seite, () => { const s = window.__spiel; s.neuesSpiel({ merkmale: { groesse: 1.8 } }); s.setzePferd(60, 60, 0, false); s.pferd.verhalten.zustand.an = false; });
  await seite.keyboard.press('KeyM'); await seite.click('button[data-s="inventar"]');
  const seiteInv = await z(seite, () => ({ kleidung: document.querySelectorAll('[data-kleidung]').length, teile: [...document.querySelectorAll('[data-teil]')].map((e) => e.dataset.teil), an: [...document.querySelectorAll('[data-teil]')].filter((e) => e.checked).map((e) => e.dataset.teil), summe: document.querySelector('.inventar .summe').textContent, alt: !!document.querySelector('#e-ausruestung') }));
  pruefe('Inventar im Menü: Kleidung, Rüstung (Gambeson, Kettenhemd, Kettenhaube, Helm, Schild) und Waffen mit Gewicht', seiteInv.kleidung === 8 && ['gambeson', 'kettenhemd', 'kettenhaube', 'helm', 'schild', 'schwert', 'axt', 'speer', 'kolben', 'dolch', 'bogen', 'armbrust'].every((t) => seiteInv.teile.includes(t)) && seiteInv.an.join() === 'uebungsschwert' && /Gesamtgewicht/.test(seiteInv.summe), seiteInv.summe.slice(0, 60));
  await seite.screenshot({ path: `${AUFNAHMEN}/63-inventar.png` });
  await seite.click('#i-kettenhemd'); await seite.click('#i-helm'); await seite.selectOption('#i-kl-mantel', 'waidblau');
  const nachWahl = await z(seite, () => { const s = window.__spiel; let brust = null; s.figur.wurzel.traverse((o) => { if (o.name === 'brust') brust = o.material.color.getHex(); }); return { ausruestung: s.inventar.zustand.ausruestung, teile: s.figur.teile(), brust, kg: s.f.lastKg, summe: document.querySelector('.inventar .summe').textContent, an: document.querySelector('#i-kettenhemd').checked, mantel: s.inventar.zustand.kleidung.mantel }; });
  pruefe('Ausrüstungswahl über das Menü: Angelegtes erscheint an der Figur, das Gewicht zählt mit', nachWahl.ausruestung.includes('kettenhemd') && nachWahl.ausruestung.includes('helm') && nachWahl.teile.includes('helm') && nachWahl.brust === 0x8b9198 && nachWahl.an && nachWahl.mantel === 'waidblau' && nachWahl.teile.includes('mantel') && Math.abs(nachWahl.kg - (0.9 + 0.4 + 0.6 + 0.2 + 1.6 + 0.9 + 11 + 1.3)) < 0.01 && /16,9 kg/.test(nachWahl.summe), nachWahl.summe.slice(0, 60));
  await z(seite, () => document.activeElement && document.activeElement.blur());
  await seite.keyboard.press('KeyM');
  const inv = await z(seite, () => {
    const s = window.__spiel, f = s.f, aus = {}; s.spiel.pausiert = true; const OST = Math.PI / 2, teich = s.gelaende.teiche[0];
    const ALLES = ['gambeson', 'kettenhemd', 'kettenhaube', 'helm', 'schild', 'schwert', 'axt', 'speer', 'kolben', 'dolch', 'bogen', 'armbrust'];
    const lege = (liste) => { for (const id of [...s.inventar.zustand.ausruestung]) s.aendereInventar({ art: 'teil', id, wert: false }); for (const id of liste) s.aendereInventar({ art: 'teil', id, wert: true }); for (const k of ['mantel', 'kapuze', 'ueberrock']) s.aendereInventar({ art: 'kleidung', id: k, wert: 'ohne' }); };
    const mess = () => { const w = { kg: f.lastKg, werte: s.inventar.werte() };
      s.kam.zustand.gier = OST; s.setzeFigur(-200, 200, OST); f.ausdauer = 100; f.erschoepft = false; s.simuliere(2.5, { y: 1 }); w.laufen = f.tempo; s.simuliere(2, { y: 1, sprint: true }); w.sprint = f.tempo; const a0 = f.ausdauer; s.simuliere(3, { y: 1, sprint: true }); w.sprintKosten = (a0 - f.ausdauer) / 3;
      s.setzeFigur(-10, 14, OST); let hoch = 0; const y0 = f.pos.y; s.simuliere(1.2, { springen: true }, () => { hoch = Math.max(hoch, f.pos.y - y0); }); w.sprung = hoch;
      // Schwimmen im Teich
      s.setzeFigur(teich.x + teich.radius - 4, teich.z, -OST); s.kam.zustand.gier = -OST; f.ausdauer = 100; f.erschoepft = false; const p0 = f.pos.clone(); let zeit = 0, weg = 0, gesunken = false, tempo = 0;
      s.simuliere(45, { y: 1 }, () => { if (f.sinkt || f.gerettet) gesunken = true; if (f.schwimmt && !gesunken) { zeit += 1 / 60; if (zeit > 3 && zeit < 3.5) tempo = f.tempo; weg = Math.max(weg, f.pos.distanceTo(p0)); } if (f.sinkt || f.gerettet) gesunken = true; });
      w.schwimmen = { zeit, weg, gesunken, tempo };
      // Pferd: Die Ausrüstung des Reiters wirkt nicht
      s.setzePferd(-148, 232.3, 1.44, true); s.kam.zustand.gier = 1.44; const p = s.pferd.zustand; p.ausdauer = 100; s.simuliere(5, { y: 1, trab: true, galopp: true }); w.pferd = { tempo: p.tempo, ausdauer: p.ausdauer }; s.setzePferd(60, 60, 0, false);
      return w; };
    lege([]); aus.ohne = mess();
    lege(['gambeson', 'schwert', 'dolch']); aus.leicht = mess();
    lege(ALLES); aus.voll = mess(); aus.teile = s.figur.teile(); aus.liste = s.inventar.liste().length;
    // Kleidung zählt gegen Kälte und Regen
    const wetter = (kleider) => { lege([]); for (const [k, farbe] of Object.entries(kleider)) s.aendereInventar({ art: 'kleidung', id: k, wert: farbe }); const J = s.CONFIG.jahr, h = 36; J.startAnteil = (((0.03 - (h - 8) / (4 * J.jahreszeitStunden)) % 1) + 1) % 1; s.tageslauf.setzeStunden(h); s.jahr.aktualisiere(); s.wetter.halteFest('wolken'); Object.assign(s.wetter.zustand, s.CONFIG.wetter.lagen.wolken); s.wetter.aktualisiere(0, 0); s.setzeFigur(-200, 200, OST); s.wirkung.wende({}); s.simuliere(60, {}); const kalt = { kaelte: s.wirkung.zustand.kaelte, gefuehlt: s.wirkung.zustand.gefuehlt };
      J.startAnteil = (((0.45 - (h - 8) / (4 * J.jahreszeitStunden)) % 1) + 1) % 1; s.tageslauf.setzeStunden(h); s.jahr.aktualisiere(); s.wetter.halteFest('regen'); Object.assign(s.wetter.zustand, s.CONFIG.wetter.lagen.regen); s.wetter.aktualisiere(0, 0); s.wirkung.wende({}); s.simuliere(20, {}); return { ...kalt, nass: s.wirkung.zustand.nass, werte: s.inventar.werte() }; };
    s.wirkung.setzeAn(true);
    aus.einfach = wetter({}); aus.warm = wetter({ mantel: 'braun', kapuze: 'braun', ueberrock: 'braun' });
    s.wirkung.setzeAn(false); s.wetter.halteFest('sonne');
    // Im Sattel lässt sich die Ausrüstung nicht ändern
    lege([]); s.setzePferd(-30, 30, 0, true); aus.imSattel = s.aendereInventar({ art: 'teil', id: 'helm', wert: true }); aus.imSattelHelm = s.inventar.traegt('helm'); s.setzePferd(60, 60, 0, false);
    s.spiel.pausiert = false; return aus;
  });
  const alleNamen = ['kettenhaube', 'helm', 'schild', 'schwert', 'axt', 'speer', 'kolben', 'dolch', 'bogen', 'armbrust'];
  pruefe('Rüstung und Waffen sind frei kombinierbar und an der Figur zu sehen', alleNamen.every((n) => inv.teile.includes(n)) && inv.liste === 4 + 12 && Math.abs(inv.voll.werte.kgAusruestung - (3.5 + 11 + 1.8 + 1.3 + 4.5 + 1.2 + 1.3 + 1.8 + 1.4 + 0.3 + 1.3 + 3.2)) < 0.01, `volle Ausrüstung ${inv.voll.kg.toFixed(1)} kg, Schutzwert ${inv.voll.werte.schutz}`);
  pruefe('Das Gewicht wirkt nicht auf Laufen, Sprint und Springen', Math.abs(inv.ohne.laufen - inv.voll.laufen) < 0.02 && Math.abs(inv.ohne.sprint - inv.voll.sprint) < 0.02 && Math.abs(inv.ohne.sprung - inv.voll.sprung) < 0.01 && Math.abs(inv.ohne.sprintKosten - inv.voll.sprintKosten) < 0.02, `${f2(inv.voll.laufen)} / ${f2(inv.voll.sprint)} m/s, Sprung ${f2(inv.voll.sprung)} m`);
  pruefe('Das Gewicht wirkt beim Schwimmen: ohne Rüstung weit, mit schwerer Rüstung schnell erschöpft und untergegangen', !inv.ohne.schwimmen.gesunken && inv.ohne.schwimmen.weg > 30 && inv.leicht.schwimmen.tempo < inv.ohne.schwimmen.tempo - 0.02 && inv.voll.schwimmen.gesunken && inv.voll.schwimmen.weg < 8 && inv.voll.schwimmen.zeit < 12, `${f2(inv.ohne.schwimmen.weg)} m ohne Rüstung (${f2(inv.ohne.schwimmen.tempo)} m/s), leicht gerüstet ${f2(inv.leicht.schwimmen.tempo)} m/s, ${f2(inv.voll.schwimmen.weg)} m in ${f2(inv.voll.schwimmen.zeit)} s mit ${inv.voll.kg.toFixed(0)} kg, gesunken ${inv.voll.schwimmen.gesunken}`);
  pruefe('Das Gewicht wirkt nicht auf das Pferd', Math.abs(inv.ohne.pferd.tempo - inv.voll.pferd.tempo) < 0.02 && Math.abs(inv.ohne.pferd.ausdauer - inv.voll.pferd.ausdauer) < 0.05);
  pruefe('Kleidung zählt: Mantel, Kapuze und Überrock schützen vor Kälte und Regen', inv.warm.werte.waerme > inv.einfach.werte.waerme + 8 && inv.warm.kaelte < inv.einfach.kaelte * 0.4 && inv.warm.nass < inv.einfach.nass * 0.75 && inv.einfach.kaelte > 0.1, `Auskühlung nach 60 s ${f2(inv.einfach.kaelte)} → ${f2(inv.warm.kaelte)}, Nässe nach 20 s Regen ${f2(inv.einfach.nass)} → ${f2(inv.warm.nass)}`);
  pruefe('Im Sattel lässt sich die Ausrüstung nicht ändern', inv.imSattel === 'reitet' && !inv.imSattelHelm);
  await z(seite, () => { const s = window.__spiel; for (const id of ['gambeson', 'kettenhemd', 'kettenhaube', 'helm', 'schild', 'schwert', 'dolch', 'speer']) s.aendereInventar({ art: 'teil', id, wert: true }); s.aendereInventar({ art: 'kleidung', id: 'ueberrock', wert: 'krapprot' }); s.setzeFigur(-8, 20, 0.3); s.kam.zustand.gier = 0.3 + 2.5; s.kam.zustand.neigung = -0.08; });
  await warte(600); await seite.screenshot({ path: `${AUFNAHMEN}/64-geruestet.png` });
  await z(seite, () => { const s = window.__spiel; s.kam.zustand.gier = 0.3 + 0.6; }); await warte(400); await seite.screenshot({ path: `${AUFNAHMEN}/65-geruestet-von-hinten.png` });

  // ======================= Spielstand =======================
  console.log('\n— Spielstand —');
  const ss = await z(seite, () => {
    const s = window.__spiel; s.neuesSpiel({ merkmale: { groesse: 1.66, statur: 0.9, haut: 'oliv', gesicht: 'rund', haarfarbe: 'grau', haarlaenge: 'mittel', haarstil: 'pony', bart: 'kinnbart' }, kleidung: { kotte: 'waugelb', kapuze: 'krapprot' } });
    for (const id of ['kettenhemd', 'schild', 'axt']) s.aendereInventar({ art: 'teil', id, wert: true });
    const code = s.speicher.exportiere(s.standDaten()), vor = { m: { ...s.merkmale }, inv: s.inventar.lies(), kg: s.f.lastKg };
    s.neuesSpiel(); const dazwischen = s.figur.masse.groesse;
    s.wendeStandAn(s.speicher.importiere(code));
    return { code: code.slice(0, 5), vor, dazwischen, nach: { m: { ...s.merkmale }, inv: s.inventar.lies(), kg: s.f.lastKg, groesse: s.figur.masse.groesse, teile: s.figur.teile() } };
  });
  pruefe('Spielstand behält Aussehen, Kleidung und Ausrüstung', ss.code === 'MAX1.' && Math.abs(ss.dazwischen - 1.78) < 0.001 && JSON.stringify(ss.vor.m) === JSON.stringify(ss.nach.m) && JSON.stringify(ss.vor.inv) === JSON.stringify(ss.nach.inv) && Math.abs(ss.nach.groesse - 1.66) < 0.001 && ss.nach.teile.includes('schild') && ss.nach.teile.includes('kapuze') && Math.abs(ss.vor.kg - ss.nach.kg) < 0.001, `${ss.nach.kg.toFixed(1)} kg`);
  await seite.keyboard.press('KeyM'); await seite.click('button[data-s="code"]');
  await seite.fill('#code-feld', VORVERSION); await seite.click('button[data-a="codeEinlesen"]');
  const alt = await z(seite, () => { const s = window.__spiel; return { laeuft: s.spiel.laeuft, x: s.f.pos.x, groesse: s.figur.masse.groesse, m: s.merkmale, inv: s.inventar.lies(), kg: s.f.lastKg }; });
  pruefe('Fortsetzungscode der Vorversion (Format 2) lädt mit der Standardfigur des Knappen', alt.laeuft && Math.abs(alt.x + 33) < 0.01 && Math.abs(alt.groesse - 1.78) < 0.001 && alt.m.haarfarbe === 'braun' && alt.inv.ausruestung.join() === 'uebungsschwert' && alt.inv.kleidung.kotte === 'waidblau' && !alt.inv.kleidung.mantel);
  await seite.keyboard.press('KeyM'); await seite.click('button[data-s="einstellungen"]');
  // (Etappe M1: Die Wetterwahl zum Testen steht jetzt in „Zeit, Wetter und Ruf“)
  pruefe('Der vorläufige Gewichtsumschalter ist durch das Inventar ersetzt', await z(seite, () => !document.querySelector('#e-ausruestung') && !!document.querySelector('#e-hinweise')));
  pruefe('Computer: keine Konsolenfehler', fehler.length === 0, fehler.slice(0, 3).join(' | '));
  await browser.close();

  // ======================= Tablet =======================
  console.log('\n— Tablet (Touch) —');
  ({ browser, kontext, seite, fehler } = await oeffne({ touch: true, breite: 1024, hoehe: 768 }));
  await seite.tap('#s-neu'); await warte(400);
  const tb = await z(seite, () => { const r = (s) => document.querySelector(s).getBoundingClientRect(); const l = r('#b-leinwand'), w = r('#b-wahl'); return { leinwand: [l.width, l.height], wahl: [w.width, w.height], rollt: document.querySelector('#b-wahl').scrollHeight > w.height, innen: l.right <= innerWidth && w.right <= innerWidth + 1 && w.bottom <= innerHeight + 1 }; });
  pruefe('Baukasten auf dem Tablet: Vorschau und Auswahl nebeneinander, die Auswahl rollt', tb.leinwand[0] > 250 && tb.leinwand[1] > 400 && tb.wahl[0] > 300 && tb.rollt && tb.innen, `Vorschau ${tb.leinwand.map((v) => v.toFixed(0)).join('×')}, Auswahl ${tb.wahl.map((v) => v.toFixed(0)).join('×')}`);
  // Drehen mit dem Finger
  const cdp = await kontext.newCDPSession(seite);
  const touch = (type, punkte) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: punkte.map(([x, y, id]) => ({ x, y, id })) });
  const d0 = await z(seite, () => window.__spiel.baukasten.zustand.drehung);
  await touch('touchStart', [[200, 350, 1]]); await touch('touchMove', [[250, 350, 1]]); await touch('touchMove', [[300, 352, 1]]); await touch('touchEnd', []);
  pruefe('Vorschau dreht sich beim Wischen', Math.abs(await z(seite, () => window.__spiel.baukasten.zustand.drehung) - d0) > 0.8);
  await seite.selectOption('#b-bart', 'vollbart'); await seite.selectOption('#b-kl-mantel', 'krapprot');
  await seite.screenshot({ path: `${AUFNAHMEN}/66-baukasten-tablet.png` });
  await z(seite, () => document.querySelector('#b-start').scrollIntoView());
  await seite.tap('#b-start');
  pruefe('Tablet: Spiel beginnt mit der gewählten Figur, Bedienelemente sichtbar', await z(seite, () => { const s = window.__spiel; return s.spiel.laeuft && s.merkmale.bart === 'vollbart' && s.figur.teile().includes('mantel') && !document.querySelector('#touch').classList.contains('versteckt'); }));
  pruefe('Tablet: keine Konsolenfehler', fehler.length === 0, fehler.slice(0, 3).join(' | '));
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
