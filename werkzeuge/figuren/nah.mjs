// Nahaufnahmen der Figuren (Spielfigur, Pferd, Dorfbewohner) mit eigener Kamera, zum Ansehen (kein Test).
// Aufruf (nach „npm run build“): TEST_PORT=4183 node werkzeuge/figuren/nah.mjs <Zielordner> <Stufe> <Bilder>
// Bilder mit Komma getrennt oder „alle“ (Namen siehe BILDER). Nennt je Figur Netze (= Zeichenaufrufe) und Dreiecke.
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { starteServer, oeffne } from '../../tests/hilfe.mjs';

const [ziel = 'aufnahmen', stufe = 'hoch', wahl = 'alle'] = process.argv.slice(2);
fs.mkdirSync(ziel, { recursive: true });

// Kleidungen: Knappe (Grundausstattung), Reisender (Mantel, Kapuze, Überrock), Ritter (Kettenhemd, Waffenrock, Helm)
const KLEIDER = {
  knappe: { kleidung: { kotte: 'krapprot', beinlinge: 'braun', mantel: null, kapuze: null, ueberrock: null, waffenrock: null }, an: ['uebungsschwert'] },
  reise: { kleidung: { kotte: 'gruen', mantel: 'waidblau', kapuze: 'braun', ueberrock: 'waugelb', waffenrock: null }, an: ['dolch', 'bogen'] },
  ritter: { kleidung: { waffenrock: 'weiss', mantel: null, kapuze: null, ueberrock: null }, an: ['gambeson', 'kettenhemd', 'kettenhaube', 'helm', 'schwert', 'schild'] },
  // (Etappe F: helle Kleidung, damit Gelenkformen im Bild erkennbar sind)
  hell: { kleidung: { kotte: 'natur', beinlinge: 'natur', mantel: null, kapuze: null, ueberrock: null, waffenrock: null }, an: [] },
  // (Etappe F2: Helm ohne Kettenhaube, damit das Haar darunter zu sehen ist)
  // (Etappe F4: Standardausstattung; mit zusätzlichen Waffen für die Prüfung, dass nichts in Rock und Mantel steckt)
  standard: { kleidung: { kotte: 'waidblau', beinlinge: 'braun', schuhe: 'leder', guertel: 'leder', ueberrock: null, waffenrock: 'weiss', kapuze: null, mantel: 'weiss' }, an: ['kettenhemd', 'schwert'] },
  'standard-waffen': { kleidung: { kotte: 'waidblau', beinlinge: 'braun', schuhe: 'leder', guertel: 'leder', ueberrock: null, waffenrock: 'weiss', kapuze: null, mantel: 'weiss' }, an: ['kettenhemd', 'schwert', 'dolch', 'axt'] },
  'standard-ruecken': { kleidung: { kotte: 'waidblau', beinlinge: 'braun', schuhe: 'leder', guertel: 'leder', ueberrock: null, waffenrock: 'weiss', kapuze: null, mantel: 'weiss' }, an: ['kettenhemd', 'kolben', 'bogen', 'schild', 'speer'] },
  // (Etappe F3: Kettenhemd ohne Helm, für die Ego-Sicht der Arme)
  'ritter-ego': { kleidung: { kotte: 'waidblau', beinlinge: 'braun', mantel: null, kapuze: null, ueberrock: null, waffenrock: 'weiss' }, an: ['kettenhemd', 'uebungsschwert'] },
  helm: { kleidung: { kotte: 'krapprot', beinlinge: 'braun', mantel: null, kapuze: null, ueberrock: null, waffenrock: null }, an: ['helm'] },
};
// was: 'figur' | 'pferd' | 'bewohner:<id>'; kamera: Abstand, Höhe des Blickpunkts, Winkel um das Ziel (0 = von vorn)
const BILDER = {
  vorn: { kleid: 'knappe', a: 2.7, h: 0.95, w: 0.25 },
  seite: { kleid: 'knappe', a: 2.7, h: 0.95, w: 1.57 },
  hinten: { kleid: 'knappe', a: 2.7, h: 0.95, w: 2.8 },
  kopf: { kleid: 'knappe', a: 0.75, h: 1.62, w: 0.45 },
  'reise-vorn': { kleid: 'reise', a: 2.7, h: 0.95, w: 0.3 },
  'reise-hinten': { kleid: 'reise', a: 2.7, h: 0.95, w: 2.6 },
  'ritter-vorn': { kleid: 'ritter', a: 2.7, h: 0.95, w: 0.3 },
  'ritter-hinten': { kleid: 'ritter', a: 2.7, h: 0.95, w: 2.7 },
  'ritter-kopf': { kleid: 'ritter', a: 0.8, h: 1.62, w: 0.5 },
  // (Etappe F: Ergänzungen für die Vergleichsbilder)
  'ritter-seite': { kleid: 'ritter', a: 2.7, h: 0.95, w: 1.57 },
  'knie-nah': { kleid: 'hell', a: 1.0, h: 0.5, w: 1.45 },
  'knie-lauf': { kleid: 'hell', a: 1.3, h: 0.55, w: 1.5, sim: [0.95, { y: 1 }] },
  'ellbogen-nah': { kleid: 'hell', a: 1.2, h: 1.15, w: 2.2, sim: [0.9, { y: 1, sprint: true }] },
  'arm-nah': { kleid: 'hell', a: 0.9, h: 0.95, w: 2.0 },
  // (Etappe F2: Gesicht und Haar; dh = Höhe der Kamera über dem Blickpunkt, merkmale = Aussehen)
  gesicht: { kleid: 'knappe', a: 0.42, h: 1.665, dh: 0.02, w: 0 },
  'gesicht-schraeg': { kleid: 'knappe', a: 0.45, h: 1.665, dh: 0.03, w: 0.6 },
  'gesicht-seite': { kleid: 'knappe', a: 0.45, h: 1.665, dh: 0.02, w: 1.57 },
  'kopf-hinten': { kleid: 'knappe', a: 0.62, h: 1.65, dh: 0.12, w: 2.8 },
  'kopf-schulter': { kleid: 'knappe', a: 1.5, h: 1.6, dh: 0.15, w: 0.35 },
  'haar-lang': { kleid: 'knappe', a: 0.75, h: 1.6, dh: 0.1, w: 2.3, merkmale: { haarlaenge: 'lang', haarstil: 'gewellt', bart: 'vollbart', gesicht: 'kantig' } },
  'haar-pony': { kleid: 'knappe', a: 0.55, h: 1.65, dh: 0.05, w: 0.4, merkmale: { haarlaenge: 'mittel', haarstil: 'pony', bart: 'schnurrbart', gesicht: 'rund', haarfarbe: 'blond' } },
  'gesicht-markant': { kleid: 'knappe', a: 0.45, h: 1.665, dh: 0.02, w: 0.35, merkmale: { gesicht: 'markant', bart: 'kinnbart', haarfarbe: 'schwarz', haut: 'oliv' } },
  'gesicht-schmal': { kleid: 'knappe', a: 0.45, h: 1.665, dh: 0.02, w: 0.35, merkmale: { gesicht: 'schmal', haarfarbe: 'rotblond', haut: 'hell' } },
  // (Etappe F3: Hände; hand = [Gegenstand in der rechten Hand oder null, Fackel an], ego = Ego-Sicht)
  'hand-offen': { kleid: 'knappe', a: 0.42, h: 0.82, dh: 0.05, w: 0.9, ziel: 'handRechts' },
  'hand-krug': { kleid: 'knappe', a: 0.5, h: 1.05, dh: 0.05, w: 1.0, hand: ['krug'], ziel: 'handRechts' },
  'hand-becher': { kleid: 'knappe', a: 0.5, h: 1.05, dh: 0.05, w: 0.8, hand: ['becher'], ziel: 'handRechts' },
  'hand-fackel': { kleid: 'knappe', a: 0.55, h: 1.3, dh: 0.05, w: -1.0, hand: [null, true], ziel: 'handLinks' },
  'hand-zuegel': { kleid: 'knappe', was: 'pferd', reitet: true, a: 0.7, h: 1.85, dh: 0.15, w: 1.3, ziel: 'handRechts' },
  'ego-hand': { kleid: 'ritter-ego', ego: true, hand: ['krug', true], sim: [0.6, {}], neigung: -0.55, fov: 95 },
  // (Etappe F4: Standardausstattung)
  'std-vorn': { kleid: 'standard', a: 2.7, h: 0.95, w: 0.25 },
  'std-seite': { kleid: 'standard', a: 2.7, h: 0.95, w: 1.57 },
  'std-hinten': { kleid: 'standard', a: 2.7, h: 0.95, w: 2.8 },
  'std-kopf': { kleid: 'standard', a: 0.8, h: 1.55, dh: 0.08, w: 0.5 },
  'std-kreuz': { kleid: 'standard', a: 0.9, h: 1.3, dh: 0.05, w: 0.15 },
  'std-kette': { kleid: 'standard', a: 0.55, h: 1.25, dh: 0.05, w: 1.3 },
  'std-nacken': { kleid: 'standard', a: 0.8, h: 1.45, dh: 0.15, w: 2.6 },
  'waffen-vorn': { kleid: 'standard-waffen', a: 2.4, h: 0.95, w: 0.6 },
  'waffen-seite': { kleid: 'standard-waffen', a: 2.4, h: 0.95, w: -1.4 },
  'waffen-links': { kleid: 'standard-waffen', a: 2.2, h: 0.85, w: 1.45 },
  'waffen-links-hinten': { kleid: 'standard-waffen', a: 2.2, h: 0.85, w: 2.3 },
  'waffen-rechts-hinten': { kleid: 'standard-waffen', a: 2.2, h: 0.85, w: -2.3 },
  'waffen-hinten': { kleid: 'standard-ruecken', a: 2.6, h: 1.0, w: 2.9 },
  'waffen-schraeg': { kleid: 'standard-ruecken', a: 2.6, h: 1.0, w: 1.9 },
  // (Etappe F5: Lauf und Sprint in Standardausstattung, von schräg vorn)
  'std-lauf': { kleid: 'standard', a: 3.0, h: 0.95, w: 0.7, sim: [1.3, { y: 1 }] },
  'std-sprint': { kleid: 'standard', a: 3.2, h: 0.95, w: 0.8, sim: [2.2, { y: 1, sprint: true }] },
  'gesicht-zu': { kleid: 'knappe', a: 0.42, h: 1.665, dh: 0.02, w: 0.2, lid: 1 },
  'helm-haar': { kleid: 'helm', a: 0.7, h: 1.62, dh: 0.08, w: 2.4, merkmale: { haarlaenge: 'mittel' } },
  lauf: { kleid: 'reise', a: 3.0, h: 0.95, w: 1.2, sim: [1.2, { y: 1 }] },
  sprint: { kleid: 'knappe', a: 3.0, h: 0.95, w: 1.9, sim: [1.6, { y: 1, sprint: true }] },
  schleichen: { kleid: 'reise', a: 2.8, h: 0.8, w: 1.0, sim: [1.2, { y: 1, schleichen: true }] },
  ego: { kleid: 'knappe', ego: true, sim: [1.0, { y: 1 }] },
  pferd: { was: 'pferd', a: 4.6, h: 1.2, w: 1.15 },
  'pferd-vorn': { was: 'pferd', a: 3.6, h: 1.4, w: 0.45 },
  'pferd-hinten': { was: 'pferd', a: 4.2, h: 1.3, w: 2.5 },
  'pferd-kopf': { was: 'pferd', a: 1.9, h: 1.9, w: 0.9, vor: 0.9 },
  sattel: { kleid: 'ritter', was: 'pferd', reitet: true, a: 4.8, h: 1.5, w: 1.25 },
  schritt: { kleid: 'knappe', was: 'pferd', reitet: true, a: 4.8, h: 1.4, w: 1.4, sim: [2.0, { y: 0.4 }] },
  galopp: { kleid: 'reise', was: 'pferd', reitet: true, a: 5.2, h: 1.4, w: 1.9, sim: [3.2, { y: 1, sprint: true }] },
  'galopp-hinten': { kleid: 'reise', was: 'pferd', reitet: true, a: 5.2, h: 1.5, w: 3.0, sim: [3.2, { y: 1, sprint: true }] },
  // (Köpfe der Bewohner aus der Nähe)
  'kopf-schmied': { was: 'bewohner:schmied', a: 0.95, h: 1.55, w: 0.4, nah: true },
  'kopf-magd': { was: 'bewohner:magd', a: 0.9, h: 1.42, w: 0.4, nah: true },
  'kopf-alte': { was: 'bewohner:alte', a: 0.9, h: 1.36, w: 0.4, nah: true },
  'kopf-bauer1': { was: 'bewohner:bauer1', a: 0.95, h: 1.0, w: 0.5, nah: true },
  'kopf-knecht': { was: 'bewohner:knecht', a: 0.95, h: 1.52, w: 0.4, nah: true },
  'kopf-kind1': { was: 'bewohner:kind1', a: 0.85, h: 0.92, w: 0.4, nah: true },
  'kopf-kind2': { was: 'bewohner:kind2', a: 0.85, h: 0.92, w: 0.4, nah: true },
  'kopf-pfarrer': { was: 'bewohner:pfarrer', a: 0.95, h: 1.55, w: 0.4, nah: true },
  schmied: { was: 'bewohner:schmied', a: 2.8, h: 1.0, w: 0.5 },
  baeuerin: { was: 'bewohner:baeuerin2', a: 2.8, h: 1.0, w: 0.4 },
  alte: { was: 'bewohner:alte', a: 2.6, h: 1.0, w: -0.5 },
  bauer: { was: 'bewohner:bauer2', a: 2.8, h: 1.0, w: 0.4 },
  sitzt: { was: 'bewohner:bauer1', a: 3.0, h: 0.8, w: 0.9 },
  magd: { was: 'bewohner:magd', a: 2.8, h: 1.0, w: 0.5 },
  knecht: { was: 'bewohner:knecht', a: 2.8, h: 1.0, w: 2.6 },
  kind: { was: 'bewohner:kind1', a: 2.6, h: 0.6, w: 0.5, sim: [2.5] },
  maedchen: { was: 'bewohner:kind2', a: 2.6, h: 0.6, w: 0.5, sim: [4] },
  'frau-sitzt': { was: 'bewohner:baeuerin2', a: 3.0, h: 0.7, w: 0.9, sitzProbe: true },
  'mantel-lauf': { kleid: 'reise', a: 3.2, h: 0.95, w: 2.2, sim: [2.0, { y: 1, sprint: true }] },
  // (Etappe F6/F7: Stoff und Abnahme in Standardausstattung; folge = [Zahl der Bilder, Abstand in s] mit derselben Eingabe,
  // wind = Richtung relativ zur Figur (π/2 = von der Seite), aufsitzen = Sekunden nach dem Auslösen, sitz = Sitzplatz im Dorf)
  'std-ruhe-hinten': { kleid: 'standard', a: 2.7, h: 0.95, w: 2.8, sim: [3.0, {}] },
  'std-lauf-folge': { kleid: 'standard', a: 3.2, h: 0.95, w: 1.25, sim: [1.5, { y: 1 }], folge: [8, 0.09] },
  'std-sprint-folge': { kleid: 'standard', a: 3.4, h: 0.95, w: 1.25, sim: [2.4, { y: 1, sprint: true }], folge: [8, 0.07] },
  'std-wind': { kleid: 'standard', a: 3.0, h: 0.95, w: 0.9, wind: Math.PI / 2, sim: [3.0, {}], folge: [4, 0.6] },
  'std-pferd-stand': { kleid: 'standard', was: 'pferd', reitet: true, a: 5.0, h: 1.5, w: 1.45, sim: [2.0, {}] },
  'std-pferd-stand-hinten': { kleid: 'standard', was: 'pferd', reitet: true, a: 5.0, h: 1.6, w: 2.95, sim: [2.0, {}] },
  'std-trab': { kleid: 'standard', was: 'pferd', reitet: true, a: 5.2, h: 1.5, w: 1.45, sim: [2.5, { y: 1, trab: true }] },
  'std-trab-hinten': { kleid: 'standard', was: 'pferd', reitet: true, a: 5.2, h: 1.6, w: 2.95, sim: [2.5, { y: 1, trab: true }] },
  'std-galopp': { kleid: 'standard', was: 'pferd', reitet: true, a: 5.4, h: 1.5, w: 1.45, sim: [3.0, { y: 1, sprint: true }] },
  'std-galopp-hinten': { kleid: 'standard', was: 'pferd', reitet: true, a: 5.4, h: 1.6, w: 2.95, sim: [3.0, { y: 1, sprint: true }] },
  'std-reiter-nah': { kleid: 'standard', was: 'pferd', reitet: true, a: 2.3, h: 1.75, w: 1.2, vor: 0.1, sim: [2.5, { y: 1, trab: true }] },
  'std-reiter-vorn': { kleid: 'standard', was: 'pferd', reitet: true, a: 2.6, h: 1.75, w: 0.5, vor: 0.1, sim: [2.5, { y: 1, trab: true }] },
  'std-aufsitzen': { kleid: 'standard', was: 'pferd', aufsitzen: 0.5, a: 4.4, h: 1.3, w: 1.9, folge: [3, 0.6] },
  'std-bank': { kleid: 'standard', sitz: 'bank2', a: 2.6, h: 0.75, w: 0.45 },
  // (Mega-Auftrag R2: Saum und Schlitz des Waffenrocks, Schultern, Gang)
  'r2-saum-vorn': { kleid: 'standard', a: 1.2, h: 0.55, w: 0.1, sim: [2.0, {}] },
  'r2-saum-hinten': { kleid: 'standard', a: 1.3, h: 0.55, w: 2.95, sim: [2.0, {}] },
  'r2-schulter': { kleid: 'standard', a: 1.0, h: 1.45, dh: 0.25, w: 0.55, sim: [1.0, {}] },
  'r2-schulter-hinten': { kleid: 'standard', a: 1.1, h: 1.45, dh: 0.25, w: 2.5, sim: [1.0, {}] },
  'r2-lauf-vorn': { kleid: 'standard', a: 2.6, h: 0.75, w: 0.3, sim: [1.3, { y: 1 }] },
  'r2-sprint-seite': { kleid: 'standard', a: 2.8, h: 0.85, w: 1.5, sim: [2.0, { y: 1, sprint: true }] },
  'r2-reiten-seite': { kleid: 'standard', was: 'pferd', reitet: true, a: 2.4, h: 1.5, w: 1.45, vor: 0.0, sim: [2.0, {}] },
  'r2-reiten-schraeg': { kleid: 'standard', was: 'pferd', reitet: true, a: 2.4, h: 1.55, w: 0.6, vor: 0.0, sim: [2.0, {}] },
  'r2-reiten-hinten': { kleid: 'standard', was: 'pferd', reitet: true, a: 2.6, h: 1.6, w: 2.7, vor: 0.0, sim: [2.0, {}] },
  'r2-galopp-seite': { kleid: 'standard', was: 'pferd', reitet: true, a: 2.8, h: 1.5, w: 1.45, vor: 0.0, sim: [3.0, { y: 1, sprint: true }] },
  'r2-galopp-hinten': { kleid: 'standard', was: 'pferd', reitet: true, a: 3.0, h: 1.6, w: 2.9, vor: 0.0, sim: [3.0, { y: 1, sprint: true }] },
  'r2-trab-hinten': { kleid: 'standard', was: 'pferd', reitet: true, a: 2.8, h: 1.6, w: 3.0, vor: 0.0, sim: [2.5, { y: 1 }] },
};

const server = await starteServer();
const dateien = [];
try {
  const { browser, seite, fehler } = await oeffne({ breite: 760, hoehe: 760 });
  await seite.click('#s-neu'); await seite.click('#b-start');
  await seite.evaluate((stufe) => {
    const s = window.__spiel; s.einstellungen.hinweise = false; s.ui.verbergeHinweis(); s.pferd.verhalten.zustand.an = false;
    document.body.classList.add('fotomodus'); s.qualitaet.setzeModus(stufe); s.tageslauf.setzeStunden(24 + 11);
    s.setzeUmweltSofort && s.setzeUmweltSofort();
  }, stufe);
  await seite.waitForFunction(() => window.__spiel.medien.zustand.offen === 0, null, { timeout: 90000 }).catch(() => {});
  const namen = wahl === 'alle' ? Object.keys(BILDER) : wahl.split(',');
  for (const name of namen) {
    const B = BILDER[name];
    if (!B) { console.log(`unbekanntes Bild: ${name}`); continue; }
    const aus = await seite.evaluate(async ({ B, K }) => {
      const s = window.__spiel, T = s.renderer.constructor ? null : null;
      // Aussehen (sonst der Standard)
      const mk = JSON.stringify(B.merkmale || {});
      if (window.__nahMerkmale !== mk) { window.__nahMerkmale = mk; s.neuesSpiel({ merkmale: B.merkmale || {} }); s.einstellungen.hinweise = false; s.ui.verbergeHinweis(); s.pferd.verhalten.zustand.an = false; }
      // Kleidung und Ausrüstung
      if (B.kleid) {
        if (s.reiten.zustand.zustand !== 'frei') s.setzePferd(8, 14, 0.6, false);
        for (const id of [...s.inventar.zustand.ausruestung]) s.aendereInventar({ art: 'teil', id, wert: false });
        for (const [id, wert] of Object.entries(K.kleidung)) s.aendereInventar({ art: 'kleidung', id, wert });
        for (const id of K.an) s.aendereInventar({ art: 'teil', id, wert: true });
      }
      // Wind (Stärke 1, Richtung relativ zur Blickrichtung der Figur); sonst ruhig
      if (B.wind !== undefined) { s.wetter.setzeSofort('gewitter'); s.wetter.zustand.wind = 1; s.wetter.zustand.windRichtung = 2.4 + B.wind; } else if (window.__nahWind !== false) { s.wetter.setzeSofort('sonne'); s.wetter.zustand.wind = 0; }
      window.__nahWind = B.wind !== undefined;
      // Gegenstand in der Hand, Fackel
      if (B.hand !== undefined || window.__nahHand) {
        const t = s.erweiterungen.tasche; window.__nahHand = !!B.hand;
        if (B.hand && B.hand[0]) { s.inventar.nimm(B.hand[0]); t.nimmInHand(B.hand[0]); } else t.leereHand();
        if (s.fackel.zustand.an !== !!(B.hand && B.hand[1])) s.aktion('fackel');
      }
      const was = B.was || 'figur';
      // (Wind bleibt während der Simulation auf Stärke 1, sonst zieht ihn das Wetter zu seinem Zielwert)
      const halte = B.wind === undefined ? undefined : () => { s.wetter.zustand.wind = 1; s.wetter.zustand.windRichtung = 2.4 + B.wind; };
      let ziel, gier, probe = null, lage = null;
      if (was === 'pferd') {
        s.setzeFigur(20, 22, 0.6); s.setzePferd(8, 14, 0.6, !!B.reitet);
        if (B.aufsitzen !== undefined) {
          // links neben dem Pferd (Pferd mit Blick 0,6 rad), dann Aufsitzen über die Taste am Pferd auslösen
          s.setzeFigur(8 + Math.cos(0.6) * 1.2, 14 - Math.sin(0.6) * 1.2, 0.6); s.simuliere(0.5); s.aktion('pferd', 'taste'); s.simuliere(B.aufsitzen);
        } else if (B.sim) s.simuliere(B.sim[0], B.sim[1], halte); else s.simuliere(0.6);
        lage = () => ({ ziel: s.pferd.zustand.pos, gier: s.pferd.zustand.gier });
      } else if (was.startsWith('bewohner:')) {
        const kind = s.erweiterungen.figuren.kinder.find((x) => x.id === was.slice(9));
        const b = kind ? { pos: kind, get gier() { return kind.gier; }, modell: kind.modell } : s.bewohner.liste.find((x) => x.id === was.slice(9));
        if (!b) return { fehlt: true };
        s.setzeFigur(b.pos.x + 7, b.pos.z + 7, 0); s.kam.zustand.gier = Math.atan2(-9, -9); s.simuliere(B.sim ? B.sim[0] : 0.5);
        // (Köpfe: dicht herangehen, damit die nahe Fassung entsteht)
        if (B.nah) { s.setzeFigur(b.pos.x + Math.sin(b.gier) * 1.3, b.pos.z + Math.cos(b.gier) * 1.3, b.gier + Math.PI); s.kam.zustand.gier = b.gier + Math.PI; for (let k = 0; k < 10; k++) { s.simuliere(1 / 5); s.renderer.render(s.szene, s.kam.kamera); } s.setzeFigur(b.pos.x - Math.sin(b.gier) * 2, b.pos.z - Math.cos(b.gier) * 2, b.gier); }
        const z0 = { x: b.pos.x, y: s.gelaende.hoehe(b.pos.x, b.pos.z), z: b.pos.z }, g0 = b.gier; probe = B.sitzProbe ? b : null;
        lage = () => ({ ziel: z0, gier: g0 });
      } else {
        if (s.reiten.zustand.zustand !== 'frei') s.setzePferd(8, 14, 0.6, false);
        s.setzePferd(40, 40, 0, false); s.setzeFigur(3, 10, 2.4);
        if ((s.kam.zustand.modus === 'ego') !== !!B.ego) s.aktion('perspektive');
        if (B.ego) s.kam.zustand.gier = 2.4;   // (Ego: Blick in Richtung der Figur, nicht in die der vorigen Aufnahme)
        if (B.neigung !== undefined) s.kam.zustand.neigung = B.neigung;
        if (B.sitz) {
          // vor den Sitzplatz stellen, warten, bis er das nächste Ziel ist, Hinsetzen bis zum Halten
          const q = s.dorf.sitze.get(B.sitz), vx = Math.sin(q.gier), vz = Math.cos(q.gier);
          s.setzeFigur(q.ax + vx * 0.6, q.az + vz * 0.6, q.gier + Math.PI); s.kam.zustand.gier = q.gier + Math.PI; s.simuliere(0.3);
          for (let t = 0; t < 20 && (s.interaktion.zustand.kandidat || {}).id !== B.sitz; t += 0.5) s.simuliere(0.5);
          s.aktion('aktion');
          for (let t = 0; t < 8 && s.interaktion.aktiv && s.interaktion.zustand.phase !== 'halten'; t += 1 / 60) s.simuliere(1 / 60);
          s.simuliere(1.0);
        } else if (B.sim) s.simuliere(B.sim[0], B.sim[1], halte); else s.simuliere(0.5);
        lage = () => ({ ziel: s.f.pos, gier: s.f.gier });
      }
      ({ ziel, gier } = lage());
      const zaehle = (...wurzeln) => { let netze = 0, schatten = 0, dreiecke = 0; for (const w of wurzeln) w.traverse((o) => { if (!o.isMesh || !o.visible) return; netze++; if (o.castShadow) schatten++; const g = o.geometry; dreiecke += (g.index ? g.index.count : g.attributes.position.count) / 3; }); return `${netze} Netze (${schatten} mit Schatten), ${Math.round(dreiecke)} Dreiecke`; };
      const zahl = was === 'pferd' ? zaehle(s.pferd.modell.wurzel, s.pferd.modell.beinGruppe) + (B.reitet ? ' | Figur ' + zaehle(s.figur.wurzel, s.figur.beinGruppe) : '') : was === 'figur' ? zaehle(s.figur.wurzel, s.figur.beinGruppe) : zaehle((s.erweiterungen.figuren.kinder.find((x) => x.id === was.slice(9)) || s.bewohner.liste.find((x) => x.id === was.slice(9))).modell.wurzel);
      await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
      if (B.lid !== undefined && s.figur.lider) s.figur.lider.setze(B.lid);
      // Blickziel an einer Hand (Weltlage des Haltepunkts)
      if (B.ziel) { s.simuliere(0.3, B.sim ? B.sim[1] : {}); const h = B.ziel === 'handLinks' ? s.figur.handLinks : s.figur.hand; h.updateWorldMatrix(true, false); const p = h.getWorldPosition(new s.figur.wurzel.position.constructor()); ziel = { x: p.x, y: p.y - B.h, z: p.z }; }
      if (probe) { s.bewohner.stelleBeine(probe.modell, 0, false, true); probe.modell.wurzel.position.y -= 0.42; }
      const aufnahme = () => {
        if (B.ego) {
          // (Kamera ausdrücklich an die Augen setzen; sonst stünde sie nach einem Ortswechsel noch am alten Platz)
          if (B.neigung !== undefined) s.kam.zustand.neigung = B.neigung;
          s.kam.aktualisiere(0, s.f, s.figur.masse.groesse, s.figur.masse.augen); s.kam.kamera.updateMatrixWorld(true);
          // (fov: weiterer Bildwinkel, damit im quadratischen Bild beide Hände zu sehen sind wie im Querformat)
          const ke = B.fov ? s.kam.kamera.clone() : s.kam.kamera;
          if (B.fov) { ke.fov = B.fov; ke.updateProjectionMatrix(); }
          s.renderer.render(s.szene, ke); return s.renderer.domElement.toDataURL('image/jpeg', 0.9);
        }
        const k = s.kam.kamera.clone(); k.fov = 34; k.near = 0.05; k.aspect = s.renderer.domElement.width / s.renderer.domElement.height; k.updateProjectionMatrix();
        const w = gier + B.w, vor = B.vor || 0;
        const zx = ziel.x + Math.sin(gier) * vor, zz = ziel.z + Math.cos(gier) * vor;
        k.position.set(zx + Math.sin(w) * B.a, ziel.y + B.h + (B.dh ?? 0.25), zz + Math.cos(w) * B.a); k.lookAt(zx, ziel.y + B.h, zz); k.updateMatrixWorld(true);
        // Himmelskuppel und Sterne folgen im Spiel der Spielkamera; für das Bild an die Bildkamera setzen
        const kp = s.kam.kamera.position, mit = s.szene.children.filter((o) => o !== s.kam.kamera && o.position.equals(kp));
        for (const o of mit) o.position.copy(k.position);
        s.renderer.render(s.szene, k);
        for (const o of mit) o.position.copy(kp);
        return s.renderer.domElement.toDataURL('image/jpeg', 0.9);
      };
      // Bildfolge: weiter mit derselben Eingabe, Kamera folgt der Figur bzw. dem Pferd
      const bilder = [aufnahme()];
      if (B.folge) {
        for (let i = 1; i < B.folge[0]; i++) {
          s.simuliere(B.folge[1], B.sim && B.aufsitzen === undefined ? B.sim[1] : {}, halte);
          ({ ziel, gier } = lage());
          bilder.push(aufnahme());
        }
      }
      return { bilder, zahl };
    }, { B, K: B.kleid ? KLEIDER[B.kleid] : null });
    if (aus.fehlt) { console.log(`${name}: fehlt`); continue; }
    aus.bilder.forEach((bild, i) => {
      const datei = path.join(ziel, `${name}${aus.bilder.length > 1 ? '-' + (i + 1) : ''}-${stufe}.jpg`);
      fs.writeFileSync(datei, Buffer.from(bild.split(',')[1], 'base64'));
      dateien.push(datei);
    });
    console.log(`${name}: ${aus.zahl}`);
  }
  if (fehler.length) console.log('FEHLER:\n' + [...new Set(fehler)].slice(0, 12).join('\n'));
  await browser.close();
} finally { server.kill(); }
if (dateien.length > 1) {
  try {
    const spalten = Math.min(4, Math.ceil(Math.sqrt(dateien.length)));
    execFileSync('montage', [...dateien, '-tile', `${spalten}x`, '-geometry', '380x380+2+2', path.join(ziel, `blatt-${stufe}.jpg`)], { stdio: 'ignore' });
    console.log(`Übersicht: ${path.join(ziel, `blatt-${stufe}.jpg`)}`);
  } catch { /* ohne ImageMagick kein Blatt */ }
}
