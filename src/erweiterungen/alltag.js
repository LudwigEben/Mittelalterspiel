// Alltag der Dorfbewohner (Etappe M8). Jeder Bewohner hat eine Wohnung und einen Tagesplan (src/daten/alltag.js):
// daheim am Herd, essen am Tisch, schlafen im Bett, arbeiten im Haus, auf dem Feld, im Garten, am Holzstoß, in der
// Scheune, am Backofen, am Dorffeuer, und dazwischen sein bisheriger Ablauf (Wasser holen, Runde gehen, schmieden,
// stehen). Die Wege laufen über ein Wegenetz im Dorf; Türen öffnen und schließen die Bewohner selbst. Wo keiner
// hinsieht (fern, im Zeitraffer), stehen sie gleich am Ziel. Dazu: Die Dorffeuer brennen nur nachts und im Winter;
// nach dem Läuten der Glocke kommen die Leute in die Kirche; Nachbarn sagen, wo jemand gerade ist; Schlafende
// antworten nur kurz. Gespeichert wird nichts: Nach dem Laden steht jeder dort, wohin ihn sein Plan gerade führt.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { WOHNUNG, HAUS, ORTE, NETZ, PLAENE, WO, SCHLAF } from '../daten/alltag.js';
import { PLAETZE as KIRCHE_PLAETZE } from '../daten/kirche.js';
import { LEUTE } from '../daten/auftraege.js';
import { hyp } from '../kern/mathe.js';
import { werkzeugLage } from '../figur/gelenke.js';

export default {
  id: 'alltag',
  reihenfolge: 285,
  erzeuge(K) {
    const C = K.CONFIG.alltag, M = K.DORF.mitte, D = K.dorf, gel = K.gelaende, f = K.f;
    const stunden = () => K.tageslauf.zustand.stunden;
    const uhr = () => ((stunden() % 24) + 24) % 24;
    const jz = () => K.jahr.werte.jahreszeit;
    const rel = (x, z) => ({ x: M.x + x, z: M.z + z });
    const geb = (id) => D.gebaeude.find((g) => g.id === id);
    const tueren = new Map([...D.objekte.values()].filter((o) => o.art === 'tuer').map((o) => [o.g.id, o]));
    const hausMitTuer = (x, z) => { const g = D.innen(x, z); return g && tueren.has(g.id) ? g : null; };
    const boden = (x, z) => K.bewohner.boden(x, z);
    const kamNah = (b, r) => { const k = K.kam ? K.kam.kamera.position : f.pos; return hyp(k.x - b.pos.x, k.z - b.pos.z) < r; };
    let nr = 0;

    // ------------------------------------------------------------------ Dorffeuer: nachts und im Winter
    const dorfFeuer = ['feuer1', 'feuer2'].map((id) => D.feuer.find((q) => q.id === id)).filter(Boolean);
    const feuerZiele = dorfFeuer.map((q) => D.ziele.find((t) => t.art === 'feuer' && t.feuer === q) || null);
    const feuerSoll = () => jz() === 'winter' || uhr() >= C.feuer.ab || uhr() < C.feuer.bis;
    let brennt = null;
    function setzeFeuer(an) {
      if (brennt === an) return;
      brennt = an;
      dorfFeuer.forEach((q, i) => {
        q.aus = !an; q.flamme.visible = an;
        const j = D.feuer.indexOf(q);
        if (an && j < 0) D.feuer.push(q); else if (!an && j >= 0) D.feuer.splice(j, 1);
        if (feuerZiele[i]) feuerZiele[i].aktiv = an;
      });
      K.ereignisse.melde('dorffeuer', { an });
    }

    // ------------------------------------------------------------------ Wegenetz (beim ersten Gebrauch)
    const R = 0.32;
    function frei(ax, az, bx, bz) {
      const d = hyp(bx - ax, bz - az), n = Math.max(1, Math.ceil(d / 0.45));
      for (let i = 0; i <= n; i++) {
        const x = ax + (bx - ax) * (i / n), z = az + (bz - az) * (i / n);
        if (K.physik.blockiert(x, z, boden(x, z), R) || gel.wassertiefe(x, z) > 0.3) return false;
      }
      return true;
    }
    let netz = null;
    function baueNetz() {
      const kn = NETZ.map(([x, z]) => ({ ...rel(x, z), kanten: [] }));
      for (const o of tueren.values()) {
        const [a, n] = o.ziel.anker, d = hyp(a.x - n.x, a.z - n.z);
        const ka = { x: a.x, z: a.z, kanten: [] }, ki = { x: n.x, z: n.z, kanten: [], innen: o.g };
        ka.kanten.push({ n: ki, d, tuer: o, soll: 1 }); ki.kanten.push({ n: ka, d, tuer: o, soll: -1 });
        kn.push(ka, ki);
      }
      const aussen = kn.filter((k) => !k.innen);
      for (let i = 0; i < aussen.length; i++) for (let j = i + 1; j < aussen.length; j++) {
        const a = aussen[i], b = aussen[j], d = hyp(a.x - b.x, a.z - b.z);
        if (d > C.netzWeite || !frei(a.x, a.z, b.x, b.z)) continue;
        a.kanten.push({ n: b, d }); b.kanten.push({ n: a, d });
      }
      netz = { kn, aussen, innen: new Map(kn.filter((k) => k.innen).map((k) => [k.innen.id, k])) };
      K.ereignisse.melde('alltag', { art: 'netz', knoten: kn.length, kanten: kn.reduce((s, k) => s + k.kanten.length, 0) / 2 });
    }
    function naechste(p) {
      return netz.aussen.map((k) => ({ k, d: hyp(k.x - p.x, k.z - p.z) })).filter((q) => q.d < C.netzWeite).sort((a, b) => a.d - b.d)
        .slice(0, 8).filter((q) => frei(p.x, p.z, q.k.x, q.k.z)).slice(0, 4).map((q) => q.k);
    }
    // Weg von p nach z (z.haus: Haus des Ziels, sonst bestimmt): Schritte { x, z } bzw. { x, z, tuer, soll }
    function weg(p, z) {
      if (!netz) baueNetz();
      const hv = hausMitTuer(p.x, p.z), hn = z.haus !== undefined ? z.haus : hausMitTuer(z.x, z.z);
      if (hv === hn && (hv || frei(p.x, p.z, z.x, z.z))) return [{ x: z.x, z: z.z }];
      const anfang = hv ? [netz.innen.get(hv.id)] : naechste(p), ende = new Set(hn ? [netz.innen.get(hn.id)] : naechste(z));
      const dist = new Map(), vor = new Map(), offen = [];
      for (const k of anfang) if (k) { dist.set(k, hyp(k.x - p.x, k.z - p.z)); offen.push(k); }
      let best = null, bestD = Infinity;
      while (offen.length) {
        offen.sort((a, b) => dist.get(a) - dist.get(b));
        const k = offen.shift(), dk = dist.get(k);
        if (dk >= bestD) break;
        if (ende.has(k)) { const t = dk + hyp(k.x - z.x, k.z - z.z); if (t < bestD) { bestD = t; best = k; } }
        for (const e of k.kanten) {
          const nd = dk + e.d;
          if (nd < (dist.has(e.n) ? dist.get(e.n) : Infinity)) { dist.set(e.n, nd); vor.set(e.n, { k, e }); if (!offen.includes(e.n)) offen.push(e.n); }
        }
      }
      if (!best) return [{ x: z.x, z: z.z }];
      const kette = [];
      for (let k = best; k; k = vor.has(k) ? vor.get(k).k : null) kette.unshift({ k, e: vor.has(k) ? vor.get(k).e : null });
      const schritte = kette.map(({ k, e }) => (e && e.tuer ? { x: k.x, z: k.z, tuer: e.tuer, soll: e.soll } : { x: k.x, z: k.z }));
      schritte.push({ x: z.x, z: z.z });
      return schritte;
    }

    // ------------------------------------------------------------------ Werkzeug in der Hand (Feld, Holz, Dreschen)
    const matWerk = new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true });
    function farbig(g, hex) {
      g = g.index ? g.toNonIndexed() : g;
      if (g.attributes.uv) g.deleteAttribute('uv');
      const c = new THREE.Color(hex), n = g.attributes.position.count, a = new Float32Array(n * 3);
      for (let i = 0; i < n; i++) { a[i * 3] = c.r; a[i * 3 + 1] = c.g; a[i * 3 + 2] = c.b; }
      g.setAttribute('color', new THREE.BufferAttribute(a, 3));
      return g;
    }
    const HOLZ = 0x6b5034, EISEN = 0x4a4a50;
    const WERKZEUG = {
      // (im Raum des rechten Arms: Die Hand liegt bei y ≈ −0.56)
      hacke: () => mergeGeometries([farbig(new THREE.CylinderGeometry(0.018, 0.02, 1.25, 5).rotateX(1.25).translate(0, -0.42, 0.5), HOLZ), farbig(new THREE.BoxGeometry(0.16, 0.03, 0.12).translate(0, -0.25, 1.08), EISEN)]),
      beil: () => mergeGeometries([farbig(new THREE.CylinderGeometry(0.018, 0.02, 0.62, 5).rotateX(1.45).translate(0, -0.58, 0.22), HOLZ), farbig(new THREE.BoxGeometry(0.03, 0.13, 0.11).translate(0, -0.6, 0.5), EISEN)]),
      dreschen: () => mergeGeometries([farbig(new THREE.CylinderGeometry(0.018, 0.02, 1.3, 5).rotateX(1.3).translate(0, -0.42, 0.55), HOLZ), farbig(new THREE.CylinderGeometry(0.03, 0.03, 0.55, 5).rotateX(0.2).translate(0, -0.42, 1.3), 0x7a6040)]),
    };
    function werkzeug(P, art) {
      const b = P.b;
      if (!P.werk) P.werk = {};
      for (const [k, m] of Object.entries(P.werk)) m.visible = k === art;
      if (!art || !WERKZEUG[art] || P.werk[art]) return;
      const m = new THREE.Mesh(WERKZEUG[art](), matWerk);
      // (Mega-Auftrag 5.2: am rechten Unterarm; der Versatz hält die Form an der bisherigen Stelle der Hand)
      m.castShadow = true;
      if (b.modell.ellbogen) { const v = werkzeugLage(b.modell.armGelenke[0]); b.modell.ellbogen[0].add(m); m.position.set(v.x, v.y, 0); } else b.modell.arme[0].add(m);
      P.werk[art] = m;
    }

    // ------------------------------------------------------------------ Pläne
    const leute = K.bewohner.liste.filter((b) => PLAENE[b.id]).map((b) => {
      const P = { b, id: b.id, plan: PLAENE[b.id], haus: geb(WOHNUNG[b.id]), art: null, platz: null, weg: [], i: 0, modus: 'neu', fest: 0, abstand: Infinity, tuerZu: null, sitz: null, kirche: -1, gestoert: false };
      P.routineSitz = b.art === 'sitzt' && b.daten.routine ? D.sitze.get(b.daten.routine.sitz) || null : null;
      if (P.routineSitz) P.routineSitz.besetzt = false;
      // (Testschalter wie bei den Hunden: Ältere Tests prüfen die festen Abläufe aus Stufe 4a ohne Tagesplan)
      if (!globalThis.__testAlltagAus) b.fuehrung = (bb, dt, ff, gehe) => fuehre(P, dt, gehe);
      return P;
    });
    const aus = !!globalThis.__testAlltagAus;
    if (aus) for (const P of leute) if (P.routineSitz) P.routineSitz.besetzt = true;
    const nach = Object.fromEntries(leute.map((P) => [P.id, P]));
    const kirche = geb('kapelle');
    function planArt(P) {
      // (Andacht; springt die Uhr zurück, etwa im Testmenü, verfällt sie)
      if (P.kirche > stunden() + (P.kircheDauer || C.kirche.dauer) * 1.5) P.kirche = -1;
      if (P.kirche > stunden()) return 'kirche';
      if (P.herde) return 'herde';
      const u = uhr(), plan = P.plan;
      let e = plan[plan.length - 1];
      for (const q of plan) if (u >= q[0]) e = q;
      let art = e[1];
      const z = e[2] || {};
      if (z.winter && jz() === 'winter') art = z.winter;
      if (z.nurWenn === 'feuer' && !brennt) art = z.sonst || 'herd';
      if (art === 'feuer' && !brennt) art = 'herd';
      if (art === 'feld' && jz() === 'winter') art = 'holz';
      return art;
    }
    // (frei: niemand sitzt dort, und kein anderer ist schon auf dem Weg dorthin)
    const sitzFrei = (s, P) => !!s && !s.besetzt && !leute.some((Q) => Q !== P && Q.platz && Q.platz.s === s && Q.modus !== 'neu');
    function platz(P, art) {
      const H = HAUS[P.haus.id] || {}, w = (lx, lz) => D.welt(P.haus, lx, lz);
      const ausHaus = (q, pose) => {
        if (q.sitz) { const s = D.sitze.get(q.sitz); if (sitzFrei(s, P)) return { art: 'sitz', s, pose }; }
        if (q.stand) { const p = w(q.stand[0], q.stand[1]); return { art: 'stand', x: p.x, z: p.z, gier: q.stand[2] + P.haus.dreh, arbeit: q.arbeit || null, haus: P.haus }; }
        return null;
      };
      if (art === 'herd' || art === 'tisch' || art === 'arbeit') {
        const pose = art === 'tisch' ? 'isst' : 'sitzt';
        const p = (H[art] && ausHaus(H[art], pose)) || (H[`${art}2`] && ausHaus(H[`${art}2`], pose)) || (H.herd && ausHaus(H.herd, 'sitzt')) || (H.herd2 && ausHaus(H.herd2, 'sitzt'));
        if (p) return p;
        const m = w(0, 0.6); return { art: 'stand', x: m.x, z: m.z, gier: P.haus.dreh, haus: P.haus };
      }
      if (art === 'bett') {
        const bett = D.ziele.find((t) => t.art === 'bett' && D.innen(t.x, t.z) === P.haus);
        if (!bett) return platz(P, 'herd');
        const oben = H.aufstieg && bett.y > P.haus.y0 + 1.5, a = oben ? w(H.aufstieg[0], H.aufstieg[1]) : { x: bett.ax, z: bett.az };
        // (zwei in einem Bett: nebeneinander)
        const zweiter = leute.some((Q) => Q !== P && Q.haus === P.haus && Q.art === 'bett' && Q.bettSeite === -1);
        P.bettSeite = zweiter ? 1 : -1;
        return { art: 'bett', bett, x: a.x, z: a.z, haus: P.haus, oben };
      }
      // Mega-Auftrag N3: Plätze des Pfarrers in der Kirche (Gebet kniend vor dem Altar, Glockenseil, Truhe, Altar)
      if (art === 'gebet' || art === 'ankleiden' || art === 'auskleiden' || art === 'messe') {
        const q = KIRCHE_PLAETZE[art === 'gebet' ? 'gebet' : art === 'messe' ? 'messe' : 'truhe'], p = D.welt(kirche, q[0], q[1]);
        return { art: 'stand', x: p.x, z: p.z, gier: q[2] + kirche.dreh, haus: kirche, kniet: art === 'gebet' };
      }
      if (art === 'laeuten') {
        const S = kirche.seil;
        return { art: 'stand', x: S.stand.x, z: S.stand.z, gier: S.gier, haus: kirche };
      }
      if (art === 'kirche') {
        for (const s of D.sitze.values()) if (s.id && s.id.startsWith('kirche-bank') && sitzFrei(s, P)) return { art: 'sitz', s, pose: 'sitzt' };
        const st = C.kirche.stehen[nr++ % C.kirche.stehen.length], p = D.welt(kirche, st[0], st[1]);
        return { art: 'stand', x: p.x, z: p.z, gier: kirche.dreh + Math.PI, haus: kirche };
      }
      if (art === 'feuer') {
        const s = D.sitze.get(ORTE.feuer[P.id]);
        if (sitzFrei(s, P)) return { art: 'sitz', s, pose: 'sitzt' };
        return platz(P, 'herd');
      }
      const o = ORTE[art] && ORTE[art][P.id];
      if (art === 'feld' && o) return { art: 'stand', x: o[0], z: o[1], gier: o[2], arbeit: 'hacke' };
      if (art === 'garten' && o) { const p = rel(o[0], o[1]); return { art: 'stand', x: p.x, z: p.z, gier: o[2], arbeit: 'hacke' }; }
      if (art === 'holz' && o) { const p = rel(o[0], o[1]); return { art: 'stand', x: p.x, z: p.z, gier: o[2], arbeit: 'beil' }; }
      if (art === 'backofen' && o) { const p = rel(o[0], o[1]); return { art: 'stand', x: p.x, z: p.z, gier: o[2], arbeit: 'ruehren' }; }
      if (art === 'scheune' && o) { const g = geb('scheune'), p = D.welt(g, o[0], o[1]); return { art: 'stand', x: p.x, z: p.z, gier: o[2] + g.dreh, arbeit: 'dreschen', haus: g }; }
      if (art === 'routine') return { art: 'routine' };
      if (art === 'herde' && P.herde) return P.herde.platz();
      return platz(P, 'herd');
    }
    // Punkt, zu dem der Bewohner geht
    function zielpunkt(P) {
      const p = P.platz, b = P.b;
      if (p.art === 'sitz') return { x: p.s.ax, z: p.s.az };
      if (p.art === 'routine') {
        if (P.routineSitz) return { x: P.routineSitz.ax, z: P.routineSitz.az };
        if (b.weg) return b.weg[b.wegNr] || b.heim;
        return b.heim;
      }
      return { x: p.x, z: p.z, haus: p.haus };
    }
    // Ankunft: Platz einnehmen
    function ankommen(P) {
      const b = P.b, p = P.platz;
      P.modus = 'da'; b.tempo = 0;
      if (p.art === 'sitz') {
        const s = p.s;
        if (s.besetzt) { b.zielGier = s.gier; b.pose = null; return; }
        s.besetzt = true; P.sitz = s;
        b.pos.set(s.sx, s.sy - 0.92 * b.modell.wurzel.scale.y + 0.08, s.sz); b.gier = b.zielGier = s.gier;
        b.bodenY = boden(s.ax, s.az); b.pose = p.pose; b.sitzend = true;
      } else if (p.art === 'bett') {
        const l = p.bett.liege, c = Math.cos(l.gier), sn = Math.sin(l.gier), q = 0.22 * P.bettSeite;
        b.pos.set(l.x + sn * 0.82 + c * q, l.y - 0.04, l.z + c * 0.82 - sn * q); b.gier = b.zielGier = l.gier;
        b.liegt = true; b.pose = 'liegt'; b.bodenY = p.bett.y; b.schlaeft = true;
      } else if (p.art === 'routine') {
        P.modus = 'eigen'; b.pose = null; b.bodenY = undefined;
        if (P.routineSitz) {
          const s = P.routineSitz; s.besetzt = true; b.sitzend = true;
          b.pos.set(b.heim.x, (b.sitzY ?? s.sy) - 0.92 * b.modell.wurzel.scale.y - 0.02 + 0.1, b.heim.z); b.gier = b.zielGier = b.heim.gier;
        }
        if (b.eimer) b.eimer.visible = true;
        if (b.werkzeug) b.werkzeug.visible = true;
      } else {
        b.zielGier = p.gier ?? b.gier; b.pose = p.arbeit ? 'arbeitet' : p.kniet ? 'kniet' : null; b.arbeit = p.arbeit || null;
        werkzeug(P, p.arbeit === 'ruehren' || p.arbeit === 'weben' ? null : p.arbeit);
      }
      K.ereignisse.melde('alltag', { art: 'da', wer: P.id, was: P.art });
    }
    // Platz verlassen: aufstehen, Sitz freigeben, Werkzeug weg
    function verlasse(P) {
      const b = P.b;
      if (P.sitz) { P.sitz.besetzt = false; const s = P.sitz; P.sitz = null; b.pos.set(s.ax, boden(s.ax, s.az), s.az); }
      if (P.modus === 'eigen' && P.routineSitz) { P.routineSitz.besetzt = false; const s = P.routineSitz; b.pos.set(s.ax, boden(s.ax, s.az), s.az); }
      if (b.liegt) {
        const p = P.platz, H = HAUS[P.haus.id] || {};
        b.liegt = false; b.schlaeft = false;
        const a = p && p.oben && H.aufstieg ? D.welt(P.haus, H.aufstieg[0], H.aufstieg[1]) : p && p.bett ? { x: p.bett.ax, z: p.bett.az } : b.pos;
        b.pos.set(a.x, boden(a.x, a.z), a.z);
      }
      b.sitzend = false; b.pose = null; b.bodenY = undefined; b.arbeit = null;
      if (b.eimer) b.eimer.visible = false;
      if (b.werkzeug) b.werkzeug.visible = false;
      werkzeug(P, null);
    }
    function wechsle(P, art, sofort) {
      verlasse(P);
      P.art = art; P.platz = platz(P, art); P.durch = null;
      const z = zielpunkt(P);
      if (sofort) { P.b.pos.set(z.x, boden(z.x, z.z), z.z); ankommen(P); return; }
      P.weg = weg(P.b.pos, z); P.i = 0; P.modus = 'geht'; P.fest = 0; P.abstand = Infinity;
    }
    function fuehre(P, dt, gehe) {
      const b = P.b;
      if (P.gestoert) { P.gestoert = false; if (P.modus !== 'eigen' && P.platz) { const z = zielpunkt(P); if (hyp(z.x - b.pos.x, z.z - b.pos.z) > 0.6) { P.weg = weg(b.pos, z); P.i = 0; P.modus = 'geht'; } } }
      if (P.modus === 'eigen') return false;
      if (P.modus === 'neu' || !P.platz) return false;
      if (P.modus === 'da') {
        b.tempo = 0;
        if (!b.sitzend && !b.liegt) b.zielGier = b.haelt > 0 ? Math.atan2(f.pos.x - b.pos.x, f.pos.z - b.pos.z) : (P.platz.gier ?? b.zielGier);
        return true;
      }
      // unterwegs; wer angesprochen wird, bleibt stehen
      if (b.haelt > 0) { b.tempo = 0; b.zielGier = Math.atan2(f.pos.x - b.pos.x, f.pos.z - b.pos.z); return true; }
      const s = P.weg[P.i];
      if (!s) { ankommen(P); return true; }
      if (s.tuer && P.durch !== s.tuer) {
        // Tür öffnen (sie schwingt wie bei der Figur), dann hindurch
        const o = s.tuer;
        if (o.soll === 0) D.setzeOffen(o.id, s.soll);
        b.tempo = 0; b.zielGier = Math.atan2(s.x - b.pos.x, s.z - b.pos.z);
        if (Math.abs(o.wert) < 0.8) return true;
        P.durch = o;
      }
      const da = gehe(b, s, dt, f), d = hyp(s.x - b.pos.x, s.z - b.pos.z);
      if (d < P.abstand - 0.05) { P.abstand = d; P.fest = 0; } else P.fest += dt;
      if (da || d < 0.15 || (P.fest > C.festSek && !kamNah(b, 14)) || P.fest > C.festSek * 4) {
        if (!da) { b.pos.x = s.x; b.pos.z = s.z; b.pos.y = boden(s.x, s.z); }
        if (P.durch) { P.tuerZu = P.durch; P.durch = null; }
        P.i++; P.fest = 0; P.abstand = Infinity;
      }
      return true;
    }

    // ------------------------------------------------------------------ Tiere führen (Konrad)
    // Abends: zum Gatter, öffnen, die Herde zieht durch zum Stall, Gatter zu, zum Stall, warten, bis alle drin sind.
    // Morgens: Gatter öffnen, zum Stall, Stalltür auf, die Tiere ziehen hinaus, zurück zum Gatter, warten, Gatter zu.
    // Ohne Führung warten Schafe und Rinder (sie wechseln nicht von selbst); fern der Figur wechseln sie wie bisher.
    const HE = C.herde, tierE = () => K.erweiterungen.tiere || null;
    let erlaubt = false, fuehrungGesetzt = false;
    const weidetiere = () => { const T = tierE(); return T ? T.tiere.filter((t) => t.an && HE.herden.includes(t.gr.id)) : []; };
    function herdenBedarf() {
      const T = tierE(), ts = weidetiere().filter((t) => t.wach);
      if (!T || !ts.length) return null;
      const stallSoll = T.verhalten.stallzeit(ts[0]);
      if (stallSoll && ts.some((t) => t.zustand !== 'stall' && t.zustand !== 'heim')) return 'abend';
      if (!stallSoll && ts.some((t) => t.zustand === 'stall')) return 'morgen';
      return null;
    }
    function herdenPunkte() {
      const g = tierE().gatter, st = tueren.get('stall');
      const a = st ? st.ziel.anker[0] : { x: -35, z: 76 };
      return {
        gatter: { x: g.mitte.x - g.breite / 2 - 0.9, z: g.mitte.z + 1.3, gier: Math.PI / 2 },
        stall: { x: a.x - 1.6, z: a.z + 0.4, gier: Math.PI / 2 },
      };
    }
    function neuesZiel(P) { P.platz = platz(P, P.art); P.weg = weg(P.b.pos, zielpunkt(P)); P.i = 0; P.modus = 'geht'; P.fest = 0; P.abstand = Infinity; }
    function hirtSchritt(P, dt) {
      const T = tierE();
      if (!T || !T.gatter) return;
      if (!fuehrungGesetzt) { fuehrungGesetzt = true; T.verhalten.setzeFuehrung(() => erlaubt); }
      if (!P.herde) {
        const bedarf = herdenBedarf();
        if (!bedarf) { erlaubt = false; return; }
        const pk = herdenPunkte();
        P.herde = { art: bedarf, phase: 'zumGatter', uhr: 0, ziel: pk.gatter, pk, platz() { const z = this.ziel; return { art: 'stand', x: z.x, z: z.z, gier: z.gier }; } };
        K.ereignisse.melde('alltag', { art: 'herde', was: bedarf });
        return;
      }
      const H = P.herde, ts = weidetiere(), da = P.art === 'herde' && P.modus === 'da';
      H.uhr += dt;
      const ziehe = (ziel, phase) => { H.ziel = ziel; H.phase = phase; H.uhr = 0; neuesZiel(P); };
      const fertig = () => { erlaubt = false; T.gatter.setze(0); const st = tueren.get('stall'); if (st && st.soll !== 0) D.setzeOffen(st.id, 0); P.herde = null; K.ereignisse.melde('alltag', { art: 'herdeFertig', was: H.art }); };
      if (H.art === 'abend') {
        if (H.phase === 'zumGatter' && da) { T.gatter.setze(1); H.phase = 'oeffnet'; H.uhr = 0; }
        else if (H.phase === 'oeffnet' && T.gatter.wert > 0.9) { erlaubt = true; H.phase = 'wartet'; H.uhr = 0; }
        else if (H.phase === 'wartet' && (ts.every((t) => t.zustand === 'stall' || (t.zustand === 'heim' && t.wegNr >= 2)) || H.uhr > HE.wartenSek)) { T.gatter.setze(0); ziehe(H.pk.stall, 'zumStall'); }
        else if (H.phase === 'zumStall' && da) { const st = tueren.get('stall'); if (st) D.setzeOffen(st.id, 1); H.phase = 'wartetStall'; H.uhr = 0; }
        else if (H.phase === 'wartetStall' && (ts.every((t) => t.zustand === 'stall') || H.uhr > HE.wartenSek)) fertig();
      } else {
        if (H.phase === 'zumGatter' && da) { T.gatter.setze(1); ziehe(H.pk.stall, 'zumStall'); }
        else if (H.phase === 'zumStall' && da) { const st = tueren.get('stall'); if (st) D.setzeOffen(st.id, 1); erlaubt = true; H.phase = 'folgt'; H.uhr = 0; }
        else if (H.phase === 'folgt' && H.uhr > 5) ziehe(H.pk.gatter, 'amGatter');
        else if (H.phase === 'amGatter' && da && (ts.every((t) => t.zustand !== 'stall' && t.zustand !== 'raus') || H.uhr > HE.wartenSek)) fertig();
      }
      if (P.herde && H.uhr > HE.wartenSek * 4) fertig();   // (Notausgang)
    }

    // ------------------------------------------------------------------ Andacht nach dem Läuten
    K.ereignisse.an('glocke', (d) => {
      if (d.art !== 'gelaeutet') return;
      const kx = kirche.wx, kz = kirche.wz;
      let n = 0;
      for (const P of leute) {
        if (P.art === 'bett' || P.herde || hyp(P.b.pos.x - kx, P.b.pos.z - kz) > C.kirche.weite) continue;
        // (Mega-Auftrag N3: Läutet der Pfarrer zur Messe, bleiben die Leute bis zu ihrem Ende: d.dauer)
        if (P.id === 'pfarrer') continue;
        P.kircheDauer = d.dauer ?? C.kirche.dauer;
        P.kirche = stunden() + P.kircheDauer * (d.dauer ? 1 : 0.85 + 0.3 * ((nr++ * 0.37) % 1)); n++;
      }
      K.ereignisse.melde('alltag', { art: 'andacht', zahl: n });
    });
    // Wer schläft, gibt nur eine kurze Antwort (Sätze in bewohner.sprich) und redet nicht über Aufträge
    for (const P of leute) P.b.schlafSaetze = SCHLAF;

    // Wo jemand gerade ist (Satz für Nachbarn und „Ich suche den Weg.“)
    function woIst(id) {
      const P = nach[id], name = LEUTE[id] ? LEUTE[id].name : id;
      if (!P || !P.art) return null;
      const t = P.art === 'routine' ? WO.routine[id] : WO[P.art];
      return t ? t.replace(/\{n\}/g, name) : null;
    }

    function schritt(dt, lage) {
      if (aus) return;
      setzeFeuer(feuerSoll());
      const sofortAlle = lage.raffer || K.tageslauf.imZeitraffer;
      if (nach[HE.hirt]) hirtSchritt(nach[HE.hirt], dt);
      for (const P of leute) {
        const b = P.b;
        if (b.lenkung) P.gestoert = true;
        const art = planArt(P), sofort = sofortAlle || !b.sichtbar;
        if (art !== P.art) wechsle(P, art, sofort);
        else if (sofort && P.modus === 'geht') { const z = zielpunkt(P); b.pos.set(z.x, boden(z.x, z.z), z.z); ankommen(P); }
        // Tür hinter sich schließen, wenn die Figur nicht im Weg steht
        if (P.tuerZu) {
          const o = P.tuerZu;
          if (hyp(b.pos.x - o.ziel.x, b.pos.z - o.ziel.z) > 1.3 && hyp(f.pos.x - o.ziel.x, f.pos.z - o.ziel.z) > C.tuerZuAb) { D.setzeOffen(o.id, 0); P.tuerZu = null; }
        }
      }
    }
    function alleNeu() { for (const P of leute) { verlasse(P); P.art = null; P.modus = 'neu'; P.kirche = -1; P.tuerZu = null; P.herde = null; } brennt = null; erlaubt = false; }

    return {
      leute, nach, woIst, weg, planArt, platz, feuerSoll, dorfFeuer, frei, herdenBedarf,
      get erlaubt() { return erlaubt; },
      // (Mega-Auftrag N3: Tagesplan abgeschaltet, etwa in Tests mit den festen Abläufen der Stufe 4a)
      get aus() { return aus; },
      get netz() { if (!netz) baueNetz(); return netz; },
      get brennt() { return brennt; },
      schritt,
      neu: alleNeu,
      wende: alleNeu,
    };
  },
};
