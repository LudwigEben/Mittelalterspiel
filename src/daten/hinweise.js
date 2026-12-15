// Kurzhinweise im Spiel, je nach Eingabegerät. Jeder Hinweis erscheint einmal;
// die Sperrhinweise (einmalig: false) erscheinen bei Bedarf erneut.
export const HINWEISE = {
  bewegen: {
    touch: 'Links ziehen: gehen. Rechts wischen: umsehen.',
    tastatur: 'W A S D: gehen. Ins Bild klicken, dann mit der Maus umsehen.',
  },
  gangarten: {
    touch: '„Laufen“: Laufschritt. „Sprint“: kurz noch schneller, kostet Ausdauer. „Schleichen“: geduckt und leise.',
    tastatur: 'Umschalttaste halten: laufen. R: Sprint (kostet Ausdauer). C: schleichen.',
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
  nacht: {
    touch: 'Es wird dunkel. „Fackel“ oben rechts spendet Licht.',
    tastatur: 'Es wird dunkel. F entzündet die Fackel.',
  },
  rand: { text: 'Hier endet das Übungsgelände.', einmalig: false },
  erschoepft: { text: 'Außer Atem. Die Ausdauer kehrt rasch zurück, am schnellsten im Stehen.', einmalig: false },
};

// Meldungen zu Ereignissen
export const MELDUNGEN = {
  untergegangen: 'Die Kräfte verlassen Sie. Mit letzter Mühe retten Sie sich zurück ans Ufer.',
  untergegangenSchwer: 'Die schwere Ausrüstung zieht Sie unter Wasser. Mit letzter Mühe retten Sie sich zurück ans Ufer.',
  fackelNass: 'Die Fackel erlischt im Wasser.',
};
