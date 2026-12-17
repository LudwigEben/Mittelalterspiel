// Kodex-Einträge zum Gasthaus (Nebenzweig gasthaus), im Aufbau von EINTRAEGE in src/daten/kodex.js. Beim Einbau
// (Etappe G3) werden sie dort angehängt; bis dahin zeigt sie nur die Vorschau. Fundstellen (Nummern wie in
// gasthaus/BERICHT-G1.md, Abschnitt „Netzfreigabe und Fundstellen“): [5] Kümin, Das Wirtshaus als sozialer Ort;
// [11] Kümin, Essen und Trinken unterwegs (Wege und Geschichte 2013/1). Alles Übrige ist nicht an Quellen geprüft.
// Auslöser: Ereignis „gasthaus“ dieses Moduls (art: betreten | bestellt | bezahlt | getrunken | gegessen | tuer |
// sitzt) oder Nähe zum Haus. „nahe … geb: 'gasthaus'“ setzt den Einbau voraus (G3); die Vorschau prüft die Nähe selbst.
export const GASTHAUS_KODEX = [
  {
    id: 'gasthaus', titel: 'Das Gasthaus', rubrik: 'orte', status: 'erfunden',
    text: 'Unten Bruchstein, oben Fachwerk, ein Kranz über der Tür: Hier gibt es Bier, Brot und ein Strohlager für die Nacht. Das Haus ist erfunden. Wirtshäuser gab es seit dem hohen Mittelalter wieder, zuerst an größeren Orten und an den Straßen.',
    abweichung: 'Ein Gasthaus in einem so kleinen Weiler wäre selten. Es steht hier, damit es etwas zu bestellen gibt.',
    ausloeser: { art: 'ereignis', name: 'gasthaus', wenn: { art: 'betreten' } },
    quellen: [11],
  },
  {
    id: 'hauszeichen', titel: 'Der Kranz über der Tür', rubrik: 'orte', status: 'rekonstruktion',
    text: 'Ein Kranz aus grünen Zweigen an einer Stange zeigt: Hier wird ausgeschenkt. Zweige, Kränze und Schilder als Zeichen der Wirtshäuser sind belegt; die Belege stammen vor allem aus späteren Jahrhunderten.',
    ausloeser: { art: 'nahe', geb: 'gasthaus', r: 14 },
    quellen: [11],
  },
  {
    id: 'schanktisch', titel: 'Der Schanktisch', rubrik: 'alltag', status: 'gesichert',
    text: 'Bretter auf drei Fässern, dahinter der Wirt. Eine feste Theke kennt diese Zeit nicht: Wirt oder Magd füllen Krüge und Becher am Fass und bringen sie an den Tisch.',
    abweichung: 'Der Schanktisch ist ein Zugeständnis an das Spiel: An ihm wird bestellt, bezahlt und getrunken.',
    ausloeser: { art: 'ereignis', name: 'gasthaus', wenn: { art: 'bestellt' } },
    quellen: [5],
  },
  {
    id: 'getraenke', titel: 'Bier, Met und Wein', rubrik: 'alltag', status: 'ungeprueft',
    text: 'Bier ist das tägliche Getränk, gebraut aus Gerste oder Hafer. Met aus Honig und Wasser ist süß und stark. Wein kommt von weit her und ist teuer.',
    ausloeser: { art: 'ereignis', name: 'gasthaus', wenn: { art: 'getrunken' } },
  },
  {
    id: 'gefaesse', titel: 'Becher, Krug und Glas', rubrik: 'alltag', status: 'rekonstruktion',
    text: 'Getrunken wird aus Bechern aus Ton oder Holz, ausgeschenkt aus Krügen. Gläser sind selten und kostbar; der Wirt holt sie nur für den Wein vom oberen Brett.',
    abweichung: 'Dass ein Dorfwirt um 1200 überhaupt Gläser besitzt, ist unwahrscheinlich. Hier sind es drei Becher aus grünlichem Waldglas.',
    ausloeser: { art: 'ereignis', name: 'gasthaus', wenn: { art: 'getrunken' } },
    quellen: [5],
  },
  {
    id: 'preise', titel: 'Preise im Gasthaus', rubrik: 'regeln', status: 'erfunden',
    text: 'Ein Becher Bier kostet einen Pfennig, Wein drei. Das sind Spielwerte. Preise schwankten von Ort zu Ort und von Jahr zu Jahr; wer satt ist, erholt sich schneller.',
    ausloeser: { art: 'ereignis', name: 'gasthaus', wenn: { art: 'bezahlt' } },
  },
  {
    id: 'herdfeuer', titel: 'Der offene Herd', rubrik: 'bauen', status: 'rekonstruktion',
    text: 'Das Feuer brennt frei auf einem gemauerten Herd. Der Rauch zieht durch eine Öffnung in der Decke unter das Dach und durch die Giebel ab; Balken und Wände werden schwarz. Schornsteine aus Stein gibt es in solchen Häusern noch nicht.',
    ausloeser: { art: 'ereignis', name: 'gasthaus', wenn: { art: 'betreten' } },
  },
  {
    id: 'riegel', titel: 'Zugring und Fallriegel', rubrik: 'bauen', status: 'rekonstruktion',
    text: 'Außen dreht man einen eisernen Ring, innen hebt sich ein hölzerner Riegel aus seinem Haken. Fällt die Tür zu, schnappt der Riegel von selbst ein. Die Form ist eine Annahme.',
    ausloeser: { art: 'ereignis', name: 'gasthaus', wenn: { art: 'tuer' } },
  },
  {
    id: 'hornfenster', titel: 'Fenster aus Horn', rubrik: 'bauen', status: 'ungeprueft',
    text: 'In kleinen Fenstern sitzen dünn geschabtes Horn, Pergament oder geöltes Leinen. Sie lassen trübes Licht herein, aber keinen Blick hinaus. Nachts schließen hölzerne Läden.',
    ausloeser: { art: 'ereignis', name: 'gasthaus', wenn: { art: 'betreten' } },
  },
];
