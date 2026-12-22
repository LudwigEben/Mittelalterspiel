// Aufträge, Ruf und kleine Wirtschaft im Weiler (Experiment, Etappe E8).
// Alle Personen und ihre Reden sind frei erfunden, die Namen sind für die Zeit gebräuchlich. Quellenstatus: erfunden.
// Der Pfennig war die gängige Silbermünze der Zeit; die Preise hier sind Spielwerte (ungeprüft).
//
// Auftrag: geber (Kennung des Bewohners), frage (Antwort des Spielers, die das Angebot auslöst), angebot, lohnText,
// annahme (Reden des Bewohners), lohn { pf, ruf, sachen } (Ruf auf der Skala −10 bis +10, Etappe M7), schritte,
// wahlweise nur { jahreszeit }, seite: 'raeuber' (Auftrag der Räuber: nur für Verrufene, Etappe M7),
// gibt (Gegenstände bei der Annahme), sachen (Gegenstände, die beim Abbrechen wieder verschwinden),
// hilfen (weitere Wege: ein anderer Bewohner hilft im genannten Schritt).
// Auftraggeber, Helfer und Händler sind nur Leute, die auf jeder Grafikstufe im Dorf stehen (die ersten fünf der
// Dorfdaten) oder der Hirte dieser Erweiterung: Auf „einfach“ und „niedrig“ fehlen Irmgard, Konrad und Adelheid.
// Schritt: art 'besitz' (sache, zahl: erfüllt, sobald die Figur so viele mitführt), 'rede' (bei: Bewohner; sage:
// Antwort des Spielers; nimmt: Gegenstände; antwort; fehlt; wahl: mehrere Antworten mit eigenem Ausgang) oder
// 'ereignis' (warte: Name eines Ereignisses der Erweiterung). ziel: nächster Schritt in einem Satz (Journal),
// weg: Wegweisung, die jeder Bewohner auf Nachfrage gibt, ort: Kennung für die wahlweise Richtungsangabe.

import { SEGEN, RAT } from './kirche.js';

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
  // Mega-Auftrag N3: der Pfarrer (src/daten/kirche.js)
  pfarrer:   { name: 'Folkmar',   rolle: 'Pfarrer' },
  // Etappe M7: Räuber in zwei Lagern und die Wache an der Ostfurt (erfunden; daten/raeuber.js)
  ruprecht:  { name: 'Ruprecht',  rolle: 'Hauptmann der Räuber im Westwald', seite: 'raeuber' },
  kuno:      { name: 'Kuno',      rolle: 'Räuber', seite: 'raeuber' },
  gozzo:     { name: 'Gozzo',     rolle: 'Räuber', seite: 'raeuber' },
  wolfhart:  { name: 'Wolfhart',  rolle: 'Anführer der Räuber an der Südfurt', seite: 'raeuber' },
  hartwig:   { name: 'Hartwig',   rolle: 'Räuber', seite: 'raeuber' },
  eppo:      { name: 'Eppo',      rolle: 'Räuber', seite: 'raeuber' },
  // (Zulauf: kommen erst bei schlechtem Ruf der Figur ins Lager)
  ratold:    { name: 'Ratold',    rolle: 'Räuber', seite: 'raeuber' },
  lanzo:     { name: 'Lanzo',     rolle: 'Räuber', seite: 'raeuber' },
  bero:      { name: 'Bero',      rolle: 'Räuber', seite: 'raeuber' },
  azzo:      { name: 'Azzo',      rolle: 'Räuber', seite: 'raeuber' },
  heinrich:  { name: 'Heinrich',  rolle: 'Wächter an der Ostfurt', seite: 'wache' },
  arnold:    { name: 'Arnold',    rolle: 'Wächter an der Ostfurt', seite: 'wache' },
};

export const AUFTRAEGE = [
  {
    id: 'holz', titel: 'Holz für die Esse', geber: 'schmied',
    frage: 'Kann ich helfen?',
    angebot: 'Die Esse frisst Holz, und ich komme nicht vom Amboss weg. Bringt mir drei Scheite.',
    lohnText: 'Vier Pfennige. Und im Dorf spricht sich herum, wer anpackt.',
    annahme: 'Gut. Bruchholz liegt am Waldrand hinter den Äckern, im Südwesten. Berthold hat auch einen Vorrat.',
    lohn: { pf: 4, ruf: 0.75 },
    schritte: [
      { art: 'besitz', sache: 'holzscheit', zahl: 3, ziel: 'Drei Holzscheite besorgen: Bruchholz am Waldrand südwestlich des Dorfs, lose Scheite im Dorf oder Berthold fragen (tagsüber auf der Flur, abends daheim oder am Feuer).',
        weg: 'Bruchholz liegt am Waldrand westlich der Äcker, im Südwesten. Berthold ist tagsüber auf der Flur südlich des Dorfs.', ort: 'holz' },
      { art: 'rede', bei: 'schmied', zaehlt: true, sage: 'Hier ist das Holz.', nimmt: { holzscheit: 3 }, fehlt: 'Das sind noch keine drei Scheite.',
        antwort: 'Trocken und gut gespalten. Das reicht für heute. Hier ist Euer Lohn.',
        ziel: 'Die Scheite zu Wernher in die Schmiede bringen.', weg: 'Die Schmiede steht im Südwesten des Dorfs. Man hört den Hammer.', ort: 'schmied' },
    ],
    hilfen: [{ bei: 'bauer1', schritt: 0, sage: 'Wernher braucht Holz für die Esse.', antwort: 'Dann nehmt drei Scheite von meinem Stoß. Er soll mir dafür die Sichel richten.', gibt: { holzscheit: 3 } }],
  },
  {
    id: 'wasser', titel: 'Wasser für den Kessel', geber: 'baeuerin1',
    frage: 'Kann ich helfen?',
    angebot: 'Der Kessel ist leer, die Tiere wollen saufen, und ich habe nur zwei Hände. Holt mir einen Eimer Wasser vom Brunnen.',
    lohnText: 'Zwei Pfennige und ein Brot von heute.',
    annahme: 'Hier ist der Eimer. Geht ruhig, sonst schwappt die Hälfte heraus.',
    lohn: { pf: 2, ruf: 0.75, sachen: { brot: 1 } }, gibt: { eimer: 1 }, sachen: ['eimer', 'wassereimer'],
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
    lohn: { pf: 2, ruf: 1 }, sachen: ['fundbeutel'],
    schritte: [
      { art: 'ereignis', warte: 'fund', ziel: 'Am Weg nördlich des Dorfs liegt links eine feuchte Senke. Dort nach Tritten suchen und ihnen folgen.',
        weg: 'Die Senke liegt am Weg nach Norden, auf halbem Weg zum Übungsplatz, auf der linken Seite.', ort: 'faehrte' },
      { art: 'rede', bei: 'alte', ziel: 'Den Beutel zu Mechthild vor der Kirche bringen.', weg: 'Mechthild steht meist vor der Kirche, im Süden des Dorfs.', ort: 'alte',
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
    lohn: { pf: 3, ruf: 0.75 },
    schritte: [
      { art: 'rede', bei: 'hirte', sage: 'Berthold lässt ausrichten: Am Montag werden die Schafe gezählt.',
        antwort: 'Am Montag, gut. Dann treibe ich die Herde am Samstag herunter. Sagt ihm, es fehlt kein Tier.',
        ziel: 'Zum Hirten Ulrich an der Furt im Osten gehen oder reiten und Bertholds Nachricht ausrichten.',
        weg: 'Die Furt liegt im Osten. Vom Übungsplatz nördlich des Dorfs führt der breite Weg dorthin.', ort: 'hirte' },
      { art: 'rede', bei: 'bauer1', sage: 'Ulrich kommt am Samstag mit der Herde. Es fehlt kein Tier.',
        antwort: 'Kein einziges! Das hört man gern. Hier, für den Weg.',
        ziel: 'Ulrichs Antwort zu Berthold bringen (tagsüber auf der Flur, abends daheim oder am Feuer).', weg: 'Berthold ist tagsüber auf der Flur südlich des Dorfs, abends daheim oder am Feuer.', ort: 'bauer1' },
    ],
  },
  {
    id: 'aepfel', titel: 'Äpfel auflesen', geber: 'baeuerin1', nur: { jahreszeit: 'herbst' },
    frage: 'Kann ich helfen?',
    angebot: 'Die Äpfel fallen, und ich komme mit dem Auflesen nicht nach. Bringt mir vier Stück, bevor die Wespen sie holen.',
    lohnText: 'Zwei Pfennige. Und einen Apfel dürft Ihr behalten.',
    annahme: 'Die beiden Apfelbäume stehen am Dorfrand, einer im Osten, einer im Westen.',
    lohn: { pf: 2, ruf: 0.75, sachen: { apfel: 1 } },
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
    lohn: { pf: 1, ruf: 0.75, sachen: { apfel: 1 } },
    schritte: [
      { art: 'ereignis', warte: 'pferdTrinkt', ziel: 'Zur Tränke bei der Schmiede oder an ein flaches Ufer reiten, absteigen und das Pferd saufen lassen.',
        weg: 'Die Tränke steht am Anbindebalken, nördlich der Schmiede. Flaches Wasser gibt es auch an der Furt.', ort: 'trog' },
      { art: 'rede', bei: 'knecht', sage: 'Das Pferd hat gesoffen.', antwort: 'So ist es recht. Hier, der ist für Euch oder für das Tier.',
        ziel: 'Dietrich Bescheid sagen. Er ist auf den Wegen im Dorf unterwegs oder bei der Arbeit.', weg: 'Dietrich läuft oft zwischen Stall und Kirche hin und her.', ort: 'knecht' },
    ],
  },
  {
    id: 'feuer', titel: 'Feuerwache', geber: 'knecht',
    frage: 'Gibt es noch etwas zu tun?',
    angebot: 'Heute Nacht bin ich mit der Feuerwache dran, aber im Stall kalbt die Kuh. Hütet Ihr das Feuer auf dem Dorfplatz, bis es hell wird?',
    lohnText: 'Drei Pfennige. Ein Scheit zum Nachlegen müsst Ihr mitbringen.',
    annahme: 'Kommt nach Einbruch der Nacht zum Feuer und legt ein Scheit nach. Dann bleibt Ihr dort, bis der Morgen graut.',
    lohn: { pf: 3, ruf: 0.75 },
    schritte: [
      { art: 'ereignis', warte: 'feuerGehuetet', ziel: 'Nachts (ab 20 Uhr) mit einem Holzscheit zum Feuer auf dem Dorfplatz kommen und es bis zum Morgen hüten.',
        weg: 'Das Feuer brennt im Norden des Dorfplatzes, zwischen den Baumstämmen.', ort: 'feuer1' },
      { art: 'rede', bei: 'knecht', sage: 'Das Feuer hat die ganze Nacht gebrannt.', antwort: 'Und das Kalb steht schon. Eine gute Nacht für uns beide. Hier.',
        ziel: 'Dietrich Bescheid sagen. Er ist auf den Wegen im Dorf unterwegs oder bei der Arbeit.', weg: 'Dietrich läuft oft zwischen Stall und Kirche hin und her.', ort: 'knecht' },
    ],
  },
  // ----- Mega-Auftrag N3: Aufträge des Pfarrers -----
  {
    id: 'wachs', titel: 'Wachs für die Altarkerzen', geber: 'pfarrer',
    frage: 'Kann ich helfen?',
    angebot: 'Die Kerzen am Altar sind fast herunter, und der Sonntag kommt. Ich brauche einen Klumpen Bienenwachs.',
    lohnText: 'Drei Pfennige aus dem Opferstock. Mehr hat die Kirche nicht.',
    annahme: 'Mechthild hält Bienen hinter ihrem Haus. Sie gibt Wachs ab oder verkauft es, wenn sie welches übrig hat.',
    lohn: { pf: 3, ruf: 0.75 },
    schritte: [
      { art: 'besitz', sache: 'wachs', zahl: 1, ziel: 'Einen Klumpen Bienenwachs besorgen: Mechthild darum bitten oder es ihr abkaufen.',
        weg: 'Mechthild steht meist vor der Kirche, im Süden des Dorfs.', ort: 'alte' },
      { art: 'rede', bei: 'pfarrer', ziel: 'Das Wachs zu Folkmar bringen.', weg: 'Folkmar betet morgens und nachmittags in der Kirche; sonst ist er im Pfarrhaus südlich davon oder im Dorf unterwegs.', ort: 'pfarrer',
        wahl: [
          { sage: 'Hier ist das Wachs.', nimmt: { wachs: 1 }, antwort: 'Gutes Wachs, das reicht für viele Messen. Danke. Hier, wie versprochen.', ende: 'Wachs gebracht' },
          { sage: 'Das Wachs schenke ich der Kirche.', nimmt: { wachs: 1 }, antwort: 'Vergelt es Gott. Das vergisst Euch im Dorf keiner.', lohn: { pf: 0, ruf: 1.5 }, ende: 'Wachs geschenkt' },
        ] },
    ],
    hilfen: [{ bei: 'alte', schritt: 0, sage: 'Der Pfarrer braucht Wachs für die Kerzen.', antwort: 'Für die Kirche gebe ich gern. Nehmt den Klumpen, er ist vom Sommer.', gibt: { wachs: 1 } }],
  },
  {
    id: 'taufwasser', titel: 'Wasser für den Taufstein', geber: 'pfarrer',
    frage: 'Gibt es noch etwas zu tun?',
    angebot: 'Im Taufstein steht nur noch eine Handbreit Wasser. Bringt mir einen Eimer frisches Wasser, dann segne ich es.',
    lohnText: 'Einen Pfennig und meinen Segen.',
    annahme: 'Hier ist ein Eimer. Am Brunnen in der Dorfmitte ist das Wasser klar.',
    lohn: { pf: 1, ruf: 1 }, gibt: { eimer: 1 }, sachen: ['eimer', 'wassereimer'],
    schritte: [
      { art: 'besitz', sache: 'wassereimer', zahl: 1, ziel: 'Einen vollen Eimer Wasser besorgen: am Brunnen in der Dorfmitte füllen oder Gertrud fragen.',
        weg: 'Der Brunnen steht mitten im Dorf, an der Gasse. Gertrud trägt Wasser zwischen Brunnen und ihrem Haus.', ort: 'brunnen' },
      { art: 'rede', bei: 'pfarrer', sage: 'Hier ist das Wasser für den Taufstein.', nimmt: { wassereimer: 1 }, fehlt: 'Der Eimer ist ja leer.',
        antwort: 'Klar und kalt, so soll es sein. Gott segne Euch dafür. Hier, für den Weg.',
        ziel: 'Den vollen Eimer zu Folkmar bringen.', weg: 'Folkmar betet morgens und nachmittags in der Kirche; sonst ist er im Pfarrhaus südlich davon oder im Dorf unterwegs.', ort: 'pfarrer' },
    ],
    hilfen: [{ bei: 'baeuerin1', schritt: 0, sage: 'Der Pfarrer braucht Wasser für den Taufstein.', antwort: 'Dann nehmt diesen Eimer, er ist gerade voll. Ich hole mir neues.', gibt: { wassereimer: 1 } }],
  },
  // ----- Aufträge der Räuber (Etappe M7): nur für Figuren mit schlechtem Ruf im Dorf; sie senken ihn weiter -----
  {
    id: 'vorraete', titel: 'Vorräte für das Lager', geber: 'ruprecht', seite: 'raeuber',
    frage: 'Braucht Ihr jemanden?',
    angebot: 'Im Wald wird man nicht satt. Bringt uns zwei Brote und einen Fisch. Wie Ihr daran kommt, ist Eure Sache.',
    lohnText: 'Sechs Pfennige. Und im Dorf wird man sich fragen, für wen Ihr einkauft.',
    annahme: 'Gut. Wir warten hier.',
    lohn: { pf: 6, ruf: -0.5 },
    schritte: [
      { art: 'besitz', sache: 'brot', zahl: 2, ziel: 'Zwei Brote besorgen (Brot backt Mechthild im Dorf; in den Häusern liegt auch welches).', weg: 'Brot gibt es bei Mechthild im Dorf.', ort: 'alte' },
      { art: 'besitz', sache: 'fisch', zahl: 1, ziel: 'Einen Fisch fangen (am Teich, mit einer Angel).', weg: 'Am Teich westlich des Dorfs beißen die Fische; eine Angel liegt am Ufer.' },
      { art: 'rede', bei: 'ruprecht', sage: 'Hier sind Brot und Fisch.', nimmt: { brot: 2, fisch: 1 }, fehlt: 'Da fehlt noch etwas. Zwei Brote und ein Fisch.',
        antwort: 'Das reicht für ein paar Tage. Hier, Euer Lohn.', ziel: 'Zwei Brote und einen Fisch zu Ruprecht ins Lager im Westwald bringen.', weg: 'Das Lager liegt im Westwald, abseits des Rundwegs.', ort: 'ruprecht' },
    ],
  },
  {
    id: 'botschaft', titel: 'Eine Botschaft an die Südfurt', geber: 'ruprecht', seite: 'raeuber',
    frage: 'Habt Ihr noch etwas zu tun?',
    angebot: 'Wolfhart an der Südfurt soll wissen, dass wir teilen, was über die Furten kommt. Sagt es ihm, aber nicht den Leuten im Dorf.',
    lohnText: 'Drei Pfennige, wenn Ihr mit seiner Antwort zurückkommt.',
    annahme: 'Lauft, aber lauft nicht der Wache in die Arme.',
    lohn: { pf: 3, ruf: -1 },
    schritte: [
      { art: 'rede', bei: 'wolfhart', sage: 'Ruprecht schickt mich: Ihr teilt, was über die Furten kommt.', antwort: 'So, so. Sagt ihm: einverstanden, solange er sich an seine Furt hält.',
        ziel: 'Wolfhart im Lager an der Südfurt die Botschaft bringen.', weg: 'Das Lager liegt südlich der zweiten Furt, im Wald.', ort: 'wolfhart' },
      { art: 'rede', bei: 'ruprecht', sage: 'Wolfhart ist einverstanden.', antwort: 'Das hört man gern. Hier ist Euer Lohn.',
        ziel: 'Mit Wolfharts Antwort zu Ruprecht in den Westwald zurück.', weg: 'Das Lager liegt im Westwald, abseits des Rundwegs.', ort: 'ruprecht' },
    ],
  },
  {
    id: 'beutelraub', titel: 'Ein Beutel für Wolfhart', geber: 'wolfhart', seite: 'raeuber',
    frage: 'Gibt es hier etwas zu verdienen?',
    angebot: 'Im Steinhaus im Dorf steht eine Truhe, darin ein Beutel. Holt ihn mir. Wer Euch dabei sieht, ist Euer Problem.',
    lohnText: 'Fünf Pfennige. Mehr, als drin ist, wenn Ihr mich fragt.',
    annahme: 'Wartet, bis keiner hinsieht.',
    lohn: { pf: 5, ruf: -1.5 },
    schritte: [
      { art: 'besitz', sache: 'beutel', zahl: 1, ziel: 'Einen Beutel besorgen (im Steinhaus steht eine Truhe).', weg: 'Das Steinhaus steht im Osten des Dorfs.', ort: 'steinhaus' },
      { art: 'rede', bei: 'wolfhart', sage: 'Hier ist der Beutel.', nimmt: { beutel: 1 }, fehlt: 'Ohne Beutel kein Lohn.', antwort: 'Na also. Ihr habt Talent.',
        ziel: 'Den Beutel zu Wolfhart ins Lager an der Südfurt bringen.', weg: 'Das Lager liegt südlich der zweiten Furt, im Wald.', ort: 'wolfhart' },
    ],
  },
];

// Mega-Auftrag N3: weitere Gesprächsfelder je Person (Segen und Rat des Pfarrers); die Erweiterung „dorfkirche“ hört auf
// das Ereignis „gespraech“ ({ wer, art }) und lässt den Pfarrer segnen
export const GESPRAECHE = {
  pfarrer: [{ id: 'segen', sage: 'Gebt Ihr mir Euren Segen?', antworten: SEGEN }, { id: 'rat', sage: 'Habt Ihr einen Rat für mich?', antworten: RAT }],
};

// Handel: Preise und Händler stehen seit Etappe M7 in src/daten/preise.js
export { HANDEL } from './preise.js';

// Ruf im Dorf: Stufen, Namen und Schwellen stehen seit Etappe M7 in der Konfiguration (src/config/auftraege.js)

export const TEXTE = {
  // ----- Etappe M7: Ruf, Hinweise, Räuber, Wache -----
  neuigkeitFrage: 'Gibt es etwas Neues?',
  // erste Worte beim Ansprechen (danach grüßen Räuber und Wache je nach Ruf)
  raeuber: ['Hm?', 'Was ist?', 'Ja?'],
  waechter: ['Halt.', 'Ja?', 'Was gibt es?'],
  hinweise: [
    'Im Westwald, abseits des Rundwegs, lagern Leute, die nicht von hier sind. Geht dort nicht allein.',
    'An der Südfurt verlangen welche Wegzoll. Zahlt, oder geht weit herum.',
    'Die Wache an der Ostfurt sieht sich jeden an. Wer einen guten Namen hat, kommt ohne Fragen durch.',
    'Wer im Dorf Streit sucht, dem stellen sich bald die Hunde in den Weg.',
    'Ein Fremder hat neulich nach dem Steinhaus gefragt. Gebt auf Eure Sachen acht.',
  ],
  raeuberHinweise: [
    'Im Steinhaus im Dorf liegt mehr, als die Leute zugeben.',
    'Die Wache an der Ostfurt lässt keinen durch, den sie für einen von uns hält. Geht durchs Wasser, weiter oben.',
    'Wolfhart an der Südfurt nimmt alles, was man ihm bringt. Fragt nicht, was er zahlt.',
  ],
  wacheHinweise: [
    'Im Westwald, abseits des Rundwegs, hat sich ein Haufen eingenistet. Ein gewisser Ruprecht führt sie.',
    'Südlich der zweiten Furt lagern noch welche. Die verlangen Wegzoll von jedem, der vorbeikommt.',
    'Für ein Aufgebot gegen sie fehlen uns noch die Leute. Wenn es so weit ist, sagen wir Euch Bescheid.',
  ],
  raeuberMisstrauen: 'Euch traue ich nicht. Kommt wieder, wenn man im Dorf über Euch redet.',
  raeuberKeinHandel: 'Mit einem, der den Bütteln nachläuft, handle ich nicht.',
  verhasst: ['Verschwindet aus unserem Dorf!', 'Mit Euch reden wir nicht mehr.', 'Geht, bevor ich die Nachbarn rufe!'],
  raeuberGruss: {
    bruder: ['Da ist ja einer von uns. Setzt Euch ans Feuer.', 'Ihr seid hier immer willkommen.', 'Was braucht Ihr? Wir teilen.'],
    freund: ['Man hört von Euch. Das gefällt mir.', 'Kommt näher, aber langsam.', 'Ihr seht aus wie einer, der nicht viel fragt.'],
    neutral: ['Was wollt Ihr hier?', 'Hier gibt es nichts zu sehen.', 'Geht weiter, Fremder.'],
    feind: ['Euch kennen wir. Ihr lauft für die Büttel. Verschwindet!', 'Noch ein Schritt, und es wird Euch leidtun.', 'Haut ab, Ihr Gutmensch!'],
  },
  wacheGruss: {
    feind: ['Ihr habt hier nichts verloren. Kehrt um.', 'Euch lassen wir nicht durch.', 'Weg da. Wir wissen, wer Ihr seid.'],
    gewarnt: ['Man hat uns vor Euch gewarnt. Haltet Euch an den Weg.', 'Wir haben von Euch gehört. Keine Dummheiten.', 'Ihr steht unter Beobachtung.'],
    misstrauisch: ['Woher des Wegs? Wir behalten Euch im Auge.', 'Ihr seid nicht von hier. Benehmt Euch.', 'Haltet Euch an den Weg.'],
    vertraut: ['Gott zum Gruß. Ihr seid hier gern gesehen.', 'Euch kennen wir. Geht nur.', 'Gute Reise.'],
    verbuendet: ['Gut, dass Ihr kommt. Hört, was wir wissen.', 'Auf Euch ist Verlass. Fragt nur.', 'Mit Euch an der Seite schlafen wir ruhiger.'],
  },
  rufWirkung: {
    verhasst: 'Im Dorf will Sie niemand sehen: Die Leute treten Ihnen entgegen und weisen Sie hinaus, die Hunde werden auf Sie gehetzt. Die Räuber halten Sie für einen der Ihren und helfen, wo sie können.',
    verrufen: 'Die Türen bleiben zu, die Hunde lassen Sie nicht vorbei, niemand handelt mit Ihnen; die Wache weist Sie ab. Die Räuber vertrauen Ihnen.',
    zwielichtig: 'Im Dorf vergibt Ihnen niemand Arbeit, und alles kostet einen Pfennig mehr. Die Räuber reden mit Ihnen und haben Aufträge.',
    fremd: 'Niemand kennt Sie: Man vertraut Ihnen nicht recht, verfolgt Sie aber auch nicht. Die Räuber verlangen Wegzoll.',
    bekannt: 'Man kennt und grüßt Sie im Dorf. Die Räuber verlangen Wegzoll.',
    geachtet: 'Man schätzt Sie: Die Leute geben Hinweise und warnen Sie, und Teureres kostet einen Pfennig weniger. Die Räuber jagen Sie fort.',
    vertraut: 'Auch die Wache vertraut Ihnen. Die Räuber jagen Sie fort.',
    hochgeachtet: 'Die Wache sieht in Ihnen einen Verbündeten und teilt, was sie weiß. Die Räuber jagen Sie fort.',
  },
  // Wegzoll und Wache (Erweiterung raeuber)
  // ({n}: Betrag in Pfennigen)
  zollForderung: 'Halt! Wer hier vorbeiwill, zahlt Wegzoll: {n}.',
  zollZahlen: 'Zahlen ({n})', zollNicht: 'Nicht zahlen und gehen', zollFliehen: 'Weglaufen',
  zollDank: 'Klug von Euch. Geht weiter.', zollNichtGenug: 'So wenig habt Ihr? Dann verschwindet, bevor wir es uns anders überlegen.',
  zollNein: 'Dann seht zu, dass Ihr weiterkommt.',
  zollGenommen: 'Das war der Wegzoll. Und jetzt verschwindet!', zollLeer: 'Nicht einmal einen Pfennig? Dann verschwindet!',
  zollVerfolgt: ['Bleibt stehen!', 'Euch kriegen wir noch!', 'Lauft nur, wir kennen den Wald besser!'],
  verjagt: ['Verschwindet aus unserem Wald!', 'Lauft, Ihr Büttelknecht!', 'Und kommt nicht wieder!'],
  geschenk: 'Hier, nehmt. Unter uns hilft man sich.',
  wacheAusweisen: ['Hier kommt Ihr nicht durch. Kehrt um!', 'Zurück! Das ist die letzte Warnung.', 'Wir wissen, was man über Euch sagt.'],
  vertreiben: ['Verschwindet aus dem Dorf!', 'Euch wollen wir hier nicht!', 'Geht, oder wir holen die Wache!'],
  tuerVerriegelt: 'Die Tür ist von innen verriegelt. Hier macht Ihnen niemand mehr auf.',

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
