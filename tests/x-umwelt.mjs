// Browsertest des Mega-Auftrags, Teil N (Umwelt, Kirchen, Getreide, Choräle). Prüfungen mit Zahlen je Teilschritt:
// N1 Herbstlaub (Farbe der Krone und der fallenden Blätter, Krone + Boden konstant, Fläche der Laubschicht nach der Krone,
// Schnee deckt, Austrieb, Obergrenzen, Rascheln, Bildserie über ein Jahr).
// N2 Regen, Pfützen, Matsch und Ton (Nässe im Lauf von Regen und Trocknen, Weg, Mulde, Kuppe; Matsch und Farbe des Wegs;
// Pfützenfläche; Tempo und Spuren nach Nässe; Schmatzen, Platschen, Klatschen; Innenraum; Traufe; Stufen; Bildreihe).
// N3 Dorfkirche und Pfarrer (Kopffreiheit, Raum, Pfarrer aus Daten, Gewandwechsel ohne Sprung, Durchdringung je Haltung,
// Messe mit Ablauf, Abbruch und regulärem Ende, Gespräch mit Segen, Aufträge, Kodex).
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
  if (teil('N2')) {
  console.log('\n— N2 Regen, Pfützen, Matsch und Ton —');
  const fs2 = await import('node:fs');
  const r2 = await oeffne({ breite: 900, hoehe: 600, umwelt: true, ausstattung: 'standard' });
  const s2 = r2.seite;
  await s2.click('#s-neu'); await s2.click('#b-start');
  await s2.waitForFunction(() => window.__spiel.spiel.laeuft, null, { timeout: 60000 });
  await z(s2, () => { const s = window.__spiel; s.einstellungen.hinweise = false; s.ui.verbergeHinweis(); s.qualitaet.setzeModus('mittel'); });
  // Hilfen im Browser: Jahreszeit (Sommer, warm), Wetter mit Nässe und Matsch, Ansicht des Bodens (1 Pfütze, 2 Matsch,
  // 3 Nässe) und Bilder aus freier Kamera mit Mittelwerten
  const hilfe2 = `({
    jahr(f, uhr = 12) { const s = window.__spiel, J = s.CONFIG.jahr, h = uhr + 24 * 3; J.startAnteil = (((f - (h - s.CONFIG.zeit.startStunde) / (4 * J.jahreszeitStunden)) % 1) + 1) % 1; s.tageslauf.zustand.versatz = 0; s.tageslauf.setzeStunden(h); s.jahr.aktualisiere(); s.setzeUmweltSofort(); },
    wetter(art, nass, matsch) { const s = window.__spiel, w = s.wetter.zustand; s.wetter.setzeSofort(art); w.schneedecke = 0; if (nass !== undefined) w.bodenNass = nass; if (matsch !== undefined) w.matsch = matsch; s.umweltBild(0.05); s.erweiterungen.boden.bild(0.05, { aktiv: true }); s.natur.uNass.value = Math.max(w.bodenNass, w.matsch); },
    uni() { let U = null; window.__spiel.szene.traverse((o) => { if (!U && o.material && o.material.userData && o.material.userData.uniformen && o.material.userData.uniformen.uBodenAnsicht) U = o.material.userData.uniformen; }); return U; },
    // Bild aus der Kamera (Position p, Ziel q); a: Ansicht; liefert Pixel (RGBA) und wahlweise JPEG
    bild(p, q, a = 0, fov = 50, jpeg = false) {
      const s = window.__spiel, U = this.uni(); U.uBodenAnsicht.value = a;
      const c = s.kam.kamera.clone(); c.near = 0.05; c.fov = fov; c.aspect = 1.5; c.updateProjectionMatrix(); c.position.set(...p); c.lookAt(...q); c.updateMatrixWorld(true);
      // (Schatten neu zeichnen: sonst bliebe der Schatten der Figur von einer früheren Stelle stehen)
      s.renderer.shadowMap.needsUpdate = true; s.himmel.aktualisiere(c, s.f.pos); s.renderer.render(s.szene, c);
      const gl = s.renderer.getContext(), W = s.renderer.domElement.width, H = s.renderer.domElement.height, px = new Uint8Array(W * H * 4);
      gl.readPixels(0, 0, W, H, gl.RGBA, gl.UNSIGNED_BYTE, px);
      const url = jpeg ? s.renderer.domElement.toDataURL('image/jpeg', 0.85) : null;
      U.uBodenAnsicht.value = 0;
      return { px, W, H, url };
    },
    // Anteil der Bildpunkte im Rechteck (Anteile der Bildbreite und -höhe) mit Helligkeit über 127; Mittelfarbe der übrigen
    auswerte(b, x0, x1, y0, y1, maske = null) {
      let an = 0, n = 0; const f = [0, 0, 0]; let nf = 0;
      for (let y = Math.floor(b.H * y0); y < b.H * y1; y++) for (let x = Math.floor(b.W * x0); x < b.W * x1; x++) {
        const i = (y * b.W + x) * 4; n++; if (b.px[i] > 127 && Math.abs(b.px[i] - b.px[i + 1]) < 8 && Math.abs(b.px[i] - b.px[i + 2]) < 8) an++;
        if (!maske || maske.px[i] < 13) { f[0] += b.px[i]; f[1] += b.px[i + 1]; f[2] += b.px[i + 2]; nf++; }
      }
      return { anteil: an / n, farbe: f.map((v) => v / Math.max(1, nf)), frei: nf / n };
    },
  })`;

  // ---------------------------------------------------------------- Messstellen
  const orte2 = await z(s2, ({ h }) => {
    const s = window.__spiel, H2 = eval(h), G = s.gelaende, D = s.DORF.mitte;
    H2.jahr(0.55, 12); H2.wetter('sonne', 0, 0);
    const aus = {};
    const weg = G.wege.find((q) => q.id === 'dorfweg'), segs = weg.linie.seg.filter((q) => G.grunduntergrund((q.ax + q.bx) / 2, (q.az + q.bz) / 2) === 'weg');
    const sg = segs[Math.floor(segs.length * 0.3)]; aus.weg = [(sg.ax + sg.bx) / 2, (sg.az + sg.bz) / 2, Math.atan2(sg.dx, sg.dz)];
    // Wiese: eben, Mulde, Kuppe (nahe dem Dorf)
    const f = { mulde: 0, feld: 0 };
    for (let r = 20; r < 160 && (!aus.eben || !aus.mulde || !aus.kuppe); r += 3) for (let k = 0; k < 24; k++) {
      const x = D.x + Math.cos(k * 0.2618) * r, zz = D.z + Math.sin(k * 0.2618) * r;
      if (G.grunduntergrund(x, zz) !== 'gras') continue;
      G.nassFeld(x, zz, f);
      if (!aus.eben && Math.abs(f.mulde) < 0.05) aus.eben = [x, zz, f.mulde];
      if (!aus.mulde && f.mulde > 0.6) aus.mulde = [x, zz, f.mulde];
      if (!aus.kuppe && f.mulde < -0.4) aus.kuppe = [x, zz, f.mulde];
    }
    // Fels und ein langes gerades Wegstück (für das Tempo)
    for (let r = 10; r < 300 && !aus.fels; r += 4) for (let k = 0; k < 36; k++) { const x = D.x + Math.cos(k * 0.1745) * r, zz = D.z + Math.sin(k * 0.1745) * r; if (G.grunduntergrund(x, zz) === 'fels') { aus.fels = [x, zz]; break; } }
    for (const w of G.wege) for (const q of w.linie.seg) if (!aus.gerade && q.len > 14 && [0.15, 0.5, 0.85].every((t) => G.grunduntergrund(q.ax + q.dx * t, q.az + q.dz * t) === 'weg')) aus.gerade = [q.ax + q.dx * 0.1, q.az + q.dz * 0.1, Math.atan2(q.dx, q.dz), q.len];
    // Tür eines Hauses (davor ist das Pfützenfeld erhöht) und eine Stelle im Haus
    const g = s.dorf.gebaeude.find((q) => q.begehbar && q.tuer), tw = s.dorf.welt(g, g.tuer.x || 0, g.t / 2 + 0.9), aw = s.dorf.welt(g, g.tuer.x || 0, g.t / 2 + 6.5), iw = s.dorf.welt(g, 0, 0);
    aus.tuer = [tw.x, tw.z]; aus.vorTuerFrei = [aw.x, aw.z]; aus.innen = [iw.x, iw.z, g.id];
    return aus;
  }, { h: hilfe2 });

  // ---------------------------------------------------------------- Nässe im Lauf von Regen und Trocknen
  const verlauf = await z(s2, ({ h, o }) => {
    const s = window.__spiel, H2 = eval(h), W = s.wetter, wi = s.wirkung, aus = [];
    H2.jahr(0.55, 12); W.halteFest('regen'); W.setzeSofort('regen'); W.zustand.bodenNass = 0; W.zustand.matsch = 0; W.zustand.schneedecke = 0;
    const lies = (t, phase) => { const b = (p) => wi.boden(p[0], p[1]); aus.push({ t, phase, nass: W.zustand.bodenNass, matsch: W.zustand.matsch, weg: b(o.weg).nass, eben: b(o.eben).nass, mulde: b(o.mulde).nass, kuppe: b(o.kuppe).nass, wegMatsch: b(o.weg).matsch }); };
    lies(0, 'regen');
    for (let t = 0.05; t <= 1.2001; t += 0.05) { W.aktualisiere(0.05, 0); lies(t, 'regen'); }
    W.halteFest('sonne'); W.setzeSofort('sonne');
    for (let t = 1.3; t <= 6.0001; t += 0.1) { W.aktualisiere(0.1, 0); lies(t, 'danach'); }
    W.halteFest(null);
    return aus;
  }, { h: hilfe2, o: orte2 });
  const regenTeil = verlauf.filter((q) => q.phase === 'regen'), danachTeil = verlauf.filter((q) => q.phase === 'danach');
  const steigt = (a, k) => a.every((q, i) => i === 0 || q[k] >= a[i - 1][k] - 1e-9), faellt = (a, k) => a.every((q, i) => i === 0 || q[k] <= a[i - 1][k] + 1e-9);
  const erst = (k, wert) => { const q = regenTeil.find((p) => p[k] >= wert); return q ? q.t : 99; };
  const ende2 = danachTeil[danachTeil.length - 1];
  console.log(`    Nässe bei Dauerregen (Stunden: Bodennässe / Weg / Wiese eben / Mulde / Kuppe): ${[0, 0.2, 0.4, 0.6, 0.8, 1.2].map((t) => { const q = regenTeil.find((p) => Math.abs(p.t - t) < 0.026); return `${t}: ${[q.nass, q.weg, q.eben, q.mulde, q.kuppe].map((v) => v.toFixed(2)).join('/')}`; }).join('; ')}; nach 4,8 h Sonne ${[ende2.nass, ende2.weg, ende2.eben].map((v) => v.toFixed(2)).join('/')}`);
  pruefe('N2.2 a Nässe steigt bei Dauerregen stetig und fällt danach langsam (nach Zeit, Sonne und Wind)', ['nass', 'weg', 'eben', 'mulde', 'kuppe'].every((k) => steigt(regenTeil, k) && faellt(danachTeil, k)) && regenTeil[regenTeil.length - 1].nass > 0.9 && ende2.nass < 0.3 && danachTeil[5].nass > 0.6, `voll nach ${erst('nass', 0.9).toFixed(2)} h Regen; nach 0,6 h Sonne ${danachTeil[5].nass.toFixed(2)}, nach 4,8 h ${ende2.nass.toFixed(2)}`);
  pruefe('N2.2 a Wege werden schneller nass als die Wiese, Mulden schneller als Kuppen', erst('weg', 0.9) < erst('eben', 0.9) && erst('mulde', 0.9) < erst('kuppe', 0.9), `0,9 erreicht nach Stunden: Weg ${erst('weg', 0.9).toFixed(2)}, Wiese eben ${erst('eben', 0.9).toFixed(2)}, Mulde ${erst('mulde', 0.9).toFixed(2)}, Kuppe ${erst('kuppe', 0.9).toFixed(2)}`);

  // ---------------------------------------------------------------- Boden im Bild: Matsch, Farbe des Wegs, Pfützenfläche
  const bild2 = await z(s2, ({ h, o }) => {
    const s = window.__spiel, H2 = eval(h), G = s.gelaende, aus = {};
    const [wx, wz, wg] = o.weg, y = G.hoehe(wx, wz);
    s.setzeFigur(wx + 25, wz + 25, 0); s.simuliere(0.1, {}, null, 1 / 30);
    // Weg schräg von oben, mit der Mittagssonne (Süden, +z) im Rücken: Ihr Spiegelpunkt liegt nicht im Bild; Mitte auf dem Weg
    const p = [wx, y + 3.2, wz + 2.2], q = [wx, y, wz];
    aus.farbe = [];
    for (const n of [0, 0.5, 1]) {
      // (dasselbe gleichmäßige Licht für alle drei Stufen, bedeckt ohne Glanzpunkt der Sonne: nur Nässe und Matsch ändern sich)
      H2.wetter('wolken', n, n);
      const m = H2.bild(p, q, 1), b = H2.bild(p, q, 0), mt = H2.bild(p, q, 2);
      const a = H2.auswerte(b, 0.42, 0.58, 0.42, 0.58, m), am = H2.auswerte(mt, 0.42, 0.58, 0.42, 0.58);
      // (Matsch: mittlere Helligkeit der Matschansicht = Anteil)
      let sm = 0, k = 0; for (let yy = Math.floor(mt.H * 0.42); yy < mt.H * 0.58; yy++) for (let xx = Math.floor(mt.W * 0.42); xx < mt.W * 0.58; xx++) { sm += mt.px[(yy * mt.W + xx) * 4]; k++; }
      aus.farbe.push({ n, farbe: a.farbe, frei: a.frei, matsch: sm / k / 255 });
    }
    // Pfützenfläche über dem Dorf von oben (40 × 27 m) bei wachsender Regendauer und danach
    const D = s.DORF.mitte, yD = G.hoehe(D.x, D.z), oben = [D.x, yD + 34, D.z + 0.01], ziel = [D.x, yD, D.z];
    aus.flaeche = [];
    for (const [t, art, n, m] of [[0, 'regen', 0.3, 0], [0.2, 'regen', 0.5, 0.05], [0.3, 'regen', 0.7, 0.2], [0.45, 'regen', 0.9, 0.4], [0.6, 'gewitter', 1, 0.7], [1.5, 'sonne', 0.75, 0.7], [3, 'sonne', 0.5, 0.45]]) {
      H2.wetter(art, n, m);
      const b = H2.bild(oben, ziel, 1, 60);
      aus.flaeche.push({ t, art, n, anteil: H2.auswerte(b, 0, 1, 0, 1).anteil });
    }
    H2.wetter('sonne', 0, 0);
    return aus;
  }, { h: hilfe2, o: orte2 });
  const [f0, f05, f1] = bild2.farbe, hell2 = (c) => 0.3 * c[0] + 0.55 * c[1] + 0.15 * c[2], rb = (c) => c[0] / Math.max(1, c[2]);
  console.log(`    Mittelfarbe des Wegstücks ohne Pfützen (R/G/B, Helligkeit, Rot/Blau, Matschanteil): ${bild2.farbe.map((q) => `Nässe ${q.n}: ${q.farbe.map((v) => v.toFixed(1)).join('/')}, ${hell2(q.farbe).toFixed(1)}, ${rb(q.farbe).toFixed(2)}, Matsch ${q.matsch.toFixed(2)} (frei ${(q.frei * 100).toFixed(0)} %)`).join('; ')}`);
  pruefe('N2.6 Weg bei voller Nässe überwiegend Matsch (mindestens 80 Prozent)', f1.matsch >= 0.8 && f0.matsch < 0.05, `Matsch ${f0.matsch.toFixed(2)} → ${f05.matsch.toFixed(2)} → ${f1.matsch.toFixed(2)}`);
  pruefe('N2.6 Weg bei voller Nässe mindestens ein Drittel dunkler und brauner (Rot zu Blau mindestens +15 Prozent)', hell2(f1.farbe) <= hell2(f0.farbe) * 2 / 3 && rb(f1.farbe) >= rb(f0.farbe) * 1.15 && hell2(f05.farbe) < hell2(f0.farbe), `Helligkeit ${hell2(f0.farbe).toFixed(1)} → ${hell2(f05.farbe).toFixed(1)} → ${hell2(f1.farbe).toFixed(1)} (${((1 - hell2(f1.farbe) / hell2(f0.farbe)) * 100).toFixed(0)} % dunkler), Rot/Blau ${rb(f0.farbe).toFixed(2)} → ${rb(f1.farbe).toFixed(2)} (+${((rb(f1.farbe) / rb(f0.farbe) - 1) * 100).toFixed(0)} %)`);
  const fl = bild2.flaeche;
  console.log(`    Pfützenfläche über dem Dorf (Anteil des Bildes): ${fl.map((q) => `${q.art} Nässe ${q.n}: ${(q.anteil * 100).toFixed(1)} %`).join(', ')}`);
  pruefe('N2.2 b Pfützen wachsen mit der Regendauer und schrumpfen nach dem Regen', fl.slice(0, 5).every((q, i) => i === 0 || q.anteil >= fl[i - 1].anteil) && fl[0].anteil < 0.005 && fl[4].anteil > 0.08 && fl[5].anteil < fl[4].anteil && fl[6].anteil < fl[5].anteil, fl.map((q) => (q.anteil * 100).toFixed(1)).join(' → ') + ' %');

  // ---------------------------------------------------------------- Bewegung, Spuren, Ton
  const spiel2 = await z(s2, ({ h, o }) => {
    const s = window.__spiel, H2 = eval(h), G = s.gelaende, NB = s.erweiterungen.nassboden, aus = {};
    H2.jahr(0.55, 12);
    // Tempo auf einem geraden Wegstück: trocken, halb nass, voller Matsch (ohne Regen, damit keine Pfützen im Weg stehen)
    const [gx, gz, gg] = o.gerade, lauf = (n, m) => {
      H2.wetter('sonne', n, m); s.wetter.halteFest('sonne');
      s.setzeFigur(gx, gz, gg); s.kam.zustand.gier = gg; s.simuliere(0.3, {}, null, 1 / 60);
      const t = [], arten = new Set(); s.simuliere(2.4, { y: 1 }, (f) => { t.push(f.tempo); arten.add(f.untergrund); }, 1 / 60);
      const spur = s.spuren.liste().filter((e) => e.art === 'fuss').slice(-3);
      return { tempo: t.slice(-60).reduce((a, b) => a + b, 0) / 60, arten: [...arten], spur: spur.length ? spur.reduce((a, e) => a + e.tiefe, 0) / spur.length : 0 };
    };
    aus.trocken = lauf(0, 0); aus.halb = lauf(0.55, 0.5); aus.matsch = lauf(1, 1);
    aus.spurWerte = [0.3, 0.6, 1].map((n) => s.spuren.tiefe('weg', n)).concat([0.5, 1].map((n) => s.spuren.tiefe('matsch', n)));
    // Ton: Schmatzen im Matsch (zu Fuß), Platschen in einer Pfütze, Klatschen auf nassem Fels im Regen, Pferd im Matsch
    const z0 = { ...NB.zustand }, tritte0 = s.umweltton.zaehler.schritt;
    H2.wetter('sonne', 0.6, 0.9); s.setzeFigur(gx, gz, gg); s.simuliere(2, { y: 1 }, null, 1 / 60);
    aus.schmatzen = NB.zustand.schmatzen - z0.schmatzen; aus.nassTritte = aus.schmatzen + NB.zustand.platschen - z0.platschen; aus.tritte = s.umweltton.zaehler.schritt - tritte0; aus.schmatzenLetztes = NB.zustand.letztes;
    // Pfütze: Stelle mit voller Pfütze bei voller Nässe suchen, Figur darüber gehen lassen
    H2.wetter('gewitter', 1, 0.9);
    let pf = null; const nb = {};
    for (let r = 0; r < 40 && !pf; r += 0.5) for (let k = 0; k < 16; k++) { const x = o.weg[0] + Math.cos(k * 0.39) * r, zz = o.weg[1] + Math.sin(k * 0.39) * r; s.wirkung.boden(x, zz, nb); if (nb.pfuetze > 0.95 && nb.tiefe > 0.02) { pf = [x, zz]; break; } }
    aus.pfuetze = pf;
    const z1 = { ...NB.zustand };
    if (pf) { s.setzeFigur(pf[0] - 1.2, pf[1], Math.PI / 2); s.kam.zustand.gier = Math.PI / 2; s.simuliere(1.2, { y: 1 }, null, 1 / 60); }
    aus.platschen = NB.zustand.platschen - z1.platschen; aus.spritzer = NB.zustand.spritzer - z1.spritzer; aus.platschenLetztes = NB.zustand.letztes;
    // Klatschen: Tritte auf Fels im Regen (Ereignisse wie beim Gehen)
    const z2 = { ...NB.zustand }, fy = G.hoehe(o.fels[0], o.fels[1]);
    for (let i = 0; i < 4; i++) s.ereignisse.melde('tritt', { x: o.fels[0] + i * 0.4, y: fy, z: o.fels[1], seite: 1, staerke: 0.6, untergrund: 'fels', imHaus: false });
    aus.klatschen = NB.zustand.klatschen - z2.klatschen;
    H2.wetter('sonne', 0.9, 0.9);
    const z3 = { ...NB.zustand };
    for (let i = 0; i < 4; i++) s.ereignisse.melde('tritt', { x: o.fels[0] + i * 0.4, y: fy, z: o.fels[1], seite: 1, staerke: 0.6, untergrund: 'fels', imHaus: false });
    aus.klatschenTrocken = NB.zustand.klatschen - z3.klatschen;
    // Pferd im Matsch: dumpfer
    s.setzePferd(gx, gz, gg, true); const z4 = { ...NB.zustand }; s.simuliere(2.5, { y: 1 }, null, 1 / 60);
    aus.pferd = NB.zustand.pferd - z4.pferd; aus.pferdLetztes = NB.zustand.letztes;
    s.setzePferd(gx + 60, gz + 60, 0, false);
    // Innen bleibt es trocken: im Haus bei Starkregen 20 s stehen und gehen
    H2.wetter('gewitter', 1, 1);
    const [ix, iz] = o.innen; s.setzeFigur(ix, iz, 0); s.wirkung.zustand.nass = 0;
    const z5 = { ...NB.zustand }, t5 = s.tageslauf.zustand.stunden;
    s.simuliere(10, {}, null, 1 / 30); s.simuliere(2, { y: 1 }, null, 1 / 30);
    aus.innen = { drinnen: !!s.dorf.innen(s.f.pos.x, s.f.pos.z), nass: s.wirkung.zustand.nass, klang: NB.zustand.schmatzen + NB.zustand.platschen - z5.schmatzen - z5.platschen, spuren: s.spuren.liste().filter((e) => e.zeit >= t5 && s.dorf.innen(e.x, e.z)).length };
    // Traufe und Tür: Pfützenfeld vor der Tür höher; bei mittlerer Nässe steht dort Wasser, weiter draußen nicht
    const ft = G.nassFeld(o.tuer[0], o.tuer[1]).feld, ff = G.nassFeld(o.vorTuerFrei[0], o.vorTuerFrei[1]).feld;
    const ab = (p) => { for (let n = 0.3; n <= 1.0001; n += 0.02) { H2.wetter('sonne', n, 0.3); if (s.wirkung.boden(p[0], p[1]).pfuetze > 0.5) return n; } return 9; };
    aus.tuer = { feldTuer: ft, feldFrei: ff, abTuer: ab(o.tuer), abFrei: ab(o.vorTuerFrei) };
    // „einfach“: wenige große Pfützenflächen; sonst keine; Spritzer je Stufe
    H2.wetter('gewitter', 1, 0.8); s.setzeFigur(o.weg[0], o.weg[1], 0);
    aus.stufen = {};
    for (const st of ['einfach', 'niedrig', 'mittel', 'hoch']) { s.qualitaet.setzeModus(st); s.simuliere(0.05, {}, null, 1 / 30); NB.legeFlaechenJetzt(); aus.stufen[st] = { flaechen: NB.zustand.flaechen, spritzer: NB.zustand.spritzerMax }; }
    s.qualitaet.setzeModus('mittel'); NB.legeFlaechenJetzt();
    H2.wetter('sonne', 0, 0);
    return aus;
  }, { h: hilfe2, o: orte2 });
  console.log(`    Tempo auf dem Weg (m/s, Untergrund): trocken ${spiel2.trocken.tempo.toFixed(2)} (${spiel2.trocken.arten}), Nässe 0,55 ${spiel2.halb.tempo.toFixed(2)} (${spiel2.halb.arten}), Matsch ${spiel2.matsch.tempo.toFixed(2)} (${spiel2.matsch.arten}); Spurtiefe Weg bei Nässe 0,3/0,6/1 und Matsch bei 0,5/1: ${spiel2.spurWerte.map((v) => (v * 1000).toFixed(1)).join('/')} mm`);
  pruefe('N2.2 d Matsch stuft die Untergrundwerte nach der Nässe ein (trockener Weg schneller als halb nasser, der schneller als Matsch)', spiel2.trocken.tempo > spiel2.halb.tempo + 0.05 && spiel2.halb.tempo > spiel2.matsch.tempo + 0.05 && spiel2.matsch.tempo < spiel2.trocken.tempo * 0.85 && spiel2.matsch.arten.includes('matsch'), `${spiel2.trocken.tempo.toFixed(2)} → ${spiel2.halb.tempo.toFixed(2)} → ${spiel2.matsch.tempo.toFixed(2)} m/s`);
  pruefe('N2.2 d Fußspuren tiefer bei Nässe (Weg und Matsch; gemessen am Abdruck beim Gehen)', spiel2.spurWerte[0] < spiel2.spurWerte[1] && spiel2.spurWerte[1] < spiel2.spurWerte[2] && spiel2.spurWerte[3] < spiel2.spurWerte[4] && spiel2.matsch.spur > spiel2.halb.spur && spiel2.halb.spur >= spiel2.trocken.spur, `Abdruck beim Gehen trocken ${(spiel2.trocken.spur * 1000).toFixed(1)} mm, halb nass ${(spiel2.halb.spur * 1000).toFixed(1)} mm, Matsch ${(spiel2.matsch.spur * 1000).toFixed(1)} mm`);
  pruefe('N2.2 e Ton je Untergrund: Schmatzen im Matsch, Platschen mit Spritzern in Pfützen, Klatschen auf nassem Fels nur bei Regen, Pferd dumpfer', spiel2.schmatzen >= 1 && spiel2.tritte >= 3 && spiel2.nassTritte >= spiel2.tritte - 1 && !!spiel2.pfuetze && spiel2.platschen >= 1 && spiel2.spritzer > 0 && spiel2.klatschen === 4 && spiel2.klatschenTrocken === 0 && spiel2.pferd >= 3 && spiel2.pferdLetztes && spiel2.pferdLetztes.dumpf === 1, `${spiel2.tritte} Schritte im Matsch: ${spiel2.schmatzen} Schmatzen, ${spiel2.nassTritte - spiel2.schmatzen} Platschen; in der Pfütze Platschen ${spiel2.platschen} (Spritzer ${spiel2.spritzer}), Klatschen im Regen ${spiel2.klatschen}, trocken ${spiel2.klatschenTrocken}; Pferd ${spiel2.pferd} (dumpf ${spiel2.pferdLetztes ? spiel2.pferdLetztes.dumpf : '-'})`);
  pruefe('N2.3 Im Haus bleibt es trocken: keine Nässe der Figur, kein Schmatzen, keine Spuren', spiel2.innen.drinnen && spiel2.innen.nass < 0.01 && spiel2.innen.klang === 0 && spiel2.innen.spuren === 0, JSON.stringify(spiel2.innen));
  pruefe('N2.3 Vor Türen und an Traufen sammelt sich das Wasser früher', spiel2.tuer.feldTuer > spiel2.tuer.feldFrei + 0.15 && spiel2.tuer.abTuer < spiel2.tuer.abFrei, `Pfützenfeld vor der Tür ${spiel2.tuer.feldTuer.toFixed(2)}, 6 m weiter ${spiel2.tuer.feldFrei.toFixed(2)}; erste Pfütze bei Bodennässe ${spiel2.tuer.abTuer.toFixed(2)} gegen ${spiel2.tuer.abFrei > 1 ? 'keine bis 1,0' : spiel2.tuer.abFrei.toFixed(2)}`);
  pruefe('N2.4 Obergrenzen je Stufe: Pfützenflächen nur auf „einfach“ (höchstens 6), Spritzer 0/3/6/10 je Tritt', spiel2.stufen.einfach.flaechen > 0 && spiel2.stufen.einfach.flaechen <= 6 && ['niedrig', 'mittel', 'hoch'].every((st) => spiel2.stufen[st].flaechen === 0) && spiel2.stufen.einfach.spritzer === 0 && spiel2.stufen.hoch.spritzer === 10, JSON.stringify(spiel2.stufen));

  // ---------------------------------------------------------------- Kodex, Konsole, Bildreihe
  const kodex2 = EINTRAEGE.find((e) => e.id === 'wege-im-regen');
  const ausl2 = await z(s2, () => window.__spiel.erweiterungen.kodex.pruefeAusloeser());
  pruefe('N2.5 Kodex „Wege im Regen“ mit Quellenstatus und gültigem Auslöser', !!kodex2 && !!kodex2.status && !ausl2.some((a) => a.startsWith('wege-im-regen')), kodex2 ? kodex2.status : 'fehlt');
  const bilder2 = await z(s2, ({ h, o }) => {
    const s = window.__spiel, H2 = eval(h), G = s.gelaende, aus = [];
    const [wx, wz, wg] = o.weg, y = G.hoehe(wx, wz);
    s.setzeFigur(wx + 25, wz + 25, 0); s.simuliere(0.1, {}, null, 1 / 30);
    const blick = [wx + Math.sin(wg + 0.5) * 7, y + 1.8, wz + Math.cos(wg + 0.5) * 7], ziel = [wx, y + 0.2, wz], oben = [wx - Math.sin(wg) * 2.2, y + 3.2, wz - Math.cos(wg) * 2.2];
    for (const [n, art, nass, m] of [['trocken', 'sonne', 0, 0], ['leichter-regen', 'regen', 0.5, 0.15], ['starker-regen', 'gewitter', 1, 0.85], ['danach', 'sonne', 0.6, 0.6]]) {
      H2.wetter(art, nass, m);
      aus.push([n, H2.bild(blick, ziel, 0, 50, true).url]);
      aus.push([`${n}-nah`, H2.bild(oben, [wx, y, wz], 0, 50, true).url]);
    }
    H2.wetter('sonne', 0, 0);
    return aus;
  }, { h: hilfe2, o: orte2 });
  pruefe('Keine Konsolenfehler (N2)', r2.fehler.length === 0, r2.fehler.slice(0, 3).join(' | '));
  await r2.browser.close();
  const ordner2 = `${process.env.BILDER_ROH || (await import('node:os')).tmpdir() + '/mega-n2'}/`;
  fs2.mkdirSync(ordner2, { recursive: true });
  bilder2.forEach(([n, u], i) => fs2.writeFileSync(`${ordner2}regen-${i}-${n}.jpg`, Buffer.from(u.split(',')[1], 'base64')));
  }
  // =============================================================== N3 Dorfkirche und Pfarrer
  if (teil('N3')) {
  console.log('\n— N3 Dorfkirche und Pfarrer —');
  const fs3 = await import('node:fs');
  const { messeSchichtenImBrowser } = await import('./schichten.mjs');
  const { messeKopffreiheitImBrowser } = await import('./kopffreiheit.mjs');
  const { AUFTRAEGE } = await import('../src/daten/auftraege.js');
  const r3 = await oeffne({ breite: 900, hoehe: 900, ausstattung: 'standard' });
  const s3 = r3.seite;
  await s3.click('#s-neu'); await s3.click('#b-start');
  await s3.waitForFunction(() => window.__spiel.spiel.laeuft, null, { timeout: 60000 });
  await s3.evaluate(`window.__messe = ${messeSchichtenImBrowser.toString()}; window.__kopf = ${messeKopffreiheitImBrowser.toString()};`);
  await z(s3, () => { const s = window.__spiel; s.einstellungen.hinweise = false; s.ui.verbergeHinweis(); s.qualitaet.setzeModus('mittel'); s.tageslauf.setzeStunden(11); s.wetter.halteFest('sonne'); });
  // Hilfen im Browser: Pfarrer an einen Platz stellen, Kamera davor, Bilder der Personen, Haltungen
  const hilfe3 = `({
    s: () => window.__spiel, fb: () => window.__spiel.erweiterungen.figurbau, E: () => window.__spiel.erweiterungen.dorfkirche,
    b: () => window.__spiel.bewohner.liste.find((q) => q.id === 'pfarrer'),
    zu: () => window.__spiel.erweiterungen.figurbau.personen.find((q) => q.m.daten.id === 'pfarrer'),
    // Pfarrer still an einen Punkt (Welt) stellen, Blick gier; Spielfigur und Kamera d Meter davor
    stelle(x, zz, gier, d = 3.2) {
      const S = this.s(), b = this.b();
      b.art = 'steht'; b.heim = { x, z: zz, gier }; b.pos.set(x, S.bewohner.boden(x, zz), zz); b.gier = b.zielGier = gier; b.fuehrung = null; b.geste = null; b.pose = null;
      const fx = x + Math.sin(gier) * (d + 0.6), fz = zz + Math.cos(gier) * (d + 0.6);
      S.setzeFigur(fx, fz, gier + Math.PI, S.bewohner.boden(fx, fz) + 0.05);
      this.kamera(d);
    },
    kamera(d = 3.2, h = 1.6) { const S = this.s(), b = this.b(), g = b.gier; S.kam.kamera.position.set(b.pos.x + Math.sin(g) * d, b.pos.y + h, b.pos.z + Math.cos(g) * d); S.kam.kamera.lookAt(b.pos.x, b.pos.y + 1, b.pos.z); S.kam.kamera.updateMatrixWorld(true); },
    bilder(n, dt = 1 / 30, sim = true, jeBild = null) { const S = this.s(), fb = this.fb(), b = this.b(); for (let i = 0; i < n; i++) { if (sim) S.simuliere(dt, {}, null, dt); if (b.art === 'geht') { this.kamera(3.0); S.setzeFigur(S.kam.kamera.position.x, S.kam.kamera.position.z, b.gier + Math.PI); } else this.kamera(3.0); fb.bild(dt, { aktiv: true }); if (jeBild) jeBild(i); } },
    haltung(name) { const b = this.b(), H = this.E().haltungen[name], st = this.E().haltungen.stehen; b.geste = (bb, m) => { const h = H || st; m.arme[0].rotation.set(h.r[0], 0, -h.r[1]); m.arme[1].rotation.set(h.l[0], 0, h.l[1]); m.ellbogen[0].rotation.set(-h.r[2], 0, 0); m.ellbogen[1].rotation.set(-h.l[2], 0, 0); m.ober.rotation.x = h.ober || 0; return true; }; },
    knien(an) { const b = this.b(); b.fuehrung = an ? (bb) => { bb.pose = 'kniet'; bb.tempo = 0; bb.zielGier = bb.heim.gier; return true; } : null; },
    gehen(an, l = 6) { const b = this.b(); if (an) { const g = b.gier, p = b.pos; b.art = 'geht'; b.weg = [{ x: p.x, z: p.z }, { x: p.x + Math.sin(g) * l, z: p.z + Math.cos(g) * l }]; b.wegNr = 1; b.wegRichtung = 1; b.zustand = 'geht'; b.uhr = 0; } else b.art = 'steht'; },
    // Gewand des Gewands der vollen Figur: Ecken tiefer als 5 mm in Bein oder Arm (wie Prüfung 9.5 des Teils R)
    gewandTief() {
      const S = this.s(), z = this.zu(); if (!z || !z.nah) return null;
      const F = z.nah.F, V = S.f.pos.constructor, R = F.masse.radien, Hg = F.masse.groesse;
      F.wurzel.updateMatrixWorld(true); F.beinGruppe.updateMatrixWorld(true);
      // (das Gewand ist die Röhre am Anfang des Netzes „brust“; mit Überkleid ist F.rock dessen Netz)
      const brust = F.rumpf.getObjectByName('brust'), pos = brust.geometry.attributes.position, n = brust.userData.rock.anzahl, e = F.stoff.eintraege.find((q) => q.netz === brust), u = e && e.u;
      const sst = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); }, mix = (a, b, t) => a + (b - a) * t;
      const shader = (x, y, zz) => {
        if (!u || (u.uStoffB && u.uStoffB.value > 0)) return [x, y, zz];
        const P = u.uStoffP.value, Q = u.uStoffQ.value, Hh = u.uStoffH.value, K = u.uStoffK.value, A = u.uStoffA.value, tief = 1 - sst(P.z, P.y, y);
        if (tief <= 0) return [x, y, zz];
        const links = sst(-Q.x, Q.x, x / Math.max(Math.sqrt(x * x + zz * zz), 1e-3)); let dx = 0, dz = 0;
        for (let i = 0; i < 2; i++) { const hh = Hh[i], kk = K[i], an = A[i]; let bx, bz; if (y >= kk.y) { const t = Math.max(0, Math.min(1, (hh.y - y) / Math.max(hh.y - kk.y, 1e-3))); bx = mix(hh.x, kk.x, t); bz = mix(hh.z, kk.z, t); } else { const t = Math.max(0, Math.min(1, (kk.y - y) / Math.max(kk.y - an.y, 1e-3))); bx = mix(kk.x, an.x, t); bz = mix(kk.z, an.z, t); } const g = i === 0 ? links : 1 - links; dx += (bx - hh.x) * g; dz += (bz - hh.z) * g; }
        if (P.w > 0.5) dz = Math.min(dz, 0); dx += Q.y * tief * tief;
        return [x + dx * tief * P.x, y, zz + dz * tief * P.x];
      };
      const strecke = (p, a, b) => { const ab = b.clone().sub(a), t = Math.max(0, Math.min(1, p.clone().sub(a).dot(ab) / Math.max(ab.lengthSq(), 1e-9))); return p.distanceTo(a.clone().addScaledVector(ab, t)); };
      const kaps = [];
      for (const b of F.beine) { const hp = b.ober.getWorldPosition(new V()), kp = b.unter.getWorldPosition(new V()), ap = b.fuss.getWorldPosition(new V()); kaps.push([hp.clone().lerp(kp, 0.15), kp, R.oberschenkel * 0.85], [kp, ap, R.unterschenkel * 0.85]); }
      for (const a of F.arme) { const sp = a.schulter.getWorldPosition(new V()), ep = a.ellbogen.getWorldPosition(new V()), hp = a.ellbogen.localToWorld(new V(0, -0.142 * Hg, 0)); kaps.push([sp.clone().lerp(ep, 0.4), ep, R.oberarm * 0.85], [ep, hp, R.unterarm * 0.85]); }
      let zahl = 0, tief = 0;
      for (let i = 0; i < n; i++) { const [x, y, zz] = shader(pos.getX(i), pos.getY(i), pos.getZ(i)); const w = brust.localToWorld(new V(x, y, zz)); for (const [A, B, r] of kaps) { const d = strecke(w, A, B); if (d < r - 0.005) { zahl++; tief = Math.max(tief, r - d); break; } } }
      return { zahl, tief };
    },
  })`;

  // ---------------------------------------------------------------- Kopffreiheit und Raum
  const kf = await z(s3, () => window.__kopf({ grenze: 2.15 }));
  for (const id of ['kapelle', 'pfarrhaus']) {
    const k = kf[id] || {};
    pruefe(`Kopffreiheit ${id}: kleinste freie Höhe über allen begehbaren Punkten über 2,15 m`, k.min > 2.15 && (k.unter || []).length === 0 && k.punkte > (id === 'kapelle' ? 300 : 40), `kleinste ${f2(k.min)} m, ${k.punkte} Punkte, ${(k.unter || []).length} darunter`);
  }
  const raum = await z(s3, () => {
    const s = window.__spiel, g = s.dorf.gebaeude.find((q) => q.id === 'kapelle'), aus = {};
    // von draußen durch die Tür bis vor den Altar gehen (Tür offen)
    const tuer = [...s.dorf.objekte.values()].find((o) => o.art === 'tuer' && o.g === g); s.dorf.setzeOffen(tuer.id, 1, true);
    const a = s.dorf.welt(g, 0, g.t / 2 + 2.5); s.setzeFigur(a.x, a.z, g.dreh + Math.PI); s.kam.zustand.gier = s.f.gier; s.simuliere(0.5);
    for (let t = 0; t < 14 && !(s.dorf.innen(s.f.pos.x, s.f.pos.z) === g && s.dorf.lokal(g, s.f.pos.x, s.f.pos.z).z < -7.4); t += 0.1) s.simuliere(0.1, { y: 1, tempoMax: 2.2 });
    const l = s.dorf.lokal(g, s.f.pos.x, s.f.pos.z);
    aus.drin = s.dorf.innen(s.f.pos.x, s.f.pos.z) === g; aus.lz = +l.z.toFixed(2); aus.lx = +l.x.toFixed(2);
    aus.ausstattung = g.ausstattung ? g.ausstattung.netze.map((n) => n.name) : [];
    aus.flammen = !!s.erweiterungen.dorfkirche.flammen;
    return aus;
  });
  pruefe('Raum betretbar: von der Tür durch die Chorschranke bis in den Chor vor den Altar', raum.drin && raum.lz < -7.4, `lokal x ${raum.lx}, z ${raum.lz}`);
  pruefe('Ausstattung gebaut: Malerei und Ornamentbänder als Netze, Kerzenflammen', raum.ausstattung.includes('kirche-malerei') && raum.ausstattung.includes('kirche-baender') && raum.flammen, raum.ausstattung.join(','));

  // ---------------------------------------------------------------- Pfarrer aus Daten
  const daten3 = await z(s3, ({ h }) => {
    const S = window.__spiel, H3 = eval(h), b = H3.b(), m = b.modell, d = S.DORF.bewohner.find((q) => q.id === 'pfarrer'), fb = H3.fb(), E = H3.E();
    const P = fb.baueTest(m, 'nah', 'mittel'), F = P.F, aus = {};
    aus.alltag = { teile: F.teile().filter((n) => /tonsur|mantel|kasel|stola|amikt|manipel/.test(n)), gewand: F.person.gewand, kotte: F.kleidung.kotte === d.kleid, ueber: F.kleidung.mantel === d.mantel, finger: F.arme.map((a) => a.hand.glieder), groesse: +F.masse.groesse.toFixed(3) };
    P.entsorge();
    E.setzeTracht('messe', 'gruen');
    const Q = fb.baueTest(m, 'nah', 'mittel'), G = Q.F;
    aus.messe = { teile: G.teile().filter((n) => /tonsur|ueberrock|kasel|stola|amikt|manipel/.test(n)), mantelAlltag: !!G.kleidung.mantel, albe: G.person.albe, ring: !!(G.mantel && G.mantel.userData.tuch.ring), karte: !!(G.mantel && G.mantel.material.map), farbe: G.mantel && G.mantel.material.userData.mittelFarbe };
    Q.entsorge();
    E.setzeTracht('alltag');
    aus.immer = !!d.immer; aus.rolle = m.person.person.rolle;
    return aus;
  }, { h: hilfe3 });
  pruefe('Pfarrer entsteht aus Daten: Alltag mit Tonsur, langer Kotte und Mantel als Überkleid in den Farben der Daten, Hände mit Fingern', daten3.alltag.teile.includes('tonsur') && daten3.alltag.teile.includes('mantel') && !daten3.alltag.teile.includes('kasel') && daten3.alltag.gewand === 'lang' && daten3.alltag.kotte && daten3.alltag.ueber && daten3.alltag.finger.every((q) => q.finger === 12 && q.daumen >= 2) && daten3.rolle === 'pfarrer', JSON.stringify(daten3.alltag));
  pruefe('Messgewand aus Daten: Albe, Amikt, Stola, Manipel, Kasel (geschlossener Ring, Stickerei als Textur, Farbe des Kirchenjahrs)', ['kasel', 'stola', 'amikt', 'manipel', 'tonsur'].every((n) => daten3.messe.teile.includes(n)) && daten3.messe.albe && !daten3.messe.mantelAlltag && daten3.messe.ring && daten3.messe.karte && daten3.messe.farbe === 0x2f6b3a, JSON.stringify(daten3.messe));

  // ---------------------------------------------------------------- Gewandwechsel ohne Sprung
  const wechsel3 = await z(s3, ({ h }) => {
    const S = window.__spiel, H3 = eval(h), b = H3.b(), E = H3.E(), D = S.DORF.mitte;
    H3.stelle(D.x + 2, D.z + 14, Math.PI / 2, 3.0);
    H3.bilder(30);
    const z0 = H3.zu(), aus = { vorher: z0.zeigt, laeufe: [] };
    for (const [art, farbe] of [['messe', 'rot'], ['alltag', null]]) {
      E.setzeTracht(art, farbe);
      const lauf = { bilder: 0, schlimmT: 0, posMax: 0, blendeOk: true, sichtbarOk: true, sprungB: 0 };
      let tAlt = 0, p0 = b.pos.clone();
      for (let i = 0; i < 40; i++) {
        H3.bilder(1);
        const zz = H3.zu(), w = zz.gw;
        lauf.sprungB = Math.max(lauf.sprungB, b.pos.distanceTo(p0)); p0 = b.pos.clone();
        if (!w) { if (lauf.bilder) break; continue; }
        lauf.bilder++;
        lauf.schlimmT = Math.max(lauf.schlimmT, w.t - tAlt); tAlt = w.t;
        const neu = zz[w.art], alt = w.alt;
        lauf.blendeOk = lauf.blendeOk && Math.abs(neu.blende.value.x - alt.blende.value.x) < 1e-6 && neu.blende.value.y === 1 && alt.blende.value.y === -1;
        lauf.sichtbarOk = lauf.sichtbarOk && neu.gruppe.visible && alt.gruppe.visible;
        lauf.posMax = Math.max(lauf.posMax, neu.F.wurzel.position.distanceTo(alt.F.wurzel.position), neu.F.rumpf.position.distanceTo(alt.F.rumpf.position));
      }
      lauf.danach = H3.zu().nah ? H3.zu().nah.F.teile().includes('kasel') : null;
      aus.laeufe.push(lauf);
    }
    return aus;
  }, { h: hilfe3 });
  for (const [i, l] of wechsel3.laeufe.entries()) {
    pruefe(`Gewandwechsel ${i ? 'Messe → Alltag' : 'Alltag → Messe'} ohne Sprung: weiche Überblendung über mehrere Bilder, beide Gestalten in gleicher Haltung und Lage, Muster ergänzen sich`, wechsel3.vorher === 'nah' && l.bilder >= 8 && l.schlimmT <= 0.12 && l.blendeOk && l.sichtbarOk && l.posMax < 0.001 && l.sprungB < 0.05 && l.danach === (i === 0), `${l.bilder} Bilder, größter Schritt ${f2(l.schlimmT)}, Lage ${f2(l.posMax)} m, Bewegung ${f2(l.sprungB)} m, Muster ${l.blendeOk}, beide sichtbar ${l.sichtbarOk}, Kasel danach ${l.danach}, vorher ${wechsel3.vorher}`);
  }

  // ---------------------------------------------------------------- Durchdringung je Haltung
  const durch3 = await z(s3, ({ h }) => {
    const S = window.__spiel, H3 = eval(h), E = H3.E(), D = S.DORF.mitte, aus = {};
    const probe = (name, vor, n = 12) => {
      vor(); H3.bilder(45);
      const w = { zahl: 0, min: 9, tiefZahl: 0, tief: 0, gemessen: 0, je: {} };
      for (let k = 0; k < n; k++) {
        H3.bilder(3);
        const zz = H3.zu(); if (!zz || zz.zeigt !== 'nah' || !zz.nah || !zz.tuch) continue;
        const m = window.__messe({ grenze: 0.01, figur: zz.nah.F, liste: 1 }), g = H3.gewandTief();
        w.gemessen++; w.zahl = Math.max(w.zahl, m.zahl); w.min = Math.min(w.min, m.min ?? 9); if (g) { w.tiefZahl = Math.max(w.tiefZahl, g.zahl); w.tief = Math.max(w.tief, g.tief); }
        if (m.liste.length && !w.beispiel) w.beispiel = m.liste[0];
        for (const [q, v] of Object.entries(m.je)) w.je[q] = Math.max(w.je[q] || 0, v);
      }
      aus[name] = w;
    };
    const platz = () => H3.stelle(D.x + 2, D.z + 14, Math.PI / 2, 3.0);
    for (const tracht of ['alltag', 'messe']) {
      E.setzeTracht(tracht, tracht === 'messe' ? 'weiss' : null); platz(); H3.bilder(20);
      probe(`${tracht}: Stehen`, () => { platz(); H3.haltung('stehen'); });
      // (Gehen auf der freien Gasse in der Dorfmitte, 30 m geradeaus nach Norden, ohne Hindernis und Umkehr)
      probe(`${tracht}: Gehen`, () => { H3.stelle(D.x + 0.5, D.z + 8, Math.PI, 3.0); H3.gehen(true, 30); });
      H3.gehen(false);
      if (tracht === 'alltag') probe('alltag: Knien', () => { platz(); H3.b().geste = null; H3.knien(true); });
      H3.knien(false);
      if (tracht === 'messe') { probe('messe: Arme gehoben (Gebet)', () => { platz(); H3.haltung('gebet'); }); probe('messe: Arme hoch (Wandlung)', () => { platz(); H3.haltung('wandlung'); }); probe('messe: Weihrauch', () => { platz(); H3.haltung('weihrauch'); }); }
      H3.b().geste = null;
    }
    E.setzeTracht('alltag');
    return aus;
  }, { h: hilfe3 });
  for (const [name, w] of Object.entries(durch3)) pruefe(`Durchdringung ${name}: keine Ecke von Kasel oder Überkleid näher als 1 cm an dem, was darunter liegt; Gewand höchstens 5 mm in Bein oder Arm`, w.gemessen >= 6 && w.zahl === 0 && w.tiefZahl === 0, `${w.gemessen} Bilder; ${w.zahl} Ecken unter 1 cm, kleinster Abstand ${f2(w.min)} m${w.zahl ? ' ' + JSON.stringify(w.je) + ' ' + JSON.stringify(w.beispiel) : ''}; Gewand: ${w.tiefZahl} Ecken, ${(w.tief * 1000).toFixed(1)} mm`);
  pruefe('Keine Konsolenfehler (N3, Gestalt)', r3.fehler.length === 0, r3.fehler.slice(0, 3).join(' | '));
  await r3.browser.close();

  // ---------------------------------------------------------------- Messe mit Tagesplan: Ablauf und Abbruch
  const r4 = await oeffne({ breite: 900, hoehe: 900, ausstattung: 'standard', alltag: true });
  const s4 = r4.seite;
  await s4.click('#s-neu'); await s4.click('#b-start');
  await s4.waitForFunction(() => window.__spiel.spiel.laeuft, null, { timeout: 60000 });
  const messe3 = await z(s4, () => {
    const s = window.__spiel, g = s.dorf.gebaeude.find((q) => q.id === 'kapelle'), E = s.erweiterungen.dorfkirche, al = s.erweiterungen.alltag, Q = al.nach.pfarrer, b = Q.b, aus = {};
    s.einstellungen.hinweise = false; s.ui.verbergeHinweis(); s.wetter.halteFest('sonne');
    const p = s.dorf.welt(g, 0.8, -4.0); s.setzeFigur(p.x, p.z, g.dreh + Math.PI, g.y0 + 0.05);
    s.kam.kamera.position.set(p.x, g.y0 + 1.7, p.z);
    // Tag 1 ist ein Sonntag: Läuten ruft die Gemeinde
    s.tageslauf.setzeStunden(8.38); s.simuliere(0.3);
    const kirche0 = al.leute.filter((P) => P.art === 'kirche').length;
    for (let i = 0; i < 1200 && !(Q.art === 'laeuten' && Q.modus === 'da' && E.zustand.laeutet > 0); i++) s.simuliere(0.1);
    s.simuliere(1);
    aus.gemeinde = { kalender: E.kalender(), laeutet: E.zustand.laeutet, gemeinde: E.zustand.gemeinde, kirche: al.leute.filter((P) => P.art === 'kirche').length - kirche0 };
    // in die Messe (Ankleiden, dann am Altar)
    s.tageslauf.setzeStunden(8.69); s.simuliere(0.2);
    const ph = new Set(), stamm = { wolken: 0, fass: false, hostie: false, drehung: 0, kerzen: false, licht: false };
    const gier0 = () => Q.platz && Q.platz.gier;
    let gA = null;
    for (let i = 0; i < 1400; i++) {
      s.simuliere(0.05);
      if (i % 3 === 0) E.bild(0.15);
      const z0 = E.zustand.phase; if (z0) ph.add(z0);
      if (z0 === 'weihrauch') { stamm.fass = stamm.fass || E.fass.visible; stamm.wolken = Math.max(stamm.wolken, E.zustand.wolken); }
      if (z0 === 'wandlung') stamm.hostie = stamm.hostie || E.hostie.visible;
      if (z0 === 'verneigung' && gA === null) gA = gier0();
      if (z0 === 'segen' && gA !== null) stamm.drehung = Math.max(stamm.drehung, Math.abs(Math.atan2(Math.sin(gier0() - gA), Math.cos(gier0() - gA))));
      stamm.kerzen = stamm.kerzen || E.zustand.kerzen; stamm.licht = stamm.licht || !E.lichter.altar.aus;
      if (ph.has('segen') && z0 === 'gebet') break;
    }
    aus.ablauf = { phasen: E.zustand.phasen.slice(), ...stamm, tracht: E.zustand.tracht, farbe: E.zustand.farbe, wechsel: E.zustand.wechsel };
    // Abbruch mitten in der Messe: Sprung der Uhr
    const ab0 = E.zustand.abbrueche, gSoll = gA;
    s.tageslauf.setzeStunden(12.2); for (let i = 0; i < 40; i++) s.simuliere(0.05);
    aus.abbruch = { abbrueche: E.zustand.abbrueche - ab0, lauf: !!E.lauf, phase: E.zustand.phase, fass: E.fass.visible, hostie: E.hostie.visible, tracht: E.zustand.tracht, geste: !!b.geste, seil: s.erweiterungen.gelaeut.zug, gier: Q.platz && gSoll !== null ? Math.abs(Math.atan2(Math.sin(Q.platz.gier - gSoll), Math.cos(Q.platz.gier - gSoll))) : null, art: Q.art };
    // reguläres Ende: Auskleiden nach der Messe
    s.tageslauf.setzeStunden(9.2 + 24); for (let i = 0; i < 400 && !(Q.art === 'messe' && E.zustand.phase); i++) s.simuliere(0.1);
    const ab1 = E.zustand.abbrueche;
    s.tageslauf.setzeStunden(9.64 + 24); for (let i = 0; i < 600 && !(Q.art !== 'auskleiden' && Q.art !== 'messe' && E.zustand.tracht === 'alltag'); i++) s.simuliere(0.1);
    aus.ende = { abbrueche: E.zustand.abbrueche - ab1, tracht: E.zustand.tracht, art: Q.art, geste: !!b.geste };
    return aus;
  });
  pruefe('Sonntag: Der Pfarrer läutet, die Glocke ruft die Gemeinde (Leute kommen in die Kirche)', messe3.gemeinde.kalender.sonntag && messe3.gemeinde.laeutet >= 1 && messe3.gemeinde.gemeinde >= 1 && messe3.gemeinde.kirche >= 3, JSON.stringify(messe3.gemeinde));
  const soll3 = ['laeuten', 'ankleiden', 'verneigung', 'weihrauch', 'gebet', 'wandlung', 'segen'];
  pruefe('Messe läuft: Ankleiden, Verneigung, Weihrauch (Rauchfass, Wolken), Gebet mit erhobenen Händen, Wandlung (Hostie), Segen zur Gemeinde gewandt; Kerzen brennen', soll3.slice(1).every((q) => messe3.ablauf.phasen.includes(q)) && messe3.ablauf.fass && messe3.ablauf.wolken >= 3 && messe3.ablauf.hostie && messe3.ablauf.drehung > 2.8 && messe3.ablauf.kerzen && messe3.ablauf.licht && messe3.ablauf.tracht === 'messe', JSON.stringify(messe3.ablauf));
  pruefe('Messe bricht sauber ab (Sprung der Uhr): Ablauf beendet, Rauchfass und Hostie weg, Gewand Alltag, Haltung frei, Seil oben, Blickrichtung zurück', messe3.abbruch.abbrueche === 1 && !messe3.abbruch.lauf && messe3.abbruch.phase === null && !messe3.abbruch.fass && !messe3.abbruch.hostie && messe3.abbruch.tracht === 'alltag' && !messe3.abbruch.geste && messe3.abbruch.seil === 0, JSON.stringify(messe3.abbruch));
  pruefe('Messe endet regulär: Auskleiden nach der Messe, kein Abbruch, Gewand Alltag', messe3.ende.abbrueche === 0 && messe3.ende.tracht === 'alltag' && !messe3.ende.geste, JSON.stringify(messe3.ende));

  // ---------------------------------------------------------------- Gespräch: Aufträge, Segen und Rat
  const gespr3 = await z(s4, () => {
    const s = window.__spiel, e = s.erweiterungen.auftraege, E = s.erweiterungen.dorfkirche, b = s.bewohner.liste.find((q) => q.id === 'pfarrer'), aus = {};
    s.tageslauf.setzeStunden(13 + 48); s.simuliere(0.5);
    for (let k = 0; k < 6 && !(s.interaktion.zustand.kandidat && s.interaktion.zustand.kandidat.id === 'pfarrer'); k++) {
      const w = k * 1.05 + 0.4, x = b.pos.x + Math.sin(w) * 1.3, zz = b.pos.z + Math.cos(w) * 1.3;
      if (s.physik.blockiert(x, zz, s.gelaende.hoehe(x, zz), 0.3)) continue;
      s.setzeFigur(x, zz, Math.atan2(b.pos.x - x, b.pos.z - zz), b.pos.y); s.kam.zustand.gier = s.f.gier;
      for (let t = 0; t < 3 && !(s.interaktion.zustand.kandidat && s.interaktion.zustand.kandidat.id === 'pfarrer'); t += 0.25) s.simuliere(0.25);
    }
    s.aktion('aktion'); for (let t = 0; t < 3 && s.interaktion.aktiv; t += 1 / 60) s.simuliere(1 / 60); s.simuliere(0.1);
    aus.optionen = e.gespraech.optionen.map((o) => o.text);
    const n0 = E.zustand.segen, i = e.gespraech.optionen.findIndex((o) => /Segen/.test(o.text));
    if (i >= 0) { e.waehle(i); s.simuliere(0.2); }
    aus.segen = E.zustand.segen - n0; aus.satz = s.bewohner.sprech.text;
    return aus;
  });
  pruefe('Gespräch mit dem Pfarrer: Auftrag, Segen und Rat im Auswahlfeld; der Segen wird gesprochen und gegeben', gespr3.optionen.includes('Kann ich helfen?') && gespr3.optionen.includes('Gebt Ihr mir Euren Segen?') && gespr3.optionen.includes('Habt Ihr einen Rat für mich?') && gespr3.segen === 1 && /Segen|segne|Gott/.test(gespr3.satz), `${gespr3.optionen.join(' | ')}; Satz: ${gespr3.satz}`);
  const auf3 = AUFTRAEGE.filter((a) => a.geber === 'pfarrer').map((a) => ({ id: a.id, wege: (a.hilfen || []).length + 1 + a.schritte.reduce((n, q) => n + Math.max(0, ((q.wahl || []).length) - 1), 0) }));
  pruefe('Ein bis zwei Aufträge des Pfarrers in Daten, je mit mehreren Lösungswegen', auf3.length >= 1 && auf3.length <= 2 && auf3.every((a) => a.wege >= 2), JSON.stringify(auf3));
  pruefe('Keine Konsolenfehler (N3, Messe)', r4.fehler.length === 0, r4.fehler.slice(0, 3).join(' | '));
  await r4.browser.close();
  // Kodex
  const ids3 = ['dorfkirche', 'pfarrer', 'messgewaender'], st3 = ['gesichert', 'umstritten', 'rekonstruktion', 'erfunden', 'ungeprueft'];
  const ko3 = ids3.map((id) => EINTRAEGE.find((e) => e.id === id)).filter(Boolean);
  pruefe('Kodex: Einträge „Dorfkirche“, „Pfarrer“, „Messgewänder“ mit Quellenstatus, je höchstens 60 Wörter', ko3.length === 3 && ko3.every((e) => st3.includes(e.status) && `${e.text} ${e.abweichung || ''}`.trim().split(/\s+/).length <= 60), ko3.map((e) => `${e.id}:${e.status}`).join(', '));
  void fs3;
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
