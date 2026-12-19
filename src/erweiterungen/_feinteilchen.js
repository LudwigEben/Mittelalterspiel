// Schwebeteilchen der Etappe E12: Aufschlagspritzer des Regens, Atemwolken, fallendes Laub, Glühwürmchen, Mücken,
// Blütenstaub und Staub liegen in einem einzigen Punktenetz (ein Zeichenaufruf). Jede Art hat ihren festen Abschnitt
// im Puffer (Ringpuffer); die Bewegung rechnet die Grafikkarte aus Startpunkt, Geschwindigkeit und Startzeit.
// Vormultiplizierte Farben: So lassen sich deckende Teilchen (Laub, Staub) und leuchtende (Glühwürmchen) mischen.
import * as THREE from 'three';

export const ARTEN = ['tropfen', 'atem', 'laub', 'gluehwuermchen', 'insekten', 'bluetenstaub', 'staub'];

const VERTEX = /* glsl */ `
attribute vec4 aLauf;   // Geschwindigkeit, Startzeit
attribute vec4 aArt;    // Art, Lebensdauer, Größe (m), Zufallswert
attribute vec3 aFarbe;  // Mega-Auftrag N1: eigene Farbe (Laub: die Farbe der Krone; r < 0: Farbe der Art)
uniform float uZeit, uSkala, uMaxPunkt;
uniform vec3 uWind;
varying vec4 vWerte;
varying float vTiefe;
varying vec3 vFarbe;
void main() {
  vFarbe = aFarbe;
  float alter = uZeit - aLauf.w, u = alter / aArt.y, art = aArt.x, saat = aArt.w, gr = aArt.z;
  vec3 p = position + aLauf.xyz * alter;
  if (art < 0.5) {                 // Aufschlagspritzer: bleibt am Ort (der Ring weitet sich im Bildpunkt-Teil)
  } else if (art < 1.5) {          // Atem: stößt aus, wird gebremst, steigt und quillt auf
    p = position + aLauf.xyz * ((1.0 - exp(-alter * 2.4)) / 2.4) + vec3(0.0, 0.1 * alter, 0.0) + uWind * (alter * 0.4);
    gr *= 0.45 + 2.2 * u;
  } else if (art < 2.5) {          // Laub: pendelt im Fallen und treibt mit dem Wind
    float ph = saat * 40.0;
    p.x += sin(alter * (1.5 + saat) + ph) * 0.38; p.z += cos(alter * (1.2 + saat * 0.7) + ph * 1.3) * 0.38;
    p.y += sin(alter * (3.0 + saat * 2.0) + ph) * 0.06;
    p += uWind * (alter * 1.3);
  } else if (art < 3.5) {          // Glühwürmchen: schweift gemächlich umher
    float ph = saat * 60.0;
    p += vec3(sin(alter * 0.55 + ph) + 0.4 * sin(alter * 1.7 + ph * 2.0), 0.3 * sin(alter * 0.8 + ph * 1.7), cos(alter * 0.47 + ph * 1.3) + 0.4 * cos(alter * 1.5 + ph)) * 0.7;
  } else if (art < 4.5) {          // Mücken: tanzen im Schwarm auf und ab
    float ph = saat * 90.0;
    p += vec3(sin(alter * 2.3 + ph), 0.0, cos(alter * 2.0 + ph * 0.7)) * 0.2;
    p.y += sin(alter * (3.1 + saat * 2.0) + ph * 1.3) * 0.17;
    p += uWind * (0.25 * sin(alter * 0.4 + ph));
  } else if (art < 5.5) {          // Blütenstaub: treibt mit dem Wind
    p += uWind * (alter * 0.9);
    p.y += sin(alter * 0.8 + saat * 30.0) * 0.12;
  } else {                         // Staub: wirbelt auf, wird gebremst, zieht mit dem Wind ab
    p = position + aLauf.xyz * ((1.0 - exp(-alter * 2.0)) / 2.0) + uWind * (alter * 0.8);
    gr *= 0.65 + 1.6 * u;
  }
  vec4 mv = viewMatrix * vec4(p, 1.0);
  gl_Position = projectionMatrix * mv;
  float pix = gr * uSkala / max(0.35, -mv.z);
  gl_PointSize = clamp(pix, 1.5, uMaxPunkt);
  // (sehr kleine Teilchen verblassen, statt zu flimmern; abgelaufene liegen außerhalb des Bilds)
  vWerte = vec4(art, u, saat, clamp(pix / 1.5, 0.25, 1.0));
  vTiefe = -mv.z;
  if (u < 0.0 || u >= 1.0) gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
}`;

const FRAGMENT = /* glsl */ `
precision highp float;
uniform vec3 uLicht;      // Tageslicht (Farbe und Helligkeit)
uniform float uSicht, uZeit, uGegenlicht;
varying vec4 vWerte;
varying float vTiefe;
varying vec3 vFarbe;
void main() {
  vec2 q = gl_PointCoord - 0.5;
  float d = length(q) * 2.0, art = vWerte.x, u = vWerte.y, saat = vWerte.z;
  vec3 farbe = vec3(1.0), glut = vec3(0.0); float a = 0.0;
  if (art < 0.5) {
    // Aufschlagspritzer: flacher Ring (von schräg oben gesehen) und ein kleiner aufspringender Tropfen
    // (der Punkt steht mit der Unterkante am Boden: Der Ring liegt im unteren Teil, der Tropfen springt nach oben)
    float r = length(vec2(q.x, (q.y - 0.3) * 2.4)) * 2.0;
    float ring = 1.0 - smoothstep(0.0, 0.2, abs(r - (0.2 + 0.7 * u)));
    float kern = 1.0 - smoothstep(0.0, 0.2, length(vec2(q.x * 1.6, q.y - 0.3 + 0.5 * sin(3.14159 * u))) * 2.0);
    a = (ring * 0.6 + kern * 0.9) * (1.0 - u * u);
    farbe = vec3(0.82, 0.88, 0.94) * (0.35 + 0.65 * uLicht);
  } else if (art < 1.5) {
    a = (1.0 - smoothstep(0.1, 1.0, d)) * smoothstep(0.0, 0.1, u) * (1.0 - u) * sqrt(1.0 - u) * 0.85;
    // (fast weiß: Die Farbe der tiefen Sonne färbt den Atem nur leicht)
    farbe = vec3(0.92, 0.94, 0.97) * (0.12 + 0.88 * mix(uLicht, vec3(dot(uLicht, vec3(0.3333))), 0.7));
  } else if (art < 2.5) {
    // Laub: ein Blatt, das sich dreht und taumelt (mal breit, mal schmal von der Kante gesehen)
    float w = saat * 6.283 + u * (7.0 + 12.0 * saat), c = cos(w), s = sin(w);
    vec2 b = vec2(c * q.x - s * q.y, s * q.x + c * q.y);
    float schmal = 0.22 + 0.78 * abs(sin(u * (13.0 + 9.0 * saat) + saat * 20.0));
    float form = length(vec2(b.x / 0.5, b.y / (0.3 * schmal)));
    if (form > 1.0) discard;
    a = 1.0 - smoothstep(0.93, 1.0, u);
    float t = fract(saat * 7.31);
    farbe = mix(mix(vec3(0.86, 0.64, 0.14), vec3(0.8, 0.4, 0.1), smoothstep(0.25, 0.6, t)), vec3(0.47, 0.25, 0.1), smoothstep(0.72, 0.95, t));
    if (vFarbe.r >= 0.0) farbe = vFarbe;
    farbe *= (0.95 + 0.35 * schmal) * (0.1 + 0.9 * uLicht);
  } else if (art < 3.5) {
    // Glühwürmchen: ruhiges, langsam an- und abschwellendes grünliches Licht (kein Blinken)
    float hell = (0.6 + 0.4 * sin(uZeit * (0.7 + saat * 0.7) + saat * 50.0)) * smoothstep(0.0, 0.12, u) * (1.0 - smoothstep(0.85, 1.0, u));
    glut = vec3(0.72, 1.0, 0.32) * (exp(-d * d * 30.0) * 1.7 + exp(-d * d * 3.5) * 0.3) * hell * (1.0 - smoothstep(0.8, 1.0, d));
  } else if (art < 4.5) {
    // Mücken: Pünktchen, die das Sonnenlicht fangen, im Gegenlicht der tiefen Sonne hell
    a = (1.0 - smoothstep(0.4, 1.0, d)) * 0.85 * smoothstep(0.0, 0.08, u) * (1.0 - smoothstep(0.9, 1.0, u));
    farbe = mix(vec3(0.6, 0.55, 0.42), vec3(1.0, 0.92, 0.68), uGegenlicht) * uLicht;
  } else if (art < 5.5) {
    a = (1.0 - smoothstep(0.15, 1.0, d)) * 0.65 * smoothstep(0.0, 0.15, u) * (1.0 - smoothstep(0.7, 1.0, u));
    farbe = vec3(1.0, 0.97, 0.78) * uLicht * (1.0 + 0.25 * uGegenlicht);
  } else {
    a = (1.0 - smoothstep(0.2, 1.0, d)) * smoothstep(0.0, 0.12, u) * (1.0 - u) * 0.7;
    farbe = vec3(0.84, 0.76, 0.62) * (0.1 + 0.9 * uLicht);
  }
  float fern = clamp(vTiefe / uSicht, 0.0, 1.0);
  a *= vWerte.w * (1.0 - fern * fern);
  gl_FragColor = vec4(farbe * a + glut * (1.0 - fern), a);
}`;

// zahlen: { art: größte Zahl der Teilchen }
export function erzeugeFeinteilchen(szene, zahlen) {
  const start = {}, platz = {}, zeiger = {}, aktiv = {}, gesamt = {}, ende = {};
  let N = 0;
  for (const art of ARTEN) { start[art] = N; platz[art] = zahlen[art] || 0; zeiger[art] = 0; aktiv[art] = platz[art]; gesamt[art] = 0; ende[art] = -1; N += platz[art]; }
  const pos = new Float32Array(N * 3), lauf = new Float32Array(N * 4), artW = new Float32Array(N * 4), farb = new Float32Array(N * 3).fill(-1);
  for (let i = 0; i < N; i++) { lauf[i * 4 + 3] = -1e6; artW[i * 4 + 1] = 1; }
  const geo = new THREE.BufferGeometry();
  const aPos = new THREE.BufferAttribute(pos, 3), aLauf = new THREE.BufferAttribute(lauf, 4), aArt = new THREE.BufferAttribute(artW, 4), aFarbe = new THREE.BufferAttribute(farb, 3);
  for (const a of [aPos, aLauf, aArt, aFarbe]) a.setUsage(THREE.DynamicDrawUsage);
  geo.setAttribute('position', aPos); geo.setAttribute('aLauf', aLauf); geo.setAttribute('aArt', aArt); geo.setAttribute('aFarbe', aFarbe);
  const uniformen = {
    uZeit: { value: 0 }, uSkala: { value: 600 }, uMaxPunkt: { value: 64 }, uWind: { value: new THREE.Vector3() },
    uLicht: { value: new THREE.Color(1, 1, 1) }, uSicht: { value: 120 }, uGegenlicht: { value: 0 },
  };
  const material = new THREE.ShaderMaterial({
    vertexShader: VERTEX, fragmentShader: FRAGMENT, uniforms: uniformen,
    transparent: true, premultipliedAlpha: true, depthWrite: false, fog: false,
  });
  const netz = new THREE.Points(geo, material);
  netz.frustumCulled = false; netz.renderOrder = 6; netz.visible = false; netz.name = 'feinteilchen';
  szene.add(netz);
  let zeit = 0, geaendert = false;

  // Ein Teilchen der Art losschicken (überschreibt das älteste seines Abschnitts). alter: so viele Sekunden ist es
  // schon unterwegs (verteilt kurzlebige Teilchen über einen langen Zeitschritt)
  // farbe (wahlweise, Mega-Auftrag N1): eigene Farbe des Teilchens (THREE.Color, linear)
  function gib(art, x, y, z, vx, vy, vz, dauer, groesse, saat, alter = 0, farbe = null) {
    const n = aktiv[art];
    if (n <= 0) return false;
    const i = start[art] + (zeiger[art] % n); zeiger[art] = (zeiger[art] + 1) % n;
    if (farbe) { farb[i * 3] = farbe.r; farb[i * 3 + 1] = farbe.g; farb[i * 3 + 2] = farbe.b; } else farb[i * 3] = -1;
    pos[i * 3] = x; pos[i * 3 + 1] = y; pos[i * 3 + 2] = z;
    lauf[i * 4] = vx; lauf[i * 4 + 1] = vy; lauf[i * 4 + 2] = vz; lauf[i * 4 + 3] = zeit - alter;
    artW[i * 4] = ARTEN.indexOf(art); artW[i * 4 + 1] = dauer; artW[i * 4 + 2] = groesse; artW[i * 4 + 3] = saat;
    geaendert = true; gesamt[art]++;
    if (zeit - alter + dauer > ende[art]) ende[art] = zeit - alter + dauer;
    return true;
  }
  // Zahl der Teilchen einer Art begrenzen (Grafikstufe); 0 schaltet die Art ab
  function begrenze(art, n) {
    aktiv[art] = Math.max(0, Math.min(platz[art], Math.round(n))); zeiger[art] = 0;
    for (let i = start[art]; i < start[art] + platz[art]; i++) lauf[i * 4 + 3] = -1e6;
    geaendert = true; ende[art] = -1;
  }
  function leere() { for (const art of ARTEN) begrenze(art, aktiv[art]); }
  // lebende Teilchen einer Art (für Tests und Diagnose)
  function lebend(art) {
    let n = 0;
    for (let i = start[art]; i < start[art] + platz[art]; i++) { const alter = zeit - lauf[i * 4 + 3]; if (alter >= 0 && alter < artW[i * 4 + 1]) n++; }
    return n;
  }
  // Farben der lebenden Teilchen einer Art (für Tests: Laub wie die Krone): [r, g, b, Größe, Zufallswert]
  function farben(art) {
    const aus = [];
    for (let i = start[art]; i < start[art] + platz[art]; i++) { const alter = zeit - lauf[i * 4 + 3]; if (alter >= 0 && alter < artW[i * 4 + 1]) aus.push([farb[i * 3], farb[i * 3 + 1], farb[i * 3 + 2], artW[i * 4 + 2], artW[i * 4 + 3]]); }
    return aus;
  }
  function schritt(dt) { zeit += dt; }
  function bild() {
    // (ohne lebende Teilchen entfällt der Zeichenaufruf)
    netz.visible = false;
    for (const art of ARTEN) if (zeit < ende[art]) { netz.visible = true; break; }
    if (!netz.visible) return;
    uniformen.uZeit.value = zeit;
    if (geaendert) { aPos.needsUpdate = true; aLauf.needsUpdate = true; aArt.needsUpdate = true; aFarbe.needsUpdate = true; geaendert = false; }
  }
  return { netz, uniformen, gib, begrenze, leere, lebend, farben, schritt, bild, gesamt, platz, aktiv, get zeit() { return zeit; }, get plaetze() { return N; } };
}
