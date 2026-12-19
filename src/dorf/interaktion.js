// Interaktionssystem (Stufe 4a): In der Nähe eines Ziels (Gegenstand, Sitz, Tür, Truhe, Laden, Bett, Leiter,
// Brunnen, Feuer, Dorfbewohner) erscheint ein Bedienelement. Jede Aktion ist ein Ablauf mit festen
// Ankerpunkten: Die Figur geht zum Anker, richtet sich aus und führt eine mehrteilige Bewegung aus.
// Am Ende (oder nach einem Abbruch) steht sie auf einem freien Punkt; steckt sie fest, wird sie umgesetzt.
import * as THREE from 'three';
import { CONFIG } from '../config.js';
import { SACHEN } from '../daten/gegenstaende.js';
import { hyp, hyp3 } from '../kern/mathe.js';

const weich = (t) => { t = Math.max(0, Math.min(1, t)); return t * t * (3 - 2 * t); };
const mische = (a, b, t) => a + (b - a) * t;
const klemme = (v, a, b) => Math.max(a, Math.min(b, v));
const winkelDiff = (a, b) => { let d = (b - a) % (Math.PI * 2); if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2; return d; };

// teile: { dorf, bewegung, physik, inventar, figur(), beine(), fackelAn(), rufe(name, daten), fackel(), szene() }
export function erzeugeInteraktion({ dorf, bewegung, physik, inventar, figur, beine, fackelAn, rufe, fackel = () => null, szene = () => null }) {
  const I = CONFIG.interaktion, D = I.dauer, KD = CONFIG.dorf, f = bewegung.zustand;
  const z = {
    ablauf: null,       // Art des laufenden Ablaufs (wie die Art des Ziels) oder null
    phase: null, t: 0,
    ziel: null,         // Ziel des laufenden Ablaufs
    kandidat: null,     // nächstes erreichbares Ziel (für das Bedienelement)
    text: null,         // Beschriftung des Bedienelements (null: verborgen)
    pose: false,        // true: der Ablauf gibt die Körperhaltung vor (keine Gehanimation)
    schlaeft: false,
  };
  const E = { x: 0, y: 0, laufen: false, sprint: false, schleichen: false, springen: false, tempoMax: 0 };
  // Haltung für beine.sitze: Becken, Füße (Knöchel), Hände
  const S = {
    x: 0, y: 0, z: 0, gier: 0, neigung: 0, spreiz: 1, arm: 0, wippen: 0,
    fuss: [{ x: 0, y: 0, z: 0, neigung: 0, knieHoch: 0 }, { x: 0, y: 0, z: 0, neigung: 0, knieHoch: 0 }],
    hand: [new THREE.Vector3(), new THREE.Vector3()], handGewicht: [0, 0],
  };
  const startFuss = [new THREE.Vector3(), new THREE.Vector3()], istFuss = [new THREE.Vector3(), new THREE.Vector3()], istHand = [new THREE.Vector3(), new THREE.Vector3()];
  const v = new THREE.Vector3(), w = new THREE.Vector3();
  let anker = null, weg = [], poseT = 0, gedrueckt = false, still = 0, zeit = 0, extra = [], gleit = null, richtung = 1, sprosseS = 0, reichArt = null, hatGeholt = false;
  const M = () => figur().masse;
  const rechts = () => figur().arme.indexOf(figur().armRechts);
  const seite = (i) => beine().fuesse[i].seite;
  const weiter = (phase) => { z.phase = phase; z.t = 0; };
  // Experiment: eigene Interaktionsarten und Ziele der Erweiterungen (siehe registriere unten)
  const eigene = {}, eigeneZiele = [];

  // --- Grundhaltung: Stand an einem Punkt ---
  function fuesseStand(x, y, zz, gier, k = 1) {
    const m = M();
    for (let i = 0; i < 2; i++) {
      const q = S.fuss[i], tx = x + Math.cos(gier) * seite(i) * m.hueftBreite, tz = zz - Math.sin(gier) * seite(i) * m.hueftBreite;
      q.x = mische(q.x, tx, k); q.y = mische(q.y, y + m.knoechel, k); q.z = mische(q.z, tz, k); q.neigung = 0; q.knieHoch = 0;
    }
  }
  function stehpose() {
    S.x = f.pos.x; S.y = f.pos.y + M().huefte; S.z = f.pos.z; S.gier = f.gier; S.neigung = 0; S.spreiz = 1; S.genau = false; S.direkt = false;
    S.handGewicht[0] = 0; S.handGewicht[1] = 0;
    fuesseStand(f.pos.x, f.pos.y, f.pos.z, f.gier);
  }
  // Haltung anwenden; in den ersten Augenblicken gleiten die Füße vom letzten Schritt in die Haltung
  function wendePoseAn(dt) {
    poseT += dt;
    const k = weich(poseT / 0.18);
    if (k < 1) for (let i = 0; i < 2; i++) { const q = S.fuss[i], s = startFuss[i]; q.x = mische(s.x, q.x, k); q.y = mische(s.y, q.y, k); q.z = mische(s.z, q.z, k); }
    beine().sitze(dt, S);
  }
  function beginnePose() {
    z.pose = true; poseT = 0;
    for (let i = 0; i < 2; i++) startFuss[i].copy(beine().fuesse[i].pos);
    f.geschw.set(0, 0, 0); f.tempo = 0; f.laeuft = false; f.sprintet = false;
  }

  // --- Ziele suchen und beschriften ---
  // (Etappe M1: Was die Figur in der Hand hält, reicht sie zuerst; siehe setzeReichQuelle)
  let reichQuelle = null;
  // (Etappe M5: Becher oder Krug für den Brunnen; die Tasche stellt ihn in die Hand und neigt ihn zum Trinken)
  let gefaessHilfe = null, eimerHilfe = null;
  // (Etappe M5: Ein Wachhund kann die Tür seines Hauses versperren: tuerSperre(gebaeude) → true, solange er davorsteht)
  let tuerSperre = null;
  function reichbares() {
    const r = reichQuelle ? reichQuelle() : null;
    if (r) return r;
    for (const art of Object.keys(inventar.zustand.sachen)) if (SACHEN[art].reichbar) return art;
    return null;
  }
  function beschrifte(t) {
    switch (t.art) {
      case 'sache': return `${SACHEN[t.sache.art].name} aufheben`;
      case 'sitz': return 'Hinsetzen';
      case 'tuer':
        if (tuerSperre && t.obj.soll === 0 && !dorf.innen(f.pos.x, f.pos.z) && tuerSperre(t.obj.g)) return null;
        return t.obj.soll === 0 ? 'Tür öffnen' : 'Tür schließen';
      case 'truhe': return t.obj.soll === 0 ? 'Truhe öffnen' : 'Truhe schließen';
      case 'laden': return t.obj.soll === 0 ? 'Laden öffnen' : 'Hinaussehen';
      case 'bett': return 'Schlafen bis zum Morgen';
      case 'leiter': return t.ende === 'unten' ? 'Hinaufsteigen' : 'Hinabsteigen';
      case 'brunnen': return 'Wasser schöpfen';
      case 'feuer': return 'Fackel entzünden';
      case 'bewohner': { const a = t.bewohner.angesprochen > 0 ? reichbares() : null; return a ? `${SACHEN[a].name} reichen` : 'Ansprechen'; }
      default: return eigene[t.art] ? eigene[t.art].text(t) : null;
    }
  }
  // Symbol des Aktionsknopfs je Ziel (Etappe M1; Namen aus src/oberflaeche/symbole.js)
  const SYMBOL_JE_ART = { sache: 'hand', sitz: 'sitzen', tuer: 'tuer', truhe: 'truhe', laden: 'laden', bett: 'schlafen', leiter: 'leiter', brunnen: 'eimer', feuer: 'fackel', bewohner: 'sprechen' };
  function symbolVon(t) {
    if (!t) return null;
    if (t.art === 'bewohner' && t.bewohner.angesprochen > 0 && reichbares()) return 'geben';
    if (t.art === 'laden' && t.obj.soll !== 0) return 'auge';
    const e = eigene[t.art], s = e && e.symbol ? (typeof e.symbol === 'function' ? e.symbol(t) : e.symbol) : null;
    return s || t.symbol || SYMBOL_JE_ART[t.art] || 'hand';
  }
  const listen = [null, null, null];     // (einmal angelegt: suche läuft in jedem Schritt)
  // Experiment (Etappe M1): Angebote. Liegen mehrere Ziele in Reichweite oder bietet ein Ziel mehrere Aktionen
  // (Aktionsregister, siehe registriereAktion), stehen bis zu vier Angebote bereit: das beste auf dem Bedienelement,
  // die übrigen in der Auswahlleiste. Ziel und Figur müssen im selben Haus bzw. beide im Freien sein (Türen
  // ausgenommen): So lässt sich nichts durch eine Hauswand anwählen.
  const kandidaten = [], angebote = [], aktionen = [], stellvertreter = new Map();
  for (let i = 0; i < 12; i++) kandidaten.push({ t: null, wert: 0 });
  const MAX_ANGEBOTE = 4;
  let innenFigur = null;
  // (feste Ziele des Dorfs merken sich ihr Haus; alle übrigen können wandern und werden je Suche neu bestimmt;
  // undefined: gilt drinnen wie draußen)
  // (Etappe M6: Ein offenes Gebäude wie die Schmiede zählt hier als draußen)
  const geschlossen = (g) => (g && !g.offen ? g : null);
  function hausVon(t, fest) {
    if (t.art === 'tuer' || t.ueberall) return undefined;
    if (!fest) return geschlossen(dorf.innen(t.x, t.z));
    if (t.haus === undefined) t.haus = geschlossen(dorf.innen(t.x, t.z));
    return t.haus;
  }
  function suche() {
    if (z.ablauf) return;
    listen[0] = dorf.ziele; listen[1] = extra; listen[2] = eigeneZiele;
    let n = 0;
    angebote.length = 0;
    if (f.amBoden && !f.schwimmt && !f.klettert && f.wattiefe < 0.4) {
      const fx = Math.sin(f.gier), fz = Math.cos(f.gier);
      innenFigur = geschlossen(dorf.innen(f.pos.x, f.pos.z));
      for (let li = 0; li < listen.length; li++) for (const t of listen[li]) {
        if (!t.aktiv || t.besetzt || (!ABLAUF[t.art] && !eigene[t.art])) continue;
        const dx = t.x - f.pos.x, dz = t.z - f.pos.z;
        if (Math.abs(dx) > 2 || Math.abs(dz) > 2) continue;
        const dy = t.y - f.pos.y;
        if (dy < -0.7 || dy > (t.art === 'sache' ? 1.3 : I.stockwerk)) continue;
        const d = hyp(dx, dz);
        if (d > (t.r || I.reichweite) || (t.art === 'feuer' && fackelAn())) continue;
        if (eigene[t.art] && eigene[t.art].text(t) == null) continue;
        const haus = hausVon(t, li === 0);
        if (haus !== undefined && (haus || null) !== innenFigur) continue;
        let wert = d - 0.45 * (d > 0.05 ? (dx * fx + dz * fz) / d : 1);
        if (t.art === 'sache') wert -= 0.35; else if (t.art === 'bewohner') wert -= 0.2;
        if (t.vorrang) wert -= t.vorrang;   // (Experiment: eigene Ziele dürfen sich vor benachbarte schieben)
        // (die besten Kandidaten aufsteigend einsortieren)
        let i = Math.min(n, kandidaten.length - 1);
        if (i === kandidaten.length - 1 && n >= kandidaten.length && wert >= kandidaten[i].wert) continue;
        const frei = kandidaten[i];
        while (i > 0 && kandidaten[i - 1].wert > wert) { kandidaten[i] = kandidaten[i - 1]; i--; }
        kandidaten[i] = frei; frei.t = t; frei.wert = wert;
        if (n < kandidaten.length) n++;
      }
    }
    // Angebote: das beste Ziel mit seinen weiteren Aktionen, dann die übrigen Ziele
    for (let k = 0; k < n && angebote.length < MAX_ANGEBOTE; k++) {
      const t = kandidaten[k].t;
      angebote.push(t);
      if (k === 0 || angebote.length < MAX_ANGEBOTE) {
        for (const a of aktionen) {
          if (angebote.length >= MAX_ANGEBOTE) break;
          if (!a.fuer.includes(t.art)) continue;
          const s = stellvertreterVon(t, a);
          if (a.text(s) == null) continue;
          angebote.push(s);
        }
      }
    }
    const best = angebote[0] || null;
    z.kandidat = best;
    z.text = best ? beschrifte(best) : null;
  }
  // Stellvertreter: ein Ziel, das an einem anderen hängt und eine weitere Aktion daran ausführt
  function stellvertreterVon(t, a) {
    let m = stellvertreter.get(t);
    if (!m) { m = new Map(); stellvertreter.set(t, m); }
    let s = m.get(a.id);
    if (!s) {
      s = {
        art: `aktion:${a.id}`, id: `${t.id}:${a.id}`, basis: t, aktion: a, aktiv: true, symbol: a.symbol,
        get x() { return t.x; }, get y() { return t.y; }, get z() { return t.z; }, get r() { return t.r; },
        get bewohner() { return t.bewohner; }, get tier() { return t.tier; }, get pferd() { return t.pferd; }, get hoehe() { return t.hoehe; },
      };
      m.set(a.id, s);
    }
    return s;
  }
  // Aktion im Register eintragen: { id, fuer: [Arten der Ziele], symbol, text(stellvertreter) → Beschriftung oder null,
  // anker, naehe, ablauf(c), ende } (wie registriere). Nur friedliche Aktionen; der Stellvertreter (c.ziel) kennt
  // sein Ziel als basis.
  function registriereAktion(def) {
    if (!def || !def.id || !Array.isArray(def.fuer)) throw new Error('Aktion ohne id oder fuer');
    const alt = aktionen.findIndex((a) => a.id === def.id);
    if (alt >= 0) aktionen.splice(alt, 1);
    aktionen.push(def);
    registriere(`aktion:${def.id}`, def);
  }
  // Ein Angebot aus der Auswahlleiste wählen (i: Stelle in der Liste) und den Ablauf beginnen
  function waehle(i) {
    if (z.ablauf) return false;
    const t = angebote[i];
    if (!t) return false;
    z.kandidat = t;
    return starte();
  }

  // --- Beginn: Ankerpunkt bestimmen ---
  function starte() {
    if (z.ablauf) { gedrueckt = true; return true; }
    const t = z.kandidat;
    if (!t) return false;
    z.ziel = t; z.ablauf = t.art; z.pose = false; z.text = null; z.symbol = symbolVon(t); gedrueckt = false; still = 0; gleit = null; weg = [];
    ctx.daten = {};
    weiter('hin');
    if (t.art === 'tuer') {
      const [a, b] = t.anker, da = (a.x - f.pos.x) ** 2 + (a.z - f.pos.z) ** 2, db = (b.x - f.pos.x) ** 2 + (b.z - f.pos.z) ** 2;
      anker = da <= db ? a : b;
    } else if (t.art === 'leiter') {
      const p = t.ende === 'unten' ? t.leiter.fuss : t.leiter.stand;
      anker = { x: p.x, z: p.z, gier: t.leiter.gier };
    } else if (t.ax !== undefined) {
      anker = { x: t.ax, z: t.az, gier: t.gier };
      if (t.art === 'sitz') {
        // Steht die Figur hinter dem Sitz, geht sie zuerst seitlich um das Möbel herum
        const fx = Math.sin(t.gier), fz = Math.cos(t.gier), qx = Math.cos(t.gier), qz = -Math.sin(t.gier), rx = f.pos.x - t.mx, rz = f.pos.z - t.mz;
        if (rx * fx + rz * fz < 0.3) { const s = rx * qx + rz * qz >= 0 ? 1 : -1, a = t.halb + 0.5; weg.push({ x: t.mx + qx * s * a + fx * 0.3, z: t.mz + qz * s * a + fz * 0.3 }); }
      }
    }
    else if (eigene[t.art] && eigene[t.art].anker && eigene[t.art].anker(t, f)) anker = eigene[t.art].anker(t, f);
    else {
      // Gegenstand, Feuer, Bewohner, eigene Arten ohne Anker: zum Ziel drehen, bei Bedarf bis auf Armlänge herangehen
      const dx = t.x - f.pos.x, dz = t.z - f.pos.z, d = hyp(dx, dz) || 1, soll = t.art === 'sache' ? 0.5 : t.art === 'feuer' ? 1.1 : (eigene[t.art] && eigene[t.art].naehe) || 0.95;
      const weg = d > soll + 0.15 ? d - soll : 0;
      anker = { x: f.pos.x + (dx / d) * weg, z: f.pos.z + (dz / d) * weg, gier: Math.atan2(dx, dz) };
    }
    if (t.art === 'bewohner') { reichArt = t.bewohner.angesprochen > 0 ? reichbares() : null; rufe('halte', t.bewohner); }
    rufe('start', { art: t.art, ziel: t });
    return true;
  }

  // --- Ende: freier Standpunkt ---
  function sichere() {
    const r = CONFIG.figur.radius;
    if (!physik.blockiert(f.pos.x, f.pos.z, f.pos.y, r * 0.4)) return;
    for (let a = 0.3; a <= I.freiSuche; a += 0.3) for (let i = 0; i < 12; i++) {
      const x = f.pos.x + Math.sin(i * Math.PI / 6) * a, zz = f.pos.z + Math.cos(i * Math.PI / 6) * a;
      if (physik.blockiert(x, zz, f.pos.y, r) || Math.abs(physik.bodenhoehe(x, zz, f.pos.y + 0.45) - f.pos.y) > 0.5) continue;
      bewegung.setze(x, zz, f.gier, f.pos.y);
      return;
    }
  }
  function beende(fertig = false) {
    if (z.ablauf === null) return;
    const hatte = z.pose, art = z.ablauf, ziel = z.ziel;
    if (eigene[art] && eigene[art].ende) { try { eigene[art].ende(ctx, fertig !== true); } catch (f) { console.error(`Interaktion „${art}“, ende:`, f); } }
    // (Etappe M5: Ein abgebrochener Gang zum Brunnen hängt den Eimer zurück und gibt den Becher in die Tasche; Mega-Auftrag
    // 6.1: Abgestelltes und Eingestecktes kommt in jeder Lage zurück in die Hände, die Kelle an den Haken)
    if (art === 'brunnen' && ziel && ziel.brunnen) {
      if (dorf.waehleBrunnen) dorf.waehleBrunnen(ziel.brunnen);
      dorf.setzeEimer(ziel.brunnen.ruhe); ziel.brunnen.fuellung.visible = false; z.getrunken = false;
      const W = z.wb;
      if (W) {
        if (W.genommen && W.gefaess !== 'kelle' && gefaessHilfe) { gefaessHilfe.kippe(0); gefaessHilfe.zurueck(); }
        if (W.gepflanzt && fackel()) fackel().aufnehmen();
        if (eimerHilfe && eimerHilfe.abgestellt) eimerHilfe.nimmAuf();
        if (W.gesteckt && gefaessHilfe) gefaessHilfe.nimmGesteckt();
      }
      if (ziel.brunnen.kelleInHand) dorf.haengeKelle();
      if (fackel()) fackel().zustand.gefuehrt = false;
      z.wb = null;
    }
    if (z.ego) { z.ego = false; rufe('ego', { an: false }); }
    z.ablauf = null; z.phase = null; z.ziel = null; z.pose = false; z.schlaeft = false; z.text = null; gedrueckt = false;
    if (hatte) { bewegung.setze(f.pos.x, f.pos.z, f.gier, f.pos.y); sichere(); beine().setzeZurueck(f); }
    rufe('ende', { art, ziel, fertig: fertig === true });
    suche();
  }

  // --- Brunnen (Mega-Auftrag 6.1): Hilfen für Haltung, Gefäße und Wendungen ---
  const bR = new THREE.Vector3(), bE = new THREE.Vector3(), bF = new THREE.Vector3(), bH = new THREE.Vector3(), u = new THREE.Vector3();
  // Gefäße: Punkt der Schale (taucht ins Wasser) und der Lippe (an den Mund) im Rahmen des Gefäßes (aufrecht, vorn +z,
  // Haltepunkt im Ursprung; Becher und Krug: src/figur/handgegenstaende.js, Kelle: src/dorf/dorf.js), größte Neigung
  // beim Trinken (rad)
  const GEFAESS = {
    becher: { schale: new THREE.Vector3(0.012, -0.03, 0), lippe: new THREE.Vector3(0.012, 0.049, -0.036), kipp: 1.35 },
    krug: { schale: new THREE.Vector3(0.112, -0.09, 0), lippe: new THREE.Vector3(0.112, 0.08, -0.04), kipp: 1.0 },
    kelle: { schale: new THREE.Vector3(0, -0.105, 0.11), lippe: new THREE.Vector3(0, -0.075, 0.05), kipp: 1.1 },
  };
  const qG = new THREE.Quaternion(), qH2 = new THREE.Quaternion(), eG = new THREE.Euler(), vG = new THREE.Vector3();
  // Haltepunkt der Hand, damit der Punkt (schale oder lippe) des Gefäßes bei (x, y, z) liegt; das Gefäß steht aufrecht in
  // Blickrichtung der Figur und ist um kipp zum Mund geneigt
  function gefaessZiel(art, x, y, zz, punkt, kipp, aus) {
    const g = GEFAESS[art] || GEFAESS.becher;
    qG.setFromEuler(eG.set(-kipp, S.gier, 0, 'YXZ'));
    vG.copy(g[punkt]).applyQuaternion(qG);
    return aus.set(x - vG.x, y - vG.y, zz - vG.z);
  }
  // Kelle in der Hand: aufrecht in Blickrichtung (um kipp geneigt); zum Aufhängen (haken 0 … 1) in die Lage am Haken
  function richteKelle(b, kipp, haken) {
    const k = b.kelle, hand = k.parent;
    if (!hand) return;
    hand.updateWorldMatrix(true, false); hand.getWorldQuaternion(qH2);
    qG.setFromEuler(eG.set(-kipp, S.gier, 0, 'YXZ'));
    if (haken > 0) qG.slerp(new THREE.Quaternion().setFromEuler(eG.set(0.6, b.g.dreh, 0, 'YXZ')), haken);
    k.quaternion.copy(qH2.invert()).multiply(qG);
  }
  // Gürtel rechts (dort steckt der Becher): aus der Haltung des Beckens
  function guertel(aus) {
    const lx = Math.cos(S.gier), lz = -Math.sin(S.gier), fx = Math.sin(S.gier), fz = Math.cos(S.gier);
    return aus.set(S.x - lx * 0.19 + fx * 0.07, S.y + 0.03, S.z - lz * 0.19 + fz * 0.07);
  }
  // Mund (Mitte der Mundspalte vorn am Gesicht) aus den Maßen des Kopfes (src/figur/gesicht.js)
  let mundGeo = null;
  const mundLokal = new THREE.Vector3(0, -0.06, 0.1);
  function mundPunkt(aus) {
    const fig = figur(), k = fig.kopf, netz = k.children.find((c) => c.name === 'kopf' && c.geometry);
    if (netz && netz.geometry !== mundGeo) {
      mundGeo = netz.geometry;
      const y = fig.details.gesicht.mund, p = mundGeo.attributes.position;
      let zMax = -1;
      for (let i = 0; i < p.count; i++) if (Math.abs(p.getX(i)) < 0.008 && Math.abs(p.getY(i) - y) < 0.008) zMax = Math.max(zMax, p.getZ(i));
      if (zMax > 0) mundLokal.set(0, y, zMax);
    }
    k.updateWorldMatrix(true, false);
    return k.localToWorld(aus.copy(mundLokal));
  }
  // Wenden auf dem Platz: Das Becken dreht sich um den Anker, die Füße treten nacheinander nach (in Drehrichtung zuerst,
  // leicht angehoben). von, nach: Wendung gegenüber der Blickrichtung am Anker (rad, links positiv)
  function wendeAmPlatz(von, nach, k) {
    const m = M(), gv = f.gier + von, gn = f.gier + nach;
    S.gier = f.gier + mische(von, nach, weich(k));
    const links = nach > von;
    for (let i = 0; i < 2; i++) {
      const zuerst = (seite(i) > 0) === links, uu = zuerst ? weich(k / 0.6) : weich((k - 0.4) / 0.6), q = S.fuss[i];
      q.x = mische(f.pos.x + Math.cos(gv) * seite(i) * m.hueftBreite, f.pos.x + Math.cos(gn) * seite(i) * m.hueftBreite, uu);
      q.z = mische(f.pos.z - Math.sin(gv) * seite(i) * m.hueftBreite, f.pos.z - Math.sin(gn) * seite(i) * m.hueftBreite, uu);
      q.y = f.pos.y + m.knoechel + 0.05 * Math.sin(Math.PI * uu); q.neigung = 0; q.knieHoch = 0;
    }
  }
  // Der Körper folgt den Händen: Ausgehend von der Haltung der Phase schiebt er das Becken (vor, seitlich), beugt den
  // Oberkörper und geht in die Knie, bis jede Hand mit Gewicht ihr Ziel mit leicht gebeugtem Arm erreicht (Anteil
  // reichweite der Armlänge); zu nahe Ziele schieben ihn zurück. Das Becken bleibt mindestens frei m von (mx, mz).
  const SR = [new THREE.Vector3(), new THREE.Vector3()], SP = new THREE.Vector3(), SD = new THREE.Vector3(), SJ = new THREE.Vector3();
  function schulterWelt(i, x, y, zz, nb, aus) {
    const s = SR[i], c = Math.cos(nb), sn = Math.sin(nb), ly = s.y * c - s.z * sn, lz = s.y * sn + s.z * c, cg = Math.cos(S.gier), sg = Math.sin(S.gier);
    return aus.set(x + s.x * cg + lz * sg, y + ly, zz - s.x * sg + lz * cg);
  }
  function folgeHaenden(G, mx, mz, frei) {
    const fig = figur(), arme = fig.arme, R = G.reichweite || KD.brunnen.reichweite;
    for (let i = 0; i < 2; i++) SR[i].copy(arme[i].schulter.position).add(fig.schultergurt.position);
    const Fx = Math.sin(S.gier), Fz = Math.cos(S.gier), Lx = Math.cos(S.gier), Lz = -Math.sin(S.gier);
    let vor = 0, seit = 0, nb = S.neigung, knie = 0;
    for (let it = 0; it < 10; it++) {
      let ruhig = true;
      for (let i = 0; i < 2; i++) {
        const wgt = S.handGewicht[i];
        if (wgt < 0.2) continue;
        const a = arme[i], hp = (a === fig.armRechts ? fig.hand : fig.handLinks).position, lo = -a.ellbogen.position.y;
        const reich = Math.sqrt(hp.x * hp.x + (lo + Math.abs(hp.y)) ** 2), dmax = reich * R, dmin = reich * 0.2;
        schulterWelt(i, S.x + Fx * vor + Lx * seit, S.y - knie, S.z + Fz * vor + Lz * seit, nb, SP);
        SD.subVectors(S.hand[i], SP);
        const d = SD.length();
        let e = d > dmax ? d - dmax : d < dmin ? d - dmin : 0;
        if (Math.abs(e) < 0.001 || d < 1e-6) continue;
        ruhig = false; e *= Math.min(1, wgt * 1.25);
        SD.multiplyScalar(e / d);
        // tiefe Ziele: zuerst in die Knie (bis zur Hälfte des Wegs nach unten), dann Neigung (Ableitung der Schulterlage),
        // Becken vor/zurück, wieder Knie, seitlich
        if (SD.y < 0) { const k0 = knie; knie = klemme(knie - 0.5 * SD.y, 0, G.knie); SD.y += knie - k0; }
        const s = SR[i], c = Math.cos(nb), sn = Math.sin(nb), dly = -s.y * sn - s.z * c, dlz = s.y * c - s.z * sn;
        SJ.set(dlz * Fx, dly, dlz * Fz);
        const nb0 = nb; nb = klemme(nb + SJ.dot(SD) / (SJ.lengthSq() + 0.05), G.neigung[0], G.neigung[1]); SD.addScaledVector(SJ, -(nb - nb0));
        const v0 = vor; vor = klemme(vor + 0.8 * (SD.x * Fx + SD.z * Fz), G.vor[0], G.vor[1]); SD.x -= Fx * (vor - v0); SD.z -= Fz * (vor - v0);
        const k0 = knie; knie = klemme(knie - 0.9 * SD.y, 0, G.knie); SD.y += knie - k0;
        const s0 = seit; seit = klemme(seit + 0.8 * (SD.x * Lx + SD.z * Lz), -G.seit, G.seit); SD.x -= Lx * (seit - s0); SD.z -= Lz * (seit - s0);
      }
      // Becken nicht in die Mauer
      const px = S.x + Fx * vor + Lx * seit, pz = S.z + Fz * vor + Lz * seit, dx = px - mx, dz = pz - mz, dd = hyp(dx, dz);
      if (dd < frei && dd > 1e-6) {
        const k = (frei - dd) / dd, ox = dx * k, oz = dz * k;
        vor = klemme(vor + ox * Fx + oz * Fz, G.vor[0], G.vor[1]); seit = klemme(seit + ox * Lx + oz * Lz, -G.seit, G.seit);
      }
      if (ruhig) break;
    }
    S.x += Fx * vor + Lx * seit; S.z += Fz * vor + Lz * seit; S.y -= knie; S.neigung = nb;
  }

  // --- Abläufe (nach dem Weg zum Anker); Rückgabe true: fertig ---
  // Tür, Truhe oder Laden öffnen bzw. schließen: Objekte mit eigenem Schalter (Mega-Auftrag S2: etwa die Häuser der Stadt)
  // stellt ihr Besitzer, die übrigen das Dorf
  const oeffne = (o, wert) => (typeof o.setzeOffen === 'function' ? o.setzeOffen(wert) : dorf.setzeOffen(o.id, wert));
  const ABLAUF = {
    sache() {
      const s = z.ziel.sache, m = M(), h = klemme(s.y - f.pos.y, 0, 1.1), b = klemme(1 - h / 0.95, 0, 1);
      let k;
      if (z.phase === 'runter') {
        k = weich(z.t / D.buecken);
        if (z.t >= D.buecken) { if (dorf.nimmSache(s)) { inventar.nimm(s.art); rufe('aufgehoben', s); } weiter('hoch'); }
      } else { k = 1 - weich(z.t / D.aufrichten); if (z.t >= D.aufrichten) return true; }
      stehpose();
      S.y -= k * b * 0.42 * m.groesse * 0.56;
      S.x -= Math.sin(f.gier) * k * b * 0.1; S.z -= Math.cos(f.gier) * k * b * 0.1;
      S.neigung = k * (0.3 + 0.85 * b);
      const r = rechts();
      S.hand[r].set(s.x, s.y + 0.06, s.z); S.handGewicht[r] = k;
      return false;
    },

    sitz() {
      const t = z.ziel, m = M(), py = t.sy + 0.1, tief = f.pos.y + m.huefte - py;
      let k = 1;
      if (z.phase === 'runter') { k = weich(z.t / D.setzen); if (z.t >= D.setzen) weiter('halten'); }
      else if (z.phase === 'halten') { z.text = 'Aufstehen'; if (gedrueckt || (z.t > 0.4 && hyp(E.ex, E.ey) > 0.5)) { z.text = null; weiter('hoch'); } }
      else { k = 1 - weich(z.t / D.aufstehen); if (z.t >= D.aufstehen) return true; }
      stehpose();
      S.x = mische(S.x, t.sx, k); S.z = mische(S.z, t.sz, k); S.y = mische(S.y, py, k);
      S.neigung = 0.5 * Math.sin(Math.PI * k) + (t.tisch !== null ? 0.2 : 0.05) * k + (z.phase === 'halten' ? 0.012 * Math.sin(zeit * 1.4) : 0);
      const fx = Math.sin(f.gier), fz = Math.cos(f.gier), g = klemme((k - 0.5) * 2, 0, 1);
      for (let i = 0; i < 2; i++) {
        const sx = Math.cos(f.gier) * seite(i), sz = -Math.sin(f.gier) * seite(i);
        if (t.tisch !== null) S.hand[i].set(S.x + fx * 0.44 + sx * 0.17, t.tisch + 0.04, S.z + fz * 0.44 + sz * 0.17);
        else S.hand[i].set(S.x + fx * 0.27 + sx * m.hueftBreite * 1.3, S.y + 0.1, S.z + fz * 0.27 + sz * m.hueftBreite * 1.3);
        S.handGewicht[i] = g * 0.92;
      }
      f.sichtY = f.pos.y - k * tief;
      return false;
    },

    tuer() {
      const o = z.ziel.obj, T = KD.tuer, r = rechts();
      stehpose();
      if (z.phase === 'runter') {
        const k = weich(z.t / D.greifen);
        o.griff(S.hand[r]); S.handGewicht[r] = k; S.neigung = 0.12 * k;
        if (z.t >= D.greifen) { oeffne(o, o.soll === 0 ? (anker.innen ? -1 : 1) : 0); weiter('schwingen'); }
      } else {
        o.griff(S.hand[r]); S.handGewicht[r] = 1 - weich(z.t / (T.dauer * 0.45)); S.neigung = 0.12 * S.handGewicht[r];
        if (z.t >= T.dauer) return true;
      }
      return false;
    },

    truhe() {
      const o = z.ziel.obj, r = rechts(), m = o.mitte, dauer = D.buecken * 0.8;
      stehpose();
      let k;
      if (z.phase === 'runter') { k = weich(z.t / dauer); if (z.t >= dauer) { oeffne(o, o.soll === 0 ? 1 : 0); weiter('schwingen'); } }
      else { k = 1 - weich(z.t / KD.truheDauer); if (z.t >= KD.truheDauer) return true; }
      S.y -= 0.14 * k; S.neigung = 0.55 * k;
      S.hand[r].set(m.x + Math.sin(m.gier) * 0.22, m.y + 0.2 + 0.25 * o.wert, m.z + Math.cos(m.gier) * 0.22); S.handGewicht[r] = k;
      return false;
    },

    laden() {
      const t = z.ziel, o = t.obj, r = rechts();
      stehpose();
      const greife = (k) => { S.hand[r].set(t.x + Math.sin(t.gier) * 0.2, t.augen - 0.1, t.z + Math.cos(t.gier) * 0.2); S.handGewicht[r] = k; S.neigung = 0.1 * k; };
      if (z.phase === 'runter') {
        if (o.soll !== 0) weiter('hinaus');
        else { greife(weich(z.t / D.greifen)); if (z.t >= D.greifen) { oeffne(o, 1); weiter('schwingen'); } }
      } else if (z.phase === 'schwingen') { greife(1 - weich(z.t / KD.ladenDauer)); if (z.t >= KD.ladenDauer) weiter('hinaus'); }
      else if (z.phase === 'hinaus') {
        // An der Öffnung: Die Kamera blickt hinaus (Ego-Sicht), bis der Spieler zurücktritt oder den Laden schließt
        if (!z.ego) { z.ego = true; rufe('ego', { an: true, gier: t.gier }); }
        z.text = 'Laden schließen';
        S.neigung = 0.08;
        if (gedrueckt) { z.text = null; z.ego = false; rufe('ego', { an: false }); oeffne(o, 0); weiter('zu'); }
        else if (z.t > 0.4 && hyp(E.ex, E.ey) > 0.5) return true;
      } else { greife(Math.sin(Math.PI * klemme(z.t / KD.ladenDauer, 0, 1))); if (z.t >= KD.ladenDauer) return true; }
      return false;
    },

    // Bett: mit dem Rücken zum Bett auf die Kante setzen, hinlegen, im Zeitraffer bis zum Morgen schlafen, aufstehen
    bett(dt, raffer) {
      const t = z.ziel, l = t.liege, m = M();
      const ax = f.pos.x - l.x, az = f.pos.z - l.z, ad = hyp(ax, az) || 1;
      const kx = l.x + (ax / ad) * 0.3, kz = l.z + (az / ad) * 0.3, py = l.y - 0.02;
      const liegt = z.phase === 'hinlegen' || z.phase === 'schlaeft' || z.phase === 'aufwachen';
      if (!liegt) {
        let k;
        if (z.phase === 'runter') { k = weich(z.t / D.setzen); if (z.t >= D.setzen) weiter('hinlegen'); }
        else { k = 1 - weich(z.t / D.aufstehen); if (z.t >= D.aufstehen) return true; }
        stehpose();
        S.x = mische(S.x, kx, k); S.z = mische(S.z, kz, k); S.y = mische(S.y, py, k);
        S.neigung = 0.45 * Math.sin(Math.PI * k);
        f.sichtY = f.pos.y - k * (f.pos.y + m.huefte - py);
        return false;
      }
      let k = 1;
      if (z.phase === 'hinlegen') { k = weich(z.t / D.hinlegen); if (z.t >= D.hinlegen) { z.schlaeft = true; hatGeholt = false; rufe('schlafen'); weiter('schlaeft'); } }
      else if (z.phase === 'schlaeft') { if (raffer) hatGeholt = true; if ((hatGeholt && !raffer) || (!hatGeholt && z.t > 1)) { z.schlaeft = false; weiter('aufwachen'); } }
      else { k = 1 - weich(z.t / D.aufwachen); if (z.t >= D.aufwachen) { weiter('hoch'); k = 0; } }
      // Körperhaltung: vom Sitzen auf der Kante in die Rückenlage (Kopf zum Kissen)
      const K = koerperpose, bein = (m.oberschenkel + m.unterschenkel) * 0.96;
      K.quat.setFromAxisAngle(v.set(0, 1, 0), f.gier);
      qLiege.setFromAxisAngle(v.set(0, 1, 0), l.gier).multiply(qRuecken);
      K.quat.slerp(qLiege, k);
      K.pos.set(mische(kx, l.x + Math.sin(l.gier) * 0.12, k), mische(py, l.y, k), mische(kz, l.z + Math.cos(l.gier) * 0.12, k));
      K.rumpf = 0.35 * Math.sin(Math.PI * k); K.kopf = 0;
      for (let i = 0; i < 2; i++) {
        const sx = Math.cos(f.gier) * seite(i) * m.hueftBreite, sz = -Math.sin(f.gier) * seite(i) * m.hueftBreite;
        const lx = l.x + Math.sin(l.gier) * (0.12 + bein) + Math.cos(l.gier) * seite(i) * m.hueftBreite, lz = l.z + Math.cos(l.gier) * (0.12 + bein) - Math.sin(l.gier) * seite(i) * m.hueftBreite;
        K.fuss[i].set(mische(f.pos.x + sx, lx, k), mische(f.pos.y + m.knoechel, l.y - 0.03, k) + 0.22 * Math.sin(Math.PI * k), mische(f.pos.z + sz, lz, k));
        K.arme[i].x = 0; K.arme[i].z = 0.09 + 0.1 * k; K.arme[i].e = -0.18;
      }
      beine().koerper(dt, K);
      f.sichtY = l.y - 0.5;
      return false;
    },

    // Leiter: auf die erste Sprosse, steigen (Hände und Füße im Wechsel), oben auf den Boden treten
    leiter(dt) {
      const L = z.ziel.leiter, m = M(), Sp = I.sprosse;
      const dx = L.oben.x - L.unten.x, dy = L.oben.y - L.unten.y, dz = L.oben.z - L.unten.z, lang = hyp3(dx, dy, dz);
      const ux = dx / lang, uy = dy / lang, uz = dz / lang, fx = Math.sin(L.gier), fz = Math.cos(L.gier), tan = hyp(dx, dz) / dy;
      const s0 = Sp, s1 = (dy - 0.1) / uy;
      const punkt = (s, aus) => aus.set(L.unten.x + ux * s, L.unten.y + uy * s, L.unten.z + uz * s);
      // Haltung an der Leiter bei Fußhöhe s (Bogenlänge)
      const anLeiter = (s) => {
        punkt(s, v);
        const hh = m.huefte * 0.93, vor = hh * tan - 0.3;
        S.x = v.x + fx * vor; S.y = v.y + hh; S.z = v.z + fz * vor; S.gier = L.gier; S.neigung = Math.atan(tan) * 0.85; S.spreiz = 1;
        const n = s / Sp, hoch = Math.round((m.groesse * 0.76) / (Sp * uy));
        for (let i = 0; i < 2; i++) {
          const rf = Math.max(1, i === 0 ? 2 * Math.round(n / 2) : 2 * Math.round((n - 1) / 2) + 1), rh = Math.max(1, i === 0 ? 2 * Math.round((n - 1) / 2) + 1 : 2 * Math.round(n / 2)) + hoch;
          const sx = Math.cos(L.gier) * seite(i), sz = -Math.sin(L.gier) * seite(i);
          punkt(rf * Sp, w); w.x += sx * 0.11 - fx * 0.05; w.z += sz * 0.11 - fz * 0.05; w.y += m.knoechel * 0.6;
          punkt(Math.min(rh * Sp, lang + 0.55), v); v.x += sx * 0.21; v.z += sz * 0.21;
          if (z.frisch) { istFuss[i].copy(w); istHand[i].copy(v); } else { const a = 1 - Math.exp(-dt * 15); istFuss[i].lerp(w, a); istHand[i].lerp(v, a); }
          S.fuss[i].x = istFuss[i].x; S.fuss[i].y = istFuss[i].y; S.fuss[i].z = istFuss[i].z; S.fuss[i].neigung = 0.25; S.fuss[i].knieHoch = 0;
          S.hand[i].copy(istHand[i]); S.handGewicht[i] = 1;
        }
        z.frisch = false;
      };
      // Übergang zwischen Stand (an Punkt p) und Leiter (bei s): k = 0 Stand, 1 Leiter
      const uebergang = (p, s, k) => {
        anLeiter(s);
        const lx = S.x, ly = S.y, lz = S.z, ln = S.neigung, by = L.unten.y + uy * s;
        S.x = mische(p.x, lx, k); S.y = mische(p.y + m.huefte, ly, k); S.z = mische(p.z, lz, k); S.neigung = ln * k;
        for (let i = 0; i < 2; i++) {
          const q = S.fuss[i], tx = p.x + Math.cos(L.gier) * seite(i) * m.hueftBreite, tz = p.z - Math.sin(L.gier) * seite(i) * m.hueftBreite;
          q.x = mische(tx, q.x, k); q.z = mische(tz, q.z, k); q.y = mische(p.y + m.knoechel, q.y, k) + 0.12 * Math.sin(Math.PI * k) * (i ? 1 : 0.5); q.neigung *= k;
          S.handGewicht[i] = klemme(k * 1.6 - 0.3, 0, 1);
        }
        f.pos.set(mische(p.x, lx, k), mische(p.y, by, k), mische(p.z, lz, k)); f.sichtY = f.pos.y; f.gier = L.gier;
      };
      if (z.phase === 'runter') { richtung = z.ziel.ende === 'unten' ? 1 : -1; sprosseS = richtung > 0 ? s0 : s1; z.frisch = true; weiter(richtung > 0 ? 'auf' : 'oben'); }
      const dauerAuf = D.herantreten, dauerOben = D.obenSteigen;
      if (z.phase === 'auf') {
        // unten: k läuft beim Aufsteigen 0 → 1, beim Absteigen 1 → 0
        const k = richtung > 0 ? weich(z.t / dauerAuf) : 1 - weich(z.t / dauerAuf);
        uebergang(L.fuss, s0, k);
        if (z.t >= dauerAuf) { if (richtung > 0) weiter('steigen'); else { f.pos.set(L.fuss.x, L.fuss.y, L.fuss.z); return true; } }
      } else if (z.phase === 'steigen') {
        z.text = 'Umkehren';
        if (gedrueckt) { richtung = -richtung; gedrueckt = false; }
        sprosseS = klemme(sprosseS + richtung * I.leiterTempo * dt, s0, s1);
        anLeiter(sprosseS);
        punkt(sprosseS, v);
        f.pos.set(S.x, v.y, S.z); f.sichtY = v.y; f.gier = L.gier;
        if (richtung > 0 && sprosseS >= s1) { z.text = null; weiter('oben'); } else if (richtung < 0 && sprosseS <= s0) { z.text = null; weiter('auf'); }
      } else {
        const k = richtung > 0 ? 1 - weich(z.t / dauerOben) : weich(z.t / dauerOben);
        uebergang(L.stand, s1, k);
        if (z.t >= dauerOben) { if (richtung < 0) weiter('steigen'); else { f.pos.set(L.stand.x, L.stand.y, L.stand.z); return true; } }
      }
      return false;
    },

    // Brunnen (Mega-Auftrag 6.1; vorher Etappe M5). Platz an der Kurbel (Anker), Blick quer zur Welle. Abschnitte
    // (Dauer in CONFIG.dorf.brunnen.dauer):
    //  ablegen    Hände frei machen: zur Seite wenden und die Fackel in den Boden stecken, zum Brunnen wenden und den
    //             eigenen Eimer auf den Rand stellen bzw. was die rechte Hand hält in den Gürtel stecken, zurückwenden
    //  ab, auf    vorgebeugt, beide Hände an der Kurbel: Die Welle dreht sich, das Seil wickelt sich ab und auf, der Eimer
    //             sinkt und steigt; der Körper schwingt mit dem Griff vor und zurück
    //  greifen    die rechte Hand hält die Kurbel, die linke greift den Eimer am Henkel und stellt ihn auf den Rand; dann
    //             lässt die rechte die Kurbel los, die Figur wendet sich zum Brunnen
    //  giessen    nur mit leerem eigenem Eimer: in ihn umgießen
    //  schoepfen  die rechte Hand nimmt den Becher vom Gürtel (ohne Becher die Kelle vom Haken am Pfosten) und taucht ihn
    //             in den Eimer; die linke hält den Henkel, der Oberkörper bleibt vorgebeugt
    //  heben, trinken   zum Mund führen und trinken
    //  zurueck    das Gefäß zurück (Gürtel bzw. Haken), zur Kurbel wenden, die rechte Hand an die Kurbel, den Eimer mit der
    //             linken über den Schacht hängen, beide Hände an die Kurbel, hinablassen
    //  aufnehmen  das Abgelegte in umgekehrter Folge wieder aufnehmen
    //  einholen   (nur nach „Abbrechen“ beim Kurbeln) den Eimer zurück in die Ruhelage kurbeln
    // „Abbrechen“ (Knopf, oder den Stick drücken, nachdem er losgelassen war) führt sauber zurück: beim Kurbeln über
    // einholen, sonst über zurueck, dann aufnehmen.
    brunnen() {
      const b = z.ziel.brunnen, B = KD.brunnen, BD = B.dauer, r = rechts(), l = 1 - r, fig = figur();
      stehpose(); S.genau = true; S.direkt = true;
      // (Mega-Auftrag S2: mehrere Brunnen; Eimer, Seil, Kurbel und Kelle gehören zu diesem)
      if (dorf.waehleBrunnen) dorf.waehleBrunnen(b);
      if (z.phase === 'runter') {
        const fk = fackel();
        z.wb = {
          hand: gefaessHilfe && !(eimerHilfe && eimerHilfe.art()) ? gefaessHilfe.hand : null, eimer: eimerHilfe ? eimerHilfe.art() : null,
          fackel: !!(fk && fk.zustand.an && !fk.zustand.abgelegt), gesteckt: null, abgestellt: false, gepflanzt: false,
          dreh: 0, liste: null, gefaess: null, genommen: false, gefuellt: false, abbruch: false, stickFrei: false, start: zeit, einY: 0, letzte: new THREE.Vector3(),
        };
        z.phasen = [];
        weiter('ablegen');
      }
      const W = z.wb;
      if (z.phasen && z.phasen[z.phasen.length - 1] !== z.phase) z.phasen.push(z.phase);
      const fk = fackel();
      if (fk) fk.zustand.gefuehrt = !fk.zustand.abgelegt && (W.fackel || W.gepflanzt);
      // Punkte im Raum des Brunnens: Platz des Brunnen-Eimers (Boden) auf dem Rand, des eigenen Eimers, Fackel, Haken
      dorf.brunnenPunkt(bR, B.rand[0], B.randHoehe + 0.02, B.rand[1]);
      dorf.brunnenPunkt(bE, B.eigen[0], B.randHoehe, B.eigen[1]);
      dorf.brunnenPunkt(bF, B.fackel[0], 0, B.fackel[1]); bF.y = physik.bodenhoehe(bF.x, bF.z, f.pos.y + 0.5) + 0.07 * M().groesse - 0.045;
      dorf.brunnenPunkt(bH, B.haken[0], B.haken[1], B.haken[2]);
      const kurbel = (i, aus) => dorf.kurbelGriff(aus, B.griff[i === r ? 0 : 1]);
      const anKurbel = (k, nur = null) => { for (const j of nur === null ? [r, l] : [nur]) { kurbel(j, S.hand[j]); S.handGewicht[j] = k; } };
      // Kurbeln: der Körper schwingt mit dem Griff (je weiter vorn, desto tiefer gebeugt und weiter vorgeschoben)
      const schwinge = () => {
        const vor = (1 + Math.sin(b.winkel)) / 2;
        S.neigung = mische(B.beugen[0], B.beugen[1], vor);
        S.x += Math.sin(S.gier) * B.schieben * vor; S.z += Math.cos(S.gier) * B.schieben * vor; S.y -= 0.03 * vor;
      };
      const gewendet = (d) => { W.dreh = d; S.gier = f.gier + d; fuesseStand(f.pos.x, f.pos.y, f.pos.z, S.gier); };
      const wende = (von, nach, k) => { wendeAmPlatz(von, nach, k); W.dreh = mische(von, nach, weich(k)); };
      // Abbrechen: Knopf, oder den Stick drücken, nachdem er einmal losgelassen war
      const st = hyp(E.ex, E.ey);
      if (st < 0.2) W.stickFrei = true;
      const abbrechbar = ['ablegen', 'ab', 'auf', 'greifen', 'giessen', 'schoepfen', 'heben', 'trinken'].includes(z.phase) && !W.abbruch;
      z.text = abbrechbar ? 'Abbrechen' : null;
      if (abbrechbar && (gedrueckt || (W.stickFrei && st > 0.5 && zeit - W.start > 0.6))) {
        W.abbruch = true; z.text = null;
        if (z.phase === 'ab' || z.phase === 'auf') { W.einY = b.eimer.position.y; weiter('einholen'); }
        else if (z.phase === 'schoepfen' || z.phase === 'heben' || z.phase === 'trinken') weiter('zurueck');
        // (ablegen, greifen und giessen beenden erst ihren Schritt, dann geht es zurück)
      }
      const nochAbgelegt = () => W.abgestellt || W.gesteckt || W.gepflanzt;

      if (z.phase === 'ablegen' || z.phase === 'aufnehmen') {
        // Schrittfolge einmal festlegen (aufnehmen: in umgekehrter Folge, was abgelegt ist)
        if (!W.liste) {
          const s = []; let d = W.dreh;
          const dreh = (nach) => { if (Math.abs(nach - d) > 1e-3) s.push({ art: 'wende', von: d, nach, dauer: BD.wenden * Math.max(0.7, Math.abs(nach - d) / 0.9) }); d = nach; };
          if (z.phase === 'ablegen') {
            if (W.fackel) { dreh(B.wendeFackel); s.push({ art: 'stecken', dauer: BD.stecken }); }
            if (W.eimer) { dreh(B.wendeRand); s.push({ art: 'abstellen', dauer: BD.abstellen }); } else if (W.hand) s.push({ art: 'einstecken', dauer: BD.einstecken });
          } else {
            if (W.abgestellt) { dreh(B.wendeRand); s.push({ art: 'nehmen', dauer: BD.abstellen }); } else if (W.gesteckt) s.push({ art: 'herausnehmen', dauer: BD.einstecken });
            if (W.gepflanzt) { dreh(B.wendeFackel); s.push({ art: 'ziehen', dauer: BD.stecken }); }
          }
          dreh(0);
          if (!s.length && z.phase === 'ablegen') s.push({ art: 'warte', dauer: 0.25 });
          W.liste = s;
        }
        let t0 = 0, schritt = null, nr = 0;
        for (const s of W.liste) { if (z.t < t0 + s.dauer) { schritt = s; break; } t0 += s.dauer; nr++; }
        // Abbruch beim Ablegen: den laufenden Schritt beenden, dann aufnehmen
        if (z.phase === 'ablegen' && W.abbruch) { if (W.abbruchBei === undefined) W.abbruchBei = nr; if (nr > W.abbruchBei) schritt = null; }
        if (!schritt) {
          W.liste = null; gewendet(W.dreh);
          if (z.phase === 'ablegen') { weiter(W.abbruch ? 'aufnehmen' : 'ab'); return false; }
          if (fk) fk.zustand.gefuehrt = false;
          z.wb = null; return true;
        }
        const k = klemme((z.t - t0) / schritt.dauer, 0, 1), auf = (a) => weich(k / a), ab = (a) => 1 - weich((k - a) / (1 - a));
        if (schritt.art === 'wende') wende(schritt.von, schritt.nach, k); else gewendet(W.dreh);
        if (schritt.art === 'stecken' || schritt.art === 'ziehen') {
          // Fackel: tief bücken, mit der linken Hand in den Boden stecken bzw. herausziehen
          S.hand[l].copy(bF); S.handGewicht[l] = k < 0.5 ? auf(0.45) : ab(0.55);
          S.neigung = 0.5 * Math.sin(Math.PI * k); W.boden = true;
          if (k >= 0.5) {
            if (schritt.art === 'stecken' && !W.gepflanzt && fk && szene()) { W.gepflanzt = true; fk.ablegen(szene(), bF.x, bF.y, bF.z); }
            if (schritt.art === 'ziehen' && W.gepflanzt && fk) { fk.aufnehmen(); W.gepflanzt = false; }
          }
        } else if (schritt.art === 'abstellen' || schritt.art === 'nehmen') {
          // eigener Eimer: am Bügel auf den Rand stellen bzw. von dort nehmen (der Scheitel des Bügels liegt in der Faust)
          S.hand[r].set(bE.x, bE.y + 0.37, bE.z); S.handGewicht[r] = k < 0.6 ? auf(0.55) : ab(0.6);
          S.neigung = 0.3 * Math.sin(Math.PI * k);
          if (k >= 0.6 && schritt.art === 'abstellen' && !W.abgestellt && eimerHilfe) { W.abgestellt = true; eimerHilfe.stelleAb(bE.x, bE.y, bE.z, S.gier); }
          if (k >= 0.6 && schritt.art === 'nehmen' && W.abgestellt && eimerHilfe) { eimerHilfe.nimmAuf(); W.abgestellt = false; }
        } else if (schritt.art === 'einstecken' || schritt.art === 'herausnehmen') {
          guertel(S.hand[r]); S.handGewicht[r] = Math.sin(Math.PI * k);
          if (k >= 0.5 && schritt.art === 'einstecken' && !W.gesteckt && gefaessHilfe) W.gesteckt = gefaessHilfe.stecke();
          if (k >= 0.5 && schritt.art === 'herausnehmen' && W.gesteckt && gefaessHilfe) { gefaessHilfe.nimmGesteckt(); W.gesteckt = null; }
        }
      } else if (z.phase === 'ab' || z.phase === 'auf' || z.phase === 'einholen') {
        // Kurbeln: erst greifen beide Hände die Kurbel, dann dreht sie sich (ab: hinab; auf: herauf, langsamer, der volle
        // Eimer ist schwer; einholen: nach dem Abbrechen zurück in die Ruhelage)
        gewendet(0);
        const vonY = z.phase === 'ab' ? b.ruhe : z.phase === 'auf' ? b.tief : W.einY, nachY = z.phase === 'ab' ? b.tief : z.phase === 'auf' ? b.hoch : b.ruhe;
        const dauer = z.phase === 'einholen' ? Math.max(0.6, Math.abs(nachY - vonY) * BD.einholen) : BD[z.phase], g0 = z.phase === 'ab' ? 0.4 : 0;
        if (z.phase !== 'einholen' && z.t >= g0 && !W.klang) { W.klang = true; rufe('ton', { art: 'brunnen', x: b.x, z: b.z }); }
        dorf.setzeEimer(mische(vonY, nachY, weich((z.t - g0) / (dauer - g0))));
        anKurbel(g0 > 0 ? weich(z.t / g0) : 1);
        schwinge();
        if (z.t >= dauer) {
          W.klang = false;
          if (z.phase === 'ab') { rufe('ton', { art: 'platsch', x: b.x, z: b.z }); b.fuellung.visible = true; weiter('auf'); }
          else if (z.phase === 'auf') weiter('greifen');
          else { b.fuellung.visible = false; if (nochAbgelegt()) weiter('aufnehmen'); else { z.wb = null; if (fk) fk.zustand.gefuehrt = false; return true; } }
        }
      } else if (z.phase === 'greifen') {
        // die rechte Hand hält die Kurbel; die linke greift den Henkel und stellt den Eimer auf den Rand; dann lässt die
        // rechte los und die Figur wendet sich zum Brunnen
        const a = z.t / BD.greifen, hin = weich(a / 0.28), her = weich((a - 0.28) / 0.34);
        if (a < 0.28) dorf.setzeEimer(b.hoch);
        else if (her < 1) dorf.setzeEimerFrei(mische(b.x, bR.x, her), mische(b.hoch, bR.y, her) + 0.08 * Math.sin(Math.PI * her), mische(b.z, bR.z, her));
        else dorf.setzeEimerFrei(bR.x, bR.y, bR.z);
        anKurbel(a < 0.62 ? 1 : 1 - weich((a - 0.62) / 0.13), r);
        kurbel(l, v); dorf.henkelPunkt(w);
        S.hand[l].set(mische(v.x, w.x, hin), mische(v.y, w.y, hin), mische(v.z, w.z, hin)); S.handGewicht[l] = 1;
        if (a >= 0.7) wende(0, B.wendeRand, (a - 0.7) / 0.3); else gewendet(0);
        S.neigung = 0.35;
        if (W.abbruch && a < 0.28) { W.einY = b.hoch; weiter('einholen'); }
        else if (W.abbruch && a >= 0.62) weiter('zurueck');
        else if (z.t >= BD.greifen) weiter(W.eimer === 'eimer' && W.abgestellt ? 'giessen' : 'schoepfen');
      } else if (z.phase === 'giessen') {
        // in den eigenen Eimer gießen: am Henkel anheben, zum anderen Eimer hin kippen, zurückstellen
        gewendet(B.wendeRand);
        const a = klemme(z.t / BD.giessen, 0, 1), hoch = Math.sin(Math.PI * a), kipp = 1.15 * Math.sin(Math.PI * klemme((a - 0.15) / 0.7, 0, 1));
        const gierE = Math.atan2(bE.x - bR.x, bE.z - bR.z);
        dorf.setzeEimerFrei(mische(bR.x, (bR.x + bE.x) / 2, hoch * 0.6), bR.y + 0.25 * hoch, mische(bR.z, (bR.z + bE.z) / 2, hoch * 0.6), kipp, gierE);
        dorf.henkelPunkt(S.hand[l]); S.handGewicht[l] = 1;
        S.neigung = 0.3;
        if (a >= 0.6 && !W.gefuellt && eimerHilfe) W.gefuellt = eimerHilfe.fuelle() || true;
        if (z.t >= BD.giessen) { dorf.setzeEimerFrei(bR.x, bR.y, bR.z); weiter(W.abbruch ? 'zurueck' : 'schoepfen'); }
      } else if (z.phase === 'schoepfen') {
        // Gefäß nehmen (Becher vom Gürtel, sonst die Kelle vom Haken), in den Eimer tauchen; die linke hält den Henkel
        gewendet(B.wendeRand);
        dorf.setzeEimerFrei(bR.x, bR.y, bR.z);
        if (!W.gefaess) W.gefaess = gefaessHilfe && gefaessHilfe.welches() ? gefaessHilfe.welches() : 'kelle';
        const a = klemme(z.t / BD.schoepfen, 0, 1);
        if (a < 0.3) {
          if (W.gefaess === 'kelle') S.hand[r].copy(bH); else guertel(S.hand[r]);
          S.handGewicht[r] = weich(a / 0.3);
        } else {
          if (!W.genommen) { W.genommen = true; if (W.gefaess === 'kelle') dorf.nimmKelle(fig.hand); else gefaessHilfe.nimm(); W.von = W.gefaess === 'kelle' ? bH.clone() : guertel(new THREE.Vector3()); }
          // die Schale des Gefäßes: über den Eimer, hinab ins Wasser, wieder herauf
          const ty = a < 0.55 ? bR.y + 0.42 : a < 0.8 ? mische(bR.y + 0.42, bR.y + 0.2, weich((a - 0.55) / 0.25)) : mische(bR.y + 0.2, bR.y + 0.4, weich((a - 0.8) / 0.2));
          gefaessZiel(W.gefaess, bR.x, ty, bR.z, 'schale', 0, S.hand[r]);
          if (a < 0.55) { const k = weich((a - 0.3) / 0.25); S.hand[r].set(mische(W.von.x, S.hand[r].x, k), mische(W.von.y, S.hand[r].y, k), mische(W.von.z, S.hand[r].z, k)); }
          S.handGewicht[r] = 1;
        }
        dorf.henkelPunkt(S.hand[l]); S.handGewicht[l] = 1;
        S.neigung = 0.3;
        if (z.t >= BD.schoepfen) { W.letzte.copy(S.hand[r]); weiter('heben'); }
      } else if (z.phase === 'heben' || z.phase === 'trinken') {
        // zum Mund führen (die linke Hand lässt den Henkel los, aufrichten), dann trinken: das Gefäß neigen
        gewendet(B.wendeRand);
        dorf.setzeEimerFrei(bR.x, bR.y, bR.z);
        const heben = z.phase === 'heben', a = heben ? weich(z.t / BD.heben) : 1;
        const kipp = heben ? 0 : (GEFAESS[W.gefaess] || GEFAESS.becher).kipp * weich(z.t / (BD.trinken * 0.35)) * (1 - weich((z.t - BD.trinken * 0.75) / (BD.trinken * 0.25)));
        W.kipp = kipp;
        mundPunkt(v);
        gefaessZiel(W.gefaess, v.x, v.y, v.z, 'lippe', kipp, w);
        S.hand[r].set(mische(W.letzte.x, w.x, a), mische(W.letzte.y, w.y, a), mische(W.letzte.z, w.z, a)); S.handGewicht[r] = 1;
        if (W.gefaess !== 'kelle' && gefaessHilfe) gefaessHilfe.kippe(kipp);
        if (heben) { dorf.henkelPunkt(S.hand[l]); S.handGewicht[l] = 1 - a; S.neigung = 0.3 * (1 - a); }
        else {
          S.neigung = -0.06 * weich(z.t / 0.5);
          if (z.t > BD.trinken * 0.5 && !z.getrunken) { z.getrunken = true; rufe('getrunken', { wo: 'brunnen' }); }
        }
        if (heben && z.t >= BD.heben) weiter('trinken');
        else if (!heben && z.t >= BD.trinken) { W.letzte.copy(S.hand[r]); weiter('zurueck'); }
      } else if (z.phase === 'zurueck') {
        // Gefäß zurück, zur Kurbel wenden, rechte Hand an die Kurbel, den Eimer über den Schacht hängen, linke Hand an die
        // Kurbel, hinablassen
        const a = klemme(z.t / BD.zurueck, 0, 1);
        if (W.dreh0 === undefined) { W.dreh0 = W.dreh; W.glStart = W.gl || 0; W.vonZ = S.hand[r].clone(); }
        const d0 = W.dreh0;
        W.kipp = 0; if (gefaessHilfe && W.gefaess !== 'kelle') gefaessHilfe.kippe(0);
        // (1) zur Kurbel wenden (nachdem das Gefäß zurück ist); die linke Hand hält den Eimer auf dem Rand
        if (a < 0.22) gewendet(d0); else if (a < 0.45) wende(d0, 0, (a - 0.22) / 0.23); else gewendet(0);
        // (2) Gefäß zurück an den Gürtel bzw. an den Haken (nur wenn es genommen wurde)
        if (W.genommen) {
          const k = weich(a / 0.2), ziel = W.gefaess === 'kelle' ? bH : guertel(u);
          S.hand[r].set(mische(W.vonZ.x, ziel.x, k), mische(W.vonZ.y, ziel.y, k), mische(W.vonZ.z, ziel.z, k)); S.handGewicht[r] = 1;
          if (W.gefaess === 'kelle') W.kelleHaken = weich((a - 0.1) / 0.1);
          if (a >= 0.2) { W.genommen = false; W.weg = true; if (W.gefaess === 'kelle') dorf.haengeKelle(); else if (gefaessHilfe) gefaessHilfe.zurueck(); }
        } else if (W.weg && a < 0.3) { S.hand[r].copy(W.gefaess === 'kelle' ? bH : guertel(u)); S.handGewicht[r] = 1 - weich((a - 0.2) / 0.1); }
        // (3) rechte Hand an die Kurbel; (4) den Eimer über den Schacht hängen; (5) linke Hand an die Kurbel; (6) hinab
        if (a >= 0.42) anKurbel(weich((a - 0.42) / 0.13), r);
        if (a < 0.8) {
          const her = weich((a - 0.55) / 0.17);
          if (her <= 0) dorf.setzeEimerFrei(bR.x, bR.y, bR.z);
          else if (her < 1) dorf.setzeEimerFrei(mische(bR.x, b.x, her), mische(bR.y, b.hoch, her) + 0.08 * Math.sin(Math.PI * her), mische(bR.z, b.z, her));
          else dorf.setzeEimer(b.hoch);
          dorf.henkelPunkt(w);
          if (a < 0.72) { S.hand[l].copy(w); S.handGewicht[l] = Math.max(W.glStart, weich(a / 0.15)); }
          else { kurbel(l, v); const k = weich((a - 0.72) / 0.08); S.hand[l].set(mische(w.x, v.x, k), mische(w.y, v.y, k), mische(w.z, v.z, k)); S.handGewicht[l] = 1; }
        } else {
          if (!W.klang) { W.klang = true; rufe('ton', { art: 'brunnen', x: b.x, z: b.z }); }
          dorf.setzeEimer(mische(b.hoch, b.ruhe, weich((a - 0.8) / 0.18)));
          anKurbel(1 - weich((a - 0.96) / 0.04));
        }
        if (a >= 0.45) schwinge(); else S.neigung = 0.3;
        if (z.t >= BD.zurueck) {
          dorf.setzeEimer(b.ruhe); b.fuellung.visible = false; z.getrunken = false; W.klang = false;
          if (nochAbgelegt()) weiter('aufnehmen'); else { z.wb = null; if (fk) fk.zustand.gefuehrt = false; return true; }
        }
      }
      if (W.gefaess === 'kelle' && b.kelleInHand) richteKelle(b, W.kipp || 0, W.kelleHaken || 0);
      // der Körper folgt den Händen; das Becken bleibt außerhalb der Brunnenmauer
      folgeHaenden(W.boden ? B.folgenBoden : B.folgen, b.mx, b.mz, B.randAbstand + 0.4);
      W.boden = false; W.gl = S.handGewicht[l];
      return false;
    },

    // Feuer: die Fackel (in der linken Hand) an die Flammen halten
    feuer() {
      const q = z.ziel.feuer, r = 1 - rechts(), dauer = D.anzuenden * 2, k = Math.sin(Math.PI * klemme(z.t / dauer, 0, 1));
      stehpose();
      S.y -= 0.16 * k; S.neigung = 0.55 * k;
      S.hand[r].set(q.x, q.y + 0.1, q.z); S.handGewicht[r] = k;
      if (z.t >= dauer * 0.5 && !z.gezuendet) { z.gezuendet = true; rufe('fackel'); }
      if (z.t >= dauer) { z.gezuendet = false; return true; }
      return false;
    },

    // Dorfbewohner: ansprechen oder einen Gegenstand reichen
    bewohner() {
      const b = z.ziel.bewohner;
      if (!reichArt) { rufe('sprich', b); return true; }
      const r = rechts(), k = Math.sin(Math.PI * klemme(z.t / D.reichen, 0, 1));
      stehpose();
      S.hand[r].set(b.pos.x, b.pos.y + 1.1, b.pos.z); S.handGewicht[r] = k; S.neigung = 0.12 * k;
      if (z.t >= D.reichen * 0.5 && reichArt !== true) { if (inventar.gib(reichArt)) rufe('gereicht', { bewohner: b, art: reichArt }); reichArt = true; }
      if (z.t >= D.reichen) { reichArt = null; return true; }
      return false;
    },
  };
  const koerperpose = { pos: new THREE.Vector3(), quat: new THREE.Quaternion(), rumpf: 0, kopf: 0, fuss: [new THREE.Vector3(), new THREE.Vector3()], arme: [{ x: 0, z: 0.09, e: -0.18 }, { x: 0, z: 0.09, e: -0.18 }] };
  const qLiege = new THREE.Quaternion(), qRuecken = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), -Math.PI / 2);

  // --- Experiment: eigene Interaktionsarten der Erweiterungen ---
  // registriere(art, { text(ziel) → Beschriftung oder null (nicht verfügbar), anker(ziel, f) → { x, z, gier } (wahlweise),
  //   naehe (wahlweise: gewünschter Abstand ohne Anker), ablauf(c) → true, wenn fertig, ende(c, abgebrochen) (wahlweise) })
  // Der Ablauf beginnt nach dem Weg zum Anker und dem Ausrichten in der Phase 'beginn'. c bietet: ziel, f, dt, t (Zeit in
  // der Phase), phase, weiter(name), gedrueckt (Bedienelement gedrückt), stick ({ x, y }), raffer, pose (Becken, Füße, Hände
  // für beine.sitze; vor jedem Aufruf steht die Figur in Grundhaltung), stehpose(), rechts(), seite(i), figur(), beine(),
  // masse(), setzeText(text oder null), ego(an, gier) und daten (freies Objekt je Ablauf).
  const ctx = {
    f, pose: S, dt: 0, raffer: false, daten: {},
    stick: { get x() { return E.ex || 0; }, get y() { return E.ey || 0; } },
    get ziel() { return z.ziel; }, get phase() { return z.phase; }, get t() { return z.t; }, get gedrueckt() { return gedrueckt; },
    weiter, stehpose, rechts, seite, figur, beine, masse: M,
    setzeText(text) { z.text = text; },
    ego(an, gier) { if (!!an === !!z.ego) return; z.ego = !!an; rufe('ego', an ? { an: true, gier } : { an: false }); },
  };
  function eigenerAblauf(dt, raffer) {
    ctx.dt = dt; ctx.raffer = raffer;
    stehpose();
    return !!eigene[z.ablauf].ablauf(ctx);
  }
  const ablaufVon = (art) => ABLAUF[art] || eigenerAblauf;
  function registriere(art, def) { eigene[art] = def; }
  // Ziele mit Personen (Bewohner, Hirte, Kinder), für Erweiterungen (Etappe M3: Ansprechen vom Pferd aus)
  const PERSONEN = ['bewohner', 'leute', 'kind'];
  function personen(aus = []) {
    aus.length = 0;
    for (const l of [dorf.ziele, extra, eigeneZiele]) for (const t of l) if (t.aktiv !== false && PERSONEN.includes(t.art)) aus.push(t);
    return aus;
  }
  function fuegeZielHinzu(ziel) { if (ziel.aktiv === undefined) ziel.aktiv = true; if (!eigeneZiele.includes(ziel)) eigeneZiele.push(ziel); return ziel; }
  function entferneZiel(ziel) { const k = eigeneZiele.indexOf(ziel); if (k >= 0) eigeneZiele.splice(k, 1); }

  // --- Schritt je Bild (nur während eines Ablaufs). e: Eingabe des Spielers, raffer: Zeitraffer läuft ---
  function schritt(dt, e, raffer) {
    zeit += dt;
    if (!z.ablauf) return;
    E.ex = e.x; E.ey = e.y;
    z.t += dt;
    if (z.phase === 'hin') {
      const p = weg.length ? weg[0] : anker, dx = p.x - f.pos.x, dz = p.z - f.pos.z, d = hyp(dx, dz);
      if (weg.length && d < 0.3) { weg.shift(); z.t = 0; still = 0; return; }
      if (d < I.ankerNah) { weiter('drehen'); return; }
      E.x = 0; E.y = 1; E.tempoMax = Math.min(I.hinTempo, Math.max(0.45, d * 4));
      bewegung.aktualisiere(dt, E, Math.atan2(dx, dz), false);
      still = z.t > 0.35 && f.tempo < 0.15 ? still + dt : 0;
      if (!f.amBoden || f.schwimmt) { beende(); return; }
      if (still > 0.25 || z.t > I.hinMaxSek) {
        if (!weg.length && d < I.ankerWeit) { gleit = { x: f.pos.x, z: f.pos.z }; weiter('drehen'); } else beende();
      }
      return;
    }
    if (z.phase === 'drehen') {
      // Ausrichten: weich zum Anker und in die Blickrichtung drehen
      const k = Math.min(1, z.t / I.drehSek), a = 1 - Math.exp(-dt * 14);
      f.gier += winkelDiff(f.gier, anker.gier) * (k >= 1 ? 1 : a);
      f.pos.x += (anker.x - f.pos.x) * (k >= 1 ? 1 : a); f.pos.z += (anker.z - f.pos.z) * (k >= 1 ? 1 : a);
      f.geschw.set(0, 0, 0); f.tempo = 0; f.laeuft = false;
      if (k >= 1) { beginnePose(); weiter(ABLAUF[z.ablauf] ? 'runter' : 'beginn'); z.t = 0; if (ablaufVon(z.ablauf)(0, raffer)) { beende(true); return; } if (z.pose) wendePoseAn(0); }
      return;
    }
    const liegtVorher = z.ablauf === 'bett' && (z.phase === 'hinlegen' || z.phase === 'schlaeft' || z.phase === 'aufwachen');
    const fertig = ablaufVon(z.ablauf)(dt, raffer);
    gedrueckt = false;
    if (fertig) { beende(true); return; }
    if (!(z.ablauf === 'bett' && (liegtVorher || z.phase === 'hinlegen'))) wendePoseAn(dt);
  }

  // Gegenstand aus dem Inventar vor der Figur ablegen (false: nicht vorhanden)
  function lege(art) {
    if (!inventar.gib(art)) return false;
    let x = f.pos.x + Math.sin(f.gier) * 0.55, zz = f.pos.z + Math.cos(f.gier) * 0.55;
    if (physik.blockiert(x, zz, f.pos.y, 0.1)) { x = f.pos.x; zz = f.pos.z; }
    dorf.legeSache(art, x, physik.bodenhoehe(x, zz, f.pos.y + 0.45), zz);
    return true;
  }

  return {
    zustand: z, suche, starte, schritt, lege, abbrechen: () => beende(false), registriere, fuegeZielHinzu, entferneZiel,
    // Experiment (Etappe M1): Angebote (bestes zuerst), Wahl aus der Auswahlleiste, Aktionsregister
    angebote, waehle, registriereAktion, aktionen, beschrifte, symbolVon, personen,
    setzeReichQuelle(fn) { reichQuelle = fn; },
    setzeGefaessHilfe(h) { gefaessHilfe = h; },
    setzeEimerHilfe(h) { eimerHilfe = h; },
    get eimerHilfeAktiv() { return !!eimerHilfe; },
    // (Mega-Auftrag 6.1: Der Eimer des Auftrags steht gerade auf dem Brunnenrand, die rechte Hand ist frei)
    get eimerAbgestellt() { return !!(eimerHilfe && eimerHilfe.abgestellt); },
    // (Tests: Mund der Figur in der Welt; Punkte der Gefäße)
    mundPunkt, GEFAESS,
    setzeTuerSperre(fn) { tuerSperre = fn; },
    setzeZiele(liste) { extra = liste; },
    get aktiv() { return z.ablauf !== null; },
  };
}
