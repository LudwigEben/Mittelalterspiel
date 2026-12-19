// Browsertest der Etappe M7 (Geld und Ruf): Ruf-Skala −10 … +10 mit Stufen und Umrechnung alter Spielstände,
// Journal, Testwerkzeug, Preise, Axt und Silberring beim Schmied, Geldbeutel in der Tasche; zwei Räuberlager mit
// Wegzoll (zahlen, ablehnen, weglaufen, eingeholt werden), Trupp, Zulauf, Geschenk, Aufträgen und Handel der
// Räuber; Wachposten (misstrauisch, gewarnt, abweisen, vertraut, verbündet); Dorf (verriegelte Häuser, gehetzte
// Hunde, Hinausweisen, Hinweise); Ablehnen und Abbrechen; Spielstand; Kodex.
// Aufruf: npm run build && TEST_PORT=4180 node tests/x-ruf.mjs
import { starteServer, oeffne, warte, AUFNAHMEN } from './hilfe.mjs';
import fs from 'node:fs';

fs.mkdirSync(AUFNAHMEN, { recursive: true });
const ergebnisse = [];
function pruefe(name, ok, info = '') {
  ergebnisse.push({ name, ok: !!ok });
  console.log(`${ok ? '  ok   ' : 'FEHLER '} ${name}${info ? `  (${info})` : ''}`);
}
const z = (seite, fn, arg) => seite.evaluate(fn, arg);

const HILFEN = () => {
  const s = window.__spiel, e = s.erweiterungen.auftraege, R = s.erweiterungen.raeuber;
  const T = window.T = {
    e, R,
    leute: () => [...R.lager.flatMap((L) => L.leute), ...R.wache.leute],
    nach: (id) => s.bewohner.liste.find((b) => b.id === id) || T.leute().find((b) => b.id === id),
    kandidat: () => (s.interaktion.zustand.kandidat ? s.interaktion.zustand.kandidat.id : null),
    text: () => s.interaktion.zustand.text,
    warteAuf(id, max = 20) { for (let t = 0; t < max && T.kandidat() !== id; t += 0.25) s.simuliere(0.25); return T.kandidat() === id; },
    lauf(max = 8) { s.aktion('aktion'); let t = 0; for (; t < max && s.interaktion.aktiv; t += 1 / 60) s.simuliere(1 / 60); return t; },
    sprich(id) {
      const b = T.nach(id);
      b.angesprochen = 0;
      for (let i = 0; i < 8; i++) {
        const w = i * 0.8 + 0.4, x = b.pos.x + Math.sin(w) * 1.3, zz = b.pos.z + Math.cos(w) * 1.3;
        if (s.physik.blockiert(x, zz, s.gelaende.hoehe(x, zz), 0.3)) continue;
        s.setzeFigur(x, zz, Math.atan2(b.pos.x - x, b.pos.z - zz)); s.kam.zustand.gier = s.f.gier;
        if (T.warteAuf(id, 2)) break;
      }
      if (T.kandidat() !== id) return null;
      T.lauf(3); s.simuliere(0.1);
      return T.optionen();
    },
    optionen: () => e.gespraech.optionen.map((o) => o.text),
    waehle(text) { const i = e.gespraech.optionen.findIndex((o) => (text instanceof RegExp ? text.test(o.text) : o.text === text)); if (i < 0) return false; e.waehle(i); s.simuliere(0.1); return true; },
    blase: () => s.bewohner.sprech.text,
    hat: (art) => s.inventar.zustand.sachen[art] || 0,
    setzeRuf(n) { e.aendereRuf(n - e.zustand.ruf); s.simuliere(0.05); },
    stufe: () => e.rufStufe().id,
    // Lager in Ruhe versetzen (Leute an ihre Plätze, kein Wegzoll gezahlt)
    ruhe(L) { for (const b of L.leute) { b.modus = 'ruhe'; b.haelt = 0; b.pos.set(b.heim.x, b.pos.y, b.heim.z); if (b.art !== 'sitzt') b.pos.y = s.gelaende.hoehe(b.heim.x, b.heim.z); } L.st.modus = 'ruhe'; L.st.trupp = []; L.st.abgewiesen = false; R.zustand.zoll = {}; e.schliesse(); },
    // Figur in Schritten von dt bewegen (wie Laufen): Richtung (Einheitsvektor) und Tempo
    renne(rx, rz, tempo, sek) { for (let t = 0; t < sek; t += 1 / 30) { s.setzeFigur(s.f.pos.x + rx * tempo / 30, s.f.pos.z + rz * tempo / 30, Math.atan2(rx, rz)); s.simuliere(1 / 30); } },
    warte(sek) { for (let t = 0; t < sek; t += 1 / 30) s.simuliere(1 / 30); },
  };
  s.einstellungen.hinweise = false; s.ui.verbergeHinweis(); s.pferd.verhalten.zustand.an = false; s.wetter.halteFest('sonne'); s.qualitaet.setzeModus('einfach');
  s.setzePferd(60, 60, 0, false);
};

const server = await starteServer();
let abbruch = null;
try {
  const { browser, seite, fehler } = await oeffne({ breite: 1024, hoehe: 700, umwelt: true });
  await seite.click('#s-neu'); await seite.click('#b-start');
  await z(seite, HILFEN);

  // ----- Skala, Stufen, Umrechnung, Testwerkzeug -----
  console.log('\n— Skala und Stufen —');
  const skala = await z(seite, () => {
    const s = window.__spiel, T = window.T, e = T.e, aus = {}, C = s.CONFIG.auftraege.ruf;
    aus.start = [e.zustand.ruf, T.stufe(), C.min, C.max].join();
    aus.stufen = [-10, -8, -7, -4, -3, -1, 0, 1, 3, 4, 6, 7, 8, 10].map((n) => { T.setzeRuf(n); return `${n}:${T.stufe()}`; }).join(' ');
    T.setzeRuf(25); aus.oben = e.zustand.ruf; T.setzeRuf(-30); aus.unten = e.zustand.ruf;
    // Umrechnung alter Spielstände (Version 1: −20 … +40): negativ halbiert, positiv geviertelt
    const um = (ruf) => { e.wende({ v: 1, pf: 7, ruf, auftraege: {}, verfolgt: null, satt: 0 }); return `${e.zustand.ruf}:${T.stufe()}`; };
    aus.um = [um(-16), um(-6), um(0), um(6), um(20), um(40)].join(' '); aus.pf = e.zustand.pf;
    e.wende({ v: 2, pf: 3, ruf: -2.5, auftraege: {} }); aus.v2 = [e.zustand.ruf, T.stufe()].join();
    // Testwerkzeug: Menüseite „Zeit, Wetter und Ruf“, Regler von −10 bis +10
    const th = s.erweiterungen.testhilfen;
    th.setzeRuf(7); aus.werkzeug = [e.zustand.ruf, T.stufe()].join();
    s.aktion('menue'); s.ui.zeigeMenue('zeitwetter');
    const r = s.ui.tafel.querySelector('#e-tzRuf'); aus.regler = r ? [r.min, r.max, r.step, r.value].join() : null;
    s.aktion('weiter'); if (s.ui.menueOffen) s.aktion('weiter');
    T.setzeRuf(0);
    return aus;
  });
  pruefe('Ruf startet bei 0 („unbekannt“) auf der Skala −10 bis +10', skala.start === '0,fremd,-10,10' && skala.oben === 10 && skala.unten === -10, skala.start);
  pruefe('Stufen nach Schwellen der Konfiguration: verhasst (−8 … −10), verrufen, zwielichtig, unbekannt (0), bekannt, geachtet, vertraut (+7), hochgeachtet (+8 … +10)',
    skala.stufen === '-10:verhasst -8:verhasst -7:verrufen -4:verrufen -3:zwielichtig -1:zwielichtig 0:fremd 1:bekannt 3:bekannt 4:geachtet 6:geachtet 7:vertraut 8:hochgeachtet 10:hochgeachtet', skala.stufen);
  pruefe('Alte Spielstände (Ruf −20 … +40) werden beim Laden umgerechnet; neue bleiben, wie sie sind', skala.um === '-8:verhasst -3:zwielichtig 0:fremd 1.5:bekannt 5:geachtet 10:hochgeachtet' && skala.pf === 7 && skala.v2 === '-2.5,zwielichtig', skala.um);
  pruefe('Ruf-Testwerkzeug im Testmenü: Regler von −10 bis +10 setzt jeden Wert', skala.werkzeug === '7,vertraut' && skala.regler === '-10,10,1,7', `${skala.werkzeug}; Regler ${skala.regler}`);

  // ----- Journal und Geldbeutel -----
  console.log('\n— Journal, Geldbeutel, Preise —');
  await z(seite, () => { const T = window.T; T.setzeRuf(5); window.__spiel.aktion('menue'); window.__spiel.ui.zeigeMenue('journal'); });
  await warte(300);
  const journal = await z(seite, () => {
    const j = document.querySelector('.journal'), i = j.querySelector('.rufleiste i');
    return { summe: j.querySelector('#j-summe').textContent, leiste: !!j.querySelector('.rufleiste') && j.querySelector('.rufleiste').getBoundingClientRect().width > 100, lage: i ? parseFloat(i.style.left) : null, erklaerung: j.querySelector('.rufleiste + .klein').textContent };
  });
  await seite.screenshot({ path: `${AUFNAHMEN}/m7-01-journal.png` });
  await z(seite, () => { const s = window.__spiel; s.aktion('weiter'); if (s.ui.menueOffen) s.aktion('weiter'); s.erweiterungen.auftraege.zustand.pf = 23; s.aktion('tasche'); });
  await warte(300);
  const tasche = await z(seite, () => {
    const t = document.querySelector('.tasche'), g = t && t.querySelector('.geldbeutel'), m = g && g.querySelector('.muenze'), b = g && g.querySelector('.beutel');
    const r = (el) => (el ? el.getBoundingClientRect() : { width: 0, height: 0 });
    return { da: !!g, muenze: r(m).width >= 18, beutel: r(b).width >= 28, bild: b ? getComputedStyle(b).backgroundImage.startsWith('url("data:image/svg') : false, text: t ? t.querySelector('#tasche-pfennige').textContent : '' };
  });
  await seite.screenshot({ path: `${AUFNAHMEN}/m7-02-geldbeutel.png` });
  await z(seite, () => { const s = window.__spiel; if (s.ui.menueOffen) s.aktion('weiter'); if (s.ui.menueOffen) s.aktion('weiter'); });
  pruefe('Journal: Ruf mit Namen und Zahl, Leiste von der Räuberseite bis zur Seite des Gesetzes, ein Satz zu den Folgen', /geachtet \(\+5\)/.test(journal.summe) && journal.leiste && Math.abs(journal.lage - 75) < 0.5 && /Hinweise/.test(journal.erklaerung), `${journal.summe} · Leiste bei ${journal.lage} %`);
  pruefe('Tasche: Geldbeutel mit silbernem Pfennig und Betrag', tasche.da && tasche.muenze && tasche.beutel && tasche.bild && tasche.text === '23 Pfennige', tasche.text);

  const preise = await z(seite, () => {
    const s = window.__spiel, T = window.T, e = T.e, zz = e.zustand, aus = {};
    zz.pf = 40; while (T.hat('axt')) s.inventar.gib('axt');
    T.setzeRuf(0); T.sprich('schmied'); T.waehle('Ich möchte handeln.'); aus.normal = T.optionen().filter((t) => /kaufen/.test(t)).join(' | ');
    T.waehle(/Axt kaufen/); aus.axt = [T.hat('axt'), zz.pf].join(); T.waehle('Das ist alles.'); T.waehle('Lebt wohl.');
    T.setzeRuf(-2); T.sprich('schmied'); T.waehle('Ich möchte handeln.'); aus.teurer = T.optionen().filter((t) => /Axt kaufen/.test(t)).join(); T.waehle('Das ist alles.'); T.waehle('Lebt wohl.');
    T.setzeRuf(5); T.sprich('schmied'); T.waehle('Ich möchte handeln.'); aus.billiger = T.optionen().filter((t) => /Axt kaufen/.test(t)).join(); T.waehle('Das ist alles.'); T.waehle('Lebt wohl.');
    T.setzeRuf(-5); T.sprich('schmied'); T.waehle('Ich möchte handeln.'); aus.keinHandel = T.blase(); aus.zu = !e.gespraech.b;
    T.setzeRuf(0);
    return aus;
  });
  pruefe('Der Schmied verkauft zusätzlich eine Axt (12 Pfennige); Preise aus der Datendatei', /Seil kaufen \(5 Pfennige\)/.test(preise.normal) && /Messer kaufen \(8 Pfennige\)/.test(preise.normal) && /Axt kaufen \(12 Pfennige\)/.test(preise.normal) && preise.axt === '1,28', preise.normal);
  pruefe('Ruf wirkt auf Preise: zwielichtig einen Pfennig mehr, geachtet einen weniger, verrufen kein Handel', /13 Pfennige/.test(preise.teurer) && /11 Pfennige/.test(preise.billiger) && /handle ich nicht/.test(preise.keinHandel) && preise.zu, `${preise.teurer} / ${preise.billiger}`);

  // ----- Räuberlager -----
  console.log('\n— Räuberlager —');
  const lager = await z(seite, () => {
    const s = window.__spiel, T = window.T, R = T.R, aus = {};
    aus.zahl = R.lager.length; aus.abstand = Math.round(Math.hypot(R.lager[0].x - R.lager[1].x, R.lager[0].z - R.lager[1].z));
    aus.leute = R.lager.map((L) => L.leute.filter((b) => !b.ab).length).join();
    aus.netze = R.lager.map((L) => L.netz.geometry.attributes.position.count > 1000).join();
    const L = R.lager[0];
    s.setzeFigur(L.x + 30, L.z, -Math.PI / 2); T.warte(0.5);
    aus.sichtbar = L.leute.filter((b) => b.sichtbar).length;
    // (Licht und Wärme des Lagerfeuers: Eintrag in der Feuerliste des Dorfs, solange die Kamera nahe ist)
    s.kam.kamera.position.set(L.x + 30, s.gelaende.hoehe(L.x + 30, L.z) + 2, L.z); R.bild(0.02);
    aus.feuer = s.dorf.feuer.some((q) => q.id === `raeuber-${L.id}`);
    aus.welt = [L.x, L.z].map(Math.round).join();
    // Kein Lager im Dorf und keins auf einem Weg
    aus.fernDorf = R.lager.every((q) => Math.hypot(q.x - s.DORF.mitte.x, q.z - s.DORF.mitte.z) > 150);
    return aus;
  });
  pruefe('Zwei Räuberlager an verschiedenen Stellen der Karte (Westwald, Südfurt), je drei Räuber, Zelte, Hütte und Lagerfeuer', lager.zahl === 2 && lager.abstand > 200 && lager.leute === '3,3' && lager.netze === 'true,true' && lager.feuer && lager.fernDorf, `Abstand ${lager.abstand} m, Lager bei ${lager.welt}`);
  pruefe('In der Nähe sind die Räuber zu sehen', lager.sichtbar === 3, `${lager.sichtbar} sichtbar`);

  // Unbekannt (Ruf 0): Wegzoll im Lager, ohne Verfolgung
  const neutral = await z(seite, () => {
    const s = window.__spiel, T = window.T, R = T.R, e = T.e, aus = {}, L = R.lager[0];
    T.setzeRuf(0); T.ruhe(L); e.zustand.pf = 5;
    s.setzeFigur(L.x + 22, L.z, -Math.PI / 2); T.warte(0.3);
    aus.kommt = L.st.modus; aus.wer = L.st.trupp.map((b) => b.id).join();
    for (let i = 0; i < 400 && L.st.modus !== 'fordert'; i++) s.simuliere(1 / 30);
    aus.fordert = L.st.modus; aus.satz = T.blase(); aus.opt = T.optionen().join(' | ');
    T.waehle('Nicht zahlen und gehen'); aus.nein = [L.st.modus, L.st.abgewiesen, T.blase()].join(' | ');
    // Er verfolgt nicht: Die Figur bleibt stehen, er geht an seinen Platz zurück
    T.warte(6); aus.zurueck = L.leute[1].modus; aus.pf = e.zustand.pf;
    // nach Verlassen und Wiederkommen: Forderung von vorn, diesmal zahlen
    s.setzeFigur(L.x + 90, L.z, 0); T.warte(0.5); s.setzeFigur(L.x + 22, L.z, -Math.PI / 2); T.warte(0.3);
    for (let i = 0; i < 400 && L.st.modus !== 'fordert'; i++) s.simuliere(1 / 30);
    T.waehle(/^Zahlen/); aus.gezahlt = [e.zustand.pf, R.zustand.zoll[L.id] === Math.floor(s.tageslauf.zustand.stunden / 24), T.blase()].join(' | ');
    s.setzeFigur(L.x + 90, L.z, 0); T.warte(0.5); s.setzeFigur(L.x + 22, L.z, -Math.PI / 2); T.warte(2);
    aus.nochmal = L.st.modus;
    return aus;
  });
  await warte(500);
  pruefe('Unbekannt: Im Lager kommt ein Räuber heran und fordert Wegzoll (zahlen oder nicht zahlen)', neutral.kommt === 'kommt' && neutral.fordert === 'fordert' && /Wegzoll: 2 Pfennige/.test(neutral.satz) && neutral.opt === 'Zahlen (2 Pfennige) | Nicht zahlen und gehen', `${neutral.wer}: ${neutral.opt}`);
  pruefe('Wer nicht zahlt, wird nicht verfolgt; der Räuber geht zurück, das Geld bleibt', /^ruhe \| true \| Dann seht zu/.test(neutral.nein) && neutral.pf === 5 && ['ruhe', 'zurueck'].includes(neutral.zurueck), neutral.nein);
  pruefe('Wer zahlt, darf passieren; am selben Tag fordert dieses Lager nichts mehr', /^3 \| true \| Klug von Euch/.test(neutral.gezahlt) && neutral.nochmal === 'ruhe', neutral.gezahlt);

  // Geachtet: Verfolgen, Weglaufen, Einholen
  const feind = await z(seite, () => {
    const s = window.__spiel, T = window.T, R = T.R, e = T.e, aus = {}, L = R.lager[1];
    T.setzeRuf(5); T.ruhe(L); e.zustand.pf = 9;
    s.setzeFigur(L.x + 23, L.z + 4, -Math.PI / 2); T.warte(0.2);
    aus.jagt = L.st.modus; aus.trupp = L.st.trupp.length;
    // die Verfolger laufen (schneller als Gehen)
    const b = L.st.trupp[0], p0 = b.pos.clone(); T.warte(1); aus.tempo = Math.round(Math.hypot(b.pos.x - p0.x, b.pos.z - p0.z) * 10) / 10;
    for (let i = 0; i < 300 && L.st.modus !== 'fordert'; i++) s.simuliere(1 / 30);
    aus.opt = T.optionen().join(' | ');
    // weglaufen und entkommen
    T.waehle('Weglaufen'); aus.flieht = L.st.modus;
    const dx = s.f.pos.x - L.x, dz = s.f.pos.z - L.z, d = Math.hypot(dx, dz);
    T.renne(dx / d, dz / d, 7.5, 7);
    aus.entkommen = [L.st.modus, e.zustand.pf].join();
    // noch einmal heran (eine Weile später): weglaufen und stehen bleiben, sie holen ein und nehmen den Zoll
    T.ruhe(L); s.setzeFigur(L.x + 23, L.z + 4, -Math.PI / 2); T.warte(0.2);
    for (let i = 0; i < 300 && L.st.modus !== 'fordert'; i++) s.simuliere(1 / 30);
    T.waehle('Weglaufen'); T.warte(0.5); aus.vorsprung = L.st.modus;
    for (let i = 0; i < 300 && L.st.modus !== 'ruhe'; i++) s.simuliere(1 / 30);
    aus.genommen = [e.zustand.pf, T.blase()].join(' | ');
    // vertraut: zwei Verfolger, höherer Zoll
    T.setzeRuf(7); T.ruhe(L); s.setzeFigur(L.x + 23, L.z + 4, -Math.PI / 2); T.warte(0.2);
    aus.trupp7 = L.st.trupp.length;
    for (let i = 0; i < 300 && L.st.modus !== 'fordert'; i++) s.simuliere(1 / 30);
    aus.opt7 = T.optionen().join(' | ');
    T.waehle(/^Zahlen/); aus.gezahlt7 = e.zustand.pf;
    return aus;
  });
  await warte(400);
  await seite.screenshot({ path: `${AUFNAHMEN}/m7-03-verfolgt.png` });
  pruefe('Geachtet: Räuber laufen der Figur nach und fordern Wegzoll (zahlen oder weglaufen)', feind.jagt === 'jagt' && feind.trupp === 1 && feind.tempo > 3 && feind.opt === 'Zahlen (2 Pfennige) | Weglaufen', `${feind.tempo} m/s, ${feind.opt}`);
  pruefe('Wer schnell genug wegläuft, entkommt: Am Rand ihres Umkreises geben sie auf, das Geld bleibt', feind.flieht === 'flieht' && feind.entkommen === 'ruhe,9', feind.entkommen);
  pruefe('Wer stehen bleibt, wird nach einem kurzen Vorsprung eingeholt; der Räuber nimmt sich den Wegzoll aus dem Beutel (ohne Gewalt)', feind.vorsprung === 'flieht' && /^7 \| Das war der Wegzoll/.test(feind.genommen), feind.genommen);
  pruefe('Ab „vertraut“ kommen sie zu zweit und verlangen vier Pfennige', feind.trupp7 === 2 && feind.opt7 === 'Zahlen (4 Pfennige) | Weglaufen' && feind.gezahlt7 === 3, `${feind.trupp7} Verfolger, ${feind.opt7}`);

  // Räuberseite: Freundschaft, Aufträge, Handel, Zulauf, Geschenk
  const freund = await z(seite, () => {
    const s = window.__spiel, T = window.T, R = T.R, e = T.e, aus = {}, L = R.lager[0];
    T.setzeRuf(0); T.ruhe(L); R.zustand.zoll[L.id] = Math.floor(s.tageslauf.zustand.stunden / 24);
    aus.optNeutral = T.sprich('ruprecht'); T.waehle('Braucht Ihr jemanden?'); aus.misstrauen = T.blase();
    T.setzeRuf(-2); T.ruhe(L);
    aus.haltung = R.haltung(); aus.opt = T.sprich('ruprecht'); aus.gruss = T.blase();
    T.waehle('Braucht Ihr jemanden?'); aus.angebot = T.blase(); T.waehle('Das übernehme ich.');
    aus.offen = e.zustand.auftraege.vorraete && e.zustand.auftraege.vorraete.stand;
    while (T.hat('brot') < 2) s.inventar.nimm('brot'); while (T.hat('fisch') < 1) s.inventar.nimm('fisch');
    T.warte(1);
    const ruf0 = e.zustand.ruf, pf0 = e.zustand.pf;
    T.sprich('ruprecht'); aus.abgabe = T.waehle('Hier sind Brot und Fisch.');
    aus.lohn = [e.zustand.pf - pf0, e.zustand.ruf - ruf0, e.zustand.auftraege.vorraete.stand].join();
    T.waehle('Lebt wohl.');
    // Handel beim Hehler: kauft Gestohlenes billig
    while (!T.hat('messer')) s.inventar.nimm('messer');
    T.sprich('ruprecht'); T.waehle('Habt Ihr etwas, das ich brauchen kann?'); aus.hehler = T.optionen().filter((t) => /Messer/.test(t)).join(' | '); T.waehle('Das ist alles.'); T.waehle('Lebt wohl.');
    // Zulauf: verrufen ein vierter, verhasst ein fünfter Räuber
    const zahl = () => L.leute.filter((b) => b.da && b.sichtbar).length;
    T.setzeRuf(-5); T.warte(0.3); aus.zulauf5 = zahl();
    T.setzeRuf(-9); T.warte(0.3); aus.zulauf9 = zahl();
    // Geschenk (einmal je Tag)
    delete R.zustand.geschenk[L.id]; const brot = T.hat('brot'), pf = e.zustand.pf;
    const a = L.anfuehrer; s.setzeFigur(a.pos.x + 2.5, a.pos.z + 2.5, 0); T.warte(0.5);
    aus.geschenk = [e.zustand.pf - pf, T.hat('brot') - brot, T.blase()].join(' | ');
    s.setzeFigur(a.pos.x + 30, a.pos.z, 0); T.warte(0.3); s.setzeFigur(a.pos.x + 2.5, a.pos.z + 2.5, 0); T.warte(0.5);
    aus.einmal = e.zustand.pf - pf;
    aus.optVerhasst = T.sprich('ruprecht'); aus.grussVerhasst = T.blase(); T.waehle('Lebt wohl.');
    return aus;
  });
  pruefe('Unbekannten trauen die Räuber nicht: kein Auftrag', /traue ich nicht/.test(freund.misstrauen), freund.misstrauen);
  pruefe('Zwielichtig: Die Räuber reden freundlich, bieten Arbeit und Handel', freund.haltung === 'freund' && freund.opt.includes('Braucht Ihr jemanden?') && freund.opt.includes('Habt Ihr etwas, das ich brauchen kann?') && /Bringt uns zwei Brote/.test(freund.angebot) && freund.offen === 'offen', `„${freund.gruss}“`);
  pruefe('Räuberauftrag erledigt: Lohn in Pfennigen, der Ruf im Dorf sinkt', freund.abgabe && freund.lohn === '6,-0.5,fertig', freund.lohn);
  pruefe('Der Hehler kauft Gestohlenes billig', /Messer verkaufen \(2 Pfennige\)/.test(freund.hehler), freund.hehler);
  pruefe('Je schlechter der Ruf, desto mehr Räuber im Lager: verrufen vier, verhasst fünf', freund.zulauf5 === 4 && freund.zulauf9 === 5, `${freund.zulauf5} / ${freund.zulauf9}`);
  pruefe('Verhasst: Der Hauptmann beschenkt die Figur einmal am Tag (zwei Pfennige und ein Brot)', /^2 \| 1 \| Hier, nehmt/.test(freund.geschenk) && freund.einmal === 2 && freund.optVerhasst && freund.optVerhasst.includes('Gibt es etwas Neues?'), freund.geschenk);

  // ----- Wachposten -----
  console.log('\n— Wachposten —');
  const wache = await z(seite, () => {
    const s = window.__spiel, T = window.T, R = T.R, aus = {}, W = R.wache, h = W.leute[0];
    const geh = (ruf, ab) => {
      T.setzeRuf(ruf); W.st.gegruesst = false; W.st.modus = 'ruhe'; h.haelt = 0; h.pos.set(h.heim.x, s.gelaende.hoehe(h.heim.x, h.heim.z), h.heim.z); s.bewohner.sprech.bewohner = null;
      s.setzeFigur(h.heim.x - 50, h.heim.z, Math.PI / 2); T.warte(0.3);
      s.setzeFigur(h.heim.x - ab, h.heim.z, Math.PI / 2); T.warte(0.4);
      return T.blase();
    };
    aus.zahl = W.leute.length;
    aus.misstrauisch = geh(0, 12); aus.blick = Math.abs(((h.zielGier - Math.atan2(s.f.pos.x - h.pos.x, s.f.pos.z - h.pos.z)) + 9 * Math.PI) % (2 * Math.PI) - Math.PI) < 0.3;
    aus.gewarnt = geh(-2, 12);
    aus.vertraut = geh(7, 8);
    aus.verbuendet = geh(9, 8);
    aus.opt = T.sprich('heinrich'); aus.hinweis = T.waehle('Gibt es etwas Neues?') && T.blase(); T.waehle('Lebt wohl.');
    T.setzeRuf(0); aus.optNull = (T.sprich('heinrich') || []).includes('Gibt es etwas Neues?'); T.waehle('Lebt wohl.');
    // verrufen: Er stellt sich in den Weg und weist die Figur zurück
    geh(-5, 20); T.warte(8);
    const fx = s.f.pos.x, fz = s.f.pos.z;
    aus.weist = [W.st.modus, Math.round(Math.hypot(h.pos.x - fx, h.pos.z - fz) * 10) / 10, Math.hypot(h.pos.x - h.heim.x, h.pos.z - h.heim.z) < Math.hypot(fx - h.heim.x, fz - h.heim.z)].join();
    aus.ruf = T.blase();
    s.setzeFigur(h.heim.x - 45, h.heim.z, 0); T.warte(15);
    aus.zurueck = [W.st.modus, Math.round(Math.hypot(h.pos.x - h.heim.x, h.pos.z - h.heim.z))].join();
    return aus;
  });
  await warte(300);
  await seite.screenshot({ path: `${AUFNAHMEN}/m7-04-wache.png` });
  pruefe('Ein Wachposten mit zwei Wächtern; bei Ruf 0 misstrauisch: Er beobachtet die Figur und spricht sie an', wache.zahl === 2 && /Wir behalten Euch im Auge|Benehmt Euch|Haltet Euch an den Weg/.test(wache.misstrauisch) && wache.blick, `„${wache.misstrauisch}“`);
  pruefe('Zwielichtig: Die Wache ist vor der Figur gewarnt', /gewarnt|gehört|Beobachtung/.test(wache.gewarnt), `„${wache.gewarnt}“`);
  pruefe('Ab +7 vertraut die Wache, ab +8 redet sie als Verbündete und teilt Hinweise; bei 0 nicht', /gern gesehen|kennen wir|Gute Reise/.test(wache.vertraut) && /Gut, dass Ihr kommt|Verlass|ruhiger/.test(wache.verbuendet) && wache.opt.includes('Gibt es etwas Neues?') && /Westwald|Furt|Aufgebot/.test(wache.hinweis) && !wache.optNull, `„${wache.hinweis}“`);
  pruefe('Verrufen: Der Wächter stellt sich zwischen Figur und Posten und weist sie zurück (keine Verhaftung)', /^weist,[0-9.]+,true$/.test(wache.weist) && parseFloat(wache.weist.split(',')[1]) < 3.2 && /Kehrt um|nicht durch|Warnung|wissen/.test(wache.ruf), `${wache.weist} „${wache.ruf}“`);
  pruefe('Ist die Figur fort, geht der Wächter an seinen Platz zurück', /^ruhe,[01]$/.test(wache.zurueck), wache.zurueck);

  // ----- Dorf: Türen, Hunde, Hinausweisen, Hinweise, Ablehnen, Abbrechen -----
  console.log('\n— Dorf —');
  const dorf = await z(seite, () => {
    const s = window.__spiel, T = window.T, e = T.e, aus = {}, M = s.DORF.mitte;
    // verrufen: Wohnhaus verriegelt; eine offene Haustür schließen die Bewohner
    T.setzeRuf(-5);
    const tuer = [...s.dorf.objekte.values()].find((o) => o.art === 'tuer' && o.g.id === 'leiterhaus'), a = tuer.ziel.anker[0];
    s.setzeFigur(a.x, a.z, a.gier); s.kam.zustand.gier = a.gier; T.warte(0.5);
    aus.kandidat = T.kandidat() === tuer.id;
    T.lauf(3); aus.zu = tuer.soll === 0 && !s.dorf.innen(s.f.pos.x, s.f.pos.z);
    aus.meldung = [...document.querySelectorAll('#meldungen > *')].map((q) => q.textContent).some((t) => /verriegelt/.test(t));
    T.setzeRuf(0); T.lauf(4); aus.aufBei0 = tuer.soll !== 0;
    T.setzeRuf(-5); s.setzeFigur(M.x + 40, M.z - 30, 0); T.warte(3); aus.geschlossen = tuer.soll === 0;
    // Gasthaus: Der Wirt bedient Verrufene nicht
    {
      const G = s.erweiterungen.gasthaus, h = G.haus, O = G.daten.orte, q = h.welt(O.gastStand.x, O.gastStand.z + 0.55);
      s.setzeFigur(q.x, q.z, O.gastStand.gier + h.dreh); aus.schank = T.warteAuf('gasthaus-schank', 3);
      s.aktion('aktion'); T.warte(1.5);
      aus.wirt = [!!document.querySelector('#gasthaus-auswahl:not(.versteckt)'), [...document.querySelectorAll('#meldungen > *')].map((q2) => q2.textContent).some((t) => /Der Wirt: „Euch schenke ich nichts aus/.test(t)), s.interaktion.aktiv].join();
    }
    // verhasst: gehetzte Hunde (der Testschalter für ruhige Hunde wird hier abgeschaltet); bei „verrufen“ noch nicht
    window.__testHundeRuhig = false;
    T.setzeRuf(-9);
    const hund = s.erweiterungen.tiere.tiere.find((t) => t.art === 'hund' && t.an);
    if (hund) { s.setzeFigur(hund.pos.x + 14, hund.pos.z + 4, 0); T.warte(4); aus.hund = [hund.zustand, Math.round(Math.hypot(hund.pos.x - s.f.pos.x, hund.pos.z - s.f.pos.z) * 10) / 10].join(); }
    T.setzeRuf(-5); T.warte(1); aus.hundRuhig = hund ? hund.zustand !== 'hetzt' : null;
    window.__testHundeRuhig = true;
    // verhasst: Leute treten in den Weg und rufen
    T.setzeRuf(-9); s.setzeFigur(M.x + 8, M.z - 16, 0); T.warte(4);
    const vt = T.R.vt, nah = () => vt.leute.length === 2 && vt.leute.every((b) => Math.hypot(b.pos.x - s.f.pos.x, b.pos.z - s.f.pos.z) < 2.8);
    for (let t = 0; t < 16 && !nah(); t += 0.5) T.warte(0.5);
    aus.vt = vt.leute.map((b) => Math.round(Math.hypot(b.pos.x - s.f.pos.x, b.pos.z - s.f.pos.z) * 10) / 10);
    aus.vtRuf = T.blase();
    T.setzeRuf(1); T.warte(0.5); aus.vtAus = !vt.aktiv && T.R.vt.leute.length === 0;
    // Hinweise ab „geachtet“
    T.setzeRuf(0); aus.optFremd = T.sprich('bauer1'); T.waehle('Lebt wohl.');
    T.setzeRuf(5); aus.optGeachtet = T.sprich('bauer1'); T.waehle('Gibt es etwas Neues?'); aus.hinweis = T.blase(); T.waehle('Lebt wohl.');
    // Hilfe abschlagen (einmal je Auftrag) und Auftrag abbrechen kosten etwas Ruf
    T.setzeRuf(2); const zz = e.zustand; delete zz.auftraege.holz; delete zz.abgelehnt.holz;
    T.sprich('schmied'); T.waehle('Kann ich helfen?'); const r0 = zz.ruf; T.waehle('Jetzt nicht.'); aus.ablehnen = zz.ruf - r0;
    T.sprich('schmied'); T.waehle('Kann ich helfen?'); const r1 = zz.ruf; T.waehle('Jetzt nicht.'); aus.nochmal = zz.ruf - r1;
    T.sprich('schmied'); T.waehle('Kann ich helfen?'); T.waehle('Das übernehme ich.'); const r2 = zz.ruf; s.aktion('auftragAbbrechen', 'holz'); if (s.ui.menueOffen) s.aktion('weiter'); if (s.ui.menueOffen) s.aktion('weiter'); aus.abbrechen = zz.ruf - r2;
    return aus;
  });
  pruefe('Verrufen: Die Wohnhäuser sind verriegelt (mit Meldung); bei Ruf 0 geht die Tür auf; offene Haustüren schließen die Leute', dorf.kandidat && dorf.zu && dorf.meldung && dorf.aufBei0 && dorf.geschlossen);
  pruefe('Verrufen: Der Wirt im Gasthaus schenkt nichts aus', dorf.schank && dorf.wirt === 'false,true,false', dorf.wirt);
  pruefe('Verhasst: Die Hunde werden auf die Figur gehetzt; sie bellen sie aus kurzem Abstand an, beißen nicht (bei „verrufen“ nicht)', /^hetzt,[0-9.]+$/.test(dorf.hund) && parseFloat(dorf.hund.split(',')[1]) < 3.5 && dorf.hundRuhig, dorf.hund);
  pruefe('Verhasst (−8 … −10): Zwei Leute stellen sich der Figur in den Weg und rufen sie aus dem Dorf; bei besserem Ruf lassen sie ab', dorf.vt.length === 2 && dorf.vt.every((d) => d < 3.2) && /Verschwindet|wollen wir|holen die Wache/.test(dorf.vtRuf) && dorf.vtAus, `${dorf.vt.join(' / ')} m, „${dorf.vtRuf}“`);
  pruefe('Wer die Figur mag (ab „geachtet“), gibt Hinweise und warnt; Unbekannten nicht', !dorf.optFremd.includes('Gibt es etwas Neues?') && dorf.optGeachtet.includes('Gibt es etwas Neues?') && /Westwald|Südfurt|Wache|Hunde|Steinhaus/.test(dorf.hinweis), `„${dorf.hinweis}“`);
  pruefe('Hilfe abschlagen kostet einmal je Auftrag etwas Ruf, einen angenommenen Auftrag abbrechen mehr', dorf.ablehnen === -0.25 && dorf.nochmal === 0 && dorf.abbrechen === -0.5, `${dorf.ablehnen} / ${dorf.nochmal} / ${dorf.abbrechen}`);

  // ----- Silberring, Spielstand, Kodex -----
  console.log('\n— Silberring, Spielstand, Kodex —');
  const rest = await z(seite, () => {
    const s = window.__spiel, T = window.T, e = T.e, R = T.R, aus = {};
    T.setzeRuf(0);
    // Silberring im Lager im Westwald aufheben und beim Schmied verkaufen
    const ring = s.dorf.sachen.find((q) => q.id === 's-ring1');
    aus.ring = !!ring;
    if (ring) {
      R.zustand.zoll[R.lager[0].id] = Math.floor(s.tageslauf.zustand.stunden / 24);
      s.setzeFigur(ring.x + 0.7, ring.z, -Math.PI / 2); s.kam.zustand.gier = -Math.PI / 2; T.warte(0.4);
      aus.ringText = T.text(); T.lauf(4); aus.hatRing = T.hat('silberring');
      const pf = e.zustand.pf; T.sprich('schmied'); T.waehle('Ich möchte handeln.'); T.waehle(/Silberring verkaufen/); aus.erloes = e.zustand.pf - pf; T.waehle('Das ist alles.'); T.waehle('Lebt wohl.');
    }
    // Spielstand: Wegzoll und Geschenk je Lager, Ruf
    T.setzeRuf(-3.5);
    R.zustand.zoll = { westwald: 3 }; R.zustand.geschenk = { suedfurt: 4 };
    const code = s.speicher.exportiere(s.standDaten());
    s.neuesSpiel(); aus.neu = JSON.stringify([R.zustand.zoll, R.zustand.geschenk, e.zustand.ruf]);
    s.simuliere(0.2); s.wendeStandAn(s.speicher.importiere(code)); s.simuliere(0.2);
    aus.geladen = JSON.stringify([R.zustand.zoll, R.zustand.geschenk, e.zustand.ruf, T.stufe()]);
    s.einstellungen.hinweise = false; s.ui.verbergeHinweis(); s.pferd.verhalten.zustand.an = false;
    // Kodex
    const k = s.erweiterungen.kodex;
    aus.kodex = ['raeuber', 'wache', 'pfennig', 'ruf'].map((id) => (k && k.zustand && k.zustand.frei ? !!k.zustand.frei[id] : null)).join();
    return aus;
  });
  pruefe('Wertvolles lässt sich verkaufen: Der Silberring aus dem Räuberlager bringt beim Schmied 14 Pfennige', rest.ring && /Silberring aufheben/.test(rest.ringText) && rest.hatRing === 1 && rest.erloes === 14, `${rest.ringText}, +${rest.erloes}`);
  pruefe('Spielstand: Ruf, Wegzoll und Geschenk je Lager überstehen Export und Import; ein neues Spiel beginnt neutral', rest.neu === '[{},{},0]' && rest.geladen === '[{"westwald":3},{"suedfurt":4},-3.5,"zwielichtig"]', rest.geladen);
  pruefe('Kodex: Einträge zu Räubern, Wache, Pfennig und Ruf sind freigeschaltet', rest.kodex === 'true,true,true,true', rest.kodex);

  // ----- Bilder -----
  await z(seite, () => { const s = window.__spiel, T = window.T, L = T.R.lager[1]; T.setzeRuf(-2); s.qualitaet.setzeModus('hoch'); s.setzeFigur(L.x - 10, L.z - 9, Math.atan2(10, 9)); s.kam.zustand.gier = s.f.gier; s.kam.zustand.nick = 0.12; });
  await warte(1800);
  await seite.screenshot({ path: `${AUFNAHMEN}/m7-05-lager.png` });
  await z(seite, () => { const s = window.__spiel, W = window.T.R.wache; s.setzeFigur(W.x + 2, W.z + 9, Math.PI); s.kam.zustand.gier = Math.PI; s.kam.zustand.nick = 0.1; });
  await warte(1500);
  await seite.screenshot({ path: `${AUFNAHMEN}/m7-06-wachposten.png` });
  pruefe('Keine Konsolenfehler', fehler.length === 0, fehler.slice(0, 3).join(' | '));
  await browser.close();
} catch (f) {
  abbruch = f;
  console.log('ABBRUCH', f && f.stack ? f.stack : f);
} finally {
  server.kill();
}
const ok = ergebnisse.filter((e) => e.ok).length;
console.log(`\n${ok} von ${ergebnisse.length} Prüfungen bestanden.`);
if (ok < ergebnisse.length) { console.log('Nicht bestanden:'); for (const e of ergebnisse) if (!e.ok) console.log('  -', e.name); }
process.exit(abbruch || ok < ergebnisse.length ? 1 : 0);
