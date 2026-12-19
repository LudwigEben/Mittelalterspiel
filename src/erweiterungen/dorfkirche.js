// Dorfkirche und Pfarrer (Mega-Auftrag N3). Der Pfarrer folgt seinem Tagesplan (Erweiterung „alltag“, Daten in
// src/daten/alltag.js); hier geschieht, was er an seinen Plätzen in der Kirche tut: Er läutet (am Sonntag und an Festen
// kommt die Gemeinde), legt an der Truhe die Messgewänder an (Farbe nach dem Kirchenjahr), hält am Altar die Messe in
// kurzen, ruhigen Abschnitten (Verneigung, Weihrauch, Gebet mit erhobenen Händen, Wandlung, Segen) und legt die Gewänder
// wieder ab. Der Gewandwechsel ist eine weiche Überblendung der Gestalt (Erweiterung „figurbau“). Ändert sich der Plan
// mitten in der Messe (Zeitraffer, Laden, Sprung der Uhr), bricht der Ablauf sauber ab: Haltung, Rauchfass, Seil und
// Gewand gehen in den Alltag zurück. Dazu Kerzen und Öllampe (Flackern, Licht aus dem Vorrat der Feuerlichter) und
// Weihrauch, der aufsteigt und bei offener Tür mit dem Wind zieht. Stellschrauben: CONFIG.kirche (src/config/kirche.js).
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { PFARRER, KIRCHENJAHR, MESSE } from '../daten/kirche.js';
import { personAusDaten } from '../figur/person.js';
import { werkzeugLage } from '../figur/gelenke.js';
import { hyp } from '../kern/mathe.js';

const klemme = (v, a, b) => Math.max(a, Math.min(b, v));
const weich = (t) => { const x = klemme(t, 0, 1); return x * x * (3 - 2 * x); };
// Haltungen der Arme wie in src/dorf/bewegung.js: [vor (negativ: nach vorn hoch), abspreizen, Ellbogen beugen]
const HALTUNG = {
  stehen: { r: [0.05, 0.08, 0.12], l: [0.05, 0.08, 0.12], ober: 0, kopf: 0 },
  verneigung: { r: [-0.15, 0.05, 0.45], l: [-0.15, 0.05, 0.45], ober: 0.42, kopf: 0.18 },
  weihrauch: { r: [-1.2, 0.3, 0.35], l: [-0.55, 0.14, 1.45], ober: 0.04, kopf: 0.08 },
  gebet: { r: [-0.35, 0.55, 1.7], l: [-0.35, 0.55, 1.7], ober: 0, kopf: -0.06 },
  wandlung: { r: [-1.05, 0.15, 1.55], l: [-1.05, 0.15, 1.55], ober: -0.04, kopf: -0.22 },
  segen: { r: [-1.15, 0.22, 1.45], l: [-0.55, 0.14, 1.45], ober: 0, kopf: 0 },
  laeutenOben: { r: [-2.45, -0.08, 0.3], l: [-2.45, -0.08, 0.3], ober: 0, kopf: -0.2 },
  laeutenUnten: { r: [-1.55, -0.06, 0.6], l: [-1.55, -0.06, 0.6], ober: 0.12, kopf: -0.05 },
  ankleiden: { r: [-0.95, 0.12, 0.95], l: [-0.95, 0.12, 0.95], ober: 0.22, kopf: 0.15 },
};
const KIRCHE_ARTEN = ['gebet', 'laeuten', 'ankleiden', 'messe', 'auskleiden'];

export default {
  id: 'dorfkirche', reihenfolge: 290,
  erzeuge(K) {
    const C = K.CONFIG.kirche, D = K.dorf, kirche = D.gebaeude.find((g) => g.id === 'kapelle');
    const b = K.bewohner.liste.find((q) => q.id === 'pfarrer');
    const zustand = { phase: null, phasen: [], t: 0, wechsel: 0, messen: 0, abbrueche: 0, laeutet: 0, gemeinde: 0, segen: 0, tracht: 'alltag', farbe: null, wolken: 0, kerzen: false, fass: false };
    if (!kirche || !b || !kirche.ausstattung) return { zustand };
    const A = kirche.ausstattung, m = b.modell;
    const P = () => { const a = K.erweiterungen.alltag; return a && a.nach && !a.aus ? a.nach.pfarrer || null : null; };
    const stunden = () => K.tageslauf.zustand.stunden;

    // ------------------------------------------------------------------ Kirchenjahr
    // Farbe des Tages, Fest, Sonntag; die Gemeinde kommt am Sonntag und an Festen (KIRCHENJAHR in src/daten/kirche.js)
    function kalender(anteil = K.jahr.werte.anteil, tag = Math.floor(stunden() / 24) + 1) {
      const KJ = KIRCHENJAHR, f = ((anteil % 1) + 1) % 1, fenster = KJ.fensterTage / 365;
      let fest = null;
      for (const q of KJ.feste) { let d = Math.abs(f - q.tag); d = Math.min(d, 1 - d); if (d <= fenster) { fest = q; break; } }
      let farbe = 'gruen', zeit = null;
      for (const q of KJ.zeiten) if (f >= q.von && f < q.bis) { farbe = q.farbe; zeit = q.name; break; }
      if (fest) farbe = fest.farbe;
      const sonntag = (((tag - 1) % KJ.sonntagJeTage) + KJ.sonntagJeTage) % KJ.sonntagJeTage === 0;
      return { farbe, hex: KJ.farben[farbe], fest: fest ? fest.name : null, zeit, sonntag, gemeinde: sonntag || !!fest };
    }

    // ------------------------------------------------------------------ Gewand
    const alltagsPerson = m.person;
    function setzeTracht(art, farbe = null) {
      if (art === zustand.tracht && (art === 'alltag' || farbe === zustand.farbe)) return;
      zustand.tracht = art; zustand.farbe = art === 'alltag' ? null : farbe;
      if (art === 'alltag') m.person = alltagsPerson;
      else {
        const h = KIRCHENJAHR.farben[farbe] ?? KIRCHENJAHR.farben.gruen;
        m.person = personAusDaten({ ...b.daten, ...PFARRER.messe, stola: h, manipel: h, kasel: { farbe: h, gold: 0xc8a24c, akzent: farbe === 'rot' ? 0x2f4f7a : 0x8a2a24 } }, b.daten.id);
      }
      m.personVersion = (m.personVersion || 0) + 1;
      zustand.wechsel++;
      K.ereignisse.melde('pfarrer', { art: 'gewand', tracht: art, farbe });
    }

    // ------------------------------------------------------------------ Rauchfass und Hostie in der rechten Hand
    const bronze = new THREE.MeshLambertMaterial({ color: 0xa8843e }), CF = C.rauchfass;
    // (Kette, Schale und Deckel in einem Netz: ein Bewohner bleibt bei höchstens drei sichtbaren Netzen)
    const fass = new THREE.Mesh(mergeGeometries([
      new THREE.CylinderGeometry(0.004, 0.004, CF.kette, 4).translate(0, -CF.kette / 2, 0),
      new THREE.SphereGeometry(0.055, 10, 5, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2).translate(0, -CF.kette, 0),
      new THREE.ConeGeometry(0.056, 0.085, 10).translate(0, -CF.kette + 0.042, 0)]), bronze);
    fass.name = 'rauchfass';
    const hostie = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.004, 14).rotateX(Math.PI / 2), new THREE.MeshLambertMaterial({ color: 0xf4efe2, emissive: 0x2a2820 }));
    hostie.name = 'hostie';
    {
      // (am rechten Unterarm wie die Werkzeuge des Alltags; die Hand liegt bei y ≈ −0,56 im Maß des Arms)
      const v = werkzeugLage(m.armGelenke[0]);
      m.ellbogen[0].add(fass); fass.position.set(v.x, v.y - 0.56, 0.02);
      m.ellbogen[0].add(hostie); hostie.position.set(v.x + 0.03, v.y - 0.6, 0.06);
    }
    fass.visible = false; hostie.visible = false;
    // Schwingen: lotrecht hängend, um die Querachse des Pfarrers ausgelenkt
    const QW = new THREE.Quaternion(), QP = new THREE.Quaternion(), AX = new THREE.Vector3(), SCH = new THREE.Vector3();
    function stelleFass(winkel) {
      fass.parent.updateWorldMatrix(true, false);
      AX.set(Math.cos(b.gier), 0, -Math.sin(b.gier));
      QW.setFromAxisAngle(AX, winkel);
      fass.parent.getWorldQuaternion(QP);
      fass.quaternion.copy(QP.invert().multiply(QW));
    }

    // ------------------------------------------------------------------ Weihrauch
    const CW = C.weihrauch, NW = CW.wolken.hoch;
    const wolken = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 1), new THREE.MeshLambertMaterial({ color: 0xdcd8d0, emissive: 0x3a3632, transparent: true, opacity: 0.15, depthWrite: false }), NW);
    wolken.name = 'weihrauch'; wolken.frustumCulled = false; wolken.count = NW;
    K.szene.add(wolken);
    const puffs = Array.from({ length: NW }, () => ({ an: false, t: 0, x: 0, y: 0, z: 0, vx: 0, vz: 0 }));
    let wolkenMax = CW.wolken.mittel, ausstoss = 0;
    const M4 = new THREE.Matrix4(), QI = new THREE.Quaternion(), V3 = new THREE.Vector3(), S3 = new THREE.Vector3();
    const kirchenTuer = [...D.objekte.values()].find((o) => o.art === 'tuer' && o.g && o.g.id === 'kapelle') || null;
    function stosse(p) {
      let q = null, alt = -1;
      for (let i = 0; i < wolkenMax; i++) { const w = puffs[i]; if (!w.an) { q = w; break; } if (w.t > alt) { alt = w.t; q = w; } }
      if (!q) return;
      q.an = true; q.t = 0; q.x = p.x; q.y = p.y; q.z = p.z; q.vx = (Math.random() - 0.5) * 0.06; q.vz = (Math.random() - 0.5) * 0.06;
    }
    function wolkenSchritt(dt) {
      // (Zug durch die offene Tür: ein Teil des Winds; sonst steigt der Rauch fast senkrecht und wirbelt leicht)
      const offen = kirchenTuer ? Math.min(1, Math.abs(kirchenTuer.wert || 0)) : 0, wz = K.wetter.zustand;
      const zx = Math.sin(wz.windRichtung || 0) * (wz.windStaerke || 0) * CW.zug * offen, zz = Math.cos(wz.windRichtung || 0) * (wz.windStaerke || 0) * CW.zug * offen;
      const decke = kirche.y0 + kirche.wandH - 0.35;
      let n = 0;
      for (let i = 0; i < NW; i++) {
        const w = puffs[i];
        if (w.an) {
          w.t += dt;
          if (w.t > CW.leben || i >= wolkenMax) w.an = false;
        }
        if (!w.an) { wolken.setMatrixAt(i, M4.makeScale(0, 0, 0)); continue; }
        const u = w.t / CW.leben;
        w.x += (w.vx + zx + 0.03 * Math.sin(w.t * 1.3 + i)) * dt; w.z += (w.vz + zz + 0.03 * Math.cos(w.t * 1.1 + i * 2)) * dt;
        w.y = Math.min(decke, w.y + CW.steigen * dt * (1 - 0.5 * u));
        const s = (CW.groesse[0] + (CW.groesse[1] - CW.groesse[0]) * Math.sqrt(u)) * Math.min(1, w.t * 3) * Math.min(1, (1 - u) * 3);
        wolken.setMatrixAt(i, M4.compose(V3.set(w.x, w.y, w.z), QI, S3.setScalar(Math.max(1e-4, s))));
        n++;
      }
      wolken.instanceMatrix.needsUpdate = true;
      zustand.wolken = n;
    }

    // ------------------------------------------------------------------ Kerzen und Öllampe
    const KC = C.kerzen;
    const orte = [...(kirche.kerzen || []).map((fl) => ({ x: fl.position.x, y: fl.position.y, z: fl.position.z })), ...A.lichter];
    for (const fl of kirche.kerzen || []) fl.visible = false;      // (Etappe M6: einzelne Flammen; jetzt in einem Netz)
    const flammen = new THREE.InstancedMesh(new THREE.ConeGeometry(KC.flamme[0], KC.flamme[1], 6).translate(0, KC.flamme[1] / 2, 0), new THREE.MeshBasicMaterial({ color: 0xffd27a }), orte.length);
    flammen.name = 'kerzen-flammen'; flammen.frustumCulled = false;
    kirche.innenGruppe.add(flammen);
    const altar = orte.slice(0, 2), lampe = orte[orte.length - 1];
    const altarLicht = { x: (altar[0].x + altar[1].x) / 2, y: altar[0].y - 0.75, z: (altar[0].z + altar[1].z) / 2, haus: kirche, kraft: KC.kraft, flackern: 1, aus: true, kerze: true };
    const lampenLicht = { x: lampe.x, y: lampe.y - 0.75 - 0.3, z: lampe.z, haus: kirche, kraft: KC.lampeKraft, flackern: 1, aus: false, kerze: true };
    if (D.lichtquellen) D.lichtquellen.push(altarLicht, lampenLicht);
    let zeitK = 0;
    function kerzenSchritt(dt, an) {
      zeitK += dt;
      zustand.kerzen = an; altarLicht.aus = !an;
      for (let i = 0; i < orte.length; i++) {
        const o = orte[i], brennt = i === orte.length - 1 || an, t = zeitK * KC.tempo + i * 1.7;
        const f = 1 + KC.flackern * (0.55 * Math.sin(t) + 0.3 * Math.sin(t * 2.31 + 1.3) + 0.15 * Math.sin(t * 5.17 + 0.4));
        flammen.setMatrixAt(i, M4.compose(V3.set(o.x, o.y, o.z), QI, S3.set(brennt ? f : 0, brennt ? f * (0.9 + 0.2 * Math.sin(t * 1.7)) : 0, brennt ? f : 0)));
        if (i === 0) altarLicht.flackern = f;
        if (i === orte.length - 1) lampenLicht.flackern = 0.8 + 0.2 * f;
      }
      flammen.instanceMatrix.needsUpdate = true;
    }

    // ------------------------------------------------------------------ Haltung als Geste des Bewohners
    // (Die Geste stellt Schultern und Ellbogen nach dem Gang; ziel: Haltung, k: Gewicht 0 … 1 weich nachgeführt)
    const H0 = HALTUNG.stehen, jetzt = { r: [...H0.r], l: [...H0.l], ober: 0, kopf: 0 };
    let ziel = null, gewicht = 0, gesteAn = false, zug = null;
    function haltung(name) { ziel = HALTUNG[name] || null; }
    function geste(bb, mm, dt) {
      const soll = ziel && bb.haelt <= 0 ? 1 : 0, rate = 1 - Math.exp(-dt * (3.2 / C.uebergang));
      gewicht += (soll - gewicht) * rate;
      const Z = ziel || H0;
      for (let k = 0; k < 3; k++) { jetzt.r[k] += (Z.r[k] - jetzt.r[k]) * rate; jetzt.l[k] += (Z.l[k] - jetzt.l[k]) * rate; }
      jetzt.ober += ((Z.ober || 0) - jetzt.ober) * rate; jetzt.kopf += ((Z.kopf || 0) - jetzt.kopf) * rate;
      const w = gewicht, mix = (a, c) => a + (c - a) * w;
      const r = jetzt.r.map((v, k) => mix(H0.r[k], v)), l = jetzt.l.map((v, k) => mix(H0.l[k], v));
      mm.arme[0].rotation.set(r[0], 0, -r[1]); mm.arme[1].rotation.set(l[0], 0, l[1]);
      mm.ellbogen[0].rotation.set(-r[2], 0, 0); mm.ellbogen[1].rotation.set(-l[2], 0, 0);
      mm.ober.rotation.x = jetzt.ober * w; mm.kopf.rotation.x += jetzt.kopf * w;
      if (!ziel && gewicht < 0.02) { gesteAn = false; return false; }
      return true;
    }
    function gesteEin() { if (!gesteAn) { gesteAn = true; for (let k = 0; k < 3; k++) { jetzt.r[k] = H0.r[k]; jetzt.l[k] = H0.l[k]; } jetzt.ober = 0; jetzt.kopf = 0; gewicht = 0; } b.geste = geste; }

    // ------------------------------------------------------------------ Ablauf
    let lauf = null;       // { art: 'laeuten' | 'ankleiden' | 'messe' | 'auskleiden' | 'segen', t, i (Abschnitt), drehung }
    const glocke = () => K.erweiterungen.klang || null, seil = () => K.erweiterungen.gelaeut || null;
    function beende(abbruch) {
      if (!lauf) return;
      if (abbruch) zustand.abbrueche++;
      if (lauf.drehung) { const Q = P(); if (Q && Q.platz) Q.platz.gier = lauf.drehung; }
      if (lauf.art === 'laeuten' && seil()) seil().setzeZug(0);
      lauf = null; haltung(null);
      fass.visible = false; hostie.visible = false; zustand.fass = false;
      zustand.phase = null;
      K.ereignisse.melde('pfarrer', { art: abbruch ? 'abbruch' : 'ende' });
    }
    function beginne(art) {
      beende(true);
      lauf = { art, t: 0, i: 0, drehung: null, fertig: false };
      zustand.phase = art; zustand.phasen.push(art);
      if (zustand.phasen.length > 40) zustand.phasen.splice(0, zustand.phasen.length - 40);
      gesteEin();
      if (art === 'laeuten') {
        const kal = kalender(), n = kal.gemeinde ? C.laeuten.schlaegeSonntag : C.laeuten.schlaegeWerktag;
        lauf.dauer = (n / 2) * (K.CONFIG.klang.glocke.abstandSek * 2) + 0.6;
        if (glocke()) glocke().laeute(n);
        zustand.laeutet++;
        if (kal.gemeinde) { zustand.gemeinde++; K.ereignisse.melde('glocke', { art: 'gelaeutet', pfarrer: true, dauer: C.gemeindeStunden }); }
      } else if (art === 'messe') { zustand.messen++; K.ereignisse.melde('pfarrer', { art: 'messe', kalender: kalender() }); }
    }
    function messeSchritt(dt) {
      const Q = P(), A0 = MESSE[lauf.i];
      if (b.haelt > 0) { fass.visible = false; hostie.visible = false; zustand.fass = false; return; }      // (im Gespräch ruht der Ablauf)
      lauf.t += dt;
      const id = A0.id;
      if (zustand.phase !== id) { zustand.phase = id; zustand.phasen.push(id); if (zustand.phasen.length > 40) zustand.phasen.shift(); }
      haltung(id);
      fass.visible = id === 'weihrauch'; zustand.fass = fass.visible;
      hostie.visible = id === 'wandlung';
      if (id === 'weihrauch' && b.sichtbar) {
        stelleFass(CF.ausschlag * Math.sin((lauf.t * 2 * Math.PI) / CF.periode));
        ausstoss -= dt;
        if (ausstoss <= 0) { ausstoss = CW.takt; fass.updateWorldMatrix(true, false); V3.set(0, -CF.kette, 0).applyMatrix4(fass.matrixWorld); stosse(V3); }
      }
      if (id === 'segen' && Q && Q.platz && lauf.drehung === null) { lauf.drehung = Q.platz.gier; Q.platz.gier = lauf.drehung + Math.PI; }
      if (lauf.t >= A0.sek) {
        if (id === 'segen' && Q && Q.platz && lauf.drehung !== null) { Q.platz.gier = lauf.drehung; lauf.drehung = null; }
        lauf.t = 0;
        // (nach dem Segen beginnt es wieder beim Gebet)
        lauf.i = lauf.i + 1 < MESSE.length ? lauf.i + 1 : MESSE.findIndex((q) => q.id === 'gebet');
      }
    }
    function schritt(dt, lage) {
      const Q = P(), art = Q ? Q.art : null, da = !!Q && Q.modus === 'da';
      const sofort = !b.sichtbar || (lage && lage.raffer) || K.tageslauf.imZeitraffer;
      // Gewand passend zum Plan (auch nach Sprüngen der Uhr, Laden und Zeitraffer)
      // (ohne Tagesplan, etwa in Tests mit festen Abläufen, bleibt das Gewand, wie es gesetzt wurde)
      if (Q && art === 'messe' && zustand.tracht !== 'messe') setzeTracht('messe', kalender().farbe);
      if (Q && !KIRCHE_ARTEN.includes(art) && zustand.tracht === 'messe') setzeTracht('alltag');
      // Läuten, Ankleiden, Messe, Auskleiden an ihrem Platz
      const ziel2 = da && ['laeuten', 'ankleiden', 'messe', 'auskleiden'].includes(art) ? art : null;
      // (Die Messe endet regulär, wenn der Plan zum Auskleiden weitergeht; jeder andere Wechsel ist ein Abbruch)
      if (lauf && lauf.art !== 'segen' && lauf.art !== ziel2) beende(lauf.art === 'messe' ? art !== 'auskleiden' : !lauf.fertig);
      if (ziel2 && !lauf) {
        if (ziel2 === 'ankleiden' && zustand.tracht === 'messe') { /* schon angekleidet */ }
        else if (ziel2 === 'auskleiden' && zustand.tracht === 'alltag') { /* schon abgelegt */ }
        else if (!(ziel2 === 'laeuten' && zustand.gelaeutetUm === Math.floor(stunden()))) beginne(ziel2);
      }
      if (lauf) {
        if (lauf.art === 'laeuten') {
          zustand.gelaeutetUm = Math.floor(stunden());
          lauf.t += dt;
          const T = K.CONFIG.klang.glocke.abstandSek * 2, u = (lauf.t % T) / T, k = u < 0.45 ? weich(u / 0.45) : 1 - weich((u - 0.45) / 0.55);
          haltung(k > 0.5 ? 'laeutenUnten' : 'laeutenOben');
          if (seil()) seil().setzeZug(k * C.laeuten.hub / Math.max(0.01, K.CONFIG.gelaeut.hub));
          if (lauf.t >= lauf.dauer || sofort) { if (seil()) seil().setzeZug(0); lauf.fertig = true; haltung(null); lauf = null; zustand.phase = null; }
        } else if (lauf.art === 'ankleiden' || lauf.art === 'auskleiden') {
          lauf.t += dt;
          haltung('ankleiden');
          const halb = sofort || lauf.t >= C.ankleidenSek / 2;
          if (halb && !lauf.gewechselt) { lauf.gewechselt = true; if (lauf.art === 'ankleiden') setzeTracht('messe', kalender().farbe); else setzeTracht('alltag'); }
          if (lauf.t >= C.ankleidenSek || sofort) { lauf.fertig = true; haltung(null); lauf = null; zustand.phase = null; }
        } else if (lauf.art === 'messe') messeSchritt(dt);
        else if (lauf.art === 'segen') { lauf.t += dt; haltung('segen'); if (lauf.t >= 2.6) { lauf = null; haltung(null); zustand.phase = null; } }
      }
      kerzenSchritt(dt, KIRCHE_ARTEN.includes(art) && !!Q && (Q.modus === 'da' || hyp(b.pos.x - kirche.wx, b.pos.z - kirche.wz) < 10));
    }
    // Segen auf Wunsch (Auswahlfeld im Gespräch, Erweiterung „auftraege“): kurze Geste, wenn er gerade nichts tut
    K.ereignisse.an('gespraech', (d) => {
      if (d.wer !== 'pfarrer' || d.art !== 'segen') return;
      zustand.segen++;
      if (!lauf) { lauf = { art: 'segen', t: -1.2, i: 0, drehung: null, fertig: false }; gesteEin(); }
    });
    function bild(dt) {
      const kam = K.kam.kamera.position, nah = hyp(kam.x - kirche.wx, kam.z - kirche.wz) < CW.sichtweite;
      wolken.visible = nah;
      if (nah) wolkenSchritt(dt);
    }
    function qualitaet(q, name) { wolkenMax = CW.wolken[name] ?? CW.wolken.mittel; }
    function neu() { beende(false); setzeTracht('alltag'); for (const w of puffs) w.an = false; zustand.gelaeutetUm = null; }

    return {
      zustand, kalender, setzeTracht, schritt, bild, qualitaet, neu, wende: neu,
      fass, hostie, wolken, flammen, lichter: { altar: altarLicht, lampe: lampenLicht },
      get lauf() { return lauf; },
      haltungen: HALTUNG,
    };
  },
};
