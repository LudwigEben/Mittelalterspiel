// Mühlespiel (Experiment, Etappe E9): Regeln und ein einfacher, fehlbarer Gegner, ohne Bezug zur Darstellung.
// Brett: drei Quadrate ineinander, an den Seitenmitten verbunden, 24 Punkte. Punkt = ring * 8 + k; ring 0 außen,
// 2 innen; k läuft im Uhrzeigersinn von links oben (0) über oben Mitte (1) … bis links Mitte (7).
// Regeln (heutige Grundform): Abwechselnd je neun Steine setzen, dann entlang der Linien auf freie Nachbarpunkte
// ziehen; drei eigene Steine in einer Linie („Mühle“) erlauben, einen gegnerischen Stein zu nehmen (aus einer Mühle
// nur, wenn alle seine Steine in Mühlen stehen). Wer nur noch drei Steine hat, darf springen. Verloren hat, wer
// weniger als drei Steine hat oder nicht mehr ziehen kann. Nach REMIS_ZUEGE Zügen ohne Mühle endet die Partie unentschieden.
export const PUNKTE = 24, STEINE = 9, REMIS_ZUEGE = 50;

export const NACHBARN = Array.from({ length: PUNKTE }, (_, i) => {
  const r = Math.floor(i / 8), k = i % 8, n = [r * 8 + ((k + 1) % 8), r * 8 + ((k + 7) % 8)];
  if (k % 2 === 1) { if (r > 0) n.push((r - 1) * 8 + k); if (r < 2) n.push((r + 1) * 8 + k); }
  return n;
});
export const MUEHLEN = [];
for (let r = 0; r < 3; r++) for (let k = 0; k < 8; k += 2) MUEHLEN.push([r * 8 + k, r * 8 + k + 1, r * 8 + ((k + 2) % 8)]);
for (let k = 1; k < 8; k += 2) MUEHLEN.push([k, 8 + k, 16 + k]);
const MUEHLEN_VON = Array.from({ length: PUNKTE }, (_, i) => MUEHLEN.filter((m) => m.includes(i)));

// Lage eines Punkts in Brettkoordinaten (−3 … 3)
export function lage(i) {
  const s = 3 - Math.floor(i / 8), k = i % 8;
  return { x: [-1, 0, 1, 1, 1, 0, -1, -1][k] * s, y: [-1, -1, -1, 0, 1, 1, 1, 0][k] * s };
}

// feld: 0 frei, 1 Spieler, 2 Gegner; hand: noch zu setzende Steine; am: wer am Zug ist (1 | 2);
// nimmt: Wer am Zug ist, hat eine Mühle geschlossen und nimmt einen Stein; sieger: 0 offen, 1 | 2, 3 = unentschieden
export function neuePartie(beginnt = 1) {
  return { feld: new Array(PUNKTE).fill(0), hand: [0, STEINE, STEINE], am: beginnt, nimmt: false, sieger: 0, zuege: 0, ohneMuehle: 0, letzter: null };
}
export const zahl = (p, wer) => p.feld.reduce((n, v) => n + (v === wer ? 1 : 0), 0);
export const phase = (p, wer) => (p.hand[wer] > 0 ? 'setzen' : zahl(p, wer) <= 3 ? 'springen' : 'ziehen');
export const inMuehle = (feld, i, wer = feld[i]) => MUEHLEN_VON[i].some((m) => m.every((q) => feld[q] === wer));

// Mögliche Züge: { von (−1 beim Setzen), nach }
export function zuege(p, wer = p.am) {
  const aus = [], ph = phase(p, wer);
  if (ph === 'setzen') { for (let i = 0; i < PUNKTE; i++) if (!p.feld[i]) aus.push({ von: -1, nach: i }); return aus; }
  for (let i = 0; i < PUNKTE; i++) {
    if (p.feld[i] !== wer) continue;
    if (ph === 'springen') { for (let j = 0; j < PUNKTE; j++) if (!p.feld[j]) aus.push({ von: i, nach: j }); }
    else for (const j of NACHBARN[i]) if (!p.feld[j]) aus.push({ von: i, nach: j });
  }
  return aus;
}
// Steine des Gegners, die genommen werden dürfen
export function nehmbar(p, wer = p.am) {
  const gegner = 3 - wer, alle = [], frei = [];
  for (let i = 0; i < PUNKTE; i++) if (p.feld[i] === gegner) { alle.push(i); if (!inMuehle(p.feld, i)) frei.push(i); }
  return frei.length ? frei : alle;
}
function pruefeEnde(p) {
  for (const wer of [1, 2]) {
    if (p.hand[wer] === 0 && zahl(p, wer) < 3) { p.sieger = 3 - wer; return; }
  }
  if (!p.nimmt && p.hand[p.am] === 0 && !zuege(p, p.am).length) { p.sieger = 3 - p.am; return; }
  if (p.ohneMuehle >= REMIS_ZUEGE) p.sieger = 3;
}
// Zug ausführen. Rückgabe: 'muehle' (der Ziehende nimmt nun einen Stein), 'ok' oder null (unzulässig)
export function ziehe(p, zug) {
  if (p.sieger || p.nimmt) return null;
  const wer = p.am;
  if (!zuege(p, wer).some((q) => q.von === zug.von && q.nach === zug.nach)) return null;
  if (zug.von < 0) p.hand[wer]--; else p.feld[zug.von] = 0;
  p.feld[zug.nach] = wer; p.zuege++; p.letzter = { wer, von: zug.von, nach: zug.nach, genommen: -1 };
  if (inMuehle(p.feld, zug.nach)) { p.nimmt = true; p.ohneMuehle = 0; return 'muehle'; }
  p.ohneMuehle++; p.am = 3 - wer;
  pruefeEnde(p);
  return 'ok';
}
// Stein nehmen (nach einer Mühle). Rückgabe true, wenn zulässig
export function nimm(p, i) {
  if (p.sieger || !p.nimmt || !nehmbar(p).includes(i)) return false;
  p.feld[i] = 0; p.nimmt = false; if (p.letzter) p.letzter.genommen = i;
  p.am = 3 - p.am;
  pruefeEnde(p);
  return true;
}

// --- Gegner: einfach und fehlbar ---
// Schließt der Zug eine Mühle für „wer“?
function schliesst(p, zug, wer) {
  const f = p.feld, alt = zug.von >= 0 ? f[zug.von] : 0;
  if (zug.von >= 0) f[zug.von] = 0;
  f[zug.nach] = wer;
  const ja = inMuehle(f, zug.nach, wer);
  f[zug.nach] = 0; if (zug.von >= 0) f[zug.von] = alt;
  return ja;
}
// Punkte, auf denen der Gegner von „wer“ mit seinem nächsten Zug eine Mühle schließen könnte
function drohungen(p, wer) {
  const gegner = 3 - wer, aus = new Set();
  for (const z of zuege(p, gegner)) if (schliesst(p, z, gegner)) aus.add(z.nach);
  return aus;
}
// rnd: Zufall 0 … 1; fehler: Anteil der Züge, bei denen er nicht hinsieht (zieht dann beliebig)
export function waehleZug(p, rnd = Math.random, fehler = 0.2) {
  const wer = p.am, liste = zuege(p, wer);
  if (!liste.length) return null;
  const zufall = () => liste[Math.floor(rnd() * liste.length)];
  if (rnd() < fehler) return zufall();
  const muehle = liste.filter((z) => schliesst(p, z, wer));
  if (muehle.length) return muehle[Math.floor(rnd() * muehle.length)];
  const droht = drohungen(p, wer), sperre = liste.filter((z) => droht.has(z.nach));
  if (sperre.length) return sperre[Math.floor(rnd() * sperre.length)];
  // sonst: Züge bevorzugen, die zwei eigene Steine in eine Linie mit freiem dritten Punkt bringen, und keine eigene
  // Sperre aufgeben; unter gleich guten entscheidet der Zufall
  let beste = [], wert = -Infinity;
  for (const z of liste) {
    let w = rnd() * 0.6;
    const f = p.feld, alt = z.von >= 0 ? f[z.von] : 0;
    if (z.von >= 0) f[z.von] = 0;
    f[z.nach] = wer;
    for (const m of MUEHLEN_VON[z.nach]) { const eigene = m.filter((q) => f[q] === wer).length, leer = m.filter((q) => !f[q]).length; if (eigene === 2 && leer === 1) w += 1; }
    w += NACHBARN[z.nach].length * 0.15;
    f[z.nach] = 0; if (z.von >= 0) f[z.von] = alt;
    if (z.von >= 0 && droht.has(z.von)) w -= 2;
    if (w > wert + 1e-9) { wert = w; beste = [z]; } else if (Math.abs(w - wert) <= 1e-9) beste.push(z);
  }
  return beste[Math.floor(rnd() * beste.length)];
}
// Welchen Stein nimmt er? Am liebsten einen, der dem Spieler eine Mühle vorbereitet
export function waehleNehmen(p, rnd = Math.random, fehler = 0.2) {
  const liste = nehmbar(p), gegner = 3 - p.am;
  if (!liste.length) return -1;
  if (rnd() < fehler) return liste[Math.floor(rnd() * liste.length)];
  let beste = [], wert = -1;
  for (const i of liste) {
    let w = 0;
    for (const m of MUEHLEN_VON[i]) { const seine = m.filter((q) => p.feld[q] === gegner).length, leer = m.filter((q) => !p.feld[q]).length; if (seine === 2 && leer === 1) w += 2; else if (seine === 3) w += 1; }
    if (w > wert) { wert = w; beste = [i]; } else if (w === wert) beste.push(i);
  }
  return beste[Math.floor(rnd() * beste.length)];
}
