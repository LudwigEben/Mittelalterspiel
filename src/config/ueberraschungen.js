// Kleine Überraschungen (Etappe M8): Störche, Katze, Blasebalg. Stellschrauben.
export default {
  ueberraschungen: {
    storch: { sicht: 180, flugSek: 70, kreise: 2, radius: 45, pauseSek: [60, 160] },   // m, s, Kreise, m, s
    katze: { sicht: 70, streichelSek: 2.4, folgtSek: 20 },                         // m, s, s
    balg: { dauer: 2.8, ruf: 0.25, saetze: ['Gut so, mehr Luft!', 'Ja, so wird das Eisen weich.', 'Du kannst wiederkommen, wenn du willst.'] },
  },
};
