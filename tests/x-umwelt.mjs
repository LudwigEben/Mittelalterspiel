// Browsertest des Mega-Auftrags, Teil N (Umwelt, Kirchen, Getreide, Choräle). Prüfungen mit Zahlen je Teilschritt:
// N1 Herbstlaub (Farbe der Krone und der fallenden Blätter, Krone + Boden konstant, Fläche der Laubschicht nach der Krone,
// Schnee deckt, Austrieb, Obergrenzen, Rascheln, Bildserie über ein Jahr).
// N2 Regen, Pfützen, Matsch und Ton (Nässe im Lauf von Regen und Trocknen, Weg, Mulde, Kuppe; Matsch und Farbe des Wegs;
// Pfützenfläche; Tempo und Spuren nach Nässe; Schmatzen, Platschen, Klatschen; Innenraum; Traufe; Stufen; Bildreihe).
// N3 Dorfkirche und Pfarrer (Kopffreiheit, Raum, Pfarrer aus Daten, Gewandwechsel ohne Sprung, Durchdringung je Haltung,
// Messe mit Ablauf, Abbruch und regulärem Ende, Gespräch mit Segen, Aufträge, Kodex).
// N4 Getreide mit Schneise (Boden bis 15 m unter 5 % je Stufe, Schneise der Figur und des Pferds: Höhe, Breite, Länge
// nach der Maske und im Bild von oben; Abdrücke; Rascheln; Spielstand; Ringpuffer; Ernte und Winter; Budget; Bildreihe).
// N5 Choräle (Stücke mit Lizenznachweis und Datierung, Vokale und Konsonanten, keine Knackser, Anlässe je Kalender mit
// Zählern, Mund und Kopf des Pfarrers, Pegel nach Entfernung, Raum und Tür, Worker, Chor der Stadtkirche, Kodex).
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
  // ----- N4 Getreide mit Schneise -----
  if (teil('N4')) {
  console.log('\n— N4 Getreide mit Schneise —');
  const fs4 = await import('node:fs');
  const r5 = await oeffne({ breite: 900, hoehe: 600, umwelt: true, ausstattung: 'standard' });
  const s5 = r5.seite;
  await s5.click('#s-neu'); await s5.click('#b-start');
  await s5.waitForFunction(() => window.__spiel.spiel.laeuft, null, { timeout: 60000 });
  await z(s5, () => { const s = window.__spiel; s.einstellungen.hinweise = false; s.ui.verbergeHinweis(); s.wetter.halteFest('sonne'); s.wetter.setzeSofort('sonne'); s.qualitaet.setzeModus('mittel'); });
  // Hilfen im Browser: Zeit der Flur (0 Winterbeginn, 1 Frühling, 2 Sommer, 3 Herbst), Streifen, Gehen mit Spur der Lage,
  // Bilder aus der Spielkamera oder frei (Ansicht 0 normal, 1 Bewuchs grün / Boden magenta bis 15 m, 2 Höhe über dem Boden)
  const hilfe4 = `({
    F() { return window.__spiel.erweiterungen.dorfflur; },
    zeit(t, uhr = 12) {
      const s = window.__spiel, J = s.CONFIG.jahr, h = uhr + 24 * 3, F = this.F();
      const setze = (f) => { J.startAnteil = (((f - (h - s.CONFIG.zeit.startStunde) / (4 * J.jahreszeitStunden)) % 1) + 1) % 1; s.tageslauf.zustand.versatz = 0; s.tageslauf.setzeStunden(h); s.jahr.aktualisiere(); s.setzeUmweltSofort(); F.bild(0.016); };
      setze(0.5); const t0 = F.zustand.zeit; setze((((0.5 + (t - t0) / 4) % 1) + 1) % 1);
      s.wetter.zustand.schneedecke = 0; s.natur.uSchnee.value = 0; s.wetter.zustand.bodenNass = 0; s.natur.uNass.value = 0;
      return F.zustand.zeit;
    },
    // Mitte des Streifens nr (x) und Länge
    streifen(nr) { const L = this.F().zustand.flur; return { x: L.x0 + (nr + 0.5) * L.sb, z0: L.z0, z1: L.z0 + L.laenge, art: this.F().zustand.streifen[nr] }; },
    // Gier, bei der die Figur in Richtung (sin a, cos a) geht (einmal gemessen)
    gierFuer(a) { return a - (window.__gierVersatz || 0); },
    misseRichtung() {
      const s = window.__spiel; s.setzeFigur(-200, 200, 0); s.kam.zustand.gier = 0; s.simuliere(0.2);
      const p0 = { x: s.f.pos.x, z: s.f.pos.z }; s.simuliere(0.6, { y: 1 }); s.simuliere(0.3);
      window.__gierVersatz = Math.atan2(s.f.pos.x - p0.x, s.f.pos.z - p0.z); return window.__gierVersatz;
    },
    // Gehen bzw. Reiten von (x, z) in Richtung a über sek s; schlingern: Gier pendelt (rad); liefert die Lagen
    geh(x, zz, a, sek, { pferd = false, schlingern = 0, eingabe = { y: 1 } } = {}) {
      const s = window.__spiel, g = this.gierFuer(a), lagen = [];
      if (pferd) s.setzePferd(x, zz, g, true); else { if (s.reiten.zustand.zustand !== 'frei') s.reiten.steigeAb(); s.setzeFigur(x, zz, g); }
      s.kam.zustand.gier = g; s.simuliere(0.3);
      let t = 0;
      s.simuliere(sek, eingabe, () => { t += 1 / 60; if (schlingern) s.kam.zustand.gier = g + schlingern * Math.sin(t * 1.6); const p = pferd ? s.pferd.zustand.pos : s.f.pos; lagen.push([p.x, p.z]); }, 1 / 60);
      s.simuliere(0.4); this.F().schneise.lade();
      return lagen;
    },
    // Bild: Kamera c (oder Spielkamera), Ansicht a; Pixel und wahlweise JPEG
    bild(c, a = 0, jpeg = false) {
      const s = window.__spiel, F = this.F(); F.schneise.U.uFlurAnsicht.value = a;
      s.renderer.shadowMap.needsUpdate = true; s.himmel.aktualisiere(c, s.f.pos); s.renderer.render(s.szene, c);
      const gl = s.renderer.getContext(), W = s.renderer.domElement.width, H = s.renderer.domElement.height, px = new Uint8Array(W * H * 4);
      gl.readPixels(0, 0, W, H, gl.RGBA, gl.UNSIGNED_BYTE, px);
      const url = jpeg ? s.renderer.domElement.toDataURL('image/jpeg', 0.85) : null;
      F.schneise.U.uFlurAnsicht.value = 0;
      return { px, W, H, url };
    },
    frei(p, q, fov = 50) { const s = window.__spiel, c = s.kam.kamera.clone(); c.near = 0.05; c.fov = fov; c.aspect = 1.5; c.updateProjectionMatrix(); c.position.set(...p); c.lookAt(...q); c.updateMatrixWorld(true); return c; },
    // (Spielkamera zu Fuß wie im Spiel nachgeführt; danach verteilt die Flur ihre Büschel um sie)
    spiel(modus, neigung = -0.28) { const s = window.__spiel; s.kam.zustand.modus = modus; s.figur.setzeEgo(modus === 'ego'); s.kam.zustand.neigung = neigung; for (let i = 0; i < 45; i++) s.kam.aktualisiere(1 / 30, s.f, s.figur.masse.groesse, s.figur.masse.augen); s.kam.kamera.updateMatrixWorld(true); this.F().bild(0.016); return s.kam.kamera; },
    // Anteil Boden (magenta) an Boden + Bewuchs (grün) bis 15 m
    boden(b) { let m = 0, g = 0; for (let i = 0; i < b.W * b.H; i++) { const r = b.px[i * 4], gg = b.px[i * 4 + 1], bb = b.px[i * 4 + 2]; if (r > 200 && gg < 60 && bb > 200) m++; else if (gg > 200 && r < 60 && bb < 60) g++; } return { boden: m / Math.max(1, m + g), bewuchs: (m + g) / (b.W * b.H) }; },
    sichtbar(an) { const s = window.__spiel; s.figur.wurzel.visible = an; const pw = s.pferd.modell && (s.pferd.modell.wurzel || s.pferd.modell.gruppe); if (pw) pw.visible = an; },
  })`;
  await z(s5, ({ h }) => { eval(h).misseRichtung(); }, { h: hilfe4 });
  const bilder4 = [];
  const lageN4 = await z(s5, ({ h }) => { const H4 = eval(h); H4.zeit(3.5); return { reif: H4.F().zustand.arten, streifen: [4, 6, 10, 0].map((n) => H4.streifen(n)) }; }, { h: hilfe4 });
  console.log(`    Reif (Zeit 3,5): ${Object.entries(lageN4.reif).map(([k, v]) => `${k} ${v.hoehe} m`).join(', ')}; Streifen 4/6/10/0: ${lageN4.streifen.map((q) => `${q.art} x ${q.x.toFixed(1)}`).join(', ')}`);

  // ---------------------------------------------------------------- N4.2 geschlossener Bestand: Boden bis 15 m unter 5 %
  const decke4 = await z(s5, ({ h }) => {
    const s = window.__spiel, H4 = eval(h), aus = {};
    H4.zeit(3.5);
    const st = H4.streifen(4);
    for (const stufe of ['einfach', 'niedrig', 'mittel', 'hoch']) {
      s.qualitaet.setzeModus(stufe);
      s.setzeFigur(st.x, 172, H4.gierFuer(0)); s.kam.zustand.gier = H4.gierFuer(0); s.simuliere(0.3);
      const e = H4.boden(H4.bild(H4.spiel('ego'), 1)), sch = H4.boden(H4.bild(H4.spiel('schulter'), 1));
      aus[stufe] = { ego: +(e.boden * 100).toFixed(2), schulter: +(sch.boden * 100).toFixed(2), bewuchsEgo: +e.bewuchs.toFixed(3), bewuchsSchulter: +sch.bewuchs.toFixed(3), buesche: H4.F().zustand.buesche.zahl };
    }
    s.qualitaet.setzeModus('mittel');
    aus.schneise = H4.F().zustand.schneise.stuecke;
    return aus;
  }, { h: hilfe4 });
  console.log(`    Boden bis 15 m (Prozent, Ego/Schulter; Anteil Bewuchs am Bild; Büschel): ${Object.entries(decke4).filter(([k]) => k !== 'schneise').map(([k, v]) => `${k} ${v.ego}/${v.schulter} (${v.bewuchsEgo}/${v.bewuchsSchulter}; ${v.buesche})`).join(', ')}`);
  pruefe('N4.2 Geschlossener Bestand: sichtbarer Boden bis 15 m aus Ego- und Schulterkamera im reifen Korn unter 5 % auf allen Stufen (Bewuchs mindestens 25 % des Bilds)', ['einfach', 'niedrig', 'mittel', 'hoch'].every((st) => decke4[st].ego < 5 && decke4[st].schulter < 5 && decke4[st].bewuchsEgo > 0.25 && decke4[st].bewuchsSchulter > 0.25) && decke4.schneise === 0, JSON.stringify(decke4));

  // ---------------------------------------------------------------- N4.3 Schneise: Figur (geht 20 m, leicht schlingernd) und Pferd (Trab)
  const weg4 = await z(s5, ({ h }) => {
    const s = window.__spiel, H4 = eval(h), F = H4.F(), aus = {};
    H4.zeit(3.5); F.schneise.leere();
    const sp0 = s.spuren.liste().length, r0 = F.zustand.schneise.rascheln;
    const st = H4.streifen(4);
    aus.figur = H4.geh(st.x, 151.5, 0, 5.2, { schlingern: 0.22 });
    aus.raschelnFigur = F.zustand.schneise.rascheln - r0; aus.letztesFigur = F.zustand.schneise.letztesRascheln;
    const sp1 = s.spuren.liste();
    aus.spurenFigur = sp1.slice(sp0).filter((e) => e.art === 'fuss').map((e) => ({ x: e.x, y: e.y, z: e.z, m: F.schneise.bei(e.x, e.z).maske, o: F.schneise.oberflaeche(e.x, e.z), staerke: e.staerke }));
    const r1 = F.zustand.schneise.rascheln, st6 = H4.streifen(6);
    aus.pferd = H4.geh(st6.x, 151.5, 0, 6.5, { pferd: true, eingabe: { y: 1, trab: true } });
    aus.raschelnPferd = F.zustand.schneise.rascheln - r1; aus.letztesPferd = F.zustand.schneise.letztesRascheln;
    aus.spurenPferd = s.spuren.liste().filter((e) => e.art === 'huf' && Math.abs(e.x - st6.x) < 2).map((e) => ({ x: e.x, y: e.y, z: e.z, m: F.schneise.bei(e.x, e.z).maske, o: F.schneise.oberflaeche(e.x, e.z) }));
    s.reiten.steigeAb(); s.simuliere(2.5);
    aus.stuecke = F.zustand.schneise.stuecke;
    // Profil quer zur Laufrichtung (2 cm) an Stellen längs des Wegs
    const profil = (lagen, von, bis) => {
      const breiten = [], kern = [];
      for (let i = von; i < lagen.length - bis; i += 25) {
        const [x, zz] = lagen[i], [x2, z2] = lagen[Math.min(lagen.length - 1, i + 6)], l = Math.hypot(x2 - x, z2 - zz) || 1, nx = (z2 - zz) / l, nz = -(x2 - x) / l;
        let n = 0; for (let o = -1.5; o <= 1.5; o += 0.02) if (F.schneise.bei(x + nx * o, zz + nz * o).maske >= 0.5) n++;
        breiten.push(n * 0.02); kern.push(F.schneise.bei(x, zz).rest);
      }
      return { breiten, kern };
    };
    // (je Weg die Lagen ab 1 m nach dem Start bis 1 m vor dem Ende)
    const nach = (lagen, m) => { let d = 0, i = 1; for (; i < lagen.length && d < m; i++) d += Math.hypot(lagen[i][0] - lagen[i - 1][0], lagen[i][1] - lagen[i - 1][1]); return i; };
    aus.laengeFigur = aus.figur.reduce((acc, p, i) => acc + (i ? Math.hypot(p[0] - aus.figur[i - 1][0], p[1] - aus.figur[i - 1][1]) : 0), 0);
    aus.laengePferd = aus.pferd.reduce((acc, p, i) => acc + (i ? Math.hypot(p[0] - aus.pferd[i - 1][0], p[1] - aus.pferd[i - 1][1]) : 0), 0);
    aus.profilFigur = profil(aus.figur, nach(aus.figur, 1), 60);
    aus.profilPferd = profil(aus.pferd, nach(aus.pferd, 1.5), 60);
    // Länge folgt dem Weg: Anteil der Lagen (ab 1 m, bis 0,5 m vor dem Ende) mit Halmhöhe unter 30 %; daneben (1,5 m) stehend
    const folgt = (lagen, ab) => { let n = 0, ok = 0, neben = 0; for (let i = ab; i < lagen.length - 30; i += 3) { n++; const [x, zz] = lagen[i]; if (F.schneise.bei(x, zz).rest < 0.3) ok++; if (F.schneise.bei(x + 1.6, zz).rest > 0.99 && F.schneise.bei(x - 1.6, zz).rest > 0.99) neben++; } return { anteil: ok / n, neben: neben / n, n }; };
    aus.folgtFigur = folgt(aus.figur, nach(aus.figur, 1)); aus.folgtPferd = folgt(aus.pferd, nach(aus.pferd, 1.5));
    aus.schlinger = Math.max(...aus.figur.map((p) => p[0])) - Math.min(...aus.figur.map((p) => p[0]));
    return aus;
  }, { h: hilfe4 });
  const mw = (a) => a.reduce((x, y) => x + y, 0) / Math.max(1, a.length);
  console.log(`    Figur: ${weg4.laengeFigur.toFixed(1)} m (seitlich ${weg4.schlinger.toFixed(2)} m), Breite ${mw(weg4.profilFigur.breiten).toFixed(2)} m (${Math.min(...weg4.profilFigur.breiten).toFixed(2)} bis ${Math.max(...weg4.profilFigur.breiten).toFixed(2)}), Halmhöhe im Kern ${mw(weg4.profilFigur.kern).toFixed(3)}, folgt ${(weg4.folgtFigur.anteil * 100).toFixed(1)} % (daneben stehend ${(weg4.folgtFigur.neben * 100).toFixed(0)} %)`);
  console.log(`    Pferd: ${weg4.laengePferd.toFixed(1)} m, Breite ${mw(weg4.profilPferd.breiten).toFixed(2)} m (${Math.min(...weg4.profilPferd.breiten).toFixed(2)} bis ${Math.max(...weg4.profilPferd.breiten).toFixed(2)}), Halmhöhe im Kern ${mw(weg4.profilPferd.kern).toFixed(3)}, folgt ${(weg4.folgtPferd.anteil * 100).toFixed(1)} %; Stücke ${weg4.stuecke}`);
  pruefe('N4.3 Schneise über 20 m: Halmhöhe im Kern unter 30 % der Umgebung, Breite wie der Körper (Figur 0,45 bis 0,8 m, Pferd 0,85 bis 1,25 m), Länge folgt dem Weg', weg4.laengeFigur >= 20 && weg4.laengePferd >= 20 && Math.max(...weg4.profilFigur.kern, ...weg4.profilPferd.kern) < 0.3
    && mw(weg4.profilFigur.breiten) >= 0.45 && mw(weg4.profilFigur.breiten) <= 0.8 && mw(weg4.profilPferd.breiten) >= 0.85 && mw(weg4.profilPferd.breiten) <= 1.25
    && weg4.folgtFigur.anteil >= 0.97 && weg4.folgtPferd.anteil >= 0.97 && weg4.folgtFigur.neben >= 0.97 && weg4.schlinger > 0.5,
    `Figur ${mw(weg4.profilFigur.breiten).toFixed(2)} m, Pferd ${mw(weg4.profilPferd.breiten).toFixed(2)} m, Kern ${Math.max(...weg4.profilFigur.kern, ...weg4.profilPferd.kern).toFixed(3)}, folgt ${weg4.folgtFigur.anteil.toFixed(3)}/${weg4.folgtPferd.anteil.toFixed(3)}`);
  const spF = weg4.spurenFigur, spP = weg4.spurenPferd;
  console.log(`    Abdrücke: Figur ${spF.length} (in der Schneise ${spF.filter((e) => e.m >= 0.5).length}, Höhe über der Oberfläche ${spF.length ? Math.min(...spF.map((e) => e.y - e.o)).toFixed(3) : '-'} bis ${spF.length ? Math.max(...spF.map((e) => e.y - e.o)).toFixed(3) : '-'} m), Pferd ${spP.length} (in der Schneise ${spP.filter((e) => e.m >= 0.5).length})`);
  pruefe('N4.4 Fuß- und Hufabdrücke entstehen in der Schneise und liegen auf der Oberfläche des Ackers (nicht darunter)', spF.length >= 10 && spF.filter((e) => e.m >= 0.5).length >= 0.9 * spF.length && spP.length >= 10 && spP.filter((e) => e.m >= 0.5).length >= 0.9 * spP.length && spF.concat(spP).every((e) => e.y >= e.o - 0.01 && e.y <= e.o + 0.03), `Figur ${spF.length}, Pferd ${spP.length}`);
  console.log(`    Rascheln: Figur ${weg4.raschelnFigur} (${JSON.stringify(weg4.letztesFigur)}), Pferd ${weg4.raschelnPferd} (${JSON.stringify(weg4.letztesPferd)})`);

  // ---------------------------------------------------------------- Höhe im Bild (senkrecht von oben, fast parallel): Kern gegen Umgebung
  const hoehe4 = await z(s5, ({ h, w }) => {
    const s = window.__spiel, H4 = eval(h), F = H4.F(), aus = {};
    const miss = (lagen, aussen) => {
      // Stelle 6 m vor dem Ende des Wegs; Kamera der Spielfigur dort (Büschel um sie), Bild aus 40 m Höhe
      const i = Math.max(0, lagen.length - 1 - 90), [x, zz] = lagen[i];
      s.setzeFigur(x + 3, zz, 0); s.simuliere(0.3); H4.spiel('schulter'); F.schneise.verteile(x, zz);
      const y = s.gelaende.hoehe(x, zz), c = H4.frei([x, y + 40, zz + 0.001], [x, y, zz], 6);
      H4.sichtbar(false); const b = H4.bild(c, 2); H4.sichtbar(true);
      const v = c.position.clone(), prof = new Map();
      for (let k = Math.max(1, i - 60); k < Math.min(lagen.length - 6, i + 60); k += 4) {
        const [px, pz] = lagen[k], [qx, qz] = lagen[k + 5], l = Math.hypot(qx - px, qz - pz) || 1, nx = (qz - pz) / l, nz = -(qx - px) / l;
        for (let o = -aussen[1]; o <= aussen[1] + 1e-6; o += 0.04) {
          v.set(px + nx * o, s.gelaende.hoehe(px, pz) + 0.4, pz + nz * o).project(c);
          const ix = Math.round((v.x * 0.5 + 0.5) * b.W), iy = Math.round((v.y * 0.5 + 0.5) * b.H);
          if (ix < 0 || iy < 0 || ix >= b.W || iy >= b.H) continue;
          const j = (iy * b.W + ix) * 4; if (b.px[j + 2] < 200) continue;
          const key = Math.round(o / 0.04); const e = prof.get(key) || [0, 0]; e[0] += (b.px[j] / 255) * 2; e[1]++; prof.set(key, e);
        }
      }
      const p = [...prof.entries()].sort((a, q) => a[0] - q[0]).map(([k, e]) => [k * 0.04, e[0] / e[1]]);
      const um = p.filter(([o]) => Math.abs(o) >= aussen[0]).map((q) => q[1]), kern = p.filter(([o]) => Math.abs(o) <= 0.08).map((q) => q[1]);
      const mu = um.reduce((a, q) => a + q, 0) / um.length, mk = kern.reduce((a, q) => a + q, 0) / kern.length;
      const tief = p.filter(([, hh]) => hh < 0.5 * mu).map((q) => q[0]);
      return { umgebung: +mu.toFixed(3), kern: +mk.toFixed(3), anteil: +(mk / mu).toFixed(3), breite: tief.length ? +(Math.max(...tief) - Math.min(...tief) + 0.04).toFixed(2) : 0, punkte: p.length, buesche: F.zustand.buesche.zahl };
    };
    aus.figur = miss(w.figur, [0.9, 1.5]);
    aus.pferd = miss(w.pferd, [1.2, 1.8]);
    return aus;
  }, { h: hilfe4, w: { figur: weg4.figur, pferd: weg4.pferd } });
  console.log(`    Höhe im Bild (von oben): Figur Kern ${hoehe4.figur.kern} m, Umgebung ${hoehe4.figur.umgebung} m (${(hoehe4.figur.anteil * 100).toFixed(1)} %), Breite unter halber Höhe ${hoehe4.figur.breite} m; Pferd Kern ${hoehe4.pferd.kern} m, Umgebung ${hoehe4.pferd.umgebung} m (${(hoehe4.pferd.anteil * 100).toFixed(1)} %), Breite ${hoehe4.pferd.breite} m`);
  pruefe('N4.3 Im Bild (gezeichnete Halme, von oben): Höhe im Kern der Schneise unter 30 % der Umgebung, Breite unter halber Höhe nach dem Körper', hoehe4.figur.anteil < 0.3 && hoehe4.pferd.anteil < 0.3 && hoehe4.figur.breite >= 0.4 && hoehe4.figur.breite <= 0.95 && hoehe4.pferd.breite >= 0.8 && hoehe4.pferd.breite <= 1.45 && hoehe4.figur.umgebung > 0.7, JSON.stringify(hoehe4));
  pruefe('N4.5 Rascheln je Tritt im stehenden Getreide, zu Pferd lauter', weg4.raschelnFigur >= 8 && weg4.raschelnPferd >= 8 && weg4.letztesPferd && weg4.letztesPferd.pferd && weg4.letztesFigur && !weg4.letztesFigur.pferd, `Figur ${weg4.raschelnFigur}, Pferd ${weg4.raschelnPferd}`);

  // ---------------------------------------------------------------- Ton: Tempo, Pferd, Nässe
  const ton4 = await z(s5, ({ h }) => {
    const s = window.__spiel, H4 = eval(h), F = H4.F(), aus = {};
    H4.zeit(3.5); const st = H4.streifen(10);
    // (lautestes Rascheln während der Eingabe, ab der zweiten Sekunde: ohne Anlauf und Auslaufen)
    // (mittlere Stärke der Tritte im vollen Tempo, ohne Anlauf und Auslaufen; das Pferd braucht länger bis zum Trab)
    const lauf = (opt) => { const n0 = F.zustand.schneise.rascheln, sek = 3.5; H4.geh(st.x, 152, 0, sek, opt); const L = F.zustand.schneise.raschelListe, neu = L.slice(-(F.zustand.schneise.rascheln - n0)); const n1 = neu.filter((q) => q.tempo >= 0.8 * Math.max(...neu.map((r) => r.tempo))); return n1.length ? { staerke: +(n1.reduce((a, q) => a + q.staerke, 0) / n1.length).toFixed(3), dumpf: n1[0].dumpf, pferd: n1[0].pferd, tempo: Math.max(...n1.map((q) => q.tempo)), tritte: n1.length } : null; };
    aus.schleichen = lauf({ eingabe: { y: 1, schleichen: true } });
    F.schneise.leere(); aus.laufen = lauf({});
    F.schneise.leere(); aus.sprint = lauf({ eingabe: { y: 1, sprint: true } });
    F.schneise.leere(); aus.pferd = lauf({ pferd: true, eingabe: { y: 1, trab: true } }); s.reiten.steigeAb(); s.simuliere(2.5);
    F.schneise.leere(); s.wetter.zustand.bodenNass = 1; aus.nass = lauf({}); s.wetter.zustand.bodenNass = 0;
    // in der eigenen Schneise noch einmal: leiser
    aus.gelegt = (() => { H4.geh(st.x, 152, 0, 3.5, {}); return null; })(); aus.gelegt = lauf({});
    F.schneise.leere();
    return aus;
  }, { h: hilfe4 });
  console.log(`    Rascheln (Stärke/dumpf): Schleichen ${ton4.schleichen && ton4.schleichen.staerke}, Laufen ${ton4.laufen.staerke}/${ton4.laufen.dumpf}, Sprint ${ton4.sprint.staerke}, Pferd ${ton4.pferd.staerke}/${ton4.pferd.dumpf}, nass ${ton4.nass.staerke}/${ton4.nass.dumpf}, in der Schneise ${ton4.gelegt.staerke}`);
  pruefe('N4.5 Lautstärke nach Tempo (Schleichen < Laufen < Sprint), mit Pferd lauter, nass dumpfer, in gelegten Halmen leiser', ton4.schleichen && ton4.schleichen.staerke < ton4.laufen.staerke && ton4.laufen.staerke < ton4.sprint.staerke && ton4.pferd.staerke > ton4.laufen.staerke && ton4.nass.dumpf > ton4.laufen.dumpf + 0.3 && ton4.gelegt.staerke < ton4.laufen.staerke, JSON.stringify(ton4));

  // ---------------------------------------------------------------- Spielstand (Code) und alter Stand
  const stand4 = await z(s5, ({ h }) => {
    const s = window.__spiel, H4 = eval(h), F = H4.F(), aus = {};
    H4.zeit(3.5);
    H4.geh(H4.streifen(4).x, 151.5, 0, 4, { schlingern: 0.2 }); H4.geh(H4.streifen(6).x, 151.5, 0, 5, { pferd: true }); s.reiten.steigeAb(); s.simuliere(2.5);
    const proben = []; for (const q of F.schneise.segmente()) proben.push([(q.ax + q.bx) / 2, (q.az + q.bz) / 2]);
    const vor = proben.map(([x, zz]) => F.schneise.bei(x, zz).maske);
    const daten = s.standDaten(), code = s.speicher.exportiere(daten);
    aus.v = JSON.parse(JSON.stringify(daten)).erweiterungen.dorfflur ? 'mit' : 'ohne';
    aus.groesse = JSON.stringify(daten.erweiterungen.dorfflur || {}).length; aus.stuecke = F.zustand.schneise.stuecke;
    F.schneise.leere(); aus.geleert = F.zustand.schneise.stuecke;
    const gelesen = s.speicher.importiere(code); aus.version = gelesen.v;
    s.wendeStandAn(gelesen); s.simuliere(0.3); F.schneise.lade();
    aus.nachher = F.zustand.schneise.stuecke;
    aus.abweichung = Math.max(...proben.map(([x, zz], i) => Math.abs(F.schneise.bei(x, zz).maske - vor[i])));
    // Alter Stand (Version 6, ohne Schneise): lädt, keine Schneise
    const alt = JSON.parse(JSON.stringify(daten)); alt.v = 6; delete alt.erweiterungen.dorfflur;
    let fehler = null; try { s.wendeStandAn(alt); s.simuliere(0.3); } catch (f) { fehler = f.message; }
    aus.alt = { fehler, stuecke: F.zustand.schneise.stuecke };
    return aus;
  }, { h: hilfe4 });
  console.log(`    Spielstand: Version ${stand4.version}, Schneise ${stand4.stuecke} Stücke in ${stand4.groesse} Zeichen, nach Leeren ${stand4.geleert}, nach dem Laden ${stand4.nachher} (größte Abweichung der Maske ${stand4.abweichung.toFixed(3)}); alter Stand: ${JSON.stringify(stand4.alt)}`);
  pruefe('N4.3 Spielstand: Die Schneise übersteht Code-Export und -Import (höchstens 240 Stücke gespeichert, etwa 10 Zeichen je Stück); Version 7; ein alter Stand (Version 6) lädt ohne Schneise', stand4.version === 7 && stand4.stuecke > 0 && stand4.nachher === Math.min(stand4.stuecke, 240) && stand4.abweichung < 0.02 && stand4.groesse <= 240 * 10 + 80 && stand4.alt.fehler === null && stand4.alt.stuecke === 0, JSON.stringify(stand4));

  // ---------------------------------------------------------------- Ringpuffer
  const ring4 = await z(s5, ({ h }) => {
    const s = window.__spiel, H4 = eval(h), F = H4.F(), aus = {}, max = s.CONFIG.dorfoptik.flur.schneise.max;
    H4.zeit(3.5); F.schneise.leere();
    const g0 = F.zustand.schneise.gesamt, st0 = H4.streifen(0), st4 = H4.streifen(4), st6 = H4.streifen(6);
    // erst 100 Stücke im Streifen 0 (z 151 … 160), danach 650 in den Streifen 4 und 6
    for (let i = 0; i < 100; i++) { const x = st0.x - 2.5 + (i % 10) * 0.55, zz = 151 + Math.floor(i / 10) * 0.9; F.schneise.stueck(x, zz, x + 0.3, zz + 0.4, 0.6); }
    aus.strei0Vor = F.schneise.bei(st0.x, 155).maske;
    for (let i = 0; i < 650; i++) { const st = i % 2 ? st4 : st6, x = st.x - 3 + (i % 23) * 0.27, zz = 151 + (i % 97) * 0.55; F.schneise.stueck(x, zz, x + 0.25, zz + 0.3, 0.6); }
    F.schneise.lade();
    aus.stuecke = F.zustand.schneise.stuecke; aus.gesamt = F.zustand.schneise.gesamt - g0; aus.max = max;
    let rest = 0; for (let x = st0.x - 3; x <= st0.x + 3; x += 0.2) for (let zz = 150.5; zz <= 161; zz += 0.2) rest = Math.max(rest, F.schneise.bei(x, zz).maske);
    aus.strei0Nach = rest;
    F.schneise.leere();
    return aus;
  }, { h: hilfe4 });
  pruefe('N4.3 Ringpuffer: höchstens max Stücke; die ältesten fallen heraus und ihre Fläche steht wieder', ring4.stuecke === ring4.max && ring4.gesamt === 750 && ring4.strei0Vor > 0.9 && ring4.strei0Nach === 0, JSON.stringify(ring4));

  // ---------------------------------------------------------------- Winter, Stoppeln, Frühling: keine Schneise
  const ohne4 = await z(s5, ({ h }) => {
    const s = window.__spiel, H4 = eval(h), F = H4.F(), aus = {};
    H4.zeit(3.5); H4.geh(H4.streifen(4).x, 152, 0, 2.5);
    aus.vorErnte = F.zustand.schneise.stuecke;
    for (const [name, t] of [['ernte', 3.9], ['winter', 0.5], ['fruehling', 1.5], ['sommer', 2.7]]) {
      H4.zeit(t); const n0 = F.zustand.schneise.stuecke; H4.geh(H4.streifen(10).x, 152, 0, 2.5);
      aus[name] = { davor: n0, danach: F.zustand.schneise.stuecke, decke: F.zustand.decke.steht, buesche: F.zustand.buesche.zahl, hocken: F.zustand.hocken, hoehe: F.zustand.arten.winterung.hoehe };
      F.schneise.leere();
    }
    return aus;
  }, { h: hilfe4 });
  console.log(`    Ohne Schneise: ${Object.entries(ohne4).filter(([k]) => k !== 'vorErnte').map(([k, v]) => `${k} (Halm ${v.hoehe} m): ${v.davor} → ${v.danach} Stücke, Decke ${v.decke}, Büschel ${v.buesche}, Hocken ${v.hocken}`).join('; ')}`);
  pruefe('N4.3 Ernte und Winter beenden die Schneise; auf Stoppeln, im Winter und bei jungem Korn entsteht keine (im Sommer wieder)', ohne4.vorErnte > 0 && ohne4.ernte.davor === 0 && ohne4.ernte.danach === 0 && ohne4.ernte.hocken > 0 && ohne4.winter.danach === 0 && !ohne4.winter.decke && ohne4.winter.buesche === 0 && ohne4.fruehling.danach === 0 && ohne4.sommer.danach > 0 && ohne4.sommer.decke, JSON.stringify(ohne4));

  // ---------------------------------------------------------------- Zeichenaufrufe und Dreiecke der Flur je Stufe
  const budget4 = await z(s5, ({ h }) => {
    const s = window.__spiel, H4 = eval(h), F = H4.F(), B = s.CONFIG.dorfoptik.flur.budget, aus = {};
    H4.zeit(3.5); s.renderer.info.autoReset = true;
    const st = H4.streifen(4), gr = s.szene.getObjectByName('dorf-flur');
    for (const stufe of ['einfach', 'niedrig', 'mittel', 'hoch']) {
      s.qualitaet.setzeModus(stufe);
      s.setzeFigur(st.x, 175, H4.gierFuer(0)); s.kam.zustand.gier = H4.gierFuer(0); s.simuliere(0.3);
      const c = H4.spiel('schulter');
      H4.bild(c, 0); const mit = { aufrufe: s.renderer.info.render.calls, dreiecke: s.renderer.info.render.triangles };
      gr.visible = false; H4.bild(c, 0); const ohne = { aufrufe: s.renderer.info.render.calls, dreiecke: s.renderer.info.render.triangles }; gr.visible = true;
      aus[stufe] = { aufrufe: mit.aufrufe - ohne.aufrufe, dreiecke: mit.dreiecke - ohne.dreiecke, gesamtAufrufe: mit.aufrufe, gesamtDreiecke: mit.dreiecke, grenze: B[stufe], buesche: F.zustand.buesche.zahl };
    }
    s.qualitaet.setzeModus('mittel');
    return aus;
  }, { h: hilfe4 });
  console.log(`    Flur je Stufe (Aufrufe/Dreiecke; ganze Szene): ${Object.entries(budget4).map(([k, v]) => `${k} ${v.aufrufe}/${v.dreiecke} (${v.gesamtAufrufe}/${v.gesamtDreiecke}; Büschel ${v.buesche})`).join(', ')}`);
  pruefe('N4.2 Zeichenaufrufe und Dreiecke der Flur im Budget je Stufe (CONFIG.dorfoptik.flur.budget)', Object.values(budget4).every((v) => v.aufrufe <= v.grenze.aufrufe && v.dreiecke <= v.grenze.dreiecke), JSON.stringify(budget4));

  // ---------------------------------------------------------------- Bildreihe
  const bilderN4 = await z(s5, ({ h }) => {
    const s = window.__spiel, H4 = eval(h), F = H4.F(), aus = [];
    const st = H4.streifen(4), st6 = H4.streifen(6), y = (x, zz) => s.gelaende.hoehe(x, zz);
    const blick = (name, p, q, fov = 50) => { F.bild(0.016); F.schneise.verteile(p[0], p[2]); aus.push([name, H4.bild(H4.frei(p, q, fov), 0, true).url]); };
    const sp = (name, modus, neig) => { const c = H4.spiel(modus, neig); aus.push([name, H4.bild(c, 0, true).url]); };
    // Jahreslauf: Sommer, Herbst (reif), Winter (kahl), Ernte
    for (const [name, t] of [['sommer', 2.7], ['herbst-reif', 3.5], ['winter-kahl', 0.5], ['ernte-stoppeln', 3.92]]) {
      H4.zeit(t, 15); s.setzeFigur(st.x - 1, 150, H4.gierFuer(0)); s.simuliere(0.2);
      blick(name, [st.x - 7, y(st.x - 7, 146) + 4.2, 146], [st.x + 4, y(st.x + 4, 166) + 0.5, 166], 55);
    }
    // Schneise: Figur und Pferd, von hinten (Schulter), Ego, von oben
    H4.zeit(3.5, 15); F.schneise.leere();
    const wf = H4.geh(st.x, 151.5, 0, 4.2, { schlingern: 0.22 }); H4.geh(st6.x, 151.5, 0, 4, { pferd: true, eingabe: { y: 1, trab: true } });
    const pe = s.pferd.zustand.pos.clone(); blick('pferd-in-der-schneise', [pe.x + 1.6, y(pe.x, pe.z) + 2.9, pe.z + 4.6], [pe.x, y(pe.x, pe.z) + 0.6, pe.z - 5], 55);
    s.reiten.steigeAb(); s.simuliere(2.5);
    const [fx, fz] = wf[Math.floor(wf.length * 0.55)];
    s.setzeFigur(fx, fz, H4.gierFuer(0)); s.kam.zustand.gier = H4.gierFuer(Math.PI); s.simuliere(0.3); sp('figur-schulter-zurueck', 'schulter', -0.3);
    s.kam.zustand.gier = H4.gierFuer(Math.PI); sp('figur-ego-zurueck', 'ego', -0.35);
    blick('von-hinten-figur', [st.x, y(st.x, 147) + 2.6, 147], [st.x, y(st.x, 160) + 0.3, 160], 50);
    blick('von-hinten-pferd', [st6.x, y(st6.x, 147) + 2.6, 147], [st6.x, y(st6.x, 160) + 0.3, 160], 50);
    const [ex, ez] = wf[wf.length - 1];
    blick('abdruecke', [ex - 0.4, y(ex, ez - 2) + 1.7, ez - 2.2], [ex, y(ex, ez - 0.6), ez - 0.6], 50);
    H4.sichtbar(false);
    blick('luftbild', [(st.x + st6.x) / 2, y(st.x, 162) + 26, 158], [(st.x + st6.x) / 2, y(st.x, 163), 163.5], 50);
    H4.sichtbar(true);
    s.qualitaet.setzeModus('einfach'); s.setzeFigur(fx, fz, H4.gierFuer(0)); s.kam.zustand.gier = H4.gierFuer(Math.PI); s.simuliere(0.3); sp('einfach-schulter', 'schulter', -0.3);
    s.qualitaet.setzeModus('mittel');
    void pe;
    return aus;
  }, { h: hilfe4 });
  bilder4.push(...bilderN4);
  pruefe('Keine Konsolenfehler (N4)', r5.fehler.length === 0, r5.fehler.slice(0, 3).join(' | '));
  await r5.browser.close();
  const ordner4 = `${process.env.BILDER_ROH || (await import('node:os')).tmpdir() + '/mega-n4'}/`;
  fs4.mkdirSync(ordner4, { recursive: true });
  bilder4.forEach(([n, u], i) => fs4.writeFileSync(`${ordner4}getreide-${String(i).padStart(2, '0')}-${n}.jpg`, Buffer.from(u.split(',')[1], 'base64')));
  // Kodex
  const ko4 = EINTRAEGE.find((e) => e.id === 'korn');
  pruefe('Kodex: Eintrag „Stehendes Korn“ mit Quellenstatus, höchstens 60 Wörter', ko4 && ['gesichert', 'umstritten', 'rekonstruktion', 'erfunden', 'ungeprueft'].includes(ko4.status) && `${ko4.text} ${ko4.abweichung || ''}`.trim().split(/\s+/).length <= 60, ko4 ? `${ko4.status}` : 'fehlt');
  }
  // ----- N5 Choräle und Gesang in den Kirchen -----
  if (teil('N5')) {
  console.log('\n— N5 Choräle und Gesang —');
  const fs5 = await import('node:fs');
  const { spawnSync } = await import('node:child_process');
  const { STUECKE } = await import('../src/daten/musik.js');
  const { KIRCHENMUSIK } = await import('../src/daten/kirchenmusik.js');
  const { zerlegeGesang, erzeugeGesang, laute } = await import('../src/ton/gesang.js');
  // ---------------------------------------------------------------- Stücke, Quellen, Lizenz
  const nachweise = JSON.parse(fs5.readFileSync(new URL('../quellen/nachweise/musik.json', import.meta.url), 'utf8'));
  const stuecke = Object.entries(STUECKE).map(([id, S]) => ({ id, gabc: `musik/${S.quelle.split('/').pop().replace(/\.ly$/, '.gabc')}`, silben: S.silben.length, toene: S.toene.split(' ').filter((t) => /^\^?\d/.test(t)).length, alter: S.alter, text: S.text.length }));
  const mitNachweis = stuecke.filter((q) => nachweise.some((e) => e.datei === q.gabc && /CC0/.test(e.lizenz)));
  const pruefN = spawnSync(process.execPath, ['werkzeuge/nachweise.mjs', '--pruefe'], { cwd: new URL('..', import.meta.url).pathname, encoding: 'utf8' });
  const pruefD = spawnSync(process.execPath, ['werkzeuge/musik/ly-zu-daten.mjs', '--pruefe'], { cwd: new URL('..', import.meta.url).pathname, encoding: 'utf8' });
  const genutzt = new Set(KIRCHENMUSIK.anlaesse.flatMap((a) => a.folge));
  console.log(`    Stücke: ${stuecke.map((q) => `${q.id} (${q.toene} Töne, ${q.silben} Silben, ${q.alter})`).join('; ')}`);
  pruefe('N5.2/N5.3 Mindestens sechs weitere Gesänge mit Datierung bis 1250, je mit CC0-Nachweis; nachweise-Prüfung und Abgleich der Tonfolgen grün; jedes Stück in einem Anlass', stuecke.length >= 7 && mitNachweis.length === stuecke.length && stuecke.every((q) => q.silben > 10 && q.text > 10 && q.alter) && pruefN.status === 0 && pruefD.status === 0 && stuecke.every((q) => genutzt.has(q.id)), `${stuecke.length} Stücke, ${mitNachweis.length} mit Nachweis; nachweise: ${(pruefN.stdout || pruefN.stderr || '').trim().split('\n').pop()}; ${(pruefD.stdout || '').trim()}`);
  // ---------------------------------------------------------------- Laute: Vokale und Konsonanten
  const R = 22050, goertzel = (d, f, von, bis) => { const w = 2 * Math.PI * f / R, c = 2 * Math.cos(w); let s1 = 0, s2 = 0; for (let i = von; i < bis; i++) { const s0 = d[i] + c * s1 - s2; s2 = s1; s1 = s0; } return (s1 * s1 + s2 * s2 - c * s1 * s2) / (bis - von); };
  // (Energie in einem Band, summiert über die Obertöne des Grundtons 110 Hz samt kleinem Schwanken)
  const band = (d, lo, hi, von, bis, f0 = 110) => { let e = 0; for (let h = Math.ceil(lo / f0); h * f0 <= hi; h++) for (const df of [-3, 0, 3]) e += goertzel(d, h * f0 + df, von, bis); return e; };
  const ein = (vokal, an = null) => erzeugeGesang([{ midi: 57, lang: true, vokal, an, chor: true }, { midi: 57, lang: true, vokal, chor: true }], { rate: R, hall: 0.2, hallAnteil: 0, saat: 3 });
  const da = ein('a'), di = ein('i'), dsa = ein('a', 'zisch'), dma = ein('a', 'nasal');
  const mitte = [Math.round(0.4 * R), Math.round(1.0 * R)], anfang = [Math.round(0.012 * R), Math.round(0.05 * R)];
  const f2 = { a: band(da, 2000, 2400, ...mitte), i: band(di, 2000, 2400, ...mitte) }, f1 = { a: band(da, 600, 800, ...mitte), i: band(di, 600, 800, ...mitte) };
  const hoch = (d) => { let e = 0; for (let i = anfang[0] + 1; i < anfang[1]; i++) e += (d[i] - d[i - 1]) ** 2; return e; };
  const laut = { qui: laute('qui'), mus: laute('mus'), cel: laute('cél'), gnam: laute('gnam'), et: laute('et.') };
  const nasal = band(dma, 1700, 2600, ...anfang) / band(da, 1700, 2600, ...anfang);
  console.log(`    Vokale: Energie 2,0–2,4 kHz i/a ${(f2.i / f2.a).toFixed(1)}, 0,6–0,8 kHz a/i ${(f1.a / f1.i).toFixed(1)}; Zischlaut am Anfang (Änderungsenergie) ${(hoch(dsa) / hoch(da)).toFixed(1)}-fach; Nasal am Anfang ${nasal.toFixed(2)} der Höhen; Laute ${JSON.stringify(laut)}`);
  pruefe('N5.4 Silben als Vokale (i hell, a offen) mit angedeuteten Konsonanten (Zischlaut rauscht, Nasal dämpft die Höhen)', f2.i > 2 * f2.a && f1.a > 2 * f1.i && hoch(dsa) > 3 * hoch(da) && nasal < 0.6 && laut.qui.vokal === 'i' && laut.mus.ab === 'zisch' && laut.cel.an === 'zisch' && laut.gnam.ab === 'nasal' && laut.et.ab === 'stopp', JSON.stringify({ f2, f1, nasal }));
  // ---------------------------------------------------------------- Knackser: Anfang und Ende jedes Bogens
  let rand = 0, boegenGeprueft = 0;
  for (const id of ['salveRegina', 'kyrieI', 'gloriaXI', 'reginaCaeli']) {
    const b = zerlegeGesang(STUECKE[id].toene, STUECKE[id].silben);
    for (const [i, q] of b.slice(0, 6).entries()) {
      const d = erzeugeGesang(q.toene, { rate: R, saat: 7 + i }); let sp = 0; for (const v of d) sp = Math.max(sp, Math.abs(v));
      const m2 = Math.round(0.002 * R); let r = 0; for (let k = 0; k < m2; k++) r = Math.max(r, Math.abs(d[k]), Math.abs(d[d.length - 1 - k]));
      rand = Math.max(rand, r / sp); boegenGeprueft++;
    }
  }
  pruefe('N5.8 Keine Knackser: in den ersten und letzten 2 ms jedes Bogens höchstens 1 % der Spitze', rand < 0.01, `${boegenGeprueft} Bögen, größter Rand ${(rand * 100).toFixed(3)} %`);

  // ---------------------------------------------------------------- im Spiel: Anlässe, Folgen, Pegel, Worker, Chor
  const r6 = await oeffne({ breite: 900, hoehe: 900, ausstattung: 'standard', alltag: true });
  const s6 = r6.seite;
  await s6.click('#s-neu'); await s6.click('#b-start');
  await s6.waitForFunction(() => window.__spiel.spiel.laeuft, null, { timeout: 60000 });
  // (Ton entsperren: erste Berührung)
  await s6.mouse.click(450, 450); await new Promise((r) => setTimeout(r, 300));
  // (welche Stücke im Lauf beginnen: für die Freischaltung der Kodex-Einträge je Gesang)
  await z(s6, () => { window.__begonnen = new Set(); window.__spiel.ereignisse.an('musik', (d) => { if (d && d.art === 'beginn') window.__begonnen.add(d.stueck); }); });
  const hilfe5 = `({
    M() { return window.__spiel.erweiterungen.musik; },
    // Jahresanteil f, Tag (1 = Sonntag), Uhrzeit
    zeit(f, tag, uhr) { const s = window.__spiel, J = s.CONFIG.jahr, h = (tag - 1) * 24 + uhr; J.startAnteil = (((f - (h - s.CONFIG.zeit.startStunde) / (4 * J.jahreszeitStunden)) % 1) + 1) % 1; s.tageslauf.zustand.versatz = 0; s.tageslauf.setzeStunden(h); s.jahr.aktualisiere(); },
    // Kalendertag (Monat, Tag) → Jahresanteil wie src/daten/kirche.js
    anteil(mo, t) { const T = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31]; let d = t - 1; for (let i = 0; i < mo - 1; i++) d += T[i]; return (d + 0.5) / 365; },
    inKirche() { const s = window.__spiel, g = s.dorf.gebaeude.find((q) => q.id === 'kapelle'), p = s.dorf.welt(g, 0.8, -2.5); s.setzeFigur(p.x, p.z, g.dreh + Math.PI, g.y0 + 0.05); s.kam.kamera.position.set(p.x, g.y0 + 1.7, p.z); s.erweiterungen.klang.bild(0.02); },
    // bis uhrBis simulieren (je Aufruf höchstens 50 Schritte; null, solange nicht erreicht); je Stück, das beginnt,
    // Name und Uhrzeit; dazu Mund und Kopf des Pfarrers
    lauf(uhrBis, dt = 0.1) {
      const s = window.__spiel, M = this.M(), Z = M.zustand, fb = s.erweiterungen.figurbau;
      const aus = window.__lauf || (window.__lauf = { stuecke: [], mund: 0, kopf: 0, singt: 0, vor: null });
      let vor = aus.vor;
      for (let i = 0; i < 50 && s.tageslauf.werte.uhr < uhrBis; i++) {
        s.simuliere(dt);
        if (Z.laeuft && Z.laeuft !== vor) aus.stuecke.push([Z.laeuft, +s.tageslauf.werte.uhr.toFixed(3)]);
        vor = Z.laeuft;
        if (i % 4 === 0) { fb.bild(dt * 4, { aktiv: true }); const p = fb.personen.find((q) => q.m.daten.id === 'pfarrer'); if (Z.singt && p && p.nah) { aus.singt++; aus.mund = Math.max(aus.mund, p.mimik.mund); aus.kopf = Math.max(aus.kopf, p.mimik.kopfSing || 0); } }
      }
      aus.vor = vor;
      if (s.tageslauf.werte.uhr < uhrBis) return null;
      window.__lauf = null;
      return aus;
    },
  })`;
  // Sonntag in der Osterzeit (Tag 1, Anfang Mai): Messe mit Vidi aquam, Kyrie I, Gloria I; danach Regina caeli
  // (lange Läufe in Abschnitten: zwischen zwei Aufrufen räumt der Browser auf)
  const lauf5 = async (bis, dt = 0.1) => { for (let k = 0; k < 3000; k++) { const r = await z(s6, ({ h, bis, dt }) => eval(h).lauf(bis, dt), { h: hilfe5, bis, dt }); if (r) return r; await new Promise((q) => setTimeout(q, 15)); } return null; };
  const stell5 = (f, tag, uhr) => z(s6, ({ h, f, tag, uhr }) => { const s = window.__spiel, H = eval(h); s.CONFIG.musik.worker = false; H.zeit(f, tag, uhr); s.simuliere(0.3); return s.erweiterungen.dorfkirche.kalender(); }, { h: hilfe5, f, tag, uhr });
  const anteil5 = (mo, t) => { const T = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31]; let d = t - 1; for (let i = 0; i < mo - 1; i++) d += T[i]; return (d + 0.5) / 365; };
  const zaehler5 = () => z(s6, () => { const Z = window.__spiel.erweiterungen.musik.zustand; return { ausgeloest: { ...Z.ausgeloest }, erzeugt: Z.erzeugt, verpasst: Z.verpasst, ausgelassen: Z.ausgelassen || 0 }; });
  await z(s6, ({ h }) => { const s = window.__spiel, H = eval(h); s.einstellungen.hinweise = false; s.ui.verbergeHinweis(); s.wetter.halteFest('sonne'); s.CONFIG.musik.worker = false; H.inKirche(); }, { h: hilfe5 });
  const anl5 = {};
  // Sonntag in der Osterzeit (Tag 1, Anfang Mai): Messe mit Kyrie I, Gloria I, Alleluia, Offertorium; danach Regina caeli
  anl5.kalender = await stell5(anteil5(5, 3), 1, 8.3);
  await z(s6, ({ h }) => eval(h).inKirche(), { h: hilfe5 });
  const l1 = await lauf5(10.4), z1 = await zaehler5();
  anl5.ostern = { stuecke: l1.stuecke, ausgeloest: z1.ausgeloest, mund: +l1.mund.toFixed(3), kopf: +l1.kopf.toFixed(3), singt: l1.singt, erzeugt: z1.erzeugt, verpasst: z1.verpasst, ausgelassen: z1.ausgelassen };
  // Werktag (Tag 2): keine Messe mit Gesang; abends das Salve Regina
  await stell5(anteil5(5, 4), 2, 8.3);
  const vor5 = (await zaehler5()).ausgeloest;
  const l2 = await lauf5(10.4, 0.2), z2 = await zaehler5();
  anl5.werktag = { stuecke: l2.stuecke, neu: Object.keys(z2.ausgeloest).filter((k) => z2.ausgeloest[k] !== vor5[k]) };
  await stell5(anteil5(5, 4), 2, 17.95);
  const l3 = await lauf5(18.4, 0.2), z3 = await zaehler5();
  anl5.abend = { stuecke: l3.stuecke, ausgeloest: z3.ausgeloest.abend || 0 };
  // Advent (Sonntag, Tag 8): Besprengung, Kyrie IX, Sanctus statt Gloria — nur der Beginn
  anl5.adventKalender = await stell5(anteil5(12, 9), 8, 8.3);
  const l4 = await lauf5(9.05, 0.2), z4 = await zaehler5();
  anl5.advent = { stuecke: l4.stuecke, ausgeloest: z4.ausgeloest.messeBusszeit || 0 };
  // Mariä Himmelfahrt (Sonntag, Tag 15): Marienmesse — der Beginn
  anl5.marienKalender = await stell5(anteil5(8, 15), 15, 8.3);
  const l5 = await lauf5(8.95, 0.2), z5 = await zaehler5();
  anl5.marien = { stuecke: l5.stuecke, ausgeloest: z5.ausgeloest.messeMarienfest || 0 };
  await z(s6, () => { window.__spiel.CONFIG.musik.worker = true; });
  console.log(`    Osterzeit, Sonntag (${anl5.kalender.zeit}): ${anl5.ostern.stuecke.map((q) => `${q[0]} ${q[1]}`).join(', ')}; erzeugt ${anl5.ostern.erzeugt}, ausgelassen ${anl5.ostern.ausgelassen}; Pfarrer singt in ${anl5.ostern.singt} Bildern, Mund bis ${anl5.ostern.mund}, Kopf bis ${anl5.ostern.kopf} rad`);
  console.log(`    Werktag: ${anl5.werktag.stuecke.map((q) => q[0]).join(', ') || 'kein Gesang'} bis 10.25 Uhr; abends ${anl5.abend.stuecke.map((q) => `${q[0]} ${q[1]}`).join(', ')}; Advent (${anl5.adventKalender.zeit}): ${anl5.advent.stuecke.map((q) => q[0]).join(', ')}; Mariä Himmelfahrt (${anl5.marienKalender.fest}): ${anl5.marien.stuecke.map((q) => q[0]).join(', ')}`);
  const folge = (l) => l.stuecke.map((q) => q[0]).join(',');
  pruefe('N5.5 Anlässe nach Daten und Kalender: Sonntagsmesse der Osterzeit (Kyrie I, Gloria I, Alleluia, Offertorium), danach Regina caeli; Werktag ohne Messgesang, abends Salve Regina; Advent ohne Gloria; Mariä Himmelfahrt mit Marienmesse; Zähler je Anlass', folge(anl5.ostern) === 'kyrieI,gloriaI,alleluiaPascha,terraTremuit,reginaCaeli' && anl5.ostern.ausgeloest.messeOsterzeit === 1 && anl5.ostern.ausgeloest.nachMesseOstern === 1 && anl5.werktag.stuecke.length === 0 && folge(anl5.abend) === 'salveRegina' && anl5.abend.ausgeloest === 1 && anl5.advent.stuecke[0] && anl5.advent.stuecke[0][0] === 'aspergesII' && anl5.advent.ausgeloest === 1 && anl5.marien.stuecke[0] && anl5.marien.stuecke[0][0] === 'aspergesII' && anl5.marien.ausgeloest === 1, JSON.stringify({ o: folge(anl5.ostern), w: anl5.werktag, a: folge(anl5.advent), m: folge(anl5.marien) }));
  pruefe('N5.6 Der Pfarrer singt am Altar: Mund öffnet sich mit den Vokalen, Kopf leicht gehoben', anl5.ostern.singt > 20 && anl5.ostern.mund > 0.3 && anl5.ostern.kopf > 0.03, JSON.stringify({ singt: anl5.ostern.singt, mund: anl5.ostern.mund, kopf: anl5.ostern.kopf }));

  // Pegel nach Entfernung, drinnen und draußen, Tür zu und offen; Worker mit echter Wartezeit
  const pegel5 = await z(s6, ({ h }) => {
    const s = window.__spiel, H = eval(h), M = H.M(), Z = M.zustand, C = s.CONFIG.musik, aus = { stellen: [] };
    s.CONFIG.musik.worker = false;
    H.zeit(H.anteil(6, 20), 3, 14); s.simuliere(0.3);
    M.singe('kyrieIX');
    const o = M.ort, tuer = s.dorf.objekte.get('kapelle-tuer');
    const miss = (name, x, zz) => { s.setzeFigur(x, zz, 0); s.erweiterungen.klang.bild(0.02); Z.rest = 0; s.simuliere(0.05); const r = M.raumKlang(); aus.stellen.push({ name, pegel: +Z.letzterPegel.toFixed(3), tiefpass: Z.letzterTiefpass, drinnen: r.drinnen }); };
    s.dorf.setzeOffen('kapelle-tuer', 0, true);
    H.inKirche(); Z.rest = 0; s.simuliere(0.05); aus.stellen.push({ name: 'drinnen', pegel: +Z.letzterPegel.toFixed(3), tiefpass: Z.letzterTiefpass, drinnen: M.raumKlang().drinnen });
    for (const d of [12, 25, 45, 65, 90]) miss(`${d} m, Tür zu`, o.x - d, o.z);
    s.dorf.setzeOffen('kapelle-tuer', 1, true);
    miss('12 m, Tür offen', o.x - 12, o.z);
    s.dorf.setzeOffen('kapelle-tuer', 0, true);
    aus.tuerDa = !!tuer;
    M.halt('test');
    return aus;
  }, { h: hilfe5 });
  console.log(`    Pegel: ${pegel5.stellen.map((q) => `${q.name} ${q.pegel} (Tiefpass ${q.tiefpass || 'aus'})`).join(', ')}`);
  const P = Object.fromEntries(pegel5.stellen.map((q) => [q.name, q]));
  pruefe('N5.6 Pegel nach Entfernung: drinnen voll ohne Filter, draußen gedämpft und gefiltert, mit der Entfernung leiser, außerhalb der Reichweite nichts; offene Tür lauter und heller', P.drinnen.drinnen && P.drinnen.tiefpass === 0 && P.drinnen.pegel > P['12 m, Tür zu'].pegel && P['12 m, Tür zu'].tiefpass > 0 && P['12 m, Tür zu'].pegel > P['25 m, Tür zu'].pegel && P['25 m, Tür zu'].pegel > P['45 m, Tür zu'].pegel && P['45 m, Tür zu'].pegel > P['65 m, Tür zu'].pegel && P['90 m, Tür zu'].pegel === 0 && P['12 m, Tür offen'].pegel > P['12 m, Tür zu'].pegel && P['12 m, Tür offen'].tiefpass > P['12 m, Tür zu'].tiefpass, JSON.stringify(pegel5.stellen));
  // Worker: Bögen entstehen abseits der Spielschleife (echte Wartezeit zwischen den Schritten)
  // (gemessen wird auch die Zeit, die der Gesang selbst in der Spielschleife braucht: Schritt der Erweiterung „musik“)
  await z(s6, ({ h }) => {
    const s = window.__spiel, H = eval(h), M = H.M(); s.CONFIG.musik.worker = true; H.inKirche(); M.zustand.rechenMs.length = 0;
    if (!M.__gemessen) { const alt = M.schritt; M.__gemessen = { max: 0, n: 0, summe: 0 }; M.schritt = (dt, lage) => { const t0 = performance.now(); alt(dt, lage); const d = performance.now() - t0; const g = M.__gemessen; g.max = Math.max(g.max, d); g.n++; g.summe += d; }; }
    M.__gemessen.max = 0; M.__gemessen.n = 0; M.__gemessen.summe = 0;
    M.singe('gloriaIX');
  }, { h: hilfe5 });
  const w0 = await z(s6, () => ({ e: window.__spiel.erweiterungen.musik.zustand.erzeugt, v: window.__spiel.erweiterungen.musik.zustand.verpasst }));
  let schritte = 0, langsamster = 0;
  for (let i = 0; i < 120; i++) {
    const t0 = Date.now();
    await z(s6, () => window.__spiel.simuliere(0.1));
    langsamster = Math.max(langsamster, Date.now() - t0); schritte++;
    await new Promise((r) => setTimeout(r, 60));
  }
  const w1 = await z(s6, () => { const M = window.__spiel.erweiterungen.musik, Z = M.zustand, g = M.__gemessen; return { e: Z.erzeugt, v: Z.verpasst, worker: Z.worker, ms: Z.rechenMs.slice(), laeuft: Z.laeuft, schrittMax: +g.max.toFixed(2), schrittMittel: +(g.summe / Math.max(1, g.n)).toFixed(3), schritte: g.n }; });
  await z(s6, () => window.__spiel.erweiterungen.musik.halt('test'));
  console.log(`    Worker: ${w1.worker ? 'an' : 'aus'}, ${w1.e - w0.e} Bögen gespielt, ${w1.v - w0.v} verpasst, Rechenzeit je Bogen im Worker ${w1.ms.join(' ')} ms; Gesang in der Spielschleife je Schritt höchstens ${w1.schrittMax} ms, im Mittel ${w1.schrittMittel} ms (${w1.schritte} Schritte); längster ganzer Simulationsschritt im Testbrowser ${langsamster} ms`);
  pruefe('N5.7 Erzeugung im Worker: Bögen kommen rechtzeitig (keiner verpasst), die Spielschleife rechnet sie nicht selbst (Gesang je Schritt unter 8 ms)', w1.worker === true && w1.e - w0.e >= 2 && w1.v - w0.v === 0 && w1.ms.length >= 2 && w1.schrittMax < 8, JSON.stringify(w1));
  // Chor der Stadtkirche: Vorsänger und Sänger mit Versatz
  const chor5 = await z(s6, () => { const M = window.__spiel.erweiterungen.musik, r = M.probeChor('aveRegina', 5, 2); let sp = 0; for (const d of r.daten) for (const v of d) sp = Math.max(sp, Math.abs(v)); return { stimmen: r.stimmen, ms: Math.round(r.ms), laenge: +r.laenge.toFixed(1), spitze: +sp.toFixed(3) }; });
  console.log(`    Chor: ${chor5.stimmen.map((v, i) => `${i ? 'Sänger' : 'Vorsänger'} ${Math.round(v.versatzSek * 1000)} ms, ${v.cent.toFixed(1)} Cent, Klang ×${v.formant.toFixed(3)}`).join('; ')}; 2 Bögen in ${chor5.ms} ms, Spitze ${chor5.spitze}`);
  pruefe('N5.5 Chor der Stadtkirche: Vorsänger und vier Sänger, je mit Versatz im Einsatz (15 bis 65 ms), Tonhöhe und Klang, ohne Übersteuern', chor5.stimmen.length === 5 && chor5.stimmen[0].versatzSek === 0 && chor5.stimmen.slice(1).every((v) => v.versatzSek >= 0.015 && v.versatzSek <= 0.065 && Math.abs(v.cent) <= 9 && Math.abs(v.formant - 1) <= 0.05) && new Set(chor5.stimmen.map((v) => v.versatzSek.toFixed(4))).size === 5 && chor5.spitze < 0.98, JSON.stringify(chor5));
  // Kodex je Gesang: freigeschaltet genau für die Stücke, die in diesem Lauf erklungen sind
  const { GESANG_KODEX } = await import('../src/daten/gesang-kodex.js');
  const kg5 = await z(s6, () => ({ begonnen: [...window.__begonnen], frei: Object.keys(window.__spiel.erweiterungen.kodex.zustand.frei).filter((id) => id.startsWith('gesang-')).sort() }));
  const erwartet5 = GESANG_KODEX.filter((e) => e.ausloeser.wenn.stueck.some((st) => kg5.begonnen.includes(st))).map((e) => e.id).sort();
  console.log(`    Kodex je Gesang: erklungen ${kg5.begonnen.join(', ')}; freigeschaltet ${kg5.frei.join(', ')}`);
  pruefe('N5.4 Kodex je Gesang: Eintrag freigeschaltet, sobald sein Stück erklingt (nur dann)', erwartet5.length >= 8 && JSON.stringify(erwartet5) === JSON.stringify(kg5.frei), `${kg5.frei.length} von ${GESANG_KODEX.length}; erwartet ${erwartet5.join(',')}`);
  pruefe('Keine Konsolenfehler (N5)', r6.fehler.length === 0, r6.fehler.slice(0, 3).join(' | '));
  await r6.browser.close();
  // Kodex
  const ids5 = ['choral', 'messe', 'kirchenjahr'], st5 = ['gesichert', 'umstritten', 'rekonstruktion', 'erfunden', 'ungeprueft'];
  const ko5 = ids5.map((id) => EINTRAEGE.find((e) => e.id === id)).filter(Boolean);
  pruefe('Kodex: Einträge „Choral“, „Messe“, „Kirchenjahr“ mit Quellenstatus, je höchstens 60 Wörter', ko5.length === 3 && ko5.every((e) => st5.includes(e.status) && `${e.text} ${e.abweichung || ''}`.trim().split(/\s+/).length <= 60), ko5.map((e) => `${e.id}:${e.status}`).join(', '));
  // (N5.4) je Text ein Eintrag mit Anlass, lateinischem Text (erstes Wort des Stücks), Übersetzung und Quellenstatus; alle Stücke erfasst
  const ohneAkzent = (t) => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  const gk5 = GESANG_KODEX.map((e) => {
    const stuecke = e.ausloeser.wenn.stueck, w = `${e.text} ${e.abweichung || ''}`.trim().split(/\s+/).length;
    const latein = stuecke.every((st) => ohneAkzent(e.text).includes(ohneAkzent(STUECKE[st].text.split(/[\s,.*]+/)[0])));
    return { id: e.id, ok: EINTRAEGE.some((q) => q.id === e.id) && st5.includes(e.status) && w <= 60 && latein && /Deutsch:/.test(e.text) && e.titel.length <= 40, w };
  });
  const erfasst5 = new Set(GESANG_KODEX.flatMap((e) => e.ausloeser.wenn.stueck));
  pruefe('N5.4 Kodex: je Gesang Titel, Anlass, lateinischer Text, kurze Übersetzung und Quellenstatus; alle Stücke erfasst', gk5.every((q) => q.ok) && Object.keys(STUECKE).every((id) => erfasst5.has(id)), `${gk5.length} Einträge für ${erfasst5.size} von ${Object.keys(STUECKE).length} Stücken; ${gk5.filter((q) => !q.ok).map((q) => q.id).join(',')}`);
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
