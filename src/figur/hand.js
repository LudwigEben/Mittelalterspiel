// Hände mit Fingern (Experiment, Etappe F3).
// Jede Hand besteht aus der Handfläche (mit Daumenballen und Knöcheln), dem Daumen (zwei Glieder) und vier Fingern
// (je drei Glieder mit Kuppe und Nagel). Die Glieder sind starre, gerundete Röhren; ihre Lage folgt aus Gelenkwinkeln.
// Eine Haltung (offen, Faust, hohl, Zügelgriff) wird für den gehaltenen Gegenstand gelöst: Das Handgelenk legt die
// Handfläche an den Griff, dann beugt sich jeder Finger Gelenk für Gelenk, bis das Glied den Griff berührt; zuletzt
// liegt die Kuppe an seiner Oberfläche. Der Griff ist ein Zylinder längs der Griffachse z durch den Haltepunkt
// (Durchmesser und Versatz aus HALTEN). Die Hand bleibt Teil des Unterarmnetzes (kein eigener Zeichenaufruf): Nur
// während eines Wechsels (etwa 0,15 s) schreibt die CPU die neuen Lagen der Ecken in dessen Puffer.
// Längen nach der Recherche (experiment/notizen/figur-recherche.md): Fingerlängen ab der Fingerfalte 63,9 / 70,7 /
// 65,5 / 53,3 mm, Daumen 49,5 mm, dazu rund 8 mm bis zur Mitte des Grundgelenks; Glieder 1 : 0,62 : 0,47
// (ungeprüft), umgerechnet auf die Körpergröße (Bezug 1,75 m). Alle Maße als Anteile der Körpergröße H.
import * as THREE from 'three';
import { CONFIG } from '../config.js';
import { hyp, hyp3 } from '../kern/mathe.js';
import { rohr, fuege, forme, HAUT_UV } from './gestalt.js';

const weich = (t) => { const x = Math.max(0, Math.min(1, t)); return x * x * (3 - 2 * x); };
const klemme = (v, a, b) => Math.max(a, Math.min(b, v));
export const HANDFORMEN = ['offen', 'faust', 'hohl', 'zuegel', 'zeigen'];
// Finger: Querlage z, Länge der Handfläche bis zum Grundgelenk, Länge ab Grundgelenk, Halbmesser, Spreizung (offen),
// Beugung der entspannten Hand
const FINGER = [
  { z: 0.0165, lp: 0.0455, l: (63.9 + 8) / 1750, t: 0.0047, spreiz: 0.05, offen: [0.22, 0.38, 0.2] },
  { z: 0.0055, lp: 0.0475, l: (70.7 + 8) / 1750, t: 0.0049, spreiz: 0.015, offen: [0.27, 0.44, 0.22] },
  { z: -0.0055, lp: 0.0458, l: (65.5 + 8) / 1750, t: 0.0047, spreiz: -0.025, offen: [0.32, 0.5, 0.24] },
  { z: -0.0162, lp: 0.0425, l: (53.3 + 8) / 1750, t: 0.0042, spreiz: -0.07, offen: [0.38, 0.55, 0.26] },
];
const GLIED = [1 / 2.09, 0.62 / 2.09, 0.47 / 2.09];
const DAUMEN = { l: [0.0176, 0.0148], t: [0.0053, 0.0049], basis: [-0.0015, -0.025, 0.024] };
const BEUGE_MAX = [1.6, 1.9, 1.35];
const HANDGELENK_Y = -0.142, PH = 0.0074, MCP_X = 0.0018;

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
// Drehung des Vektors v um die Einheitsachse a (Rodrigues)
function dreh(v, a, w, aus = V()) {
  const c = Math.cos(w), s = Math.sin(w), d = a.dot(v);
  return aus.set(v.x * c + (a.y * v.z - a.z * v.y) * s + a.x * d * (1 - c), v.y * c + (a.z * v.x - a.x * v.z) * s + a.y * d * (1 - c), v.z * c + (a.x * v.y - a.y * v.x) * s + a.z * d * (1 - c));
}
// Abstand des Punkts G (nur x, y) von der Strecke O + s·d, s ∈ [0, L]
function abstand2(O, d, L, gx, gy) {
  const dl = hyp(d.x, d.y) || 1e-9, ux = d.x / dl, uy = d.y / dl, Lxy = L * dl;
  const s = klemme((gx - O.x) * ux + (gy - O.y) * uy, 0, Lxy);
  return hyp(O.x + ux * s - gx, O.y + uy * s - gy);
}

// H: Körpergröße; m: Seite zur Körpermitte (+1: +x); stufe: Grafikstufe; haut, nagel: Farbverhältnisse zur Farbe des
// Unterarmmaterials; griff: Haltepunkt { x (zur Mitte, positiv), y } in Metern
export function erzeugeHand({ H, m, stufe, haut, nagel, griff }) {
  const C = CONFIG.figurdetail.hand, n = C.segmente[stufe] ?? 5, fein = n >= 5;
  const W = V(0, HANDGELENK_Y * H, 0);
  // ---- Teile in ihren eigenen Koordinaten (Handfläche: Ursprung im Handgelenk, x zur Handinnenseite, −y zu den
  // Fingern, z nach vorn zum Daumen; Glied: y längs, x zur Beugeseite) ----
  const teile = [];
  const handflaeche = rohr([
    { y: 0.006, rx: 0.0102, rz: 0.0121, x: -0.0004 }, { y: -0.009, rx: 0.0088, rz: 0.016, x: -0.0008, z: 0.0008 },
    { y: -0.024, rx: 0.0077, rz: 0.0208, x: 0, z: 0.0003 }, { y: -0.04, rx: 0.0069, rz: 0.0228 },
    { y: -0.0475, rx: 0.0061, rz: 0.0226 }, { y: -0.0525, rx: 0.0042, rz: 0.0205 },
  ].map((r) => ({ y: r.y * H, rx: r.rx * H, rz: r.rz * H, x: (r.x || 0) * H, z: (r.z || 0) * H })), fein ? 12 : 6, { deckelE: true });
  // Knöchel: Wölbungen auf dem Handrücken über den Grundgelenken
  forme(handflaeche, (v) => { if (v.x >= 0) return; for (const f of FINGER) v.x -= 0.0021 * H * Math.exp(-(((v.y / H + f.lp - 0.002) / 0.0045) ** 2) - (((v.z / H - f.z) / 0.005) ** 2)); });
  teile.push({ geo: handflaeche, art: 'flaeche' });
  // Daumenballen: kräftiger Strang vom Handgelenk bis in das Grundgelenk des Daumens (Figurenwerkstatt W5)
  {
    const A = V(0.0022, -0.003, 0.009), B = V(DAUMEN.basis[0] + 0.0004, DAUMEN.basis[1] - 0.0012, DAUMEN.basis[2] + 0.0006), L = A.distanceTo(B) * H;
    const b = rohr([[-0.1, 0.5], [0.12, 1], [0.45, 1.16], [0.8, 0.92], [1, 0.76], [1.12, 0.42]].map(([y, k]) => ({ y: y * L, rx: 0.0074 * H * k })), fein ? 8 : 6, { deckelA: true, deckelE: true });
    b.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), B.clone().sub(A).normalize())).translate(A.x * H, A.y * H, A.z * H);
    teile.push({ geo: b, art: 'flaeche' });
  }
  const glied = (L, t, nagelAn, wurzel = 1) => {
    // (die Enden reichen in das Nachbarglied hinein, die Gelenke bleiben voll; das Endglied läuft in die Kuppe aus)
    const ende = nagelAn ? [[L, 0.86 * t], [L + 0.45 * t, 0.42 * t]] : [[L, 0.93 * t], [L + 0.5 * t, 0.62 * t]];
    const rs = fein ? [[-0.32 * t, 0.84 * t * wurzel], [0.12 * L, t * wurzel], [0.6 * L, 0.94 * t], ...ende] : [[-0.3 * t, 0.9 * t], ...ende];   // (einfach: zwei Ringe weniger)
    const g = rohr(rs.map(([y, r]) => ({ y, rx: r })), n, { deckelA: true, deckelE: true });
    if (nagelAn) g.userData.nagel = { L, t };
    return g;
  };
  FINGER.forEach((f, k) => GLIED.forEach((a, i) => teile.push({ geo: glied(f.l * a * H, f.t * H * (1 - 0.09 * i), i === 2, i === 0 ? 1.14 : 1), art: 'finger', k, i })));
  DAUMEN.l.forEach((l, i) => teile.push({ geo: glied(l * H, DAUMEN.t[i] * H, i === 1, i === 0 ? 1.12 : 1), art: 'daumen', i }));
  // Farbe (Haut, Nagel) und Texturpunkt (weißer Punkt der Stoffkachel: Die Stoffstruktur färbt die Haut nicht)
  for (const t of teile) {
    const g = t.geo, p = g.attributes.position, c = new Float32Array(p.count * 3), uv = new Float32Array(p.count * 2), na = g.userData.nagel;
    for (let i = 0; i < p.count; i++) {
      const f = na && p.getX(i) < -0.3 * na.t && p.getY(i) > 0.5 * na.L ? nagel : haut;
      c[i * 3] = f[0]; c[i * 3 + 1] = f[1]; c[i * 3 + 2] = f[2]; uv[i * 2] = HAUT_UV[0]; uv[i * 2 + 1] = HAUT_UV[1];
    }
    g.setAttribute('color', new THREE.BufferAttribute(c, 3));
    g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  }
  const teil = [];
  for (const [j, t] of teile.entries()) for (let i = 0; i < t.geo.attributes.position.count; i++) teil.push(j);
  const geo = fuege(teile.map((t) => t.geo));
  // die linke Hand ist gespiegelt: Umlaufsinn der Dreiecke umkehren
  if (m < 0) { const ix = geo.index.array; for (let i = 0; i < ix.length; i += 3) { const s = ix[i + 1]; ix[i + 1] = ix[i + 2]; ix[i + 2] = s; } }
  const ruhe = { pos: geo.attributes.position.array.slice(), nor: geo.attributes.normal.array.slice(), teil: Uint8Array.from(teil) };
  const anzahl = ruhe.teil.length;

  // ---- Haltungen: [Handgelenk, 12 Fingerwinkel, 4 Spreizungen, Daumenrichtung (3), Daumenachse (3), 2 Daumenwinkel] ----
  const GX = griff.x, GY = griff.y;
  function offen() {
    const p = [0.06];
    for (const f of FINGER) p.push(...f.offen);
    for (const f of FINGER) p.push(f.spreiz);
    const b = V(0.45, -0.8, 0.42).normalize(), a = V().crossVectors(b, V(1, 0, 0)).normalize();
    p.push(b.x, b.y, b.z, a.x, a.y, a.z, 0.2, 0.25);
    return p;
  }
  // Rahmen der Handfläche zum Handgelenkwinkel al: Ursprung W, Achsen X (Innenseite), Y (zum Arm), Z (vorn)
  const rahmen = (al) => ({ X: V(Math.cos(al), Math.sin(al), 0), Y: V(-Math.sin(al), Math.cos(al), 0), Z: V(0, 0, 1) });
  const inWelt = (R, x, y, z, aus = V()) => aus.copy(R.X).multiplyScalar(x).addScaledVector(R.Y, y).addScaledVector(R.Z, z);
  // Beugt eine Kette Gelenk für Gelenk: Jedes Gelenk schließt sich, bis der übrige, noch gestreckte Teil des Fingers den
  // Griff (Mitte gx, gy; Halbmesser r) berührt oder die Grenze erreicht ist. So dringt kein Glied ein, und zuletzt liegt
  // die Kuppe an der Oberfläche.
  function beuge(O0, d0, a, laengen, dicken, grenzen, gx, gy, r) {
    const O = O0.clone(), d = V(), w = [];
    let Th = 0;
    for (let i = 0; i < laengen.length; i++) {
      const L = laengen[i], rest = laengen.slice(i).reduce((x, y) => x + y, 0), rr = r + Math.min(...dicken.slice(i));
      const ab = (th) => abstand2(O, dreh(d0, a, Th + th, d), rest, gx, gy);
      let th = 0;
      if (ab(0) > rr) {
        let lo = 0, hi = null;
        for (let s = 0.04; s <= grenzen[i] + 1e-9; s += 0.04) { if (ab(s) <= rr) { hi = s; break; } lo = s; }
        if (hi === null) th = grenzen[i];
        else { for (let k = 0; k < 20; k++) { const mi = (lo + hi) / 2; if (ab(mi) <= rr) hi = mi; else lo = mi; } th = hi; }
      }
      w.push(th); Th += th;
      O.addScaledVector(dreh(d0, a, Th, d), L);
    }
    return w;
  }
  function loese(form, mass) {
    // Zeigen (Mega-Auftrag 9.3, Gesten der Bewohner): Faust um einen dünnen Griff, der Zeigefinger gestreckt
    if (form === 'zeigen') { const p = loese('faust', { d: 0.02 }); p[1] = 0.05; p[2] = 0.06; p[3] = 0.04; p[13] = 0.03; return p; }
    if (form === 'offen' || !mass) return offen();
    const r = mass.d / 2, gx = GX + (mass.x || 0), gy = GY;
    // Handgelenk: Die Innenseite der Handfläche liegt am Griff an
    const A = gx, B = gy - W.y, R0 = hyp(A, B), dl = Math.atan2(B, A);
    const al = klemme(dl + Math.acos(klemme((r + PH * H) / R0, -1, 1)), -0.75, 0.6), R = rahmen(al);
    const p = [al], z = V(0, 0, 1);
    for (const f of FINGER) {
      const O = W.clone().add(inWelt(R, MCP_X * H, -f.lp * H, f.z * H)), d0 = inWelt(R, 0, -1, 0).normalize();
      p.push(...beuge(O, d0, z, GLIED.map((g) => g * f.l * H), [0, 1, 2].map((i) => f.t * H * (1 - 0.09 * i)), BEUGE_MAX, gx, gy, r));
    }
    for (let k = 0; k < 4; k++) p.push(0);
    if (form === 'zuegel') {
      // Daumen oben: liegt fast gestreckt nach vorn auf dem gekrümmten Zeigefinger (die Zügel darunter)
      const b = V(0.35, -1, 0.12).normalize();
      p.push(b.x, b.y, b.z, 0, 0, 1, 0.25, 0.2);
    } else {
      // Daumen: legt sich vorn neben dem Zeigefinger um den Griff
      const b = V(0.42, -1, 0).normalize();
      const T0 = W.clone().add(inWelt(R, DAUMEN.basis[0] * H, DAUMEN.basis[1] * H, DAUMEN.basis[2] * H)), bw = inWelt(R, b.x, b.y, b.z).normalize();
      const [p1, p2] = beuge(T0, bw, z, DAUMEN.l.map((l) => l * H), DAUMEN.t.map((t) => t * H), [1.3, 1.3], gx, gy, r);
      p.push(b.x, b.y, b.z, 0, 0, 1, p1, p2);
    }
    return p;
  }

  // ---- Lage aller Teile zu einer Haltung; schreibt Ecken und Normalen (gespiegelt für die linke Hand) ----
  const rahmenTeile = teile.map(() => ({ O: V(), X: V(), Y: V(), Z: V() }));
  const tmpD = V(), tmpA = V(), tmpB = V();
  const spitzen = [];
  function stelle(p) {
    const al = p[0], R = rahmen(al);
    spitzen.length = 0;
    let j = 0;
    for (const t of teile) {
      const F = rahmenTeile[j++];
      if (t.art === 'flaeche') { F.O.copy(W); F.X.copy(R.X); F.Y.copy(R.Y); F.Z.copy(R.Z); }
    }
    // Finger
    FINGER.forEach((f, k) => {
      const sp = p[13 + k], d0 = inWelt(R, 0, -Math.cos(sp), Math.sin(sp)).normalize();
      const a = V().crossVectors(d0, R.X).normalize();
      const O = W.clone().add(inWelt(R, MCP_X * H, -f.lp * H, f.z * H));
      let Th = 0;
      for (let i = 0; i < 3; i++) {
        Th += p[1 + k * 3 + i];
        const F = rahmenTeile[2 + k * 3 + i], d = dreh(d0, a, Th, tmpD);
        F.O.copy(O); F.Y.copy(d); F.X.crossVectors(a, d); F.Z.copy(a).negate();
        if (i === 2) spitzen.push({ A: O.clone(), t: f.t * H * (1 - 0.18) });
        O.addScaledVector(d, GLIED[i] * f.l * H);
      }
      spitzen[spitzen.length - 1].O = O.clone();
    });
    // Daumen (Richtung und Achse in Koordinaten der Handfläche)
    const b = inWelt(R, p[17], p[18], p[19], tmpB).normalize(), a = inWelt(R, p[20], p[21], p[22], tmpA);
    a.addScaledVector(b, -a.dot(b)).normalize();
    const O = W.clone().add(inWelt(R, DAUMEN.basis[0] * H, DAUMEN.basis[1] * H, DAUMEN.basis[2] * H));
    let Th = 0;
    for (let i = 0; i < 2; i++) {
      Th += p[23 + i];
      const F = rahmenTeile[14 + i], d = dreh(b, a, Th, tmpD);
      F.O.copy(O); F.Y.copy(d); F.X.crossVectors(a, d); F.Z.copy(a).negate();
      if (i === 1) spitzen.push({ A: O.clone(), t: DAUMEN.t[1] * H, daumen: true });
      O.addScaledVector(d, DAUMEN.l[i] * H);
    }
    spitzen[spitzen.length - 1].O = O.clone();
  }
  function schreibe(pos, nor, off) {
    const rp = ruhe.pos, rn = ruhe.nor, tl = ruhe.teil;
    for (let i = 0; i < anzahl; i++) {
      const F = rahmenTeile[tl[i]], x = rp[i * 3], y = rp[i * 3 + 1], z = rp[i * 3 + 2], o = (off + i) * 3;
      pos[o] = m * (F.O.x + F.X.x * x + F.Y.x * y + F.Z.x * z); pos[o + 1] = F.O.y + F.X.y * x + F.Y.y * y + F.Z.y * z; pos[o + 2] = F.O.z + F.X.z * x + F.Y.z * y + F.Z.z * z;
      const u = rn[i * 3], v = rn[i * 3 + 1], w = rn[i * 3 + 2];
      nor[o] = m * (F.X.x * u + F.Y.x * v + F.Z.x * w); nor[o + 1] = F.X.y * u + F.Y.y * v + F.Z.y * w; nor[o + 2] = F.X.z * u + F.Y.z * v + F.Z.z * w;
    }
  }

  // ---- Wechsel der Haltung: weich in etwa 0,15 s ----
  const cache = new Map();
  const ziel = (form, mass) => {
    const k = `${form}|${mass ? Math.round(mass.d * 1000) : 0}|${mass ? Math.round((mass.x || 0) * 1000) : 0}`;
    if (!cache.has(k)) cache.set(k, loese(form, mass));
    return cache.get(k);
  };
  const z = { ist: offen(), von: null, zu: null, t: 1, form: 'offen', mass: null };
  stelle(z.ist);
  schreibe(geo.attributes.position.array, geo.attributes.normal.array, 0);
  function setze(form, mass) {
    z.form = form; z.mass = mass;
    z.von = (spiel.ist || z.ist).slice(); spiel.ist = null; z.zu = ziel(form, mass); z.t = 0;
  }
  // Fingerspiel (Figurenwerkstatt W5): Die offene Hand ruht nie ganz, die Finger beugen und strecken sich langsam nacheinander
  const spiel = { t: m > 0 ? 0 : 7.3, letzt: 0, ist: null };
  function fingerspiel(dt) {
    const F = CONFIG.gesichtsregung.finger;
    spiel.t += dt * F.takt;
    const w = (k) => F.ruhe * (Math.sin(spiel.t * 2.1 + k * F.versatz) + 0.6 * Math.sin(spiel.t * 0.83 + k * 0.35 + 1));
    const probe = w(1.5);
    if (Math.abs(probe - spiel.letzt) < F.schwelle) return false;
    spiel.letzt = probe;
    const p = spiel.ist = z.ist.slice();
    for (let k = 0; k < 4; k++) { const b = w(k); p[1 + k * 3] += b; p[2 + k * 3] += 1.2 * b; p[3 + k * 3] += 0.6 * b; }
    p[23] += 0.5 * w(4.2);
    stelle(p);
    return true;
  }
  // dt: Zeit seit dem letzten Bild; lebt: mit Fingerspiel; gibt true zurück, wenn sich die Hand bewegt hat
  function schritt(dt, lebt = false) {
    if (z.t >= 1) return lebt && z.form === 'offen' ? fingerspiel(dt) : false;
    z.t = Math.min(1, z.t + dt / C.wechselSek);
    const k = weich(z.t);
    for (let i = 0; i < z.ist.length; i++) z.ist[i] = z.von[i] + (z.zu[i] - z.von[i]) * k;
    stelle(z.ist);
    return true;
  }
  // Abstand jeder Kuppe (Ballen der vorderen Hälfte des Endglieds) von der Oberfläche des Griffs (m; negativ:
  // eingedrungen); nur mit Griff, für Tests
  function kuppen() {
    if (!z.mass || z.form === 'offen') return [];
    const r = z.mass.d / 2, gx = GX + (z.mass.x || 0), gy = GY;
    return spitzen.filter((s) => !(s.daumen && z.form === 'zuegel')).map((s) => {
      let best = Infinity;
      for (let k = 0; k <= 10; k++) { const u = 0.5 + 0.05 * k, x = s.A.x + (s.O.x - s.A.x) * u, y = s.A.y + (s.O.y - s.A.y) * u; best = Math.min(best, hyp(x - gx, y - gy) - r - s.t); }
      return best;
    });
  }
  return { geo, anzahl, setze, schritt, schreibe, kuppen, zustand: z, glieder: { finger: FINGER.length * 3, daumen: DAUMEN.l.length } };
}
