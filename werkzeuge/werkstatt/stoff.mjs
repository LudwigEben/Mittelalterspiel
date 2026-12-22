// Kennzahlen des Stoffs in der Werkstatt, je Bewegungsart: umgeklappte und überdehnte Maschen, Ellbogen vor dem Mantel, Ruhe nach
// dem Anhalten, Ausschlag im Wind. Aufruf (nach npm run build): node werkzeuge/werkstatt/stoff.mjs
import { starteServer } from '../../tests/hilfe.mjs';
import { oeffneWerkstatt } from '../../tests/werkstatt-hilfe.mjs';

export function messeStoff(seite) {
  return seite.evaluate(() => {
    const w = window.__werkstatt, { THREE } = w, aus = {}, E = new THREE.Vector3();
    w.setzeAnsicht('spiel'); w.zustand.haelt = true; w.zustand.wind = 0;
    const start = () => { w.bewegung.setze(-20, -30, 0); w.f.gier = 0; w.kam.zustand.gier = 0; w.beine.setzeZurueck(w.f); w.simuliere(0.5, {}); };
    const G = () => w.leben.tuch.gewebe;
    // Anteil der Maschen: umgeklappt (die Außenseite zeigt zum Körper) und über das 1,6fache gedehnt; ellbogen: so weit liegt das
    // Gelenk höchstens vor der nächsten Stelle des Mantels (positiv: durchgestoßen)
    const bild = (m) => {
      for (const g of G().gitter) {
        const { P, N, nx, n, R } = g.sicht, e = g.anker.matrixWorld.elements, a = m[g.art] || (m[g.art] = { klapp: 0, dehn: 0, zahl: 0 });
        for (let k = g.fest * nx; k < n; k++) {
          const o = k * 3, X = g.weg0[o], Z = g.weg0[o + 2]; a.zahl++;
          if (N[o] * (e[0] * X + e[8] * Z) + N[o + 1] * (e[1] * X + e[9] * Z) + N[o + 2] * (e[2] * X + e[10] * Z) < -0.3) a.klapp++;
          const b = o - nx * 3, d = Math.hypot(P[o] - P[b], P[o + 1] - P[b + 1], P[o + 2] - P[b + 2]), r = Math.hypot(R[o] - R[b], R[o + 1] - R[b + 1], R[o + 2] - R[b + 2]);
          if (d > 1.6 * r) a.dehn++;
        }
        if (g.art !== 'mantel') continue;
        for (const arm of w.figur.arme) {
          arm.ellbogen.updateWorldMatrix(true, false); E.setFromMatrixPosition(arm.ellbogen.matrixWorld);
          let best = 0.13, q = -1;
          for (let k = 0; k < n; k++) { const d = Math.hypot(P[k * 3] - E.x, P[k * 3 + 1] - E.y, P[k * 3 + 2] - E.z); if (d < best) { best = d; q = k * 3; } }
          // (an der offenen Vorderkante darf der Arm herausschauen)
          const i = (q / 3) % nx;
          if (q < 0 || i < 3 || i > nx - 4) continue;
          const vor = (E.x - P[q]) * N[q] + (E.y - P[q + 1]) * N[q + 1] + (E.z - P[q + 2]) * N[q + 2];
          if (vor > 0) m.durch = (m.durch || 0) + 1;
          if (vor > m.ellbogen) { m.ellbogen = vor; m.wo = `Spalte ${i}, Zeile ${Math.floor(q / 3 / nx)}`; }
        }
      }
    };
    const lagen = { gehen: { y: 1, tempoMax: 1.6 }, laufen: { y: 1 }, sprint: { y: 1, sprint: true }, schleichen: { y: 1, schleichen: true }, kurve: { y: 1, x: 0.9, sprint: true } };
    for (const [name, ein] of Object.entries(lagen)) {
      start(); w.simuliere(1, ein); const m = { ellbogen: -1 }; let i = 0;
      w.simuliere(4, ein, (f) => { f.ausdauer = f.ausdauerMax; if (i++ % 3 === 0) bild(m); });
      aus[name] = m;
    }
    // Ruhe: mittlerer Weg der Punkte gegen den Ankerraum je Sekunde, 3 s nach dem Anhalten
    start(); w.simuliere(1.5, { y: 1 }); w.simuliere(3, {});
    const lage = () => { const g = G().gitter.find((q) => q.art === 'mantel'), o = []; g.anker.updateWorldMatrix(true, false); const inv = g.anker.matrixWorld.clone().invert(); for (let k = g.fest * g.nx; k < g.n; k++) o.push(new THREE.Vector3().fromArray(g.P, k * 3).applyMatrix4(inv)); return o; };
    let alt = lage(); aus.ruhe = 0;
    w.simuliere(0.5, {}, () => { const l = lage(); aus.ruhe = Math.max(aus.ruhe, l.reduce((s, p, k) => s + p.distanceTo(alt[k]), 0) / l.length * 60); alt = l; });
    const still = lage(); w.zustand.wind = 1; aus.wind = 0;
    w.simuliere(3, {}, () => { lage().forEach((p, k) => { aus.wind = Math.max(aus.wind, p.distanceTo(still[k])); }); });
    w.zustand.wind = 0; w.zustand.haelt = false;
    return aus;
  });
}

if (process.argv[1] && process.argv[1].endsWith('stoff.mjs')) {
  const server = await starteServer(), { browser, seite } = await oeffneWerkstatt();
  const m = await messeStoff(seite), p = (a) => (a ? `${(100 * a.klapp / a.zahl).toFixed(1)} % / ${(100 * a.dehn / a.zahl).toFixed(1)} %` : '–');
  for (const [k, v] of Object.entries(m)) console.log(k.padEnd(11), typeof v === 'number' ? v.toFixed(4) : `umgeklappt/gedehnt: Mantel ${p(v.mantel)}, Rock ${p(v.bahn)}; Ellbogen ${(v.ellbogen * 100).toFixed(1)} cm (${v.durch || 0}mal; ${v.wo})`);
  await browser.close(); server.kill();
}
