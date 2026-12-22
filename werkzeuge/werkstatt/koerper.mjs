// Kennzahlen der Körperbewegung in der Werkstatt: Rutschen und Schweben der Füße, Ruck der Körperteile, Gewichtsverlagerung,
// Sprung und Aufkommen, je Bewegungsart. Aufruf (nach npm run build): node werkzeuge/werkstatt/koerper.mjs
import { starteServer } from '../../tests/hilfe.mjs';
import { oeffneWerkstatt } from '../../tests/werkstatt-hilfe.mjs';

export function messeKoerper(seite) {
  return seite.evaluate(() => {
    const w = window.__werkstatt, { THREE } = w, aus = {}, V = () => new THREE.Vector3();
    w.setzeAnsicht('spiel'); w.zustand.haelt = true;
    const start = (x, z, g = 0) => { w.bewegung.setze(x, z, g); w.f.gier = g; w.kam.zustand.gier = g; w.f.ausdauer = w.f.ausdauerMax; w.beine.setzeZurueck(w.f); w.simuliere(0.3, {}); };
    const M = w.figur.masse, zehe = M.zehe, ferse = M.ferse;
    // Spitze des Standfußes (um sie rollt der Fuß ab): Sie bleibt von Aufsetzen bis Abheben am Ort (Rutschen: größter Weg waagrecht, ohne Drehung im
    // Stand); tiefster Punkt der Sohle gegen den Boden (schweben +, einsinken −)
    const messe = (name, sek, e, x = -20, z = -30, g = 0, vor = 0.6) => {
      start(x, z, g); w.f.ausdauer = 100;
      const halt = [null, null], alt = {}, A = V(), B = V(), m = { rutscht: 0, schwebt: 0, sinkt: 0, ruck: 0, tempoGrund: 0, seit: [9, -9], hoch: [9, -9] };
      let t0 = 0;
      w.simuliere(sek, e, (f, b) => {
        t0 += 1 / 60; f.ausdauer = f.ausdauerMax;
        w.figur.beine.forEach((bn, i) => {
          const fs = b.fuesse[i];
          if (fs.schwingt || !f.amBoden || f.schwimmt) { halt[i] = null; return; }
          bn.fuss.updateWorldMatrix(true, false);
          A.set(0, -M.knoechel, zehe).applyMatrix4(bn.fuss.matrixWorld); B.set(0, -M.knoechel, -ferse).applyMatrix4(bn.fuss.matrixWorld);
          const dv = A.y - w.physik.bodenhoehe(A.x, A.z, f.pos.y + 0.4, 0.02), dh = B.y - w.physik.bodenhoehe(B.x, B.z, f.pos.y + 0.4, 0.02), tief = Math.min(dv, dh);
          if (t0 > vor) { if (tief > m.schwebt) m.bei = `${(((b.phase - i * 0.5) % 1 + 1) % 1).toFixed(2)}/${fs.abroll.toFixed(2)}/${b.gang.stand.toFixed(2)}`; if (halt[i]) m.rutscht = Math.max(m.rutscht, Math.hypot(A.x - halt[i].x, A.z - halt[i].z)); m.schwebt = Math.max(m.schwebt, tief); m.sinkt = Math.max(m.sinkt, -tief); }
          if (!halt[i]) halt[i] = A.clone();
        });
        // Ruck: größte Änderung der Geschwindigkeit eines Körperteils gegen die Figur je Bild (m/s)
        const teile = { kopf: w.figur.kopf, handL: w.figur.arme[0].ellbogen, handR: w.figur.arme[1].ellbogen, becken: w.figur.rumpf };
        for (const [k, o] of Object.entries(teile)) {
          o.updateWorldMatrix(true, false); A.setFromMatrixPosition(o.matrixWorld); A.sub(w.figur.wurzel.position);
          const a = alt[k]; if (a && a.v) { const v = A.clone().sub(a.p), d = v.clone().sub(a.v).length(); if (t0 > vor && d > m.ruck) { m.ruck = d; m.wo = k; } a.p.copy(A); a.v.copy(v); } else if (a) { a.v = A.clone().sub(a.p); a.p.copy(A); } else alt[k] = { p: A.clone(), v: null };
        }
        if (t0 > vor) { const r = w.figur.rumpf.position; m.seit = [Math.min(m.seit[0], r.x), Math.max(m.seit[1], r.x)]; m.hoch = [Math.min(m.hoch[0], r.y), Math.max(m.hoch[1], r.y)]; }
      });
      m.ende = [w.f.pos.x, w.f.pos.y, w.f.pos.z];
      aus[name] = m; return m;
    };
    messe('stand', 20, {});
    messe('laufen', 3, { y: 1 });
    messe('sprint', 3, { y: 1, sprint: true });
    messe('schleichen', 3, { y: 1, schleichen: true });
    messe('kurve', 3, { y: 1, x: 0.8 });
    messe('anlauf', 1.2, { y: 1 }, -20, -30, 0, 0);
    messe('rampe', 2.2, { y: 1 }, 11.5, 1, 0, 0.3);
    messe('treppe', 2.4, { y: 1 }, -3.5, 1.5, 0, 0.3);
    messe('treppeSchleichend', 4, { y: 1, schleichen: true }, -3.5, 3.6, 0, 0.3);
    // Stehenbleiben aus dem Lauf
    start(-20, -30); w.simuliere(1.5, { y: 1 });
    { let nach = 0, n = 0; const h = w.figur.beine.map(() => null); w.simuliere(1.5, {}, (f, b) => { if (f.tempo < 0.02) n++; if (n > 0 && b.fuesse.some((q) => q.schwingt)) nach = n / 60; }); aus.anhalten = { schrittNachStillstand: nach }; }
    // Sprung aus Stand und Lauf: Nachgeben beim Aufkommen, Höhe der Füße im Scheitel
    for (const [n, e] of [['standsprung', {}], ['laufsprung', { y: 1 }]]) {
      start(-20, -30); w.simuliere(1, e);
      const y0 = w.figur.rumpf.position.y; let tief = 9, luft = 0, fussHoch = 0, gelandet = false, sink = 0;
      w.simuliere(1.8, { ...e, springen: true }, (f, b, t) => { if (!f.amBoden) { luft += 1 / 60; fussHoch = Math.max(fussHoch, ...w.figur.beine.map((q) => q.fuss.position.y - w.figur.wurzel.position.y)); } else if (luft > 0) { gelandet = true; tief = Math.min(tief, w.figur.rumpf.position.y); } });
      aus[n] = { luft, fussHoch, nachgeben: gelandet ? y0 - tief : 0, sink };
    }
    // Geduckt: höchster Punkt des Kopfes
    start(-20, -30); w.simuliere(1, { schleichen: true }); { let h = 0; w.simuliere(1.5, { y: 1, schleichen: true }, () => { const k = new THREE.Box3().setFromObject(w.figur.kopf, true); h = Math.max(h, k.max.y - w.f.pos.y); }); aus.geduckt = { kopf: h, groesse: M.groesse }; }
    w.zustand.haelt = false;
    return aus;
  });
}
if (process.argv[1].endsWith('/koerper.mjs')) {
  const t0 = Date.now(), server = await starteServer(), { browser, seite, fehler } = await oeffneWerkstatt();
  try {
    const zeig = (b) => (typeof b === 'number' ? b.toFixed(4) : Array.isArray(b) ? `[${b.map((x) => x.toFixed(3)).join(' ')}]` : b);
    for (const [k, m] of Object.entries(await messeKoerper(seite))) console.log(k.padEnd(18), Object.entries(m).map(([a, b]) => `${a} ${zeig(b)}`).join(' · '));
    if (fehler.length) console.log(fehler);
  } finally { await browser.close(); server.kill(); }
  process.exit(0);
}
