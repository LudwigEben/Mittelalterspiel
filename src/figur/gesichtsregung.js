// Gesichtsregung: Mimik im Vertex-Shader des Kopfes (Spielfigur und Personen) sowie Blick, Lidschlag und Miene der
// Spielfigur (Figurenwerkstatt W5). Werte: CONFIG.gesichtsregung.
import * as THREE from 'three';
import { CONFIG } from '../config.js';
import { hyp } from '../kern/mathe.js';

const weich = (t) => { const x = Math.max(0, Math.min(1, t)); return x * x * (3 - 2 * x); };
const klemme = (v, a, b) => Math.max(a, Math.min(b, v));

// ---------------------------------------------------------------------------------------------------------------
// Mimik (Mega-Auftrag 9.3): Verschiebung von Unterkiefer und Unterlippe (Mund öffnen), Brauen (heben) und Mundwinkeln
// (lächeln) im Vertex-Shader des Kopfes. aMimik: je Ecke die Verschiebung in Metern bei vollem Ausschlag (x Kiefer nach
// unten, y Brauen nach oben, z Mundwinkel nach oben und außen); uMimik: Ausschlag (0 … 1) je Bewegung.
const MIMIK_GLSL = /* glsl */`
attribute vec3 aMimik;
uniform vec3 uMimik;
`;
export function mitMimik(material, u) {
  const vorher = material.onBeforeCompile, schluessel = material.customProgramCacheKey;
  const alterSchluessel = schluessel && schluessel !== THREE.Material.prototype.customProgramCacheKey ? schluessel.call(material) : '';
  material.onBeforeCompile = (sh, r) => {
    if (vorher) vorher.call(material, sh, r);
    sh.uniforms.uMimik = u;
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', `#include <common>\n${MIMIK_GLSL}`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
  transformed.y += -aMimik.x * uMimik.x + aMimik.y * uMimik.y + aMimik.z * uMimik.z;
  transformed.z -= 0.35 * aMimik.x * uMimik.x;
  transformed.x += sign(transformed.x) * 0.6 * aMimik.z * uMimik.z;`);
  };
  material.customProgramCacheKey = () => `${alterSchluessel}|person-mimik`;
  material.needsUpdate = true;
  return material;
}
// Gewichte der Mimik aus den Landmarken des Gesichts (gesicht.js: masse) für die Ecken des Kopfnetzes
export function mimikGewichte(geo, g, H) {
  const p = geo.attributes.position, n = p.count, a = new Float32Array(n * 3);
  const yM = g.mund, mw = g.mundBreite / 2, yA = g.augenHoehe, xA = g.augenAbstand / 2, yC = g.kinn;
  for (let i = 0; i < n; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i), ax = Math.abs(x);
    const vorn = weich(z / (0.03 * H));
    // Unterkiefer: alles unter der Mundspalte, nach unten zum Hals und seitlich zu den Ohren auslaufend
    const kiefer = weich((yM - y - 0.0001 * H) / (0.0005 * H)) * (1 - weich((yC - 0.012 * H - y) / (0.014 * H))) * (1 - weich((ax - 0.026 * H) / (0.016 * H))) * vorn;
    // Brauen: über den Augen (die Oberlider bleiben, ihr höchster Punkt liegt unter yA + 0,0085 H)
    const braue = weich((y - (yA + 0.0088 * H)) / (0.0025 * H)) * (1 - weich((y - (yA + 0.026 * H)) / (0.012 * H))) * Math.exp(-(((ax - xA) / (0.017 * H)) ** 2)) * vorn;
    // Mundwinkel
    const winkel = Math.exp(-(((ax - mw) / (0.0055 * H)) ** 2) - (((y - yM) / (0.006 * H)) ** 2)) * vorn;
    a[i * 3] = 0.0042 * H * kiefer; a[i * 3 + 1] = 0.0019 * H * braue; a[i * 3 + 2] = 0.0013 * H * winkel;
  }
  return new THREE.BufferAttribute(a, 3);
}

// ---------------------------------------------------------------------------------------------------------------
// Blick, Lidschlag und Miene der Spielfigur. schritt(dt, figur, f, lage) nach der Körperbewegung.
// Blick: Die Augen springen zwischen Punkten (Sakkaden: rund 50 ms, dann Ruhe) und gleiten nicht; beim Laufen ruht der Blick auf
// dem Weg, in der Kurve geht er voraus; das Nicken des Kopfes gleichen sie aus. Weite Sprünge gehen oft mit einem Lidschlag
// einher. Miene: Anstrengung (Mund atmet mit, Brauen senken sich), im Stand ruhige, kleine Regungen.
export function erzeugeRegung() {
  let saat = 4711, blinzelIn = 2, lidZeit = -1, doppelt = false, sprungIn = 1, richtung = null, kopfMittel = 0, gemeldet = null, letzte = [9, 9], muehe = 0, zeit = 0;
  const zufall = () => { saat = (saat * 16807) % 2147483647; return saat / 2147483647; };
  const streu = () => zufall() + zufall() - 1;       // −1 … 1, Mitte häufiger
  const ziel = [0, 0], ist = [0, 0], mienen = new THREE.Vector3();
  function schritt(dt, fi, f, lage, atemPhase, an = true) {
    if (!fi.lider || !fi.augen) return;
    if (gemeldet !== fi) { gemeldet = fi; letzte = [9, 9]; lidZeit = -1; richtung = null; }
    if (!an) { if (letzte[0] || letzte[1] || lidZeit >= 0) { fi.lider.setze(0); fi.augen.setze(0, 0); letzte = [0, 0]; lidZeit = -1; } if (fi.mimik) fi.mimik.value.set(0, 0, 0); return; }
    const C = CONFIG.gesichtsregung, T = CONFIG.figurdetail.bewegung;
    zeit += dt;
    const tempo = lage.reitet ? 0 : f.tempo || 0, geht = klemme((tempo - 0.5) / 1.5, 0, 1), muede = f.ausdauerMax > 0 ? 1 - f.ausdauer / f.ausdauerMax : 0;
    // Drehrate der Figur (Blick in die Kurve)
    const g = fi.wurzel.rotation.y, dreh = richtung === null || dt <= 0 ? 0 : Math.atan2(Math.sin(g - richtung), Math.cos(g - richtung)) / dt;
    richtung = g;
    // --- Sakkaden ---
    sprungIn -= dt;
    if (sprungIn <= 0) {
      const alt = ziel.slice(), weit = zufall() < C.zurueck ? 0 : 1, k = 1 - C.lauf * geht;
      ziel[0] = streu() * C.weite[0] * k * weit; ziel[1] = (streu() * C.weite[1] + C.hoehe) * k * weit - C.weg * geht;
      sprungIn = (C.ruhe[0] + (C.ruhe[1] - C.ruhe[0]) * zufall() ** 2) * (weit ? 1 : 1.4);
      if (hyp(ziel[0] - alt[0], ziel[1] - alt[1]) > C.lidAb && lidZeit < 0 && zufall() < C.lidMit) lidZeit = 0;
    }
    const nah = 1 - Math.exp(-dt / C.sprungSek);
    ist[0] += (ziel[0] - ist[0]) * nah; ist[1] += (ziel[1] - ist[1]) * nah;
    // Nicken des Kopfes: gegen den gleitenden Mittelwert ausgleichen
    const kx = fi.kopf.rotation.x; kopfMittel += (kx - kopfMittel) * (1 - Math.exp(-dt * 2));
    const gier = klemme(ist[0] + klemme(dreh * C.voraus, -C.vorausMax, C.vorausMax), -C.hoechst[0], C.hoechst[0]), nick = klemme(ist[1] + (kx - kopfMittel) * C.ausgleich, -C.hoechst[1], C.hoechst[1]);
    // --- Lidschlag: schließt schneller, als er öffnet; gelegentlich doppelt ---
    if (lidZeit < 0) { blinzelIn -= dt; if (blinzelIn <= 0) lidZeit = 0; }
    let lid = -1;
    if (lidZeit >= 0) {
      lidZeit += dt;
      const d = T.lidschlagSek * C.lidDauer, zu = d * 0.35;
      lid = klemme(lidZeit < zu ? weich(lidZeit / zu) : 1 - weich((lidZeit - zu) / (d - zu)), 0, 1);
      if (lidZeit >= d) { lid = 0; lidZeit = -1; doppelt = !doppelt && zufall() < C.doppelt; blinzelIn = doppelt ? 0.08 : T.blinzelnSek[0] + (T.blinzelnSek[1] - T.blinzelnSek[0]) * zufall(); }
    }
    // (die Ecken nur neu schreiben, wenn sich etwas sichtbar bewegt)
    if (Math.abs(gier - letzte[0]) + Math.abs(nick - letzte[1]) > C.schwelle) { letzte = [gier, nick]; fi.augen.setze(gier, nick); }
    if (lid >= 0) fi.lider.setze(lid);
    // --- Miene ---
    if (!fi.mimik) return;
    const last = f.schwimmt ? 0.6 : klemme(muede * 1.15, 0, 1);
    muehe += (last - muehe) * (1 - Math.exp(-dt * (last > muehe ? 1.2 : 0.5)));
    const atem = 0.5 + 0.5 * Math.sin(2 * Math.PI * atemPhase), ruhig = 1 - muehe;
    mienen.set(
      muehe * (C.mund[0] + (C.mund[1] - C.mund[0]) * atem),
      ruhig * (C.brauen * (0.5 + 0.5 * Math.sin(zeit * 0.31 + 2 * Math.sin(zeit * 0.17))) + Math.max(0, nick) * 2) - muehe * C.brauenTief,
      ruhig * C.laecheln * (0.5 + 0.5 * Math.sin(zeit * 0.23 + 1.3)) - muehe * 0.35);
    fi.mimik.value.lerp(mienen, 1 - Math.exp(-dt * 7));
  }
  return { schritt, get zustand() { return { gier: letzte[0], nick: letzte[1], lid: lidZeit, muehe }; } };
}
