// Aktionen gegenüber Figuren (Etappe M1): Hand schütteln und umarmen. Alle Reden sind frei erfunden (Quellenstatus:
// erfunden). Ein Händedruck zur Begrüßung ist für die Zeit nicht eigens geprüft (ungeprüft); die Umarmung erscheint
// als Geste unter Vertrauten. Nur friedliche Aktionen; das Register nimmt später weitere auf.
//
// handschlag: Sätze beim ersten Händedruck (kennen) und danach (wieder), je Person; standard für alle übrigen.
// umarmen: Haltung je Person: 'gern' (nimmt eine Umarmung an, sobald der Ruf es erlaubt), 'nie' (lehnt ab).
// gabe: einmalige kleine Gabe nach der ersten Umarmung (Gegenstand und Satz).

export const HANDSCHLAG = {
  standard: { kennen: ['Seid gegrüßt.', 'Gott zum Gruße.'], wieder: ['Schon wieder? Na gut.', 'Ihr seid ja ein höflicher Mensch.'] },
  schmied: { kennen: ['Ein Händedruck wie ein Schraubstock, was? Das macht der Hammer.'], wieder: ['Vorsicht, die Finger brauche ich noch.'] },
  baeuerin1: { kennen: ['Nasse Hände, verzeiht. Ich komme vom Brunnen.'], wieder: ['Ihr gebt einem ja dauernd die Hand.'] },
  bauer1: { kennen: ['Vorsicht, die Hand ist voll Ruß vom Feuer.'], wieder: ['Jetzt habt Ihr auch Ruß an den Fingern.'] },
  knecht: { kennen: ['Wenn der Herr wüsste, dass ich einem Knappen die Hand gebe!'], wieder: ['Noch einmal? Ich erzähle es heute Abend im Stall.'] },
  alte: { kennen: ['So kalte Hände, Junge. Ihr solltet mehr essen.'], wieder: ['Immer noch kalt. Ich sag es ja.'] },
  magd: { kennen: ['Oh. So förmlich?'], wieder: ['Ihr seid ein seltsamer Knappe.'] },
  bauer2: { kennen: ['Konrad. Wir kannten uns noch nicht, glaube ich.'], wieder: ['Ja, ja. Konrad. Ich weiß.'] },
  baeuerin2: { kennen: ['Adelheid. Schön, Euch zu kennen.'], wieder: ['Ihr habt ein gutes Gedächtnis für Hände.'] },
  hirte: { kennen: ['Riecht nach Schaf? Daran gewöhnt man sich.'], wieder: ['Die Schafe geben mir nie die Hand.'] },
  ablehnen: ['Eure Hand? Lieber nicht.', 'Behaltet Eure Hände bei Euch.'],
};

export const UMARMEN = {
  haltung: { schmied: 'gern', bauer1: 'gern', alte: 'gern', knecht: 'gern', hirte: 'gern', baeuerin1: 'nie', magd: 'nie', bauer2: 'nie', baeuerin2: 'nie' },
  gern: {
    schmied: 'Komm her, Bursche! Die Rippen halten das aus.',
    bauer1: 'Ha! So herzlich hat mich lange keiner begrüßt.',
    alte: 'Ach, Junge. Komm her.',
    knecht: 'Na, na. Nicht vor den Leuten. Also gut.',
    hirte: 'Hier draußen umarmt mich sonst nur der Wind.',
  },
  nie: {
    baeuerin1: 'Was fällt Euch ein? Ich habe Wasser zu tragen.',
    magd: 'Nicht so stürmisch, junger Herr.',
    bauer2: 'Wir kennen uns doch kaum.',
    baeuerin2: 'Hände weg, sonst hole ich meinen Mann.',
    standard: 'Lieber nicht.',
  },
  // (wer gern umarmt, den Knappen aber noch nicht kennt: erst kennenlernen)
  fremd: ['Erst lernen wir uns kennen.', 'So weit sind wir noch nicht.'],
  gabe: { alte: { sache: 'apfel', satz: 'Hier, nehmt den Apfel. Ihr seid zu dünn.' } },
};
