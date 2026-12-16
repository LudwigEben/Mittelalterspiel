// Tiere (Experiment, Etappe E6): Hoftiere im Dorf, Wild am Waldrand, Enten auf dem Teich, Vögel am Himmel.
// Jede Art hat ein einfaches Verhalten (src/tiere/verhalten.js), einen Tagesrhythmus und hinterlässt Fährten über
// das Spurensystem. Dargestellt werden die Tiere einer Art als Instanzen eines Netzes (ein Zeichenaufruf je Art);
// Rind, Hirsch und Fuchs tragen ab der Stufe „niedrig“ ein Modell mit Skelett. Berechnet wird nur in der Nähe der
// Figur, die Zahl der Tiere hängt an der Grafikstufe. Der Zustand der Tiere wird nicht gespeichert.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { ARTEN, GRUPPEN, WEIDE, STALL } from '../daten/tiere.js';
import { baueVierbeiner, baueHuhn, baueEnte, erzeugeHerde } from '../tiere/gestalt.js';
import { erzeugeVerhalten, WESEN_BEKANNT } from '../tiere/verhalten.js';
import { zufallsgenerator } from '../kern/rauschen.js';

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
        const l = Math.hypot(bx - ax, bz - az);
        K.physik.quader({ x: (ax + bx) / 2, z: (az + bz) / 2, y0: Math.min(ya, yb) - 0.4, y1: Math.max(ya, yb) + W.zaunHoehe, hx: l / 2, hz: 0.07, dreh: Math.atan2(-(bz - az), bx - ax), cannonKoerper: false });
      }
      function seite(ax, az, bx, bz, luecke = null) {
        const l = Math.hypot(bx - ax, bz - az), n = Math.max(1, Math.round(l / W.pfostenAbstand));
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
      // Südseite mit Gatter: Felder bis an die Torpfosten, das Gatter steht offen nach außen
      const g0 = W.gatter.x - W.gatter.breite / 2, g1 = W.gatter.x + W.gatter.breite / 2;
      seite(W.x0, W.z1, g0, W.z1); seite(g1, W.z1, W.x1, W.z1);
      const yg = G.hoehe(g0, W.z1), wg = 1.15, ex = g0 - Math.cos(wg) * W.gatter.breite * 0.95, ez = W.z1 + Math.sin(wg) * W.gatter.breite * 0.95, ye = G.hoehe(ex, ez);
      for (const h of [0.3, 0.55, 0.8]) stange([g0, yg + h, W.z1], [ex, ye + h, ez], 0.03, hell);
      for (const u of [0.08, 0.5, 0.97]) { const x = g0 + (ex - g0) * u, z = W.z1 + (ez - W.z1) * u, y = yg + (ye - yg) * u; stange([x, y + 0.18, z], [x, y + 0.92, z], 0.028, holz); }
      const netz = new THREE.Mesh(mergeGeometries(teile), new THREE.MeshLambertMaterial({ vertexColors: true }));
      for (const t of teile) t.dispose();
      netz.name = 'weidezaun'; netz.castShadow = true; netz.receiveShadow = true;
      wurzel.add(netz);
      return netz;
    }
    const zaun = baueWeide();

    // --- Tiere anlegen: je Gruppe so viele, wie die höchste Stufe zeigt; die Stufe schaltet sie zu und ab ---
    const tiere = [], herden = new Map();
    for (const gr of GRUPPEN) {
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
      zaun.castShadow = schatten;
    }

    // --- Je Bild: Instanzen der sichtbaren Tiere schreiben ---
    const m4 = new THREE.Matrix4(), qu = new THREE.Quaternion(), eu = new THREE.Euler(0, 0, 0, 'YXZ'), p3 = new THREE.Vector3(), s3 = new THREE.Vector3();
    const gezeigt = { gesamt: 0 };
    function bild() {
      const kam = K.kam.kamera.position, weit = C.sichtWeite[stufe] ?? 120, zahl = new Map();
      let gesamt = 0;
      for (const t of tiere) {
        if (!t.an || t.versteckt) continue;
        if (Math.hypot(t.pos.x - kam.x, t.pos.z - kam.z) > weit) continue;
        const h = herde(t.art), i = zahl.get(t.art) || 0;
        zahl.set(t.art, i + 1);
        eu.set(t.neigung, t.gier, 0);
        p3.set(t.pos.x, t.pos.y + t.hebung - t.liegt * (t.A.gestalt.schulter || 0) * 0.42, t.pos.z);
        s3.setScalar(t.groesse);
        h.netz.setMatrixAt(i, m4.compose(p3, qu.setFromEuler(eu), s3));
        h.netz.setColorAt(i, t.ton);
        // (liegend sind die Beine eingeschlagen: nach vorn gestreckt)
        h.gang.setXYZW(i, t.liegt > 0.5 ? 1.57 : t.phase, t.liegt > 0.5 ? 1.35 * t.liegt : t.ausschlag, t.kopf, t.schwanz);
        gesamt++;
      }
      for (const [art, h] of herden) {
        const n = zahl.get(art) || 0;
        h.netz.count = n; h.netz.visible = n > 0;
        if (n) { h.netz.instanceMatrix.needsUpdate = true; h.gang.needsUpdate = true; if (h.netz.instanceColor) h.netz.instanceColor.needsUpdate = true; }
      }
      gezeigt.gesamt = gesamt;
    }

    wendeStufeAn(stufe);
    return {
      tiere, herden, gezeigt, verhalten: V, zaun, STALL,
      schritt(dt, lage) { V.schritt(dt, lage); },
      bild,
      qualitaet(q, name) { wendeStufeAn(name); },
      neu() { V.neu(); },
      wende() { V.neu(); },
    };
  },
};
