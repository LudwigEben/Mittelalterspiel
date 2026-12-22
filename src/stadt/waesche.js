// Wäscheleinen der Stadt (Mega-Auftrag S2, ST5.5): Seile zwischen gegenüberliegenden Häusern über einer Gasse, mit
// hängender Wäsche (Hemden, Tücher, Laken), die im Wind schwingt. Einfach gehalten: je Leine ein kleines Netz für Seil und
// Wäsche, die Bewegung rechnet der Shader (Pendeln mit dem Wind, Flattern mit dem Abstand von der Leine); sichtbar und
// damit bewegt nur in der Nähe (CONFIG.stadt.waesche.sicht). Die Leine hängt durch; ihr tiefster Punkt bleibt über
// CONFIG.stadt.waesche.leineMin und die Unterkante der Wäsche über leineMin − stueckHoehe, damit Reiter und Kamera darunter
// durchkommen. Leinen über Gassen sind für die Zeit nicht belegt (Recherche Abschnitt 17): Abweichung, im Kodex vermerkt.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { hyp } from '../kern/mathe.js';

const FARBEN = [0xe8e2d0, 0xd9cfb4, 0xcfc6a8, 0x8c6a4a, 0x6f7f9a, 0xa65a43, 0xe3dcc4];

function zufall(saat) { let s = saat >>> 0 || 1; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }

// Leinen planen: zwischen gegenüberliegenden Vorderhäusern einer der Gassen aus C.gassen (Giebel zur Gasse), so hoch,
// dass die durchhängende Leine über leineMin bleibt; die Befestigung liegt in der Giebelwand unter dem Dach.
// P0: Plan; gebaeude: gebaute Häuser (y0, hoehe, dach); hoehe(x, z): Gelände
export function planeLeinen(P0, gebaeude, hoehe, C) {
  const geb = new Map(gebaeude.map((g) => [g.id, g])), kandidaten = [];
  for (const s of P0.strassen) {
    if (!C.gassen.includes(s.id)) continue;
    const hs = P0.haeuser.filter((h) => h.strasse === s.id && h.art !== 'hinterhaus' && !h.begehbar && geb.has(h.id));
    for (const A of hs.filter((h) => h.seite === 1)) for (const B of hs.filter((h) => h.seite === -1)) {
      if (A.nx * B.nx + A.nz * B.nz > -0.85) continue;
      const tx = A.nz * A.seite, tz = -A.nx * A.seite, dx = B.fx - A.fx, dz = B.fz - A.fz;
      const entlang = dx * tx + dz * tz, quer = -(dx * A.nx + dz * A.nz);
      if (Math.abs(entlang) > C.versatz || quer < s.breite * 0.8 || quer > s.breite + 2.5) continue;
      // Befestigung je Haus nahe der Mitte des Giebels, wo die Wand am höchsten ist, um höchstens 0,4 m zum Gegenüber
      // verschoben (die Leine darf schräg laufen), knapp vor der Wand
      const oA = Math.max(-0.4, Math.min(0.4, entlang / 2)), oB = oA;
      const pa = { x: A.fx + tx * oA - A.nx * 0.06, z: A.fz + tz * oA - A.nz * 0.06 };
      const pb = { x: B.fx - tx * oB - B.nx * 0.06, z: B.fz - tz * oB - B.nz * 0.06 };
      // Höhe: tiefster Punkt (Mitte, mit Durchhang) über dem höchsten Boden unter der Leine
      let boden = -Infinity;
      for (let k = 1; k < 8; k++) boden = Math.max(boden, hoehe(pa.x + (pb.x - pa.x) * k / 8, pa.z + (pb.z - pa.z) * k / 8));
      const Y = boden + C.leineMin + C.durchhang + 0.08;
      // passt die Befestigung in die Giebelwand beider Häuser (unter dem Dach, über dem Erdgeschoss)?
      const passt = [[A, oA], [B, oB]].every(([h, o]) => {
        const g = geb.get(h.id), y = Y - g.y0, a = g.dach === 'stroh' ? 0.95 : 0.85;
        return y > 2.4 && y < g.hoehe + (g.b / 2 - Math.abs(o) - 0.15) * Math.tan(a) - 0.35;
      });
      if (!passt) continue;
      kandidaten.push({ gasse: s.id, a: [pa.x, Y, pa.z], b: [pb.x, Y, pb.z], guete: Math.abs(oA - oB) * 0.5 + Math.abs(quer - s.breite) * 0.3, boden, haeuser: [A.id, B.id] });
    }
  }
  // Auswahl: die besten, nicht zu dicht beieinander, höchstens C.jeGasse je Gasse und C.hoechstens insgesamt
  kandidaten.sort((p, q) => p.guete - q.guete);
  const gewaehlt = [], jeGasse = {};
  const mitte = (l) => [(l.a[0] + l.b[0]) / 2, (l.a[2] + l.b[2]) / 2];
  for (const l of kandidaten) {
    if (gewaehlt.length >= C.hoechstens) break;
    if ((jeGasse[l.gasse] || 0) >= C.jeGasse) continue;
    const [mx, mz] = mitte(l);
    if (gewaehlt.some((q) => { const [qx, qz] = mitte(q); return hyp(qx - mx, qz - mz) < C.abstand; })) continue;
    if (gewaehlt.some((q) => q.haeuser.some((h) => l.haeuser.includes(h)))) continue;
    gewaehlt.push(l); jeGasse[l.gasse] = (jeGasse[l.gasse] || 0) + 1;
  }
  return gewaehlt;
}

// Material mit Pendeln und Flattern im Vertexshader (Wind aus den Uniforms, für alle Leinen gemeinsam)
export function waescheMaterial() {
  const material = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide });
  const uniforms = { uZeit: { value: 0 }, uWind: { value: 0.3 }, uWindRichtung: { value: new THREE.Vector2(1, 0) } };
  material.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, uniforms);
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\nattribute vec3 aSchwung; uniform float uZeit; uniform float uWind; uniform vec2 uWindRichtung;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        // aSchwung: x Phase, y Länge des Stücks, z Höhe der Leine an dieser Stelle; der Ausschlag wächst nach unten
        float tief = aSchwung.y > 0.0 ? clamp((aSchwung.z - position.y) / aSchwung.y, 0.0, 1.0) : 0.0;
        float w = uWind * (0.35 + 0.65 * sin(uZeit * 1.7 + aSchwung.x)) + 0.05 * sin(uZeit * 5.3 + aSchwung.x * 2.0);
        transformed.xz += uWindRichtung * w * tief * 0.35;
        transformed.y += abs(w) * tief * tief * 0.08;`);
  };
  material.customProgramCacheKey = () => 'stadt-waesche';
  return { material, uniforms };
}

// Eine Leine { a: [x, y, z], b: [x, y, z] } (Welt) → Netz aus Seil und Wäschestücken; info: tiefste Punkte
export function baueLeine(L, C, saat, material) {
  const rnd = zufall(saat), teile = [], info = { stuecke: 0, tiefsteLeine: Infinity, tiefsteWaesche: Infinity };
  const [ax, ay, az] = L.a, [bx, by, bz] = L.b, dx = bx - ax, dz = bz - az, laenge = hyp(dx, dz), durchhang = C.durchhang;
  const punkt = (u) => [ax + dx * u, ay + (by - ay) * u - durchhang * 4 * u * (1 - u), az + dz * u];
  // Seil aus kurzen Stücken
  const n = Math.max(4, Math.ceil(laenge / 0.8)), v0 = new THREE.Vector3(), v1 = new THREE.Vector3(), oben = new THREE.Vector3(0, 1, 0), m = new THREE.Matrix4();
  for (let i = 0; i < n; i++) {
    const p0 = punkt(i / n), p1 = punkt((i + 1) / n);
    v0.set(...p0); v1.set(...p1);
    const q = new THREE.CylinderGeometry(0.012, 0.012, v0.distanceTo(v1), 4).rotateX(Math.PI / 2);
    m.lookAt(v1, v0, oben);
    q.applyMatrix4(new THREE.Matrix4().extractRotation(m)).translate((p0[0] + p1[0]) / 2, (p0[1] + p1[1]) / 2, (p0[2] + p1[2]) / 2);
    faerbe(q, 0x8a7a5c, 0, 0, 0);
    teile.push(q);
    info.tiefsteLeine = Math.min(info.tiefsteLeine, p0[1], p1[1]);
  }
  // Wäschestücke entlang der Leine (nicht ganz an den Enden)
  let u = 0.1 + rnd() * 0.08;
  while (u < 0.9) {
    const breite = Math.min(0.45 + rnd() * 0.6, laenge * 0.3), hoch = Math.min(C.stueckHoehe, 0.3 + rnd() * 0.45), du = breite / laenge;
    if (u + du > 0.92) break;
    const p = punkt(u + du / 2), farbe = FARBEN[Math.floor(rnd() * FARBEN.length)];
    const q = new THREE.PlaneGeometry(breite, hoch, 2, 3).translate(0, -hoch / 2, 0);
    q.rotateY(Math.atan2(dx, dz) + Math.PI / 2).translate(p[0], p[1] - 0.02, p[2]);
    faerbe(q, farbe, rnd() * 6.28, hoch, p[1]);
    teile.push(q);
    info.stuecke++;
    info.tiefsteWaesche = Math.min(info.tiefsteWaesche, p[1] - 0.02 - hoch);
    u += du + 0.02 + rnd() * 0.06;
  }
  const geo = mergeGeometries(teile.map((q) => (q.index ? q.toNonIndexed() : q)));
  for (const q of teile) q.dispose();
  geo.computeBoundingSphere();
  const netz = new THREE.Mesh(geo, material);
  netz.name = 'stadt-waesche';
  netz.castShadow = true;
  return { netz, info, mitte: { x: (ax + bx) / 2, z: (az + bz) / 2 } };
}

// Farbe und Schwung je Ecke
function faerbe(geo, farbe, phase, hoch, leineY) {
  const n = geo.attributes.position.count, c = new THREE.Color(farbe), col = new Float32Array(n * 3), sch = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b; sch[i * 3] = phase; sch[i * 3 + 1] = hoch; sch[i * 3 + 2] = leineY; }
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  geo.setAttribute('aSchwung', new THREE.BufferAttribute(sch, 3));
  if (geo.attributes.uv) geo.deleteAttribute('uv');
}
