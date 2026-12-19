// Gelenke der einfachen Figuren (Dorfbewohner, Leute im Gasthaus), gemeinsam genutzt (Mega-Auftrag 5.2):
// - oberkoerper(m): Gelenk in der Hüfte; Rumpf, Kopf und Arme hängen daran (vorher nur im Gasthaus)
// - baueArm(...): Arm mit Ellbogen (Oberarm, Unterarm, Hand) statt des starren Bewohnerarms
// - greifeArm(...): Arm zu einem Punkt führen, Rechnung wie greife() der Spielfigur (src/figur/beine.js)
// - verschmelze(m, material): alle Körperteile einer Figur zu einem Netz mit Knochen (ein Zeichenaufruf statt eines je
//   Gelenk); die Gelenkgruppen bleiben, wie sie sind, und dienen als Knochen
import * as THREE from 'three';
import { rohr, fuege, faerbe, kugel } from './gestalt.js';

const WEISS = 0xffffff, HAUT = 0xd8a888;
export const ARM_L1 = 0.25, ARM_L2 = 0.285;       // Oberarm, Unterarm bis zur Handmitte (Maße der Bewohnerfigur)
export const HUEFTE_Y = 0.92;                     // Höhe des Hüftgelenks über dem Boden (vor dem Maßstab)
const dunkler = (hex, f) => new THREE.Color(hex).multiplyScalar(f).getHex();
const glatt = (geo) => { const uv = geo.attributes.uv; if (uv) for (let i = 0; i < uv.count; i++) uv.setXY(i, 0.27, 0.27); return geo; };
const klemme = (v, a, b) => Math.max(a, Math.min(b, v));
const mische = (a, b, t) => a + (b - a) * t;

// Oberkörper mit Gelenk in der Hüfte: Rumpf, Kopf und Arme wandern in die Gruppe ober (Höhe HUEFTE_Y)
export function oberkoerper(m) {
  const koerper = m.koerper, ober = new THREE.Group();
  ober.position.y = HUEFTE_Y;
  const rumpf = koerper.children.find((c) => c.isMesh);
  for (const t of [rumpf, m.kopf, ...m.arme]) { if (!t) continue; koerper.remove(t); t.position.y -= HUEFTE_Y; ober.add(t); }
  koerper.add(ober);
  return ober;
}

// Arm mit Ellbogen: ersetzt das Netz des Bewohnerarms (die Schultergruppe a bleibt). name: Name der Netze.
// Mega-Auftrag 9.2: a.userData.arm = { l1, l2, mx } gibt die Längen der Figur des Bewohners vor (Oberarm, Unterarm bis zur
// Mitte der Faust, Versatz der Faust zur Körpermitte; im Maß des Gerüsts); ohne Angabe gelten ARM_L1 und ARM_L2
export function baueArm(a, seite, d, mat, name) {
  for (const k of [...a.children]) { a.remove(k); if (k.geometry) k.geometry.dispose(); }
  const L = a.userData.arm || {}, l1 = L.l1 || ARM_L1, l2 = L.l2 || ARM_L2, mx = L.mx || 0, f1 = l1 / ARM_L1, f2 = l2 / ARM_L2;
  const hautF = d.haut || HAUT, aermel = dunkler(d.kleid, 0.9), unten = d.aermel === 'kurz' ? hautF : aermel;
  const ober = rohr([{ y: 0.026, rx: 0.018 }, { y: 0.012, rx: 0.04 }, { y: -0.03, rx: 0.056 }, { y: -0.2 * f1, rx: 0.05 }, { y: -0.262 * f1, rx: 0.046 }].map((r) => ({ ...r, farbe: aermel })), 8, { basis: WEISS, deckelA: true });
  const mo = new THREE.Mesh(fuege([ober]), mat);
  mo.name = name; mo.userData.koerper = true;
  a.add(mo);
  const ellbogen = new THREE.Group();
  ellbogen.position.y = -l1;
  a.add(ellbogen);
  const unter = rohr([{ y: 0.012, rx: 0.046, farbe: unten }, { y: -0.03, rx: 0.046, farbe: unten }, { y: -0.2 * f2, rx: 0.039, farbe: unten }, { y: -0.222 * f2, rx: 0.028, f: 0.7, farbe: unten }], 8, { basis: WEISS });
  const gelenk = faerbe(glatt(kugel(0.047, 1, 1, 1, 8, 6)), d.aermel === 'kurz' ? hautF : aermel, WEISS);
  const hand = faerbe(glatt(kugel(0.045, 0.62, 1.3, 0.9, 8, 6).translate(mx, -l2, 0.004)), hautF, WEISS);
  const mu = new THREE.Mesh(fuege([unter, gelenk, hand]), mat);
  mu.name = name; mu.userData.koerper = true;
  ellbogen.add(mu);
  const griff = new THREE.Group();
  griff.position.set(mx, -l2, 0.0);
  ellbogen.add(griff);
  return { schulter: a, ellbogen, griff, seite, netze: [mo, mu], l1, l2, mx };
}

// Lage eines Werkzeugs am Unterarm (Mega-Auftrag 9.2): Die Werkzeugformen sind für die Hand ARM_L2 unter dem Ellbogen
// gebaut und hängen um basisY versetzt am Ellbogen (meist ARM_L1); bei anderer Armlänge rückt das Werkzeug mit der Hand
export function werkzeugLage(arm, basisY = ARM_L1) {
  return { x: (arm && arm.mx) || 0, y: basisY + ARM_L2 - ((arm && arm.l2) || ARM_L2) };
}

// Arm zu einem Punkt (Welt) führen. ober: Eltern der Schulter (Oberkörper), arm: { schulter, ellbogen, seite },
// gewicht 0 … 1 mischt mit der bisherigen Haltung; wurzel: wird danach neu berechnet (Weltmatrizen). ueberKopf: Liegt
// das Ziel über der Schulter, zeigt der Ellbogen stetig nach außen und hinten statt nach unten (sonst kippt die Ebene
// des Ellbogens beim Ausholen über den Kopf von einer Seite auf die andere; Mega-Auftrag 5.2)
const T3 = new THREE.Vector3(), S3 = new THREE.Vector3(), U3 = new THREE.Vector3(), W3 = new THREE.Vector3(), E3 = new THREE.Vector3();
const X3 = new THREE.Vector3(), Y3 = new THREE.Vector3(), Z3 = new THREE.Vector3(), F3 = new THREE.Vector3();
const basis = new THREE.Matrix4(), qb = new THREE.Quaternion(), Z0 = new THREE.Vector3();
// Lage des Arms für das Ziel T3 (im Raum von ober): Ellbogen E3, Richtungen Y3 (Oberarm zur Schulter), F3 (Unterarm),
// Basis X3, Y3, Z3 der Schulter; ohne Seiteneffekte (arm.pol wird nur gelesen). Liefert false, wenn das Ziel in der
// Schulter liegt
function loeseArm(arm, L1, L2, ueberKopf) {
  S3.copy(arm.schulter.position);
  U3.subVectors(T3, S3);
  let d = U3.length();
  if (d < 1e-4) return false;
  U3.multiplyScalar(1 / d);
  d = klemme(d, Math.abs(L1 - L2) + 0.02, (L1 + L2) * 0.995);
  const anteil = (L1 * L1 - L2 * L2 + d * d) / (2 * d), hoch = Math.sqrt(Math.max(0, L1 * L1 - anteil * anteil));
  W3.set(arm.seite * 0.5, -1, -0.6);
  if (ueberKopf) {
    const k = klemme((U3.y - 0.25) * 1.3, 0, 1);
    W3.set(arm.seite * mische(0.5, 1.1, k), mische(-1, 0.15, k), mische(-0.6, -0.5, k)).normalize();
    // (stetig: Die Richtung des Ellbogens folgt der des vorigen Bilds, damit die Armebene nicht umspringt)
    if (arm.pol) W3.multiplyScalar(0.15).addScaledVector(arm.pol, 0.85);
  }
  W3.addScaledVector(U3, -W3.dot(U3));
  if (W3.lengthSq() < 1e-6) W3.set(arm.seite, 0, 0);
  W3.normalize();
  E3.copy(S3).addScaledVector(U3, anteil).addScaledVector(W3, hoch);
  Y3.subVectors(S3, E3).normalize();
  F3.copy(S3).addScaledVector(U3, d).sub(E3).normalize();
  // (Normale der Armebene aus Zielrichtung und Ellbogenrichtung: gleich Y × F, solange der Arm gebeugt ist, und auch bei
  // fast gestrecktem Arm stetig, wo Y × F gegen null geht und die Ebene sonst umkippt; Mega-Auftrag 5.2)
  X3.crossVectors(U3, W3);
  if (X3.lengthSq() < 1e-8) X3.set(1, 0, 0);
  X3.normalize();
  Z3.crossVectors(X3, Y3).normalize();
  return true;
}

export function greifeArm(ober, arm, welt, gewicht = 1, wurzel = null, ueberKopf = false) {
  // (Mega-Auftrag 9.2: Längen des Arms, falls er eigene hat; sonst die der Bewohnerfigur)
  const L1 = arm.l1 || ARM_L1, L2 = arm.l2 || ARM_L2, mx = arm.mx || 0;
  T3.copy(welt); ober.worldToLocal(T3);
  if (!loeseArm(arm, L1, L2, ueberKopf)) return;
  // (Mega-Auftrag 9.2: Die Faust sitzt um mx seitlich am Unterarm, quer zur Armebene; das Ziel gilt für die Faust, also
  // rückt das Ende des Unterarms um ihren Versatz zurück, und der Arm wird damit noch zweimal gerechnet, weil sich die
  // Armebene mit dem Ziel ein wenig dreht)
  if (mx) {
    Z0.copy(T3);
    for (let i = 0; i < 2; i++) { T3.copy(Z0).addScaledVector(X3, -mx); if (!loeseArm(arm, L1, L2, ueberKopf)) return; }
  }
  if (ueberKopf) { if (!arm.pol) arm.pol = new THREE.Vector3(); arm.pol.copy(W3); }
  qb.setFromRotationMatrix(basis.makeBasis(X3, Y3, Z3));
  arm.schulter.quaternion.slerp(qb, gewicht);
  // (stetig: der Ellbogen mischt mit seiner bisherigen Beugung wie bei der Spielfigur, statt bei kleinem Gewicht gestreckt
  // zu sein; sonst springt er, wenn der Griff endet)
  const beugung = Math.atan2(-F3.dot(Z3), -F3.dot(Y3));
  arm.ellbogen.rotation.set(ueberKopf ? mische(arm.ellbogen.rotation.x, beugung, gewicht) : beugung * gewicht, 0, 0);
  if (wurzel) wurzel.updateMatrixWorld(true);
}

// Alle Netze mit dem Material mat unter m.wurzel zu einem Netz mit Knochen zusammenfassen. Knochen sind die
// Gruppen, an denen die Netze hingen; ihre Lage beim Aufruf gilt als Ruhelage (alle Gelenke in Grundstellung).
// Andere Netze (Werkzeug, Eimer) bleiben, wo sie sind. Liefert das neue Netz.
// (auswahl, wahlweise: welche Netze dazugehören, statt nach dem Material; Mega-Auftrag 9.4: Körper der übrigen Gerüste)
export function verschmelze(m, mat, name = 'bewohner', auswahl = null) {
  const wurzel = m.wurzel;
  wurzel.updateMatrixWorld(true);
  const zuWurzel = new THREE.Matrix4().copy(wurzel.matrixWorld).invert(), mw = new THREE.Matrix4();
  const knochen = [], index = new Map(), teile = [];
  const netze = [];
  wurzel.traverse((o) => { if (o.isMesh && (auswahl ? auswahl(o) : o.material === mat) && !o.isSkinnedMesh) netze.push(o); });
  for (const n of netze) {
    const k = n.parent;
    if (!index.has(k)) { index.set(k, knochen.length); knochen.push(k); }
    const geo = n.geometry.index ? n.geometry.toNonIndexed() : n.geometry.clone();
    mw.multiplyMatrices(zuWurzel, n.matrixWorld);
    geo.applyMatrix4(mw);
    const anzahl = geo.attributes.position.count, si = new Uint16Array(anzahl * 4), sw = new Float32Array(anzahl * 4), b = index.get(k);
    for (let i = 0; i < anzahl; i++) { si[i * 4] = b; sw[i * 4] = 1; }
    geo.setAttribute('skinIndex', new THREE.BufferAttribute(si, 4));
    geo.setAttribute('skinWeight', new THREE.BufferAttribute(sw, 4));
    for (const a of Object.keys(geo.attributes)) if (!['position', 'normal', 'uv', 'color', 'skinIndex', 'skinWeight'].includes(a)) geo.deleteAttribute(a);
    teile.push(geo);
    k.remove(n);
    n.geometry.dispose();
  }
  // (alle Teile brauchen dieselben Merkmale: fehlende UV oder Farben ergänzen)
  for (const g of teile) {
    const n = g.attributes.position.count;
    if (!g.attributes.uv) g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(n * 2).fill(0.27), 2));
    if (!g.attributes.color) g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(n * 3).fill(1), 3));
  }
  const geo = fuegeAlle(teile);
  const netz = new THREE.SkinnedMesh(geo, mat);
  netz.name = name; netz.castShadow = true; netz.frustumCulled = false; netz.userData.koerper = true;
  wurzel.add(netz);
  netz.updateMatrixWorld(true);
  netz.bind(new THREE.Skeleton(knochen), netz.matrixWorld);
  m.netz = netz;
  return netz;
}
// Nicht indizierte Teile mit gleichen Merkmalen aneinanderhängen (Werte über getX … gelesen, damit auch normierte
// Ganzzahl-Farben richtig übernommen werden)
function fuegeAlle(teile) {
  const aus = new THREE.BufferGeometry();
  for (const t of teile) if (!t.attributes.normal) t.computeVertexNormals();
  for (const name of ['position', 'normal', 'uv', 'color', 'skinIndex', 'skinWeight']) {
    const breite = teile[0].attributes[name].itemSize, ganz = name === 'skinIndex';
    let n = 0;
    for (const t of teile) n += t.attributes[name].count;
    const a = ganz ? new Uint16Array(n * breite) : new Float32Array(n * breite);
    let o = 0;
    for (const t of teile) {
      const q = t.attributes[name], get = [(i) => q.getX(i), (i) => q.getY(i), (i) => q.getZ(i), (i) => q.getW(i)];
      for (let i = 0; i < q.count; i++) for (let k = 0; k < breite; k++) a[o++] = k < q.itemSize ? get[k](i) : 1;
    }
    aus.setAttribute(name, new THREE.BufferAttribute(a, breite));
  }
  for (const t of teile) t.dispose();
  aus.computeBoundingSphere();
  return aus;
}
