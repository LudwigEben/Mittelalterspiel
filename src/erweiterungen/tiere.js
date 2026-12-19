// Tiere (Experiment, Etappe E6): Hoftiere im Dorf, Wild am Waldrand, Enten auf dem Teich, Vögel am Himmel.
// Jede Art hat ein einfaches Verhalten (src/tiere/verhalten.js), einen Tagesrhythmus und hinterlässt Fährten über
// das Spurensystem. Dargestellt werden die Tiere einer Art als Instanzen eines Netzes (ein Zeichenaufruf je Art);
// Rind, Hirsch und Fuchs tragen ab der Stufe „niedrig“ ein Modell mit Skelett. Berechnet wird nur in der Nähe der
// Figur, die Zahl der Tiere hängt an der Grafikstufe. Der Zustand der Tiere wird nicht gespeichert.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { ARTEN, GRUPPEN, WEIDE, STALL, HUNDETEXTE as HT } from '../daten/tiere.js';
import { baueVierbeiner, baueHuhn, baueEnte, erzeugeHerde } from '../tiere/gestalt.js';
import { erzeugeVerhalten, WESEN_BEKANNT } from '../tiere/verhalten.js';
import { erzeugeVoegel } from '../tiere/voegel.js';
import { zufallsgenerator } from '../kern/rauschen.js';
import { hyp } from '../kern/mathe.js';

export default {
  id: 'tiere',
  reihenfolge: 60,
  erzeuge(K) {
    const C = K.CONFIG.tiere, G = K.gelaende, f = K.f;
    const rnd = zufallsgenerator((K.WELT.seed || 1) + 61), zw = (a, b) => a + rnd() * (b - a);
    const wurzel = new THREE.Group();
    wurzel.name = 'tiere';
    K.szene.add(wurzel);
    let stufe = (K.stufe && K.stufe.name) || 'mittel';

    // --- Weide: Stangenzaun mit offenem Gatter (ein Netz, Hindernisse je Zaunfeld) ---
    function baueWeide() {
      const W = WEIDE, teile = [], holz = new THREE.Color(0x6e5a44), hell = new THREE.Color(0x8a7458);
      const farbig = (geo, c) => {
        const n = geo.attributes.position.count, a = new Float32Array(n * 3);
        for (let i = 0; i < n; i++) { a[i * 3] = c.r; a[i * 3 + 1] = c.g; a[i * 3 + 2] = c.b; }
        geo.setAttribute('color', new THREE.BufferAttribute(a, 3));
        return geo;
      };
      const v = new THREE.Vector3(), q = new THREE.Quaternion(), hoch = new THREE.Vector3(0, 1, 0);
      const stange = (a, b, r, c) => {
        v.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
        const l = v.length(), geo = new THREE.CylinderGeometry(r * 0.85, r, l, 5, 1);
        geo.applyQuaternion(q.setFromUnitVectors(hoch, v.normalize())).translate((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2);
        teile.push(farbig(geo, c));
      };
      const pfosten = (x, z) => { const y = G.hoehe(x, z); stange([x, y - 0.3, z], [x + zw(-0.03, 0.03), y + W.zaunHoehe + zw(0.02, 0.14), z + zw(-0.03, 0.03)], 0.06, holz); return y; };
      function feld(ax, az, bx, bz) {
        const ya = G.hoehe(ax, az), yb = G.hoehe(bx, bz);
        for (const h of [0.38, 0.72, W.zaunHoehe - 0.04]) stange([ax, ya + h + zw(-0.03, 0.03), az], [bx, yb + h + zw(-0.03, 0.03), bz], 0.034, hell);
        const l = hyp(bx - ax, bz - az);
        K.physik.quader({ x: (ax + bx) / 2, z: (az + bz) / 2, y0: Math.min(ya, yb) - 0.4, y1: Math.max(ya, yb) + W.zaunHoehe, hx: l / 2, hz: 0.07, dreh: Math.atan2(-(bz - az), bx - ax), cannonKoerper: false });
      }
      function seite(ax, az, bx, bz, luecke = null) {
        const l = hyp(bx - ax, bz - az), n = Math.max(1, Math.round(l / W.pfostenAbstand));
        let px = ax, pz = az;
        pfosten(ax, az);
        for (let i = 1; i <= n; i++) {
          const x = ax + ((bx - ax) * i) / n, z = az + ((bz - az) * i) / n;
          if (i < n) pfosten(x, z);
          const mitte = (px + x) / 2;
          if (!luecke || Math.abs(mitte - luecke.x) > luecke.breite / 2 + W.pfostenAbstand / 2 - 0.05) feld(px, pz, x, z);
          px = x; pz = z;
        }
      }
      seite(W.x0, W.z0, W.x1, W.z0); seite(W.x1, W.z0, W.x1, W.z1); seite(W.x0, W.z1, W.x0, W.z0);
      // Südseite mit Gatter: Felder bis an die Torpfosten. (Etappe M8: Das Gatter dreht sich an seinem Pfosten und ist
      // zu, außer wenn Konrad die Tiere führt oder die Figur es öffnet; offen steht es schräg nach außen.)
      const g0 = W.gatter.x - W.gatter.breite / 2, g1 = W.gatter.x + W.gatter.breite / 2;
      seite(W.x0, W.z1, g0, W.z1); seite(g1, W.z1, W.x1, W.z1);
      const material = new THREE.MeshLambertMaterial({ vertexColors: true });
      const netz = new THREE.Mesh(mergeGeometries(teile), material);
      for (const t of teile) t.dispose();
      netz.name = 'weidezaun'; netz.castShadow = true; netz.receiveShadow = true;
      wurzel.add(netz);
      // Gatterflügel (im eigenen Raum: am Pfosten bei x = 0, zu entlang +x)
      teile.length = 0;
      const yg = G.hoehe(g0, W.z1), L = W.gatter.breite * 0.95;
      for (const h of [0.3, 0.55, 0.8]) stange([0, h, 0], [L, h + (G.hoehe(g1, W.z1) - yg) * 0.5, 0], 0.03, hell);
      for (const u of [0.08, 0.5, 0.97]) stange([u * L, 0.18, 0], [u * L, 0.92, 0], 0.028, holz);
      stange([0.08 * L, 0.32, 0], [0.97 * L, 0.78, 0], 0.024, holz);
      const fluegel = new THREE.Mesh(mergeGeometries(teile), material);
      for (const t of teile) t.dispose();
      fluegel.name = 'weidegatter'; fluegel.castShadow = true;
      const dreh = new THREE.Group(); dreh.position.set(g0, yg, W.z1); dreh.add(fluegel); wurzel.add(dreh);
      const sperre = K.physik.quader({ x: W.gatter.x, z: W.z1, y0: yg - 0.4, y1: yg + W.zaunHoehe, hx: W.gatter.breite / 2, hz: 0.07, dreh: 0, cannonKoerper: false });
      const offenWinkel = 1.15 - Math.PI;     // (nach außen, schräg)
      gatter = {
        wert: 0, soll: 0, dreh, sperre, mitte: { x: W.gatter.x, z: W.z1 }, breite: W.gatter.breite, y: yg,
        setze(soll) { if (this.soll !== soll) { this.soll = soll; K.ereignisse.melde('gatter', { auf: soll > 0 }); } },
        schritt(dt) {
          if (this.wert === this.soll) return;
          const r = dt / 0.9, d = this.soll - this.wert;
          this.wert = Math.abs(d) <= r ? this.soll : this.wert + Math.sign(d) * r;
          dreh.rotation.y = offenWinkel * this.wert; sperre.aus = this.wert > 0.25;
        },
      };
      return netz;
    }
    let gatter = null;
    const zaun = baueWeide();
    // Gatter: Die Figur kann es öffnen und schließen
    K.interaktion.fuegeZielHinzu({ art: 'gatter', id: 'weide-gatter', x: gatter.mitte.x, y: gatter.y, z: gatter.mitte.z + 0.9, r: 1.9 });
    K.interaktion.registriere('gatter', {
      symbol: 'tuer', naehe: 0.8,
      text: () => (gatter.soll > 0 ? 'Gatter schließen' : 'Gatter öffnen'),
      ablauf(c) {
        const S = c.pose, r = c.rechts(), k = Math.sin(Math.PI * Math.min(1, c.t / 0.8));
        S.hand[r].set(gatter.mitte.x - gatter.breite * 0.3, gatter.y + 0.85, gatter.mitte.z + 0.15); S.handGewicht[r] = k;
        if (c.t >= 0.35 && !c.daten.getan) { c.daten.getan = true; gatter.setze(gatter.soll > 0 ? 0 : 1); }
        return c.t >= 0.8;
      },
    });

    // --- Tiere anlegen: je Gruppe so viele, wie die höchste Stufe zeigt; die Stufe schaltet sie zu und ab ---
    const tiere = [], herden = new Map();
    // (Etappe M5: Wachhunde: Liegeplatz und Türpunkt aus dem Haus; die Tür liegt in der Front des Hauses, lokal +z)
    const gruppen = GRUPPEN.map((gr) => {
      const g = gr.haus && K.dorf.gebaeude.find((q) => q.id === gr.haus);
      if (!g || !g.tuer) return gr;
      const tx = g.tuer.x || 0, vor = K.dorf.welt(g, tx, g.t / 2 + C.hund.vorTuer), seite = K.dorf.welt(g, tx + C.hund.liegeSeite * (tx >= 0 ? 1 : -1), g.t / 2 + 1.1);
      return { ...gr, heim: [seite.x, seite.z, 2.0], tuer: { x: vor.x, z: vor.z, gier: g.dreh } };
    });
    for (const gr of gruppen) {
      if (!WESEN_BEKANNT.includes(ARTEN[gr.arten[0]].wesen)) continue;
      const max = Math.max(...Object.values(C.anzahl[gr.anzahl]));
      for (let nr = 0; nr < max; nr++) {
        const art = gr.arten[nr % gr.arten.length], A = ARTEN[art];
        if (!A) continue;
        const toene = A.toene || [0xffffff];
        tiere.push({
          id: `${gr.id}-${nr + 1}`, art, A, gr, nr, pos: { x: 0, y: 0, z: 0 }, gier: rnd() * Math.PI * 2, tempo: 0, zustand: 'steht', uhr: zw(0, 5), ziel: null, wegNr: 0,
          phase: rnd() * 6, ausschlag: 0, kopf: 0, kopfSoll: 0, schwanz: 0, schwanzSoll: 0, groesse: (A.mass || 1) * zw(0.93, 1.06), ton: new THREE.Color(toene[nr % toene.length]),
          an: false, wach: false, versteckt: false, spurWeg: 0, spurSeite: 1, lautUhr: zw(4, 30), fest: 0, liegt: 0, neigung: 0, hebung: 0, daten: {},
        });
      }
    }
    const V = erzeugeVerhalten(K, { tiere, rnd, zw });
    const voegel = erzeugeVoegel(K, wurzel, { rnd, zw });

    // Netze der Arten (einfache Formen, Instanzen)
    const BAU = { vierbeiner: baueVierbeiner, huhn: baueHuhn, ente: baueEnte };
    function herde(art) {
      if (herden.has(art)) return herden.get(art);
      const A = ARTEN[art], anzahl = tiere.filter((t) => t.art === art).length, geo = BAU[A.gestalt.bau](A.gestalt);
      const h = erzeugeHerde(geo, anzahl, { schatten: true, beidseitig: true });
      geo.dispose();
      h.netz.name = `tiere-${art}`;
      wurzel.add(h.netz);
      herden.set(art, h);
      return h;
    }

    // --- Modelle mit Skelett (Rind, Hirsch, Fuchs): je Tier eine Kopie mit eigenem Mischer ---
    const modellAn = () => !!C.modelle[stufe];
    let modellLader = null;
    function fordereModelle() {
      if (!modellAn()) return;
      for (const t of tiere) {
        if (!t.an || !t.A.modell || t.modell || t.modellLaedt) continue;
        t.modellLaedt = true;
        modellLader = modellLader || import('three/addons/utils/SkeletonUtils.js');
        Promise.all([K.medien.modell(`tier_${t.A.modell}`), modellLader]).then(([g, SU]) => { if (g) t.modell = baueModell(t, g, SU); });
      }
    }
    const kasten = new THREE.Box3();
    function baueModell(t, g, SU) {
      const innen = SU.clone(g.scene), halter = new THREE.Group();
      innen.updateMatrixWorld(true);
      kasten.makeEmpty();
      innen.traverse((o) => {
        if (!o.isMesh) return;
        if (/Horns/.test(o.name)) { if (t.A.ohneGeweih) o.visible = false; }
        else { if (o.isSkinnedMesh) o.computeBoundingBox(); kasten.union(new THREE.Box3().copy(o.boundingBox || o.geometry.boundingBox).applyMatrix4(o.matrixWorld)); }
        const alt = o.material;
        o.material = new THREE.MeshLambertMaterial({ vertexColors: !!o.geometry.attributes.color, map: alt.map || null, color: t.ton });
        o.castShadow = false; o.receiveShadow = false;
      });
      innen.scale.setScalar(t.A.modellHoehe / Math.max(0.01, kasten.max.y));
      halter.add(innen); halter.visible = false; halter.name = `tier-${t.id}`;
      wurzel.add(halter);
      const mischer = new THREE.AnimationMixer(innen), bewegungen = {};
      for (const [rolle, name] of Object.entries(t.A.bewegungen)) {
        const clip = g.animations.find((c) => c.name === name);
        if (clip) bewegungen[rolle] = mischer.clipAction(clip);
      }
      return { halter, innen, mischer, bewegungen, laeuft: null, name: null, wirft: null };
    }
    let schattenWeite = 0;
    function bewegeModell(t, dt, nah, ab) {
      const M = t.modell, A = t.A, rolle = t.tempo > A.tempo[1] * 0.45 ? 'rennt' : t.tempo > 0.06 ? 'geht' : t.zustand === 'frisst' ? 'frisst' : 'steht';
      const akt = M.bewegungen[rolle] || M.bewegungen.steht;
      if (akt && akt !== M.laeuft) {
        akt.reset().play();
        if (M.laeuft) M.laeuft.crossFadeTo(akt, 0.35, false);
        M.laeuft = akt; M.name = rolle;
      }
      if (akt) akt.timeScale = rolle === 'geht' ? Math.min(1.9, Math.max(0.6, t.tempo / A.tempo[0])) : rolle === 'rennt' ? Math.min(1.5, Math.max(0.7, t.tempo / (A.tempo[1] * 0.8))) : 1;
      M.halter.position.set(t.pos.x, t.pos.y, t.pos.z);
      M.halter.rotation.set(t.neigung, t.gier, 0, 'YXZ');
      M.halter.scale.setScalar(t.groesse);
      // (Schatten nur im Umkreis der Schattenkarte: Jeder Schattenwurf zeichnet das Skelettnetz ein zweites Mal)
      const wirft = schattenWeite > 0 && ab < schattenWeite + 8;
      if (wirft !== M.wirft) { M.wirft = wirft; M.innen.traverse((o) => { if (o.isMesh) o.castShadow = wirft; }); }
      if (nah) M.mischer.update(dt);
    }

    function wendeStufeAn(name) {
      stufe = name;
      const zahl = {};
      for (const t of tiere) {
        const n = (zahl[t.gr.id] = (zahl[t.gr.id] || 0) + 1), an = n <= (C.anzahl[t.gr.anzahl][name] ?? 0);
        if (an && !t.an) V.setze(t);
        t.an = an;
      }
      const schatten = !!C.schatten[name];
      for (const h of herden.values()) h.netz.castShadow = schatten;
      schattenWeite = schatten ? (K.CONFIG.qualitaet.stufen[name].schattenRadius || 0) : 0;
      for (const t of tiere) if (t.modell) t.modell.wirft = null;
      fordereModelle();
      voegel.setzeStufe(name);
      zaun.castShadow = schatten;
    }

    // --- Je Bild: Instanzen der sichtbaren Tiere schreiben ---
    const m4 = new THREE.Matrix4(), qu = new THREE.Quaternion(), eu = new THREE.Euler(0, 0, 0, 'YXZ'), p3 = new THREE.Vector3(), s3 = new THREE.Vector3();
    const gezeigt = { gesamt: 0, skelette: 0 }, zahl = new Map();
    function bild(dt) {
      const kam = K.kam.kamera.position, weit = C.sichtWeite[stufe] ?? 120, mitModell = modellAn();
      zahl.clear();
      let gesamt = 0, skelette = 0;
      for (const t of tiere) {
        const ab = hyp(t.pos.x - kam.x, t.pos.z - kam.z), sichtbar = t.an && !t.versteckt && ab <= weit;
        if (t.modell) t.modell.halter.visible = sichtbar && mitModell;
        if (!sichtbar) continue;
        if (t.modell && mitModell) { bewegeModell(t, dt, ab < C.skelettWeite, ab); gesamt++; skelette++; continue; }
        const h = herde(t.art), i = zahl.get(t.art) || 0;
        zahl.set(t.art, i + 1);
        eu.set(t.neigung, t.gier, 0);
        p3.set(t.pos.x, t.pos.y + t.hebung - t.liegt * ((t.A.gestalt.schulter || 0) - (t.A.gestalt.tiefe || 0) * 1.05) * t.groesse, t.pos.z);
        s3.setScalar(t.groesse);
        h.netz.setMatrixAt(i, m4.compose(p3, qu.setFromEuler(eu), s3));
        h.netz.setColorAt(i, t.ton);
        // (liegend sind die Beine nach vorn eingeschlagen: negativer Ausschlag, siehe Shader)
        h.gang.setXYZW(i, t.phase, t.liegt > 0.02 ? -1.5 * t.liegt : t.ausschlag, t.kopf, t.schwanz);
        gesamt++;
      }
      for (const [art, h] of herden) {
        const n = zahl.get(art) || 0;
        h.netz.count = n; h.netz.visible = n > 0;
        // (Hüllkugel der Herde nachführen: Was nicht im Bild ist, kostet keinen Zeichenaufruf)
        if (n) { h.netz.instanceMatrix.needsUpdate = true; h.gang.needsUpdate = true; if (h.netz.instanceColor) h.netz.instanceColor.needsUpdate = true; h.netz.computeBoundingSphere(); }
      }
      gezeigt.gesamt = gesamt; gezeigt.skelette = skelette;
      voegel.bild();
    }

    // --- Laute am Tier: Die Hoftier-Rufe der Klang-Erweiterung (E1) erklingen dort, wo gerade ein Tier der Art steht ---
    let lautUhr = 0;
    function versetzeLaute(dt) {
      lautUhr -= dt;
      if (lautUhr > 0) return;
      lautUhr = 2.5;
      const kl = K.erweiterungen.klang;
      if (!kl || !kl.tiere) return;
      for (const q of kl.tiere) {
        q.stallOrt = q.stallOrt || q.ort;
        const da = tiere.filter((t) => t.an && !t.versteckt && t.art === q.art);
        if (!da.length) { q.ort = q.stallOrt; continue; }
        const t = da[Math.floor(rnd() * da.length)];
        q.ort = { x: t.pos.x, y: t.pos.y + 0.5, z: t.pos.z };
      }
    }

    // --- Zuwendung: Hund, Schafe und Rinder streicheln, dem Hund Brot und dem Pferd einen Apfel geben ---
    const Z = C.zuwendung, zuwendung = { gestreichelt: 0, gefuettert: 0, letzte: null }, pz = K.pferd.zustand;
    const HANDHOEHE = { hund: 0.62, schaf: 0.66, rind: 1.12 }, UNRUHIG = ['weicht', 'heim', 'raus', 'bellt', 'stall', 'hetzt'];
    const sachen = () => K.inventar.zustand.sachen;
    // (Etappe M5: Hunde fressen Brot und Fisch; Futter geht auch an einen bellenden Hund)
    const hundeFutter = () => ['brot', 'bratfisch', 'fisch'].find((a) => sachen()[a] > 0) || null;
    const FUTTERNAME = { brot: 'Brot', bratfisch: 'Fisch', fisch: 'Fisch' };
    K.interaktion.registriere('tier', {
      symbol(ziel) { return ziel.pferd || (ziel.tier && ziel.tier.art === 'hund' && hundeFutter()) ? 'geben' : 'streicheln'; },
      text(ziel) {
        if (ziel.pferd) return K.reiten.zustand.zustand === 'frei' && sachen().apfel && pz.tempo < 0.3 ? 'Apfel geben' : null;
        const t = ziel.tier;
        if (!t.an || t.versteckt || t.tempo > 1.2) return null;
        // (Etappe M7: Futter geht auch an einen gehetzten Hund; er lässt dann eine Weile von der Figur ab)
        if (t.art === 'hund' && hundeFutter() && (t.zustand === 'bellt' || t.zustand === 'hetzt' || !UNRUHIG.includes(t.zustand))) return `Dem Hund ${FUTTERNAME[hundeFutter()]} geben`;
        if (UNRUHIG.includes(t.zustand)) return null;
        // (Etappe M1: Beschriftung mit dem Tier, etwa „Hund streicheln“)
        return `${Z.namen[t.art] || 'Tier'} streicheln`;
      },
      naehe: Z.naehe,
      ablauf(c) {
        const ziel = c.ziel, t = ziel.tier, r = c.rechts(), k = Math.sin(Math.PI * Math.min(1, c.t / Z.dauer));
        if (c.phase === 'beginn') { c.daten.gabe = ziel.pferd ? 'apfel' : t.art === 'hund' ? hundeFutter() : null; c.daten.getan = false; c.weiter('hand'); }
        if (t) t.daten.halt = 1.2;
        // Hand zum Tier; beim Streicheln fährt sie ein Stück hin und her
        const streich = c.daten.gabe ? 0 : Math.sin(c.t * 6.5) * 0.07;
        c.pose.hand[r].set(ziel.x + Math.sin(c.f.gier) * streich, ziel.y + ziel.hoehe, ziel.z + Math.cos(c.f.gier) * streich);
        c.pose.handGewicht[r] = k; c.pose.neigung = (ziel.hoehe < 0.8 ? 0.42 : 0.12) * k;
        if (c.t >= Z.dauer * 0.5 && !c.daten.getan) {
          c.daten.getan = true;
          const gabe = c.daten.gabe;
          if (gabe && !K.inventar.gib(gabe)) return true;
          if (gabe) zuwendung.gefuettert++; else zuwendung.gestreichelt++;
          zuwendung.letzte = { tier: ziel.pferd ? 'pferd' : t.id, gabe };
          if (ziel.pferd) { pz.ausdauer = pz.ausdauerMax; pz.erschoepft = false; if (K.pferdeton.schnauben) K.pferdeton.schnauben(0.7); K.ui.meldung('Das Pferd nimmt den Apfel.'); }
          else if (t.art === 'hund' && t.gr.tuer) beruhige(t, gabe ? 2 : 1, gabe);
          else if (t.art === 'hund') {
            // Wer ihn füttert, den kennt er: Er begleitet länger und bellt nachts nicht mehr
            t.daten.bekannt = Math.max(t.daten.bekannt || 0, gabe ? Z.bekanntSek : Z.bekanntSek * 0.2); t.daten.pause = 0;
            if (t.zustand === 'liegt') { t.zustand = 'bei'; }
            t.uhr = C.hund.folgtSek * (gabe ? 2.5 : 1.5);
            if (gabe) K.ui.meldung('Der Hund frisst das Brot.');
          } else if (rnd() < 0.5 && t.A.laut) V.laut(t, t.A.laut[0], t.A.laut[1]);
          K.ereignisse.melde('tier', { art: gabe ? 'gefuettert' : 'gestreichelt', tier: zuwendung.letzte.tier, gabe });
        }
        return c.t >= Z.dauer;
      },
    });
    // --- Wachhunde (Etappe M5): beruhigen (Hand hinhalten, streicheln, füttern), dann je nach Ruf zur Tür lassen ---
    // (wer nicht verrufen ist, darf nach dem Beruhigen hinein; Etappe M7: Schwellen in CONFIG.auftraege.ruf, bei
    // schlechtem Ruf werden die Hofhunde auf die Figur gehetzt)
    const RUF = K.CONFIG.auftraege.ruf;
    const rufReicht = () => { const a = K.erweiterungen.auftraege; return !a || !a.stufeBis || !a.stufeBis(RUF.tuerenZuBis); };
    V.setzeRuf(rufReicht);
    V.setzeHetze(() => { const a = K.erweiterungen.auftraege; return !!a && !!a.stufeBis && a.stufeBis(RUF.hundeHetzenBis) && !globalThis.__testHundeRuhig; });
    if (K.interaktion.setzeTuerSperre) K.interaktion.setzeTuerSperre((g) => V.tuerGesperrt(g));
    let tuerGemeldet = 0;
    function beruhige(t, punkte, gabe) {
      const D = t.daten;
      D.ruhe = (D.ruhe || 0) + punkte; D.still = Math.max(D.still || 0, C.hund.stillSek); D.pause = 0;
      if (gabe && t.zustand === 'hetzt') { t.zustand = 'zurueck'; D.hetzPause = C.hund.hetzSek * 4; }
      if (gabe) K.ui.meldung(HT.frisst, '', 2500);
      if (D.ruhe >= 2 && !(D.bekannt > 0)) { D.bekannt = Z.bekanntSek; K.ui.meldung(rufReicht() ? HT.laesstVorbei : HT.bleibtVorTuer, rufReicht() ? 'gut' : '', 4500); K.ereignisse.melde('hund', { art: 'beruhigt', tier: t.id, vorbei: rufReicht() }); }
    }
    K.interaktion.registriere('hundhand', {
      symbol: () => 'hand',
      text(ziel) {
        const t = ziel.tier;
        // (nach dem Schnuppern ist er eine Weile still: dann ist Streicheln dran)
        if (!t.an || t.versteckt || K.reiten.zustand.zustand !== 'frei' || t.daten.bekannt > 0 || (t.daten.ruhe > 0 && t.daten.still > 0) || (t.zustand !== 'bellt' && t.zustand !== 'wacht')) return null;
        return 'Hand hinhalten';
      },
      naehe: 1.4,
      ablauf(c) {
        const t = c.ziel.tier, r = c.rechts(), D = C.hund.handDauer, k = Math.sin(Math.PI * Math.min(1, c.t / D));
        if (c.phase === 'beginn') { c.daten.getan = false; c.weiter('hand'); }
        // in die Hocke, die offene Hand tief zum Hund hin
        t.daten.halt = 0.4; t.daten.schnuppern = true;
        const fx = Math.sin(c.f.gier), fz = Math.cos(c.f.gier);
        c.pose.y -= 0.32 * k; c.pose.neigung = 0.38 * k;
        c.pose.hand[r].set(c.f.pos.x + fx * 0.55, c.f.pos.y + 0.42, c.f.pos.z + fz * 0.55); c.pose.handGewicht[r] = k;
        if (c.t >= D * 0.6 && !c.daten.getan) {
          c.daten.getan = true;
          if (!(t.daten.ruhe > 0)) K.ui.meldung(HT.schnuppert, '', 2500);
          beruhige(t, 1, null);
        }
        if (c.t >= D) { t.daten.schnuppern = false; t.daten.halt = 0; return true; }
        return false;
      },
      ende(c) { if (c.ziel && c.ziel.tier) c.ziel.tier.daten.schnuppern = false; },
    });
    const handZiele = tiere.filter((t) => t.gr.tuer).map((t) => K.interaktion.fuegeZielHinzu({ art: 'hundhand', id: `hundhand-${t.id}`, x: 0, y: -999, z: 0, r: 2.6, vorrang: -3.1, tier: t }));
    // (nur für die Browsertests: Die Wachhunde beginnen beruhigt, damit Tests, die Häuser betreten, nicht an ihnen hängen;
    // auch nach „Neues Spiel“ und nach dem Laden, die die Tiere neu setzen)
    const testRuhig = () => { if (globalThis.__testHundeRuhig) for (const t of tiere) if (t.gr.tuer) { t.daten.bekannt = 1e12; t.daten.ruhe = 9; } };
    testRuhig();
    // (vor der versperrten Tür einmal sagen, warum sie zu bleibt)
    function pruefeTuer(dt) {
      tuerGemeldet = Math.max(0, tuerGemeldet - dt);
      if (tuerGemeldet > 0 || K.reiten.zustand.zustand !== 'frei') return;
      for (const t of tiere) {
        if (!t.an || !t.gr.tuer || !t.festStellen) continue;
        const T = t.gr.tuer;
        if (hyp(K.f.pos.x - T.x, K.f.pos.z - T.z) < C.hund.tuerNah && V.tuerGesperrt(K.dorf.gebaeude.find((g) => g.id === t.gr.haus))) { tuerGemeldet = 20; K.ui.meldung(HT.tuer, 'schlecht', 3500); return; }
      }
    }

    // (schon auf dem Weg zum Tier bleibt es stehen, statt auszuweichen)
    K.ereignisse.an('interaktion', (d) => { if (d.phase === 'start' && d.art === 'tier' && d.ziel && d.ziel.tier) d.ziel.tier.daten.halt = 6; });
    // (vorrang −3: Ein Tier nimmt keinem anderen Ziel das Bedienelement weg, etwa wenn der Hund am Brunnen neben der Figur steht)
    const ziele = tiere.filter((t) => HANDHOEHE[t.art]).map((t) => K.interaktion.fuegeZielHinzu({ art: 'tier', id: `tier-${t.id}`, x: 0, y: -999, z: 0, r: 2.0, vorrang: -3, tier: t, hoehe: HANDHOEHE[t.art] }));
    const pferdeziel = K.interaktion.fuegeZielHinzu({ art: 'tier', id: 'tier-pferd', x: 0, y: -999, z: 0, r: 2.0, vorrang: -3, pferd: true, hoehe: 1.35 });
    function versetzeZiele() {
      for (const q of ziele) {
        const t = q.tier, da = t.an && !t.versteckt && t.wach;
        q.aktiv = da;
        if (!da) continue;
        // (Griff an Hals bzw. Rücken: ein Stück vor der Mitte des Tiers)
        const vor = (t.A.gestalt.laenge || 0.6) * 0.22 * t.groesse;
        q.x = t.pos.x + Math.sin(t.gier) * vor; q.z = t.pos.z + Math.cos(t.gier) * vor; q.y = t.pos.y - t.liegt * 0.3; q.hoehe = HANDHOEHE[t.art] * t.groesse * (1 - 0.35 * t.liegt);
      }
      for (const q of handZiele) {
        const t = q.tier;
        q.aktiv = t.an && !t.versteckt && t.wach;
        if (q.aktiv) { q.x = t.pos.x; q.z = t.pos.z; q.y = t.pos.y; }
      }
      const frei = K.reiten.zustand.zustand === 'frei';
      pferdeziel.aktiv = frei;
      if (frei) { pferdeziel.x = pz.pos.x + Math.sin(pz.gier) * 1.15; pferdeziel.z = pz.pos.z + Math.cos(pz.gier) * 1.15; pferdeziel.y = pz.pos.y; }
    }

    wendeStufeAn(stufe);
    return {
      tiere, herden, gezeigt, verhalten: V, voegel, zaun, gatter, STALL, zuwendung,
      schritt(dt, lage) { gatter.schritt(dt); V.schritt(dt, lage); if (!lage.raffer) voegel.schritt(dt, V.L); versetzeLaute(dt); versetzeZiele(); if (!lage.raffer) pruefeTuer(dt); },
      bild,
      qualitaet(q, name) { wendeStufeAn(name); },
      neu() { V.neu(); voegel.neu(); testRuhig(); },
      wende() { V.neu(); voegel.neu(); testRuhig(); },
    };
  },
};
