// Klang (Experiment, Etappe E1): echte Aufnahmen statt reiner Synthese.
// Die Erweiterung hängt die Wiedergabe (src/ton/klang.js) an die Welt:
//  - Umgebung als Schleifen: Vögel am Tag, Grillen in Sommernächten, Wind (im Wald Laub bzw. kahle Äste), Regen in zwei
//    Stärken, Bach und Teichufer als räumliche Quellen, Feuer am nächsten Feuer (leise auch die Fackel);
//  - Einzelklänge über die Haken der bestehenden Tonmodule (umweltton, pferdeton, dorfton): Schritte je Untergrund,
//    Hufschlag, Schnauben, Wiehern, Donner, Vogelrufe, Tür, Truhe, Laden, Brunnen, Amboss;
//  - neu: Hoftiere an Stall und Scheune (nur am Tag), der Hahn bei Tagesanbruch, der Waldkauz in der Nacht und die
//    Glocke der Kirche (prozedural erzeugt).
// Solange eine Datei nicht geladen ist oder fehlt, klingen die prozeduralen Klänge der alten Module weiter.
import { erzeugeKlang } from '../ton/klang.js';
import { erzeugeGlockenschlag } from '../ton/glocke.js';
import { SAETZE, SCHLEIFEN, SCHRITTE, SCHRITT_UNTERGRUND, HUFE, HOFTIERE, HAHN, VOGELRUFE, NACHTRUFE, LADEFOLGE } from '../daten/klang.js';
import { glattstufe, klemme } from '../kern/rauschen.js';
import { hyp } from '../kern/mathe.js';

export default {
  id: 'klang',
  reihenfolge: 30,
  erzeuge(K) {
    const C = K.CONFIG.klang, U = C.umgebung, W = K.WELT, DORF = K.DORF, f = K.f, pz = K.pferd.zustand;
    const zufall = () => Math.random();
    const zwischen = ([a, b]) => a + zufall() * (b - a);
    const klang = erzeugeKlang({ ton: K.ton, medien: K.medien, C, zufall });
    // Zähler der neuen Klänge (die der alten Module zählen dort weiter) und zuletzt Gewähltes (für Tests)
    const zaehler = { hoftier: 0, hahn: 0, nachtruf: 0, glocke: 0, vogelruf: 0, letztesTier: null, letzterSchritt: null, letzterHuf: null, letzterVogel: null };

    // --- Sätze und Schleifen aus dem Medien-Verzeichnis ---
    const verzeichnis = K.medien.verzeichnis, nummeriert = {};
    for (const id of Object.keys(verzeichnis)) {
      const e = verzeichnis[id], m = /^(.*)_(\d+)$/.exec(id);
      if (e.gruppe === 'klang' && !e.schleife && m) (nummeriert[m[1]] = nummeriert[m[1]] || []).push(id);
    }
    for (const [name, ids] of Object.entries(nummeriert)) klang.registriereSatz(name, ids.sort());
    for (const [name, ids] of Object.entries(SAETZE)) klang.registriereSatz(name, ids);
    for (const [name, def] of Object.entries(SCHLEIFEN)) klang.schleife(name, def);

    // --- Regler „Umgebung“ (Anteil der Dauergeräusche) ---
    K.ui.registriereEinstellung({
      name: 'umgebung', standard: C.umgebungStandard,
      zeile: '<div class="zeile"><label for="e-umgebung">Umgebung (Wind, Regen, Vögel, Wasser, Feuer)</label><input id="e-umgebung" type="range" min="0" max="1" step="0.05"></div>',
    });
    function umgebungWert() {
      const roh = K.einstellungen.umgebung, v = Number(roh);
      return roh === undefined || roh === null || roh === '' || !Number.isFinite(v) ? C.umgebungStandard : klemme(v, 0, 1);
    }
    klang.setzeUmgebung(umgebungWert());
    K.ereignisse.an('einstellung', (d) => { if (d.name === 'umgebung') klang.setzeUmgebung(umgebungWert()); });

    // --- Lage in der Welt ---
    const reitet = () => K.reiten.zustand.zustand === 'reitet';
    const hausBei = (x, z) => K.dorf.innen(x, z) || null;
    let drinnen = null;       // Gebäude, in dem die Figur steht (je Bild bestimmt)
    // Sammelschiene einer Quelle: Im selben Raum wie der Hörer klingt sie ungedämpft, sonst durch den Tiefpass
    const busFuer = (x, z) => (drinnen && hausBei(x, z) === drinnen ? 'nah' : 'aussen');
    const augen = () => f.pos.y + (K.figur ? K.figur.masse.augen : 1.6);
    function sonne() {
      const y = K.tageslauf.sonne.y;
      return { tag: glattstufe(-0.09, 0.2, y), nacht: 1 - glattstufe(-0.16, 0.02, y), daemmerung: Math.max(0, 1 - Math.min(1, Math.abs(y + 0.02) / 0.24)) };
    }
    // Nähe zum Wald (0 … 1) am Standort
    const waldNaehe = (x, z) => glattstufe(W.wald.schwelle - 0.1, W.wald.schwelle + 0.15, K.gelaende.waldwert(x, z));
    // Nächster Punkt des Bachlaufs
    function bachpunkt(px, pz_) {
      let best = null;
      for (const b of W.baeche || []) {
        for (let i = 0; i < b.punkte.length - 1; i++) {
          const [ax, az] = b.punkte[i], [bx, bz] = b.punkte[i + 1], vx = bx - ax, vz = bz - az;
          const u = klemme(((px - ax) * vx + (pz_ - az) * vz) / (vx * vx + vz * vz), 0, 1), x = ax + vx * u, z = az + vz * u, d = hyp(px - x, pz_ - z);
          if (!best || d < best.abstand) best = { x, z, abstand: d };
        }
      }
      return best;
    }
    // Nächster Punkt am Ufer eines Teichs (im Wasser: der Standort selbst)
    function uferpunkt(px, pz_) {
      let best = null;
      for (const t of W.teiche || []) {
        const dx = px - t.x, dz = pz_ - t.z, d = hyp(dx, dz), aussen = Math.max(0, d - t.radius);
        const p = aussen <= 0 || d < 1e-3 ? { x: px, z: pz_, abstand: 0 } : { x: t.x + (dx / d) * t.radius, z: t.z + (dz / d) * t.radius, abstand: aussen };
        if (!best || p.abstand < best.abstand) best = p;
      }
      return best;
    }
    // Wie weit stehen Tür und Läden des Hauses offen? (0 … 1)
    function offenheit(haus) {
      let offen = 0;
      const vor = `${haus.id}-`;
      for (const o of K.dorf.objekte.values()) if ((o.art === 'tuer' || o.art === 'laden') && o.id.startsWith(vor)) offen = Math.max(offen, Math.abs(o.wert));
      return Math.min(1, offen);
    }

    // --- Sollwerte der Dauergeräusche aus dem Zustand der Welt (ohne Nebenwirkung: auch für die Tests) ---
    function sollwerte() {
      const wz = K.wetter.zustand, j = K.jahr.werte, s = sonne(), x = f.pos.x, z = f.pos.z;
      const wald = waldNaehe(x, z), wind = klemme(wz.windStaerke, 0, 1), regen = klemme(wz.regenfall, 0, 1);
      const aus = { tag: s.tag, nacht: s.nacht, wald, innen: hausBei(x, z) && !reitet() ? 1 : 0 };
      // Vögel: am Tag, stark im Frühling und Sommer, spärlich im Herbst, fast still im Winter, leiser bei Regen und Nebel
      aus.voegel = U.voegel * (U.voegelSaison[j.jahreszeit] ?? 0) * Math.min(1, s.tag * 1.6) * (1 + U.voegelDaemmerung * s.daemmerung * s.tag)
        * (1 - klemme(wz.niederschlag, 0, 1)) * (1 - U.voegelNebel * klemme(wz.nebel, 0, 1));
      // Grillen: in warmen Sommernächten, nicht bei Regen
      aus.grillen = U.grillen * (U.grillenSaison[j.jahreszeit] ?? 0) * s.nacht * glattstufe(U.grillenAbGrad, U.grillenVollGrad, wz.temperatur) * (1 - regen);
      // Wind: über freiem Land; im Wald rauscht das Laub, im Winter pfeift er in den kahlen Ästen
      const laub = klemme(j.laub, 0, 1), blatt = wind ** U.blattHoch * wald;
      aus.laub = U.laub * blatt * laub;
      aus.aeste = U.aeste * blatt * (1 - laub);
      aus.wind = U.wind * wind ** U.windHoch * (klang.zustand.zweiteEbene ? 1 : 1 + U.waldOhneEbene * wald);
      // Regen in zwei Stärken (ohne zweite Ebene klingt immer nur eine der beiden)
      const stark = glattstufe(U.regenStarkAb, U.regenStarkVoll, regen), da = glattstufe(0, U.regenAb * 4, regen - U.regenAb);
      if (klang.zustand.zweiteEbene) { aus.regen_leicht = U.regenLeicht * da * (1 - stark); aus.regen_stark = U.regenStark * stark; }
      else { const obStark = stark > 0.5; aus.regen_leicht = obStark ? 0 : U.regenLeicht * da; aus.regen_stark = obStark ? U.regenStark * Math.max(stark, 0.6) : 0; }
      // Bach und Teichufer: räumlich am nächsten Punkt des Wassers; unter tragendem Eis still
      const eis = K.gelaende.eisTraegt, b = eis ? null : bachpunkt(x, z), t = eis ? null : uferpunkt(x, z);
      aus.bach = b && b.abstand < U.bachWeite ? { pegel: U.bach, x: b.x, y: hoeheWasser(b.x, b.z), z: b.z, weite: U.bachWeite, nah: U.bachNah } : null;
      aus.teich = t && t.abstand < U.teichWeite ? { pegel: U.teich * (1 - U.teichWind + U.teichWind * wind), x: t.x, y: hoeheWasser(t.x, t.z), z: t.z, weite: U.teichWeite, nah: U.teichNah } : null;
      // Feuer: das nächste Feuer als räumliche Quelle; die brennende Fackel leise am Hörer
      const fn = K.dorf.feuerBei(x, f.pos.y, z), feuer = fn.feuer, weite = K.CONFIG.dorf.feuer.knisternWeite;
      const fackel = K.fackel && K.fackel.zustand.an ? U.fackel : 0;
      let fp = 0, gleich = true;
      if (feuer && fn.abstand < weite) {
        gleich = hausBei(feuer.x, feuer.z) === (aus.innen ? hausBei(x, z) : null);
        fp = U.feuer * (gleich ? 1 : C.innen.wand) * klang.raum(feuer.x, feuer.y, feuer.z, weite, U.feuerNah).pegel;
      }
      if (fp >= fackel && fp > 0) aus.feuer = { pegel: U.feuer * (gleich ? 1 : C.innen.wand), x: feuer.x, y: feuer.y, z: feuer.z, weite, nah: U.feuerNah, bus: gleich ? 'nah' : 'aussen', quelle: feuer.id };
      else if (fackel > 0) aus.feuer = { pegel: fackel, x: klang.hoerer.x, y: klang.hoerer.y, z: klang.hoerer.z, weite, nah: U.feuerNah, bus: 'nah', quelle: 'fackel' };
      else aus.feuer = null;
      return aus;
    }
    function hoeheWasser(x, z) { const p = K.gelaende.wasserpegel(x, z); return Number.isFinite(p) ? p : f.pos.y; }

    // --- Haken der bestehenden Tonmodule: Aufnahme statt prozeduralem Klang ---
    // Steht die Figur auf Stein? (Erdgeschoss und Treppe eines Steinhauses, steinerne Hindernisse und Treppen)
    function steinUnterFuss() {
      const p = f.pos, haus = hausBei(p.x, p.z);
      if (haus) return haus.wand === 'stein' && (!haus.ober || p.y < haus.y0 + haus.ober.hoehe - 0.3);
      for (const h of W.hindernisse || []) if (h.art === 'stein' && Math.abs(p.x - h.x) < h.b / 2 + 0.35 && Math.abs(p.z - h.z) < h.t / 2 + 0.35) return true;
      for (const t of W.treppen || []) {
        const breit = (t.podest ? t.b : t.breite) / 2 + 0.35, lang = t.podest ? t.t / 2 + 0.35 : t.stufen * t.auftritt + 0.35;
        if (t.art === 'stein' && Math.abs(p.x - t.x) < breit && Math.abs(p.z - t.z) < lang) return true;
      }
      return false;
    }
    const dauerAnteile = { wind: 0, regen: 0, bach: 0, anteil: 1 };
    K.umweltton.setzeAufnahme({
      // Schritt der Figur: Satz nach Klangart bzw. Untergrund; im Haus und auf Hindernissen Holz oder Stein
      schritt(klangart, staerke, untergrund) {
        let art = SCHRITT_UNTERGRUND[untergrund] || klangart;
        if (untergrund === 'hindernis' && steinUnterFuss()) art = 'stein';
        const d = SCHRITTE[art];
        zaehler.letzterSchritt = d ? art : null;
        if (!d) return false;
        return !!klang.spiele(d.satz, { pegel: C.schritt.pegel * (d.pegel ?? 1) * (C.schritt.leise + (1 - C.schritt.leise) * staerke), ton: d.ton ?? 1, bus: 'nah', rang: 2 });
      },
      // Donner: nah ein Schlag mit Grollen, fern nur dumpfes Grollen; aus wechselnder Richtung
      donner(naehe) {
        const D = C.donner, nah = naehe > D.nahAb;
        return !!klang.spiele(nah ? 'donner_nah' : 'donner_fern', {
          pegel: D.pegel * (D.fern + (1 - D.fern) * naehe * naehe) * (nah ? 1 : D.grollen), pan: zufall() * 1.2 - 0.6, rang: 5, streuTon: 0.08,
          tiefpass: nah ? 0 : D.tiefpassFern + (D.tiefpassNah - D.tiefpassFern) * (naehe / D.nahAb),
        });
      },
      // Einzelner Vogelruf: Art nach Jahreszeit und Landschaft, aus zufälliger Richtung und Entfernung
      vogel() {
        const j = K.jahr.werte.jahreszeit, wald = waldNaehe(f.pos.x, f.pos.z);
        const gewichte = VOGELRUFE.map((v) => (v.gewicht[j] ?? 0) * klemme(1 + v.wald * (2 * wald - 1), 0.05, 2));
        let r = zufall() * gewichte.reduce((a, b) => a + b, 0), wahl = null;
        for (let i = 0; i < VOGELRUFE.length; i++) { r -= gewichte[i]; if (r <= 0 && gewichte[i] > 0) { wahl = VOGELRUFE[i]; break; } }
        if (!wahl) return true;           // (zu dieser Jahreszeit ruft hier niemand)
        const w = zufall() * Math.PI * 2, d = zwischen(C.vogel.abstand);
        zaehler.vogelruf++; zaehler.letzterVogel = wahl.satz;
        return !!klang.spiele(wahl.satz, { pegel: C.vogel.pegel, ort: { x: f.pos.x + Math.sin(w) * d, y: augen() + wahl.hoehe, z: f.pos.z + Math.cos(w) * d }, weite: C.vogel.weite, rang: 1 });
      },
      dauer: () => dauerAnteile,
    });
    const pferdOrt = () => ({ x: pz.pos.x, y: pz.pos.y + 1, z: pz.pos.z });
    K.pferdeton.setzeAufnahme({
      huf(untergrund, staerke) {
        const d = HUFE[untergrund] === undefined ? HUFE.weg : HUFE[untergrund];
        zaehler.letzterHuf = d ? d.satz : null;
        if (!d) return false;
        return !!klang.spiele(d.satz, { pegel: C.pferd.huf * (d.pegel ?? 1) * (0.35 + 0.65 * staerke), ton: d.ton ?? 1, tiefpass: d.tiefpass || 0, ort: { x: pz.pos.x, y: pz.pos.y, z: pz.pos.z }, weite: C.pferd.weite, nah: 4, rang: 2 });
      },
      schnauben: () => !!klang.spiele('schnauben', { pegel: C.pferd.schnauben, ort: pferdOrt(), weite: C.pferd.weite, nah: 4, rang: 3 }),
      wiehern: () => !!klang.spiele('wiehern', { pegel: C.pferd.wiehern, ort: pferdOrt(), weite: C.pferd.weite * 1.6, nah: 5, rang: 4 }),
    });
    K.dorfton.setzeAufnahme({
      spiele(art, naehe, auf, ort) {
        const D = C.dorf;
        let satz, pegel, nach = 0, weite = D.weite;
        if (art === 'tuer' || art === 'truhe' || art === 'laden') { satz = `${art}_${auf ? 'auf' : 'zu'}`; pegel = D[art]; nach = auf ? 0 : D.zuNachSek[art]; }
        else if (art === 'hammer') { satz = 'hammer'; pegel = D.hammer; weite = D.hammerWeite; }
        else if (art === 'brunnen') { satz = 'winde'; pegel = D.winde; }
        else if (art === 'platsch') { satz = 'platsch'; pegel = D.platsch; }
        else return false;
        const o = ort && Number.isFinite(ort.x) && Number.isFinite(ort.z) ? { x: ort.x, y: Number.isFinite(ort.y) ? ort.y : augen(), z: ort.z } : null;
        if (!o) pegel *= naehe * naehe;     // ohne Ort: Pegel nach der Nähe wie bisher
        return !!klang.spiele(satz, { pegel, ort: o, weite, nah: 2, nach, bus: o ? busFuer(o.x, o.z) : 'nah', rang: 3 });
      },
      feuer: () => klang.deckung('feuer'),
    });

    // --- Hoftiere, Hahn, Nachtrufe, Glocke, Wiehern beim Aufsitzen (Zeitgeber in Spielzeit) ---
    const gebaeude = (id) => K.dorf.gebaeude.find((g) => g.id === id);
    function ortAm(bei, versatz, hoehe = 0.6) {
      const g = gebaeude(bei), p = K.dorf.welt(g, versatz[0], g.t / 2 + versatz[1]);
      return { x: p.x, y: g.y0 + hoehe, z: p.z };
    }
    const tiere = HOFTIERE.filter((t) => gebaeude(t.bei)).map((t, i) => ({ ...t, ort: ortAm(t.bei, t.versatz), uhr: 4 + i * 3.1 }));
    const hahn = gebaeude(HAHN.bei) ? { ...HAHN, ort: ortAm(HAHN.bei, HAHN.versatz, 1.2), rest: 0, uhr: 0 } : null;
    const kapelle = gebaeude('kapelle');
    const glocke = { rest: 0, uhr: 0, gesamt: 0, ort: null, kontext: null };
    // (Etappe M6: Die Glocke hängt in der Glockenstube des Chorturms)
    if (kapelle && kapelle.glockeOrt) glocke.ort = { ...kapelle.glockeOrt };
    else if (kapelle) { const p = K.dorf.welt(kapelle, 0, kapelle.t / 2 - 1.2); glocke.ort = { x: p.x, y: kapelle.y0 + (kapelle.first || kapelle.wandH) + 0.6, z: p.z }; }
    let tagAlt = null, nachtUhr = zwischen(C.nacht.alleSek), wiehernUhr = 0;
    const dorfNah = (weite) => hyp(f.pos.x - DORF.mitte.x, f.pos.z - DORF.mitte.z) < DORF.radius + weite;

    function tierRuf(t) {
      zaehler.hoftier++; zaehler.letztesTier = t.art;
      return klang.spiele(t.satz, { pegel: t.pegel, ort: t.ort, weite: C.tiere.weite, nah: C.tiere.nah, bus: busFuer(t.ort.x, t.ort.z), rang: 1 });
    }
    function hahnRuf() {
      zaehler.hahn++;
      return klang.spiele(hahn.satz, { pegel: C.tiere.hahnPegel, ort: hahn.ort, weite: C.tiere.weite * 1.5, nah: C.tiere.nah, rang: 2 });
    }
    function nachtRuf() {
      const r = NACHTRUFE[Math.floor(zufall() * NACHTRUFE.length)], w = zufall() * Math.PI * 2, d = zwischen(C.nacht.abstand);
      zaehler.nachtruf++;
      return klang.spiele(r.satz, { pegel: C.nacht.pegel, ort: { x: f.pos.x + Math.sin(w) * d, y: augen() + r.hoehe, z: f.pos.z + Math.cos(w) * d }, weite: C.nacht.weite, rang: 2 });
    }
    // Ein Schlag der Glocke (der Ton entsteht beim ersten Schlag aus Teiltönen, siehe src/ton/glocke.js)
    function glockenschlag(staerke = 1) {
      const G = C.glocke, k = K.ton.kontext;
      zaehler.glocke++;
      if (!k) return null;      // (ohne Audio-Kontext gibt es noch nichts zu hören)
      if (glocke.kontext !== k) { glocke.kontext = k; klang.registrierePuffer('glocke', erzeugeGlockenschlag(k, { schlagton: G.schlagton, dauer: G.dauer })); }
      return klang.spiele('glocke', { pegel: G.pegel * staerke, ort: glocke.ort, weite: G.weite, nah: G.nah, rang: 4, streuTon: 0.004, streuPegel: 0.12 });
    }
    function laeute(schlaege = C.glocke.schlaege) { if (glocke.ort) { glocke.rest = schlaege; glocke.gesamt = schlaege; glocke.uhr = 0; } }
    // (nur zur Stunde selbst: Nach einem Zeitsprung werden übersprungene Stunden nicht nachgeläutet)
    K.ereignisse.an('stunde', (d) => { if (!d.raffer && C.glocke.stunden.includes(d.stunde) && Math.floor(K.tageslauf.werte.uhr) === d.stunde) laeute(); });
    K.ereignisse.an('reiten', (d) => { if (d.art === 'aufgesessen' && zufall() < C.pferd.wiehernBeimAufsitzen) wiehernUhr = C.pferd.wiehernNachSek; });

    function schritt(dt, lage) {
      const s = sonne();
      if (lage.raffer) { glocke.rest = 0; wiehernUhr = 0; tagAlt = s.tag; if (hahn) hahn.rest = 0; return; }
      // Hoftiere: nur am Tag und in Hörweite des Dorfs
      const hoerbar = dorfNah(C.tiere.weite);
      for (const t of tiere) {
        t.uhr -= dt;
        if (t.uhr > 0) continue;
        t.uhr = zwischen(t.alleSek);
        if (s.tag >= C.tiere.tagAb && hoerbar) tierRuf(t);
      }
      // Der Hahn kräht, wenn es hell wird
      if (hahn) {
        if (tagAlt !== null && tagAlt < C.tiere.hahnTagAb && s.tag >= C.tiere.hahnTagAb && hoerbar) { hahn.rest = Math.round(zwischen(hahn.rufe)); hahn.uhr = 0.5; }
        if (hahn.rest > 0) { hahn.uhr -= dt; if (hahn.uhr <= 0) { hahn.rest--; hahn.uhr = zwischen(hahn.abstandSek); hahnRuf(); } }
      }
      tagAlt = s.tag;
      // Nacht: einzelne Rufe (seltener im Sommer, nicht bei Regen)
      if (s.nacht >= C.nacht.nachtAb) {
        nachtUhr -= dt * (C.nacht.saison[K.jahr.werte.jahreszeit] ?? 1) * (1 - klemme(K.wetter.zustand.niederschlag, 0, 1));
        if (nachtUhr <= 0) { nachtUhr = zwischen(C.nacht.alleSek); nachtRuf(); }
      }
      // Glocke: Schlag auf Schlag, am Anfang und am Ende leiser (die Glocke schwingt ein und aus)
      if (glocke.rest > 0) {
        glocke.uhr -= dt;
        if (glocke.uhr <= 0) {
          const nr = glocke.gesamt - glocke.rest, rand = Math.min(nr, glocke.rest - 1);
          glocke.rest--; glocke.uhr = C.glocke.abstandSek * (1 + (zufall() * 2 - 1) * C.glocke.streuung);
          glockenschlag(rand >= 3 ? 1 : 0.45 + 0.18 * rand);
        }
      }
      if (wiehernUhr > 0) { wiehernUhr -= dt; if (wiehernUhr <= 0) K.pferdeton.wiehern(klemme(1.15 - K.kam.kamera.position.distanceTo(pz.pos) / 45, 0, 1)); }
    }

    // --- Je Bild: Hörer, Schleifen, Tiefpass im Haus, Nachladen ---
    let ladeUhr = C.laden.startSek, geladenAn = false, taktUhr = 0, soll = null;
    function ladeAlles() {
      // Einzelklänge werden entschlüsselt, Schleifen nur vorab geholt (entschlüsselt bei Bedarf)
      const folge = [...LADEFOLGE, ...klang.saetze.keys(), ...Object.keys(SCHLEIFEN)];
      for (const name of folge) {
        if (SCHLEIFEN[name]) klang.fordere(klang.schleifen.get(name).id, false, true);
        else for (const id of klang.saetze.get(name) || [name]) klang.fordere(id);
      }
    }
    const SCHLEIFEN_FLAECHIG = ['voegel', 'grillen', 'wind', 'laub', 'aeste', 'regen_leicht', 'regen_stark'], SCHLEIFEN_ORT = ['bach', 'teich', 'feuer'];
    function bild(dt) {
      if (!geladenAn) { ladeUhr -= dt; if (ladeUhr <= 0) { geladenAn = true; ladeAlles(); } }
      klang.setzeHoerer(f.pos.x, augen(), f.pos.z, K.kam.zustand.gier);
      drinnen = reitet() ? null : hausBei(f.pos.x, f.pos.z);
      // (Wald- und Wassernähe ändern sich langsam: nicht in jedem Bild neu bestimmen)
      taktUhr -= dt;
      if (taktUhr <= 0 || !soll) { taktUhr = U.wasserTakt; soll = sollwerte(); }
      for (const name of SCHLEIFEN_FLAECHIG) klang.setzeSchleife(name, soll[name]);
      for (const name of SCHLEIFEN_ORT) { const q = soll[name]; if (q) klang.setzeSchleife(name, q.pegel, q, q.bus || null); else klang.setzeSchleife(name, 0); }
      klang.setzeInnen(drinnen ? 1 : 0, drinnen ? offenheit(drinnen) : 0);
      klang.aktualisiere(dt);
      // Was die Aufnahmen übernehmen, lässt der prozedurale Rückfall weg
      dauerAnteile.wind = deckungVon(['wind']);
      dauerAnteile.regen = deckungVon(['regen_leicht', 'regen_stark']);
      dauerAnteile.bach = deckungVon(['bach', 'teich']);
      dauerAnteile.anteil = klang.zustand.umgebung;
    }

    // Anteil, den die Aufnahmen einer Gruppe übernehmen: die schwächste der gerade gebrauchten Schleifen zählt
    function deckungVon(namen) {
      let d = 1, gebraucht = false, beste = 0;
      for (const n of namen) {
        const q = klang.schleifen.get(n);
        beste = Math.max(beste, q.deckung);
        if (q.soll > 0.0008) { gebraucht = true; d = Math.min(d, q.deckung); }
      }
      return gebraucht ? d : beste;
    }

    function zurueck() {
      glocke.rest = 0; wiehernUhr = 0; tagAlt = null; nachtUhr = zwischen(C.nacht.alleSek); soll = null;
      if (hahn) hahn.rest = 0;
      tiere.forEach((t, i) => { t.uhr = 4 + i * 3.1; });
    }
    if (K.stufe) klang.setzeStufe(K.stufe.name);
    return {
      maschine: klang, zaehler, sollwerte, tiere, hahn, glocke, laeute, glockenschlag, tierRuf, hahnRuf, nachtRuf, ladeAlles, steinUnterFuss,
      schritt, bild,
      qualitaet(q, name) { klang.setzeStufe(name); soll = null; },
      neu: zurueck,
      wende() { zurueck(); },
    };
  },
};
