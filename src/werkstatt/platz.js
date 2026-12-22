// Prüfplatz der Figurenwerkstatt: ebener Boden mit Meterraster, Rampen, Treppe, Hindernisse, niedriger Balken, Bank und
// Wasserbecken. gelaende hat dieselbe Schnittstelle wie das Gelände des Spiels (src/welt/gelaende.js), soweit Bewegung,
// Physik, Kamera und Beinanimation sie brauchen: So laufen hier dieselben Module.
import * as THREE from 'three';
import { PLATZ, RAMPEN, TREPPE, KLOETZE, BALKEN, BANK, BECKEN } from './einrichtung.js';

const rad = (g) => g * Math.PI / 180;

export function erzeugePruefgelaende() {
  const ende = BECKEN.verlauf[BECKEN.verlauf.length - 1][0];
  // Tiefe des Beckenbodens (0: außerhalb): Verlauf ab dem Einstieg, an den Seiten und hinten geböscht
  function beckenTiefe(x, z) {
    const s = BECKEN.z - z, quer = BECKEN.halb - Math.abs(x - BECKEN.x), rest = ende - s;
    if (s <= 0 || quer <= 0 || rest <= 0) return 0;
    const V = BECKEN.verlauf;
    let i = 1;
    while (i < V.length - 1 && s > V[i][0]) i++;
    const t = (s - V[i - 1][0]) / (V[i][0] - V[i - 1][0]);
    return Math.min(V[i - 1][1] + (V[i][1] - V[i - 1][1]) * t, quer * BECKEN.steil, rest * BECKEN.steil);
  }
  function hoehe(x, z) {
    for (const r of RAMPEN) {
      if (Math.abs(x - r.x) > r.halb) continue;
      const s = z - r.z, gesamt = 2 * r.lang + r.eben;
      if (s <= 0 || s >= gesamt) continue;
      return s < r.lang ? s * r.hoch / r.lang : s < r.lang + r.eben ? r.hoch : (gesamt - s) * r.hoch / r.lang;
    }
    return -beckenTiefe(x, z);
  }
  function gefaelle(x, z, aus = { x: 0, z: 0 }) {
    aus.x = 0; aus.z = 0;
    for (const r of RAMPEN) {
      if (Math.abs(x - r.x) > r.halb) continue;
      const s = z - r.z, gesamt = 2 * r.lang + r.eben;
      if (s <= 0 || s >= gesamt) continue;
      aus.z = s < r.lang ? r.hoch / r.lang : s < r.lang + r.eben ? 0 : -r.hoch / r.lang;
      return aus;
    }
    if (beckenTiefe(x, z) > 0) { const d = 0.05; aus.x = (hoehe(x + d, z) - hoehe(x - d, z)) / (2 * d); aus.z = (hoehe(x, z + d) - hoehe(x, z - d)) / (2 * d); }
    return aus;
  }
  const wassertiefe = (x, z) => (beckenTiefe(x, z) > 0 ? Math.max(0, BECKEN.pegel - hoehe(x, z)) : 0);
  return { hoehe, gefaelle, wassertiefe, wasserpegel: () => BECKEN.pegel, untergrund: () => 'fest', daten: { begehbar: PLATZ.halb }, beckenTiefe, ende };
}

// Boden mit Meterraster (alle zehn Meter eine kräftigere Linie)
function rasterTextur() {
  const N = 1024, c = document.createElement('canvas'); c.width = c.height = N;
  const k = c.getContext('2d'), m = N / 10;
  k.fillStyle = PLATZ.flaeche; k.fillRect(0, 0, N, N);
  k.fillStyle = PLATZ.linie;
  for (let i = 1; i < 10; i++) { k.fillRect(Math.round(i * m) - 1, 0, 2, N); k.fillRect(0, Math.round(i * m) - 1, N, 2); }
  k.fillStyle = PLATZ.linieZehn;
  for (const a of [0, N - 3]) { k.fillRect(a, 0, 3, N); k.fillRect(0, a, N, 3); }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  return t;
}
function schild(text) {
  const c = document.createElement('canvas'); c.width = 256; c.height = 96;
  const k = c.getContext('2d');
  k.font = '600 58px Georgia, serif'; k.textAlign = 'center'; k.textBaseline = 'middle'; k.fillStyle = '#33373c'; k.fillText(text, 128, 50);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  const n = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 0.45).rotateX(-Math.PI / 2).rotateY(Math.PI), new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false }));
  return n;
}

export function erzeugePlatz(gelaende, physik) {
  const gruppe = new THREE.Group(), tex = rasterTextur();
  const boden = new THREE.MeshLambertMaterial({ map: tex }), koerper = new THREE.MeshLambertMaterial({ color: 0xc7bfb0 }), holz = new THREE.MeshLambertMaterial({ color: 0x9a7a58 });
  const netz = (geo, mat, wirft = true) => { const n = new THREE.Mesh(geo, mat); n.castShadow = wirft; n.receiveShadow = true; gruppe.add(n); return n; };
  // UV nach der Lage in der Welt (eine Kachel = 10 m)
  const weltUv = (geo) => { const p = geo.attributes.position, uv = new Float32Array(p.count * 2); for (let i = 0; i < p.count; i++) { uv[i * 2] = p.getX(i) / 10; uv[i * 2 + 1] = p.getZ(i) / 10; } geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); return geo; };

  // Ebene mit Ausschnitt für das Becken
  const G = PLATZ.halb + 60, B = BECKEN, form = new THREE.Shape([[-G, -G], [G, -G], [G, G], [-G, G]].map(([a, b]) => new THREE.Vector2(a, b)));
  const x0 = B.x - B.halb, x1 = B.x + B.halb, z1 = B.z, z0 = B.z - gelaende.ende;
  form.holes.push(new THREE.Path([[x0, z0], [x0, z1], [x1, z1], [x1, z0]].map(([a, b]) => new THREE.Vector2(a, b))));
  const ebene = new THREE.ShapeGeometry(form); ebene.rotateX(Math.PI / 2);          // (x, y) → (x, z), Vorderseite nach unten
  { const ix = ebene.index; for (let i = 0; i < ix.count; i += 3) { const a = ix.getX(i); ix.setX(i, ix.getX(i + 1)); ix.setX(i + 1, a); } ebene.computeVertexNormals(); }
  netz(weltUv(ebene), boden, false);
  // Beckenboden
  const nx = 36, nz = 60, becken = new THREE.PlaneGeometry(2 * B.halb, gelaende.ende, nx, nz).rotateX(-Math.PI / 2);
  { const p = becken.attributes.position; for (let i = 0; i < p.count; i++) { p.setX(i, p.getX(i) + B.x); p.setZ(i, p.getZ(i) + (z0 + z1) / 2); p.setY(i, gelaende.hoehe(p.getX(i), p.getZ(i))); } becken.computeVertexNormals(); }
  netz(weltUv(becken), boden, false);
  const wasser = new THREE.Mesh(new THREE.PlaneGeometry(2 * B.halb, gelaende.ende).rotateX(-Math.PI / 2).translate(B.x, B.pegel, (z0 + z1) / 2), new THREE.MeshPhongMaterial({ color: 0x4f8fa8, transparent: true, opacity: 0.45, shininess: 90, specular: 0x99aabb, depthWrite: false }));
  gruppe.add(wasser);

  // Rampen: Prisma aus dem Längsschnitt; seitlich halten Quader die Figur ab (von der Seite kommt sie nicht hinauf)
  for (const r of RAMPEN) {
    const lang = 2 * r.lang + r.eben;
    const s = new THREE.Shape([[0, 0], [lang, 0], [r.lang + r.eben, r.hoch], [r.lang, r.hoch]].map(([a, b]) => new THREE.Vector2(a, b)));
    const g = new THREE.ExtrudeGeometry(s, { depth: 2 * r.halb, bevelEnabled: false }).rotateY(-Math.PI / 2).translate(r.x + r.halb, 0, r.z);
    netz(g, koerper);
    const n = Math.ceil(lang / 0.25), dz = lang / n;
    for (let i = 0; i < n; i++) {
      const a = r.z + i * dz, y1 = Math.min(gelaende.hoehe(r.x, a + 1e-4), gelaende.hoehe(r.x, a + dz - 1e-4)) - 0.004;
      if (y1 > 0.05) physik.quader({ x: r.x, z: a + dz / 2, y0: 0, y1, hx: r.halb - 0.01, hz: dz / 2, cannonKoerper: false });
    }
    const t = schild(`${r.grad}°`); t.position.set(r.x, 0.012, r.z - 0.5); gruppe.add(t);
  }
  // Treppe hinauf und hinab
  const quader = (x, z, hx, hz, y0, y1, mat = koerper, extra = {}) => { physik.quader({ x, z, hx, hz, y0, y1, cannonKoerper: false, ...extra }); return netz(new THREE.BoxGeometry(2 * hx, y1 - y0, 2 * hz).translate(x, (y0 + y1) / 2, z), mat); };
  const T = TREPPE;
  for (let i = 0; i < T.stufen; i++) {
    const y1 = (i + 1) * T.hoch, letzte = i === T.stufen - 1;
    if (letzte) quader(T.x, T.z + i * T.tief + (T.tief * 2 + T.eben) / 2, T.halb, (T.tief * 2 + T.eben) / 2, 0, y1);
    else for (const m of [T.z + (i + 0.5) * T.tief, T.z + (2 * T.stufen - i - 0.5) * T.tief + T.eben]) quader(T.x, m, T.halb, T.tief / 2, 0, y1);
  }
  for (const k of KLOETZE) { quader(k.x, k.z, k.hx, k.hz, k.y0, k.y1); const t = schild(k.name); t.position.set(k.x, 0.012, k.z - k.hz - 0.45); gruppe.add(t); }
  // Niedriger Balken
  const L = BALKEN;
  quader(L.x, L.z, L.halb, L.dick / 2, L.unter, L.unter + L.dick, holz);
  for (const s of [-1, 1]) quader(L.x + s * (L.halb + L.pfosten), L.z, L.pfosten, L.pfosten, 0, L.unter + L.dick, holz);
  { const t = schild(`${L.unter.toFixed(2).replace('.', ',')} m`); t.position.set(L.x, 0.012, L.z - 0.6); gruppe.add(t); }
  // Bank mit zwei Plätzen (Ziele wie im Dorf, src/dorf/dorf.js: Sitzpunkt, Standpunkt davor, Mitte des Möbels)
  const A = BANK, ziele = [];
  physik.quader({ x: A.x, z: A.z, y0: 0, y1: A.sitz + 0.02, hx: A.lang / 2, hz: A.tief / 2, cannonKoerper: false });
  netz(new THREE.BoxGeometry(A.lang, 0.05, A.tief).translate(A.x, A.sitz - 0.025, A.z), holz);
  for (const s of [-1, 1]) netz(new THREE.BoxGeometry(0.06, A.sitz - 0.05, A.tief - 0.04).translate(A.x + s * (A.lang / 2 - 0.12), (A.sitz - 0.05) / 2, A.z), holz);
  const vx = Math.sin(A.gier), vz = Math.cos(A.gier);
  for (const s of [-1, 1]) {
    const x = A.x + Math.cos(A.gier) * s * A.lang * 0.24, z = A.z - Math.sin(A.gier) * s * A.lang * 0.24;
    ziele.push({ art: 'sitz', id: `bank${s}`, x, y: 0, z, ax: x + vx * 0.42, az: z + vz * 0.42, gier: A.gier, r: 1.25, aktiv: true, sx: x, sy: A.sitz, sz: z, tisch: null, besetzt: false, mx: A.x, mz: A.z, halb: A.lang / 2 });
  }
  // (für das Interaktionssystem: ein „Dorf“, das nur aus der Bank besteht)
  const dorf = { ziele, innen: () => null };
  return { gruppe, dorf, wasser };
}

// Studiolicht: weiches Himmelslicht, Hauptlicht mit Schatten von vorn links oben, Aufhellung und Kante von hinten
export function erzeugeStudiolicht() {
  const gruppe = new THREE.Group();        // dreht sich mit dem Drehteller
  const himmel = new THREE.HemisphereLight(0xe9eef5, 0x8d8779, 1.35);
  const haupt = new THREE.DirectionalLight(0xfff3e2, 2.3); haupt.position.set(3.2, 6, 4.2);
  const kante = new THREE.DirectionalLight(0xdfe9ff, 0.9); kante.position.set(-3.5, 4, -5);
  haupt.castShadow = true; haupt.shadow.mapSize.set(2048, 2048); haupt.shadow.bias = -0.0004; haupt.shadow.normalBias = 0.02; haupt.shadow.radius = 2.5;
  const k = haupt.shadow.camera; k.left = k.bottom = -4; k.right = k.top = 4; k.near = 0.5; k.far = 22;
  gruppe.add(haupt, haupt.target, kante, kante.target);
  return { himmel, gruppe, haupt, folge(p, gier) { gruppe.position.set(p.x, p.y, p.z); gruppe.rotation.y = gier; } };
}
