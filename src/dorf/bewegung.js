// Bewegung der Dorfbewohner (Mega-Auftrag 5.2): Gehen, Tragen, Arbeiten, Sitzen, Essen, Stehen und Sprechen als weich
// überblendete Haltungen. Gang, Armschwung, Drehung von Becken und Schultern und das Nicken des Kopfes kommen aus
// src/figur/gang.js (wie bei der Spielfigur), die Haltungen der Arbeiten aus src/daten/bewegungen.js. Die zweite Hand
// greift bei Hacke, Beil und Flegel mit derselben Armrechnung wie die Spielfigur an den Stiel (src/figur/gelenke.js).
//
// Gelenke der Figur (src/dorf/bewohner.js): koerper (Becken: Hub, Drehung, Rollen), ober (Oberkörper in der Hüfte),
// kopf, arme[i] (Schulter), ellbogen[i], beine[i].ober (Hüfte) und .unter (Knie), rock (Kleid). arme[0] ist rechts.
import * as THREE from 'three';
import { CONFIG } from '../config.js';
import { kopfImGang, rumpfImGang, armImGang, beinImGang } from '../figur/gang.js';
import { greifeArm, werkzeugLage } from '../figur/gelenke.js';
import { GANGART, PERSONEN, GEHEN, LAST, ARBEITEN, RUHE } from '../daten/bewegungen.js';

const mische = (a, b, t) => a + (b - a) * t;
const klemme = (v, a, b) => Math.max(a, Math.min(b, v));
const weich = (t) => { const x = klemme(t, 0, 1); return x * x * (3 - 2 * x); };
// Zweite Hand am Werkzeug: Punkt im Raum des rechten Unterarms (das Werkzeug hängt dort mit dem Versatz ARM_L1;
// die Werte sind die Griffstellen der Werkzeugformen aus src/erweiterungen/alltag.js im Raum des Arms)
const ZWEITE_HAND = { hacke: [0.0, -0.53, 0.168], beil: [0.0, -0.589, 0.148], dreschen: [0.0, -0.527, 0.164] };

// Catmull-Rom im Kreis über die Schlüssel einer Tätigkeit; wert(s) liefert eine Zahl oder ein Feld
function kurve(schluessel, t, wert) {
  const n = schluessel.length;
  let i = n - 1;
  for (let k = 0; k < n; k++) if (schluessel[k].t <= t) i = k;
  const a = schluessel[(i - 1 + n) % n], b = schluessel[i], c = schluessel[(i + 1) % n], d = schluessel[(i + 2) % n];
  const tb = b.t, tc = c.t + (c.t <= tb ? 1 : 0), u = tc > tb ? (t - tb + (t < tb ? 1 : 0)) / (tc - tb) : 0;
  const va = wert(a), vb = wert(b), vc = wert(c), vd = wert(d);
  const cr = (p0, p1, p2, p3) => 0.5 * (2 * p1 + (-p0 + p2) * u + (2 * p0 - 5 * p1 + 4 * p2 - p3) * u * u + (-p0 + 3 * p1 - 3 * p2 + p3) * u * u * u);
  if (Array.isArray(vb)) return vb.map((_, k) => cr(va[k], vb[k], vc[k], vd[k]));
  return cr(va, vb, vc, vd);
}

// Leere Haltung (alle Gelenke in Grundstellung)
function haltung() {
  return { hub: 0, becken: 0, rollen: 0, ober: [0, 0, 0], kopf: 0, kopfHub: 0, r: [0, 0, 0], l: [0, 0, 0], huefte: [0, 0], knie: [0, 0], spreiz: [0, 0], rock: 0 };
}
function mischeIn(ziel, h, w) {
  if (w <= 0) return;
  ziel.hub += h.hub * w; ziel.becken += h.becken * w; ziel.rollen += h.rollen * w; ziel.kopf += h.kopf * w; ziel.kopfHub += h.kopfHub * w; ziel.rock += h.rock * w;
  for (let k = 0; k < 3; k++) { ziel.ober[k] += h.ober[k] * w; ziel.r[k] += h.r[k] * w; ziel.l[k] += h.l[k] * w; }
  for (let k = 0; k < 2; k++) { ziel.huefte[k] += h.huefte[k] * w; ziel.knie[k] += h.knie[k] * w; ziel.spreiz[k] += h.spreiz[k] * w; }
}

export function erzeugeBewegung() {
  const B = CONFIG.bewohner, KG = {}, RG = {}, BG = {}, ZIEL = new THREE.Vector3(), hilf = new THREE.Vector3();
  const teile = { stehen: haltung(), gehen: haltung(), arbeit: haltung(), sitzen: haltung(), knien: haltung(), aus: haltung() };

  // Gangart der Person aus Alter, Statur und Geschlecht
  function gangart(b) {
    if (b.gangart) return b.gangart;
    // (Mega-Auftrag N3: im knöchellangen Gewand, wie der Pfarrer, mit den kürzeren Schritten des langen Kleids)
    const p = PERSONEN[b.id] || {}, A = GANGART.alter[p.alter || 'mittel'], S = GANGART.statur[p.statur || 'mittel'], F = b.daten.frau ? GANGART.frau : b.daten.lang ? { schritt: GANGART.frau.schritt, arm: 1 } : { schritt: 1, arm: 1 };
    b.gangart = { schritt: A.schritt * S.schritt * F.schritt, arm: A.arm * F.arm, neigung: A.neigung, takt: A.takt, nick: A.nick, abspreizen: S.abspreizen + (F.abspreizen || 0), alt: p.alter === 'alt' };
    return b.gangart;
  }

  // Stehen: Atmen, Gewicht langsam von einem Bein aufs andere, Arme locker
  function stehen(h, b, t, g) {
    const R = RUHE.steht, v = Math.sin(t * R.verlagern[1] + b.nr);
    h.ober[0] = g.neigung * 0.6 + R.atmen[0] * Math.sin(t * R.atmen[1] + b.nr * 0.7);
    h.rollen = R.verlagern[0] * v;
    h.knie[0] = 0.05 + 0.06 * Math.max(0, v); h.knie[1] = 0.05 + 0.06 * Math.max(0, -v);
    h.huefte[0] = h.knie[0] * 0.5; h.huefte[1] = h.knie[1] * 0.5;
    h.r[0] = R.arm[0]; h.r[1] = R.arm[1] + g.abspreizen; h.r[2] = R.arm[2];
    h.l[0] = R.arm[0]; h.l[1] = R.arm[1] + g.abspreizen; h.l[2] = R.arm[2];
    h.kopf = g.alt ? 0.08 : 0;
  }

  // Gehen (mit Last links: Eimer)
  function gehen(h, b, phase, g, traegt) {
    const ph = phase / (2 * Math.PI);
    const schritt = g.schritt, amp = GEHEN.arm * g.arm;
    beinImGang(ph, BG); h.huefte[0] = 0.06 + (BG.huefte - 0.135) * schritt; h.knie[0] = BG.knie * Math.sqrt(schritt);
    beinImGang(ph + 0.5, BG); h.huefte[1] = 0.06 + (BG.huefte - 0.135) * schritt; h.knie[1] = BG.knie * Math.sqrt(schritt);
    // (Becken und Schultern drehen gegeneinander; Phase so verschoben, dass das Becken dem vorschwingenden Bein folgt)
    rumpfImGang(ph - 0.25, 1, 0, 0, RG);
    h.becken = RG.becken * schritt; h.ober[1] = (RG.schultern - RG.becken) * schritt;
    h.hub = GEHEN.hub * schritt * (0.5 - 0.5 * Math.cos(4 * Math.PI * ph));
    h.ober[0] = GEHEN.neigung + g.neigung;
    const vorR = armImGang(ph - 0.25, 1, amp), vorL = armImGang(ph - 0.25, -1, amp);
    h.r[0] = -vorR; h.r[1] = 0.07 + g.abspreizen; h.r[2] = mische(GEHEN.ellbogen[0], GEHEN.ellbogen[1], klemme(vorR / Math.max(amp, 1e-3), 0, 1));
    h.l[0] = -vorL; h.l[1] = 0.07 + g.abspreizen; h.l[2] = mische(GEHEN.ellbogen[0], GEHEN.ellbogen[1], klemme(vorL / Math.max(amp, 1e-3), 0, 1));
    if (traegt) {
      // Eimer links: Arm gestreckt und abgespreizt, kaum Schwung; Rumpf neigt zur rechten Seite, der rechte Arm spreizt
      h.l[0] = LAST.arm[0] - vorL * LAST.schwung; h.l[1] = LAST.arm[1]; h.l[2] = LAST.arm[2];
      h.r[1] += LAST.gegenarm; h.ober[2] = LAST.seite;
    }
    kopfImGang(ph, 1, 0, 0, GEHEN.kopf, KG);
    h.kopf = KG.nick * g.nick + (g.alt ? 0.08 : 0); h.kopfHub = KG.hub * g.nick;
    h.rock = 0.05 * Math.sin(phase);
  }

  // Arbeit nach den Schlüsselhaltungen; u: Stelle im Zyklus (0 … 1)
  function arbeit(h, A, u) {
    const S = A.schluessel;
    const ober = kurve(S, u, (k) => k.ober), r = kurve(S, u, (k) => k.r), knie = kurve(S, u, (k) => k.knie), huefte = kurve(S, u, (k) => k.huefte || 0);
    h.ober[0] = ober[0]; h.ober[1] = ober[1]; h.ober[2] = ober[2];
    h.r[0] = r[0]; h.r[1] = r[1]; h.r[2] = r[2];
    if (S[0].l) { const l = kurve(S, u, (k) => k.l); h.l[0] = l[0]; h.l[1] = l[1]; h.l[2] = l[2]; } else { h.l[0] = -0.7; h.l[1] = 0.1; h.l[2] = 0.8; }
    h.knie[0] = h.knie[1] = knie; h.huefte[0] = h.huefte[1] = huefte;
    h.kopf = A.kopf || 0;
  }

  // Sitzen (am Feuer, auf der Bank) und Essen
  function sitzen(h, b, t, isst) {
    h.huefte[0] = h.huefte[1] = 1.5; h.knie[0] = h.knie[1] = 1.45; h.rock = 1;
    if (isst) {
      const R = RUHE.isst, u = (t % R.mund.alle), w = weich(u / 0.25) * weich((R.mund.dauer - u) / 0.25);
      h.ober[0] = R.ober;
      for (let k = 0; k < 3; k++) { h.r[k] = mische(R.r[k], R.mund.arm[k], w); h.l[k] = R.l[k]; }
      h.kopf = 0.1 - 0.12 * w;
    } else {
      const R = RUHE.sitzt, u = ((t + b.nr * 3.1) % R.waermen.alle), w = weich(u / 0.6) * weich((R.waermen.dauer - u) / 0.6);
      h.ober[0] = R.ober + 0.06 * w;
      for (let k = 0; k < 3; k++) { h.r[k] = mische(R.arm[k], R.waermen.arm[k], w); h.l[k] = mische(R.arm[k], R.waermen.arm[k], w * 0.8); }
      h.kopf = 0.05 + 0.03 * Math.sin(t * 0.35 + b.nr);
    }
  }

  // Knien (Mega-Auftrag N3, Gebet): auf beiden Knien, Oberschenkel fast lotrecht, Unterschenkel liegen nach hinten; das
  // Becken sinkt um die Länge des Unterschenkels; die Hände sind vor der Brust gefaltet, der Kopf geneigt
  function knien(h, b, t) {
    const R = RUHE.kniet;
    h.hub = R.hub; h.huefte[0] = h.huefte[1] = R.huefte; h.knie[0] = h.knie[1] = R.knie;
    h.ober[0] = R.ober + R.atmen * Math.sin(t * 0.9 + b.nr);
    for (let k = 0; k < 3; k++) { h.r[k] = R.arm[k]; h.l[k] = R.arm[k]; }
    h.kopf = R.kopf; h.rock = 0;
  }

  // Zustand je Bewohner: Gewichte der Teile (weich), Werte der Gelenke
  function zustand(b) {
    if (!b.bw) b.bw = { w: { gehen: 0, arbeit: 0, sitzen: 0, knien: 0 }, art: null, artAlt: null, u: 0, t: Math.random() * 10, zeigt: 0, ruhe: 0, liegt: 0 };
    return b.bw;
  }

  // lage: { geht, phase, sitzt, liegt, isst, art, artT, zeigt, traegt, geste, kopfGier }
  function stelle(b, m, dt, lage) {
    const z = zustand(b), g = gangart(b), rate = 1 - Math.exp(-dt * 5), W = z.w;
    z.t += dt;
    const art = lage.art && ARBEITEN[lage.art] ? lage.art : null;
    // (eine neue Arbeit beginnt in ihrer Ausgangshaltung, nicht mitten im Schwung)
    if (art !== z.art) { z.artAlt = z.art; z.art = art; if (art) z.artStart = z.t; }
    W.gehen += ((lage.geht ? 1 : 0) - W.gehen) * (1 - Math.exp(-dt * 7));
    W.arbeit += ((art && !lage.geht && !lage.sitzt ? 1 : 0) - W.arbeit) * rate;
    W.sitzen += ((lage.sitzt ? 1 : 0) - W.sitzen) * (1 - Math.exp(-dt * 6));
    W.knien += ((lage.kniet ? 1 : 0) - W.knien) * (1 - Math.exp(-dt * 3.5));
    z.zeigt += ((lage.zeigt ? 1 : 0) - z.zeigt) * rate;

    const T = teile, aus = T.aus;
    for (const h of [T.stehen, T.gehen, T.arbeit, T.sitzen, T.knien, aus]) Object.assign(h, haltung());
    stehen(T.stehen, b, z.t, g);
    if (W.gehen > 0.001) gehen(T.gehen, b, lage.phase, g, lage.traegt);
    const A = ARBEITEN[z.art || z.artAlt];
    if (A && W.arbeit > 0.001) {
      const dauer = A.dauer || B.hammerSek;
      z.u = lage.art === 'schmied' ? lage.artT % 1 : ((z.t - (z.artStart || 0)) / dauer) % 1;
      arbeit(T.arbeit, A, z.u);
    }
    if (W.sitzen > 0.001) sitzen(T.sitzen, b, z.t, lage.isst);
    if (W.knien > 0.001) knien(T.knien, b, z.t);
    // Mischen: Sitzen und Gehen vor der Arbeit, der Rest ist Stehen; Knien wie Sitzen
    const wk = W.knien * (1 - W.sitzen), ws = W.sitzen, wg = W.gehen * (1 - ws - wk), wa = W.arbeit * (1 - ws - wk) * (1 - wg), wst = Math.max(0, 1 - ws - wk - wg - wa);
    mischeIn(aus, T.stehen, wst); mischeIn(aus, T.gehen, wg); mischeIn(aus, T.arbeit, wa); mischeIn(aus, T.sitzen, ws); mischeIn(aus, T.knien, wk);
    // Mit dem Eimer in der Hand auch im Stehen: Arm gestreckt, Rumpf ein wenig zur anderen Seite
    if (lage.traegt && !lage.sitzt && wa < 0.5) {
      const k = (1 - wg) * (1 - wa * 2);
      aus.l[0] = mische(aus.l[0], LAST.arm[0], k); aus.l[1] = mische(aus.l[1], LAST.arm[1], k); aus.l[2] = mische(aus.l[2], LAST.arm[2], k);
      aus.ober[2] = mische(aus.ober[2], LAST.seite * 0.7, k);
    }
    // Sprechen: die linke Hand erklärt, der Kopf nickt
    if (z.zeigt > 0.001 && !lage.liegt) {
      const R = RUHE.spricht, k = z.zeigt;
      aus.l[0] = mische(aus.l[0], R.arm[0] + R.schwung[0] * Math.sin(z.t * R.schwung[1]), k);
      aus.l[1] = mische(aus.l[1], R.arm[1], k); aus.l[2] = mische(aus.l[2], R.arm[2] + 0.1 * Math.sin(z.t * 2), k);
      aus.kopf += R.nicken[0] * Math.sin(z.t * R.nicken[1]) * k;
    }
    // Liegen (Bett): alles gestreckt
    z.liegt += ((lage.liegt ? 1 : 0) - z.liegt) * (1 - Math.exp(-dt * 8));
    if (z.liegt > 0.001) { const k = 1 - z.liegt; for (const f of ['hub', 'becken', 'rollen', 'kopf', 'kopfHub']) aus[f] *= k; for (let i = 0; i < 3; i++) { aus.ober[i] *= k; aus.r[i] = mische(0.05, aus.r[i], k); aus.l[i] = mische(0.05, aus.l[i], k); } for (let i = 0; i < 2; i++) { aus.huefte[i] *= k; aus.knie[i] *= k; } }
    // Bei einer Geste (Hand schütteln, umarmen) aufrecht und mit gestreckten Armen; die Geste stellt die Schultern
    if (lage.geste) { aus.ober[0] = aus.ober[1] = aus.ober[2] = 0; aus.becken = aus.rollen = 0; aus.r[2] = aus.l[2] = 0; }

    // Auf die Gelenke
    m.koerper.position.y = aus.hub; m.koerper.rotation.set(0, aus.becken, aus.rollen);
    m.ober.rotation.set(aus.ober[0], aus.ober[1], aus.ober[2]);
    if (!lage.geste) {
      m.arme[0].rotation.set(aus.r[0], 0, -aus.r[1]); m.arme[1].rotation.set(aus.l[0], 0, aus.l[1]);
    }
    // (Drall des rechten Unterarms bei Werkzeug mit zwei Händen: Der Stiel liegt vor dem Körper)
    const drall = A && A.drall && !lage.geste ? A.drall * wa : 0;
    m.ellbogen[0].rotation.set(-aus.r[2], drall, 0); m.ellbogen[1].rotation.set(-aus.l[2], 0, 0);
    m.beine.forEach((q, i) => { q.ober.rotation.set(-aus.huefte[i], 0, 0); q.unter.rotation.set(aus.knie[i], 0, 0); });
    if (m.rock) {
      const s = klemme(aus.rock, 0, 1);
      m.rock.oben.rotation.x = -1.5 * s + (W.gehen > 0.01 ? 0 : 0); m.rock.unten.rotation.x = 1.45 * s + (1 - s) * (lage.geht ? 0.05 * Math.sin(lage.phase) : 0);
    }
    // Kopf: gleicht die Rumpfneigung aus, nickt im Gang, sieht zur Figur (lage.kopfGier) und hält den Blick gegen die
    // Drehung der Schultern
    m.kopf.rotation.set(-aus.ober[0] * 0.6 + aus.kopf, (lage.kopfGier || 0) - aus.ober[1] - aus.becken, -aus.ober[2] * 0.5);
    m.kopf.position.y = (m.kopf.userData.y0 !== undefined ? m.kopf.userData.y0 : m.kopf.position.y) - aus.kopfHub;
    // Zweite Hand an den Stiel des Werkzeugs (Hacke, Beil, Flegel)
    const zh = A && A.zweiteHand && ZWEITE_HAND[z.art || z.artAlt];
    const wz = zh && !lage.geste ? weich(wa) : 0;
    z.zweite = wz;
    if (wz > 0.01) {
      m.wurzel.updateMatrixWorld(true);
      const v = werkzeugLage(m.armGelenke[0]);
      ZIEL.set(zh[0] + v.x, zh[1] + v.y, zh[2]); m.ellbogen[0].localToWorld(ZIEL);
      greifeArm(m.ober, m.armGelenke[1], ZIEL, wz, null, true);
    }
    // (die linke Schulter folgt höchstens mit 9 rad/s und der linke Ellbogen mit 7 rad/s: Endet der Griff an einem Stiel,
    // der sich gerade wegbewegt, streckt sich der Arm sonst in wenigen Bildern)
    // (nur solange der Griff nicht voll ist: Im vollen Griff folgt die Hand dem Stiel auch im schnellen Schwung)
    const q = m.arme[1].quaternion, begrenzt = wz < 0.99;
    if (z.qL && dt > 0 && begrenzt) {
      const w = 2 * Math.acos(Math.min(1, Math.abs(q.dot(z.qL)))), qmax = 9 * dt;
      if (w > qmax) q.copy(z.qL.clone().slerp(q, qmax / w));
    }
    z.qL = (z.qL || q.clone()).copy(q);
    const ell = m.ellbogen[1].rotation.x, max = 7 * dt;
    if (z.ellL !== undefined && dt > 0 && begrenzt) m.ellbogen[1].rotation.x = z.ellL + klemme(ell - z.ellL, -max, max);
    z.ellL = m.ellbogen[1].rotation.x;
    // (Kontrolle für Tests: Abstand der linken Hand zum Griffpunkt am Stiel, nach allen Begrenzungen)
    if (wz > 0.01) { m.wurzel.updateMatrixWorld(true); m.armGelenke[1].griff.getWorldPosition(hilf); z.griffAbstand = wz > 0.99 ? hilf.distanceTo(ZIEL) : null; } else z.griffAbstand = null;
    z.werte = aus;
  }

  return { stelle, gangart, ZWEITE_HAND };
}
