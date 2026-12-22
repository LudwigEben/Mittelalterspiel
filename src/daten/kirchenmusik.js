// Anlässe des Gesangs in den Kirchen (Mega-Auftrag N5.5). Je Zeile: Kirche (Kennung des Gebäudes bzw. des Orts), Zeit-
// fenster (Uhrzeit von bis, Spielstunden; begonnen wird nur, was bis zum Ende des Fensters fertig wird), Bedingung aus
// dem Kalender des Spiels (src/daten/kirche.js: gemeinde = Sonntag oder Fest, zeit = Zeit im Kirchenjahr, fest = Name des
// Fests), wer singt (pfarrer: nur, solange der Pfarrer läutet, sich ankleidet oder die Messe hält), die Folge der Stücke
// (src/daten/musik.js), Stimmen (1 = eine Männerstimme; mehr = Vorsänger und Chor) und Tempo (s je einfachem Ton,
// Atempausen). Die erste passende Zeile je Kirche und Zeitfenster gilt.
// Quellenstatus der Zuordnung: Die Wahl der Ordinariumsgesänge nach Zeit und Fest folgt dem Vatikanischen Kyriale (1905)
// und ist für ein Dorf um 1180 eine Annahme (ungeprüft); dass in der Fastenzeit und im Advent das Gloria entfällt, ist
// alter Brauch (gesichert für die römische Messe des Hochmittelalters, im Einzelnen ungeprüft).
// (Mega-Auftrag N5: Die Messe des Pfarrers endet um 9.75 statt 9.65 Uhr, damit Kyrie, Gloria, Alleluia und Offertorium
// der Osterzeit Platz haben)
const MESSE = { ab: 8.4, bis: 9.75, pfarrer: true, einheit: 0.28, pause: { k: 0.25, m: 0.6, g: 1.0 } };
const VESPER = { ab: 17.3, bis: 17.95, einheit: 0.28, pause: { k: 0.25, m: 0.6, g: 1.0 } };
export const KIRCHENMUSIK = {
  anlaesse: [
    // Messe der Gemeinde (Sonntag oder Fest). Osterzeit: Kyrie, Gloria, Alleluia und Offertorium des Ostersonntags
    // (vereinfacht für alle Sonntage der Osterzeit); Pfingsten: Kyrie und Gloria; sonst Besprengung, Kyrie und Gloria
    { id: 'messeOsterzeit', kirche: 'dorfkirche', ...MESSE, wenn: { gemeinde: true, zeit: ['Osterzeit'] }, folge: ['kyrieI', 'gloriaI', 'alleluiaPascha', 'terraTremuit'] },
    { id: 'messePfingsten', kirche: 'dorfkirche', ...MESSE, wenn: { gemeinde: true, zeit: ['Pfingsten'] }, folge: ['vidiAquam', 'kyrieI', 'gloriaI'] },
    { id: 'messeMarienfest', kirche: 'dorfkirche', ...MESSE, wenn: { fest: ['Lichtmess', 'Mariä Himmelfahrt'] }, folge: ['aspergesII', 'kyrieIX', 'gloriaIX'] },
    { id: 'messeBusszeit', kirche: 'dorfkirche', ...MESSE, wenn: { gemeinde: true, zeit: ['Advent', 'Fastenzeit'] }, folge: ['aspergesII', 'kyrieIX', 'sanctusXI'] },
    { id: 'messeSonntag', kirche: 'dorfkirche', ...MESSE, wenn: { gemeinde: true }, folge: ['aspergesII', 'kyrieIX', 'gloriaXI'] },
    // nach der Messe an Marienfesten und in der Osterzeit eine Marienantiphon
    { id: 'nachMesseOstern', kirche: 'dorfkirche', ab: 9.75, bis: 10.3, wenn: { gemeinde: true, zeit: ['Osterzeit'] }, folge: ['reginaCaeli'] },
    { id: 'nachMesseLichtmess', kirche: 'dorfkirche', ab: 9.75, bis: 10.3, wenn: { fest: ['Lichtmess'] }, folge: ['aveRegina'] },
    { id: 'nachMesseHimmelfahrt', kirche: 'dorfkirche', ab: 9.75, bis: 10.3, wenn: { fest: ['Mariä Himmelfahrt'] }, folge: ['almaRedemptoris'] },
    // vor dem Abendläuten ein Hymnus: zu Pfingsten „Veni Creator“, an Marienfesten „Ave maris stella“ (beide Vesperhymnen)
    { id: 'vesperPfingsten', kirche: 'dorfkirche', ...VESPER, wenn: { zeit: ['Pfingsten'] }, folge: ['veniCreator'] },
    { id: 'vesperMarienfest', kirche: 'dorfkirche', ...VESPER, wenn: { fest: ['Lichtmess', 'Mariä Himmelfahrt'] }, folge: ['aveMarisStella'] },
    // abends nach dem Läuten, wie bisher
    { id: 'abend', kirche: 'dorfkirche', ab: 18, bis: 18.75, folge: ['salveRegina'] },
    // Stadtkirche (Teil S, ST7): öfter und feierlicher, Vorsänger und Chor; gilt, sobald es die Stadtkirche gibt
    { id: 'stadtMorgen', kirche: 'stadtkirche', ab: 6.5, bis: 7.2, stimmen: 5, folge: ['aveRegina'] },
    { id: 'stadtMesseOstern', kirche: 'stadtkirche', ab: 9.0, bis: 10.6, stimmen: 5, einheit: 0.3, wenn: { zeit: ['Osterzeit', 'Pfingsten'] }, folge: ['vidiAquam', 'kyrieI', 'gloriaI', 'sanctusI', 'agnusI'] },
    { id: 'stadtMesse', kirche: 'stadtkirche', ab: 9.0, bis: 10.6, stimmen: 5, einheit: 0.3, wenn: { gemeinde: true }, folge: ['aspergesII', 'kyrieIX', 'gloriaXI', 'sanctusXI'] },
    { id: 'stadtMittag', kirche: 'stadtkirche', ab: 12.0, bis: 12.5, stimmen: 4, folge: ['almaRedemptoris'] },
    { id: 'stadtAbend', kirche: 'stadtkirche', ab: 18.0, bis: 18.75, stimmen: 5, folge: ['salveRegina'] },
  ],
  // Raum je Kirche: Nachhall (s), Größe (Faktor auf die Laufzeiten des Halls), Anteil des Halls
  raeume: {
    dorfkirche: { hall: 1.3, groesse: 1, hallAnteil: 0.28 },
    stadtkirche: { hall: 2.8, groesse: 1.8, hallAnteil: 0.38 },
  },
};
