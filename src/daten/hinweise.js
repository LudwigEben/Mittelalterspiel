// Kurzhinweise im Spiel, je nach Eingabegerät. Jeder Hinweis erscheint einmal;
// die Sperrhinweise (einmalig: false) erscheinen bei Bedarf erneut.
export const HINWEISE = {
  // Experiment (Etappe E8): beim ersten Gespräch mit Antwortauswahl
  gespraech: {
    touch: 'Eine Antwort antippen. Offene Aufträge stehen im Journal (Menü oder die Anzeige oben links antippen).',
    tastatur: 'Antwort wählen: anklicken oder Tasten 1 bis 4. J: Journal mit den Aufträgen.',
  },
  interaktion: {
    touch: 'Die Taste über den Bewegungstasten erscheint an Dingen, Türen, Sitzen und Leuten: antippen.',
    tastatur: 'E: aufheben, setzen, Türen öffnen, Leute ansprechen.',
  },
  bewegen: {
    // (Mega-Auftrag 2.2: ergänzt um die figurbezogene Steuerung, die seit 0.16 Standard ist)
    touch: 'Stick unten links: laufen (hoch vorwärts, runter rückwärts, zur Seite drehen). Übriges Bild wischen: umsehen.',
    tastatur: 'W A S D: laufen (W vorwärts, S rückwärts, A und D drehen). Ins Bild klicken, dann mit der Maus umsehen.',
  },
  gangarten: {
    touch: '„Sprint“: kurz schneller, kostet Ausdauer. „Schleichen“: geduckt, langsam und leise.',
    tastatur: 'R: Sprint (kostet Ausdauer). C: schleichen.',
  },
  hindernis: {
    touch: 'Niedriges übersteigt die Figur von selbst. Für Höheres: „Sprung“.',
    tastatur: 'Niedriges übersteigt die Figur von selbst. Für Höheres: Leertaste.',
  },
  sicht: {
    touch: '„Sicht“ wechselt zwischen Ego- und Schulterperspektive.',
    tastatur: 'V wechselt zwischen Ego- und Schulterperspektive.',
  },
  menue: {
    touch: 'Im Menü: speichern, rasten, Einstellungen.',
    tastatur: 'M oder Esc öffnet das Menü: speichern, rasten, Einstellungen.',
  },
  steil: { text: 'Zu steil. Hier geht es nicht hinauf.', einmalig: false },
  schwimmen: { text: 'Tiefes Wasser: Die Figur schwimmt von selbst. Das kostet Ausdauer, mit schwerer Ausrüstung sehr viel.' },
  pferd: {
    touch: 'Am Pferd erscheint rechts „Aufsitzen“.',
    tastatur: 'Am Pferd: E zum Aufsitzen.',
  },
  reiten: {
    touch: 'Stick leicht: Schritt, voll: Trab. „Galopp“ kostet die Ausdauer des Pferdes. Niedriges überspringt es im Trab und Galopp.',
    tastatur: 'W: Schritt, mit Umschalt: Trab, R: Galopp (kostet die Ausdauer des Pferdes). Niedriges überspringt es im Trab und Galopp. E: absteigen, in Bewegung abspringen.',
  },
  pferdErschoepft: { text: 'Das Pferd ist außer Atem und fällt in den Trab. Galopp ist erst wieder möglich, wenn es sich etwas erholt hat.', einmalig: false },
  aufsitzenWasser: { text: 'Im tiefen Wasser können Sie nicht aufsitzen.', einmalig: false },
  aufsitzenSteil: { text: 'Am Steilhang können Sie nicht aufsitzen.', einmalig: false },
  nacht: {
    touch: 'Es wird dunkel. „Fackel“ oben rechts spendet Licht.',
    tastatur: 'Es wird dunkel. F entzündet die Fackel.',
  },
  rand: { text: 'Hier endet das Übungsgelände.', einmalig: false },
  erschoepft: { text: 'Außer Atem: Der Sprint ist zu Ende. Die Ausdauer kehrt rasch zurück, am schnellsten im Stehen.', einmalig: false },
  kalt: { text: 'Sie frieren: Kälte, Nässe und Wind kühlen aus. Die Ausdauer erholt sich langsamer. Wärmere Kleidung, Bewegung und eine Fackel helfen.' },
  rutschig: { text: 'Der Boden ist rutschig: Anhalten und Wenden brauchen länger.' },
  sprintGesperrt: { text: 'Noch außer Atem. Ein neuer Sprint ist erst möglich, wenn sich die Ausdauer etwas erholt hat.', einmalig: false },
};

// Meldungen zu Ereignissen
export const MELDUNGEN = {
  untergegangen: 'Die Kräfte verlassen Sie. Mit letzter Mühe retten Sie sich zurück ans Ufer.',
  untergegangenSchwer: 'Die schwere Ausrüstung zieht Sie unter Wasser. Mit letzter Mühe retten Sie sich zurück ans Ufer.',
  fackelNass: 'Die Fackel erlischt im Wasser.',
  absteigenWasser: 'Im tiefen Wasser können Sie nicht absteigen.',
  absteigenEng: 'Hier ist kein Platz zum Absteigen.',
  aufsitzenEng: 'Neben dem Pferd ist kein Platz zum Aufsitzen.',
};
