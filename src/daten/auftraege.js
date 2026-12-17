// Aufträge, Ruf und kleine Wirtschaft im Weiler (Experiment, Etappe E8).
// Alle Personen und ihre Reden sind frei erfunden, die Namen sind für die Zeit gebräuchlich. Quellenstatus: erfunden.
// Der Pfennig war die gängige Silbermünze der Zeit; die Preise hier sind Spielwerte (ungeprüft).
//
// Auftrag: geber (Kennung des Bewohners), frage (Antwort des Spielers, die das Angebot auslöst), angebot, lohnText,
// annahme (Reden des Bewohners), lohn { pf, ruf, sachen }, schritte, wahlweise nur { jahreszeit },
// gibt (Gegenstände bei der Annahme), sachen (Gegenstände, die beim Abbrechen wieder verschwinden),
// hilfen (weitere Wege: ein anderer Bewohner hilft im genannten Schritt).
// Auftraggeber, Helfer und Händler sind nur Leute, die auf jeder Grafikstufe im Dorf stehen (die ersten fünf der
// Dorfdaten) oder der Hirte dieser Erweiterung: Auf „einfach“ und „niedrig“ fehlen Irmgard, Konrad und Adelheid.
// Schritt: art 'besitz' (sache, zahl: erfüllt, sobald die Figur so viele mitführt), 'rede' (bei: Bewohner; sage:
// Antwort des Spielers; nimmt: Gegenstände; antwort; fehlt; wahl: mehrere Antworten mit eigenem Ausgang) oder
// 'ereignis' (warte: Name eines Ereignisses der Erweiterung). ziel: nächster Schritt in einem Satz (Journal),
// weg: Wegweisung, die jeder Bewohner auf Nachfrage gibt, ort: Kennung für die wahlweise Richtungsangabe.

export const LEUTE = {
  schmied:   { name: 'Wernher',   rolle: 'Schmied' },
  baeuerin1: { name: 'Gertrud',   rolle: 'Bäuerin' },
  bauer1:    { name: 'Berthold',  rolle: 'Bauer' },
  knecht:    { name: 'Dietrich',  rolle: 'Knecht' },
  alte:      { name: 'Mechthild', rolle: 'Altbäuerin' },
  magd:      { name: 'Irmgard',   rolle: 'Magd' },
  bauer2:    { name: 'Konrad',    rolle: 'Bauer' },
  baeuerin2: { name: 'Adelheid',  rolle: 'Bäuerin' },
  hirte:     { name: 'Ulrich',    rolle: 'Hirte' },
};

export const AUFTRAEGE = [
  {
    id: 'holz', titel: 'Holz für die Esse', geber: 'schmied',
    frage: 'Kann ich helfen?',
    angebot: 'Die Esse frisst Holz, und ich komme nicht vom Amboss weg. Bringt mir drei Scheite.',
    lohnText: 'Vier Pfennige. Und im Dorf spricht sich herum, wer anpackt.',
    annahme: 'Gut. Bruchholz liegt am Waldrand hinter den Äckern, im Südwesten. Berthold am Feuer hat auch einen Vorrat.',
    lohn: { pf: 4, ruf: 3 },
    schritte: [
      { art: 'besitz', sache: 'holzscheit', zahl: 3, ziel: 'Drei Holzscheite besorgen: Bruchholz am Waldrand südwestlich des Dorfs, lose Scheite im Dorf oder Berthold am Feuer fragen.',
        weg: 'Bruchholz liegt am Waldrand westlich der Äcker, im Südwesten. Berthold sitzt am Feuer im Norden des Dorfplatzes.', ort: 'holz' },
      { art: 'rede', bei: 'schmied', zaehlt: true, sage: 'Hier ist das Holz.', nimmt: { holzscheit: 3 }, fehlt: 'Das sind noch keine drei Scheite.',
        antwort: 'Trocken und gut gespalten. Das reicht für heute. Hier ist Euer Lohn.',
        ziel: 'Die Scheite zu Wernher in die Schmiede bringen.', weg: 'Die Schmiede steht im Südwesten des Dorfs. Man hört den Hammer.', ort: 'schmied' },
    ],
    hilfen: [{ bei: 'bauer1', schritt: 0, sage: 'Wernher braucht Holz für die Esse.', antwort: 'Dann nehmt drei Scheite von dem Stoß hier am Feuer. Er soll mir dafür die Sichel richten.', gibt: { holzscheit: 3 } }],
  },
  {
    id: 'wasser', titel: 'Wasser für den Kessel', geber: 'baeuerin1',
    frage: 'Kann ich helfen?',
    angebot: 'Der Kessel ist leer, die Tiere wollen saufen, und ich habe nur zwei Hände. Holt mir einen Eimer Wasser vom Brunnen.',
    lohnText: 'Zwei Pfennige und ein Brot von heute.',
    annahme: 'Hier ist der Eimer. Geht ruhig, sonst schwappt die Hälfte heraus.',
    lohn: { pf: 2, ruf: 3, sachen: { brot: 1 } }, gibt: { eimer: 1 }, sachen: ['eimer', 'wassereimer'],
    schritte: [
      { art: 'ereignis', warte: 'eimerVoll', ziel: 'Den Eimer am Brunnen in der Dorfmitte füllen (Wasser schöpfen).', weg: 'Der Brunnen steht mitten im Dorf, an der Gasse.', ort: 'brunnen' },
      { art: 'rede', bei: 'baeuerin1', sage: 'Hier ist das Wasser.', nimmt: { wassereimer: 1 }, fehlt: 'Der Eimer ist ja leer.',
        antwort: 'Kaum etwas verschüttet. Danke. Das ist für Euch.',
        ziel: 'Den vollen Eimer zu Gertrud tragen (zwischen Brunnen und ihrem Haus im Nordosten). Nicht rennen, nicht springen.', weg: 'Gertrud geht zwischen dem Brunnen und ihrem Haus im Nordosten hin und her.', ort: 'baeuerin1' },
    ],
  },
  {
    id: 'beutel', titel: 'Der verlorene Beutel', geber: 'alte',
    frage: 'Fehlt Euch etwas?',
    angebot: 'Mir ist der Beutel vom Gürtel gefallen, als ich am Weg nach Norden Kräuter gesucht habe. Noch einmal hinaus schaffe ich es heute nicht.',
    lohnText: 'Viel habe ich nicht. Aber Euer Schaden soll es nicht sein.',
    annahme: 'Auf halbem Weg zum Übungsplatz liegt links eine feuchte Senke. Dort bin ich hineingeraten. Meine Tritte sieht man im Schlamm sicher noch.',
    lohn: { pf: 2, ruf: 5 }, sachen: ['fundbeutel'],
    schritte: [
      { art: 'ereignis', warte: 'fund', ziel: 'Am Weg nördlich des Dorfs liegt links eine feuchte Senke. Dort nach Tritten suchen und ihnen folgen.',
        weg: 'Die Senke liegt am Weg nach Norden, auf halbem Weg zum Übungsplatz, auf der linken Seite.', ort: 'faehrte' },
      { art: 'rede', bei: 'alte', ziel: 'Den Beutel zu Mechthild vor der Kapelle bringen.', weg: 'Mechthild steht meist vor der Kapelle, im Süden des Dorfs.', ort: 'alte',
        wahl: [
          { sage: 'Hier ist Euer Beutel.', nimmt: { fundbeutel: 1 }, antwort: 'Es ist noch alles darin. Ihr seid ein ehrlicher Mensch. Nehmt das.', ende: 'Beutel zurückgegeben' },
          { sage: 'Ich habe nichts gefunden.', nimmt: { fundbeutel: 1 }, antwort: 'Schade. Dann ist er wohl verloren.', lohn: { pf: 6, ruf: 0 }, ende: 'Beutel behalten' },
        ] },
    ],
  },
  {
    id: 'bote', titel: 'Nachricht für den Hirten', geber: 'bauer1',
    frage: 'Kann ich etwas für Euch tun?',
    angebot: 'Ulrich, der Hirte, lagert an der Furt im Osten. Er soll wissen, dass am Montag die Schafe gezählt werden. Mein Knie macht den Weg nicht mit.',
    lohnText: 'Drei Pfennige für den Weg.',
    annahme: 'Vom Übungsplatz führt der breite Weg nach Osten, bis er durch den Bach geht. Mit dem Pferd seid Ihr schnell dort.',
    lohn: { pf: 3, ruf: 3 },
    schritte: [
      { art: 'rede', bei: 'hirte', sage: 'Berthold lässt ausrichten: Am Montag werden die Schafe gezählt.',
        antwort: 'Am Montag, gut. Dann treibe ich die Herde am Samstag herunter. Sagt ihm, es fehlt kein Tier.',
        ziel: 'Zum Hirten Ulrich an der Furt im Osten gehen oder reiten und Bertholds Nachricht ausrichten.',
        weg: 'Die Furt liegt im Osten. Vom Übungsplatz nördlich des Dorfs führt der breite Weg dorthin.', ort: 'hirte' },
      { art: 'rede', bei: 'bauer1', sage: 'Ulrich kommt am Samstag mit der Herde. Es fehlt kein Tier.',
        antwort: 'Kein einziges! Das hört man gern. Hier, für den Weg.',
        ziel: 'Ulrichs Antwort zu Berthold am Feuer auf dem Dorfplatz bringen.', weg: 'Berthold sitzt am Feuer im Norden des Dorfplatzes.', ort: 'bauer1' },
    ],
  },
  {
    id: 'aepfel', titel: 'Äpfel auflesen', geber: 'baeuerin1', nur: { jahreszeit: 'herbst' },
    frage: 'Kann ich helfen?',
    angebot: 'Die Äpfel fallen, und ich komme mit dem Auflesen nicht nach. Bringt mir vier Stück, bevor die Wespen sie holen.',
    lohnText: 'Zwei Pfennige. Und einen Apfel dürft Ihr behalten.',
    annahme: 'Die beiden Apfelbäume stehen am Dorfrand, einer im Osten, einer im Westen.',
    lohn: { pf: 2, ruf: 3, sachen: { apfel: 1 } },
    schritte: [
      { art: 'besitz', sache: 'apfel', zahl: 4, ziel: 'Vier Äpfel unter den Apfelbäumen am Dorfrand auflesen.', weg: 'Ein Apfelbaum steht am östlichen Dorfrand hinter dem Steinhaus, der andere im Westen.', ort: 'apfelbaum' },
      { art: 'rede', bei: 'baeuerin1', sage: 'Hier sind vier Äpfel.', nimmt: { apfel: 4 }, fehlt: 'Das sind noch keine vier.',
        antwort: 'Schöne Äpfel, kaum angeschlagen. Einer ist für Euch, und das hier dazu.',
        ziel: 'Die Äpfel zu Gertrud bringen. Sie trägt Wasser zwischen Brunnen und ihrem Haus.', weg: 'Gertrud holt Wasser am Brunnen und trägt es zu ihrem Haus im Nordosten.', ort: 'baeuerin1' },
    ],
  },
  {
    id: 'pferd', titel: 'Das Pferd tränken', geber: 'knecht',
    frage: 'Kann ich helfen?',
    angebot: 'Mir nicht. Aber Euer Pferd steht seit dem Morgen ohne Wasser. Führt es an die Tränke bei der Schmiede oder an den Bach.',
    lohnText: 'Ein Tier, das gesoffen hat, trägt Euch weiter. Einen Apfel gebe ich dazu.',
    annahme: 'Steigt an der Tränke ab und lasst es in Ruhe. Es findet das Wasser von selbst.',
    lohn: { pf: 1, ruf: 3, sachen: { apfel: 1 } },
    schritte: [
      { art: 'ereignis', warte: 'pferdTrinkt', ziel: 'Zur Tränke bei der Schmiede oder an ein flaches Ufer reiten, absteigen und das Pferd saufen lassen.',
        weg: 'Die Tränke steht am Anbindebalken, nördlich der Schmiede. Flaches Wasser gibt es auch an der Furt.', ort: 'trog' },
      { art: 'rede', bei: 'knecht', sage: 'Das Pferd hat gesoffen.', antwort: 'So ist es recht. Hier, der ist für Euch oder für das Tier.',
        ziel: 'Dietrich Bescheid sagen. Er ist auf den Wegen im Dorf unterwegs.', weg: 'Dietrich läuft zwischen Stall und Kapelle hin und her.', ort: 'knecht' },
    ],
  },
  {
    id: 'feuer', titel: 'Feuerwache', geber: 'knecht',
    frage: 'Gibt es noch etwas zu tun?',
    angebot: 'Heute Nacht bin ich mit der Feuerwache dran, aber im Stall kalbt die Kuh. Hütet Ihr das Feuer auf dem Dorfplatz, bis es hell wird?',
    lohnText: 'Drei Pfennige. Ein Scheit zum Nachlegen müsst Ihr mitbringen.',
    annahme: 'Kommt nach Einbruch der Nacht zum Feuer und legt ein Scheit nach. Dann bleibt Ihr dort, bis der Morgen graut.',
    lohn: { pf: 3, ruf: 4 },
    schritte: [
      { art: 'ereignis', warte: 'feuerGehuetet', ziel: 'Nachts (ab 20 Uhr) mit einem Holzscheit zum Feuer auf dem Dorfplatz kommen und es bis zum Morgen hüten.',
        weg: 'Das Feuer brennt im Norden des Dorfplatzes, zwischen den Baumstämmen.', ort: 'feuer1' },
      { art: 'rede', bei: 'knecht', sage: 'Das Feuer hat die ganze Nacht gebrannt.', antwort: 'Und das Kalb steht schon. Eine gute Nacht für uns beide. Hier.',
        ziel: 'Dietrich Bescheid sagen. Er ist auf den Wegen im Dorf unterwegs.', weg: 'Dietrich läuft zwischen Stall und Kapelle hin und her.', ort: 'knecht' },
    ],
  },
];

// Handel: kauf = der Spieler kauft (Preis in Pfennigen), verkauf = der Spieler verkauft
export const HANDEL = {
  alte: { frage: 'Habt Ihr etwas zu verkaufen?', gruss: 'Brot von heute und Äpfel aus dem Keller. Was darf es sein?', kauf: { brot: 2, apfel: 1 }, verkauf: { fisch: 3 } },
  schmied: { frage: 'Ich möchte handeln.', gruss: 'Messer mache ich selbst, ein Seil habe ich vom letzten Markt. Holz nehme ich immer.', kauf: { seil: 5, messer: 8 }, verkauf: { holzscheit: 1 } },
};

// Ruf im Dorf: Stufen nach Punktzahl (ab)
export const RUF_STUFEN = [
  { id: 'verrufen', name: 'verrufen', ab: -999 },
  { id: 'fremd', name: 'fremd', ab: -8 },
  { id: 'bekannt', name: 'bekannt', ab: 5 },
  { id: 'geachtet', name: 'geachtet', ab: 15 },
];

export const TEXTE = {
  annehmen: 'Das übernehme ich.', lohnFrage: 'Was bekomme ich dafür?', ablehnen: 'Jetzt nicht.', abschied: 'Lebt wohl.',
  wegFrage: 'Ich suche den Weg.', genug: 'Das ist alles.',
  schade: 'Dann ein andermal.', misstrauen: 'Euch vertraue ich nichts an. Macht erst gut, was Ihr angerichtet habt.',
  keinHandel: 'Mit Euch handle ich nicht.', zuTeuer: 'Dafür reicht Euer Geld nicht.', kaufDank: 'Bitte sehr.', verkaufDank: 'Abgemacht.',
  fehlt: 'Das fehlt noch.',
  bett: 'Das Bett gehört den Leuten im Holzhaus. Wer im Dorf bekannt ist, darf hier schlafen.',
  verschuettet: 'Das Wasser ist verschüttet. Der Eimer muss am Brunnen neu gefüllt werden.',
  eimerVoll: 'Der Eimer ist voll. Ruhig gehen, sonst schwappt das Wasser heraus.',
  fund: 'Ein Beutel im Schlamm. Münzen klimpern darin.',
  wacheHolz: 'Zum Nachlegen fehlt ein Holzscheit.', wacheFrueh: 'Die Wache ist noch nicht vorbei.', wacheFertig: 'Der Morgen graut, das Feuer brennt.',
  pferdTrinkt: 'Das Pferd säuft.',
  // Grüße je nach Ruf (bei „fremd“ gelten die Sätze aus den Dorfdaten)
  knapp: ['Was wollt Ihr?', 'Ich habe zu tun.', 'Vor Euch schließt man hier die Truhen ab.'],
  freundlich: ['Schön, Euch zu sehen.', 'Ihr kommt wie gerufen.', 'Für Euch habe ich immer einen Augenblick.'],
  zeuge: ['He! Das gehört Euch nicht.', 'Das habe ich gesehen.', 'So etwas spricht sich herum.'],
  hirte: ['Die Herde steht drüben am Hang. Von hier sehe ich nach dem Wasser.', 'Der Bach führt gut Wasser in diesem Jahr.', 'Trockenen Fußes kommt hier keiner hinüber.'],
};
