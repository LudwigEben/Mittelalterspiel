// Unterwuchs (Etappe E3): Büsche (Hasel, Holunder) im Umkreis der Kamera und eine Krautschicht aus Farn,
// Wiesenblumen, Buschwindröschen, Pilzen und Grasbüscheln als Feld, das mit der Figur mitwandert (wie das
// Grasfeld). Alles sind gekreuzte Karten mit Alpha-Test aus einem Bild, je ein Zeichenaufruf für Büsche und
// Kraut. Was wann zu sehen ist, steuert die Jahreszeit im Shader. Auf „einfach“ entfällt der Unterwuchs.
import * as THREE from 'three';
import { PFLANZEN, KAHLER_STRAUCH, STANDORTE } from '../daten/pflanzen.js';
import { erzeugeRauschen, zufallsgenerator } from '../kern/rauschen.js';
import { SCHMELZE, SCHMELZE_GLSL } from '../umwelt/schmelze.js';

// n gekreuzte senkrechte Flächen der Breite 1 und Höhe 1 (Fuß am Boden); aBlatt: Nummer der Fläche
function kartenGeometrie(n) {
  const pos = [], uv = [], nor = [], blatt = [], idx = [];
  for (let k = 0; k < n; k++) {
    const w = (k / n) * Math.PI, c = Math.cos(w), s = Math.sin(w), o = k * 4;
    for (const [x, y] of [[-0.5, 0], [0.5, 0], [0.5, 1], [-0.5, 1]]) { pos.push(x * c, y, x * s); uv.push(x + 0.5, y); nor.push(0, 1, 0); blatt.push(k); }
    idx.push(o, o + 1, o + 2, o, o + 2, o + 3);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('aBlatt', new THREE.Float32BufferAttribute(blatt, 1));
  g.setIndex(idx);
  return g;
}

export default {
  id: 'unterwuchs',
  reihenfolge: 32,
  erzeuge(K) {
    const C = K.CONFIG.unterwuchs, G = K.gelaende, N = K.natur, W = K.WELT;
    const rauschen = erzeugeRauschen(W.seed + 577);
    const gemeinsam = { uSaison: { value: new THREE.Vector4(0, 1, 0, 1) }, uPflWind: { value: C.wind }, uPflHerbst: { value: C.herbst }, uPflKahl: { value: new THREE.Vector3(...KAHLER_STRAUCH) } };

    // Material: Feld aus dem Pflanzenbild je Instanz (aPflanze: u0, v0, ±Kantenlänge (negativ = flach am Boden),
    // Saison + Zufall), Erscheinen nach Jahreszeit, Ausblenden am Rand des Umkreises, Wind, Schnee
    function material(textur, bereich, band) {
      const m = new THREE.MeshLambertMaterial({ map: textur, alphaTest: C.alphaTest, side: THREE.DoubleSide });
      m.onBeforeCompile = (shader) => {
        Object.assign(shader.uniforms, gemeinsam, { uPflBereich: bereich, uPflBand: band }, SCHMELZE);
        for (const k of ['uWind', 'uZeit', 'uKahl', 'uSchnee', 'uHerbst']) shader.uniforms[k] = N[k];
        shader.vertexShader = shader.vertexShader
          .replace('#include <common>', /* glsl */ `#include <common>
            attribute vec4 aPflanze; attribute float aBlatt;
            uniform vec4 uSaison; uniform vec3 uPflBereich; uniform vec3 uPflBand; uniform vec3 uPflKahl; uniform vec3 uWind; uniform float uZeit; uniform float uKahl; uniform float uSchnee; uniform float uPflWind;
            varying vec2 vPflUv; varying float vPflHoch; varying float vPflArt; varying float vPflKahl; varying float vPflSchnee; varying float vPflFern;
            ${SCHMELZE_GLSL}`)
          .replace('#include <begin_vertex>', /* glsl */ `
            vec3 transformed = vec3(position);
            float pflSaison = floor(aPflanze.w), pflZufall = fract(aPflanze.w);
            vec3 pflOrt = (modelMatrix * instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0)).xyz;
            // Jahreszeit: jede Pflanze erscheint und vergeht etwas versetzt
            float pflDa = pflSaison < 0.5 ? uSaison.x : pflSaison < 1.5 ? uSaison.y : pflSaison < 2.5 ? uSaison.z : pflSaison < 3.5 ? uSaison.w : 1.0;
            pflDa = smoothstep(pflZufall * 0.6, pflZufall * 0.6 + 0.4, pflDa);
            vPflArt = pflSaison; vPflHoch = uv.y;
            vec2 pflFeld = aPflanze.xy; float pflKante = abs(aPflanze.z);
            // Sträucher: im Winter kahl (anderes Feld des Bildes)
            vPflKahl = 0.0;
            if (pflSaison > 3.5 && uKahl * 1.3 - pflZufall * 0.3 > 0.5) { vPflKahl = 1.0; pflFeld = uPflKahl.xy; pflKante = uPflKahl.z; }
            vPflUv = pflFeld + (uv * 0.96 + 0.02) * pflKante;
            // flach am Boden (von oben gesehen): die erste Fläche legt sich hin, die übrigen entfallen
            if (aPflanze.z < 0.0) transformed = aBlatt < 0.5 ? vec3(position.x, 0.06, uv.y - 0.5) : vec3(0.0);
            // Schnee drückt die Krautschicht nieder (Etappe M5: um ein Feuer ist er weggetaut)
            float pflSchnee = uSchnee > 0.001 ? uSchnee * (1.0 - schmelzeBei(pflOrt.xz)) : 0.0;
            vPflSchnee = pflSchnee;
            if (pflSaison < 3.5) transformed.y *= 1.0 - 0.55 * pflSchnee;
            // Wind
            vec3 pflQuer = instanceMatrix[0].xyz;
            vec3 pflWind = vec3(uWind.x, 0.0, uWind.z) * mat3(instanceMatrix) / max(dot(pflQuer, pflQuer), 1e-8);   // (Mega-Auftrag 8.4: verborgene Plätze haben die Größe 0; 0/0 ergäbe NaN, das die iPad-Grafik als lange Linie zeichnen kann)
            float pflWelle = sin(uZeit * 2.6 + pflOrt.x * 0.7 + pflOrt.z * 0.5) + 0.5 * sin(uZeit * 5.3 + pflOrt.x * 1.3);
            transformed.xz += pflWind.xz * (uWind.y * uPflWind * length(instanceMatrix[1].xyz) * (0.3 + pflWelle) * uv.y * uv.y) * (aPflanze.z < 0.0 ? 0.0 : 1.0);
            // erscheinen, vergehen und zum Rand des Umkreises allmählich lichter werden (Etappe M4; vorher wuchsen alle
            // Pflanzen zwischen 80 und 98 % des Halbmessers zugleich aus dem Boden): jede mit eigener Grenze
            float pflGrenzZufall = fract(sin(dot(floor(pflOrt.xz * 4.0), vec2(12.9898, 78.233))) * 43758.5453);
            float pflGrenze = uPflBereich.z * mix(uPflBand.x, uPflBand.y, pflGrenzZufall);
            float pflFern = 1.0 - smoothstep(pflGrenze - uPflBand.z, pflGrenze, distance(pflOrt.xz, uPflBereich.xy));
            // (Mega-Auftrag 8.2: am Rand lösen sich die Pflanzen auf und sinken nur wenig, statt aus dem Boden zu wachsen)
            vPflFern = pflFern;
            transformed *= vec3(0.35 + 0.65 * pflDa, pflDa, 0.35 + 0.65 * pflDa) * step(0.02, pflDa) * step(0.001, pflFern) * (0.75 + 0.25 * pflFern);
            if (aPflanze.w < -0.5) transformed = vec3(0.0);     // leerer Platz: alle Ecken in einem Punkt`);
        shader.fragmentShader = shader.fragmentShader
          .replace('#include <common>', /* glsl */ `#include <common>
            uniform float uSchnee; uniform float uHerbst; uniform float uPflHerbst;
            varying vec2 vPflUv; varying float vPflHoch; varying float vPflArt; varying float vPflKahl; varying float vPflSchnee; varying float vPflFern;
            float pflDither() { return fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))); }`)
          .replace('#include <map_fragment>', 'if (vPflFern < 0.999 && pflDither() >= vPflFern) discard;\n diffuseColor *= texture2D(map, vPflUv);')
          .replace('#include <color_fragment>', /* glsl */ `#include <color_fragment>
            // Herbst: Grünes vergilbt (Blüten und Pilze behalten ihre Farbe)
            float pflGruen = clamp((diffuseColor.g - max(diffuseColor.r, diffuseColor.b)) * 12.0, 0.0, 1.0) * step(2.5, vPflArt) * (1.0 - vPflKahl);
            float pflHell = dot(diffuseColor.rgb, vec3(0.3, 0.55, 0.15));
            diffuseColor.rgb = mix(diffuseColor.rgb, vec3(1.0, 0.72, 0.22) * (0.12 + pflHell * 2.6), pflGruen * uHerbst * uPflHerbst);
            if (vPflKahl > 0.5) diffuseColor.rgb = diffuseColor.rgb * 0.55 + 0.08;
            // Schnee auf dem, was herausschaut
            diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.92, 0.94, 0.97), vPflSchnee * (vPflArt > 3.5 ? 0.25 + 0.45 * vPflHoch : 0.6));`)
          .replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\nnormal = normalize(vNormal);');
      };
      m.customProgramCacheKey = () => 'unterwuchs';
      return m;
    }

    // --- Büsche: fester Bestand der Welt, sichtbar im Umkreis der Kamera --------------------------------------
    const buesche = [];
    {
      const rnd = zufallsgenerator(W.seed + 53), R = C.buschRaster, halb = W.begehbar + 20;
      for (let z = -halb; z < halb; z += R) for (let x = -halb; x < halb; x += R) {
        const px = x + rnd() * R, pz = z + rnd() * R, r1 = rnd(), r2 = rnd(), r3 = rnd(), r4 = rnd();
        const rand = G.waldwert(px, pz) - W.wald.schwelle;
        const chance = rand > -0.05 && rand < 0.1 ? C.buschRand : rand >= 0.1 ? C.buschWald : C.buschWiese;
        if (r1 > chance || G.wegBaumfrei(px, pz) || G.inEbene(px, pz) || G.flaechenart(px, pz) || G.untergrund(px, pz) === 'wasser' || G.wasserpegel(px, pz) !== -Infinity) continue;
        const sorte = r2 < C.holunder ? 'holunder' : 'hasel', P = PFLANZEN[sorte];
        buesche.push({ x: px, z: pz, y: G.hoehe(px, pz) - 0.08, sorte, hoehe: P.hoehe[0] + r3 * (P.hoehe[1] - P.hoehe[0]), dreh: r4 * Math.PI, zufall: r4 });
      }
    }
    const buschBereich = { value: new THREE.Vector3(0, 0, 1) }, feldBereich = { value: new THREE.Vector3(0, 0, 1) };
    const band = (B, stufe) => [typeof B[0] === 'number' ? B[0] : B[0][stufe] ?? B[0].mittel, B[1], B[2]];
    const buschBand = { value: new THREE.Vector3(...band(C.buschBlende, 'mittel')) }, feldBand = { value: new THREE.Vector3(...band(C.feldBlende, 'mittel')) };
    const gruppe = new THREE.Group();
    gruppe.name = 'unterwuchs';
    K.szene.add(gruppe);
    let buschNetz = null, feldNetz = null, textur = null, buschMitte = { x: 1e9, z: 1e9 }, buschWeite = 0, buschZahl = 0;
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3(), p = new THREE.Vector3(), hoch = new THREE.Vector3(0, 1, 0), farbe = new THREE.Color();

    function setze(netz, angaben, i, P, x, y, z, hoehe, dreh, zufall) {
      const breite = hoehe * P.breite;
      netz.setMatrixAt(i, m.compose(p.set(x, y, z), q.setFromAxisAngle(hoch, dreh), s.set(breite, P.flach ? breite : hoehe, breite)));
      const hell = 0.85 + zufall * 0.3;
      netz.setColorAt(i, farbe.setRGB(P.ton[0] * hell, P.ton[1] * hell, P.ton[2] * hell));
      angaben.set([P.feld[0], P.feld[1], P.flach ? -P.feld[2] : P.feld[2], P.saison + Math.min(0.99, zufall)], i * 4);
    }
    function fuelleBuesche(x, z) {
      buschMitte = { x, z }; buschBereich.value.set(x, z, buschWeite);
      const angaben = buschNetz.geometry.attributes.aPflanze;
      buschZahl = 0;
      for (const b of buesche) {
        if ((b.x - x) ** 2 + (b.z - z) ** 2 > buschWeite * buschWeite || buschZahl >= angaben.count) continue;
        setze(buschNetz, angaben.array, buschZahl++, PFLANZEN[b.sorte], b.x, b.y, b.z, b.hoehe, b.dreh, b.zufall);
      }
      buschNetz.count = buschZahl; buschNetz.visible = buschZahl > 0;
      buschNetz.instanceMatrix.needsUpdate = true; buschNetz.instanceColor.needsUpdate = true; angaben.needsUpdate = true;
    }

    // --- Krautschicht: Feld, das mit der Figur mitwandert -----------------------------------------------------
    // (Etappe M4: Kantenlänge je Grafikstufe; der Versatz der Pflanzen ist ein Anteil davon)
    let L = typeof C.feldKachel === 'number' ? C.feldKachel : C.feldKachel.mittel;
    const MAX = Math.max(...Object.values(C.feld));
    const rnd = zufallsgenerator(W.seed + 59);
    const versatz = new Float32Array(MAX * 2), zufall = new Float32Array(MAX * 2), kx = new Int16Array(MAX), kz = new Int16Array(MAX);
    for (let i = 0; i < MAX; i++) { versatz[i * 2] = rnd(); versatz[i * 2 + 1] = rnd(); zufall[i * 2] = rnd(); zufall[i * 2 + 1] = rnd(); }
    let feldZahl = 0, uhr = 0;
    const gezaehlt = {};
    // Pflanze für einen Standort: nach Untergrund, großflächigem Muster und Zufall (oder keine)
    function pflanzeBei(x, z, r) {
      const S = STANDORTE[G.untergrund(x, z)];
      if (!S) return null;
      const muster = rauschen.fbm(x / C.muster + 3.7, z / C.muster - 8.2, 2);
      let rest = r;
      for (const [name, anteil] of muster > 0.02 ? S.dicht : S.licht) { if (rest < anteil) return name; rest -= anteil; }
      return null;
    }
    function fuehreFeldNach(dt, mitte, sofort) {
      feldBereich.value.set(mitte.x, mitte.z, L / 2);
      uhr -= dt;
      if ((uhr > 0 && !sofort) || !feldZahl) return;
      uhr = 0.25;
      const angaben = feldNetz.geometry.attributes.aPflanze;
      let geaendert = false;
      for (let i = 0; i < feldZahl; i++) {
        const ox = versatz[i * 2] * L, oz = versatz[i * 2 + 1] * L;
        const nx = Math.round((mitte.x - ox) / L), nz = Math.round((mitte.z - oz) / L);
        if (nx === kx[i] && nz === kz[i]) continue;
        kx[i] = nx; kz[i] = nz;
        const x = ox + nx * L, z = oz + nz * L, name = pflanzeBei(x, z, zufall[i * 2]), P = name && PFLANZEN[name];
        // (Mega-Auftrag 8.4: ein leerer Platz liegt an seiner Stelle unter dem Boden und wird im Shader zu einem Punkt;
        // vorher Größe 0 am Weltursprung, wo die Teilung durch 0 auf dem iPad eine senkrechte Linie zeichnete)
        if (!P) { feldNetz.setMatrixAt(i, m.makeTranslation(x, G.hoehe(x, z) - 2, z)); angaben.array[i * 4 + 3] = -1; }
        else setze(feldNetz, angaben.array, i, P, x, G.hoehe(x, z) - 0.02, z, P.hoehe[0] + zufall[i * 2 + 1] * (P.hoehe[1] - P.hoehe[0]), zufall[i * 2 + 1] * Math.PI, zufall[i * 2 + 1]);
        geaendert = true;
      }
      if (geaendert) { feldNetz.instanceMatrix.needsUpdate = true; feldNetz.instanceColor.needsUpdate = true; angaben.needsUpdate = true; }
    }

    function raeume() {
      for (const n of [buschNetz, feldNetz]) if (n) { gruppe.remove(n); n.geometry.dispose(); n.material.dispose(); n.dispose(); }
      buschNetz = feldNetz = null; buschZahl = feldZahl = 0;
    }
    function netz(geo, anzahl, bereich, band, name) {
      geo.setAttribute('aPflanze', new THREE.InstancedBufferAttribute(new Float32Array(anzahl * 4), 4));
      const n = new THREE.InstancedMesh(geo, material(textur, bereich, band), anzahl);
      n.setColorAt(0, farbe.set(0xffffff));    // (Farben je Instanz von Anfang an anlegen)
      n.frustumCulled = false; n.receiveShadow = true; n.count = 0; n.name = name;
      gruppe.add(n);
      return n;
    }
    function wende(q_, name) {
      const an = K.medien.zustand.texturenAn;
      raeume();
      if (!an) { if (textur) textur.dispose(); return; }
      textur = textur || K.medien.textur('pflanzen');
      buschBand.value.set(...band(C.buschBlende, name)); feldBand.value.set(...band(C.feldBlende, name));
      buschWeite = C.buschWeite[name] || 0;
      if (buschWeite) {
        buschNetz = netz(kartenGeometrie(3), Math.min(buesche.length, Math.ceil((Math.PI * buschWeite * buschWeite) / (C.buschRaster * C.buschRaster) * C.buschRand) + 8), buschBereich, buschBand, 'buesche');
        fuelleBuesche(K.kam.kamera.position.x, K.kam.kamera.position.z);
      }
      feldZahl = C.feld[name] || 0;
      if (typeof C.feldKachel === 'object' && C.feldKachel[name]) L = C.feldKachel[name];
      if (feldZahl) {
        feldNetz = netz(kartenGeometrie(2), feldZahl, feldBereich, feldBand, 'krautschicht');
        feldNetz.count = feldZahl; kx.fill(-9999);
        fuehreFeldNach(0, K.f.pos, true);
      }
    }
    K.ereignisse.an('texturen', () => { if (K.stufe) wende(K.stufe, K.stufe.name); });
    // (Schnee und Tauwetter ändern den Untergrund: Feld neu besetzen)
    let ueberzugAlt = '';
    const stufe = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

    return {
      qualitaet: wende,
      bild(dt) {
        // Jahreszeit: Frühblüher, Wiesenblumen, Pilze, Krautschicht (je 0 … 1)
        const j = K.jahr.werte, f = j.fortschritt, zeit = j.jahreszeit, S = gemeinsam.uSaison.value;
        S.x = zeit === 'fruehling' ? stufe(0, 0.12, f) * (1 - stufe(0.6, 0.95, f)) : 0;
        S.y = zeit === 'fruehling' ? stufe(0.4, 0.8, f) : zeit === 'sommer' ? 1 : zeit === 'herbst' ? 1 - stufe(0.05, 0.4, f) : 0;
        S.z = zeit === 'herbst' ? stufe(0.03, 0.25, f) * (1 - 0.6 * stufe(0.85, 1, f)) : zeit === 'sommer' ? 0.5 * stufe(0.85, 1, f) : 0;
        S.w = zeit === 'fruehling' ? stufe(0.08, 0.5, f) : zeit === 'sommer' ? 1 : zeit === 'herbst' ? 1 - 0.85 * stufe(0.5, 1, f) : 0;
        if (buschNetz) {
          const k = K.kam.kamera.position;
          if ((k.x - buschMitte.x) ** 2 + (k.z - buschMitte.z) ** 2 > (buschWeite * 0.12) ** 2) fuelleBuesche(k.x, k.z);
        }
        if (feldNetz) {
          const u = `${K.wetter.zustand.schneedecke > 0.5}`;
          if (u !== ueberzugAlt) { ueberzugAlt = u; kx.fill(-9999); uhr = 0; }
          fuehreFeldNach(dt, K.f.pos, false);
        }
      },
      get zustand() {
        const arten = {};
        if (feldNetz) { const a = feldNetz.geometry.attributes.aPflanze.array; for (let i = 0; i < feldZahl; i++) { const sn = a[i * 4 + 3]; if (sn >= 0) { const n = Object.keys(PFLANZEN).find((k) => PFLANZEN[k].feld[0] === a[i * 4] && PFLANZEN[k].feld[1] === a[i * 4 + 1]); arten[n] = (arten[n] || 0) + 1; } } }
        const S = gemeinsam.uSaison.value;
        return { buesche: buesche.length, bueschNah: buschZahl, buschWeite, hasel: buesche.filter((b) => b.sorte === 'hasel').length, holunder: buesche.filter((b) => b.sorte === 'holunder').length,
          feld: feldZahl, arten, saison: { fruehblueher: S.x, wiesenblumen: S.y, pilze: S.z, kraut: S.w }, netze: gruppe.children.length,
          dreiecke: buschZahl * 6 + feldZahl * 4 };
      },
      buesche, pflanzeBei,
    };
  },
};
