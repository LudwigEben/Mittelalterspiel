// Flur des Dorfs (Etappe E5): Ackerstreifen mit gewölbtem Profil südlich des Weilers (src/daten/dorfflur.js).
// Ein Netz für den Boden aller Streifen (Erde aus der Feldtextur des Dorfs, darüber die Bodendecke der Frucht)
// und eines für die Halme (Karten mit Alpha-Test, Höhe und Farbe je Art im Shader). Beide folgen dem Jahreslauf:
// Saat im Frühjahr, gelbes Korn im Sommer, Stoppeln im Herbst, Brache. Auf „einfach“ nur der gefärbte Boden.
// Etappe M6: Flechtzaun mit vier Toren, Jahreslauf nach Vorgabe (Keimlinge, hohes Grün, reifes Korn, Ernte mit
// Garbenhocken kurz vor dem Winter, kahle Erde im Winter).
// Mega-Auftrag N4: geschlossener Bestand (Deckfläche mit Halmstruktur auf allen Stufen, dazu dichte Büschel um die
// Kamera), Schneise (Segmente in einem Ringpuffer, als Maske über die Flur in den Shadern von Deckfläche, Büscheln und
// Karten), Abdrücke auf der Ackeroberfläche, Rascheln, Schneise im Spielstand.
import * as THREE from 'three';
import { FLUR } from '../daten/dorfflur.js';
import { FLAECHEN } from '../daten/dorfflaechen.js';
import { DORFOPTIK, belege } from '../dorf/flaechen.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { mitNatur, NATUR } from '../umwelt/natur.js';
import { zufallsgenerator } from '../kern/rauschen.js';
import { hyp } from '../kern/mathe.js';
import { kurztonVon } from '../ton/kurzton.js';

const ZEIT = { winter: 0, fruehling: 1, sommer: 2, herbst: 3 };
// (Mega-Auftrag N4) Gemeinsame Shaderzeilen: Schneise aus der Maske (Stärke 0 … 1 und Richtung der gelegten Halme),
// Rauschen, Ansicht für Messungen (uFlurAnsicht 1: Bewuchs und Boden bis 15 m getrennt gefärbt, 2: Höhe über dem Boden)
const MASKE_GLSL = /* glsl */ `
  uniform sampler2D uFlurMaske; uniform vec4 uFlurMaskeOrt; uniform float uFlurLiegt; uniform float uFlurAnsicht;
  vec4 flurSchneise(vec2 xz) { return texture2D(uFlurMaske, (xz - uFlurMaskeOrt.xy) / uFlurMaskeOrt.zw); }
  vec3 flurLage(vec2 xz) { vec4 s = flurSchneise(xz); vec2 r = s.gb * 2.0 - 1.0; float l = length(r); return vec3(s.r, l > 0.02 ? r / l : vec2(0.0)); }
  float flurHash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
  float flurRausch(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
    return mix(mix(flurHash(i), flurHash(i + vec2(1.0, 0.0)), f.x), mix(flurHash(i + vec2(0.0, 1.0)), flurHash(i + vec2(1.0, 1.0)), f.x), f.y); }`;
const ANSICHT_BEWUCHS = /* glsl */ `
  if (uFlurAnsicht > 0.5) {
    if (uFlurAnsicht < 1.5) gl_FragColor = distance(cameraPosition, vFlurW) <= 15.0 ? vec4(0.0, 1.0, 0.0, 1.0) : vec4(0.0, 0.0, 0.0, 1.0);
    else gl_FragColor = vec4(clamp(vFlurHoch / 2.0, 0.0, 1.0), 0.0, 1.0, 1.0);
  }`;
// Ganzzahliger Hash (Lage der Büschel bleibt an der Welt fest)
const hash2 = (i, j) => { let h = (Math.imul(i, 374761393) + Math.imul(j, 668265263)) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
// Kurzform der Schneise im Spielstand: je Stück zwei Zeichen (Basis 36) für vier Lagen in Dezimetern und die Breite in cm
const zahl36 = (n) => Math.max(0, Math.min(1295, Math.round(n))).toString(36).padStart(2, '0');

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
    const streifenBei = (x, z) => (z < z0 || z > z0 + FLUR.laenge ? null : streifen.find((q) => x >= q.x0 && x <= q.x1) || null);

    // --- Schneise (Mega-Auftrag N4.3): Maske über die ganze Flur (R: Stärke, G und B: Richtung der gelegten Halme) ----
    const CS = C.schneise, RM = CS.rasterM, MX0 = x0 - 1, MZ0 = z0 - 1, MW = Math.ceil((FLUR.breite + 2) / RM), MH = Math.ceil((FLUR.laenge + 2) / RM);
    const md = new Uint8Array(MW * MH * 4);
    const maske = new THREE.DataTexture(md, MW, MH, THREE.RGBAFormat);
    maske.magFilter = THREE.LinearFilter; maske.minFilter = THREE.LinearFilter; maske.generateMipmaps = false;
    // (G und B: Richtung, mit der Stärke gewichtet, 128 = keine; so mischt der Filter am Rand keine falsche Richtung ein)
    function leereMaske(ix0 = 0, ix1 = MW - 1, iz0 = 0, iz1 = MH - 1) { for (let iz = iz0; iz <= iz1; iz++) for (let ix = ix0; ix <= ix1; ix++) { const i = (iz * MW + ix) * 4; md[i] = 0; md[i + 1] = 128; md[i + 2] = 128; md[i + 3] = 255; } }
    leereMaske(); maske.needsUpdate = true;
    Object.assign(U, { uFlurMaske: { value: maske }, uFlurMaskeOrt: { value: new THREE.Vector4(MX0, MZ0, MW * RM, MH * RM) }, uFlurLiegt: { value: CS.liegt }, uFlurAnsicht: { value: 0 },
      uFlurDeckeW: { value: new THREE.Vector3(C.decke.anteil, C.decke.ab, C.decke.ueber) }, uFlurBusch: { value: new THREE.Vector4(0, 0, 1, 1) }, uFlurBild: { value: null } });
    const segmente = [], spurVon = new Map(), schneise = { gesamt: 0, neu: 0, hochgeladen: 0, rascheln: 0, geleert: 0, raschelListe: [] };
    let segNaechster = 0, hochUhr = 0, ganz = false, rx0 = MW, rx1 = -1, rz0 = MH, rz1 = -1;
    const kl = (v, a, b) => Math.max(a, Math.min(b, v)), glatt = (a, b, x) => { const t = kl((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
    // Halbmesser der Maske zur Breite: Wo die Stärke 0,5 erreicht (dort endet die Deckfläche), ist die Schneise so breit
    // wie der Körper
    const halb = (w) => w / (2 * (CS.kern + 0.5 * (1 - CS.kern)));
    function raster(q) {
      const r = halb(q.w), lx = q.bx - q.ax, lz = q.bz - q.az, l2 = lx * lx + lz * lz, len = Math.sqrt(l2) || 1, dx = lx / len, dz = lz / len;
      const ix0 = Math.max(0, Math.floor((Math.min(q.ax, q.bx) - r - MX0) / RM)), ix1 = Math.min(MW - 1, Math.ceil((Math.max(q.ax, q.bx) + r - MX0) / RM));
      const iz0 = Math.max(0, Math.floor((Math.min(q.az, q.bz) - r - MZ0) / RM)), iz1 = Math.min(MH - 1, Math.ceil((Math.max(q.az, q.bz) + r - MZ0) / RM));
      q.box = [ix0, ix1, iz0, iz1];
      for (let iz = iz0; iz <= iz1; iz++) for (let ix = ix0; ix <= ix1; ix++) {
        const px = MX0 + (ix + 0.5) * RM, pz = MZ0 + (iz + 0.5) * RM, t = l2 > 1e-9 ? kl(((px - q.ax) * lx + (pz - q.az) * lz) / l2, 0, 1) : 0;
        const ex = q.ax + lx * t - px, ez = q.az + lz * t - pz, d = Math.sqrt(ex * ex + ez * ez);
        if (d >= r) continue;
        const v = Math.round(255 * (1 - glatt(r * CS.kern, r, d))), i = (iz * MW + ix) * 4;
        if (v > md[i]) { const k = v / 255; md[i] = v; md[i + 1] = Math.round((dx * k * 0.5 + 0.5) * 255); md[i + 2] = Math.round((dz * k * 0.5 + 0.5) * 255); }
      }
      rx0 = Math.min(rx0, ix0); rx1 = Math.max(rx1, ix1); rz0 = Math.min(rz0, iz0); rz1 = Math.max(rz1, iz1);
    }
    // Ein Stück fällt aus dem Ringpuffer: seine Zellen leeren und die Stücke, die dort liegen, neu eintragen
    function entferne(q) {
      if (!q || !q.box) return;
      const [a0, a1, b0, b1] = q.box;
      leereMaske(a0, a1, b0, b1);
      for (const u of segmente) if (u && u !== q && u.box && u.box[0] <= a1 && u.box[1] >= a0 && u.box[2] <= b1 && u.box[3] >= b0) raster(u);
      rx0 = Math.min(rx0, a0); rx1 = Math.max(rx1, a1); rz0 = Math.min(rz0, b0); rz1 = Math.max(rz1, b1);
    }
    function neuRastern() { leereMaske(); for (const q of segmente) if (q) raster(q); ganz = true; }
    function leereSchneise() { segmente.length = 0; segNaechster = 0; spurVon.clear(); leereMaske(); ganz = true; schneise.geleert++; }
    // Geänderte Zeilen an die Grafikkarte (ganz: alles)
    function lade() {
      if (ganz) { maske.clearUpdateRanges(); maske.needsUpdate = true; }
      else if (rx1 >= rx0) { for (let iz = rz0; iz <= rz1; iz++) maske.addUpdateRange((iz * MW + rx0) * 4, (rx1 - rx0 + 1) * 4); maske.needsUpdate = true; }
      else return;
      ganz = false; rx0 = MW; rx1 = -1; rz0 = MH; rz1 = -1; schneise.hochgeladen++;
    }
    // Stärke der Schneise an einer Stelle (0 … 1, bilinear wie im Shader)
    function maskeBei(x, z) {
      const fx = (x - MX0) / RM - 0.5, fz = (z - MZ0) / RM - 0.5, ix = Math.floor(fx), iz = Math.floor(fz), ax = fx - ix, az = fz - iz;
      const w = (i, j) => (i < 0 || j < 0 || i >= MW || j >= MH ? 0 : md[(j * MW + i) * 4] / 255);
      return (w(ix, iz) * (1 - ax) + w(ix + 1, iz) * ax) * (1 - az) + (w(ix, iz + 1) * (1 - ax) + w(ix + 1, iz + 1) * ax) * az;
    }
    // Neues Stück oder Verlängerung des letzten desselben Verursachers (gerade weiter, höchstens 4 m)
    function fuegeSegment(v, x, z, w) {
      const q0 = v.idx >= 0 ? segmente[v.idx] : null;
      if (q0 && q0.w === w && q0.von === v.schl) {
        const ux = q0.bx - q0.ax, uz = q0.bz - q0.az, l0 = hyp(ux, uz), nx = x - q0.bx, nz = z - q0.bz, l1 = hyp(nx, nz);
        if (l0 > 1e-3 && l1 > 1e-3 && l0 + l1 < 4 && (ux * nx + uz * nz) / (l0 * l1) > 0.985) { q0.bx = x; q0.bz = z; raster(q0); return; }
      }
      const q = { ax: v.ex, az: v.ez, bx: x, bz: z, w, von: v.schl, box: null };
      if (segmente.length < CS.max) { segmente.push(q); v.idx = segmente.length - 1; }
      else {
        const alt = segmente[segNaechster]; segmente[segNaechster] = q; v.idx = segNaechster; segNaechster = (segNaechster + 1) % CS.max;
        for (const u of spurVon.values()) if (u !== v && u.idx === v.idx) u.idx = -1;
        entferne(alt);
      }
      schneise.gesamt++; schneise.neu++;
      raster(q);
      if (!schneise.gemeldet && (v.schl === 'figur' || v.schl === 'pferd')) { schneise.gemeldet = true; K.ereignisse.melde('flur', { art: 'schneise' }); }
    }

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
            uniform highp sampler2DArray uDorfKarte; uniform vec4 uFlurDecke[${namen.length}]; uniform vec4 uFlurHalm[${namen.length}]; uniform vec3 uFlurErde;
            varying float vFlur; varying vec2 vFlurUv; varying float vFlurRand;
            ${MASKE_GLSL}`)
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
            diffuseColor.rgb *= 0.88 + 0.12 * smoothstep(0.0, 0.25, vFlurRand);
            // (Mega-Auftrag N4.3: In der Schneise liegen die Halme schräg in Laufrichtung; dazwischen Schatten)
            vec3 flurL = flurLage(vNaturWelt.xz);
            vec4 flurHB = uFlurHalm[int(vFlur + 0.5)];
            if (flurL.x > 0.02 && flurHB.a > 0.05) {
              vec2 fd = dot(flurL.yz, flurL.yz) > 0.5 ? flurL.yz : vec2(0.0, 1.0);
              vec2 fq = vec2(dot(vNaturWelt.xz, fd), dot(vNaturWelt.xz, vec2(-fd.y, fd.x)));
              float fs = flurRausch(vec2(fq.x * 1.6, fq.y * 26.0)) * 0.65 + flurRausch(vec2(fq.x * 4.0, fq.y * 55.0)) * 0.35;
              // (gelegte Halme glänzen von oben heller als der stehende Bestand)
              diffuseColor.rgb = mix(diffuseColor.rgb, flurHB.rgb * (0.72 + 0.5 * fs), smoothstep(0.12, 0.55, flurL.x) * smoothstep(0.05, 0.3, flurHB.a));
            }`)
          .replace('#include <dithering_fragment>', /* glsl */ `#include <dithering_fragment>
            if (uFlurAnsicht > 0.5) {
              bool flurKorn = uFlurHalm[int(vFlur + 0.5)].a > 0.05;
              if (uFlurAnsicht < 1.5) gl_FragColor = (flurKorn && distance(cameraPosition, vNaturWelt) <= 15.0) ? vec4(1.0, 0.0, 1.0, 1.0) : vec4(0.0, 0.0, 0.0, 1.0);
              else gl_FragColor = vec4(0.0, 0.0, 1.0, 1.0);
            }`);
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
            varying vec3 vFlurFarbe; varying vec3 vFlurW; varying float vFlurHoch;`)
          .replace('#include <begin_vertex>', /* glsl */ `#include <begin_vertex>
            vec4 flurH = uFlurHalm[int(aHalm.x + 0.5)];
            float flurHoch = flurH.a * (0.82 + 0.36 * aHalm.z) * (1.0 - 0.7 * uSchnee);
            transformed.y += aHalm.y * flurHoch;
            float flurWelle = sin(uZeit * 2.3 + position.x * 0.5 + position.z * 0.4) + 0.5 * sin(uZeit * 4.9 + position.x * 1.1);
            transformed.xz += uWind.xz * (uWind.y * uFlurWind * (0.3 + flurWelle) * aHalm.y * flurHoch);
            if (flurHoch < 0.02) transformed = vec3(0.0);
            vFlurFarbe = flurH.rgb * (0.82 + 0.36 * aHalm.z); vFlurHoch = aHalm.y * flurHoch;`)
          .replace('#include <project_vertex>', '#include <project_vertex>\nvFlurW = (modelMatrix * vec4(transformed, 1.0)).xyz;');
        shader.fragmentShader = shader.fragmentShader
          .replace('#include <common>', `#include <common>\nuniform float uSchnee; varying vec3 vFlurFarbe; varying vec3 vFlurW; varying float vFlurHoch;\n${MASKE_GLSL}`)
          .replace('#include <map_fragment>', /* glsl */ `if (flurSchneise(vFlurW.xz).r > 0.45) discard;    // (N4.3: Die Karten lassen die Schneise frei; dort liegen Büschel und Boden)
            vec4 flurBild = texture2D(map, vMapUv);
            diffuseColor.rgb = mix(vFlurFarbe * (0.45 + 0.85 * flurBild.g), vec3(0.92, 0.94, 0.97), 0.55 * uSchnee);
            diffuseColor.a = flurBild.a;`)
          .replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\nnormal = normalize(vNormal);')
          .replace('#include <dithering_fragment>', `#include <dithering_fragment>\n${ANSICHT_BEWUCHS}`);
      };
      mat.customProgramCacheKey = () => 'dorfflur-halme';
      halme = new THREE.Mesh(geo, mat);
      halme.receiveShadow = true; halme.name = 'flur-halme'; halme.renderOrder = 2;
      gruppe.add(halme);
    }

    // --- Deckfläche (Mega-Auftrag N4.2): geschlossener Bestand auf jeder Stufe ---------------------------------------
    // Über jedem Getreidestreifen eine Fläche in decke.anteil der Halmhöhe mit Ähren und Lücken als Muster, an allen vier
    // Rändern eine Schürze bis zum Boden mit stehenden Halmen. Unter der Ab-Höhe liegt sie im Boden und steigt danach
    // ungleichmäßig auf. In der Schneise ist sie ausgespart (unregelmäßiger Rand); dort zeigen Boden und Büschel die Halme.
    const istKorn = namen.map((n) => FLUR.arten[n].schritte.some((k) => k[1] > 0));
    let decke = null;
    {
      // (Fläche längs in decke.schritt m geteilt, gröber als der Boden: Sie liegt weit über ihm; die Schürzen folgen dem
      // Boden fein, damit ihr Fuß nicht über einer Mulde schwebt)
      const pos = [], att = [], nor = [], idx = [], nz = Math.round(FLUR.laenge / C.schritt), nzo = Math.round(FLUR.laenge / C.decke.schritt), nx = C.spalten;
      const punkt = (s2, x, z, oben, seite, n) => { pos.push(x, hoehe(s2, x, z), z); att.push(s2.art, oben, seite); nor.push(n[0], n[1], n[2]); };
      for (const s2 of korn) {
        const i0 = pos.length / 3;
        for (let iz = 0; iz <= nzo; iz++) for (let ix = 0; ix <= nx; ix++) punkt(s2, s2.x0 + (s2.x1 - s2.x0) * ix / nx, z0 + FLUR.laenge * iz / nzo, 1, 0, [0, 1, 0]);
        for (let iz = 0; iz < nzo; iz++) for (let ix = 0; ix < nx; ix++) { const a = i0 + iz * (nx + 1) + ix, b = a + nx + 1; idx.push(a, b, a + 1, b, b + 1, a + 1); }
        // Schürzen: je Punkt unten und oben (seite 1: längs, Muster nach z; 2: quer, Muster nach x)
        const schuerze = (punkte, seite, n) => {
          const j0 = pos.length / 3;
          for (const [x, z] of punkte) { punkt(s2, x, z, 0, seite, n); punkt(s2, x, z, 1, seite, n); }
          for (let k = 0; k < punkte.length - 1; k++) { const a = j0 + k * 2, b = a + 2; idx.push(a, b, a + 1, b, b + 1, a + 1); }
        };
        const laengs = (x) => Array.from({ length: nz + 1 }, (_, iz) => [x, z0 + FLUR.laenge * iz / nz]);
        const nq = Math.max(2, Math.round((s2.x1 - s2.x0) / 0.5)), quer = (z) => Array.from({ length: nq + 1 }, (_, ix) => [s2.x0 + (s2.x1 - s2.x0) * ix / nq, z]);
        schuerze(laengs(s2.x0), 1, [-1, 0, 0]); schuerze(laengs(s2.x1), 1, [1, 0, 0]);
        schuerze(quer(z0), 2, [0, 0, -1]); schuerze(quer(z0 + FLUR.laenge), 2, [0, 0, 1]);
      }
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      geo.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
      geo.setAttribute('aDecke', new THREE.Float32BufferAttribute(att, 3));
      geo.setIndex(idx);
      geo.computeBoundingSphere(); geo.boundingSphere.radius += 2;
      const mat = new THREE.MeshLambertMaterial({ side: THREE.DoubleSide });
      mat.onBeforeCompile = (shader) => {
        Object.assign(shader.uniforms, U, { uWind: NATUR.uWind, uZeit: NATUR.uZeit, uSchnee: NATUR.uSchnee, uNass: NATUR.uNass });
        shader.vertexShader = shader.vertexShader
          .replace('#include <common>', /* glsl */ `#include <common>
            attribute vec3 aDecke; uniform vec4 uFlurHalm[${namen.length}]; uniform float uSchnee; uniform vec3 uFlurDeckeW;
            varying vec3 vFlurW; varying vec3 vFlurC; varying float vFlurSeite; varying float vFlurHoch;
            ${MASKE_GLSL}`)
          .replace('#include <begin_vertex>', /* glsl */ `#include <begin_vertex>
            vec4 flurH = uFlurHalm[int(aDecke.x + 0.5)];
            float flurAuf = smoothstep(uFlurDeckeW.y, uFlurDeckeW.y + uFlurDeckeW.z, flurH.a);
            float flurY = (flurH.a * uFlurDeckeW.x * (1.0 - 0.7 * uSchnee) + flurRausch(position.xz * 0.9) * 0.06 - 0.03) * flurAuf - 0.05 * (1.0 - flurAuf);
            transformed.y += aDecke.y > 0.5 ? flurY : -0.05;
            if (flurH.a < uFlurDeckeW.y) transformed = vec3(0.0);
            vFlurHoch = aDecke.y * max(flurY, 0.0); vFlurC = flurH.rgb; vFlurSeite = aDecke.z;`)
          .replace('#include <project_vertex>', '#include <project_vertex>\nvFlurW = (modelMatrix * vec4(transformed, 1.0)).xyz;');
        shader.fragmentShader = shader.fragmentShader
          .replace('#include <common>', /* glsl */ `#include <common>
            uniform vec3 uWind; uniform float uZeit; uniform float uSchnee; uniform float uNass;
            varying vec3 vFlurW; varying vec3 vFlurC; varying float vFlurSeite; varying float vFlurHoch;
            ${MASKE_GLSL}
            // eine Ähre je Zelle: Ellipse mit eigener Lage, Richtung und Helligkeit (p in Zellen)
            float flurAehre(vec2 p) {
              vec2 fi = floor(p), ff = fract(p) - 0.5;
              float h1 = flurHash(fi), h2 = flurHash(fi + 17.3), h3 = flurHash(fi + 41.7), fw = h1 * 3.1416;
              vec2 fq = ff - (vec2(h2, h3) - 0.5) * 0.35, fa = vec2(cos(fw), sin(fw));
              float fl = dot(fq, fa) / 0.42, fu = dot(fq, vec2(-fa.y, fa.x)) / 0.15;
              return (1.0 - smoothstep(0.55, 1.0, fl * fl + fu * fu)) * (0.65 + 0.7 * h3);
            }`)
          .replace('#include <map_fragment>', /* glsl */ `
            float flurS = flurSchneise(vFlurW.xz).r;
            if (flurS > 0.5 + (flurRausch(vFlurW.xz * 9.0) - 0.5) * 0.3) discard;
            vec3 flurFarbe;
            if (vFlurSeite < 0.5) {
              // von oben: je Zelle von 7,5 cm eine Ähre (Ellipse mit eigener Lage und Richtung), dazwischen dunkle Lücken;
              // wo eine Zelle kleiner als ein paar Bildpunkte wird, geht das Muster in seinen Mittelwert über (kein Flimmern)
              // (zwei um eine halbe Zelle versetzte Lagen: dichter, ohne sichtbares Raster)
              vec2 fp = vFlurW.xz / 0.045;
              #ifdef FLUR_SCHLICHT
                float fAehre = flurAehre(fp);
              #else
                float fAehre = max(flurAehre(fp), flurAehre(fp + vec2(0.5, 0.37)) * 0.85);
              #endif
              float fFern = smoothstep(0.3, 0.8, length(fwidth(fp)));
              float fGrob = flurRausch(vFlurW.xz * 0.8 + 7.7) * 0.6 + flurRausch(vFlurW.xz * 3.1 + 2.2) * 0.4;
              flurFarbe = vFlurC * mix(0.56 + 0.46 * fAehre, 0.76, fFern) * (0.86 + 0.26 * fGrob);
            } else {
              // von der Seite: stehende Halme, nach unten dunkler
              float fu = vFlurSeite < 1.5 ? vFlurW.z : vFlurW.x;
              flurFarbe = vFlurC * (0.4 + 0.58 * smoothstep(0.3, 0.8, flurRausch(vec2(fu * 34.0, vFlurW.y * 1.5)))) * (0.8 + 0.3 * flurRausch(vec2(fu * 7.0, 0.5)));
              flurFarbe *= 0.55 + 0.45 * smoothstep(0.0, 0.9, vFlurHoch);
            }
            // Wind: helle Wellen, die über den Bestand laufen
            vec2 fw = normalize(uWind.xz + vec2(1e-4));
            float fl = dot(vFlurW.xz, fw) * 0.33 - uZeit * 1.5 + 1.5 * sin(dot(vFlurW.xz, vec2(-fw.y, fw.x)) * 0.08);
            flurFarbe *= 1.0 + uWind.y * 0.24 * (smoothstep(0.3, 0.95, sin(fl) * 0.5 + 0.5) - 0.3);
            flurFarbe *= (1.0 - 0.3 * smoothstep(0.05, 0.5, flurS)) * (1.0 - 0.22 * uNass);
            diffuseColor.rgb = mix(flurFarbe, vec3(0.92, 0.94, 0.97), 0.55 * uSchnee * step(vFlurSeite, 0.5));`)
          .replace('#include <dithering_fragment>', `#include <dithering_fragment>\n${ANSICHT_BEWUCHS}`);
      };
      mat.defines = {};
      mat.customProgramCacheKey = () => `dorfflur-decke-${mat.defines.FLUR_SCHLICHT ? 1 : 0}`;
      decke = new THREE.Mesh(geo, mat);
      decke.receiveShadow = true; decke.name = 'flur-decke';
      gruppe.add(decke);
    }

    // --- Büschel um die Kamera (Mega-Auftrag N4.2/N4.3): drei gekreuzte Karten je Büschel, an der Welt fest verteilt;
    // in der Schneise in Laufrichtung gelegt, zum Rand des Umkreises sinken sie in die Deckfläche --------------------
    const KB = C.busch, MAXB = Math.max(...Object.values(C.buesche).map((b) => (b ? b.max : 0)));
    let busch = null, buschStufe = null, buschOrt = null, buschZahl = 0, buschSteht = false;
    {
      const pos = [], uv = [], nor = [], idx = [], kachel = KB.breite / C.halmKachel;
      for (let k = 0; k < 3; k++) {
        const a = (k * Math.PI) / 3, cx = (Math.cos(a) * KB.breite) / 2, cz = (Math.sin(a) * KB.breite) / 2, i0 = pos.length / 3, u0 = k * 0.31;
        pos.push(-cx, 0, -cz, cx, 0, cz, cx, 1, cz, -cx, 1, -cz);
        uv.push(u0, 0, u0 + kachel, 0, u0 + kachel, 1, u0, 1);
        for (let j = 0; j < 4; j++) nor.push(0, 1, 0);
        idx.push(i0, i0 + 1, i0 + 2, i0, i0 + 2, i0 + 3);
      }
      const geo = new THREE.InstancedBufferGeometry();
      geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
      geo.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
      geo.setIndex(idx);
      geo.setAttribute('aOrt', new THREE.InstancedBufferAttribute(new Float32Array(MAXB * 4), 4).setUsage(THREE.DynamicDrawUsage));
      geo.setAttribute('aArt', new THREE.InstancedBufferAttribute(new Float32Array(MAXB), 1).setUsage(THREE.DynamicDrawUsage));
      geo.instanceCount = 0;
      const mat = new THREE.MeshLambertMaterial({ side: THREE.DoubleSide });
      mat.defines = {};
      mat.onBeforeCompile = (shader) => {
        Object.assign(shader.uniforms, U, { uWind: NATUR.uWind, uZeit: NATUR.uZeit, uSchnee: NATUR.uSchnee, uNass: NATUR.uNass });
        shader.vertexShader = shader.vertexShader
          .replace('#include <common>', /* glsl */ `#include <common>
            attribute vec4 aOrt; attribute float aArt; uniform vec4 uFlurHalm[${namen.length}]; uniform vec3 uWind; uniform float uZeit; uniform float uSchnee; uniform float uFlurWind;
            uniform vec4 uFlurBusch; uniform vec3 uFlurDeckeW;
            varying vec3 vFlurW; varying vec3 vFlurC; varying float vFlurHoch; varying vec2 vFlurUv;
            ${MASKE_GLSL}`)
          .replace('#include <begin_vertex>', /* glsl */ `#include <begin_vertex>
            vec4 flurH = uFlurHalm[int(aArt + 0.5)];
            float flurRand = 1.0 - smoothstep(uFlurBusch.z - uFlurBusch.w, uFlurBusch.z, distance(aOrt.xz, uFlurBusch.xy));
            float flurNah = smoothstep(${(KB.nah / 2).toFixed(3)}, ${KB.nah.toFixed(3)}, distance(aOrt.xz, cameraPosition.xz));
            float flurHoch = flurH.a * mix(${KB.hoehe[0].toFixed(3)}, ${KB.hoehe[1].toFixed(3)}, fract(aOrt.w * 7.31)) * (1.0 - 0.7 * uSchnee) * mix(0.72, 1.0, flurRand) * flurNah;
            float flurDreh = aOrt.w * 6.2832;
            vec2 flurQ = vec2(cos(flurDreh) * position.x - sin(flurDreh) * position.z, sin(flurDreh) * position.x + cos(flurDreh) * position.z);
            float flurY = position.y * flurHoch;
            // in der Schneise gelegt: Der Halm dreht um seinen Fuß in Laufrichtung, bis seine Spitze in liegt × Höhe ist; je
            // näher an der Mitte, desto mehr nach außen zur Seite (dort tritt der Fuß, der Boden mit den Abdrücken bleibt
            // frei), im Kern geknickt und kürzer
            vec3 flurL = flurLage(aOrt.xz);
            float flurRest = mix(1.0, uFlurLiegt, flurL.x), flurNeig = sqrt(max(0.0, 1.0 - flurRest * flurRest));
            vec2 flurG = vec2(flurSchneise(aOrt.xz + vec2(0.15, 0.0)).r - flurSchneise(aOrt.xz - vec2(0.15, 0.0)).r, flurSchneise(aOrt.xz + vec2(0.0, 0.15)).r - flurSchneise(aOrt.xz - vec2(0.0, 0.15)).r);
            vec2 flurDir = flurL.yz;
            if (dot(flurG, flurG) > 1e-4) flurDir = normalize(flurL.yz * 0.8 - normalize(flurG) * (0.2 + 0.5 * smoothstep(0.5, 0.95, flurL.x)));
            float flurKurz = 1.0 - 0.45 * smoothstep(0.75, 1.0, flurL.x);
            transformed = vec3(aOrt.x + flurQ.x * flurKurz + flurDir.x * flurNeig * flurY * flurKurz, aOrt.y + flurY * flurRest, aOrt.z + flurQ.y * flurKurz + flurDir.y * flurNeig * flurY * flurKurz);
            float flurWelle = sin(uZeit * 2.3 + aOrt.x * 0.5 + aOrt.z * 0.4) + 0.5 * sin(uZeit * 4.9 + aOrt.x * 1.1);
            transformed.xz += uWind.xz * (uWind.y * uFlurWind * (0.3 + flurWelle) * flurY * flurRest);
            if (flurH.a < uFlurDeckeW.y) transformed = vec3(0.0);
            vFlurHoch = flurY * flurRest; vFlurC = flurH.rgb * (0.82 + 0.36 * fract(aOrt.w * 3.7)); vFlurUv = uv;`)
          .replace('#include <project_vertex>', '#include <project_vertex>\nvFlurW = transformed;');
        shader.fragmentShader = shader.fragmentShader
          .replace('#include <common>', /* glsl */ `#include <common>
            uniform float uSchnee; uniform float uNass; uniform sampler2D uFlurBild;
            varying vec3 vFlurW; varying vec3 vFlurC; varying float vFlurHoch; varying vec2 vFlurUv;
            ${MASKE_GLSL}`)
          .replace('#include <map_fragment>', /* glsl */ `
            #ifdef FLUR_BILD
              vec4 flurBild = texture2D(uFlurBild, vFlurUv);
              float flurA = flurBild.a, flurG = flurBild.g;
            #else
              // (ohne Textur, Stufe „einfach“: ${KB.halme} Halme je Karte mit Ähre)
              float fi = floor(vFlurUv.x * ${KB.halme.toFixed(1)}), ff = fract(vFlurUv.x * ${KB.halme.toFixed(1)}), fz = flurHash(vec2(fi, 3.7));
              float fx = abs(ff - 0.5 - (fz - 0.5) * 0.5 - 0.12 * (fz - 0.5) * vFlurUv.y);
              float fAehre = step(0.76 + fz * 0.1, vFlurUv.y) * step(fx, 0.17 * (1.0 - smoothstep(0.86, 1.0, vFlurUv.y)));
              float flurA = max(step(fx, 0.06), fAehre), flurG = 0.55 + 0.4 * fAehre;
            #endif
            if (flurA < ${C.alphaTest.toFixed(2)}) discard;
            diffuseColor.rgb = mix(vFlurC * (0.45 + 0.85 * flurG) * (1.0 - 0.2 * uNass), vec3(0.92, 0.94, 0.97), 0.55 * uSchnee);`)
          .replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\nnormal = normalize(vNormal);')
          .replace('#include <dithering_fragment>', `#include <dithering_fragment>\n${ANSICHT_BEWUCHS}`);
      };
      mat.customProgramCacheKey = () => `dorfflur-busch-${mat.defines.FLUR_BILD ? 1 : 0}`;
      busch = new THREE.Mesh(geo, mat);
      // (nach den deckenden Flächen gezeichnet: Was unter der Deckfläche liegt, verwirft schon die Tiefenprüfung)
      busch.frustumCulled = false; busch.receiveShadow = true; busch.name = 'flur-buesche'; busch.renderOrder = 2;
      gruppe.add(busch);
    }
    // Büschel um (cx, cz) neu verteilen: Zellen von abstand m mit festem Versatz, nur auf Getreidestreifen, die nächsten zuerst
    function verteileBuesche(cx, cz) {
      const B = buschStufe, geo = busch.geometry;
      buschOrt = { x: cx, z: cz };
      // (nur bei geschlossenem Bestand; im Winter, auf Stoppeln und bei jungem Korn keine)
      buschSteht = korn.some((s2) => hoeheVon(s2) >= C.decke.ab);
      if (!B || !buschSteht) { geo.instanceCount = 0; buschZahl = 0; return; }
      const a = B.abstand, R = B.radius, kand = [];
      if (cx < x0 - R || cx > x0 + FLUR.breite + R || cz < z0 - R || cz > z0 + FLUR.laenge + R) { geo.instanceCount = 0; buschZahl = 0; return; }
      const i0 = Math.floor((cx - R) / a), i1 = Math.ceil((cx + R) / a), j0 = Math.floor((cz - R) / a), j1 = Math.ceil((cz + R) / a);
      for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
        const x = (i + 0.15 + 0.7 * hash2(i, j)) * a, z = (j + 0.15 + 0.7 * hash2(i + 71, j - 37)) * a, d2 = (x - cx) ** 2 + (z - cz) ** 2;
        if (d2 > R * R || z < z0 + 0.06 || z > z0 + FLUR.laenge - 0.06) continue;
        const s2 = streifenBei(x, z);
        if (!s2 || !istKorn[s2.art] || x < s2.x0 + 0.06 || x > s2.x1 - 0.06) continue;
        kand.push({ d2, x, z, s2, w: hash2(i - 13, j + 29) });
      }
      if (kand.length > B.max) { kand.sort((p, q) => p.d2 - q.d2); kand.length = B.max; }
      const o = geo.attributes.aOrt, ar = geo.attributes.aArt;
      kand.forEach((k, n) => { o.array[n * 4] = k.x; o.array[n * 4 + 1] = hoehe(k.s2, k.x, k.z) - 0.03; o.array[n * 4 + 2] = k.z; o.array[n * 4 + 3] = k.w; ar.array[n] = k.s2.art; });
      o.clearUpdateRanges(); o.addUpdateRange(0, kand.length * 4); o.needsUpdate = true;
      ar.clearUpdateRanges(); ar.addUpdateRange(0, kand.length); ar.needsUpdate = true;
      geo.instanceCount = buschZahl = kand.length;
      U.uFlurBusch.value.set(cx, cz, R, KB.rand);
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
    // Halmhöhe des Streifens jetzt; steht der Bestand (ab dieser Höhe entsteht eine Schneise)?
    const hoeheVon = (s2) => (stand[namen[s2.art]] ? stand[namen[s2.art]].hoehe : 0);
    const stehtBei = (x, z) => { const s2 = streifenBei(x, z); return s2 && istKorn[s2.art] && hoeheVon(s2) >= CS.ab ? s2 : null; };
    function zeitNach() {
      const w = K.jahr.werte, t = (ZEIT[w.jahreszeit] ?? 1) + Math.max(0, Math.min(0.999, w.fortschritt));
      if (Math.abs(t - zeit) <= 0.002) return;
      const vorher = zeit;
      zeit = t; setzeZeit(t); hocken.visible = t >= FLUR.ernte[0] && t < FLUR.ernte[1];
      // (N4.3: Die Schneise endet mit der Ernte bzw. im Winter; ein Sprung zurück heißt ein neues Jahr)
      const steht = korn.some((s2) => hoeheVon(s2) >= CS.ab);
      if (segmente.length && (!steht || (vorher >= 0 && t < vorher - 0.01))) leereSchneise();
    }

    // --- Schneise: wer durch stehendes Getreide geht (Mega-Auftrag N4.3) ------------------------------------------
    // Figur zu Fuß (Gehen, Schleichen, Sprint) und Pferd (geritten oder frei); Bewohner, Kinder und Tiere nach der
    // Konfiguration. Je Verursacher ein Stück, sobald er sich um schritt m bewegt hat, bis vor m in Laufrichtung voraus.
    const BREITE = { figur: 2 * K.CONFIG.figur.radius + CS.zugabe, pferd: 2 * K.CONFIG.pferd.radius + CS.zugabe };
    const flurRechteck = (x, z, r = 0) => x > x0 - r && x < x0 + FLUR.breite + r && z > z0 - r && z < z0 + FLUR.laenge + r;
    function spur(schl, x, z, w) {
      let v = spurVon.get(schl);
      if (!flurRechteck(x, z) || !stehtBei(x, z)) { if (v) v.aktiv = false; return; }
      if (!v) { spurVon.set(schl, { schl, x, z, ex: x, ez: z, idx: -1, aktiv: true }); return; }
      if (!v.aktiv) { Object.assign(v, { x, z, ex: x, ez: z, idx: -1, aktiv: true }); return; }
      const dx = x - v.x, dz = z - v.z, d = hyp(dx, dz);
      if (d < CS.schritt) return;
      if (d > 3) { Object.assign(v, { x, z, ex: x, ez: z, idx: -1 }); return; }      // (versetzt, nicht gegangen)
      const ex = x + (dx / d) * CS.vor, ez = z + (dz / d) * CS.vor;
      fuegeSegment(v, ex, ez, w);
      v.x = x; v.z = z; v.ex = ex; v.ez = ez;
    }
    function spurenAlle() {
      if (!korn.some((s2) => hoeheVon(s2) >= CS.ab)) return;
      const zuFuss = K.reiten.zustand.zustand === 'frei', f = K.f.pos, p = K.pferd.zustand.pos;
      if (zuFuss) spur('figur', f.x, f.z, BREITE.figur);
      else if (spurVon.has('figur')) spurVon.get('figur').aktiv = false;
      spur('pferd', p.x, p.z, BREITE.pferd);
      if (CS.leute) {
        for (const b of K.bewohner.liste) if (flurRechteck(b.pos.x, b.pos.z, 1)) spur(`b-${b.id}`, b.pos.x, b.pos.z, BREITE.figur * (b.daten && b.daten.kind ? 0.75 : 1));
        const fig = K.erweiterungen.figuren;
        if (fig && fig.kinder) for (const k of fig.kinder) if (Number.isFinite(k.x) && flurRechteck(k.x, k.z, 1)) spur(`k-${k.id}`, k.x, k.z, BREITE.figur * 0.75);
      }
      const T = K.erweiterungen.tiere;
      if (CS.tiere && T && T.tiere) for (const t of T.tiere) {
        if (!t.an || !flurRechteck(t.pos.x, t.pos.z, 1)) continue;
        const g = t.A && t.A.gestalt;
        spur(`t-${t.id}`, t.pos.x, t.pos.z, Math.round(((g && g.breite ? g.breite : 2 * (t.A.radius || 0.2) * 0.6) * (t.groesse || 1) + CS.zugabe) * 100) / 100);
      }
    }

    // --- Rascheln je Tritt durch stehendes Getreide (Mega-Auftrag N4.5) --------------------------------------------
    const RC = C.rascheln, ton = kurztonVon(K), zuletzt = { figur: null, pferd: null };
    function raschle(x, z, tempo, pferd) {
      const vor = zuletzt[pferd ? 'pferd' : 'figur'];
      zuletzt[pferd ? 'pferd' : 'figur'] = { x, z };
      if (tempo < RC.ab || !stehtBei(x, z)) return;
      // (liegen die Halme dort, wo der Fuß hintritt, schon von früher? gemessen 0,6 m voraus in Laufrichtung, vor dem
      // eigenen Vorlauf der Schneise)
      let gelegt = 0;
      if (vor) { const dx = x - vor.x, dz = z - vor.z, d = hyp(dx, dz); if (d > 0.05 && d < 3) gelegt = maskeBei(x + (dx / d) * 0.6, z + (dz / d) * 0.6); }
      const nass = (K.wetter.zustand && K.wetter.zustand.bodenNass) || 0, dumpf = kl(nass * RC.nass + (pferd ? 0.25 : 0), 0, 1);
      // (mit dem Tempo lauter, abgeflacht: Schleichen leise, Sprint und Galopp am lautesten)
      const staerke = RC.laut * kl((tempo / 3) ** 0.7, 0.3, 1.9) * (pferd ? RC.pferd : 1) * (1 - RC.gelegt * gelegt);
      ton.rascheln(Math.min(1.6, staerke), dumpf);
      schneise.rascheln++; schneise.letztesRascheln = { staerke: +staerke.toFixed(3), dumpf: +dumpf.toFixed(3), pferd, tempo: +tempo.toFixed(2) };
      schneise.raschelListe.push(schneise.letztesRascheln); if (schneise.raschelListe.length > 60) schneise.raschelListe.shift();
    }
    K.ereignisse.an('tritt', (d) => { if (!d.imHaus) raschle(d.x, d.z, K.f.tempo || 0, false); });
    K.ereignisse.an('huf', (d) => raschle(d.x, d.z, (K.pferd.zustand && K.pferd.zustand.tempo) || 0, true));

    // --- Abdrücke auf der gewölbten Oberfläche der Streifen (Mega-Auftrag N4.4): Die Füße folgen dem Gelände, der
    // Streifen liegt bis woelbung m darüber; dort lagen die Abdrücke bisher unter der Erde ---------------------------
    if (K.spuren && K.spuren.setzeBoden) K.spuren.setzeBoden((x, z) => { const s2 = streifenBei(x, z); return s2 ? hoehe(s2, x, z) + 0.005 : null; });

    // Spielstand: die jüngsten Stücke in Kurzform (je 10 Zeichen)
    function liesSchneise() {
      const liste = [];
      for (let i = 0; i < segmente.length; i++) { const q = segmente[(segmente.length < CS.max ? i : (segNaechster + i) % CS.max)]; if (q) liste.push(q); }
      return liste.slice(-CS.speichern).map((q) => zahl36((q.ax - MX0) * 10) + zahl36((q.az - MZ0) * 10) + zahl36((q.bx - MX0) * 10) + zahl36((q.bz - MZ0) * 10) + zahl36(q.w * 100)).join('');
    }
    function wendeSchneise(text) {
      leereSchneise();
      if (typeof text !== 'string') return;
      for (let i = 0; i + 10 <= text.length && segmente.length < CS.speichern; i += 10) {
        const n = [0, 2, 4, 6, 8].map((k) => parseInt(text.slice(i + k, i + k + 2), 36));
        if (n.some((v) => !Number.isFinite(v))) continue;
        const q = { ax: MX0 + n[0] / 10, az: MZ0 + n[1] / 10, bx: MX0 + n[2] / 10, bz: MZ0 + n[3] / 10, w: n[4] / 100, von: 'geladen', box: null };
        if (q.w < 0.1 || q.w > 3) continue;
        segmente.push(q); raster(q);
      }
      ganz = true;
    }

    return {
      qualitaet(q, name) {
        const an = K.medien.zustand.texturenAn;
        halmZahl = an ? C.halme[name] || 0 : 0;
        if (halmZahl && !halme) baueHalme();
        if (halme) { halme.visible = halmZahl > 0; halme.geometry.setDrawRange(0, halmZahl * 6); }
        // Büschel je Stufe; mit Textur das Halmbild, sonst gezeichnete Halme
        buschStufe = C.buesche[name] || null;
        // (Stufe „einfach“: Ähren der Deckfläche in einer Lage statt zweien)
        const schlicht = name === 'einfach';
        if (!!decke.material.defines.FLUR_SCHLICHT !== schlicht) { if (schlicht) decke.material.defines.FLUR_SCHLICHT = 1; else delete decke.material.defines.FLUR_SCHLICHT; decke.material.needsUpdate = true; }
        const bild = an ? K.medien.textur('dorf_getreide') : null;
        U.uFlurBild.value = bild;
        if (!!busch.material.defines.FLUR_BILD !== !!bild) { if (bild) busch.material.defines.FLUR_BILD = 1; else delete busch.material.defines.FLUR_BILD; busch.material.needsUpdate = true; }
        buschOrt = null;
      },
      schritt(dt) {
        zeitNach();
        spurenAlle();
        hochUhr += dt;
        if (hochUhr >= CS.hochladenSek) { hochUhr = 0; lade(); }
      },
      bild() {
        zeitNach();
        // (dieselbe Feldtextur wie das Dorf: an, sobald sie geladen ist)
        const karte = !!DORFOPTIK.uDorfKarte.value;
        if (!!boden.material.defines.DORF_KARTE !== karte) { if (karte) boden.material.defines.DORF_KARTE = 1; else delete boden.material.defines.DORF_KARTE; boden.material.needsUpdate = true; }
        // Büschel um die Kamera, neu verteilt nach neuAb m
        const c = K.kam.kamera.position, steht = korn.some((s2) => hoeheVon(s2) >= C.decke.ab);
        if (!buschOrt || steht !== buschSteht || hyp(c.x - buschOrt.x, c.z - buschOrt.z) > KB.neuAb) verteileBuesche(c.x, c.z);
        busch.visible = buschZahl > 0;
      },
      neu() { leereSchneise(); lade(); },
      lies() { return segmente.length ? { schneise: liesSchneise(), zeit: +zeit.toFixed(3) } : undefined; },
      wende(d) { zeit = -1; zeitNach(); wendeSchneise(d && d.schneise); if (!korn.some((s2) => hoeheVon(s2) >= CS.ab)) leereSchneise(); lade(); },
      // (für Tests) Schneise und Halmhöhe an einer Stelle, Stücke, Maske sofort laden, Büschel jetzt verteilen
      schneise: {
        bei: (x, z) => { const s2 = streifenBei(x, z); const m = maskeBei(x, z); return { maske: +m.toFixed(3), hoehe: s2 ? hoeheVon(s2) : 0, rest: +(1 - m * (1 - CS.liegt)).toFixed(3), steht: !!stehtBei(x, z) }; },
        segmente: () => segmente.filter(Boolean).map((q) => ({ ...q, box: undefined })), lade: () => lade(), leere: () => { leereSchneise(); lade(); },
        verteile: (x, z) => verteileBuesche(x, z), U, liesText: () => liesSchneise(), breite: BREITE, halb,
        oberflaeche: (x, z) => { const s2 = streifenBei(x, z); return s2 ? hoehe(s2, x, z) : G.hoehe(x, z); },
        stueck: (ax, az, bx, bz, w) => { schneise.testNr = (schneise.testNr || 0) + 1; fuegeSegment({ schl: `test-${schneise.testNr}`, ex: ax, ez: az, idx: -1 }, bx, bz, w); },
      },
      get zustand() {
        return { zeit, arten: JSON.parse(JSON.stringify(stand)), streifen: streifen.map((s) => namen[s.art]), halme: halme && halme.visible ? halmZahl : 0, textur: !!boden.material.defines.DORF_KARTE, dreiecke: boden.geometry.index.count / 3,
          zaun: { stuecke: zaunStuecke.length, rechteck: [zx0, zx1, zz0, zz1], tore: FLUR.zaun.tore }, hocken: hocken.visible ? hocken.count : 0,
          flur: { x0, z0, breite: FLUR.breite, laenge: FLUR.laenge, sb, rain: FLUR.rain },
          decke: { dreiecke: decke.geometry.index.count / 3, steht: korn.some((s2) => hoeheVon(s2) >= C.decke.ab) },
          buesche: { zahl: buschZahl, dreiecke: buschZahl * 6, stufe: buschStufe, bild: !!busch.material.defines.FLUR_BILD },
          schneise: { stuecke: segmente.filter(Boolean).length, max: CS.max, gesamt: schneise.gesamt, hochgeladen: schneise.hochgeladen, geleert: schneise.geleert, rascheln: schneise.rascheln, letztesRascheln: schneise.letztesRascheln || null, raschelListe: schneise.raschelListe.slice(), raster: [MW, MH, RM] } };
      },
    };
  },
};
