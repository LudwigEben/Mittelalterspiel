// Kodex-Einträge zur Stadt (Mega-Auftrag, Teil S, ST3.3): kurz, freiwillig, mit Quellenstatus. Fundstellen:
// experiment/notizen/stadt-recherche.md und stadtkirche-recherche.md (Abschnitt „Stadt“ in kodex-quellen.md).
import { STADT } from './stadt.js';

const M = STADT.mitte;
const tor = (x, z) => [M.x + x, M.z + z];

export const STADT_KODEX = [
  {
    id: 'stadt', titel: 'Wendelsfurt', rubrik: 'orte', status: 'erfunden',
    text: 'Eine kleine Stadt auf der Kuppe östlich des Bachs, mit Mauer, drei Toren, Straßenmarkt und Pfarrkirche. Hier leben Handwerker, Händler und Ackerbürger; für den Stadtherrn halten Schultheiß und Vogt Gericht und Markt.',
    abweichung: 'Erfunden. Kleiner und dichter gebaut als reale Städte um 1200, die oft 1500 bis 2500 Einwohner zählten.',
    ausloeser: { art: 'nahe', welt: [M.x, M.z], r: 115 },
  },
  {
    id: 'stadtmauer', titel: 'Stadtmauer', rubrik: 'bauen', status: 'ungeprueft',
    text: 'Bruchsteinmauer mit Zinnen; innen ein hölzerner, überdachter Wehrgang auf Streben. Die Mauertürme sind zur Stadt hin offen, die Tortürme viereckig mit Rundbogen-Durchfahrt und zwei Torflügeln.',
    abweichung: 'Viele Städte hatten um 1200 noch Wall und Palisade. Höhe, Zinnen und Wehrgang folgen meist späteren Belegen.',
    ausloeser: [{ art: 'nahe', welt: tor(4, 71), r: 22 }, { art: 'nahe', welt: tor(-12, -73), r: 22 }, { art: 'nahe', welt: tor(-65, 8), r: 22 }],
  },
];
