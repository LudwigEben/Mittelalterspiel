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
  // (Mega-Auftrag S2)
  {
    id: 'gassen', titel: 'Gassen', rubrik: 'alltag', status: 'ungeprueft',
    text: 'Die Gassen sind nicht gepflastert: festgetretener Lehm und Kies, in der Mitte der breiteren eine offene Rinne für Regen und Abwasser. Wo es nass bleibt, liegen quer verlegte Bohlen. Hühner, Schweine und Misthaufen gehören dazu.',
    abweichung: 'Pflaster kam in deutschen Städten erst später auf; Bohlenwege sind etwa aus Lübeck im späten 12. Jahrhundert bekannt.',
    ausloeser: [{ art: 'nahe', welt: tor(-33, 12), r: 12 }, { art: 'nahe', welt: tor(8, 22), r: 9 }, { art: 'nahe', welt: tor(-58, 0), r: 10 }],
  },
  {
    id: 'stadtbrunnen', titel: 'Brunnen der Stadt', rubrik: 'alltag', status: 'ungeprueft',
    text: 'Die Ziehbrunnen reichen bis zum Grundwasser. Eine Haspel mit Kurbel hebt den Eimer, ein kleines Dach hält Laub und Schmutz ab. Für die Brunnen sorgt die Gemeinde; Wäsche wird am Bach gewaschen, nicht am Brunnen.',
    ausloeser: STADT.brunnen.map((b) => ({ art: 'nahe', welt: tor(b.x, b.z), r: 5 })),
  },
  {
    id: 'waesche', titel: 'Wäsche', rubrik: 'alltag', status: 'umstritten',
    text: 'Gewaschen wird mit Lauge aus Asche, meist am Bach. In Wendelsfurt trocknet die Wäsche an Leinen hoch über den Gassen, so hoch, dass auch Reiter darunter durchkommen.',
    abweichung: 'Leinen über Gassen zeigen erst Bilder des 16. Jahrhunderts. Um 1200 trocknete Wäsche eher auf Hecken, Zäunen, Wiesen oder an Stangen.',
    ausloeser: { art: 'ereignis', name: 'stadt-waesche' },
  },
  {
    id: 'nachtlicht', titel: 'Licht bei Nacht', rubrik: 'alltag', status: 'ungeprueft',
    text: 'Laternen an den Gassen gibt es nicht. Nachts brennen nur an den Toren Fackeln; aus manchen Häusern dringt Herd- oder Kienspanlicht durch Läden und Türritzen. Wer unterwegs ist, trägt ein eigenes Licht.',
    abweichung: 'Die meisten Belege zur nächtlichen Ordnung der Städte stammen aus dem späten Mittelalter.',
    ausloeser: { art: 'ereignis', name: 'stadt-fackel' },
  },
];
