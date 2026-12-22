// Kopf der Figuren aus den frei lizenzierten Grunddaten von MakeHuman (CC0 1.0).
// Aufruf: node werkzeuge/figuren/kopf-makehuman.mjs <Ordner makehuman/data>
// Liest base.obj und Formziele (*.target), schneidet Kopf und Hals aus, vereinfacht die linke Hälfte (x ≥ 0; die Daten sind
// symmetrisch) in vier Stufen und schreibt public/medien/modelle/kopf-makehuman.json (gelesen von src/figur/kopfnetz.js).
// Angaben als Anteil der Körpergröße, Ursprung in der Kopfmitte wie bisher (Augen knapp über 0, vorn +z, links +x).
import fs from 'node:fs';
import path from 'node:path';

const [quelle] = process.argv.slice(2);
const STUFEN = [1400, 1030, 600, 440];             // Dreiecke der Hälfte: hoch, mittel, niedrig, einfach
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], kreuz = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const punkt = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], laenge = (a) => Math.hypot(...a), norm = (a) => { const l = laenge(a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };

// ---- Grunddaten ----
const V = [], gruppen = {};
{ let g = null; for (const z of fs.readFileSync(path.join(quelle, '3dobjs/base.obj'), 'utf8').split('\n')) {
  const t = z.trim().split(/\s+/);
  if (t[0] === 'v') V.push(t.slice(1, 4).map(Number)); else if (t[0] === 'g') g = gruppen[t[1]] || (gruppen[t[1]] = []); else if (t[0] === 'f') g.push(t.slice(1).map((q) => parseInt(q, 10) - 1));
} }
const ziel = (name) => {
  const m = new Map();
  for (const z of fs.readFileSync(path.join(quelle, 'targets', `${name}.target`), 'utf8').split('\n')) { if (!z || z[0] === '#') continue; const [i, x, y, w] = z.trim().split(/\s+/).map(Number); if (Number.isFinite(w) && V[i]) m.set(i, [x, y, w]); }
  return m;
};
const plus = (W, ...ms) => { const a = W.map((v) => v.slice()); for (const m of ms) for (const [i, d] of m) for (let k = 0; k < 3; k++) a[i][k] += d[k]; return a; };
const macro = (g, a) => plus(V, ziel(`macrodetails/caucasian-${g}-${a}`), ziel(`macrodetails/universal-${g}-${a}-averagemuscle-averageweight`));
const ecken = (n) => [...new Set(gruppen[n].flat())];
const KOERPER = ecken('body'), AUGE = ecken('helper-l-eye');
const auge = (W) => { const a = [1e9, 1e9, 1e9], b = [-1e9, -1e9, -1e9]; for (const i of AUGE) for (let k = 0; k < 3; k++) { a[k] = Math.min(a[k], W[i][k]); b[k] = Math.max(b[k], W[i][k]); } return { m: [0, 1, 2].map((k) => (a[k] + b[k]) / 2), r: (b[1] - a[1]) / 2 }; };
const hoechst = (W) => Math.max(...KOERPER.map((i) => W[i][1]));
const mann = macro('male', 'young'), H = hoechst(mann) - Math.min(...KOERPER.map((i) => mann[i][1]));
const am = auge(mann), scheitel = hoechst(mann) - am.m[1];
// (Frau, alt, Kind: auf gleiche Höhe von den Augen zum Scheitel gebracht, damit Haar und Kopfbedeckungen passen)
// (der Hals läuft unten schmal in den Kragen aus; Schultern und Nackenmuskel träten sonst durch das Gewand)
const schmal = (p) => { const t = Math.max(0, Math.min(1, (-p[1] - 0.06) / 0.036)), r = Math.hypot(p[0], p[2] + 0.008); if (!t || r < 0.031 || p[2] > 0.034) return p; const f = 1 + (0.031 / r - 1) * t * t * (3 - 2 * t); return [p[0] * f, p[1], (p[2] + 0.008) * f - 0.008]; };
const um = (W) => { const a = auge(W), s = scheitel / (hoechst(W) - a.m[1]) / H; return W.map((p) => schmal([p[0] * s, (p[1] - a.m[1]) * s + 0.0014, (p[2] - a.m[2] - a.r) * s + 0.0535])); };
const G = um(mann);

// ---- Hälfte des Kopfes ----
const drin = (i) => { const p = G[i]; return p[0] > -1e-5 && p[1] > -0.118 - 0.3 * Math.max(0, p[2]) && p[0] < 0.06; };
const flaechen = gruppen.body.filter((f) => f.every(drin));
const neu = new Map(), alt = [];
for (const f of flaechen) for (const i of f) if (!neu.has(i)) { neu.set(i, alt.length); alt.push(i); }
let T = [];
for (const f of flaechen) for (let k = 1; k < f.length - 1; k++) T.push([neu.get(f[0]), neu.get(f[k]), neu.get(f[k + 1])]);
// Wurzellinie der oberen Wimpern (neun Punkte von innen nach außen; Ecken ohne Dreiecke, sie folgen allen Formen)
const WIMPER = (() => {
  const a = auge(G), v = ecken('helper-l-eyelashes-2').map((i) => ({ i, x: G[i][0], d: Math.hypot(...sub(G[i], a.m)) })), x0 = Math.min(...v.map((q) => q.x)), x1 = Math.max(...v.map((q) => q.x)), w = [];
  for (let k = 0; k < 9; k++) { const x = x0 + ((x1 - x0) * k) / 8, nah = v.filter((q) => Math.abs(q.x - x) < (x1 - x0) / 12 && !w.includes(q.i)).sort((b, c) => b.d - c.d)[0]; if (nah) w.push(nah.i); }
  return w.sort((b, c) => G[b][0] - G[c][0]);
})();
for (const i of WIMPER) { neu.set(i, alt.length); alt.push(i); }
const P = alt.map((i) => { const p = G[i].slice(); if (Math.abs(p[0]) < 1e-5) p[0] = 0; return p; }), n = P.length;
const ALLE = [...T.map((t) => t.map((i) => P[i])), ...T.map(([a, b, c]) => [P[a], P[c], P[b]].map((p) => [-p[0], p[1], p[2]]))];
const A0 = auge(G);

// ---- Formziele: Differenz je Ecke der Hälfte, dazu Augenmitte und Halbmesser ----
const DIFF = {};
const merke = (name, W) => {
  const d = alt.map((i, k) => { const q = sub(W[i], G[i]); if (P[k][0] === 0) q[0] = 0;
    // (zum Kragen hin wirkt keine Form mehr: Der Hals sitzt bei allen Köpfen gleich im Gewand)
    const t = Math.max(0, Math.min(1, (-P[k][1] - 0.062) / 0.032)), f = 1 - (P[k][2] > 0.034 ? 0 : t * t * (3 - 2 * t)); return q.map((v) => v * f); }), a = auge(W);
  DIFF[name] = { d, auge: [...sub(a.m, A0.m), a.r - A0.r] };
};
merke('frau', um(macro('female', 'young'))); merke('altMann', um(macro('male', 'old'))); merke('altFrau', um(macro('female', 'old'))); merke('kind', um(macro('male', 'child')));
for (const k of ['altFrau']) { DIFF[k].d = DIFF[k].d.map((q, i) => sub(q, DIFF.frau.d[i])); DIFF[k].auge = DIFF[k].auge.map((v, i) => v - DIFF.frau.auge[i]); }
const einfach = (name, ...ziele) => { const W = G.map((v) => v.slice()); for (const z of ziele) for (const [i, d] of ziel(z)) for (let k = 0; k < 3; k++) W[i][k] += d[k] / H; merke(name, W); };
const ZIELE = {
  'augenAbstand+': 'eyes/l-eye-trans-out', 'augenAbstand-': 'eyes/l-eye-trans-in', 'augenGroesse+': 'eyes/l-eye-scale-incr', 'augenGroesse-': 'eyes/l-eye-scale-decr',
  'nasenLaenge+': 'nose/nose-scale-vert-incr', 'nasenLaenge-': 'nose/nose-scale-vert-decr', 'nasenBreite+': 'nose/nose-scale-horiz-incr', 'nasenBreite-': 'nose/nose-scale-horiz-decr',
  'nasenTiefe+': 'nose/nose-scale-depth-incr', 'nasenTiefe-': 'nose/nose-scale-depth-decr', hoecker: 'nose/nose-hump-incr',
  'mundBreite+': 'mouth/mouth-scale-horiz-incr', 'mundBreite-': 'mouth/mouth-scale-horiz-decr', 'kinnBreite+': 'chin/chin-width-incr', 'kinnBreite-': 'chin/chin-width-decr',
  kinnVor: 'chin/chin-prominent-incr', kinnKnochen: 'chin/chin-bones-incr', wangenKnochen: 'cheek/l-cheek-bones-incr', 'wangen+': 'cheek/l-cheek-volume-incr', 'wangen-': 'cheek/l-cheek-volume-decr',
  rund: 'head/head-round', oval: 'head/head-oval', eckig: 'head/head-square', lang: 'head/head-rectangular', dreieck: 'head/head-invertedtriangular',
  brauenVor: 'eyebrows/eyebrows-trans-forward',
  lid: 'expression/units/caucasian/eye-left-closure', mund: 'expression/units/caucasian/mouth-open', laecheln: 'expression/units/caucasian/mouth-corner-puller', brauen: 'expression/units/caucasian/eyebrows-left-up',
};
for (const [k, z] of Object.entries(ZIELE)) einfach(k, z);
// (Augengröße: Der Augapfel wächst mit der Lidspalte; die Formziele lassen ihn unverändert)
for (const k of ['augenGroesse+', 'augenGroesse-']) { const a = neu.get(WIMPER[0]), b = neu.get(WIMPER[WIMPER.length - 1]), w = P[b][0] - P[a][0]; DIFF[k].auge[3] = (A0.r * (DIFF[k].d[b][0] - DIFF[k].d[a][0])) / w; }
const staerke = (liste) => { const a = new Float64Array(n); for (const z of liste) { const m = ziel(z), g = Math.max(...[...m.values()].map(laenge)); for (const [i, d] of m) if (neu.has(i)) a[neu.get(i)] = Math.max(a[neu.get(i)], laenge(d) / g); } return a; };
const lippe = staerke(['mouth/mouth-upperlip-volume-incr', 'mouth/mouth-lowerlip-volume-incr']), ohr = staerke(['ears/l-ear-scale-incr']), lidS = staerke([ZIELE.lid]), naseS = staerke(['nose/nose-scale-depth-incr']);

// (das Formziel des Ohrs zieht auch die Wange mit: nur, was wirklich absteht)
for (let i = 0; i < n; i++) { const t = Math.max(0, Math.min(1, (P[i][0] - 0.0375) / 0.003)); ohr[i] = Math.min(1, ohr[i] * 2) * t * t * (3 - 2 * t); }

// ---- Verschattung je Ecke (Anteil freier Richtungen) ----
const NO = P.map(() => [0, 0, 0]);
for (const [a, b, c] of T) { const q = kreuz(sub(P[b], P[a]), sub(P[c], P[a])); for (const i of [a, b, c]) for (let k = 0; k < 3; k++) NO[i][k] += q[k]; }
for (let i = 0; i < n; i++) { if (P[i][0] === 0) NO[i][0] = 0; NO[i] = norm(NO[i]); }
// (Raster zum raschen Schnitt: Zellen von 0,006 H)
const ZE = 0.006, raster = new Map(), zi = (v) => Math.floor(v / ZE), schl = (a, b, c) => (a + 64) * 16384 + (b + 64) * 128 + (c + 64);
ALLE.forEach((t, id) => { const lo = [0, 1, 2].map((k) => zi(Math.min(t[0][k], t[1][k], t[2][k]))), hi = [0, 1, 2].map((k) => zi(Math.max(t[0][k], t[1][k], t[2][k]))); for (let a = lo[0]; a <= hi[0]; a++) for (let b = lo[1]; b <= hi[1]; b++) for (let c = lo[2]; c <= hi[2]; c++) { const s = schl(a, b, c); if (!raster.has(s)) raster.set(s, []); raster.get(s).push(id); } });
const kante = ALLE.map((t) => [sub(t[1], t[0]), sub(t[2], t[0])]);
function schnitt(o, r, id) { const [e1, e2] = kante[id], h = kreuz(r, e2), a = punkt(e1, h); if (Math.abs(a) < 1e-14) return -1; const s = sub(o, ALLE[id][0]), u = punkt(s, h) / a; if (u < 0 || u > 1) return -1; const q = kreuz(s, e1), v = punkt(r, q) / a; if (v < 0 || u + v > 1) return -1; return punkt(e2, q) / a; }
function frei(o, r, weit) {
  for (const s of [1, -1]) { const m = [s * A0.m[0], A0.m[1], A0.m[2]], q = sub(m, o), t = punkt(q, r); if (t > 0 && t < weit && punkt(q, q) - t * t < (A0.r * 0.98) ** 2 && punkt(q, q) > (A0.r * 0.98) ** 2) return false; }
  const gesehen = new Set();
  for (let t = 0; t < weit; t += ZE * 0.5) for (const id of raster.get(schl(zi(o[0] + r[0] * t), zi(o[1] + r[1] * t), zi(o[2] + r[2] * t))) || []) { if (gesehen.has(id)) continue; gesehen.add(id); const d = schnitt(o, r, id); if (d > 1e-5 && d < weit) return false; }
  return true;
}
const RI = Array.from({ length: 72 }, (_, i) => { const u = (i + 0.5) / 72, w = i * 2.399963; return [Math.sqrt(u) * Math.cos(w), Math.sqrt(u) * Math.sin(w), Math.sqrt(1 - u)]; });
const offen = P.map((p, i) => { const N = NO[i], a = norm(kreuz(Math.abs(N[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0], N)), b = kreuz(N, a), o = p.map((v, k) => v + N[k] * 2e-4); let z = 0; for (const r of RI) if (frei(o, [0, 1, 2].map((k) => a[k] * r[0] + b[k] * r[1] + N[k] * r[2]), 0.045)) z++; return z / RI.length; });

// ---- Landmarken (bleiben auf jeder Stufe erhalten) ----
const suche = (fn, wo = () => true) => { let best = -1, w = -1e9; for (let i = 0; i < n - WIMPER.length; i++) if (wo(P[i], i)) { const v = fn(P[i], i); if (v > w) { w = v; best = i; } } return best; };
const mitte = (p) => p[0] === 0, spitze = suche((p) => p[2], (p, i) => mitte(p) && naseS[i] > 0.2);
const lipM = [...Array(n).keys()].filter((i) => mitte(P[i]) && lippe[i] > 0.15 && offen[i] > 0.12), yS = P[spitze][1];
const lm = {
  spitze, wurzel: suche((p) => -p[2], (p, i) => mitte(p) && p[2] > 0.03 && p[1] > yS + 0.01 && p[1] < 0.012 && offen[i] > 0.3),
  basis: suche((p) => -p[2] - 2 * Math.abs(p[1] - (yS - 0.007)), (p, i) => mitte(p) && p[2] > 0.03 && p[1] < yS && p[1] > yS - 0.012 && offen[i] > 0.1 && lippe[i] < 0.3),
  fluegel: suche((p) => p[0], (p, i) => naseS[i] > 0.35 && p[1] < yS + 0.006 && offen[i] > 0.2),
  kinn: suche((p) => p[2] - Math.abs(p[1] + 0.066) * 0.3, (p) => mitte(p) && p[1] < -0.052 && p[1] > -0.08),
  kinnSeite: -1,
};
// (Mundspalte: größter Abstand benachbarter Lippenecken der Mitte in der Tiefe; tiefster sichtbarer Punkt)
lm.spalte = suche((p) => -p[2], (p, i) => lipM.includes(i));
lm.winkel = suche((p) => p[0] - 0.4 * Math.abs(p[1] - P[lm.spalte][1]), (p, i) => lippe[i] > 0.1 && offen[i] > 0.15 && Math.abs(p[1] - P[lm.spalte][1]) < 0.004);
lm.kinnSeite = suche((p) => -Math.hypot(p[0] - 0.014, p[1] - P[lm.kinn][1], (p[2] - P[lm.kinn][2]) * 0.3), (p) => p[2] > 0.03);
lm.lid = suche((p, i) => laenge(DIFF.lid.d[i]), (p, i) => i < n - WIMPER.length);

// ---- Vereinfachung (Quadriken, Zusammenziehen auf vorhandene Ecken) ----
const wichtig = P.map((p, i) => {
  const [x, y, z] = p, au = Math.hypot(x - A0.m[0], y - A0.m[1]) / 0.012;
  let w = z > -0.002 && y < 0.03 && y > -0.075 ? 1 : 0.12;
  if (y > 0.028 || (z < 0 && ohr[i] < 0.1)) w = 0.05;
  if (ohr[i] > 0.1) w = 0.35;
  if (z > 0.02) { w += 16 * Math.exp(-au * au) + 5 * Math.min(1, lippe[i] * 1.5) + 2.5 * naseS[i]; }
  if (z > 0.02) w += 10 * Math.exp(-((Math.hypot(x - P[lm.winkel][0], y - P[lm.winkel][1]) / 0.006) ** 2));      // Mundwinkel
  if (z > 0.03 && x < 0.017 && y < P[lm.basis][1] + 0.001 && y > P[lm.spalte][1]) w += 6;                                           // Oberlippe
  if (offen[i] < 0.06) w *= 0.12;                  // (innen: Mundhöhle, Augenhöhle, Nasenloch)
  return w;
});
const fest = new Set(Object.values(lm)), nachbarn = P.map(() => new Set());
T.forEach((t, id) => t.forEach((i) => nachbarn[i].add(id)));
const lebt = T.map(() => true);
const Q = P.map(() => new Float64Array(10));
const ebene = (q, N, d, w) => { const [a, b, c] = N; [a * a, a * b, a * c, a * d, b * b, b * c, b * d, c * c, c * d, d * d].forEach((v, k) => { q[k] += v * w; }); };
const kanten = (id) => { const t = T[id]; return [[t[0], t[1]], [t[1], t[2]], [t[2], t[0]]]; };
const randK = new Map(); T.forEach((t, id) => kanten(id).forEach(([a, b]) => { const k = a < b ? a * n + b : b * n + a; randK.set(k, (randK.get(k) || 0) + 1); }));
const istRand = new Uint8Array(n); for (const [k, z] of randK) if (z === 1) { istRand[Math.floor(k / n)] = 1; istRand[k % n] = 1; }
T.forEach((t) => {
  const q = kreuz(sub(P[t[1]], P[t[0]]), sub(P[t[2]], P[t[0]])), fl = laenge(q) / 2; if (fl < 1e-14) return; const N = norm(q);
  for (const i of t) ebene(Q[i], N, -punkt(N, P[t[0]]), fl * wichtig[i]);
  [[t[0], t[1]], [t[1], t[2]], [t[2], t[0]]].forEach(([a, b]) => { if (randK.get(a < b ? a * n + b : b * n + a) !== 1) return; const e = sub(P[b], P[a]), M = norm(kreuz(e, N)), w = punkt(e, e) * 2 * Math.max(wichtig[a], wichtig[b]); ebene(Q[a], M, -punkt(M, P[a]), w); ebene(Q[b], M, -punkt(M, P[a]), w); });
});
const wert = (q, [x, y, z]) => q[0] * x * x + 2 * q[1] * x * y + 2 * q[2] * x * z + 2 * q[3] * x + q[4] * y * y + 2 * q[5] * y * z + 2 * q[6] * y + q[7] * z * z + 2 * q[8] * z + q[9];
const ring = (i) => { const r = new Set(); for (const id of nachbarn[i]) for (const j of T[id]) if (j !== i) r.add(j); return r; };
function kosten(u, v) {
  if (fest.has(u)) return Infinity;
  const gemeinsam = [...nachbarn[u]].filter((id) => T[id].includes(v)).length;
  if (istRand[u] && !(istRand[v] && gemeinsam === 1)) return Infinity;
  if (P[u][0] === 0 && P[v][0] !== 0) return Infinity;
  let beide = 0; const rv = ring(v); for (const j of ring(u)) if (rv.has(j)) beide++;
  if (beide !== gemeinsam) return Infinity;
  let form = 0;
  for (const id of nachbarn[u]) {
    const t = T[id]; if (t.includes(v)) continue;
    const a = t.map((i) => P[i]), b = t.map((i) => P[i === u ? v : i]), na = kreuz(sub(a[1], a[0]), sub(a[2], a[0])), nb = kreuz(sub(b[1], b[0]), sub(b[2], b[0])), lb = laenge(nb);
    if (lb < 1e-12 || punkt(norm(na), norm(nb)) < (wichtig[u] > 1 ? 0.5 : 0.2)) return Infinity;
    const k = Math.max(laenge(sub(b[1], b[0])), laenge(sub(b[2], b[1])), laenge(sub(b[0], b[2]))); form = Math.max(form, (k * k) / lb);
  }
  if (form > 14) return Infinity;
  const e = sub(P[u], P[v]), q = new Float64Array(10); for (let k = 0; k < 10; k++) q[k] = Q[u][k] + Q[v][k];
  return Math.max(0, wert(q, P[v])) + 8e-4 * wichtig[u] * punkt(e, e) ** 2 * (1 + form * 0.1) + 1e-9 * wichtig[u] * punkt(e, e);
}
let zahl = T.length; const beste = new Map(), erneuere = (u) => { let b = null, w = Infinity; for (const v of ring(u)) { const k = kosten(u, v); if (k < w) { w = k; b = v; } } if (b === null) beste.delete(u); else beste.set(u, [w, b]); };
for (let i = 0; i < n; i++) erneuere(i);
const netze = [];
for (const soll of STUFEN) {
  while (zahl > soll) {
    let u = -1, w = Infinity; for (const [i, [k]] of beste) if (k < w) { w = k; u = i; }
    if (u < 0) break;
    const v = beste.get(u)[1], um1 = new Set([...ring(u), ...ring(v)]);
    for (const id of [...nachbarn[u]]) { if (T[id].includes(v)) { lebt[id] = false; zahl--; for (const j of T[id]) nachbarn[j].delete(id); } else { T[id] = T[id].map((i) => (i === u ? v : i)); nachbarn[v].add(id); } }
    nachbarn[u].clear(); beste.delete(u); for (let k = 0; k < 10; k++) Q[v][k] += Q[u][k];
    um1.delete(u); for (const i of um1) erneuere(i);
  }
  netze.push(T.filter((_, id) => lebt[id]).map((t) => t.slice()));
}
// Reihenfolge der Ecken: die der gröbsten Stufe zuerst
const folge = [], platz = new Map(), bis = [];
for (const i of WIMPER) { platz.set(neu.get(i), folge.length); folge.push(neu.get(i)); }
for (const N of [...netze].reverse()) { for (const t of N) for (const i of t) if (!platz.has(i)) { platz.set(i, folge.length); folge.push(i); } bis.unshift(folge.length); }

// ---- Hülle des Schädels ohne Ohren: Abstand von der Mitte je Richtung (für Haar und Kopfbedeckungen) ----
const NT = 24, NP = 24, schaedelT = []; { const ids = flaechen; for (const f of ids) { const g = f.map((i) => neu.get(i)); if (g.some((i) => ohr[i] > 0.02)) continue; for (let k = 1; k < g.length - 1; k++) schaedelT.push([g[0], g[k], g[k + 1]]); } }
function huelle(D) {
  const W = D ? P.map((p, i) => p.map((v, k) => v + D[i][k])) : P, tab = [];
  const dr = schaedelT.map((t) => t.map((i) => W[i]));
  for (let i = 0; i <= NT; i++) for (let j = 0; j <= NP; j++) {
    const th = (Math.PI * i) / NT, ph = (Math.PI * j) / NP, r = [Math.max(1e-5, Math.sin(th) * Math.sin(ph)), Math.cos(th), Math.sin(th) * Math.cos(ph)]; let best = 0;
    for (const [a, b, c] of dr) { const e1 = sub(b, a), e2 = sub(c, a), h = kreuz(r, e2), d = punkt(e1, h); if (Math.abs(d) < 1e-15) continue; const s = [-a[0], -a[1], -a[2]], u = punkt(s, h) / d; if (u < -1e-6 || u > 1 + 1e-6) continue; const q = kreuz(s, e1), v = punkt(r, q) / d; if (v < -1e-6 || u + v > 1 + 1e-6) continue; const t = punkt(e2, q) / d; if (t > best) best = t; }
    tab.push(best);
  }
  // (Löcher – Ohr, Halsöffnung – waagrecht zwischen den nächsten Werten schließen, ganz unten von der Zeile darüber)
  for (let i = 0; i <= NT; i++) for (let j = 0; j <= NP; j++) {
    const k = i * (NP + 1); if (tab[k + j]) continue;
    let a = j - 1, b = j + 1; while (b <= NP && !tab[k + b]) b++;
    const l = a >= 0 ? tab[k + a] : 0, r = b <= NP ? tab[k + b] : 0; tab[k + j] = l && r ? l + (r - l) / (b - a) : l || r || tab[k + j - NP - 1];
  }
  // (Richtung Hals: nicht tiefer als der Haaransatz im Nacken; an den Seiten geglättet, dort stand das Ohr)
  for (let i = 0; i <= NT; i++) for (let j = 0; j <= NP; j++) { const c = Math.cos((Math.PI * i) / NT), k = i * (NP + 1) + j; if (c < -0.1) tab[k] = Math.min(tab[k], 0.054 / -c); }
  for (let r = 0; r < 3; r++) { const a = tab.slice(); for (let i = 8; i <= 18; i++) for (let j = 9; j <= 19; j++) { const k = i * (NP + 1) + j; tab[k] = (4 * a[k] + a[k - 1] + a[k + 1] + a[k - NP - 1] + a[k + NP + 1]) / 8; } }
  return tab;
}
const HU = huelle(null);

// ---- Ausgabe ----
const b64 = (a) => Buffer.from(a.buffer, a.byteOffset, a.byteLength).toString('base64'), E5 = (v) => Math.max(-32767, Math.min(32767, Math.round(v * 2e5)));
const byte = (fn) => b64(Uint8Array.from(folge.map((i) => Math.max(0, Math.min(255, Math.round(fn(i) * 255))))));
const formen = {};
for (const [k, { d, auge: a }] of Object.entries(DIFF)) {
  const idx = [], w = []; folge.forEach((i, j) => { if (laenge(d[i]) > 4e-5) { idx.push(j); w.push(...d[i].map(E5)); } });
  formen[k] = { i: b64(Uint16Array.from(idx)), d: b64(Int16Array.from(w)), auge: a.map((v) => +v.toFixed(6)) };
  if (!['lid', 'mund', 'laecheln', 'brauen'].includes(k) && !/^(augen|nasen|mund|hoecker)/.test(k)) { const t = huelle(d).map((v, i) => E5(v - HU[i])); if (t.some((v) => Math.abs(v) > 10)) formen[k].h = b64(Int16Array.from(t)); }
}
const aus = {
  einheit: 5e-6, bis, ecken: b64(Int16Array.from(folge.flatMap((i) => P[i].map(E5)))), netze: netze.map((N) => b64(Uint16Array.from(N.flat().map((i) => platz.get(i))))),
  auge: [...A0.m, A0.r].map((v) => +v.toFixed(6)), offen: byte((i) => offen[i]), lippe: byte((i) => Math.min(1, lippe[i] * 1.6)), ohr: byte((i) => ohr[i]),
  wimper: WIMPER.map((i) => platz.get(neu.get(i))), marken: Object.fromEntries(Object.entries(lm).map(([k, i]) => [k, platz.get(i)])), huelle: { nt: NT, np: NP, r: b64(Int16Array.from(HU.map(E5))) }, formen,
};
const datei = path.resolve(path.dirname(new URL(import.meta.url).pathname), '../../public/medien/modelle/kopf-makehuman.json');
fs.writeFileSync(datei, JSON.stringify(aus));
console.log(`Hälfte: ${n} Ecken, ${flaechen.length * 2} Dreiecke → ${netze.map((N, i) => `${N.length} (${bis[i]} Ecken)`).join(', ')}; ${(fs.statSync(datei).size / 1024).toFixed(0)} kB`);
console.log(Object.entries(lm).map(([k, i]) => `${k} ${P[i].map((v) => (v * 180).toFixed(2)).join('/')}`).join('; '), '(cm bei 1,80 m)');
