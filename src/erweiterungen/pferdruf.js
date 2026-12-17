// Pferd rufen und anbinden (Experiment, Etappe E9). Ein Pfiff (Knopf „Pfiff“ oben rechts, Taste P) ruft das Pferd:
// Es kommt im Trab, wenn es in Hörweite ist und der gerade Weg frei ist. Am Anbindebalken im Dorf lässt es sich
// anbinden (es geht an seinen Standplatz und bleibt dort, ein Strick führt vom Balken zum Halfter) und wieder lösen;
// wer aufsitzt, bindet es dabei los. Beim Füttern (Etappe E6) senkt es den Kopf zur Hand. Das Verhalten selbst
// steht in src/pferd/pferdverhalten.js (rufe, binde, fuettere); der Zustand „angebunden“ steht im Spielstand.
import * as THREE from 'three';
import { kurztonVon } from '../ton/kurzton.js';
import { PFERDETEXTE as TX } from '../daten/taetigkeiten.js';

export default {
  id: 'pferdruf', reihenfolge: 125,
  erzeuge(K) {
    const C = K.CONFIG.pferdruf, f = K.f, pz = K.pferd.zustand, V = K.pferd.verhalten, ton = kurztonVon(K), I = K.interaktion;
    const zustand = { pfiffe: 0, letzter: null };
    let pause = 0, zeit = 0;
    const frei = () => K.reiten.zustand.zustand === 'frei';
    const abstand = () => Math.hypot(pz.pos.x - f.pos.x, pz.pos.z - f.pos.z);

    // --- Pfiff ---
    function pfeife() {
      if (!K.spiel.laeuft || K.spiel.pausiert || !frei() || pause > 0 || K.tageslauf.imZeitraffer) return null;
      pause = C.pause; zustand.pfiffe++;
      ton.pfiff();
      const e = V.rufe(f.pos);
      zustand.letzter = e;
      if (e === 'ok') { K.ui.meldung(TX.kommt, 'gut', 3000); if (K.pferdeton.wiehern) K.pferdeton.wiehern(Math.max(0.2, 1 - abstand() / C.hoerweite)); }
      else K.ui.meldung(TX[e], '', 3500);
      K.ereignisse.melde('pferd', { art: 'pfiff', ergebnis: e });
      return e;
    }
    const knopf = document.createElement('button');
    knopf.id = 'k-pfiff'; knopf.type = 'button'; knopf.textContent = 'Pfiff'; knopf.className = 'versteckt';
    const leiste = K.ui.hud.querySelector('#hud-rechts');
    if (leiste) leiste.prepend(knopf);
    K.eingabe.taste(knopf, pfeife);
    addEventListener('keydown', (e) => { if (e.code === 'KeyP' && !e.repeat && !K.ui.menueOffen && !(e.target && /INPUT|TEXTAREA/.test(e.target.tagName))) pfeife(); });

    // --- Anbindebalken (Lage aus den Dorfdaten) ---
    const balken = [];
    for (const o of K.DORF.aussen || []) {
      if (o.art !== 'anbinde') continue;
      const x = K.DORF.mitte.x + o.x, z = K.DORF.mitte.z + o.z, dreh = o.dreh || 0;
      // Standplatz: quer zum Balken, auf der Seite ohne Tränke (der Trog steht in den Daten dicht daneben)
      const trog = (K.DORF.aussen || []).find((t) => t.art === 'trog' && Math.hypot(t.x - o.x, t.z - o.z) < 3);
      let nx = Math.sin(dreh), nz = Math.cos(dreh);
      if (trog && (trog.x - o.x) * nx + (trog.z - o.z) * nz > 0) { nx = -nx; nz = -nz; }
      const y = K.gelaende.hoehe(x, z);
      const b = { id: `anbinde${balken.length}`, x, y, z, nx, nz, platz: { x: x + nx * C.abstand, z: z + nz * C.abstand, bx: x, bz: z } };
      // Standpunkt der Figur: neben dem Pferdekopf, am Balken
      b.anker = { x: x + nx * 0.55 + nz * 0.8, z: z + nz * 0.55 - nx * 0.8, gier: Math.atan2(-nx, -nz) };
      // (das Ziel liegt am Knoten, seitlich der Balkenmitte: So bleibt neben dem Pferd Platz für „Apfel geben“)
      b.knoten = { x: x + nz * 0.55, z: z - nx * 0.55 };
      b.ziel = I.fuegeZielHinzu({ art: 'anbinden', id: b.id, x: b.knoten.x, y, z: b.knoten.z, r: 1.5, balken: b });
      balken.push(b);
    }
    let gebunden = null;    // Balken, an dem das Pferd hängt
    function binde(b) {
      gebunden = b; V.binde(b ? b.platz : null);
      K.ereignisse.melde('pferd', { art: b ? 'angebunden' : 'losgebunden' });
    }
    // (Etappe M1: nur anbieten, wenn der Weg zum Standpunkt am Balken frei ist; von der anderen Seite des Balkens aus
    // käme die Figur nicht hin, und der Ablauf bräche wirkungslos ab)
    const wegFrei = (a) => {
      const l = Math.hypot(a.x - f.pos.x, a.z - f.pos.z), n = Math.max(1, Math.ceil(l / 0.25));
      for (let i = 1; i <= n; i++) if (K.physik.blockiert(f.pos.x + ((a.x - f.pos.x) * i) / n, f.pos.z + ((a.z - f.pos.z) * i) / n, f.pos.y, 0.12)) return false;
      return true;
    };
    I.registriere('anbinden', {
      symbol: 'zuegel',
      text(ziel) {
        if (!frei()) return null;
        if (!wegFrei(ziel.balken.anker)) return null;
        if (gebunden === ziel.balken) return 'Pferd losbinden';
        if (gebunden || pz.schwimmt) return null;
        return Math.hypot(pz.pos.x - ziel.balken.x, pz.pos.z - ziel.balken.z) < C.bindeWeite && pz.tempo < 0.4 ? 'Pferd anbinden' : null;
      },
      anker: (ziel) => ziel.balken.anker,
      ablauf(c) {
        const b = c.ziel.balken, S = c.pose;
        if (c.phase === 'beginn') { c.daten.los = gebunden === b; c.daten.getan = false; c.weiter('knoten'); }
        // beide Hände am Balken: den Strick umlegen und festziehen bzw. lösen
        const k = Math.sin(Math.PI * Math.min(1, c.t / C.dauer));
        for (let i = 0; i < 2; i++) {
          const kreis = c.t * 7 + i * Math.PI;
          S.hand[i].set(b.x + b.nz * (0.55 + 0.06 * c.seite(i)) + b.nx * 0.08 * Math.cos(kreis), b.y + 1.06 + 0.07 * Math.sin(kreis), b.z - b.nx * (0.55 + 0.06 * c.seite(i)) + b.nz * 0.08 * Math.cos(kreis));
          S.handGewicht[i] = k;
        }
        S.neigung = 0.14 * k;
        if (c.t >= C.dauer * 0.55 && !c.daten.getan) {
          c.daten.getan = true;
          if (c.daten.los) { binde(null); K.ui.meldung(TX.geloest, '', 2500); }
          else if (Math.hypot(pz.pos.x - b.x, pz.pos.z - b.z) < C.bindeWeite + 1) { binde(b); K.ui.meldung(TX.gebunden, 'gut', 3500); }
          if (K.speichere) K.speichere('auto');
        }
        return c.t >= C.dauer;
      },
    });
    // Wer aufsitzt, bindet das Pferd dabei los
    K.ereignisse.an('reiten', (d) => { if (d.art === 'aufgesessen' && gebunden) binde(null); });
    // Füttern (Etappe E6): Das Pferd senkt den Kopf zur Hand und kaut
    K.ereignisse.an('interaktion', (d) => { if (d.phase === 'start' && d.art === 'tier' && d.ziel && d.ziel.pferd) V.fuettere(C.gabeSek); });
    K.ereignisse.an('tier', (d) => { if (d.art === 'gefuettert' && d.tier === 'pferd') V.fuettere(C.gabeSek); });

    // --- Strick vom Balken zum Halfter: zwei gerade Stücke mit leichtem Durchhang ---
    const strickMat = new THREE.MeshLambertMaterial({ color: 0xb9a57c }), strickGeo = new THREE.CylinderGeometry(0.012, 0.012, 1, 5).translate(0, 0.5, 0).rotateX(Math.PI / 2);
    const strick = [new THREE.Mesh(strickGeo, strickMat), new THREE.Mesh(strickGeo, strickMat)];
    for (const s of strick) { s.visible = false; s.frustumCulled = false; K.szene.add(s); }
    const a = new THREE.Vector3(), m = new THREE.Vector3(), h = new THREE.Vector3();
    function spanne(netz, von, bis) { netz.position.copy(von); netz.lookAt(bis); netz.scale.set(1, 1, Math.max(0.01, von.distanceTo(bis))); }
    function bild(dt) {
      zeit += dt;
      const an = !!gebunden && Math.hypot(pz.pos.x - K.kam.kamera.position.x, pz.pos.z - K.kam.kamera.position.z) < 90;
      for (const s of strick) s.visible = an;
      if (an) {
        const b = gebunden, kopf = K.pferd.modell.kopf, k = K.pferd.modell.massstab || 1;
        kopf.updateWorldMatrix(true, false);
        h.set(0, 0.2 * k, 0.1 * k); kopf.localToWorld(h);                 // unter dem Kinn, am Halfter
        a.set(b.knoten.x, b.y + 1.06, b.knoten.z);
        // (zu weit: Der Strick spannt sich; sonst hängt er durch)
        const d = a.distanceTo(h);
        m.copy(a).add(h).multiplyScalar(0.5); m.y -= Math.max(0.03, 0.42 - 0.18 * d);
        spanne(strick[0], a, m); spanne(strick[1], m, h);
      }
      // Knopf „Pfiff“: nur zu Fuß, wenn das Pferd nicht ohnehin daneben steht und nicht angebunden ist
      const zeige = K.spiel.laeuft && frei() && !gebunden && abstand() > C.knopfAb && !I.aktiv;
      if (knopf.classList.contains('versteckt') === zeige) knopf.classList.toggle('versteckt', !zeige);
    }
    function schritt(dt) { if (pause > 0) pause -= dt; }

    return {
      zustand, balken, pfeife, binde, strick, knopf, ton,
      get gebunden() { return gebunden; },
      schritt, bild,
      neu() { gebunden = null; V.binde(null); pause = 0; },
      lies: () => ({ v: 1, gebunden: gebunden ? balken.indexOf(gebunden) : -1 }),
      wende(d) {
        const b = Number.isInteger(d.gebunden) ? balken[d.gebunden] : null;
        gebunden = null; V.binde(null);
        // (nur wenn das Pferd auch wirklich am Balken steht und niemand im Sattel sitzt)
        if (b && frei() && Math.hypot(pz.pos.x - b.x, pz.pos.z - b.z) < C.bindeWeite) { gebunden = b; V.binde(b.platz); }
        pause = 0;
      },
    };
  },
};
