// Musik (Experiment, Etappe E11): sparsam und nur, was sich belegen lässt. Am Abend, nach dem Läuten, singt in der
// Kirche (bis Etappe M6: Kapelle) eine einzelne Männerstimme das „Salve Regina“ (Tonfolge unverändert aus einer nachprüfbaren Quelle, siehe
// quellen/musik/LIESMICH.md). Die Stimme wird vom Spiel selbst erzeugt (src/ton/gesang.js), Atembogen für
// Atembogen, und kommt räumlich aus der Kirche: Wer vorbeigeht, hört sie durch Mauer und Tür, in einiger
// Entfernung verliert sie sich. Sonst bleibt es still. Eigener Regler und Ausschalter „Musik“.
// Weggelassen (nichts Belegbares erreichbar): Musik auf dem Startbildschirm und ein Spielmann am Feuer.
import { STUECKE } from '../daten/musik.js';
import { zerlegeGesang, erzeugeGesang, dauerGesang } from '../ton/gesang.js';
import { hyp } from '../kern/mathe.js';

export default {
  id: 'musik',
  reihenfolge: 35,
  erzeuge(K) {
    const C = K.CONFIG.musik, f = K.f;
    const kapelle = K.dorf.gebaeude.find((g) => g.id === 'kapelle');
    const ort = kapelle ? (() => { const p = K.dorf.welt(kapelle, 0, 0); return { x: p.x, y: kapelle.y0 + 1.6, z: p.z }; })() : null;
    // laeuft: Kennung des Stücks | null; bogen: nächster Atembogen; die Zähler dienen den Tests
    const zustand = { laeuft: null, bogen: 0, boegen: 0, rest: 0, warte: 0, begonnen: 0, beendet: 0, abgebrochen: 0, erzeugt: 0, hoerbar: 0, letzterPegel: 0, zuletzt: null };
    let plan = [];
    K.ui.registriereEinstellung({ name: 'musik', standard: C.standard, zeile: '<div class="zeile"><label for="e-musik">Musik (Gesang aus der Kirche am Abend)</label><input id="e-musik" type="range" min="0" max="1" step="0.05"></div>' });
    K.ui.registriereEinstellung({ name: 'musikAus', standard: false, zeile: '<div class="zeile"><label for="e-musikAus">Musik aus</label><input id="e-musikAus" type="checkbox"></div>' });
    function wert() {
      if (K.einstellungen.musikAus) return 0;
      const roh = K.einstellungen.musik, v = Number(roh);
      return roh === undefined || roh === null || roh === '' || !Number.isFinite(v) ? C.standard : Math.max(0, Math.min(1, v));
    }
    const klang = () => K.erweiterungen.klang || null;

    function singe(id) {
      if (!ort || !STUECKE[id]) return false;
      plan = zerlegeGesang(STUECKE[id].toene);
      zustand.laeuft = id; zustand.bogen = 0; zustand.boegen = plan.length; zustand.rest = 0; zustand.begonnen++;
      K.ereignisse.melde('musik', { art: 'beginn', stueck: id });
      return true;
    }
    function halt(grund = 'halt') {
      if (!zustand.laeuft) return;
      const id = zustand.laeuft, fertig = grund === 'ende';
      zustand.laeuft = null; plan = [];
      if (fertig) zustand.beendet++; else zustand.abgebrochen++;
      K.ereignisse.melde('musik', { art: fertig ? 'ende' : 'abbruch', stueck: id, grund });
    }
    // Der nächste Atembogen: nur in Hörweite wird er berechnet und gespielt, die Zeit läuft in jedem Fall weiter
    function naechster() {
      const b = plan[zustand.bogen];
      if (!b) { halt('ende'); return; }
      const pegel = C.pegel * wert(), kl = klang(), k = K.ton.kontext;
      zustand.letzterPegel = 0;
      if (pegel > 0 && kl && k && !K.ton.zustand.stumm && hyp(f.pos.x - ort.x, f.pos.z - ort.z) < C.weite) {
        // (lehnt ein Browser die halbe Abtastrate ab, bleibt es bei diesem Bogen still)
        let info = null;
        try {
          const daten = erzeugeGesang(b.toene, { ...C.stimme, rate: C.rate, saat: 11 + zustand.bogen });
          const p = k.createBuffer(1, daten.length, C.rate);
          p.getChannelData(0).set(daten);
          kl.maschine.registrierePuffer('gesang', p);
          info = kl.maschine.spiele('gesang', { pegel, ort, weite: C.weite, nah: C.nah, tiefpass: C.tiefpass, rang: 4, streuPegel: 0, streuTon: 0 });
          zustand.erzeugt++;
        } catch { zustand.fehler = (zustand.fehler || 0) + 1; }
        if (info) { zustand.letzterPegel = info.pegel; if (info.hoerbar) zustand.hoerbar++; }
      }
      zustand.rest += dauerGesang(b.toene, C.stimme) + C.pause[b.ende];
      zustand.bogen++;
    }
    function schritt(dt, lage) {
      if (!ort) return;
      if (lage.raffer) { halt('zeitraffer'); zustand.warte = 0; return; }
      if (zustand.laeuft) {
        if (wert() <= 0) { halt('aus'); return; }
        zustand.rest -= dt;
        if (zustand.rest <= 0) naechster();
        return;
      }
      // Beginn: im Zeitfenster des Anlasses, je Tag einmal, erst wenn die Glocke ausgeklungen ist
      const uhr = K.tageslauf.werte.uhr, tag = Math.floor(K.tageslauf.zustand.stunden / 24);
      for (const a of C.anlaesse) {
        const marke = `${tag}:${a.stueck}`;
        if (uhr < a.ab || uhr >= a.bis || zustand.zuletzt === marke || wert() <= 0) continue;
        const kl = klang();
        if (kl && kl.glocke.rest > 0) { zustand.warte = 0; return; }
        zustand.warte += dt;
        if (zustand.warte >= C.nachGlockeSek) { zustand.warte = 0; zustand.zuletzt = marke; singe(a.stueck); }
        return;
      }
      zustand.warte = 0;
    }
    function zurueck() { halt('neu'); zustand.zuletzt = null; zustand.warte = 0; }
    return { zustand, ort, singe, halt, wert, schritt, neu: zurueck, wende: zurueck };
  },
};
