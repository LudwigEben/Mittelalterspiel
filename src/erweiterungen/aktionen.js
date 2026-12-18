// Aktionsregister und friedliche Aktionen gegenüber Figuren (Etappe M1). Das Register (K.interaktion.registriereAktion,
// hier als K.erweiterungen.aktionen.registriere) nimmt Aktionen auf, die an Zielen einer bestimmten Art zusätzlich
// zur gewohnten Aktion angeboten werden (etwa an Dorfbewohnern neben „Ansprechen“). Sie erscheinen in der
// Auswahlleiste über dem Aktionsknopf. Eingetragen sind nur friedliche Aktionen: Hand schütteln und umarmen, beide als
// kurze Bewegung mit der Gegenfigur. Sinn: Wer jemandem zum ersten Mal die Hand gibt, lernt ihn kennen (ein wenig Ruf);
// eine Umarmung nehmen nur Vertraute an, und manche haben dann etwas für den Knappen übrig.
import { HANDSCHLAG, UMARMEN } from '../daten/aktionen.js';
import { LEUTE } from '../daten/auftraege.js';
import * as THREE from 'three';
import { hyp3 } from '../kern/mathe.js';

const klemme = (v, a, b) => Math.max(a, Math.min(b, v));
const weich = (t) => { t = klemme(t, 0, 1); return t * t * (3 - 2 * t); };
const mische = (a, b, t) => a + (b - a) * t;

export default {
  id: 'aktionen', reihenfolge: 310,
  erzeuge(K) {
    const C = K.CONFIG.aktionen, I = K.interaktion, f = K.f;
    const zustand = { bekannt: {}, umarmt: {}, gaben: {} };
    const ARTEN = ['bewohner', 'leute', 'kind'];
    let nr = 0;
    const aus = (liste) => liste[(nr++) % liste.length];
    const af = () => K.erweiterungen.auftraege || null;
    // Ruf im Dorf (Etappe M7: Skala −10 … +10, Stufen in CONFIG.auftraege.ruf). Wer die Figur ablehnt: im Dorf und bei
    // der Wache die Verrufenen, bei den Räubern alle, die nicht zu ihnen halten (ab „unbekannt“)
    const bis = (id) => { const a = af(); return !!a && !!a.stufeBis && a.stufeBis(id); };
    const ab = (id) => { const a = af(); return !!a && !!a.stufeAb && a.stufeAb(id); };
    const seite = (b) => (LEUTE[b.id] && LEUTE[b.id].seite) || 'dorf';
    const lehntAb = (b) => (seite(b) === 'raeuber' ? !bis('zwielichtig') : bis('verrufen'));
    const vertraut = () => ab('bekannt');
    const sage = (b, text) => { K.bewohner.sage(b, text); };
    const nameVon = (b) => (LEUTE[b.id] ? LEUTE[b.id].name : b.name || 'Ihr Gegenüber');
    const sitzt = (b) => b.art === 'sitzt' || !!b.sitzt;
    // Figuren außerhalb der Dorfbewohner (Hirte, Kinder) bekommen ihre Geste hier je Schritt
    const fremdeGesten = new Set();

    // --- Arm einer Gegenfigur auf einen Punkt der Welt richten (Anteil k); liefert die Lage der Hand ---
    const SCHULTER = new THREE.Vector3();
    function zielArm(m, arm, px, py, pz, k, aus) {
      const w = m.wurzel, s = w.scale.x, g = w.rotation.y, cg = Math.cos(g), sg = Math.sin(g);
      // (Mega-Auftrag 5.2: Die Arme hängen am Oberkörper mit Hüftgelenk; die Schulter wird in der Welt bestimmt)
      arm.parent.updateWorldMatrix(true, false);
      SCHULTER.copy(arm.position); arm.parent.localToWorld(SCHULTER);
      const sx = SCHULTER.x, sy = SCHULTER.y, sz = SCHULTER.z;
      const dx = px - sx, dy = py - sy, dz = pz - sz;
      const tx = dx * cg - dz * sg, tz = dx * sg + dz * cg, l = hyp3(tx, dy, tz) || 1;
      const nx = tx / l, ny = dy / l, nz = tz / l;
      const rz = Math.asin(klemme(nx, -1, 1)), rx = Math.atan2(-nz, -ny);
      arm.rotation.x = mische(arm.rotation.x, rx, k); arm.rotation.z = mische(arm.rotation.z, rz, k);
      if (aus) {
        const L = C.armLaenge * s, wx = nx * cg + nz * sg, wz = -nx * sg + nz * cg;
        aus.x = sx + wx * L; aus.y = sy + ny * L; aus.z = sz + wz * L;
      }
      return aus;
    }
    // Geste starten: f(b, m, dt) läuft je Schritt, bis sie false liefert
    function starteGeste(b, fn) {
      // (ein Werkzeug in der Hand, etwa der Hammer des Schmieds, ruht während der Geste)
      if (b.werkzeug) b.werkzeug.visible = false;
      b.geste = (bb, mm, dt) => { const weiter = fn(bb, mm, dt); if (weiter === false && b.werkzeug) b.werkzeug.visible = true; return weiter; };
      if (!K.bewohner.liste.includes(b)) fremdeGesten.add(b);
    }
    const hand = { x: 0, y: 0, z: 0 }, ziel = { x: 0, y: 0, z: 0 };

    // ------------------------------------------------------------------ Hand schütteln
    I.registriereAktion({
      id: 'handschlag', fuer: ARTEN, symbol: 'handschlag',
      text: (t) => (t.bewohner && t.bewohner.modell && !sitzt(t.bewohner) ? 'Hand schütteln' : null),
      naehe: C.handschlag.abstand,
      ablauf(c) {
        const b = c.ziel.bewohner, m = b.modell, D = C.handschlag.dauer, r = c.rechts(), S = c.pose, d = c.daten;
        if (c.phase === 'beginn') {
          b.haelt = Math.max(b.haelt || 0, D + 1.5);
          if (lehntAb(b)) { sage(b, aus(HANDSCHLAG.ablehnen)); return true; }
          d.k = 0; d.aus = false;
          // Treffpunkt der Hände: Mitte zwischen beiden, etwa in Hüfthöhe der Figur
          starteGeste(b, (bb, mm) => {
            if (d.aus) { const a = mm.arme[0]; a.rotation.z *= 0.8; a.rotation.x *= 0.85; return Math.abs(a.rotation.z) + Math.abs(a.rotation.x) > 0.02; }
            zielArm(mm, mm.arme[0], ziel.x, ziel.y, ziel.z, d.k, hand);
            return true;
          });
          c.weiter('schuetteln');
        }
        const t = c.t;
        d.k = t < 0.4 ? weich(t / 0.4) : t > D - 0.4 ? weich((D - t) / 0.4) : 1;
        const bp = m.wurzel.position;
        ziel.x = (f.pos.x + bp.x) / 2; ziel.z = (f.pos.z + bp.z) / 2;
        ziel.y = f.pos.y + c.masse().groesse * C.handschlag.hoehe + (t > 0.45 && t < D - 0.45 ? C.handschlag.hub * Math.sin((t - 0.45) * C.handschlag.takt) : 0);
        S.hand[r].set(hand.x || ziel.x, hand.y || ziel.y, hand.z || ziel.z); S.handGewicht[r] = d.k;
        S.neigung = 0.06 * d.k;
        if (t > 0.6 && !d.gesagt) {
          d.gesagt = true;
          const H = HANDSCHLAG[b.id] || HANDSCHLAG.standard, neu = !zustand.bekannt[b.id];
          sage(b, aus(neu ? H.kennen : H.wieder));
          if (neu) {
            zustand.bekannt[b.id] = true;
            // (Ruf im Dorf nur durch Leute aus dem Dorf; Räuber und Wache zählen nicht)
            if (af() && af().aendereRuf && C.handschlag.ruf && seite(b) === 'dorf') af().aendereRuf(C.handschlag.ruf);
            K.ui.meldung(`Sie haben ${nameVon(b)} kennengelernt.`, 'gut', 3500);
          }
          K.ereignisse.melde('geste', { art: 'handschlag', wer: b.id, neu });
        }
        if (t >= D) { d.aus = true; return true; }
        return false;
      },
      ende(c) { if (c.daten) c.daten.aus = true; },
    });

    // ------------------------------------------------------------------ Umarmen
    I.registriereAktion({
      id: 'umarmen', fuer: ARTEN, symbol: 'umarmen',
      // (Kinder umarmt der Knappe nicht; Etappe M3: Für sie gibt es „Ansprechen“ und „Hand schütteln“)
      text: (t) => ((t.basis || t).art !== 'kind' && t.bewohner && t.bewohner.modell && !sitzt(t.bewohner) ? 'Umarmen' : null),
      naehe: C.umarmen.abstand,
      ablauf(c) {
        const b = c.ziel.bewohner, m = b.modell, D = C.umarmen.dauer, S = c.pose, d = c.daten;
        if (c.phase === 'beginn') {
          b.haelt = Math.max(b.haelt || 0, D + 1.5);
          const haltung = b.umarmen || UMARMEN.haltung[b.id] || 'nie';
          if (lehntAb(b) || haltung === 'nie') { sage(b, UMARMEN.nie[b.id] || UMARMEN.nie.standard); K.ereignisse.melde('geste', { art: 'umarmen', wer: b.id, abgelehnt: true }); return true; }
          if (!vertraut() && !zustand.bekannt[b.id]) { sage(b, aus(UMARMEN.fremd)); K.ereignisse.melde('geste', { art: 'umarmen', wer: b.id, abgelehnt: true }); return true; }
          d.k = 0; d.aus = false;
          starteGeste(b, (bb, mm) => {
            if (d.aus) { for (const a of mm.arme) { a.rotation.z *= 0.8; a.rotation.x *= 0.85; } mm.kopf.rotation.z *= 0.8; return Math.abs(mm.arme[0].rotation.z) + Math.abs(mm.arme[0].rotation.x) > 0.02; }
            // beide Arme um die Flanken der Figur (Mega-Auftrag 4.4: auf 0,6 m Abstand reichen die Arme nicht mehr um den
            // Rücken; sie liegen seitlich an, die Figur beugt sich etwas vor)
            const gx = Math.sin(f.gier), gz = Math.cos(f.gier), qx = Math.cos(f.gier), qz = -Math.sin(f.gier), hy = f.pos.y + c.masse().groesse * 0.68;
            // (der rechte Arm des Gegenübers, arme[0], greift auf der linken Seite der Figur)
            for (let i = 0; i < 2; i++) { const sei = i ? -1 : 1; zielArm(mm, mm.arme[i], f.pos.x - gx * 0.04 + qx * sei * 0.25, hy, f.pos.z - gz * 0.04 + qz * sei * 0.25, d.k); }
            mm.kopf.rotation.z = 0.18 * d.k;
            return true;
          });
          c.weiter('halten');
        }
        const t = c.t;
        d.k = t < 0.5 ? weich(t / 0.5) : t > D - 0.5 ? weich((D - t) / 0.5) : 1;
        // die Hände der Figur auf dem Rücken des anderen; dazu ein leichtes Wiegen
        const bp = m.wurzel.position, bg = m.wurzel.rotation.y, bx = Math.sin(bg), bz = Math.cos(bg), qx = Math.cos(bg), qz = -Math.sin(bg), s = m.wurzel.scale.x;
        const wiegen = t > 0.5 && t < D - 0.5 ? 0.025 * Math.sin((t - 0.5) * 4) : 0;
        for (let i = 0; i < 2; i++) {
          const sei = c.seite(i) * -1;
          S.hand[i].set(bp.x - bx * 0.02 * s + qx * sei * 0.21 * s + wiegen, bp.y + 1.28 * s, bp.z - bz * 0.02 * s + qz * sei * 0.21 * s);
          S.handGewicht[i] = d.k;
        }
        S.neigung = 0.13 * d.k;
        if (t > 0.7 && !d.gesagt) {
          d.gesagt = true;
          sage(b, UMARMEN.gern[b.id] || 'Ach!');
          const neu = !zustand.umarmt[b.id];
          zustand.umarmt[b.id] = true;
          const gabe = UMARMEN.gabe[b.id];
          if (neu && gabe && !zustand.gaben[b.id]) {
            zustand.gaben[b.id] = true;
            d.gabe = gabe;
          }
          K.ereignisse.melde('geste', { art: 'umarmen', wer: b.id, neu });
        }
        if (t >= D) {
          d.aus = true;
          if (d.gabe) { K.inventar.nimm(d.gabe.sache); sage(b, d.gabe.satz); K.ui.meldung(`${nameVon(b)} gibt Ihnen etwas mit.`, 'gut', 3500); K.ui.aktualisiereInventar && K.ui.aktualisiereInventar(); }
          return true;
        }
        return false;
      },
      ende(c) { if (c.daten) c.daten.aus = true; },
    });

    // Auf dem Weg zum Ziel bleibt die Gegenfigur stehen und wendet sich zu
    K.ereignisse.an('interaktion', (d) => {
      if (d.phase !== 'start' || !d.ziel || !d.ziel.basis || !d.ziel.bewohner) return;
      const b = d.ziel.bewohner;
      b.haelt = Math.max(b.haelt || 0, 4.5);
    });

    // Tastatur: Ziffern 1 bis 3 wählen aus der Auswahlleiste (nicht während eines Gesprächs)
    addEventListener('keydown', (e) => {
      if (e.repeat || !K.spiel.laeuft || K.spiel.pausiert || K.ui.menueOffen) return;
      if (e.target instanceof HTMLElement && e.target.closest('textarea, input, select')) return;
      const n = /^(?:Digit|Numpad)([1-3])$/.exec(e.code);
      if (!n) return;
      const a = af();
      if (a && a.gespraech && a.gespraech.b) return;
      if (K.weitereAngebote.length >= Number(n[1])) { e.preventDefault(); K.aktion('angebot', Number(n[1])); }
    });

    return {
      zustand, registriere: (def) => I.registriereAktion(def), zielArm,
      schritt(dt) {
        for (const b of fremdeGesten) {
          if (!b.geste) { fremdeGesten.delete(b); continue; }
          let weiter = false;
          try { weiter = b.geste(b, b.modell, dt) !== false; } catch (e) { console.error('Geste:', e); }
          if (!weiter) { b.geste = null; fremdeGesten.delete(b); }
        }
      },
      neu() { zustand.bekannt = {}; zustand.umarmt = {}; zustand.gaben = {}; },
      lies: () => ({ v: 1, bekannt: Object.keys(zustand.bekannt), umarmt: Object.keys(zustand.umarmt), gaben: Object.keys(zustand.gaben) }),
      wende(d) {
        zustand.bekannt = {}; zustand.umarmt = {}; zustand.gaben = {};
        for (const k of ['bekannt', 'umarmt', 'gaben']) for (const id of Array.isArray(d[k]) ? d[k] : []) if (typeof id === 'string') zustand[k][id] = true;
      },
    };
  },
};
