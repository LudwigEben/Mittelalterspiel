// Browsertest der Etappe M4 (Licht, Wasser, weiche Übergänge): Feuerlicht blendet weich ein und aus (beim Weggehen,
// beim Wechsel zu einem anderen Feuer), Herdfeuer leuchten nur im eigenen Haus, Lichthof der Flammen auch aus der Ferne;
// Bachbett mit Kies statt Weg (der Weg endet am Wasser), Furten begehbar; Bäume gehen über einen breiten Abstand
// gemischt in die Bildtafeln über (kein Sprung beim Nachführen), Gras und Kraut werden zur Ferne allmählich lichter;
// Uferlinie zwischen den Rasterpunkten rund; Ackerränder liegen glatt auf dem Gelände.
// Aufruf: npm run build && TEST_OHNE_BAU=1 node tests/x-uebergaenge.mjs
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

const HILFEN = () => {
  const s = window.__spiel;
  window.T = {
    jahr(f, uhr) { const J = s.CONFIG.jahr, h = uhr + 24; J.startAnteil = (((f - (h - s.CONFIG.zeit.startStunde) / (4 * J.jahreszeitStunden)) % 1) + 1) % 1; s.tageslauf.setzeStunden(h); s.jahr.aktualisiere(); s.wetter.aktualisiere(0, 0); s.setzeUmweltSofort(); return s.jahr.werte.jahreszeit; },
    wetter(art, werte = {}) { const w = s.wetter.zustand; s.wetter.halteFest(art); Object.assign(w, s.CONFIG.wetter.lagen[art], { name: s.CONFIG.wetter.lagen[art].name, bodenNass: 0, matsch: 0, schneedecke: 0, eis: 0 }, werte); s.wetter.aktualisiere(0, 0); Object.assign(w, werte); s.setzeUmweltSofort(); },
    blick(x, zz, zx, zz2, neigung = 0) { const g = Math.atan2(zx - x, zz2 - zz); s.setzeFigur(x, zz, g); s.kam.zustand.gier = g; s.kam.zustand.neigung = neigung; s.simuliere(0.3); },
    // Lichter der Feuer: Feuer, Anteil der Überblendung, Hülle der Stärke (ohne Flackern) und Stärke
    lichter() {
      const F = s.CONFIG.dorf.feuer;
      return s.dorf.gruppe.children.filter((o) => o.isPointLight).map((l) => {
        const f = l.userData.f;
        return { id: f ? f.id : null, w: l.userData.w, i: l.intensity, huelle: f ? l.intensity / (F.staerke * (f.flackern ?? 1) * (f.kraft ?? 1)) : 0, reichweite: l.distance };
      });
    },
    huelle(id) { return window.T.lichter().filter((l) => l.id === id).reduce((a, l) => a + l.huelle, 0); },
  };
};

const server = await starteServer();
let abbruch = null;
try {
  const { browser, seite, fehler } = await oeffne({ breite: 960, hoehe: 640, umwelt: true });
  await seite.click('#s-neu'); await seite.click('#b-start');
  await z(seite, () => {
    const s = window.__spiel; s.einstellungen.hinweise = false; s.ui.verbergeHinweis(); s.qualitaet.setzeModus('mittel');
    s.pferd.verhalten.zustand.an = false; s.setzePferd(60, 60, 0, false); s.wirkung.setzeAn(false); document.body.classList.add('fotomodus');
  });
  await z(seite, HILFEN);
  await z(seite, () => { window.T.jahr(0.5, 23); window.T.wetter('sonne', { windStaerke: 0.05 }); });
  const bilder = async (n = 3) => {
    await z(seite, () => { window.__b = 0; const f = () => { window.__b++; requestAnimationFrame(f); }; requestAnimationFrame(f); });
    await seite.waitForFunction(() => window.__spiel.medien.zustand.offen === 0, null, { timeout: 60000 }).catch(() => {});
    await seite.waitForFunction((k) => window.__b >= k, n, { timeout: 120000 });
  };

  // ================================================================== Licht der Feuer
  console.log('\n— Licht der Feuer —');
  const feuerA = await z(seite, () => {
    const s = window.__spiel, D = s.DORF.mitte;
    const aussen = s.dorf.feuer.filter((f) => !f.innen && !f.fremd);
    const f = aussen.reduce((b, q) => (!b || Math.hypot(q.x - D.x, q.z - D.z) > Math.hypot(b.x - D.x, b.z - D.z) ? q : b), null);   // das äußerste Feuer
    return { id: f.id, x: f.x, z: f.z, zahl: aussen.length, innen: s.dorf.feuer.filter((q) => q.innen).length, mitte: D };
  });
  // Am Feuer: volles Licht; dann gleichmäßig davon weg (vom Dorf fort), Hülle der Stärke je Bild
  const weg = await z(seite, (A) => {
    const s = window.__spiel, T = window.T, C = s.CONFIG.dorf;
    const rx = A.x - A.mitte.x, rz = A.z - A.mitte.z, l = Math.hypot(rx, rz), ux = rx / l, uz = rz / l;
    s.setzeFigur(A.x + ux * 2, A.z + uz * 2, Math.atan2(ux, uz)); s.kam.zustand.gier = Math.atan2(ux, uz);
    s.simuliere(2.5, {});
    const nah = { huelle: T.huelle(A.id), reichweite: T.lichter()[0].reichweite };
    let alt = T.huelle(A.id), sprung = 0, bei40 = null, ende = 0;
    // (gleichmäßig im Lauftempo davon, ohne an Hindernissen hängen zu bleiben)
    for (let t = 0, d0 = 2; t < 20; t += 1 / 30) {
      d0 += 4.8 / 30; s.setzeFigur(A.x + ux * d0, A.z + uz * d0, Math.atan2(ux, uz)); s.simuliere(1 / 30, {});
      const h = T.huelle(A.id), d = Math.hypot(s.f.pos.x - A.x, s.f.pos.z - A.z);
      sprung = Math.max(sprung, Math.abs(h - alt)); alt = h;
      if (bei40 === null && d > 40) bei40 = h;
      ende = d;
    }
    return { nah, sprung, bei40, ende, endHuelle: T.huelle(A.id), C: C.feuerLicht };
  }, feuerA);
  pruefe('Am Feuer leuchtet sein Licht voll; Reichweite des Lichts 22 m', weg.nah.huelle > 0.95 && weg.nah.reichweite === 22, `Hülle ${f2(weg.nah.huelle)}`);
  pruefe('Beim Weggehen wird das Licht mit dem Abstand weich schwächer (kein Lichtschalter)', weg.sprung < 0.06 && weg.bei40 > 0.3 && weg.bei40 < 0.95 && weg.endHuelle < 0.02, `größter Sprung je Bild ${f2(weg.sprung)}, bei 40 m ${f2(weg.bei40)}, nach ${f2(weg.ende)} m ${f2(weg.endHuelle)}`);
  // Wechsel zwischen zwei Feuern mit nur einem Licht („niedrig“): das alte blendet aus, das neue ein
  const wechsel = await z(seite, (A) => {
    const s = window.__spiel, T = window.T;
    s.qualitaet.setzeModus('niedrig');
    const aussen = s.dorf.feuer.filter((f) => !f.innen && !f.fremd && f.id !== A.id);
    const B = aussen.reduce((b, q) => (!b || Math.hypot(q.x - A.x, q.z - A.z) < Math.hypot(b.x - A.x, b.z - A.z) ? q : b), null);
    const g = Math.atan2(B.x - A.x, B.z - A.z);
    s.setzeFigur(A.x - Math.sin(g) * 1.5, A.z - Math.cos(g) * 1.5, g); s.kam.zustand.gier = g;
    s.simuliere(2.5, {});
    const start = { a: T.huelle(A.id), b: T.huelle(B.id) };
    let sprung = 0, minSumme = 9, alt = T.lichter();
    const dist = Math.hypot(B.x - A.x, B.z - A.z);
    // (gleichmäßig von A nach B, bis 1,5 m vor B)
    for (let d = -1.5; d < dist - 1.5; d += 2.5 / 30) {
      s.setzeFigur(A.x + Math.sin(g) * d, A.z + Math.cos(g) * d, g); s.simuliere(1 / 30, {});
      const jetzt = T.lichter();
      for (let i = 0; i < jetzt.length; i++) if (jetzt[i].id && jetzt[i].id === alt[i].id) sprung = Math.max(sprung, Math.abs(jetzt[i].huelle - alt[i].huelle));
      for (let i = 0; i < jetzt.length; i++) if (alt[i].id && !jetzt[i].id) sprung = Math.max(sprung, alt[i].huelle);   // (ein Licht verschwindet)
      minSumme = Math.min(minSumme, jetzt.reduce((a, l) => a + l.huelle, 0));
      alt = jetzt;
    }
    s.simuliere(2, {});
    const ende = { a: T.huelle(A.id), b: T.huelle(B.id) };
    s.qualitaet.setzeModus('mittel');
    return { start, ende, sprung, minSumme, b: B.id };
  }, feuerA);
  pruefe('Wechsel zum anderen Feuer: das alte Licht blendet aus, das neue ein, ohne Sprung und ohne Dunkelpause', wechsel.start.a > 0.9 && wechsel.ende.b > 0.9 && wechsel.ende.a < 0.05 && wechsel.sprung < 0.06 && wechsel.minSumme > 0.6,
    `größter Sprung je Bild ${f2(wechsel.sprung)}, kleinste Summe ${f2(wechsel.minSumme)}`);
  // Herdfeuer: Licht nur im eigenen Haus
  const herd = await z(seite, () => {
    const s = window.__spiel, T = window.T, f = s.dorf.feuer.find((q) => q.innen && q.haus && q.haus.begehbar);
    if (!f) return null;
    const g = f.haus;
    // drinnen: neben dem Herd (eine Stelle im Haus)
    let p0 = null;
    for (let r = 1.2; r < 3 && !p0; r += 0.4) for (let a = 0; a < 8 && !p0; a++) { const x = f.x + Math.sin(a * 0.785) * r, zz = f.z + Math.cos(a * 0.785) * r; if (s.dorf.innen(x, zz) === g) p0 = { x, z: zz }; }
    if (!p0) return null;
    s.setzeFigur(p0.x, p0.z, 0); s.simuliere(2.5, {});
    const drin = { imHaus: s.dorf.innen(s.f.pos.x, s.f.pos.z) === g, huelle: T.huelle(f.id) };
    // draußen: dicht an der Außenwand, näher am Herd als an jedem Feuer im Freien
    const p = s.dorf.welt(g, g.ix + 1.6, 0);
    s.setzeFigur(p.x, p.z, 0); s.simuliere(2.5, {});
    return { drin, draussen: { imHaus: s.dorf.innen(s.f.pos.x, s.f.pos.z) === g, huelle: T.huelle(f.id), abstand: Math.hypot(s.f.pos.x - f.x, s.f.pos.z - f.z) } };
  });
  pruefe('Herdfeuer leuchten nur, solange die Figur im selben Haus ist (kein Licht durch die Wände)', herd && herd.drin.imHaus && herd.drin.huelle > 0.9 && !herd.draussen.imHaus && herd.draussen.huelle < 0.02,
    herd ? `drinnen ${f2(herd.drin.huelle)}, draußen in ${f2(herd.draussen.abstand)} m ${f2(herd.draussen.huelle)}` : 'kein Herd gefunden');
  // Lichthof der Flammen: nachts kräftig, am Tag schwach; aus der Ferne als heller Punkt zu sehen
  const schein = await z(seite, () => {
    const s = window.__spiel, e = s.erweiterungen.feuerschein, L = s.erweiterungen.lagerfeuer;
    // ein Lagerfeuer auf freiem Feld, aus 140 m über freies, ebenes Land betrachtet (kein Baum, keine Kuppe dazwischen)
    const G = s.gelaende, D = s.DORF.mitte, raster = new Map();
    for (const b of s.wald.baeume) { const k = `${Math.floor(b.x / 10)}:${Math.floor(b.z / 10)}`; if (!raster.has(k)) raster.set(k, []); raster.get(k).push(b); }
    const baumNah = (px, pz) => { for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (const b of raster.get(`${Math.floor(px / 10) + i}:${Math.floor(pz / 10) + j}`) || []) if (Math.hypot(b.x - px, b.z - pz) < 4) return true; return false; };
    let stelle = null;
    for (let r = 0; r < 2500 && !stelle; r++) {
      const x = -300 + (r * 43) % 600, zz = -300 + (Math.floor(r / 14) * 31) % 600;
      if (G.untergrund(x, zz) !== 'gras' || Math.hypot(x - D.x, zz - D.z) < 90) continue;
      for (let w = 0; w < 8 && !stelle; w++) {
        const a = w * 0.785, vx = x + Math.sin(a) * 140, vz = zz + Math.cos(a) * 140;
        if (Math.abs(vx) > 330 || Math.abs(vz) > 330) continue;
        const h0 = G.hoehe(x, zz) + 0.4, h1 = G.hoehe(vx, vz) + 1.8;
        let frei = true;
        for (let t = 0.01; t <= 0.99 && frei; t += 0.01) {
          const px = x + (vx - x) * t, pz = zz + (vz - zz) * t;
          if (G.hoehe(px, pz) > h0 + (h1 - h0) * t - 0.3 || baumNah(px, pz) || Math.hypot(px - D.x, pz - D.z) < 70) frei = false;
        }
        if (frei) stelle = { x, z: zz, vx, vz };
      }
    }
    if (!stelle) return null;
    const q = L.lege(stelle.x, stelle.z, 0, 'brennt', 1e9);
    window.T.blick(stelle.vx, stelle.vz, stelle.x, stelle.z, 0.02);
    return { id: q.id, zahl: e.zustand.feuer, x: stelle.x, z: stelle.z };
  });
  if (!schein) throw new Error('Keine freie Stelle für das Lagerfeuer gefunden');
  await bilder(4);
  const hof = await z(seite, (P) => new Promise((fertig) => {
    const s = window.__spiel, e = s.erweiterungen.feuerschein, netz = s.szene.getObjectByName('feuerschein');
    const v = new s.kam.kamera.position.constructor(P.x, s.gelaende.hoehe(P.x, P.z) + 0.5, P.z).project(s.kam.kamera);
    const l = document.querySelector('#leinwand');
    const hell = () => {
      const c = document.createElement('canvas'); c.width = l.width; c.height = l.height;
      const k = c.getContext('2d'); k.drawImage(l, 0, 0);
      const px = Math.round((v.x * 0.5 + 0.5) * l.width), py = Math.round((0.5 - v.y * 0.5) * l.height), r = 12;
      const d = k.getImageData(px - r, py - r, 2 * r, 2 * r).data;
      let m = 0; for (let i = 0; i < d.length; i += 4) m = Math.max(m, d[i] * 0.3 + d[i + 1] * 0.55 + d[i + 2] * 0.15);
      return m;
    };
    requestAnimationFrame(() => {
      const an = hell(), nachtHell = e.zustand.hell;
      netz.visible = false;
      s.renderer.render(s.szene, s.kam.kamera);
      const aus = hell();
      fertig({ an, aus, nachtHell, feuer: e.zustand.feuer });
    });
  }), schein);
  await seite.screenshot({ path: `${AUFNAHMEN}/m4-01-feuer-fern.png` });
  await z(seite, () => window.T.jahr(0.5, 13));
  await bilder(2);
  const tagHell = await z(seite, () => window.__spiel.erweiterungen.feuerschein.zustand.hell);
  pruefe('Lichthof: Flammen sind nachts aus 140 m als heller Punkt zu sehen, am Tag nur schwach', hof.feuer >= feuerA.zahl && hof.nachtHell > 0.7 && tagHell < 0.2 && hof.an > hof.aus + 30,
    `Helligkeit mit Hof ${f2(hof.an)}, ohne ${f2(hof.aus)}; Stärke nachts ${f2(hof.nachtHell)}, tags ${f2(tagHell)}`);
  await z(seite, (id) => { const L = window.__spiel.erweiterungen.lagerfeuer, q = L.liste.find((p) => p.id === id); if (q) L.entferne(q); }, schein.id);
  // Bild: nachts am Dorfrand, Häuser im Feuerschein
  await z(seite, (A) => { window.T.jahr(0.5, 22.5); const s = window.__spiel; const g = Math.atan2(A.x - A.mitte.x, A.z - A.mitte.z); window.T.blick(A.x + Math.sin(g) * 9, A.z + Math.cos(g) * 9, A.x, A.z, -0.05); }, feuerA);
  await bilder(4);
  await seite.screenshot({ path: `${AUFNAHMEN}/m4-02-feuer-haeuser.png` });

  // ================================================================== Bachbett
  console.log('\n— Bachbett und Furten —');
  await z(seite, () => window.T.jahr(0.5, 12));
  const bett = await z(seite, () => {
    const s = window.__spiel, g = s.gelaende.wegNetz.geometry, nass = g.attributes.wegNass, farbe = g.attributes.color;
    let unter = 0, sichtbar = 0;
    for (let i = 0; i < nass.count; i++) if (nass.getX(i) > 0.08) { unter++; if (farbe.getW(i) > 0.01) sichtbar++; }
    const furt = s.WELT.baeche[0].furten[0];
    return { unter, sichtbar, furt, tiefe: s.gelaende.wassertiefe(furt.x, furt.z) };
  });
  pruefe('Im Wasser endet der Weg (kein Weg unter dem Bachwasser)', bett.unter > 4 && bett.sichtbar === 0, `${bett.unter} Eckpunkte unter Wasser, davon sichtbar ${bett.sichtbar}`);
  const furtGang = await z(seite, (F) => {
    const s = window.__spiel;
    s.setzeFigur(F.x - 9, F.z, Math.PI / 2); s.simuliere(0.5, {});
    let tiefMax = 0, schwamm = false;
    for (let t = 0; t < 14; t += 1 / 30) { s.simuliere(1 / 30, { y: 1 }); s.kam.zustand.gier = Math.PI / 2; tiefMax = Math.max(tiefMax, s.gelaende.wassertiefe(s.f.pos.x, s.f.pos.z)); schwamm = schwamm || s.f.schwimmt; }
    return { weg: s.f.pos.x - (F.x - 9), tiefMax, schwamm };
  }, bett.furt);
  pruefe('Die Furt bleibt begehbar (flach, kein Schwimmen)', furtGang.weg > 12 && furtGang.tiefMax > 0.15 && furtGang.tiefMax < 0.5 && !furtGang.schwamm, `${f2(furtGang.weg)} m, größte Tiefe ${f2(furtGang.tiefMax)} m`);
  // Bild von oben auf die Furt; Farbe des Grunds unter Wasser gegen den Weg am Ufer
  await z(seite, (F) => { const s = window.__spiel; window.T.blick(F.x - 13, F.z - 6, F.x, F.z, -0.42); s.kam.setzeZoom && s.kam.setzeZoom(2.4); }, bett.furt);
  await bilder(4);
  await seite.screenshot({ path: `${AUFNAHMEN}/m4-03-furt.png` });
  const furtFarbe = await z(seite, (F) => new Promise((fertig) => requestAnimationFrame(() => {
    const s = window.__spiel, l = document.querySelector('#leinwand'), c = document.createElement('canvas'); c.width = l.width; c.height = l.height;
    const k = c.getContext('2d'); k.drawImage(l, 0, 0);
    const bei = (x, zz) => {
      const v = new s.kam.kamera.position.constructor(x, s.gelaende.grundhoehe(x, zz), zz).project(s.kam.kamera);
      const px = Math.round((v.x * 0.5 + 0.5) * l.width), py = Math.round((0.5 - v.y * 0.5) * l.height);
      const d = k.getImageData(px - 6, py - 6, 12, 12).data, m = [0, 0, 0];
      for (let i = 0; i < d.length; i += 4) { m[0] += d[i]; m[1] += d[i + 1]; m[2] += d[i + 2]; }
      return m.map((w) => w / (d.length / 4));
    };
    // (Weg am Ufer: ein Stück vor der Furt auf dem Weg)
    fertig({ grund: bei(F.x, F.z), weg: bei(F.x - 8.5, F.z) });
  })), bett.furt);
  const abstandF = Math.hypot(...furtFarbe.grund.map((v, i) => v - furtFarbe.weg[i]));
  pruefe('Bachbett (Kies) sieht anders aus als der Weg', abstandF > 18, `Grund ${furtFarbe.grund.map((v) => v.toFixed(0)).join('/')}, Weg ${furtFarbe.weg.map((v) => v.toFixed(0)).join('/')}, Abstand ${f2(abstandF)}`);
  await z(seite, () => { const s = window.__spiel; s.kam.setzeZoom && s.kam.setzeZoom(1.6); });

  // ================================================================== Bäume: Überblendung statt Umschalten
  console.log('\n— Übergang der Bäume in die Ferne —');
  const wald = await z(seite, () => {
    const s = window.__spiel, e = s.erweiterungen.wald, C = s.CONFIG.wald;
    window.T.blick(-150, -120, -170, -150, 0); e.bild(0);
    const w = e.zustand, k = s.kam.kamera.position, u = s.szene.getObjectByName('wald-fern').children[0];
    // Jeder Baum im Abstand bis „aussen“ von der Kamera gehört zur Auswahl der ausgearbeiteten Bäume
    let fehlt = 0, imUebergang = 0;
    for (const b of s.wald.baeume) {
      const d = Math.hypot(b.x - k.x, b.z - k.z);
      if (d < w.aussen && Math.hypot(b.x - w.mitte.x, b.z - w.mitte.z) >= w.radius) fehlt++;
      if (d > w.innen && d < w.aussen) imUebergang++;
    }
    return { aussen: w.aussen, innen: w.innen, soll: C.nah.mittel, blende: C.blende, fehlt, imUebergang, radius: w.radius, tafeln: !!u };
  });
  pruefe('Bäume: späteres Umschalten und ein breiter Übergang (beide Fassungen teilen sich die Bildpunkte)', wald.aussen === wald.soll && wald.aussen >= 55 && Math.abs(wald.innen - wald.aussen * (1 - wald.blende)) < 1e-6 && wald.fehlt === 0 && wald.imUebergang > 10,
    `Übergang ${f2(wald.innen)} bis ${f2(wald.aussen)} m (${wald.imUebergang} Bäume darin), Auswahl ${f2(wald.radius)} m`);
  // Fahrt auf einen Waldrand zu: Unterschied von Bild zu Bild ohne Ausreißer (früher sprang beim Nachführen ein
  // ganzer Ring von Bäumen auf einmal um)
  const fahrt = async (von, nach, schritte, name) => {
    const unterschiede = [];
    let vorher = null;
    for (let i = 0; i <= schritte; i++) {
      const t = i / schritte, x = von[0] + (nach[0] - von[0]) * t, zz = von[1] + (nach[1] - von[1]) * t;
      await z(seite, ([x, zz, zx, zz2]) => { const s = window.__spiel, g = Math.atan2(zx - x, zz2 - zz); s.setzeFigur(x, zz, g); s.kam.zustand.gier = g; s.kam.zustand.neigung = 0; }, [x, zz, nach[0] + (nach[0] - von[0]), nach[1] + (nach[1] - von[1])]);
      await bilder(2);
      const bild = await z(seite, () => new Promise((fertig) => requestAnimationFrame(() => {
        const l = document.querySelector('#leinwand'), c = document.createElement('canvas'); c.width = 160; c.height = 100;
        const k = c.getContext('2d'); k.drawImage(l, 0, 0, 160, 100);
        fertig(Array.from(k.getImageData(0, 0, 160, 100).data.filter((_, j) => j % 4 !== 3)));
      })));
      if (vorher) { let d = 0; for (let j = 0; j < bild.length; j++) d += Math.abs(bild[j] - vorher[j]); unterschiede.push(d / bild.length); }
      vorher = bild;
      if (i === Math.round(schritte / 2) && name) await seite.screenshot({ path: `${AUFNAHMEN}/${name}` });
    }
    const sortiert = [...unterschiede].sort((a, b) => a - b), median = sortiert[Math.floor(sortiert.length / 2)];
    return { max: Math.max(...unterschiede), median };
  };
  await z(seite, () => { window.T.wetter('sonne', { windStaerke: 0 }); });
  const rand = await z(seite, () => {
    // eine Stelle auf freiem Feld, von der aus in 90 m Wald beginnt
    const s = window.__spiel, G = s.gelaende, W = s.WELT.wald;
    for (let r = 0; r < 4000; r++) {
      const x = -300 + (r * 37) % 600, zz = -300 + Math.floor(r / 16) * 23 % 600;
      if (G.waldwert(x, zz) > W.schwelle - 0.1 || G.wasserpegel(x, zz) !== -Infinity) continue;
      for (let w = 0; w < 16; w++) {
        const a = (w / 16) * Math.PI * 2, tx = x + Math.sin(a) * 95, tz = zz + Math.cos(a) * 95;
        if (Math.abs(tx) > 320 || Math.abs(tz) > 320) continue;
        let frei = true;
        for (let d = 0; d < 60 && frei; d += 6) if (G.waldwert(x + Math.sin(a) * d, zz + Math.cos(a) * d) > W.schwelle - 0.05) frei = false;
        if (frei && G.waldwert(tx, tz) > W.schwelle + 0.15) return { von: [x, zz], nach: [x + Math.sin(a) * 50, zz + Math.cos(a) * 50] };
      }
    }
    return null;
  });
  if (rand) {
    const F = await fahrt(rand.von, rand.nach, 40, 'm4-04-waldrand.png');
    pruefe('Fahrt auf den Waldrand zu: kein Sprung von Bild zu Bild (Ausreißer höchstens das Dreifache des Üblichen)', F.max <= F.median * 3 + 0.6, `größter Unterschied ${f2(F.max)}, üblich ${f2(F.median)}`);
  } else pruefe('Fahrt auf den Waldrand zu: Stelle gefunden', false);

  // ================================================================== Gras und Kraut
  console.log('\n— Gras und Kraut —');
  const gras = await z(seite, () => {
    const s = window.__spiel, G = s.CONFIG.graswelt, U = s.CONFIG.unterwuchs, stufe = s.stufe.name, L = G.kachel[stufe], R = L / 2;
    // Anteil sichtbarer Büschel nach dem Abstand (wie im Shader: jede mit eigener Grenze)
    // (Mega-Auftrag 8.2: der Beginn des Lichterwerdens steht je Grafikstufe in der Konfiguration)
    const von = typeof G.blende.von === 'number' ? G.blende.von : G.blende.von[stufe];
    const anteil = (d) => { let n = 0; for (let i = 0; i < 2000; i++) { const g = R * (von + (G.blende.bis - von) * (i / 2000)); n += d < g - G.blende.weg ? 1 : d < g ? 1 - (d - g + G.blende.weg) / G.blende.weg : 0; } return n / 2000; };
    let d90 = 0, d10 = 0;
    for (let d = 0; d < R; d += 0.5) { if (anteil(d) >= 0.9) d90 = d; if (anteil(d) >= 0.1) d10 = d; }
    const dichte = s.stufe.pflanzen / (L * L), vorher = 4500 / (64 * 64);
    return { L, d90, d10, dichte, vorher, anzahl: s.gras.netz.count, kraut: s.erweiterungen.unterwuchs.zustand.feld, krautSoll: U.feld[stufe], krautKachel: U.feldKachel[stufe] };
  });
  pruefe('Gras: die Wiese wird über einen breiten Abstand allmählich lichter, statt in einem Ring aus dem Boden zu wachsen', gras.d10 - gras.d90 >= 20 && gras.d10 > 40 && gras.dichte >= gras.vorher * 0.95 && gras.anzahl > 4500,
    `90 % bis ${f2(gras.d90)} m, 10 % bis ${f2(gras.d10)} m (vorher 19 bis 31 m); ${gras.anzahl} Büschel auf ${gras.L} m`);
  pruefe('Kraut und Blumen: größeres Feld mit eigener Grenze je Pflanze', gras.kraut === gras.krautSoll && gras.krautKachel > 46, `${gras.kraut} Pflanzen auf ${gras.krautKachel} m`);
  await z(seite, () => { window.T.jahr(0.45, 11); });
  const wiese = await z(seite, () => {
    const s = window.__spiel, G = s.gelaende;
    for (let r = 0; r < 3000; r++) {
      const x = -250 + (r * 41) % 500, zz = -250 + Math.floor(r / 12) * 29 % 500;
      let frei = true;
      for (let d = 0; d <= 70 && frei; d += 5) if (G.untergrund(x + d, zz) !== 'gras') frei = false;
      if (frei) return { von: [x, zz], nach: [x + 40, zz] };
    }
    return null;
  });
  if (wiese) {
    const F = await fahrt(wiese.von, wiese.nach, 30, 'm4-05-wiese.png');
    pruefe('Gang über die Wiese: kein Sprung von Bild zu Bild', F.max <= F.median * 3 + 0.6, `größter Unterschied ${f2(F.max)}, üblich ${f2(F.median)}`);
  } else pruefe('Gang über die Wiese: Stelle gefunden', false);

  // ================================================================== Uferlinie und Ackerrand
  console.log('\n— Uferlinie und Ackerrand —');
  const ufer = await z(seite, () => {
    const s = window.__spiel, W = s.WELT, netz = s.szene.getObjectByName('wasser-bach0');
    if (!netz) return null;
    const pos = netz.geometry.attributes.position, wa = netz.geometry.attributes.aWasser, ng = netz.geometry.attributes.aWasserNeig;
    const halb = W.groesse / 2, zelle = W.groesse / W.zellen, karte = new Map();
    for (let i = 0; i < pos.count; i++) karte.set(`${Math.round((pos.getX(i) + halb) / zelle)},${Math.round((pos.getZ(i) + halb) / zelle)}`, i);
    // Tiefe an einem Punkt: geradlinig (wie früher) oder gekrümmt ergänzt (wie jetzt im Shader)
    const tiefe = (x, zz) => {
      const gx = (x + halb) / zelle, gz = (zz + halb) / zelle, ix = Math.floor(gx), iz = Math.floor(gz), fx = gx - ix, fz = gz - iz;
      const ecken = fx + fz <= 1 ? [[ix, iz, 1 - fx - fz], [ix + 1, iz, fx], [ix, iz + 1, fz]] : [[ix + 1, iz + 1, fx + fz - 1], [ix, iz + 1, 1 - fx], [ix + 1, iz, 1 - fz]];
      let lin = 0, quad = 0;
      for (const [a, b, w] of ecken) {
        const i = karte.get(`${a},${b}`);
        if (i === undefined) return null;
        const d = wa.getX(i);
        lin += w * d; quad += w * (d + 0.5 * (ng.getX(i) * (x - pos.getX(i)) + ng.getY(i) * (zz - pos.getZ(i))));   // (wie im Shader)
      }
      const wahr = s.gelaende.tiefeGlatt(x, zz);
      return { lin, quad, wahr: wahr === null ? -1 : wahr };
    };
    // Entlang des Bachs (fern der Furten) die Uferlinie auf beiden Seiten suchen und ihr Zacken messen
    const B = W.baeche[0], P = B.punkte;
    const zacken = { lin: 0, quad: 0, n: 0 }, fehler = { lin: 0, quad: 0, n: 0 };
    for (const [ia, ib] of [[1, 2], [2, 3], [4, 5]]) {
      const [ax, az] = P[ia], [bx, bz] = P[ib], l = Math.hypot(bx - ax, bz - az), ux = (bx - ax) / l, uz = (bz - az) / l;
      for (const seite of [-1, 1]) {
        const lage = { lin: [], quad: [], wahr: [] };
        for (let t = 20; t < l - 20; t += 0.25) {
          const cx = ax + ux * t, cz = az + uz * t;
          if (B.furten.some((f) => Math.hypot(cx - f.x, cz - f.z) < f.radius + 4)) { lage.lin.push(null); lage.quad.push(null); lage.wahr.push(null); continue; }
          for (const art of ['lin', 'quad', 'wahr']) {
            let alt = null, kante = null;
            for (let q = 2; q < 9; q += 0.02) {
              const w = tiefe(cx - uz * q * seite, cz + ux * q * seite);
              if (!w) break;
              if (alt !== null && alt > 0 && w[art] <= 0) { kante = q - 0.02 * (w[art] / (w[art] - alt)); break; }
              alt = w[art];
            }
            lage[art].push(kante);
          }
        }
        for (let i = 1; i < lage.lin.length - 1; i++) {
          if (![lage.lin, lage.quad, lage.wahr].every((L) => L[i - 1] !== null && L[i] !== null && L[i + 1] !== null)) continue;
          for (const art of ['lin', 'quad']) {
            const L = lage[art];
            zacken[art] += Math.abs(L[i + 1] - 2 * L[i] + L[i - 1]);
            fehler[art] += Math.abs(L[i] - lage.wahr[i]);
          }
          zacken.n++;
        }
      }
    }
    return { lin: zacken.lin / zacken.n, quad: zacken.quad / zacken.n, n: zacken.n, fehlerLin: fehler.lin / zacken.n, fehlerQuad: fehler.quad / zacken.n };
  });
  // (gemessen gegen die glatte Uferform vor der Teilung in Dreiecke: mittlerer Abstand der Wasserkante von ihr und
  // mittlerer Knick von Stelle zu Stelle, je 25 cm entlang des Bachs)
  pruefe('Uferlinie: rund statt eckig (folgt der glatten Uferform viel genauer, kleinere Knicke als bei geradliniger Ergänzung)', ufer && ufer.n > 400 && ufer.fehlerQuad < ufer.fehlerLin * 0.4 && ufer.quad < ufer.lin * 0.6,
    ufer ? `Abstand zur glatten Form ${(ufer.fehlerQuad * 100).toFixed(1)} statt ${(ufer.fehlerLin * 100).toFixed(1)} cm, mittlerer Knick ${ufer.quad.toFixed(4)} statt ${ufer.lin.toFixed(4)} m (${ufer.n} Stellen)` : 'kein Bach gefunden');
  const acker = await z(seite, () => {
    const s = window.__spiel, n = s.szene.getObjectByName('flur-boden'), p = n.geometry.attributes.position;
    let tiefst = Infinity;
    for (let i = 0; i < p.count; i++) tiefst = Math.min(tiefst, p.getY(i) - s.gelaende.hoehe(p.getX(i), p.getZ(i)));
    return { tiefst, mat: n.material.polygonOffset, C: s.CONFIG.dorfoptik.flur };
  });
  pruefe('Ackerränder liegen glatt auf dem Gelände (kein Schnitt mit dem Geländenetz)', acker.tiefst >= acker.C.rand - 0.006 && acker.C.rand > 0 && acker.C.schritt <= 0.5 && acker.mat, `tiefster Punkt ${acker.tiefst.toFixed(3)} m über dem Gelände`);
  // Bilder: Bachufer und Ackerrand
  await z(seite, () => { const s = window.__spiel, P = s.WELT.baeche[0].punkte; window.T.blick(P[2][0] + 12, P[2][1] + 30, P[2][0], P[2][1] + 60, -0.25); });
  await bilder(4);
  await seite.screenshot({ path: `${AUFNAHMEN}/m4-06-ufer.png` });
  await z(seite, () => { const s = window.__spiel; window.T.blick(-30 - 44 - 6, 177 - 20, -30, 177, -0.2); });
  await bilder(4);
  await seite.screenshot({ path: `${AUFNAHMEN}/m4-07-acker.png` });

  const unerwartet = fehler.filter((t) => !/favicon/.test(t));
  pruefe('Keine Konsolenfehler', unerwartet.length === 0, unerwartet.slice(0, 3).join(' | '));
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
