// Feiern im Gasthaus (Etappe M6): Anlässe und Meldungen. Erfunden (Spielelement); Zutrinken und gemeinsames Zechen
// sind für die Zeit allgemein bezeugt, die Anlässe sind typisch für ein Dorf, aber für diesen Weiler erfunden.
export const FEIER = {
  gruende: ['eine Hochzeit', 'eine Kindtaufe', 'die Heimkehr eines Fuhrmanns', 'ein guter Handel auf dem Markt', 'der Namenstag des Wirts'],
  ernte: 'das Ende der Ernte',
  ansage: (grund) => `Im Gasthaus wird heute Abend gefeiert: ${grund}.`,
  runde: 'Sie geben eine Runde aus. Die Gäste heben die Becher auf Sie.',
  zuWenig: 'Für eine Runde fehlen Ihnen die Pfennige.',
  schonGegeben: 'Ihre Runde ist schon ausgeschenkt.',
};
