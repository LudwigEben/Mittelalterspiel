// Browsertest des Mega-Auftrags, Teil N (Umwelt, Kirchen, Getreide, Choräle). Prüfungen mit Zahlen je Teilschritt:
// N1 Herbstlaub (Farbe der Krone und der fallenden Blätter, Krone + Boden konstant, Fläche der Laubschicht nach der Krone,
// Schnee deckt, Austrieb, Obergrenzen, Rascheln, Bildserie über ein Jahr).
// Aufruf: npm run build && TEST_OHNE_BAU=1 TEST_PORT=4186 node tests/x-umwelt.mjs   (einzelne Teile: TEIL=N1)
import { starteServer, oeffne } from './hilfe.mjs';
import { EINTRAEGE } from '../src/daten/kodex.js';

const ergebnisse = [];
function pruefe(name, ok, info = '') {
  ergebnisse.push({ name, ok: !!ok });
  console.log(`${ok ? '  ok   ' : 'FEHLER '} ${name}${info ? `  (${info})` : ''}`);
}
const z = (seite, fn, arg) => seite.evaluate(fn, arg);
const f2 = (x) => (Number.isFinite(x) ? x.toFixed(3) : String(x));
const teil = (n) => !process.env.TEIL || process.env.TEIL.split(',').includes(n);

const server = await starteServer();
let abbruch = null;
try {
  if (teil('N1')) {
  console.log('\n— N1 Herbstlaub —');
  const fs1 = await import('node:fs');
  const r1 = await oeffne({ breite: 900, hoehe: 600, umwelt: true, ausstattung: 'standard' });
  const s1 = r1.seite;
  await s1.click('#s-neu'); await s1.click('#b-start');
  await s1.waitForFunction(() => window.__spiel.spiel.laeuft, null, { timeout: 60000 });
  await z(s1, () => { const s = window.__spiel; s.einstellungen.hinweise = false; s.ui.verbergeHinweis(); s.wetter.halteFest('sonne'); s.qualitaet.setzeModus('mittel'); });
  // Hilfen im Browser: Jahresanteil setzen (wie im Spiel auch NATUR nachziehen), Bilder von Hand weiterschalten
  const hilfe1 = `({
    jahr(f, uhr = 11) { const s = window.__spiel, J = s.CONFIG.jahr, h = uhr + 24 * 3; J.startAnteil = (((f - (h - s.CONFIG.zeit.startStunde) / (4 * J.jahreszeitStunden)) % 1) + 1) % 1; s.tageslauf.zustand.versatz = 0; s.tageslauf.setzeStunden(h); s.jahr.aktualisiere(); s.setzeUmweltSofort(); const lb = s.erweiterungen.laubschicht, nw = lb.modell.naturWerte(s.jahr.werte); s.natur.uKahl.value = nw.kahl; s.natur.uHerbst.value = nw.herbst; return s.jahr.werte.jahreszeit; },
    natur() { const s = window.__spiel; return { kahl: s.natur.uKahl.value, herbst: s.natur.uHerbst.value }; },
    baum(sorte, nah) { const s = window.__spiel, b = s.wald.baeume.filter((x) => x.sorte === sorte); if (!nah) return b[0]; return b.sort((a, c) => (a.x - nah.x) ** 2 + (a.z - nah.z) ** 2 - ((c.x - nah.x) ** 2 + (c.z - nah.z) ** 2))[0]; },
  })`;
  const G = await z(s1, () => window.__spiel.CONFIG.jahr.grenzen);

  // ---------------------------------------------------------------- Krone und Boden im Jahreslauf (Modell)
  const modell1 = await z(s1, ({ h }) => {
    const s = window.__spiel, H1 = eval(h), M = s.erweiterungen.laubschicht.modell, G = s.CONFIG.jahr.grenzen;
    const arten = ['apfel', 'eiche', 'buche', 'linde', 'birke'];
    const baeume = arten.map((a) => H1.baum(a)).filter(Boolean);
    let summeFehler = 0, n = 0, endeKahl = true, winterBoden = true, sommerVoll = true;
    for (let k = 0; k <= 40; k++) {
      const f = G.herbst + (G.winter - G.herbst) * (k / 40) * 0.999;
      H1.jahr(f);
      const nat = H1.natur(), j = s.jahr.werte;
      for (const b of baeume) { summeFehler = Math.max(summeFehler, Math.abs(M.krone(b, nat) + M.boden(b, nat, j) - 1)); n++; }
    }
    H1.jahr(G.winter - 0.001); { const nat = H1.natur(); endeKahl = baeume.every((b) => M.krone(b, nat) < 0.001); }
    H1.jahr(G.winter + 0.05); { const nat = H1.natur(), j = s.jahr.werte; winterBoden = baeume.every((b) => M.boden(b, nat, j) === 1 && M.krone(b, nat) === 0); }
    H1.jahr(G.sommer + 0.1); { const nat = H1.natur(), j = s.jahr.werte; sommerVoll = baeume.every((b) => M.krone(b, nat) === 1 && M.boden(b, nat, j) === 0); }
    // Verlauf der Krone über den Herbst (Mittel der Bäume) in Fünfteln
    const verlauf = [];
    for (let k = 0; k <= 5; k++) { H1.jahr(G.herbst + (G.winter - G.herbst) * (k / 5) * 0.999); const nat = H1.natur(); verlauf.push(baeume.reduce((a, b) => a + M.krone(b, nat), 0) / baeume.length); }
    // Fläche der Schicht nach der Krone
    const flaeche = s.wald.baeume.filter((b) => !['fichte', 'kiefer'].includes(b.sorte)).slice(0, 400).map((b) => ({ krone: (s.CONFIG.laub ? 1 : 1) * b.groesse * ({ eiche: 3.7, buche: 3.1, birke: 1.9, erle: 2.2, linde: 4.3, apfel: 4.0 }[b.sorte] || 3), r: M.schichtRadius(b) }));
    return { summeFehler, n, endeKahl, winterBoden, sommerVoll, verlauf, arten: baeume.map((b) => b.sorte), flaeche };
  }, { h: hilfe1 });
  pruefe('N1.2 Krone + Boden = 1 über den ganzen Herbst (je Baum)', modell1.summeFehler < 1e-9 && modell1.n >= 150, `${modell1.n} Werte, größte Abweichung ${modell1.summeFehler.toExponential(1)}, Arten ${modell1.arten.join(', ')}`);
  pruefe('N1.2 Die Krone wird im Lauf des Herbsts lichter, am Herbstende ist jeder Laubbaum kahl; im Winter liegt alles am Boden, im Sommer ist die Krone voll', modell1.endeKahl && modell1.winterBoden && modell1.sommerVoll && modell1.verlauf.every((v, i, a) => i === 0 || v <= a[i - 1] + 1e-9) && modell1.verlauf[0] > 0.99 && modell1.verlauf[2] < 0.95 && modell1.verlauf[4] < 0.5, `Laub an der Krone über den Herbst: ${modell1.verlauf.map((v) => v.toFixed(2)).join(' → ')}`);
  const korr = (() => { const a = modell1.flaeche, mx = a.reduce((q, b) => q + b.krone, 0) / a.length, my = a.reduce((q, b) => q + b.r, 0) / a.length; let sxy = 0, sxx = 0, syy = 0; for (const b of a) { sxy += (b.krone - mx) * (b.r - my); sxx += (b.krone - mx) ** 2; syy += (b.r - my) ** 2; } return sxy / Math.sqrt(sxx * syy); })();
  pruefe('N1.2 Fläche der Laubschicht wächst mit dem Kronendurchmesser', korr > 0.99, `Korrelation Halbmesser der Krone / der Schicht ${korr.toFixed(4)} über ${modell1.flaeche.length} Bäume`);

  // ---------------------------------------------------------------- Fallende Blätter: Farbe wie die Krone, kleiner, weniger
  // Je Art (Apfel, Eiche, Buche): Figur unter den Baum, Herbst Schritt für Schritt vorspulen; jedes losgeschickte Blatt muss
  // eine Farbe haben, die die Krone eines nahen Baums dieser Art gerade trägt (Modell der Krone wie im Shader)
  const fall1 = await z(s1, ({ h }) => {
    const s = window.__spiel, H1 = eval(h), M = s.erweiterungen.laubschicht.modell, Fh = s.erweiterungen.feinheiten, G = s.CONFIG.jahr.grenzen, aus = {};
    const farbe = s.himmel.uniformen.uHorizont.value.clone();      // (eine Farbe von three.js)
    for (const sorte of ['apfel', 'eiche', 'buche']) {
      const b = H1.baum(sorte);
      // (die Blätter fallen an den Bäumen nahe der Kamera; die Spielkamera folgt der Figur nur in der Spielschleife)
      s.setzeFigur(b.x + 2.5, b.z + 2.5, 0); s.kam.kamera.position.set(b.x + 5, s.gelaende.hoehe(b.x + 5, b.z + 5) + 2, b.z + 5); s.kam.kamera.updateMatrixWorld(true);
      const st = { blaetter: 0, abweichung: 0, gruenBeiBunt: 0, groesse: [9, 0], gruenKrone: 0 };
      for (const [name, f0, f1] of [['früh', G.herbst + 0.005, G.herbst + 0.03], ['mitte', G.herbst + 0.09, G.herbst + 0.12], ['spät', G.herbst + 0.17, G.herbst + 0.2]]) {
        H1.jahr(f0);
        Fh.teilchen.leere(); s.simuliere(0.3, {}, null, 1 / 30);
        const zahl0 = Fh.laubZahl, naturen = [H1.natur()];
        for (let k = 1; k <= 30; k++) { H1.jahr(f0 + (f1 - f0) * k / 30); naturen.push(H1.natur()); s.simuliere(0.2, {}, null, 1 / 30); }
        const nat = H1.natur(), liste = Fh.teilchen.farben('laub');
        const neu = Fh.laubZahl - zahl0;
        // (je Blatt die Farbe, die die Krone eines nahen Baums mit diesem Zufallswert zu einem Zeitpunkt des Abschnitts
        // trägt; das Blatt kann zu jedem dieser Zeitpunkte gefallen sein)
        let schlimm = 0;
        for (const [r, g, bl, gr, zr] of liste) {
          if (r < 0) continue;
          let best = 9;
          for (const q of Fh.nahLaub) for (const n of naturen) { M.blattFarbe(q, n, zr, farbe); best = Math.min(best, Math.abs(farbe.r - r) + Math.abs(farbe.g - g) + Math.abs(farbe.b - bl)); }
          schlimm = Math.max(schlimm, best);
          st.groesse[0] = Math.min(st.groesse[0], gr); st.groesse[1] = Math.max(st.groesse[1], gr);
        }
        // (Krone noch grün: Färbung des Baums klein; dann darf kein Blatt bunt fallen)
        const w = M.faerbung(nat.herbst, M.hashVon(b), 0);
        st[name] = { neu, lebend: liste.length, abweichung: +schlimm.toFixed(4), faerbung: +w.toFixed(2), krone: +M.krone(b, nat).toFixed(2) };
        st.blaetter += neu; st.abweichung = Math.max(st.abweichung, schlimm);
      }
      aus[sorte] = st;
    }
    aus.zahlen = s.CONFIG.feinheiten.teilchen.laub;
    return aus;
  }, { h: hilfe1 });
  const arten1 = ['apfel', 'eiche', 'buche'];
  pruefe('N1.2 Fallende Blätter haben die Farbe, die die Krone gerade trägt (je Art, früh, mitten, spät im Herbst)', arten1.every((a) => fall1[a].abweichung < 0.002 && fall1[a].blaetter > 0), arten1.map((a) => `${a}: ${fall1[a].blaetter} Blätter, Abweichung ${fall1[a].abweichung}, Färbung früh/mitte ${fall1[a]['früh'].faerbung}/${fall1[a].mitte.faerbung}`).join('; '));
  pruefe('N1.2 Fallende Blätter kleiner (0,17 bis 0,27 m, vorher 0,26 bis 0,4) und weniger zugleich (höchstens 10/18/26)', arten1.every((a) => fall1[a].groesse[1] <= 0.27 + 1e-6 && fall1[a].groesse[0] >= 0.17 - 1e-6) && fall1.zahlen.hoch <= 26 && fall1.zahlen.mittel <= 18, arten1.map((a) => `${a} ${f2(fall1[a].groesse[0])}–${f2(fall1[a].groesse[1])} m`).join(', ') + `; zugleich ${JSON.stringify(fall1.zahlen)}`);

  // ---------------------------------------------------------------- Laubschicht am Boden, Schnee, Frühling, Obergrenzen
  const schicht1 = await z(s1, ({ h }) => {
    const s = window.__spiel, H1 = eval(h), LB = s.erweiterungen.laubschicht, M = LB.modell, G = s.CONFIG.jahr.grenzen, aus = {};
    const D = s.DORF, apfel = s.wald.baeume.find((b) => b.sorte === 'apfel'), linde = s.wald.baeume.find((b) => b.sorte === 'linde' && b.fest);
    const b = linde || apfel;
    s.setzeFigur(b.x + 3, b.z + 1, 0); s.simuliere(0.3, {}, null, 1 / 30);
    // Herbstende: die Schicht liegt, die Blätter liegen im Kreis der Krone
    H1.jahr(G.winter - 0.004); s.wetter.halteFest('sonne'); s.wetter.zustand.schneedecke = 0;
    LB.verteileJetzt();
    const lage = LB.blaetterLage(), r = M.schichtRadius(b), nb = LB.naheBaeume.filter((q) => M.boden(q, H1.natur(), s.jahr.werte) > 0.005);
    // (jedes Blatt liegt im Kreis der Krone eines nahen Laubbaums; unter diesem Baum im eigenen)
    const imKreis = lage.filter(([x, zz]) => nb.some((q) => Math.hypot(x - q.x, zz - q.z) <= M.schichtRadius(q) + 0.01)).length;
    const unterB = lage.filter(([x, zz]) => Math.hypot(x - b.x, zz - b.z) <= r + 0.01).length;
    // (Punkt außerhalb aller Kreise in der Nähe des Baums: freie Wiese)
    let frei = null; for (let k = 0; k < 64 && !frei; k++) { const w = k * 0.7, d = r * 1.3 + (k % 8) * 0.8, x = b.x + Math.cos(w) * d, zz = b.z + Math.sin(w) * d; if (!nb.some((q) => Math.hypot(x - q.x, zz - q.z) <= M.schichtRadius(q) * 1.05) && s.gelaende.waldwert(x, zz) < 0.25) frei = [x, zz]; }
    aus.ende = { blaetter: LB.zustand.sichtbar, imKreis, unterB, r, schicht: LB.zustand.schicht.length, boden: M.boden(b, H1.natur(), s.jahr.werte), dichteUnter: LB.dichteBei(b.x + 0.5, b.z + 0.5), dichteAussen: frei ? LB.dichteBei(frei[0], frei[1]) : -1 };
    // Winter mit Schnee: Die Schicht verschwindet unter der Decke
    H1.jahr(G.winter + 0.04); s.wetter.zustand.schneedecke = 1; LB.verteileJetzt();
    aus.winter = { blaetter: LB.zustand.sichtbar, boden: M.boden(b, H1.natur(), s.jahr.werte) };
    // Frühling: Knospen, Austrieb, die Schicht taut nass heraus und vergeht bis zum Sommer
    s.wetter.zustand.schneedecke = 0;
    H1.jahr(G.fruehling + 0.02); const nk = M.naturWerte(s.jahr.werte); LB.verteileJetzt();
    aus.knospen = { knospen: nk.knospen, nass: LB.zustand.nass, blaetter: LB.zustand.sichtbar, krone: M.krone(b, H1.natur()) };
    H1.jahr(G.fruehling + 0.08); LB.verteileJetzt(); s.erweiterungen.wald.bild(0.05, { aktiv: true });
    aus.austrieb = { krone: M.krone(b, H1.natur()), frisch: s.erweiterungen.wald.zustand.frisch, knospen: M.naturWerte(s.jahr.werte).knospen, boden: M.boden(b, H1.natur(), s.jahr.werte), nass: LB.zustand.nass };
    H1.jahr(G.sommer + 0.04); LB.verteileJetzt();
    aus.sommer = { blaetter: LB.zustand.sichtbar, boden: M.boden(b, H1.natur(), s.jahr.werte), schicht: LB.zustand.schicht.length };
    // Obergrenzen je Grafikstufe (Herbstende im Wald: viele Bäume)
    const wald = s.wald.baeume.filter((q) => q.sorte === 'buche' || q.sorte === 'eiche');
    const w0 = wald.sort((a, c) => (a.x + a.z) - (c.x + c.z))[Math.floor(wald.length / 2)];
    s.setzeFigur(w0.x + 1, w0.z + 1, 0); H1.jahr(G.winter - 0.004);
    aus.grenzen = {};
    for (const st of ['einfach', 'niedrig', 'mittel', 'hoch']) { s.qualitaet.setzeModus(st); s.simuliere(0.1, {}, null, 1 / 30); LB.verteileJetzt(); aus.grenzen[st] = { hoechst: LB.zustand.hoechst, sichtbar: LB.zustand.sichtbar }; }
    // Rechenzeit: Bäume suchen, Boden-Uniformen und Blätter neu legen (geschieht alle 1,5 s oder nach 6 m Weg), auf „hoch“
    s.qualitaet.setzeModus('hoch'); s.simuliere(0.1, {}, null, 1 / 30); LB.verteileJetzt();
    { const t = []; for (let k = 0; k < 8; k++) { const t0 = performance.now(); LB.verteileJetzt(); t.push(performance.now() - t0); } t.sort((p, q) => p - q); aus.verteilMs = t[4]; }
    s.qualitaet.setzeModus('mittel');
    aus.soll = s.CONFIG.laub.blaetter;
    return aus;
  }, { h: hilfe1 });
  pruefe('N1.2 Gefallenes Laub bleibt liegen: Schicht unter dem Baum, Blätter im Kreis der Kronen, außerhalb keine', schicht1.ende.blaetter > 50 && schicht1.ende.imKreis === schicht1.ende.blaetter && schicht1.ende.unterB > 20 && schicht1.ende.boden > 0.99 && schicht1.ende.dichteUnter > 0.8 && schicht1.ende.dichteAussen >= 0 && schicht1.ende.dichteAussen < 0.3 && schicht1.ende.schicht >= 1, `${schicht1.ende.blaetter} Blätter, davon im Kreis einer Krone ${schicht1.ende.imKreis}, unter diesem Baum (Halbmesser ${f2(schicht1.ende.r)} m) ${schicht1.ende.unterB}; Dichte unter dem Baum ${f2(schicht1.ende.dichteUnter)}, auf freier Wiese daneben ${f2(schicht1.ende.dichteAussen)}`);
  pruefe('N1.2 Winter: Schnee deckt die Schicht (keine Blätter sichtbar, Menge bleibt)', schicht1.winter.blaetter === 0 && schicht1.winter.boden === 1, `${schicht1.winter.blaetter} Blätter sichtbar, Menge ${schicht1.winter.boden}`);
  pruefe('N1.2 Frühling: Knospen am kahlen Baum, nass heraustauende Schicht, Austrieb mit jungem Grün; im Sommer ist die Schicht vergangen', schicht1.knospen.knospen > 0.5 && schicht1.knospen.krone < 0.05 && schicht1.knospen.nass > 0.2 && schicht1.knospen.blaetter > 0 && schicht1.austrieb.krone > 0.5 && schicht1.austrieb.frisch > 0.2 && schicht1.austrieb.boden < schicht1.knospen.blaetter && schicht1.sommer.boden < 0.01 && schicht1.sommer.blaetter === 0, `Knospen ${f2(schicht1.knospen.knospen)} bei Krone ${f2(schicht1.knospen.krone)}, Nässe ${f2(schicht1.knospen.nass)}; Austrieb: Krone ${f2(schicht1.austrieb.krone)}, junges Grün ${f2(schicht1.austrieb.frisch)}, Knospen ${f2(schicht1.austrieb.knospen)}, Laub am Boden ${f2(schicht1.austrieb.boden)}; Sommer: Boden ${f2(schicht1.sommer.boden)}, ${schicht1.sommer.blaetter} Blätter`);
  pruefe('N1.3 Obergrenzen der liegenden Blätter je Grafikstufe (auf „einfach“ ohne Bodentönung nur wenige Blätter)', ['einfach', 'niedrig', 'mittel', 'hoch'].every((st) => schicht1.grenzen[st].hoechst === schicht1.soll[st] && schicht1.grenzen[st].sichtbar <= schicht1.soll[st]) && schicht1.grenzen.einfach.sichtbar > 0 && schicht1.grenzen.einfach.sichtbar < schicht1.grenzen.niedrig.sichtbar && schicht1.grenzen.hoch.sichtbar > schicht1.grenzen.niedrig.sichtbar, Object.entries(schicht1.grenzen).map(([st, g]) => `${st} ${g.sichtbar}/${g.hoechst}`).join(', '));

  // ---------------------------------------------------------------- Rascheln
  const ton1 = await z(s1, ({ h }) => {
    const s = window.__spiel, H1 = eval(h), LB = s.erweiterungen.laubschicht, G = s.CONFIG.jahr.grenzen;
    const b = s.wald.baeume.find((q) => q.sorte === 'linde' && q.fest) || H1.baum('buche');
    H1.jahr(G.winter - 0.004); s.wetter.zustand.schneedecke = 0;
    s.setzeFigur(b.x - 3, b.z - 3, Math.PI / 4); LB.verteileJetzt();
    // (Lautstärke nach Tempo: Gehen und Sprint; bei Regen gedämpft; zu Pferd dumpfer)
    const lauf = (e, sek = 3) => { const a0 = LB.zustand.rascheln, st = []; s.simuliere(sek, e, () => { const l = LB.zustand.letztes; if (l && LB.zustand.rascheln !== a0 + st.length) st.push(l.staerke); }, 1 / 30); return { zahl: LB.zustand.rascheln - a0, staerke: st.length ? st.reduce((p, q) => p + q, 0) / st.length : 0, dumpf: LB.zustand.letztes ? LB.zustand.letztes.dumpf : 0 }; };
    const trocken = lauf({ y: 1 });
    s.setzeFigur(b.x - 3, b.z - 3, Math.PI / 4); const sprint = lauf({ y: 1, sprint: true }, 2);
    // (am Herbstende fällt schon teils Schnee: nasser Boden wie nach Regen)
    s.wetter.setzeSofort('regen'); s.wetter.zustand.bodenNass = 1; s.setzeFigur(b.x - 3, b.z - 3, Math.PI / 4); const regen = lauf({ y: 1 }); regen.regenfall = Math.max(s.wetter.zustand.regenfall, s.wetter.zustand.bodenNass);
    s.wetter.setzeSofort('sonne'); s.wetter.zustand.bodenNass = 0;
    s.setzePferd(b.x - 5, b.z - 5, Math.PI / 4, true); const p0 = LB.zustand.raschelnPferd; const pferd = lauf({ y: 1 }, 4); pferd.hufe = LB.zustand.raschelnPferd - p0;
    s.setzePferd(b.x + 60, b.z + 60, 0, false);
    s.setzeFigur(b.x + 30, b.z + 30, 0); const ohne = lauf({ y: 1 }, 2).zahl;
    H1.jahr(G.winter + 0.04); s.wetter.zustand.schneedecke = 1; s.setzeFigur(b.x - 3, b.z - 3, Math.PI / 4);
    const imSchnee = lauf({ y: 1 }).zahl;
    s.wetter.zustand.schneedecke = 0;
    return { zuFuss: trocken.zahl, trocken, sprint, regen, pferd, ohne, imSchnee };
  }, { h: hilfe1 });
  pruefe('N1.3 Neu legen der Laubschicht (alle 1,5 s oder nach 6 m Weg) kostet im Wald auf „hoch“ unter 25 ms', schicht1.verteilMs < 25, `${f2(schicht1.verteilMs)} ms (Testbrowser)`);
  pruefe('N1.2 Rascheln beim Gehen durch Laub (nicht ohne Laub, nicht unter Schnee)', ton1.zuFuss >= 3 && ton1.ohne === 0 && ton1.imSchnee === 0, `${ton1.zuFuss} Schritte mit Rascheln in 3 s, ohne Laub ${ton1.ohne}, im Schnee ${ton1.imSchnee}`);
  pruefe('N1.2 Rascheln nach Tempo lauter, bei Regen leiser, zu Pferd dumpfer', ton1.sprint.staerke > ton1.trocken.staerke * 1.15 && ton1.regen.zahl > 0 && ton1.regen.staerke < ton1.trocken.staerke * 0.75 && ton1.pferd.hufe >= 3 && ton1.pferd.dumpf >= 0.5 && ton1.trocken.dumpf < 0.1, `Stärke Gehen ${f2(ton1.trocken.staerke)}, Sprint ${f2(ton1.sprint.staerke)}, bei Regen und nassem Boden ${f2(ton1.regen.staerke)} (Nässe ${f2(ton1.regen.regenfall)}); Pferd ${ton1.pferd.hufe} Hufe, dumpf ${f2(ton1.pferd.dumpf)} (zu Fuß ${f2(ton1.trocken.dumpf)})`);

  // ---------------------------------------------------------------- Kodex, Konsole, Bildserie über ein Jahr
  const kodex1 = EINTRAEGE.find((e) => e.id === 'laubfall');
  const ausl1 = await z(s1, () => window.__spiel.erweiterungen.kodex.pruefeAusloeser());
  pruefe('N1.4 Kodex „Laubfall“ mit Quellenstatus und gültigem Auslöser', !!kodex1 && !!kodex1.status && !ausl1.some((a) => a.startsWith('laubfall')), kodex1 ? `${kodex1.status}` : 'fehlt');
  const bilder1 = await z(s1, ({ h }) => {
    const s = window.__spiel, H1 = eval(h), G = s.CONFIG.jahr.grenzen, aus = [];
    const apfel = s.wald.baeume.filter((b) => b.sorte === 'apfel')[0];
    s.qualitaet.setzeModus('hoch');
    // (Wald: eine Buche mit Eichen in der Nähe, für die Farben der Arten)
    // (freier Standpunkt auf der Wiese 14 m vor einer Buche mit Eichen in der Nähe: kein Baum näher als 7 m, keiner auf der Sichtlinie)
    const alle = s.wald.baeume, eichen = alle.filter((b) => b.sorte === 'eiche');
    let buche = null, blick = null;
    for (const b of alle.filter((q) => q.sorte === 'buche' && eichen.some((e) => Math.hypot(e.x - q.x, e.z - q.z) < 16))) {
      for (let k = 0; k < 8 && !blick; k++) {
        const w = k * Math.PI / 4, cx = b.x + Math.cos(w) * 14, cz = b.z + Math.sin(w) * 14;
        const frei = s.gelaende.waldwert(cx, cz) < 0.2 && alle.every((q) => q === b || (Math.hypot(q.x - cx, q.z - cz) > 7 && (() => { const t = Math.max(0, Math.min(1, ((q.x - cx) * (b.x - cx) + (q.z - cz) * (b.z - cz)) / 196)); return t > 0.85 || Math.hypot(cx + (b.x - cx) * t - q.x, cz + (b.z - cz) * t - q.z) > 4.5; })()));
        if (frei) { buche = b; blick = [Math.cos(w) * 14, Math.sin(w) * 14]; }
      }
      if (blick) break;
    }
    for (const [n, f, schnee, baum, weit] of [['sommer', G.sommer + 0.12, 0, apfel, [8, 8]], ['herbstanfang', G.herbst + 0.03, 0, apfel, [8, 8]], ['herbstmitte', G.herbst + 0.12, 0, apfel, [8, 8]], ['herbstende', G.winter - 0.006, 0, apfel, [8, 8]], ['winter', G.winter + 0.05, 1, apfel, [8, 8]], ['fruehling', G.fruehling + 0.07, 0, apfel, [8, 8]], ['wald-herbstmitte', G.herbst + 0.12, 0, buche, blick]]) {
      if (!baum || !weit) continue;
      H1.jahr(f, 12); s.setzeUmweltSofort();
      // (Schnee nach dem Umweltstand setzen: Boden, Bäume und Laubschicht lesen ihn hier)
      s.wetter.zustand.schneedecke = schnee; s.natur.uSchnee.value = schnee;
      const kx = baum.x + weit[0], kz = baum.z + weit[1], ky = s.gelaende.hoehe(kx, kz) + 2.2;
      s.setzeFigur(baum.x + weit[0] * 1.1, baum.z + weit[1] * 1.1, -2.36); s.simuliere(0.2, {}, null, 1 / 30);
      s.wetter.zustand.schneedecke = schnee; s.natur.uSchnee.value = schnee;
      // (die Spielkamera an dieselbe Stelle: Der Wald baut seine nahen Bäume um sie herum)
      s.kam.kamera.position.set(kx, ky, kz); s.kam.kamera.updateMatrixWorld(true);
      s.wald.aktualisiere(s.kam.kamera.position, s.stufe.sichtweite);
      s.erweiterungen.laubschicht.verteileJetzt(); s.erweiterungen.wald.bild(0.05, { aktiv: true });
      const c = s.kam.kamera.clone(); c.near = 0.1; c.fov = 50; c.aspect = 1.5; c.updateProjectionMatrix();
      c.position.set(kx, ky, kz); c.lookAt(baum.x, s.gelaende.hoehe(baum.x, baum.z) + 2.6, baum.z); c.updateMatrixWorld(true);
      s.himmel.aktualisiere(c, s.f.pos); s.renderer.render(s.szene, c);
      aus.push([n, s.renderer.domElement.toDataURL('image/jpeg', 0.85)]);
    }
    s.qualitaet.setzeModus('mittel'); s.wetter.zustand.schneedecke = 0;
    return aus;
  }, { h: hilfe1 });
  pruefe('Keine Konsolenfehler (N1)', r1.fehler.length === 0, r1.fehler.slice(0, 3).join(' | '));
  await r1.browser.close();
  const ordner1 = `${process.env.BILDER_ROH || (await import('node:os')).tmpdir() + '/mega-n1'}/`;
  fs1.mkdirSync(ordner1, { recursive: true });
  bilder1.forEach(([n, u], i) => fs1.writeFileSync(`${ordner1}jahr-${i}-${n}.jpg`, Buffer.from(u.split(',')[1], 'base64')));
}
} catch (f) {
  abbruch = f;
} finally {
  server.kill();
}
if (abbruch) { console.error('ABBRUCH:', abbruch); process.exitCode = 1; }
const n = ergebnisse.filter((e) => e.ok).length;
console.log(`\n${n} von ${ergebnisse.length} Prüfungen bestanden.`);
if (n !== ergebnisse.length) { console.log('Nicht bestanden:'); for (const e of ergebnisse) if (!e.ok) console.log(' - ' + e.name); process.exitCode = 1; }
void EINTRAEGE;
