// Gelände: Höhenfeld aus Parametern (Relief, Hügel, Ebenen, Wege, Bäche, Teiche),
// dazu Abfragen für Höhe, Gefälle, Wassertiefe und Untergrund.
import * as THREE from 'three';
import { mitNatur } from '../umwelt/natur.js';
import { erzeugeRauschen, glattstufe, mische, klemme } from '../kern/rauschen.js';
import { hyp } from '../kern/mathe.js';
import { CONFIG } from '../config.js';

const UFER_BREITE = 5;     // m, Böschung neben dem Bachbett
const UFER_UEBERSTAND = 0.35;

// punkte: [x, z] oder [x, z, Breitenanteil] (Mega-Auftrag 8.3: Breite je Stelle; ohne Angabe 1)
function bereiteLinie(punkte) {
  const seg = [];
  let laenge = 0;
  for (let i = 0; i < punkte.length - 1; i++) {
    const [ax, az, fa = 1] = punkte[i], [bx, bz, fb = 1] = punkte[i + 1];
    const dx = bx - ax, dz = bz - az, len = Math.sqrt(dx * dx + dz * dz);
    if (len < 1e-6) continue;
    // (vorberechnet für abstandZuLinie: Richtung, Kehrwert der quadrierten Länge, umschließendes Rechteck)
    seg.push({ ax, az, bx, bz, len, start: laenge, dx, dz, inv2: 1 / (len * len), fa, fb,
      x0: Math.min(ax, bx), x1: Math.max(ax, bx), z0: Math.min(az, bz), z1: Math.max(az, bz) });
    laenge += len;
  }
  return { seg, laenge };
}

// Dorfwege (Mega-Auftrag 8.3): Die Stützpunkte werden zu einer weichen Kurve geglättet (zentripetale Catmull-Rom-Kurve,
// ohne Überschwingen; etwa je Meter ein Punkt). Der Breitenanteil geht von Stützpunkt zu Stützpunkt weich über; dazu
// schwankt er entlang des Wegs um ±schwankung der Grundbreite (zwei Wellen, je Weg versetzt).
function glaette(punkte, schwankung, saat) {
  const P = punkte.map(([x, z, f = 1]) => ({ x, z, f })), n = P.length, aus = [];
  const spiegel = (a, b) => ({ x: 2 * a.x - b.x, z: 2 * a.z - b.z });
  let strecke = 0;
  for (let i = 0; i < n - 1; i++) {
    const p1 = P[i], p2 = P[i + 1], p0 = i > 0 ? P[i - 1] : spiegel(p1, p2), p3 = i + 2 < n ? P[i + 2] : spiegel(p2, p1);
    const k = (a, b) => Math.sqrt(Math.max(1e-4, hyp(b.x - a.x, b.z - a.z)));
    const t01 = k(p0, p1), t12 = k(p1, p2), t23 = k(p2, p3);
    const m1x = ((p1.x - p0.x) / t01 - (p2.x - p0.x) / (t01 + t12) + (p2.x - p1.x) / t12) * t12, m1z = ((p1.z - p0.z) / t01 - (p2.z - p0.z) / (t01 + t12) + (p2.z - p1.z) / t12) * t12;
    const m2x = ((p2.x - p1.x) / t12 - (p3.x - p1.x) / (t12 + t23) + (p3.x - p2.x) / t23) * t12, m2z = ((p2.z - p1.z) / t12 - (p3.z - p1.z) / (t12 + t23) + (p3.z - p2.z) / t23) * t12;
    const schritte = Math.max(2, Math.ceil(hyp(p2.x - p1.x, p2.z - p1.z)));
    for (let s = i === 0 ? 0 : 1; s <= schritte; s++) {
      const u = s / schritte, u2 = u * u, u3 = u2 * u;
      const x = (2 * u3 - 3 * u2 + 1) * p1.x + (u3 - 2 * u2 + u) * m1x + (-2 * u3 + 3 * u2) * p2.x + (u3 - u2) * m2x;
      const z = (2 * u3 - 3 * u2 + 1) * p1.z + (u3 - 2 * u2 + u) * m1z + (-2 * u3 + 3 * u2) * p2.z + (u3 - u2) * m2z;
      if (aus.length) { const [vx, vz] = aus[aus.length - 1]; strecke += hyp(x - vx, z - vz); }
      const f = p1.f + (p2.f - p1.f) * u * u * (3 - 2 * u);
      const welle = 0.6 * Math.sin(strecke / 7.3 + saat) + 0.4 * Math.sin(strecke / 3.1 + 2.1 * saat);
      aus.push([x, z, f + schwankung * welle]);     // (hinzugezählt: Die Aufweitungen bleiben weit)
    }
  }
  return aus;
}

// Abstand zum nächsten Punkt einer Linie (Weg, Bach). Etappe M2: Abschnitte, deren umschließendes Rechteck schon weiter
// weg liegt als der bisher beste Treffer, werden übersprungen, und es wird mit quadrierten Abständen gerechnet. Das
// Ergebnis ist dasselbe; der Aufbau des Geländes beim Start wird dadurch deutlich schneller.
const tmp = { d: 0, t: 0, px: 0, pz: 0, rx: 0, rz: 1, f: 1 };
function abstandZuLinie(linie, x, z) {
  const seg = linie.seg;
  let best = Infinity, bs = null, bu = 0;
  for (let i = 0; i < seg.length; i++) {
    const s = seg[i];
    const ex = x < s.x0 ? s.x0 - x : x > s.x1 ? x - s.x1 : 0, ez = z < s.z0 ? s.z0 - z : z > s.z1 ? z - s.z1 : 0;
    if (ex * ex + ez * ez >= best) continue;
    let u = ((x - s.ax) * s.dx + (z - s.az) * s.dz) * s.inv2;
    u = u < 0 ? 0 : u > 1 ? 1 : u;
    const qx = x - (s.ax + s.dx * u), qz = z - (s.az + s.dz * u), d2 = qx * qx + qz * qz;
    if (d2 < best) { best = d2; bs = s; bu = u; }
  }
  if (!bs) return tmp;
  tmp.d = Math.sqrt(best); tmp.px = bs.ax + bs.dx * bu; tmp.pz = bs.az + bs.dz * bu; tmp.rx = bs.dx / bs.len; tmp.rz = bs.dz / bs.len;
  tmp.t = (bs.start + bs.len * bu) / linie.laenge; tmp.f = bs.fa + (bs.fb - bs.fa) * bu;
  return tmp;
}

function punktAufLinie(linie, strecke, aus) {
  for (const s of linie.seg) {
    if (strecke <= s.start + s.len || s === linie.seg[linie.seg.length - 1]) {
      const u = klemme((strecke - s.start) / s.len, 0, 1);
      aus.x = s.ax + (s.bx - s.ax) * u; aus.z = s.az + (s.bz - s.az) * u;
      aus.rx = (s.bx - s.ax) / s.len; aus.rz = (s.bz - s.az) / s.len; aus.f = s.fa + (s.fb - s.fa) * u;
      return aus;
    }
  }
  return aus;
}

export function erzeugeGelaende(W) {
  const R = erzeugeRauschen(W.seed);
  const halb = W.groesse / 2, n = W.zellen, zelle = W.groesse / n;
  const rel = W.relief;

  // (Mega-Auftrag 8.3: Dorfwege geglättet, Breite aus der Konfiguration, wenn der Weg keine eigene hat)
  const D = CONFIG.dorf;
  const wege = W.wege.map((w, i) => ({ ...w, breite: w.breite ?? D.wegBreite[w.art], linie: bereiteLinie(w.glatt ? glaette(w.punkte, D.wegSchwankung, 0.3 + i * 1.7) : w.punkte) }));
  const baeche = W.baeche.map((b) => ({ ...b, linie: bereiteLinie(b.punkte) }));

  // --- Höhenaufbau ---------------------------------------------------------
  function natur(x, z) {
    let h = rel.grundhoehe + R.fbm(x / rel.wellenlaenge, z / rel.wellenlaenge, rel.oktaven) * rel.amplitude * 2;
    for (const hg of W.huegel) {
      const d2 = ((x - hg.x) ** 2 + (z - hg.z) ** 2) / (hg.radius * hg.radius);
      if (d2 < 9) h += hg.hoehe * Math.exp(-d2 * 1.6);
    }
    // Zum Rand des Netzes hin flach auslaufen
    const rand = glattstufe(W.begehbar + 15, halb - 6, Math.max(Math.abs(x), Math.abs(z)));
    return mische(h, rel.grundhoehe, rand);
  }
  const ebenen = W.ebenen.map((e) => ({ ...e, niveau: natur(e.x, e.z) }));
  function mitEbenen(x, z) {
    let h = natur(x, z);
    for (const e of ebenen) {
      const d = hyp(x - e.x, z - e.z);
      // (Mega-Auftrag S1: kuppe = Fall in Metern von der Mitte zum Rand, eine glatte Kuppe statt einer Ebene, etwa die Stadt)
      const ziel = e.kuppe ? e.niveau - e.kuppe * Math.min(1, (d / e.radius) ** 2) : e.niveau;
      if (d < e.radius + e.rand) h = mische(h, ziel, 1 - glattstufe(e.radius, e.radius + e.rand, d));
    }
    return h;
  }
  const teiche = W.teiche.map((t) => ({ ...t, pegel: mitEbenen(t.x, t.z) - 0.4 }));

  function bachWerte(b, a) {
    // a: Ergebnis von abstandZuLinie; liefert Pegel und Tiefe an dieser Stelle
    const pegel = mische(b.pegelStart, b.pegelEnde, a.t);
    let tiefe = b.tiefe;
    for (const f of b.furten || []) {
      const fd = hyp(a.px - f.x, a.pz - f.z);
      tiefe = mische(tiefe, f.tiefe, 1 - glattstufe(f.radius * 0.5, f.radius, fd));
    }
    return { pegel, tiefe };
  }

  function rohHoehe(x, z) {
    let h = mitEbenen(x, z);
    for (const w of wege) {
      if (w.stadt) continue;      // (Mega-Auftrag S1: Gassen der Stadt liegen auf der glatten Kuppe, ohne Querausgleich)
      const a = abstandZuLinie(w.linie, x, z);
      const hb = (w.breite / 2) * a.f;
      if (a.d < hb + 4) {
        const f = 1 - glattstufe(hb, hb + 4, a.d);
        h = mische(h, mitEbenen(a.px, a.pz), f);
      }
    }
    for (const t of teiche) {
      const d = hyp(x - t.x, z - t.z);
      const rr = t.radius + 3;
      if (d < rr + 25) {
        const s = Math.min(d / rr, 1);
        const profil = t.pegel - t.tiefe + (t.tiefe + UFER_UEBERSTAND) * s * s;
        h = mische(h, profil, 1 - glattstufe(rr, rr + 25, d));
      }
    }
    for (const b of baeche) {
      const a = abstandZuLinie(b.linie, x, z);
      const hb = b.breite / 2;
      if (a.d < hb + UFER_BREITE + 45) {
        // Breite des Talrands (45 m); an Engstellen schmaler (Mega-Auftrag S1: an der Stadt, damit das Tal nicht über die
        // Mauer in die Stadt reicht)
        let tal = 45;
        for (const e of b.engstellen || []) tal = mische(tal, e.tal, 1 - glattstufe(e.radius * 0.6, e.radius, hyp(a.px - e.x, a.pz - e.z)));
        if (a.d < hb + UFER_BREITE + tal) {
          const { pegel, tiefe } = bachWerte(b, a);
          const u = glattstufe(0, 1, (a.d - hb) / UFER_BREITE);
          const profil = pegel - tiefe + (tiefe + UFER_UEBERSTAND) * u;
          h = mische(h, profil, 1 - glattstufe(hb + UFER_BREITE, hb + UFER_BREITE + tal, a.d));
        }
      }
    }
    return h;
  }

  // --- Raster --------------------------------------------------------------
  const n1 = n + 1;
  const hoehen = new Float32Array(n1 * n1);
  for (let iz = 0; iz < n1; iz++) {
    for (let ix = 0; ix < n1; ix++) {
      hoehen[iz * n1 + ix] = rohHoehe(-halb + ix * zelle, -halb + iz * zelle);
    }
  }

  // Höhe, auf der Figur und Pferd stehen: das Gelände, über zugefrorenen Gewässern das tragende Eis
  let eisTraegt = false, eisAnteil = 0, ueberzug = null, nassFBereit = false;
  function hoehe(x, z) {
    const h = grundhoehe(x, z);
    if (!eisTraegt) return h;
    const p = wasserpegel(x, z);
    return p > h ? p : h;
  }
  // Höhe exakt wie das gezeichnete Dreiecksnetz
  function grundhoehe(x, z) {
    const gx = (x + halb) / zelle, gz = (z + halb) / zelle;
    if (gx < 0 || gz < 0 || gx >= n || gz >= n) return rel.grundhoehe;
    const ix = Math.floor(gx), iz = Math.floor(gz);
    const fx = gx - ix, fz = gz - iz;
    const i = iz * n1 + ix;
    const ha = hoehen[i], hd = hoehen[i + 1], hb = hoehen[i + n1], hc = hoehen[i + n1 + 1];
    if (fx + fz <= 1) return ha + (hd - ha) * fx + (hb - ha) * fz;
    return hc + (hb - hc) * (1 - fx) + (hd - hc) * (1 - fz);
  }

  // (Mega-Auftrag N2) Mulde und Pfützenfeld an einer Stelle, genau wie das Netz sie zwischen den Eckpunkten ergänzt
  function nassFeld(x, z, aus = { mulde: 0, feld: 0 }) {
    const gx = (x + halb) / zelle, gz = (z + halb) / zelle;
    if (!nassFBereit || gx < 0 || gz < 0 || gx >= n || gz >= n) { aus.mulde = 0; aus.feld = 0; return aus; }
    const ix = Math.floor(gx), iz = Math.floor(gz), fx = gx - ix, fz = gz - iz, i = iz * n1 + ix;
    for (let k = 0; k < 2; k++) {
      const va = nassF[i * 2 + k], vd = nassF[(i + 1) * 2 + k], vb = nassF[(i + n1) * 2 + k], vc = nassF[(i + n1 + 1) * 2 + k];
      const v = fx + fz <= 1 ? va + (vd - va) * fx + (vb - va) * fz : vc + (vb - vc) * (1 - fx) + (vd - vc) * (1 - fz);
      if (k === 0) aus.mulde = v; else aus.feld = v;
    }
    return aus;
  }

  // (Mega-Auftrag N2.3) Stellen, an denen sich Wasser leichter sammelt (Traufen, vor Türen): erhöht das Pfützenfeld der
  // Eckpunkte im Umkreis r um bis zu staerke (zur Mitte hin mehr); Netz und Wegenetz übernehmen es
  function verstaerkePfuetzen(stellen) {
    for (const st of stellen) {
      const i0 = Math.max(0, Math.floor((st.x - st.r + halb) / zelle)), i1 = Math.min(n, Math.ceil((st.x + st.r + halb) / zelle));
      const k0 = Math.max(0, Math.floor((st.z - st.r + halb) / zelle)), k1 = Math.min(n, Math.ceil((st.z + st.r + halb) / zelle));
      for (let iz = k0; iz <= k1; iz++) for (let ix = i0; ix <= i1; ix++) {
        const d = hyp(-halb + ix * zelle - st.x, -halb + iz * zelle - st.z) / st.r;
        if (d >= 1) continue;
        const i = (iz * n1 + ix) * 2 + 1;
        nassF[i] = Math.min(1, nassF[i] + st.staerke * (1 - d) * (1 - d));
      }
    }
    if (netz && netz.geometry.attributes.nassFeld) netz.geometry.attributes.nassFeld.needsUpdate = true;
  }

  function gefaelle(x, z, aus) {
    const e = 0.7;
    aus.x = (hoehe(x + e, z) - hoehe(x - e, z)) / (2 * e);
    aus.z = (hoehe(x, z + e) - hoehe(x, z - e)) / (2 * e);
    return aus;
  }

  // --- Wasser --------------------------------------------------------------
  function wasserpegel(x, z) {
    let pegel = -Infinity;
    for (const t of teiche) {
      if (hyp(x - t.x, z - t.z) < t.radius + 3) pegel = Math.max(pegel, t.pegel);
    }
    for (const b of baeche) {
      const a = abstandZuLinie(b.linie, x, z);
      // (nur der Pegel: ohne das Ergebnisobjekt von bachWerte, die Abfrage läuft je Schritt für jedes Tier)
      if (a.d < b.breite / 2 + UFER_BREITE) pegel = Math.max(pegel, mische(b.pegelStart, b.pegelEnde, a.t));
    }
    return pegel;
  }
  // Gefälle der Wassertiefe vor der Teilung in Dreiecke (Etappe M4). Mit ihm ergänzen Boden und Wasser die Tiefe
  // zwischen den Eckpunkten gekrümmt statt geradlinig: Die Uferlinie verläuft rund statt eckig an den Dreiecken entlang.
  // (Pegel des nächsten Gewässers bis 12 m über seinen Bereich hinaus: Auch die Eckpunkte jenseits der Uferlinie
  // brauchen das richtige Gefälle, sonst knickt die Linie dort)
  const tiefeRoh = (x, z) => { const g = gewaesser(x, z, 12); return g ? g.pegel - rohHoehe(x, z) : null; };
  function tiefeNeigung(x, z, aus) {
    const e = 0.35, a = tiefeRoh(x + e, z), b = tiefeRoh(x - e, z), c = tiefeRoh(x, z + e), d = tiefeRoh(x, z - e);
    if (a === null || b === null || c === null || d === null) { aus.x = 0; aus.z = 0; return aus; }
    aus.x = (a - b) / (2 * e); aus.z = (c - d) / (2 * e);
    return aus;
  }
  // (trägt das Eis, gibt es dort kein offenes Wasser)
  function wassertiefe(x, z) {
    if (eisTraegt) return 0;
    const p = wasserpegel(x, z);
    return p === -Infinity ? 0 : Math.max(0, p - grundhoehe(x, z));
  }

  // Angaben zum nächsten Gewässer, auch bis „weit“ Meter außerhalb seines Bands (für die Wasserfläche des
  // Experiments, src/welt/wasser.js): Pegel, Solltiefe, im Bach Abstand von der Mitte (mit Vorzeichen) und Strecke
  const gw = { art: null, index: 0, pegel: 0, tiefe: 0, quer: 0, strecke: 0 };
  function gewaesser(x, z, weit = 6) {
    let best = weit; gw.art = null;
    teiche.forEach((t, i) => {
      const d = hyp(x - t.x, z - t.z) - (t.radius + 3);
      if (d < best) { best = d; gw.art = 'teich'; gw.index = i; gw.pegel = t.pegel; gw.tiefe = t.tiefe; gw.quer = x; gw.strecke = z; }
    });
    baeche.forEach((b, i) => {
      const a = abstandZuLinie(b.linie, x, z), d = a.d - (b.breite / 2 + UFER_BREITE);
      if (d >= best) return;
      const w = bachWerte(b, a);
      best = d; gw.art = 'bach'; gw.index = i; gw.pegel = w.pegel; gw.tiefe = w.tiefe;
      gw.quer = (x - a.px) * a.rz - (z - a.pz) * a.rx >= 0 ? a.d : -a.d; gw.strecke = a.t * b.linie.laenge;
    });
    return gw.art ? gw : null;
  }

  // Liegt der Punkt im baumfreien Streifen eines Weges?
  function wegBaumfrei(x, z) {
    for (const w of wege) {
      const a = abstandZuLinie(w.linie, x, z);
      if (a.d - (w.breite / 2) * a.f < (w.baumAbstand ?? W.wald.wegAbstand)) return true;
    }
    return false;
  }
  function wegAbstand(x, z, liste = wege) {
    let d = Infinity;
    for (const w of liste) { const a = abstandZuLinie(w.linie, x, z); d = Math.min(d, a.d - (w.breite / 2) * a.f); }
    return d;
  }
  // (Mega-Auftrag S2: Die Gassen der Stadt haben ein eigenes Band, src/welt/boden.js mit stadt; die übrigen Wege das der Dorfwege)
  const landWege = wege.filter((w) => !w.stadt), stadtWege = wege.filter((w) => w.stadt);
  const flaechen = W.flaechen || [];
  function flaeche(x, z) {
    // (kreisförmig mit radius oder rechteckig mit halb: [halbe Breite in x, halbe Länge in z])
    for (const fl of flaechen) if (fl.halb ? Math.abs(x - fl.x) < fl.halb[0] && Math.abs(z - fl.z) < fl.halb[1] : hyp(x - fl.x, z - fl.z) < fl.radius) return fl.art;
    return null;
  }
  function inEbene(x, z) {
    for (const e of ebenen) if (hyp(x - e.x, z - e.z) < e.radius) return true;
    return false;
  }

  // Waldwert: > Schwelle bedeutet Wald. Am Rand des Geländes geschlossener Wald.
  function waldwert(x, z) {
    let v = R.fbm(x / W.wald.wellenlaenge + 31.7, z / W.wald.wellenlaenge - 12.4, 3);
    for (const hg of W.huegel) {
      const d2 = ((x - hg.x) ** 2 + (z - hg.z) ** 2) / (hg.radius * hg.radius);
      if (hg.radius > 40 && hg.hoehe > 0) v += 0.3 * Math.exp(-d2 * 2);
    }
    v += glattstufe(W.begehbar - 25, W.begehbar + 10, Math.max(Math.abs(x), Math.abs(z)));
    for (const e of ebenen) v -= 1 - glattstufe(e.radius + 8, e.radius + 45, hyp(x - e.x, z - e.z));
    return v;
  }

  const g = { x: 0, z: 0 };
  // Untergrund für Bewegung, Diagnose und (ab Stufe 2) Fußspuren
  // Untergrundart; Wetter und Jahreszeit legen sich darüber (Schnee, Matsch: siehe setzeUeberzug)
  function untergrund(x, z) {
    const art = grunduntergrund(x, z);
    return ueberzug ? ueberzug(art, x, z) : art;
  }
  function grunduntergrund(x, z) {
    if (eisTraegt && wasserpegel(x, z) > grundhoehe(x, z) + 0.03) return 'eis';
    if (wassertiefe(x, z) > 0.03) return 'wasser';
    const fl = flaeche(x, z);
    if (fl) return fl;
    if (inEbene(x, z)) return 'hof';
    if (wegAbstand(x, z) < 0) return 'weg';
    const p = wasserpegel(x, z);
    if (p !== -Infinity && hoehe(x, z) < p + 0.3) return 'ufer';
    gefaelle(x, z, g);
    if (hyp(g.x, g.z) > 0.8) return 'fels';
    if (waldwert(x, z) > W.wald.schwelle + 0.08) return 'waldboden';
    return 'gras';
  }

  // --- Netz ----------------------------------------------------------------
  const FARBEN = {
    gras: new THREE.Color(0x66883d), grasHell: new THREE.Color(0x86a04c),
    waldboden: new THREE.Color(0x4c5a2f), fels: new THREE.Color(0x85827a),
    weg: new THREE.Color(0x86704e), hof: new THREE.Color(0x978460), gasse: new THREE.Color(0x7d6c52),
    ufer: new THREE.Color(0x857a5c), grund: new THREE.Color(0x4a5340), kies: new THREE.Color(0x7a7262),
    sand: new THREE.Color(0xcdb67c), matsch: new THREE.Color(0x5b4a36), schnee: new THREE.Color(0xe9edf0),
  };
  const pos = new Float32Array(n1 * n1 * 3);
  const col = new Float32Array(n1 * n1 * 3);
  // Anteile der Untergrundarten je Eckpunkt für den Boden mit Texturen (Experiment, src/welt/boden.js):
  // boden = (Wald, Hof, Wegsaum, Sand), boden2 = (Höhe unter dem Wasserpegel in m, Matschfläche)
  const bod = new Float32Array(n1 * n1 * 4), bod2 = new Float32Array(n1 * n1 * 2), bod3 = new Float32Array(n1 * n1 * 2);
  // (Mega-Auftrag N2) nassFeld = (Mulde −1 … 1, Pfützenfeld 0 … 1) je Eckpunkt, siehe CONFIG.naesse
  const NC = CONFIG.naesse;
  const nassF = new Float32Array(n1 * n1 * 2);
  const neig = { x: 0, z: 0 };
  const c = new THREE.Color();
  for (let iz = 0; iz < n1; iz++) {
    for (let ix = 0; ix < n1; ix++) {
      const i = iz * n1 + ix;
      const x = -halb + ix * zelle, z = -halb + iz * zelle, h = hoehen[i];
      pos[i * 3] = x; pos[i * 3 + 1] = h; pos[i * 3 + 2] = z;

      const fleck = R.fbm(x / 23, z / 23, 2) * 0.5 + 0.5;
      c.copy(FARBEN.gras).lerp(FARBEN.grasHell, fleck);
      const aWald = glattstufe(W.wald.schwelle - 0.05, W.wald.schwelle + 0.25, waldwert(x, z));
      c.lerp(FARBEN.waldboden, aWald * 0.85);
      gefaelle(x, z, g);
      c.lerp(FARBEN.fels, glattstufe(0.6, 0.95, hyp(g.x, g.z)));
      let aHof = 0, aSand = 0, aMatsch = 0;
      for (const e of ebenen) {
        // (Etappe M7: hof = eigener, unregelmäßiger Radius des festgetretenen Bodens, etwa in einem Lager)
        const rh = e.hof === undefined ? e.radius : e.hof * (0.8 + 0.4 * (R.fbm(x / 5 + e.x, z / 5 - e.z, 2) * 0.5 + 0.5));
        let a = 1 - glattstufe(rh - 3, rh + 4, hyp(x - e.x, z - e.z));
        // (Mega-Auftrag S2: gaerten = [Grundanteil, Schwankung]: Abseits der Gassen nur zum Teil festgetretener Boden, dazwischen
        // Gras und Kräuter wie in Gärten und Höfen; die Gassen selbst zeichnet ihr Band)
        if (e.gaerten && a > 0) {
          const gasse = 1 - glattstufe(0.5, 3.5, wegAbstand(x, z, stadtWege));
          a *= Math.max(gasse, klemme(e.gaerten[0] + e.gaerten[1] * R.fbm(x / 7 + 3.3, z / 7 - 1.9, 2), 0, 1));
        }
        c.lerp(FARBEN.hof, a); aHof = Math.max(aHof, a);
      }
      const aWeg = 1 - glattstufe(-0.4, 1.6, wegAbstand(x, z, landWege));
      c.lerp(FARBEN.weg, aWeg * 0.8);
      for (const fl of flaechen) {
        if (fl.halb) continue;      // rechteckige Flächen (Äcker) zeichnet ihr eigenes Netz
        const a = 1 - glattstufe(fl.radius - 1.5, fl.radius + 1, hyp(x - fl.x, z - fl.z));
        if (FARBEN[fl.art]) c.lerp(FARBEN[fl.art], a);
        if (fl.art === 'sand') aSand = Math.max(aSand, a); else if (fl.art === 'matsch') aMatsch = Math.max(aMatsch, a);
      }
      const p = wasserpegel(x, z);
      bod[i * 4] = aWald; bod[i * 4 + 1] = aHof; bod[i * 4 + 2] = aWeg; bod[i * 4 + 3] = aSand;
      // (Mega-Auftrag N2) Mulde gegen das Mittel der Umgebung; Pfützenfeld aus Mulde, ebenem festem Boden und Flecken
      {
        const a = Math.max(0, ix - 2), b = Math.min(n, ix + 2), c2 = Math.max(0, iz - 2), d = Math.min(n, iz + 2);
        const umg = (hoehen[iz * n1 + a] + hoehen[iz * n1 + b] + hoehen[c2 * n1 + ix] + hoehen[d * n1 + ix]) / 4;
        const mulde = klemme((umg - h) / NC.muldeTiefe, -1, 1), flach = 1 - glattstufe(0.04, 0.15, hyp(g.x, g.z));
        const fleck = R.fbm(x / NC.feld.fleckMeter + 11.3, z / NC.feld.fleckMeter - 5.7, 2) * 0.5 + 0.5, fest = Math.max(aHof, aWeg);
        nassF[i * 2] = mulde;
        nassF[i * 2 + 1] = klemme(NC.feld.mulde * Math.max(0, mulde) + flach * (NC.feld.fleck * fleck + NC.feld.fest * fest) + NC.feld.wald * aWald + NC.feld.sand * aSand, 0, 1);
      }
      bod2[i * 2] = p === -Infinity ? -3 : klemme(p - h, -3, 3); bod2[i * 2 + 1] = aMatsch;
      // (boden3: Gefälle der Tiefe, nur nahe am Wasser; s. tiefeNeigung)
      if (p !== -Infinity && Math.abs(p - h) < 2.9) { tiefeNeigung(x, z, neig); bod3[i * 2] = neig.x; bod3[i * 2 + 1] = neig.z; }
      if (p !== -Infinity) {
        c.lerp(FARBEN.ufer, 1 - glattstufe(p + 0.1, p + 0.5, h));
        // (Etappe M4: Unter Wasser liegt Kies statt Weg und Erde, in der Tiefe dunkler Grund)
        c.lerp(FARBEN.kies, glattstufe(0.0, 0.15, p - h));
        c.lerp(FARBEN.grund, glattstufe(0.25, 1.2, p - h));
      }
      col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b;
    }
  }
  nassFBereit = true;
  const idx = new Uint32Array(n * n * 6);
  let k = 0;
  for (let iz = 0; iz < n; iz++) {
    for (let ix = 0; ix < n; ix++) {
      const a = iz * n1 + ix, b = a + n1, cc = b + 1, d = a + 1;
      idx[k++] = a; idx[k++] = b; idx[k++] = d;
      idx[k++] = b; idx[k++] = cc; idx[k++] = d;
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  geo.setAttribute('boden', new THREE.BufferAttribute(bod, 4));
  geo.setAttribute('boden2', new THREE.BufferAttribute(bod2, 2));
  geo.setAttribute('boden3', new THREE.BufferAttribute(bod3, 2));
  geo.setAttribute('nassFeld', new THREE.BufferAttribute(nassF, 2));
  geo.setIndex(new THREE.BufferAttribute(idx, 1));
  geo.computeVertexNormals();
  geo.computeBoundingSphere();
  const netz = new THREE.Mesh(geo, mitNatur(new THREE.MeshLambertMaterial({ vertexColors: true })));
  netz.receiveShadow = true;
  netz.name = 'gelaende';

  const gruppe = new THREE.Group();
  gruppe.name = 'gelaende-gruppe';
  gruppe.add(netz);

  // Weite Fläche außerhalb des Netzes bis zum Horizont (verschwindet im Dunst)
  const umland = new THREE.Mesh(
    new THREE.RingGeometry(halb - 10, 4000, 48, 1).rotateX(-Math.PI / 2),
    mitNatur(new THREE.MeshLambertMaterial({ color: FARBEN.waldboden.clone().lerp(FARBEN.gras, 0.4) })),
  );
  umland.position.y = rel.grundhoehe - 0.25;
  gruppe.add(umland);

  // Wege als aufliegende Bänder mit weichem Rand
  const neuesWegMat = () => mitNatur(new THREE.MeshLambertMaterial({
    vertexColors: true, transparent: true, depthWrite: false,
    polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2,
  }));
  const wegMat = neuesWegMat();
  const pl = { x: 0, z: 0, rx: 0, rz: 0, f: 1 };
  // (alle Wege in einem Netz: ein Zeichenaufruf; weg = Abstand von der Mitte in m, Strecke in m, halbe Breite)
  // (Etappe M4: Unter Wasser endet der Weg; aNass = Wassertiefe am Eckpunkt in m, über dem Pegel negativ)
  // (Mega-Auftrag S2: dasselbe für die Gassen der Stadt als zweites Netz mit eigener Farbe und eigenem Material)
  function baueWegNetz(liste, farbe, material, name) {
  const p3 = [], c4 = [], ind = [], wq = [], wn = [], wf = [], nf = { mulde: 0, feld: 0 };
  for (const w of liste) {
    // (Mega-Auftrag 8.3: Dorfwege dichter abgetastet, damit die Kurven rund bleiben; Breite je Stelle)
    const schritte = Math.ceil(w.linie.laenge / (w.glatt ? 0.75 : 1.5)), basis = p3.length / 3;
    const alpha = [0, 0.95, 0.95, 0.95, 0];
    for (let i = 0; i <= schritte; i++) {
      const strecke = (i / schritte) * w.linie.laenge;
      punktAufLinie(w.linie, strecke, pl);
      const hb = (w.breite / 2) * (pl.f ?? 1), quer = [-hb - 0.7, -hb + 0.25, 0, hb - 0.25, hb + 0.7];
      const ton = 0.92 + 0.12 * R.rausch2(pl.x / 6, pl.z / 6);
      for (let q = 0; q < 5; q++) {
        const x = pl.x - pl.rz * quer[q], z = pl.z + pl.rx * quer[q];
        p3.push(x, hoehe(x, z) + 0.05, z);
        const pg = wasserpegel(x, z), nass = pg === -Infinity ? -1 : pg - grundhoehe(x, z);
        c4.push(farbe.r * ton, farbe.g * ton, farbe.b * ton, alpha[q] * (1 - glattstufe(-0.05, 0.08, nass)));
        wq.push(quer[q], strecke, hb);
        wn.push(nass);
        nassFeld(x, z, nf); wf.push(nf.mulde, nf.feld);    // (Mega-Auftrag N2: Mulde und Pfützenfeld wie das Gelände)
      }
      if (i > 0) {
        for (let q = 0; q < 4; q++) {
          const a = basis + (i - 1) * 5 + q, b = basis + i * 5 + q;
          ind.push(a, a + 1, b, a + 1, b + 1, b);
        }
      }
    }
  }
  const wg = new THREE.BufferGeometry();
  wg.setAttribute('position', new THREE.Float32BufferAttribute(p3, 3));
  wg.setAttribute('color', new THREE.Float32BufferAttribute(c4, 4));
  wg.setAttribute('weg', new THREE.Float32BufferAttribute(wq, 3));
  wg.setAttribute('wegNass', new THREE.Float32BufferAttribute(wn, 1));
  wg.setAttribute('nassFeld', new THREE.Float32BufferAttribute(wf, 2));
  wg.setIndex(ind);
  wg.computeVertexNormals();
  const netz = new THREE.Mesh(wg, material);
  netz.receiveShadow = true;
  netz.renderOrder = 1;
  netz.name = name;
  gruppe.add(netz);
  return netz;
  }
  const wegNetz = baueWegNetz(landWege, FARBEN.weg, wegMat, 'wege');
  const stadtWegNetz = stadtWege.length ? baueWegNetz(stadtWege, FARBEN.gasse, neuesWegMat(), 'gassen') : null;

  // Wasserflächen (einfache Fassung; ab dem Detailgrad 1 ersetzt sie die Erweiterung „wasser“)
  const wasserNetze = [];
  const wasserMat = new THREE.MeshPhongMaterial({
    color: 0x41707a, transparent: true, opacity: 0.8, shininess: 90,
    specular: 0x7f8c96, depthWrite: false,
  });
  for (const t of teiche) {
    const m = new THREE.Mesh(new THREE.CircleGeometry(t.radius + 3, 40).rotateX(-Math.PI / 2), wasserMat);
    m.position.set(t.x, t.pegel, t.z);
    m.renderOrder = 2;
    gruppe.add(m); wasserNetze.push(m);
  }
  for (const b of baeche) {
    const schritte = Math.ceil(b.linie.laenge / 3);
    const hb = b.breite / 2 + UFER_BREITE;
    const p3 = [], ind = [];
    for (let i = 0; i <= schritte; i++) {
      const t = i / schritte;
      punktAufLinie(b.linie, t * b.linie.laenge, pl);
      const y = mische(b.pegelStart, b.pegelEnde, t);
      p3.push(pl.x - pl.rz * hb, y, pl.z + pl.rx * hb, pl.x + pl.rz * hb, y, pl.z - pl.rx * hb);
      if (i > 0) { const a = (i - 1) * 2; ind.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); }
    }
    const bg = new THREE.BufferGeometry();
    bg.setAttribute('position', new THREE.Float32BufferAttribute(p3, 3));
    bg.setIndex(ind);
    bg.computeVertexNormals();
    const m = new THREE.Mesh(bg, wasserMat);
    m.renderOrder = 2;
    gruppe.add(m); wasserNetze.push(m);
  }

  // Eis auf den Gewässern (0 … 1): Aussehen der Wasserflächen; ab traegtAb trägt es Figur und Pferd.
  // Liefert true, wenn sich das Tragen geändert hat.
  const WASSER = new THREE.Color(0x41707a), EIS = new THREE.Color(0xd6e6ee);
  function setzeEis(anteil, traegtAb) {
    eisAnteil = Math.max(0, Math.min(1, anteil));
    const sicht = glattstufe(0.15, 0.75, eisAnteil);
    wasserMat.color.copy(WASSER).lerp(EIS, sicht);
    wasserMat.opacity = 0.8 + 0.17 * sicht;
    wasserMat.shininess = 90 - 50 * sicht;
    const traegt = eisAnteil >= traegtAb;
    if (traegt === eisTraegt) return false;
    eisTraegt = traegt;
    return true;
  }

  return {
    daten: W, gruppe, netz, wegNetz, stadtWegNetz, umland, ebenen, teiche, wege, grundhoehe, setzeEis, gewaesser, wasserNetze, tiefeNeigung,
    tiefeGlatt: (x, z) => tiefeRoh(x, z),     // Wassertiefe vor der Teilung in Dreiecke (null fern vom Wasser)
    setzeUeberzug(fn) { ueberzug = fn; },
    get eisTraegt() { return eisTraegt; }, get eis() { return eisAnteil; },
    hoehe, gefaelle, wasserpegel, wassertiefe, wegAbstand, wegBaumfrei, inEbene, waldwert, untergrund, flaechenart: flaeche,
    grunduntergrund, nassFeld, verstaerkePfuetzen,
  };
}
