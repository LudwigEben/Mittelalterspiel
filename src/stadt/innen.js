// Begehbare Häuser der Stadt (Mega-Auftrag S2): Aus einem Haus des Plans (src/stadt/plan.js) wird ein Gebäude im Format
// des Dorfs (src/daten/dorf.js), das der Bau des Dorfs (src/dorf/dorf.js) samt Innenraum, Möbeln, Tür, Läden und Zielen
// errichtet (Technik des Spiels, ST5.7). Die Einrichtung richtet sich nach der Nutzung und passt sich der Größe des
// Hauses an. Koordinaten der Möbel relativ zur Hausmitte (x quer, z in die Tiefe, Tür vorn bei +z).
const P = Math.PI;

// Einrichtung je Nutzung: Liste von (b, t) → Möbel; b, t: Innenmaße (etwa Außenmaß − 0,4 m)
const EINRICHTUNG = {
  wohnhaus: (b, t) => [
    { art: 'herd', x: 0.2, z: -0.1 * t },
    { art: 'tisch', x: -b / 2 + 0.9, z: t / 2 - 1.6, b: 1.1, t: 0.7 },
    { art: 'bank', x: -b / 2 + 0.3, z: t / 2 - 1.6, dreh: P / 2, l: 1.2, tisch: true },
    { art: 'hocker', x: -b / 2 + 0.9, z: t / 2 - 2.35, dreh: 0, tisch: true },
    { art: 'bett', x: b / 2 - 0.55, z: -t / 2 + 1.25, seite: -1 },
    { art: 'truhe', x: -b / 2 + 0.45, z: -t / 2 + 0.5, dreh: P / 2 },
    { art: 'regal', x: -b / 2 + 0.2, z: -0.4, dreh: P / 2 },
    { art: 'wiege', x: b / 2 - 0.6, z: 0.6, dreh: -P / 2 },
    { art: 'kienspan', x: -b / 2 + 1.3, z: t / 2 - 2.2 },
  ],
  weber: (b, t) => [
    { art: 'webstuhl', x: 0, z: -t / 2 + 0.45, b: Math.min(1.6, b - 1.6) },
    { art: 'rocken', x: b / 2 - 0.7, z: 0.3, dreh: -P / 2 },
    { art: 'korb', x: -b / 2 + 0.5, z: 0.2 },
    { art: 'herd', x: -0.6, z: 0.9 },
    { art: 'bank', x: -b / 2 + 0.3, z: t / 2 - 1.8, dreh: P / 2, l: 1.2 },
    { art: 'bett', x: b / 2 - 0.55, z: t / 2 - 1.5, seite: 1 },
    { art: 'truhe', x: -b / 2 + 0.45, z: -t / 2 + 1.6, dreh: P / 2 },
  ],
  baecker: (b, t) => [
    { art: 'backtrog', x: -b / 2 + 0.6, z: -0.3, dreh: P / 2 },
    { art: 'herd', x: 0.4, z: -t / 2 + 1.2 },
    { art: 'saecke', x: b / 2 - 0.55, z: -t / 2 + 0.6 },
    { art: 'muehle', x: b / 2 - 0.7, z: 0.4 },
    { art: 'tisch', x: 0, z: t / 2 - 1.3, b: 1.4, t: 0.7 },
    { art: 'regal', x: -b / 2 + 0.2, z: t / 2 - 2.6, dreh: P / 2 },
    { art: 'bett', x: -b / 2 + 0.55, z: -t / 2 + 1.25, seite: 1 },
    { art: 'truhe', x: b / 2 - 0.45, z: t / 2 - 1.7, dreh: -P / 2 },
  ],
  boettcher: (b, t) => [
    { art: 'werkbank', x: 0, z: -t / 2 + 0.6 },
    { art: 'dauben', x: -b / 2 + 0.5, z: 0.2 },
    { art: 'fass', x: b / 2 - 0.6, z: 0.4 },
    { art: 'fass', x: b / 2 - 0.65, z: 1.3 },
    { art: 'hackklotz', x: -0.6, z: 1.0 },
    { art: 'herd', x: 0.7, z: t / 2 - 2.2 },
    { art: 'bett', x: -b / 2 + 0.55, z: t / 2 - 1.5, seite: 1 },
    { art: 'truhe', x: b / 2 - 0.45, z: -t / 2 + 0.5, dreh: -P / 2 },
  ],
  schreiner: (b, t) => [
    { art: 'werkbank', x: 0, z: -t / 2 + 0.6 },
    { art: 'hackklotz', x: b / 2 - 0.7, z: 0.2 },
    { art: 'geraet', x: -b / 2 + 0.04, z: -0.2, dreh: P / 2 },
    { art: 'truhe', x: -b / 2 + 0.45, z: 1.2, dreh: P / 2 },
    { art: 'herd', x: 0.4, z: t / 2 - 2.0 },
    { art: 'bett', x: b / 2 - 0.55, z: t / 2 - 1.5, seite: -1 },
  ],
};

// Maße eines begehbaren Hauses aus dem Plan (auch für Sockel und Stufe im Stadtbau): Breite, Tiefe, Lage der Tür
export function masseVon(h) {
  const b = Math.min(h.b, 7.6), t = Math.min(h.t, 9.5);
  return { b, t, tuerX: Math.max(-b / 2 + 1.0, Math.min(b / 2 - 1.0, (h.ton > 1 ? 1 : -1) * Math.min(1.2, b / 4))) };
}

// Haus des Plans → Gebäude im Format des Dorfs (Lage relativ zur Mitte der Stadt). y0: Bodenhöhe (am Hang der höchste
// Eckpunkt, damit das Gelände nirgends durch den Boden ragt; den Sockel darunter baut der Stadtbau)
export function innenHaus(h, mitte, nutzung, y0) {
  const { b, t, tuerX } = masseVon(h);
  const ib = b - 0.4, it = t - 0.4;
  const moebel = (EINRICHTUNG[nutzung] || EINRICHTUNG.wohnhaus)(ib, it).filter((m) => Math.abs(m.x) < ib / 2 && Math.abs(m.z) < it / 2);
  return {
    ...(Number.isFinite(y0) ? { y0 } : {}),
    id: `stadt-${h.id}`, art: 'haus', name: NAMEN[nutzung] || 'Wohnhaus', wand: h.wand === 'lehm' ? 'lehm' : h.wand === 'stein' ? 'stein' : 'holz', dach: h.dach === 'stroh' ? 'stroh' : 'schindel',
    // (wandH 3,1 m: Stadthäuser sind höher als die des Weilers; so bleibt auch über Bett und Bank an der Wand 2,15 m frei)
    x: h.x - mitte.x, z: h.z - mitte.z, dreh: h.dreh, b, t, wandH: 3.1, begehbar: true, tuer: { x: tuerX },
    laeden: [{ seite: 'hinten', pos: 0, stock: 0 }, { seite: 'vorn', pos: -tuerX, stock: 0 }],
    moebel, stadt: { haus: h.id, nutzung },
  };
}
export const NAMEN = { wohnhaus: 'Wohnhaus', weber: 'Weberei', baecker: 'Bäckerei', boettcher: 'Böttcherei', schreiner: 'Schreinerei' };
export const NUTZUNGEN = Object.keys(EINRICHTUNG);
