// Feiern im Gasthaus (Etappe M6): An jedem zweiten Abend und zum Erntefest (wenn auf der Flur die Garben stehen) wird
// im Gasthaus gefeiert. Das Gemurmel ist lauter, es wird oft gelacht und angestoßen; wer in die Nähe kommt, hört
// einmal, was gefeiert wird. Am Schanktisch kann die Figur eine Runde ausgeben: Pfennige gegen Ruf im Dorf (einmal je
// Feier). Das Gasthaus-Modul selbst (src/gasthaus/) bleibt unverändert; diese Erweiterung nutzt nur seine
// Schnittstelle (Haus, Daten, Ton) und die Lautstärke des Gemurmels in CONFIG.gasthaus.
import { FEIER } from '../daten/feier.js';
import { hyp } from '../kern/mathe.js';

export default {
  id: 'gasthausfeier',
  reihenfolge: 125,
  erzeuge(K) {
    const C = K.CONFIG.feier;
    const zustand = { aktiv: false, grund: null, gegeben: false, runden: 0, lacher: 0, angestossen: 0, angesagt: false };
    const zw = (a) => a[0] + Math.random() * (a[1] - a[0]);
    const auftraege = () => K.erweiterungen.auftraege || null;
    let G = null, haus = null, D = null, M = null, grundPegel = null, mitte = null, tische = [], ziel = null, bereit = false;
    let lachUhr = zw(C.lachenSek), stossUhr = zw(C.anstossenSek), schluessel = null;
    // (Das Gasthaus ist erst nach dem Aufbau aller Erweiterungen erreichbar: deshalb beim ersten Schritt)
    function richteEin() {
      bereit = true;
      G = K.erweiterungen.gasthaus;
      if (!G || !G.haus) return;
      haus = G.haus; D = G.daten; M = K.CONFIG.gasthaus.ton.murmeln; grundPegel = { innen: M.innen, aussen: M.aussen };
      mitte = haus.welt(0, 0); tische = (D.tische || []).map((t) => haus.welt(t.x, t.z));
      // Eine Runde ausgeben: am Schanktisch, nur während einer Feier
      const S = D.schanktisch, sp = haus.welt(S.x, S.z + S.t / 2 + 0.45);
      ziel = K.interaktion.fuegeZielHinzu({ art: 'runde', id: 'gasthaus-runde', x: sp.x, y: haus.y0, z: sp.z, r: 1.7, vorrang: -0.6 });
      api.ziel = ziel;
    }

    // Wird gerade gefeiert? (Spielstunde, gerade Tageszahl oder Erntefest)
    function bestimme() {
      const st = K.tageslauf.zustand.stunden, h = ((st % 24) + 24) % 24, tag = Math.floor(st / 24) + 1;
      const flur = K.erweiterungen.dorfflur, ernte = !!(flur && flur.zustand.hocken > 0);
      const an = h >= C.von && h < C.bis && (tag % C.jedenTag === 0 || ernte);
      const s = an ? `${tag}` : null;
      if (s !== schluessel) {
        schluessel = s;
        zustand.aktiv = an; zustand.gegeben = false; zustand.angesagt = false;
        zustand.grund = an ? (ernte ? FEIER.ernte : FEIER.gruende[tag % FEIER.gruende.length]) : null;
        M.innen = grundPegel.innen * (an ? C.murmeln : 1); M.aussen = grundPegel.aussen * (an ? C.murmeln : 1);
        if (an) K.ereignisse.melde('gasthaus', { art: 'feier', grund: zustand.grund });
      }
    }
    const kopf = (p) => ({ x: p.x + (Math.random() - 0.5) * 1.2, y: haus.y0 + 1.15, z: p.z + (Math.random() - 0.5) * 0.8 });

    K.interaktion.registriere('runde', {
      symbol: 'geben',
      text: () => (zustand.aktiv && !zustand.gegeben ? `Eine Runde ausgeben (${C.runde.preis} Pfennige)` : null),
      ablauf() {
        const a = auftraege(), pf = a ? a.zustand.pf : 0;
        if (zustand.gegeben) { K.ui.meldung(FEIER.schonGegeben, '', 3000); return true; }
        if (!a || pf < C.runde.preis) { K.ui.meldung(FEIER.zuWenig, 'schlecht', 3500); return true; }
        a.zustand.pf -= C.runde.preis;
        a.aendereRuf(C.runde.ruf);
        zustand.gegeben = true; zustand.runden++;
        K.ui.meldung(FEIER.runde, 'gut', 4500);
        K.ereignisse.melde('gasthaus', { art: 'runde', preis: C.runde.preis });
        K.ereignisse.melde('handel', { art: 'kauf', sache: 'runde', preis: C.runde.preis, wer: 'wirt' });
        // die Gäste lachen und stoßen an
        if (G.ton && tische.length) for (let i = 0; i < 3; i++) setTimeout(() => G.ton.spiele(i === 1 ? 'gh_lachen' : 'gh_anstossen', kopf(tische[i % tische.length]), 0.8, 0, 0.9 + 0.2 * Math.random()), 250 + i * 420);
        return true;
      },
    });

    function schritt(dt, lage) {
      if (!bereit) richteEin();
      if (!haus) return;
      bestimme();
      if (!zustand.aktiv) return;
      const d = hyp(K.f.pos.x - mitte.x, K.f.pos.z - mitte.z);
      if (!zustand.angesagt && d < C.ansage && !lage.raffer) { zustand.angesagt = true; K.ui.meldung(FEIER.ansage(zustand.grund), '', 5000); }
      if (lage.raffer || d > K.CONFIG.gasthaus.aktivRadius || !G.ton || !tische.length) return;
      // häufiger Lachen und Anstoßen als an gewöhnlichen Abenden
      lachUhr -= dt; stossUhr -= dt;
      if (lachUhr <= 0) { lachUhr = zw(C.lachenSek); G.ton.spiele('gh_lachen', kopf(tische[Math.floor(Math.random() * tische.length)]), 0.6, 0, 0.85 + 0.3 * Math.random()); zustand.lacher++; }
      if (stossUhr <= 0) { stossUhr = zw(C.anstossenSek); G.ton.spiele('gh_anstossen', kopf(tische[Math.floor(Math.random() * tische.length)]), 0.7); zustand.angestossen++; }
    }
    const api = {
      zustand, ziel, schritt,
      neu() { if (!haus) return; schluessel = undefined; bestimme(); },
      lies: () => ({ v: 1, gegeben: zustand.gegeben ? schluessel : null }),
      wende(d) { if (!bereit) richteEin(); if (!haus) return; schluessel = undefined; bestimme(); zustand.gegeben = !!(d && d.gegeben && d.gegeben === schluessel); },
    };
    return api;
  },
};
