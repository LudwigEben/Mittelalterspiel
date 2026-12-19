// Stadt (Mega-Auftrag, Teil S): Stellschrauben der erfundenen Stadt. Grundriss und Inhalte: src/daten/stadt.js; Plan
// (Häuser an den Straßen): src/stadt/plan.js; Bau: src/stadt/bau.js; Erweiterung: src/erweiterungen/stadt.js.
export default {
  stadt: {
    an: true,               // Schalter: ohne Stadt bleibt nur die freie Fläche mit den Wegen (Weltdaten)
    abschnitt: 45,          // m, Kantenlänge eines Abschnitts (ein Netz je Abschnitt, nach Sicht ein- und ausgeblendet)
    mauerStueck: 4.5,       // m, Länge eines Mauerstücks (folgt dem Gelände)
    // m, so weit sind die Abschnitte je Grafikstufe sichtbar (dahinter nur Nebel; Schattenwurf nur im Nahbereich)
    sicht: { einfach: 230, niedrig: 300, mittel: 400, hoch: 520 },
    schattenBis: 120,       // m: Abschnitte, die weiter weg liegen, werfen keinen Schatten
    kollision: true,
  },
};
