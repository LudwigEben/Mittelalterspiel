// Kodex-Einträge zu den Gesängen der Kirchen (Mega-Auftrag N5.4): je Text ein Eintrag mit Anlass im Spiel, lateinischem
// Text (bei langen Stücken der Anfang; vollständig in src/daten/musik.js), kurzer Übersetzung und Quellenstatus.
// Freigeschaltet, sobald das Stück zum ersten Mal erklingt. Datierung und Fundstellen: experiment/notizen/choral-recherche.md
// (Abschnitt „Gesänge“ in experiment/notizen/kodex-quellen.md). Die lateinischen Texte sind liturgisches Gemeingut; die
// Übersetzungen sind eigene, kurze Wiedergaben.
const beim = (...stuecke) => ({ art: 'ereignis', name: 'musik', wenn: { art: 'beginn', stueck: stuecke } });

export const GESANG_KODEX = [
  {
    id: 'gesang-asperges', titel: 'Asperges me', rubrik: 'alltag', status: 'ungeprueft',
    text: 'Gesungen vor der Sonntagsmesse zur Besprengung mit Weihwasser. Anfang: Asperges me, Domine, hyssopo, et mundabor. Deutsch: Besprenge mich, Herr, mit Ysop, so werde ich rein.',
    abweichung: 'Melodie Asperges II; ihr Alter (12. Jahrhundert) steht so im Graduale, an Handschriften ist es ungeprüft.',
    ausloeser: beim('aspergesII'),
  },
  {
    id: 'gesang-vidi', titel: 'Vidi aquam', rubrik: 'alltag', status: 'ungeprueft',
    text: 'Zur Besprengung in der Osterzeit bis Pfingsten, an Stelle des Asperges. Anfang: Vidi aquam egredientem de templo, a latere dextro, alleluia. Deutsch: Ich sah Wasser aus dem Tempel strömen, von der rechten Seite, Halleluja.',
    abweichung: 'Alter der Melodie nach Angabe des Graduale (10. Jahrhundert), an Handschriften ungeprüft.',
    ausloeser: beim('vidiAquam'),
  },
  {
    id: 'gesang-kyrie', titel: 'Kyrie eleison', rubrik: 'alltag', status: 'ungeprueft',
    text: 'Zur Messe an Sonntagen und Festen, nach der Besprengung. Lateinisch: Kyrie eleison, Christe eleison. Deutsch: Herr, erbarme dich; Christus, erbarme dich. Jeder Ruf erklingt dreimal.',
    abweichung: 'Zwei Melodien: Kyrie I (Lux et origo) in der Osterzeit, sonst Kyrie IX (Cum jubilo). Ihr Alter (10. und 12. Jahrhundert) steht so im Graduale, ungeprüft.',
    ausloeser: beim('kyrieI', 'kyrieIX'),
  },
  {
    id: 'gesang-gloria', titel: 'Gloria in excelsis', rubrik: 'alltag', status: 'ungeprueft',
    text: 'Lobgesang der Messe an Sonntagen und Festen, nicht im Advent und in der Fastenzeit. Anfang: Gloria in excelsis Deo, et in terra pax hominibus bonae voluntatis. Deutsch: Ehre sei Gott in der Höhe und Friede auf Erden den Menschen guten Willens.',
    abweichung: 'Melodien Gloria I, IX und XI; Alter nach Angabe des Graduale, ungeprüft.',
    ausloeser: beim('gloriaI', 'gloriaIX', 'gloriaXI'),
  },
  {
    id: 'gesang-sanctus', titel: 'Sanctus', rubrik: 'alltag', status: 'ungeprueft',
    text: 'Gesang der Messe vor der Wandlung; im Dorf im Advent und in der Fastenzeit, in der Stadtkirche öfter. Anfang: Sanctus, Sanctus, Sanctus Dominus Deus Sabaoth. Deutsch: Heilig, heilig, heilig, Herr, Gott der Heerscharen.',
    abweichung: 'Das Spiel kürzt die Messe. Melodien Sanctus I und XI, Alter nach Angabe des Graduale, ungeprüft.',
    ausloeser: beim('sanctusI', 'sanctusXI'),
  },
  {
    id: 'gesang-agnus', titel: 'Agnus Dei', rubrik: 'alltag', status: 'ungeprueft',
    text: 'In der Stadtkirche zur Messe der Osterzeit, vor der Kommunion. Anfang: Agnus Dei, qui tollis peccata mundi, miserere nobis. Deutsch: Lamm Gottes, du nimmst hinweg die Sünden der Welt, erbarme dich unser.',
    abweichung: 'Melodie Agnus Dei I; ihr Alter (10. Jahrhundert) steht so im Graduale, an Handschriften ungeprüft.',
    ausloeser: beim('agnusI'),
  },
  {
    id: 'gesang-alleluia', titel: 'Alleluia Pascha nostrum', rubrik: 'alltag', status: 'ungeprueft',
    text: 'Ostergesang der Messe vor dem Evangelium. Lateinisch: Alleluia. Pascha nostrum immolatus est Christus. Deutsch: Halleluja. Unser Osterlamm ist geopfert, Christus.',
    abweichung: 'Eigentlich nur zu Ostern und in der Osterwoche; die Gesänge wechseln von Sonntag zu Sonntag, das Spiel singt ihn an allen Sonntagen der Osterzeit. Ältester Beleg ungeprüft.',
    ausloeser: beim('alleluiaPascha'),
  },
  {
    id: 'gesang-terra', titel: 'Terra tremuit', rubrik: 'alltag', status: 'ungeprueft',
    text: 'Gesang zur Gabenbereitung der Ostermesse, nach einem Psalmvers. Lateinisch: Terra tremuit et quievit, dum resurgeret in iudicio Deus, alleluia. Deutsch: Die Erde bebte und wurde still, als Gott sich zum Gericht erhob, Halleluja.',
    abweichung: 'Eigentlich am Ostertag; im Spiel an allen Sonntagen der Osterzeit. Ältester Beleg ungeprüft.',
    ausloeser: beim('terraTremuit'),
  },
  {
    id: 'gesang-salve', titel: 'Salve Regina', rubrik: 'alltag', status: 'ungeprueft',
    text: 'Abendgesang nach dem Läuten, in der Stadtkirche vom Chor. Anfang: Salve, Regina, mater misericordiae, vita, dulcedo et spes nostra, salve. Deutsch: Sei gegrüßt, Königin, Mutter der Barmherzigkeit, unser Leben, unsere Wonne und Hoffnung.',
    abweichung: 'Entstanden wohl im 11. Jahrhundert (ungeprüft); als täglicher Abendgesang einer Dorfkirche eine Annahme.',
    ausloeser: beim('salveRegina'),
  },
  {
    id: 'gesang-alma', titel: 'Alma Redemptoris Mater', rubrik: 'alltag', status: 'umstritten',
    text: 'Marienantiphon, im Dorf nach der Messe zu Mariä Himmelfahrt, in der Stadtkirche mittags. Anfang: Alma Redemptoris Mater, quae pervia caeli porta manes. Deutsch: Erhabene Mutter des Erlösers, du offene Pforte des Himmels.',
    abweichung: 'Älteste Handschrift aus dem späten 11. Jahrhundert. Hermann von Reichenau gilt als Verfasser; die neuere Forschung bezweifelt das.',
    ausloeser: beim('almaRedemptoris'),
  },
  {
    id: 'gesang-ave-regina', titel: 'Ave Regina caelorum', rubrik: 'alltag', status: 'gesichert',
    text: 'Marienantiphon, im Dorf nach der Messe zu Lichtmess, in der Stadtkirche morgens. Anfang: Ave Regina caelorum, ave Domina angelorum. Deutsch: Sei gegrüßt, Königin der Himmel, sei gegrüßt, Herrin der Engel. Der Text steht in einer Handschrift des 12. Jahrhunderts.',
    abweichung: 'Verfasser unbekannt; die Melodie dieser Fassung ist ungeprüft.',
    ausloeser: beim('aveRegina'),
  },
  {
    id: 'gesang-regina-caeli', titel: 'Regina caeli', rubrik: 'alltag', status: 'umstritten',
    text: 'Osterantiphon an Maria, im Dorf nach der Messe der Osterzeit. Anfang: Regina caeli laetare, alleluia. Deutsch: Freu dich, Himmelskönigin, Halleluja; denn er, den du tragen durftest, ist auferstanden.',
    abweichung: 'Älteste sichere Fassung in einer Handschrift um 1200, für 1180 knapp; frühere Angaben sind nicht belegt. Melodie ungeprüft.',
    ausloeser: beim('reginaCaeli'),
  },
  {
    id: 'gesang-veni', titel: 'Veni Creator Spiritus', rubrik: 'alltag', status: 'gesichert',
    text: 'Pfingsthymnus, im Dorf abends in der Pfingstwoche. Anfang: Veni Creator Spiritus, mentes tuorum visita. Deutsch: Komm, Schöpfer Geist, besuche die Seelen der Deinen. In Handschriften seit dem 10. Jahrhundert.',
    abweichung: 'Oft Hrabanus Maurus zugeschrieben; das ist unsicher. Die Melodie dieser Fassung ist ungeprüft.',
    ausloeser: beim('veniCreator'),
  },
  {
    id: 'gesang-ave-maris', titel: 'Ave maris stella', rubrik: 'alltag', status: 'gesichert',
    text: 'Marienhymnus, im Dorf abends an Marienfesten. Anfang: Ave maris stella, Dei mater alma, atque semper virgo, felix caeli porta. Deutsch: Meerstern, sei gegrüßt, Gottes hehre Mutter, allzeit Jungfrau, glückliche Pforte des Himmels. Im 10. Jahrhundert schon in Handschriften nachgetragen.',
    abweichung: 'Die Melodie dieser Fassung ist ungeprüft.',
    ausloeser: beim('aveMarisStella'),
  },
];
