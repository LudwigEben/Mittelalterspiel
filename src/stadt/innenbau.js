// Begehbare Häuser der Stadt über den Bau des Dorfs (Mega-Auftrag S2, ST5.7): Eine eigene Instanz von erzeugeDorf baut
// die begehbaren Häuser der Stadt mit Innenraum, Möbeln, Tür, Läden, Truhen und Betten. Angeschlossen an die Systeme des
// Spiels wie das Gasthaus: Ziele über das Interaktionssystem (Türen, Truhen und Läden schalten über die eigene Instanz),
// „drinnen“ über K.dorf.registriereInnen (Wetter, Ton, Spuren), Bild je Bild, Spielstand über die Erweiterung.
import { erzeugeDorf } from '../dorf/dorf.js';
import { DORF } from '../daten/dorf.js';

export function baueInnenhaeuser(K, gebaeude, mitte, ereignis = () => {}) {
  const D = {
    id: 'stadt-innen', name: 'Wendelsfurt', status: 'erfunden', mitte, radius: 95, rand: 0,
    ankunft: { x: 0, z: 0, gier: 0 }, aussen: [], sachen: [], gebaeude, schmiede: DORF.schmiede,
  };
  const inst = erzeugeDorf(D, K.gelaende, K.physik, ereignis);
  K.szene.add(inst.gruppe);
  // Ziele anmelden; Türen, Truhen und Läden schalten über diese Instanz
  for (const t of inst.ziele) {
    if (t.obj && typeof t.obj.setzeOffen !== 'function') { const o = t.obj; o.setzeOffen = (w) => inst.setzeOffen(o.id, w); }
    if (K.interaktion && K.interaktion.fuegeZielHinzu) K.interaktion.fuegeZielHinzu(t);
  }
  if (K.dorf && K.dorf.registriereInnen) K.dorf.registriereInnen((x, z) => inst.innen(x, z));
  return inst;
}
