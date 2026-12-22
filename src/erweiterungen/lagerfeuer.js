// Lagerfeuer (Experiment, Etappe E9): Mit einem Holzscheit lässt sich an einer freien, trockenen Stelle im Freien ein
// Feuer anlegen (Knopf am Holzscheit im Inventar): hinknien, schichten, mit Feuerstahl und Feuerstein Funken schlagen,
// anblasen. Es brennt eine begrenzte Zeit (Spielstunden je Scheit), lässt sich nähren, wärmt und trocknet wie die
// Feuerstellen des Dorfs (es steht in deren Liste: Wärme, Knistern und Licht kommen von dort; das Licht stammt aus
// dem Vorrat des Dorfs, ein eigenes gibt es nicht), raucht, entzündet die Fackel, und auf dem Stein daneben kann die
// Figur rasten (Zeitraffer). Höchstens zwei eigene Feuer zugleich; sie stehen im Spielstand.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { kurztonVon } from '../ton/kurzton.js';
import { FEUERTEXTE as TX } from '../daten/taetigkeiten.js';
import { hyp } from '../kern/mathe.js';
import { zufallsgenerator } from '../kern/rauschen.js';

const weich = (t) => { t = Math.max(0, Math.min(1, t)); return t * t * (3 - 2 * t); };
const klemme = (v, a, b) => Math.max(a, Math.min(b, v));
const mische = (a, b, t) => a + (b - a) * t;

export default {
  id: 'lagerfeuer', reihenfolge: 120,
  erzeuge(K) {
    const C = K.CONFIG.lagerfeuer, D = C.dauer, f = K.f, gel = K.gelaende, I = K.interaktion, ton = kurztonVon(K);
    const liste = [];                       // eigene Feuer, das älteste zuerst
    const gruppe = new THREE.Group(); gruppe.name = 'lagerfeuer';
    K.szene.add(gruppe);
    const matFest = new THREE.MeshLambertMaterial({ vertexColors: true });
    const matFlamme = new THREE.MeshBasicMaterial({ color: 0xff9a3c }), matKern = new THREE.MeshBasicMaterial({ color: 0xffe08a });
    const geoFlamme = new THREE.ConeGeometry(0.2, 0.55, 7).translate(0, 0.27, 0), geoKern = new THREE.ConeGeometry(0.11, 0.34, 6).translate(0, 0.17, 0);
    let nummer = 0, zeit = 0, erzwinge = null;
    const zufall = zufallsgenerator(K.WELT.seed + 1184);   // (Zündversuche: gleiche Folge in jeder Sitzung)
    const jetzt = () => K.tageslauf.zustand.stunden;
    const hat = (art) => K.inventar.zustand.sachen[art] || 0;
    const melde = (text, art = '', dauer = 3500) => K.ui.meldung(text, art, dauer);

    // --- Gestalt: Steinkranz, Asche, Scheite und ein flacher Stein zum Sitzen (ein Netz je Feuer) ---
    function gefaerbt(g, hex, streu = 0) {
      g = g.index ? g.toNonIndexed() : g;
      const c = new THREE.Color(hex), n = g.attributes.position.count, a = new Float32Array(n * 3);
      for (let i = 0; i < n; i++) { const h = 1 + streu * (Math.sin(i * 12.9898) * 0.5); a[i * 3] = c.r * h; a[i * 3 + 1] = c.g * h; a[i * 3 + 2] = c.b * h; }
      g.setAttribute('color', new THREE.BufferAttribute(a, 3));
      g.deleteAttribute('uv');
      return g;
    }
    function baueGeometrie(q, scheite) {
      const teile = [];
      // (Etappe M5: Beim Anlegen kommen die Steine des Kranzes und das Reisig nach und nach dazu)
      const steine = q.steine ?? 9;
      for (let i = 0; i < steine; i++) {
        const w = (i / 9) * Math.PI * 2 + 0.2, r = 0.46 + 0.04 * Math.sin(i * 3.1), s = 0.1 + 0.03 * Math.sin(i * 1.7 + 1);
        teile.push(gefaerbt(new THREE.DodecahedronGeometry(s, 0).scale(1.25, 0.8, 1).rotateY(i * 1.3).translate(Math.sin(w) * r, s * 0.45, Math.cos(w) * r), 0x8f8a80, 0.25));
      }
      teile.push(gefaerbt(new THREE.CylinderGeometry(0.38, 0.4, 0.03, 9).translate(0, 0.015, 0), q.zustand === 'geschichtet' ? 0x5a4c3c : 0x3a3632));
      if (q.reisig ?? true) for (let i = 0; i < 7; i++) teile.push(gefaerbt(new THREE.CylinderGeometry(0.008, 0.01, 0.34, 3).rotateX(Math.PI / 2 - 0.1).rotateY(i * 0.9 + 0.2).translate(Math.sin(i * 2.3) * 0.05, 0.04, Math.cos(i * 2.3) * 0.05), q.zustand === 'erloschen' ? 0x2a2522 : 0x7a6244, 0.3));
      for (let i = 0; i < scheite; i++) teile.push(gefaerbt(new THREE.CylinderGeometry(0.045, 0.05, 0.6, 6).rotateX(Math.PI / 2 - 0.22).rotateY(i * 2.1 + 0.3).translate(0, 0.1, 0), q.zustand === 'erloschen' ? 0x2a2522 : 0x6b4a30, 0.2));
      // Sitzstein: in Richtung q.gier neben dem Feuer, auf seiner eigenen Geländehöhe
      const sx = Math.sin(q.gier) * C.sitzAbstand, sz = Math.cos(q.gier) * C.sitzAbstand;
      teile.push(gefaerbt(new THREE.DodecahedronGeometry(0.3, 1).scale(1.1, 0.62, 0.9).rotateY(q.gier).translate(sx, q.sitzY - q.y + 0.1, sz), 0x9a958a, 0.18));
      return mergeGeometries(teile);
    }
    function erneuereGestalt(q, scheite = 3) {
      const g = baueGeometrie(q, scheite);
      if (q.netz) { q.netz.geometry.dispose(); q.netz.geometry = g; }
      else { q.netz = new THREE.Mesh(g, matFest); q.netz.receiveShadow = true; q.gruppe.add(q.netz); }
      q.scheite = scheite;
    }

    // --- Feuer anlegen, entzünden, löschen ---
    function lege(x, z, gier, zustand = 'geschichtet', bis = 0) {
      while (liste.length >= C.hoechstens) entferne(liste[0]);
      const y = gel.hoehe(x, z), nr = ++nummer;
      const q = { nr, id: `lager${nr}`, x, y, z, gier, zustand, bis, wuchs: zustand === 'brennt' ? 1 : 0, gruppe: new THREE.Group(), netz: null, scheite: 0 };
      q.sitzX = x + Math.sin(gier) * C.sitzAbstand; q.sitzZ = z + Math.cos(gier) * C.sitzAbstand; q.sitzY = gel.hoehe(q.sitzX, q.sitzZ);
      q.gruppe.position.set(x, y, z);
      q.flamme = new THREE.Group(); q.flamme.position.y = 0.12;
      q.aussen = new THREE.Mesh(geoFlamme, matFlamme); q.kern = new THREE.Mesh(geoKern, matKern);
      q.flamme.add(q.aussen, q.kern); q.flamme.visible = false;
      q.gruppe.add(q.flamme);
      erneuereGestalt(q, zustand === 'geschichtet' ? 0 : 3);
      gruppe.add(q.gruppe);
      // Eintrag für die Feuerliste des Dorfs (Wärme, Knistern, Licht), solange es brennt
      q.dorf = { id: q.id, x, y: y + 0.3, z, innen: false, deckeY: Infinity, flamme: q.flamme, aussen: q.aussen, kern: q.kern, versatz: nr * 1.9, flackern: 1, fremd: true, kraft: 1 };
      // Ziele: Mitte (nachlegen, neu entfachen), Fackel (eingebaute Art „feuer“), Sitzstein
      q.zielMitte = I.fuegeZielHinzu({ art: 'lagerfeuer', id: q.id, x, y, z, r: 1.7, vorrang: 0.3, q, aktiv: false });
      q.zielFackel = I.fuegeZielHinzu({ art: 'feuer', id: `${q.id}-fackel`, x, y, z, r: 1.7, feuer: q.dorf, aktiv: false });
      q.zielSitz = I.fuegeZielHinzu({ art: 'lagerrast', id: `${q.id}-sitz`, x: q.sitzX, y: q.sitzY, z: q.sitzZ, r: 1.1, vorrang: 0.5, q, aktiv: false });
      // (solange es brennt, steht es im Weg: Figur und Pferd laufen nicht durch die Flammen)
      q.koerper = K.physik.zylinder({ x, z, r: 0.4, y0: y - 0.3, y1: y + 0.75 }); q.koerper.aus = true;
      liste.push(q);
      setze(q, zustand);
      return q;
    }
    function setze(q, zustand) {
      const vorher = q.zustand;
      q.zustand = zustand;
      const brennt = zustand === 'brennt', i = K.dorf.feuer.indexOf(q.dorf);
      if (brennt && i < 0) K.dorf.feuer.push(q.dorf); else if (!brennt && i >= 0) K.dorf.feuer.splice(i, 1);
      q.flamme.visible = brennt; q.koerper.aus = !brennt;
      q.zielMitte.aktiv = zustand !== 'geschichtet'; q.zielFackel.aktiv = brennt; q.zielSitz.aktiv = zustand !== 'geschichtet';
      if (vorher !== zustand && zustand !== 'geschichtet') erneuereGestalt(q, 3);
    }
    function entferne(q) {
      const i = liste.indexOf(q);
      if (i < 0) return;
      setze(q, 'erloschen');
      liste.splice(i, 1);
      for (const t of [q.zielMitte, q.zielFackel, q.zielSitz]) I.entferneZiel(t);
      gruppe.remove(q.gruppe); q.netz.geometry.dispose();
    }
    function entzuende(q) {
      q.bis = jetzt() + C.stundenJeScheit; q.wuchs = 0;
      setze(q, 'brennt');
      K.ereignisse.melde('lagerfeuer', { art: 'entzuendet', id: q.id, x: q.x, z: q.z });
    }
    // Holz nachlegen: true, wenn noch Platz für ein Scheit war
    function naehre(q) {
      const rest = Math.max(0, q.bis - jetzt());
      if (rest > C.hoechstStunden - C.stundenJeScheit * 0.5) return false;
      q.bis = jetzt() + Math.min(C.hoechstStunden, rest + C.stundenJeScheit);
      K.ereignisse.melde('lagerfeuer', { art: 'genaehrt', id: q.id });
      return true;
    }
    const rest = (q) => (q.zustand === 'brennt' ? Math.max(0, q.bis - jetzt()) : 0);

    // --- Stelle prüfen: frei, trocken, im Freien, nicht zu steil ---
    const g2 = { x: 0, z: 0 };
    function pruefeStelle() {
      if (K.reiten.zustand.zustand !== 'frei') return { grund: 'zuFuss' };
      if (I.aktiv || !f.amBoden || f.schwimmt) return { grund: 'eng' };
      const x = f.pos.x + Math.sin(f.gier) * C.abstand, z = f.pos.z + Math.cos(f.gier) * C.abstand;
      if (K.dorf.innen(f.pos.x, f.pos.z) || K.dorf.innen(x, z)) return { grund: 'drinnen' };
      const art = gel.untergrund(x, z);
      if (gel.wassertiefe(x, z) > 0 || gel.wassertiefe(f.pos.x, f.pos.z) > 0 || art === 'wasser' || art === 'matsch' || art === 'eis') return { grund: 'nass' };
      const y = gel.hoehe(x, z);
      if (Math.abs(y - f.pos.y) > 0.4 || K.physik.blockiert(x, z, y, C.hausAbstand)) return { grund: 'eng' };
      gel.gefaelle(x, z, g2);
      if (hyp(g2.x, g2.z) > C.neigungMax) return { grund: 'steil' };
      return { ok: true, x, z };
    }
    const naechstes = (weite) => liste.reduce((b, q) => { const d = hyp(q.x - f.pos.x, q.z - f.pos.z); return d < weite && (!b || d < b.d) ? { q, d } : b; }, null);

    // --- Haltungen ---
    // Knien auf dem rechten Knie vor dem Feuer (k: 0 Stand … 1 unten)
    function knie(c, k) {
      const S = c.pose, m = c.masse(), r = c.rechts(), fx = Math.sin(f.gier), fz = Math.cos(f.gier);
      S.y = mische(S.y, f.pos.y + m.unterschenkel * 0.92 + 0.1, k);
      S.x += fx * 0.06 * k; S.z += fz * 0.06 * k; S.neigung = 0.42 * k;
      S.fuss[r].x -= fx * 0.42 * k; S.fuss[r].z -= fz * 0.42 * k; S.fuss[r].neigung = 1.1 * k; S.fuss[r].y += 0.03 * k;
      S.fuss[1 - r].x += fx * 0.14 * k; S.fuss[1 - r].z += fz * 0.14 * k;
      f.sichtY = f.pos.y - 0.45 * k;
    }
    const zurMitte = (q, hoehe, aus) => aus.set(q.x, q.y + hoehe, q.z);

    // --- Funken (wenige Punkte, nur während des Schlagens sichtbar) ---
    const FUNKEN = 10, funkenGeo = new THREE.BufferGeometry(), funkenPos = new Float32Array(FUNKEN * 3), funkenV = [];
    funkenGeo.setAttribute('position', new THREE.BufferAttribute(funkenPos, 3));
    for (let i = 0; i < FUNKEN; i++) funkenV.push({ x: 0, y: 0, z: 0, leben: 0 });
    const funken = new THREE.Points(funkenGeo, new THREE.PointsMaterial({ color: 0xffc66a, size: 0.045, sizeAttenuation: true, fog: false }));
    funken.frustumCulled = false; funken.visible = false;
    gruppe.add(funken);
    function schlageFunken(x, y, z) {
      for (let i = 0; i < FUNKEN; i++) {
        const v = funkenV[i], w = i * 2.4 + zeit * 7;
        funkenPos[i * 3] = x; funkenPos[i * 3 + 1] = y; funkenPos[i * 3 + 2] = z;
        v.x = Math.sin(w) * (0.3 + 0.5 * ((i * 7) % 5) / 5); v.z = Math.cos(w) * (0.3 + 0.5 * ((i * 3) % 5) / 5); v.y = -0.2 - 0.25 * (i % 3); v.leben = 0.22 + 0.03 * (i % 4);
      }
      funken.visible = true; funkenGeo.attributes.position.needsUpdate = true;
    }
    function bewegeFunken(dt) {
      if (!funken.visible) return;
      let lebt = false;
      for (let i = 0; i < FUNKEN; i++) {
        const v = funkenV[i];
        if (v.leben <= 0) { funkenPos[i * 3 + 1] = -999; continue; }
        v.leben -= dt; v.y -= 2.5 * dt; lebt = true;
        funkenPos[i * 3] += v.x * dt; funkenPos[i * 3 + 1] += v.y * dt; funkenPos[i * 3 + 2] += v.z * dt;
      }
      funkenGeo.attributes.position.needsUpdate = true;
      if (!lebt) funken.visible = false;
    }

    // --- Ablauf: Feuer anlegen bzw. ein erloschenes neu entfachen ---
    const zielNeu = I.fuegeZielHinzu({ art: 'feueranlegen', id: 'feueranlegen', x: 0, y: -999, z: 0, r: 0, aktiv: false });
    function anlegen(c, q, neu) {
      const S = c.pose, r = c.rechts(), l = 1 - r, fx = Math.sin(f.gier), fz = Math.cos(f.gier), qx = Math.cos(f.gier), qz = -Math.sin(f.gier);
      const abbruch = c.gedrueckt || (c.t > 0.25 && hyp(c.stick.x, c.stick.y) > 0.5);
      // (Etappe M5: mehr Handgriffe, und das Zünden gelingt nicht sofort)
      if (c.phase === 'knien') {
        c.setzeText('Abbrechen');
        knie(c, weich(c.t / D.knien));
        if (c.t >= D.knien) { c.daten.versuch = 0; c.daten.erstickt = false; if (neu) { q.steine = 0; q.reisig = false; erneuereGestalt(q, 0); } c.weiter(neu ? 'platz' : 'schichten'); }
      } else if (c.phase === 'platz') {
        // den Boden freiräumen (die Hände streichen Laub und Schnee zur Seite) und die Steine des Kranzes setzen
        knie(c, 1);
        const n = Math.min(9, Math.floor((c.t / D.platz) * 10));
        if (n > q.steine) { q.steine = n; erneuereGestalt(q, 0); if (n % 3 === 0) ton.stein(); }
        for (let i = 0; i < 2; i++) {
          const a = Math.sin(c.t * 4.4 + i * Math.PI), seite = c.seite(i);
          S.hand[i].set(q.x - fx * 0.12 + qx * seite * (0.18 + 0.22 * a), q.y + 0.06 + 0.05 * Math.max(0, -a), q.z - fz * 0.12 + qz * seite * (0.18 + 0.22 * a));
          S.handGewicht[i] = 0.95;
        }
        S.neigung += 0.12;
        if (c.t >= D.platz) { q.steine = 9; c.weiter('reisig'); }
      } else if (c.phase === 'reisig') {
        // dürres Reisig in die Mitte legen und zusammenschieben
        knie(c, 1);
        if (c.t > D.reisig * 0.45 && !q.reisig) { q.reisig = true; erneuereGestalt(q, 0); }
        for (let i = 0; i < 2; i++) {
          const a = Math.max(0, Math.sin(c.t * 3.6 + i * Math.PI));
          S.hand[i].set(mische(f.pos.x + fx * 0.3, q.x, a) + qx * c.seite(i) * 0.1, q.y + 0.08 + 0.18 * (1 - a), mische(f.pos.z + fz * 0.3, q.z, a) + qz * c.seite(i) * 0.1);
          S.handGewicht[i] = 0.95;
        }
        if (c.t >= D.reisig) c.weiter('schichten');
      } else if (c.phase === 'schichten') {
        knie(c, 1);
        // die Hände tragen im Wechsel die Scheite zur Mitte und lehnen sie aneinander
        const n = Math.min(3, Math.floor((c.t / D.schichten) * 3 + 0.5));
        if (q.zustand === 'geschichtet' && n > q.scheite) erneuereGestalt(q, n);
        for (let i = 0; i < 2; i++) {
          const a = Math.max(0, Math.sin(c.t * 4.2 + i * Math.PI));
          S.hand[i].set(mische(f.pos.x + fx * 0.3, q.x, a) + qx * c.seite(i) * 0.12, q.y + 0.16 + 0.22 * (1 - a), mische(f.pos.z + fz * 0.3, q.z, a) + qz * c.seite(i) * 0.12);
          S.handGewicht[i] = 0.95;
        }
        if (c.t >= D.schichten) { c.daten.schlag = 0; c.weiter('funken'); }
      } else if (c.phase === 'funken') {
        knie(c, 1);
        // die Linke hält den Feuerstein mit dem Zunder dicht über dem Reisig, die Rechte schlägt den Stahl daran herab
        const takt = D.funken / C.schlaege, u = (c.t % takt) / takt, hieb = u < 0.35 ? weich(u / 0.35) : 1 - weich((u - 0.35) / 0.65);
        const hx = mische(f.pos.x, q.x, 0.72), hz = mische(f.pos.z, q.z, 0.72), hy = q.y + 0.3;
        S.hand[l].set(hx + qx * c.seite(l) * 0.05, hy, hz + qz * c.seite(l) * 0.05); S.handGewicht[l] = 1;
        S.hand[r].set(hx + qx * c.seite(r) * 0.06, hy + 0.04 + 0.22 * (1 - hieb), hz + qz * c.seite(r) * 0.06); S.handGewicht[r] = 1;
        const nr = Math.floor((c.t - takt * 0.35) / takt) + 1;
        if (nr > c.daten.schlag && c.daten.schlag < C.schlaege) { c.daten.schlag = nr; ton.stahl(); schlageFunken(hx, hy, hz); }
        if (c.t >= D.funken) {
          // Fängt der Zunder? Der erste Versuch nie, dann immer wahrscheinlicher; Nässe macht es schwerer
          const w = K.wetter.zustand, nass = Math.max(w.regenfall || 0, w.schneefall || 0, w.bodenNass > 0.6 ? 0.5 : 0);
          const chance = (C.zuendChance[Math.min(c.daten.versuch, C.zuendChance.length - 1)] ?? 1) - (c.daten.versuch < C.zuendChance.length - 1 ? nass * C.naesseMalus : 0);
          c.daten.versuch++;
          if (zufall() >= chance) {
            if (c.daten.versuch === 1) melde(TX.zunderNicht, '', 2200);
            c.daten.schlag = 0; c.weiter('pause');
          } else {
            if (!K.inventar.gib('holzscheit')) { melde(TX.keinHolz, 'schlecht'); if (neu) entferne(q); return true; }
            entzuende(q); q.wuchs = 0.08;
            K.ui.aktualisiereInventar && K.ui.aktualisiereInventar();
            melde(TX.zunderGlimmt, '', 2200);
            c.setzeText(null); c.weiter('anblasen');
          }
        }
      } else if (c.phase === 'pause') {
        // kurz absetzen, den Zunder zurechtzupfen, dann noch einmal
        knie(c, 1);
        const k = Math.sin(Math.PI * klemme(c.t / 0.7, 0, 1));
        S.hand[l].set(mische(f.pos.x, q.x, 0.6), q.y + 0.25 + 0.05 * k, mische(f.pos.z, q.z, 0.6)); S.handGewicht[l] = 0.9;
        S.hand[r].set(mische(f.pos.x, q.x, 0.55) + qx * c.seite(r) * 0.08, q.y + 0.3 + 0.08 * k, mische(f.pos.z, q.z, 0.55) + qz * c.seite(r) * 0.08); S.handGewicht[r] = 0.9;
        if (c.t >= 0.7) c.weiter('funken');
      } else if (c.phase === 'anblasen') {
        // tief vorgebeugt in die Glut blasen: Die Flamme wächst; die junge Flamme kann einmal wieder ersticken
        knie(c, 1);
        const k = Math.sin(Math.PI * klemme((c.t % 1.1) / 1.1, 0, 1));
        S.neigung += 0.38 * (0.5 + 0.5 * k);
        for (let i = 0; i < 2; i++) { S.hand[i].set(mische(f.pos.x, q.x, 0.55) + qx * c.seite(i) * 0.2, q.y + 0.08, mische(f.pos.z, q.z, 0.55) + qz * c.seite(i) * 0.2); S.handGewicht[i] = 0.9; }
        const a = c.t / D.anblasen;
        if (c.daten.erstickWurf === undefined) c.daten.erstickWurf = zufall() < C.erstickt;
        if (!c.daten.erstickt && c.daten.erstickWurf && a > 0.45) {
          c.daten.erstickt = true; q.wuchs = 0.06; melde(TX.erstickt, '', 2200); c.weiter('anblasen');
          return false;
        }
        q.wuchs = klemme(0.08 + a * 0.92, 0.08, 1);
        if (c.t >= D.anblasen) { q.wuchs = 1; melde(TX.brennt, 'gut'); c.weiter('auf'); }
        return false;
      } else {
        knie(c, 1 - weich(c.t / D.auf));
        if (c.t >= D.auf) { K.speichere && K.speichere('auto'); return true; }
        return false;
      }
      // (vor dem Entzünden jederzeit abbrechbar: Die Schichtung verschwindet, das Scheit bleibt im Inventar)
      if (abbruch) { if (neu) entferne(q); c.setzeText(null); return true; }
      return false;
    }
    I.registriere('feueranlegen', {
      symbol: 'feuer',
      text: () => null,
      anker: () => ({ x: f.pos.x, z: f.pos.z, gier: f.gier }),
      ablauf(c) {
        if (c.phase === 'beginn') { c.daten.q = lege(zielNeu.x, zielNeu.z, f.gier + Math.PI / 2); c.weiter('knien'); }
        return anlegen(c, c.daten.q, true);
      },
      ende(c, abgebrochen) { const q = c.daten.q; if (q && q.zustand === 'geschichtet') entferne(q); zielNeu.aktiv = false; },
    });

    // --- Mitte des Feuers: Holz nachlegen bzw. ein erloschenes neu entfachen ---
    function buecke(c, k, q) {
      const S = c.pose, r = c.rechts();
      S.y -= 0.3 * k; S.neigung = 0.6 * k;
      zurMitte(q, 0.22, S.hand[r]); S.handGewicht[r] = k;
    }
    I.registriere('lagerfeuer', {
      symbol: 'feuer',
      text(ziel) {
        const q = ziel.q;
        if (q.zustand === 'erloschen') return hat('holzscheit') ? 'Feuer neu entfachen' : null;
        if (erzwinge === q) return 'Holz nachlegen';
        if (!hat('holzscheit')) return null;
        // (solange die Fackel nicht brennt, bleibt „Fackel entzünden“ vorn; ein fast niedergebranntes Feuer geht vor)
        return K.fackel.zustand.an || rest(q) < C.knapp ? 'Holz nachlegen' : null;
      },
      naehe: 1.0,
      ablauf(c) {
        const q = c.ziel.q;
        if (c.phase === 'beginn') { c.daten.neu = q.zustand === 'erloschen'; c.daten.gelegt = false; c.weiter(c.daten.neu ? 'knien' : 'legen'); }
        if (c.daten.neu) return anlegen(c, q, false);
        buecke(c, Math.sin(Math.PI * klemme(c.t / D.nachlegen, 0, 1)), q);
        if (c.t >= D.nachlegen * 0.5 && !c.daten.gelegt) {
          c.daten.gelegt = true;
          if (q.zustand !== 'brennt' || !hat('holzscheit')) return true;
          if (naehre(q)) { K.inventar.gib('holzscheit'); melde(TX.nachgelegt, 'gut', 2500); } else melde(TX.voll);
        }
        return c.t >= D.nachlegen;
      },
      ende() { erzwinge = null; },
    });

    // --- Sitzstein: am Feuer rasten (Zeitraffer um eine Stunde; Bedienelement oder Stick beendet es) ---
    I.registriere('lagerrast', {
      symbol: 'sitzen',
      text: (ziel) => (ziel.q.zustand === 'brennt' ? 'Am Feuer rasten' : 'Hinsetzen'),
      anker(ziel) { const q = ziel.q, gier = Math.atan2(q.x - q.sitzX, q.z - q.sitzZ); return { x: q.sitzX + Math.sin(gier) * 0.42, z: q.sitzZ + Math.cos(gier) * 0.42, gier }; },
      ablauf(c) {
        const q = c.ziel.q, S = c.pose, m = c.masse(), py = q.sitzY + 0.3 + 0.1, fx = Math.sin(f.gier), fz = Math.cos(f.gier);
        let k = 1;
        if (c.phase === 'beginn') c.weiter('runter');
        if (c.phase === 'runter') {
          k = weich(c.t / D.setzen);
          if (c.t >= D.setzen) { c.daten.rast = q.zustand === 'brennt'; c.daten.lief = false; if (c.daten.rast) K.tageslauf.vergehen(C.rastStunden); c.weiter('halten'); }
        } else if (c.phase === 'halten') {
          c.setzeText('Aufstehen');
          if (c.raffer) c.daten.lief = true;
          if (c.daten.rast && c.daten.lief && !c.raffer) { c.daten.rast = false; melde(TX.gerastet, 'gut', 3000); }
          if (c.gedrueckt || (c.t > 0.4 && hyp(c.stick.x, c.stick.y) > 0.5)) { if (c.raffer) K.tageslauf.abbrechen(); c.setzeText(null); c.weiter('hoch'); }
        } else { k = 1 - weich(c.t / D.setzen); if (c.t >= D.setzen) return true; }
        // (mit dem Rücken zum Stein: Das Becken wandert beim Setzen nach hinten auf den Stein, der Blick bleibt zum Feuer)
        S.x = mische(S.x, q.sitzX, k); S.z = mische(S.z, q.sitzZ, k); S.y = mische(S.y, py, k);
        S.neigung = 0.5 * Math.sin(Math.PI * k) + 0.16 * k + (c.phase === 'halten' ? 0.012 * Math.sin(zeit * 1.4) : 0);
        // die Hände zum Feuer gestreckt
        const g = klemme((k - 0.5) * 2, 0, 1);
        for (let i = 0; i < 2; i++) { S.hand[i].set(S.x + fx * 0.42 + Math.cos(f.gier) * c.seite(i) * 0.16, S.y + 0.16, S.z + fz * 0.42 - Math.sin(f.gier) * c.seite(i) * 0.16); S.handGewicht[i] = g * 0.9; }
        f.sichtY = f.pos.y - k * (f.pos.y + m.huefte - py);
        return false;
      },
      ende(c) { if (c.daten.rast && K.tageslauf.imZeitraffer) K.tageslauf.abbrechen(); },
    });

    // --- Knopf am Holzscheit im Inventar ---
    function ausInventar() {
      if (!hat('holzscheit')) { melde(TX.keinHolz, 'schlecht'); return; }
      const nah = naechstes(C.nachlegenNah), p = nah ? null : pruefeStelle();
      if (K.reiten.zustand.zustand !== 'frei') { melde(TX.zuFuss, 'schlecht'); return; }
      if (!nah && !p.ok) { melde(TX[p.grund], 'schlecht'); return; }
      if (nah && nah.q.zustand === 'brennt' && rest(nah.q) > C.hoechstStunden - C.stundenJeScheit * 0.5) { melde(TX.voll); return; }
      if (K.ui.menueOffen) { K.ui.schliesseMenue(); K.spiel.pausiert = false; K.eingabe.setzeAktiv(true); }
      if (I.aktiv || K.tageslauf.imZeitraffer) return;
      let ziel = zielNeu;
      if (nah) { ziel = nah.q.zielMitte; erzwinge = nah.q; }
      else { zielNeu.x = p.x; zielNeu.z = p.z; zielNeu.y = gel.hoehe(p.x, p.z); zielNeu.aktiv = true; }
      I.zustand.kandidat = ziel;
      I.starte();
    }

    // --- Rauch: steigt auf und zieht mit dem Wind (wie an den Feuerstellen des Dorfs, so viele Wolken wie dort) ---
    const RJ = C.rauch, rauch = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.2, 1), new THREE.MeshLambertMaterial({ color: 0xb8b3aa, emissive: 0x2a2826, transparent: true, opacity: 0.26, depthWrite: false }), C.hoechstens * RJ);
    rauch.frustumCulled = false; rauch.visible = false;
    gruppe.add(rauch);
    const mat = new THREE.Matrix4(), qI = new THREE.Quaternion(), sk = new THREE.Vector3(), ps = new THREE.Vector3();
    function bild(dt) {
      zeit += dt;
      bewegeFunken(dt);
      if (!liste.length) { rauch.visible = false; return; }
      const kp = K.kam.kamera.position, KD = K.CONFIG.dorf, zahl = Math.min(RJ, K.dorf.stufe.rauch), w = K.wetter.zustand;
      const wx = Math.sin(w.windRichtung) * w.windStaerke, wz = Math.cos(w.windRichtung) * w.windStaerke;
      let brennt = false;
      liste.forEach((q, fi) => {
        q.gruppe.visible = hyp(q.x - kp.x, q.z - kp.z) < C.sichtweite;
        const an = q.zustand === 'brennt' && q.gruppe.visible, kraft = q.dorf.kraft * q.wuchs;
        if (an) { brennt = true; q.flamme.scale.setScalar(0.35 + 0.65 * kraft); }
        for (let i = 0; i < RJ; i++) {
          const t = (zeit * KD.rauchTempo + i / zahl + q.nr * 0.37) % 1, zug = t * t * KD.rauchWind;
          const s = an && i < zahl ? (0.5 + 1.7 * t) * Math.min(1, t * 8) * Math.min(1, (1 - t) * 4) * (0.5 + 0.5 * kraft) : 0;
          ps.set(q.x + wx * zug + Math.sin(t * 7 + i * 2.1) * 0.12, q.y + 0.6 + t * KD.rauchHoehe, q.z + wz * zug + Math.cos(t * 6 + i * 1.7) * 0.12);
          rauch.setMatrixAt(fi * RJ + i, mat.compose(ps, qI, sk.setScalar(Math.max(0.0001, s))));
        }
      });
      for (let i = liste.length * RJ; i < C.hoechstens * RJ; i++) rauch.setMatrixAt(i, mat.compose(ps, qI, sk.setScalar(0.0001)));
      rauch.visible = brennt; rauch.instanceMatrix.needsUpdate = true;
    }

    // --- Brenndauer (in Spielzeit: Der Zeitraffer zehrt mit) ---
    function schritt() {
      for (const q of liste) {
        if (q.zustand !== 'brennt') continue;
        const r = q.bis - jetzt();
        q.dorf.kraft = klemme(0.3 + 0.7 * (r / C.glutStunden), 0.3, 1);
        if (r <= 0) { setze(q, 'erloschen'); if (hyp(q.x - f.pos.x, q.z - f.pos.z) < 30) melde(TX.erloschen); K.ereignisse.melde('lagerfeuer', { art: 'erloschen', id: q.id }); }
      }
    }
    function leere() { while (liste.length) entferne(liste[0]); erzwinge = null; }

    return {
      liste, lege, entzuende, naehre, entferne, rest, pruefeStelle, ausInventar, ton, rauch, funken,
      schritt, bild,
      neu: leere,
      lies: () => ({ v: 1, feuer: liste.filter((q) => q.zustand !== 'geschichtet').map((q) => [+q.x.toFixed(2), +q.z.toFixed(2), +q.gier.toFixed(2), q.zustand === 'brennt' ? +q.bis.toFixed(3) : 0]) }),
      wende(d) {
        leere();
        for (const a of Array.isArray(d.feuer) ? d.feuer.slice(-C.hoechstens) : []) {
          if (!Array.isArray(a) || !a.slice(0, 4).every(Number.isFinite)) continue;
          lege(a[0], a[1], a[2], a[3] > jetzt() ? 'brennt' : 'erloschen', a[3]);
        }
      },
      aktion(name) { if (name !== 'feuerAnlegen') return false; ausInventar(); return true; },
    };
  },
};
