// Aufträge, Ruf und kleine Wirtschaft (Experiment, Etappe E8).
// Die Dorfbewohner geben kleine Aufträge. Vergabe und Abgabe laufen im Gespräch: Nach dem „Ansprechen“ erscheint
// über der Sprechblase ein Auswahlfeld mit zwei bis vier Antworten. Wer hilft, gewinnt Ruf und Pfennige; wer vor
// Zeugen fremde Dinge aus Häusern nimmt, verliert Ansehen. Bei zwei Bewohnern lässt sich Einfaches kaufen und
// verkaufen; Essen lässt die Ausdauer eine Weile schneller zurückkehren. Inhalte: src/daten/auftraege.js,
// Stellschrauben: src/config/auftraege.js. Kein Zeitdruck, kein Scheitern; jeder Auftrag lässt sich abbrechen.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import './auftraege.css';
import { SACHEN } from '../daten/gegenstaende.js';
import { LEUTE, AUFTRAEGE, HANDEL, TEXTE, GESPRAECHE } from '../daten/auftraege.js';
import { hyp, hyp3 } from '../kern/mathe.js';

const klemme = (v, a, b) => Math.max(a, Math.min(b, v));
const weich = (t) => { t = klemme(t, 0, 1); return t * t * (3 - 2 * t); };
const h = (html) => { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild; };
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

export default {
  id: 'auftraege',
  reihenfolge: 300,
  erzeuge(K) {
    const C = K.CONFIG.auftraege, M = K.DORF.mitte, inv = K.inventar, f = K.f, gel = K.gelaende;
    const liste = AUFTRAEGE.filter((a) => a.aktiv !== false), nach = Object.fromEntries(liste.map((a) => [a.id, a]));
    const frisch = () => ({ pf: C.startPfennige, ruf: C.ruf.start || 0, auftraege: {}, verfolgt: null, satt: 0, gaben: { tag: -1, zahl: 0 }, geholt: {}, hilfen: {}, enden: {}, abgelehnt: {}, unbemerkt: 0 });
    let z = frisch();
    const spaeter = [];          // Aufgaben für den nächsten Schritt (nach den eingebauten Reaktionen des Kerns)
    let hudAlt = null, uhr = 0, letzteAusdauer = f.ausdauer, trinkt = 0, zeugeNr = 0, grussNr = 0;

    const heute = () => Math.floor(K.tageslauf.zustand.stunden / 24);
    const uhrzeit = () => ((K.tageslauf.zustand.stunden % 24) + 24) % 24;
    const hat = (art) => inv.zustand.sachen[art] || 0;
    const gib = (art, n = 1) => { for (let i = 0; i < n; i++) inv.gib(art); };
    const nimm = (art, n = 1) => { for (let i = 0; i < n; i++) inv.nimm(art); };
    const rel = (x, zz) => ({ x: M.x + x, z: M.z + zz });
    const reitet = () => K.reiten.zustand.zustand !== 'frei';
    const pfText = (n) => `${n} ${Math.abs(n) === 1 ? 'Pfennig' : 'Pfennige'}`;
    const melde = (text, art = '', dauer = 5000) => K.ui.meldung(text, art, dauer);

    // ------------------------------------------------------------------ Ruf (Etappe M7: Skala −10 … +10, Stufen und
    // Schwellen in CONFIG.auftraege.ruf; stufeAb/stufeBis vergleichen mit der Kennung einer Stufe)
    const STUFEN = C.ruf.stufen;
    const stufeNr = () => { let n = 0; STUFEN.forEach((s, i) => { if (z.ruf >= s.ab) n = i; }); return n; };
    const nrVon = (id) => STUFEN.findIndex((s) => s.id === id);
    const rufStufe = () => STUFEN[stufeNr()];
    const stufeAb = (id) => stufeNr() >= nrVon(id);
    const stufeBis = (id) => stufeNr() <= nrVon(id);
    const rufZahl = () => { const r = Math.round(z.ruf * 4) / 4; return `${r > 0 ? '+' : r < 0 ? '−' : ''}${String(Math.abs(r)).replace('.', ',')}`; };
    function aendereRuf(d) {
      if (!d) return;
      const vorher = stufeNr();
      z.ruf = klemme(z.ruf + d, C.ruf.min, C.ruf.max);
      const jetzt = stufeNr();
      if (jetzt !== vorher) melde(`Im Dorf gelten Sie jetzt als „${STUFEN[jetzt].name}“.`, jetzt > vorher ? 'gut' : 'schlecht', 6000);
      K.ereignisse.melde('ruf', { ruf: z.ruf, stufe: STUFEN[jetzt].id });
      hudAlt = null;
    }
    // Freie Sicht zwischen zwei Punkten (Mauern, Stämme und geschlossene Türen verdecken)
    function freieSicht(x0, y0, z0, x1, y1, z1) {
      const n = Math.ceil(hyp3(x1 - x0, y1 - y0, z1 - z0) / 0.3);
      for (let i = 1; i < n; i++) { const t = i / n; if (K.physik.punktInHindernis(x0 + (x1 - x0) * t, y0 + (y1 - y0) * t, z0 + (z1 - z0) * t, 0.02)) return false; }
      return true;
    }
    // Nächster Bewohner, der die Stelle sieht (oder null)
    function zeugeVon(x, y, zz) {
      let best = null, weit = C.ruf.zeugenWeite;
      for (const b of K.bewohner.liste) {
        if (!b.sichtbar) continue;
        const d = hyp(b.pos.x - x, b.pos.z - zz);
        if (d > weit || !freieSicht(b.pos.x, b.pos.y + 1.5, b.pos.z, x, y + 1.3, zz)) continue;
        weit = d; best = b;
      }
      return best;
    }

    // ------------------------------------------------------------------ Aufträge
    const zs = (a) => z.auftraege[a.id];
    const stand = (a) => (zs(a) ? zs(a).stand : 'neu');
    const offene = () => liste.filter((a) => stand(a) === 'offen');
    const schrittVon = (a) => a.schritte[zs(a).schritt];
    const verfuegbar = (a) => stand(a) === 'neu' && (!a.nur || a.nur.jahreszeit === K.jahr.werte.jahreszeit);
    const verfolgter = () => (z.verfolgt && nach[z.verfolgt] && stand(nach[z.verfolgt]) === 'offen' ? nach[z.verfolgt] : null);
    function zielText(a) {
      const s = schrittVon(a);
      if (s.art === 'besitz') return `${s.ziel} (${Math.min(s.zahl, hat(s.sache) + zs(a).zahl)} von ${s.zahl})`;
      if (s.zaehlt && zs(a).zahl) return `${s.ziel} (${zs(a).zahl} von ${Object.values(s.nimmt)[0]} übergeben)`;
      return s.ziel;
    }
    function lohnZeile(l) {
      const t = [];
      if (l.pf) t.push(`+${pfText(l.pf)}`);
      for (const [art, n] of Object.entries(l.sachen || {})) t.push(n > 1 ? `${n} × ${SACHEN[art].name}` : SACHEN[art].name);
      if (l.ruf) t.push(`Ruf im Dorf ${l.ruf > 0 ? '+' : '−'}${Math.abs(l.ruf)}`);
      return t.join(' · ');
    }
    function nimmAn(a) {
      z.auftraege[a.id] = { stand: 'offen', schritt: 0, zahl: 0 };
      for (const [art, n] of Object.entries(a.gibt || {})) nimm(art, n);
      z.verfolgt = a.id; hudAlt = null;
      melde(`Neuer Auftrag: ${a.titel}`, 'gut');
      K.ereignisse.melde('auftrag', { art: 'angenommen', id: a.id });
      K.speichere('auto');
    }
    function erledige(a, lohn = a.lohn, ende = null) {
      zs(a).stand = 'fertig';
      if (ende) z.enden[a.id] = ende;
      z.pf += lohn.pf || 0;
      for (const [art, n] of Object.entries(lohn.sachen || {})) nimm(art, n);
      melde(`Auftrag erledigt: ${a.titel}. ${lohnZeile(lohn)}`, 'gut', 7000);
      aendereRuf(lohn.ruf || 0);
      if (z.verfolgt === a.id) { const n = offene()[0]; z.verfolgt = n ? n.id : null; }
      hudAlt = null; blinke();
      K.ereignisse.melde('auftrag', { art: 'erledigt', id: a.id });
      K.speichere('auto');
    }
    function weiter(a) {
      const s = zs(a);
      s.schritt++; s.zahl = 0; hudAlt = null;
      if (s.schritt >= a.schritte.length) erledige(a);
      else { K.ereignisse.melde('auftrag', { art: 'schritt', id: a.id, schritt: s.schritt }); blinke(); }
    }
    function brichAb(id) {
      const a = nach[id];
      if (!a || stand(a) !== 'offen') return;
      // (Etappe M3: Die Hilfe eines anderen Bewohners bleibt verbraucht. Vorher ließ sich „Holz für die Esse“ annehmen,
      // Bertholds Scheite holen, abbrechen, verkaufen und von vorn beginnen: eine Schleife ohne Ende für Pfennige.)
      delete z.auftraege[id];
      for (const art of a.sachen || []) gib(art, hat(art));
      if (z.verfolgt === id) { const n = offene()[0]; z.verfolgt = n ? n.id : null; }
      hudAlt = null;
      melde(`Auftrag abgebrochen: ${a.titel}. Er lässt sich später wieder annehmen.`);
      // (Etappe M7: Wer einem aus dem Dorf zusagt und dann nicht hilft, verliert etwas Ruf)
      if (a.seite !== 'raeuber') aendereRuf(C.ruf.abbrechen || 0);
      K.speichere('auto');
    }
    // Ereignis der Welt (Eimer gefüllt, Beutel gefunden, Feuer gehütet, Pferd getränkt)
    function ereignis(name) {
      for (const a of offene()) { const s = schrittVon(a); if (s.art === 'ereignis' && s.warte === name) weiter(a); }
    }
    const wartetAuf = (name) => offene().some((a) => { const s = schrittVon(a); return s.art === 'ereignis' && s.warte === name; });

    // ------------------------------------------------------------------ Gespräch mit Auswahlfeld
    const blase = K.ui.hud.querySelector('#sprechblase');
    const feld = h('<div id="auswahl" class="versteckt"><div class="kopf"></div><div class="felder"></div></div>');
    K.ui.hud.appendChild(feld);
    const g = { b: null, wer: null, optionen: [], handel: false, x: null, y: null };
    // (im Gespräch stehen die Meldungen unten in der Mitte, damit sie das Auswahlfeld nicht verdecken)
    const meldungen = K.ui.meldungen;
    let anstehend = null;
    const nameVon = (wer) => (LEUTE[wer] ? `${LEUTE[wer].name}, ${LEUTE[wer].rolle}` : '');
    // Satz in der Sprechblase; lange Sätze bleiben länger stehen
    function sage(b, text) {
      K.bewohner.sage(b, text);
      const sek = klemme(text.length * C.gespraech.zeichenSek, K.CONFIG.bewohner.sprechSek, C.gespraech.hoechstSek);
      K.bewohner.sprech.rest = sek; b.haelt = sek; b.angesprochen = sek + 2;
    }
    function zeige(optionen, handel = false) {
      g.optionen = optionen; g.handel = handel;
      const touch = K.eingabe.zustand.geraet === 'touch';
      feld.querySelector('.kopf').textContent = nameVon(g.wer) + (handel ? ` · Sie haben ${pfText(z.pf)}` : '');
      const kasten = feld.querySelector('.felder');
      kasten.innerHTML = '';
      optionen.forEach((o, i) => {
        const k = h(`<button type="button" data-nr="${i}">${touch ? '' : `<span class="nr">${i + 1}</span>`}${esc(o.text)}</button>`);
        // (löst bei der Berührung aus: Ein Klick entsteht nicht, solange ein anderer Finger den Stick hält)
        k.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); waehle(i); });
        kasten.appendChild(k);
      });
      feld.classList.remove('versteckt'); blase.classList.add('gespraech'); meldungen.classList.add('unten');
      g.x = null;
      K.zeigeHinweis('gespraech');
    }
    function schliesse() {
      if (!g.b) return;
      g.b = null; g.wer = null; g.optionen = [];
      feld.classList.add('versteckt'); blase.classList.remove('gespraech'); meldungen.classList.remove('unten');
    }
    function waehle(i) {
      const o = g.optionen[i];
      if (!o || !g.b || K.spiel.pausiert) return false;
      o.tu();
      return true;
    }
    const zurueck = () => { const o = hauptOptionen(g.wer); if (o.length > 1) zeige(o); else schliesse(); };

    const fehltNoch = (a, s) => s.art === 'rede' && !!s.zaehlt && Object.entries(s.nimmt).some(([art, n]) => hat(art) + zs(a).zahl < n);
    function hauptOptionen(wer) {
      const o = [];
      for (const a of offene()) {
        const s = schrittVon(a);
        if (s.art === 'rede' && s.bei === wer) for (const w of s.wahl || [s]) o.push({ text: w.sage, tu: () => rede(a, s, w) });
        // (weitere Wege: Ein anderer Bewohner hilft, solange das Verlangte noch fehlt; Etappe M7: nur, wer im Dorf
        // nicht verrufen ist, bekommt Unterstützung)
        for (const hi of a.hilfen || []) if (hi.bei === wer && !z.hilfen[a.id] && stufeAb(C.ruf.auftraegeAb) && (hi.schritt === zs(a).schritt || fehltNoch(a, s))) o.push({ text: hi.sage, tu: () => hilf(a, hi) });
      }
      const neu = liste.find((a) => a.geber === wer && verfuegbar(a));
      if (neu) o.push({ text: neu.frage, tu: () => biete(neu) });
      if (HANDEL[wer]) o.push({ text: HANDEL[wer].frage, tu: () => handle(wer) });
      // (Etappe M7: Wer die Figur mag, gibt Hinweise und warnt; die Wache erst, wenn sie ihr vertraut; die Räuber nur
      // denen, die zu ihnen halten)
      const hw = hinweiseVon(wer);
      if (hw && o.length < 4) o.push({ text: TEXTE.neuigkeitFrage, tu: () => { sage(g.b, hw[(grussNr++) % hw.length]); zurueck(); } });
      // (Mega-Auftrag N3: weitere Gesprächsfelder aus den Daten, etwa Segen und Rat des Pfarrers)
      for (const x of GESPRAECHE[wer] || []) if (o.length < 6 && !stufeBis('verrufen')) o.push({ text: x.sage, tu: () => { const b = g.b; sage(b, x.antworten[(grussNr++) % x.antworten.length]); K.ereignisse.melde('gespraech', { wer, art: x.id }); zurueck(); } });
      const v = verfolgter(), vs = v && schrittVon(v);
      // (Etappe M8: Wer gesucht wird, ist nicht immer am selben Ort; die Nachbarn sagen, wo die Person gerade ist)
      const al = K.erweiterungen.alltag, wo = vs && vs.bei && al ? al.woIst(vs.bei) : null;
      if (vs && (vs.weg || wo) && vs.bei !== wer && o.length < 3) o.push({ text: TEXTE.wegFrage, tu: () => { sage(g.b, wo || vs.weg); zurueck(); } });
      o.push({ text: TEXTE.abschied, tu: schliesse });
      return o;
    }
    // Seite einer Person (Etappe M7): Räuber mögen die Verrufenen, das Dorf und die Wache die Rechtschaffenen
    const seiteVon = (wer) => (LEUTE[wer] && LEUTE[wer].seite) || 'dorf';
    const RA = () => K.CONFIG.raeuber || {};
    function hinweiseVon(wer) {
      const seite = seiteVon(wer);
      if (seite === 'raeuber') return stufeBis(RA().hinweiseBis || 'verrufen') ? TEXTE.raeuberHinweise : null;
      if (seite === 'wache') return stufeAb(RA().wacheHinweiseAb || 'hochgeachtet') ? TEXTE.wacheHinweise : null;
      return stufeAb(C.ruf.hinweiseAb) ? TEXTE.hinweise : null;
    }
    function biete(a) {
      if (a.seite === 'raeuber' ? !stufeBis(RA().auftraegeBis || 'zwielichtig') : !stufeAb(C.ruf.auftraegeAb)) { sage(g.b, a.seite === 'raeuber' ? TEXTE.raeuberMisstrauen : TEXTE.misstrauen); schliesse(); return; }
      sage(g.b, a.angebot);
      const ja = { text: TEXTE.annehmen, tu: () => { const b = g.b; nimmAn(a); sage(b, a.annahme); zurueck(); } };
      // (Etappe M7: Wer einem aus dem Dorf die Hilfe abschlägt, verliert etwas Ruf, einmal je Auftrag)
      const nein = { text: TEXTE.ablehnen, tu: () => {
        sage(g.b, TEXTE.schade); schliesse();
        if (a.seite !== 'raeuber' && !z.abgelehnt[a.id]) { z.abgelehnt[a.id] = true; aendereRuf(C.ruf.ablehnen || 0); }
      } };
      zeige([ja, { text: TEXTE.lohnFrage, tu: () => { sage(g.b, a.lohnText); zeige([ja, nein]); } }, nein]);
    }
    function rede(a, s, w) {
      for (const [art, n] of Object.entries(w.nimmt || {})) {
        if (hat(art) < n - (s.zaehlt ? zs(a).zahl : 0)) { sage(g.b, w.fehlt || s.fehlt || TEXTE.fehlt); return; }
      }
      for (const [art, n] of Object.entries(w.nimmt || {})) gib(art, n - (s.zaehlt ? zs(a).zahl : 0));
      sage(g.b, w.antwort);
      if (w.lohn) erledige(a, w.lohn, w.ende); else { if (w.ende) z.enden[a.id] = w.ende; weiter(a); }
      zurueck();
    }
    function hilf(a, hi) {
      z.hilfen[a.id] = true;
      for (const [art, n] of Object.entries(hi.gibt || {})) nimm(art, n);
      sage(g.b, hi.antwort);
      zurueck();
    }
    // Handel: Preise aus den Daten (src/daten/preise.js); im Dorf zahlt, wer geachtet ist, für Teureres einen Pfennig
    // weniger, wer zwielichtig ist, einen mehr (Etappe M7); bei den Räubern gelten ihre Preise
    let handelSeite = 'dorf';
    const preis = (p) => (handelSeite === 'raeuber' ? p : p > 1 && stufeAb(C.ruf.rabattAb) ? p - 1 : stufeBis(C.ruf.aufschlagBis) ? p + 1 : p);
    function handle(wer) {
      const H = HANDEL[wer];
      handelSeite = H.seite || 'dorf';
      if (handelSeite === 'raeuber' ? !stufeBis(RA().handelBis || 'zwielichtig') : !stufeAb(C.ruf.handelAb)) { sage(g.b, handelSeite === 'raeuber' ? TEXTE.raeuberKeinHandel : TEXTE.keinHandel); schliesse(); return; }
      sage(g.b, H.gruss);
      zeigeHandel(wer);
    }
    function zeigeHandel(wer) {
      const H = HANDEL[wer], o = [];
      for (const [art, p] of Object.entries(H.kauf)) if (SACHEN[art]) o.push({ text: `${SACHEN[art].name} kaufen (${pfText(preis(p))})`, tu: () => {
        if (z.pf < preis(p)) sage(g.b, TEXTE.zuTeuer);
        else { z.pf -= preis(p); nimm(art); sage(g.b, TEXTE.kaufDank); melde(`${SACHEN[art].name} gekauft. Sie haben noch ${pfText(z.pf)}.`, '', 3000); K.ereignisse.melde('handel', { art: 'kauf', sache: art, preis: preis(p) }); }
        zeigeHandel(wer);
      } });
      for (const [art, p] of Object.entries(H.verkauf)) if (SACHEN[art] && hat(art)) o.push({ text: `${SACHEN[art].name} verkaufen (${pfText(p)})`, tu: () => {
        gib(art); z.pf += p; sage(g.b, TEXTE.verkaufDank); melde(`${SACHEN[art].name} verkauft. Sie haben jetzt ${pfText(z.pf)}.`, '', 3000); K.ereignisse.melde('handel', { art: 'verkauf', sache: art, preis: p });
        zeigeHandel(wer);
      } });
      o.push({ text: TEXTE.genug, tu: zurueck });
      zeige(o, true);
    }
    // Nach dem „Ansprechen“: Gruß je nach Ruf, dann das Auswahlfeld (falls es etwas zu bereden gibt)
    // (Etappe M7: je nach Seite der Person und Ruf der Figur; Räuber und Wache grüßen immer selbst)
    const aus = (liste) => liste[grussNr++ % liste.length];
    function gruss(b) {
      const seite = seiteVon(b.id);
      if (seite === 'raeuber') {
        const G = TEXTE.raeuberGruss;
        return stufeBis(RA().geschenkBis || 'verhasst') ? aus(G.bruder) : stufeBis(RA().auftraegeBis || 'zwielichtig') ? aus(G.freund) : stufeAb(RA().verjagenAb || 'geachtet') ? aus(G.feind) : aus(G.neutral);
      }
      if (seite === 'wache') {
        const G = TEXTE.wacheGruss;
        return stufeBis(RA().wacheAusweisenBis || 'verrufen') ? aus(G.feind) : stufeBis(RA().wacheGewarntBis || 'zwielichtig') ? aus(G.gewarnt)
          : stufeAb(RA().wacheHinweiseAb || 'hochgeachtet') ? aus(G.verbuendet) : stufeAb(RA().wacheVertrautAb || 'vertraut') ? aus(G.vertraut) : aus(G.misstrauisch);
      }
      if (stufeBis('verhasst')) return aus(TEXTE.verhasst);
      if (stufeBis('zwielichtig')) return stufeBis('verrufen') || grussNr % 2 === 0 ? aus(TEXTE.knapp) : null;
      if (stufeAb('bekannt') && grussNr++ % 2 === 0) return TEXTE.freundlich[(grussNr >> 1) % TEXTE.freundlich.length];
      return null;
    }
    function beginne(b) {
      const satz = gruss(b);
      if (satz) sage(b, satz);
      schliesse();
      const o = hauptOptionen(b.id);
      if (o.length < 2) return;
      g.b = b; g.wer = b.id;
      zeige(o);
    }
    // (Kinder führen keine Gespräche über Aufträge, Etappe M3)
    // (Etappe M8: Wer schläft, redet nicht über Aufträge; die Erweiterung „alltag“ gibt eine kurze Antwort)
    K.ereignisse.an('gesprochen', (d) => { if (!d.kind && !(d.bewohner && d.bewohner.schlaeft)) anstehend = d.bewohner; });
    addEventListener('keydown', (e) => {
      if (e.repeat || (e.target instanceof HTMLElement && e.target.closest('textarea, input, select'))) return;
      const n = /^(?:Digit|Numpad)([1-5])$/.exec(e.code);
      if (n && g.b && K.spiel.laeuft && !K.spiel.pausiert) { if (waehle(Number(n[1]) - 1)) e.preventDefault(); return; }
      if (e.code === 'KeyJ' && K.spiel.laeuft) { e.preventDefault(); if (K.ui.seite === 'journal') K.aktion('weiter'); else if (!K.ui.menueOffen) oeffneJournal(); }
    });
    // Lage des Auswahlfelds: über der Sprechblase; fehlt dort der Platz, daneben. Stick und Tasten bleiben frei.
    const HINDERNISSE = ['#stick', '#k-springen', '#k-sprint', '#k-schleichen', '#k-pferd', '#k-aktion', '#hud-links', '#hud-rechts'].map((s) => K.ui.hud.querySelector(s)).filter(Boolean);
    function platziere(dt) {
      // (Ränder mit Sicherheitsabstand der Safe-Area; Etappe M2)
      const s = K.ui.sicherRand(), W = innerWidth - s.r, H = innerHeight - s.u, b = feld.offsetWidth, hh = feld.offsetHeight, rand = 10, oben = 64 + s.o, links = rand + s.l;
      const r = blase.classList.contains('versteckt') ? null : blase.getBoundingClientRect();
      let x = innerWidth / 2 - b / 2, y = innerHeight * 0.3 - hh / 2;
      if (r && r.width) {
        x = r.left + r.width / 2 - b / 2; y = r.top - hh - 8;
        if (y < oben) { y = r.top + r.height / 2 - hh / 2; x = r.right + 10; if (x + b > W - rand) x = r.left - b - 10; }
      }
      x = klemme(x, links, W - b - rand); y = klemme(y, oben, Math.max(oben, H - hh - rand));
      for (const el of HINDERNISSE) {
        const q = el.getBoundingClientRect();
        if (!q.width || x + b < q.left - 6 || x > q.right + 6 || y + hh < q.top - 6 || y > q.bottom + 6) continue;
        x = q.left + q.width / 2 < innerWidth / 2 ? q.right + 8 : q.left - b - 8;
      }
      x = klemme(x, links, W - b - rand);
      // (weich nachführen, damit das Feld unter dem Finger nicht springt)
      if (g.x === null) { g.x = x; g.y = y; } else { const k = 1 - Math.exp(-dt * 12); g.x += (x - g.x) * k; g.y += (y - g.y) * k; }
      feld.style.transform = `translate(${Math.round(g.x)}px, ${Math.round(g.y)}px)`;
    }

    // ------------------------------------------------------------------ Dinge in der Welt
    const material = new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true });
    const gruppe = new THREE.Group();
    gruppe.name = 'auftraege';
    K.szene.add(gruppe);
    function farbig(geo, hex) {
      const c = new THREE.Color(hex), n = geo.attributes.position.count, a = new Float32Array(n * 3);
      for (let i = 0; i < n; i++) { a[i * 3] = c.r; a[i * 3 + 1] = c.g; a[i * 3 + 2] = c.b; }
      geo.setAttribute('color', new THREE.BufferAttribute(a, 3));
      return geo.index ? geo.toNonIndexed() : geo;
    }
    function netz(teile, x, zz, dreh = 0) {
      const m = new THREE.Mesh(mergeGeometries(teile), material);
      m.position.set(x, gel.hoehe(x, zz), zz); m.rotation.y = dreh; m.castShadow = true;
      gruppe.add(m);
      return m;
    }
    // Bücken zu einem Punkt am Boden (wie beim Aufheben eines Gegenstands)
    function buecke(c, k, t) {
      const S = c.pose, m = c.masse(), r = c.rechts();
      S.y -= k * 0.42 * m.groesse * 0.56; S.x -= Math.sin(c.f.gier) * k * 0.1; S.z -= Math.cos(c.f.gier) * k * 0.1; S.neigung = k * 1.15;
      S.hand[r].set(t.x, t.y + 0.06, t.z); S.handGewicht[r] = k;
    }
    function bueckAblauf(c, nimmFn) {
      const k = c.phase === 'beginn' ? weich(c.t / 0.45) : 1 - weich(c.t / 0.36);
      if (c.phase === 'beginn' && c.t >= 0.45) { nimmFn(c.ziel); c.weiter('hoch'); }
      else if (c.phase === 'hoch' && c.t >= 0.36) return true;
      buecke(c, k, c.ziel);
      return false;
    }

    // --- Sammelstellen: Bruchholz am Waldrand, Fallobst unter den Apfelbäumen ---
    const stellen = [];
    const stelleFrei = (t) => (z.geholt[t.id] === undefined || z.geholt[t.id] < heute()) && (t.sache !== 'apfel' || K.jahr.werte.jahreszeit === 'herbst');
    K.interaktion.registriere('sammeln', {
      symbol: (t) => (t.sache === 'holzscheit' ? 'holz' : t.sache === 'apfel' ? 'apfel' : 'hand'),
      text: (t) => (stelleFrei(t) ? t.text : null), naehe: 0.5,
      ablauf: (c) => bueckAblauf(c, (t) => {
        z.geholt[t.id] = heute(); zeigeStelle(t, false); nimm(t.sache);
        melde(`${SACHEN[t.sache].name} aufgenommen.`, 'gut', 2500);
        K.ereignisse.melde('aufgehoben', { art: t.sache, id: t.id });
      }),
    });
    // (alle Stellen einer Art liegen als Instanzen in einem Netz: ein Zeichenaufruf je Art)
    const formen = {}, stellenNetze = {}, M4 = new THREE.Matrix4();
    // (Mega-Auftrag 8.4: eine verborgene Stelle liegt winzig unter ihrem Ort statt mit Größe 0 am Weltursprung)
    const leer = (t) => M4.makeScale(1e-3, 1e-3, 1e-3).setPosition(t.x, t.y - 2, t.z);
    function sammelstelle(id, sache, text, x, zz) {
      const t = K.interaktion.fuegeZielHinzu({ art: 'sammeln', id, sache, text, x, y: gel.hoehe(x, zz), z: zz, r: 1.3, dreh: (stellen.length * 1.7) % 6.28, nr: stellen.filter((q) => q.sache === sache).length, an: null });
      stellen.push(t);
      return t;
    }
    function baueStellen() {
      for (const sache of Object.keys(formen)) {
        const n = new THREE.InstancedMesh(formen[sache], material, Math.max(1, stellen.filter((q) => q.sache === sache).length));
        n.frustumCulled = false; n.castShadow = true; n.visible = false;
        gruppe.add(n); stellenNetze[sache] = n;
      }
    }
    function zeigeStelle(t, an) {
      if (t.an === an) return;
      t.an = an;
      const n = stellenNetze[t.sache];
      n.setMatrixAt(t.nr, an ? M4.makeRotationY(t.dreh).setPosition(t.x, t.y, t.z) : leer(t)); n.instanceMatrix.needsUpdate = true;
      n.visible = stellen.some((q) => q.sache === t.sache && q.an);
    }
    const ast = (l, r, x, y, zz, gier, neig, hex = 0x6b4f34) => farbig(new THREE.CylinderGeometry(r * 0.7, r, l, 5).rotateZ(Math.PI / 2 - neig).rotateY(gier).translate(x, y, zz), hex);
    // Bruchholz: Stellen auf Waldboden am Waldrand (fest nach der Geländeform, kein Zufall)
    (() => {
      const H = C.holz, gefunden = [];
      for (let r = 0; r <= H.bis && gefunden.length < H.stellen; r += 5) for (let i = 0; i < 24 && gefunden.length < H.stellen; i++) {
        const w = (i / 24) * Math.PI * 2 + r * 0.37, x = H.x + Math.sin(w) * r, zz = H.z + Math.cos(w) * r;
        if (gel.untergrund(x, zz) !== 'waldboden' || gel.wassertiefe(x, zz) > 0 || K.physik.blockiert(x, zz, gel.hoehe(x, zz), 0.8)) continue;
        if (gefunden.some((p) => hyp(p.x - x, p.z - zz) < H.abstand)) continue;
        gefunden.push({ x, z: zz });
        if (!r) break;
      }
      // (ein Haufen abgebrochener Äste, die Bruchstellen hell: so fällt er im Unterwuchs auf)
      const HOLZ = 0x8a6b48, HELL = 0xd2b78a;
      const bruch = (l, r, x, y, zz, gier, neig) => [ast(l, r, x, y, zz, gier, neig, HOLZ),
        farbig(new THREE.CylinderGeometry(r * 1.02, r * 1.02, 0.05, 5).translate(0, -l / 2, 0).rotateZ(Math.PI / 2 - neig).rotateY(gier).translate(x, y, zz), HELL)];
      formen.holzscheit = mergeGeometries([...bruch(1.3, 0.07, 0, 0.09, 0, 0.2, 0.04), ...bruch(1.0, 0.06, 0.1, 0.2, 0.12, 1.3, 0.14), ...bruch(1.15, 0.055, -0.15, 0.16, -0.18, 2.4, 0.08), ...bruch(0.8, 0.05, 0.2, 0.3, -0.05, 0.9, 0.3), ...bruch(0.9, 0.045, -0.05, 0.36, 0.1, 3.5, 0.22)]);
      gefunden.forEach((p, i) => sammelstelle(`holz${i}`, 'holzscheit', 'Bruchholz auflesen', p.x, p.z));
    })();
    // Apfelbäume am Dorfrand (Einzelbäume der Dorfdaten, gebaut vom Wald): Hier kommen nur die Früchte im Herbst und
    // das Fallobst darunter hinzu.
    const frucht = [];
    const baeume = (K.DORF.baeume || []).filter((b) => /^apfelbaum/.test(b.id)).map((p, nr) => {
      const o = rel(p.x, p.z), y = gel.hoehe(o.x, o.z), g = p.groesse / 0.5;
      for (let i = 0; i < 18; i++) { const w = i * 2.4 + nr, r = (0.75 + (i % 4) * 0.22) * g; frucht.push(farbig(new THREE.SphereGeometry(0.06, 5, 4).translate(o.x + Math.sin(w) * r, y + (1.75 + ((i * 7) % 10) * 0.1) * g, o.z + Math.cos(w) * r), i % 3 ? 0xb03a2a : 0xc8a03a)); }
      for (let i = 0; i < C.aepfelJeBaum; i++) { const w = nr * 2 + i * 2.2; sammelstelle(`apfel${nr}-${i}`, 'apfel', 'Äpfel auflesen', o.x + Math.sin(w) * 1.5, o.z + Math.cos(w) * 1.5); }
      return { x: o.x, z: o.z };
    });
    formen.apfel = mergeGeometries([[0, 0], [0.13, 0.05], [-0.07, 0.12], [0.04, -0.13]].map(([ax, az], j) => farbig(new THREE.SphereGeometry(0.06, 6, 4).translate(ax, 0.055, az), j === 1 ? 0xc8a03a : 0xb03a2a)));
    const fruechte = frucht.length ? new THREE.Mesh(mergeGeometries(frucht), material) : new THREE.Group();
    fruechte.visible = false; gruppe.add(fruechte);
    baueStellen();
    // Sichtbarkeit: Früchte nur im Herbst, Sammelstellen nur, solange dort etwas liegt; alles nur in der Nähe
    const nah = (o) => hyp(o.x - f.pos.x, o.z - f.pos.z) < C.sichtweite;
    function faerbeBaeume() {
      const an = K.jahr.werte.jahreszeit === 'herbst' && baeume.some(nah);
      if (fruechte.visible !== an) fruechte.visible = an;
      for (const t of stellen) zeigeStelle(t, stelleFrei(t) && nah(t));
    }

    // --- Der verlorene Beutel und die Fährte dorthin ---
    const F = C.faehrte;
    const fund = (() => {
      for (const l of F.laenge) {
        const x = F.x + F.richtung[0] * l, zz = F.z + F.richtung[1] * l;
        if (!K.physik.blockiert(x, zz, gel.hoehe(x, zz), 0.6) && gel.wassertiefe(x, zz) <= 0) return { x, z: zz, laenge: l };
      }
      return { x: F.x + F.richtung[0] * 8, z: F.z + F.richtung[1] * 8, laenge: 8 };
    })();
    const beutelNetz = netz([farbig(new THREE.SphereGeometry(0.1, 7, 5).scale(1, 0.8, 1).translate(0, 0.08, 0), 0x8a3f2c), farbig(new THREE.ConeGeometry(0.05, 0.08, 6).translate(0, 0.19, 0), 0x5a432e)], fund.x, fund.z);
    const beutelDa = () => wartetAuf('fund') && !hat('fundbeutel');
    const fundZiel = K.interaktion.fuegeZielHinzu({ art: 'fund', id: 'fundbeutel', x: fund.x, y: beutelNetz.position.y, z: fund.z, r: 1.4 });
    K.interaktion.registriere('fund', {
      symbol: 'tasche',
      text: () => (beutelDa() ? 'Beutel aufheben' : null), naehe: 0.5,
      ablauf: (c) => bueckAblauf(c, () => { nimm('fundbeutel'); melde(TEXTE.fund, 'gut'); ereignis('fund'); }),
    });
    // Tritte im weichen Boden vom Weg bis zum Beutel: Abdrücke über das Spurensystem (nach Regen werden sie neu gelegt),
    // dazu im Schlamm je Tritt eine dunkle Mulde mit stehendem Wasser, damit die Fährte auf dem strukturierten Boden
    // der höheren Grafikstufen zu erkennen ist.
    const trittStellen = (() => {
      const n = Math.floor(fund.laenge / F.schritt), qx = -F.richtung[1], qz = F.richtung[0], aus = [];
      for (let i = 0; i < n; i++) {
        const s = (i + 0.5) * F.schritt, bogen = Math.sin((s / fund.laenge) * Math.PI) * F.bogen, seite = i % 2 ? 1 : -1;
        const x = F.x + F.richtung[0] * s + qx * (bogen + seite * 0.09), zz = F.z + F.richtung[1] * s + qz * (bogen + seite * 0.09);
        aus.push({ x, z: zz, y: gel.hoehe(x, zz), seite, gier: Math.atan2(F.richtung[0], F.richtung[1]) + Math.cos((s / fund.laenge) * Math.PI) * 0.25 });
      }
      return aus;
    })();
    const mulden = (() => {
      const teile = [], g = { x: 0, z: 0 }, hoch = new THREE.Vector3(0, 1, 0), n = new THREE.Vector3(), kipp = new THREE.Quaternion(), m = new THREE.Matrix4(), dreh = new THREE.Quaternion(), eins = new THREE.Vector3(1, 1, 1);
      for (const t of trittStellen) {
        if (gel.untergrund(t.x, t.z) !== 'matsch') continue;
        gel.gefaelle(t.x, t.z, g); n.set(-g.x, 1, -g.z).normalize(); kipp.setFromUnitVectors(hoch, n);
        dreh.setFromAxisAngle(hoch, t.gier).premultiply(kipp);
        for (const [b, l, y, hex, vor] of [[0.075, 0.16, 0.018, 0x1d1711, 0], [0.04, 0.085, 0.026, 0x66717a, -0.04]]) {
          m.compose(new THREE.Vector3(t.x, t.y, t.z).addScaledVector(n, y), dreh, eins);
          teile.push(farbig(new THREE.CircleGeometry(1, 9).rotateX(-Math.PI / 2).scale(b, 1, l).translate(0, 0, vor).applyMatrix4(m), hex));
        }
      }
      if (!teile.length) return null;
      const netzM = new THREE.Mesh(mergeGeometries(teile), new THREE.MeshLambertMaterial({ vertexColors: true, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }));
      netzM.visible = false; gruppe.add(netzM);
      return netzM;
    })();
    let tritte = [];
    function legeFaehrte() {
      tritte = [];
      for (const t of trittStellen) {
        const e = K.spuren.melde({ art: 'fuss', x: t.x, y: t.y, z: t.z, gier: t.gier, seite: t.seite, untergrund: 'matsch', zeit: K.tageslauf.zustand.stunden });
        if (e) { e.staerke = 1; tritte.push(e); }
      }
    }
    function pflegeFaehrte() {
      if (!beutelDa() || hyp(f.pos.x - F.x, f.pos.z - F.z) > F.sichtAb) return;
      if (!tritte.length || tritte[0].staerke < 0.45 || !K.spuren.liste().includes(tritte[tritte.length - 1])) legeFaehrte();
    }

    // --- Feuerwache: nachts ein Scheit nachlegen und bis zum Morgen beim Feuer bleiben ---
    // (Standplatz an der Nordseite des Feuers: Die anderen drei Seiten belegen die Baumstämme zum Sitzen)
    const FW = C.feuerwache, feuerOrt = rel(C.feuerwache.feuer.x, C.feuerwache.feuer.z), wachOrt = rel(C.feuerwache.feuer.x, C.feuerwache.feuer.z - C.feuerwache.abstand);
    const nachts = () => { const u = uhrzeit(); return u >= FW.ab || u < FW.bis; };
    K.interaktion.fuegeZielHinzu({ art: 'feuerwache', id: 'feuerwache', x: feuerOrt.x, y: gel.hoehe(feuerOrt.x, feuerOrt.z), z: feuerOrt.z, r: 2.0, vorrang: 1.2 });
    K.interaktion.registriere('feuerwache', {
      symbol: 'feuer',
      text: () => (wartetAuf('feuerGehuetet') && nachts() ? 'Feuer hüten' : null),
      anker: () => ({ x: wachOrt.x, z: wachOrt.z, gier: 0 }),
      ablauf(c) {
        const S = c.pose, ziel = { x: feuerOrt.x, y: gel.hoehe(feuerOrt.x, feuerOrt.z) + 0.25, z: feuerOrt.z - 0.45 };
        if (c.phase === 'beginn') {
          if (!c.daten.gelegt && !hat('holzscheit')) { melde(TEXTE.wacheHolz, 'schlecht'); return true; }
          buecke(c, Math.sin(Math.PI * klemme(c.t / 1.1, 0, 1)) * 0.8, ziel);
          if (c.t >= 0.55 && !c.daten.gelegt) { c.daten.gelegt = true; gib('holzscheit'); }
          if (c.t >= 1.1) { K.tageslauf.warteBis(FW.morgen); c.daten.lief = false; c.weiter('wache'); }
          return false;
        }
        // Wache: in der Hocke am Feuer, bis der Zeitraffer endet (oder abgebrochen wird)
        S.y -= 0.42; S.neigung = 0.32;
        for (let i = 0; i < 2; i++) { S.hand[i].set(c.f.pos.x + Math.cos(c.f.gier) * c.seite(i) * 0.2 + Math.sin(c.f.gier) * 0.42, S.y + 0.02, c.f.pos.z - Math.sin(c.f.gier) * c.seite(i) * 0.2 + Math.cos(c.f.gier) * 0.42); S.handGewicht[i] = 0.8; }
        if (c.raffer) c.daten.lief = true;
        if (c.raffer || (!c.daten.lief && c.t < 1)) return false;
        const u = uhrzeit();
        if (u >= FW.bis && u < 12) { melde(TEXTE.wacheFertig, 'gut'); ereignis('feuerGehuetet'); } else melde(TEXTE.wacheFrueh);
        return true;
      },
    });

    // --- Der Hirte an der Furt: eine weitere Platzhalterfigur, ansprechbar wie die Dorfbewohner ---
    const hirte = (() => {
      let x = C.hirte.x; const zz = C.hirte.z;
      for (let i = 0; i < 12 && (gel.wassertiefe(x, zz) > 0 || K.physik.blockiert(x, zz, gel.hoehe(x, zz), 0.5)); i++) x -= 1.5;
      const m = K.bewohner.baueFigur({ frau: false, kleid: C.hirte.kleid, haar: C.hirte.haar, kopf: 'kapuze', bart: true });
      m.wurzel.add(new THREE.Mesh(farbig(new THREE.CylinderGeometry(0.02, 0.025, 1.75, 5).translate(0.3, 0.875, 0.24), 0x6b4f34), material));
      m.arme[1].rotation.x = -0.75;
      const b = { id: 'hirte', rolle: 'hirte', daten: { frau: false }, modell: m, pos: new THREE.Vector3(x, gel.hoehe(x, zz), zz), gier: -1.4, haelt: 0, angesprochen: 0, satz: 0, sichtbar: true };
      m.wurzel.position.copy(b.pos); m.wurzel.rotation.y = b.gier;
      gruppe.add(m.wurzel);
      K.interaktion.fuegeZielHinzu({ art: 'leute', id: 'hirte', x, y: b.pos.y, z: zz, r: 2.0, bewohner: b });
      return b;
    })();
    K.interaktion.registriere('leute', {
      symbol: 'sprechen',
      text: () => 'Ansprechen', naehe: 1.2,
      ablauf(c) { const b = c.ziel.bewohner; sage(b, TEXTE[b.rolle][b.satz++ % TEXTE[b.rolle].length]); anstehend = b; return true; },
    });

    // --- Eimer in der Hand (Auftrag „Wasser für den Kessel“) ---
    // (Etappe M3, Greifsystem: Der Bügel läuft längs durch die Faust, sein Scheitel liegt im Haltepunkt)
    const eimer = new THREE.Mesh(mergeGeometries([farbig(new THREE.CylinderGeometry(0.13, 0.1, 0.24, 9, 1, true).translate(0, -0.25, 0), 0x7a5a3a), farbig(new THREE.CircleGeometry(0.1, 9).rotateX(Math.PI / 2).translate(0, -0.37, 0), 0x5a432e),
      farbig(new THREE.TorusGeometry(0.13, 0.008, 4, 10, Math.PI).rotateY(Math.PI / 2).translate(0, -0.13, 0), 0x3a3a3e)]), new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true, side: THREE.DoubleSide }));
    const wasser = new THREE.Mesh(farbig(new THREE.CircleGeometry(0.118, 9).rotateX(-Math.PI / 2).translate(0, -0.16, 0), 0x5d7f8c), material);
    eimer.add(wasser); eimer.visible = false; eimer.castShadow = true;
    // Mega-Auftrag 6.1: Am Brunnen stellt die Figur ihren Eimer auf den Rand (beide Hände frei), füllt ihn dort und nimmt
    // ihn wieder auf. abgestellt: { x, y, z, gier } (y: Boden des Eimers) oder null
    let abgestellt = null;
    const qEimer = new THREE.Quaternion(), qSenk = new THREE.Quaternion(), OBEN_Y = new THREE.Vector3(0, 1, 0);
    if (K.interaktion && K.interaktion.setzeEimerHilfe) K.interaktion.setzeEimerHilfe({
      art: () => (hat('wassereimer') > 0 ? 'wassereimer' : hat('eimer') > 0 ? 'eimer' : null),
      stelleAb(x, y, z, gier) { abgestellt = { x, y, z, gier }; },
      fuelle() { if (hat('eimer') > 0) { gib('eimer'); nimm('wassereimer'); melde(TEXTE.eimerVoll, 'gut'); ereignis('eimerVoll'); return true; } return false; },
      nimmAuf() { abgestellt = null; },
      get abgestellt() { return abgestellt; },
      netz: eimer,
    });
    function verschuette() {
      gib('wassereimer'); nimm('eimer');
      const a = nach.wasser;
      if (a && stand(a) === 'offen') { zs(a).schritt = 0; hudAlt = null; }
      melde(TEXTE.verschuettet, 'schlecht', 6000);
    }

    // ------------------------------------------------------------------ Ereignisse des Spiels
    K.ereignisse.an('aufgehoben', (d) => {
      // Fremdes Eigentum: Dinge, die in Häusern und Truhen liegen
      const q = K.DORF.sachen.find((s) => s.id === d.id);
      if (!q || !q.haus) return;
      const zeuge = zeugeVon(f.pos.x, f.pos.y, f.pos.z);
      if (!zeuge) { z.unbemerkt++; return; }
      spaeter.push(() => sage(zeuge, TEXTE.zeuge[zeugeNr++ % TEXTE.zeuge.length]));
      melde(`${LEUTE[zeuge.id] ? LEUTE[zeuge.id].name : 'Jemand'} hat es gesehen. Ihr Ruf im Dorf leidet.`, 'schlecht', 6000);
      aendereRuf(C.ruf.diebstahl);
    });
    K.ereignisse.an('gereicht', (d) => {
      const b = d.bewohner;
      // Gehört der Gegenstand zu einem laufenden Auftrag, zählt er als Abgabe (Stück für Stück)
      for (const a of offene()) {
        const j = a.schritte.findIndex((s, i) => i >= zs(a).schritt && s.art === 'rede' && s.zaehlt && s.bei === b.id && s.nimmt[d.art]);
        if (j < 0 || a.schritte.slice(zs(a).schritt, j).some((s) => s.art !== 'besitz')) continue;
        const s = a.schritte[j], zahl = zs(a).zahl + 1;
        zs(a).schritt = j; zs(a).zahl = zahl; hudAlt = null;
        if (zahl >= s.nimmt[d.art]) spaeter.push(() => { sage(b, s.antwort); weiter(a); });
        return;
      }
      if (z.gaben.tag !== heute()) z.gaben = { tag: heute(), zahl: 0 };
      if (z.gaben.zahl >= C.ruf.gabenJeTag) return;
      z.gaben.zahl++;
      aendereRuf(C.ruf.gabe);
    });
    K.ereignisse.an('interaktion', (d) => {
      if (d.phase === 'start' && d.art === 'bett') {
        const haus = K.dorf.innen(d.ziel.x, d.ziel.z);
        if (haus && haus.id === 'leiterhaus' && !stufeAb(C.ruf.bettAb)) { K.interaktion.abbrechen(); melde(TEXTE.bett, 'schlecht', 6000); }
      } else if (d.phase === 'ende' && d.art === 'brunnen') {
        // (Mega-Auftrag 6.1: Der Ablauf füllt den Eimer beim Umgießen; abgebrochen nimmt die Figur ihn wieder auf)
        abgestellt = null;
        if (d.fertig && hat('eimer') && !K.interaktion.eimerHilfeAktiv) { gib('eimer'); nimm('wassereimer'); melde(TEXTE.eimerVoll, 'gut'); ereignis('eimerVoll'); }
      }
    });
    K.ereignisse.an('jahreszeit', faerbeBaeume);
    K.ereignisse.an('spiel', () => { tritte = []; faerbeBaeume(); });

    // ------------------------------------------------------------------ Anzeige des laufenden Ziels, Journal
    const anzeige = h('<div id="ziel" class="versteckt"><b></b><span class="text"></span><span class="richtung versteckt"><i>↑</i><em></em></span></div>');
    (K.ui.hud.querySelector('#hud-links') || K.ui.hud).appendChild(anzeige);
    anzeige.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); oeffneJournal(); });
    function blinke() { anzeige.classList.remove('neu'); void anzeige.offsetWidth; anzeige.classList.add('neu'); }
    K.ui.registriereEinstellung({ name: 'zielanzeige', standard: true, zeile: '<div class="zeile"><label for="e-zielanzeige">Laufendes Ziel im Spielbild anzeigen</label><input id="e-zielanzeige" type="checkbox"></div>' });
    K.ui.registriereEinstellung({ name: 'zielrichtung', standard: false, zeile: '<div class="zeile"><label for="e-zielrichtung">Richtung zum Ziel andeuten</label><input id="e-zielrichtung" type="checkbox"></div>' });
    const einst = (name, standard) => (K.einstellungen[name] === undefined ? standard : !!K.einstellungen[name]);
    K.ereignisse.an('einstellung', (d) => { if (d.name === 'zielanzeige' || d.name === 'zielrichtung') hudAlt = null; });
    // Ort eines Schritts für die Richtungsangabe (null: unbestimmt)
    function ortVon(kennung) {
      if (!kennung) return null;
      const b = kennung === 'hirte' ? hirte : K.bewohner.liste.find((q) => q.id === kennung);
      if (b) return b.pos;
      // (Etappe M7: Räuber in ihren Lagern, Häuser des Dorfs)
      const ra = K.erweiterungen.raeuber, r = ra && ra.lager.flatMap((L) => L.leute).find((q) => q.id === kennung);
      if (r) return r.heim;
      const geb = K.dorf.gebaeude.find((q) => q.id === kennung);
      if (geb) return { x: geb.wx, z: geb.wz };
      if (kennung === 'brunnen') return rel(3.5, 3);
      if (kennung === 'feuer1') return feuerOrt;
      if (kennung === 'trog') return rel(-12, 12.5);
      if (kennung === 'faehrte') return F;
      if (kennung === 'holz') { const frei = stellen.filter((t) => t.sache === 'holzscheit' && stelleFrei(t)); return frei.length ? frei.reduce((a, b) => (hyp(b.x - f.pos.x, b.z - f.pos.z) < hyp(a.x - f.pos.x, a.z - f.pos.z) ? b : a)) : null; }
      if (kennung === 'apfelbaum') return baeume.reduce((a, b) => (hyp(b.x - f.pos.x, b.z - f.pos.z) < hyp(a.x - f.pos.x, a.z - f.pos.z) ? b : a));
      return null;
    }
    const RICHTUNGEN = ['Süden', 'Südosten', 'Osten', 'Nordosten', 'Norden', 'Nordwesten', 'Westen', 'Südwesten'];
    const zTitel = anzeige.querySelector('b'), zText = anzeige.querySelector('.text'), zRichtung = anzeige.querySelector('.richtung'), zPfeil = zRichtung.querySelector('i'), zWeite = zRichtung.querySelector('em');
    let richtungAn = false, gradAlt = null, weiteAlt = null;
    function zeigeZiel() {
      const a = verfolgter(), an = !!a && einst('zielanzeige', true);
      const text = an ? `${a.titel}|${zielText(a)}` : '';
      if (text !== hudAlt) {
        hudAlt = text;
        anzeige.classList.toggle('versteckt', !an);
        if (an) { zTitel.textContent = a.titel; zText.textContent = zielText(a); }
      }
      const r = zRichtung, o = an && einst('zielrichtung', false) ? ortVon(schrittVon(a).ort) : null;
      if (richtungAn !== !!o) { richtungAn = !!o; r.classList.toggle('versteckt', !o); }
      if (!o) return;
      const dx = o.x - f.pos.x, dz = o.z - f.pos.z, d = hyp(dx, dz), gier = K.kam.zustand.gier;
      // (Pfeil im Verhältnis zur Blickrichtung der Kamera; dazu Himmelsrichtung und grobe Entfernung)
      const winkel = Math.atan2(-dx * Math.cos(gier) + dz * Math.sin(gier), dx * Math.sin(gier) + dz * Math.cos(gier));
      // (nur bei geänderter Anzeige schreiben: Die Funktion läuft in jedem Bild)
      const grad = Math.round((winkel * 180) / Math.PI);
      if (grad !== gradAlt) { gradAlt = grad; zPfeil.style.transform = `rotate(${grad}deg)`; }
      const weite = d < 12 ? 'ganz nah' : `${RICHTUNGEN[((Math.round(Math.atan2(dx, dz) / (Math.PI / 4)) % 8) + 8) % 8]}, etwa ${d < 100 ? Math.round(d / 10) * 10 : Math.round(d / 50) * 50} Schritt`;
      if (weite !== weiteAlt) { weiteAlt = weite; zWeite.textContent = weite; }
    }
    function oeffneJournal() {
      if (!K.spiel.laeuft) return;
      if (!K.ui.menueOffen) K.aktion('menue');
      if (K.ui.menueOffen) K.ui.zeigeMenue('journal');
    }
    // Was der Ruf gerade bewirkt (ein Satz für das Journal, Etappe M7)
    function rufErklaerung() {
      if (stufeBis('verhasst')) return TEXTE.rufWirkung.verhasst;
      if (stufeBis('verrufen')) return TEXTE.rufWirkung.verrufen;
      if (stufeBis('zwielichtig')) return TEXTE.rufWirkung.zwielichtig;
      if (stufeBis('fremd')) return TEXTE.rufWirkung.fremd;
      if (stufeBis('bekannt')) return TEXTE.rufWirkung.bekannt;
      if (stufeBis('geachtet')) return TEXTE.rufWirkung.geachtet;
      return stufeBis('vertraut') ? TEXTE.rufWirkung.vertraut : TEXTE.rufWirkung.hochgeachtet;
    }
    K.ui.registriereSeite('journal', {
      titel: 'Journal', hauptmenue: 'Journal (Aufträge, Ruf, Pfennige)',
      baue() {
        const off = offene(), fertig = liste.filter((a) => stand(a) === 'fertig'), v = verfolgter();
        const geber = (a) => `für ${LEUTE[a.geber].name} (${LEUTE[a.geber].rolle})`;
        return `<div class="journal"><h2>Journal</h2>
          <p class="summe" id="j-summe">Ruf im Dorf: <b>${rufStufe().name}</b> (${rufZahl()}) · <b>${pfText(z.pf)}</b>${z.satt > 0 ? ` · gestärkt (noch ${Math.ceil(z.satt / 60)} min)` : ''}</p>
          <div class="rufleiste" id="j-rufleiste" title="Ruf von −10 bis +10"><span class="minus">Räuberseite</span><i style="left:${((z.ruf - C.ruf.min) / (C.ruf.max - C.ruf.min) * 100).toFixed(1)}%"></i><span class="plus">Seite des Gesetzes</span></div>
          <p class="klein">${esc(rufErklaerung())}</p>
          <h3>Offene Aufträge</h3>
          ${off.length ? off.map((a) => `<div class="auftrag${v === a ? ' verfolgt' : ''}" data-auftrag="${a.id}"><b>${esc(a.titel)}</b> <small>${esc(geber(a))}</small>
            <p>${esc(zielText(a))}</p>
            <div class="knoepfe">${v === a ? '<button type="button" disabled>Wird im Spielbild angezeigt</button>' : `<button data-a="auftragVerfolgen" data-w="${a.id}" type="button">Im Spielbild anzeigen</button>`}<button data-a="auftragAbbrechen" data-w="${a.id}" type="button">Abbrechen</button></div></div>`).join('')
    : '<p class="klein">Kein laufender Auftrag. Die Leute im Dorf haben oft etwas zu tun: ansprechen und nachfragen.</p>'}
          <h3>Erledigt</h3>
          ${fertig.length ? `<ul>${fertig.map((a) => `<li>${esc(a.titel)} <small>${esc(geber(a))}${z.enden[a.id] ? ` · ${esc(z.enden[a.id])}` : ''}</small></li>`).join('')}</ul>` : '<p class="klein">Noch nichts.</p>'}
          <p class="klein">Brot und Äpfel lassen sich im Inventar essen: Die Ausdauer erholt sich danach eine Weile schneller.</p>
          <div class="knoepfe"><button data-s="haupt" type="button">Zurück</button></div></div>`;
      },
    });

    faerbeBaeume();
    // Gespräch von außen (Etappe M7: Wegzoll der Räuber, Wache): Satz der Person, dann eigene Antworten
    // (optionen: [{ text, tu }]; nach der Wahl endet das Gespräch, außer tu gibt true zurück)
    function frage(b, satz, optionen) {
      schliesse(); sage(b, satz);
      g.b = b; g.wer = b.id;
      zeige(optionen.map((o) => ({ text: o.text, tu: () => { if (!o.tu()) schliesse(); } })));
    }
    return {
      get zustand() { return z; }, gespraech: g, feld, waehle, rufStufe, stufeAb, stufeBis, rufZahl, zeugeVon, aendereRuf, ereignis, hirte, fund, stellen, baeume, liste, mulden, fruechte, frage, sage, schliesse,
      // Hirte (und weitere Leute) ansprechen, auch vom Pferd aus (Etappe M3)
      sprichLeute(b) { sage(b, TEXTE[b.rolle][b.satz++ % TEXTE[b.rolle].length]); anstehend = b; },
      schritt(dt, lage) {
        // (Mega-Auftrag 6.1: Der Eimer zieht an der rechten Hand; der Körper gleicht aus, src/figur/beine.js)
        const traegtEimer = hat('wassereimer') > 0 || hat('eimer') > 0;
        K.f.last = traegtEimer && !abgestellt ? { arm: 'rechts', kg: hat('wassereimer') > 0 ? SACHEN.wassereimer.kg : SACHEN.eimer.kg } : null;
        while (spaeter.length) spaeter.shift()();
        if (anstehend) { const b = anstehend; anstehend = null; beginne(b); }
        // Gespräch: Der Bewohner bleibt zugewandt, die Sprechblase bleibt stehen; wer weggeht, beendet es
        if (g.b) {
          const sp = K.bewohner.sprech, b = g.b;
          // (Etappe M3: Vom Pferd aus angesprochen, bleibt das Gespräch offen, solange das Pferd langsam und nah bleibt)
          const VP = K.CONFIG.vompferd, weit = lage.reitet ? VP.gespraechWeite : C.gespraech.weite;
          if ((lage.reitet && K.pferd.zustand.tempo > VP.gespraechTempo) || hyp(f.pos.x - b.pos.x, f.pos.z - b.pos.z) > weit || (sp.bewohner && sp.bewohner !== b)) schliesse();
          else { b.haelt = Math.max(b.haelt, 0.5); if (sp.bewohner === b) sp.rest = Math.max(sp.rest, 0.5); }
        }
        // Essen: Die Ausdauer kehrt schneller zurück
        if (z.satt > 0) {
          z.satt = Math.max(0, z.satt - dt);
          const a = f.ausdauer;
          if (a > letzteAusdauer && a < f.ausdauerMax) f.ausdauer = Math.min(f.ausdauerMax, a + (a - letzteAusdauer) * (C.satt.faktor - 1));
        }
        letzteAusdauer = f.ausdauer;
        // Der volle Eimer verträgt kein Rennen, kein Springen und kein Schwimmen
        if (hat('wassereimer') && (f.sprintet || f.geschw.y > C.wasser.sprungAb || f.schwimmt || (lage.reitet && K.pferd.zustand.tempo > C.wasser.pferdTempo))) verschuette();
        // Tränken: Das Pferd säuft von selbst am Wasser; an der Tränke im Dorf ebenso
        if (wartetAuf('pferdTrinkt') && !reitet()) {
          const v = K.pferd.verhalten.zustand, t = rel(C.trog.x, C.trog.z);
          if (!v.traenke && hyp(v.mitte.x - t.x, v.mitte.z - t.z) < v.radius - 2.5) v.traenke = t;
          trinkt = v.art === 'trinken' ? trinkt + dt : 0;
          if (trinkt >= C.pferdTrinktSek) { trinkt = 0; melde(TEXTE.pferdTrinkt, 'gut'); ereignis('pferdTrinkt'); }
        }
        uhr -= dt;
        if (uhr > 0) return;
        uhr = 0.25;
        for (const a of offene()) { const s = schrittVon(a); if (s.art === 'besitz' && hat(s.sache) + zs(a).zahl >= s.zahl) { zs(a).schritt++; hudAlt = null; blinke(); } }
        faerbeBaeume();
        fundZiel.aktiv = beutelDa(); beutelNetz.visible = fundZiel.aktiv && nah(fund); if (mulden) mulden.visible = beutelNetz.visible;
        pflegeFaehrte();
      },
      bild(dt, lage) {
        const an = lage.aktiv && !lage.pausiert;
        if (g.b) { feld.classList.toggle('versteckt', !an); if (an) platziere(dt); }
        if (an) zeigeZiel();
        // Der Hirte wendet sich der Figur zu, wenn sie nahe kommt
        const m = hirte.modell.wurzel, dx = f.pos.x - hirte.pos.x, dz = f.pos.z - hirte.pos.z, d = hyp(dx, dz);
        m.visible = d < C.hirte.sichtweite;
        if (m.visible && d < 5) { let w = Math.atan2(dx, dz) - m.rotation.y; w = Math.atan2(Math.sin(w), Math.cos(w)); m.rotation.y += w * Math.min(1, dt * 4); }
        // Eimer in der rechten Hand
        const traegt = hat('wassereimer') > 0 || hat('eimer') > 0, hand = K.figur && K.figur.hand;
        if (abgestellt && traegt) {
          // (abgestellt: steht mit dem Boden auf dem Punkt; der Ursprung des Netzes ist der Scheitel des Bügels)
          if (eimer.parent !== K.szene) K.szene.add(eimer);
          eimer.position.set(abgestellt.x, abgestellt.y + 0.37, abgestellt.z); eimer.rotation.set(0, abgestellt.gier, 0);
        } else {
          if (hand && eimer.parent !== hand && traegt) { hand.add(eimer); eimer.position.set(0, 0, 0); eimer.rotation.set(0, 0, 0); }
          if (traegt) K.figur.greifeMit('rechts', 'faust', { d: 0.016 });   // (Etappe F3: Bügel des Eimers)
          // (Mega-Auftrag 6.1: Der Eimer hängt am Bügel senkrecht, in Blickrichtung, wie die Hand auch schwingt)
          if (traegt && hand && eimer.parent === hand) {
            hand.updateWorldMatrix(true, false); hand.getWorldQuaternion(qEimer);
            eimer.quaternion.copy(qEimer.invert()).multiply(qSenk.setFromAxisAngle(OBEN_Y, K.figur.wurzel.rotation.y));
          }
        }
        if (eimer.visible !== traegt) eimer.visible = traegt;
        if (traegt) wasser.visible = hat('wassereimer') > 0;
      },
      neu() { z = frisch(); schliesse(); tritte = []; hudAlt = null; faerbeBaeume(); },
      // (v 2 seit Etappe M7: Ruf auf der Skala −10 … +10)
      lies: () => ({ v: 2, pf: z.pf, ruf: z.ruf, auftraege: z.auftraege, verfolgt: z.verfolgt, satt: Math.round(z.satt), gaben: z.gaben, geholt: z.geholt, hilfen: z.hilfen, enden: z.enden, abgelehnt: z.abgelehnt }),
      wende(d) {
        z = frisch(); schliesse(); tritte = []; hudAlt = null;
        if (d && (d.v === 1 || d.v === 2)) {
          // (Spielstand-Umrechnung, Etappe M7: Bis Version 0.10 lief der Ruf von −20 bis +40; negative Werte werden
          // halbiert, positive geviertelt, damit die Stufen ungefähr erhalten bleiben)
          const r = Number(d.ruf) || 0;
          z.pf = klemme(Math.floor(Number(d.pf)) || 0, 0, 99999); z.ruf = klemme(d.v === 1 ? (r < 0 ? r / 2 : r / 4) : r, C.ruf.min, C.ruf.max);
          for (const [id, q] of Object.entries(d.auftraege || {})) {
            const a = nach[id];
            if (!a || !q || (q.stand !== 'offen' && q.stand !== 'fertig')) continue;
            z.auftraege[id] = { stand: q.stand, schritt: klemme(Math.floor(Number(q.schritt)) || 0, 0, a.schritte.length - (q.stand === 'offen' ? 1 : 0)), zahl: Math.max(0, Math.floor(Number(q.zahl)) || 0) };
          }
          z.verfolgt = typeof d.verfolgt === 'string' && nach[d.verfolgt] ? d.verfolgt : null;
          z.satt = klemme(Number(d.satt) || 0, 0, C.satt.hoechstSek);
          if (d.gaben && Number.isFinite(d.gaben.tag)) z.gaben = { tag: d.gaben.tag, zahl: Math.max(0, Number(d.gaben.zahl) || 0) };
          for (const [id, tag] of Object.entries(d.geholt || {})) if (Number.isFinite(tag)) z.geholt[id] = tag;
          for (const id of Object.keys(d.hilfen || {})) if (nach[id]) z.hilfen[id] = true;
          for (const [id, t] of Object.entries(d.enden || {})) if (nach[id]) z.enden[id] = String(t).slice(0, 60);
          for (const id of Object.keys(d.abgelehnt || {})) if (nach[id]) z.abgelehnt[id] = true;
        }
        faerbeBaeume();
      },
      aktion(name, wert) {
        if (name === 'journal') { oeffneJournal(); return true; }
        if (name === 'auftragVerfolgen') { if (nach[wert] && stand(nach[wert]) === 'offen') { z.verfolgt = wert; hudAlt = null; } K.ui.zeigeMenue('journal'); return true; }
        if (name === 'auftragAbbrechen') { brichAb(wert); K.ui.zeigeMenue('journal'); return true; }
        if (name === 'essen') {
          const art = String(wert);
          if (!SACHEN[art] || !SACHEN[art].essbar || !hat(art)) return true;
          gib(art);
          z.satt = Math.min(C.satt.hoechstSek, z.satt + (C.satt.sekunden[art] || 120));
          melde(`${SACHEN[art].name} gegessen. Die Ausdauer erholt sich eine Weile schneller.`, 'gut');
          K.ereignisse.melde('gegessen', { art });
          K.ui.aktualisiereInventar(); K.speichere('auto');
          return true;
        }
        return false;
      },
    };
  },
};
