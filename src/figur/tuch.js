// Stoff in Bewegung (Experiment, Etappe F6; Mega-Auftrag 3.1 bis 3.5): Mantel und Rock als Gitter aus Massepunkten
// (Verlet-Verfahren). Der Rock des Waffenrocks bzw. Überrocks besteht aus zwei Bahnen, vorn und hinten bis zum Gürtel
// geschlitzt, je ein Gitter; ohne Obergewand schwingt wie bisher der Rocksaum des Gewands als geschlossener Ring.
// Die Punkte leben im Weltraum: Bewegt sich der Körper, bleiben sie zurück und holen auf (Trägheit je Stelle, der Saum
// später als die Schulter). Oben sind sie am Körper befestigt (Schultern bzw. Hüfte). Je Teilschritt wirken Schwerkraft,
// Luftwiderstand gegen die Luft (Wind mit Böen; drinnen kein Wind), dann Abstandsbedingungen (Längs-, Quer-, Schräg-
// und Biegefedern) und Kollision. Sichtbar bleiben die vorhandenen Netze: Ihre Ecken folgen dem Gitter (Zwischenwerte),
// die feinen Falten der Ruheform bleiben erhalten. Feste Teilschritte, höchstens drei je Bild; die befestigten Punkte
// rücken über die Teilschritte eines Bildes gleichmäßig zur neuen Lage des Ankers vor. Nach einem Sprung der Figur
// (Laden, Versetzen) beginnt das Tuch in Ruhe neu.
// Mega-Auftrag 3.2: Jede Stoffschicht hält zu allem, was darunter liegt, einen Mindestabstand (schicht.stoff). Die
// Kollision nutzt die Maße der Glieder (verjüngte Kapseln samt Schulterkappen), Waffen am Körper, das Gewand darunter
// samt seiner Verformung mit den Beinen (Ringprofil; die Verformung des Shaders wird nachgerechnet), für den Mantel
// zusätzlich die Bahnen des Obergewands, und – im Sattel und beim Auf- und Absteigen – den Rücken des Pferdes. Nach dem
// Zeichnen schiebt eine Nachkorrektur jede gezeichnete Ecke aus diesen Körpern (Zwischenwerte und Falten der Ruheform
// könnten sonst eindringen). Solange simuliert wird, ist die Verformung im Shader (stoff.js) für Mantel und Bahnen aus;
// sie verformte das Tuch sonst ein zweites Mal. Schaltet die Simulation ab (Stufe „einfach“), kehren die Netze in die
// Ruheform zurück und der Shader übernimmt wieder.
import * as THREE from 'three';
import { CONFIG } from '../config.js';
import { hyp, hyp3 } from '../kern/mathe.js';
import { erzeugeGewebe } from './gewebe.js';

const klemme = (v, a, b) => Math.max(a, Math.min(b, v));
const mische = (a, b, t) => a + (b - a) * t;
const glatt = (a, b, x) => { const t = klemme((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const V = () => new THREE.Vector3();
const PI2 = Math.PI * 2;
// Zwiesel des Sattels (wie in pferdmodell.js, Anteile des Maßstabs): Mitte, Halbachsen, Drehung um die Querachse,
// Verbreiterung zum unteren Rand
const PFERD_KAPSELN = [
  [[-0.07, 0.45, 0.21], [0.07, 0.45, 0.21], 0.055], [[-0.1, 0.48, -0.3], [0.1, 0.48, -0.3], 0.07],
  [[0.35, 0.27, 0.1], [0.37, -0.15, 0.1], 0.02], [[-0.35, 0.27, 0.1], [-0.37, -0.15, 0.1], 0.02],
  [[0.37, -0.12, 0.1], [0.37, -0.22, 0.1], 0.065], [[-0.37, -0.12, 0.1], [-0.37, -0.22, 0.1], 0.065],
];
const ZWIESEL = [
  { y: 0.42, z: 0.21, rx: 0.105, ry: 0.095, rz: 0.028, dreh: -0.12, unten: 1.9 },
  { y: 0.43, z: -0.29, rx: 0.14, ry: 0.115, rz: 0.03, dreh: 0.22, unten: 1.8 },
];

// Punkt auf einer Röhre aus Ringen (wie rohr in gestalt.js, ohne Falten) bei Winkel a und Höhe y
function roehre(ringe, a, y, aus) {
  let i = 0;
  while (i < ringe.length - 2 && !(y <= ringe[i].y && y >= ringe[i + 1].y)) i++;
  const p = ringe[i], q = ringe[i + 1], t = klemme((p.y - y) / (p.y - q.y || 1), 0, 1);
  const rx = mische(p.rx, q.rx, t), rz = mische(p.rz ?? p.rx, q.rz ?? q.rx, t), x = mische(p.x || 0, q.x || 0, t), z = mische(p.z || 0, q.z || 0, t);
  return aus.set(x + Math.sin(a) * rx, y, z + Math.cos(a) * rz);
}
// Ringprofil in Höhe y (lineare Zwischenwerte wie in rohr; bei Überschneidung, etwa am Saum mit Innenkante, der äußerste)
function profilBei(ringe, y, aus) {
  let gefunden = false;
  for (let i = 0; i < ringe.length - 1; i++) {
    const p = ringe[i], q = ringe[i + 1];
    if (y < Math.min(p.y, q.y) || y > Math.max(p.y, q.y)) continue;
    const t = (y - p.y) / (q.y - p.y || 1), rx = mische(p.rx, q.rx, t), rz = mische(p.rz ?? p.rx, q.rz ?? q.rx, t);
    if (gefunden && rx + rz <= aus.rx + aus.rz) continue;
    aus.rx = rx; aus.rz = rz; aus.z = mische(p.z || 0, q.z || 0, t); aus.falten = Math.max(p.falten || 0, q.falten || 0);
    gefunden = true;
  }
  return gefunden;
}

// Ein Tuch: Gitter nx × ny (Spalten um den Körper, Zeilen von oben nach unten); die obersten fest Zeilen hängen am
// Anker (Object3D, dessen Raum auch der des sichtbaren Netzes ist). quelle: { ringe, a0, a1, yOben, yUnten, ring
// (geschlossen) }. Der geschlossene Ring (Rocksaum ohne Obergewand) ist vorn und hinten wie zum Reiten geschlitzt:
// Seine Spalten liegen um eine halbe versetzt, und die Querfedern zwischen linker und rechter Hälfte wirken nur zu Fuß.
function baueGitter({ nx, ny, fest, quelle, anker }) {
  const ring = !!quelle.ring, n = nx * ny, P = new Float32Array(n * 3), A = new Float32Array(n * 3), R = new Float32Array(n * 3);
  const v = V();
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
    const u = ring ? (i + 0.5) / nx : i / (nx - 1), a = mische(quelle.a0, quelle.a1, u), y = mische(quelle.yOben, quelle.yUnten, j / (ny - 1));
    roehre(quelle.ringe, a, y, v);
    if (quelle.hoehe) v.y = quelle.hoehe(a, v.y);
    const k = (j * nx + i) * 3; R[k] = v.x; R[k + 1] = v.y; R[k + 2] = v.z;
  }
  // Federn: [a, b, Ruhelänge, Steifigkeit, nur Zug, über den Schlitz]. Beim offenen Tuch wehrt die Querbiegung (über
  // zwei Spalten) nur Dehnung ab (sonst spannte sich der Mantel auf der Kruppe zu einem Zelt); der geschlossene Ring
  // behält sie in beide Richtungen, seine Längsbiegung wehrt nur Dehnung ab (er staucht sich im Sattel und im Sitzen).
  const federn = [];
  const idx = (i, j) => j * nx + ((i % nx) + nx) % nx;
  const dist = (a, b) => hyp3(R[a * 3] - R[b * 3], R[a * 3 + 1] - R[b * 3 + 1], R[a * 3 + 2] - R[b * 3 + 2]);
  const feder = (a, b, s, zug = false, schlitz = false) => federn.push([a, b, dist(a, b), s, zug, schlitz]);
  const haelfte = (i) => ((((i % nx) + nx) % nx) < nx / 2 ? 0 : 1), ueber = (i, i2) => ring && haelfte(i) !== haelfte(i2);
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
    const randI = !ring && i === nx - 1;
    if (!randI) feder(idx(i, j), idx(i + 1, j), 1, false, ueber(i, i + 1));
    if (j < ny - 1) feder(idx(i, j), idx(i, j + 1), 1);
    if (j < ny - 1 && !randI) { feder(idx(i, j), idx(i + 1, j + 1), 0.5, false, ueber(i, i + 1)); feder(idx(i + 1, j), idx(i, j + 1), 0.5, false, ueber(i, i + 1)); }
    // (Längsbiegung; beim offenen Tuch im Sattel nur gegen Dehnung, damit es über die Rundung der Kruppe fällt)
    if (j < ny - 2) { feder(idx(i, j), idx(i, j + 2), 0.35, ring); if (!ring) federn[federn.length - 1].push(true); }
    if ((ring || i < nx - 2)) feder(idx(i, j), idx(i + 2, j), 0.25, !ring, ueber(i, i + 2));
  }
  // Seite jeder Spalte (Vorzeichen von x in Ruhe): Dorthin schiebt das Pferd Punkte des Rocks hinaus
  const seite = new Int8Array(nx), cx0 = quelle.ringe[0].x || 0;
  for (let i = 0; i < nx; i++) seite[i] = R[i * 3] - cx0 >= 0 ? 1 : -1;
  // Ruhelängen der Kanten quer und längs (für die Falten)
  const spalten = ring ? nx : nx - 1, RQ = new Float32Array(spalten * ny), RL = new Float32Array(nx * (ny - 1));
  for (let j = 0; j < ny; j++) for (let i = 0; i < spalten; i++) RQ[j * spalten + i] = dist(idx(i, j), idx(i + 1, j));
  for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx; i++) RL[j * nx + i] = dist(idx(i, j), idx(i, j + 1));
  return { nx, ny, fest, ring, n, P, A, R, federn, anker, quelle, spalten, RQ, RL, seite, G: new Float32Array(n * 3), SQ: new Float32Array(spalten * ny), SL: new Float32Array(nx * (ny - 1)) };
}

// figur: die Spielfigur (mit mantel, rock, rumpf, beine, beinGruppe, arme, masse, stoff); stufe: Grafikstufe
// fein (Figurenwerkstatt W4): zu Fuß rechnet auf den Stufen CONFIG.gewebe.stufen das feine Gewebe (gewebe.js) statt der
// Gitter hier; im Sattel, beim Auf- und Absteigen und auf den übrigen Stufen bleibt alles wie bisher
export function erzeugeTuch(figur, stufe, { fein = false } = {}) {
  const C = CONFIG.figurdetail.tuch, H = figur.masse.groesse, gS = C.schicht.stoff;
  const gitter = [];
  const zustand = { an: false, stufe, punkte: 0, ms: 0, schritte: 0, rest: 0, nachSprung: 0, eindringen: 0, nachkorrektur: 0 };
  let innenBahn = null, gewebe = null;
  let werte = C.stufen[stufe];
  const eintrag = (netz) => (netz && figur.stoff ? figur.stoff.eintraege.find((e) => e.netz === netz) : null) || null;

  // Mantel: Gitter über den hinteren Teil des Umhangs; befestigt an Hals und Schultern
  function mantelGitter() {
    const m = figur.mantel, d = m && m.userData.tuch;
    if (!d) return null;
    // (Mega-Auftrag N3: die Kasel ist ein geschlossener Ring, an den Seiten gerafft: hoehe/zurueck; mehr Spalten, da sie
    // ganz um den Körper reicht)
    const nx = d.ring ? Math.round(werte.mantel[0] * 1.7) : werte.mantel[0], ny = werte.mantel[1];
    const g = baueGitter({ nx, ny, fest: 2, anker: m, quelle: { ringe: d.ringe, a0: d.bogen[0], a1: d.bogen[1], yOben: d.ringe[0].y, yUnten: d.ringe[d.ringe.length - 1].y, ring: !!d.ring, hoehe: d.hoehe || null, zurueck: d.zurueck || null } });
    g.art = 'mantel'; g.ziel = { start: 0, anzahl: d.anzahl, ruhe: d.ruhe };
    return g;
  }
  // Bahnen des Obergewands (Mega-Auftrag 3.4): je ein offenes Gitter von der Hüfte bis zum Saum, befestigt an der Hüfte
  function bahnGitter() {
    const netz = figur.rock, d = netz && netz.userData.bahnen;
    if (!d) return [];
    // (Mega-Auftrag N3: lange Bahnen, etwa das Überkleid des Pfarrers, bekommen mehr Zeilen; Maß ist die Bahn des
    // Waffenrocks von der Hüfte bis 0,27 H unter ihr)
    const nx = werte.bahn[0], ny = Math.max(werte.bahn[1], Math.round((werte.bahn[1] * (d[0].yOben - d[0].yUnten)) / (0.3 * H)));
    const liste = d.map((b, i) => {
      const g = baueGitter({ nx, ny, fest: 1, anker: netz, quelle: { ringe: b.profil, a0: b.a0, a1: b.a1, yOben: b.yOben, yUnten: b.yUnten } });
      g.art = 'bahn'; g.nr = i; g.innen = !!b.innen; g.ziel = { start: b.start, anzahl: b.anzahl, ruhe: b.ruhe };
      g.seite.fill(i === 0 ? 1 : -1);
      return g;
    });
    // (die innere Bahn zuerst: Die äußere stößt sich am Überlapp des Schlitzes von ihr ab)
    return liste.sort((a, b) => (b.innen ? 1 : 0) - (a.innen ? 1 : 0));
  }
  // Rocksaum des Gewands (ohne Obergewand): geschlossener Ring von der Hüfte bis zum Saum
  function saumGitter() {
    const netz = figur.rock, d = netz && !netz.userData.bahnen && netz.userData.rock;
    if (!d || !d.profil) return null;
    const [nx, ny] = werte.saum || [Math.max(6, werte.bahn[0] + 3), 3];
    const g = baueGitter({ nx, ny, fest: 1, anker: netz, quelle: { ringe: d.profil, a0: -Math.PI, a1: Math.PI, yOben: d.yOben, yUnten: d.yUnten, ring: true } });
    g.art = 'saum'; g.ziel = { start: d.start, anzahl: d.anzahl, ruhe: d.ruhe };
    return g;
  }
  // Lage jeder sichtbaren Ecke im Gitter (einmal aus der Ruhelage): Spalten, Zeile und Anteile
  function zuordnung(g) {
    const z = g.ziel, q = g.quelle, ru = z.ruhe, nx = g.nx, ny = g.ny, cx = q.ringe[0].x || 0, cz = q.ringe[0].z || 0, n = z.anzahl;
    // (gerafftes Tuch: Höhe vor der Raffung; Winkel des Rings aus dem Winkel der Lage, Verhältnis der Halbachsen am Saum)
    const qr = q.ringe[q.ringe.length - 1], ellipse = (qr.rz ?? qr.rx) / qr.rx;
    const m = { ia: new Uint16Array(n), i1: new Uint16Array(n), j0: new Uint16Array(n), fu: new Float32Array(n), fv: new Float32Array(n), u: new Float32Array(n), v: new Float32Array(n) };
    const spanne = q.a1 - q.a0;
    for (let k = 0; k < n; k++) {
      const a = Math.atan2(ru[k * 3] - cx, ru[k * 3 + 2] - cz);
      let u;
      if (g.ring) { u = (((a - q.a0) / spanne) % 1 + 1) % 1 * nx - 0.5; if (u < 0) u += nx; }   // (Spalten um eine halbe versetzt)
      else {
        let d = (((a - q.a0) % PI2) + PI2) % PI2;
        if (d > spanne + (PI2 - spanne) / 2) d -= PI2;     // (knapp vor dem Anfang des Bogens: zur ersten Spalte)
        u = klemme(d / spanne, 0, 1) * (nx - 1);
      }
      const yR = q.zurueck ? q.zurueck(Math.atan2((ru[k * 3] - cx) * ellipse, ru[k * 3 + 2] - cz), ru[k * 3 + 1]) : ru[k * 3 + 1];
      const v = klemme((q.yOben - yR) / (q.yOben - q.yUnten), 0, 1) * (ny - 1);
      const i0 = Math.floor(u), j0 = Math.min(ny - 2, Math.floor(v));
      m.ia[k] = g.ring ? i0 % nx : Math.min(nx - 1, i0); m.i1[k] = g.ring ? (i0 + 1) % nx : Math.min(nx - 1, i0 + 1);
      m.j0[k] = j0; m.fu[k] = u - i0; m.fv[k] = v - j0; m.u[k] = u; m.v[k] = v;
    }
    return m;
  }
  // Sichtbares Netz zurück in die Ruheform (Mega-Auftrag 3.1: Ohne das blieb es beim Abschalten der Stoffsimulation,
  // etwa auf der Stufe „einfach“, in der zuletzt gezeichneten Lage stehen, nach dem Reiten als waagrecht abstehender
  // Saum vor dem Bauch)
  function ruheform(g) {
    const pos = g.anker.geometry.attributes.position, z = g.ziel;
    pos.array.set(z.ruhe.subarray(0, z.anzahl * 3), z.start * 3);
    pos.needsUpdate = true;
    normalen(g, z.start, z.start + z.anzahl);
    g.anker.geometry.computeBoundingSphere();
  }
  // Verformung im Shader: aus für die simulierten Netze, solange simuliert wird (der Rocksaum des Gewands behält sie)
  function setzeShader(an) {
    for (const netz of [figur.rock && figur.rock.userData.bahnen ? figur.rock : null, figur.mantel]) {
      const e = eintrag(netz);
      if (!e) continue;
      if (e.staerke0 === undefined) e.staerke0 = e.u.uStoffP.value.x;
      e.u.uStoffP.value.x = an ? 0 : e.staerke0;
    }
  }
  function baue() {
    if (gewebe) { gewebe.entsorge(); gewebe = null; }
    for (const g of gitter) ruheform(g);
    waffenInRuhe();
    gitter.length = 0;
    werte = C.stufen[zustand.stufe];
    zustand.an = !!werte;
    zustand.statisch = !!(werte && werte.statisch);
    setzeShader(zustand.an);
    if (!werte) return;
    // (Reihenfolge: erst die Bahnen, dann der Mantel, der auf ihnen liegt)
    for (const g of [...bahnGitter(), saumGitter(), mantelGitter()]) if (g) { g.dreiecke = dreieckeDes(g); g.map = zuordnung(g); gitter.push(g); setzeZurueck(g); }
    innenBahn = gitter.find((g) => g.art === 'bahn' && g.innen) || null;
    // (auf den sparsamen Stufen nur mit Waffenrock: Dort hielt das grobe Tuch die Lagen nicht auseinander)
    const hatBahnen = !!(figur.rock && figur.rock.userData.bahnen);
    if (fein && brust && CONFIG.gewebe.stufen.includes(zustand.stufe) && (hatBahnen || !CONFIG.gewebe.sparsam[zustand.stufe])) gewebe = erzeugeGewebe(figur, { kapseln, zahl: () => zahlKapseln, BEIN, ARM, WAFFE, eintrag, brust, gewand: gew, H, taille, stufe: zustand.stufe, waffen: () => weicheWaffenAus(waffenDt, waffenLage) });
    zustand.punkte = gitter.reduce((s, g) => s + g.n, 0);
  }
  // Dreiecke des Netzes, die eine bewegte Ecke berühren: Nur deren Normalen werden je Bild neu berechnet
  function dreieckeDes(g) {
    const geo = g.anker.geometry, a = g.ziel.start, b = a + g.ziel.anzahl, idx = geo.index, n = idx ? idx.count : geo.attributes.position.count, liste = [];
    const drin = (i) => i >= a && i < b;
    for (let t = 0; t + 2 < n; t += 3) {
      const i0 = idx ? idx.getX(t) : t, i1 = idx ? idx.getX(t + 1) : t + 1, i2 = idx ? idx.getX(t + 2) : t + 2;
      if (drin(i0) || drin(i1) || drin(i2)) liste.push(i0, i1, i2);
    }
    return new Uint32Array(liste);
  }

  // Lage im Weltraum aus der Ruhelage (im Raum des Ankers)
  const T = V(), T2 = V(), T3 = V();
  function setzeZurueck(g) {
    g.anker.updateWorldMatrix(true, false);
    for (let k = 0; k < g.n; k++) {
      T.set(g.R[k * 3], g.R[k * 3 + 1], g.R[k * 3 + 2]).applyMatrix4(g.anker.matrixWorld);
      g.P[k * 3] = g.A[k * 3] = T.x; g.P[k * 3 + 1] = g.A[k * 3 + 1] = T.y; g.P[k * 3 + 2] = g.A[k * 3 + 2] = T.z;
    }
    g.vorher = g.anker.matrixWorld.clone();
    g.welt = null;
  }

  // Stufe „einfach“: Gitter in Ruheform, verformt wie im Shader mit den Beinen (wie bisher auf dieser Stufe), dann in den
  // Weltraum; die Nachkorrektur hält die Abstände
  function setzeStatisch(g) {
    g.anker.updateWorldMatrix(true, false);
    const e = eintrag(g.anker), u = e && e.u, st = u ? u.uStoffP.value.x : 0;
    if (u) u.uStoffP.value.x = e.staerke0 ?? st;
    for (let k = 0; k < g.n; k++) {
      T.set(g.R[k * 3], g.R[k * 3 + 1], g.R[k * 3 + 2]);
      if (u) { const w = shaderEcke(u, T.x, T.y, T.z); T.set(w[0], w[1], w[2]); }
      T.applyMatrix4(g.anker.matrixWorld);
      g.P[k * 3] = g.A[k * 3] = T.x; g.P[k * 3 + 1] = g.A[k * 3 + 1] = T.y; g.P[k * 3 + 2] = g.A[k * 3 + 2] = T.z;
    }
    if (u) u.uStoffP.value.x = st;
    g.vorher = g.anker.matrixWorld.clone();
  }

  // ---- Körper für die Kollision (Weltraum) ----
  // Verjüngte Kapseln [a, b, Halbmesser an a und b] nach den Maßen der Netze (figur.js): Oberschenkel, Unterschenkel,
  // Fuß, Oberarm samt Schulterkappe, Unterarm, Hand, Waffen am Körper
  const M = figur.masse, rad = M.radien || {};
  const gl = (rad.oberschenkel || 0.048 * H) / (0.048 * H), ad = (rad.oberarm || 0.0315 * H) / (0.0315 * H);
  const kappeR = 0.0315 * H * ad + C.schicht.kappe + 0.001 * H;
  const kapseln = [];
  for (let i = 0; i < 48; i++) kapseln.push({ a: V(), b: V(), ra: 0, rb: 0, art: 0 });
  let zahlKapseln = 0, artJetzt = 0, ersteWaffe = 0;
  // (art als Bit: 1 Bein, 2 Arm, 4 Waffe, 8 Pferd; was über einer Schicht liegt, stößt sie nicht: Arme und Gürtelwaffen
  // hängen außen am ärmellosen Obergewand, unter dem Mantel liegen alle)
  const BEIN = 1, ARM = 2, WAFFE = 4, PFERD = 8, ALLE = 15;
  const maske = (g) => (g.art === 'bahn' ? BEIN | PFERD : ALLE);
  const setze = (a, b, ra, rb) => { const c = kapseln[zahlKapseln++]; c.a.copy(a); c.b.copy(b); c.ra = ra; c.rb = rb; c.art = artJetzt; };
  // Waffen am Körper (Gruppe „ausruestung“): Schwert als Scheide und Parierstange, sonst eine Kapsel längs der längsten
  // Achse des Netzes (in dessen Raum)
  const waffen = [];
  {
    const tragen = figur.rumpf && figur.rumpf.getObjectByName('ausruestung');
    if (tragen) for (const gr of tragen.children) {
      const netz = gr.children.find((o) => o.isMesh);
      if (!netz) continue;
      if (gr.name === 'schwert' || gr.name === 'uebungsschwert') {
        // (dicke: halbe Stärke zum Körper hin, für die Bahnen, die innen an der Waffe anliegen)
        waffen.push({ gr, a: V().set(0, 0.17, 0), b: V().set(0, -0.84, 0), r: 0.026, dicke: 0.009 });
        waffen.push({ gr, a: V().set(0, 0.012, -0.09), b: V().set(0, 0.012, 0.09), r: 0.016, dicke: 0.013 });
        continue;
      }
      netz.geometry.computeBoundingBox();
      const bb = netz.geometry.boundingBox, s = V(), c = V();
      bb.getSize(s); bb.getCenter(c);
      const ach = s.x >= s.y && s.x >= s.z ? 'x' : s.y >= s.z ? 'y' : 'z', quer = ['x', 'y', 'z'].filter((q) => q !== ach), r = Math.max(s[quer[0]], s[quer[1]]) / 2;
      const a = c.clone(), b = c.clone(), l = Math.max(0, s[ach] / 2 - r);
      a[ach] -= l; b[ach] += l;
      waffen.push({ gr: netz, a, b, r, dicke: r });
    }
  }
  // Gürtelwaffen (figur.js, userData.guertel): Sie hängen außen am Obergewand bzw. am Rock und schwingen nach außen, wenn
  // ein Bein mit Gewand und Bahn gegen sie drückt (Mega-Auftrag 3.2). Proben im Raum der Waffe: [x, y, z, halbe Dicke
  // zum Körper hin]; beim Schwert nach den Maßen von Knauf, Griff, Parierstange und flacher Scheide
  const guertel = [];
  {
    const tragen = figur.rumpf && figur.rumpf.getObjectByName('ausruestung');
    if (tragen) for (const gr of tragen.children) {
      const d = gr.userData.guertel;
      if (!d) continue;
      const proben = [];
      if (gr.name === 'schwert') {
        // (Knauf und Griff; Parierstange als Leiste; Scheide flach: quer zum Körper 0,42 ihrer Breite, je Höhe die Mitte und
        // die beiden Ränder vorn und hinten)
        proben.push([0, 0.15, 0, 0.0143], [0, 0.15, 0.018, 0.0103], [0, 0.15, -0.018, 0.0103], [0, 0.078, 0, 0.015]);
        for (const zq of [-0.09, -0.06, -0.03, 0, 0.03, 0.06, 0.09]) proben.push([0, 0.012, zq, 0.0165]);
        for (let i = 0; i <= 8; i++) {
          const t = i / 8, y = -0.04 - 0.76 * t, rz = 0.021 + (0.013 - 0.021) * t, hx = rz * 0.42;
          proben.push([0, y, 0, hx], [0, y, 0.7 * rz, 0.71 * hx], [0, y, -0.7 * rz, 0.71 * hx], [0, y, rz, 0.002], [0, y, -rz, 0.002]);
        }
        proben.push([0, -0.84, 0, 0.0063], [0, -0.02, 0, 0.0104], [0, -0.02, 0.016, 0.0074], [0, -0.02, -0.016, 0.0074], [0, -0.02, 0.023, 0.002], [0, -0.02, -0.023, 0.002]);
      } else for (let i = 0; i <= 8; i++) proben.push([0, -d.laenge * (0.05 + 0.95 * (i / 8)), 0, d.dicke]);
      guertel.push({ gr, d: { ...d, ruheX: gr.rotation.x, ruheP: gr.position.x }, proben, ax: 0, az: 0, tx: 0 });
    }
  }
  // Gewand darunter (Kettenhemd, Gambeson oder Kotte): Ringprofil im Raum seines Netzes samt Verformung im Shader
  const brust = figur.rumpf && figur.rumpf.getObjectByName('brust'), gew = brust && brust.userData.gewand, BI = new THREE.Matrix4();
  // Zuschlag für den Mantel über dem Gewand: Obergewand (gS) und, in Höhe der Taille, Gürtel (Raum des Rumpfs)
  const obergewand = !!(figur.rock && figur.rock.userData.bahnen), taille = [0.025 * H, 0.068 * H];
  let pferd = null;
  const INV = new THREE.Matrix4(), P0 = V(), P1 = V(), P2 = V();
  function koerper(lage) {
    zahlKapseln = 0;
    figur.wurzel.updateWorldMatrix(true, true);
    artJetzt = BEIN;
    for (const b of figur.beine) {
      b.ober.getWorldPosition(P0); b.unter.getWorldPosition(P1); b.fuss.getWorldPosition(P2);
      setze(P0, P1, 0.048 * H * gl, 0.032 * H * gl);
      setze(P1, P2, 0.034 * H * gl, 0.023 * H * gl);
      T.set(0, -0.012 * H, -0.03 * H); b.fuss.localToWorld(T); T2.set(0, -0.012 * H, 0.09 * H); b.fuss.localToWorld(T2);
      setze(T, T2, 0.034 * H, 0.03 * H);
    }
    artJetzt = ARM;
    for (const a of figur.arme) {
      a.schulter.getWorldPosition(P0); a.ellbogen.getWorldPosition(P1);
      if (a.kappe) { T.set(0, -0.047 * H, 0); a.schulter.localToWorld(T); setze(P0, T, kappeR, kappeR); setze(T, P1, 0.031 * H * ad, 0.026 * H * ad); }
      else setze(P0, P1, 0.0315 * H * ad, 0.026 * H * ad);
      // (am Ellbogen samt Spitze, die sich beim Beugen nach hinten wölbt)
      T.set(0, -0.142 * H, 0); a.ellbogen.localToWorld(T); setze(P1, T, 0.0300 * H * ad, 0.0195 * H * ad);
      T2.set(0, -0.215 * H, 0); a.ellbogen.localToWorld(T2); setze(T, T2, 0.029 * H, 0.025 * H);
    }
    // (Mega-Auftrag N3: Manipel am linken Unterarm, seine hängenden Enden als eine Kapsel)
    if (figur.manipel) {
      const mg = figur.manipel, u = mg.userData;
      mg.updateWorldMatrix(true, false);
      T.set(0, 0, 0).applyMatrix4(mg.matrixWorld); T2.set(0, -u.l, 0).applyMatrix4(mg.matrixWorld);
      const rr = hyp(u.b / 2, u.r + 0.005 * H);
      setze(T, T2, rr, rr);
    }
    artJetzt = WAFFE; ersteWaffe = zahlKapseln;
    for (const w of waffen) { T.copy(w.a).applyMatrix4(w.gr.matrixWorld); T2.copy(w.b).applyMatrix4(w.gr.matrixWorld); setze(T, T2, w.r, w.r); kapseln[zahlKapseln - 1].dicke = w.dicke; }
    if (brust) BI.copy(brust.matrixWorld).invert();
    // das Pferd zählt, wenn es nahe ist (im Sattel, beim Auf- und Absteigen und daneben)
    pferd = lage.pferd || null;
    if (pferd) {
      pferd.rumpf.updateWorldMatrix(true, false);
      T.setFromMatrixPosition(pferd.rumpf.matrixWorld);
      figur.rumpf.getWorldPosition(T2);
      if (T.distanceTo(T2) > C.pferdNahe) pferd = null; else INV.copy(pferd.rumpf.matrixWorld).invert();
    }
    // Teile des Sattels mit Kanten und Spitzen als Kapseln (für den Kantenschritt): Vorder- und Hinterzwiesel, Bügelriemen,
    // Steigbügel (pferdmodell.js; Anteile des Maßstabs im Raum des Körpers)
    if (pferd) {
      artJetzt = PFERD;
      const k = pferd.massstab, M2 = pferd.koerper.matrixWorld;
      for (const [a, b, r] of PFERD_KAPSELN) { T.set(a[0] * k, a[1] * k, a[2] * k).applyMatrix4(M2); T2.set(b[0] * k, b[1] * k, b[2] * k).applyMatrix4(M2); setze(T, T2, r * k, r * k); }
    }
  }
  // Kapseln: Punkt auf Abstand (Halbmesser + abstand) schieben; gibt die Eindringtiefe zurück
  // aussen (Mantel): Liegt ein Arm hinter dem Rücken weiter außen als der Punkt (er ist durch das Tuch getreten), rückt
  // der Punkt außen um den Arm herum statt nach innen gegen das Gewand
  const KQ = V(), KL = V();
  function stosseKapseln(p, abstand, m = ALLE, aussen = false) {
    let tief = 0;
    for (let c = 0; c < zahlKapseln; c++) {
      if (!(kapseln[c].art & m)) continue;
      const K = kapseln[c], abx = K.b.x - K.a.x, aby = K.b.y - K.a.y, abz = K.b.z - K.a.z, l2 = abx * abx + aby * aby + abz * abz || 1e-9;
      const t = klemme(((p.x - K.a.x) * abx + (p.y - K.a.y) * aby + (p.z - K.a.z) * abz) / l2, 0, 1);
      const qx = p.x - (K.a.x + abx * t), qy = p.y - (K.a.y + aby * t), qz = p.z - (K.a.z + abz * t), d = hyp3(qx, qy, qz), r = mische(K.ra, K.rb, t) + abstand;
      if (!(d < r && d > 1e-6)) continue;
      if (aussen && K.art === ARM && brust) {
        KQ.set(K.a.x + abx * t, K.a.y + aby * t, K.a.z + abz * t);
        KL.copy(KQ).applyMatrix4(BI); const rq = Math.sqrt(KL.x * KL.x + KL.z * KL.z), qz0 = KL.z;
        L.copy(p).applyMatrix4(BI); const rp = Math.sqrt(L.x * L.x + L.z * L.z);
        if (qz0 < 0 && L.z < 0 && rq > rp && rq > 1e-6) {
          // (waagrecht von der Körperachse durch den Achspunkt nach außen, auf Abstand r)
          KL.set(KL.x / rq, 0, KL.z / rq).transformDirection(brust.matrixWorld);
          const alt = p.clone();
          p.copy(KQ).addScaledVector(KL, r);
          tief = Math.max(tief, alt.distanceTo(p));
          continue;
        }
      }
      tief = Math.max(tief, r - d); const s = r / d; p.x = K.a.x + abx * t + qx * s; p.y = K.a.y + aby * t + qy * s; p.z = K.a.z + abz * t + qz * s;
    }
    return tief;
  }
  // Bahnen liegen unter den Gürtelwaffen: Ein Punkt näher als halbe Stärke + abstand an der Achse einer Waffe rückt auf
  // deren Innenseite (waagrecht zur Körperachse hin); so schlägt eine Bahn im Sprung nicht über die Scheide hinaus
  const WI = V(), WJ = V();
  function stosseWaffeInnen(p, abstand) {
    let tief = 0;
    for (let c = ersteWaffe; c < zahlKapseln; c++) {
      const K = kapseln[c];
      if (K.art !== WAFFE) continue;
      const abx = K.b.x - K.a.x, aby = K.b.y - K.a.y, abz = K.b.z - K.a.z, l2 = abx * abx + aby * aby + abz * abz || 1e-9;
      const t = klemme(((p.x - K.a.x) * abx + (p.y - K.a.y) * aby + (p.z - K.a.z) * abz) / l2, 0, 1);
      WI.set(K.a.x + abx * t, K.a.y + aby * t, K.a.z + abz * t);
      const r = (K.dicke ?? K.ra) + abstand, d = p.distanceTo(WI);
      if (d >= r) continue;
      L.copy(WI).applyMatrix4(BI);
      const ll = Math.sqrt(L.x * L.x + L.z * L.z) || 1;
      WJ.set(-L.x / ll, 0, -L.z / ll).transformDirection(brust.matrixWorld);
      // (nur der Anteil quer zur Achse wird ersetzt; liegt der Punkt schon innen, genügt der Schritt dorthin)
      const s = (p.x - WI.x) * WJ.x + (p.y - WI.y) * WJ.y + (p.z - WI.z) * WJ.z;
      if (s >= r) continue;
      p.addScaledVector(WJ, r - s);
      tief = Math.max(tief, r - s);
    }
    return tief;
  }
  // Verschiebung des Shaders (stoff.js, stoffVersatz) im Raum des Netzes, nur waagrecht
  const D = [0, 0];
  function versatz(u, x, y, z) {
    const P = u.uStoffP.value, Q = u.uStoffQ.value, Hh = u.uStoffH.value, K = u.uStoffK.value, A = u.uStoffA.value;
    const tief = 1 - glatt(P.z, P.y, y);
    D[0] = 0; D[1] = 0;
    if (tief <= 0 || P.x <= 0) return D;
    const links = glatt(-Q.x, Q.x, x / Math.max(Math.sqrt(x * x + z * z), 1e-3));
    let dx = 0, dz = 0;
    for (let i = 0; i < 2; i++) {
      const h = Hh[i], k = K[i], a = A[i];
      let bx, bz;
      if (y >= k.y) { const t = klemme((h.y - y) / Math.max(h.y - k.y, 1e-3), 0, 1); bx = mische(h.x, k.x, t); bz = mische(h.z, k.z, t); }
      else { const t = klemme((k.y - y) / Math.max(k.y - a.y, 1e-3), 0, 1); bx = mische(k.x, a.x, t); bz = mische(k.z, a.z, t); }
      const g = i === 0 ? links : 1 - links;
      dx += (bx - h.x) * g; dz += (bz - h.z) * g;
    }
    if (P.w > 0.5) dz = Math.min(dz, 0);
    dx += Q.y * tief * tief;
    D[0] = dx * tief * P.x; D[1] = dz * tief * P.x;
    return D;
  }
  // Gewand darunter als gezeichnetes Netz: Je Bild werden seine Ecken wie im Shader gedreht und verschoben (Raum des
  // Netzes); gemessen wird gegen die waagrechten Schnitte seiner Facetten in der Höhe des Punkts (je Viereck zwei Dreiecke,
  // getrennt an der Diagonale wie in rohr). Bei starkem Beinschwung (Sprint) ist der Saum so verschert, dass eine glatte
  // Fläche um mehrere Zentimeter vom Netz abwiche.
  const GR = gew ? gew.ringe.length : 0, GS = 15, GX = new Float32Array(GR * GS), GZ = new Float32Array(GR * GS), GY = new Float32Array(GR), QB = new Float32Array(Math.max(0, GR - 1) * (GS - 1) * 6), SR = new Float32Array(Math.max(1, GR));
  let quer = false;
  const SH = [0, 0, 0];
  function shaderEcke(u, x, y, z) {
    const R = u.uStoffR.value, kd = glatt(R.y, R.z, y);
    if (kd > 0) { const a = R.x * kd, c = Math.cos(a), sn = Math.sin(a), qx = c * x + sn * z; let qz = -sn * x + c * z; qz += R.w * 0.5 * kd * glatt(0, 0.08, qz); x = qx; z = qz; y += R.w * kd; }
    versatz(u, x, y, z);
    SH[0] = x + D[0]; SH[1] = y; SH[2] = z + D[1];
    return SH;
  }
  function querschnitte() {
    quer = false;
    const e = gew && eintrag(brust);
    if (!e) return;
    const pos = brust.geometry.attributes.position;
    if (pos.count < GR * GS) return;
    for (let i = 0; i < GR; i++) {
      for (let j = 0; j < GS; j++) {
        const k = i * GS + j, w = shaderEcke(e.u, pos.getX(k), pos.getY(k), pos.getZ(k));
        GX[k] = w[0]; GZ[k] = w[2]; if (j === 0) GY[i] = w[1];
      }
    }
    quer = true;
    saumGrenzen();
    // größter Abstand von der Achse je Streifen (zwei Ringe): Punkte weit außerhalb brauchen keinen Schnitt
    for (let i = 0; i < GR - 1; i++) {
      let m = 0;
      for (let j = 0; j < GS; j++) for (const k of [i * GS + j, (i + 1) * GS + j]) { const r = GX[k] * GX[k] + GZ[k] * GZ[k]; if (r > m) m = r; }
      SR[i] = Math.sqrt(m);
    }
    // Kästen je Viereck (für die genaue Messung: Vierecke, die weiter weg liegen als der beste Wert, fallen gleich heraus)
    for (let i = 0; i < GR - 1; i++) for (let j = 0; j < GS - 1; j++) {
      const a = i * GS + j, b = (i + 1) * GS + j, o = (i * (GS - 1) + j) * 6;
      QB[o] = Math.min(GX[a], GX[a + 1], GX[b], GX[b + 1]); QB[o + 3] = Math.max(GX[a], GX[a + 1], GX[b], GX[b + 1]);
      QB[o + 1] = Math.min(GY[i], GY[i + 1]); QB[o + 4] = Math.max(GY[i], GY[i + 1]);
      QB[o + 2] = Math.min(GZ[a], GZ[a + 1], GZ[b], GZ[b + 1]); QB[o + 5] = Math.max(GZ[a], GZ[a + 1], GZ[b], GZ[b + 1]);
    }
  }
  // kürzester waagrechter Abstand (außen positiv) zum Schnitt des Vierecksstreifens zwischen Ring i und i+1 in Höhe y;
  // Richtung nach außen in QN
  const QN = [0, 0, 1], SX = new Float32Array(2 * GS), SZ = new Float32Array(2 * GS);
  function streifen(i, y, x, z) {
    const y0 = GY[i], y1 = GY[i + 1], t = klemme((y - y0) / (y1 - y0 || 1e-9), 0, 1), o0 = i * GS, o1 = (i + 1) * GS, n = GS - 1;
    // Linienzug: Punkt auf der Kante der Spalte j, dann auf der Diagonale zwischen (i, j+1) und (i+1, j)
    for (let j = 0; j < n; j++) {
      SX[2 * j] = mische(GX[o0 + j], GX[o1 + j], t); SZ[2 * j] = mische(GZ[o0 + j], GZ[o1 + j], t);
      SX[2 * j + 1] = mische(GX[o0 + j + 1], GX[o1 + j], t); SZ[2 * j + 1] = mische(GZ[o0 + j + 1], GZ[o1 + j], t);
    }
    const m = 2 * n;
    let best = Infinity, bx = 0, bz = 0, sx = 0, sz = 0, bestQ = 0, umlauf = 0;
    for (let q = 0; q < m; q++) {
      const ax = SX[q], az = SZ[q], cx = SX[(q + 1) % m], cz = SZ[(q + 1) % m];
      const ex = cx - ax, ez = cz - az, l2 = ex * ex + ez * ez || 1e-12, tt = klemme(((x - ax) * ex + (z - az) * ez) / l2, 0, 1);
      const px = ax + ex * tt, pz = az + ez * tt, d = (x - px) * (x - px) + (z - pz) * (z - pz);
      if (d < best) { best = d; bx = px; bz = pz; sx = -ez; sz = ex; bestQ = q; }
      // Umlaufzahl (wie in der Messung): Bei starkem Beinschwung überschneidet sich der Schnitt; dann täuscht die Seite
      // der nächsten Kante
      const k = ex * (z - az) - (x - ax) * ez;
      if (az <= z) { if (cz > z && k > 0) umlauf++; } else if (cz <= z && k < 0) umlauf--;
    }
    // (die Ecken laufen von hinten über rechts, vorn und links zurück; die Normale (−ez, ex) zeigt nach außen)
    const dist = Math.sqrt(best), dx = x - bx, dz = z - bz, sl = Math.sqrt(sx * sx + sz * sz) || 1, innen = umlauf !== 0;
    if (dist > 1e-6) { QN[0] = (innen ? -dx : dx) / dist; QN[1] = (innen ? -dz : dz) / dist; } else { QN[0] = sx / sl; QN[1] = sz / sl; }
    // Neigung der Fläche an dieser Stelle (waagrechter Weg zwischen den Ringen über die Höhe): Der Abstand senkrecht zur
    // Fläche ist um diesen Faktor kleiner als der waagrechte
    const j = Math.min(GS - 2, Math.floor(bestQ / 2)), wx = GX[o1 + j] - GX[o0 + j], wz = GZ[o1 + j] - GZ[o0 + j], wn = wx * QN[0] + wz * QN[1];
    QN[2] = Math.min(3, Math.sqrt(1 + (wn / (y1 - y0 || 1e-9)) ** 2));
    return innen ? -dist : dist;
  }
  // Abstand eines Punkts (Welt) zur gezeichneten Fläche des Gewands (waagrecht), Richtung nach außen in N (Welt);
  // Infinity außerhalb seiner Höhe. Überdecken sich zwei Streifen in der Höhe (Saum mit Innenkante), gilt der kleinere
  // Wert (der Punkt liegt dann in der äußeren Fläche, wenn er in einer von beiden liegt).
  const L = V(), N = V(), RP = { rx: 0, rz: 0, z: 0, falten: 0 };
  // NEIG: Neigungsfaktor der Fläche an der nächsten Stelle (stosseGewand verlangt so viel mehr waagrechten Abstand).
  // Knapp unter dem Saum (bis zum geforderten Abstand) zählt die Saumkante: waagrechter und senkrechter Abstand zusammen.
  let NEIG = 1;
  function gewandAbstand(p) {
    NEIG = 1;
    if (!quer) return gewandEllipse(p);
    L.copy(p).applyMatrix4(BI);
    let d = Infinity, nx = 0, nz = 0, unten = Infinity;
    const rad = Math.sqrt(L.x * L.x + L.z * L.z);
    for (let i = 0; i < GR - 1; i++) {
      const lo = Math.min(GY[i], GY[i + 1]);
      if (lo < unten) unten = lo;
      if (L.y < lo || L.y > Math.max(GY[i], GY[i + 1]) || GY[i] === GY[i + 1]) continue;
      // (weit außerhalb: untere Schranke des Abstands genügt, waagrecht von der Achse weg)
      if (rad > SR[i] + 0.12) { const w = rad - SR[i]; if (w < d) { d = w; nx = L.x / rad; nz = L.z / rad; NEIG = 1; } continue; }
      const w = streifen(i, L.y, L.x, L.z);
      if (w < d) { d = w; nx = QN[0]; nz = QN[1]; NEIG = QN[2]; }
    }
    // Am Saum (umgeschlagene Kante mit Ecken) und darunter gilt der echte Abstand zu den Dreiecken der untersten Streifen:
    // Dort ist der waagrechte Abstand samt Neigung zu groß (Ecke der Kante), und unter dem Saum gibt es keinen Schnitt
    // (knapp unter dem Saum und waagrecht innerhalb seines Umrisses: unter das Gewand geschlagen; das zählt als innen, und
    // der Punkt rückt waagrecht hinaus; auch genau in Höhe der Saumkante, wo die Messung schon im Schnitt liegt)
    if (d === Infinity && unten < Infinity && L.y <= unten + 1e-4 && L.y > unten - 2 * gS) {
      for (let i = 0; i < GR - 1; i++) {
        if (Math.min(GY[i], GY[i + 1]) !== unten || GY[i] === GY[i + 1]) continue;
        const w = streifen(i, unten, L.x, L.z);
        if (w < 0) { NEIG = 1; N.set(QN[0], 0, QN[1]).transformDirection(brust.matrixWorld); return w - (unten - L.y); }
        break;
      }
    }
    if (unten < Infinity && L.y > unten - 2 * gS && L.y < saumOben + 2 * gS && (d === Infinity || d >= 0)) {
      const d3 = saum3D(L, 0, saumBis);
      if (d3 < (d === Infinity ? 2 * gS : d / NEIG)) {
        NEIG = 1;
        N.copy(S3).transformDirection(brust.matrixWorld);
        return d3;
      }
    }
    if (d === Infinity) return Infinity;
    // (beim letzten Eckenlauf genau: Abstand zu den Dreiecken der Streifen in der Nähe, wo der Punkt außen und nahe liegt;
    // unter starker Scherung, etwa mit dem Oberschenkel waagrecht im Sattel, ist die Fläche nicht eben genug für die Neigung)
    if (genau && d >= 0 && d / NEIG < 0.05) {
      let i0 = GR, i1 = 0;
      for (let i = 0; i < GR - 1; i++) if (Math.max(GY[i], GY[i + 1]) > L.y - 0.05 && Math.min(GY[i], GY[i + 1]) < L.y + 0.05) { i0 = Math.min(i0, i); i1 = i + 1; }
      if (i1 > i0) {
        const d3 = saum3D(L, i0, i1);
        if (d3 < d / NEIG) { NEIG = 1; N.copy(S3).transformDirection(brust.matrixWorld); return d3; }
      }
    }
    N.set(nx, 0, nz).transformDirection(brust.matrixWorld);
    return d;
  }
  let genau = false;
  // kürzester Abstand (Raum des Netzes) zu den Dreiecken der Streifen am Saum (bis 4 cm über dem tiefsten Ring);
  // Richtung vom nächsten Punkt weg in S3
  const S3 = V(), S3P = V(), S3Q = V();
  let saumOben = -Infinity, saumBis = 0;
  function saumGrenzen() {
    let unten = Infinity;
    for (let i = 0; i < GR; i++) unten = Math.min(unten, GY[i]);
    saumBis = 0; saumOben = -Infinity;
    for (let i = 0; i < GR - 1; i++) { if (Math.max(GY[i], GY[i + 1]) < unten + 0.04) { saumBis = i + 1; saumOben = Math.max(saumOben, GY[i], GY[i + 1]); } else break; }
  }
  function saum3D(Lp, iA, iB) {
    let best = Infinity;
    S3P.copy(Lp);
    const px = Lp.x, py = Lp.y, pz = Lp.z;
    for (let i = iA; i < iB; i++) {
      const y0 = GY[i], y1 = GY[i + 1];
      for (let j = 0; j < GS - 1; j++) {
        const o = (i * (GS - 1) + j) * 6;
        const ex = Math.max(QB[o] - px, 0, px - QB[o + 3]), ey = Math.max(QB[o + 1] - py, 0, py - QB[o + 4]), ez = Math.max(QB[o + 2] - pz, 0, pz - QB[o + 5]);
        if (ex * ex + ey * ey + ez * ez >= best) continue;
        const a = i * GS + j, b = (i + 1) * GS + j, c = i * GS + j + 1, dd = (i + 1) * GS + j + 1;
        naechster(S3P, GX[a], y0, GZ[a], GX[b], y1, GZ[b], GX[c], y0, GZ[c], S3Q);
        let e = S3P.distanceToSquared(S3Q);
        if (e < best) { best = e; S3.subVectors(S3P, S3Q); }
        naechster(S3P, GX[b], y1, GZ[b], GX[dd], y1, GZ[dd], GX[c], y0, GZ[c], S3Q);
        e = S3P.distanceToSquared(S3Q);
        if (e < best) { best = e; S3.subVectors(S3P, S3Q); }
      }
    }
    const d = Math.sqrt(best);
    if (d > 1e-7) S3.multiplyScalar(1 / d); else S3.set(0, -1, 0);
    return d;
  }
  function gewandEllipse(p) {
    if (!gew) return Infinity;
    const e = eintrag(brust);
    if (!e) return Infinity;
    const u = e.u;
    L.copy(p).applyMatrix4(BI);
    let x = L.x, y = L.y, z = L.z;
    // Drehung des Rumpfs (stoffRumpf) zurücknehmen
    const R = u.uStoffR.value, kd = glatt(R.y, R.z, y), dreh = R.x * kd;
    if (kd > 0) { const c = Math.cos(dreh), s = Math.sin(dreh), xx = c * x - s * z, zz = s * x + c * z; x = xx; z = zz; y -= R.w * kd; }
    if (!profilBei(gew.ringe, y, RP)) return Infinity;
    const FZ = gew.faltenZahl || 9;
    // Verschiebung mit den Beinen zurücknehmen (Fixpunkt über die Stelle des Gewands unter dem Punkt)
    let dx = 0, dz = 0;
    for (let it = 0; it < 3; it++) {
      const ax = x - dx, az = z - dz - RP.z, pa = Math.atan2(ax / RP.rx, az / RP.rz), fa = 1 + RP.falten * Math.sin(pa * FZ);
      versatz(u, Math.sin(pa) * RP.rx * fa, y, RP.z + Math.cos(pa) * RP.rz * fa);
      if (Math.abs(D[0] - dx) + Math.abs(D[1] - dz) < 1e-5) { dx = D[0]; dz = D[1]; break; }
      dx = D[0]; dz = D[1];
    }
    const ax = x - dx, az = z - dz - RP.z, pa = Math.atan2(ax / RP.rx, az / RP.rz), fa = 1 + RP.falten * Math.sin(pa * FZ);
    const A = RP.rx * fa, B = RP.rz * fa, f = Math.sqrt((ax / A) ** 2 + (az / B) ** 2) || 1e-9;
    const gx = ax / (A * A), gz = az / (B * B), gln = Math.sqrt(gx * gx + gz * gz) || 1e-9;
    // Richtung nach außen, wieder mit der Drehung des Rumpfs, in den Weltraum
    let nx = gx / gln, nz = gz / gln;
    if (kd > 0) { const c = Math.cos(dreh), s = Math.sin(dreh), xx = c * nx + s * nz, zz = -s * nx + c * nz; nx = xx; nz = zz; }
    N.set(nx, 0, nz).transformDirection(brust.matrixWorld);
    return ((f - 1) * f) / gln;
  }
  function stosseGewand(p, abstand) {
    const d = gewandAbstand(p), soll = abstand * NEIG;
    if (!(d < soll)) return 0;
    p.addScaledVector(N, soll - d);
    return soll - d;
  }
  // Mantel über dem Gewand: mit Obergewand dessen Stärke dazu, in Höhe der Taille der Gürtel
  // (Mega-Auftrag N3: über der Albe mit der Stola des Pfarrers hält die Kasel mehr Abstand (CONFIG.figurdetail.tuch.
  // stolaAbstand); die Albe bewegt sich im Stehen mit dem Gewicht von Bein zu Bein, die Kasel folgt mit Verzögerung)
  const stola = figur.person && figur.person.stola ? C.stolaAbstand : 0;
  function mantelAbstand(p) {
    let a = gS + (obergewand ? gS : 0) + stola;
    if (brust) { L.copy(p).applyMatrix4(BI); if (L.y > taille[0] && L.y < taille[1]) a += 0.006 * H; }
    return a;
  }
  // Bahnen des Obergewands als Hindernis für den Mantel: Dreiecke der gezeichneten Bahnen (Welt), Normale aus der
  // Drehrichtung der Dreiecke (in Ruhe nach außen)
  // Raster der Bahndreiecke (Weltraum, dichtes Gitter über dem Kasten aller Bahnen), neu gebaut, sobald sich eine Bahn
  // geändert hat (merkeDreiecke): je Zelle die Nummern der Dreiecke, deren Kasten sie berührt
  const BZ = 0.05;
  let bRasterAlt = true, bStempel = 1, bN = [0, 0, 0], bO = [0, 0, 0], bStart = new Int32Array(0), bIds = new Int32Array(0);
  const bG = [], bT = [];
  function baueBahnRaster() {
    bRasterAlt = false;
    bG.length = 0; bT.length = 0;
    let x0 = Infinity, y0 = Infinity, z0 = Infinity, x1 = -Infinity, y1 = -Infinity, z1 = -Infinity;
    for (const g of gitter) {
      if (g.art !== 'bahn' || !g.welt || !g.triBox) continue;
      const B = g.box;
      x0 = Math.min(x0, B[0]); y0 = Math.min(y0, B[1]); z0 = Math.min(z0, B[2]); x1 = Math.max(x1, B[3]); y1 = Math.max(y1, B[4]); z1 = Math.max(z1, B[5]);
      const nt = g.dreieckeLokal.length / 3;
      if (!g.stempel || g.stempel.length !== nt) g.stempel = new Uint32Array(nt);
      for (let t = 0; t < nt; t++) { bG.push(g); bT.push(t); }
    }
    if (!bG.length) { bN = [0, 0, 0]; return; }
    bO = [x0, y0, z0];
    bN = [Math.max(1, Math.ceil((x1 - x0) / BZ) + 1), Math.max(1, Math.ceil((y1 - y0) / BZ) + 1), Math.max(1, Math.ceil((z1 - z0) / BZ) + 1)];
    const zellen = bN[0] * bN[1] * bN[2];
    if (bStart.length < zellen + 1) bStart = new Int32Array(zellen + 1); else bStart.fill(0, 0, zellen + 1);
    // (zwei Läufe: zählen, dann eintragen)
    const zelleVon = (g, t, f) => {
      const TB = g.triBox, o = t * 6;
      const i0 = Math.floor((TB[o] - x0) / BZ), i1 = Math.floor((TB[o + 3] - x0) / BZ), j0 = Math.floor((TB[o + 1] - y0) / BZ), j1 = Math.floor((TB[o + 4] - y0) / BZ), k0 = Math.floor((TB[o + 2] - z0) / BZ), k1 = Math.floor((TB[o + 5] - z0) / BZ);
      for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++) for (let k = k0; k <= k1; k++) f((i * bN[1] + j) * bN[2] + k);
    };
    for (let n = 0; n < bG.length; n++) zelleVon(bG[n], bT[n], (c) => { bStart[c + 1]++; });
    for (let c = 0; c < zellen; c++) bStart[c + 1] += bStart[c];
    if (bIds.length < bStart[zellen]) bIds = new Int32Array(bStart[zellen] * 2);
    const fuell = new Int32Array(zellen);
    for (let n = 0; n < bG.length; n++) zelleVon(bG[n], bT[n], (c) => { bIds[bStart[c] + fuell[c]++] = n; });
  }
  const QP = V(), BA = V(), CA = V(), NN = V(), SU = V();
  function stosseBahnen(p, abstand, nur = null, radial = false) {
    if (bRasterAlt) baueBahnRaster();
    // (alle Dreiecke in der Nähe, deren Abstand fehlt, zusammen: Zeigen ihre Richtungen gegeneinander, steckt der Punkt in
    // einer Falte der Bahn; dann weicht er waagrecht von der Körperachse weg nach außen aus, statt zwischen den beiden
    // Seiten der Falte hin- und herzuspringen)
    let tief = 0, summe = 0;
    SU.set(0, 0, 0);
    if (!bG.length) return 0;
    const r = abstand * 1.6, st = ++bStempel;
    const ia = Math.max(0, Math.floor((p.x - r - bO[0]) / BZ)), ib = Math.min(bN[0] - 1, Math.floor((p.x + r - bO[0]) / BZ));
    const ja = Math.max(0, Math.floor((p.y - r - bO[1]) / BZ)), jb = Math.min(bN[1] - 1, Math.floor((p.y + r - bO[1]) / BZ));
    const ka = Math.max(0, Math.floor((p.z - r - bO[2]) / BZ)), kb = Math.min(bN[2] - 1, Math.floor((p.z + r - bO[2]) / BZ));
    for (let ci = ia; ci <= ib; ci++) for (let cj = ja; cj <= jb; cj++) for (let ck = ka; ck <= kb; ck++) {
      const c = (ci * bN[1] + cj) * bN[2] + ck;
      for (let q = bStart[c], qe = bStart[c + 1]; q < qe; q++) {
        const nr = bIds[q], g = bG[nr], t = bT[nr];
        if (nur && g !== nur) continue;
        if (g.stempel[t] === st) continue;
        g.stempel[t] = st;
        const W = g.welt, Dl = g.dreieckeLokal, TB = g.triBox, o = t * 6;
        if (p.x < TB[o] - abstand || p.x > TB[o + 3] + abstand || p.y < TB[o + 1] - abstand || p.y > TB[o + 4] + abstand || p.z < TB[o + 2] - abstand || p.z > TB[o + 5] + abstand) continue;
        const a = Dl[t * 3] * 3, b = Dl[t * 3 + 1] * 3, c = Dl[t * 3 + 2] * 3;
        naechster(p, W[a], W[a + 1], W[a + 2], W[b], W[b + 1], W[b + 2], W[c], W[c + 1], W[c + 2], QP);
        BA.set(W[b] - W[a], W[b + 1] - W[a + 1], W[b + 2] - W[a + 2]); CA.set(W[c] - W[a], W[c + 1] - W[a + 1], W[c + 2] - W[a + 2]);
        NN.crossVectors(BA, CA);
        const nl = NN.length();
        if (nl < 1e-9) continue;
        NN.multiplyScalar(g.triSeite[t] / nl);
        const ex = p.x - QP.x, ey = p.y - QP.y, ez = p.z - QP.z, s = ex * NN.x + ey * NN.y + ez * NN.z;
        if (s < abstand && ex * ex + ey * ey + ez * ez < (abstand * 1.6) ** 2) { SU.addScaledVector(NN, abstand - s); summe += abstand - s; tief = Math.max(tief, abstand - s); }
      }
    }
    if (tief <= 0) return 0;
    const sl = SU.length();
    if (sl > 0.5 * summe && !radial) p.addScaledVector(SU, tief / sl);
    else {
      L.copy(p).applyMatrix4(BI);
      const lx = L.x, lz = L.z, ll = Math.sqrt(lx * lx + lz * lz) || 1;
      SU.set(lx / ll, 0, lz / ll).transformDirection(brust.matrixWorld);
      p.addScaledVector(SU, tief + abstand);
    }
    return tief;
  }
  // nächster Punkt auf einem Dreieck (nach Ericson, Real-Time Collision Detection 5.1.5)
  function naechster(p, ax, ay, az, bx, by, bz, cx, cy, cz, aus) {
    const abx = bx - ax, aby = by - ay, abz = bz - az, acx = cx - ax, acy = cy - ay, acz = cz - az, apx = p.x - ax, apy = p.y - ay, apz = p.z - az;
    const d1 = abx * apx + aby * apy + abz * apz, d2 = acx * apx + acy * apy + acz * apz;
    if (d1 <= 0 && d2 <= 0) return aus.set(ax, ay, az);
    const bpx = p.x - bx, bpy = p.y - by, bpz = p.z - bz, d3 = abx * bpx + aby * bpy + abz * bpz, d4 = acx * bpx + acy * bpy + acz * bpz;
    if (d3 >= 0 && d4 <= d3) return aus.set(bx, by, bz);
    const vc = d1 * d4 - d3 * d2;
    if (vc <= 0 && d1 >= 0 && d3 <= 0) { const v = d1 / (d1 - d3); return aus.set(ax + abx * v, ay + aby * v, az + abz * v); }
    const cpx = p.x - cx, cpy = p.y - cy, cpz = p.z - cz, d5 = abx * cpx + aby * cpy + abz * cpz, d6 = acx * cpx + acy * cpy + acz * cpz;
    if (d6 >= 0 && d5 <= d6) return aus.set(cx, cy, cz);
    const vb = d5 * d2 - d1 * d6;
    if (vb <= 0 && d2 >= 0 && d6 <= 0) { const w = d2 / (d2 - d6); return aus.set(ax + acx * w, ay + acy * w, az + acz * w); }
    const va = d3 * d6 - d5 * d4;
    if (va <= 0 && d4 - d3 >= 0 && d5 - d6 >= 0) { const w = (d4 - d3) / ((d4 - d3) + (d5 - d6)); return aus.set(bx + (cx - bx) * w, by + (cy - by) * w, bz + (cz - bz) * w); }
    const den = 1 / (va + vb + vc), v = vb * den, w = vc * den;
    return aus.set(ax + abx * v + acx * w, ay + aby * v + acy * w, az + abz * v + acz * w);
  }
  // seite (Rock): ±1 schiebt zur Seite des Pferdes hinaus (auf gleicher Höhe), 0 senkrecht zur Ellipse
  function stossePferd(p, seite = 0) {
    let tief = 0;
    // im Raum des Pferderumpfs: Querschnitt (Ellipse) an der Stelle z, oben mit dem Sattel
    T2.copy(p).applyMatrix4(INV);
    const k = pferd.massstab, zz = T2.z / k;
    if (zz > -0.84 && zz < 0.84) {
      const q = pferd.rumpfBei(zz), sattel = zz > -0.42 && zz < 0.3 ? C.sattelHoehe : 0, rand = nurKoerper ? 0 : C.abstandPferd + C.zuschlagPferd;
      const cy = q.y * k, rx = q.rx * k + rand, ry = q.ry * k + rand + (T2.y > cy ? sattel : 0), dx = T2.x / rx, dy = (T2.y - cy) / ry, e = dx * dx + dy * dy;
      if (e < 1) {
        tief = (1 - Math.sqrt(e)) * Math.min(rx, ry);
        if (seite) {
          const sx = Math.abs(T2.x) > 0.02 ? Math.sign(T2.x) : seite;
          T2.x = sx * rx * Math.sqrt(Math.max(0, 1 - dy * dy));
        } else {
          const s = 1 / Math.sqrt(e || 1e-6);
          T2.x *= s; T2.y = cy + (T2.y - cy) * s;
        }
        p.copy(T2.applyMatrix4(pferd.rumpf.matrixWorld));
      }
    }
    // Vorder- und Hinterzwiesel (pferdmodell.js): Ellipsoide, gedreht um die Querachse, mit Abstand
    for (const zw of ZWIESEL) {
      T2.copy(p).applyMatrix4(INV);
      const rand = nurKoerper ? 0 : C.abstandPferd + C.zuschlagPferd, cy = zw.y * k, cz = zw.z * k, c = Math.cos(-zw.dreh), s = Math.sin(-zw.dreh);
      const ly = T2.y - cy, lz = T2.z - cz, ry = c * ly - s * lz, rz2 = s * ly + c * lz;
      const A = zw.rx * k * (ry < 0 ? zw.unten : 1) + rand, B = zw.ry * k + rand, Cz = zw.rz * k + rand;
      const e = (T2.x / A) ** 2 + (ry / B) ** 2 + (rz2 / Cz) ** 2;
      if (e < 1) {
        const f = 1 / Math.sqrt(e || 1e-6), nx = T2.x * f, ny = ry * f, nz = rz2 * f;
        tief = Math.max(tief, (1 - Math.sqrt(e)) * Math.min(A, B, Cz));
        T2.set(nx, cy + c * ny + s * nz, cz - s * ny + c * nz);
        p.copy(T2.applyMatrix4(pferd.rumpf.matrixWorld));
      }
    }
    return tief;
  }
  // Schiebt einen Punkt aus Pferd, Körper, Gewand, (Mantel:) Bahnen und Boden; gibt die Eindringtiefe zurück (wo: zuletzt
  // betroffener Körper, für Tests). Der Rocksaum des Gewands (ohne Obergewand) stößt wie bisher nur an das Pferd.
  let wo = '', zuschlag = 0, runden = 4, nurKoerper = false;
  let unruhig = false;
  function stosse(p, g, boden, seite = 0) {
    let tief = 0;
    const art = g.art;
    unruhig = true;
    // (bis zu vier Durchgänge, solange noch etwas verschoben wird: zwischen zwei Körpern eingeklemmt braucht ein Punkt
    // mehrere; die meisten berühren nichts und sind nach einem fertig)
    for (let r = 0; r < runden; r++) {
      let t = 0, x;
      // (Boden zuerst: Liegen Saum der Bahn und Mantel in der Hocke auf dem Boden, hat der Abstand der Schichten das
      // letzte Wort; ein Punkt knapp unter dem Boden ist nicht zu sehen)
      if (p.y < boden) { x = boden - p.y; p.y = boden; if (x > t) { t = x; wo = 'boden'; } }
      if (pferd) { x = stossePferd(p, seite); if (x > t) { t = x; wo = 'pferd'; } }
      if (art !== 'saum') {
        // (die Prüfung nach F6 betrifft Beine, Rumpf und Pferd; Arme und Waffen nicht)
        x = stosseKapseln(p, nurKoerper ? 0 : gS + zuschlag, nurKoerper ? BEIN | PFERD : maske(g), art === 'mantel'); if (x > t) { t = x; wo = 'koerper'; }
        x = stosseGewand(p, nurKoerper ? 0 : (art === 'mantel' ? mantelAbstand(p) : gS) + zuschlag); if (x > t) { t = x; wo = 'gewand'; }
        // (nach drei Runden ohne Ruhe weicht der Mantel waagrecht nach außen aus: Das endet sicher)
        if (art === 'mantel' && !nurKoerper) { x = stosseBahnen(p, gS + zuschlag, null, runden > 4 && r >= 3); if (x > t) { t = x; wo = 'bahn'; } }
        // (äußere Bahn über der inneren am Überlapp des Schlitzes, Abstand der Stoffdicke)
        else if (art === 'bahn' && !g.innen && innenBahn) { x = stosseBahnen(p, 0.003, innenBahn); if (x > t) { t = x; wo = 'bahn'; } }
        if (art === 'bahn' && brust && !nurKoerper) { x = stosseWaffeInnen(p, gS + 0.003 + zuschlag); if (x > t) { t = x; wo = 'waffe'; } }
      }
      tief = Math.max(tief, t);
      if (t <= 1e-5) { unruhig = false; break; }
    }
    return tief;
  }

  // ---- Teilschritt ----
  const W = V(), Q = V(), wind = V();
  let zeit = 0, akku = 0;
  const INV2 = new THREE.Matrix4(), L2 = V();
  // anteil: wie weit die befestigten Punkte in diesem Teilschritt von der Lage beim letzten Bild (g.vorher) zur
  // jetzigen Lage des Ankers vorrücken (1 = ganz)
  function teilschritt(g, h, lage, anteil) {
    const { P, A, R, n, fest, nx } = g, Dm = C.daempfung, saum = g.art === 'saum', rock = g.art !== 'mantel', zieh = C.luftwiderstand * (rock ? C.saumLuft : 1);
    if (saum) INV2.copy(g.anker.matrixWorld).invert();
    // feste Punkte: am Anker (zwischen der Lage beim letzten Bild und der jetzigen)
    for (let k = 0; k < fest * nx; k++) {
      T.set(R[k * 3], R[k * 3 + 1], R[k * 3 + 2]); T2.copy(T).applyMatrix4(g.vorher); T.applyMatrix4(g.anker.matrixWorld); T2.lerp(T, anteil);
      A[k * 3] = P[k * 3]; A[k * 3 + 1] = P[k * 3 + 1]; A[k * 3 + 2] = P[k * 3 + 2];
      P[k * 3] = T2.x; P[k * 3 + 1] = T2.y; P[k * 3 + 2] = T2.z;
    }
    // freie Punkte: Verlet mit Schwerkraft und Luftwiderstand gegen die bewegte Luft (Wind mit Böen)
    const vMax = C.windRelativMax;
    for (let k = fest * nx; k < n; k++) {
      const i = k % nx, x = P[k * 3], y = P[k * 3 + 1], z = P[k * 3 + 2];
      let vx = (x - A[k * 3]) / h, vy = (y - A[k * 3 + 1]) / h, vz = (z - A[k * 3 + 2]) / h;
      const boe = 0.65 + 0.25 * Math.sin(zeit * 1.7 + i * 0.5) + 0.18 * Math.sin(zeit * 4.3 + i * 1.3 + (k / nx) * 0.7);
      let rx = vx - wind.x * boe, ry = vy - wind.y * boe, rz = vz - wind.z * boe;
      const rl = hyp3(rx, ry, rz);
      if (rl > vMax) { const s = vMax / rl; rx *= s; ry *= s; rz *= s; }
      vx = vx * (1 - Dm) - zieh * rx * h; vy = vy * (1 - Dm) - zieh * ry * h - 9.81 * h; vz = vz * (1 - Dm) - zieh * rz * h;
      A[k * 3] = x; A[k * 3 + 1] = y; A[k * 3 + 2] = z;
      P[k * 3] = x + vx * h; P[k * 3 + 1] = y + vy * h; P[k * 3 + 2] = z + vz * h;
    }
    // Federn und Kollision
    const boden = lage.boden;
    for (let it = 0; it < C.iterationen; it++) {
      for (const [a, b, l, s, zug0, schlitz, laengs] of g.federn) {
        if (schlitz && g.offen) continue;
        const ax = P[a * 3], ay = P[a * 3 + 1], az = P[a * 3 + 2], dx = P[b * 3] - ax, dy = P[b * 3 + 1] - ay, dz = P[b * 3 + 2] - az;
        const d = hyp3(dx, dy, dz) || 1e-9;
        if (zug0 && d < l) continue;
        // (im Sattel gibt die Längsbiegung gegen Stauchung weitgehend nach: Der Mantel fällt über die Kruppe, bleibt aber
        // so steif, dass ihn ein leichter Wind nicht als Platte auf die Kruppe legt)
        const f = ((d - l) / d) * 0.5 * s * C.steifigkeit * (laengs && g.sattel && d < l ? C.sattelBiegung : 1);
        const fa = a < fest * nx ? 0 : b < fest * nx ? 2 : 1, fb = b < fest * nx ? 0 : a < fest * nx ? 2 : 1;
        P[a * 3] += dx * f * fa; P[a * 3 + 1] += dy * f * fa; P[a * 3 + 2] += dz * f * fa;
        P[b * 3] -= dx * f * fb; P[b * 3 + 1] -= dy * f * fb; P[b * 3 + 2] -= dz * f * fb;
      }
      for (let k = fest * nx; k < n; k++) {
        Q.set(P[k * 3], P[k * 3 + 1], P[k * 3 + 2]);
        // Rocksaum des Gewands: nie enger als in Ruhe (vor der Kollision, damit diese das letzte Wort hat)
        if (saum) {
          L2.copy(Q).applyMatrix4(INV2);
          const cx = g.quelle.ringe[0].x || 0, cz = g.quelle.ringe[0].z || 0, rr = hyp(R[k * 3] - cx, R[k * 3 + 2] - cz) - C.saumEnger * H, r = hyp(L2.x - cx, L2.z - cz);
          if (r < rr && r > 1e-6) { L2.x = cx + (L2.x - cx) * (rr / r); L2.z = cz + (L2.z - cz) * (rr / r); Q.copy(L2.applyMatrix4(g.anker.matrixWorld)); }
        }
        stosse(Q, g, boden, g.art === 'mantel' ? 0 : g.seite[k % nx]);
        P[k * 3] = Q.x; P[k * 3 + 1] = Q.y; P[k * 3 + 2] = Q.z;
      }
    }
  }

  // ---- sichtbares Netz: Ecken folgen dem Gitter (bilinear), die Falten der Ruheform bleiben ----
  // Dynamische Falten: Ist das Gitter örtlich quer oder längs gestaucht (Kante kürzer als in Ruhe), wirft das Netz
  // dort Falten, deren Tiefe die verlorene Länge als Bogenlänge zurückgibt; ungestaucht bleibt das Tuch glatt. Die
  // Falten wölben nur nach außen. Danach die Nachkorrektur (Mega-Auftrag 3.2): jede Ecke auf Abstand zu den Körpern.
  const INVZ = new THREE.Matrix4();   // (eigene Matrix: INV hält beim Rechnen den Pferderumpf)
  function faltenTiefe(stauchung, ruhe, je) {
    const st = Math.max(C.falten.stauchungMin, stauchung);
    return st >= 0.999 ? 0 : Math.min(C.falten.hoechst * H, (ruhe * st / je / Math.PI) * Math.sqrt(1 / st - 1));
  }
  function zeichne(g, lage) {
    const geo = g.anker.geometry, pos = geo.attributes.position, z = g.ziel, nx = g.nx, ny = g.ny, mp = g.map;
    g.anker.updateWorldMatrix(true, false);
    const MW = g.anker.matrixWorld;
    INVZ.copy(MW).invert();
    const q = g.quelle, ru = z.ruhe, cx = q.ringe[0].x || 0, cz = q.ringe[0].z || 0;
    const { G, SQ, SL, RQ, RL, spalten } = g, F = C.falten;
    for (let k = 0; k < g.n; k++) { L.set(g.P[k * 3], g.P[k * 3 + 1], g.P[k * 3 + 2]).applyMatrix4(INVZ); G[k * 3] = L.x; G[k * 3 + 1] = L.y; G[k * 3 + 2] = L.z; }
    const kante = (a, b) => hyp3(G[a * 3] - G[b * 3], G[a * 3 + 1] - G[b * 3 + 1], G[a * 3 + 2] - G[b * 3 + 2]);
    for (let j = 0; j < ny; j++) for (let i = 0; i < spalten; i++) SQ[j * spalten + i] = Math.min(1, kante(j * nx + i, j * nx + (i + 1) % nx) / (RQ[j * spalten + i] || 1e-6));
    for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx; i++) SL[j * nx + i] = Math.min(1, kante(j * nx + i, (j + 1) * nx + i) / (RL[j * nx + i] || 1e-6));
    const rock = g.art !== 'mantel', welt = g.art !== 'saum' ? g.welt || (g.welt = new Float32Array(z.anzahl * 3)) : null;
    for (let k = 0; k < z.anzahl; k++) {
      const ox = ru[k * 3], oy = ru[k * 3 + 1], oz = ru[k * 3 + 2];
      const ia = mp.ia[k], i1 = mp.i1[k], j0 = mp.j0[k], fu = mp.fu[k], fv = mp.fv[k];
      const w00 = (1 - fu) * (1 - fv), w10 = fu * (1 - fv), w01 = (1 - fu) * fv, w11 = fu * fv;
      const k00 = (j0 * nx + ia) * 3, k10 = (j0 * nx + i1) * 3, k01 = ((j0 + 1) * nx + ia) * 3, k11 = ((j0 + 1) * nx + i1) * 3;
      const px = g.P[k00] * w00 + g.P[k10] * w10 + g.P[k01] * w01 + g.P[k11] * w11;
      const py = g.P[k00 + 1] * w00 + g.P[k10 + 1] * w10 + g.P[k01 + 1] * w01 + g.P[k11 + 1] * w11;
      const pz = g.P[k00 + 2] * w00 + g.P[k10 + 2] * w10 + g.P[k01 + 2] * w01 + g.P[k11 + 2] * w11;
      const rx = g.R[k00] * w00 + g.R[k10] * w10 + g.R[k01] * w01 + g.R[k11] * w11;
      const ry = g.R[k00 + 1] * w00 + g.R[k10 + 1] * w10 + g.R[k01 + 1] * w01 + g.R[k11 + 1] * w11;
      const rz = g.R[k00 + 2] * w00 + g.R[k10 + 2] * w10 + g.R[k01 + 2] * w01 + g.R[k11 + 2] * w11;
      // Gitterlage in den Raum des Netzes, dazu die feine Form der Ruhelage (Abstand zur Gitterfläche in Ruhe)
      L.set(px, py, pz).applyMatrix4(INVZ);
      let x = L.x + (ox - rx), y = L.y + (oy - ry), zz = L.z + (oz - rz);
      // dynamische Falten (quer: Wellen um den Körper; längs: Wellen von oben nach unten), nach außen
      const sp = Math.min(ia, spalten - 1);
      const tq = faltenTiefe(mische(SQ[j0 * spalten + sp], SQ[(j0 + 1) * spalten + sp], fv), mische(RQ[j0 * spalten + sp], RQ[(j0 + 1) * spalten + sp], fv), F.jeKante);
      const tl = faltenTiefe(mische(SL[j0 * nx + ia], SL[j0 * nx + i1], fu), mische(RL[j0 * nx + ia], RL[j0 * nx + i1], fu), F.jeKante);
      const falte = tq * 0.5 * (1 - Math.cos(PI2 * F.jeKante * mp.u[k])) + tl * 0.5 * (1 - Math.cos(PI2 * F.jeKante * mp.v[k]));
      if (falte !== 0) { const ax = x - cx, az = zz - cz, al = hyp(ax, az) || 1; x += (ax / al) * falte; zz += (az / al) * falte; }
      // Nachkorrektur: die gezeichnete Ecke auf Abstand zu allem darunter
      W.set(x, y, zz).applyMatrix4(MW);
      if (werte.ersterLauf && stosse(W, g, lage.boden, rock ? g.seite[Math.min(ia, nx - 1)] : 0) > 0) {
        zustand.nachkorrektur++;
        T3.copy(W).applyMatrix4(INVZ); x = T3.x; y = T3.y; zz = T3.z;
      }
      if (!Number.isFinite(x + y + zz)) { zustand.ungueltig = (zustand.ungueltig || 0) + 1; x = pos.getX(z.start + k); y = pos.getY(z.start + k); zz = pos.getZ(z.start + k); W.set(x, y, zz).applyMatrix4(MW); }
      if (welt) { welt[k * 3] = W.x; welt[k * 3 + 1] = W.y; welt[k * 3 + 2] = W.z; }
      pos.setXYZ(z.start + k, x, y, zz);
    }
    // (beim Reiten, Auf- und Absteigen nur die Eckenkorrektur gegen glatte Körper: Dort widersprechen sich Pferd, Sattel,
    // Beine und der Rock des Gewands an den Knien so dicht, dass die Schritte gegen Kanten und Flächen den Stoff
    // zerknitterten; stattdessen hält das Pferdemodell dort mehr Abstand)
    // Beim Reiten, Auf- und Absteigen: Ecken gegen das genaue Netz des Pferdes, der Mantel mit Kanten und Flächen gegen
    // die Gürtelwaffen (Mega-Auftrag 3.5: die Scheide trat im Galopp zwischen den Ecken durch den Mantel), danach Kästen
    // und Dreiecke auf diesen Stand (Mantel und Gürtelwaffen prüfen gegen die Bahnen)
    if (welt && lage.amPferd) {
      if (pferd && g.art !== 'mantel') pferdNetzSchritt(g, pos, INVZ);
      merkeDreiecke(g);
      if (g.art === 'mantel') {
        kapselKanten(g, pos, INVZ, WAFFE);
        if (kapselFlaechen(g, WAFFE)) schreibeWelt(g, pos, INVZ);
        merkeDreiecke(g);
      }
    }
    // (eine Runde der Schritte gegen Kanten und Flächen; danach hält der Schlusslauf jede Ecke auf Abstand)
    // (Stufe „niedrig“: nur der Mantel gegen die Arme, Mega-Auftrag 3.1 „Arme gehen durch den Mantel“)
    if (welt && !lage.amPferd && werte.dreiecke === 'arme' && g.art === 'mantel') {
      kapselKanten(g, pos, INVZ, ARM);
      merkeDreiecke(g);
      if (kapselFlaechen(g, ARM)) { schreibeWelt(g, pos, INVZ); merkeDreiecke(g); }
    }
    if (welt && !lage.amPferd && werte.dreiecke === true) {
      if (g.art === 'bahn' && quer) kantenSchritt(g, pos, INVZ);
      kapselKanten(g, pos, INVZ);
      if (pferd) pferdNetzSchritt(g, pos, INVZ);
      merkeDreiecke(g);
      if (kapselFlaechen(g)) { schreibeWelt(g, pos, INVZ); merkeDreiecke(g); }
      if (g.art === 'bahn' && quer && gewandUnterBahn(g, pos, INVZ)) merkeDreiecke(g);
      if (pferd && pferdUnterStoff(g)) { schreibeWelt(g, pos, INVZ); merkeDreiecke(g); }
    }
    // (zuletzt noch einmal jede Ecke auf Abstand: Die Schritte gegen Kanten und Flächen verschieben ganze Dreiecke und
    // können dabei einzelne Ecken an anderer Stelle in Gewand oder Bein drücken; das Maß des Auftrags gilt an den Ecken)
    if (welt) {
      let geaendert = false;
      // (mit kleinem Zuschlag: Der waagrechte Abstand samt Neigung schätzt den echten an Übergängen der Streifen etwas zu groß)
      zuschlag = C.zuschlagSchluss; runden = 10; genau = true;
      for (let k = 0; k < z.anzahl; k++) {
        W.set(welt[k * 3], welt[k * 3 + 1], welt[k * 3 + 2]);
        const tief = stosse(W, g, lage.boden, rock ? g.seite[Math.min(mp.ia[k], nx - 1)] : 0);
        // (ohne Ruhe oder am Pferd, eingeklemmt etwa zwischen Gewand und Pferd beim Aufsitzen: Das Gewand hat das letzte
        // Wort, denn ein Durchtritt des Kettenhemds wäre zu sehen, eine Ecke im Pferd kaum)
        let nach = (unruhig || (lage.amPferd && g.art !== 'mantel')) && stosseGewand(W, (g.art === 'mantel' ? mantelAbstand(W) : gS) + zuschlag) > 0;
        // (der Mantel am Pferd zuletzt außen über die Bahnen)
        if (lage.amPferd && g.art === 'mantel' && stosseBahnen(W, gS + zuschlag) > 0) nach = true;
        if (tief > 0 || nach) { welt[k * 3] = W.x; welt[k * 3 + 1] = W.y; welt[k * 3 + 2] = W.z; geaendert = true; }
      }
      zuschlag = 0; runden = 4; genau = false;
      if (geaendert) { schreibeWelt(g, pos, INVZ); merkeDreiecke(g); }
    }
    pos.needsUpdate = true;
    normalen(g, z.start, z.start + z.anzahl);
    geo.computeBoundingSphere();
  }
  // Flächenschritt: Punkte entlang jeder Kapselachse (fünf je Kapsel) gegen das Innere der Dreiecke des Netzes; liegt
  // eins näher als Halbmesser + gS, rückt es mit seinen drei Ecken von diesem Punkt weg (ein Ellbogen kann mitten in ein
  // großes Dreieck stoßen, ohne einer Ecke oder Kante nahe zu kommen)
  const FP = V(), FQ = V();
  function kapselFlaechen(g, nur = 0) {
    const W2 = g.welt, Dl = g.dreieckeLokal, TB = g.triBox, B = g.box;
    if (!Dl || !B) return false;
    let geaendert = false;
    const mk = nur || maske(g);
    for (let c = 0; c < zahlKapseln; c++) {
      const K = kapseln[c];
      if (!(K.art & mk)) continue;
      for (let q = 0; q <= 4; q++) {
        const t = q / 4, r = mische(K.ra, K.rb, t) + gS;
        FP.lerpVectors(K.a, K.b, t);
        if (FP.x < B[0] - r || FP.x > B[3] + r || FP.y < B[1] - r || FP.y > B[4] + r || FP.z < B[2] - r || FP.z > B[5] + r) continue;
        for (let n = 0, nt = Dl.length / 3; n < nt; n++) {
          const o = n * 6;
          if (FP.x < TB[o] - r || FP.x > TB[o + 3] + r || FP.y < TB[o + 1] - r || FP.y > TB[o + 4] + r || FP.z < TB[o + 2] - r || FP.z > TB[o + 5] + r) continue;
          const a = Dl[n * 3] * 3, b = Dl[n * 3 + 1] * 3, cc = Dl[n * 3 + 2] * 3;
          naechster(FP, W2[a], W2[a + 1], W2[a + 2], W2[b], W2[b + 1], W2[b + 2], W2[cc], W2[cc + 1], W2[cc + 2], FQ);
          const dx = FQ.x - FP.x, dy = FQ.y - FP.y, dz = FQ.z - FP.z, d = Math.sqrt(dx * dx + dy * dy + dz * dz);
          if (d >= r || d < 1e-6) continue;
          const m = (r - d) / d;
          for (const v of [a, b, cc]) { W2[v] += dx * m; W2[v + 1] += dy * m; W2[v + 2] += dz * m; }
          geaendert = true; zustand.nachkorrektur++;
        }
      }
    }
    return geaendert;
  }
  function schreibeWelt(g, pos, invz) {
    const z = g.ziel, W2 = g.welt;
    for (let k = 0; k < z.anzahl; k++) { T3.set(W2[k * 3], W2[k * 3 + 1], W2[k * 3 + 2]).applyMatrix4(invz); pos.setXYZ(z.start + k, T3.x, T3.y, T3.z); }
  }
  // Gegenschritt (Bahnen): Jede Ecke des Gewands darunter (wie gezeichnet, mit der Verschiebung des Shaders) bleibt um gS
  // unter dem nächsten Dreieck der Bahn, dessen Inneres über ihr liegt; sonst rückt das Dreieck mit seinen drei Ecken
  // nach außen. So tritt keine Faltenspitze oder Saumecke zwischen den Ecken der Bahn hindurch.
  const GW = V(), GQ = V();
  function gewandUnterBahn(g, pos, invz) {
    const B = g.box, z = g.ziel, M2 = brust.matrixWorld;
    if (!g.dreieckeLokal || !B) return false;
    let geaendert = false;
    for (let i = 0; i < GR; i++) for (let j = 0; j < GS - 1; j++) {
      GW.set(GX[i * GS + j], GY[i], GZ[i * GS + j]).applyMatrix4(M2);
      if (GW.x < B[0] - gS || GW.x > B[3] + gS || GW.y < B[1] - gS || GW.y > B[4] + gS || GW.z < B[2] - gS || GW.z > B[5] + gS) continue;
      if (punktUnter(g, GW, gS)) geaendert = true;
    }
    if (!geaendert) return false;
    schreibeWelt(g, pos, invz);
    return true;
  }
  // Punkt P (Welt) unter dem Stoff des Netzes g halten: nächstes Dreieck bis 5 cm, dessen Inneres über P liegt; liegt P
  // außen oder weniger als abstand darunter, rückt das Dreieck mit seinen Ecken nach außen
  function punktUnter(g, GW, abstand) {
    const W2 = g.welt, Dl = g.dreieckeLokal, TB = g.triBox;
    {
      let best = 0.05, bt = -1, bs = 0, nx = 0, ny = 0, nz = 0;
      for (let t = 0, nt = Dl.length / 3; t < nt; t++) {
        const o = t * 6;
        if (GW.x < TB[o] - 0.05 || GW.x > TB[o + 3] + 0.05 || GW.y < TB[o + 1] - 0.05 || GW.y > TB[o + 4] + 0.05 || GW.z < TB[o + 2] - 0.05 || GW.z > TB[o + 5] + 0.05) continue;
        const a = Dl[t * 3] * 3, b = Dl[t * 3 + 1] * 3, c = Dl[t * 3 + 2] * 3;
        naechster(GW, W2[a], W2[a + 1], W2[a + 2], W2[b], W2[b + 1], W2[b + 2], W2[c], W2[c + 1], W2[c + 2], GQ);
        const d = GW.distanceTo(GQ);
        if (d >= best) continue;
        BA.set(W2[b] - W2[a], W2[b + 1] - W2[a + 1], W2[b + 2] - W2[a + 2]); CA.set(W2[c] - W2[a], W2[c + 1] - W2[a + 1], W2[c + 2] - W2[a + 2]);
        NN.crossVectors(BA, CA);
        const nl = NN.length();
        if (nl < 1e-9) continue;
        NN.multiplyScalar(g.triSeite[t] / nl);
        // (nur, wenn das Lot im Inneren des Dreiecks landet, baryzentrisch mit Rand: am Rand des Stoffs liegt das
        // Darunter frei, und ein Schub dort verzöge den Stoff)
        const px = GW.x - W2[a], py = GW.y - W2[a + 1], pz = GW.z - W2[a + 2];
        const d00 = BA.dot(BA), d01 = BA.dot(CA), d11 = CA.dot(CA), d20 = px * BA.x + py * BA.y + pz * BA.z, d21 = px * CA.x + py * CA.y + pz * CA.z, den = d00 * d11 - d01 * d01;
        if (Math.abs(den) < 1e-14) continue;
        const bv = (d11 * d20 - d01 * d21) / den, bw = (d00 * d21 - d01 * d20) / den;
        if (bv < 0.02 || bw < 0.02 || 1 - bv - bw < 0.02) continue;
        best = d; bt = t; bs = (GW.x - GQ.x) * NN.x + (GW.y - GQ.y) * NN.y + (GW.z - GQ.z) * NN.z; nx = NN.x; ny = NN.y; nz = NN.z;
      }
      if (bt < 0 || bs <= -abstand) return false;
      const m = abstand + bs;
      for (let e = 0; e < 3; e++) { const v = Dl[bt * 3 + e] * 3; W2[v] += nx * m; W2[v + 1] += ny * m; W2[v + 2] += nz * m; }
      zustand.nachkorrektur++;
      return true;
    }
  }
  // Kantenschritt gegen die Kapseln der Glieder und Waffen: Zwischen zwei Ecken, die je Abstand halten, kann ein Arm
  // durch die Fläche treten (Mega-Auftrag 3.1: „Arme gehen durch den Mantel“). Jede Kante des Netzes (waagrecht und
  // senkrecht) wird gegen jede Kapsel geprüft (kürzester Abstand zweier Strecken); fehlt Abstand, rücken beide Endpunkte
  // von der Achse der Kapsel weg.
  const SA = V(), SB = V(), SC = V(), SD = V();
  function kapselKanten(g, pos, invz, nur = 0) {
    const z = g.ziel, W2 = g.welt, n = z.anzahl, nC = g.spaltenNetz || (g.spaltenNetz = spaltenZahl(g));
    if (!nC || !zahlKapseln) return;
    const kb = g.kapselBox || (g.kapselBox = new Float32Array(48 * 6));
    for (let c = 0; c < zahlKapseln; c++) {
      const K = kapseln[c], r = Math.max(K.ra, K.rb) + gS, o = c * 6;
      kb[o] = Math.min(K.a.x, K.b.x) - r; kb[o + 1] = Math.min(K.a.y, K.b.y) - r; kb[o + 2] = Math.min(K.a.z, K.b.z) - r;
      kb[o + 3] = Math.max(K.a.x, K.b.x) + r; kb[o + 4] = Math.max(K.a.y, K.b.y) + r; kb[o + 5] = Math.max(K.a.z, K.b.z) + r;
    }
    let geaendert = false;
    const mk = nur || maske(g);
    const pruefe = (k0, k1) => {
      const ax = W2[k0 * 3], ay = W2[k0 * 3 + 1], az = W2[k0 * 3 + 2], bx = W2[k1 * 3], by = W2[k1 * 3 + 1], bz = W2[k1 * 3 + 2];
      for (let c = 0; c < zahlKapseln; c++) {
        if (!(kapseln[c].art & mk)) continue;
        const o = c * 6;
        if (Math.max(ax, bx) < kb[o] || Math.min(ax, bx) > kb[o + 3] || Math.max(ay, by) < kb[o + 1] || Math.min(ay, by) > kb[o + 4] || Math.max(az, bz) < kb[o + 2] || Math.min(az, bz) > kb[o + 5]) continue;
        const K = kapseln[c];
        SA.set(ax, ay, az); SB.set(bx, by, bz);
        const t = streckenAbstand(SA, SB, K.a, K.b, SC, SD);     // SC: auf der Kante, SD: auf der Achse; t: Anteil auf der Achse
        const r = mische(K.ra, K.rb, t) + gS, dx = SC.x - SD.x, dy = SC.y - SD.y, dz = SC.z - SD.z, d = Math.sqrt(dx * dx + dy * dy + dz * dz);
        if (d >= r || d < 1e-6) continue;
        const m = (r - d) / d;
        for (const k of [k0, k1]) { W2[k * 3] += dx * m; W2[k * 3 + 1] += dy * m; W2[k * 3 + 2] += dz * m; }
        geaendert = true;
        return true;
      }
      return false;
    };
    for (let k = 0; k < n; k++) {
      let an = false;
      if ((k + 1) % nC !== 0 && k + 1 < n) an = pruefe(k, k + 1) || an;
      if (k + nC < n) an = pruefe(k, k + nC) || an;
      if (an) zustand.nachkorrektur++;
    }
    if (!geaendert) return;
    for (let k = 0; k < n; k++) { T3.set(W2[k * 3], W2[k * 3 + 1], W2[k * 3 + 2]).applyMatrix4(invz); pos.setXYZ(z.start + k, T3.x, T3.y, T3.z); }
  }
  // kürzeste Verbindung zweier Strecken p1–q1 und p2–q2 (Ericson 5.1.9): Punkte in c1 (auf der ersten) und c2, gibt den
  // Anteil auf der zweiten zurück
  function streckenAbstand(p1, q1, p2, q2, c1, c2) {
    const d1x = q1.x - p1.x, d1y = q1.y - p1.y, d1z = q1.z - p1.z, d2x = q2.x - p2.x, d2y = q2.y - p2.y, d2z = q2.z - p2.z;
    const rx = p1.x - p2.x, ry = p1.y - p2.y, rz = p1.z - p2.z;
    const a = d1x * d1x + d1y * d1y + d1z * d1z, e = d2x * d2x + d2y * d2y + d2z * d2z, f = d2x * rx + d2y * ry + d2z * rz;
    let s, t;
    if (a <= 1e-12 && e <= 1e-12) { s = 0; t = 0; }
    else if (a <= 1e-12) { s = 0; t = klemme(f / e, 0, 1); }
    else {
      const c = d1x * rx + d1y * ry + d1z * rz;
      if (e <= 1e-12) { t = 0; s = klemme(-c / a, 0, 1); }
      else {
        const b = d1x * d2x + d1y * d2y + d1z * d2z, den = a * e - b * b;
        s = den > 1e-12 ? klemme((b * f - c * e) / den, 0, 1) : 0;
        t = (b * s + f) / e;
        if (t < 0) { t = 0; s = klemme(-c / a, 0, 1); } else if (t > 1) { t = 1; s = klemme((b - c) / a, 0, 1); }
      }
    }
    c1.set(p1.x + d1x * s, p1.y + d1y * s, p1.z + d1z * s);
    c2.set(p2.x + d2x * t, p2.y + d2y * t, p2.z + d2z * t);
    return t;
  }
  // ---- Pferd als Dreiecksnetz (Mega-Auftrag 3.5): Rumpf mit Muskeln und Sattel (ruhen im Raum des Körpers des Pferdes)
  // einmal je Modell in ein Raster; jede gezeichnete Ecke in der Nähe hält Abstand zur nächsten Fläche (entlang ihrer
  // Normalen nach außen) ----
  let pferdNetz = null;
  const KI = new THREE.Matrix4(), PM = new THREE.Matrix4(), PV = V(), PN = V();
  const pkey = (i, j, k) => ((i + 512) * 1024 + (j + 512)) * 1024 + (k + 512);
  function pferdDreiecke(modell) {
    if (pferdNetz && pferdNetz.modell === modell) return pferdNetz;
    modell.koerper.updateWorldMatrix(true, true);
    KI.copy(modell.koerper.matrixWorld).invert();
    const T = [], zelle = 0.06, raster = new Map();
    for (const gr of [modell.rumpf, modell.sattel]) gr.traverse((o) => {
      if (!o.isMesh) return;
      PM.multiplyMatrices(KI, o.matrixWorld);
      const p = o.geometry.attributes.position, idx = o.geometry.index, n = idx ? idx.count : p.count;
      const e = (i) => PV.set(p.getX(i), p.getY(i), p.getZ(i)).applyMatrix4(PM).toArray();
      for (let t = 0; t + 2 < n; t += 3) {
        const A = e(idx ? idx.getX(t) : t), B = e(idx ? idx.getX(t + 1) : t + 1), Cc = e(idx ? idx.getX(t + 2) : t + 2);
        const nr = T.length / 12;
        T.push(...A, ...B, ...Cc);
        const ux = B[0] - A[0], uy = B[1] - A[1], uz = B[2] - A[2], vx = Cc[0] - A[0], vy = Cc[1] - A[1], vz = Cc[2] - A[2];
        const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx, nl = Math.sqrt(nx * nx + ny * ny + nz * nz) || 1;
        T.push(nx / nl, ny / nl, nz / nl);
        const lo = [0, 1, 2].map((d) => Math.floor(Math.min(A[d], B[d], Cc[d]) / zelle)), hi = [0, 1, 2].map((d) => Math.floor(Math.max(A[d], B[d], Cc[d]) / zelle));
        for (let i = lo[0]; i <= hi[0]; i++) for (let j = lo[1]; j <= hi[1]; j++) for (let k = lo[2]; k <= hi[2]; k++) { const key = pkey(i, j, k); let l = raster.get(key); if (!l) raster.set(key, l = []); l.push(nr); }
      }
    });
    // Ecken (ohne Doppelte an Nähten) für den Gegenschritt
    const E = [], gesehen = new Set();
    for (let o = 0; o < T.length; o += 12) for (let e = 0; e < 3; e++) {
      const x = T[o + e * 3], y = T[o + e * 3 + 1], z = T[o + e * 3 + 2], key = `${Math.round(x * 500)},${Math.round(y * 500)},${Math.round(z * 500)}`;
      if (gesehen.has(key)) continue; gesehen.add(key); E.push(x, y, z);
    }
    pferdNetz = { modell, zelle, raster, T: new Float32Array(T), E: new Float32Array(E) };
    return pferdNetz;
  }
  // Gegenschritt gegen das Pferd: Ecken von Rumpf und Sattel unter Mantel bzw. Bahn bleiben um gS unter dem nächsten
  // Dreieck des Stoffs, dessen Inneres über ihnen liegt
  const PE = V();
  function pferdUnterStoff(g) {
    const E = pferdDreiecke(pferd).E, M2 = pferd.koerper.matrixWorld, B = g.box;
    if (!B) return false;
    let geaendert = false;
    for (let i = 0; i < E.length; i += 3) {
      PE.set(E[i], E[i + 1], E[i + 2]).applyMatrix4(M2);
      if (PE.x < B[0] - gS || PE.x > B[3] + gS || PE.y < B[1] - gS || PE.y > B[4] + gS || PE.z < B[2] - gS || PE.z > B[5] + gS) continue;
      if (punktUnter(g, PE, gS)) geaendert = true;
    }
    return geaendert;
  }
  const PQ = V();
  function stossePferdNetz(p, abstand) {
    const PNz = pferdNetz;
    PV.copy(p).applyMatrix4(KI);
    const z0 = PNz.zelle, gi = Math.floor(PV.x / z0), gj = Math.floor(PV.y / z0), gk = Math.floor(PV.z / z0), T = PNz.T;
    let best = 0.12, bn = -1;
    for (let i = gi - 1; i <= gi + 1; i++) for (let j = gj - 1; j <= gj + 1; j++) for (let k = gk - 1; k <= gk + 1; k++) {
      const l = PNz.raster.get(pkey(i, j, k));
      if (!l) continue;
      for (const nr of l) {
        const o = nr * 12;
        naechster(PV, T[o], T[o + 1], T[o + 2], T[o + 3], T[o + 4], T[o + 5], T[o + 6], T[o + 7], T[o + 8], PQ);
        const d = PV.distanceTo(PQ);
        if (d < best) { best = d; bn = nr; PN.copy(PQ); }
      }
    }
    if (bn < 0) return 0;
    const o = bn * 12, nx = T[o + 9], ny = T[o + 10], nz = T[o + 11], sd = (PV.x - PN.x) * nx + (PV.y - PN.y) * ny + (PV.z - PN.z) * nz;
    if (sd >= abstand) return 0;
    PV.x += nx * (abstand - sd); PV.y += ny * (abstand - sd); PV.z += nz * (abstand - sd);
    p.copy(PV.applyMatrix4(pferdNetz.modell.koerper.matrixWorld));
    return abstand - sd;
  }
  function pferdNetzSchritt(g, pos, invz) {
    pferdDreiecke(pferd);
    KI.copy(pferd.koerper.matrixWorld).invert();
    const z = g.ziel, W2 = g.welt, ab = Math.max(gS, C.abstandPferd);
    for (let k = 0; k < z.anzahl; k++) {
      Q.set(W2[k * 3], W2[k * 3 + 1], W2[k * 3 + 2]);
      if (stossePferdNetz(Q, ab) > 0) {
        W2[k * 3] = Q.x; W2[k * 3 + 1] = Q.y; W2[k * 3 + 2] = Q.z;
        T3.copy(Q).applyMatrix4(invz); pos.setXYZ(z.start + k, T3.x, T3.y, T3.z);
        zustand.nachkorrektur++;
      }
    }
  }
  // Kantenschritt (Bahnen): Liegen zwei Nachbarecken eines Rings je auf Abstand zum Gewand, kann die gerade Kante
  // zwischen ihnen trotzdem dicht an einer Ecke seines Querschnitts vorbeilaufen (Faltenspitze zwischen zwei Ecken der
  // Bahn). Jede waagrechte Kante wird gegen die Ecken des Querschnitts in ihrer Höhe geprüft; fehlt Abstand, rücken
  // beide Endpunkte waagrecht nach außen (senkrecht zur Kante).
  const KA = V(), KB = V();
  function kantenSchritt(g, pos, invz) {
    const z = g.ziel, nC = g.spaltenNetz || (g.spaltenNetz = spaltenZahl(g)), W2 = g.welt, n = z.anzahl;
    if (!nC) return;
    for (let k0 = 0; k0 + 1 < n; k0++) {
      if ((k0 + 1) % nC === 0) continue;
      const k1 = k0 + 1;
      KA.set(W2[k0 * 3], W2[k0 * 3 + 1], W2[k0 * 3 + 2]).applyMatrix4(BI);
      KB.set(W2[k1 * 3], W2[k1 * 3 + 1], W2[k1 * 3 + 2]).applyMatrix4(BI);
      const y = (KA.y + KB.y) / 2, ex = KB.x - KA.x, ez = KB.z - KA.z, l2 = ex * ex + ez * ez;
      if (l2 < 1e-10) continue;
      // Normale der Kante nach außen (weg von der Achse)
      let nx = ez, nz = -ex;
      const ml = Math.sqrt(l2);
      nx /= ml; nz /= ml;
      if (nx * (KA.x + KB.x) + nz * (KA.z + KB.z) < 0) { nx = -nx; nz = -nz; }
      let mangel = 0;
      for (let i = 0; i < GR - 1; i++) {
        if (y < Math.min(GY[i], GY[i + 1]) || y > Math.max(GY[i], GY[i + 1]) || GY[i] === GY[i + 1]) continue;
        streifen(i, y, 0, 0);
        for (let q = 0; q < 2 * (GS - 1); q++) {
          const cx = SX[q], cz = SZ[q], t = klemme(((cx - KA.x) * ex + (cz - KA.z) * ez) / l2, 0, 1);
          if (t <= 0 || t >= 1) continue;     // (nur Ecken zwischen den Endpunkten; diese prüft der Eckenschritt)
          const px = KA.x + ex * t, pz = KA.z + ez * t, s2 = (px - cx) * nx + (pz - cz) * nz;
          if (s2 < gS) mangel = Math.max(mangel, gS - s2);
        }
      }
      if (mangel <= 0) continue;
      KA.x += nx * mangel; KA.z += nz * mangel; KB.x += nx * mangel; KB.z += nz * mangel;
      for (const [k, P] of [[k0, KA], [k1, KB]]) {
        P.applyMatrix4(brust.matrixWorld);
        W2[k * 3] = P.x; W2[k * 3 + 1] = P.y; W2[k * 3 + 2] = P.z;
        P.applyMatrix4(invz);
        pos.setXYZ(z.start + k, P.x, P.y, P.z);
      }
      zustand.nachkorrektur++;
    }
  }
  // Ecken je Ring des sichtbaren Netzes einer Bahn (rohr: Ringe nacheinander, je Spalten + 1 Ecken)
  function spaltenZahl(g) {
    const ru = g.ziel.ruhe, n = g.ziel.anzahl, y0 = ru[1];
    let k = 1;
    while (k < n && Math.abs(ru[k * 3 + 1] - y0) < 1e-7) k++;
    return k < n ? k : 0;
  }
  // Dreiecke einer Bahn im Weltraum für den Mantel: Ecken in Nummern der Bahn, Kasten je Dreieck und gesamt,
  // Drehrichtung (Vorzeichen, damit die Normale nach außen zeigt; in Ruhe aus der Lage zur Achse bestimmt)
  function merkeDreiecke(g) {
    if (!g.dreieckeLokal) {
      const s = g.ziel.start, n = g.ziel.anzahl, liste = [];
      for (let t = 0; t < g.dreiecke.length; t += 3) {
        const a = g.dreiecke[t] - s, b = g.dreiecke[t + 1] - s, c = g.dreiecke[t + 2] - s;
        if (a >= 0 && a < n && b >= 0 && b < n && c >= 0 && c < n) liste.push(a, b, c);
      }
      g.dreieckeLokal = new Uint16Array(liste);
      g.triBox = new Float32Array((liste.length / 3) * 6);
      // Richtung nach außen je Dreieck aus der Ruhelage: Normale gegen die Richtung von der Achse weg (die Innenkante
      // am Saum ist nach innen umgeschlagen; dort zeigte die Drehrichtung allein nach innen)
      const ru = g.ziel.ruhe, nt = liste.length / 3;
      g.triSeite = new Int8Array(nt);
      for (let t = 0; t < nt; t++) {
        const a = liste[t * 3], b = liste[t * 3 + 1], c = liste[t * 3 + 2];
        BA.set(ru[b * 3] - ru[a * 3], ru[b * 3 + 1] - ru[a * 3 + 1], ru[b * 3 + 2] - ru[a * 3 + 2]);
        CA.set(ru[c * 3] - ru[a * 3], ru[c * 3 + 1] - ru[a * 3 + 1], ru[c * 3 + 2] - ru[a * 3 + 2]);
        NN.crossVectors(BA, CA);
        const mx = ru[a * 3] + ru[b * 3] + ru[c * 3], mz = ru[a * 3 + 2] + ru[b * 3 + 2] + ru[c * 3 + 2];
        g.triSeite[t] = NN.x * mx + NN.z * mz >= 0 ? 1 : -1;
      }
    }
    const W2 = g.welt, Dl = g.dreieckeLokal, TB = g.triBox, B = g.box || (g.box = new Float32Array(6));
    if (g.art === 'bahn') bRasterAlt = true;
    B[0] = B[1] = B[2] = Infinity; B[3] = B[4] = B[5] = -Infinity;
    for (let t = 0, nt = Dl.length / 3; t < nt; t++) {
      const o = t * 6;
      for (let e = 0; e < 3; e++) {
        const v = Dl[t * 3 + e] * 3;
        for (let d = 0; d < 3; d++) {
          const w = W2[v + d];
          if (e === 0) { TB[o + d] = w; TB[o + 3 + d] = w; } else { if (w < TB[o + d]) TB[o + d] = w; if (w > TB[o + 3 + d]) TB[o + 3 + d] = w; }
        }
      }
      for (let d = 0; d < 3; d++) { if (TB[o + d] < B[d]) B[d] = TB[o + d]; if (TB[o + 3 + d] > B[3 + d]) B[3 + d] = TB[o + 3 + d]; }
    }
  }
  // Normalen der bewegten Ecken a … b−1 aus den Dreiecken, die sie berühren (wie computeVertexNormals)
  function normalen(g, a, b) {
    const geo = g.anker.geometry, p = geo.attributes.position.array, na = geo.attributes.normal, nr = na.array, Dd = g.dreiecke;
    nr.fill(0, a * 3, b * 3);
    for (let t = 0; t < Dd.length; t += 3) {
      const A = Dd[t], B = Dd[t + 1], Cc = Dd[t + 2], i0 = A * 3, i1 = B * 3, i2 = Cc * 3;
      const ux = p[i1] - p[i0], uy = p[i1 + 1] - p[i0 + 1], uz = p[i1 + 2] - p[i0 + 2], vx = p[i2] - p[i0], vy = p[i2 + 1] - p[i0 + 1], vz = p[i2 + 2] - p[i0 + 2];
      const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
      if (A >= a && A < b) { nr[i0] += nx; nr[i0 + 1] += ny; nr[i0 + 2] += nz; }
      if (B >= a && B < b) { nr[i1] += nx; nr[i1 + 1] += ny; nr[i1 + 2] += nz; }
      if (Cc >= a && Cc < b) { nr[i2] += nx; nr[i2 + 1] += ny; nr[i2 + 2] += nz; }
    }
    for (let k = a * 3; k < b * 3; k += 3) { const l = hyp3(nr[k], nr[k + 1], nr[k + 2]) || 1; nr[k] /= l; nr[k + 1] /= l; nr[k + 2] /= l; }
    na.needsUpdate = true;
  }

  // ---- Gürtelwaffen weichen aus: Drücken Bein, Gewand oder Bahn gegen eine Probe, dreht sich die Waffe um ihre
  // Aufhängung am Gürtel (um die Querachse nach hinten, um die Längsachse des Körpers nach außen) und rückt etwas nach
  // außen, je Schritt so wenig wie möglich (kleinste Lösung für die tiefste Probe); ohne Druck kehrt sie gedämpft in die
  // Ruhelage zurück ----
  const WP = V(), WQ = V(), WN = V(), WR = V(), WU = V(), WZ = V(), WS = V(), WT = V();
  function tiefeAnBahn(g, P, soll) {
    const W2 = g.welt, Dl = g.dreieckeLokal, TB = g.triBox, B = g.box, r = 0.08;
    if (!Dl || !B || P.x < B[0] - r || P.x > B[3] + r || P.y < B[1] - r || P.y > B[4] + r || P.z < B[2] - r || P.z > B[5] + r) return 0;
    let best = r, s = Infinity;
    for (let t = 0, nt = Dl.length / 3; t < nt; t++) {
      const o = t * 6;
      if (P.x < TB[o] - r || P.x > TB[o + 3] + r || P.y < TB[o + 1] - r || P.y > TB[o + 4] + r || P.z < TB[o + 2] - r || P.z > TB[o + 5] + r) continue;
      const a = Dl[t * 3] * 3, b = Dl[t * 3 + 1] * 3, c = Dl[t * 3 + 2] * 3;
      naechster(P, W2[a], W2[a + 1], W2[a + 2], W2[b], W2[b + 1], W2[b + 2], W2[c], W2[c + 1], W2[c + 2], WQ);
      const d = P.distanceTo(WQ);
      if (d >= best) continue;
      BA.set(W2[b] - W2[a], W2[b + 1] - W2[a + 1], W2[b + 2] - W2[a + 2]); CA.set(W2[c] - W2[a], W2[c + 1] - W2[a + 1], W2[c + 2] - W2[a + 2]);
      NN.crossVectors(BA, CA);
      const nl = NN.length();
      if (nl < 1e-9) continue;
      NN.multiplyScalar(g.triSeite[t] / nl);
      best = d; s = (P.x - WQ.x) * NN.x + (P.y - WQ.y) * NN.y + (P.z - WQ.z) * NN.z; WT.copy(NN);
    }
    return s < soll ? soll - s : 0;
  }
  // Oberteil des Obergewands (unbewegt, im Shader nur mit dem Rumpf gedreht) als Hindernis für Griff und Knauf: Abstand
  // zu seinem Ringprofil in der Höhe des Punkts (Raum des Rocks), Richtung nach außen in WT
  const oberRinge = figur.rock && figur.rock.userData.rock && figur.rock.userData.rock.oberteil ? figur.rock.userData.rock.oberteil.ringe : null;
  const OP = { rx: 0, rz: 0, z: 0, falten: 0 }, OI = new THREE.Matrix4();
  function oberteilAbstand(P) {
    if (!oberRinge) return Infinity;
    const e = eintrag(figur.rock);
    L.copy(P).applyMatrix4(OI);
    let x = L.x, z = L.z;
    const y = L.y;
    if (e) { const R = e.u.uStoffR.value, kd = glatt(R.y, R.z, y), dr = R.x * kd; if (kd > 0) { const c = Math.cos(dr), sn = Math.sin(dr), xx = c * x - sn * z, zz = sn * x + c * z; x = xx; z = zz; } }
    if (!profilBei(oberRinge, y, OP)) return Infinity;
    const ax = x, az = z - OP.z, f = Math.sqrt((ax / OP.rx) ** 2 + (az / OP.rz) ** 2) || 1e-9;
    const gx = ax / (OP.rx * OP.rx), gz = az / (OP.rz * OP.rz), gl = Math.sqrt(gx * gx + gz * gz) || 1e-9;
    WT.set(gx / gl, 0, gz / gl).transformDirection(figur.rock.matrixWorld);
    // (Faltenzuschlag des Rings dazu)
    return ((f - 1) * f) / gl - (OP.falten || 0) * Math.max(OP.rx, OP.rz);
  }
  // Lage der Waffe setzen und die tiefste Probe suchen (WP: ihre Lage, WN: Richtung nach außen); gibt die Tiefe zurück
  function waffenTiefe(w, ax, az, tx) {
    const gr = w.gr, d = w.d;
    gr.rotation.x = d.ruheX + ax; gr.rotation.z = d.ruheZ + az * d.seite; gr.position.x = d.ruheP + tx * d.seite;
    gr.updateMatrixWorld(true);
    let tief = 0;
    for (const [x, y, z, hx] of w.proben) {
      WS.set(x, y, z).applyMatrix4(gr.matrixWorld);
      const soll = hx + gS + 0.002;
      let t = 0;
      if (feinJetzt()) { const u = soll - gewebe.rockAbstand(WS.x, WS.y, WS.z, WT); if (u > t) { t = u; WR.copy(WT); } }
      else for (const g of gitter) if (g.art === 'bahn' && g.welt) { const u = tiefeAnBahn(g, WS, soll); if (u > t) { t = u; WR.copy(WT); } }
      const doo = oberteilAbstand(WS);
      if (doo < Infinity) { const u = soll - doo; if (u > t) { t = u; WR.copy(WT); } }
      const dg = gewandAbstand(WS);
      if (dg < Infinity && !(feinJetzt() && L.y < GY[5])) {      // (unter der Hüfte zeichnet das Gewebe den Rock)
        // (Obergewand und, in Höhe der Taille, Gürtel liegen über dem Gewand)
        const u = soll + (obergewand ? gS : 0) + (L.y > taille[0] && L.y < taille[1] ? 0.006 * H : 0) - dg;
        if (u > t) { t = u; WR.copy(N); }
      }
      for (let c = 0; c < ersteWaffe; c++) {
        const K = kapseln[c];
        if (K.art !== BEIN) continue;
        const abx = K.b.x - K.a.x, aby = K.b.y - K.a.y, abz = K.b.z - K.a.z, l2 = abx * abx + aby * aby + abz * abz || 1e-9;
        const v = klemme(((WS.x - K.a.x) * abx + (WS.y - K.a.y) * aby + (WS.z - K.a.z) * abz) / l2, 0, 1);
        const qx = WS.x - K.a.x - abx * v, qy = WS.y - K.a.y - aby * v, qz = WS.z - K.a.z - abz * v, dd = hyp3(qx, qy, qz) || 1e-9;
        const u = soll - (dd - mische(K.ra, K.rb, v));
        if (u > t) { t = u; WR.set(qx / dd, qy / dd, qz / dd); }
      }
      if (t > tief) { tief = t; WP.copy(WS); WN.copy(WR); }
    }
    return tief;
  }
  function weicheWaffenAus(dt, lage) {
    if (!guertel.length) return;
    if (oberRinge) { figur.rock.updateWorldMatrix(true, false); OI.copy(figur.rock.matrixWorld).invert(); }
    const ab = Math.exp(-dt * C.waffeZurueck), Hm = C.waffeHoechst;
    for (const w of guertel) {
      // (im Sattel hängt die Scheide weiter nach hinten, hinter dem Oberschenkel am Pferd entlang)
      // (Grundlage im Sattel: nach hinten, etwas nach außen und vom Gürtel abgerückt, wie die Scheide am Pferd hängt)
      const sattel = !!(lage && lage.amPferd), R0 = C.waffeReiten, ax0 = sattel ? R0[0] : 0, az0 = sattel ? R0[1] : 0, tx0 = sattel ? R0[2] : 0, TX = C.waffeVersatz;
      let ax = ax0 + (w.ax - ax0) * ab, az = az0 + (w.az - az0) * ab, tx = tx0 + (w.tx - tx0) * ab;
      for (let it = 0; it < 8; it++) {
        const t = waffenTiefe(w, ax, az, tx);
        if (t <= 0) break;
        // Wirkung kleiner Änderungen auf die tiefste Probe in Richtung WN: Drehung um die x-Achse des Elternteils (äußere
        // Euler-Drehung), um die eigene z-Achse (innere) und Verschiebung längs x des Elternteils (gewichtet 0,25 m)
        w.gr.getWorldPosition(WQ); WR.subVectors(WP, WQ);
        const em = w.gr.parent.matrixWorld.elements, eg = w.gr.matrixWorld.elements;
        WU.set(em[0], em[1], em[2]).normalize(); WZ.set(eg[8], eg[9], eg[10]).normalize();
        // (az zählt nach außen; nach hinten und vorn schwingt die Waffe nur wenig, sonst stünde sie im Galopp waagrecht ab)
        let gx = WS.crossVectors(WU, WR).dot(WN), gz = w.d.seite * WS.crossVectors(WZ, WR).dot(WN), gt = 0.25 * w.d.seite * WU.dot(WN);
        // (eine Größe an ihrer Grenze, die weiter hinaus müsste, fällt heraus; die übrigen übernehmen)
        const VH = C.waffeVorHinten;
        if ((ax >= ax0 + VH && gx > 0) || (ax <= ax0 - VH && gx < 0)) gx = 0;
        if ((az >= Hm && gz > 0) || (az <= 0 && gz < 0)) gz = 0;
        if ((tx >= TX && gt > 0) || (tx <= 0 && gt < 0)) gt = 0;
        const g2 = gx * gx + gz * gz + gt * gt;
        if (g2 < 1e-8) break;
        const f = (t + 0.002) / g2;
        ax = klemme(ax + gx * f, ax0 - VH, ax0 + VH); az = klemme(az + gz * f, 0, Hm); tx = klemme(tx + gt * f, 0, TX);
      }
      // (steckt die Lösung fest, etwa wenn eine Bahn auf dem Oberschenkel über der Scheide liegt: grobe Suche über einige
      // Lagen, die kleinste Tiefe gewinnt, bei Gleichstand die kleinere Auslenkung)
      let rest = waffenTiefe(w, ax, az, tx);
      if (rest > 0) {
        let best = rest, bx = ax, bz = az, bt = tx;
        for (const cz of [0.15, 0.35, 0.6, 0.85, Hm]) for (const cx of [ax0 - C.waffeVorHinten, ax0, ax0 + C.waffeVorHinten]) {
          const t = waffenTiefe(w, cx, cz, TX);
          if (t < best - 1e-4) { best = t; bx = cx; bz = cz; bt = TX; }
          if (best <= 0) break;
        }
        ax = bx; az = bz; tx = bt; rest = waffenTiefe(w, ax, az, tx);
      }
      w.ax = ax; w.az = az; w.tx = tx;
      w.rest = rest;
    }
    // Kapseln der Waffen auf den neuen Stand (für den Mantel)
    for (let i = 0; i < waffen.length; i++) {
      const w = waffen[i], K = kapseln[ersteWaffe + i];
      if (!K) break;
      K.a.copy(w.a).applyMatrix4(w.gr.matrixWorld); K.b.copy(w.b).applyMatrix4(w.gr.matrixWorld);
    }
  }
  function waffenInRuhe() { for (const w of guertel) { w.ax = w.az = w.tx = 0; w.gr.rotation.x = w.d.ruheX; w.gr.rotation.z = w.d.ruheZ; w.gr.position.x = w.d.ruheP; } }

  // dt: Zeit seit dem letzten Bild; lage: { reitet, pferd (Modell oder null), drinnen, windStaerke, windRichtung, boden,
  // amPferd (Aufsitzen, Reiten, Absteigen: der Schlitz des Rocksaums ohne Obergewand ist offen) }
  function schritt(dt, lage) {
    if (!zustand.an || !gitter.length) return;
    const t0 = performance.now();
    zeit += dt;
    const staerke = lage.drinnen ? 0 : lage.windStaerke || 0;
    wind.set(Math.sin(lage.windRichtung || 0), 0, Math.cos(lage.windRichtung || 0)).multiplyScalar(staerke * C.windTempo);
    // feste Teilschritte; was über die Höchstzahl hinausgeht, wird nicht gerechnet (weg)
    const h = 1 / werte.rate;
    akku += Math.max(0, Math.min(dt, 0.25));
    let schritte = Math.floor(akku / h + 1e-6), weg = 0;
    if (schritte > C.hoechstSchritte) { weg = (schritte - C.hoechstSchritte) * h; schritte = C.hoechstSchritte; }
    akku = Math.max(0, akku - schritte * h - weg);
    // (die Lage der Beine für die Verformung des Gewands im Shader und hier: auf den Stand dieses Bildes)
    if (figur.stoff) figur.stoff.aktualisiere(0);
    koerper(lage);
    querschnitte();
    if (schrittFein(dt, lage)) {
      zustand.schritte += gewebe.zustand.teilschritte;
      zustand.ms = zustand.ms * 0.9 + (performance.now() - t0) * 0.1;
      return;
    }
    let waffenGeprueft = false;
    for (const g of gitter) {
      if (g.art === 'mantel' && !waffenGeprueft) { weicheWaffenAus(dt, lage); waffenGeprueft = true; }
      g.offen = g.ring && !!lage.amPferd;
      // (im Sattel bei Stand, Schritt und Trab fällt der Mantel über die Kruppe; im Galopp bleibt die Biegung steif, damit
      // er sich mit dem Tempo hebt, Mega-Auftrag 3.5)
      g.sattel = g.art === 'mantel' && !!lage.reitet && (lage.pferdTempo || 0) < C.sattelWeichBis;
      // Sprung der Figur (Laden, Versetzen, Auf- und Absteigen in einem Satz): in Ruhe neu beginnen
      g.anker.updateWorldMatrix(true, false);
      T.setFromMatrixPosition(g.anker.matrixWorld); T2.setFromMatrixPosition(g.vorher);
      if (T.distanceTo(T2) > C.sprungAb) { setzeZurueck(g); zeit = 0; zustand.nachSprung++; }
      // (Stufe „einfach“: das Gitter in Ruheform am Anker, nur gezeichnet und korrigiert)
      if (werte.statisch) { setzeStatisch(g); zeichne(g, lage); continue; }
      // (ohne Teilschritt in diesem Bild, etwa 30 Schritte je Sekunde bei 60 Bildern: trotzdem neu zeichnen, denn der Körper
      // darunter hat sich bewegt)
      if (!schritte) {
        // (die festen Zeilen auf die jetzige Lage des Ankers; sonst hinge der Kragen ein Bild hinter dem Körper zurück)
        for (let k = 0; k < g.fest * g.nx; k++) { T.set(g.R[k * 3], g.R[k * 3 + 1], g.R[k * 3 + 2]).applyMatrix4(g.anker.matrixWorld); g.P[k * 3] = T.x; g.P[k * 3 + 1] = T.y; g.P[k * 3 + 2] = T.z; }
        zeichne(g, lage); continue;
      }
      // Rückstand (sehr langes Bild): den nicht gerechneten Teil der Ankerbewegung macht das Tuch starr mit
      if (weg > 0) {
        T.sub(T2).multiplyScalar(weg / (weg + schritte * h));
        for (let k = 0; k < g.n * 3; k += 3) { g.P[k] += T.x; g.P[k + 1] += T.y; g.P[k + 2] += T.z; g.A[k] += T.x; g.A[k + 1] += T.y; g.A[k + 2] += T.z; }
        g.vorher.elements[12] += T.x; g.vorher.elements[13] += T.y; g.vorher.elements[14] += T.z;
      }
      for (let i = 1; i <= schritte; i++) teilschritt(g, h, lage, i / schritte);
      g.vorher.copy(g.anker.matrixWorld);
      zeichne(g, lage);
    }
    if (!waffenGeprueft) weicheWaffenAus(dt, lage);
    zustand.schritte += schritte;
    zustand.ms = zustand.ms * 0.9 + (performance.now() - t0) * 0.1;
  }
  // ---- feines Gewebe zu Fuß (gewebe.js) ----
  const feinJetzt = () => !!gewebe && gewebe.an;
  const VORLAGE = V(), feinLage = V();
  let waffenDt = 0, waffenLage = null;
  function schrittFein(dt, lage) {
    if (!gewebe) return false;
    if (lage.amPferd) { if (gewebe.an) verlasseFein(); return false; }
    figur.rumpf.getWorldPosition(T);
    const gesprungen = gewebe.an && T.distanceTo(feinLage) > C.sprungAb;
    feinLage.copy(T);
    waffenDt = dt; waffenLage = lage;
    if (!gewebe.an) {
      gewebe.setzeAn(true);
      // (vom Sattel: das feine Netz beginnt in der Lage des groben)
      gewebe.beginne(lage, warAmPferd ? vomGroben : null);
      warAmPferd = false;
    } else if (gesprungen) { gewebe.beginne(lage); zustand.nachSprung++; }
    else gewebe.schritt(dt, lage);
    zustand.punkte = gewebe.punkte;
    return true;
  }
  let warAmPferd = false;
  // Lage eines feinen Punkts aus dem groben Gitter (gleiche Stelle am Kleidungsstück)
  function vomGroben(f, k) {
    const g = gitter.find((q) => q.art === (f.art === 'ring' ? 'saum' : f.art) && (f.art !== 'bahn' || q.nr === f.nr));
    if (!g) return null;
    const i = k % f.nx, j = (k / f.nx) | 0, q = g.quelle, u = f.ring ? (i / f.nx) * g.nx - 0.5 : (i / (f.nx - 1)) * (g.nx - 1), v = klemme((q.yOben - f.zeilen[j]) / (q.yOben - q.yUnten), 0, 1) * (g.ny - 1);
    const i0 = f.ring ? Math.floor(u) : Math.min(g.nx - 2, Math.floor(u)), j0 = Math.min(g.ny - 2, Math.floor(v)), fu = u - i0, fv = v - j0, sp = (a) => ((a % g.nx) + g.nx) % g.nx;
    VORLAGE.set(0, 0, 0);
    for (const [a, b, w] of [[i0, j0, (1 - fu) * (1 - fv)], [i0 + 1, j0, fu * (1 - fv)], [i0, j0 + 1, (1 - fu) * fv], [i0 + 1, j0 + 1, fu * fv]]) { const o = (b * g.nx + sp(a)) * 3; VORLAGE.x += g.P[o] * w; VORLAGE.y += g.P[o + 1] * w; VORLAGE.z += g.P[o + 2] * w; }
    return VORLAGE;
  }
  // Zum Aufsitzen: Das grobe Gitter, das auch das Pferd kennt, beginnt in Ruheform. (Aus der Lage des feinen übernommen,
  // steckte der Mantel dort, wo er das Pferd schon berührt hatte, darin fest.)
  function verlasseFein() {
    for (const g of gitter) setzeZurueck(g);
    zeit = 0;
    gewebe.setzeAn(false);
    zustand.punkte = gitter.reduce((s, g) => s + g.n, 0);
    warAmPferd = true; akku = 0;
  }
  function setzeStufe(name) { if (name === zustand.stufe) return; zustand.stufe = name; baue(); }
  // Für Tests: größte Eindringtiefe der Gitterpunkte in Körper, Gewand, Bahnen, Pferd und Boden (ohne zu schieben)
  // (Prüfung nach Etappe F6: ob ein Gitterpunkt in Pferd, Beinen oder Rumpf liegt, ohne die Abstände, die die Rechnung
  // zusätzlich hält; Bahnen unter den Gürtelwaffen, Arme und Mantel über den Bahnen prüft die Messung am gezeichneten
  // Netz, Mega-Auftrag 3.2)
  // arten: welche Gitter (Grundwert alle; die Prüfung der Etappe F6 betrifft Mantel und Rocksaum)
  function pruefe(lage, arten = null) {
    koerper(lage);
    if (feinJetzt()) { const t = gewebe.pruefe(arten); if (t > 0) zustand.eindringen = { tief: t, wo: 'koerper', art: 'gewebe', k: -1 }; return t; }
    querschnitte();
    let tief = 0;
    nurKoerper = true;
    for (const g of gitter) if (!arten || arten.includes(g.art)) for (let k = g.fest * g.nx; k < g.n; k++) { Q.set(g.P[k * 3], g.P[k * 3 + 1], g.P[k * 3 + 2]); const t = stosse(Q, g, lage.boden, g.art === 'mantel' ? 0 : g.seite[k % g.nx]); if (t > tief) { tief = t; zustand.eindringen = { tief: t, wo, art: g.art, k }; } }
    nurKoerper = false;
    return tief;
  }
  baue();
  // (für Tests: Abstand eines Weltpunkts zum Gewand darunter und Zuschlag des Mantels)
  const gewandTest = (x, y, z) => { const p = V().set(x, y, z); return { abstand: gewandAbstand(p), mantel: mantelAbstand(p), n: N.toArray() }; };
  // (für Tests: Nachkorrektur eines Weltpunkts wie für eine Ecke der Art art; gibt die neue Lage und den Körper zurück)
  const schnittTest = (y) => { querschnitte(); const aus = [{ GY: Array.from(GY).map((v) => +v.toFixed(4)), quer }]; for (let i = 0; i < GR - 1; i++) { if (y < Math.min(GY[i], GY[i + 1]) || y > Math.max(GY[i], GY[i + 1]) || GY[i] === GY[i + 1]) continue; streifen(i, y, 0, 0); aus.push({ i, y0: GY[i], y1: GY[i + 1], punkte: Array.from({ length: 2 * (GS - 1) }, (_, q) => [+SX[q].toFixed(3), +SZ[q].toFixed(3)]) }); } return aus; };
  const stosseTest = (x, y, z, art = 'mantel', fein = false) => { const g = gitter.find((q) => q.art === art); if (!g) return null; const p = V().set(x, y, z); if (fein) { zuschlag = C.zuschlagSchluss; runden = 10; genau = true; } const t = stosse(p, g, -1e3, 0); zuschlag = 0; runden = 4; genau = false; return { lage: p.toArray(), tief: t, wo }; };
  return { zustand, get gitter() { return feinJetzt() ? gewebe.gitter : gitter; }, get gewebe() { return feinJetzt() ? gewebe : null; }, entsorge: () => { if (gewebe) { gewebe.entsorge(); gewebe = null; } }, guertel, schritt, setzeStufe, zuruecksetzen: () => { gitter.forEach(setzeZurueck); if (feinJetzt()) feinLage.set(1e6, 0, 0); }, pruefe, gewandTest, stosseTest, schnittTest };
}
