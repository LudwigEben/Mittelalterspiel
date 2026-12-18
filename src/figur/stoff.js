// Stoff folgt den Beinen (Etappe M3): Rock (Kotte, Gambeson, Kettenhemd, Waffenrock, Überrock) und Mantel werden im
// Vertex-Shader verschoben, je nachdem, wo Ober- und Unterschenkel gerade sind. So schaut kein Bein beim Gehen, Sitzen
// oder Reiten durch das Tuch, und Rock und Mantel schwingen mit dem Gang. Die Lage der Beine (Hüfte, Knie, Knöchel)
// steht je Bild in Uniforms, umgerechnet in das Koordinatensystem des jeweiligen Netzes; eine Seite des Tuchs folgt
// dem Bein auf ihrer Seite, die Mitte beiden zur Hälfte. Der Schattenwurf verformt sich mit (eigenes Tiefenmaterial).
import * as THREE from 'three';

const GLSL = /* glsl */`
uniform vec3 uStoffH[2];
uniform vec3 uStoffK[2];
uniform vec3 uStoffA[2];
uniform vec4 uStoffP;     // x: Stärke, y: Höhe, ab der verformt wird, z: Höhe voller Wirkung (z < y), w: 1 = nur nach hinten
uniform vec2 uStoffQ;     // x: halbe Breite des Übergangs zwischen den Beinen (Sinus des Winkels zur Mitte), y: Schwingen (seitlich, am Saum)
uniform vec4 uStoffR;     // Etappe F5: x Drehung des Schultergürtels gegen das Becken, y/z Höhe Beginn/volle Drehung, w Atemhub (m)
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
vec3 stoffVersatz(vec3 p) {
  float tief = 1.0 - smoothstep(uStoffP.z, uStoffP.y, p.y);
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

function verforme(material, u) {
  material.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, u);
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', `#include <common>\n${GLSL}`)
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
    };
    verforme(netz.material, u);
    const tiefe = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, side: netz.material.side });
    verforme(tiefe, u);
    netz.customDepthMaterial = tiefe;
    eintraege.push({ netz, u, tiefe });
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
