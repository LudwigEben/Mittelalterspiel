// Messung für den Mega-Auftrag 4.1 (Kopffreiheit): Je Gebäude werden alle begehbaren Stellen auf einem Raster von
// 0,25 m gesucht, und zwar so, wie die Figur sie erreicht: von der Tür aus Schritt für Schritt (höchstens Stufenhöhe
// hinauf, beliebig hinab), über Treppen und von der oberen Haltestelle jeder Leiter aus. Eine Stelle zählt nur, wenn
// die Figur (Radius 0,27 m) dort steht, ohne von Wand, Möbel oder Geländer geschoben zu werden. Gemessen wird die
// freie Höhe vom Boden bis zum ersten sichtbaren Teil darüber (Decke, Balken, Dach, Sturz, Hausrat), als kleinster
// Wert aus fünf senkrechten Strahlen (Mitte und 8 cm zu jeder Seite, für den Kopf); Teile tiefer als 1 m über den Füßen
// (Schwelle, Streu, Herdrand) zählen nicht, sie betreffen die Beine und nicht den Kopf. Türen gelten als offen.
// Ergebnis je Gebäude: kleinste freie Höhe, Zahl der Stellen und die Stellen unter der Grenze (2,15 m).
//
// Aufruf im Test: const m = await messeKopffreiheit(seite, { grenze: 2.15 }); → { [id]: { min, punkte, ebenen, unter } }
// (Mega-Auftrag S2: quelle 'stadt' misst die begehbaren Häuser der Stadt, die der Bau des Dorfs als eigene Instanz
// errichtet: s.erweiterungen.stadt.innen; ohne Gasthaus)

export function messeKopffreiheitImBrowser(opt = {}) {
  const grenze = opt.grenze ?? 2.15, S = opt.schritt ?? 0.25, rand = opt.rand ?? 0.27, kopf = opt.kopf ?? 0.08, ab = opt.ab ?? 1.0;
  const s = window.__spiel, stadt = opt.quelle === 'stadt', D = stadt ? s.erweiterungen.stadt.innen : s.dorf, P = s.physik, C = s.CONFIG, ST = C.bewegung.stufenhoehe;
  const G = stadt ? null : s.erweiterungen && s.erweiterungen.gasthaus;
  // Sichtbare Teile der Gebäude als Dreiecke in Weltkoordinaten, in einem Raster von 0,5 m (senkrechte Strahlen)
  const ZELLE = 0.5, raster = new Map(), V = s.f.pos.constructor, M4 = new D.gruppe.matrixWorld.constructor();
  const a = new V(), b = new V(), c = new V();
  const nimm = (geo, mw) => {
    const p = geo.attributes.position, idx = geo.index, n = idx ? idx.count : p.count;
    for (let t = 0; t < n; t += 3) {
      const i0 = idx ? idx.getX(t) : t, i1 = idx ? idx.getX(t + 1) : t + 1, i2 = idx ? idx.getX(t + 2) : t + 2;
      a.fromBufferAttribute(p, i0).applyMatrix4(mw); b.fromBufferAttribute(p, i1).applyMatrix4(mw); c.fromBufferAttribute(p, i2).applyMatrix4(mw);
      const d = [a.x, a.y, a.z, b.x, b.y, b.z, c.x, c.y, c.z];
      const x0 = Math.floor(Math.min(a.x, b.x, c.x) / ZELLE), x1 = Math.floor(Math.max(a.x, b.x, c.x) / ZELLE);
      const z0 = Math.floor(Math.min(a.z, b.z, c.z) / ZELLE), z1 = Math.floor(Math.max(a.z, b.z, c.z) / ZELLE);
      if ((x1 - x0 + 1) * (z1 - z0 + 1) > 4000) continue;
      for (let i = x0; i <= x1; i++) for (let j = z0; j <= z1; j++) {
        const k = i * 100003 + j;
        let l = raster.get(k);
        if (!l) raster.set(k, (l = []));
        l.push(d);
      }
    }
  };
  // (Türblätter zählen nicht: Die Türen gelten als offen, ihre Sperrkörper sind für die Messung abgeschaltet)
  const tuerGruppen = new Set();
  for (const o of (D.objekte ? D.objekte.values() : [])) if (o && o.art === 'tuer') { if (o.gruppe) tuerGruppen.add(o.gruppe); if (o.gruppe2) tuerGruppen.add(o.gruppe2); }
  if (G && G.haus && G.haus.tuer && G.haus.tuer.gruppe) tuerGruppen.add(G.haus.tuer.gruppe);
  const inTuer = (o) => { for (let p = o; p; p = p.parent) if (tuerGruppen.has(p)) return true; return false; };
  const sammle = (wurzel) => wurzel && wurzel.traverse((o) => {
    if (!o.isMesh || /schein|glanz|flammen|rauch|licht|leute|fluessig/i.test(o.name || '') || inTuer(o)) return;
    o.updateWorldMatrix(true, false);
    if (o.isInstancedMesh) {
      for (let i = 0; i < o.count; i++) { o.getMatrixAt(i, M4); M4.premultiply(o.matrixWorld); nimm(o.geometry, M4); }
    } else nimm(o.geometry, o.matrixWorld);
  });
  sammle(D.gruppe);
  if (G && G.haus) sammle(G.haus.gruppe);
  // Erster Treffer senkrecht über (x, y, z): Höhe der niedrigsten Fläche über y
  const ueber = (x, y, z) => {
    const l = raster.get(Math.floor(x / ZELLE) * 100003 + Math.floor(z / ZELLE));
    let h = Infinity;
    if (!l) return h;
    for (const d of l) {
      const ax = d[0], az = d[2], bx = d[3], bz = d[5], cx = d[6], cz = d[8];
      const det = (bz - cz) * (ax - cx) + (cx - bx) * (az - cz);
      if (Math.abs(det) < 1e-12) continue;
      const u = ((bz - cz) * (x - cx) + (cx - bx) * (z - cz)) / det, v = ((cz - az) * (x - cx) + (ax - cx) * (z - cz)) / det, w = 1 - u - v;
      if (u < -1e-6 || v < -1e-6 || w < -1e-6) continue;
      const yy = u * d[1] + v * d[4] + w * d[7];
      if (yy > y && yy < h) h = yy;
    }
    return h;
  };
  const frei = (x, y, z) => {
    let m = Infinity;
    for (const [dx, dz] of [[0, 0], [kopf, 0], [-kopf, 0], [0, kopf], [0, -kopf]]) m = Math.min(m, ueber(x + dx, y + ab, z + dz) - y);
    return m;
  };
  // Türen für die Messung öffnen (Körper abschalten), danach den alten Zustand herstellen
  const sperren = [];
  for (const o of (D.objekte ? D.objekte.values() : [])) if (o && o.art === 'tuer' && o.sperre) sperren.push(o.sperre);
  if (G && G.haus && G.haus.tuer && G.haus.tuer.sperre) sperren.push(G.haus.tuer.sperre);
  const vorher = sperren.map((k) => k.aus);
  for (const k of sperren) k.aus = true;
  // Gebäude: Grundfläche (Gebäudekoordinaten), Tür, Umrechnung in Welt
  const liste = [];
  for (const g of D.gebaeude) {
    if (!g.begehbar || (!g.tuer && !g.offen)) continue;
    let innen = (lx, lz) => Math.abs(lx) <= g.b / 2 && Math.abs(lz) <= g.t / 2;
    if (g.art === 'kirche' && g.turm && g.apsis) {
      const TS = g.turm.seite, AR = g.apsis.r, zO = -g.t / 2, zA = zO - TS;
      innen = (lx, lz) => (Math.abs(lx) <= g.b / 2 && Math.abs(lz) <= g.t / 2) || (Math.abs(lx) <= TS / 2 && lz <= zO && lz >= zA) || (lz <= zA && lx * lx + (lz - zA) * (lz - zA) <= AR * AR);
    }
    // (offene Bauten wie die Schmiede: Die ganze Vorderseite ist der Zugang)
    const tb = g.tuer ? g.tuer.breite || C.dorf.tuer.breite : g.b, tx = g.tuer ? g.tuer.x || 0 : 0;
    liste.push({ id: g.id, y0: g.y0, innen, tx, tb, tz: g.t / 2, welt: (lx, lz) => D.welt(g, lx, lz) });
  }
  if (G && G.haus) {
    const h = G.haus, M = h.masse, tu = (G.daten && G.daten.tuer) || { x: 0, breite: 1 };
    liste.push({ id: 'gasthaus', y0: h.y0, innen: (lx, lz) => Math.abs(lx) <= M.Bh && Math.abs(lz) <= M.Th, tx: tu.x, tb: tu.breite, tz: M.Th, welt: (lx, lz) => h.welt(lx, lz) });
  }
  // obere Haltestellen der Leitern (Welt)
  const leitern = (D.ziele || []).filter((z) => z.art === 'leiter' && z.ende === 'oben' && z.leiter).map((z) => z.leiter.stand);
  const aus = {};
  try {
    for (const bau of liste) {
      const imBereich = (lx, lz) => bau.innen(lx, lz) || (Math.abs(lx - bau.tx) <= bau.tb / 2 && lz >= bau.tz - 1 && lz <= bau.tz + 0.75);
      const lxVon = (i) => bau.tx + i * S, lzVon = (j) => bau.tz + j * S;
      const knoten = new Map(), offen = [];
      const besuche = (i, j, y) => {
        const k = `${i},${j},${Math.round(y * 50)}`;
        if (knoten.has(k)) return;
        const n = { i, j, y };
        knoten.set(k, n); offen.push(n);
      };
      // Start vor der Tür (bei offenen Bauten an mehreren Stellen der Vorderseite), auf dem Gelände oder der Schwelle
      const breit = bau.tb > 1.5 ? Math.floor(bau.tb / 2 / S) : 0;
      for (let i = -breit; i <= breit; i++) {
        const j = Math.round(0.6 / S), w = bau.welt(lxVon(i), lzVon(j));
        besuche(i, j, P.bodenhoehe(w.x, w.z, bau.y0 + 0.5, 0));
      }
      // Leitern dieses Gebäudes: Start an der oberen Haltestelle (nächster Rasterpunkt in der Grundfläche)
      for (const st of leitern) {
        let best = null, bd = S * 0.75;
        for (let i = -80; i <= 80; i++) for (let j = -80; j <= 10; j++) {
          const lx = lxVon(i), lz = lzVon(j);
          if (!bau.innen(lx, lz)) continue;
          const w = bau.welt(lx, lz), d = Math.max(Math.abs(w.x - st.x), Math.abs(w.z - st.z));
          if (d < bd) { bd = d; best = { i, j }; }
        }
        if (best) { const w = bau.welt(lxVon(best.i), lzVon(best.j)); besuche(best.i, best.j, P.bodenhoehe(w.x, w.z, st.y + 0.05, 0)); }
      }
      while (offen.length) {
        const n = offen.pop();
        for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
          const i = n.i + di, j = n.j + dj, lx = lxVon(i), lz = lzVon(j);
          if (!imBereich(lx, lz)) continue;
          const w = bau.welt(lx, lz), y = P.bodenhoehe(w.x, w.z, n.y + ST, 0);
          if (P.blockiert(w.x, w.z, y, rand)) continue;
          besuche(i, j, y);
        }
      }
      const e = { min: Infinity, punkte: 0, ebenen: [], anzahlUnter: 0, unter: [] };
      const ebenen = new Set();
      for (const n of knoten.values()) {
        const lx = lxVon(n.i), lz = lzVon(n.j);
        if (!bau.innen(lx, lz)) continue;               // (der Weg vor der Tür zählt nicht zum Gebäude)
        const w = bau.welt(lx, lz), f = frei(w.x, n.y, w.z);
        e.punkte++;
        ebenen.add(+(n.y - bau.y0).toFixed(1));
        if (f < e.min) e.min = f;
        if (f < grenze) e.unter.push({ lx: +lx.toFixed(2), lz: +lz.toFixed(2), ebene: +(n.y - bau.y0).toFixed(2), frei: +f.toFixed(3) });
      }
      e.unter.sort((p, q) => p.frei - q.frei);
      e.anzahlUnter = e.unter.length;
      e.unter = e.unter.slice(0, opt.alle ? 100000 : 40);
      e.ebenen = [...ebenen].sort((p, q) => p - q);
      e.min = Number.isFinite(e.min) ? +e.min.toFixed(3) : null;
      aus[bau.id] = e;
    }
  } finally {
    sperren.forEach((k, i) => { k.aus = vorher[i]; });
  }
  return aus;
}

export async function messeKopffreiheit(seite, opt = {}) {
  return seite.evaluate(`(${messeKopffreiheitImBrowser.toString()})(${JSON.stringify(opt)})`);
}
