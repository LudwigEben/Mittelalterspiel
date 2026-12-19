// Tasche und Hand (Etappe M1). Ein Knopf „Tasche“ (Leiste oben rechts, Taste T) öffnet jederzeit ein Fenster mit
// allem, was die Figur mitführt und besitzt: Gegenstände als Kacheln, Pfennige, getragene Ausrüstung. Aus der Tasche
// lässt sich ein Gegenstand in die rechte Hand nehmen (Krug, Becher, Angel, Axt, Holzscheit, Brot …), benutzen
// (etwa „Feuer anlegen“ beim Holzscheit), essen oder ablegen; die Fackel lässt sich dort anzünden und löschen (sie
// steckt in der linken Hand). Die Ausrüstungswahl des Menüs bleibt als Testhilfe erreichbar.
// Sinn: Was die Figur in der Hand hält, öffnet am Aktionsknopf passende Aktionen: Brot oder Apfel essen, mit Becher oder
// Krug am Wasser trinken (erfrischt die Ausdauer), mit dem Holzscheit ein Feuer anlegen; einem Dorfbewohner wird
// zuerst gereicht, was die Figur in der Hand hält.
import * as THREE from 'three';
import './tasche.css';
import { SACHEN, SACHEN_SYMBOL, KLEIDUNG, RUESTUNG, WAFFEN, AUSSTATTUNG_KNAPPE } from '../daten/gegenstaende.js';
import { HALTEN, HALTUNGEN, handNetz, kannHalten } from '../figur/handgegenstaende.js';
import { beiBeruehrung } from '../oberflaeche/tippen.js';
import { kurztonVon } from '../ton/kurzton.js';

const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const kg = (v) => `${v.toFixed(1).replace('.', ',')} kg`;
const klemme = (v, a, b) => Math.max(a, Math.min(b, v));
const weich = (t) => { t = klemme(t, 0, 1); return t * t * (3 - 2 * t); };
const mische = (a, b, t) => a + (b - a) * t;

export default {
  id: 'tasche', reihenfolge: 320,
  erzeuge(K) {
    const C = K.CONFIG.tasche, BD = K.CONFIG.bedienung, inv = K.inventar, f = K.f, I = K.interaktion;
    const zustand = { hand: null, gewaehlt: null, kippen: 0 };   // kippen: rad, um die der Gegenstand zum Mund geneigt ist (Trinken)
    // (Axt: die der Ausrüstung und gekaufte zusammen; Etappe M9: vorher zählte die gekaufte nicht)
    const hat = (art) => (art === 'axt' ? (inv.traegt('axt') ? 1 : 0) + (inv.zustand.sachen.axt || 0) : inv.zustand.sachen[art] || 0);
    const frei = () => K.reiten.zustand.zustand === 'frei';
    const pfennige = () => (K.erweiterungen.auftraege ? K.erweiterungen.auftraege.zustand.pf : 0);
    const nameVon = (art) => (art === 'axt' ? WAFFEN.axt.name : art === 'fackel' ? 'Fackel' : SACHEN[art] ? SACHEN[art].name : art);
    const melde = (text, art = '', dauer = 3000) => K.ui.meldung(text, art, dauer);
    // (die Eimer der Aufträge belegen die rechte Hand: Dann bleibt der gewählte Gegenstand in der Tasche)
    // (Mega-Auftrag 6.1: nicht, solange er am Brunnen auf dem Rand steht)
    const eimerInHand = () => (hat('eimer') > 0 || hat('wassereimer') > 0) && !I.eimerAbgestellt;

    // ------------------------------------------------------------------ Hand
    function nimmInHand(art) {
      if (!art || !kannHalten(art) || !hat(art)) return false;
      zustand.hand = art;
      K.ereignisse.melde('hand', { art });
      return true;
    }
    function leereHand() { if (zustand.hand) { const a = zustand.hand; zustand.hand = null; K.ereignisse.melde('hand', { art: null, vorher: a }); } }
    // Wer den letzten Gegenstand einer Art abgibt, hat ihn nicht mehr in der Hand
    function pruefeHand() { if (zustand.hand && !hat(zustand.hand)) leereHand(); }

    // Darstellung: Netz an der rechten Hand, Arm in Tragehaltung, Gegenstand gegen die Armhaltung aufrecht gedreht
    let netz = null, gewicht = 0;
    function zeigeHand(dt) {
      const figur = K.figur;
      if (!figur) return;
      const art = zustand.hand;
      const sichtbar = !!art && frei() && !f.schwimmt && !eimerInHand() && !(K.erweiterungen.angeln && (K.erweiterungen.angeln.lauf || K.erweiterungen.angeln.gruppe.visible));
      const soll = sichtbar ? handNetz(art) : null;
      if (netz !== soll) { if (netz && netz.parent) netz.parent.remove(netz); netz = soll; gewicht = 0; }
      if (netz && netz.parent !== figur.hand) figur.hand.add(netz);
      if (!netz) return;
      figur.greifeMit('rechts', (HALTEN[art] || {}).griff || 'faust', (HALTEN[art] || {}).mass);   // (Greifsystem, Etappe M3; Griffmaß F3)
      // (während eines Ablaufs führt die Interaktion die Arme; dann folgt der Gegenstand der Hand, wo sie ist)
      const ablauf = I.zustand.pose, arm = figur.armRechts, ego = K.kam.zustand.modus === 'ego';
      gewicht += ((ablauf ? 0 : 1) - gewicht) * (1 - Math.exp(-dt * 9));
      if (gewicht > 0.002) {
        const h = ego ? HALTUNGEN.ego : HALTUNGEN[(HALTEN[art] || {}).haltung || 'vorn'];
        arm.schulter.rotation.x = mische(arm.schulter.rotation.x, h.schulter, gewicht);
        arm.schulter.rotation.z = mische(arm.schulter.rotation.z, arm.seite * h.aussen, gewicht);
        arm.ellbogen.rotation.x = mische(arm.ellbogen.rotation.x, h.ellbogen, gewicht);
      }
      if (ablauf) {
        // (Mega-Auftrag 6.1: Während eines Ablaufs führt die IK den Arm frei im Raum; dann steht der Gegenstand genau
        // aufrecht in Blickrichtung, um kippen zum Mund geneigt)
        figur.hand.updateWorldMatrix(true, false); figur.hand.getWorldQuaternion(qHand);
        qSoll.setFromEuler(eSoll.set(((HALTEN[art] || {}).neigung || 0) - zustand.kippen, figur.wurzel.rotation.y, 0, 'YXZ'));
        netz.quaternion.copy(qHand.invert()).multiply(qSoll);
      } else netz.rotation.set(-(arm.schulter.rotation.x + arm.ellbogen.rotation.x) - figur.rumpf.rotation.x + ((HALTEN[art] || {}).neigung || 0) - zustand.kippen, 0, -arm.schulter.rotation.z);
    }
    const qHand = new THREE.Quaternion(), qSoll = new THREE.Quaternion(), eSoll = new THREE.Euler();

    // ------------------------------------------------------------------ Aktionen mit dem Gegenstand in der Hand
    // (Ziele an der Figur: Sie erscheinen am Aktionsknopf bzw. in der Auswahlleiste, solange sie möglich sind)
    const spaeter = [];
    const essZiel = I.fuegeZielHinzu({ art: 'handessen', id: 'handessen', x: 0, y: -999, z: 0, r: 1.5, vorrang: -1, aktiv: false, ueberall: true });
    const feuerZiel = I.fuegeZielHinzu({ art: 'handfeuer', id: 'handfeuer', x: 0, y: -999, z: 0, r: 1.5, vorrang: -1.5, aktiv: false });
    const trinkZiel = I.fuegeZielHinzu({ art: 'trinken', id: 'trinken', x: 0, y: -999, z: 0, r: 1.8, vorrang: 0.2, aktiv: false });
    I.registriere('handessen', {
      text: () => (zustand.hand && SACHEN[zustand.hand] && SACHEN[zustand.hand].essbar ? `${nameVon(zustand.hand)} essen` : null), symbol: 'essen',
      anker: () => ({ x: f.pos.x, z: f.pos.z, gier: f.gier }),
      ablauf(c) {
        const S = c.pose, r = c.rechts(), m = c.masse(), art = zustand.hand, D = C.essen.dauer;
        if (c.phase === 'beginn') { if (!art) return true; c.daten.art = art; c.weiter('essen'); }
        // drei Bissen: die Hand zum Mund und zurück
        const k = Math.min(1, c.t / 0.35) * Math.min(1, (D - c.t) / 0.35), biss = 0.5 + 0.5 * Math.cos(c.t * (Math.PI * 2 * 3) / D);
        S.hand[r].set(f.pos.x + Math.sin(f.gier) * (0.16 + 0.1 * (1 - biss)), f.pos.y + m.augen - 0.1 - 0.16 * (1 - biss), f.pos.z + Math.cos(f.gier) * (0.16 + 0.1 * (1 - biss)));
        S.handGewicht[r] = klemme(k, 0, 1);
        S.neigung = 0.06;
        if (c.t >= D) { spaeter.push(() => K.aktion('essen', c.daten.art)); return true; }
        return false;
      },
    });
    I.registriere('handfeuer', {
      text: () => (zustand.hand === 'holzscheit' && !K.dorf.innen(f.pos.x, f.pos.z) ? 'Feuer anlegen' : null), symbol: 'feuer',
      anker: () => ({ x: f.pos.x, z: f.pos.z, gier: f.gier }),
      ablauf() { spaeter.push(() => K.aktion('feuerAnlegen', 'holzscheit')); return true; },
    });
    // Trinken am Wasser: ans Ufer knien, schöpfen, trinken (die Etappe M5 baut den Ablauf aus)
    let wasser = null;
    function sucheWasser() {
      const g = K.gelaende;
      if (!frei() || !f.amBoden || f.schwimmt || f.wattiefe > 0.35 || K.dorf.innen(f.pos.x, f.pos.z)) return null;
      for (const dw of [0, 0.5, -0.5]) {
        const gi = f.gier + dw, sx = Math.sin(gi), sz = Math.cos(gi);
        for (const d of C.trinken.weiten) {
          const x = f.pos.x + sx * d, z = f.pos.z + sz * d;
          if (g.wassertiefe(x, z) < C.trinken.tiefeMin || g.untergrund(x, z) === 'eis') continue;
          // (Ufer: der letzte Punkt vor dem Wasser, auf dem die Figur noch trocken steht)
          let ux = f.pos.x, uz = f.pos.z;
          for (let s = 0; s < d; s += 0.15) { const px = f.pos.x + sx * s, pz = f.pos.z + sz * s; if (g.wassertiefe(px, pz) > 0.05) break; ux = px; uz = pz; }
          return { x, z, ux, uz, gier: gi, pegel: g.wasserpegel(x, z) };
        }
      }
      return null;
    }
    // Trinken (Etappe M5): Die Figur kniet am Ufer auf dem rechten Knie, beugt sich vor und schöpft mit dem Becher (oder
    // dem Krug) bzw. ohne Gefäß mit beiden hohlen Händen, führt es zum Mund, neigt den Becher und trinkt, dann steht sie
    // auf. Der Becher kommt dafür aus der Tasche in die Hand und danach wieder zurück.
    const ton = kurztonVon(K);
    // (beide: 0 … 1, beim Schöpfen auf beide Knie, damit sich der Oberkörper weit genug vorbeugen kann)
    function knie(c, k, beide = 0) {
      const S = c.pose, m = c.masse(), r = c.rechts(), l = 1 - r, fx = Math.sin(f.gier), fz = Math.cos(f.gier);
      S.y = mische(S.y, f.pos.y + m.unterschenkel * 0.92 + 0.1 - 0.06 * beide, k);
      S.x += fx * 0.06 * k * (1 - beide); S.z += fz * 0.06 * k * (1 - beide);
      S.fuss[r].x -= fx * 0.42 * k; S.fuss[r].z -= fz * 0.42 * k; S.fuss[r].neigung = 1.1 * k; S.fuss[r].y += 0.03 * k;
      S.fuss[l].x += fx * (0.14 * (1 - beide) - 0.42 * beide) * k; S.fuss[l].z += fz * (0.14 * (1 - beide) - 0.42 * beide) * k;
      S.fuss[l].neigung = 1.1 * beide * k; S.fuss[l].y += 0.03 * beide * k;
      f.sichtY = f.pos.y - 0.45 * k;
    }
    const gefaess = () => (zustand.hand === 'becher' || zustand.hand === 'krug' ? zustand.hand : hat('becher') ? 'becher' : null);
    I.registriere('trinken', {
      text: () => (wasser ? (gefaess() ? 'Wasser trinken' : 'Aus den Händen trinken') : null), symbol: 'becher',
      anker: () => (wasser ? { x: wasser.ux, z: wasser.uz, gier: wasser.gier } : { x: f.pos.x, z: f.pos.z, gier: f.gier }),
      ablauf(c) {
        const S = c.pose, r = c.rechts(), l = 1 - r, m = c.masse(), P = C.trinken.phasen, w = c.daten.w || (c.daten.w = wasser);
        if (!w) return true;
        const fx = Math.sin(f.gier), fz = Math.cos(f.gier), qx = Math.cos(f.gier), qz = -Math.sin(f.gier);
        if (c.phase === 'beginn') {
          c.daten.vorher = zustand.hand; c.daten.mit = gefaess();
          if (c.daten.mit) zustand.hand = c.daten.mit;
          // Schöpfstelle: das erste Wasser vor der Figur, eine Handbreit hinein, in Armlänge des Knienden
          let sd = 0.55;
          for (let d = 0.2; d <= 0.7; d += 0.05) if (K.gelaende.wassertiefe(f.pos.x + fx * d, f.pos.z + fz * d) > 0.03) { sd = klemme(d + 0.08, 0.4, 0.62); break; }
          c.daten.s = { x: f.pos.x + fx * sd, z: f.pos.z + fz * sd, y: w.pegel };
          c.weiter('knien');
        }
        const sp = c.daten.s, mit = c.daten.mit;
        // Haltung: kniend, nach dem Schöpfen aufrecht, beim Trinken etwas zurückgelehnt
        const t = c.t;
        let knieK = 1, vor = 0, mund = 0, unten = 0, kipp = 0;
        if (c.phase === 'knien') { knieK = weich(t / P.knien); if (t >= P.knien) c.weiter('schoepfen'); }
        else if (c.phase === 'schoepfen') {
          vor = weich(Math.min(1, t / (P.schoepfen * 0.45))); unten = Math.sin(Math.PI * klemme(t / P.schoepfen, 0, 1));
          if (t > P.schoepfen * 0.5 && !c.daten.platsch) { c.daten.platsch = true; ton.platsch(0.5); if (K.ringe) K.ringe.ring(sp.x, sp.y, sp.z, 0.5, 0.6); }
          if (t >= P.schoepfen) c.weiter('heben');
        } else if (c.phase === 'heben') { vor = 1 - weich(t / P.heben); mund = weich(t / P.heben); if (t >= P.heben) c.weiter('trinken'); }
        else if (c.phase === 'trinken') {
          mund = 1; kipp = weich(Math.min(1, t / (P.trinken * 0.4)));
          if (t > P.trinken * 0.5 && !c.daten.getrunken) {
            c.daten.getrunken = true;
            f.ausdauer = Math.min(f.ausdauerMax, f.ausdauer + C.trinken.ausdauer);
            melde(K.wetter.zustand.temperatur < 6 ? 'Das Wasser ist eiskalt.' : 'Das Wasser ist kühl und erfrischt.', 'gut', 2500);
            K.ereignisse.melde('getrunken', { wo: 'wasser' });
          }
          if (t >= P.trinken) c.weiter('senken');
        } else if (c.phase === 'senken') { mund = 1 - weich(t / P.senken); kipp = 1 - weich(t / P.senken); if (t >= P.senken) c.weiter('auf'); }
        else { knieK = 1 - weich(t / P.auf); if (t >= P.auf) { zustand.kippen = 0; return true; } }
        knie(c, knieK, vor);
        S.neigung = 0.3 * knieK + 0.95 * vor - 0.12 * kipp;
        // Hände: Ruhe vor dem Körper → Schöpfstelle (unter die Wasserfläche) → vor den Mund
        const hy = f.pos.y + m.unterschenkel * 0.92 + 0.1 + 0.25;
        const mundX = f.pos.x + fx * 0.13, mundZ = f.pos.z + fz * 0.13, mundY = f.pos.y - 0.45 * knieK + m.augen - 0.11;
        const ruheX = f.pos.x + fx * 0.32, ruheZ = f.pos.z + fz * 0.32;
        const zielX = mische(ruheX, sp.x, vor), zielZ = mische(ruheZ, sp.z, vor), zielY = mische(hy, sp.y - 0.04 * unten, vor * (0.6 + 0.4 * unten));
        const hx = mische(zielX, mundX, mund), hz = mische(zielZ, mundZ, mund), hyy = mische(zielY, mundY, mund);
        const g = Math.max(knieK > 0.05 ? 0.9 : 0, vor, mund);
        if (mit) {
          S.hand[r].set(hx, hyy, hz); S.handGewicht[r] = g;
          zustand.kippen = kipp * (mit === 'krug' ? 1.0 : 1.35);
        } else {
          // ohne Gefäß: beide Hände hohl aneinander
          for (const i of [r, l]) { const sd = (i === r ? 1 : -1) * 0.045; S.hand[i].set(hx + qx * sd, hyy, hz + qz * sd); S.handGewicht[i] = g; }
          const fi = K.figur; if (fi) { fi.greifeMit('rechts', 'hohl'); fi.greifeMit('links', 'hohl'); }
        }
        return false;
      },
      ende(c) {
        zustand.kippen = 0;
        if (c.daten && c.daten.vorher !== undefined && zustand.hand !== c.daten.vorher && (zustand.hand === 'becher' || zustand.hand === 'krug')) zustand.hand = c.daten.vorher;
      },
    });

    // (Etappe M5: Am Brunnen stellt die Tasche den Becher bzw. Krug in die Hand und neigt ihn zum Trinken)
    if (I.setzeGefaessHilfe) {
      let vorher;
      let gesteckt = null;
      I.setzeGefaessHilfe({
        nimm() { const art = gefaess(); vorher = zustand.hand; if (art) zustand.hand = art; return art; },
        welches() { return gefaess(); },
        kippe(w) { zustand.kippen = w; },
        zurueck() { zustand.kippen = 0; if (vorher !== undefined && zustand.hand !== vorher && (zustand.hand === 'becher' || zustand.hand === 'krug')) zustand.hand = vorher; vorher = undefined; },
        // (Mega-Auftrag 6.1: Was die rechte Hand hält, steckt die Figur am Brunnen kurz ein und nimmt es danach wieder)
        stecke() { const a = zustand.hand; if (a) { gesteckt = a; zustand.hand = null; } return a; },
        nimmGesteckt() { if (gesteckt && hat(gesteckt)) zustand.hand = gesteckt; gesteckt = null; },
        get hand() { return zustand.hand; },
      });
    }

    // Einem Dorfbewohner reicht die Figur zuerst, was sie in der Hand hält
    if (I.setzeReichQuelle) I.setzeReichQuelle(() => (zustand.hand && SACHEN[zustand.hand] && SACHEN[zustand.hand].reichbar && hat(zustand.hand) ? zustand.hand : null));

    // ------------------------------------------------------------------ Einstecken und Ablegen (Mega-Auftrag 6.2)
    // Zwei Knöpfe links neben dem Aktionsknopf, sobald die Figur etwas in der Hand hält: „Einstecken“ (zurück in die
    // Tasche; nicht für die Eimer) und „Ablegen“ (vor die Füße; der volle Eimer bleibt voll). Sie lösen bei der
    // Berührung aus, auch wenn ein anderer Finger den Stick hält.
    const handLeiste = document.createElement('div');
    handLeiste.id = 'k-hand'; handLeiste.className = 'versteckt';
    handLeiste.innerHTML = '<button id="k-einstecken" type="button">Einstecken</button><button id="k-ablegen" type="button">Ablegen</button>';
    K.ui.hud.appendChild(handLeiste);
    const einKnopf = handLeiste.querySelector('#k-einstecken'), abKnopf = handLeiste.querySelector('#k-ablegen');
    const inDerHand = () => (hat('wassereimer') > 0 ? 'wassereimer' : hat('eimer') > 0 ? 'eimer' : zustand.hand && hat(zustand.hand) ? zustand.hand : null);
    const darf = () => frei() && !I.aktiv && !f.schwimmt && f.amBoden && K.spiel.laeuft && !K.spiel.pausiert;
    function handKnopf(was) {
      const art = inDerHand();
      if (!art || !darf()) return;
      if (was === 'einstecken') {
        if (art === 'eimer' || art === 'wassereimer') return;
        leereHand(); melde(`${nameVon(art)} eingesteckt.`, '', 1800);
      } else {
        if (SACHEN[art] && SACHEN[art].fest) { melde(`${nameVon(art)}: bleibt am Gürtel.`, '', 2200); return; }
        K.aktion('ablegen', art);
        pruefeHand();
      }
      zeigeHandKnoepfe(true);
    }
    beiBeruehrung(einKnopf, () => handKnopf('einstecken'));
    beiBeruehrung(abKnopf, () => handKnopf('ablegen'));
    let handSichtbar = null;
    function zeigeHandKnoepfe(sofort = false) {
      const art = darf() ? inDerHand() : null, eimer = art === 'eimer' || art === 'wassereimer';
      const an = !!art;
      if (an !== handSichtbar || sofort) { handSichtbar = an; handLeiste.classList.toggle('versteckt', !an); }
      if (!an) return;
      einKnopf.classList.toggle('versteckt', eimer);
      abKnopf.classList.toggle('versteckt', !!(SACHEN[art] && SACHEN[art].fest));
      // links neben dem Aktionsknopf (der seine Breite mit der Beschriftung ändert)
      const aktion = K.ui.tasten && K.ui.tasten.aktion, breit = aktion && !aktion.classList.contains('versteckt') ? aktion.offsetWidth : BD.aktion.breiteMin;
      handLeiste.style.right = `calc(${BD.aktion.rechts + breit + 12}px + var(--sr))`;
    }

    // ------------------------------------------------------------------ Knopf im Spielbild
    const knopf = document.createElement('button');
    knopf.id = 'k-tasche'; knopf.type = 'button'; knopf.textContent = 'Tasche';
    knopf.style.minWidth = `${BD.tasche.breite}px`;
    const leiste = K.ui.hud.querySelector('#hud-rechts');
    if (leiste) leiste.insertBefore(knopf, leiste.children[BD.tasche.stelle] || null);
    beiBeruehrung(knopf, () => schalte());
    addEventListener('keydown', (e) => {
      if (e.code !== 'KeyT' || e.repeat || !K.spiel.laeuft) return;
      if (e.target instanceof HTMLElement && /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName)) return;
      e.preventDefault(); schalte();
    });
    function schalte() {
      if (!K.spiel.laeuft) return;
      if (K.ui.seite === 'tasche') { K.aktion('weiter'); return; }
      if (K.tageslauf.imZeitraffer) return;
      if (!K.ui.menueOffen) K.aktion('menue');
      if (K.ui.menueOffen) K.ui.zeigeMenue('tasche');
    }

    // ------------------------------------------------------------------ Seite „Tasche“
    function liste() {
      const aus = [];
      for (const art of Object.keys(SACHEN)) if (hat(art)) aus.push(art);
      return aus;
    }
    function kachel(art) {
      const n = hat(art), sym = art === 'axt' ? 'axt' : SACHEN_SYMBOL[art] || 'hand';
      return `<button type="button" class="kachel${zustand.gewaehlt === art ? ' gewaehlt' : ''}${zustand.hand === art ? ' inhand' : ''}" data-a="tascheWahl" data-w="${art}">
        <i style="--sym: var(--sym-${sym})"></i><span>${esc(nameVon(art))}</span>${n > 1 ? `<small>× ${n}</small>` : ''}${zustand.hand === art ? '<em>in der Hand</em>' : ''}</button>`;
    }
    function wahlKnoepfe(art) {
      const k = [];
      if (art === 'fackel') {
        k.push(`<button type="button" class="haupt" data-a="fackelTasche">${K.fackel.zustand.an ? 'Fackel löschen' : 'Fackel anzünden'}</button>`);
        return k.join('');
      }
      const S = SACHEN[art] || {};
      if (kannHalten(art)) k.push(zustand.hand === art ? '<button type="button" data-a="handLeer">In die Tasche stecken</button>' : `<button type="button" class="haupt" data-a="handNimm" data-w="${art}">In die Hand nehmen</button>`);
      if (S.nutzen) k.push(`<button type="button" data-a="${S.nutzen[0]}" data-w="${art}">${esc(S.nutzen[1])}</button>`);
      if (S.essbar) k.push(`<button type="button" data-a="essen" data-w="${art}">Essen</button>`);
      if (SACHEN[art] && !S.fest && (inv.zustand.sachen[art] || 0) > 0) k.push(`<button type="button" data-a="ablegen" data-w="${art}">Ablegen</button>`);
      return k.join('');
    }
    function wahlText(art) {
      if (art === 'fackel') return 'Die Fackel steckt am Gürtel. Angezündet trägt die Figur sie in der linken Hand; sie brennt auch im Regen, nur nicht im Wasser.';
      if (art === 'axt') return `${kg(WAFFEN.axt.kg)}. Ein Werkzeug zum Holzhacken.`;
      const S = SACHEN[art], t = [kg(S.kg)];
      if (S.essbar) t.push('Lässt sich essen: Die Ausdauer erholt sich danach eine Weile schneller.');
      if (art === 'becher' || art === 'krug') t.push('In der Hand: am Ufer eines Bachs oder Teichs Wasser trinken.');
      if (art === 'holzscheit') t.push('In der Hand oder über „Feuer anlegen“: im Freien ein Lagerfeuer machen.');
      if (art === 'angel') t.push('Am Ufer zum Wasser blicken: Die Angel lässt sich auswerfen.');
      if (S.reichbar) t.push('Lässt sich einem Dorfbewohner reichen.');
      if (S.fest) t.push('Bleibt am Gürtel.');
      return t.join(' ');
    }
    function getragen() {
      const q = inv.zustand, teile = [];
      for (const [id, k] of Object.entries(KLEIDUNG)) if (q.kleidung[id]) teile.push(`${k.name} (${k.farben[q.kleidung[id]] ? k.farben[q.kleidung[id]].name : q.kleidung[id]})`);
      for (const id of q.ausruestung) { const t = RUESTUNG[id] || WAFFEN[id]; if (t) teile.push(t.name); }
      return teile.join(', ');
    }
    K.ui.registriereSeite('tasche', {
      titel: 'Tasche', hauptmenue: 'Tasche (Gegenstände)',
      baue() {
        pruefeHand();
        const arten = liste();
        if (zustand.gewaehlt && zustand.gewaehlt !== 'fackel' && !arten.includes(zustand.gewaehlt)) zustand.gewaehlt = null;
        const w = inv.werte(), pf = pfennige(), g = zustand.gewaehlt;
        const fackelKachel = `<button type="button" class="kachel${g === 'fackel' ? ' gewaehlt' : ''}${K.fackel.zustand.an ? ' inhand' : ''}" data-a="tascheWahl" data-w="fackel"><i style="--sym: var(--sym-fackel)"></i><span>Fackel</span>${K.fackel.zustand.an ? '<em>brennt</em>' : ''}</button>`;
        return `<div class="tasche"><div class="kopf"><h2>Tasche</h2><p class="summe"><span class="geldbeutel" title="Geldbeutel"><i class="beutel"></i><i class="muenze"></i></span><b id="tasche-pfennige">${pf} ${pf === 1 ? 'Pfennig' : 'Pfennige'}</b><small>${kg(w.kgSachen)} mitgeführt</small></p><button data-a="weiter" type="button" class="haupt">Schließen</button></div>
          <p class="hand" id="tasche-hand">${zustand.hand ? `In der rechten Hand: <b>${esc(nameVon(zustand.hand))}</b>` : 'Die rechte Hand ist frei.'}${zustand.hand ? ' <button data-a="handLeer" type="button">In die Tasche stecken</button>' : ''}</p>
          <div class="kacheln" id="tasche-kacheln">${fackelKachel}${arten.map(kachel).join('')}</div>
          ${g ? `<div class="wahl" id="tasche-wahl"><h3>${esc(nameVon(g))}</h3><p class="klein">${esc(wahlText(g))}</p><div class="knoepfe">${wahlKnoepfe(g)}</div></div>` : '<p class="klein">Einen Gegenstand antippen: Dann lässt er sich in die Hand nehmen, benutzen, essen oder ablegen.</p>'}
          <h3>Getragen</h3><p class="klein">${esc(getragen())}</p>
          <div class="knoepfe"><button data-s="inventar" type="button">Ausrüstung wählen (Testhilfe)</button></div></div>`;
      },
    });
    // Seite nach Änderungen frisch aufbauen (Gegenstände aufgehoben, gegessen, abgelegt …)
    const auffrischen = () => { if (K.ui.seite === 'tasche') { const t = K.ui.tafel, oben = t.scrollTop; K.ui.zeigeMenue('tasche'); t.scrollTop = oben; } };
    const alt = K.ui.aktualisiereInventar;
    K.ui.aktualisiereInventar = () => { alt(); auffrischen(); };
    for (const name of ['aufgehoben', 'abgelegt', 'gegessen', 'handel', 'gereicht', 'auftrag', 'ruf']) K.ereignisse.an(name, () => { pruefeHand(); auffrischen(); });

    // Grundausstattung: der Becher (auch in älteren Spielständen)
    function ausstatten() { for (const [art, n] of Object.entries(AUSSTATTUNG_KNAPPE.sachen || {})) while (hat(art) < n) inv.nimm(art); }

    return {
      zustand, knopf, nimmInHand, leereHand, schalte, zeigeHand, sucheWasser, handKnopf, inDerHand, get netz() { return netz; },
      get netz() { return netz; },
      schritt(dt) {
        while (spaeter.length) spaeter.shift()();
        pruefeHand();
        // Ziele an der Figur nachführen
        const da = frei() && !I.aktiv && f.amBoden && !f.schwimmt;
        essZiel.aktiv = da && !!zustand.hand && !!(SACHEN[zustand.hand] && SACHEN[zustand.hand].essbar);
        feuerZiel.aktiv = da && zustand.hand === 'holzscheit';
        for (const z of [essZiel, feuerZiel]) { z.x = f.pos.x + Math.sin(f.gier) * 0.3; z.z = f.pos.z + Math.cos(f.gier) * 0.3; z.y = f.pos.y; }
        // (während eines Ablaufs bleibt die gefundene Stelle stehen: Der Ablauf „Trinken“ braucht sie)
        if (!I.aktiv) wasser = da ? sucheWasser() : null;
        trinkZiel.aktiv = !!wasser && !I.aktiv;
        if (wasser) { trinkZiel.x = wasser.ux; trinkZiel.z = wasser.uz; trinkZiel.y = f.pos.y; }
        // (Etappe M5: Trinken gibt es jetzt an jedem Ufer; mit Becher oder Krug in der Hand steht es vorn, sonst hinter
        // anderen Angeboten wie dem Angeln, in der Auswahlleiste)
        trinkZiel.vorrang = zustand.hand === 'becher' || zustand.hand === 'krug' ? 0.2 : -2.5;
        zeigeHand(dt);
        zeigeHandKnoepfe();
      },
      neu() { zustand.hand = null; zustand.gewaehlt = null; ausstatten(); },
      lies: () => ({ v: 1, hand: zustand.hand }),
      wende(d) {
        ausstatten();
        zustand.gewaehlt = null; zustand.hand = null;
        if (d && typeof d.hand === 'string' && kannHalten(d.hand) && hat(d.hand)) zustand.hand = d.hand;
      },
      aktion(name, wert) {
        if (name === 'tasche') { schalte(); return true; }
        if (name === 'tascheWahl') { zustand.gewaehlt = zustand.gewaehlt === wert ? null : String(wert); auffrischen(); return true; }
        if (name === 'handNimm') { if (nimmInHand(String(wert))) melde(`${nameVon(String(wert))} in der Hand.`, '', 2000); auffrischen(); return true; }
        if (name === 'handLeer') { leereHand(); auffrischen(); return true; }
        if (name === 'fackelTasche') {
          if (f.schwimmt || f.sinkt) melde('Im Wasser lässt sich keine Fackel halten.');
          else K.ui.setzeFackel(K.fackel.schalte());
          auffrischen(); return true;
        }
        return false;
      },
    };
  },
};
