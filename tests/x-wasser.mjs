// Browsertest der Etappe E4 (Wasser): Wasserflächen je Grafikstufe (einfach: bisherige Fläche, mittel: Shader mit
// berechneten Wellen, hoch: Wellen aus der berechneten Normalen-Textur), Wassertiefe je Eckpunkt, Fließen im Bach,
// Wind, Regen und Eis verändern die Shader-Werte und das Bild, Wechsel der Stufe zur Laufzeit, keine Konsolenfehler.
// Aufruf: npm run build && npm test -- x-wasser
import { starteServer, oeffne, AUFNAHMEN } from './hilfe.mjs';
import fs from 'node:fs';

fs.mkdirSync(AUFNAHMEN, { recursive: true });
const ergebnisse = [];
function pruefe(name, ok, info = '') {
  ergebnisse.push({ name, ok: !!ok });
  console.log(`${ok ? '  ok   ' : 'FEHLER '} ${name}${info ? `  (${info})` : ''}`);
}
const z = (seite, fn, arg) => seite.evaluate(fn, arg);
const f2 = (x) => Number(x).toFixed(2);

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
      wetter(art, werte = {}) { const w = s.wetter.zustand; s.wetter.halteFest(art); Object.assign(w, s.CONFIG.wetter.lagen[art], { name: s.CONFIG.wetter.lagen[art].name, bodenNass: 0, matsch: 0, schneedecke: 0, eis: 0 }, werte); s.wetter.aktualisiere(0, 0); Object.assign(w, werte); s.setzeUmweltSofort(); s.erweiterungen.wasser.werte(0); },
      // Blick vom Ufer über den Teich
      blick() { const g = Math.atan2(-125 + 99, 98 - 77); s.setzeFigur(-99, 77, g); s.kam.zustand.gier = g; s.kam.zustand.neigung = -0.22; s.simuliere(0.2); },
      stand() { const w = s.erweiterungen.wasser.zustand, i = s.renderer.info; return { ...w, name: s.qualitaet.zustand.stufe, programme: i.programs.map((p) => (String(p.cacheKey).match(/wasser-\d/) || [])[0]).filter(Boolean), gpuTexturen: i.memory.textures, aufrufe: i.render.calls, dreiecke: i.render.triangles }; },
    };
    window.T.jahr(0.55, 13); window.T.wetter('sonne'); window.T.blick();
  });
  const bilder = async (n = 3) => {
    await z(seite, () => { window.__b = 0; const f = () => { window.__b++; requestAnimationFrame(f); }; requestAnimationFrame(f); });
    await seite.waitForFunction(() => window.__spiel.medien.zustand.offen === 0, null, { timeout: 60000 }).catch(() => {});
    await seite.waitForFunction((k) => window.__b >= k, n, { timeout: 90000 });
  };
  // mittlere Farbe eines Streifens in der Bildmitte (die Wasserfläche jenseits des Ufers)
  const farbe = () => z(seite, () => new Promise((fertig) => requestAnimationFrame(() => {
    const l = document.querySelector('#leinwand'), c = document.createElement('canvas'); c.width = 64; c.height = 40;
    const k = c.getContext('2d'); k.drawImage(l, 0, 0, 64, 40); const d = k.getImageData(0, 17, 64, 5).data;
    const m = [0, 0, 0]; for (let i = 0; i < d.length; i += 4) { m[0] += d[i]; m[1] += d[i + 1]; m[2] += d[i + 2]; }
    fertig(m.map((v) => v / (d.length / 4)));
  })));
  const hell = (f) => (f[0] + f[1] + f[2]) / 3;
  const setze = async (name) => { await z(seite, (n) => window.__spiel.qualitaet.setzeModus(n), name); await bilder(3); return z(seite, () => window.T.stand()); };

  console.log('\n— Wasserflächen je Grafikstufe —');
  const einfach = await setze('einfach');
  pruefe('„einfach“: die bisherige einfache Fläche, kein Wasser-Shader, keine Textur', einfach.stufe === 0 && einfach.einfachSichtbar && !einfach.netze.some((n) => n.sichtbar) && !einfach.textur, `${einfach.aufrufe} Zeichenaufrufe, ${einfach.dreiecke} Dreiecke`);
  await seite.screenshot({ path: `${AUFNAHMEN}/x-wasser-einfach.png` });
  const mittel = await setze('mittel');
  pruefe('„mittel“: Netze für Teich und Bach mit dem Wasser-Shader (berechnete Wellen), einfache Fläche ausgeblendet', mittel.stufe === 1 && !mittel.einfachSichtbar && mittel.netze.length === 2 && mittel.netze.every((n) => n.sichtbar) && mittel.programme.includes('wasser-1') && !mittel.textur,
    mittel.netze.map((n) => `${n.name}: ${n.dreiecke} Dreiecke`).join(', '));
  // (Etappe M4: Gezählt werden die Dreiecke der beiden Wassernetze selbst; der Unterschied des ganzen Bilds zwischen
  // „einfach“ und „mittel“ enthält seit M4 auch das dichtere Gras und die weiteren nahen Bäume)
  const wasserDreiecke = mittel.netze.reduce((a, n) => a + n.dreiecke, 0);
  pruefe('Zeichenaufrufe wie zuvor (zwei Wasserflächen), keine zusätzliche Textur', mittel.netze.length === 2 && wasserDreiecke < 60000 && !mittel.textur, `${mittel.aufrufe} Aufrufe, Wasser ${wasserDreiecke} Dreiecke, ganzes Bild ${mittel.dreiecke}`);
  const fMittel = await farbe();
  await seite.screenshot({ path: `${AUFNAHMEN}/x-wasser-mittel.png` });
  const hoch = await setze('hoch');
  pruefe('„hoch“: Wellen aus der berechneten Normalen-Textur', hoch.stufe === 2 && hoch.textur && hoch.programme.includes('wasser-2') && hoch.netze.every((n) => n.sichtbar));
  await seite.screenshot({ path: `${AUFNAHMEN}/x-wasser-hoch.png` });

  console.log('\n— Tiefe und Fließen —');
  const tiefe = await z(seite, () => {
    const s = window.__spiel, G = s.gelaende, W = s.WELT, aus = { teich: {}, bach: {} };
    for (const art of ['teich', 'bach']) {
      const n = s.szene.getObjectByName(`wasser-${art}0`), p = n.geometry.attributes.position, a = n.geometry.attributes.aWasser, o = aus[art];
      o.max = -9; o.abweichung = 0; o.nass = 0; o.trocken = 0; o.pegel = 0; o.stromMax = 0; o.stromMin = 9;
      for (let i = 0; i < p.count; i++) {
        const t = a.getX(i), x = p.getX(i), zz = p.getZ(i);
        o.max = Math.max(o.max, t);
        if (t > 0) { o.nass++; o.abweichung = Math.max(o.abweichung, Math.abs(t - G.wassertiefe(x, zz))); o.pegel = Math.max(o.pegel, Math.abs(p.getY(i) - G.wasserpegel(x, zz))); o.stromMax = Math.max(o.stromMax, a.getY(i)); o.stromMin = Math.min(o.stromMin, a.getY(i)); } else o.trocken++;
      }
    }
    // Bach: Laufzeit wächst bachabwärts, an der Furt fließt er schneller
    const b = W.baeche[0], fu = b.furten[0], n = s.szene.getObjectByName('wasser-bach0'), p = n.geometry.attributes.position, a = n.geometry.attributes.aWasser;
    let furt = 0, lauf = [];
    for (let i = 0; i < p.count; i++) { if (Math.hypot(p.getX(i) - fu.x, p.getZ(i) - fu.z) < 3) furt = Math.max(furt, a.getY(i)); if (Math.abs(a.getZ(i)) < 1.2 && a.getX(i) > 0) lauf.push([p.getZ(i), a.getW(i)]); }
    lauf.sort((u, v) => u[0] - v[0]);
    let faellt = 0; for (let i = 1; i < lauf.length; i++) if (lauf[i][1] < lauf[i - 1][1] - 2.5) faellt++;
    return { ...aus, furt, punkte: lauf.length, faellt, sollTeich: W.teiche[0].tiefe, sollBach: b.tiefe, schwimmt: G.wassertiefe(W.teiche[0].x, W.teiche[0].z), untergrund: G.untergrund(W.teiche[0].x, W.teiche[0].z) };
  });
  pruefe('Die Wassertiefe steht je Eckpunkt im Netz und stimmt mit dem Gelände überein (Teich und Bach)', tiefe.teich.abweichung < 0.01 && tiefe.bach.abweichung < 0.01 && Math.abs(tiefe.teich.max - tiefe.sollTeich) < 0.25 && Math.abs(tiefe.bach.max - tiefe.sollBach) < 0.25 && tiefe.teich.pegel < 0.01 && tiefe.bach.pegel < 0.01,
    `Teich bis ${f2(tiefe.teich.max)} m, Bach bis ${f2(tiefe.bach.max)} m, ${tiefe.teich.nass + tiefe.bach.nass} Ecken im Wasser, ${tiefe.teich.trocken + tiefe.bach.trocken} am Ufer`);
  pruefe('Bach: Fließrichtung entlang des Laufs (Laufzeit wächst bachabwärts), an der Furt schneller; der Teich steht', tiefe.punkte > 100 && tiefe.faellt === 0 && tiefe.furt > 1.6 && tiefe.bach.stromMin >= 1 && tiefe.teich.stromMax === 0, `Tempo an der Furt × ${f2(tiefe.furt)}, ${tiefe.punkte} Punkte geprüft`);
  pruefe('Schwimmen und Untergrund sind unverändert (Teichmitte tief, Untergrund „wasser“)', Math.abs(tiefe.schwimmt - tiefe.sollTeich) < 0.3 && tiefe.untergrund === 'wasser');

  console.log('\n— Wind, Regen, Tageszeit —');
  const wetter = await z(seite, () => {
    const s = window.__spiel, E = s.erweiterungen.wasser, aus = {};
    window.T.wetter('sonne', { windStaerke: 0, wind: 0 }); aus.still = E.zustand.welle;
    window.T.wetter('wolken', { windStaerke: 0.9, wind: 0.9 }); aus.wind = E.zustand.welle;
    const z0 = E.zustand.zug; E.werte(1); const z1 = E.zustand.zug;
    aus.drift = Math.hypot(z1[0] - z0[0], z1[1] - z0[1]); aus.strom = z1[2] - z0[2];
    window.T.wetter('regen', { regenfall: 0.9, windStaerke: 0.3 }); aus.regen = E.zustand.welle;
    window.T.wetter('sonne'); aus.trocken = E.zustand.welle;
    return aus;
  });
  pruefe('Wind: bei Windstille glatt, bei Wind kabbelig; das Wellenmuster treibt mit dem Wind', wetter.still[1] < 0.1 && wetter.wind[1] > wetter.still[1] * 4 && wetter.drift > 0.1, `Steilheit ${f2(wetter.still[1])} → ${f2(wetter.wind[1])}, Drift ${f2(wetter.drift)} m/s`);
  pruefe('Der Bach fließt (das Muster wandert bachabwärts)', wetter.strom > 0.3, `${f2(wetter.strom)} m/s`);
  pruefe('Regen: Tropfenringe auf der Fläche, ohne Regen keine', wetter.regen[3] > 0.5 && wetter.trocken[3] === 0, `Regen ${f2(wetter.regen[3])}`);
  // Abendrot: Die Fläche spiegelt die Himmelsfarbe (rötlicher als am Mittag)
  await z(seite, () => { const s = window.__spiel; window.T.wetter('sonne'); for (let u = 16; u < 23; u += 0.05) { window.T.jahr(0.55, u); if (s.tageslauf.sonne.y < 0.06) break; } });
  await setze('mittel');
  const fAbend = await farbe();
  await seite.screenshot({ path: `${AUFNAHMEN}/x-wasser-abend.png` });
  const rot = (f) => f[0] / Math.max(1, f[2]);
  pruefe('Abendrot: Die Wasserfläche spiegelt die Himmelsfarbe', rot(fAbend) > rot(fMittel) * 1.25, `Rot zu Blau ${f2(rot(fMittel))} → ${f2(rot(fAbend))}`);

  console.log('\n— Eis —');
  const eis = await z(seite, () => {
    const s = window.__spiel, E = s.erweiterungen.wasser, C = s.CONFIG, aus = {};
    s.wirkung.setzeAn(true); window.T.jahr(0.03, 12);
    window.T.wetter('wolken', { eis: 0 }); aus.offen = E.zustand.eis;
    window.T.wetter('wolken', { eis: 0.3 }); aus.rand = E.zustand.eis; aus.randTraegt = s.gelaende.eisTraegt;
    window.T.wetter('wolken', { eis: C.wetter.eisTraegtAb + 0.02 }); aus.zu = E.zustand.eis; aus.zuTraegt = s.gelaende.eisTraegt;
    aus.tiefeMax = Math.max(...E.zustand.koerper.map((k) => k.tiefeMax));
    window.T.wetter('sonne', { eis: 0.95, schneedecke: 0.2 });
    return aus;
  });
  pruefe('Eis wächst vom Ufer her: erst der Rand, dann die ganze Fläche (spätestens wenn es trägt)', eis.offen[0] < 0 && eis.rand[0] > 0.2 && eis.rand[0] < eis.tiefeMax && !eis.randTraegt && eis.zu[0] > eis.tiefeMax + 0.5 && eis.zuTraegt,
    `Grenztiefe ${f2(eis.rand[0])} m bei Eisanteil 0,3; ${f2(eis.zu[0])} m, wenn es trägt (größte Tiefe ${f2(eis.tiefeMax)} m)`);
  await bilder(3);
  const fEis = await farbe();
  await seite.screenshot({ path: `${AUFNAHMEN}/x-wasser-eis.png` });
  await z(seite, () => { const s = window.__spiel; window.T.wetter('sonne', { eis: 0 }); });
  await bilder(3);
  const fOffen = await farbe();
  pruefe('Die Eisdecke ist im Bild deutlich heller als das offene Wasser', hell(fEis) > hell(fOffen) + 25, `Helligkeit ${hell(fOffen).toFixed(0)} → ${hell(fEis).toFixed(0)}`);
  await z(seite, () => { const s = window.__spiel; s.wirkung.setzeAn(false); window.T.jahr(0.55, 13); window.T.wetter('sonne'); });

  console.log('\n— Ufer: Schilf, Binsen, Seerosen, Fische, Libellen —');
  const uferEinfach = await z(seite, () => { const s = window.__spiel; s.qualitaet.setzeModus('einfach'); return { ...s.erweiterungen.ufer.zustand, netz: !!s.szene.getObjectByName('uferpflanzen') }; });
  pruefe('„einfach“: keine Uferpflanzen, kein Pflanzenbild, keine Libellen', uferEinfach.anzahl === 0 && !uferEinfach.netz && uferEinfach.textur === 0 && uferEinfach.libellenMax === 0);
  await setze('hoch');
  const ufer = await z(seite, () => {
    const s = window.__spiel, E = s.erweiterungen.ufer, G = s.gelaende, C = s.CONFIG.ufer, W = s.WELT, zs = E.zustand, aus = { ...zs, falsch: 0, weg: 0, furt: 0, bachSeerosen: 0 };
    const netz = s.szene.getObjectByName('uferpflanzen');
    aus.netze = s.szene.getObjectByName('ufer').children.length; aus.instanzen = netz.count; aus.alphaTest = netz.material.alphaTest; aus.durchsichtig = netz.material.transparent;
    E.bestand.slice(0, zs.anzahl).forEach((b) => {
      const g = G.gewaesser(b.x, b.z, 4), tiefe = g.pegel - G.grundhoehe(b.x, b.z), Z = C[b.sorte].tiefe;
      if (tiefe < Z[0] - 0.01 || tiefe > Z[1] + 0.01) aus.falsch++;
      if (G.wegAbstand(b.x, b.z) < C.wegFrei) aus.weg++;
      if (W.baeche.some((ba) => ba.furten.some((f) => Math.hypot(b.x - f.x, b.z - f.z) < f.radius))) aus.furt++;
      if (b.sorte === 'seerosen' && g.art !== 'teich') aus.bachSeerosen++;
    });
    return aus;
  });
  pruefe('„hoch“: Schilf, Rohrkolben, Binsen und Seerosen in einem Zeichenaufruf (Alpha-Test, kein Blending)', ufer.netze >= 1 && ufer.instanzen === ufer.anzahl && ufer.anzahl > 400 && ufer.arten.schilf > 100 && ufer.arten.rohrkolben > 10 && ufer.arten.binsen > 80 && ufer.arten.seerosen > 20 && ufer.alphaTest > 0.2 && !ufer.durchsichtig,
    `${ufer.anzahl} Büschel (${Object.entries(ufer.arten).map(([k, v]) => `${k} ${v}`).join(', ')}), ${ufer.dreiecke} Dreiecke, Bild ${ufer.textur} px`);
  pruefe('Jede Pflanze steht in ihrer Wuchszone (Wassertiefe); Wege und Furten bleiben frei; Seerosen nur auf dem Teich', ufer.falsch === 0 && ufer.weg === 0 && ufer.furt === 0 && ufer.bachSeerosen === 0, `${ufer.falsch} falsch, ${ufer.weg} am Weg, ${ufer.furt} in Furten`);
  const saison = await z(seite, () => {
    const s = window.__spiel, E = s.erweiterungen.ufer, L = { aktiv: true }, aus = {};
    const lies = () => { E.bild(0.016, L); return E.zustand.saison; };
    window.T.jahr(0.55, 13); window.T.wetter('sonne'); aus.sommer = lies();
    window.T.jahr(0.03, 12); window.T.wetter('wolken'); aus.winter = lies();
    window.T.jahr(0.55, 13); window.T.wetter('sonne'); window.T.blick();
    return aus;
  });
  pruefe('Jahreszeit: im Sommer grün mit Seerosen, im Winter steht das Röhricht dürr, die Seerosen sind fort', saison.sommer[1] === 0 && saison.sommer[2] === 1 && saison.winter[1] === 1 && saison.winter[2] === 0);
  await bilder(3);
  const libellen = await z(seite, () => {
    const s = window.__spiel, E = s.erweiterungen.ufer, L = { aktiv: true }, C = s.CONFIG.ufer.libelle, aus = {};
    for (let i = 0; i < 240; i++) E.bild(0.05, L);
    const zs = E.zustand; aus.sommer = zs.libellen; aus.max = zs.libellenMax; aus.reviere = zs.reviere;
    aus.hoch = zs.tiere.every((t) => t.ueber > C.hoehe[0] - 0.36 && t.ueber < C.hoehe[1] + 1.2); aus.imRevier = zs.tiere.every((t) => t.abstand <= C.revier + 0.01);
    const vor = zs.tiere.map((t) => [t.x, t.z]); for (let i = 0; i < 80; i++) E.bild(0.05, L);
    aus.bewegt = E.zustand.tiere.filter((t, i) => Math.hypot(t.x - vor[i][0], t.z - vor[i][1]) > 0.3).length;
    window.T.wetter('regen', { regenfall: 0.9 }); E.bild(0.05, L); aus.regen = E.zustand.libellen;
    window.T.jahr(0.03, 12); window.T.wetter('wolken'); E.bild(0.05, L); aus.winter = E.zustand.libellen;
    window.T.jahr(0.55, 13); window.T.wetter('sonne');
    return aus;
  });
  // Fische: mittags keine Ringe, in der Abenddämmerung springen sie, unter Eis nicht (der Himmel braucht je ein Bild)
  const fischeIn = async (vor) => { await z(seite, vor); await bilder(2); return z(seite, () => { const s = window.__spiel, r0 = s.ringe.gesamt; for (let i = 0; i < 12; i++) s.erweiterungen.ufer.bild(4, { aktiv: true }); return { ringe: s.ringe.gesamt - r0, daemmerung: s.himmel.werte.daemmerung }; }); };
  const fMittag = await fischeIn(() => { window.T.jahr(0.55, 13); window.T.wetter('sonne'); });
  const fAbendrot = await fischeIn(() => { const s = window.__spiel; for (let u = 16; u < 23; u += 0.05) { window.T.jahr(0.55, u); if (s.tageslauf.sonne.y < 0.02) break; } });
  const fEisdecke = await fischeIn(() => { const s = window.__spiel; s.wirkung.setzeAn(true); for (let u = 14; u < 20; u += 0.05) { window.T.jahr(0.03, u); if (s.tageslauf.sonne.y < 0.02) break; } window.T.wetter('wolken', { eis: 0.9 }); });
  await z(seite, () => { const s = window.__spiel; s.wirkung.setzeAn(false); window.T.jahr(0.55, 13); window.T.wetter('sonne'); });
  pruefe('Libellen: an Sommertagen einige über dem Ufer, sie fliegen in ihrem Revier; bei Regen und im Winter keine', libellen.sommer > 0 && libellen.sommer <= libellen.max && libellen.hoch && libellen.imRevier && libellen.bewegt > 0 && libellen.regen === 0 && libellen.winter === 0,
    `${libellen.sommer} von ${libellen.max}, ${libellen.reviere} Reviere, ${libellen.bewegt} in Bewegung`);
  pruefe('Fische: Ringe auf dem Teich in der Dämmerung, mittags und unter Eis keine', fMittag.ringe === 0 && fAbendrot.ringe >= 3 && fAbendrot.daemmerung > 0.3 && fEisdecke.ringe === 0 && fEisdecke.daemmerung > 0.3, `${fAbendrot.ringe} Ringe in 48 s Dämmerung (${f2(fAbendrot.daemmerung)})`);

  console.log('\n— Wechsel der Stufe —');
  const zurueck = await setze('einfach');
  pruefe('Zurück auf „einfach“: einfache Fläche sichtbar, Netze ausgeblendet, Textur freigegeben', zurueck.stufe === 0 && zurueck.einfachSichtbar && !zurueck.netze.some((n) => n.sichtbar) && !zurueck.textur && Math.abs(zurueck.dreiecke - einfach.dreiecke) < 3000, `${zurueck.aufrufe} Aufrufe, ${zurueck.dreiecke} Dreiecke`);
  const wieder = await setze('hoch');
  pruefe('Erneut „hoch“: Textur und Material werden neu angelegt', wieder.stufe === 2 && wieder.textur && wieder.netze.every((n) => n.sichtbar));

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
