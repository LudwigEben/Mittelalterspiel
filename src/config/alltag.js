// Alltag der Dorfbewohner (Etappe M8): Stellschrauben. Inhalte (Wohnungen, Pläne, Orte): src/daten/alltag.js.
export default {
  alltag: {
    feuer: { ab: 18.5, bis: 7 },     // Uhrzeit: Die Dorffeuer brennen von „ab“ bis „bis“ (über Mitternacht), im Winter den ganzen Tag
    festSek: 2.5,                    // s ohne Fortschritt auf dem Weg: dann an den nächsten Wegpunkt versetzt (nur, wo es keiner sieht)
    netzWeite: 46,                   // m: längste Kante im Wegenetz (verbunden wird nur, was freie Sicht hat)
    tuerZuAb: 1.4,                   // m: Steht die Figur näher an der Tür, bleibt sie offen
    // Andacht: Nach dem Läuten kommen alle, die wach und im Dorf sind, in die Kirche und bleiben so lange (Spielstunden)
    kirche: { dauer: 0.6, weite: 150, stehen: [[-0.8, 4.2], [0.8, 4.2], [0, 3.2]] },   // stehen: im Saal nahe der Tür (relativ zur Kirche)
    // Konrad führt die Weidetiere (Schafe, Rinder) morgens auf die Weide und abends in den Stall; das Gatter ist sonst zu
    herde: { hirt: 'bauer2', herden: ['schafe', 'rinder'], wartenSek: 40 },
  },
};
