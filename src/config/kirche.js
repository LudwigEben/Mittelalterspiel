// Dorfkirche und Pfarrer (Mega-Auftrag N3): Kerzen, Weihrauch, Ablauf der Messe. Erweiterung „dorfkirche“
// (src/erweiterungen/dorfkirche.js); Daten in src/daten/kirche.js.
export default {
  kirche: {
    // Kerzen: Flammen der Altarkerzen und Standleuchter brennen, solange der Pfarrer in der Kirche betet oder die Messe
    // hält; die Öllampe vor dem Altar brennt immer. Licht aus dem Vorrat der Feuerlichter (nur wer in der Kirche ist)
    kerzen: { kraft: 0.42, lampeKraft: 0.22, flackern: 0.12, tempo: 9, flamme: [0.016, 0.06] },
    // Weihrauch: Wölkchen je Grafikstufe, Aufstieg (m/s), Lebensdauer (s), Zug durch die offene Tür (Anteil des Winds),
    // Größe (m) am Anfang und am Ende, Abstand der Wölkchen beim Schwenken (s)
    weihrauch: { wolken: { einfach: 6, niedrig: 10, mittel: 16, hoch: 22 }, steigen: 0.22, leben: 9, zug: 0.12, groesse: [0.06, 0.55], takt: 0.3, sichtweite: 30 },
    // Rauchfass: Schwingen (rad, s je Hin und Her), Länge der Ketten (m)
    rauchfass: { ausschlag: 0.55, periode: 1.6, kette: 0.36 },
    // Ablauf: Übergang zwischen zwei Haltungen (s), Gesten beim Läuten und Ankleiden
    uebergang: 0.7,
    laeuten: { schlaegeSonntag: 12, schlaegeWerktag: 4, hub: 0.35 },
    ankleidenSek: 3.2,       // s: Bewegung an der Truhe; nach der Hälfte wechselt das Gewand (Überblendung)
    // Dauer der Zusammenkunft nach dem Läuten zur Messe (Spielstunden, bis zum Ende der Messe)
    gemeindeStunden: 1.15,
  },
};
