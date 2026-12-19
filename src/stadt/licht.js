// Licht der Stadt bei Nacht (Mega-Auftrag S2, ST8.1; Recherche Abschnitt 18): keine Straßenbeleuchtung. Fackeln brennen
// nur an den Toren (beiderseits der Durchfahrt, außen und innen); aus manchen Häusern dringt Herd- oder Kienspanlicht
// durch Fensteröffnungen und Türritzen. Die Fackeln sind Feuer im Sinn des Dorfs (src/dorf/dorf.js): In der Nähe und bei
// Dunkelheit kommen sie in dessen Feuerliste (als fremde Feuer) und erhalten dort Flackern, Licht aus dem Vorrat der
// Punktlichter (je Grafikstufe 1 bis 3 für alle Feuer zusammen) und den Feuerschein; der Schein der Fenster und Türen
// zeichnet mit dem Material des nächtlichen Scheins im Dorf (die Erweiterung dorfoptik blendet es mit der Dämmerung ein).
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { hyp } from '../kern/mathe.js';

function farbig(geo, farbe) {
  const n = geo.attributes.position.count, c = new THREE.Color(farbe), a = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { a[i * 3] = c.r; a[i * 3 + 1] = c.g; a[i * 3 + 2] = c.b; }
  geo.setAttribute('color', new THREE.BufferAttribute(a, 3));
  if (geo.attributes.uv) geo.deleteAttribute('uv');
  if (geo.attributes.normal) geo.deleteAttribute('normal');
  return geo;
}

// K: Kontext des Spiels; bau: Ergebnis von baueStadt (schein, fackeln); C: CONFIG.stadt; gruppe: Gruppe der Stadt
export function erzeugeStadtlicht(K, bau, C, gruppe) {
  const L = C.licht, dorf = K.dorf;
  // --- Schein aus Fenstern und Türritzen ---
  let schein = null;
  if (bau.schein) {
    const mat = dorf && dorf.schein ? dorf.schein.material : new THREE.MeshBasicMaterial({ vertexColors: true, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, side: THREE.DoubleSide, fog: false });
    schein = new THREE.Mesh(bau.schein, mat);
    schein.name = 'stadt-schein'; schein.visible = false; schein.frustumCulled = false;
    gruppe.add(schein);
  }
  // --- Fackeln: eine Flamme je Fackel (äußerer und innerer Kegel in einem Netz) ---
  const flammenGeo = mergeGeometries([
    farbig(new THREE.ConeGeometry(0.085, 0.34, 6).translate(0, 0.17, 0), 0xff8a30),
    farbig(new THREE.ConeGeometry(0.045, 0.2, 5).translate(0, 0.1, 0.0), 0xffd98a),
  ]);
  const flammenMat = new THREE.MeshBasicMaterial({ vertexColors: true });
  const fackeln = bau.fackeln.map((p, i) => {
    const netz = new THREE.Mesh(flammenGeo, flammenMat);
    netz.position.set(p.x, p.y, p.z); netz.visible = false; netz.name = p.id;
    gruppe.add(netz);
    // (Feuer des Dorfs: y so, dass das Licht gut einen halben Meter über der Flamme sitzt und die Fackel nicht wärmt;
    // kern ist ein leerer Platzhalter, weil das Flackern beide Teile getrennt skaliert)
    return { id: p.id, x: p.x, y: p.y - L.fackelUnter, z: p.z, innen: false, haus: null, deckeY: Infinity, flamme: netz, aussen: netz, kern: new THREE.Object3D(), versatz: 2.3 + i * 1.37, kraft: L.fackelKraft, fremd: true, fackel: true, tor: p.tor, brennt: false };
  });
  const z = { fackeln: fackeln.length, brennen: 0, imFeuer: 0, schein: schein ? schein.geometry.attributes.position.count / 4 : 0, scheinSichtbar: false, dunkel: false };
  // je Simulationsschritt: wo (Figur), fern (nur die Fernansicht ist zu sehen). Nahe Fackeln kommen bei Dunkelheit zu den
  // Feuern des Dorfs (Licht, Flackern, Schein); ihre Flammen sind nur dann sichtbar
  function aktualisiere(wo, fern) {
    const sonne = K.tageslauf && K.tageslauf.sonne ? K.tageslauf.sonne.y : 1;
    // (Fackeln brennen von der Dämmerung bis zum Morgen; Spielraum gegen Flackern an der Schwelle)
    z.dunkel = z.dunkel ? sonne < L.fackelAus : sonne < L.fackelAn;
    z.brennen = 0; z.imFeuer = 0;
    const liste = dorf ? dorf.feuer : null;
    for (const f of fackeln) {
      const nah = wo && hyp(f.x - wo.x, f.z - wo.z) < L.fackelNah;
      f.brennt = z.dunkel;
      f.flamme.visible = z.dunkel && nah && !fern;
      if (f.brennt) z.brennen++;
      if (!liste) continue;
      const i = liste.indexOf(f), soll = z.dunkel && nah;
      if (soll && i < 0) liste.push(f); else if (!soll && i >= 0) liste.splice(i, 1);
      if (soll) z.imFeuer++;
    }
  }
  // je Bild: Schein aus Fenstern und Türritzen, solange das Dorf seinen Schein zeigt (dorfoptik: Dämmerung, Grafikstufe)
  function bild(fern) {
    if (schein) { schein.visible = !fern && !!(dorf && dorf.schein && dorf.schein.visible); z.scheinSichtbar = schein.visible; }
  }
  function entferne() { if (dorf) for (const f of fackeln) { const i = dorf.feuer.indexOf(f); if (i >= 0) dorf.feuer.splice(i, 1); } }
  return { fackeln, schein, aktualisiere, bild, entferne, zustand: z };
}
