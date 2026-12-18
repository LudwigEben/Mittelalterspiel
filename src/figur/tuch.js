// Stoff in Bewegung (Experiment, Etappe F6): Mantel und Rocksaum als Gitter aus Massepunkten (Verlet-Verfahren).
// Die Punkte leben im Weltraum: Bewegt sich der Körper, bleiben sie zurück und holen auf (Trägheit je Stelle, der Saum
// später als die Schulter). Oben sind sie am Körper befestigt (Schultern bzw. Hüfte). Je Teilschritt wirken Schwerkraft,
// Luftwiderstand gegen die Luft (Wind mit Böen; drinnen kein Wind), dann Abstandsbedingungen (Längs-, Quer-, Schräg-
// und Biegefedern) und Kollision mit Rumpf, Beinen, Armen, Boden und – im Sattel und beim Auf- und Absteigen – mit dem
// Rücken des Pferdes (Querschnitt aus dem Pferdemodell). Sichtbar bleiben die vorhandenen Netze: Ihre Ecken folgen dem
// Gitter (Zwischenwerte), die feinen Falten der Ruheform bleiben erhalten. Feste Teilschritte, höchstens drei je Bild;
// die befestigten Punkte rücken über die Teilschritte eines Bildes gleichmäßig zur neuen Lage des Ankers vor (sonst
// sprängen sie bei 30 Bildern je Sekunde im ersten Teilschritt um die ganze Bewegung, und die Federn machten daraus
// einen Stoß, der den Mantel im Galopp nach vorn schlüge). Nach einem Sprung der Figur (Laden, Versetzen) beginnt das
// Tuch in Ruhe neu.
import * as THREE from 'three';
import { CONFIG } from '../config.js';
import { hyp, hyp3 } from '../kern/mathe.js';

const klemme = (v, a, b) => Math.max(a, Math.min(b, v));
const mische = (a, b, t) => a + (b - a) * t;
const V = () => new THREE.Vector3();

// Punkt auf einer Röhre aus Ringen (wie rohr in gestalt.js, ohne Falten) bei Winkel a und Höhe y
function roehre(ringe, a, y, aus) {
  let i = 0;
  while (i < ringe.length - 2 && !(y <= ringe[i].y && y >= ringe[i + 1].y)) i++;
  const p = ringe[i], q = ringe[i + 1], t = klemme((p.y - y) / (p.y - q.y || 1), 0, 1);
  const rx = mische(p.rx, q.rx, t), rz = mische(p.rz ?? p.rx, q.rz ?? q.rx, t), x = mische(p.x || 0, q.x || 0, t), z = mische(p.z || 0, q.z || 0, t);
  return aus.set(x + Math.sin(a) * rx, y, z + Math.cos(a) * rz);
}

// Ein Tuch: Gitter nx × ny (Spalten um den Körper, Zeilen von oben nach unten); die obersten fest Zeilen hängen am
// Anker (Object3D, dessen Raum auch der des sichtbaren Netzes ist). quelle: { ringe, a0, a1, yOben, yUnten, ring
// (geschlossen) }; ziel: { geo, start, anzahl } Ecken des sichtbaren Netzes, die dem Gitter folgen.
// Der Ring des Rocksaums ist wie ein Waffenrock zum Reiten vorn und hinten geschlitzt: Seine Spalten liegen um eine
// halbe Spalte versetzt (keine auf der Mitte), und die Querfedern zwischen linker und rechter Hälfte wirken nur zu Fuß.
// Am Pferd (Aufsitzen, Reiten, Absteigen) fällt so jede Hälfte an ihrer Seite herab; das sichtbare Netz bleibt
// geschlossen.
function baueGitter({ nx, ny, fest, quelle, anker }) {
  const ring = !!quelle.ring, n = nx * ny, P = new Float32Array(n * 3), A = new Float32Array(n * 3), R = new Float32Array(n * 3);
  const v = V();
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
    const u = ring ? (i + 0.5) / nx : i / (nx - 1), a = mische(quelle.a0, quelle.a1, u), y = mische(quelle.yOben, quelle.yUnten, j / (ny - 1));
    roehre(quelle.ringe, a, y, v);
    const k = (j * nx + i) * 3; R[k] = v.x; R[k + 1] = v.y; R[k + 2] = v.z;
  }
  // Federn: [a, b, Ruhelänge, Steifigkeit, nur Zug]. Beim offenen Tuch (Mantel) wehrt die Querbiegung (über zwei
  // Spalten) nur Dehnung ab: Stauchen darf sie, sonst wirkte sie wie die Strebe eines Schirms, und der Saum spannte
  // sich auf der Kruppe des Pferdes zu einem Zelt, statt sich in Falten über die Flanken zu legen; die Längsbiegung
  // bleibt beidseitig (ohne sie flatterte der Mantel im Galopp über die Grenze). Der geschlossene Ring des Rocksaums
  // behält die Querbiegung in beide Richtungen (sonst fiele er unter dem Reiter in sich zusammen), seine Längsbiegung
  // (Hüfte bis Saum) wehrt nur Dehnung ab, damit sich der Rock im Sattel und im Sitzen im Schoß stauchen kann.
  const federn = [];
  const idx = (i, j) => j * nx + ((i % nx) + nx) % nx;
  const dist = (a, b) => hyp3(R[a * 3] - R[b * 3], R[a * 3 + 1] - R[b * 3 + 1], R[a * 3 + 2] - R[b * 3 + 2]);
  // (letzter Wert: Feder über den Schlitz vorn oder hinten; sie wirkt nur, solange der Schlitz geschlossen ist)
  const feder = (a, b, s, zug = false, schlitz = false) => federn.push([a, b, dist(a, b), s, zug, schlitz]);
  // (Ring: Hälfte einer Spalte; Querfedern zwischen den Hälften liegen über dem Schlitz)
  const haelfte = (i) => ((((i % nx) + nx) % nx) < nx / 2 ? 0 : 1), ueber = (i, i2) => ring && haelfte(i) !== haelfte(i2);
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
    const randI = !ring && i === nx - 1;
    if (!randI) feder(idx(i, j), idx(i + 1, j), 1, false, ueber(i, i + 1));
    if (j < ny - 1) feder(idx(i, j), idx(i, j + 1), 1);
    if (j < ny - 1 && !randI) { feder(idx(i, j), idx(i + 1, j + 1), 0.5, false, ueber(i, i + 1)); feder(idx(i + 1, j), idx(i, j + 1), 0.5, false, ueber(i, i + 1)); }
    if (j < ny - 2) feder(idx(i, j), idx(i, j + 2), 0.35, ring);
    if ((ring || i < nx - 2)) feder(idx(i, j), idx(i + 2, j), 0.25, !ring, ueber(i, i + 2));
  }
  // Seite jeder Spalte (Vorzeichen von x in Ruhe): Dorthin schiebt das Pferd Punkte des Rocksaums hinaus
  const seite = new Int8Array(nx), cx0 = quelle.ringe[0].x || 0;
  for (let i = 0; i < nx; i++) seite[i] = R[i * 3] - cx0 >= 0 ? 1 : -1;
  // Ruhelängen der Kanten quer (Spalte i zu i+1 in Zeile j) und längs (Zeile j zu j+1 in Spalte i), für die Falten
  const spalten = ring ? nx : nx - 1, RQ = new Float32Array(spalten * ny), RL = new Float32Array(nx * (ny - 1));
  for (let j = 0; j < ny; j++) for (let i = 0; i < spalten; i++) RQ[j * spalten + i] = dist(idx(i, j), idx(i + 1, j));
  for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx; i++) RL[j * nx + i] = dist(idx(i, j), idx(i, j + 1));
  return { nx, ny, fest, ring, n, P, A, R, federn, anker, quelle, spalten, RQ, RL, seite, G: new Float32Array(n * 3), SQ: new Float32Array(spalten * ny), SL: new Float32Array(nx * (ny - 1)) };
}

// figur: die Spielfigur (mit mantel, schultergurt, rumpf, beine, beinGruppe, arme, masse); stufe: Grafikstufe
export function erzeugeTuch(figur, stufe) {
  const C = CONFIG.figurdetail.tuch, H = figur.masse.groesse;
  const gitter = [];
  const zustand = { an: false, stufe, punkte: 0, ms: 0, schritte: 0, rest: 0, nachSprung: 0, eindringen: 0 };
  let werte = C.stufen[stufe];

  // Mantel: Gitter über den hinteren Teil des Umhangs; befestigt an Hals und Schultern
  function mantelGitter() {
    const m = figur.mantel, d = m && m.userData.tuch;
    if (!d) return null;
    const [nx, ny] = werte.mantel, ringe = d.ringe;
    const g = baueGitter({ nx, ny, fest: 2, anker: m, quelle: { ringe, a0: d.bogen[0], a1: d.bogen[1], yOben: ringe[0].y, yUnten: ringe[ringe.length - 1].y } });
    g.art = 'mantel'; g.ziel = { start: 0, anzahl: d.anzahl, ruhe: d.ruhe };
    return g;
  }
  // Rocksaum: Gitter um den äußersten Rock von der Hüfte bis zum Saum; befestigt an der Hüfte
  function saumGitter() {
    const netz = figur.rock, d = netz && netz.userData.rock;
    if (!d) return null;
    const [nx, ny] = werte.saum;
    const g = baueGitter({ nx, ny, fest: 1, anker: netz, quelle: { ringe: d.profil, a0: -Math.PI, a1: Math.PI, yOben: d.yOben, yUnten: d.yUnten, ring: true } });
    g.art = 'saum'; g.ziel = { start: d.start, anzahl: d.anzahl, ruhe: d.ruhe };
    return g;
  }
  function baue() {
    gitter.length = 0;
    werte = C.stufen[zustand.stufe];
    zustand.an = !!werte;
    if (!werte) return;
    for (const g of [mantelGitter(), saumGitter()]) if (g) { g.dreiecke = dreieckeDes(g); gitter.push(g); setzeZurueck(g); }
    zustand.punkte = gitter.reduce((s, g) => s + g.n, 0);
  }
  // Dreiecke des Netzes, die eine bewegte Ecke berühren: Nur deren Normalen werden je Bild neu berechnet (die übrigen
  // Teile des Netzes, etwa Leib und Band, bewegt das Tuch nicht)
  function dreieckeDes(g) {
    const geo = g.anker.geometry, a = g.ziel.start, b = a + g.ziel.anzahl, idx = geo.index, n = idx ? idx.count : geo.attributes.position.count, liste = [];
    const drin = (i) => i >= a && i < b;
    for (let t = 0; t + 2 < n; t += 3) {
      const i0 = idx ? idx.getX(t) : t, i1 = idx ? idx.getX(t + 1) : t + 1, i2 = idx ? idx.getX(t + 2) : t + 2;
      if (drin(i0) || drin(i1) || drin(i2)) liste.push(i0, i1, i2);
    }
    return new Uint32Array(liste);
  }

  // Lage im Weltraum aus der Ruhelage (im Raum des Ankers)
  const M4 = new THREE.Matrix4(), INV = new THREE.Matrix4(), T = V(), T2 = V();
  function setzeZurueck(g) {
    g.anker.updateWorldMatrix(true, false);
    for (let k = 0; k < g.n; k++) {
      T.set(g.R[k * 3], g.R[k * 3 + 1], g.R[k * 3 + 2]).applyMatrix4(g.anker.matrixWorld);
      g.P[k * 3] = g.A[k * 3] = T.x; g.P[k * 3 + 1] = g.A[k * 3 + 1] = T.y; g.P[k * 3 + 2] = g.A[k * 3 + 2] = T.z;
    }
    // Lage des Ankers beim letzten Teilschritt (Ausgangspunkt für die befestigten Punkte im nächsten Bild)
    g.vorher = g.anker.matrixWorld.clone();
  }

  // ---- Körper für die Kollision (Weltraum): Kapseln [a, b, r] und Ellipsenschnitte des Pferdes ----
  const kapseln = [];
  const kap = () => ({ a: V(), b: V(), r: 0 });
  for (let i = 0; i < 10; i++) kapseln.push(kap());
  let zahlKapseln = 0, pferd = null;
  const P0 = V(), P1 = V();
  function koerper(lage) {
    zahlKapseln = 0;
    const setze = (a, b, r) => { const c = kapseln[zahlKapseln++]; c.a.copy(a); c.b.copy(b); c.r = r; };
    figur.beinGruppe.updateWorldMatrix(true, true);
    for (const b of figur.beine) {
      b.ober.getWorldPosition(P0); b.unter.getWorldPosition(P1); setze(P0, P1, C.radien.oberschenkel * H);
      b.fuss.getWorldPosition(P0); setze(P1, P0, C.radien.unterschenkel * H);
    }
    for (const a of figur.arme) {
      a.schulter.getWorldPosition(P0); a.ellbogen.getWorldPosition(P1); setze(P0, P1, C.radien.arm * H);
      T.set(0, -0.15 * H, 0); a.ellbogen.localToWorld(T); setze(P1, T, C.radien.arm * H * 0.85);
    }
    // Rumpf: von der Hüfte bis unter den Hals
    figur.rumpf.updateWorldMatrix(true, false);
    P0.set(0, 0.02 * H, 0).applyMatrix4(figur.rumpf.matrixWorld); P1.set(0, 0.27 * H, -0.005 * H).applyMatrix4(figur.rumpf.matrixWorld);
    setze(P0, P1, C.radien.rumpf * H * (figur.masse.breit || 1));
    // das Pferd zählt, wenn es nahe ist (im Sattel, beim Auf- und Absteigen und daneben)
    pferd = lage.pferd || null;
    if (pferd) {
      pferd.rumpf.updateWorldMatrix(true, false);
      T.setFromMatrixPosition(pferd.rumpf.matrixWorld);
      if (T.distanceTo(P0) > C.pferdNahe) pferd = null; else INV.copy(pferd.rumpf.matrixWorld).invert();
    }
  }
  // seite (nur Rocksaum): ±1 schiebt zur Seite des Pferdes hinaus (auf gleicher Höhe), 0 senkrecht zur Ellipse
  function stossePferd(p, seite = 0) {
    let tief = 0;
    // im Raum des Pferderumpfs: Querschnitt (Ellipse) an der Stelle z, oben mit dem Sattel
    T2.copy(p).applyMatrix4(INV);
    const k = pferd.massstab, zz = T2.z / k;
    if (zz > -0.84 && zz < 0.84) {
      const q = pferd.rumpfBei(zz), sattel = zz > -0.42 && zz < 0.3 ? C.sattelHoehe : 0, rand = C.abstandPferd;
      const cy = q.y * k, rx = q.rx * k + rand, ry = q.ry * k + rand + (T2.y > cy ? sattel : 0), dx = T2.x / rx, dy = (T2.y - cy) / ry, e = dx * dx + dy * dy;
      if (e < 1) {
        tief = (1 - Math.sqrt(e)) * Math.min(rx, ry);
        if (seite) {
          // Rocksaum: seitlich an die Flanke (auf seiner eigenen Seite, solange er nicht deutlich drüben liegt)
          const sx = Math.abs(T2.x) > 0.02 ? Math.sign(T2.x) : seite;
          T2.x = sx * rx * Math.sqrt(Math.max(0, 1 - dy * dy));
        } else {
          const s = 1 / Math.sqrt(e || 1e-6);
          T2.x *= s; T2.y = cy + (T2.y - cy) * s;
        }
        p.copy(T2.applyMatrix4(pferd.rumpf.matrixWorld));
      }
    }
    return tief;
  }
  function stosseKoerper(p) {
    let tief = 0;
    for (let c = 0; c < zahlKapseln; c++) {
      const K = kapseln[c], abx = K.b.x - K.a.x, aby = K.b.y - K.a.y, abz = K.b.z - K.a.z, l2 = abx * abx + aby * aby + abz * abz || 1e-9;
      const t = klemme(((p.x - K.a.x) * abx + (p.y - K.a.y) * aby + (p.z - K.a.z) * abz) / l2, 0, 1);
      const qx = p.x - (K.a.x + abx * t), qy = p.y - (K.a.y + aby * t), qz = p.z - (K.a.z + abz * t), d = hyp3(qx, qy, qz);
      if (d < K.r && d > 1e-6) { if (K.r - d > tief) wo = c < 4 ? 'bein' : c < 8 ? 'arm' : 'rumpf'; tief = Math.max(tief, K.r - d); const s = K.r / d; p.x = K.a.x + abx * t + qx * s; p.y = K.a.y + aby * t + qy * s; p.z = K.a.z + abz * t + qz * s; }
    }
    return tief;
  }
  // Schiebt einen Punkt aus Pferd, Körper und Boden (der Körper zuletzt: Eingeklemmt zwischen Bein und Pferderücken
  // gibt das Bein den Ausschlag, damit kein Bein durch das Tuch schaut); gibt die Eindringtiefe vor dem Schieben zurück
  // (wo: zuletzt betroffener Körper, für Tests)
  let wo = '';
  function stosse(p, nurPferd, boden, seite = 0) {
    let tief = 0;
    // (bis zu vier Durchgänge, solange noch etwas verschoben wird: Zwischen zwei Körpern eingeklemmt, etwa in der
    // Sturzrolle, braucht ein Punkt mehrere; die meisten berühren nichts und sind nach einem fertig)
    for (let r = 0; r < 4; r++) {
      let t1 = 0, t2 = 0;
      if (pferd) { t1 = stossePferd(p, seite); if (t1 > tief) { tief = t1; wo = 'pferd'; } }
      if (!nurPferd) { t2 = stosseKoerper(p); tief = Math.max(tief, t2); }
      if (t1 <= 0 && t2 <= 0) break;
    }
    if (p.y < boden) { if (boden - p.y > tief) wo = 'boden'; tief = Math.max(tief, boden - p.y); p.y = boden; }
    return tief;
  }

  // ---- Teilschritt ----
  const W = V(), Q = V(), wind = V();
  let zeit = 0, akku = 0;
  const INV2 = new THREE.Matrix4(), L2 = V();
  // anteil: wie weit die befestigten Punkte in diesem Teilschritt von der Lage beim letzten Bild (g.vorher) zur
  // jetzigen Lage des Ankers vorrücken (1 = ganz)
  function teilschritt(g, h, lage, anteil) {
    const { P, A, R, n, fest, nx } = g, D = C.daempfung, saum = g.art === 'saum', zieh = C.luftwiderstand * (saum ? C.saumLuft : 1);
    if (saum) INV2.copy(g.anker.matrixWorld).invert();
    // feste Punkte: am Anker (zwischen der Lage beim letzten Bild und der jetzigen)
    for (let k = 0; k < fest * nx; k++) {
      T.set(R[k * 3], R[k * 3 + 1], R[k * 3 + 2]); T2.copy(T).applyMatrix4(g.vorher); T.applyMatrix4(g.anker.matrixWorld); T2.lerp(T, anteil);
      A[k * 3] = P[k * 3]; A[k * 3 + 1] = P[k * 3 + 1]; A[k * 3 + 2] = P[k * 3 + 2];
      P[k * 3] = T2.x; P[k * 3 + 1] = T2.y; P[k * 3 + 2] = T2.z;
    }
    // freie Punkte: Verlet mit Schwerkraft und Luftwiderstand gegen die bewegte Luft (Wind mit Böen)
    const vMax = C.windRelativMax;
    for (let k = fest * nx; k < n; k++) {
      const i = k % nx, x = P[k * 3], y = P[k * 3 + 1], z = P[k * 3 + 2];
      let vx = (x - A[k * 3]) / h, vy = (y - A[k * 3 + 1]) / h, vz = (z - A[k * 3 + 2]) / h;
      const boe = 0.65 + 0.25 * Math.sin(zeit * 1.7 + i * 0.5) + 0.18 * Math.sin(zeit * 4.3 + i * 1.3 + (k / nx) * 0.7);
      let rx = vx - wind.x * boe, ry = vy - wind.y * boe, rz = vz - wind.z * boe;
      const rl = hyp3(rx, ry, rz);
      if (rl > vMax) { const s = vMax / rl; rx *= s; ry *= s; rz *= s; }
      vx = vx * (1 - D) - zieh * rx * h; vy = vy * (1 - D) - zieh * ry * h - 9.81 * h; vz = vz * (1 - D) - zieh * rz * h;
      A[k * 3] = x; A[k * 3 + 1] = y; A[k * 3 + 2] = z;
      P[k * 3] = x + vx * h; P[k * 3 + 1] = y + vy * h; P[k * 3 + 2] = z + vz * h;
    }
    // Federn und Kollision
    const boden = lage.boden;
    for (let it = 0; it < C.iterationen; it++) {
      for (const [a, b, l, s, zug, schlitz] of g.federn) {
        if (schlitz && g.offen) continue;
        const ax = P[a * 3], ay = P[a * 3 + 1], az = P[a * 3 + 2], dx = P[b * 3] - ax, dy = P[b * 3 + 1] - ay, dz = P[b * 3 + 2] - az;
        const d = hyp3(dx, dy, dz) || 1e-9;
        if (zug && d < l) continue;
        const f = ((d - l) / d) * 0.5 * s * C.steifigkeit;
        const fa = a < fest * nx ? 0 : b < fest * nx ? 2 : 1, fb = b < fest * nx ? 0 : a < fest * nx ? 2 : 1;
        P[a * 3] += dx * f * fa; P[a * 3 + 1] += dy * f * fa; P[a * 3 + 2] += dz * f * fa;
        P[b * 3] -= dx * f * fb; P[b * 3 + 1] -= dy * f * fb; P[b * 3 + 2] -= dz * f * fb;
      }
      for (let k = fest * nx; k < n; k++) {
        Q.set(P[k * 3], P[k * 3 + 1], P[k * 3 + 2]);
        // Rocksaum: nie enger als in Ruhe (sonst schaute das darunter getragene Gewand hervor); vor der Kollision, damit
        // diese das letzte Wort hat (beim Abspringen schöbe die Regel den Saum sonst in den Rücken des Pferdes)
        if (saum) {
          L2.copy(Q).applyMatrix4(INV2);
          const cx = g.quelle.ringe[0].x || 0, cz = g.quelle.ringe[0].z || 0, rr = hyp(R[k * 3] - cx, R[k * 3 + 2] - cz) - C.saumEnger * H, r = hyp(L2.x - cx, L2.z - cz);
          if (r < rr && r > 1e-6) { L2.x = cx + (L2.x - cx) * (rr / r); L2.z = cz + (L2.z - cz) * (rr / r); Q.copy(L2.applyMatrix4(g.anker.matrixWorld)); }
        }
        stosse(Q, saum, boden, saum ? g.seite[k % nx] : 0);
        P[k * 3] = Q.x; P[k * 3 + 1] = Q.y; P[k * 3 + 2] = Q.z;
      }
    }
  }

  // ---- sichtbares Netz: Ecken folgen dem Gitter (bilinear), die Falten der Ruheform bleiben ----
  // Dynamische Falten: Ist das Gitter örtlich quer oder längs gestaucht (Kante kürzer als in Ruhe), wirft das Netz
  // dort Falten, deren Tiefe die verlorene Länge als Bogenlänge zurückgibt (Wellenlänge = gestauchte Kante / Falten je
  // Kante: Tiefe = Wellenlänge / π · √(1/Stauchung − 1)); ungestaucht (Gehen) bleibt das Tuch glatt. Die Falten wölben
  // nur nach außen (Kosinusbogen von 0 bis zur Tiefe), damit das darunter getragene Gewand nicht hervorschaut; an den
  // Gitterpunkten sind sie null, die Tiefe geht stetig über die Kanten.
  const L = V(), PI2 = Math.PI * 2, INVZ = new THREE.Matrix4();   // (eigene Matrix: INV hält beim Rechnen den Pferderumpf)
  function faltenTiefe(stauchung, ruhe, je) {
    const st = Math.max(C.falten.stauchungMin, stauchung);
    return st >= 0.999 ? 0 : Math.min(C.falten.hoechst * H, (ruhe * st / je / Math.PI) * Math.sqrt(1 / st - 1));
  }
  function zeichne(g) {
    const geo = g.anker.geometry, pos = geo.attributes.position, z = g.ziel, nx = g.nx, ny = g.ny;
    g.anker.updateWorldMatrix(true, false);
    INVZ.copy(g.anker.matrixWorld).invert();
    const q = g.quelle, ru = z.ruhe, cx = q.ringe[0].x || 0, cz = q.ringe[0].z || 0;
    // Gitter im Raum des Netzes, Stauchung je Kante (1 = Ruhe oder gedehnt)
    const { G, SQ, SL, RQ, RL, spalten } = g, F = C.falten;
    for (let k = 0; k < g.n; k++) { L.set(g.P[k * 3], g.P[k * 3 + 1], g.P[k * 3 + 2]).applyMatrix4(INVZ); G[k * 3] = L.x; G[k * 3 + 1] = L.y; G[k * 3 + 2] = L.z; }
    const kante = (a, b) => hyp3(G[a * 3] - G[b * 3], G[a * 3 + 1] - G[b * 3 + 1], G[a * 3 + 2] - G[b * 3 + 2]);
    for (let j = 0; j < ny; j++) for (let i = 0; i < spalten; i++) SQ[j * spalten + i] = Math.min(1, kante(j * nx + i, j * nx + (i + 1) % nx) / (RQ[j * spalten + i] || 1e-6));
    for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx; i++) SL[j * nx + i] = Math.min(1, kante(j * nx + i, (j + 1) * nx + i) / (RL[j * nx + i] || 1e-6));
    for (let k = 0; k < z.anzahl; k++) {
      const ox = ru[k * 3], oy = ru[k * 3 + 1], oz = ru[k * 3 + 2];
      // Lage im Gitter: Winkel um die Achse, Höhe zwischen oben und unten
      let a = Math.atan2(ox - (q.ringe[0].x || 0), oz - (q.ringe[0].z || 0));
      let u;
      if (g.ring) { u = (((a - q.a0) / (q.a1 - q.a0)) % 1 + 1) % 1 * nx - 0.5; if (u < 0) u += nx; }   // (Spalten um eine halbe versetzt)
      else { if (a < 0) a += Math.PI * 2; u = klemme((a - q.a0) / (q.a1 - q.a0), 0, 1) * (nx - 1); }
      const v = klemme((q.yOben - oy) / (q.yOben - q.yUnten), 0, 1) * (ny - 1);
      const i0 = Math.floor(u), j0 = Math.min(ny - 2, Math.floor(v)), fu = u - i0, fv = v - j0;
      const i1 = g.ring ? (i0 + 1) % nx : Math.min(nx - 1, i0 + 1), ia = g.ring ? i0 % nx : Math.min(nx - 1, i0);
      const w = [[ia, j0, (1 - fu) * (1 - fv)], [i1, j0, fu * (1 - fv)], [ia, j0 + 1, (1 - fu) * fv], [i1, j0 + 1, fu * fv]];
      let px = 0, py = 0, pz = 0, rx = 0, ry = 0, rz = 0;
      for (const [i, j, f] of w) { const kk = (j * nx + i) * 3; px += g.P[kk] * f; py += g.P[kk + 1] * f; pz += g.P[kk + 2] * f; rx += g.R[kk] * f; ry += g.R[kk + 1] * f; rz += g.R[kk + 2] * f; }
      // Gitterlage in den Raum des Netzes, dazu die feine Form der Ruhelage (Abstand zur Gitterfläche in Ruhe)
      L.set(px, py, pz).applyMatrix4(INVZ);
      let x = L.x + (ox - rx), y = L.y + (oy - ry), zz = L.z + (oz - rz);
      // dynamische Falten (quer: Wellen um den Körper; längs: Wellen von oben nach unten), nach außen
      const sp = Math.min(ia, spalten - 1);
      const tq = faltenTiefe(mische(SQ[j0 * spalten + sp], SQ[(j0 + 1) * spalten + sp], fv), mische(RQ[j0 * spalten + sp], RQ[(j0 + 1) * spalten + sp], fv), F.jeKante);
      const tl = faltenTiefe(mische(SL[j0 * nx + ia], SL[j0 * nx + i1], fu), mische(RL[j0 * nx + ia], RL[j0 * nx + i1], fu), F.jeKante);
      const falte = tq * 0.5 * (1 - Math.cos(PI2 * F.jeKante * u)) + tl * 0.5 * (1 - Math.cos(PI2 * F.jeKante * v));
      if (falte !== 0) { const ax = x - cx, az = zz - cz, al = hyp(ax, az) || 1; x += (ax / al) * falte; zz += (az / al) * falte; }
      pos.setXYZ(z.start + k, x, y, zz);
    }
    pos.needsUpdate = true;
    normalen(g, z.start, z.start + z.anzahl);
    geo.computeBoundingSphere();
  }
  // Normalen der bewegten Ecken a … b−1 aus den Dreiecken, die sie berühren (wie computeVertexNormals: Summe der
  // Flächennormalen, dann normiert)
  function normalen(g, a, b) {
    const geo = g.anker.geometry, p = geo.attributes.position.array, na = geo.attributes.normal, nr = na.array, D = g.dreiecke;
    nr.fill(0, a * 3, b * 3);
    for (let t = 0; t < D.length; t += 3) {
      const A = D[t], B = D[t + 1], Cc = D[t + 2], i0 = A * 3, i1 = B * 3, i2 = Cc * 3;
      const ux = p[i1] - p[i0], uy = p[i1 + 1] - p[i0 + 1], uz = p[i1 + 2] - p[i0 + 2], vx = p[i2] - p[i0], vy = p[i2 + 1] - p[i0 + 1], vz = p[i2 + 2] - p[i0 + 2];
      const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
      if (A >= a && A < b) { nr[i0] += nx; nr[i0 + 1] += ny; nr[i0 + 2] += nz; }
      if (B >= a && B < b) { nr[i1] += nx; nr[i1 + 1] += ny; nr[i1 + 2] += nz; }
      if (Cc >= a && Cc < b) { nr[i2] += nx; nr[i2 + 1] += ny; nr[i2 + 2] += nz; }
    }
    for (let k = a * 3; k < b * 3; k += 3) { const l = hyp3(nr[k], nr[k + 1], nr[k + 2]) || 1; nr[k] /= l; nr[k + 1] /= l; nr[k + 2] /= l; }
    na.needsUpdate = true;
  }

  // dt: Zeit seit dem letzten Bild; lage: { reitet, pferd (Modell oder null), drinnen, windStaerke, windRichtung, boden,
  // amPferd (Aufsitzen, Reiten, Absteigen: der Schlitz des Rocksaums ist offen) }
  function schritt(dt, lage) {
    if (!zustand.an || !gitter.length) return;
    const t0 = performance.now();
    zeit += dt;
    const staerke = lage.drinnen ? 0 : lage.windStaerke || 0;
    wind.set(Math.sin(lage.windRichtung || 0), 0, Math.cos(lage.windRichtung || 0)).multiplyScalar(staerke * C.windTempo);
    // feste Teilschritte; was über die Höchstzahl hinausgeht, wird nicht gerechnet (weg)
    const h = 1 / werte.rate;
    akku += Math.max(0, Math.min(dt, 0.25));
    let schritte = Math.floor(akku / h + 1e-6), weg = 0;
    if (schritte > C.hoechstSchritte) { weg = (schritte - C.hoechstSchritte) * h; schritte = C.hoechstSchritte; }
    akku = Math.max(0, akku - schritte * h - weg);
    koerper(lage);
    for (const g of gitter) {
      g.offen = g.ring && !!lage.amPferd;
      // Sprung der Figur (Laden, Versetzen, Auf- und Absteigen in einem Satz): in Ruhe neu beginnen
      g.anker.updateWorldMatrix(true, false);
      T.setFromMatrixPosition(g.anker.matrixWorld); T2.setFromMatrixPosition(g.vorher);
      if (T.distanceTo(T2) > C.sprungAb) { setzeZurueck(g); zustand.nachSprung++; }
      if (!schritte) continue;
      // Rückstand (sehr langes Bild): den nicht gerechneten Teil der Ankerbewegung macht das Tuch starr mit
      if (weg > 0) {
        T.sub(T2).multiplyScalar(weg / (weg + schritte * h));
        for (let k = 0; k < g.n * 3; k += 3) { g.P[k] += T.x; g.P[k + 1] += T.y; g.P[k + 2] += T.z; g.A[k] += T.x; g.A[k + 1] += T.y; g.A[k + 2] += T.z; }
        g.vorher.elements[12] += T.x; g.vorher.elements[13] += T.y; g.vorher.elements[14] += T.z;
      }
      for (let i = 1; i <= schritte; i++) teilschritt(g, h, lage, i / schritte);
      g.vorher.copy(g.anker.matrixWorld);
      zeichne(g);
    }
    zustand.schritte += schritte;
    zustand.ms = zustand.ms * 0.9 + (performance.now() - t0) * 0.1;
  }
  function setzeStufe(name) { if (name === zustand.stufe) return; zustand.stufe = name; baue(); }
  // Für Tests: größte Eindringtiefe der Gitterpunkte in Körper, Pferd und Boden (ohne zu schieben)
  function pruefe(lage) {
    koerper(lage);
    let tief = 0;
    for (const g of gitter) for (let k = g.fest * g.nx; k < g.n; k++) { Q.set(g.P[k * 3], g.P[k * 3 + 1], g.P[k * 3 + 2]); const t = stosse(Q, g.art === 'saum', lage.boden, g.art === 'saum' ? g.seite[k % g.nx] : 0); if (t > tief) { tief = t; zustand.eindringen = { tief: t, wo, art: g.art, k }; } }
    return tief;
  }
  baue();
  return { zustand, gitter, schritt, setzeStufe, zuruecksetzen: () => gitter.forEach(setzeZurueck), pruefe };
}
