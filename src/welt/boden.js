// Boden mit Fototexturen (Experiment, Etappe E2): Materialien für das Geländenetz und die Wege. Die Texturen
// werden im Shader nach Untergrundart (Anteile je Eckpunkt aus gelaende.js), Hangneigung und Rauschen gemischt;
// Jahreszeit, Nässe und Schnee kommen aus den gemeinsamen Werten von umwelt/natur.js. Die Zahl der Texturabrufe
// je Bildpunkt ist begrenzt (lagen je Grafikstufe): Lagen mit sehr kleinem Anteil entfallen.
// Auf der Stufe „einfach“ bleibt das Gelände bei den Vertexfarben (diese Materialien werden dort nicht benutzt).
import * as THREE from 'three';
import { NATUR } from '../umwelt/natur.js';
import { SCHMELZE, SCHMELZE_GLSL } from '../umwelt/schmelze.js';
import { naesseGlsl } from '../umwelt/naesse.js';
import { CONFIG } from '../config.js';

// Gemeinsame Werte des Bodens (setzt die Erweiterung „boden“ je Bild)
export const BODEN = {
  uBodenHimmel: { value: new THREE.Color(0.6, 0.7, 0.85) },   // Himmelslicht, das nasser Boden und Pfützen spiegeln
  uBodenPfuetze: { value: 0 },                                // Pfützen 0 … 1
  uBodenMatsch: { value: 0 },                                 // Matsch auf Wegen und Hof 0 … 1
  // Mega-Auftrag N2: Bodennässe des Wetters (örtlich verteilt nach Untergrund und Mulde, src/umwelt/naesse.js),
  // Starkregen 0 … 1, Pfützen möglich (0 unter Schnee, gedämpft bei Frost), Regenfall für die Ringe, Prüfansicht für Tests
  // (0 Bild, 1 Pfütze, 2 Matsch, 3 Nässe)
  uBodenNass: { value: 0 }, uBodenStark: { value: 0 }, uBodenPfuetzeAn: { value: 1 }, uBodenRegen: { value: 0 }, uBodenAnsicht: { value: 0 },
  uBodenNahWeite: { value: 50 },  // m um die Kamera: nur dort Pfützen und Feinheiten des Matschs (N2.4, je Grafikstufe)
  // Ferne Wiese (Mega-Auftrag 8.2): Abstände von der Kamera in m, über die Gras (x → y) und Krautschicht (z → w) lichter
  // werden; dort übernimmt der Boden ihren mittleren Farbton (uBodenGrasTon) und auf Blumenwiesen helle Flecken
  uBodenFerne: { value: new THREE.Vector4(30, 50, 22, 43) },
  uBodenGrasTon: { value: new THREE.Vector3(1, 1, 1) },
  uBodenBlumen: { value: 0 },
  // Laubschicht (Mega-Auftrag N1, src/umwelt/laub.js): unter den nahen Laubbäumen (x, z, Halbmesser, Menge 0 … 1),
  // im Wald als Ganzes (Menge), beim Tauen im Frühling dunkler (0 … 1)
  uLaubBaum: { value: Array.from({ length: 24 }, () => new THREE.Vector4(0, 0, 1, 0)) },
  uLaubZahl: { value: 0 },        // so viele Einträge von uLaubBaum sind belegt (die Schleife endet danach)
  uLaubBoden: { value: 0 },
  uLaubNass: { value: 0 },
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

// Lagen des Bachbetts (Mega-Auftrag 8.1), aus CONFIG.boden.bettKiesel: [Zellen je Meter, Größe der Kiesel als Anteil der
// Zelle, Dichte, Dichte auf Sandbänken]. Die bedeckte Fläche einer Lage ist im Mittel etwa 1,5 · Größe² · Dichte.
const kieselLagen = (C) => C.bettKiesel.map(([zellen, groesse, dichte, sandDichte], i) => /* glsl */ `{
    float dicht = mix(${f(dichte)}, ${f(sandDichte)}, sandig);
    vec3 mittel = mix(farbe, kieselMittel, min(0.9, ${f(1.5 * groesse * groesse)} * dicht));
    float deutlich = 1.0 - smoothstep(0.25, 0.6, fuss * ${f(zellen)});
    if (deutlich > 0.0) { vec4 k = bodenKiesel(p + ${f(i * 13.1)}, ${f(zellen)}, dicht, ${f(groesse)}, hell, fuss); farbe = mix(mittel, mix(farbe, k.rgb, k.a), deutlich); }
    else farbe = mittel;
  }`).join('\n  ');
const kopfF = (C) => /* glsl */ `
uniform vec3 uTon; uniform float uSchnee; uniform float uNass; uniform float uHerbst;
uniform vec3 uBodenHimmel; uniform float uBodenPfuetze; uniform float uBodenMatsch; uniform vec4 uBodenFerne; uniform vec3 uBodenGrasTon; uniform float uBodenBlumen;
uniform float uBodenNass; uniform float uBodenStark; uniform float uBodenPfuetzeAn; uniform float uBodenRegen; uniform float uBodenAnsicht; uniform float uZeit; uniform float uBodenNahWeite;
uniform vec4 uLaubBaum[24]; uniform float uLaubZahl; uniform float uLaubBoden; uniform float uLaubNass;
varying vec3 vBodenWelt; varying vec3 vBodenNormal; varying vec3 vBodenGrob; varying vec2 vNassFeld;${RAUSCHEN}${SCHMELZE_GLSL}${naesseGlsl()}
// Bachbett (Mega-Auftrag 8.1): rundliche Kiesel verschiedener Größe, unregelmäßig verteilt und einzeln liegend, dazwischen
// Sand und Feinkies. Jeder Kiesel ist eine gedrehte Ellipse mit eigener Größe und Streckung, zur Mitte gewölbt und heller,
// am Rand mit Kontaktschatten; wo zwei übereinander liegen, deckt der höhere. (Vorher, Etappe M4: Voronoi-Zellen, die als
// flache Platten dicht an dicht lagen wie ein Mosaik.) fuss: Weltmaß eines Bildpunkts (außerhalb von Verzweigungen bestimmt).
vec4 bodenKiesel(vec2 p, float zellen, float dichte, float groesse, float hell, float fuss) {
  vec2 q = p * zellen, i = floor(q), f = fract(q);
  float hoch = 0.0; vec2 wahl = vec2(0.0), dWahl = vec2(2.0); float rWahl = 1.0;
  for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) {
    vec2 g = vec2(float(x), float(y)), id = i + g;
    if (bodenHash(id + 3.7) > dichte) continue;
    vec2 m = g + 0.2 + 0.6 * vec2(bodenHash(id), bodenHash(id + 17.3)) - f;
    float w = bodenHash(id + 5.1) * 6.2832, c = cos(w), s = sin(w);
    float r = groesse * (0.55 + 0.45 * bodenHash(id + 9.9)), str = 0.55 + 0.45 * bodenHash(id + 2.3);
    vec2 d = vec2(c * m.x + s * m.y, s * m.x - c * m.y) / vec2(r, r * str);
    float e2 = dot(d, d);
    if (e2 >= 1.0) continue;
    float h = sqrt(1.0 - e2) * r * str;            // Wölbung: der höhere Kiesel deckt
    if (h > hoch) { hoch = h; wahl = id; dWahl = d; rWahl = r * str; }
  }
  if (hoch <= 0.0) return vec4(0.0);
  float e = length(dWahl);
  float t1 = bodenHash(wahl + 9.1), t2 = bodenHash(wahl + 5.3), t3 = bodenHash(wahl + 7.7);
  // Farbe je Kiesel: grau, braun, ocker, vereinzelt hell (Quarz) oder sehr dunkel
  vec3 ton = mix(mix(vec3(0.17, 0.165, 0.16), vec3(0.22, 0.17, 0.11), t1), vec3(0.33, 0.28, 0.2), t2 * t2);
  ton = mix(ton, vec3(0.4, 0.38, 0.35), step(0.95, t3)) * (step(t3, 0.08) * -0.4 + 1.0);
  float kuppe = sqrt(max(0.0, 1.0 - e * e));
  float licht = (0.6 + 0.3 * kuppe + 0.18 * (1.0 - smoothstep(0.0, 0.6, length(dWahl - vec2(-0.35, 0.3))))) * (0.7 + 0.3 * smoothstep(1.0, 0.78, e));
  ton *= (0.78 + 0.44 * hell) * licht;
  // Rand auf Bildpunktbreite weich (Breite aus dem Weltmaß des Bildpunkts, nicht aus Ableitungen in der Schleife)
  float weich = clamp(fuss * zellen / max(rWahl, 0.05) * 1.5, 0.04, 1.0);
  return vec4(ton, 1.0 - smoothstep(1.0 - weich, 1.0, e));
}
vec3 bodenKies(vec2 p, vec3 sand, vec3 fels, float fuss) {
  float hell = clamp(dot(fels, vec3(0.3, 0.55, 0.15)) * 3.0, 0.0, 1.5);
  // (Sandbänke: stellenweise liegen weniger Steine, der Grund ist heller)
  float sandig = smoothstep(0.55, 0.85, bodenRausch(p * 0.42 + 5.1) * 0.75 + bodenRausch(p * 1.7) * 0.25);
  float korn = bodenRausch(p * 23.0) * 0.6 + bodenRausch(p * 57.0 + 3.3) * 0.4;
  vec3 farbe = mix(sand, vec3(dot(sand, vec3(0.3, 0.55, 0.15))), 0.4) * mix(0.45, 0.75, sandig) * (1.0 + (korn - 0.5) * 0.45 * (1.0 - smoothstep(0.004, 0.02, fuss)));
  vec3 kieselMittel = vec3(0.22, 0.19, 0.15) * (0.78 + 0.44 * hell) * 0.78;
  // Lagen von fein nach grob (jede liegt oben auf); wo ein Kiesel kleiner als gut zwei Bildpunkte würde, geht die Lage
  // weich in ihren Mittelton über (Anteil der bedeckten Fläche)
  ${kieselLagen(C)}
  return farbe;
}
// Schneedecke wie in umwelt/natur.js (dieselben Flecken wie auf Bäumen und Steinen), an Hängen später
float bodenSchnee(vec2 xz, float oben, float steil) {
  if (uSchnee < 0.001) return 0.0;
  float fleck = bodenRausch(xz * 0.45) * 0.6 + bodenRausch(xz * 2.3) * 0.15 + 0.25 * clamp(oben, 0.0, 1.0) - steil;
  float kante = 1.0 - uSchnee * 1.3;
  // (Etappe M5: um ein Feuer weggetaut)
  return smoothstep(kante, kante + 0.25, fleck) * smoothstep(0.3, 0.7, oben) * step(0.001, uSchnee) * (1.0 - schmelzeBei(xz));
}
// Regenringe in Pfützen (Mega-Auftrag N2): je Zelle von 0,32 m ein Tropfen mit eigener Stelle und eigenem Takt, sein Ring
// weitet sich und verblasst; dichte: Anteil der Zellen mit Tropfen
float bodenRinge(vec2 p, float t, float dichte) {
  vec2 q = p / 0.2, i = floor(q); float s = 0.0;
  for (int y = 0; y <= 1; y++) for (int x = 0; x <= 1; x++) {
    vec2 c = i + vec2(float(x), float(y));
    if (bodenHash(c) > dichte) continue;
    float ph = fract(t * (0.9 + 0.5 * bodenHash(c + 3.1)) + bodenHash(c + 7.7));
    vec2 m = c + 0.2 + 0.6 * vec2(bodenHash(c + 1.3), bodenHash(c + 5.9));
    s += (1.0 - smoothstep(0.0, 0.07, abs(length(q - m) - ph * 0.7))) * (1.0 - ph) * (1.0 - ph);
  }
  return min(s, 1.0);
}`;

// Nasser Boden spiegelt bei flachem Blick den Himmel, Pfützen deutlich; dazu ein Glanzlicht der Sonne bzw. des
// Mondes (directLight ist das zuletzt berechnete gerichtete Licht, sein Schatten ist schon eingerechnet)
const GLANZ_F = /* glsl */ `
  {
    vec3 bBlick = normalize(vViewPosition);
    vec3 bN = normalize(mix(normal, normalize(mat3(viewMatrix) * vec3(0.0, 1.0, 0.0)), bPfuetze));
    float bFres = pow(1.0 - clamp(dot(bN, bBlick), 0.0, 1.0), 4.0);
    // (Pfützen sind trüb: Sie spiegeln den Himmel gedämpft)
    // (Mega-Auftrag N2: nasse Erde schimmert schwächer als vorher (0,02 + 0,2 bei flachem Blick), sonst wirkt sie bläulich)
    outgoingLight = mix(outgoingLight, uBodenHimmel * (1.0 - 0.5 * bPfuetze), clamp(bGlanz * (0.006 + 0.1 * bFres) + bPfuetze * (0.08 + 0.4 * bFres), 0.0, 0.7));
    #if NUM_DIR_LIGHTS > 0
      vec3 bHalb = normalize(directLight.direction + bBlick);
      outgoingLight += directLight.color * (pow(max(dot(bN, bHalb), 0.0), 140.0) * (bPfuetze * 0.9 + bGlanz * 0.08) + pow(max(dot(bN, bHalb), 0.0), 90.0) * bMatschGlanz * 0.035);
      // Streiflicht: Halme und rauer Boden fangen das Licht der tief stehenden Sonne stärker als eine glatte Fläche
      float bNL = dot(normal, directLight.direction);
      outgoingLight += diffuseColor.rgb * directLight.color * (RECIPROCAL_PI * BODEN_STREIF * clamp(0.3 - bNL, 0.0, 0.3) * smoothstep(-0.15, 0.05, bNL));
    #endif
    // (Mega-Auftrag N2) Regenringe in den Pfützen, solange es regnet
    // (klein, schwach und nur aus der Nähe: Ein Ring ist höchstens 14 cm weit; jenseits von gut 2 cm je Bildpunkt entfallen sie)
    float bFussR = length(fwidth(bXZ));
    if (bPfuetze > 0.01 && uBodenRegen > 0.03 && bFussR < 0.03) outgoingLight = mix(outgoingLight, uBodenHimmel * 1.1, bodenRinge(bXZ, uZeit, 0.25 + 0.6 * uBodenRegen) * bPfuetze * 0.22 * (1.0 - smoothstep(0.012, 0.03, bFussR)));
    // (für Tests: Pfütze, Matsch oder Nässe als Helligkeit, ohne Licht)
    if (uBodenAnsicht > 0.5) outgoingLight = vec3(uBodenAnsicht < 1.5 ? bPfuetze : uBodenAnsicht < 2.5 ? bAnsMatsch : bNassL);
  }
  #include <opaque_fragment>`;

function texturUniformen(medien, namen, shader, laubPlatz) {
  for (const n of namen) {
    // (Herbstlaub wird erst geladen, wenn es Herbst wird: bis dahin steht die Waldtextur an seiner Stelle)
    shader.uniforms[`t${gross(n)}`] = n === 'laub' ? laubPlatz : { value: medien.textur(`boden_${n}`) };
  }
}

// Material des Geländenetzes. o: { lagen, makro, normalen } der Grafikstufe; C: CONFIG.boden
// teiche: [{ x, z, radius }] (Mega-Auftrag 8.1: dort ist der Grund unter Wasser Schlamm statt Kies)
export function erzeugeBodenMaterial(medien, C, o, teiche = []) {
  const V = medien.verzeichnis, sk = (n) => f(1 / V[`boden_${n}`].meter);
  const laub = { value: medien.textur('boden_wald') };
  const material = new THREE.MeshLambertMaterial({ color: 0xffffff });
  const lage = (n, a) => `BODEN_LAGE(t${gross(n)}, ${a}, ${sk(n)})`;
  const lageF = (n, a, fak) => `BODEN_LAGE_F(t${gross(n)}, ${a}, ${sk(n)}, ${fak})`;
  // Helligkeit der Wiesentextur (linear), auf die sich die Großabweichung bezieht
  const m = new THREE.Color().setRGB(...V.boden_wiese.mittel, THREE.SRGBColorSpace);
  const makroMittel = f((m.r * 0.3 + m.g * 0.5 + m.b * 0.2) * 1.12);
  // Anteil „Teich“ an einer Stelle: ganz bis zum Ufer, danach weich auslaufend
  const teichAnteil = teiche.length ? teiche.map((t) => `1.0 - smoothstep(${f(t.radius + C.teichRand[0])}, ${f(t.radius + C.teichRand[1])}, distance(bXZ, vec2(${f(t.x)}, ${f(t.z)})))`).reduce((a, b) => `max(${a}, ${b})`) : '0.0';
  material.onBeforeCompile = (shader) => {
    for (const k of ['uTon', 'uSchnee', 'uNass', 'uHerbst', 'uZeit']) shader.uniforms[k] = NATUR[k];
    Object.assign(shader.uniforms, BODEN, SCHMELZE);
    texturUniformen(medien, TEXTUREN, shader, laub);
    if (o.normalen) { shader.uniforms.tFelsN = { value: medien.textur('boden_fels_n') }; shader.uniforms.tErdeN = { value: medien.textur('boden_erde_n') }; }
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', `#include <common>\nattribute vec4 boden; attribute vec2 boden2; attribute vec2 boden3; attribute vec2 nassFeld; varying vec4 vBoden; varying vec2 vBoden2; varying vec3 vBodenTiefe; varying vec2 vNassFeld;${KOPF_V}`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>\n vBoden = boden; vBoden2 = boden2; vNassFeld = nassFeld;${WELT_V}
        // Tiefe unter dem Pegel, zwischen den Eckpunkten gekrümmt ergänzt (Etappe M4: runde statt eckiger Uferlinie)
        // (halbes Gefälle: der Mittelwert aus geradliniger Ergänzung und Tangentenebenen ist für gekrümmte Böschungen genau)
        vBodenTiefe = vec3(boden2.x - 0.5 * dot(boden3, vBodenWelt.xz), 0.5 * boden3);`);
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>
        uniform sampler2D ${TEXTUREN.map((n) => `t${gross(n)}`).join(', ')};
        ${o.normalen ? 'uniform sampler2D tFelsN, tErdeN;' : ''}
        varying vec4 vBoden; varying vec2 vBoden2; varying vec3 vBodenTiefe;${kopfF(C)}`)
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
        float aWald = smoothstep(0.25, 0.75, vBoden.r + (bR2 - 0.5) * 0.3 + (bR1 - 0.5) * 0.25);
        // (Mega-Auftrag N2) Nässe und Matsch an dieser Stelle nach dem Untergrund (Anteile der Lagen) und der Mulde; Wiese
        // wird nur an kahlen Stellen matschig, Wegsaum und Hof bei voller Nässe überwiegend (bis 92 Prozent)
        float bWegA = max(aSaum, 0.5 * aPlatz);     // (Starkregen: Wegsaum ganz, Hof zur Hälfte)
        float bFN = mix(mix(mix(mix(NASS_GRAS, NASS_WALD, aWald), NASS_WEG, aSaum), NASS_HOF, aPlatz), NASS_UFER, aUfer);
        bFN = mix(mix(bFN, NASS_SAND, aSand), NASS_FELS, aFels);
        float bKahl = (1.0 - aWald) * smoothstep(0.66, 0.82, bR3 * 0.55 + bR2 * 0.45);
        float bFM = mix(mix(mix(mix(MATSCH_GRAS * bKahl, MATSCH_WALD, aWald), MATSCH_WEG, aSaum), MATSCH_HOF, aPlatz), MATSCH_UFER, aUfer) * (1.0 - aSand) * (1.0 - aFels);
        float bNassL = naesseLokal(bFN, vNassFeld.x), bMatschL = matschLokal(bFM, vNassFeld.x);
        float aMatsch = max(max(vBoden2.y * (1.0 - aBett), aUfer), min(0.92, smoothstep(0.12, 0.85, bMatschL + (bR1 - 0.5) * 0.3 * min(1.0, bMatschL * 4.0))) * (1.0 - aBett));
        // (Mega-Auftrag N1: Laub im Wald nach der Menge am Boden aus dem Laubmodell; dazu die Schicht unter jedem nahen
        // Laubbaum, so breit wie seine Krone und so dicht, wie er Laub verloren hat)
        float aLaub = aWald * uLaubBoden * (0.4 + 0.6 * smoothstep(0.3, 0.7, bR1 + (bR2 - 0.5) * 0.5));
        float aLaubBaum = 0.0;
        for (int i = 0; i < 24; i++) {
          if (float(i) >= uLaubZahl) break;
          vec4 lb = uLaubBaum[i];
          float d = distance(bXZ, lb.xy) / max(lb.z, 0.1); aLaubBaum = max(aLaubBaum, lb.w * (1.0 - smoothstep(0.5, 1.0, d + (bR2 - 0.5) * 0.3)));
        }
        aLaub = max(aLaub, aLaubBaum * (0.7 + 0.3 * smoothstep(0.25, 0.75, bR2)));
        float aKraut = smoothstep(0.5, 0.72, bR3 * 0.7 + bR1 * 0.3 + (bR2 - 0.5) * 0.15);
        // Mischen: höchstens BODEN_MAX Texturen je Bildpunkt (Lagen mit sehr kleinem Anteil entfallen weich)
        vec3 bSumme = vec3(0.0); float bGewicht = 0.0, bRest = aSchnee > 0.985 ? 0.0 : 1.0; int bZahl = aSchnee > 0.01 ? 1 : 0;
        #define BODEN_LAGE(tex, a, skala) { float w = bRest * (a); w *= smoothstep(BODEN_AB, BODEN_AB * 2.0, w); if (w > 0.0 && bZahl < BODEN_MAX) { bSumme += w * textureGrad(tex, bXZ * skala, bDx * skala, bDy * skala).rgb; bGewicht += w; bZahl++; } bRest *= 1.0 - (a); }
        // (mit Faktor auf die Farbe: tauendes Laub im Frühling dunkler, Mega-Auftrag N1)
        #define BODEN_LAGE_F(tex, a, skala, fak) { float w = bRest * (a); w *= smoothstep(BODEN_AB, BODEN_AB * 2.0, w); if (w > 0.0 && bZahl < BODEN_MAX) { bSumme += w * textureGrad(tex, bXZ * skala, bDx * skala, bDy * skala).rgb * (fak); bGewicht += w; bZahl++; } bRest *= 1.0 - (a); }
        ${lage('fels', 'aFels')}
        // (Mega-Auftrag N1: Gefallenes Laub liegt obenauf, auch auf Hof, Sand und Wegsaum)
        ${lageF('laub', 'aLaub', '(1.0 - 0.45 * uLaubNass)')}
        ${lage('sand', 'aSand')}
        ${lageF('matsch', 'aMatsch', `vec3(${C.matschTon.map(f).join(', ')})`)}
        ${lage('hof', 'aHof')}
        ${lage('weg', 'aSaum')}
        ${lage('wald', 'aWald')}
        ${lage('kraut', 'aKraut')}
        ${lage('wiese', '1.0')}
        vec3 bFarbe = bGewicht > 0.0 ? bSumme / bGewicht : vec3(0.0);
        // Grund unter Wasser (Mega-Auftrag 8.1): im Bach Kies und Geröll, im Teich durchgehend Schlamm (dieselbe Erde wie
        // der nasse Uferstreifen, der sich so unter Wasser fortsetzt)
        float bTeich = ${teichAnteil}, bFuss = length(abs(bDx) + abs(bDy));
        if (aBett > 0.01) {
          vec3 bGrund = vec3(0.0);
          if (bTeich < 0.99) {
            vec3 bSand = textureGrad(tSand, bXZ * ${sk('sand')}, bDx * ${sk('sand')}, bDy * ${sk('sand')}).rgb;
            vec3 bFels = textureGrad(tFels, bXZ * ${sk('fels')} * 2.3, bDx * ${sk('fels')} * 2.3, bDy * ${sk('fels')} * 2.3).rgb;
            bGrund = bodenKies(bXZ, bSand * vec3(0.78, 0.8, 0.82), bFels, bFuss);
          }
          if (bTeich > 0.01) {
            vec3 bSchlamm = textureGrad(tMatsch, bXZ * ${sk('matsch')}, bDx * ${sk('matsch')}, bDy * ${sk('matsch')}).rgb;
            float bSchlick = bodenRausch(bXZ * 0.9 + 4.4) * 0.6 + bodenRausch(bXZ * 3.1 + 1.7) * 0.4;
            bSchlamm *= vec3(${C.schlamm.map(f).join(', ')}) * (0.8 + 0.35 * bSchlick);
            bGrund = mix(bGrund, bSchlamm, bTeich);
          }
          bFarbe = mix(bFarbe, bGrund, aBett);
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
        // Ferne Wiese (Mega-Auftrag 8.2): Wo Gras und Kräuter mit dem Abstand lichter werden, nimmt der Boden ihren
        // mittleren Farbton an (gemessen bei flachem Blick), auf Blumenwiesen dazu helle Flecken: kein Rand am Ende der Felder
        // (Anteil, auf dem Gras wächst: Wiese voll, Waldboden zum Teil; nicht auf Fels, Sand, Matsch, Hof, Wegsaum, Schnee, im Wasser)
        float bWeit = distance(cameraPosition.xz, bXZ);
        float bBewuchs = (1.0 - aFels) * (1.0 - aSand) * (1.0 - aMatsch) * (1.0 - aHof) * (1.0 - aSaum) * (1.0 - aBett) * (1.0 - aSchnee) * (1.0 - 0.4 * aWald);
        float bFern = smoothstep(uBodenFerne.x, uBodenFerne.y, bWeit) * bBewuchs;
        bFarbe *= mix(vec3(1.0), uBodenGrasTon, bFern);
        if (bFern > 0.01) {
          // feine Fleckung wie von Halmen und Blüten; ihr Maß wächst mit dem Abstand (eine Zelle immer gut drei Bildpunkte,
          // zwischen zwei Maßen weich überblendet), damit nichts flimmert und am Ende der Felder nicht alle Feinheit endet
          float bL = log2(max(bFuss * 3.5, 0.12)), bI = floor(bL);
          float bN = mix(bodenRausch(bXZ / exp2(bI) + 3.3), bodenRausch(bXZ / exp2(bI + 1.0) + 7.1), bL - bI);
          bFarbe *= 1.0 + (bN - 0.5) * 0.24 * bFern;
        }
        if (uBodenBlumen > 0.0) bFarbe = mix(bFarbe, bFarbe * 1.1 + vec3(0.022, 0.02, 0.004), uBodenBlumen * bBewuchs * (1.0 - aWald) * smoothstep(uBodenFerne.z, uBodenFerne.w, bWeit) * smoothstep(0.5, 0.72, bR1 * 0.55 + bodenRausch(bXZ * 0.21 + 7.7) * 0.45));
        bFarbe = mix(bFarbe, bFarbe * uTon, bGruen);
        // Nässe: am Ufer immer, sonst nach dem Wetter; Erde dunkelt stärker ab als Bewuchs. Unter Wasser trüb.
        float bNass = max(bNassL, smoothstep(-0.75, -0.25, bTiefe));
        // (Etappe M5: Schmelzwasser, wo um ein Feuer der Schnee weggetaut ist)
        if (uSchnee > 0.001) bNass = max(bNass, schmelzeBei(bXZ) * min(1.0, uSchnee * 2.0) * 0.8);
        // (Grund unter Wasser wie vor N2.6: Die stärkere Abdunklung und das Braun gelten für Wege und Erde an Land)
        bFarbe *= 1.0 - bNass * mix(${f(C.nassDunkel[0])} + ${f(C.nassDunkel[1] - C.nassDunkel[0])} * (1.0 - bGruen), ${f(C.bettDunkel[0])} + ${f(C.bettDunkel[1] - C.bettDunkel[0])} * (1.0 - bGruen), aBett);
        // (Mega-Auftrag N2.6: nasse Erde wird auch brauner)
        bFarbe *= mix(vec3(1.0), vec3(${C.nassBraun.map(f).join(', ')}), bNass * (1.0 - bGruen) * (1.0 - aBett));
        // Tiefe: im Teich trüber und bräunlicher als im klaren Bach
        bFarbe = mix(bFarbe, mix(vec3(0.035, 0.06, 0.05), vec3(${C.teichTiefe.map(f).join(', ')}), bTeich), smoothstep(0.15, 2.2, bTiefe) * mix(0.75, ${f(C.teichTrueb)}, bTeich));
        // Pfützen (Mega-Auftrag N2): wo das Pfützenfeld des Geländes (Mulden, ebener fester Boden, Flecken) über der Schwelle
        // liegt, die mit der Nässe sinkt; nur auf ebenem Boden, nicht unter Schnee, bei Frost gedämpft
        float bPfuetze = 0.0;
        // (N2.4: nur im Umkreis der Kamera, am Rand weich auslaufend)
        float bNah = 1.0 - smoothstep(uBodenNahWeite * 0.8, uBodenNahWeite, distance(bXZ, cameraPosition.xz));
        if (uBodenPfuetzeAn > 0.0 && bNah > 0.0 && bNassL > ${f(CONFIG.naesse.pfuetze.ab - 0.05)}) {
          float bS = pfuetzeSchwelle(bNassL, bWegA);
          float bFeld = vNassFeld.y + (bodenRausch(bXZ * 0.9 + 3.1) - 0.5) * 0.16 + (bR2 - 0.5) * 0.08;
          bPfuetze = pfuetzeAnteil(bFeld, bS) * smoothstep(0.975, 0.993, bOben) * (1.0 - aFels) * (1.0 - aSchnee) * (1.0 - aBett) * uBodenPfuetzeAn * bNah;
        }
        // Matsch (N2.6): eigene Farbwelt, glatt und glänzend, mit Rillen und kleinen Wasserlinsen, wo er tief ist
        // (Rauschen nur, wo Matsch ist: auf trockenem Boden entfällt die Rechnung)
        float bRille = 0.0;
        if (aMatsch > 0.01 && bNah > 0.0) {
          bRille = smoothstep(0.55, 0.85, bodenRausch(vec2(bXZ.x * 2.4, bXZ.y * 8.1) + 2.7));
          float bLinse = aMatsch * smoothstep(0.45, 0.85, bMatschL) * smoothstep(0.74, 0.8, bodenRausch(bXZ * 2.3 + 1.1));
          bPfuetze = max(bPfuetze, bLinse * 0.8 * uBodenPfuetzeAn);
          bFarbe *= 1.0 - 0.12 * aMatsch * bRille;
        }
        bFarbe *= 1.0 - 0.45 * bPfuetze;
        float bAnsMatsch = aMatsch;
        if (aSchnee > 0.01) bFarbe = mix(bFarbe, textureGrad(tSchnee, bXZ * ${sk('schnee')}, bDx * ${sk('schnee')}, bDy * ${sk('schnee')}).rgb * (0.89 + 0.08 * bR1 + 0.07 * bR2), aSchnee);
        // (Matsch glänzt, spiegelt aber kaum Himmel: Der Glanz kommt vor allem als Licht der Sonne, siehe bMatschGlanz)
        float bGlanz = bNass * (1.0 - 0.6 * bGruen) * (1.0 - aSchnee) * (1.0 - smoothstep(0.0, 0.3, bTiefe));
        float bMatschGlanz = aMatsch * bMatschL * (1.0 - 0.5 * bRille) * (1.0 - aSchnee);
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
// (Mega-Auftrag S2: o.stadt = Gassen der Stadt: festgetretener Kies und Lehm statt Fahrspuren und Grasnarbe, auf breiteren
// Gassen eine offene Rinne in der Mitte, dunkler, matschiger und nässer)
export function erzeugeWegMaterial(medien, C, o = {}) {
  const V = medien.verzeichnis, sk = (n) => f(1 / V[`boden_${n}`].meter), basis = o.stadt ? 'hof' : 'weg';
  const material = new THREE.MeshLambertMaterial({
    color: 0xffffff, transparent: true, depthWrite: false,
    polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2,
  });
  const abruf = (n) => `textureGrad(t${gross(n)}, bXZ * ${sk(n)}, bDx * ${sk(n)}, bDy * ${sk(n)}).rgb`;
  material.onBeforeCompile = (shader) => {
    for (const k of ['uTon', 'uSchnee', 'uNass', 'uHerbst', 'uZeit']) shader.uniforms[k] = NATUR[k];
    Object.assign(shader.uniforms, BODEN, SCHMELZE);
    texturUniformen(medien, [basis, 'wiese', 'matsch'], shader);
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', `#include <common>\nattribute vec3 weg; attribute float wegNass; attribute vec2 nassFeld; varying vec3 vWeg; varying float vWegNass; varying vec2 vNassFeld;${KOPF_V}`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>\n vWeg = weg; vWegNass = wegNass; vNassFeld = nassFeld;${WELT_V}\n vBodenGrob.z = bodenRausch(vec2(weg.y * 0.06, weg.z * 7.0));`);
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>\nuniform sampler2D t${gross(basis)}, tWiese, tMatsch; varying vec3 vWeg; varying float vWegNass;${kopfF(C)}`)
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
        float bEntlang = vBodenGrob.z;
        ${o.stadt ? `
        // Gasse: Rinne in der Mitte (ab 3 m Breite), kein Bewuchs
        float bSpur = (1.0 - smoothstep(0.16, 0.34, abs(bQuer) + (bR2 - 0.5) * 0.08)) * smoothstep(1.4, 1.7, bHalb) * (0.8 + 0.2 * smoothstep(0.25, 0.6, bEntlang));
        float bGras = 0.0;` : `
        float bSpurMitte = min(${f(C.spurweite / 2)}, bHalb * 0.55) * bBreit;
        float bSpur = (1.0 - smoothstep(0.1, 0.34, abs(abs(bQuer) - bSpurMitte) + (bR2 - 0.5) * 0.12)) * (0.45 + 0.55 * smoothstep(0.25, 0.6, bEntlang));
        // Bewuchs: Grasnarbe zwischen den Spuren und zum Rand hin
        float bGras = max(bBreit * (1.0 - smoothstep(0.08, 0.36, abs(bQuer))) * smoothstep(0.38, 0.62, bR4 * 0.6 + bEntlang * 0.4),
          smoothstep(-0.55, 0.05, bRand) * smoothstep(0.3, 0.7, bR2 * 0.5 + bR4 * 0.5)) * ${f(C.wegGras)};`}
        // (Mega-Auftrag N2) Nässe und Matsch des Wegs an dieser Stelle (Mulde); bei voller Nässe überwiegend Matsch, in den
        // Spuren zuerst
        float bNassL = naesseLokal(NASS_WEG, vNassFeld.x), bMatschL = matschLokal(MATSCH_WEG, vNassFeld.x);
        float bMatschA = min(0.92, smoothstep(0.1, 0.78, bMatschL * (0.85 + 0.45 * bSpur) + (bR1 - 0.5) * 0.3 * min(1.0, bMatschL * 4.0)));
        vec3 bFarbe = ${abruf(basis)};
        ${o.stadt ? `// (die Rinne führt immer etwas Schlamm und ist feuchter als die Gasse)
        bMatschA = max(bMatschA, 0.6 * bSpur);` : ''}
        if (bMatschA > 0.02) bFarbe = mix(bFarbe, ${abruf('matsch')} * vec3(${C.matschTon.map(f).join(', ')}), bMatschA);
        bFarbe *= (1.0 - ${f(C.spurDunkel)} * bSpur) * (0.9 + 0.2 * bR1);
        if (bGras > 0.02) bFarbe = mix(bFarbe, ${abruf('wiese')}, bGras * (1.0 - bMatschA * 0.6));
        float bGruen = clamp((bFarbe.g - max(bFarbe.r, bFarbe.b)) * 9.0, 0.0, 1.0);
        bFarbe = mix(bFarbe, bFarbe * uTon, bGruen);
        float bNass = ${o.stadt ? 'max(bNassL, 0.45 * bSpur)' : 'bNassL'};
        bFarbe *= 1.0 - bNass * (${f(C.nassDunkel[0])} + ${f(C.nassDunkel[1] - C.nassDunkel[0])} * (1.0 - bGruen));
        // (Mega-Auftrag N2.6: nasse Erde wird auch brauner)
        bFarbe *= mix(vec3(1.0), vec3(${C.nassBraun.map(f).join(', ')}), bNass * (1.0 - bGruen));
        // Pfützen (N2): längliche Lachen, zuerst in den Spuren und Mulden, mit der Nässe größer; bei Starkregen stehen
        // Wegabschnitte flach unter Wasser
        float bPfuetze = 0.0;
        float bNah = 1.0 - smoothstep(uBodenNahWeite * 0.8, uBodenNahWeite, distance(bXZ, cameraPosition.xz));
        if (uBodenPfuetzeAn > 0.0 && bNah > 0.0 && bNassL > ${f(CONFIG.naesse.pfuetze.ab - 0.05)}) {
          float bS = pfuetzeSchwelle(bNassL, 1.0);
          float bFeld = vNassFeld.y + 0.14 * bSpur * bBreit + (bodenRausch(vec2(vWeg.y * 0.47 + 11.0, bQuer * 0.6 + bHalb * 3.0)) - 0.5) * 0.22 + (bR2 - 0.5) * 0.1;
          bPfuetze = pfuetzeAnteil(bFeld, bS) * smoothstep(0.975, 0.993, bOben) * uBodenPfuetzeAn * bNah;
        }
        // Matsch: Rillen längs des Wegs und kleine Wasserlinsen, wo er tief ist
        float bRille = 0.0;
        if (bMatschA > 0.01 && bNah > 0.0) {
          bRille = smoothstep(0.55, 0.95, sin(bQuer * 30.0 + bodenRausch(vec2(vWeg.y * 0.9, bQuer * 2.0)) * 9.0) * 0.5 + 0.5) * smoothstep(0.35, 0.65, bR2);
          float bLinse = bMatschA * smoothstep(0.45, 0.85, bMatschL) * smoothstep(0.74, 0.8, bodenRausch(bXZ * 2.3 + 1.1));
          bPfuetze = max(bPfuetze, bLinse * 0.8 * uBodenPfuetzeAn);
          bFarbe *= 1.0 - 0.08 * bMatschA * bRille;
        }
        bFarbe *= 1.0 - 0.45 * bPfuetze;
        float bAnsMatsch = bMatschA;
        // Unter Schnee verschwindet der Weg bis auf eine Ahnung
        float aSchnee = bodenSchnee(bXZ, bOben, 0.0);
        bPfuetze *= 1.0 - aSchnee;
        float bGlanz = bNass * (1.0 - 0.6 * bGruen) * (1.0 - aSchnee);
        float bMatschGlanz = bMatschA * bMatschL * (1.0 - 0.5 * bRille) * (1.0 - aSchnee);
        diffuseColor = vec4(bFarbe, bDeck * (1.0 - ${f(C.wegUnterSchnee)} * aSchnee));`)
      .replace('#include <opaque_fragment>', GLANZ_F);
  };
  material.defines = { BODEN_STREIF: f(C.streiflicht) };
  material.customProgramCacheKey = () => (o.stadt ? 'boden-gasse' : 'boden-weg');
  return material;
}

export const BODEN_TEXTUREN = TEXTUREN;
