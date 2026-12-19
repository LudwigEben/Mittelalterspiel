// Musik (Experiment, Etappe E11; Mega-Auftrag N5): Gesang aus den Kirchen, sparsam und nur, was sich belegen lässt.
// Die Anlässe stehen in Daten (src/daten/kirchenmusik.js): abends nach dem Läuten das „Salve Regina“ wie bisher, am
// Sonntag und an Festen zur Messe des Pfarrers Besprengung, Kyrie und Gloria nach der Zeit im Kirchenjahr, an
// Marienfesten und in der Osterzeit danach eine Marienantiphon; in der Stadtkirche (Teil S) Vorsänger und Chor. Die
// Tonfolgen kommen unverändert aus nachprüfbaren Quellen (quellen/musik/LIESMICH.md). Die Stimme wird vom Spiel selbst
// erzeugt (src/ton/gesang.js), Atembogen für Atembogen, mit Vokalen und angedeuteten Konsonanten der lateinischen Silben,
// in einem Worker (src/ton/gesangWorker.js) einen Bogen im Voraus, damit die Spielschleife nicht stockt; ohne Worker wie
// bisher sofort. Sie kommt räumlich aus der Kirche: drinnen voll und mit dem Hall des Raums, draußen durch Mauer und Tür
// gedämpft (bei offener Tür lauter und heller), in einiger Entfernung verliert sie sich. Singt der Pfarrer, bewegt er Mund
// und Kopf mit. Eigener Regler und Ausschalter „Musik“.
import { STUECKE } from '../daten/musik.js';
import { KIRCHENMUSIK } from '../daten/kirchenmusik.js';
import { zerlegeGesang, erzeugeGesang, erzeugeChor, dauerGesang } from '../ton/gesang.js';
import { hyp } from '../kern/mathe.js';

export default {
  id: 'musik',
  reihenfolge: 35,
  erzeuge(K) {
    const C = K.CONFIG.musik, f = K.f, KM = KIRCHENMUSIK;
    // Kirchen: die Dorfkirche (Gebäude „kapelle“); die Stadtkirche meldet Teil S über K.erweiterungen.stadt.kirche
    const kapelle = K.dorf.gebaeude.find((g) => g.id === 'kapelle');
    const ort = kapelle ? (() => { const p = K.dorf.welt(kapelle, 0, 0); return { x: p.x, y: kapelle.y0 + 1.6, z: p.z }; })() : null;
    function kirche(id) {
      if (id === 'dorfkirche') return ort ? { id, ort, gebaeude: 'kapelle', tuer: 'kapelle-tuer', raum: KM.raeume.dorfkirche } : null;
      const s = K.erweiterungen.stadt, k = s && s.kirche;
      return k && k.ort ? { id, ort: k.ort, gebaeude: k.gebaeude || null, tuer: k.tuer || null, raum: KM.raeume[id] || KM.raeume.dorfkirche, innen: k.innen || null } : null;
    }
    // laeuft: Kennung des Stücks | null; anlass: laufender Anlass; die Zähler dienen den Tests
    const zustand = {
      laeuft: null, anlass: null, kirche: null, folgeNr: 0, bogen: 0, boegen: 0, rest: 0, warte: 0, zwischen: 0, begonnen: 0, beendet: 0, abgebrochen: 0,
      erzeugt: 0, hoerbar: 0, verpasst: 0, letzterPegel: 0, letzterTiefpass: 0, zuletzt: null, ausgeloest: {}, rechenMs: [], worker: null, stimmen: 1, singt: false,
    };
    const marken = new Set();
    let plan = [], markenTag = -1, bogenZeit = 0, bogenSpielt = null;
    K.ui.registriereEinstellung({ name: 'musik', standard: C.standard, zeile: '<div class="zeile"><label for="e-musik">Musik (Gesang aus der Kirche)</label><input id="e-musik" type="range" min="0" max="1" step="0.05"></div>' });
    K.ui.registriereEinstellung({ name: 'musikAus', standard: false, zeile: '<div class="zeile"><label for="e-musikAus">Musik aus</label><input id="e-musikAus" type="checkbox"></div>' });
    function wert() {
      if (K.einstellungen.musikAus) return 0;
      const roh = K.einstellungen.musik, v = Number(roh);
      return roh === undefined || roh === null || roh === '' || !Number.isFinite(v) ? C.standard : Math.max(0, Math.min(1, v));
    }
    const klang = () => K.erweiterungen.klang || null;
    const sekJeStunde = () => K.CONFIG.zeit.echtSekundenProSpielstunde || 240;

    // ------------------------------------------------------------------ Worker (N5.7)
    let worker = null, auftragNr = 0;
    const auftraege = new Map();
    function werker() {
      // (CONFIG.musik.worker = false: sofort erzeugen, etwa für Tests, die in einem Zug simulieren)
      if (C.worker === false) return false;
      if (worker !== null) return worker;
      try {
        if (typeof Worker === 'undefined') throw new Error('kein Worker');
        worker = new Worker(new URL('../ton/gesangWorker.js', import.meta.url), { type: 'module' });
        worker.onmessage = (e) => {
          const d = e.data || {}, a = auftraege.get(d.nr);
          if (!a) return;
          auftraege.delete(d.nr);
          if (d.fehler) { a.fehler = d.fehler; zustand.fehler = (zustand.fehler || 0) + 1; return; }
          a.daten = d.daten; a.ms = d.ms; zustand.rechenMs.push(Math.round(d.ms)); if (zustand.rechenMs.length > 200) zustand.rechenMs.shift();
        };
        worker.onerror = () => { worker = false; zustand.worker = false; for (const a of auftraege.values()) a.fehler = 'worker'; auftraege.clear(); };
        zustand.worker = true;
      } catch { worker = false; zustand.worker = false; }
      return worker;
    }
    // Einstellungen der Stimme für den laufenden Anlass
    const optionen = (nr) => {
      const a = zustand.anlass || {}, k = zustand.kirche, raum = (k && k.raum) || {};
      return { ...C.stimme, ...raum, einheit: a.einheit ?? C.stimme.einheit, rate: C.rate, saat: 11 + nr + 97 * zustand.folgeNr };
    };
    // Bogen bestellen: im Worker oder (ohne Worker) sofort
    function bestelle(i) {
      const b = plan[i];
      if (!b || b.auftrag) return;
      const o = optionen(i), chor = zustand.stimmen;
      const w = werker();
      if (w) {
        const nr = ++auftragNr;
        b.auftrag = { nr, daten: null, seit: performance.now() };
        auftraege.set(nr, b.auftrag);
        w.postMessage({ nr, toene: b.toene, o, chor });
        return;
      }
      const t0 = performance.now();
      b.auftrag = { daten: chor > 1 ? erzeugeChor(b.toene, o, chor) : erzeugeGesang(b.toene, o) };
      b.auftrag.ms = performance.now() - t0; zustand.rechenMs.push(Math.round(b.auftrag.ms));
    }

    // ------------------------------------------------------------------ Ablauf
    const pausen = () => (zustand.anlass && zustand.anlass.pause) || C.pause;
    function dauerStueck(id) {
      const S = STUECKE[id];
      if (!S) return 0;
      const o = optionen(0), p = pausen();
      return zerlegeGesang(S.toene).reduce((s, b) => s + dauerGesang(b.toene, o) + p[b.ende], 0);
    }
    function singe(id, anlass = null, kirchenId = 'dorfkirche') {
      const k = kirche(kirchenId);
      if (!k || !STUECKE[id]) return false;
      const S = STUECKE[id];
      plan = zerlegeGesang(S.toene, C.stimme.silben !== false ? S.silben : null);
      zustand.laeuft = id; zustand.kirche = k; zustand.bogen = 0; zustand.boegen = plan.length; zustand.rest = 0.25; zustand.begonnen++;
      if (anlass !== zustand.anlass) { zustand.anlass = anlass; zustand.folgeNr = 0; }
      zustand.stimmen = (anlass && anlass.stimmen) || 1;
      bogenSpielt = null;
      // (ersten Bogen gleich bestellen, wenn jemand in Hörweite ist)
      if (hoerweite()) bestelle(0);
      K.ereignisse.melde('musik', { art: 'beginn', stueck: id, anlass: anlass ? anlass.id : null, kirche: kirchenId, stimmen: zustand.stimmen });
      return true;
    }
    function halt(grund = 'halt') {
      if (!zustand.laeuft) return;
      const id = zustand.laeuft, fertig = grund === 'ende';
      zustand.laeuft = null; plan = []; bogenSpielt = null; mund(null);
      if (fertig) zustand.beendet++; else { zustand.abgebrochen++; zustand.anlass = null; }
      K.ereignisse.melde('musik', { art: fertig ? 'ende' : 'abbruch', stueck: id, grund });
    }
    const hoerweite = () => !!(zustand.kirche && hyp(f.pos.x - zustand.kirche.ort.x, f.pos.z - zustand.kirche.ort.z) < C.weite);
    // Wo der Hörer steht: in der Kirche (voll, ohne Filter) oder draußen (durch Mauer und Tür)
    function raumKlang() {
      const k = zustand.kirche;
      if (!k) return { pegel: 1, tiefpass: C.tiefpass, drinnen: false };
      const g = K.dorf.innen ? K.dorf.innen(f.pos.x, f.pos.z) : null;
      const drinnen = k.innen ? !!k.innen(f.pos.x, f.pos.z) : !!(g && k.gebaeude && g.id === k.gebaeude);
      if (drinnen) return { pegel: C.raum.innen.pegel, tiefpass: 0, drinnen: true };
      const t = k.tuer && K.dorf.objekte ? K.dorf.objekte.get(k.tuer) : null, auf = t ? Math.min(1, Math.abs(t.wert || 0)) : 0;
      return { pegel: C.raum.zu.pegel + (C.raum.auf.pegel - C.raum.zu.pegel) * auf, tiefpass: C.raum.zu.tiefpass + (C.raum.auf.tiefpass - C.raum.zu.tiefpass) * auf, drinnen: false, auf };
    }
    // Der nächste Atembogen: nur in Hörweite wird er berechnet und gespielt, die Zeit läuft in jedem Fall weiter
    function naechster(dt) {
      const b = plan[zustand.bogen];
      if (!b) { naechstesStueck(); return; }
      const pegel = C.pegel * wert(), kl = klang(), k = K.ton.kontext;
      zustand.letzterPegel = 0;
      if (pegel > 0 && kl && k && !K.ton.zustand.stumm && hoerweite()) {
        bestelle(zustand.bogen);
        const a = b.auftrag;
        // (noch nicht fertig: kurz warten; zu lange: dieser Bogen bleibt stumm, die Zeit läuft)
        if (a && !a.daten && !a.fehler && (b.gewartet = (b.gewartet || 0) + dt) < C.warteSek) return;
        if (a && a.daten) {
          try {
            const p = k.createBuffer(1, a.daten.length, C.rate);
            p.getChannelData(0).set(a.daten);
            kl.maschine.registrierePuffer('gesang', p);
            const r = raumKlang();
            const info = kl.maschine.spiele('gesang', { pegel: pegel * r.pegel, ort: zustand.kirche.ort, weite: C.weite, nah: C.nah, tiefpass: r.tiefpass, rang: 4, streuPegel: 0, streuTon: 0 });
            zustand.erzeugt++; zustand.letzterTiefpass = r.tiefpass;
            if (info) { zustand.letzterPegel = info.pegel; if (info.hoerbar) zustand.hoerbar++; }
          } catch { zustand.fehler = (zustand.fehler || 0) + 1; }
        } else zustand.verpasst++;
        b.auftrag = null;
      }
      for (let i = 1; i <= C.vorausBoegen; i++) if (hoerweite() && pegel > 0) bestelle(zustand.bogen + i);
      bogenSpielt = b; bogenZeit = 0;
      zustand.rest += dauerGesang(b.toene, optionen(0)) + pausen()[b.ende];
      zustand.bogen++;
    }
    // Nach dem Ende eines Stücks: das nächste der Folge, wenn es bis zum Ende des Zeitfensters fertig wird
    function naechstesStueck() {
      const a = zustand.anlass, kid = zustand.kirche ? zustand.kirche.id : 'dorfkirche';
      halt('ende');
      if (!a || !a.folge) { zustand.anlass = null; return; }
      zustand.anlass = a;
      zustand.folgeNr++;
      const id = a.folge[zustand.folgeNr];
      if (!id) { zustand.anlass = null; return; }
      const uhr = K.tageslauf.werte.uhr, ende = uhr + (C.zwischenSek + dauerStueck(id)) / sekJeStunde();
      if (ende > a.bis) { zustand.anlass = null; zustand.ausgelassen = (zustand.ausgelassen || 0) + 1; return; }
      zustand.zwischen = C.zwischenSek; zustand.naechstes = { id, kid };
    }
    // Erfüllt der Kalender die Bedingung des Anlasses? Ist der Pfarrer bei der Messe?
    function kalender() { const E = K.erweiterungen.dorfkirche; return E && E.kalender ? E.kalender() : { gemeinde: false, zeit: null, fest: null }; }
    function passt(a, kal) {
      const w = a.wenn;
      if (!w) return true;
      if (w.gemeinde && !kal.gemeinde) return false;
      if (w.zeit && !w.zeit.includes(kal.zeit) && !w.zeit.includes(kal.fest)) return false;
      if (w.fest && !w.fest.includes(kal.fest)) return false;
      return true;
    }
    function pfarrerDa() {
      const A = K.erweiterungen.alltag, Q = A && !A.aus && A.nach ? A.nach.pfarrer : null;
      return !!(Q && ['laeuten', 'ankleiden', 'messe'].includes(Q.art));
    }
    // (N5.6) Mund und Kopf des Pfarrers, wenn er in der Kirche ist und die Stimme der Dorfkirche singt
    const pfarrerModell = () => { const b = K.bewohner.liste.find((q) => q.id === 'pfarrer'); return b || null; };
    function mund(ton) {
      const b = pfarrerModell();
      if (!b || !b.modell) return;
      const m = b.modell;
      if (!ton || !zustand.kirche || zustand.kirche.id !== 'dorfkirche') { m.singMund = null; m.singKopf = 0; zustand.singt = false; return; }
      const g = K.dorf.innen ? K.dorf.innen(b.pos.x, b.pos.z) : null;
      if (!g || g.id !== 'kapelle') { m.singMund = null; m.singKopf = 0; zustand.singt = false; return; }
      m.singMund = ton.offen; m.singKopf = C.kopfHeben; zustand.singt = true;
    }
    function aktuellerTon() {
      const b = bogenSpielt;
      if (!b) return null;
      const o = optionen(0);
      let t = 0;
      for (const ton of b.toene) {
        const d = o.einheit * (ton.lang ? o.dehnung : 1);
        if (bogenZeit < t + d) {
          const u = (bogenZeit - t) / d, kons = (ton.an && u < 0.15) || (ton.ab && u > 0.85);
          return { offen: (C.mund[ton.vokal] ?? C.mund.a) * (kons ? C.mund.konsonant : 1) };
        }
        t += d;
      }
      return null;
    }

    function schritt(dt, lage) {
      if (!ort) return;
      if (lage.raffer) { halt('zeitraffer'); zustand.warte = 0; zustand.zwischen = 0; zustand.naechstes = null; return; }
      const uhr = K.tageslauf.werte.uhr, tag = Math.floor(K.tageslauf.zustand.stunden / 24);
      if (tag !== markenTag) { marken.clear(); markenTag = tag; }
      if (zustand.laeuft) {
        if (wert() <= 0) { halt('aus'); return; }
        // (der Anlass mit Pfarrer endet, wenn seine Messe vorbei oder abgebrochen ist)
        const a = zustand.anlass;
        if (a && a.pfarrer && !pfarrerDa()) { halt('messe'); return; }
        if (a && (uhr < a.ab - 0.05 || uhr > a.bis + 0.05)) { halt('zeit'); return; }
        bogenZeit += dt;
        mund(aktuellerTon());
        zustand.rest -= dt;
        if (zustand.rest <= 0) naechster(dt);
        return;
      }
      mund(null);
      // zwischen zwei Stücken einer Folge
      if (zustand.naechstes) {
        zustand.zwischen -= dt;
        const a = zustand.anlass;
        if (!a || (a.pfarrer && !pfarrerDa()) || uhr >= a.bis) { zustand.naechstes = null; zustand.anlass = null; return; }
        if (zustand.zwischen <= 0) { const n = zustand.naechstes; zustand.naechstes = null; singe(n.id, a, n.kid); }
        return;
      }
      // Beginn: im Zeitfenster des Anlasses, je Tag einmal, erst wenn die Glocke ausgeklungen ist
      if (wert() <= 0) { zustand.warte = 0; return; }
      const kal = kalender();
      const gesehen = new Set();
      for (const a of KM.anlaesse) {
        const fenster = `${a.kirche}:${a.ab}`;
        if (uhr < a.ab || uhr >= a.bis || gesehen.has(fenster)) continue;
        if (!passt(a, kal)) continue;
        gesehen.add(fenster);
        const marke = `${a.kirche}:${a.ab}`;
        if (marken.has(marke) || !kirche(a.kirche)) continue;
        if (a.pfarrer && !pfarrerDa()) continue;
        // (das erste Stück muss bis zum Ende des Fensters fertig werden)
        if (uhr + dauerStueck(a.folge[0]) / sekJeStunde() > a.bis) continue;
        const kl = klang();
        if (kl && kl.glocke.rest > 0) { zustand.warte = 0; return; }
        zustand.warte += dt;
        if (zustand.warte >= C.nachGlockeSek) {
          zustand.warte = 0; marken.add(marke); zustand.zuletzt = `${tag}:${a.id}`;
          zustand.ausgeloest[a.id] = (zustand.ausgeloest[a.id] || 0) + 1;
          zustand.anlass = null; singe(a.folge[0], a, a.kirche);
          if (a.wenn) K.ereignisse.melde('kirchenjahr', { anlass: a.id, zeit: kal.zeit, fest: kal.fest, sonntag: kal.sonntag });
        }
        return;
      }
      zustand.warte = 0;
    }
    function zurueck() { halt('neu'); zustand.anlass = null; zustand.naechstes = null; zustand.zuletzt = null; zustand.warte = 0; marken.clear(); }
    // (für Tests) Chor einmal erzeugen und die Angaben je Stimme liefern
    function probeChor(id, stimmen = 5, boegen = 1) {
      const S = STUECKE[id], info = {}, b = zerlegeGesang(S.toene, S.silben).slice(0, boegen), t0 = performance.now();
      const daten = b.map((q, i) => erzeugeChor(q.toene, { ...C.stimme, ...KM.raeume.stadtkirche, rate: C.rate, saat: 5 + i, info: i === 0 ? info : null }, stimmen));
      return { stimmen: info.stimmen, ms: performance.now() - t0, laenge: daten.reduce((s, d) => s + d.length, 0) / C.rate, daten };
    }
    return { zustand, ort, singe, halt, wert, schritt, raumKlang, kalender, passt, dauerStueck, probeChor, neu: zurueck, wende: zurueck, get plan() { return plan; } };
  },
};
