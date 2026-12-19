// Wald (Etappe E3): In der Nähe der Kamera stehen statt der einfachen Baumformen ausgearbeitete Bäume je Art
// (Stamm und Äste mit Rinde, Krone aus Laubkarten: src/welt/baeume.js). Je Art zwei Netze aus Instanzen (Holz,
// Laub), die mit der Kamera nachgeführt werden; die einfachen Bäume (src/welt/vegetation.js) blenden sich im
// selben Umkreis aus. Fernstufe: Sobald die Texturen geladen sind, wird jede Art einmal als Bild gezeichnet
// (belaubt und kahl); jenseits des Umkreises steht je Baum eine Bildtafel aus zwei Dreiecken, je Kachel ein
// Zeichenaufruf. Auf „einfach“ gibt es nur die einfachen Formen, ohne Texturen.
import * as THREE from 'three';
import { BAUMARTEN, BAUMFOLGE } from '../daten/baeume.js';
import { BAUM, baueBaum, erzeugeBaumMaterial, backeTafeln, tafelGeometrie, erzeugeTafelMaterial } from '../welt/baeume.js';
import { hashVon, naturWerte } from '../umwelt/laub.js';

const RASTER = 30;   // m, Zellen für die Suche der Bäume im Umkreis

export default {
  id: 'wald',
  reihenfolge: 30,
  erzeuge(K) {
    const C = K.CONFIG.wald, W = K.wald;
    const gruppe = new THREE.Group();
    gruppe.name = 'wald-nah';
    const gruppeFern = new THREE.Group();
    gruppeFern.name = 'wald-fern'; gruppeFern.visible = false;
    K.szene.add(gruppe, gruppeFern);
    // Bäume je Rasterzelle
    const zellen = new Map();
    const schluessel = (x, z) => `${Math.floor(x / RASTER)}:${Math.floor(z / RASTER)}`;
    for (const b of W.baeume) {
      const s = schluessel(b.x, b.z);
      if (!zellen.has(s)) zellen.set(s, []);
      zellen.get(s).push(b);
    }
    const anzahlJeArt = {};
    for (const b of W.baeume) anzahlJeArt[b.sorte] = (anzahlJeArt[b.sorte] || 0) + 1;

    const arten = {};          // sorte → { geo, holzMat, laubMat, holz, laub, zahl }
    // radius: Umkreis um die Mitte der letzten Auswahl, in dem die ausgearbeiteten Bäume angelegt werden; aussen und
    // innen: Abstände von der Kamera, zwischen denen sie in die Tafeln übergehen (Etappe M4)
    let radius = 0, aussen = 0, innen = 0, platz = 0, stufenname = 'einfach';
    const mitte = { x: 1e9, z: 1e9 };
    // Fernstufe: Bilder der Arten, Material und je Kachel ein Netz aus Tafeln
    const fern = { tafeln: null, mat: null, netze: [], veraltet: true, kante: 0, sichtbar: 0 };
    const IDS = ['baum_rinde', 'baum_laub', 'baum_nadel'];
    const geladen = {};        // Texturen, die schon angefordert wurden (zum Freigeben auf „einfach“)
    const textur = (id) => (geladen[id] ||= K.medien.textur(id));

    function art(sorte) {
      if (arten[sorte]) return arten[sorte];
      const A = BAUMARTEN[sorte];
      const geo = baueBaum(A, 100 + BAUMFOLGE.indexOf(sorte) * 17);
      const holzMat = erzeugeBaumMaterial('holz', textur('baum_rinde'), A);
      const laubMat = erzeugeBaumMaterial(A.nadel ? 'nadel' : 'laub', textur(A.nadel ? 'baum_nadel' : 'baum_laub'), A, C.alphaTest);
      return (arten[sorte] = { A, geo, holzMat, laubMat, holz: null, laub: null, zahl: 0 });
    }
    function raeume() {
      for (const a of Object.values(arten)) {
        for (const n of [a.holz, a.laub]) if (n) { gruppe.remove(n); n.dispose(); }
        a.holz = a.laub = null; a.zahl = 0;
      }
    }
    // Netze je Art für den Umkreis anlegen (Platz: höchstens so viele Bäume, wie im Umkreis stehen können)
    function lege(name) {
      raeume();
      platz = Math.ceil((Math.PI * radius * radius) / 40) + 8;
      for (const sorte of BAUMFOLGE) {
        if (!anzahlJeArt[sorte]) continue;
        const a = art(sorte), n = Math.min(platz, anzahlJeArt[sorte]);
        // (Mega-Auftrag N1: Zufallswert je Baum als Attribut, damit Krone, fallende Blätter und Laubschicht gleich rechnen)
        a.hash = new THREE.InstancedBufferAttribute(new Float32Array(n), 1);
        a.geo.holz.setAttribute('aBaumHash', a.hash); a.geo.laub.setAttribute('aBaumHash', a.hash);
        a.holz = new THREE.InstancedMesh(a.geo.holz, a.holzMat, n);
        a.laub = new THREE.InstancedMesh(a.geo.laub, a.laubMat, n);
        for (const netz of [a.holz, a.laub]) {
          netz.frustumCulled = false;       // die Bäume stehen rings um die Kamera
          netz.count = 0; netz.name = `baum-${sorte}`;
          gruppe.add(netz);
        }
        // (das Laub nimmt keinen Schatten an: Die Karten würden sich gegenseitig fleckig verdunkeln)
        a.holz.castShadow = true; a.holz.receiveShadow = true;
        a.laub.castShadow = !!C.schatten[name];
      }
    }
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3(), p = new THREE.Vector3();
    const hoch = new THREE.Vector3(0, 1, 0), farbe = new THREE.Color();
    const hoehenfaktor = (b) => b.groesse * (0.9 + (b.ton - 0.82) * 0.6), helligkeit = (b) => 0.86 + (b.ton - 0.82) * 0.6;

    // Sind die Bilder der Bäume in der Größe der Stufe geladen?
    const bereit = () => IDS.every((id) => { const t = geladen[id]; return t && t.userData.geladen && t.image && t.image.src && t.image.src.endsWith(t.userData.datei); });
    // Bilder der Arten zeichnen (erneut nach einem Wechsel der Texturgröße) und beim ersten Mal die Tafeln anlegen
    function backe() {
      const liste = BAUMFOLGE.filter((n) => anzahlJeArt[n]).map((sorte) => ({ sorte, A: BAUMARTEN[sorte], geo: art(sorte).geo }));
      if (fern.tafeln) fern.tafeln.gibFrei();
      fern.kante = C.tafel[stufenname] || 128;
      fern.tafeln = backeTafeln(K.renderer, liste, { rinde: textur('baum_rinde'), laub: textur('baum_laub'), nadel: textur('baum_nadel') }, fern.kante);
      fern.veraltet = false;
      if (fern.mat) { fern.mat.map = fern.tafeln.bilder.laub.texture; fern.mat.userData.eigen.uTafelKahl.value = fern.tafeln.bilder.kahl.texture; return; }
      fern.mat = erzeugeTafelMaterial(fern.tafeln, liste, BAUM.uWaldBlende, C.tafelAlpha);
      liste.forEach(({ A }, i) => fern.mat.userData.eigen.uTafelTon.value[i].set(...C.tafelTon[A.nadel ? 'nadel' : 'laub']));
      const kacheln = new Map();
      for (const b of W.baeume) {
        const ks = `${Math.floor(b.x / W.kachel)}:${Math.floor(b.z / W.kachel)}`;
        if (!kacheln.has(ks)) kacheln.set(ks, []);
        kacheln.get(ks).push(b);
      }
      for (const liste2 of kacheln.values()) {
        const angaben = new Float32Array(liste2.length * 4), hashes = Float32Array.from(liste2, (b) => hashVon(b));
        const netz = new THREE.InstancedMesh(tafelGeometrie(angaben, hashes), fern.mat, liste2.length);
        liste2.forEach((b, i) => {
          const M = fern.tafeln.masse[b.sorte], hf = hoehenfaktor(b);
          angaben.set([M.u0, M.v0, M.index, b.dreh > Math.PI ? 1 : 0], i * 4);
          netz.setMatrixAt(i, m.compose(p.set(b.x, b.y + M.y0 * hf, b.z), q.identity(), s.set(M.S * b.groesse, M.S * hf, M.S * b.groesse)));
          netz.setColorAt(i, farbe.setScalar(helligkeit(b)));
        });
        netz.computeBoundingSphere();
        netz.name = 'baumtafeln';
        gruppeFern.add(netz); fern.netze.push(netz);
      }
    }
    function fuelle(x, z) {
      mitte.x = x; mitte.z = z;
      for (const a of Object.values(arten)) a.zahl = 0;
      const z0 = Math.floor((z - radius) / RASTER), z1 = Math.floor((z + radius) / RASTER);
      const x0 = Math.floor((x - radius) / RASTER), x1 = Math.floor((x + radius) / RASTER);
      for (let zi = z0; zi <= z1; zi++) for (let xi = x0; xi <= x1; xi++) {
        const liste = zellen.get(`${xi}:${zi}`);
        if (!liste) continue;
        for (const b of liste) {
          if ((b.x - x) ** 2 + (b.z - z) ** 2 >= radius * radius) continue;
          const a = arten[b.sorte];
          if (!a || !a.holz || a.zahl >= a.holz.instanceMatrix.count) continue;
          q.setFromAxisAngle(hoch, b.dreh);
          s.set(b.groesse, hoehenfaktor(b), b.groesse);
          m.compose(p.set(b.x, b.y, b.z), q, s);
          a.holz.setMatrixAt(a.zahl, m); a.laub.setMatrixAt(a.zahl, m); a.hash.setX(a.zahl, hashVon(b));
          farbe.setScalar(helligkeit(b));
          a.holz.setColorAt(a.zahl, farbe); a.laub.setColorAt(a.zahl, farbe);
          a.zahl++;
        }
      }
      for (const a of Object.values(arten)) for (const n of [a.holz, a.laub]) if (n) {
        n.count = a.zahl; n.visible = a.zahl > 0;
        n.instanceMatrix.needsUpdate = true; if (a.hash) a.hash.needsUpdate = true;
        if (n.instanceColor) n.instanceColor.needsUpdate = true;
      }
    }
    function wende(q_, name) {
      stufenname = name;
      const r = K.medien.zustand.texturenAn ? (C.nah[name] || 0) : 0;
      if (!r) {
        aussen = innen = 0; BAUM.uWaldBlende.value.set(0, 0, -2, -1);
        if (radius) { raeume(); for (const t of Object.values(geladen)) t.dispose(); }
        // (die Bilder der Fernstufe freigeben; sie werden bei Bedarf neu gezeichnet)
        if (fern.tafeln) { fern.tafeln.gibFrei(); fern.tafeln = null; }
        fern.veraltet = true; gruppeFern.visible = false; W.gruppe.visible = true;
        radius = 0; mitte.x = 1e9;
        W.setzeNahbereich(0, 0, 0, 0); W.setzeNahbereich(1, 0, 0, 0);
        return;
      }
      // (die Auswahl reicht so weit über den Übergang hinaus, wie sich die Kamera bis zur nächsten Auswahl bewegt)
      aussen = r; innen = r * (1 - C.blende); radius = r * (1 + C.nachfuehren) + 1;
      if ((C.tafel[name] || 128) !== fern.kante) fern.veraltet = true;
      lege(name);
      const k = K.kam.kamera.position;
      fuelle(k.x, k.z);
    }
    K.ereignisse.an('texturen', () => { if (K.stufe) wende(K.stufe, K.stufe.name); });
    // (eine Textur wurde in anderer Größe nachgeladen: Bilder der Fernstufe neu zeichnen)
    K.ereignisse.an('medium', (d) => { if (IDS.includes(d.id)) fern.veraltet = true; });
    // (Etappe M2: Nach einem verlorenen Grafikkontext sind die gezeichneten Bilder der Fernstufe leer: neu zeichnen)
    K.ereignisse.an('grafik', (d) => { if (d.art === 'wiederhergestellt' && fern.tafeln) fern.veraltet = true; });

    return {
      qualitaet: wende,
      bild() {
        const j = K.jahr.werte;
        // frisches Hellgrün nach dem Austrieb, bis zum Sommer satt
        BAUM.uFrisch.value = j.jahreszeit === 'fruehling' ? Math.max(0, 1 - j.fortschritt / C.frischBis) : 0;
        BAUM.uKnospen.value = naturWerte(j).knospen;
        BAUM.uBaumWind.value.set(C.wind, C.flattern);
        BAUM.uBaumSchnee.value = C.schneeKrone;
        if (!radius) return;
        const k = K.kam.kamera.position;
        if ((k.x - mitte.x) ** 2 + (k.z - mitte.z) ** 2 > (aussen * C.nachfuehren) ** 2) fuelle(k.x, k.z);
        BAUM.uWaldBlende.value.set(k.x, k.z, innen, aussen);
        // Fernstufe: Tafeln, sobald die Bilder gezeichnet sind; bis dahin die einfachen Formen
        if (C.tafel[stufenname] && fern.veraltet && bereit()) backe();
        const tafeln = !!(C.tafel[stufenname] && fern.tafeln);
        gruppeFern.visible = tafeln; W.gruppe.visible = !tafeln;
        // (solange die Tafeln fehlen, stehen in der Ferne die einfachen Formen: sie enden in der Mitte des Übergangs)
        if (!tafeln) { W.setzeNahbereich(0, k.x, k.z, (innen + aussen) / 2); W.setzeNahbereich(1, k.x, k.z, (innen + aussen) / 2); }
        fern.sichtbar = 0;
        if (tafeln) for (const n of fern.netze) {
          n.visible = n.boundingSphere.center.distanceTo(k) - n.boundingSphere.radius < K.stufe.sichtweite;
          if (n.visible) fern.sichtbar++;
        }
        // kahle Kronen werfen keinen Laubschatten
        const laubSchatten = !!C.schatten[stufenname];
        for (const a of Object.values(arten)) if (a.laub) a.laub.castShadow = laubSchatten && (a.A.nadel || K.natur.uKahl.value < 0.5);
      },
      get zustand() {
        const nah = {}, dreiecke = {};
        let summe = 0, baeume = 0;
        for (const [sorte, a] of Object.entries(arten)) {
          nah[sorte] = a.zahl; baeume += a.zahl;
          dreiecke[sorte] = (a.geo.holz.index.count + a.geo.laub.index.count) / 3;
          summe += a.zahl * dreiecke[sorte];
        }
        const fernBaeume = fern.netze.reduce((a, n) => a + (n.visible ? n.count : 0), 0);
        return { radius, aussen, innen, platz, mitte: { ...mitte }, nah, baeume, dreieckeJeBaum: dreiecke, dreiecke: summe, arten: { ...anzahlJeArt }, frisch: BAUM.uFrisch.value,
          fern: { aktiv: gruppeFern.visible, kante: fern.kante, kacheln: fern.netze.length, sichtbar: gruppeFern.visible ? fern.sichtbar : 0, baeume: gruppeFern.visible ? fernBaeume : 0, dreiecke: gruppeFern.visible ? fernBaeume * 2 : 0, masse: fern.tafeln ? fern.tafeln.masse : null } };
      },
      fuelle, arten, fern,
    };
  },
};
