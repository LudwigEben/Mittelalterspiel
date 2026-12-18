// Boden mit Fototexturen (Experiment, Etappe E2): Materialien für das Geländenetz und die Wege. Die Texturen
// werden im Shader nach Untergrundart (Anteile je Eckpunkt aus gelaende.js), Hangneigung und Rauschen gemischt;
// Jahreszeit, Nässe und Schnee kommen aus den gemeinsamen Werten von umwelt/natur.js. Die Zahl der Texturabrufe
// je Bildpunkt ist begrenzt (lagen je Grafikstufe): Lagen mit sehr kleinem Anteil entfallen.
// Auf der Stufe „einfach“ bleibt das Gelände bei den Vertexfarben (diese Materialien werden dort nicht benutzt).
import * as THREE from 'three';
import { NATUR } from '../umwelt/natur.js';
import { SCHMELZE, SCHMELZE_GLSL } from '../umwelt/schmelze.js';

// Gemeinsame Werte des Bodens (setzt die Erweiterung „boden“ je Bild)
export const BODEN = {
  uBodenHimmel: { value: new THREE.Color(0.6, 0.7, 0.85) },   // Himmelslicht, das nasser Boden und Pfützen spiegeln
  uBodenPfuetze: { value: 0 },                                // Pfützen 0 … 1
  uBodenMatsch: { value: 0 },                                 // Matsch auf Wegen und Hof 0 … 1
};

const TEXTUREN = ['wiese', 'kraut', 'wald', 'laub', 'weg', 'matsch', 'fels', 'sand', 'schnee', 'hof'];
const gross = (n) => n[0].toUpperCase() + n.slice(1);
const f = (x) => Number(x).toFixed(4);

const RAUSCHEN = /* glsl */ `
float bodenHash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float bodenRausch(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(bodenHash(i), bodenHash(i + vec2(1.0, 0.0)), f.x), mix(bodenHash(i + vec2(0.0, 1.0)), bodenHash(i + vec2(1.0, 1.0)), f.x), f.y); }`;
// Grobes Rauschen (Flecken ab etwa zehn Metern) wird je Eckpunkt berechnet und über die Fläche interpoliert:
// Das spart je Bildpunkt den größten Teil der Rechenarbeit. vBodenGrob = (Flecken, große Flächen, entlang des Wegs)
const KOPF_V = /* glsl */ `
varying vec3 vBodenWelt; varying vec3 vBodenNormal; varying vec3 vBodenGrob;${RAUSCHEN}`;
const WELT_V = /* glsl */ `
  vBodenWelt = (modelMatrix * vec4(transformed, 1.0)).xyz;
  vBodenNormal = normalize(mat3(modelMatrix) * objectNormal);
  vBodenGrob.x = bodenRausch(vBodenWelt.xz * 0.09);
  vBodenGrob.y = bodenRausch(vBodenWelt.xz * 0.021 + 7.3);`;

const KOPF_F = /* glsl */ `
uniform vec3 uTon; uniform float uSchnee; uniform float uNass; uniform float uHerbst;
uniform vec3 uBodenHimmel; uniform float uBodenPfuetze; uniform float uBodenMatsch;
varying vec3 vBodenWelt; varying vec3 vBodenNormal; varying vec3 vBodenGrob;${RAUSCHEN}${SCHMELZE_GLSL}
// Bachbett und Gewässergrund (Etappe M4): dicht liegender Kies, dazwischen größeres Geröll, in den Fugen dunkler
// Sand. Jeder Stein hat seinen Ton (grau, braun, ocker) und ist zur Mitte heller (gewölbt); die Felstextur gibt ihm
// Körnung. Wo ein Stein kleiner als gut drei Bildpunkte würde, geht die Lage weich in ihren Mittelton über.
vec4 bodenSteine(vec2 p, float zellen, float dichte, float hell) {
  vec2 q = p * zellen, i = floor(q), f = fract(q);
  float f1 = 9.0, f2 = 9.0; vec2 wahl = vec2(0.0);
  for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) {
    vec2 g = vec2(float(x), float(y));
    vec2 r = g + 0.1 + 0.8 * vec2(bodenHash(i + g), bodenHash(i + g + 17.3)) - f;
    float d = dot(r, r);
    if (d < f1) { f2 = f1; f1 = d; wahl = i + g; } else if (d < f2) f2 = d;
  }
  float kante = sqrt(f2) - sqrt(f1);               // 0 in der Fuge zwischen zwei Steinen
  float stein = smoothstep(0.04, 0.14, kante) * step(bodenHash(wahl + 3.7), dichte);
  float t1 = bodenHash(wahl + 9.1), t2 = bodenHash(wahl + 5.3);
  vec3 ton = mix(mix(vec3(0.16, 0.155, 0.15), vec3(0.2, 0.15, 0.1), t1), vec3(0.32, 0.27, 0.19), t2 * t2);
  ton *= (0.75 + 0.5 * hell) * (0.7 + 0.45 * smoothstep(0.0, 0.45, kante));
  return vec4(ton, stein);
}
vec3 bodenKies(vec2 p, vec3 sand, vec3 fels) {
  float fuss = length(fwidth(p)), hell = clamp(dot(fels, vec3(0.3, 0.55, 0.15)) * 3.0, 0.0, 1.5);
  // (Sandbänke: stellenweise liegt weniger Kies, die Fugen sind heller)
  float sandig = smoothstep(0.55, 0.85, bodenRausch(p * 0.42 + 5.1) * 0.75 + bodenRausch(p * 1.7) * 0.25);
  vec3 fuge = sand * mix(0.5, 0.85, sandig);
  float dichte = 0.93 - 0.65 * sandig;
  vec3 mittel = mix(fuge, vec3(0.2, 0.17, 0.13) * (0.75 + 0.5 * hell) * 0.9, 0.88 * dichte);
  vec3 farbe = mittel;
  float deutlich = 1.0 - smoothstep(0.35, 0.8, fuss * 7.0);
  if (deutlich > 0.0) { vec4 k = bodenSteine(p, 7.0, dichte, hell); farbe = mix(mittel, mix(fuge, k.rgb, k.a), deutlich); }
  vec3 mittelG = mix(farbe, vec3(0.22, 0.19, 0.15) * (0.75 + 0.5 * hell), 0.25);
  deutlich = 1.0 - smoothstep(0.35, 0.8, fuss * 2.6);
  if (deutlich > 0.0) { vec4 g = bodenSteine(p + 13.1, 2.6, 0.38 * (1.0 - 0.6 * sandig), hell); farbe = mix(mittelG, mix(farbe, g.rgb, g.a), deutlich); }
  else farbe = mittelG;
  return farbe;
}
// Schneedecke wie in umwelt/natur.js (dieselben Flecken wie auf Bäumen und Steinen), an Hängen später
float bodenSchnee(vec2 xz, float oben, float steil) {
  if (uSchnee < 0.001) return 0.0;
  float fleck = bodenRausch(xz * 0.45) * 0.6 + bodenRausch(xz * 2.3) * 0.15 + 0.25 * clamp(oben, 0.0, 1.0) - steil;
  float kante = 1.0 - uSchnee * 1.3;
  // (Etappe M5: um ein Feuer weggetaut)
  return smoothstep(kante, kante + 0.25, fleck) * smoothstep(0.3, 0.7, oben) * step(0.001, uSchnee) * (1.0 - schmelzeBei(xz));
}`;

// Nasser Boden spiegelt bei flachem Blick den Himmel, Pfützen deutlich; dazu ein Glanzlicht der Sonne bzw. des
// Mondes (directLight ist das zuletzt berechnete gerichtete Licht, sein Schatten ist schon eingerechnet)
const GLANZ_F = /* glsl */ `
  {
    vec3 bBlick = normalize(vViewPosition);
    vec3 bN = normalize(mix(normal, normalize(mat3(viewMatrix) * vec3(0.0, 1.0, 0.0)), bPfuetze));
    float bFres = pow(1.0 - clamp(dot(bN, bBlick), 0.0, 1.0), 4.0);
    // (Pfützen sind trüb: Sie spiegeln den Himmel gedämpft)
    outgoingLight = mix(outgoingLight, uBodenHimmel * (1.0 - 0.5 * bPfuetze), clamp(bGlanz * (0.02 + 0.2 * bFres) + bPfuetze * (0.08 + 0.4 * bFres), 0.0, 0.7));
    #if NUM_DIR_LIGHTS > 0
      vec3 bHalb = normalize(directLight.direction + bBlick);
      outgoingLight += directLight.color * (pow(max(dot(bN, bHalb), 0.0), 140.0) * (bPfuetze * 0.9 + bGlanz * 0.08));
      // Streiflicht: Halme und rauer Boden fangen das Licht der tief stehenden Sonne stärker als eine glatte Fläche
      float bNL = dot(normal, directLight.direction);
      outgoingLight += diffuseColor.rgb * directLight.color * (RECIPROCAL_PI * BODEN_STREIF * clamp(0.3 - bNL, 0.0, 0.3) * smoothstep(-0.15, 0.05, bNL));
    #endif
  }
  #include <opaque_fragment>`;

function texturUniformen(medien, namen, shader, laubPlatz) {
  for (const n of namen) {
    // (Herbstlaub wird erst geladen, wenn es Herbst wird: bis dahin steht die Waldtextur an seiner Stelle)
    shader.uniforms[`t${gross(n)}`] = n === 'laub' ? laubPlatz : { value: medien.textur(`boden_${n}`) };
  }
}

// Material des Geländenetzes. o: { lagen, makro, normalen } der Grafikstufe; C: CONFIG.boden
export function erzeugeBodenMaterial(medien, C, o) {
  const V = medien.verzeichnis, sk = (n) => f(1 / V[`boden_${n}`].meter);
  const laub = { value: medien.textur('boden_wald') };
  const material = new THREE.MeshLambertMaterial({ color: 0xffffff });
  const lage = (n, a) => `BODEN_LAGE(t${gross(n)}, ${a}, ${sk(n)})`;
  // Helligkeit der Wiesentextur (linear), auf die sich die Großabweichung bezieht
  const m = new THREE.Color().setRGB(...V.boden_wiese.mittel, THREE.SRGBColorSpace);
  const makroMittel = f((m.r * 0.3 + m.g * 0.5 + m.b * 0.2) * 1.12);
  material.onBeforeCompile = (shader) => {
    for (const k of ['uTon', 'uSchnee', 'uNass', 'uHerbst']) shader.uniforms[k] = NATUR[k];
    Object.assign(shader.uniforms, BODEN, SCHMELZE);
    texturUniformen(medien, TEXTUREN, shader, laub);
    if (o.normalen) { shader.uniforms.tFelsN = { value: medien.textur('boden_fels_n') }; shader.uniforms.tErdeN = { value: medien.textur('boden_erde_n') }; }
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', `#include <common>\nattribute vec4 boden; attribute vec2 boden2; attribute vec2 boden3; varying vec4 vBoden; varying vec2 vBoden2; varying vec3 vBodenTiefe;${KOPF_V}`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>\n vBoden = boden; vBoden2 = boden2;${WELT_V}
        // Tiefe unter dem Pegel, zwischen den Eckpunkten gekrümmt ergänzt (Etappe M4: runde statt eckiger Uferlinie)
        // (halbes Gefälle: der Mittelwert aus geradliniger Ergänzung und Tangentenebenen ist für gekrümmte Böschungen genau)
        vBodenTiefe = vec3(boden2.x - 0.5 * dot(boden3, vBodenWelt.xz), 0.5 * boden3);`);
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>
        uniform sampler2D ${TEXTUREN.map((n) => `t${gross(n)}`).join(', ')};
        ${o.normalen ? 'uniform sampler2D tFelsN, tErdeN;' : ''}
        varying vec4 vBoden; varying vec2 vBoden2; varying vec3 vBodenTiefe;${KOPF_F}`)
      .replace('#include <color_fragment>', /* glsl */ `
        vec2 bXZ = vBodenWelt.xz, bDx = dFdx(bXZ), bDy = dFdy(bXZ);
        float bR1 = vBodenGrob.x;                       // Flecken von gut zehn Metern
        float bR2 = bodenRausch(bXZ * 0.83);            // ausgefranste Ränder
        float bR3 = vBodenGrob.y;                       // große Flächen
        float bOben = normalize(vBodenNormal).y, bTiefe = vBodenTiefe.x + dot(vBodenTiefe.yz, bXZ);
        // Anteile der Lagen, von oben nach unten
        float aFels = smoothstep(${f(C.felsAb)}, ${f(C.felsVoll)}, (1.0 - bOben) + (bR2 - 0.5) * 0.07 + (bR1 - 0.5) * 0.05);
        float aSchnee = bodenSchnee(bXZ, bOben, aFels * ${f(C.schneeHang)}) * (1.0 - smoothstep(0.02, 0.2, bTiefe));
        float aSand = smoothstep(0.3, 0.7, vBoden.a + (bR2 - 0.5) * 0.35);
        // Gewässergrund (Etappe M4): Kies und Geröll statt Erde und Weg; der Weg endet am Wasser
        float aBett = smoothstep(-0.02, 0.1, bTiefe + (bR2 - 0.5) * 0.08);
        float aUfer = smoothstep(-0.8, -0.2, bTiefe + (bR2 - 0.5) * 0.25) * (1.0 - aBett);   // Uferstreifen: dunkle, nasse Erde
        float aPlatz = smoothstep(0.3, 0.75, vBoden.g + (bR2 - 0.5) * 0.4 + (bR1 - 0.5) * 0.2) * (1.0 - aBett);
        float aHof = aPlatz;
        float aSaum = smoothstep(0.35, 0.9, vBoden.b + (bR2 - 0.5) * 0.5) * 0.85 * (1.0 - aBett);    // ausgetretener Saum der Wege
        float aMatsch = max(max(vBoden2.y * (1.0 - aBett), aUfer), max(aSaum, aPlatz * 0.7) * smoothstep(0.25, 0.8, uBodenMatsch * 1.3 + (bR1 - 0.5) * 0.5 * min(1.0, uBodenMatsch * 4.0)));
        float aWald = smoothstep(0.25, 0.75, vBoden.r + (bR2 - 0.5) * 0.3 + (bR1 - 0.5) * 0.25);
        float aLaub = aWald * smoothstep(0.0, 0.5, uHerbst) * (0.4 + 0.6 * smoothstep(0.3, 0.7, bR1 + (bR2 - 0.5) * 0.5));
        float aKraut = smoothstep(0.5, 0.72, bR3 * 0.7 + bR1 * 0.3 + (bR2 - 0.5) * 0.15);
        // Mischen: höchstens BODEN_MAX Texturen je Bildpunkt (Lagen mit sehr kleinem Anteil entfallen weich)
        vec3 bSumme = vec3(0.0); float bGewicht = 0.0, bRest = aSchnee > 0.985 ? 0.0 : 1.0; int bZahl = aSchnee > 0.01 ? 1 : 0;
        #define BODEN_LAGE(tex, a, skala) { float w = bRest * (a); w *= smoothstep(BODEN_AB, BODEN_AB * 2.0, w); if (w > 0.0 && bZahl < BODEN_MAX) { bSumme += w * textureGrad(tex, bXZ * skala, bDx * skala, bDy * skala).rgb; bGewicht += w; bZahl++; } bRest *= 1.0 - (a); }
        ${lage('fels', 'aFels')}
        ${lage('sand', 'aSand')}
        ${lage('matsch', 'aMatsch')}
        ${lage('hof', 'aHof')}
        ${lage('weg', 'aSaum')}
        ${lage('laub', 'aLaub')}
        ${lage('wald', 'aWald')}
        ${lage('kraut', 'aKraut')}
        ${lage('wiese', '1.0')}
        vec3 bFarbe = bGewicht > 0.0 ? bSumme / bGewicht : vec3(0.0);
        if (aBett > 0.01) {
          vec3 bSand = textureGrad(tSand, bXZ * ${sk('sand')}, bDx * ${sk('sand')}, bDy * ${sk('sand')}).rgb;
          vec3 bFels = textureGrad(tFels, bXZ * ${sk('fels')} * 2.3, bDx * ${sk('fels')} * 2.3, bDy * ${sk('fels')} * 2.3).rgb;
          bFarbe = mix(bFarbe, bodenKies(bXZ, bSand * vec3(0.78, 0.8, 0.82), bFels), aBett);
        }
        // Gegen sichtbare Kachelung: dieselbe Wiesentextur noch einmal gedreht und sehr groß als Helligkeit,
        // dazu großflächige Abweichungen in Helligkeit und Farbton
        ${o.makro ? `vec2 bM = vec2(bXZ.x * 0.8 - bXZ.y * 0.6, bXZ.x * 0.6 + bXZ.y * 0.8) * ${f(1 / C.makroMeter)};
        float bHell = dot(texture2D(tWiese, bM).rgb, vec3(0.3, 0.5, 0.2)) / ${makroMittel};
        bFarbe *= mix(1.0, clamp(bHell, 0.55, 1.6), ${f(C.makroStaerke)} * (1.0 - 0.5 * aFels));` : ''}
        bFarbe *= ${f(1 - C.flecken / 2)} + ${f(C.flecken)} * bR3;
        bFarbe *= mix(vec3(1.0), vec3(1.07, 1.0, 0.88), (bR1 - 0.5) * ${f(C.farbstich)});
        // Jahreszeit: Farbton der Pflanzen
        float bGruen = clamp((bFarbe.g - max(bFarbe.r, bFarbe.b)) * 9.0, 0.0, 1.0);
        bFarbe = mix(bFarbe, bFarbe * uTon, bGruen);
        // Nässe: am Ufer immer, sonst nach dem Wetter; Erde dunkelt stärker ab als Bewuchs. Unter Wasser trüb.
        float bNass = max(uNass, smoothstep(-0.75, -0.25, bTiefe));
        // (Etappe M5: Schmelzwasser, wo um ein Feuer der Schnee weggetaut ist)
        if (uSchnee > 0.001) bNass = max(bNass, schmelzeBei(bXZ) * min(1.0, uSchnee * 2.0) * 0.8);
        bFarbe *= 1.0 - bNass * (${f(C.nassDunkel[0])} + ${f(C.nassDunkel[1] - C.nassDunkel[0])} * (1.0 - bGruen));
        bFarbe = mix(bFarbe, vec3(0.035, 0.06, 0.05), smoothstep(0.15, 2.2, bTiefe) * 0.75);
        // Pfützen auf Hof und Wegsaum, nur auf ebenem Boden
        float bPfuetze = uBodenPfuetze * max(aPlatz, aSaum) * (1.0 - aFels) * smoothstep(0.985, 0.997, bOben) * (1.0 - aSchnee);
        if (bPfuetze > 0.01) bPfuetze *= smoothstep(0.66, 0.72, bR1 * 0.4 + bodenRausch(bXZ * 0.37 + 3.1) * 0.45 + bR2 * 0.15);
        bFarbe *= 1.0 - 0.45 * bPfuetze;
        if (aSchnee > 0.01) bFarbe = mix(bFarbe, textureGrad(tSchnee, bXZ * ${sk('schnee')}, bDx * ${sk('schnee')}, bDy * ${sk('schnee')}).rgb * (0.89 + 0.08 * bR1 + 0.07 * bR2), aSchnee);
        float bGlanz = bNass * (1.0 - 0.6 * bGruen) * (1.0 - aSchnee) * (1.0 - smoothstep(0.0, 0.3, bTiefe));
        diffuseColor.rgb = bFarbe;`)
      .replace('#include <normal_fragment_maps>', o.normalen ? /* glsl */ `
        {
          // Feine Unebenheiten von Fels und steiniger Erde (nur auf der höchsten Stufe)
          float wF = aFels * (1.0 - aSchnee), wE = (1.0 - aSchnee) * (1.0 - aFels) * (1.0 - aSand) * max(aHof, max(aMatsch, aSaum));
          vec3 bNt = vec3(0.0);
          if (wF > 0.05) bNt += wF * (textureGrad(tFelsN, bXZ * ${sk('fels')}, bDx * ${sk('fels')}, bDy * ${sk('fels')}).xyz * 2.0 - 1.0);
          if (wE > 0.05) bNt += wE * (textureGrad(tErdeN, bXZ * ${sk('hof')}, bDx * ${sk('hof')}, bDy * ${sk('hof')}).xyz * 2.0 - 1.0);
          normal = normalize(mat3(viewMatrix) * normalize(normalize(vBodenNormal) + vec3(bNt.x, 0.0, -bNt.y) * ${f(C.normalStaerke)}));
        }` : '')
      .replace('#include <opaque_fragment>', GLANZ_F);
  };
  material.defines = { BODEN_MAX: o.lagen, BODEN_AB: f(o.lagen <= 3 ? C.lageAbKnapp : C.lageAb), BODEN_STREIF: f(C.streiflicht) };
  material.customProgramCacheKey = () => `boden-${o.lagen}-${o.makro ? 1 : 0}-${o.normalen ? 1 : 0}`;
  material.userData.boden = { ...o, laub, abrufe: o.lagen + (o.makro ? 1 : 0) + (o.normalen ? 2 : 0) };
  return material;
}

// Material der Wege (aufliegende Bänder): Erde mit Fahrspuren, Bewuchs in der Mitte und am Rand, bei Regen
// Matsch und Pfützen in den Spuren. Attribut weg = (Abstand von der Mitte, Strecke, halbe Breite) in Metern.
export function erzeugeWegMaterial(medien, C) {
  const V = medien.verzeichnis, sk = (n) => f(1 / V[`boden_${n}`].meter);
  const material = new THREE.MeshLambertMaterial({
    color: 0xffffff, transparent: true, depthWrite: false,
    polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2,
  });
  const abruf = (n) => `textureGrad(t${gross(n)}, bXZ * ${sk(n)}, bDx * ${sk(n)}, bDy * ${sk(n)}).rgb`;
  material.onBeforeCompile = (shader) => {
    for (const k of ['uTon', 'uSchnee', 'uNass', 'uHerbst']) shader.uniforms[k] = NATUR[k];
    Object.assign(shader.uniforms, BODEN, SCHMELZE);
    texturUniformen(medien, ['weg', 'wiese', 'matsch'], shader);
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', `#include <common>\nattribute vec3 weg; attribute float wegNass; varying vec3 vWeg; varying float vWegNass;${KOPF_V}`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>\n vWeg = weg; vWegNass = wegNass;${WELT_V}\n vBodenGrob.z = bodenRausch(vec2(weg.y * 0.06, weg.z * 7.0));`);
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>\nuniform sampler2D tWeg, tWiese, tMatsch; varying vec3 vWeg; varying float vWegNass;${KOPF_F}`)
      .replace('#include <color_fragment>', /* glsl */ `
        vec2 bXZ = vBodenWelt.xz, bDx = dFdx(bXZ), bDy = dFdy(bXZ);
        float bQuer = vWeg.x, bHalb = vWeg.z, bRand = abs(bQuer) - bHalb;
        float bR1 = vBodenGrob.x, bR2 = bodenRausch(bXZ * 0.83), bR4 = bodenRausch(bXZ * 0.31 + 3.1);
        float bOben = normalize(vBodenNormal).y;
        // unregelmäßiger Rand; an der Außenkante des Bandes sicher durchsichtig
        float bDeck = (1.0 - smoothstep(-0.5, 0.4, bRand + (bR2 - 0.5) * 0.7 + (bR4 - 0.5) * 0.5)) * (1.0 - smoothstep(0.3, 0.68, bRand));
        // (Etappe M4: Im Wasser endet der Weg, darunter liegt das Bachbett)
        bDeck *= 1.0 - smoothstep(-0.06, 0.06, vWegNass + (bR2 - 0.5) * 0.06);
        // Fahrspuren (Karrenspur) auf breiten Wegen, eine Trittspur auf schmalen Pfaden
        float bBreit = smoothstep(0.85, 1.15, bHalb);
        float bSpurMitte = min(${f(C.spurweite / 2)}, bHalb * 0.55) * bBreit;
        float bEntlang = vBodenGrob.z;
        float bSpur = (1.0 - smoothstep(0.1, 0.34, abs(abs(bQuer) - bSpurMitte) + (bR2 - 0.5) * 0.12)) * (0.45 + 0.55 * smoothstep(0.25, 0.6, bEntlang));
        // Bewuchs: Grasnarbe zwischen den Spuren und zum Rand hin
        float bGras = max(bBreit * (1.0 - smoothstep(0.08, 0.36, abs(bQuer))) * smoothstep(0.38, 0.62, bR4 * 0.6 + bEntlang * 0.4),
          smoothstep(-0.55, 0.05, bRand) * smoothstep(0.3, 0.7, bR2 * 0.5 + bR4 * 0.5)) * ${f(C.wegGras)};
        float bMatschA = smoothstep(0.2, 0.75, uBodenMatsch * (0.9 + 0.6 * bSpur) + (bR1 - 0.5) * 0.4 * min(1.0, uBodenMatsch * 4.0));
        vec3 bFarbe = ${abruf('weg')};
        if (bMatschA > 0.02) bFarbe = mix(bFarbe, ${abruf('matsch')}, bMatschA);
        bFarbe *= (1.0 - ${f(C.spurDunkel)} * bSpur) * (0.9 + 0.2 * bR1);
        if (bGras > 0.02) bFarbe = mix(bFarbe, ${abruf('wiese')}, bGras * (1.0 - bMatschA * 0.6));
        float bGruen = clamp((bFarbe.g - max(bFarbe.r, bFarbe.b)) * 9.0, 0.0, 1.0);
        bFarbe = mix(bFarbe, bFarbe * uTon, bGruen);
        float bNass = uNass;
        bFarbe *= 1.0 - bNass * (${f(C.nassDunkel[0])} + ${f(C.nassDunkel[1] - C.nassDunkel[0])} * (1.0 - bGruen));
        // Pfützen: längliche Lachen in den Spuren
        float bPfuetze = uBodenPfuetze * smoothstep(0.985, 0.997, bOben);
        if (bPfuetze > 0.01) bPfuetze *= smoothstep(0.6, 0.72, bodenRausch(vec2(vWeg.y * 0.47 + 11.0, bQuer * 0.6 + bHalb * 3.0)) * 0.5 + bR4 * 0.25 + bR2 * 0.15 + bodenRausch(bXZ * 2.9) * 0.1) * smoothstep(0.45, 0.95, bSpur + 0.4 * (1.0 - bBreit) + (bR2 - 0.5) * 0.45 + (bodenRausch(bXZ * 2.9 + 5.7) - 0.5) * 0.3);
        bFarbe *= 1.0 - 0.45 * bPfuetze;
        // Unter Schnee verschwindet der Weg bis auf eine Ahnung
        float aSchnee = bodenSchnee(bXZ, bOben, 0.0);
        bPfuetze *= 1.0 - aSchnee;
        float bGlanz = bNass * (1.0 - 0.6 * bGruen) * (1.0 - aSchnee);
        diffuseColor = vec4(bFarbe, bDeck * (1.0 - ${f(C.wegUnterSchnee)} * aSchnee));`)
      .replace('#include <opaque_fragment>', GLANZ_F);
  };
  material.defines = { BODEN_STREIF: f(C.streiflicht) };
  material.customProgramCacheKey = () => 'boden-weg';
  return material;
}

export const BODEN_TEXTUREN = TEXTUREN;
