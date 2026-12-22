// Browsertest der Etappe E3 (Wald und Wiese): Baumarten vorhanden und nach Standort verteilt, ausgearbeitete
// Bäume in der Nähe je Grafikstufe (auf „einfach“ nur die einfachen Formen, ohne Texturen), Fernstufe mit
// Bildtafeln, Wechsel der Stufe zur Laufzeit, Jahreszeiten ändern Laub und Farbe, Unterwuchs nach Standort und
// Jahreszeit, Kollision der Stämme, Dorflinde, keine Konsolenfehler.
// Aufruf: npm run build && npm test -- x-wald
import { starteServer, oeffne, AUFNAHMEN } from './hilfe.mjs';
import fs from 'node:fs';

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
  const { browser, seite, fehler } = await oeffne({ breite: 900, hoehe: 560, umwelt: true });
  await seite.click('#s-neu'); await seite.click('#b-start');
  await z(seite, () => {
    const s = window.__spiel; s.einstellungen.hinweise = false; s.ui.verbergeHinweis(); s.pferd.verhalten.zustand.an = false; s.setzePferd(60, 60, 0, false);
    s.wirkung.setzeAn(false); document.body.classList.add('fotomodus');
    window.T = {
      jahr(f, uhr) { const J = s.CONFIG.jahr, h = uhr + 24; J.startAnteil = (((f - (h - s.CONFIG.zeit.startStunde) / (4 * J.jahreszeitStunden)) % 1) + 1) % 1; s.tageslauf.setzeStunden(h); s.jahr.aktualisiere(); s.wetter.aktualisiere(0, 0); s.setzeUmweltSofort(); return s.jahr.werte.jahreszeit; },
      wetter(art, werte = {}) { const w = s.wetter.zustand; s.wetter.halteFest(art); Object.assign(w, s.CONFIG.wetter.lagen[art], { name: s.CONFIG.wetter.lagen[art].name, bodenNass: 0, matsch: 0, schneedecke: 0, eis: 0 }, werte); s.wetter.aktualisiere(0, 0); Object.assign(w, werte); s.setzeUmweltSofort(); },
      blick(x, zz, zx, zz2, neigung = 0) { const g = Math.atan2(zx - x, zz2 - zz); s.setzeFigur(x, zz, g); s.kam.zustand.gier = g; s.kam.zustand.neigung = neigung; s.simuliere(0.3); },
      // sichtbare Waldnetze: Zeichenaufrufe und Dreiecke (einfache Bäume je Kachel, ausgearbeitete je Art)
      wald() {
        const w = s.erweiterungen.wald.zustand, k = s.kam.kamera.position;
        let aufrufe = 0, dreiecke = 0;
        for (const n of s.wald.netze) if (n.visible) { aufrufe++; dreiecke += n.count * n.geometry.attributes.position.count / 3; }
        // (Mega-Auftrag 5.2: Die Dorfbewohner sind seit R4 Netze mit Knochen; three.js hält deren Lage je Skelett in einer
        // kleinen Datentextur. Sie zählen nicht als Bildtexturen; angepasst)
        const skelette = new Set();
        s.szene.traverse((o) => { if (o.isSkinnedMesh && o.skeleton && o.skeleton.boneTexture) skelette.add(o.skeleton); });
        return { ...w, stufe: s.qualitaet.zustand.stufe, texturenAn: s.medien.zustand.texturenAn, einfachAufrufe: aufrufe, einfachDreiecke: dreiecke, kamera: [k.x, k.z],
          nahNetze: s.szene.getObjectByName('wald-nah').children.length, gpuTexturen: s.renderer.info.memory.textures - skelette.size, knochenTexturen: skelette.size };
      },
    };
    window.T.jahr(0.55, 13); window.T.wetter('sonne');
  });
  const bilder = async (n = 3) => {
    await z(seite, () => { window.__b = 0; const f = () => { window.__b++; requestAnimationFrame(f); }; requestAnimationFrame(f); });
    await seite.waitForFunction(() => window.__spiel.medien.zustand.offen === 0, null, { timeout: 60000 }).catch(() => {});
    await seite.waitForFunction((k) => window.__b >= k, n, { timeout: 120000 });
  };
  // mittlere Farbe eines Bildausschnitts (Anteile der Bildfläche)
  const farbe = (x0, y0, x1, y1) => z(seite, ([x0, y0, x1, y1]) => new Promise((fertig) => requestAnimationFrame(() => {
    const l = document.querySelector('#leinwand'), c = document.createElement('canvas'); c.width = 80; c.height = 50;
    const k = c.getContext('2d'); k.drawImage(l, 0, 0, 80, 50);
    const d = k.getImageData(Math.round(x0 * 80), Math.round(y0 * 50), Math.round((x1 - x0) * 80), Math.round((y1 - y0) * 50)).data;
    const m = [0, 0, 0]; for (let i = 0; i < d.length; i += 4) { m[0] += d[i]; m[1] += d[i + 1]; m[2] += d[i + 2]; }
    fertig(m.map((v) => v / (d.length / 4)));
  })), [x0, y0, x1, y1]);

  // --- Arten und Standorte ---------------------------------------------------------------------------------
  const arten = await z(seite, () => {
    const s = window.__spiel, G = s.gelaende, W = s.WELT.wald, B = s.wald.baeume;
    const zahl = {}, amWasser = {}, einzeln = {}, innen = {};
    let hoeheKiefer = 0, hoeheFichte = 0;
    for (const b of B) {
      zahl[b.sorte] = (zahl[b.sorte] || 0) + 1;
      const wert = G.waldwert(b.x, b.z);
      // am Wasser: höchstens 16 m vom Ufer und kaum höher als der Pegel
      let nass = false;
      for (let d = 0; d <= 16 && !nass; d += 4) for (let w = 0; w < 8; w++) { const p = G.wasserpegel(b.x + Math.cos(w * 0.785) * d, b.z + Math.sin(w * 0.785) * d); if (p !== -Infinity && G.hoehe(b.x, b.z) < p + 2.8) { nass = true; break; } }
      if (b.art === 1 || b.fest) { /* Nadelbäume und die Linde zählen hier nicht */ } else if (nass) amWasser[b.sorte] = (amWasser[b.sorte] || 0) + 1;
      else if (wert < W.schwelle) einzeln[b.sorte] = (einzeln[b.sorte] || 0) + 1;
      else if (wert > W.schwelle + 0.07) innen[b.sorte] = (innen[b.sorte] || 0) + 1;
      if (b.sorte === 'kiefer') hoeheKiefer += G.hoehe(b.x, b.z); if (b.sorte === 'fichte') hoeheFichte += G.hoehe(b.x, b.z);
    }
    const linde = B.filter((b) => b.sorte === 'linde');
    return { zahl, amWasser, einzeln, innen, alle: B.length, anzahl: s.wald.anzahl, linde, dorf: s.DORF.mitte, hoeheKiefer: hoeheKiefer / (zahl.kiefer || 1), hoeheFichte: hoeheFichte / (zahl.fichte || 1),
      daten: Object.keys(s.erweiterungen.wald.zustand.arten), nadelAlt: B.filter((b) => b.art === 1).every((b) => b.sorte === 'fichte' || b.sorte === 'kiefer') };
  });
  const A = arten.zahl;
  pruefe('Baumarten: Eiche, Rotbuche, Birke, Erle, Fichte und Kiefer im Wald, eine Linde im Dorf', ['eiche', 'buche', 'birke', 'erle', 'fichte', 'kiefer'].every((n) => A[n] > 20) && A.linde === 1 && arten.alle === arten.anzahl && arten.nadelAlt,
    Object.entries(A).map(([k, v]) => `${k} ${v}`).join(', '));
  const anteil = (t, n) => (t[n] || 0) / Math.max(1, Object.entries(t).filter(([k]) => k !== 'fichte' && k !== 'kiefer').reduce((a, [, v]) => a + v, 0));
  pruefe('Standorte: am Wasser Erlen, einzeln und am Rand Eichen und Birken, im Inneren Buchen und Eichen, Kiefern auf den Höhen',
    anteil(arten.amWasser, 'erle') > 0.7 && !arten.einzeln.buche && !arten.einzeln.erle && anteil(arten.einzeln, 'eiche') > 0.3 && anteil(arten.einzeln, 'birke') > 0.3
    && anteil(arten.innen, 'buche') > 0.3 && anteil(arten.innen, 'eiche') > 0.2 && anteil(arten.innen, 'birke') < 0.1 && arten.hoeheKiefer > arten.hoeheFichte + 4,
    `am Wasser ${Math.round(anteil(arten.amWasser, 'erle') * 100)} % Erlen; innen ${Math.round(anteil(arten.innen, 'buche') * 100)} % Buchen, ${Math.round(anteil(arten.innen, 'eiche') * 100)} % Eichen; Kiefern im Mittel auf ${arten.hoeheKiefer.toFixed(1)} m, Fichten auf ${arten.hoeheFichte.toFixed(1)} m`);
  const L = arten.linde[0];
  pruefe('Dorflinde steht im Dorf (fester Standort)', L && L.fest && Math.hypot(L.x - arten.dorf.x, L.z - arten.dorf.z) < 20, L ? `${L.x.toFixed(1)} / ${L.z.toFixed(1)}` : '');

  // --- Stufen: nahe Bäume, einfache Formen, Wechsel -------------------------------------------------------
  const stufe = async (name) => {
    await z(seite, (n) => { window.__spiel.qualitaet.setzeModus(n); window.T.blick(-40, -98, -58, -112, -0.1); }, name);
    await bilder(3);
    return z(seite, () => window.T.wald());
  };
  const S = {};
  for (const n of ['einfach', 'mittel', 'hoch', 'niedrig']) S[n] = await stufe(n);
  const C = await z(seite, () => window.__spiel.CONFIG.wald);
  pruefe('„einfach“: nur die einfachen Baumformen, keine Texturen', S.einfach.radius === 0 && S.einfach.baeume === 0 && S.einfach.nahNetze === 0 && !S.einfach.texturenAn && S.einfach.gpuTexturen <= 3 && S.einfach.einfachAufrufe > 4,
    `${S.einfach.einfachAufrufe} Aufrufe, ${S.einfach.einfachDreiecke} Dreiecke, ${S.einfach.gpuTexturen} Texturen (ohne ${S.einfach.knochenTexturen} Knochentexturen)`);
  // (Etappe M4: „nah“ ist das Ende des Übergangs zur Fernstufe; angelegt werden die Bäume etwas weiter)
  pruefe('„niedrig“, „mittel“, „hoch“: ausgearbeitete Bäume im Umkreis nach Stufe', ['niedrig', 'mittel', 'hoch'].every((n) => S[n].aussen === C.nah[n] && S[n].radius > S[n].aussen && S[n].baeume > 5 && S[n].nahNetze >= 8) && S.niedrig.baeume < S.mittel.baeume && S.mittel.baeume < S.hoch.baeume,
    ['niedrig', 'mittel', 'hoch'].map((n) => `${n}: ${S[n].baeume} Bäume bis ${S[n].aussen} m, ${S[n].dreiecke} Dreiecke`).join('; '));
  const D = S.mittel.dreieckeJeBaum;
  pruefe('Dreiecke je Baum bleiben im Rahmen', Object.values(D).every((d) => d > 80 && d < 420), Object.entries(D).map(([k, v]) => `${k} ${v}`).join(', '));
  await seite.screenshot({ path: `${AUFNAHMEN}/x-wald-01-wald-niedrig.png` });
  // Nachführen: Die Auswahl folgt der Kamera, und kein Baum steht doppelt (einfach und ausgearbeitet)
  const nach = await z(seite, () => {
    const s = window.__spiel; window.T.blick(-150, -120, -170, -150, 0); const e = s.erweiterungen.wald; e.bild(0);
    const w = e.zustand, k = s.kam.kamera.position, nah = s.wald.baeume.filter((b) => Math.hypot(b.x - w.mitte.x, b.z - w.mitte.z) < w.radius).length;
    const fehlt = s.wald.baeume.filter((b) => Math.hypot(b.x - k.x, b.z - k.z) < w.aussen && Math.hypot(b.x - w.mitte.x, b.z - w.mitte.z) >= w.radius).length;
    const u = s.wald.netze[0].material.userData.nah.value;
    return { abstand: Math.hypot(w.mitte.x - k.x, w.mitte.z - k.z), baeume: w.baeume, nah, fehlt, grenze: w.aussen * s.CONFIG.wald.nachfuehren, einfach: s.wald.gruppe.visible,
      aus: [u.x, u.y, u.z], kamera: [k.x, k.z], uebergang: (w.innen + w.aussen) / 2 };
  });
  // (Etappe M4: Jeder Baum bis zum Ende des Übergangs gehört zur Auswahl; die einfachen Formen, die nur bis zum Laden
  // der Bildtafeln stehen, enden in der Mitte des Übergangs um die Kamera)
  pruefe('Die nahen Bäume folgen der Kamera und reichen über den Übergang hinaus; die einfachen Formen enden in seiner Mitte', nach.abstand <= nach.grenze + 0.01 && nach.baeume === nach.nah && nach.baeume > 5 && nach.fehlt === 0
    && (!nach.einfach || (Math.abs(nach.aus[0] - nach.kamera[0]) < 1e-3 && Math.abs(nach.aus[1] - nach.kamera[1]) < 1e-3 && Math.abs(nach.aus[2] - nach.uebergang) < 1e-6)),
    `${nach.baeume} Bäume, Mitte ${nach.abstand.toFixed(1)} m von der Kamera${nach.einfach ? ', einfache Formen sichtbar' : ''}`);

  // --- Fernstufe: Bildtafeln statt der einfachen Formen, weniger Dreiecke und Aufrufe als zuvor --------------
  const fernBei = async (name) => {
    await z(seite, (n) => { window.__spiel.qualitaet.setzeModus(n); window.T.blick(-40, -98, -58, -112, -0.1); }, name);
    await bilder(4);
    return z(seite, () => { const s = window.__spiel, w = window.T.wald(); return { ...w, einfachSichtbar: s.wald.gruppe.visible, tafelSichtbar: s.szene.getObjectByName('wald-fern').visible, nahAufrufe: s.szene.getObjectByName('wald-nah').children.filter((n) => n.visible).length }; });
  };
  const F = { mittel: await fernBei('mittel') };
  const vorher = { aufrufe: F.mittel.einfachAufrufe, dreiecke: F.mittel.einfachDreiecke }, nachher = { aufrufe: F.mittel.fern.sichtbar + F.mittel.nahAufrufe, dreiecke: F.mittel.fern.dreiecke + F.mittel.dreiecke };
  pruefe('Fernstufe greift: jenseits des Umkreises Bildtafeln, die einfachen Formen sind ausgeblendet', F.mittel.fern.aktiv && F.mittel.tafelSichtbar && !F.mittel.einfachSichtbar && F.mittel.fern.kante === C.tafel.mittel && F.mittel.fern.baeume > 500 && F.mittel.fern.kacheln > 20 && Object.keys(F.mittel.fern.masse).length === 8,     // (sieben Arten des Walds und der Apfelbaum am Dorfrand)
    `${F.mittel.fern.baeume} Bäume als Tafeln in ${F.mittel.fern.sichtbar} Kacheln, ${F.mittel.baeume} ausgearbeitet`);
  pruefe('Wald auf „mittel“: Dreiecke und Zeichenaufrufe höchstens das Anderthalbfache von vorher', nachher.dreiecke <= vorher.dreiecke * 1.5 && nachher.aufrufe <= vorher.aufrufe * 1.5,
    `vorher ${vorher.aufrufe} Aufrufe und ${vorher.dreiecke} Dreiecke, jetzt ${nachher.aufrufe} Aufrufe und ${nachher.dreiecke} Dreiecke`);
  await seite.screenshot({ path: `${AUFNAHMEN}/x-wald-02-wald-mittel.png` });
  F.einfach = await fernBei('einfach');
  F.hoch = await fernBei('hoch');
  pruefe('Wechsel der Stufe: „einfach“ zeigt wieder die einfachen Formen, „hoch“ danach wieder Tafeln und nahe Bäume', F.einfach.einfachSichtbar && !F.einfach.tafelSichtbar && !F.einfach.fern.aktiv && F.einfach.baeume === 0
    && F.hoch.fern.aktiv && !F.hoch.einfachSichtbar && F.hoch.baeume > F.mittel.baeume, `hoch: ${F.hoch.baeume} nahe Bäume, ${F.hoch.fern.baeume} Tafeln`);

  // --- Jahreszeiten: Laub und Farbe -------------------------------------------------------------------------
  await z(seite, () => window.__spiel.qualitaet.setzeModus('mittel'));
  const zeit = async (f, wetter, werte) => {
    await z(seite, ([f, wetter, werte]) => { window.T.jahr(f, 13); window.T.wetter(wetter, werte || {}); window.T.blick(-20, -70, -45, -100, 0.3); }, [f, wetter, werte]);
    await bilder(4);
    // (die Werte der Umwelt werden je Bild gesetzt: erst nach den Bildern lesen)
    const w = await z(seite, () => {
      const s = window.__spiel;
      return { name: s.jahr.werte.jahreszeit, herbst: s.natur.uHerbst.value, kahl: s.natur.uKahl.value, schnee: s.natur.uSchnee.value, frisch: s.erweiterungen.wald.zustand.frisch, laubSchatten: s.erweiterungen.wald.arten.buche.laub.castShadow };
    });
    w.farbe = await farbe(0.05, 0.02, 0.95, 0.42);      // oberer Bildteil: Kronen
    return w;
  };
  const G = await z(seite, () => window.__spiel.CONFIG.jahr.grenzen);
  const J = { fruehling: await zeit(G.fruehling + 0.1, 'sonne'), sommer: await zeit(0.55, 'sonne') };
  await seite.screenshot({ path: `${AUFNAHMEN}/x-wald-03-sommer.png` });
  J.herbst = await zeit(G.herbst + 0.13, 'sonne');
  await seite.screenshot({ path: `${AUFNAHMEN}/x-wald-04-herbst.png` });
  J.winter = await zeit(0.03, 'sonne', { schneedecke: 0.85, eis: 0.9 });
  await seite.screenshot({ path: `${AUFNAHMEN}/x-wald-05-winter.png` });
  const rg = (w) => w.farbe[0] / Math.max(1, w.farbe[1]), hell = (w) => (w.farbe[0] + w.farbe[1] + w.farbe[2]) / 3;
  const f1 = (v) => v.toFixed(2);
  pruefe('Frühling: frisches, helleres Laub; Sommer: sattes Grün', J.fruehling.name === 'fruehling' && J.fruehling.frisch > 0.2 && J.sommer.frisch === 0 && J.sommer.kahl === 0 && J.sommer.farbe[1] > J.sommer.farbe[0] * 1.03 && J.sommer.laubSchatten,
    `frisch ${f1(J.fruehling.frisch)}; Sommer Rot/Grün ${f1(rg(J.sommer))}`);
  pruefe('Herbst: Die Kronen färben sich (deutlich mehr Rot im Verhältnis zum Grün)', J.herbst.name === 'herbst' && J.herbst.herbst > 0.9 && rg(J.herbst) > rg(J.sommer) + 0.15,
    `Rot/Grün ${f1(rg(J.sommer))} → ${f1(rg(J.herbst))}`);
  pruefe('Winter: kahle Laubbäume (kein Laubschatten), Schnee auf den Kronen macht das Bild heller und farbloser', J.winter.kahl > 0.95 && J.winter.schnee > 0.8 && !J.winter.laubSchatten && hell(J.winter) > hell(J.sommer) + 12 && J.winter.farbe[1] < J.winter.farbe[2],
    `Helligkeit ${hell(J.sommer).toFixed(0)} → ${hell(J.winter).toFixed(0)}, Farbe ${J.winter.farbe.map((v) => v.toFixed(0)).join('/')}`);
  await z(seite, () => { window.T.jahr(0.55, 13); window.T.wetter('sonne'); });

  // --- Unterwuchs: Büsche, Krautschicht nach Standort und Jahreszeit, Grasfeld -----------------------------
  const U = await z(seite, () => {
    const s = window.__spiel, u = s.erweiterungen.unterwuchs, G = s.gelaende, P = {};
    window.T.blick(-20, -70, -45, -100, -0.1); u.bild(0.3);
    // Standorte: je 300 Punkte auf Wiese und Waldboden, dazu Weg und Hof
    const zaehle = (art) => { const t = {}; let n = 0; for (let i = 0; i < 4000 && n < 300; i++) { const x = -280 + (i * 37.7) % 560, zz = -280 + (i * 91.3) % 560; if (G.untergrund(x, zz) !== art) continue; n++; const p = u.pflanzeBei(x, zz, (i * 0.618) % 1); t[p] = (t[p] || 0) + 1; } return t; };
    P.wiese = zaehle('gras'); P.wald = zaehle('waldboden'); P.weg = u.pflanzeBei(30, 6, 0.3); P.hof = u.pflanzeBei(0, 0, 0.3);
    const B = u.buesche, amWeg = B.filter((b) => G.wegBaumfrei(b.x, b.z)).length, rand = B.filter((b) => Math.abs(G.waldwert(b.x, b.z) - s.WELT.wald.schwelle) < 0.1).length;
    const c = s.gras.netz.instanceColor, farben = new Set(); for (let i = 0; i < 400; i++) farben.add(Math.round(c.getX(i) * 20));
    return { z: u.zustand, P, amWeg, rand, gras: s.gras.netz.count, grasSoll: s.stufe.pflanzen, grasFarben: farben.size, C: s.CONFIG.unterwuchs, stufe: s.stufe.name };
  });
  const nur = (t, erlaubt) => Object.keys(t).every((k) => erlaubt.includes(k));
  pruefe('Büsche: Hasel und Holunder, vor allem am Waldrand, keine an den Wegen', U.z.buesche > 150 && U.z.hasel > U.z.holunder && U.z.holunder > 20 && U.amWeg === 0 && U.rand > U.z.buesche * 0.5 && U.z.bueschNah > 3 && U.z.buschWeite === U.C.buschWeite.mittel,
    `${U.z.hasel} Haseln, ${U.z.holunder} Holunder, ${U.rand} am Waldrand, ${U.z.bueschNah} im Umkreis`);
  pruefe('Krautschicht nach Standort: Wiesenblumen, Löwenzahn, Ziest und Grasbüschel auf der Wiese; Buschwindröschen, Farn und Pilze im Wald; nichts auf Weg und Hof',
    nur(U.P.wiese, ['wiesenblumen', 'loewenzahn', 'ziest', 'grasbueschel']) && U.P.wiese.wiesenblumen > 30 && nur(U.P.wald, ['buschwindroeschen', 'farn', 'pilze', 'grasbueschel']) && U.P.wald.buschwindroeschen > 40 && U.P.wald.farn > 40 && U.P.wald.pilze > 10 && U.P.weg === null && U.P.hof === null && U.z.feld === U.C.feld.mittel,
    `Wiese: ${JSON.stringify(U.P.wiese)}; Wald: ${JSON.stringify(U.P.wald)}`);
  pruefe('Grasfeld: Anzahl wie bisher, Farbton wechselt fleckig', U.gras === U.grasSoll && U.grasFarben >= 4, `${U.gras} Büschel, ${U.grasFarben} Farbstufen`);
  const saison = async (f) => { await z(seite, (f) => { window.T.jahr(f, 13); window.T.wetter('sonne'); }, f); await bilder(2); return z(seite, () => window.__spiel.erweiterungen.unterwuchs.zustand.saison); };
  const SA = { fruehling: await saison(G.fruehling + 0.06), sommer: await saison(0.55), herbst: await saison(G.herbst + 0.1), winter: await saison(0.03) };
  pruefe('Jahreszeiten der Krautschicht: Buschwindröschen im Frühling, Wiesenblumen im Sommer, Pilze im Herbst, im Winter nichts',
    SA.fruehling.fruehblueher > 0.9 && SA.fruehling.pilze === 0 && SA.sommer.wiesenblumen === 1 && SA.sommer.fruehblueher === 0 && SA.sommer.kraut === 1 && SA.herbst.pilze > 0.8 && SA.herbst.wiesenblumen < 0.1
    && SA.winter.fruehblueher === 0 && SA.winter.wiesenblumen === 0 && SA.winter.pilze === 0 && SA.winter.kraut === 0,
    Object.entries(SA).map(([k, v]) => `${k}: ${Object.values(v).map((x) => x.toFixed(1)).join('/')}`).join('; '));
  await z(seite, () => { window.T.jahr(0.55, 13); window.T.wetter('sonne'); window.__spiel.qualitaet.setzeModus('einfach'); });
  await bilder(2);
  const UE = await z(seite, () => { const s = window.__spiel; return { u: s.erweiterungen.unterwuchs.zustand, gras: s.gras.netz.count, soll: s.stufe.pflanzen }; });
  pruefe('„einfach“: kein Unterwuchs, das Grasfeld bleibt', UE.u.netze === 0 && UE.u.feld === 0 && UE.u.bueschNah === 0 && UE.gras === UE.soll, `${UE.gras} Grasbüschel`);
  await z(seite, () => window.__spiel.qualitaet.setzeModus('mittel'));
  await bilder(2);

  // --- Kollision der Stämme ---------------------------------------------------------------------------------
  const stoss = await z(seite, () => {
    const s = window.__spiel;
    const lauf = (b, r) => {
      // aus 4 m Entfernung von Westen genau auf den Stamm zu
      s.setzeFigur(b.x - 4, b.z, Math.PI / 2); s.kam.zustand.gier = Math.PI / 2;
      s.simuliere(4, { y: 1 });
      return { x: s.f.pos.x - b.x, z: s.f.pos.z - b.z, abstand: Math.hypot(s.f.pos.x - b.x, s.f.pos.z - b.z), r };
    };
    // ein frei stehender Baum auf der Wiese und die Linde
    const frei = s.wald.baeume.find((b) => !b.fest && s.gelaende.waldwert(b.x, b.z) < s.WELT.wald.schwelle - 0.1 && Math.abs(b.x) < 250 && Math.abs(b.z) < 250 && s.gelaende.wassertiefe(b.x - 4, b.z) === 0
      && s.wald.baeume.every((c) => c === b || Math.hypot(c.x - b.x, c.z - b.z) > 9) && Math.abs(s.gelaende.hoehe(b.x - 4, b.z) - s.gelaende.hoehe(b.x, b.z)) < 0.6);
    const linde = s.wald.baeume.find((b) => b.sorte === 'linde');
    return { frei: frei ? lauf(frei, 0.3 * frei.groesse) : null, linde: lauf(linde, 0.5), koerper: s.physik.koerper.filter((k) => k.typ === 'zylinder').length, baeume: s.wald.anzahl };
  });
  pruefe('Stämme halten die Figur auf (frei stehender Baum und Dorflinde)', stoss.frei && stoss.frei.x < 0 && stoss.frei.abstand >= stoss.frei.r && stoss.frei.abstand < stoss.frei.r + 1.2 && stoss.linde.abstand >= 0.5 && stoss.linde.x < 0.3 && stoss.koerper >= stoss.baeume,
    stoss.frei ? `Baum: ${stoss.frei.abstand.toFixed(2)} m vor der Achse (Radius ${stoss.frei.r.toFixed(2)}); Linde: ${stoss.linde.abstand.toFixed(2)} m` : 'kein freier Baum gefunden');

  pruefe('Keine Konsolenfehler', fehler.length === 0, [...new Set(fehler)].slice(0, 4).join(' | '));
  await browser.close();
} catch (f) { abbruch = f; console.log(`ABBRUCH: ${f.stack || f}`); } finally { server.kill(); }

const gescheitert = ergebnisse.filter((e) => !e.ok);
console.log(`\n${ergebnisse.length - gescheitert.length} von ${ergebnisse.length} Prüfungen bestanden.`);
process.exit(gescheitert.length || abbruch ? 1 : 0);
