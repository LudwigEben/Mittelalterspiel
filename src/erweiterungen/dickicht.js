// Dichter Wald (Etappe M9): Dickichte aus Hasel, Schlehe, Holunder und Brombeere, durch die weder die Figur noch das
// Pferd kommt. Mit einer Axt (aus der Ausrüstung oder beim Schmied gekauft) lässt sich Strauch für Strauch ein Weg
// freihacken: mehrere Hiebe, jeder kostet Ausdauer; jeder gefällte Strauch bringt ein Holzscheit. Aus dem Stock treiben
// neue Ruten aus, nach einem Spieljahr ist der Strauch wieder dicht. Rotwild und Rehe fliehen hinein und bleiben eine
// Weile in der Deckung (Schnittstelle versteck() für src/tiere/verhalten.js). Ein Netz je Dickicht (Instanzen), die
// Sperren sind Zylinder der Physik mit der Kennung „dickicht“ (Wild geht hindurch). Orte: src/daten/dickicht.js.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { DICKICHTE, STRAEUCHER } from '../daten/dickicht.js';
import { PFLANZEN, KAHLER_STRAUCH } from '../daten/pflanzen.js';
import { zufallsgenerator } from '../kern/rauschen.js';
import { hyp } from '../kern/mathe.js';
import { kurztonVon } from '../ton/kurzton.js';

const TEXT = {
  ziel: 'Dickicht hacken',
  zuDicht: 'Zu dicht, hier kommt niemand durch. Mit einer Axt ließe sich ein Weg schlagen; der Schmied verkauft eine.',
  zuDichtPferd: 'Zu dicht für das Pferd.',
  muede: 'Außer Atem. Erst kurz verschnaufen.',
  gefaellt: (n) => `Strauch gefällt. +${n} ${n === 1 ? 'Holzscheit' : 'Holzscheite'}`,
};

// (gleiche Ecken bekommen den gleichen Versatz: keine Risse zwischen den Flächen)
const streu = (x, y, z) => { const s = Math.sin(x * 12.9898 + y * 78.233 + z * 37.719) * 43758.5453; return s - Math.floor(s); };
function faerbe(geo, fn) {
  const p = geo.attributes.position, c = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i++) { const [r, g, b] = fn(p.getX(i), p.getY(i), p.getZ(i)); c[i * 3] = r; c[i * 3 + 1] = g; c[i * 3 + 2] = b; }
  geo.setAttribute('color', new THREE.BufferAttribute(c, 3));
  geo.deleteAttribute('uv');
  return geo;
}
// Gekreuzte senkrechte Karten für das Strauchbild (wie der Unterwuchs): Breite 1, Höhe 1, Fuß am Boden
function kartenGeometrie(n) {
  const pos = [], uv = [], nor = [], idx = [];
  for (let k = 0; k < n; k++) {
    const w = (k / n) * Math.PI, c = Math.cos(w), s = Math.sin(w), o = k * 4;
    for (const [x, y] of [[-0.5, 0], [0.5, 0], [0.5, 1], [-0.5, 1]]) { pos.push(x * c, y, x * s); uv.push(x + 0.5, y); nor.push(0, 1, 0); }
    idx.push(o, o + 1, o + 2, o, o + 2, o + 3);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setIndex(idx);
  return g;
}
// Ohne Bilder (Stufe „einfach“): Strauch aus vielen kleinen, unregelmäßigen Laubklumpen über ein paar Ruten, Höhe 1,
// Halbmesser etwa 0,55 (Instanzen skalieren)
function strauchGeometrie() {
  const teile = [];
  for (const [x, y, z, r, ry] of [[0, 0.4, 0, 0.36, 0.3], [0.3, 0.5, 0.14, 0.27, 0.24], [-0.28, 0.55, -0.1, 0.28, 0.25], [0.06, 0.78, -0.16, 0.24, 0.2], [-0.12, 0.28, 0.32, 0.26, 0.2],
    [0.2, 0.24, -0.32, 0.24, 0.19], [-0.32, 0.26, 0.12, 0.22, 0.18], [0.34, 0.28, -0.04, 0.22, 0.18], [-0.05, 0.62, 0.22, 0.24, 0.2], [0.14, 0.68, -0.36, 0.2, 0.17], [-0.24, 0.78, 0.06, 0.2, 0.16]]) {
    const g = new THREE.IcosahedronGeometry(1, 0), p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const a = p.getX(i), b = p.getY(i), c = p.getZ(i), k = 0.82 + 0.36 * streu(a + x, b + y, c + z);
      p.setXYZ(i, a * k, b * (0.85 + 0.3 * streu(c, a, b + x)), c * k);
    }
    g.scale(r, ry, r).translate(x, y, z);
    g.computeVertexNormals();
    teile.push(faerbe(g, (px, py, pz) => { const v = (0.5 + 0.5 * Math.min(1, Math.max(0, py / 0.95))) * (0.9 + 0.2 * streu(px, py, pz)); return [v, v, v]; }));
  }
  for (const [x, z, w] of [[0.12, 0.05, 0.3], [-0.1, -0.08, -0.4], [0.02, 0.16, 0.1]]) {
    const g = new THREE.CylinderGeometry(0.02, 0.035, 0.42, 4).toNonIndexed();
    g.rotateZ(w).translate(x, 0.18, z);
    teile.push(faerbe(g, () => [0.42, 0.42, 0.42]));
  }
  return mergeGeometries(teile);
}
// Stock nach dem Hieb: kurze Stummel und frische Ruten (eigene Farben; die Instanz dunkelt im Winter ab)
function stockGeometrie() {
  const teile = [];
  for (const [x, z, h, w] of [[0, 0, 0.3, 0.1], [0.13, 0.06, 0.22, -0.2], [-0.1, 0.1, 0.26, 0.25], [0.04, -0.13, 0.18, -0.1]]) {
    const g = new THREE.CylinderGeometry(0.03, 0.05, h, 5).toNonIndexed();
    g.translate(0, h / 2, 0).rotateZ(w).translate(x, 0, z);
    teile.push(faerbe(g, (px, py) => (py > h - 0.02 ? [0.78, 0.66, 0.46] : [0.36, 0.28, 0.2])));
  }
  for (const [x, z, h, w, u] of [[0.05, 0.02, 0.55, 0.25, 0.3], [-0.08, 0.06, 0.45, -0.3, -0.2], [0.1, -0.08, 0.5, 0.15, -0.5], [-0.02, -0.1, 0.4, -0.2, 0.6]]) {
    const g = new THREE.ConeGeometry(0.018, h, 3).toNonIndexed();
    g.translate(0, h / 2, 0).rotateZ(w).rotateX(u * 0.4).translate(x, 0.1, z);
    teile.push(faerbe(g, () => [0.36, 0.5, 0.22]));
  }
  return mergeGeometries(teile);
}

export default {
  id: 'dickicht',
  reihenfolge: 40,
  erzeuge(K) {
    const C = K.CONFIG.dickicht, G = K.gelaende, f = K.f, I = K.interaktion, N = K.natur;
    const ton = kurztonVon(K);
    const melde = (text, art = '', dauer = 3500) => K.ui.meldung(text, art, dauer);
    const stunden = () => K.tageslauf.zustand.stunden;
    const tasche = () => K.erweiterungen.tasche || null;
    const hatAxt = () => K.inventar.traegt('axt') || (K.inventar.zustand.sachen.axt || 0) > 0;
    const zuFuss = () => K.reiten.zustand.zustand === 'frei';
    let stufe = (K.stufe && K.stufe.name) || 'mittel';

    // ------------------------------------------------------------------ Aufbau: Sträucher, Sperren, Netze
    // Mit Bildern: gekreuzte Karten aus dem Pflanzenbild des Unterwuchses (Hasel, Holunder; im Winter der kahle
    // Strauch), Herbstfärbung und Schnee im Shader. Ohne Bilder (Stufe „einfach“): Klumpen mit Farben je Jahreszeit.
    const kartenGeo = kartenGeometrie(4), strauchGeo = strauchGeometrie(), stockGeo = stockGeometrie();
    const wellen = /* glsl */ `
          vec3 dOrt = (instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0)).xyz;
          float dWelle = 0.55 + 0.45 * sin(uZeit * 1.6 + dOrt.x * 0.7 + dOrt.z * 0.5);`;
    const klotzMat = new THREE.MeshLambertMaterial({ vertexColors: true });
    klotzMat.onBeforeCompile = (shader) => {
      Object.assign(shader.uniforms, { uWind: N.uWind, uZeit: N.uZeit });
      shader.vertexShader = shader.vertexShader
        .replace('#include <common>', '#include <common>\nuniform vec3 uWind; uniform float uZeit;')
        .replace('#include <begin_vertex>', /* glsl */ `#include <begin_vertex>${wellen}
          transformed.xz += uWind.xz * (uWind.y * 0.07 * position.y * position.y * dWelle);`);
    };
    klotzMat.customProgramCacheKey = () => 'dickicht-kloetze';
    let textur = null, kartenMat = null;
    function kartenMaterial() {
      const m = new THREE.MeshLambertMaterial({ map: textur, alphaTest: 0.42, side: THREE.DoubleSide });
      m.onBeforeCompile = (shader) => {
        Object.assign(shader.uniforms, { uWind: N.uWind, uZeit: N.uZeit, uKahl: N.uKahl, uHerbst: N.uHerbst, uSchnee: N.uSchnee, uKahlFeld: { value: new THREE.Vector3(...KAHLER_STRAUCH) } });
        shader.vertexShader = shader.vertexShader
          .replace('#include <common>', /* glsl */ `#include <common>
            attribute vec4 aFeld; uniform vec3 uWind; uniform float uZeit; uniform float uKahl; uniform vec3 uKahlFeld;
            varying vec2 vDUv; varying float vDKahl; varying float vDHoch;`)
          .replace('#include <begin_vertex>', /* glsl */ `#include <begin_vertex>${wellen}
            transformed.xz += uWind.xz * (uWind.y * 0.05 * uv.y * uv.y * dWelle);
            vec2 dFeld = aFeld.xy; float dKante = aFeld.z;
            vDKahl = 0.0;
            if (uKahl * 1.3 - aFeld.w * 0.3 > 0.5) { vDKahl = 1.0; dFeld = uKahlFeld.xy; dKante = uKahlFeld.z; }
            vDUv = dFeld + (uv * 0.96 + 0.02) * dKante; vDHoch = uv.y;`);
        shader.fragmentShader = shader.fragmentShader
          .replace('#include <common>', /* glsl */ `#include <common>
            uniform float uHerbst; uniform float uSchnee; varying vec2 vDUv; varying float vDKahl; varying float vDHoch;`)
          .replace('#include <map_fragment>', 'diffuseColor *= texture2D(map, vDUv);')
          .replace('#include <color_fragment>', /* glsl */ `#include <color_fragment>
            float dGruen = clamp((diffuseColor.g - max(diffuseColor.r, diffuseColor.b)) * 12.0, 0.0, 1.0) * (1.0 - vDKahl);
            float dHell = dot(diffuseColor.rgb, vec3(0.3, 0.55, 0.15));
            diffuseColor.rgb = mix(diffuseColor.rgb, vec3(1.0, 0.62, 0.2) * (0.12 + dHell * 2.6), dGruen * uHerbst * 0.75);
            if (vDKahl > 0.5) diffuseColor.rgb = diffuseColor.rgb * 0.55 + 0.06;
            diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.92, 0.94, 0.97), uSchnee * (0.15 + 0.45 * vDHoch));`)
          .replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\nnormal = normalize(vNormal);');
      };
      m.customProgramCacheKey = () => 'dickicht-karten';
      return m;
    }
    const stockMat = new THREE.MeshLambertMaterial({ vertexColors: true });
    const gruppe = new THREE.Group();
    gruppe.name = 'dickicht';
    K.szene.add(gruppe);

    const arten = Object.keys(STRAEUCHER);
    const dickichte = DICKICHTE.map((d, nr) => {
      const rnd = zufallsgenerator(K.WELT.seed + 911 + nr * 37), s1 = rnd() * 6.3, s2 = rnd() * 6.3;
      const cos = Math.cos(d.dreh), sin = Math.sin(d.dreh), R = d.r * d.streck + C.rand + 1;
      // (unregelmäßiger Rand: Halbmesser je Richtung)
      const grenze = (w) => d.r * (0.84 + 0.12 * Math.sin(3 * w + s1) + 0.07 * Math.sin(5 * w + s2));
      const buesche = [];
      for (let gz = -R; gz <= R; gz += C.raster) for (let gx = -R; gx <= R; gx += C.raster) {
        const jx = gx + (rnd() - 0.5) * 0.36, jz = gz + (rnd() - 0.5) * 0.36, z1 = rnd(), z2 = rnd(), z3 = rnd(), z4 = rnd();
        const lx = (jx * cos - jz * sin) / d.streck, lz = jx * sin + jz * cos, ab = hyp(lx, lz), g = grenze(Math.atan2(lx, lz));
        const kern = ab <= g;
        if (!kern && (ab > g + C.rand || z1 < 0.4)) continue;
        const x = d.x + jx, z = d.z + jz;
        if (G.wassertiefe(x, z) > 0 || G.wasserpegel(x, z) !== -Infinity || G.wegBaumfrei(x, z) || G.inEbene(x, z)) continue;
        // Art: am Rand Brombeerranken, innen nach Anteil
        let art = 'brombeere';
        if (kern) { let a = z2; for (const n of arten) { a -= STRAEUCHER[n].anteil; if (a <= 0) { art = n; break; } } }
        const S = STRAEUCHER[art];
        const hoehe = kern ? S.hoehe[0] + z3 * (S.hoehe[1] - S.hoehe[0]) : 0.55 + z3 * 0.35;
        buesche.push({ nr: buesche.length, x, z, y: G.hoehe(x, z), kern, art, hoehe, breite: S.breite * (kern ? 1.5 : 1.25) * (0.9 + 0.2 * z4), dreh: z4 * 6.283, zufall: z3,
          k: null, gefaellt: null, wuchs: 1, schaden: 0, wackeln: 0, wackelRicht: 0 });
      }
      for (const b of buesche) if (b.kern) { b.k = K.physik.zylinder({ x: b.x, z: b.z, r: C.sperre, y0: b.y - 0.4, y1: b.y + 2.6 }); b.k.dickicht = true; }
      const kloetze = new THREE.InstancedMesh(strauchGeo, klotzMat, buesche.length), stock = new THREE.InstancedMesh(stockGeo, stockMat, buesche.length);
      kloetze.name = `dickicht-${d.id}`; stock.name = `dickicht-${d.id}-stoecke`;
      kloetze.castShadow = true; kloetze.receiveShadow = true; stock.receiveShadow = true;
      gruppe.add(kloetze, stock);
      const ziel = I.fuegeZielHinzu({ art: 'dickicht', id: `dickicht-${d.id}`, x: d.x, y: G.hoehe(d.x, d.z), z: d.z, r: C.reichweite, aktiv: false, busch: null });
      return { ...d, nr, buesche, kloetze, karten: null, stock, ziel, y: G.hoehe(d.x, d.z), weite: R, gesehen: false,
        // (das jeweils sichtbare Netz der Sträucher: Karten mit Bild, sonst Klumpen)
        get laub() { return this.karten && this.karten.visible !== false && mitBild ? this.karten : this.kloetze; } };
    });
    // Karten je Dickicht (erst, wenn das Pflanzenbild da ist): Feld des Bilds je Strauch
    // (Felder des Pflanzenbilds: Hasel; Holunder mit seinen weißen Dolden; Schlehe und Brombeere dunkler getönte Hasel)
    const FELD = { hasel: PFLANZEN.hasel.feld, schlehe: PFLANZEN.hasel.feld, holunder: PFLANZEN.holunder.feld, brombeere: PFLANZEN.hasel.feld };
    let mitBild = false;
    function baueKarten(D) {
      const geo = kartenGeo.clone(), feld = new Float32Array(D.buesche.length * 4);
      for (const b of D.buesche) feld.set([...FELD[b.art], b.zufall], b.nr * 4);
      geo.setAttribute('aFeld', new THREE.InstancedBufferAttribute(feld, 4));
      const n = new THREE.InstancedMesh(geo, kartenMat, D.buesche.length);
      // (keine Schatten der Karten: Der Schattendurchgang kennt die Felder des Pflanzenbilds nicht, wie beim Unterwuchs)
      n.name = `dickicht-${D.id}-karten`; n.castShadow = false; n.receiveShadow = true;
      gruppe.add(n);
      D.karten = n;
    }
    function wendeBilder() {
      const an = !!(K.medien.zustand && K.medien.zustand.texturenAn);
      if (an && !textur) textur = K.medien.textur('pflanzen');
      mitBild = an && !!textur;
      if (mitBild && !kartenMat) kartenMat = kartenMaterial();
      if (mitBild) for (const D of dickichte) if (!D.karten) baueKarten(D);
      farbStand = ''; alleSetzen(); faerbeAlle();
    }

    // ------------------------------------------------------------------ Darstellung je Strauch
    const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), q2 = new THREE.Quaternion(), p3 = new THREE.Vector3(), s3 = new THREE.Vector3();
    const hoch = new THREE.Vector3(0, 1, 0), achse = new THREE.Vector3(), farbe = new THREE.Color(), NULL = new THREE.Matrix4();
    // Verborgen (Mega-Auftrag 8.4): winzig und 2 m unter dem Strauch statt Größe 0 am Weltursprung (dort zeichnete das iPad
    // eine senkrechte Linie; Größe 0 ergibt im Shader Teilungen durch 0)
    const verborgen = (b) => NULL.makeScale(1e-3, 1e-3, 1e-3).setPosition(b.x, b.y - 2, b.z);
    function setzeStrauch(D, b, zeit = 0) {
      // Laub: voll, nach dem Hieb kleiner, nachwachsend mit dem Wuchs; Stock: sichtbar, bis die Ruten ihn verdecken
      const w = b.gefaellt === null ? 1 - 0.1 * b.schaden : b.wuchs < 0.06 ? 0 : 0.22 + 0.78 * b.wuchs;
      q.setFromAxisAngle(hoch, b.dreh);
      if (b.wackeln > 0) { achse.set(Math.cos(b.wackelRicht), 0, -Math.sin(b.wackelRicht)); q2.setFromAxisAngle(achse, 0.14 * b.wackeln * Math.sin(zeit * 38)); q.premultiply(q2); }
      const breit = 0.4 + 0.6 * w;
      if (w <= 0) D.kloetze.setMatrixAt(b.nr, verborgen(b));
      else D.kloetze.setMatrixAt(b.nr, m4.compose(p3.set(b.x, b.y - 0.12, b.z), q, s3.set(b.breite * breit, b.hoehe * w, b.breite * breit)));
      if (D.karten) {
        // (Karten: das Strauchbild ist etwas breiter als hoch; Brombeerranken am Rand flach und breit)
        const kb = b.kern ? b.hoehe * 1.35 : b.breite * 1.5;
        if (w <= 0) D.karten.setMatrixAt(b.nr, verborgen(b));
        else D.karten.setMatrixAt(b.nr, m4.compose(p3.set(b.x, b.y - 0.15, b.z), q, s3.set(kb * breit, b.hoehe * w * 1.4, kb * breit)));
      }
      const st = b.gefaellt !== null && b.wuchs < 0.6 ? 1 : 0;
      if (!st) D.stock.setMatrixAt(b.nr, verborgen(b));
      else D.stock.setMatrixAt(b.nr, m4.compose(p3.set(b.x, b.y - 0.03, b.z), q.setFromAxisAngle(hoch, b.dreh), s3.set(1.4, 1 + b.wuchs, 1.4)));
    }
    function erneuere(D, grenzen = false) {
      for (const n of [D.kloetze, D.karten, D.stock]) {
        if (!n) continue;
        n.instanceMatrix.needsUpdate = true;
        if (grenzen) n.computeBoundingSphere();
      }
    }
    function alleSetzen() {
      for (const D of dickichte) {
        for (const b of D.buesche) setzeStrauch(D, b);
        erneuere(D, true);
      }
    }
    // Farben nach Jahreszeit: Grün, Blüte (Schlehe im frühen Frühling), Herbstlaub, kahle Zweige, Schnee
    // (Farben der Datendatei sind sRGB-Werte; ohne Angabe nähme three.js sie als linear, viel zu hell)
    let farbStand = '';
    function faerbeAlle() {
      const j = K.jahr.werte, kahl = N.uKahl.value, herbst = N.uHerbst.value, schnee = K.wetter.zustand.schneedecke || 0;
      const bluete = j.jahreszeit === 'fruehling' ? Math.max(0, 1 - j.fortschritt / 0.45) : 0;
      const stand = [kahl, herbst, bluete, schnee, mitBild].map((v) => (typeof v === 'number' ? v.toFixed(2) : v)).join();
      if (stand === farbStand) return;
      farbStand = stand;
      for (const D of dickichte) {
        for (const b of D.buesche) {
          const S = STRAEUCHER[b.art], hell = 0.86 + 0.28 * b.zufall, c = [0, 1, 2].map((i) => {
            let v = S.gruen[i] + (S.herbst[i] - S.gruen[i]) * herbst;
            v += (S.kahl[i] - v) * kahl;
            if (S.bluete) v += (S.bluete[i] - v) * 0.6 * bluete * (0.6 + 0.4 * b.zufall);
            v += ([0.8, 0.82, 0.86][i] - v) * 0.3 * schnee;
            return v * hell;
          });
          D.kloetze.setColorAt(b.nr, farbe.setRGB(c[0], c[1], c[2], THREE.SRGBColorSpace));
          // (Karten: das Bild trägt die Farbe; je Art nur ein Ton und etwas Helligkeit, Schlehe dunkler)
          if (D.karten) { const t = STRAEUCHER[b.art].ton || [1, 1, 1]; D.karten.setColorAt(b.nr, farbe.setRGB(t[0] * hell, t[1] * hell, t[2] * hell)); }
          const st = 1 - 0.45 * kahl;
          D.stock.setColorAt(b.nr, farbe.setRGB(st, st * (1 - 0.15 * kahl), st * (1 - 0.2 * kahl)));
        }
        D.kloetze.instanceColor.needsUpdate = true; D.stock.instanceColor.needsUpdate = true;
        if (D.karten) D.karten.instanceColor.needsUpdate = true;
      }
    }
    alleSetzen(); faerbeAlle();
    K.ereignisse.an('texturen', wendeBilder);

    // ------------------------------------------------------------------ Hacken
    // (der nächste dichte Strauch vor der Figur in Reichweite; das Ziel steht am Rand seiner Sperre)
    function naechsterStrauch(D) {
      let best = null, wert = Infinity;
      const fx = Math.sin(f.gier), fz = Math.cos(f.gier);
      for (const b of D.buesche) {
        if (!b.kern || b.gefaellt !== null) continue;
        const dx = b.x - f.pos.x, dz = b.z - f.pos.z, d = hyp(dx, dz), rand = d - C.sperre;
        if (rand > C.reichweite) continue;
        const v = rand - 0.6 * (d > 0.01 ? (dx * fx + dz * fz) / d : 1);
        if (v < wert) { wert = v; best = b; }
      }
      return best;
    }
    function zielNachfuehren() {
      for (const D of dickichte) {
        const t = D.ziel, nah = hyp(f.pos.x - D.x, f.pos.z - D.z) < D.weite + 3;
        const b = nah && zuFuss() ? naechsterStrauch(D) : null;
        t.busch = b; t.aktiv = !!b;
        if (b) {
          const dx = f.pos.x - b.x, dz = f.pos.z - b.z, d = hyp(dx, dz) || 1;
          t.x = b.x + (dx / d) * C.sperre; t.z = b.z + (dz / d) * C.sperre; t.y = G.hoehe(t.x, t.z);
        }
      }
    }
    // Haltung der Hände relativ zum Becken: vor, hoch, rechts (m) je Hand (r: rechte, l: linke)
    const HALTUNG = {
      grund: { r: [0.3, 0.04, 0.14], l: [0.28, -0.06, 0.02], kippen: 0, neigung: 0, tief: 0 },
      // (kippen: Neigung der Axt in der Hand; positiv richtet den Stiel auf, negativ senkt den Kopf nach vorn)
      oben: { r: [0.0, 0.8, 0.24], l: [0.06, 0.58, 0.17], kippen: 1.9, neigung: -0.06, tief: 0 },
      unten: { r: [0.5, 0.02, 0.07], l: [0.42, -0.08, 0.03], kippen: -0.55, neigung: 0.3, tief: 0.07 },
    };
    const weich = (x) => { const t = Math.max(0, Math.min(1, x)); return t * t * (3 - 2 * t); };
    function halte(c, von, nach, k) {
      const S = c.pose, A = HALTUNG[von], B = HALTUNG[nach], r = c.rechts(), fx = Math.sin(S.gier), fz = Math.cos(S.gier);
      const rx = Math.cos(S.gier) * c.seite(r), rz = -Math.sin(S.gier) * c.seite(r);
      for (const [hand, i] of [['r', r], ['l', 1 - r]]) {
        const a = A[hand], b = B[hand], v = a[0] + (b[0] - a[0]) * k, h = a[1] + (b[1] - a[1]) * k, s = a[2] + (b[2] - a[2]) * k;
        S.hand[i].set(S.x + fx * v + rx * s, S.y + h, S.z + fz * v + rz * s); S.handGewicht[i] = 1;
      }
      S.neigung = A.neigung + (B.neigung - A.neigung) * k;
      S.y -= A.tief + (B.tief - A.tief) * k;
      const T = tasche();
      if (T) T.zustand.kippen = A.kippen + (B.kippen - A.kippen) * k;
    }
    const teilchen = () => (K.erweiterungen.feinheiten ? K.erweiterungen.feinheiten.teilchen : null);
    function treffer(D, b) {
      b.schaden++; b.wackeln = 1; b.wackelRicht = Math.atan2(b.x - f.pos.x, b.z - f.pos.z);
      f.ausdauer = Math.max(0, f.ausdauer - C.ausdauer);
      ton.hieb(1);
      const T = teilchen();
      if (T) {
        const px = b.x - Math.sin(b.wackelRicht) * C.sperre * 0.8, pz = b.z - Math.cos(b.wackelRicht) * C.sperre * 0.8, py = b.y + 0.9;
        for (let i = 0; i < 7; i++) T.gib('staub', px, py, pz, (Math.random() - 0.5) * 1.6, 0.4 + Math.random() * 0.8, (Math.random() - 0.5) * 1.6, 0.9 + Math.random() * 0.5, 0.05, Math.random());
        if (N.uHerbst.value > 0.3 && N.uKahl.value < 0.6) for (let i = 0; i < 4; i++) T.gib('laub', px, py + 0.4, pz, (Math.random() - 0.5) * 0.8, -0.4, (Math.random() - 0.5) * 0.8, 2.2, 0.07, Math.random());
      }
      K.ereignisse.melde('dickicht', { art: 'hieb', id: D.id, nr: b.nr });
      if (b.schaden >= C.hiebe) faelle(D, b);
      setzeStrauch(D, b); erneuere(D);
    }
    function faelle(D, b) {
      b.gefaellt = stunden(); b.wuchs = 0; b.schaden = 0; b.k.aus = true;
      for (let i = 0; i < C.holz; i++) K.inventar.nimm('holzscheit');
      ton.knack();
      melde(TEXT.gefaellt(C.holz), 'gut', 2600);
      K.ereignisse.melde('dickicht', { art: 'gefaellt', id: D.id, nr: b.nr });
    }
    I.registriere('dickicht', {
      symbol: 'axt',
      text: (t) => (t.busch && t.busch.gefaellt === null && hatAxt() && zuFuss() ? TEXT.ziel : null),
      anker(t) {
        const b = t.busch, dx = f.pos.x - b.x, dz = f.pos.z - b.z, d = hyp(dx, dz) || 1, a = C.sperre + 0.42;
        let x = b.x + (dx / d) * a, z = b.z + (dz / d) * a;
        // (steht dort ein anderer Strauch, bleibt die Figur, wo sie ist)
        if (K.physik.blockiert(x, z, G.hoehe(x, z), 0.3)) { x = f.pos.x; z = f.pos.z; }
        return { x, z, gier: Math.atan2(b.x - x, b.z - z) };
      },
      ablauf(c) {
        const T = tasche();
        if (c.phase === 'beginn') {
          const b = c.ziel.busch, D = dickichte.find((q0) => q0.ziel === c.ziel);
          if (!b || !D || b.gefaellt !== null) return true;
          if (f.ausdauer < C.ausdauer) { melde(TEXT.muede, '', 2500); return true; }
          f.erholungPause = C.verschnaufen;
          c.daten.b = b; c.daten.D = D; c.daten.von = 'grund'; c.daten.ende = false;
          c.daten.vorher = T ? T.zustand.hand : null;
          if (T) T.zustand.hand = 'axt';
          K.ereignisse.melde('dickicht', { art: 'start', id: D.id });
          c.weiter('ausholen');
          return false;
        }
        const b = c.daten.b, D = c.daten.D;
        f.erholungPause = Math.max(f.erholungPause || 0, C.verschnaufen);
        if (c.gedrueckt) c.daten.ende = true;
        if (c.phase === 'ausholen') {
          halte(c, c.daten.von, 'oben', weich(c.t / C.ausholen));
          if (hyp(c.stick.x, c.stick.y) > 0.5) { c.daten.von = 'oben'; c.daten.ende = true; c.weiter('zurueck'); return false; }
          if (c.t >= C.ausholen) c.weiter('hieb');
        } else if (c.phase === 'hieb') {
          const k = Math.min(1, c.t / C.hieb);
          halte(c, 'oben', 'unten', k * k);
          if (c.t >= C.hieb) {
            c.daten.von = 'unten';
            // (ohne Kraft geht der Hieb ins Leere: kein Treffer)
            if (f.ausdauer < C.ausdauer) { melde(TEXT.muede, '', 2500); c.daten.ende = true; }
            else treffer(D, b);
            if (b.gefaellt !== null || c.daten.ende) c.daten.ende = true;
            else if (f.ausdauer < C.ausdauer) { melde(TEXT.muede, '', 2500); c.daten.ende = true; }
            c.weiter(c.daten.ende ? 'zurueck' : 'nachfedern');
          }
        } else if (c.phase === 'nachfedern') {
          halte(c, 'unten', 'unten', 1);
          if (c.t >= 0.1) c.weiter('ausholen');
        } else if (c.phase === 'zurueck') {
          halte(c, c.daten.von, 'grund', weich(c.t / C.zurueck));
          if (c.t >= C.zurueck) return true;
        }
        return false;
      },
      ende(c) {
        const T = tasche();
        if (T) { T.zustand.kippen = 0; const v = c.daten.vorher; T.zustand.hand = v && (v === 'axt' ? hatAxt() : (K.inventar.zustand.sachen[v] || 0) > 0) ? v : null; }
      },
    });

    // ------------------------------------------------------------------ Hinweis ohne Axt, Kodex, Nachwachsen
    let hinweisUhr = 0, takt = 0;
    function amRand() {
      const pos = zuFuss() ? f.pos : K.pferd.zustand.pos, rad = zuFuss() ? 0.45 : 1.1;
      for (const D of dickichte) {
        if (hyp(pos.x - D.x, pos.z - D.z) > D.weite + 2) continue;
        for (const b of D.buesche) if (b.kern && b.gefaellt === null && hyp(pos.x - b.x, pos.z - b.z) < C.sperre + rad) return true;
      }
      return false;
    }
    function nachwachsen() {
      const jetzt = stunden(), pos = f.pos, ppos = K.pferd.zustand.pos;
      for (const D of dickichte) {
        let geaendert = false;
        for (const b of D.buesche) {
          if (b.gefaellt === null) continue;
          if (jetzt < b.gefaellt) b.gefaellt = jetzt;   // (Zeit zurückgestellt, etwa im Testmenü)
          const w = Math.max(0, Math.min(1, (jetzt - b.gefaellt) / C.nachwachsen));
          if (w >= 1) {
            // (wieder dicht: nur, wenn dort niemand steht)
            if (hyp(pos.x - b.x, pos.z - b.z) < C.sperre + 0.6 || hyp(ppos.x - b.x, ppos.z - b.z) < C.sperre + 1.3) continue;
            b.gefaellt = null; b.wuchs = 1; b.schaden = 0; b.k.aus = false;
            K.ereignisse.melde('dickicht', { art: 'nachgewachsen', id: D.id, nr: b.nr });
          } else if (Math.abs(w - b.wuchs) > 0.01) b.wuchs = w;
          else continue;
          setzeStrauch(D, b); geaendert = true;
        }
        if (geaendert) erneuere(D);
      }
    }

    // ------------------------------------------------------------------ Deckung für das Wild
    // Liefert einen Punkt im Kern des nächsten Dickichts (abgewandt von der Figur bei fx, fz) oder null
    function versteck(t, fx, fz) {
      let best = null, bestD = C.wild.weite;
      for (const D of dickichte) {
        const d = hyp(D.x - t.pos.x, D.z - t.pos.z);
        if (d > bestD) continue;
        // (nicht auf die Figur zu: Richtung zum Dickicht gegen Richtung von der Figur weg)
        const wx = t.pos.x - fx, wz = t.pos.z - fz, wd = hyp(wx, wz) || 1;
        if (d > D.r && ((D.x - t.pos.x) * wx + (D.z - t.pos.z) * wz) / (d * wd) < -0.25) continue;
        if (hyp(D.x - fx, D.z - fz) < D.r + 4) continue;
        best = D; bestD = d;
      }
      if (!best) return null;
      const D = best, weg = Math.atan2(D.x - fx, D.z - fz) + (Math.random() - 0.5) * 1.6, a = D.r * (0.2 + Math.random() * 0.35);
      return { x: D.x + Math.sin(weg) * a, z: D.z + Math.cos(weg) * a, id: D.id, sek: C.wild.bleibSek[0] + Math.random() * (C.wild.bleibSek[1] - C.wild.bleibSek[0]), abstand: C.wild.abstand };
    }
    let versteckGesetzt = false;

    function schritt(dt, lage) {
      if (!versteckGesetzt && K.erweiterungen.tiere && K.erweiterungen.tiere.verhalten) { versteckGesetzt = true; K.erweiterungen.tiere.verhalten.setzeVersteck(versteck); }
      if (lage.pausiert) return;
      zielNachfuehren();
      hinweisUhr -= dt;
      if (hinweisUhr <= 0 && amRand() && (!hatAxt() || !zuFuss()) && (K.f.tempo > 0.5 || (!zuFuss() && K.pferd.zustand.tempo > 0.5))) {
        hinweisUhr = C.hinweisSek;
        melde(zuFuss() ? TEXT.zuDicht : TEXT.zuDichtPferd, '', 5000);
        K.ereignisse.melde('dickicht', { art: 'zuDicht' });
      }
      for (const D of dickichte) {
        if (!D.gesehen && hyp(f.pos.x - D.x, f.pos.z - D.z) < D.weite + 8) { D.gesehen = true; K.ereignisse.melde('dickicht', { art: 'nahe', id: D.id }); }
      }
      takt -= dt;
      if (takt <= 0) { takt = 1; nachwachsen(); }
    }
    let zeit = 0;
    function bild(dt) {
      zeit += dt;
      const k = K.kam.kamera.position, sicht = C.sicht[stufe] || 160;
      for (const D of dickichte) {
        const an = hyp(k.x - D.x, k.z - D.z) < sicht + D.weite;
        D.kloetze.visible = an && !mitBild; D.stock.visible = an;
        if (D.karten) D.karten.visible = an && mitBild;
        if (!an) continue;
        let w = false;
        for (const b of D.buesche) if (b.wackeln > 0) { b.wackeln = Math.max(0, b.wackeln - dt * 2.8); setzeStrauch(D, b, zeit); w = true; }
        if (w) erneuere(D);
      }
      if ((zeit % 2) < dt) faerbeAlle();
    }

    // ------------------------------------------------------------------ Spielstand
    function leere() {
      for (const D of dickichte) for (const b of D.buesche) { b.gefaellt = null; b.wuchs = 1; b.schaden = 0; b.wackeln = 0; if (b.k) b.k.aus = false; }
      for (const D of dickichte) D.gesehen = false;
    }
    return {
      dickichte, versteck, hatAxt, naechsterStrauch,
      schritt, bild,
      qualitaet(q0, name) {
        stufe = name; const sch = !!C.schatten[name];
        for (const D of dickichte) D.kloetze.castShadow = sch;
        wendeBilder();
      },
      get mitBild() { return mitBild; },
      neu() { leere(); alleSetzen(); },
      lies: () => ({ v: 1, gefaellt: Object.fromEntries(dickichte.map((D) => [D.id, D.buesche.filter((b) => b.gefaellt !== null).map((b) => [b.nr, Math.round(b.gefaellt * 100) / 100])]).filter(([, l]) => l.length)) }),
      wende(d) {
        leere();
        if (d && d.v === 1 && d.gefaellt) {
          for (const D of dickichte) {
            for (const [nr, h] of d.gefaellt[D.id] || []) {
              const b = D.buesche[nr];
              if (!b || !b.kern || !Number.isFinite(h)) continue;
              b.gefaellt = h; b.wuchs = Math.max(0, Math.min(1, (stunden() - h) / C.nachwachsen)); b.k.aus = true;
            }
          }
        }
        alleSetzen();
      },
    };
  },
};
