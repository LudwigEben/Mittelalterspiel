// Kopf aus den frei lizenzierten Grunddaten von MakeHuman (CC0 1.0) für den Vergleich in der Figurenwerkstatt.
// Aufruf: node werkzeuge/werkstatt/freier-kopf.mjs <Ordner makehuman/data>
// Liest base.obj und Formziele (*.target), schneidet Kopf und Hals aus und schreibt public/medien/modelle/kopf-makehuman.json.
// Angaben als Anteil der Körpergröße × 100000 (ganze Zahlen), Ursprung wie beim Kopf der Spielfigur (Augen knapp über 0).
import fs from 'node:fs';
import path from 'node:path';

const [quelle] = process.argv.slice(2);
const V = [], gruppen = {};
let g = null;
for (const z of fs.readFileSync(path.join(quelle, '3dobjs/base.obj'), 'utf8').split('\n')) {
  const t = z.trim().split(/\s+/);
  if (t[0] === 'v') V.push(t.slice(1, 4).map(Number));
  else if (t[0] === 'g') g = gruppen[t[1]] || (gruppen[t[1]] = []);
  else if (t[0] === 'f') g.push(t.slice(1).map((q) => parseInt(q, 10) - 1));
}
const ziel = (name) => {
  const m = new Map();
  for (const z of fs.readFileSync(path.join(quelle, 'targets', `${name}.target`), 'utf8').split('\n')) {
    if (!z || z[0] === '#') continue;
    const [i, x, y, w] = z.trim().split(/\s+/).map(Number); if (Number.isFinite(w)) m.set(i, [x, y, w]);
  }
  return m;
};
for (const n of ['macrodetails/caucasian-male-young', 'macrodetails/universal-male-young-averagemuscle-averageweight']) for (const [i, d] of ziel(n)) if (V[i]) for (let k = 0; k < 3; k++) V[i][k] += d[k];

const grenzen = (liste) => { const a = [1e9, 1e9, 1e9], b = [-1e9, -1e9, -1e9]; for (const f of liste) for (const i of f) for (let k = 0; k < 3; k++) { a[k] = Math.min(a[k], V[i][k]); b[k] = Math.max(b[k], V[i][k]); } return [a, b]; };
const [ka, kb] = grenzen(gruppen.body), H = kb[1] - ka[1];
const auge = (n) => { const [a, b] = grenzen(gruppen[n]); return { m: [0, 1, 2].map((k) => (a[k] + b[k]) / 2), r: (b[1] - a[1]) / 2 }; };
const L = auge('helper-l-eye'), R = auge('helper-r-eye');
const Y0 = (L.m[1] + R.m[1]) / 2 - 0.0014 * H, Z0 = (L.m[2] + L.r) - 0.0535 * H;    // Ursprung des Kopfes
const um = (p) => [p[0] / H, (p[1] - Y0) / H, (p[2] - Z0) / H], zahl = (v) => Math.round(v * 1e5);

const flaechen = gruppen.body.filter((f) => f.every((i) => { const p = um(V[i]); return p[1] > -0.118 - 0.3 * Math.max(0, p[2]) && Math.abs(p[0]) < (p[1] < -0.07 ? 0.04 : 0.06); }));
const neu = new Map(), alt = [];
for (const f of flaechen) for (const i of f) if (!neu.has(i)) { neu.set(i, alt.length); alt.push(i); }
const idx = [];
for (const f of flaechen) for (let k = 1; k < f.length - 1; k++) idx.push(neu.get(f[0]), neu.get(f[k]), neu.get(f[k + 1]));
const pos = alt.flatMap((i) => um(V[i]).map(zahl));
// Lippen: Ecken, die von den Formzielen für das Lippenvolumen bewegt werden (Anteil 0 … 9)
const lippen = {};
for (const n of ['mouth/mouth-upperlip-volume-incr', 'mouth/mouth-lowerlip-volume-incr']) {
  const m = ziel(n), gr = Math.max(...[...m.values()].map((d) => Math.hypot(...d)));
  for (const [i, d] of m) if (neu.has(i)) { const w = Math.round(9 * Math.min(1, (Math.hypot(...d) / gr) * 1.6)); if (w) lippen[neu.get(i)] = Math.max(lippen[neu.get(i)] || 0, w); }
}
// Regungen: [Ecke, dx, dy, dz, …]
const E = 'expression/units/caucasian/';
const REGUNG = { lid: ['eye-left-closure', 'eye-right-closure'], mund: ['mouth-open'], laecheln: ['mouth-corner-puller'], brauen: ['eyebrows-left-up', 'eyebrows-right-up'], brauenTief: ['eyebrows-left-down', 'eyebrows-right-down'] };
const regungen = {};
for (const [k, namen] of Object.entries(REGUNG)) {
  const liste = regungen[k] = [];
  for (const n of namen) for (const [i, d] of ziel(E + n)) if (neu.has(i) && Math.hypot(...d) > 1e-4) liste.push(neu.get(i), ...d.map((v) => zahl(v / H)));
}
const aus = { einheit: 1e-5, augen: [L, R].map((a) => [...um(a.m).map(zahl), zahl(a.r / H)]), ecken: pos, dreiecke: idx, lippen: Object.entries(lippen).map(([i, w]) => [Number(i), w]).flat(), regungen };
const datei = path.resolve(path.dirname(new URL(import.meta.url).pathname), '../../public/medien/modelle/kopf-makehuman.json');
fs.writeFileSync(datei, JSON.stringify(aus));
const b = [0, 1, 2].map((k) => { const w = alt.map((i) => um(V[i])[k]); return `${Math.min(...w).toFixed(3)}…${Math.max(...w).toFixed(3)}`; });
console.log(`${alt.length} Ecken, ${idx.length / 3} Dreiecke, ${(fs.statSync(datei).size / 1024).toFixed(0)} kB; Maße ${b.join(' | ')}; Augen ${JSON.stringify(aus.augen)}; Lippen ${Object.keys(lippen).length}; ${Object.entries(regungen).map(([k, v]) => `${k} ${v.length / 4}`).join(', ')}`);
