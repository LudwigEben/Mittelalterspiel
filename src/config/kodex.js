// Kodex (Etappe E7): Stellschrauben für Auslöser, Meldung und Seite.
export default {
  kodex: {
    pruefTakt: 0.4,          // s, Abstand der Zustandsprüfungen (Nähe, Wetter, Reiten …)
    meldungDauer: 5200,      // ms, Anzeigedauer der Meldung „Neuer Eintrag im Kodex“
    meldungAbstand: 2.6,     // s, Mindestabstand zweier Meldungen (mehrere Einträge erscheinen nacheinander)
    woerterMax: 60,          // Obergrenze je Eintrag (Text samt Abweichung), von den Tests geprüft
    naeheStandard: 8,        // m, Umkreis für Auslöser „nahe“ ohne eigene Angabe
    tierNaehe: 14,           // m, Abstand, in dem ein Tier als gesehen gilt
    wildNaehe: 30,           // m, dasselbe für scheues Wild
    faehrteNaehe: 2.2,       // m, Abstand zu einem Abdruck, ab dem eine Fährte als gefunden gilt
    waldAb: 0.22,            // Waldwert des Geländes, ab dem die Figur im Wald steht (Waldrand: WELT.wald.schwelle)
    feldBis: -0.08,          // Waldwert, bis zu dem die Figur auf offenem Land steht
    feldAbstand: 70,         // m, Mindestabstand des offenen Lands zur Dorfmitte (zum Startplatz das 0,6-Fache)
    schneeAb: 0.2,           // Schneedecke (0 … 1), ab der „Schnee“ gilt
    kaelteAb: 0.45,          // Auskühlung der Figur (0 … 1), ab der „Kälte“ gilt
    schritte: 250,           // Schritte zu Fuß, nach denen der Eintrag zu den Schuhen erscheint
    // Etappe M1: kurze Erklärung beim ersten Öffnen (nur einmal)
    erklaerung: 'Der Kodex ist ein freiwilliges Nachschlagewerk. Seine Einträge erscheinen von selbst, wenn Sie etwas entdecken oder erleben: Orte, Dinge, Bräuche, Tiere, Wetter. Nichts davon wird abgefragt; lesen Sie, wann und was Sie mögen.',
  },
};
