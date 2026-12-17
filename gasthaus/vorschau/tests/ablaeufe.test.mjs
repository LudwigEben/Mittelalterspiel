// Tests der Vorschau und der Abläufe des Gasthauses (Nebenzweig gasthaus, Etappe G2) im Headless-Browser.
// Aufruf: node gasthaus/vorschau/tests/ablaeufe.test.mjs   (OHNE_BAU=1: die vorhandene Einzeldatei prüfen)
// Geprüft: Start ohne Netz und ohne Konsolenfehler; Bedienelemente (Lage, Größe, Auslösen bei Berührung); Steuerung
// mit Tasten, Stick und Wischen (zwei Finger zugleich); Tür von außen und von innen (Hand am Ring bzw. Riegel, Riegel
// hebt sich, Tür schwingt, fällt wieder zu); Bestellen, Bezahlen, Bedienen durch den Wirt; Trinken (Rand am Mund,
// Hand am Ziel, Gefäß folgt der Hand); Essen (Brot, Eintopf durch die Magd); die Abläufe aller Leute über zwei
// Minuten (alle Bewegungen kommen vor, Hände erreichen ihre Ziele, keine Hand steckt in Tisch, Brett, Fass oder Herd);
// Funken, Herdlicht, Tageszeit, Ton. Ergebnis: Zeilen „OK“ oder „FEHLER“; Rückgabewert 1 bei Fehlern.
import { baue, oeffne, pruefer, setzeFigur, sim } from './hilfe.mjs';
import { GASTHAUS } from '../../modul/daten/gasthaus.js';
import fs from 'node:fs';
import path from 'node:path';

if (!process.env.OHNE_BAU) baue();
const P = pruefer();
const { browser, kontext, seite, fehler, abrufe } = await oeffne({ touch: true });
const D = GASTHAUS, O = D.orte;

try {
  // ------------------------------------------------------------ Start, Oberfläche
  const start = await seite.evaluate(() => ({ g: !!window.__gasthaus, stufe: window.__vorschau.stufe.name, start: !document.getElementById('start').classList.contains('versteckt') }));
  P.ok('Vorschau startet (Gasthaus und K vorhanden)', start.g);
  P.ok('Starttafel erscheint', start.start);
  const ui = await seite.evaluate(() => {
    const r = (s) => { const b = document.querySelector(s).getBoundingClientRect(); return { x: b.x, y: b.y, w: b.width, h: b.height }; };
    return { stick: r('#stick'), springen: r('#t-springen'), sprint: r('#t-sprint'), schleichen: r('#t-schleichen'), tag: r('[data-zeit="tag"]'), sicht: r('#k-sicht'), h: innerHeight, b: innerWidth };
  });
  P.ok('Stick unten links', ui.stick.x < 60 && ui.stick.y + ui.stick.h > ui.h - 60, ui.stick);
  P.ok('Bedienknöpfe mindestens 44 px groß', [ui.springen, ui.sprint, ui.schleichen, ui.tag, ui.sicht].every((k) => k.w >= 44 && k.h >= 44));
  // Auslösen bei der Berührung (pointerdown): „Los“ schließt die Tafel
  const cdp = await kontext.newCDPSession(seite);
  const tippe = async (x, y, id = 1) => { await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y, id }] }); };
  const loslassen = async () => { await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); };
  const los = await seite.evaluate(() => { const b = document.getElementById('los').getBoundingClientRect(); return [b.x + b.width / 2, b.y + b.height / 2]; });
  await tippe(los[0], los[1]);
  const losZu = await seite.evaluate(() => document.getElementById('start').classList.contains('versteckt'));
  await loslassen();
  P.ok('Knopf löst bei der Berührung aus (vor dem Loslassen)', losZu);
  await seite.evaluate(() => window.__vorschau.halte(true));

  // ------------------------------------------------------------ Steuerung: Stick, Wischen (zwei Finger), Tasten
  await setzeFigur(seite, -0.2, 9.0, Math.PI);
  const sc = [ui.stick.x + ui.stick.w / 2, ui.stick.y + ui.stick.h / 2];
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: sc[0], y: sc[1], id: 1 }] });
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: sc[0], y: sc[1] - 55, id: 1 }] });
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: sc[0], y: sc[1] - 55, id: 1 }, { x: 700, y: 400, id: 2 }] });
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: sc[0], y: sc[1] - 55, id: 1 }, { x: 640, y: 400, id: 2 }] });
  const ein = await seite.evaluate(() => { const e = window.__vorschau.eingabe.lies(); return { x: e.x, y: e.y, blickX: e.blickX, stick: window.__vorschau.eingabe.stickFinger, kamera: window.__vorschau.eingabe.kameraFinger }; });
  P.ok('Stick lenkt nach vorn', ein.y > 0.6, ein);
  P.ok('Zweiter Finger dreht gleichzeitig die Kamera', ein.stick !== null && ein.kamera !== null && Math.abs(ein.blickX) > 0.01, ein);
  const vorher = await seite.evaluate(() => window.__vorschau.f.pos.z);
  await sim(seite, 1.0, { x: 0, y: ein.y });
  const nachher = await seite.evaluate(() => window.__vorschau.f.pos.z);
  P.ok('Figur geht mit dem Stick', Math.abs(nachher - vorher) > 1.5, { vorher, nachher });
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  // Springen-Knopf bei gehaltenem Stick
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: sc[0], y: sc[1] - 40, id: 1 }] });
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: sc[0], y: sc[1] - 40, id: 1 }, { x: ui.springen.x + 30, y: ui.springen.y + 30, id: 3 }] });
  const springt = await seite.evaluate(() => window.__vorschau.eingabe.zustand.springen);
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  P.ok('Springen löst aus, während ein Finger den Stick hält', springt === true);
  await seite.evaluate(() => { window.__vorschau.eingabe.zustand.springen = false; });

  // ------------------------------------------------------------ Tür von außen
  await setzeFigur(seite, -0.15, 4.75, Math.PI);
  await sim(seite, 0.3);
  const tuer = await seite.evaluate(() => {
    const K = window.__vorschau, G = window.__gasthaus, aus = { text: K.interaktion.zustand.text, phasen: [], ring: 0, riegel: 0, handRing: 1, offen: 0, sperreOffen: null };
    K.interaktion.starte();
    const v = new (K.f.pos.constructor)();
    K.simuliere(4.5, {}, () => {
      const ph = K.interaktion.zustand.phase, z = G.tuer.zustand;
      if (ph && aus.phasen[aus.phasen.length - 1] !== ph) aus.phasen.push(ph);
      aus.ring = Math.max(aus.ring, z.ring); aus.riegel = Math.max(aus.riegel, z.riegel); aus.offen = Math.max(aus.offen, z.wert);
      if (ph === 'heben' || ph === 'bewegen') { K.figur.hand.getWorldPosition(v); aus.handRing = Math.min(aus.handRing, v.distanceTo(G.tuer.punkte().ring)); aus.handRingMax = Math.max(aus.handRingMax || 0, v.distanceTo(G.tuer.punkte().ring)); }
      if (z.wert > 0.9) aus.sperreOffen = z.sperre;
    });
    return aus;
  });
  P.ok('Ziel „Tür öffnen“ vor der Tür', tuer.text === 'Tür öffnen', tuer.text);
  P.ok('Ablauf: greifen, heben, bewegen, loslassen', ['greifen', 'heben', 'bewegen', 'los'].every((p) => tuer.phasen.includes(p)), tuer.phasen);
  P.ok('Zugring dreht sich sichtbar', tuer.ring > 0.6, tuer.ring);
  P.ok('Fallriegel hebt sich', tuer.riegel > 0.15, tuer.riegel);
  P.ok('Hand bleibt am Ring, solange sie ihn hält (≤ 3 cm)', tuer.handRingMax < 0.03, tuer.handRingMax);
  P.ok('Tür schwingt ganz auf; Durchgang frei', tuer.offen > 0.99 && tuer.sperreOffen === false, tuer);
  // hineingehen; die Tür fällt hinter der Figur weich zu, der Riegel fällt ein
  await sim(seite, 1.6, { x: 0, y: 1 });
  const drin = await seite.evaluate(() => window.__gasthaus.zustand.drin);
  P.ok('Figur ist eingetreten (Ereignis „betreten“)', drin);
  await setzeFigur(seite, 1.2, 0.8, Math.PI);
  const zu = await seite.evaluate(() => {
    const K = window.__vorschau, G = window.__gasthaus, aus = { min: 1, verlauf: [] };
    K.simuliere(5, {}, (t) => { const z = G.tuer.zustand; aus.min = Math.min(aus.min, z.wert); if (Math.round(t * 60) % 30 === 0) aus.verlauf.push(+z.wert.toFixed(2)); });
    aus.ende = G.tuer.zustand;
    return aus;
  });
  P.ok('Tür fällt von selbst weich ins Schloss', zu.ende.wert === 0 && zu.ende.sperre === true, zu.verlauf);

  // ------------------------------------------------------------ Tür von innen: öffnen und schließen
  await setzeFigur(seite, 0.3, 2.6, 0);
  await sim(seite, 0.2);
  const innen = await seite.evaluate(() => {
    const K = window.__vorschau, G = window.__gasthaus, aus = { text: K.interaktion.zustand.text, phasen: [], riegel: 0, handMax: 0 };
    K.interaktion.starte();
    const v = new (K.f.pos.constructor)();
    K.simuliere(4.0, {}, () => {
      const ph = K.interaktion.zustand.phase, z = G.tuer.zustand;
      if (ph && aus.phasen[aus.phasen.length - 1] !== ph) aus.phasen.push(ph);
      aus.riegel = Math.max(aus.riegel, z.riegel);
      if (ph === 'heben' || ph === 'bewegen') { K.figur.hand.getWorldPosition(v); aus.handMax = Math.max(aus.handMax, v.distanceTo(G.tuer.punkte().riegel)); }
    });
    aus.wert = G.tuer.zustand.wert;
    return aus;
  });
  P.ok('Von innen: Hand am Riegel, Riegel hebt sich, Tür geht auf', innen.text === 'Tür öffnen' && innen.riegel > 0.15 && innen.wert > 0.99 && innen.handMax < 0.03, innen);
  await setzeFigur(seite, -0.62, 1.7, 0);
  await sim(seite, 0.2);
  const schliessen = await seite.evaluate(() => {
    const K = window.__vorschau, G = window.__gasthaus, aus = { text: K.interaktion.zustand.text };
    K.interaktion.starte();
    K.simuliere(4.0);
    aus.wert = G.tuer.zustand.wert; aus.sperre = G.tuer.zustand.sperre;
    return aus;
  });
  P.ok('Von innen: „Tür schließen“ schiebt die Tür zu', schliessen.text === 'Tür schließen' && schliessen.wert === 0 && schliessen.sperre, schliessen);

  // ------------------------------------------------------------ Bestellen, Bezahlen, Bedienen
  await setzeFigur(seite, O.gastStand.x, O.gastStand.z + 0.4, Math.PI);
  await sim(seite, 0.3);
  const best = await seite.evaluate(() => {
    const K = window.__vorschau, G = window.__gasthaus, aus = { text: K.interaktion.zustand.text, pf: G.schank.zustand.pf };
    K.interaktion.starte();
    K.simuliere(2.0);
    const feld = document.getElementById('gasthaus-auswahl');
    aus.offen = !!feld && !feld.classList.contains('versteckt');
    aus.knoepfe = feld ? [...feld.querySelectorAll('button')].map((b) => b.textContent) : [];
    return aus;
  });
  P.ok('Ziel „Bestellen“ am Schanktisch', best.text === 'Bestellen', best.text);
  P.ok('Auswahlfeld mit allen Waren und „Nichts“', best.offen && best.knoepfe.length === Object.keys((await import('../../modul/daten/gasthaus-waren.js')).WIRT_HANDEL.kauf).length + 1, best.knoepfe);
  // „Bier“ per Berührung wählen (löst bei pointerdown aus)
  const bier = await seite.evaluate(() => { const b = [...document.querySelectorAll('#gasthaus-auswahl button')].find((x) => x.textContent.startsWith('Bier')).getBoundingClientRect(); return [b.x + b.width / 2, b.y + b.height / 2]; });
  await tippe(bier[0], bier[1]); await loslassen();
  const bezahlt = await seite.evaluate(() => window.__gasthaus.schank.zustand);
  P.ok('Bier bestellt und mit 1 Pfennig bezahlt', bezahlt.pf === best.pf - 1 && bezahlt.auftrag && bezahlt.auftrag.ware === 'bier', bezahlt);
  const bedient = await seite.evaluate(() => {
    const K = window.__vorschau, G = window.__gasthaus, B = G.bewegung, w = B.personen.get('wirt'), aus = { maxFehl: 0, folgt: 0, t: 0 };
    const v = new (K.f.pos.constructor)(), u = new (K.f.pos.constructor)();
    for (let t = 0; t < 45 && !G.schank.zustand.bereit; t += 0.25) {
      K.simuliere(0.25, {}, () => {
        for (let i = 0; i < 2; i++) {
          const d = w.halten[i];
          if (!d || !d.haelt || !d.haelt.welt) continue;
          aus.maxFehl = Math.max(aus.maxFehl, w.fehlweite[i]);
          d.haelt.welt(v); G.dinge.handFuer(d, d.netz.position, d.haelt.gier(), d.haelt.seite, u, d.kipp, d.roll);
          aus.folgt = Math.max(aus.folgt, u.distanceTo(v));
        }
      });
      aus.t = t + 0.25;
    }
    const d = G.ablaeufe.dinge.regal.find((x) => x.lage === 'frei' && Math.abs(x.ort.x - (-2.45)) < 0.01 && Math.abs(x.ort.z - (-1.55)) < 0.01);
    aus.bereit = G.schank.zustand.bereit; aus.amPlatz = !!d; aus.fuell = d ? d.fuell : null;
    return aus;
  });
  P.ok('Wirt bringt das Bier auf den Schanktisch (Becher vom Brett, am Fass gefüllt)', bedient.bereit === 'bier' && bedient.amPlatz && bedient.fuell > 0.8, bedient);
  P.ok('Hände des Wirts erreichen ihre Ziele beim Bedienen (≤ 3 cm)', bedient.maxFehl < 0.03, bedient.maxFehl);
  P.ok('Gefäße folgen der Hand des Wirts (≤ 1 mm)', bedient.folgt < 0.001, bedient.folgt);

  // ------------------------------------------------------------ Trinken
  const trink = await seite.evaluate(() => {
    const K = window.__vorschau, G = window.__gasthaus, aus = { text: K.interaktion.zustand.text, phasen: [], randMax: 0, handMax: 0, folgt: 0, lage: new Set() };
    let ereignis = null;
    K.ereignisse.an('gasthaus', (d) => { if (d.art === 'getrunken') ereignis = d; });
    K.interaktion.starte();
    const v = new (K.f.pos.constructor)(), u = new (K.f.pos.constructor)();
    K.simuliere(7, {}, () => {
      const ph = K.interaktion.zustand.phase, m = G.schank.messe();
      if (ph && aus.phasen[aus.phasen.length - 1] !== ph) aus.phasen.push(ph);
      if (ph === 'trinken') aus.randMax = Math.max(aus.randMax, m.randMund);
      if ((ph === 'heben' || ph === 'trinken' || ph === 'absetzen') && m.handZiel !== undefined) aus.handMax = Math.max(aus.handMax, m.handZiel);
      if (m.lage) aus.lage.add(`${ph}:${m.lage}`);
      const b = G.schank.zustand.bereit;
    });
    aus.lage = [...aus.lage];
    aus.ereignis = ereignis; aus.zustand = G.schank.zustand;
    return aus;
  });
  P.ok('Ziel „Bier trinken“', trink.text === 'Bier trinken', trink.text);
  P.ok('Ablauf: greifen, heben, trinken, absetzen', ['greifen', 'heben', 'trinken', 'absetzen', 'los'].every((p) => trink.phasen.includes(p)), trink.phasen);
  P.ok('Rand des Bechers am Mund beim Trinken (≤ 1,5 cm)', trink.randMax > 0 && trink.randMax < 0.015, trink.randMax);
  P.ok('Hand erreicht ihr Ziel beim Heben, Trinken und Absetzen (≤ 2 cm)', trink.handMax < 0.02, trink.handMax);
  P.ok('Becher in der Hand beim Heben und Trinken, danach wieder abgestellt', trink.lage.includes('heben:hand') && trink.lage.includes('trinken:hand') && trink.lage.includes('null:frei'), trink.lage);
  P.ok('Ereignis „getrunken“', trink.ereignis && trink.ereignis.ware === 'bier' && trink.zustand.getrunken === 1, trink.ereignis);

  // ------------------------------------------------------------ Essen: Brot (Wirt) und Eintopf (Magd)
  for (const ware of ['brot', 'eintopf']) {
    await setzeFigur(seite, O.gastStand.x, O.gastStand.z + 0.5, Math.PI);
    await sim(seite, 0.3);
    const e = await seite.evaluate((ware) => {
      const K = window.__vorschau, G = window.__gasthaus, aus = { ware };
      K.interaktion.starte(); K.simuliere(1.5);
      G.schank.waehle({ art: ware, preis: ware === 'brot' ? 1 : 1 });
      for (let t = 0; t < 60 && !G.schank.zustand.bereit; t += 0.5) K.simuliere(0.5);
      aus.bereit = G.schank.zustand.bereit;
      K.simuliere(0.3);
      aus.text = K.interaktion.zustand.text;
      K.interaktion.starte();
      K.simuliere(9);
      aus.zustand = G.schank.zustand; aus.phase = K.interaktion.zustand.phase;
      return aus;
    }, ware);
    P.ok(`${ware === 'brot' ? 'Brot' : 'Eintopf'} kommt und wird gegessen`, e.bereit === ware && /essen$/.test(e.text || '') && e.zustand.bereit === null && e.phase === null, e);
  }
  const gegessen = await seite.evaluate(() => window.__gasthaus.schank.zustand.gegessen);
  P.ok('Zweimal gegessen', gegessen === 2, gegessen);

  // ------------------------------------------------------------ Abläufe der Leute über zwei Minuten
  await setzeFigur(seite, 0.6, 0.3, 0);
  const leute = await seite.evaluate(([platten, faesser, stehend]) => {
    const K = window.__vorschau, G = window.__gasthaus, h = G.haus, B = G.bewegung, stat = {};
    const v = new (K.f.pos.constructor)(), u = new (K.f.pos.constructor)();
    for (const p of B.personen.values()) stat[p.id] = { schritte: new Set(), maxFehl: 0, steckt: 0, steckBei: [], folgt: 0 };
    // Steckt die Mitte einer Hand (Halbmesser 3 cm) tiefer als 1 cm in einer Platte, einem Fass oder dem Herd?
    const steckt = (x, y, z) => platten.some((q) => x > q[0] + 0.01 && x < q[1] - 0.01 && y > q[2] + 0.01 && y < q[3] - 0.04 && z > q[4] + 0.01 && z < q[5] - 0.01)
      || faesser.some((f) => z > f.z0 && z < f.z1 && Math.hypot(x - f.x, y - f.y) < f.r - 0.03)
      || stehend.some((f) => y > f.y0 && y < f.y1 && Math.hypot(x - f.x, z - f.z) < f.r - 0.03);
    K.simuliere(120, {}, () => {
      for (const p of B.personen.values()) {
        const s = stat[p.id];
        if (p.schritt) s.schritte.add(p.schritt);
        for (let i = 0; i < 2; i++) {
          const d = p.halten[i];
          if (d) s.maxFehl = Math.max(s.maxFehl, p.fehlweite[i]);
          p.arme[i === 0 ? 1 : 0].griff.getWorldPosition(v);
          const l = h.lokal(v.x, v.z), y = v.y - h.y0;
          if (steckt(l.x, y, l.z)) { s.steckt++; if (s.steckBei.length < 3) s.steckBei.push(`${p.schritt} ${i} ${l.x.toFixed(2)} ${y.toFixed(2)} ${l.z.toFixed(2)}`); }
          if (d && d.lage === 'hand' && d.haelt && d.haelt.welt) { d.haelt.welt(v); G.dinge.handFuer(d, d.netz.position, d.haelt.gier(), d.haelt.seite, u, d.kipp, d.roll); s.folgt = Math.max(s.folgt, u.distanceTo(v)); }
        }
      }
    });
    const aus = {};
    for (const [id, s] of Object.entries(stat)) aus[id] = { schritte: [...s.schritte], maxFehl: +s.maxFehl.toFixed(3), steckt: s.steckt, steckBei: s.steckBei, folgt: +s.folgt.toFixed(5), fehler: B.personen.get(id).fehler };
    return aus;
  }, [
    // Platten [x0, x1, y0, y1, z0, z1] (Gebäude): Brett des Schanktischs, Tischplatten, Wandbretter, Herdblock
    [[D.schanktisch.x - D.schanktisch.l / 2, D.schanktisch.x + D.schanktisch.l / 2, D.schanktisch.h - 0.08, D.schanktisch.h, D.schanktisch.z - D.schanktisch.t / 2, D.schanktisch.z + D.schanktisch.t / 2],
      ...D.tische.map((t) => [t.x - t.l / 2, t.x + t.l / 2, 0.6, 0.76, t.z - t.t / 2, t.z + t.t / 2]),
      [-2.05, -0.35, 1.43, 1.47, -3.45, -3.19], [-2.05, -0.35, 1.83, 1.87, -3.45, -3.19],
      [D.herd.x - D.herd.b / 2, D.herd.x + D.herd.b / 2, -0.1, D.herd.h + 0.03, D.herd.z - D.herd.t / 2, D.herd.z + D.herd.t / 2]],
    D.fasslager.faesser.map((f) => ({ x: D.fasslager.x + f.dx, y: D.fasslager.hoch - 0.02 + 0.31 * 1.22, r: 0.31 * 1.2, z0: D.fasslager.z - 0.47, z1: D.fasslager.z + 0.47 })),
    // stehende Fässer unter dem Schanktisch
    [-1, 0, 1].map((k) => ({ x: D.schanktisch.x + k * (D.schanktisch.l / 2 - 0.3), z: D.schanktisch.z, r: 0.24 * 1.22, y0: 0, y1: D.schanktisch.h - 0.05 })),
  ]);
  const ERWARTET = { wirt: ['putzt', 'zaehlt', 'sticht an', 'fuellt', 'raeumt'], magd: ['bringt Krug', 'holt Krug', 'raeumt'], herdgast: ['waermt', 'trinkt', 'schaut'], gast1: ['isst', 'redet', 'stossen an'], gast2: ['isst', 'redet', 'stossen an'], reisender: ['trinkt', 'bestellt'] };
  for (const [id, s] of Object.entries(leute)) {
    const fehlen = ERWARTET[id].filter((x) => !s.schritte.includes(x));
    P.ok(`${id}: alle Bewegungen kommen vor`, fehlen.length === 0 && !s.fehler, { schritte: s.schritte, fehlen, fehler: s.fehler });
    P.ok(`${id}: Hände mit Gefäßen erreichen ihr Ziel (≤ 5 cm)`, s.maxFehl <= 0.05, s.maxFehl);
    P.ok(`${id}: keine Hand steckt in Tisch, Brett, Fass oder Herd`, s.steckt === 0, s.steckBei);
    P.ok(`${id}: gehaltene Dinge folgen der Hand (≤ 1 mm)`, s.folgt < 0.001, s.folgt);
  }

  // ------------------------------------------------------------ Licht, Funken, Tageszeit, Ton
  const licht = await seite.evaluate(async () => {
    const K = window.__vorschau, G = window.__gasthaus, aus = {};
    K.halte(true);
    for (const z of ['tag', 'abend', 'nacht']) {
      document.querySelector(`[data-zeit="${z}"]`).dispatchEvent(new PointerEvent('pointerdown', { bubbles: true }));
      await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
      aus[z] = { tag: +K.himmel.werte.tag.toFixed(2), herd: +(G.herdLicht ? G.herdLicht.intensity : 0).toFixed(2), funken: G.zustand.stufe.funken, sicht: G.zustand.sicht };
    }
    aus.ton = G.zustand.ton; aus.kontext = !!K.ton.kontext;
    return aus;
  });
  P.ok('Tag, Abend und Nacht lassen sich umschalten (Tageslicht nimmt ab)', licht.tag.tag > 0.9 && licht.nacht.tag < 0.1 && licht.abend.tag < licht.tag.tag, licht);
  P.ok('Herdfeuer leuchtet im Haus', licht.nacht.herd > 1 && licht.nacht.sicht, licht.nacht);
  P.ok('Funken über dem Herd (Stufe mit Funken)', licht.nacht.funken > 0, licht.nacht.funken);
  P.ok('Ton nach der ersten Berührung: eigene Klänge erzeugt', licht.kontext && licht.ton.bereit && licht.ton.erzeugt >= 20, licht.ton);

  // ------------------------------------------------------------ Gesamt
  P.ok('Keine Konsolenfehler', fehler.length === 0, fehler.slice(0, 5));
  P.ok('Kein Abruf aus dem Netz', abrufe.length === 0, abrufe.slice(0, 5));
  const groesse = fs.statSync(path.join(path.dirname(new URL(import.meta.url).pathname), '..', 'gasthaus-vorschau.html')).size / 1048576;
  P.ok('Einzeldatei unter 12 MB', groesse < 12, `${groesse.toFixed(2)} MB`);
} catch (f) {
  P.ok('Testlauf ohne Ausnahme', false, f.message);
}
await browser.close();
const fehl = P.fehlgeschlagen;
console.log(`\n${P.ergebnisse.length - fehl.length} von ${P.ergebnisse.length} Prüfungen bestanden.`);
fs.writeFileSync(path.join(path.dirname(new URL(import.meta.url).pathname), 'ergebnis.json'), JSON.stringify({ datum: new Date().toISOString(), ergebnisse: P.ergebnisse }, null, 1));
process.exit(fehl.length ? 1 : 0);
