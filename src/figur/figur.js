// Spielfigur: einfaches, aus Grundkörpern gebautes Modell eines Knappen.
// Alle Maße leiten sich aus der Körpergröße ab (Vorbereitung für den Figurenbaukasten, Stufe 3).
import * as THREE from 'three';

const FARBEN = {
  haut: 0xd9ab8a, haar: 0x5a4130, kotte: 0x596f8c, beinling: 0x6d4f38,
  schuh: 0x3b2b21, guertel: 0x3a2a1c,
};

export function erzeugeFigur(groesse) {
  const H = groesse;
  const mat = (hex) => new THREE.MeshLambertMaterial({ color: hex });
  const M = {
    haut: mat(FARBEN.haut), haar: mat(FARBEN.haar), kotte: mat(FARBEN.kotte),
    beinling: mat(FARBEN.beinling), schuh: mat(FARBEN.schuh), guertel: mat(FARBEN.guertel),
  };
  const masse = {
    groesse: H,
    knoechel: 0.04 * H,
    oberschenkel: 0.245 * H,
    unterschenkel: 0.245 * H,
    hueftBreite: 0.05 * H,
    augen: 0.935 * H,
    zehe: 0.105 * H,        // Fußspitze vor dem Knöchel
    ferse: 0.035 * H,       // Ferse hinter dem Knöchel
    fussMitte: 0.035 * H,   // Mitte des Fußes vor dem Knöchel
  };
  masse.bein = masse.oberschenkel + masse.unterschenkel;
  masse.huefte = masse.knoechel + masse.bein * 0.985; // Hüfthöhe im Stand

  const netz = (geo, material, eltern, schatten = true) => {
    const m = new THREE.Mesh(geo, material);
    m.castShadow = schatten;
    eltern.add(m);
    return m;
  };

  // wurzel: steht auf Fußhöhe, dreht sich mit der Blickrichtung (vorn = +Z)
  const wurzel = new THREE.Group();
  wurzel.name = 'figur';
  // rumpf: Ursprung auf Hüfthöhe; wird von der Beinanimation gehoben, gesenkt und geneigt
  const rumpf = new THREE.Group();
  wurzel.add(rumpf);

  const oberHoehe = 0.29 * H; // Hüfte bis Schulter
  netz(new THREE.BoxGeometry(0.17 * H, 0.08 * H, 0.11 * H).translate(0, 0.01 * H, 0), M.kotte, rumpf);
  const brust = netz(new THREE.CylinderGeometry(0.105 * H, 0.085 * H, oberHoehe, 10).translate(0, oberHoehe / 2 + 0.03 * H, 0), M.kotte, rumpf);
  brust.scale.z = 0.62;
  // Rock der Kotte (bis über die Oberschenkel)
  const rock = netz(new THREE.CylinderGeometry(0.09 * H, 0.14 * H, 0.2 * H, 10, 1, true).translate(0, -0.06 * H, 0), M.kotte, rumpf);
  rock.material = M.kotte.clone();
  rock.material.side = THREE.DoubleSide;
  rock.scale.z = 0.8;
  netz(new THREE.CylinderGeometry(0.09 * H, 0.09 * H, 0.022 * H, 10).translate(0, 0.045 * H, 0), M.guertel, rumpf).scale.z = 0.66;
  netz(new THREE.CylinderGeometry(0.03 * H, 0.034 * H, 0.05 * H, 8).translate(0, oberHoehe + 0.05 * H, 0), M.haut, rumpf);

  const kopf = new THREE.Group();
  kopf.position.y = oberHoehe + 0.135 * H;
  rumpf.add(kopf);
  netz(new THREE.SphereGeometry(0.062 * H, 12, 10).scale(0.92, 1.12, 1), M.haut, kopf);
  netz(new THREE.SphereGeometry(0.066 * H, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.55).scale(0.95, 1.1, 1.04).translate(0, 0.008 * H, -0.006 * H), M.haar, kopf);
  netz(new THREE.BoxGeometry(0.014 * H, 0.022 * H, 0.02 * H).translate(0, -0.008 * H, 0.062 * H), M.haut, kopf, false);

  // Arme: Schultergelenk, Oberarm, Ellbogen, Unterarm, Hand
  const arme = [];
  for (const seite of [1, -1]) {
    const schulter = new THREE.Group();
    schulter.position.set(seite * 0.118 * H, oberHoehe + 0.005 * H, 0);
    rumpf.add(schulter);
    netz(new THREE.CylinderGeometry(0.028 * H, 0.024 * H, 0.17 * H, 8).translate(0, -0.085 * H, 0), M.kotte, schulter);
    const ellbogen = new THREE.Group();
    ellbogen.position.y = -0.17 * H;
    schulter.add(ellbogen);
    netz(new THREE.CylinderGeometry(0.023 * H, 0.019 * H, 0.15 * H, 8).translate(0, -0.075 * H, 0), M.kotte, ellbogen);
    netz(new THREE.SphereGeometry(0.024 * H, 8, 6).translate(0, -0.165 * H, 0), M.haut, ellbogen);
    schulter.rotation.z = seite * 0.09;
    arme.push({ seite, schulter, ellbogen });
  }

  // Beine: in Weltkoordinaten, werden von der Beinanimation ausgerichtet
  const beinGruppe = new THREE.Group();
  beinGruppe.name = 'figur-beine';
  const beine = [];
  for (const seite of [1, -1]) {
    const ober = netz(new THREE.CylinderGeometry(0.043 * H, 0.034 * H, 1, 8).translate(0, -0.5, 0), M.beinling, beinGruppe);
    const unter = netz(new THREE.CylinderGeometry(0.033 * H, 0.024 * H, 1, 8).translate(0, -0.5, 0), M.beinling, beinGruppe);
    const fuss = netz(new THREE.BoxGeometry(0.052 * H, 0.04 * H, 0.14 * H).translate(0, -0.018 * H, 0.035 * H), M.schuh, beinGruppe);
    fuss.rotation.order = 'YXZ';
    ober.scale.y = masse.oberschenkel; unter.scale.y = masse.unterschenkel;
    beine.push({ seite, ober, unter, fuss });
  }

  function setzeEgo(ego) { kopf.visible = !ego; }

  // Hand des rechten Arms (trägt die Fackel)
  const rechts = arme.find((a) => a.seite === -1);
  const hand = new THREE.Group();
  hand.position.y = -0.165 * H;
  rechts.ellbogen.add(hand);

  return { wurzel, rumpf, kopf, arme, beinGruppe, beine, masse, setzeEgo, hand, armRechts: rechts };
}
