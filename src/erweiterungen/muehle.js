// Mühlespiel am Feuer (Experiment, Etappe E9): Neben dem Platz des Bauern am Feuer steht ein Spieltisch (Baumscheibe
// auf einem Klotz, das Brett ist eingeritzt) mit einem Sitzklotz. „Mühle spielen“: Die Figur setzt sich, das Brett
// erscheint zum Antippen (große Punkte, löst bei der Berührung aus, auch bei gehaltenem Stick). Gespielt wird um
// einen Pfennig oder ohne Einsatz; der Gegner spielt einfach und übersieht manches. Jederzeit abbrechbar (wer mitten
// in der Partie aufsteht, gibt sie verloren). Regeln und Gegner: src/spiele/muehle.js
import './muehle.css';
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import * as M from '../spiele/muehle.js';
import { zufallsgenerator } from '../kern/rauschen.js';
import { kurztonVon } from '../ton/kurzton.js';
import { MUEHLETEXTE as TX } from '../daten/taetigkeiten.js';
import { hyp } from '../kern/mathe.js';

const weich = (t) => { t = Math.max(0, Math.min(1, t)); return t * t * (3 - 2 * t); };
const klemme = (v, a, b) => Math.max(a, Math.min(b, v));
const mische = (a, b, t) => a + (b - a) * t;

export default {
  id: 'muehle', reihenfolge: 135,
  erzeuge(K) {
    const C = K.CONFIG.muehle, f = K.f, I = K.interaktion, gel = K.gelaende, ton = kurztonVon(K);
    const gegner = K.bewohner.liste.find((b) => b.id === C.gegner) || null;
    const name = 'Berthold';
    const tx = K.DORF.mitte.x + C.tisch.x, tz = K.DORF.mitte.z + C.tisch.z, sx = K.DORF.mitte.x + C.sitz.x, sz = K.DORF.mitte.z + C.sitz.z;
    const ty = gel.hoehe(tx, tz), sy = gel.hoehe(sx, sz), blick = Math.atan2(tx - sx, tz - sz);
    const zustand = { partien: 0, siege: 0, niederlagen: 0, remis: 0 };
    let partie = null, modus = 'aus', gewaehlt = -1, einsatz = 0, uhr = 0, rnd = zufallsgenerator(1283), beginnt = 1, zeit = 0, wende = 0, schluss = '';
    const geld = () => (K.erweiterungen.auftraege ? K.erweiterungen.auftraege.zustand : null);
    const pfText = (n) => `${n} ${n === 1 ? 'Pfennig' : 'Pfennige'}`;
    const sage = (text) => { if (gegner && K.bewohner.sage) K.bewohner.sage(gegner, text); };
    const aus = (liste) => liste[Math.floor(rnd() * liste.length)];
    const gegnerDa = () => !!gegner && gegner.sichtbar !== false && hyp(gegner.pos.x - tx, gegner.pos.z - tz) < C.weite;

    // --- Gestalt: Spieltisch mit eingeritztem Brett, Sitzklotz; Steine als Instanzen ---
    function gefaerbt(g, hex) {
      g = g.index ? g.toNonIndexed() : g;
      const c = new THREE.Color(hex), n = g.attributes.position.count, a = new Float32Array(n * 3);
      for (let i = 0; i < n; i++) { a[i * 3] = c.r; a[i * 3 + 1] = c.g; a[i * 3 + 2] = c.b; }
      g.setAttribute('color', new THREE.BufferAttribute(a, 3)); g.deleteAttribute('uv');
      return g;
    }
    const FELD = 0.082;       // m je Brettschritt (das Brett misst sechs Schritte)
    const teile = [
      gefaerbt(new THREE.CylinderGeometry(0.2, 0.24, C.tischHoehe - 0.07, 9).translate(tx, ty + (C.tischHoehe - 0.07) / 2, tz), 0x6b5236),
      gefaerbt(new THREE.CylinderGeometry(0.36, 0.36, 0.07, 14).translate(tx, ty + C.tischHoehe - 0.035, tz), 0x9a7a4e),
      gefaerbt(new THREE.CylinderGeometry(0.2, 0.22, C.sitzHoehe, 9).translate(sx, sy + C.sitzHoehe / 2, sz), 0x7a5f3e),
    ];
    for (let r = 1; r <= 3; r++) for (let k = 0; k < 4; k++) {
      const l = r * 2 * FELD, g = new THREE.BoxGeometry(k % 2 ? 0.008 : l, 0.004, k % 2 ? l : 0.008);
      teile.push(gefaerbt(g.translate(tx + (k === 1 ? r * FELD : k === 3 ? -r * FELD : 0), ty + C.tischHoehe + 0.001, tz + (k === 0 ? -r * FELD : k === 2 ? r * FELD : 0)), 0x2c1f12));
    }
    for (let k = 0; k < 4; k++) teile.push(gefaerbt(new THREE.BoxGeometry(k % 2 ? 0.008 : 2 * FELD, 0.004, k % 2 ? 2 * FELD : 0.008).translate(tx + (k === 0 ? 2 * FELD : k === 2 ? -2 * FELD : 0), ty + C.tischHoehe + 0.001, tz + (k === 1 ? 2 * FELD : k === 3 ? -2 * FELD : 0)), 0x2c1f12));
    const gruppe = new THREE.Group(); gruppe.name = 'muehle';
    const fest = new THREE.Mesh(mergeGeometries(teile), new THREE.MeshLambertMaterial({ vertexColors: true }));
    fest.receiveShadow = true; fest.castShadow = true;
    gruppe.add(fest);
    const steinGeo = new THREE.CylinderGeometry(0.026, 0.028, 0.016, 8);
    const steine = [null, new THREE.InstancedMesh(steinGeo, new THREE.MeshLambertMaterial({ color: 0xeadfbd }), M.STEINE), new THREE.InstancedMesh(steinGeo, new THREE.MeshLambertMaterial({ color: 0x2f251d }), M.STEINE)];
    for (const s of [steine[1], steine[2]]) { s.count = 0; s.frustumCulled = false; gruppe.add(s); }
    K.szene.add(gruppe);
    K.physik.zylinder({ x: tx, z: tz, r: 0.34, y0: ty - 0.3, y1: ty + C.tischHoehe });
    K.physik.zylinder({ x: sx, z: sz, r: 0.2, y0: sy - 0.3, y1: sy + C.sitzHoehe });
    const mat = new THREE.Matrix4();
    function legeSteine() {
      const n = [0, 0, 0];
      // (das Brett liegt so, dass „oben“ im Bild vom Spieler weg zeigt)
      const vx = Math.sin(blick), vz = Math.cos(blick);
      if (partie) for (let i = 0; i < M.PUNKTE; i++) {
        const w = partie.feld[i]; if (!w) continue;
        const p = M.lage(i);
        steine[w].setMatrixAt(n[w]++, mat.makeTranslation(tx + (vz * p.x - vx * p.y) * FELD, ty + C.tischHoehe + 0.01, tz + (-vx * p.x - vz * p.y) * FELD));
      }
      for (const w of [1, 2]) { steine[w].count = n[w]; steine[w].instanceMatrix.needsUpdate = true; }
    }

    // --- Brett zum Antippen ---
    const feld = document.createElement('div');
    feld.id = 'muehle'; feld.className = 'versteckt';
    let linien = '';
    for (let r = 1; r <= 3; r++) linien += `M${-r} ${-r}H${r}V${r}H${-r}Z`;
    linien += 'M0 -3V-1M0 1V3M-3 0H-1M1 0H3';
    feld.innerHTML = `<div class="kopf"></div><div class="status"></div><div class="brett"><svg viewBox="-3.5 -3.5 7 7"><path d="${linien}"/></svg></div><div class="vorrat"><span class="a"></span><span class="b"></span></div><div class="knoepfe"></div>`;
    const brett = feld.querySelector('.brett'), punkte = [];
    for (let i = 0; i < M.PUNKTE; i++) {
      const p = M.lage(i), b = document.createElement('button');
      b.type = 'button'; b.className = 'punkt'; b.dataset.i = i; b.setAttribute('aria-label', `Punkt ${i + 1}`);
      b.style.left = `${((p.x + 3.5) / 7) * 100}%`; b.style.top = `${((p.y + 3.5) / 7) * 100}%`;
      K.eingabe.taste(b, () => tippe(i));
      brett.append(b); punkte.push(b);
    }
    // (Berührungen auf dem Feld drehen nicht die Kamera)
    feld.addEventListener('pointerdown', (e) => { e.stopPropagation(); });
    K.ui.hud.append(feld);
    const knoepfe = feld.querySelector('.knoepfe');
    function knopf(text, tu, haupt = false, aus = false) {
      const b = document.createElement('button');
      b.type = 'button'; b.textContent = text; if (haupt) b.className = 'haupt'; b.disabled = aus;
      K.eingabe.taste(b, () => { if (!b.disabled && !K.spiel.pausiert) tu(); });
      knoepfe.append(b);
    }
    function zeichne() {
      feld.classList.toggle('versteckt', modus === 'aus');
      if (modus === 'aus') { legeSteine(); return; }
      const g = geld(), pf = g ? g.pf : 0;
      feld.querySelector('.kopf').textContent = `Mühle mit ${name}${modus !== 'wahl' ? (einsatz ? ` · um ${pfText(einsatz)}` : ' · ohne Einsatz') : ''}`;
      let status = '';
      const ziele = new Set(), nimm = new Set();
      if (modus === 'wahl') status = g ? `Worum wird gespielt? Sie haben ${pfText(pf)}.` : 'Eine Partie?';
      else if (modus === 'ende') status = schluss;
      else if (partie.am === 2) status = partie.nimmt ? `${name} hat eine Mühle und nimmt einen Stein.` : `${name} überlegt.`;
      else if (partie.nimmt) { status = `Mühle! Nehmen Sie einen Stein von ${name}.`; for (const i of M.nehmbar(partie)) nimm.add(i); }
      else {
        const ph = M.phase(partie, 1);
        if (ph === 'setzen') status = `Sie setzen: Tippen Sie auf einen freien Punkt (noch ${partie.hand[1]}).`;
        else {
          status = gewaehlt < 0 ? (ph === 'springen' ? 'Sie dürfen springen: Stein antippen, dann einen freien Punkt.' : 'Sie ziehen: Stein antippen, dann den Nachbarpunkt.') : 'Wohin? Tippen Sie auf einen markierten Punkt.';
          if (gewaehlt >= 0) for (const z of M.zuege(partie, 1)) if (z.von === gewaehlt) ziele.add(z.nach);
        }
      }
      feld.querySelector('.status').textContent = status;
      punkte.forEach((b, i) => {
        const w = partie ? partie.feld[i] : 0, l = partie && partie.letzter;
        b.className = `punkt${w ? ` s${w}` : ''}${i === gewaehlt ? ' wahl' : ''}${ziele.has(i) ? ' ziel' : ''}${nimm.has(i) ? ' nimm' : ''}${l && l.wer === 2 && l.nach === i && modus === 'spiel' ? ' neu' : ''}`;
      });
      const vorrat = (wer) => `<i></i> ${wer === 1 ? 'Sie' : name}: ${M.zahl(partie, wer)} gesetzt${partie.hand[wer] ? `, ${partie.hand[wer]} in der Hand` : ''}`;
      feld.querySelector('.vorrat .a').innerHTML = partie ? vorrat(1) : '';
      feld.querySelector('.vorrat .b').innerHTML = partie ? vorrat(2) : '';
      knoepfe.textContent = '';
      if (modus === 'wahl' || modus === 'ende') {
        if (g) knopf(`Um ${pfText(C.einsatz)}`, () => beginne(C.einsatz), true, pf < C.einsatz);
        knopf(g ? 'Ohne Einsatz' : 'Spielen', () => beginne(0), !g);
        knopf('Aufstehen', () => schliesse());
      } else knopf(partie.zuege > 0 ? 'Aufgeben' : 'Aufstehen', () => schliesse());
      legeSteine();
    }

    // --- Verlauf ---
    function oeffne() {
      modus = 'wahl'; partie = null; gewaehlt = -1; schluss = '';
      sage(TX.setzt);
      zeichne();
    }
    function beginne(e) {
      const g = geld();
      if (e > 0 && (!g || g.pf < e)) { K.ui.meldung(TX.ohnePfennig, 'schlecht'); return; }
      einsatz = e; if (e > 0) g.pf -= e;
      partie = M.neuePartie(beginnt); gewaehlt = -1; modus = 'spiel'; zustand.partien++;
      sage(beginnt === 1 ? TX.beginntSpieler : TX.beginntGegner);
      if (beginnt === 2) uhr = C.bedenkzeit[1];
      beginnt = 3 - beginnt;
      K.ereignisse.melde('muehle', { art: 'beginn', einsatz });
      zeichne();
    }
    function ende() {
      const g = geld(), s = partie.sieger;
      modus = 'ende';
      if (s === 1) { zustand.siege++; if (einsatz && g) g.pf += einsatz * 2; schluss = `Sie haben gewonnen.${einsatz ? ` ${name} schiebt Ihnen ${pfText(einsatz * 2)} hin.` : ''}`; sage(aus(TX.verloren)); }
      else if (s === 2) { zustand.niederlagen++; schluss = `${name} hat gewonnen.${einsatz ? ` Der Einsatz gehört ihm.` : ''}`; sage(aus(TX.gewonnen)); }
      else { zustand.remis++; if (einsatz && g) g.pf += einsatz; schluss = `Unentschieden.${einsatz ? ' Jeder nimmt seinen Einsatz zurück.' : ''}`; sage(TX.remis); }
      K.ereignisse.melde('muehle', { art: 'ende', sieger: s, einsatz });
      einsatz = 0;
      if (K.speichere) K.speichere('auto');
    }
    function nach(ergebnis) {
      ton.stein();
      if (partie.sieger) ende();
      else if (partie.am === 2) uhr = C.bedenkzeit[0] + rnd() * (C.bedenkzeit[1] - C.bedenkzeit[0]) * (partie.nimmt ? 0.6 : 1);
      zeichne();
    }
    // Antippen eines Punkts
    function tippe(i) {
      if (K.spiel.pausiert || modus !== 'spiel' || !partie || partie.sieger || partie.am !== 1) return false;
      if (partie.nimmt) { if (!M.nimm(partie, i)) return false; nach(); return true; }
      if (M.phase(partie, 1) === 'setzen') { if (!M.ziehe(partie, { von: -1, nach: i })) return false; nach(); return true; }
      if (partie.feld[i] === 1) { gewaehlt = gewaehlt === i ? -1 : i; zeichne(); return true; }
      if (gewaehlt < 0 || !M.ziehe(partie, { von: gewaehlt, nach: i })) return false;
      gewaehlt = -1; nach();
      return true;
    }
    function zugGegner() {
      if (partie.nimmt) { M.nimm(partie, M.waehleNehmen(partie, rnd, C.fehler)); nach(); return; }
      const z = M.waehleZug(partie, rnd, C.fehler);
      if (!z) { partie.sieger = 1; ende(); zeichne(); return; }
      if (M.ziehe(partie, z) === 'muehle') sage(aus(TX.muehle));
      nach();
    }
    // Feld schließen; mitten in der Partie heißt das aufgeben
    function schliesse() {
      if (modus === 'spiel' && partie && !partie.sieger && partie.zuege > 0) { zustand.niederlagen++; sage(TX.aufgegeben); K.ereignisse.melde('muehle', { art: 'ende', sieger: 2, einsatz, aufgegeben: true }); }
      else if (modus === 'spiel' && einsatz) { const g = geld(); if (g) g.pf += einsatz; }    // (noch kein Stein gesetzt: Der Einsatz geht zurück)
      modus = 'aus'; partie = null; einsatz = 0; gewaehlt = -1;
      zeichne();
    }

    // --- Platz am Spieltisch ---
    const ziel = I.fuegeZielHinzu({ art: 'muehle', id: 'muehle', x: sx, y: sy, z: sz, r: 1.3, vorrang: 0.4 });
    I.registriere('muehle', {
      symbol: 'brett',
      text: () => (gegnerDa() ? 'Mühle spielen' : null),
      anker: () => ({ x: sx + Math.sin(blick) * 0.42, z: sz + Math.cos(blick) * 0.42, gier: blick }),
      ablauf(c) {
        const S = c.pose, m = c.masse(), py = sy + C.sitzHoehe + 0.1, fx = Math.sin(f.gier), fz = Math.cos(f.gier);
        let k = 1;
        if (c.phase === 'beginn') {
          // (Etappe M7: Wer verrufen ist, dem leiht niemand mehr das Spiel; Schwelle wie Handel im Dorf)
          const g = geld(), A = K.erweiterungen.auftraege;
          if (A && A.stufeAb && !A.stufeAb(K.CONFIG.auftraege.ruf.handelAb)) { sage(TX.verrufen); return true; }
          c.weiter('runter');
        }
        if (c.phase === 'runter') { k = weich(c.t / C.dauer.setzen); if (c.t >= C.dauer.setzen) { oeffne(); c.weiter('spiel'); } }
        else if (c.phase === 'spiel') {
          c.setzeText(modus === 'spiel' && partie && partie.zuege > 0 ? 'Aufgeben' : 'Aufstehen');
          if (c.gedrueckt) schliesse();
          if (modus === 'aus') { c.setzeText(null); c.weiter('hoch'); }
        } else { k = 1 - weich(c.t / C.dauer.setzen); if (c.t >= C.dauer.setzen) return true; }
        S.x = mische(S.x, sx, k); S.z = mische(S.z, sz, k); S.y = mische(S.y, py, k);
        S.neigung = 0.5 * Math.sin(Math.PI * k) + 0.22 * k;
        // die Hände am Tischrand; wer am Zug ist, hält die Rechte über dem Brett
        const g = klemme((k - 0.5) * 2, 0, 1), r = c.rechts(), zieht = modus === 'spiel' && partie && partie.am === 1;
        for (let i = 0; i < 2; i++) {
          const weit = i === r && zieht ? 0.2 : 0;
          S.hand[i].set(tx - fx * (0.3 - weit) + Math.cos(f.gier) * c.seite(i) * 0.17, ty + C.tischHoehe + 0.04 + (weit ? 0.06 + 0.015 * Math.sin(zeit * 2.2) : 0), tz - fz * (0.3 - weit) - Math.sin(f.gier) * c.seite(i) * 0.17);
          S.handGewicht[i] = g * 0.92;
        }
        f.sichtY = f.pos.y - k * (f.pos.y + m.huefte - py);
        return false;
      },
      ende() { if (modus !== 'aus') schliesse(); },
    });

    function schritt(dt) {
      zeit += dt;
      if (modus === 'spiel' && partie && !partie.sieger && partie.am === 2) { uhr -= dt; if (uhr <= 0) zugGegner(); }
    }
    function bild(dt) {
      gruppe.visible = hyp(tx - K.kam.kamera.position.x, tz - K.kam.kamera.position.z) < C.sichtweite;
      // Der Gegner wendet den Oberkörper zum Brett, solange das Feld offen ist
      if (!gegner || !gegner.modell) return;
      const soll = modus !== 'aus' ? 1 : 0;
      if (wende === soll && !soll) return;
      wende += klemme(soll - wende, -dt * 2.5, dt * 2.5);
      // (Vorzeichen: vom Sitz aus liegt der Tisch auf der Seite, zu der sich der Winkel verkürzt)
      let d = Math.atan2(tx - gegner.pos.x, tz - gegner.pos.z) - gegner.gier;
      d = Math.atan2(Math.sin(d), Math.cos(d));
      const w = klemme(d, -C.dreh, C.dreh) * weich(wende);
      gegner.modell.koerper.rotation.y = w;
      if (gegner.modell.kopf) gegner.modell.kopf.rotation.y = klemme(d - w, -0.5, 0.5) * weich(wende);
    }

    return {
      zustand, tippe, beginne, schliesse, oeffne, feld, ziel, gegner, ton, regeln: M, tisch: { x: tx, y: ty, z: tz }, sitz: { x: sx, y: sy, z: sz },
      get partie() { return partie; }, get modus() { return modus; }, get einsatz() { return einsatz; }, get gewaehlt() { return gewaehlt; },
      setzeZufall(fn) { rnd = fn; }, zugGegner, gegnerDa,
      schritt, bild,
      neu() { schliesse(); zustand.partien = 0; zustand.siege = 0; zustand.niederlagen = 0; zustand.remis = 0; beginnt = 1; rnd = zufallsgenerator(1283); },
      lies: () => ({ v: 1, ...zustand }),
      wende(d) { schliesse(); for (const k of Object.keys(zustand)) zustand[k] = Math.max(0, Math.floor(Number(d[k]) || 0)); },
    };
  },
};
