// Leute im Gasthaus (Nebenzweig gasthaus): Wirt, Schankmagd und Gäste. Gestalt und Tracht wie die Dorfbewohner
// (K.bewohner.baueFigur, src/dorf/bewohner.js); dazu bekommt jede Figur ein Ellbogengelenk (Oberarm, Unterarm,
// Hand) und ein Gelenk in der Hüfte (Oberkörper), damit Hände auf Tischen liegen, Becher halten und zum Mund führen
// können. Die Arme folgen Zielpunkten der Hände mit derselben Rechnung wie die Spielfigur (src/figur/beine.js,
// greife). Etappe G1: Ruhehaltung; die Abläufe folgen in G2.
import * as THREE from 'three';
import { fuege, faerbe, stoffMaterial } from '../figur/gestalt.js';
import { mitInnenlicht } from './licht.js';
import * as F from './formen.js';
import { baueArm as baueArmGemeinsam, greifeArm, oberkoerper } from '../figur/gelenke.js';

const WEISS = 0xffffff;
const glatt = (geo) => { const uv = geo.attributes.uv; if (uv) for (let i = 0; i < uv.count; i++) uv.setXY(i, 0.27, 0.27); return geo; };

// Gemeinsames Material der Leute (Stoffstruktur wie bei den Bewohnern, Licht wie im Innenraum)
let material = null;
export function leuteMaterial() {
  if (!material) material = mitInnenlicht(stoffMaterial(WEISS, 'wolle', { side: THREE.DoubleSide }), 'gasthaus-leute');
  return material;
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
    // Oberkörper mit Gelenk in der Hüfte: Rumpf, Kopf und Arme hängen daran (src/figur/gelenke.js, Mega-Auftrag 5.2:
    // gemeinsam mit den Dorfbewohnern)
    const ober = oberkoerper(m);
    const arme = m.arme.map((a, i) => baueArmGemeinsam(a, i === 0 ? -1 : 1, d, mat, 'gasthaus-leute'));
    // (gehaltene Dinge: dinge.js; links ist der Arm mit seite +1, also arme[1])
    const p = { id: d.id, daten: d, modell: m, ober, arme, halten: [null, null], gier: 0 };
    // (Mega-Auftrag 9.2: Figur der Person im Innenlicht; was sie in den Händen hält, bestimmt die Handform)
    m.innenlicht = true;
    Object.defineProperty(m, 'halten', { get: () => p.halten, configurable: true });
    gruppe.add(m.wurzel);
    liste.push(p);
  }

  // --- Arm zu einem Punkt (Welt) führen; Rechnung wie greife() in src/figur/beine.js (src/figur/gelenke.js) ---
  function greife(p, arm, welt, gewicht = 1) { greifeArm(p.ober, arm, welt, gewicht, p.modell.wurzel); }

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
