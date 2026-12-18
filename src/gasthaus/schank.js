// Bestellen, Bezahlen, Trinken und Essen am Schanktisch (Nebenzweig gasthaus, Etappe G2).
// Ein Ziel vor dem Schanktisch: „Bestellen“ öffnet ein Auswahlfeld mit den Waren des Wirts (gasthaus-waren.js, Aufbau
// wie HANDEL in src/daten/auftraege.js). Bezahlt wird mit den Pfennigen der Erweiterung „auftraege“ (im Spiel), sonst
// mit einer eigenen Börse (Vorschau); dazu das Ereignis „handel“ wie beim Handel im Dorf. Der Wirt (oder für den
// Eintopf die Magd) holt und stellt das Bestellte auf den Schanktisch (ablaeufe.js); dann heißt das Ziel „Trinken“
// bzw. „Essen“: Die Figur nimmt das Gefäß mit der rechten Hand, führt es zum Mund, trinkt und setzt es ab.
// Zweck: Ein Getränk bestellen und trinken ist die kleine Belohnung des Gasthauses; Essen hilft beim Erholen.
import * as THREE from 'three';
import { hebeEllbogen } from './figuren.js';
import { hyp } from './mathe.js';
import { HALTEN } from '../figur/handgegenstaende.js';

const weich = (t) => { t = Math.max(0, Math.min(1, t)); return t * t * (3 - 2 * t); };
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const pfText = (n) => `${n} ${Math.abs(n) === 1 ? 'Pfennig' : 'Pfennige'}`;

const STIL = `
#gasthaus-auswahl { position: absolute; left: 50%; bottom: calc(env(safe-area-inset-bottom, 0px) + 150px); transform: translateX(-50%);
  min-width: 260px; max-width: min(92vw, 520px); background: rgba(28, 22, 16, 0.9); color: #f2e8d6; border: 1px solid rgba(220, 190, 140, 0.45);
  border-radius: 12px; padding: 10px 12px 12px; font: 16px/1.35 system-ui, -apple-system, "Segoe UI", sans-serif; z-index: 30; touch-action: none; user-select: none; -webkit-user-select: none; }
#gasthaus-auswahl.versteckt { display: none; }
#gasthaus-auswahl .kopf { font-size: 14px; opacity: 0.85; margin: 0 2px 8px; }
#gasthaus-auswahl .felder { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 8px; }
#gasthaus-auswahl button { min-height: 48px; padding: 8px 10px; border-radius: 10px; border: 1px solid rgba(220, 190, 140, 0.5); background: rgba(70, 52, 34, 0.95);
  color: #f6ecd8; font: inherit; text-align: left; touch-action: none; }
#gasthaus-auswahl button .preis { display: block; font-size: 13px; opacity: 0.8; }
#gasthaus-auswahl button.nichts { grid-column: 1 / -1; text-align: center; background: rgba(50, 40, 30, 0.95); }
#gasthaus-auswahl button.zu-teuer { opacity: 0.5; }
#gasthaus-auswahl .nr { display: inline-block; min-width: 1.3em; opacity: 0.6; }
`;

// teile: { K, haus, D, C (CONFIG.gasthaus.schank), dinge, ablaeufe, ton, WAREN, HANDEL, SAETZE, melde }
export function erzeugeSchank({ K, haus, D, C, dinge, ablaeufe, ton, WAREN, HANDEL, SAETZE, melde }) {
  const O = D.orte, f = K.f;
  const V = () => new THREE.Vector3();
  const z = { auftrag: null, bereit: null, pf: C.eigenePfennige, offen: false, wahl: null, getrunken: 0, gegessen: 0, ellbogen: 0, ellbogenSoll: 0 };

  // --- Geld: Pfennige der Erweiterung „auftraege“, sonst eigene Börse ---
  const auftraege = () => (K.erweiterungen && K.erweiterungen.auftraege) || null;
  const pf = () => { const a = auftraege(); return a && a.zustand ? a.zustand.pf : z.pf; };
  function zahle(n) { const a = auftraege(); if (a && a.zustand) a.zustand.pf -= n; else z.pf -= n; }
  const meldung = (text, art = '', dauer = 3500) => { if (K.ui && K.ui.meldung) K.ui.meldung(text, art, dauer); };

  // --- Auswahlfeld ---
  let feld = null;
  function baueFeld() {
    if (feld) return feld;
    if (!document.getElementById('gasthaus-stil')) { const s = document.createElement('style'); s.id = 'gasthaus-stil'; s.textContent = STIL; document.head.appendChild(s); }
    feld = document.createElement('div');
    feld.id = 'gasthaus-auswahl'; feld.className = 'versteckt';
    feld.innerHTML = '<div class="kopf"></div><div class="felder"></div>';
    (K.ui && K.ui.hud ? K.ui.hud : document.body).appendChild(feld);
    return feld;
  }
  const touch = () => (K.eingabe && K.eingabe.zustand ? K.eingabe.zustand.geraet === 'touch' : matchMedia('(pointer: coarse)').matches);
  function oeffne() {
    const el = baueFeld(), kasten = el.querySelector('.felder');
    el.querySelector('.kopf').textContent = `Wirt · Sie haben ${pfText(pf())}`;
    kasten.innerHTML = '';
    const optionen = Object.entries(HANDEL.kauf).map(([art, preis]) => ({ art, preis, text: WAREN[art].name }));
    optionen.push({ art: null, text: 'Nichts, danke.' });
    optionen.forEach((o, i) => {
      const b = document.createElement('button');
      b.type = 'button';
      if (!o.art) b.className = 'nichts'; else if (o.preis > pf()) b.className = 'zu-teuer';
      b.innerHTML = `${touch() ? '' : `<span class="nr">${i + 1}</span>`}${esc(o.text)}${o.art ? `<span class="preis">${pfText(o.preis)}</span>` : ''}`;
      // (löst bei der Berührung aus: Ein Klick entsteht nicht, solange ein anderer Finger den Stick hält)
      b.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); waehle(o); });
      kasten.appendChild(b);
    });
    el.classList.remove('versteckt');
    z.offen = true; z.optionen = optionen;
  }
  function schliesse() { if (feld) feld.classList.add('versteckt'); z.offen = false; }
  addEventListener('keydown', (e) => {
    if (!z.offen || e.repeat) return;
    const n = Number(e.key);
    if (n >= 1 && n <= z.optionen.length) { e.preventDefault(); waehle(z.optionen[n - 1]); }
    else if (e.key === 'Escape') { e.preventDefault(); waehle({ art: null }); }
  });

  // Auswahl: bezahlen und beim Wirt bestellen
  function waehle(o) {
    if (!z.offen) return;
    schliesse();
    z.wahl = o;
    const wirt = ablaeufe.wirt;
    if (!o.art) { ablaeufe.sage(wirt, SAETZE.wirt.nichts); return; }
    if (pf() < o.preis) { ablaeufe.sage(wirt, SAETZE.wirt.zuTeuer); meldung(`Dafür reicht Ihr Geld nicht (${pfText(pf())}).`, 'schlecht'); return; }
    zahle(o.preis);
    ton.spiele('gh_muenze', haus.punkt(O.ausgabe.x, 1.02, O.ausgabe.z + 0.25), 0.7);
    ton.spiele('gh_muenze', haus.punkt(O.ausgabe.x, 1.02, O.ausgabe.z + 0.25), 0.5, 0.12, 1.08);
    const w = WAREN[o.art];
    ablaeufe.sage(wirt, w.satz);
    meldung(`${w.name} bestellt. Sie haben noch ${pfText(pf())}.`, '', 3000);
    melde('bestellt', { ware: o.art, preis: o.preis });
    melde('bezahlt', { ware: o.art, preis: o.preis, rest: pf() });
    // wie beim Handel im Dorf (Erweiterung „auftraege“): Ereignis „handel“
    K.ereignisse.melde('handel', { art: 'kauf', sache: o.art, preis: o.preis, wer: 'wirt' });
    gibAuf(o.art, o.preis);
  }
  // Bestellung an Wirt bzw. Magd weitergeben (auch nach dem Laden eines Spielstands, dann ohne zu bezahlen)
  function gibAuf(ware, preis = 0) {
    const w = WAREN[ware];
    const a = ablaeufe.bestelle(ware, (ding, speise) => {
      // (verworfen, etwa durch Laden oder neues Spiel: Das Gefäß kommt gleich wieder an seinen Platz)
      if (a.verworfen) { if (ding) ablaeufe.raeumeSofort(ding); return; }
      z.auftrag = null;
      // (kein Gefäß frei: Das Geld kommt zurück)
      if (!ding) { if (preis) { zahle(-preis); meldung(`Der Wirt hat kein Gefäß frei und gibt ${pfText(preis)} zurück.`); } return; }
      z.bereit = { ware, w, ding, speise }; melde('serviert', { ware });
    });
    z.auftrag = a;
  }

  // --- Ziel am Schanktisch und Ablauf ---
  const stand = haus.welt(O.gastStand.x, O.gastStand.z);
  const ziel = { art: 'gasthaus-schank', id: 'gasthaus-schank', x: stand.x, y: haus.y0, z: stand.z, r: 1.35, vorrang: 0.35 };
  // Hand der Spielfigur (rechts) als Halter für Dinge. Haltepunkt ist das Ende des Unterarms, auf das die Armrechnung
  // des Spiels die Hand stellt (0,165 × Körpergröße unter dem Ellbogen, src/figur/beine.js). K.figur.hand liegt seit
  // Etappe M3 in der Mitte der Faust, gut 2 cm daneben; die Gefäße sind auf den Endpunkt und die offene Hand abgestimmt.
  const handPunkt = (aus) => { const F = K.figur, e = F.armRechts.ellbogen; e.updateWorldMatrix(true, false); return e.localToWorld(aus.set(0, -0.165 * F.masse.groesse, 0)); };
  // (Löffel, Mega-Auftrag 3.6: im Rahmen der Faust, der Stiel zwischen Daumen und Fingern; Haltedaten aus HALTEN)
  const LOEF = HALTEN.loeffel;
  const halter = { welt: handPunkt, gier: () => f.gier, seite: 1, spieler: true, rahmen: () => K.figur.hand, griffAuf: (d) => (d.art === 'loeffel' ? LOEF.stiel.griff : null), richtung: () => LOEF.stiel.richtung || 1 };
  // Mitte der Schale (Welt) bei der jetzigen Lage der Hand (bei Richtung −1 um die Achse y der Hand gewendet)
  const schaleJetzt = (aus) => { const S = LOEF.stiel, r = S.richtung || 1; return K.figur.hand.localToWorld(aus.set(S.schale[0] * r, S.schale[1], (S.schale[2] - S.griff) * r)); };
  // Punkt knapp vor dem Mund (Test: Schale 5 mm davor)
  const vorMund = (aus) => { const H = K.figur.masse.groesse; return K.figur.kopf.localToWorld(aus.set(0, -0.031 * H, 0.06 * H + 0.005)); };
  const mund = (aus) => { const H = K.figur.masse.groesse; return K.figur.kopf.localToWorld(aus.set(0, -0.031 * H, 0.06 * H)); };
  const vh = V(), vm = V(), vz = V();
  // Gegenstand der Tasche in der rechten Hand (Erweiterung „tasche“ des Spiels, seit Etappe M1): Für die Dauer des
  // Ablaufs steckt die Figur ihn weg (wie beim Trinken am Wasser) und nimmt ihn danach wieder in die Hand.
  const tasche = () => (K.erweiterungen && K.erweiterungen.tasche && K.erweiterungen.tasche.zustand) || null;
  function handFrei(d) { const t = tasche(); if (t && t.hand) { d.handVorher = t.hand; t.hand = null; } }
  function handZurueck(d) { const t = tasche(); if (t && d && d.handVorher && !t.hand) t.hand = d.handVorher; }
  K.interaktion.registriere('gasthaus-schank', {
    text() {
      if (z.bereit) return z.bereit.w.art === 'trank' ? `${z.bereit.w.name} trinken` : `${z.bereit.w.name} essen`;
      if (z.auftrag) return null;
      return 'Bestellen';
    },
    // Symbol des Aktionsknopfs (seit Etappe M1; ältere Stände übergehen es)
    symbol: () => (z.bereit ? (z.bereit.w.art === 'trank' ? 'becher' : 'essen') : 'sprechen'),
    anker() { const w = haus.welt(O.gastStand.x, O.gastStand.z); return { x: w.x, z: w.z, gier: O.gastStand.gier + haus.dreh }; },
    ablauf(c) {
      const S = c.pose, r = c.rechts(), d = c.daten;
      // Hände leicht auf der Kante des Schanktischs
      const kante = (i, k) => { const s = c.seite(i), w = haus.punkt(O.gastStand.x - s * 0.2, D.schanktisch.h + 0.025, D.schanktisch.z + D.schanktisch.t / 2 - 0.06); S.hand[i].copy(w); S.handGewicht[i] = k; };
      if (c.phase === 'beginn') {
        d.modus = z.bereit ? (z.bereit.w.gefaess === 'schale' ? 'loeffeln' : z.bereit.w.art === 'trank' ? 'trinken' : 'beissen') : 'bestellen';
        handFrei(d);
        if (d.modus === 'bestellen') { oeffne(); melde('amSchank', {}); }
        c.weiter(d.modus === 'bestellen' ? 'waehlt' : 'greifen');
        return false;
      }
      if (d.modus === 'bestellen') {
        const k = weich(c.t / 0.5);
        for (let i = 0; i < 2; i++) kante(i, k * 0.85);
        S.neigung = 0.12 * k;
        // fertig, wenn gewählt; abbrechen mit dem Stick oder nach langer Zeit
        if (!z.offen || c.t > 40 || (c.t > 0.6 && hyp(c.stick.x, c.stick.y) > 0.5)) { if (z.offen) { schliesse(); } return true; }
        return false;
      }
      return iss(c, S, r, d);
    },
    ende(c, abgebrochen) {
      if (z.offen) schliesse();
      if (abgebrochen) legeZurueck(c.daten || {}, c.phase);
      handZurueck(c.daten);
    },
  });
  K.interaktion.fuegeZielHinzu(ziel);

  // --- Trinken und Essen (Hand, Gefäß und Mund stimmen überein) ---
  // Ellbogen beim Führen zum Mund seitlich anheben (siehe figuren.js, hebeEllbogen); in nachPose angewandt
  const ELLBOGEN = { heben: 1, trinken: 1, beissen: 1, kauen: 1, schoepfen: 0.4, senken: 0.6 };
  function iss(c, S, r, d) {
    z.ellbogenSoll = (ELLBOGEN[c.phase] || 0) * C.ellbogen;
    const erg = iss_(c, S, r, d);
    if (erg) z.ellbogenSoll = 0;
    if (S.handGewicht[r] > 0.99) { if (!z.handZiel) z.handZiel = V(); z.handZiel.copy(S.hand[r]); } else z.handZiel = null;
    return erg;
  }
  function iss_(c, S, r, d) {
    const b = z.bereit, ding = b.ding, D_ = C.dauer;
    const gier = f.gier;
    if (d.modus === 'trinken') {
      const rand = dinge.punktRand(ding);
      if (c.phase === 'greifen') {
        const k = weich(c.t / D_.greifen);
        dinge.handFuer(ding, ding.netz.position, gier, 1, vh);
        S.hand[r].copy(vh); S.handGewicht[r] = k; S.neigung = 0.28 * k;
        if (c.t >= D_.greifen) { dinge.nimm(ding, halter); d.start = V().copy(vh); c.weiter('heben'); ton.spiele('gh_nehmen', vh, 0.3); }
      } else if (c.phase === 'heben') {
        const k = weich(c.t / D_.heben);
        ding.kipp = -0.45 * k;
        mund(vm); vm.y -= 0.004;
        dinge.handFuerPunkt(ding, rand, vm, gier, 1, vz, ding.kipp, 0, 0);
        S.hand[r].lerpVectors(d.start, vz, k); S.handGewicht[r] = 1; S.neigung = 0.28 - 0.3 * k;
        if (c.t >= D_.heben) { c.weiter('trinken'); ton.spiele('gh_trinken', vm, 0.7); d.fuell = ding.fuell; }
      } else if (c.phase === 'trinken') {
        const u = Math.min(1, c.t / D_.trinken), k = weich(Math.min(1, u * 1.6));
        ding.kipp = -0.45 - 0.75 * k;
        ding.fuell = Math.max(0, d.fuell * (1 - u));
        mund(vm); vm.y -= 0.004;
        dinge.handFuerPunkt(ding, rand, vm, gier, 1, vz, ding.kipp, 0, 0);
        S.hand[r].copy(vz); S.handGewicht[r] = 1; S.neigung = -0.02 - 0.06 * k;
        if (c.t >= D_.trinken) { c.weiter('absetzen'); d.oben = V().copy(vz); }
      } else if (c.phase === 'absetzen') {
        const k = weich(c.t / D_.absetzen);
        ding.kipp = -1.2 * (1 - k);
        const p = haus.punkt(O.ausgabe.x, O.ausgabe.y, O.ausgabe.z);
        dinge.handFuer(ding, p, gier, 1, vh);
        S.hand[r].lerpVectors(d.oben, vh, k); S.handGewicht[r] = 1; S.neigung = 0.28 * k;
        if (c.t >= D_.absetzen) {
          dinge.setzeFrei(ding, O.ausgabe, f.gier - haus.dreh);
          ton.spiele('gh_abstellen', p, 0.6);
          c.weiter('los');
        }
      } else if (c.phase === 'los') {
        const k = 1 - weich(c.t / D_.los);
        dinge.handFuer(ding, ding.netz.position, gier, 1, vh);
        S.hand[r].copy(vh); S.handGewicht[r] = k; S.neigung = 0.28 * k;
        if (c.t >= D_.los) { fertig(b); return true; }
      }
      return false;
    }
    // Essen vom Brettchen: Bissen in die Hand, zum Mund, abbeißen (wird kleiner), wieder zurück
    if (d.modus === 'beissen') {
      const s = b.speise, bissen = b.w.bissen || 2;
      if (!d.nr) d.nr = 0;
      if (c.phase === 'greifen') {
        const k = weich(c.t / D_.greifen);
        dinge.handFuer(s, s.netz.position, gier, 1, vh);
        S.hand[r].copy(vh); S.handGewicht[r] = k; S.neigung = 0.28 * k;
        if (c.t >= D_.greifen) { dinge.nimm(s, halter); d.start = V().copy(vh); c.weiter('heben'); }
      } else if (c.phase === 'heben' || c.phase === 'beissen') {
        const k = c.phase === 'heben' ? weich(c.t / D_.heben) : 1;
        mund(vm); vm.y -= 0.01;
        dinge.handFuerPunkt(s, V(0, 0.02, 0.045), vm, gier, 1, vz, -0.4, 0, 0);
        s.kipp = -0.4 * k;
        S.hand[r].lerpVectors(d.start, vz, k); S.handGewicht[r] = 1; S.neigung = 0.28 - 0.28 * k;
        if (c.phase === 'heben' && c.t >= D_.heben) { c.weiter('beissen'); ton.spiele('gh_nehmen', vm, 0.25); }
        if (c.phase === 'beissen' && c.t >= D_.beissen) {
          d.nr++;
          const rest = Math.max(0.001, 1 - d.nr / bissen);
          s.netz.scale.setScalar(Math.max(0.35, rest));
          if (d.nr >= bissen) { dinge.zeige(s, false); s.netz.scale.setScalar(1); c.weiter('zurueck'); d.oben = V().copy(vz); }
          else { d.start = V().copy(vz); c.weiter('kauen'); }
        }
      } else if (c.phase === 'kauen') {
        const k = weich(c.t / 0.5);
        mund(vm);
        dinge.handFuerPunkt(s, V(0, 0.02, 0.045), vm, gier, 1, vz, -0.4, 0, 0);
        vz.y -= 0.12 * Math.sin(Math.PI * k); vz.z += 0;
        S.hand[r].copy(vz); S.handGewicht[r] = 1; S.neigung = 0;
        if (c.t >= 1.0) { d.start = V().copy(vz); c.weiter('beissen'); }
      } else if (c.phase === 'zurueck') {
        const k = 1 - weich(c.t / D_.absetzen);
        S.hand[r].copy(d.oben); S.handGewicht[r] = k;
        if (c.t >= D_.absetzen) { fertig(b); return true; }
      }
      return false;
    }
    // Eintopf: Löffel aus der Schale, schöpfen, zum Mund (dreimal), Löffel zurück
    if (d.modus === 'loeffeln') {
      const l = b.speise, schale = b.ding, mal = b.w.loeffel || 3, spitze = dinge.punktSpitze(l);
      if (!d.nr) d.nr = 0;
      if (!d.korr) d.korr = V();
      // (Faust um den Stiel, solange der Löffel in der Hand ist; Ziel der Hand mit Rückkopplung: Die Lage der Schale im
      // letzten Bild verschiebt das Ziel, bis sie an ihrem Ort liegt, denn die Drehung der Hand folgt aus dem Arm)
      if (l.lage === 'hand') K.figur.greifeMit('rechts', LOEF.griff, LOEF.mass);
      const nachfuehren = (ziel) => { if (l.lage !== 'hand') return; schaleJetzt(vh); d.korr.addScaledVector(vh.sub(ziel).negate(), 0.6); if (d.korr.length() > 0.25) d.korr.setLength(0.25); };
      const inSchale = () => { vm.copy(schale.netz.position); vm.y += 0.035; nachfuehren(vm); dinge.handFuerPunkt(l, spitze, vm, gier, 1, vz, 0.55, 0, 0.3); return vz.add(d.korr); };
      const amMund = () => { vorMund(vm); nachfuehren(vm); dinge.handFuerPunkt(l, spitze, vm, gier, 1, vz, -0.25, 0, 2.6); return vz.add(d.korr); };
      if (c.phase === 'greifen') {
        const k = weich(c.t / D_.greifen);
        dinge.handFuer(l, l.netz.position, gier, 1, vh);
        S.hand[r].copy(vh); S.handGewicht[r] = k; S.neigung = 0.3 * k;
        if (c.t >= D_.greifen) { dinge.nimm(l, halter); d.start = V().copy(vh); c.weiter('schoepfen'); }
      } else if (c.phase === 'schoepfen') {
        const k = weich(c.t / 0.6);
        l.kipp = 0.55 * k; l.dreh = 0.3 * k;
        S.hand[r].lerpVectors(d.start, inSchale(), k); S.handGewicht[r] = 1; S.neigung = 0.3;
        if (c.t >= 0.8) { ton.spiele('gh_loeffel', vm, 0.4); d.start = V().copy(vz); c.weiter('heben'); schale.fuell = Math.max(0.1, schale.fuell - 0.25); }
      } else if (c.phase === 'heben') {
        const k = weich(c.t / D_.heben);
        l.kipp = 0.55 - 0.8 * k; l.dreh = 0.3 + 2.3 * k;
        S.hand[r].lerpVectors(d.start, amMund(), k); S.handGewicht[r] = 1; S.neigung = 0.3 - 0.25 * k;
        if (c.t >= D_.heben + 0.45) { d.nr++; d.start = V().copy(vz); c.weiter(d.nr >= mal ? 'zurueck' : 'senken'); }
      } else if (c.phase === 'senken') {
        const k = weich(c.t / 0.6);
        l.kipp = -0.25 + 0.8 * k; l.dreh = 2.6 - 2.3 * k;
        S.hand[r].lerpVectors(d.start, inSchale(), k); S.handGewicht[r] = 1; S.neigung = 0.05 + 0.25 * k;
        if (c.t >= 0.75) { ton.spiele('gh_loeffel', vm, 0.4); d.start = V().copy(vz); c.weiter('heben'); schale.fuell = Math.max(0.05, schale.fuell - 0.25); }
      } else if (c.phase === 'zurueck') {
        const k = weich(c.t / D_.absetzen);
        l.kipp = -0.25 + 0.25 * k; l.dreh = 2.6 * (1 - k);
        vm.copy(schale.netz.position); vm.y += 0.03;
        S.hand[r].lerpVectors(d.start, dinge.handFuer(l, vm, gier, 1, vh), k); S.handGewicht[r] = 1; S.neigung = 0.28 * k;
        if (c.t >= D_.absetzen) {
          l.kipp = 0; l.dreh = 0; schale.fuell = 0;
          dinge.legeAuf(l, schale, [0.035, 0.03, 0.0], 0.5); l.auf.kipp = -0.35;
          c.weiter('los');
        }
      } else if (c.phase === 'los') {
        S.handGewicht[r] = 1 - weich(c.t / D_.los);
        S.hand[r].copy(vh);
        if (c.t >= D_.los) { fertig(b); return true; }
      }
      return false;
    }
    return true;
  }
  function fertig(b) {
    const w = b.w;
    z.bereit = null; z.zuletzt = b;
    ablaeufe.leer(b.ding);
    if (w.art === 'trank') { z.getrunken++; melde('getrunken', { ware: b.ware }); }
    else {
      z.gegessen++; melde('gegessen', { ware: b.ware });
      // wie Brot im Dorf: Die Ausdauer kehrt eine Weile schneller zurück (nur mit der Erweiterung „auftraege“)
      const a = auftraege();
      if (a && a.zustand && w.satt) { const H = K.CONFIG.auftraege && K.CONFIG.auftraege.satt; a.zustand.satt = Math.min(H ? H.hoechstSek : 600, (a.zustand.satt || 0) + w.satt); }
    }
  }

  // Abgebrochen (das Spiel bricht Abläufe etwa beim Laden ab): Was die Figur in der Hand hat, kommt an seinen Platz.
  // War schon fast alles getrunken bzw. gegessen, gilt es als verzehrt.
  function legeZurueck(d, phase) {
    const b = z.bereit;
    z.ellbogenSoll = 0;
    if (!b || !d.modus || d.modus === 'bestellen') return;
    const spaet = phase === 'absetzen' || phase === 'los' || phase === 'zurueck';
    if (d.modus === 'trinken') {
      if (spaet || b.ding.fuell < 0.05) { if (b.ding.lage === 'hand') dinge.setzeFrei(b.ding, O.ausgabe, f.gier - haus.dreh); fertig(b); return; }
      if (b.ding.lage === 'hand') dinge.setzeFrei(b.ding, O.ausgabe, f.gier - haus.dreh);
    } else if (d.modus === 'beissen') {
      const s = b.speise;
      if (spaet || (d.nr || 0) >= (b.w.bissen || 2)) { dinge.zeige(s, false); s.netz.scale.setScalar(1); fertig(b); return; }
      if (s.lage === 'hand') { s.kipp = 0; dinge.legeAuf(s, b.ding, [0.0, 0.016, 0.0], 0.3); }
    } else if (d.modus === 'loeffeln') {
      const l = b.speise;
      if (l.lage === 'hand') { l.kipp = 0; l.dreh = 0; dinge.legeAuf(l, b.ding, [0.035, 0.03, 0.0], 0.5); l.auf.kipp = -0.35; }
      if (spaet || (d.nr || 0) >= (b.w.loeffel || 3)) { b.ding.fuell = 0; fertig(b); }
    }
  }

  // Nach der Haltung der Figur (Interaktion und Arme sind gestellt): Ellbogen anheben, solange sie trinkt oder isst
  function nachPose(dt) {
    const aktiv = K.interaktion.zustand.ablauf === 'gasthaus-schank';
    if (!aktiv) z.ellbogenSoll = 0;
    z.ellbogen += (z.ellbogenSoll - z.ellbogen) * Math.min(1, dt * 5);
    if (z.ellbogen > 0.01 && aktiv && K.figur) { const a = K.figur.armRechts; hebeEllbogen(a.schulter, a.ellbogen, handPunkt, z.ellbogen); }
  }

  // --- Spielstand: eine bezahlte, noch nicht verzehrte Bestellung und die eigene Börse (nur ohne „auftraege“) ---
  // Eigene Bestellungen verwerfen (Laden, neues Spiel): offene Aufträge streichen, Gefäße sofort an ihren Platz
  function verwerfe() {
    if (z.offen) schliesse();
    if (z.auftrag) { z.auftrag.verworfen = true; ablaeufe.streiche(z.auftrag); z.auftrag = null; }
    if (z.bereit) { const b = z.bereit; z.bereit = null; if (b.ding) ablaeufe.raeumeSofort(b.ding); }
    z.ellbogen = z.ellbogenSoll = 0;
  }
  function lies() {
    const ware = z.bereit ? z.bereit.ware : z.auftrag ? z.auftrag.ware : null;
    return { ware, pf: z.pf };
  }
  // Eine gespeicherte Bestellung steht nach dem Laden gleich auf dem Schanktisch (ohne erneut zu bezahlen); fehlt ein
  // freies Gefäß, bedient der Wirt sie wie gewohnt
  function wende(d) {
    verwerfe();
    z.pf = Number.isFinite(Number(d.pf)) && d.pf !== null ? Math.max(0, Math.round(Number(d.pf))) : C.eigenePfennige;
    const ware = typeof d.ware === 'string' && WAREN[d.ware] ? d.ware : null;
    if (!ware) return;
    const w = WAREN[ware];
    const sofort = ablaeufe.stelleBereit(ware);
    if (sofort) z.bereit = { ware, w, ding: sofort.ding, speise: sofort.speise };
    else gibAuf(ware);
  }
  function neu() { verwerfe(); z.pf = C.eigenePfennige; z.getrunken = 0; z.gegessen = 0; z.zuletzt = null; }

  return {
    ziel, waehle, oeffne, schliesse, nachPose, lies, wende, neu, verwerfe,
    get zustand() { return { pf: pf(), offen: z.offen, auftrag: z.auftrag ? { ware: z.auftrag.ware, zustand: z.auftrag.zustand } : null, bereit: z.bereit ? z.bereit.ware : null, getrunken: z.getrunken, gegessen: z.gegessen }; },
    // Für Tests: Lage von Hand, Gefäß und Mund der Figur
    messe() {
      const h = halter.welt(V()), m = mund(V()), b = z.bereit || z.zuletzt, r3 = (v) => v.toArray().map((x) => +x.toFixed(3));
      const aus = { hand: r3(h), mund: r3(m), ding: b ? r3(b.ding.netz.position) : null, lage: b ? b.ding.lage : null };
      if (b && b.ding.form.innen) { const rand = b.ding.netz.localToWorld(dinge.punktRand(b.ding)); aus.rand = r3(rand); aus.randMund = +rand.distanceTo(m).toFixed(3); }
      // Abstand der Hand zu ihrem Ziel (die Rechnung der Arme erreicht nicht jeden Punkt)
      if (z.handZiel) aus.handZiel = +h.distanceTo(z.handZiel).toFixed(3);
      // Löffel: Mitte der Schale zum Punkt 5 mm vor dem Mund (m)
      const l = b && b.speise;
      if (l && l.art === 'loeffel' && l.lage === 'hand') aus.schaleMund = +schaleJetzt(V()).distanceTo(vorMund(V())).toFixed(4);
      return aus;
    },
  };
}
