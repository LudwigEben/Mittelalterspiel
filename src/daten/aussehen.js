// Aussehen der Spielfigur: Auswahlwerte des Figurenbaukastens.
// Die Spielfigur ist männlich. Farben als Hex-Werte, Formen als Faktoren auf das Grundmodell.

export const HAUTTOENE = {
  hell:     { name: 'hell',          farbe: 0xe7c2a6 },
  rosig:    { name: 'rosig',         farbe: 0xdfb096 },
  mittel:   { name: 'mittel',        farbe: 0xd9ab8a },
  gebraeunt:{ name: 'sonnengebräunt', farbe: 0xc4936c },
  oliv:     { name: 'oliv',          farbe: 0xb58a62 },
  dunkel:   { name: 'dunkel',        farbe: 0x8d6244 },
};

export const HAARFARBEN = {
  blond:       { name: 'blond',        farbe: 0xc9a660 },
  rotblond:    { name: 'rotblond',     farbe: 0xb2703a },
  hellbraun:   { name: 'hellbraun',    farbe: 0x8a6842 },
  braun:       { name: 'braun',        farbe: 0x5a4130 },
  dunkelbraun: { name: 'dunkelbraun',  farbe: 0x3a2a20 },
  schwarz:     { name: 'schwarz',      farbe: 0x1e1a18 },
  grau:        { name: 'grau',         farbe: 0x8d8a86 },
};

// Gesichter: Kopfform (Breite, Höhe, Tiefe), Nase (Breite, Länge, Vorsprung), Kinn (0 … 1), Brauen (Stärke), form: Anteile der
// Formziele des Kopfnetzes (src/figur/kopfnetz.js)
export const GESICHTER = {
  oval:    { name: 'oval',     kopf: [0.81, 1.12, 1.0],  nase: [1, 1, 1],       kinn: 0.3, brauen: 1,   form: {} },
  schmal:  { name: 'schmal',   kopf: [0.76, 1.16, 0.98], nase: [0.85, 1.25, 1.1], kinn: 0.15, brauen: 0.8, form: { oval: 0.7, 'wangen-': 0.8 } },
  rund:    { name: 'rund',     kopf: [0.88, 1.07, 1.03],  nase: [1.15, 0.85, 0.9], kinn: 0.1, brauen: 0.9, form: { rund: 0.8, 'wangen+': 0.8 } },
  kantig:  { name: 'kantig',   kopf: [0.85, 1.1, 1.0],   nase: [1.1, 1.05, 1.05], kinn: 1.0, brauen: 1.3, form: { eckig: 0.7, kinnKnochen: 0.7, brauenVor: 0.15 } },
  markant: { name: 'markant',  kopf: [0.8, 1.14, 1.02],  nase: [1.2, 1.3, 1.35], kinn: 0.6, brauen: 1.5, form: { wangenKnochen: 0.9, 'wangen-': 0.6, kinnVor: 0.6, brauenVor: 0.25, hoecker: 0.8 } },
};

export const HAARLAENGEN = { kurz: { name: 'kurz' }, mittel: { name: 'kinnlang' }, lang: { name: 'schulterlang' } };
export const HAARSTILE = { glatt: { name: 'glatt' }, gewellt: { name: 'gewellt' }, pony: { name: 'mit Stirnfransen' } };
export const BAERTE = { ohne: { name: 'ohne' }, schnurrbart: { name: 'Schnurrbart' }, kinnbart: { name: 'Kinnbart' }, vollbart: { name: 'kurzer Vollbart' } };

// Feinregler des Gesichts (Etappe F2): verändern den gewählten Typ fein, Bereich −1 … +1 (0 = Grundform);
// die Wirkung bei vollem Ausschlag steht in CONFIG.figurdetail.regler
export const GESICHTSREGLER = {
  augenAbstand: { name: 'Augenabstand' }, augenGroesse: { name: 'Augengröße' }, nasenLaenge: { name: 'Nasenlänge' },
  nasenBreite: { name: 'Nasenbreite' }, mundBreite: { name: 'Mundbreite' }, kinnBreite: { name: 'Kinnbreite' },
};

// Standard: der Knappe, wie er bisher aussah
export const AUSSEHEN_STANDARD = {
  groesse: 1.78, statur: 0.4, haut: 'mittel', gesicht: 'oval', haarfarbe: 'braun', haarlaenge: 'kurz', haarstil: 'glatt', bart: 'ohne',
  augenAbstand: 0, augenGroesse: 0, nasenLaenge: 0, nasenBreite: 0, mundBreite: 0, kinnBreite: 0,
};
