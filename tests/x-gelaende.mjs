// Browsertest der Etappe E2 (Gelände und Licht): Bodentexturen geladen, Material je Grafikstufe (einfach ohne
// Texturen), Wechsel der Stufe zur Laufzeit, Nässe und Schnee verändern die Shader-Werte und das Bild,
// Tonwertabstimmung mit Belichtung, Schattentakt, unveränderte Untergrundlogik, keine Konsolenfehler.
// Aufruf: npm run build && npm test -- x-gelaende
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
      jahr(f, uhr) { const J = s.CONFIG.jahr, h = uhr + 24; J.startAnteil = (((f - (h - s.CONFIG.zeit.startStunde) / (4 * J.jahreszeitStunden)) % 1) + 1) % 1; s.tageslauf.zustand.versatz = 0; s.tageslauf.setzeStunden(h); s.jahr.aktualisiere(); s.wetter.aktualisiere(0, 0); s.setzeUmweltSofort(); return s.jahr.werte.jahreszeit; },
      wetter(art, werte = {}) { const w = s.wetter.zustand; s.wetter.halteFest(art); Object.assign(w, s.CONFIG.wetter.lagen[art], { name: s.CONFIG.wetter.lagen[art].name, bodenNass: 0, matsch: 0, schneedecke: 0, eis: 0 }, werte); s.wetter.aktualisiere(0, 0); Object.assign(w, werte); s.setzeUmweltSofort(); },
      // Blick vom Übungsplatz nach Osten den Weg entlang, leicht nach unten
      blick() { const g = Math.atan2(80 - 44, 14 - 7.5); s.setzeFigur(44, 7.5, g); s.kam.zustand.gier = g; s.kam.zustand.neigung = -0.3; s.simuliere(0.2); },
      stufe() {
        const b = s.erweiterungen.boden.zustand, l = s.erweiterungen.licht.zustand, m = s.gelaende.netz.material, i = s.renderer.info;
        return { name: s.qualitaet.zustand.stufe, texturen: b.texturen, variante: b.variante, vertexfarben: !!m.vertexColors, wegVertexfarben: !!s.gelaende.wegNetz.material.vertexColors,
          an: s.medien.zustand.texturenAn, wiese: s.medien.zustand.texturenAn ? { geladen: s.medien.textur('boden_wiese').userData.geladen, breite: s.medien.textur('boden_wiese').image.width } : null,
          licht: l, gpuTexturen: i.memory.textures, aufrufe: i.render.calls, dreiecke: i.render.triangles, programme: i.programs.map((p) => p.cacheKey).filter((k) => k.includes('boden')).length };
      },
    };
    window.T.jahr(0.55, 13); window.T.wetter('sonne'); window.T.blick();
  });
  // So viele Bilder abwarten (der Headless-Browser zeichnet langsam) und bis alle Medien geladen sind
  const bilder = async (n = 3) => {
    await z(seite, () => { window.__b = 0; const f = () => { window.__b++; requestAnimationFrame(f); }; requestAnimationFrame(f); });
    await seite.waitForFunction(() => window.__spiel.medien.zustand.offen === 0, null, { timeout: 60000 }).catch(() => {});
    await seite.waitForFunction((k) => window.__b >= k, n, { timeout: 90000 });
  };
  // mittlere Farbe der unteren Bildhälfte (Boden vor der Figur)
  const farbe = () => z(seite, () => new Promise((fertig) => requestAnimationFrame(() => {
    const l = document.querySelector('#leinwand'), c = document.createElement('canvas'); c.width = 64; c.height = 40;
    const k = c.getContext('2d'); k.drawImage(l, 0, 0, 64, 40); const d = k.getImageData(0, 24, 64, 16).data;
    const m = [0, 0, 0]; for (let i = 0; i < d.length; i += 4) { m[0] += d[i]; m[1] += d[i + 1]; m[2] += d[i + 2]; }
    fertig(m.map((v) => v / (d.length / 4)));
  })));
  const hell = (f) => (f[0] + f[1] + f[2]) / 3;
  const setze = async (name) => { await z(seite, (n) => window.__spiel.qualitaet.setzeModus(n), name); await bilder(3); return z(seite, () => window.T.stufe()); };

  console.log('\n— Texturen und Material je Grafikstufe —');
  const mittel = await setze('mittel');
  const verz = await z(seite, () => { const v = window.__spiel.medien.verzeichnis; return Object.keys(v).filter((k) => k.startsWith('boden_')).map((k) => `${k}:${v[k].klein ? 2 : 1}`); });
  pruefe('Bodentexturen stehen im Medienverzeichnis (zehn Farbtexturen mit kleiner Fassung, zwei Normalen)', verz.filter((k) => k.endsWith(':2')).length === 10 && verz.filter((k) => k.endsWith(':1')).length === 2, verz.length + ' Einträge');
  pruefe('„mittel“: Gelände und Wege mit Texturen (1024 Bildpunkte), höchstens 6 Texturabrufe je Bildpunkt, keine Normalen', mittel.texturen && !mittel.vertexfarben && !mittel.wegVertexfarben && mittel.wiese.geladen && mittel.wiese.breite === 1024 && mittel.variante.abrufe <= 6 && !mittel.variante.normalen && mittel.programme >= 2, `${mittel.variante.lagen} Lagen, ${mittel.variante.abrufe} Abrufe, ${mittel.gpuTexturen} Texturen im Speicher`);
  await seite.screenshot({ path: `${AUFNAHMEN}/x-gelaende-mittel.png` });
  const fMittel = await farbe();

  const niedrig = await setze('niedrig');
  await seite.waitForFunction(() => window.__spiel.medien.textur('boden_wiese').image.width === 512, null, { timeout: 30000 }).catch(() => {});
  const niedrig2 = await z(seite, () => window.T.stufe());
  pruefe('„niedrig“: kleine Texturen (512 Bildpunkte), höchstens 4 Abrufe, keine Normalen, keine Schatten', niedrig2.texturen && niedrig2.wiese.breite === 512 && niedrig.variante.abrufe <= 4 && !niedrig.variante.normalen, `${niedrig.variante.abrufe} Abrufe, Breite ${niedrig2.wiese.breite}`);

  const hoch = await setze('hoch');
  await seite.waitForFunction(() => window.__spiel.medien.textur('boden_wiese').image.width === 1024 && window.__spiel.medien.textur('boden_fels_n').userData.geladen, null, { timeout: 30000 }).catch(() => {});
  const hoch2 = await z(seite, () => ({ ...window.T.stufe(), normale: window.__spiel.medien.textur('boden_fels_n').userData.geladen }));
  pruefe('„hoch“: große Texturen und Normalen für Fels und steinige Erde', hoch2.texturen && hoch2.wiese.breite === 1024 && hoch.variante.normalen && hoch2.normale, `${hoch.variante.abrufe} Abrufe, ${hoch2.gpuTexturen} Texturen im Speicher`);

  const einfach = await setze('einfach');
  const fEinfach = await farbe();
  await seite.screenshot({ path: `${AUFNAHMEN}/x-gelaende-einfach.png` });
  pruefe('„einfach“: Vertexfarben ohne Texturen; die Bodentexturen sind aus dem Speicher der Grafikkarte entfernt', !einfach.texturen && einfach.vertexfarben && einfach.wegVertexfarben && !einfach.an && einfach.gpuTexturen < mittel.gpuTexturen - 8, `${einfach.gpuTexturen} statt ${mittel.gpuTexturen} Texturen`);
  pruefe('„einfach“: nur die Belichtung (linear), kein Schattentakt', einfach.licht.tonwert === 'linear' && einfach.licht.schattenAuto, einfach.licht.tonwert);
  const zurueck = await setze('mittel');
  const fZurueck = await farbe();
  const nah = (a, b, t) => Math.abs(a[0] - b[0]) < t && Math.abs(a[1] - b[1]) < t && Math.abs(a[2] - b[2]) < t;
  pruefe('Wechsel der Stufe zur Laufzeit: zurück auf „mittel“ zeigt wieder dasselbe Bild mit Texturen', zurueck.texturen && zurueck.wiese.geladen && zurueck.gpuTexturen >= mittel.gpuTexturen - 1 && nah(fMittel, fZurueck, 6), `Farbe ${fMittel.map((v) => v.toFixed(0))} / ${fZurueck.map((v) => v.toFixed(0))}; einfach ${fEinfach.map((v) => v.toFixed(0))}`);
  pruefe('Boden mit und ohne Texturen liegt im selben Farbbereich (grün, ähnlich hell)', fMittel[1] > fMittel[0] && fMittel[1] > fMittel[2] && fEinfach[1] > fEinfach[2] && Math.abs(hell(fMittel) - hell(fEinfach)) < 45, `Helligkeit ${hell(fMittel).toFixed(0)} / ${hell(fEinfach).toFixed(0)}`);

  console.log('\n— Jahreszeit und Wetter —');
  const werte = () => z(seite, () => { const s = window.__spiel, b = s.erweiterungen.boden.zustand; return { nass: s.natur.uNass.value, schnee: s.natur.uSchnee.value, herbst: s.natur.uHerbst.value, pfuetze: b.pfuetze, matsch: b.matsch, laub: b.laub, ton: s.natur.uTon.value.toArray() }; });
  const trocken = await werte();
  await z(seite, () => { window.T.wetter('regen', { bodenNass: 0.95, matsch: 0.8 }); });
  await bilder(3); const regen = await werte(), fRegen = await farbe();
  await seite.screenshot({ path: `${AUFNAHMEN}/x-gelaende-regen.png` });
  pruefe('Regen: Nässe, Matsch und Pfützen stehen in den Shader-Werten, der Boden wird dunkler', trocken.nass < 0.05 && trocken.pfuetze === 0 && regen.nass > 0.8 && regen.matsch > 0.7 && regen.pfuetze > 0.8 && hell(fRegen) < hell(fMittel) - 8, `Nässe ${regen.nass.toFixed(2)}, Pfützen ${regen.pfuetze.toFixed(2)}, Helligkeit ${hell(fMittel).toFixed(0)} → ${hell(fRegen).toFixed(0)}`);
  await z(seite, () => { window.T.jahr(0.03, 12); window.T.wetter('wolken', { schneedecke: 0.9, eis: 0.9 }); });
  await bilder(3); const schnee = await werte(), fSchnee = await farbe();
  await seite.screenshot({ path: `${AUFNAHMEN}/x-gelaende-schnee.png` });
  pruefe('Schnee: Schneedecke steht im Shader-Wert, keine Pfützen, der Boden wird hell und nahezu farblos', schnee.schnee > 0.85 && schnee.pfuetze === 0 && hell(fSchnee) > hell(fMittel) + 40 && Math.max(...fSchnee) - Math.min(...fSchnee) < 40, `Helligkeit ${hell(fSchnee).toFixed(0)}, Farbe ${fSchnee.map((v) => v.toFixed(0))}`);
  await z(seite, () => { window.T.jahr(0.8, 14); window.T.wetter('sonne'); });
  await bilder(3); const herbst = await werte();
  const laub = await seite.waitForFunction(() => window.__spiel.medien.textur('boden_laub').userData.geladen, null, { timeout: 30000 }).then(() => true, () => false);
  // (Mega-Auftrag N1.2 e: Laub liegt vom Herbst bis ins Frühjahr; das Spiel beginnt Anfang Mai mit Resten vom Vorjahr,
  // darum ist die Laubtextur schon vor dem Herbst geladen; vorher: erst im Herbst)
  pruefe('Herbst: fahler Farbton der Wiesen, die Laubtextur ist geladen (seit N1 vom Herbst bis ins Frühjahr)', herbst.laub && laub && herbst.herbst > 0.3 && herbst.ton[0] > trocken.ton[0] + 0.05, `Herbst ${herbst.herbst.toFixed(2)}, Ton ${herbst.ton.map((v) => v.toFixed(2))}, Laubtextur vor dem Herbst ${trocken.laub ? 'geladen' : 'nicht geladen'}`);

  console.log('\n— Licht —');
  const licht = await z(seite, () => {
    const s = window.__spiel, L = s.erweiterungen.licht, aus = {};
    const bei = (uhr, sonne) => {
      if (sonne !== undefined) { for (uhr = 16; uhr < 23; uhr += 0.05) { window.T.jahr(0.55, uhr); if (s.tageslauf.sonne.y < sonne) break; } } else window.T.jahr(0.55, uhr);
      window.T.wetter('sonne'); s.himmel.setzeWetter(s.wetter.zustand); s.himmel.aktualisiere(s.kam.kamera, s.f.pos);
      const u = s.himmel.umgebung, d = s.himmel.sonnenlicht;
      return { belichtung: L.belichtung(), himmel: u.color.toArray(), boden: u.groundColor.toArray(), sonne: d.color.toArray(), staerke: d.intensity + u.intensity };
    };
    aus.tag = bei(13); aus.abend = bei(0, 0.08); aus.nacht = bei(24);
    s.himmel.setzeNachthelligkeit(2); aus.nachtHell = bei(24); s.himmel.setzeNachthelligkeit(1);
    aus.zustand = L.zustand; aus.art = s.renderer.toneMapping; aus.nebel = !!s.szene.fog;
    return aus;
  });
  pruefe('Tonwertabstimmung aktiv; Belichtung: abends angehoben, nachts nicht (die Nacht bleibt dunkel)', licht.zustand.tonwert === 'neutral' && licht.art !== 0 && licht.abend.belichtung > licht.tag.belichtung + 0.1 && Math.abs(licht.nacht.belichtung - 1) < 0.03 && licht.nacht.staerke < 0.3, `Tag ${licht.tag.belichtung.toFixed(2)}, Abend ${licht.abend.belichtung.toFixed(2)}, Nacht ${licht.nacht.belichtung.toFixed(2)}`);
  pruefe('Die Nachthelligkeit bleibt einstellbar', licht.nachtHell.staerke > licht.nacht.staerke * 1.5, `${licht.nacht.staerke.toFixed(3)} → ${licht.nachtHell.staerke.toFixed(3)}`);
  pruefe('Abendlicht: Sonne und Bodenlicht warm (rot über blau), Himmelslicht am Tag bläulich', licht.abend.sonne[0] > licht.abend.sonne[2] * 1.5 && licht.abend.boden[0] > licht.abend.boden[2] * 1.5 && licht.tag.himmel[2] > licht.tag.himmel[0], `Sonne ${licht.abend.sonne.map((v) => v.toFixed(2))}, Himmel am Tag ${licht.tag.himmel.map((v) => v.toFixed(2))}`);
  pruefe('„mittel“: Schatten werden nur jedes zweite Bild neu berechnet, weiche Kanten', licht.zustand.takt === 2 && !licht.zustand.schattenAuto && licht.zustand.schattenWeich > 1, `Takt ${licht.zustand.takt}, Unschärfe ${licht.zustand.schattenWeich}`);
  await z(seite, () => { window.T.jahr(0.55, 24); window.T.wetter('sonne'); window.T.blick(); });
  await bilder(3); const fNacht = await farbe();
  await seite.screenshot({ path: `${AUFNAHMEN}/x-gelaende-nacht.png` });
  pruefe('Nacht: Der Boden ist auch mit Texturen fast schwarz', hell(fNacht) < 26, `Bildhelligkeit ${hell(fNacht).toFixed(1)} von 255`);

  console.log('\n— Untergrund —');
  const ug = await z(seite, () => {
    const s = window.__spiel, g = s.gelaende, sb = s.WELT.flaechen[0]; window.T.jahr(0.55, 13); window.T.wetter('sonne');
    return { hof: g.untergrund(0, 0), weg: g.untergrund(80, 14), wasser: g.untergrund(-125, 98), sand: g.untergrund(sb.x, sb.z), fels: g.untergrund(58 + 9, -74), attribute: ['boden', 'boden2', 'color'].every((n) => !!g.netz.geometry.attributes[n]) && !!g.wegNetz.geometry.attributes.weg };
  });
  pruefe('Die Untergrundlogik der Bewegung ist unverändert (Hof, Weg, Wasser, Sand, Fels)', ug.hof === 'hof' && ug.weg === 'weg' && ug.wasser === 'wasser' && ug.sand === 'sand' && ug.fels === 'fels' && ug.attribute, JSON.stringify(ug));

  const medienFehler = await z(seite, () => window.__spiel.medien.zustand.fehler);
  pruefe('Keine Konsolenfehler, keine Ladefehler', fehler.length === 0 && medienFehler.length === 0, [...fehler, ...medienFehler].slice(0, 3).join(' | '));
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
