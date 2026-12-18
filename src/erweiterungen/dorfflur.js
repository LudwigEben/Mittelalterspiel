// Flur des Dorfs (Etappe E5): Ackerstreifen mit gewölbtem Profil südlich des Weilers (src/daten/dorfflur.js).
// Ein Netz für den Boden aller Streifen (Erde aus der Feldtextur des Dorfs, darüber die Bodendecke der Frucht)
// und eines für die Halme (Karten mit Alpha-Test, Höhe und Farbe je Art im Shader). Beide folgen dem Jahreslauf:
// Saat im Frühjahr, gelbes Korn im Sommer, Stoppeln im Herbst, Brache. Auf „einfach“ nur der gefärbte Boden.
// Etappe M6: Flechtzaun mit vier Toren, Jahreslauf nach Vorgabe (Keimlinge, hohes Grün, reifes Korn, Ernte mit
// Garbenhocken kurz vor dem Winter, kahle Erde im Winter).
import * as THREE from 'three';
import { FLUR } from '../daten/dorfflur.js';
import { FLAECHEN } from '../daten/dorfflaechen.js';
import { DORFOPTIK, belege } from '../dorf/flaechen.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { mitNatur, NATUR } from '../umwelt/natur.js';
import { zufallsgenerator } from '../kern/rauschen.js';
import { hyp } from '../kern/mathe.js';

const ZEIT = { winter: 0, fruehling: 1, sommer: 2, herbst: 3 };

export default {
  id: 'dorfflur',
  reihenfolge: 26,
  erzeuge(K) {
    const C = K.CONFIG.dorfoptik.flur, G = K.gelaende, namen = Object.keys(FLUR.arten), rnd = zufallsgenerator(K.WELT.seed + 71);
    const gruppe = new THREE.Group();
    gruppe.name = 'dorf-flur';
    K.szene.add(gruppe);
    const U = {
      uFlurHalm: { value: namen.map(() => new THREE.Vector4()) },     // Farbe, Höhe in m
      uFlurDecke: { value: namen.map(() => new THREE.Vector4()) },    // Farbe der Bodendecke, Deckung
      uFlurErde: { value: new THREE.Color(FLAECHEN.acker.farbe) },
      uFlurWind: { value: C.wind },
    };
    const streifen = [];
    const sb = FLUR.breite / FLUR.streifen, x0 = FLUR.x - FLUR.breite / 2, z0 = FLUR.z - FLUR.laenge / 2;
    for (let i = 0; i < FLUR.streifen; i++) streifen.push({ nr: i, art: namen.indexOf(FLUR.folge[i % FLUR.folge.length]), x0: x0 + i * sb + FLUR.rain / 2, x1: x0 + (i + 1) * sb - FLUR.rain / 2, ton: 0.9 + 0.2 * rnd() });
    // Höhe der gewölbten Oberfläche: in der Mitte des Streifens am höchsten, am Rand knapp über dem Gelände
    const woelbung = (s, x) => { const u = (x - s.x0) / (s.x1 - s.x0) * 2 - 1; return C.rand + (C.woelbung - C.rand) * Math.max(0, 1 - u * u) ** 0.8; };
    const hoehe = (s, x, z) => G.hoehe(x, z) + woelbung(s, x);

    // --- Boden der Streifen ----------------------------------------------------------------------------------
    {
      const nz = Math.round(FLUR.laenge / C.schritt), nx = C.spalten, pos = [], farbe = [], art = [], uv = [], idx = [], rand = [];
      for (const s of streifen) {
        const i0 = pos.length / 3;
        for (let iz = 0; iz <= nz; iz++) for (let ix = 0; ix <= nx; ix++) {
          const x = s.x0 + (s.x1 - s.x0) * ix / nx, z = z0 + FLUR.laenge * iz / nz;
          pos.push(x, hoehe(s, x, z), z); farbe.push(s.ton, s.ton, s.ton); art.push(s.art);
          // (Abstand zum Rand des Streifens: Dort ist die Erde offen, die Frucht beginnt erst ein Stück weiter innen)
          rand.push(Math.min(x - s.x0, s.x1 - x, z - z0, z0 + FLUR.laenge - z));
          uv.push((x - s.x0) / FLAECHEN.acker.meter + s.nr * 0.37, z / FLAECHEN.acker.meter);
        }
        for (let iz = 0; iz < nz; iz++) for (let ix = 0; ix < nx; ix++) {
          const a = i0 + iz * (nx + 1) + ix, b = a + nx + 1;
          idx.push(a, b, a + 1, b, b + 1, a + 1);
        }
      }
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      geo.setAttribute('color', new THREE.Float32BufferAttribute(farbe, 3));
      geo.setAttribute('aFlur', new THREE.Float32BufferAttribute(art, 1));
      geo.setAttribute('aFlurRand', new THREE.Float32BufferAttribute(rand, 1));
      geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
      geo.setIndex(idx);
      geo.computeVertexNormals();
      // (Etappe M4: leicht nach vorn versetzt, damit das Gelände am Rand nicht durchscheint und keine Zacken entstehen)
      const mat = mitNatur(new THREE.MeshLambertMaterial({ vertexColors: true, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 }), 'boden'), natur = mat.onBeforeCompile;
      mat.defines = {};
      mat.onBeforeCompile = (shader, r) => {
        natur(shader, r);
        Object.assign(shader.uniforms, U, { uDorfKarte: DORFOPTIK.uDorfKarte });
        shader.vertexShader = shader.vertexShader
          .replace('#include <common>', '#include <common>\nattribute float aFlur; attribute float aFlurRand; varying float vFlur; varying vec2 vFlurUv; varying float vFlurRand;')
          .replace('#include <begin_vertex>', '#include <begin_vertex>\nvFlur = aFlur; vFlurUv = uv; vFlurRand = aFlurRand;');
        shader.fragmentShader = shader.fragmentShader
          .replace('#include <common>', /* glsl */ `#include <common>
            uniform highp sampler2DArray uDorfKarte; uniform vec4 uFlurDecke[${namen.length}]; uniform vec3 uFlurErde;
            varying float vFlur; varying vec2 vFlurUv; varying float vFlurRand;`)
          .replace('#include <color_fragment>', /* glsl */ `#include <color_fragment>
            vec3 flurErde = uFlurErde;
            #ifdef DORF_KARTE
              flurErde = texture(uDorfKarte, vec3(vFlurUv, ${FLAECHEN.acker.lage}.0)).rgb;
            #endif
            // Bodendecke der Frucht: fleckig, je dichter der Bestand, desto geschlossener
            vec4 flurDecke = uFlurDecke[int(vFlur + 0.5)];
            float flurFleck = naturRausch(vNaturWelt.xz * 1.9) * 0.6 + naturRausch(vNaturWelt.xz * 7.3) * 0.4;
            // (Etappe M4: zum Rand hin offene Erde, unregelmäßig, statt Bodendecke bis an die Kante)
            float flurRand = smoothstep(0.15, 0.9, vFlurRand + (flurFleck - 0.5) * 0.5);
            diffuseColor.rgb = vColor.rgb * mix(flurErde, flurDecke.rgb * (0.8 + 0.4 * flurFleck), clamp(flurDecke.a * (0.5 + flurFleck), 0.0, 1.0) * flurRand);
            diffuseColor.rgb *= 0.88 + 0.12 * smoothstep(0.0, 0.25, vFlurRand);`);
      };
      mat.customProgramCacheKey = () => 'dorfflur-boden';
      const netz = new THREE.Mesh(geo, mat);
      netz.receiveShadow = true; netz.name = 'flur-boden';
      gruppe.add(netz);
    }
    const boden = gruppe.children[0];

    // --- Halme: Karten in zufälliger Lage und Richtung (breitwürfige Saat), nur auf den Getreidestreifen -------
    const korn = streifen.filter((s) => FLUR.arten[namen[s.art]].schritte.some((k) => k[1] > 0)), MAX = Math.max(...Object.values(C.halme));
    let halme = null, halmZahl = 0;
    function baueHalme() {
      const pos = new Float32Array(MAX * 12), ang = new Float32Array(MAX * 12), uv = new Float32Array(MAX * 8), nor = new Float32Array(MAX * 12), idx = new Uint32Array(MAX * 6);
      const r2 = zufallsgenerator(K.WELT.seed + 73), b = C.halmBreite / 2;
      for (let i = 0; i < MAX; i++) {
        const s = korn[i % korn.length], x = s.x0 + 0.5 + r2() * (s.x1 - s.x0 - 1), z = z0 + 0.5 + r2() * (FLUR.laenge - 1), w = r2() * Math.PI, zufall = r2();
        const dx = Math.cos(w) * b, dz = Math.sin(w) * b, xa = Math.max(s.x0, Math.min(s.x1, x - dx)), xb = Math.max(s.x0, Math.min(s.x1, x + dx));
        const ya = hoehe(s, xa, z - dz) - 0.03, yb = hoehe(s, xb, z + dz) - 0.03;
        // vier Ecken: unten links, unten rechts, oben rechts, oben links (die Höhe kommt im Shader dazu)
        pos.set([xa, ya, z - dz, xb, yb, z + dz, xb, yb, z + dz, xa, ya, z - dz], i * 12);
        ang.set([s.art, 0, zufall, s.art, 0, zufall, s.art, 1, zufall, s.art, 1, zufall], i * 12);
        const u0 = r2(), u1 = u0 + C.halmBreite / C.halmKachel;
        uv.set([u0, 0, u1, 0, u1, 1, u0, 1], i * 8);
        for (let k = 0; k < 4; k++) nor[i * 12 + k * 3 + 1] = 1;
        idx.set([i * 4, i * 4 + 1, i * 4 + 2, i * 4, i * 4 + 2, i * 4 + 3], i * 6);
      }
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
      geo.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
      geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
      geo.setAttribute('aHalm', new THREE.BufferAttribute(ang, 3));
      geo.setIndex(new THREE.BufferAttribute(idx, 1));
      geo.computeBoundingSphere(); geo.boundingSphere.radius += 2;
      const mat = new THREE.MeshLambertMaterial({ map: K.medien.textur('dorf_getreide'), alphaTest: C.alphaTest, side: THREE.DoubleSide });
      mat.onBeforeCompile = (shader) => {
        Object.assign(shader.uniforms, U, { uWind: NATUR.uWind, uZeit: NATUR.uZeit, uSchnee: NATUR.uSchnee });
        shader.vertexShader = shader.vertexShader
          .replace('#include <common>', /* glsl */ `#include <common>
            attribute vec3 aHalm; uniform vec4 uFlurHalm[${namen.length}]; uniform vec3 uWind; uniform float uZeit; uniform float uSchnee; uniform float uFlurWind;
            varying vec3 vFlurFarbe;`)
          .replace('#include <begin_vertex>', /* glsl */ `#include <begin_vertex>
            vec4 flurH = uFlurHalm[int(aHalm.x + 0.5)];
            float flurHoch = flurH.a * (0.82 + 0.36 * aHalm.z) * (1.0 - 0.7 * uSchnee);
            transformed.y += aHalm.y * flurHoch;
            float flurWelle = sin(uZeit * 2.3 + position.x * 0.5 + position.z * 0.4) + 0.5 * sin(uZeit * 4.9 + position.x * 1.1);
            transformed.xz += uWind.xz * (uWind.y * uFlurWind * (0.3 + flurWelle) * aHalm.y * flurHoch);
            if (flurHoch < 0.02) transformed = vec3(0.0);
            vFlurFarbe = flurH.rgb * (0.82 + 0.36 * aHalm.z);`);
        shader.fragmentShader = shader.fragmentShader
          .replace('#include <common>', '#include <common>\nuniform float uSchnee; varying vec3 vFlurFarbe;')
          .replace('#include <map_fragment>', /* glsl */ `vec4 flurBild = texture2D(map, vMapUv);
            diffuseColor.rgb = mix(vFlurFarbe * (0.45 + 0.85 * flurBild.g), vec3(0.92, 0.94, 0.97), 0.55 * uSchnee);
            diffuseColor.a = flurBild.a;`)
          .replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\nnormal = normalize(vNormal);');
      };
      mat.customProgramCacheKey = () => 'dorfflur-halme';
      halme = new THREE.Mesh(geo, mat);
      halme.receiveShadow = true; halme.name = 'flur-halme';
      gruppe.add(halme);
    }

    // --- Flechtzaun ringsum mit vier Toren (Etappe M6): Staken alle 0,6 m, dazwischen Flechtwerk, dem Gelände
    // folgend; ein Netz mit dem Material des Dorfs, Kollision in Stücken von etwa 6 m ---------------------------
    const Z = FLUR.zaun, zx0 = x0 - Z.abstand, zx1 = x0 + FLUR.breite + Z.abstand, zz0 = z0 - Z.abstand, zz1 = z0 + FLUR.laenge + Z.abstand;
    const zaunTeile = [], zaunStuecke = [];
    {
      const seiten = { nord: [[zx0, zz0], [zx1, zz0]], sued: [[zx0, zz1], [zx1, zz1]], west: [[zx0, zz0], [zx0, zz1]], ost: [[zx1, zz0], [zx1, zz1]] };
      const geo = [], r2 = zufallsgenerator(K.WELT.seed + 79), H = Z.hoehe;
      for (const [seite, [a, b]] of Object.entries(seiten)) {
        const laengsX = a[1] === b[1], von = laengsX ? a[0] : a[1], bis = laengsX ? b[0] : b[1];
        // Lücken der Tore auf dieser Seite
        const luecken = Z.tore.filter((t) => t.seite === seite).map((t) => [t.bei - t.breite / 2, t.bei + t.breite / 2]);
        const frei = (u) => !luecken.some(([p, q]) => u > p && u < q);
        const punkt = (u) => (laengsX ? [u, a[1]] : [a[0], u]);
        let lauf = [];
        const schliesse = () => { if (lauf.length > 1) zaunStuecke.push({ laengsX, von: lauf[0], bis: lauf[lauf.length - 1], c: laengsX ? a[1] : a[0] }); lauf = []; };
        const n = Math.round((bis - von) / 0.6);
        for (let i = 0; i <= n; i++) {
          const u = von + ((bis - von) * i) / n;
          if (!frei(u)) { schliesse(); continue; }
          const [x, z] = punkt(u), y = G.hoehe(x, z), h = H + 0.1 + 0.1 * r2();
          geo.push(belege(new THREE.CylinderGeometry(0.03, 0.04, h, 5).translate(x, y + h / 2 - 0.05, z), 'balken', 0.8, { eigen: [0.2, 0.8] }));
          if (lauf.length) {
            // Flechtwerk zwischen diesem und dem vorigen Staken
            const [px, pz] = punkt(lauf[lauf.length - 1]), py = G.hoehe(px, pz), l = hyp(x - px, z - pz);
            const g2 = new THREE.BoxGeometry(laengsX ? l + 0.04 : 0.07, H - 0.18, laengsX ? 0.07 : l + 0.04);
            g2.translate((x + px) / 2, (y + py) / 2 + 0.12 + (H - 0.18) / 2, (z + pz) / 2);
            geo.push(belege(g2, 'flecht', 1));
          }
          lauf.push(u);
          if (lauf.length > 1 && lauf[lauf.length - 1] - lauf[0] > 6) { const letzt = lauf[lauf.length - 1]; schliesse(); lauf = [letzt]; }
        }
        schliesse();
      }
      const netz = new THREE.Mesh(mergeGeometries(geo), K.dorf.materialien.aussen);
      netz.name = 'flur-zaun'; netz.castShadow = true; netz.receiveShadow = true;
      gruppe.add(netz);
      for (const q of geo) q.dispose();
      // Kollision: je Stück ein flacher Quader vom tiefsten Punkt bis über den höchsten
      for (const t of zaunStuecke) {
        let lo = Infinity, hi = -Infinity;
        for (let u = t.von; u <= t.bis + 0.01; u += 0.6) { const y = G.hoehe(t.laengsX ? u : t.c, t.laengsX ? t.c : u); lo = Math.min(lo, y); hi = Math.max(hi, y); }
        const m = (t.von + t.bis) / 2, hl = (t.bis - t.von) / 2;
        zaunTeile.push(K.physik.quader({ x: t.laengsX ? m : t.c, z: t.laengsX ? t.c : m, y0: lo - 0.3, y1: hi + Z.hoehe - 0.05, hx: t.laengsX ? hl : 0.06, hz: t.laengsX ? 0.06 : hl, dreh: 0, cannonKoerper: false }));
      }
    }

    // --- Ernte (Etappe M6): kurz vor dem Winter stehen auf den Stoppeln Garbenhocken (aneinandergelehnte Garben) ---
    let hocken = null;
    {
      const pos = [], r3 = zufallsgenerator(K.WELT.seed + 83);
      for (const s2 of korn) for (let z = z0 + 3; z < z0 + FLUR.laenge - 2; z += 4.2 + r3() * 1.4) {
        const x = s2.x0 + 1 + r3() * (s2.x1 - s2.x0 - 2);
        pos.push([x, hoehe(s2, x, z), z, r3() * Math.PI]);
      }
      const form = new THREE.ConeGeometry(0.42, 1.05, 7, 1).translate(0, 0.5, 0);
      const mat = new THREE.MeshLambertMaterial({ color: 0xc9a85a });
      hocken = new THREE.InstancedMesh(form, mat, pos.length);
      const m4 = new THREE.Matrix4(), q4 = new THREE.Quaternion(), e4 = new THREE.Euler(), v4 = new THREE.Vector3(), s4 = new THREE.Vector3();
      pos.forEach(([x, y, z, w], i) => { e4.set(0, w, 0.05 * Math.sin(w * 3)); q4.setFromEuler(e4); s4.set(1, 0.9 + 0.2 * ((i * 7) % 5) / 4, 1); hocken.setMatrixAt(i, m4.compose(v4.set(x, y - 0.05, z), q4, s4)); });
      hocken.name = 'flur-hocken'; hocken.castShadow = true; hocken.receiveShadow = true; hocken.visible = false;
      gruppe.add(hocken);
    }

    // --- Jahreslauf ----------------------------------------------------------------------------------------
    const fa = new THREE.Color(), fb = new THREE.Color(), stand = {};
    function setzeZeit(t) {
      namen.forEach((name, n) => {
        const S = FLUR.arten[name].schritte, zahl = S.length;
        let i = zahl - 1;
        for (let k = 0; k < zahl; k++) if (S[k][0] <= t) i = k;
        const a = S[i], b = S[(i + 1) % zahl], dauer = ((b[0] - a[0]) % 4 + 4) % 4 || 4, f = Math.max(0, Math.min(1, (((t - a[0]) % 4 + 4) % 4) / dauer));
        const h = a[1] + (b[1] - a[1]) * f, d = a[4] + (b[4] - a[4]) * f;
        fa.set(a[2]).lerp(fb.set(b[2]), f); U.uFlurHalm.value[n].set(fa.r, fa.g, fa.b, h);
        const halm = fa.getHex();
        fa.set(a[3]).lerp(fb.set(b[3]), f); U.uFlurDecke.value[n].set(fa.r, fa.g, fa.b, d);
        stand[name] = { hoehe: +h.toFixed(3), deckung: +d.toFixed(3), halm, decke: fa.getHex() };
      });
    }
    let zeit = -1;
    return {
      qualitaet(q, name) {
        const an = K.medien.zustand.texturenAn;
        halmZahl = an ? C.halme[name] || 0 : 0;
        if (halmZahl && !halme) baueHalme();
        if (halme) { halme.visible = halmZahl > 0; halme.geometry.setDrawRange(0, halmZahl * 6); }
      },
      bild() {
        const w = K.jahr.werte, t = (ZEIT[w.jahreszeit] ?? 1) + Math.max(0, Math.min(0.999, w.fortschritt));
        if (Math.abs(t - zeit) > 0.002) { zeit = t; setzeZeit(t); hocken.visible = t >= FLUR.ernte[0] && t < FLUR.ernte[1]; }
        // (dieselbe Feldtextur wie das Dorf: an, sobald sie geladen ist)
        const karte = !!DORFOPTIK.uDorfKarte.value;
        if (!!boden.material.defines.DORF_KARTE !== karte) { if (karte) boden.material.defines.DORF_KARTE = 1; else delete boden.material.defines.DORF_KARTE; boden.material.needsUpdate = true; }
      },
      get zustand() {
        return { zeit, arten: JSON.parse(JSON.stringify(stand)), streifen: streifen.map((s) => namen[s.art]), halme: halme && halme.visible ? halmZahl : 0, textur: !!boden.material.defines.DORF_KARTE, dreiecke: boden.geometry.index.count / 3,
          zaun: { stuecke: zaunStuecke.length, rechteck: [zx0, zx1, zz0, zz1], tore: FLUR.zaun.tore }, hocken: hocken.visible ? hocken.count : 0 };
      },
    };
  },
};
