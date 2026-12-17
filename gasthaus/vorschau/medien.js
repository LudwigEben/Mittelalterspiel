// Eingebettete Medien der Vorschau (Nebenzweig gasthaus, Etappe G2). Alle Dateien stammen aus public/medien/ des
// Spiels (Herkunft und Lizenz: public/medien/nachweise.json bzw. quellen/nachweise/); sie werden beim Bau als
// Datenadressen (base64) in die HTML-Datei geschrieben. Zur Laufzeit wird nichts aus dem Netz geholt.
// Bilder: Feldtextur der Dorfoberflächen (Bruchstein, Balken, Bohlen, Lehm …), Boden (Wiese, Hof).
// Töne: Tür (auf, zu), Knarren, Schritte (Erde, Gras, Holz), Herdfeuer.
import dorfFlaechen from '../../public/medien/texturen/dorf_flaechen.webp?inline';
import bodenWiese from '../../public/medien/texturen/boden_wiese_512.jpg?inline';
import bodenHof from '../../public/medien/texturen/boden_hof_512.jpg?inline';
import t_tuer_auf_1 from '../../public/medien/ton/tuer_auf_1.mp3?inline';
import t_tuer_auf_2 from '../../public/medien/ton/tuer_auf_2.mp3?inline';
import t_tuer_zu_1 from '../../public/medien/ton/tuer_zu_1.mp3?inline';
import t_tuer_zu_2 from '../../public/medien/ton/tuer_zu_2.mp3?inline';
import t_tuer_zu_3 from '../../public/medien/ton/tuer_zu_3.mp3?inline';
import t_tuer_zu_4 from '../../public/medien/ton/tuer_zu_4.mp3?inline';
import t_knarren_1 from '../../public/medien/ton/knarren_1.mp3?inline';
import t_knarren_2 from '../../public/medien/ton/knarren_2.mp3?inline';
import t_knarren_3 from '../../public/medien/ton/knarren_3.mp3?inline';
import t_schritt_erde_1 from '../../public/medien/ton/schritt_erde_1.mp3?inline';
import t_schritt_erde_2 from '../../public/medien/ton/schritt_erde_2.mp3?inline';
import t_schritt_erde_3 from '../../public/medien/ton/schritt_erde_3.mp3?inline';
import t_schritt_erde_4 from '../../public/medien/ton/schritt_erde_4.mp3?inline';
import t_schritt_erde_5 from '../../public/medien/ton/schritt_erde_5.mp3?inline';
import t_schritt_gras_1 from '../../public/medien/ton/schritt_gras_1.mp3?inline';
import t_schritt_gras_2 from '../../public/medien/ton/schritt_gras_2.mp3?inline';
import t_schritt_gras_3 from '../../public/medien/ton/schritt_gras_3.mp3?inline';
import t_schritt_gras_4 from '../../public/medien/ton/schritt_gras_4.mp3?inline';
import t_schritt_gras_5 from '../../public/medien/ton/schritt_gras_5.mp3?inline';
import t_schritt_holz_1 from '../../public/medien/ton/schritt_holz_1.mp3?inline';
import t_schritt_holz_2 from '../../public/medien/ton/schritt_holz_2.mp3?inline';
import t_schritt_holz_3 from '../../public/medien/ton/schritt_holz_3.mp3?inline';
import t_schritt_holz_4 from '../../public/medien/ton/schritt_holz_4.mp3?inline';
import t_schritt_holz_5 from '../../public/medien/ton/schritt_holz_5.mp3?inline';
import t_feuer from '../../public/medien/ton/feuer.mp3?inline';

export const BILDER = { dorfFlaechen, bodenWiese, bodenHof };
export const TOENE = {
  tuer_auf_1: t_tuer_auf_1,
  tuer_auf_2: t_tuer_auf_2,
  tuer_zu_1: t_tuer_zu_1,
  tuer_zu_2: t_tuer_zu_2,
  tuer_zu_3: t_tuer_zu_3,
  tuer_zu_4: t_tuer_zu_4,
  knarren_1: t_knarren_1,
  knarren_2: t_knarren_2,
  knarren_3: t_knarren_3,
  schritt_erde_1: t_schritt_erde_1,
  schritt_erde_2: t_schritt_erde_2,
  schritt_erde_3: t_schritt_erde_3,
  schritt_erde_4: t_schritt_erde_4,
  schritt_erde_5: t_schritt_erde_5,
  schritt_gras_1: t_schritt_gras_1,
  schritt_gras_2: t_schritt_gras_2,
  schritt_gras_3: t_schritt_gras_3,
  schritt_gras_4: t_schritt_gras_4,
  schritt_gras_5: t_schritt_gras_5,
  schritt_holz_1: t_schritt_holz_1,
  schritt_holz_2: t_schritt_holz_2,
  schritt_holz_3: t_schritt_holz_3,
  schritt_holz_4: t_schritt_holz_4,
  schritt_holz_5: t_schritt_holz_5,
  feuer: t_feuer,
};
