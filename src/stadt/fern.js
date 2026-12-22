// Fernansicht der Stadt (Mega-Auftrag S2, ST5.1): ein einziges Netz mit wenigen Dreiecken für große Entfernung. Mauerring
// als Band mit gezahnter Krone, Türme und Tortürme als Quader mit Zeltdach, Häuser als Kasten mit Satteldach in der
// Dachfarbe, die Kirche als Langhaus mit Westturm. Gleiche Lage und Höhen wie der Nahbau (src/stadt/bau.js), aber ohne
// Fenster, Fachwerk, Zinnen im Einzelnen und Wehrgang.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { belege } from '../dorf/flaechen.js';

const P = Math.PI;
const ZIEGEL = 0xd27c5c;

// Kasten mit Satteldach (First entlang z) als ein Körper: 8 Ecken, Dachflächen und Giebel
function hausKoerper(b, t, h, first) {
  const x = b / 2, z = t / 2;
  const pos = [
    // Wände (vier Seiten, je zwei Dreiecke), Giebel vorn und hinten, Dachflächen
    -x, 0, z, x, 0, z, x, h, z, -x, 0, z, x, h, z, -x, h, z,
    x, 0, -z, -x, 0, -z, -x, h, -z, x, 0, -z, -x, h, -z, x, h, -z,
    x, 0, z, x, 0, -z, x, h, -z, x, 0, z, x, h, -z, x, h, z,
    -x, 0, -z, -x, 0, z, -x, h, z, -x, 0, -z, -x, h, z, -x, h, -z,
    -x, h, z, x, h, z, 0, first, z,
    x, h, -z, -x, h, -z, 0, first, -z,
  ];
  const wand = new THREE.BufferGeometry();
  wand.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  wand.computeVertexNormals();
  const ue = 0.35, dach = [
    -x - ue, h - 0.3, z + 0.2, 0, first, z + 0.2, 0, first, -z - 0.2, -x - ue, h - 0.3, z + 0.2, 0, first, -z - 0.2, -x - ue, h - 0.3, -z - 0.2,
    0, first, z + 0.2, x + ue, h - 0.3, z + 0.2, x + ue, h - 0.3, -z - 0.2, 0, first, z + 0.2, x + ue, h - 0.3, -z - 0.2, 0, first, -z - 0.2,
  ];
  const d = new THREE.BufferGeometry();
  d.setAttribute('position', new THREE.Float32BufferAttribute(dach, 3));
  d.computeVertexNormals();
  return { wand, dach: d };
}

export function baueFernansicht(P0, gebaeude, { hoehe }) {
  const teile = [];
  const setze = (geo, farbe, toenung, x, y, z, dreh) => {
    // (ohne Index: alle Teile in derselben Form für das Zusammenfügen)
    const g = geo.index ? geo.toNonIndexed() : geo;
    if (!g.attributes.uv) g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2));
    belege(g, farbe, 1, { toenung, geschuetzt: false });
    g.rotateY(dreh); g.translate(x, y, z); teile.push(g);
  };
  // Häuser und Sonderbauten nach den gebauten Maßen (gebaeude aus dem Nahbau)
  for (const g of gebaeude) {
    if (g.art === 'tor' || g.art === 'kirche') continue;
    const h = g.hoehe, first = h + (g.b / 2) * (g.art === 'wohnturm' ? 0.9 : 1.15);
    const k = hausKoerper(g.b, g.t, h, first);
    const stein = g.art === 'steinhaus' || g.art === 'wohnturm' || g.art === 'schmiede';
    setze(k.wand, stein ? 'stein' : 'lehm', null, g.x, g.y0, g.z, g.dreh);
    setze(k.dach, stein ? 'schindel' : (g.dach === 'stroh' ? 'stroh' : 'schindel'), stein ? ZIEGEL : null, g.x, g.y0, g.z, g.dreh);
  }
  // Kirche: Langhaus mit Satteldach und Westturm mit Zeltdach
  const ki = gebaeude.find((g) => g.art === 'kirche');
  if (ki) {
    const k = hausKoerper(ki.b, ki.t - 8, 12, 12 + ki.b * 0.35);
    setze(k.wand, 'kalk', null, ki.x - Math.sin(ki.dreh) * 4, ki.y0, ki.z - Math.cos(ki.dreh) * 4, ki.dreh);
    setze(k.dach, 'schindel', ZIEGEL, ki.x - Math.sin(ki.dreh) * 4, ki.y0, ki.z - Math.cos(ki.dreh) * 4, ki.dreh);
    const tx = ki.x + Math.sin(ki.dreh) * (ki.t / 2 - 4), tz = ki.z + Math.cos(ki.dreh) * (ki.t / 2 - 4);
    setze(new THREE.BoxGeometry(8, 27, 8).translate(0, 13.5, 0), 'stein', null, tx, ki.y0, tz, ki.dreh);
    setze(new THREE.ConeGeometry(Math.SQRT1_2, 1, 4, 1).rotateY(P / 4).scale(8.5, 9, 8.5).translate(0, 31.5, 0), 'schindel', ZIEGEL, tx, ki.y0, tz, ki.dreh);
  }
  // Mauerring als Band (je Abschnitt ein Kasten), Türme und Tore als Quader mit Zeltdach
  const M = P0.mauerDaten, krone = M.wehrgang + 0.6 + 0.55 + M.zinne.hoehe * 0.5;
  for (const a of P0.abschnitte) {
    const n = Math.max(1, Math.round(a.laenge / 12));
    for (let i = 0; i < n; i++) {
      const u0 = (a.laenge * i) / n, u1 = (a.laenge * (i + 1)) / n, L = u1 - u0;
      const x = a.a.x + a.rx * (u0 + L / 2), z = a.a.z + a.rz * (u0 + L / 2), y = hoehe(x, z);
      setze(new THREE.BoxGeometry(L + 0.3, krone + 1.5, M.staerke).translate(0, (krone + 1.5) / 2 - 1.5, 0), 'stein', null, x, y, z, Math.atan2(a.rx, a.rz) + P / 2);
    }
  }
  for (const t of [...P0.tuerme, ...P0.tore]) {
    const y = hoehe(t.x, t.z), b = t.breite, d = t.tiefe, H = t.hoehe;
    setze(new THREE.BoxGeometry(b, H + 1, d).translate(0, (H + 1) / 2 - 1, 0), 'stein', null, t.x, y, t.z, t.gier);
    if (t.durchfahrt) setze(new THREE.ConeGeometry(Math.SQRT1_2, 1, 4, 1).rotateY(P / 4).scale(b + 0.5, 6.5, d + 0.5).translate(0, H + 3.25, 0), 'schindel', ZIEGEL, t.x, y, t.z, t.gier);
  }
  const geo = mergeGeometries(teile);
  for (const q of teile) q.dispose();
  geo.computeBoundingSphere();
  return { geo, dreiecke: geo.attributes.position.count / 3 };
}
