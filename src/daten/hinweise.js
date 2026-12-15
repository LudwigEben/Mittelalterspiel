// Kurzhinweise im Spiel, je nach Eingabegerät. Jeder Hinweis erscheint einmal;
// die Sperrhinweise (einmalig: false) erscheinen bei Bedarf erneut.
export const HINWEISE = {
  bewegen: {
    touch: 'Links ziehen: gehen. Rechts wischen: umsehen.',
    tastatur: 'W A S D: gehen. Ins Bild klicken, dann mit der Maus umsehen.',
  },
  laufen: {
    touch: '„Laufen“ wechselt in den Laufschritt, „Schleichen“ in den leisen Gang.',
    tastatur: 'Umschalttaste halten: laufen. C: schleichen.',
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
  wasser: { text: 'Das Wasser ist hier zu tief. Am Weg liegt eine Furt.', einmalig: false },
  rand: { text: 'Hier endet das Übungsgelände.', einmalig: false },
  erschoepft: { text: 'Außer Atem. Die Ausdauer kehrt im Gehen und Stehen zurück.', einmalig: false },
};
