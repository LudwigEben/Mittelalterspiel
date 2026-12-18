// Leute im Gasthaus (Nebenzweig gasthaus): Wirt, Schankmagd und Gäste. Gestalt und Tracht wie die Dorfbewohner
// (K.bewohner.baueFigur, src/dorf/bewohner.js); dazu bekommt jede Figur ein Ellbogengelenk (Oberarm, Unterarm,
// Hand) und ein Gelenk in der Hüfte (Oberkörper), damit Hände auf Tischen liegen, Becher halten und zum Mund führen
// können. Die Arme folgen Zielpunkten der Hände mit derselben Rechnung wie die Spielfigur (src/figur/beine.js,
// greife). Etappe G1: Ruhehaltung; die Abläufe folgen in G2.
import * as THREE from 'three';
import { rohr, fuege, faerbe, kugel, stoffMaterial } from '../figur/gestalt.js';
import { mitInnenlicht } from './licht.js';
import * as F from './formen.js';

const WEISS = 0xffffff, HAUT = 0xd8a888;
const L1 = 0.25, L2 = 0.285;              // Oberarm, Unterarm bis zur Handmitte (Maße der Bewohnerfigur)
const dunkler = (hex, f) => new THREE.Color(hex).multiplyScalar(f).getHex();
const glatt = (geo) => { const uv = geo.attributes.uv; if (uv) for (let i = 0; i < uv.count; i++) uv.setXY(i, 0.27, 0.27); return geo; };
const klemme = (v, a, b) => Math.max(a, Math.min(b, v));

// Gemeinsames Material der Leute (Stoffstruktur wie bei den Bewohnern, Licht wie im Innenraum)
let material = null;
export function leuteMaterial() {
  if (!material) material = mitInnenlicht(stoffMaterial(WEISS, 'wolle', { side: THREE.DoubleSide }), 'gasthaus-leute');
  return material;
}

// Arm mit Ellbogen: ersetzt das Netz des Bewohnerarms (Schultergruppe bleibt)
function baueArm(a, seite, d, mat) {
  for (const k of [...a.children]) { a.remove(k); if (k.geometry) k.geometry.dispose(); }
  const hautF = d.haut || HAUT, aermel = dunkler(d.kleid, 0.9), unten = d.aermel === 'kurz' ? hautF : aermel;
  const ober = rohr([{ y: 0.026, rx: 0.018 }, { y: 0.012, rx: 0.04 }, { y: -0.03, rx: 0.056 }, { y: -0.2, rx: 0.05 }, { y: -0.262, rx: 0.046 }].map((r) => ({ ...r, farbe: aermel })), 8, { basis: WEISS, deckelA: true });
  const mo = new THREE.Mesh(fuege([ober]), mat);
  mo.name = 'gasthaus-leute';
  a.add(mo);
  const ellbogen = new THREE.Group();
  ellbogen.position.y = -L1;
  a.add(ellbogen);
  const unter = rohr([{ y: 0.012, rx: 0.046, farbe: unten }, { y: -0.03, rx: 0.046, farbe: unten }, { y: -0.2, rx: 0.039, farbe: unten }, { y: -0.222, rx: 0.028, f: 0.7, farbe: unten }], 8, { basis: WEISS });
  const gelenk = faerbe(glatt(kugel(0.047, 1, 1, 1, 8, 6)), d.aermel === 'kurz' ? hautF : aermel, WEISS);
  const hand = faerbe(glatt(kugel(0.045, 0.62, 1.3, 0.9, 8, 6).translate(0, -0.285, 0.004)), hautF, WEISS);
  const mu = new THREE.Mesh(fuege([unter, gelenk, hand]), mat);
  mu.name = 'gasthaus-leute';
  ellbogen.add(mu);
  const griff = new THREE.Group();
  griff.position.set(0, -L2, 0.0);
  ellbogen.add(griff);
  return { schulter: a, ellbogen, griff, seite, netze: [mo, mu] };
}

// Gegenstand in der Hand (Lage in einem Rahmen mit y nach oben und z nach vorn, Ursprung in der Handmitte)
function gegenstand(art, mat) {
  const teile = [];
  const f = (geo, hex, hell = 1) => teile.push(faerbe(glatt(geo), hex, WEISS, hell));
  if (art === 'becher') f(F.becher(0.1).translate(0, -0.05, 0.045), 0x9c6a4c, 0.95);
  else if (art === 'krug') for (const g of F.krug(0.26)) f(g.rotateY(Math.PI).translate(0.0, -0.17, 0.05), 0x84725c);
  else if (art === 'tuch') f(F.box(0.22, 0.012, 0.16, 0, -0.035, 0.03), 0xcfc6b0, 0.95);
  else if (art === 'loeffel') for (const g of F.loeffel()) f(g.rotateY(Math.PI / 2).rotateX(0.5).translate(0, -0.02, 0.02), 0xa8865c);
  if (!teile.length) return null;
  const m = new THREE.Mesh(fuege(teile.map((g) => { if (!g.attributes.uv) g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2)); return g; })), mat);
  m.name = `gasthaus-${art}`;
  return m;
}

// K: Kontext des Spiels (K.bewohner.baueFigur, K.bewohner.stelleBeine); haus: Ergebnis von baueGasthaus
export function erzeugeLeute(K, haus, daten) {
  const mat = leuteMaterial();
  const gruppe = new THREE.Group();
  gruppe.name = 'gasthaus-leute';
  const liste = [];
  for (const d of daten) {
    const m = K.bewohner.baueFigur(d);
    m.wurzel.traverse((o) => { if (o.isMesh) { o.material = mat; o.castShadow = false; o.name = 'gasthaus-leute'; } });
    // Oberkörper mit Gelenk in der Hüfte: Rumpf, Kopf und Arme hängen daran
    const koerper = m.koerper, ober = new THREE.Group();
    ober.position.y = 0.92;
    const rumpf = koerper.children.find((c) => c.isMesh);
    for (const t of [rumpf, m.kopf, ...m.arme]) { koerper.remove(t); t.position.y -= 0.92; ober.add(t); }
    koerper.add(ober);
    const arme = m.arme.map((a, i) => baueArm(a, i === 0 ? -1 : 1, d, mat));
    // (gehaltene Dinge: dinge.js; links ist der Arm mit seite +1, also arme[1])
    const p = { id: d.id, daten: d, modell: m, ober, arme, halten: [null, null], gier: 0 };
    gruppe.add(m.wurzel);
    liste.push(p);
  }

  // --- Arm zu einem Punkt (Welt) führen; Rechnung wie greife() in src/figur/beine.js ---
  const T3 = new THREE.Vector3(), S3 = new THREE.Vector3(), U3 = new THREE.Vector3(), W3 = new THREE.Vector3(), E3 = new THREE.Vector3();
  const X3 = new THREE.Vector3(), Y3 = new THREE.Vector3(), Z3 = new THREE.Vector3(), F3 = new THREE.Vector3();
  const basis = new THREE.Matrix4(), qb = new THREE.Quaternion();
  function greife(p, arm, welt, gewicht = 1) {
    T3.copy(welt); p.ober.worldToLocal(T3);
    S3.copy(arm.schulter.position);
    U3.subVectors(T3, S3);
    let d = U3.length();
    if (d < 1e-4) return;
    U3.multiplyScalar(1 / d);
    d = klemme(d, Math.abs(L1 - L2) + 0.02, (L1 + L2) * 0.995);
    const anteil = (L1 * L1 - L2 * L2 + d * d) / (2 * d), hoch = Math.sqrt(Math.max(0, L1 * L1 - anteil * anteil));
    W3.set(arm.seite * 0.5, -1, -0.6); W3.addScaledVector(U3, -W3.dot(U3));
    if (W3.lengthSq() < 1e-6) W3.set(arm.seite, 0, 0);
    W3.normalize();
    E3.copy(S3).addScaledVector(U3, anteil).addScaledVector(W3, hoch);
    Y3.subVectors(S3, E3).normalize();
    F3.copy(S3).addScaledVector(U3, d).sub(E3).normalize();
    X3.crossVectors(Y3, F3);
    if (X3.lengthSq() < 1e-8) X3.set(1, 0, 0);
    X3.normalize();
    Z3.crossVectors(X3, Y3).normalize();
    qb.setFromRotationMatrix(basis.makeBasis(X3, Y3, Z3));
    arm.schulter.quaternion.slerp(qb, gewicht);
    arm.ellbogen.rotation.set(Math.atan2(-F3.dot(Z3), -F3.dot(Y3)) * gewicht, 0, 0);
    p.modell.wurzel.updateMatrixWorld(true);
  }

  // --- Ruhehaltung (G1): Lage, Sitzen oder Stehen, Neigung, Hände; Gegenstände bleiben aufrecht ---
  const ziel = new THREE.Vector3(), qw = new THREE.Quaternion(), qa = new THREE.Quaternion(), achse = new THREE.Vector3(0, 1, 0);
  function stelle(p) {
    const d = p.daten, m = p.modell, s = m.wurzel.scale.y, w = haus.welt(d.x, d.z), gw = (d.gier || 0) + haus.dreh;
    p.gier = gw;
    const sitzt = d.haltung === 'sitzt';
    m.wurzel.position.set(w.x, sitzt ? haus.y0 + d.sitz - 0.92 * s + 0.08 : haus.y0, w.z);
    m.wurzel.rotation.set(0, gw, 0);
    K.bewohner.stelleBeine(m, 0, false, sitzt);
    m.koerper.position.y = 0; m.koerper.rotation.x = 0;
    p.ober.rotation.set(d.neigung || 0, 0, 0);
    m.kopf.rotation.set(-(d.neigung || 0) * 0.6 + (d.nicken || 0), d.kopfGier || 0, 0);
    for (const a of p.arme) { a.schulter.rotation.set(sitzt ? -0.3 : 0.02, 0, a.seite * 0.08); a.ellbogen.rotation.set(sitzt ? -0.5 : -0.12, 0, 0); }
    m.wurzel.updateMatrixWorld(true);
    const vx = Math.sin(gw), vz = Math.cos(gw), lx = Math.cos(gw), lz = -Math.sin(gw);
    (d.haende || []).forEach((h, i) => {
      if (!h) return;
      ziel.set(w.x + lx * h[0] + vx * h[2], haus.y0 + h[1], w.z + lz * h[0] + vz * h[2]);
      greife(p, p.arme[i === 0 ? 1 : 0], ziel, 1);
    });
    // gehaltene Dinge aufrecht in Blickrichtung der Figur
    m.wurzel.updateMatrixWorld(true);
    p.halten.forEach((g, i) => {
      if (!g) return;
      const griff = p.arme[i === 0 ? 1 : 0].griff;
      griff.getWorldQuaternion(qa);
      qw.setFromAxisAngle(achse, gw);
      g.quaternion.copy(qa.invert().multiply(qw));
    });
  }
  for (const p of liste) stelle(p);

  let anzahl = liste.length;
  return {
    gruppe, liste, greife, stelle,
    setzeAnzahl(n) { anzahl = n; liste.forEach((p, i) => { p.modell.wurzel.visible = i < anzahl; }); },
    get anzahl() { return anzahl; },
  };
}

// Ellbogen heben: den Arm um die Linie Schulter–Hand drehen (die Hand bleibt, wo sie ist). Beim Trinken und Essen steht
// der Ellbogen dann seitlich ab, und die Finger liegen am Becher statt senkrecht vor dem Gesicht.
const _S = new THREE.Vector3(), _H = new THREE.Vector3(), _A = new THREE.Vector3(), _E = new THREE.Vector3(), _q = new THREE.Quaternion();
// schulter: Gruppe des Schultergelenks (Eltern: Rumpf bzw. Oberkörper), hand: Punkt am Ende des Unterarms (Object3D
// oder Funktion (aus) → Weltpunkt), ellbogen: Gruppe des Ellbogens; winkel: wie weit (rad); der Ellbogen geht nach
// oben (das Vorzeichen wird gewählt)
export function hebeEllbogen(schulter, ellbogen, hand, winkel) {
  if (!winkel) return;
  const eltern = schulter.parent;
  eltern.updateMatrixWorld(true);
  if (typeof hand === 'function') hand(_H); else hand.getWorldPosition(_H);
  eltern.worldToLocal(_H);
  _A.subVectors(_H, schulter.position);
  if (_A.lengthSq() < 1e-6) return;
  _A.normalize();
  // Richtung prüfen: Mit welchem Vorzeichen steigt der Ellbogen?
  const probe = (w) => { const alt = schulter.quaternion.clone(); schulter.quaternion.premultiply(_q.setFromAxisAngle(_A, w)); schulter.updateMatrixWorld(true); ellbogen.getWorldPosition(_E); const y = _E.y; schulter.quaternion.copy(alt); return y; };
  const s = probe(0.2) >= probe(-0.2) ? 1 : -1;
  schulter.quaternion.premultiply(_q.setFromAxisAngle(_A, s * winkel));
  schulter.updateMatrixWorld(true);
}
