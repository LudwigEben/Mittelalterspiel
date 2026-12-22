// Bewegungen der Dorfbewohner (Mega-Auftrag 5.2): Gangart je Person und Schlüsselhaltungen der Arbeiten.
// Quellenstatus (Recherche in experiment/notizen/figur-recherche.md, Abschnitt 4): Hacken mit der Breithacke im Stand,
// Dreschen mit dem Flegel (Stiel und Klöppel, mit Leder verbunden) über Kopf auf der Tenne, Holzhacken mit beiden
// Händen am Stiel, Schmieden mit dem Hammer rechts und der Zange links, Wasser im Eimer seitlich getragen: als
// Arbeitsform belegt (Monatsbilder, Geräte); die Abfolge der Haltungen im Einzelnen ist Fachwissen, ungeprüft.
//
// Winkel in rad. ober: [Neigung nach vorn, Drehung nach links, Neigung zur rechten Seite] des Oberkörpers in der Hüfte;
// r, l: rechter und linker Arm [Schwung (negativ nach vorn und oben), Abspreizen (positiv nach außen, negativ zur
// Körpermitte), Beugung des Ellbogens (positiv)]; fehlt l, greift die linke Hand an das Werkzeug der rechten (zweite
// Hand; bei Hacke, Beil und Flegel führt der rechte Arm deshalb zur Körpermitte, und der Unterarm dreht um drall
// (rad) nach innen, sodass der Stiel vor dem Körper liegt); knie, huefte: Beugung
// beider Beine; kopf: Nicken (positiv nach unten, zusätzlich zum Ausgleich der Rumpfneigung).
// Je Tätigkeit: dauer (s) eines Zyklus und Schlüssel bei t (0 … 1); dazwischen weich verbunden (Catmull-Rom, im Kreis).

export const GANGART = {
  // Faktoren: schritt (Schrittweite), arm (Armschwung), neigung (Rumpf nach vorn, rad), takt (Schrittfolge), nick
  alter: {
    jung: { schritt: 1.1, arm: 1.15, neigung: -0.02, takt: 1.05, nick: 1.0 },
    mittel: { schritt: 1.0, arm: 1.0, neigung: 0, takt: 1.0, nick: 1.0 },
    alt: { schritt: 0.78, arm: 0.6, neigung: 0.13, takt: 0.88, nick: 0.8 },
  },
  statur: {
    schmal: { abspreizen: -0.02, schritt: 1.0 },
    mittel: { abspreizen: 0, schritt: 1.0 },
    kraeftig: { abspreizen: 0.08, schritt: 0.95 },
  },
  // Frauen im langen Kleid: kürzere Schritte, etwas weniger Armschwung; die Arme etwas weiter vom Körper (Mega-Auftrag 9.5:
  // sonst streifen die Oberarme der schmaleren Figur das Kleid)
  frau: { schritt: 0.62, arm: 0.85, abspreizen: 0.05 },
};

// Personen des Dorfs (Ergänzung zu src/daten/dorf.js, bewohner): Alter und Statur für die Gangart
export const PERSONEN = {
  schmied: { alter: 'mittel', statur: 'kraeftig' },
  baeuerin1: { alter: 'mittel', statur: 'mittel' },
  bauer1: { alter: 'alt', statur: 'mittel' },
  knecht: { alter: 'jung', statur: 'mittel' },
  alte: { alter: 'alt', statur: 'schmal' },
  magd: { alter: 'jung', statur: 'schmal' },
  bauer2: { alter: 'mittel', statur: 'kraeftig' },
  baeuerin2: { alter: 'mittel', statur: 'mittel' },
};

// Gehen: Armschwung (rad), Beugung des Ellbogens in Ruhe und beim Vorschwingen, Rumpfneigung, Hub des Beckens (m),
// Nicken und Wippen des Kopfes [Gehen, –, –] (rad, m) wie bei der Spielfigur (src/figur/gang.js)
export const GEHEN = {
  arm: 0.3, ellbogen: [0.12, 0.2], neigung: 0.035, hub: 0.022,
  kopf: { nicken: [0.024, 0.024, 0.024], hub: [0.008, 0.008, 0.008], verzug: 0.05 },
};
// Last in der linken Hand (Eimer): Arm gestreckt und abgespreizt, Rumpf neigt sich zur anderen Seite, der freie Arm
// spreizt zum Ausgleich ab (Biomechanik einseitiger Lasten: Trefferauszug, siehe Recherche)
export const LAST = { arm: [0.02, 0.2, 0.06], gegenarm: 0.26, seite: 0.095, schwung: 0.2 };

export const ARBEITEN = {
  hacke: {
    dauer: 1.7, zweiteHand: true, drall: 0.7, kopf: 0.15,
    schluessel: [
      { t: 0.0, ober: [0.32, 0.08, 0], r: [-0.85, -0.4, 0.95], knie: 0.22, huefte: 0.25 },
      { t: 0.3, ober: [0.1, 0.04, 0], r: [-2.25, -0.4, 1.0], knie: 0.16, huefte: 0.12 },
      { t: 0.44, ober: [0.55, 0.0, 0], r: [-0.75, -0.4, 0.15], knie: 0.34, huefte: 0.45 },
      { t: 0.7, ober: [0.48, 0.06, 0], r: [-0.45, -0.4, 0.75], knie: 0.3, huefte: 0.4 },
    ],
  },
  beil: {
    dauer: 1.35, zweiteHand: true, drall: 0.7, kopf: 0.12,
    schluessel: [
      { t: 0.0, ober: [0.28, 0, 0], r: [-0.9, -0.4, 0.5], knie: 0.2, huefte: 0.25 },
      { t: 0.5, ober: [0.02, 0, 0], r: [-2.75, -0.4, 1.35], knie: 0.12, huefte: 0.08 },
      { t: 0.64, ober: [0.5, 0, 0], r: [-0.8, -0.4, 0.1], knie: 0.32, huefte: 0.4 },
      { t: 0.82, ober: [0.4, 0, 0], r: [-0.85, -0.4, 0.25], knie: 0.28, huefte: 0.35 },
    ],
  },
  dreschen: {
    dauer: 1.45, zweiteHand: true, drall: 0.7, kopf: 0.1,
    schluessel: [
      { t: 0.0, ober: [0.08, 0.25, 0], r: [-2.6, -0.4, 1.1], knie: 0.15, huefte: 0.1 },
      { t: 0.3, ober: [0.12, 0.05, 0], r: [-2.95, -0.4, 0.55], knie: 0.15, huefte: 0.12 },
      { t: 0.5, ober: [0.45, -0.05, 0], r: [-1.0, -0.4, 0.15], knie: 0.3, huefte: 0.35 },
      { t: 0.72, ober: [0.3, 0.1, 0], r: [-1.7, -0.4, 0.7], knie: 0.22, huefte: 0.25 },
    ],
  },
  weben: {
    dauer: 2.4, kopf: -0.05,
    schluessel: [
      { t: 0.0, ober: [0.06, 0.05, 0], r: [-1.25, 0.15, 1.15], l: [-1.2, 0.15, 1.2], knie: 0.05, huefte: 0.04 },
      { t: 0.35, ober: [0.08, -0.05, 0], r: [-1.55, 0.2, 1.0], l: [-1.1, 0.1, 1.3], knie: 0.06, huefte: 0.05 },
      { t: 0.6, ober: [0.05, 0.05, 0], r: [-1.15, 0.25, 1.25], l: [-1.5, 0.2, 1.0], knie: 0.05, huefte: 0.04 },
      { t: 0.8, ober: [0.07, 0, 0], r: [-1.35, 0.15, 1.1], l: [-1.3, 0.15, 1.1], knie: 0.05, huefte: 0.04 },
    ],
  },
  ruehren: {
    dauer: 1.6, kopf: 0.2,
    schluessel: [
      { t: 0.0, ober: [0.18, 0, 0], r: [-0.85, 0.1, 0.65], l: [-0.6, 0.2, 1.0], knie: 0.08, huefte: 0.1 },
      { t: 0.25, ober: [0.2, 0.03, 0], r: [-0.95, 0.2, 0.55], l: [-0.6, 0.2, 1.0], knie: 0.08, huefte: 0.1 },
      { t: 0.5, ober: [0.18, 0, 0], r: [-1.05, 0.1, 0.75], l: [-0.6, 0.2, 1.0], knie: 0.08, huefte: 0.1 },
      { t: 0.75, ober: [0.16, -0.03, 0], r: [-0.95, 0.0, 0.85], l: [-0.6, 0.2, 1.0], knie: 0.08, huefte: 0.1 },
    ],
  },
  // Schmieden: Schlag bei t = 0 (dort klingt der Hammer); dauer kommt aus CONFIG.bewohner.hammerSek
  schmied: {
    dauer: null, kopf: 0.25,
    schluessel: [
      { t: 0.0, ober: [0.25, -0.05, 0], r: [-0.95, 0.18, 0.3], l: [-0.72, 0.15, 0.12], knie: 0.18, huefte: 0.2 },
      { t: 0.15, ober: [0.23, -0.05, 0], r: [-1.15, 0.2, 0.6], l: [-0.72, 0.15, 0.12], knie: 0.18, huefte: 0.2 },
      { t: 0.55, ober: [0.12, 0.0, 0], r: [-2.1, 0.3, 1.6], l: [-0.73, 0.15, 0.14], knie: 0.15, huefte: 0.15 },
      { t: 0.82, ober: [0.2, -0.04, 0], r: [-1.7, 0.25, 0.9], l: [-0.72, 0.15, 0.12], knie: 0.17, huefte: 0.18 },
    ],
  },
  // Wasser schöpfen (links der Eimer, rechte Hand auf dem Knie)
  schoepfen: {
    dauer: 2.2, kopf: 0.3,
    schluessel: [
      { t: 0.0, ober: [0.5, 0, 0], r: [-0.35, 0.15, 0.6], l: [-0.55, 0.1, 0.2], knie: 0.4, huefte: 0.5 },
      { t: 0.5, ober: [0.56, 0, 0], r: [-0.35, 0.15, 0.6], l: [-0.32, 0.1, 0.08], knie: 0.42, huefte: 0.52 },
    ],
  },
  // Ausgießen am Ziel (der Eimer neigt sich mit dem Unterarm)
  giessen: {
    dauer: 2.6, kopf: 0.25,
    schluessel: [
      { t: 0.0, ober: [0.22, 0, 0], r: [-0.2, 0.2, 0.3], l: [-0.9, 0.12, 0.4], knie: 0.12, huefte: 0.15 },
      { t: 0.5, ober: [0.3, 0, 0], r: [-0.2, 0.2, 0.3], l: [-1.25, 0.12, 0.75], knie: 0.15, huefte: 0.2 },
    ],
  },
};

// Ruhige Haltungen: Sitzen (Hände auf den Oberschenkeln, ab und zu zum Feuer), Essen (Löffel zum Mund), Stehen (Atmen,
// Gewicht verlagern), Sprechen (eine Hand erklärt)
export const RUHE = {
  sitzt: { ober: 0.18, arm: [-0.55, 0.12, 0.65], waermen: { arm: [-1.15, 0.1, 0.35], alle: 9, dauer: 2.2 } },
  isst: { ober: 0.12, r: [-0.75, 0.1, 0.8], l: [-0.7, 0.1, 0.85], mund: { arm: [-0.95, 0.15, 2.05], alle: 4.5, dauer: 0.9 } },
  steht: { arm: [0.05, 0.08, 0.12], atmen: [0.012, 1.6], verlagern: [0.022, 0.45] },
  spricht: { arm: [-0.6, 0.25, 0.8], schwung: [0.15, 3.0], nicken: [0.05, 2.4] },
  // Mega-Auftrag N3: Knien beim Gebet (Becken um die Länge des Unterschenkels tiefer, Maß des Gerüsts; gefaltete Hände)
  kniet: { hub: -0.43, huefte: 0.06, knie: 1.48, ober: 0.1, atmen: 0.012, arm: [-0.5, -0.16, 2.05], kopf: 0.14 },
};
