// Räuber und Wache (Etappe M7): Stellschrauben. Inhalte (Lager, Leute, Wachposten): src/daten/raeuber.js.
// Schwellen sind Kennungen der Ruf-Stufen (CONFIG.auftraege.ruf.stufen): „bis“ schließt die Stufe ein.
export default {
  raeuber: {
    auftraegeBis: 'zwielichtig',   // die Räuber vergeben Aufträge nur an Figuren mit höchstens diesem Ruf
    handelBis: 'zwielichtig',      // … und handeln nur mit ihnen
    hinweiseBis: 'verrufen',       // … und geben ihnen Hinweise
    geschenkBis: 'verhasst',       // … und beschenken sie (einmal je Spieltag: Brot und Pfennige)
    zollAb: 'fremd',               // ab hier verlangen sie Wegzoll
    verjagenAb: 'geachtet',        // ab hier jagen sie die Figur ohne Wegzoll fort
    wacheAusweisenBis: 'verrufen', // bis hier weist die Wache die Figur ab
    wacheHinweiseAb: 'hochgeachtet',
    truppAb: 'vertraut',           // ab hier laufen zwei Räuber der Figur nach (Trupp) und verlangen mehr
    wacheGewarntBis: 'zwielichtig',  // bis hier ist die Wache vor der Figur gewarnt (spricht sie schärfer an)
    wacheVertrautAb: 'vertraut',   // ab hier grüßt die Wache freundlich
    zoll: 2, zollTrupp: 4,         // Pfennige Wegzoll (einmal je Spieltag und Lager); beim Trupp mehr
    geschenk: { pf: 2, brot: 1 },
    lagerWeite: 26,                // m um die Lagermitte: Hier fordern die Räuber Wegzoll
    verfolgWeite: 55,              // m um die Lagermitte: so weit verfolgen sie die Figur
    verfolgSek: 45,                // s: länger läuft ihr niemand nach
    vorsprung: 1.5,                // s: so lange warten sie, wenn die Figur wegläuft
    abstand: 2.4,                  // m: so nah kommen sie heran, bevor sie reden
    tempo: { gehen: 1.25, laufen: 4.5 },   // m/s (die Figur läuft 4,8 und sprintet 7,7: Weglaufen gelingt knapp)
    rufSek: [3, 6],                // s zwischen zwei Rufen beim Verfolgen
    sichtweite: 160,               // m: bis hierhin sind Lager und Leute zu sehen und werden berechnet
    feuerWeite: 80,                // m: so nah an der Kamera steht das Lagerfeuer in der Feuerliste des Dorfs (Licht bis 75 m)
    wache: { weite: 16, ausweisenWeite: 26, abstand: 1.9, tempo: 3.4, rufSek: 5 },   // m, m, m, m/s, s
    // Dorf: Verhasste weisen bis zu zahl Leute aus weite m hinaus (sie stellen sich abstand m vor die Figur)
    vertreiben: { zahl: 2, weite: 45, abstand: 1.8, rufSek: 4.5 },
  },
};
