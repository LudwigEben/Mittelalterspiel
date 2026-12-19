// Stoff folgt den Beinen (Etappe M3): Rock (Kotte, Gambeson, Kettenhemd, Waffenrock, Überrock) und Mantel werden im
// Vertex-Shader verschoben, je nachdem, wo Ober- und Unterschenkel gerade sind. So schaut kein Bein beim Gehen, Sitzen
// oder Reiten durch das Tuch, und Rock und Mantel schwingen mit dem Gang. Die Lage der Beine (Hüfte, Knie, Knöchel)
// steht je Bild in Uniforms, umgerechnet in das Koordinatensystem des jeweiligen Netzes; eine Seite des Tuchs folgt
// dem Bein auf ihrer Seite, die Mitte beiden zur Hälfte. Der Schattenwurf verformt sich mit (eigenes Tiefenmaterial).
import * as THREE from 'three';

export const STOFF_GLSL = /* glsl */`
uniform vec3 uStoffH[2];
uniform vec3 uStoffK[2];
uniform vec3 uStoffA[2];
uniform vec4 uStoffP;     // x: Stärke, y: Höhe, ab der verformt wird, z: Höhe voller Wirkung (z < y), w: 1 = nur nach hinten
uniform vec2 uStoffQ;     // x: halbe Breite des Übergangs zwischen den Beinen (Sinus des Winkels zur Mitte), y: Schwingen (seitlich, am Saum)
uniform vec4 uStoffR;     // Etappe F5: x Drehung des Schultergürtels gegen das Becken, y/z Höhe Beginn/volle Drehung, w Atemhub (m)
// Mega-Auftrag 9.5 (Personen): Biegung des Gewands mit Ober- und Unterschenkel beim Sitzen. uStoffB: Anteil (0: nur die
// waagrechte Verschiebung oben, wie bei der Spielfigur); uStoffM, uStoffN: Drehung von Ober- und Unterschenkel aus der
// Senkrechten (Raum des Netzes)
uniform float uStoffB;
uniform mat3 uStoffM[2];
uniform mat3 uStoffN[2];
uniform float uStoffT;    // Halbmesser des Oberschenkels samt Abstand: so weit drückt sich das Gewand beim Sitzen aus ihm heraus
vec3 stoffBein(int i, float y) {
  vec3 h = uStoffH[i], k = uStoffK[i], a = uStoffA[i];
  if (y >= k.y) return mix(h, k, clamp((h.y - y) / max(h.y - k.y, 1e-3), 0.0, 1.0));
  return mix(k, a, clamp((k.y - y) / max(k.y - a.y, 1e-3), 0.0, 1.0));
}
// Rumpf (Etappe F5): verdreht sich von der Taille bis zu den Schultern mit dem Schultergürtel; beim Atmen heben sich
// Brust und Schultern, die Brust weitet sich etwas nach vorn
vec3 stoffRumpf(vec3 p) {
  float k = smoothstep(uStoffR.y, uStoffR.z, p.y);
  if (k <= 0.0) return p;
  float a = uStoffR.x * k, c = cos(a), s = sin(a);
  vec3 q = vec3(c * p.x + s * p.z, p.y + uStoffR.w * k, -s * p.x + c * p.z);
  q.z += uStoffR.w * 0.5 * k * smoothstep(0.0, 0.08, q.z);
  return q;
}
// Lage einer Ecke, wenn das Gewand mit dem Bein i gebogen wird: über dem Knie mit dem Oberschenkel um die Hüfte, darunter
// mit dem Unterschenkel um das Knie (Ruhelage: Bein senkrecht unter der Hüfte)
vec3 stoffBiege(vec3 p, int i) {
  vec3 h = uStoffH[i], k = uStoffK[i];
  float lo = length(k - h), s = h.y - p.y;
  float wk = smoothstep(lo - 0.04, lo + 0.04, s);
  // (der weite Rock legt sich auf das Bein: der Abstand nach vorn schrumpft auf 45 %, die Breite bleibt; das Herausdrücken
  // danach hält ihn über der Oberfläche des Oberschenkels)
  vec3 vo = p - h, vu = p - (h - vec3(0.0, lo, 0.0));
  vo.z *= 0.45; vu.z *= 0.45;
  vec3 qo = h + uStoffM[i] * vo;
  vec3 qu = k + uStoffN[i] * vu;
  return mix(qo, qu, wk);
}
// Sitzen (Personen): die waagrechte Verschiebung wie oben, vorn gemischt mit der Biegung um Hüfte und Knie (das Gewand
// liegt über dem Schoß und fällt vor den Unterschenkeln herab), dann aus beiden Oberschenkeln herausgedrückt (auch über der
// Hüfte, wo die Oberschenkel beim Sitzen vor dem Bauch liegen)
vec3 stoffAussen(vec3 p, int i);
vec3 stoffSitzen(vec3 p, float tief) {
  float links = smoothstep(-uStoffQ.x, uStoffQ.x, p.x / max(length(p.xz), 1e-3));
  vec3 d = vec3(0.0);
  if (tief > 0.0) {
    for (int i = 0; i < 2; i++) { vec3 b = stoffBein(i, p.y); float g = i == 0 ? links : 1.0 - links; d += vec3(b.x - uStoffH[i].x, 0.0, b.z - uStoffH[i].z) * g; }
    vec3 q = stoffBiege(p, 0) * links + stoffBiege(p, 1) * (1.0 - links);
    // (nur die Vorderseite liegt über dem Schoß; die Rückseite hängt am Sitz herab)
    float vorn = smoothstep(-0.3, 0.45, p.z / max(length(p.xz), 1e-3));
    d = mix(d * tief * uStoffP.x, (q - p) * tief, uStoffB * vorn);
  }
  vec3 r = p + d;
  vec3 a = stoffAussen(stoffAussen(r, 0), 1);
  return mix(d, a - p, uStoffB);
}
// Ecke aus dem Oberschenkel i herausdrücken (Kapsel um die Achse Hüfte–Knie)
vec3 stoffAussen(vec3 p, int i) {
  vec3 h = uStoffH[i], ab = uStoffK[i] - h;
  float t = clamp(dot(p - h, ab) / max(dot(ab, ab), 1e-6), 0.0, 1.0);
  vec3 c = h + ab * t, d = p - c;
  float l = length(d);
  if (l >= uStoffT || l < 1e-5) return p;
  return c + d * (uStoffT / l);
}
vec3 stoffVersatz(vec3 p) {
  float tief = 1.0 - smoothstep(uStoffP.z, uStoffP.y, p.y);
  if (uStoffB > 0.0) return stoffSitzen(p, tief);
  if (tief <= 0.0) return vec3(0.0);
  // (Mega-Auftrag 3.2: nach dem Winkel um die Achse, nicht nach dem seitlichen Abstand; so verschieben sich übereinander
  // liegende Schichten an derselben Stelle gleich und schneiden sich in der Mitte nicht)
  float links = smoothstep(-uStoffQ.x, uStoffQ.x, p.x / max(length(p.xz), 1e-3));
  vec3 d = vec3(0.0);
  for (int i = 0; i < 2; i++) {
    vec3 b = stoffBein(i, p.y);
    float g = i == 0 ? links : 1.0 - links;
    d += vec3(b.x - uStoffH[i].x, 0.0, b.z - uStoffH[i].z) * g;
  }
  if (uStoffP.w > 0.5) d.z = min(d.z, 0.0);
  d.x += uStoffQ.y * tief * tief;
  return d * tief * uStoffP.x;
}
`;

// Biegung des Gewands (Mega-Auftrag 9.5): Drehungen von Ober- und Unterschenkel aus der Senkrechten und Anteil (je mehr
// der Oberschenkel waagrecht liegt, also beim Sitzen). u: Uniforms eines Eintrags (H, K, A stehen schon im Raum des Netzes)
const UNTEN = new THREE.Vector3(0, -1, 0), RV = new THREE.Vector3(), RQ = new THREE.Quaternion(), RM = new THREE.Matrix4();
export function stoffBiegung(u) {
  let w = 0;
  for (let i = 0; i < 2; i++) {
    const h = u.uStoffH.value[i], k = u.uStoffK.value[i], a = u.uStoffA.value[i];
    RV.subVectors(k, h).normalize();
    w = Math.max(w, Math.min(1, Math.max(0, (Math.sqrt(RV.x * RV.x + RV.z * RV.z) - 0.65) / 0.25)));
    RQ.setFromUnitVectors(UNTEN, RV); u.uStoffM.value[i].setFromMatrix4(RM.makeRotationFromQuaternion(RQ));
    RV.subVectors(a, k).normalize();
    RQ.setFromUnitVectors(UNTEN, RV); u.uStoffN.value[i].setFromMatrix4(RM.makeRotationFromQuaternion(RQ));
  }
  u.uStoffB.value = w * w * (3 - 2 * w);
}

function verforme(material, u) {
  material.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, u);
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', `#include <common>\n${STOFF_GLSL}`)
      .replace('#include <begin_vertex>', '#include <begin_vertex>\ntransformed = stoffRumpf(transformed);\ntransformed += stoffVersatz(transformed);')
      // (die Normalen drehen mit; das Atmen ist zu klein, um sie zu ändern)
      .replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\n{ float kN = smoothstep(uStoffR.y, uStoffR.z, position.y); float aN = uStoffR.x * kN; objectNormal = vec3(cos(aN) * objectNormal.x + sin(aN) * objectNormal.z, objectNormal.y, -sin(aN) * objectNormal.x + cos(aN) * objectNormal.z); }');
  };
  material.customProgramCacheKey = () => 'stoff-bein-2';
  material.needsUpdate = true;
}

// Erzeugt die Verformung für eine Figur. beine: [{ ober, unter, fuss }] (links zuerst), beinGruppe: deren Eltern
export function erzeugeStoff(beine, beinGruppe) {
  const eintraege = [];
  const W = new THREE.Vector3(), inv = new THREE.Matrix4();

  // netz: Mesh mit eigenem Material; werte: { staerke, oben, voll, nurHinten, breite } (Höhen im Raum des Netzes)
  function fuegeHinzu(netz, werte) {
    const u = {
      uStoffH: { value: [new THREE.Vector3(), new THREE.Vector3()] },
      uStoffK: { value: [new THREE.Vector3(), new THREE.Vector3()] },
      uStoffA: { value: [new THREE.Vector3(), new THREE.Vector3()] },
      uStoffP: { value: new THREE.Vector4(werte.staerke ?? 0.9, werte.oben, werte.voll, werte.nurHinten ? 1 : 0) },
      uStoffQ: { value: new THREE.Vector2(werte.breite ?? 0.06, 0) },
      // (ohne Rumpf: Beginn über jeder Höhe, keine Drehung)
      uStoffR: { value: new THREE.Vector4(0, werte.rumpf ? werte.rumpf[0] : 1e3, werte.rumpf ? werte.rumpf[1] : 1e3 + 1, 0) },
      // (Mega-Auftrag 9.5: Biegen nur für Personen, werte.biegen; bei der Spielfigur bleibt der Anteil 0)
      uStoffB: { value: 0 }, uStoffM: { value: [new THREE.Matrix3(), new THREE.Matrix3()] }, uStoffN: { value: [new THREE.Matrix3(), new THREE.Matrix3()] },
      uStoffT: { value: werte.dicke ?? 0 },
    };
    verforme(netz.material, u);
    const tiefe = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, side: netz.material.side });
    verforme(tiefe, u);
    netz.customDepthMaterial = tiefe;
    eintraege.push({ netz, u, tiefe, biegen: !!werte.biegen });
    return u;
  }

  // Je Bild nach der Beinanimation: Hüfte, Knie und Knöchel beider Beine in den Raum jedes Netzes umrechnen.
  // Der Saum des Mantels schwingt seitlich im Takt der Schritte, mit etwas Trägheit (je weiter ein Knie vorn ist,
  // desto weiter schwingt er zur anderen Seite).
  let schwung = 0, dreh = 0, atem = 0;
  // Etappe F5: Drehung des Schultergürtels gegen das Becken (rad) und Atemhub (m) für die Rumpfnetze
  function setzeDrehung(d) { dreh = d; }
  function setzeAtem(a) { atem = a; }
  function aktualisiere(dt = 1 / 60) {
    if (!eintraege.length) return;
    beinGruppe.updateWorldMatrix(true, false);
    for (const e of eintraege) {
      e.netz.updateWorldMatrix(true, false);
      inv.copy(e.netz.matrixWorld).invert();
      for (let i = 0; i < 2; i++) {
        const b = beine[i];
        e.u.uStoffH.value[i].copy(W.copy(b.ober.position).applyMatrix4(beinGruppe.matrixWorld).applyMatrix4(inv));
        e.u.uStoffK.value[i].copy(W.copy(b.unter.position).applyMatrix4(beinGruppe.matrixWorld).applyMatrix4(inv));
        e.u.uStoffA.value[i].copy(W.copy(b.fuss.position).applyMatrix4(beinGruppe.matrixWorld).applyMatrix4(inv));
      }
      e.u.uStoffR.value.x = dreh; e.u.uStoffR.value.w = atem;
      if (e.biegen) stoffBiegung(e.u);
      if (e.schwingt) {
        const ziel = Math.max(-0.07, Math.min(0.07, (e.u.uStoffK.value[1].z - e.u.uStoffK.value[0].z) * 0.2));
        schwung += (ziel - schwung) * (1 - Math.exp(-dt * 5));
        e.u.uStoffQ.value.y = schwung;
      }
    }
  }
  function setzeSchwingen(netz, an) { const e = eintraege.find((x) => x.netz === netz); if (e) e.schwingt = an; }
  function entsorge() { for (const e of eintraege) e.tiefe.dispose(); }

  return { fuegeHinzu, aktualisiere, setzeSchwingen, setzeDrehung, setzeAtem, entsorge, get anzahl() { return eintraege.length; }, eintraege };
}
