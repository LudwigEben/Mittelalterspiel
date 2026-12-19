// Dorf des Übungsgeländes (Stufe 4a): ein erfundener Weiler, kein realer Ort.
// Quellenstatus: erfunden. Bauweise als vorsichtige Annahme für eine ländliche Siedlung im Reich
// zwischen 1150 und 1250: Pfostenbauten mit Flechtwerk und Lehm, Stroh- oder Schindeldach, offene
// Herdstelle ohne Schornstein, Fensteröffnungen mit Läden statt Glas (ungeprüft im Einzelnen).
// Ein Steinhaus mit Obergeschoss ist für ein Dorf ungewöhnlich; es dient hier dem Ausprobieren von Treppen.
// Koordinaten: Gebäude und Außenanlagen relativ zur Dorfmitte (x nach Osten, z nach Süden), Möbel relativ
// zur Gebäudemitte. dreh: Drehung um die Hochachse; ohne Drehung zeigt die Türseite nach Süden.
const P = Math.PI;

export const DORF = {
  id: 'weiler', name: 'Weiler am Übungsgelände', status: 'erfunden',
  hinweis: 'Erfundener Weiler zum Ausprobieren von Häusern, Gegenständen und Bewohnern. Kein realer Ort.',
  mitte: { x: -25, z: 100 }, radius: 36, rand: 14,
  ankunft: { x: 0.5, z: -9, gier: 0 },     // Ziel der Testhilfe „Zum Dorf“ (relativ zur Mitte)

  // art: Bauform; wand: 'lehm' | 'holz' | 'stein'; dach: 'stroh' | 'schindel'; tuer.x: Lage der Tür an der Vorderseite.
  // begehbar: mit Innenraum; ober: Obergeschoss (hoehe = Oberkante der Decke, luke = Öffnung in der Decke)
  gebaeude: [
    {
      id: 'wohnhaus1', art: 'haus', name: 'Wohnhaus', wand: 'lehm', dach: 'stroh', x: -11, z: -16, dreh: P / 2, b: 6, t: 5, wandH: 2.5, begehbar: true, tuer: { x: 1.6 },
      laeden: [{ seite: 'hinten', pos: 0.9, stock: 0 }],
      moebel: [
        { art: 'herd', x: 0.3, z: 0.1 },
        { art: 'hocker', x: 0.3, z: 1.25, dreh: P },
        { art: 'tisch', x: -1.8, z: -1.6, b: 1.2, t: 0.7 },
        { art: 'hocker', x: -1.8, z: -0.8, dreh: P, tisch: true },
        { art: 'bank', x: -2.5, z: 0.5, dreh: P / 2, l: 1.4 },
        { art: 'bett', x: 2.25, z: -1.2, seite: -1 },
        { art: 'truhe', x: -2.4, z: 1.75, dreh: P / 2 },
        { art: 'regal', x: -2.63, z: 0.5, dreh: P / 2 },
        { art: 'kienspan', x: -1.0, z: -1.95 },
        { art: 'kraeuter', x: -1.8, z: -1.6, l: 0.8 },      // über dem Tisch (Mega-Auftrag 4.1)
      ],
    },
    {
      id: 'steinhaus', art: 'haus', name: 'Steinhaus', wand: 'stein', dach: 'schindel', x: 13, z: -2, dreh: -P / 2, b: 7, t: 6.5, wandH: 5.1, begehbar: true, tuer: { x: -2.0 },
      ober: { hoehe: 2.6, luke: { x0: -1.04, x1: 3.2, z0: -2.95, z1: -2.05 }, gelaender: true },
      treppe: { x: 2.6, z: -2.5, breite: 0.9, stufen: 13, auftritt: 0.28, steigung: 0.2 },   // führt von x nach −x hinauf
      laeden: [{ seite: 'links', pos: 0.6, stock: 0 }, { seite: 'vorn', pos: 1.0, stock: 1 }],
      moebel: [
        { art: 'herd', x: 2.3, z: 1.7 },
        { art: 'tisch', x: 0.2, z: 0.7, b: 1.6, t: 0.8 },
        { art: 'bank', x: 0.2, z: 1.55, dreh: P, l: 1.5, tisch: true },
        { art: 'stuhl', x: 0.2, z: -0.2, dreh: 0, tisch: true },
        { art: 'truhe', x: -2.85, z: -1.6, dreh: P / 2 },
        { art: 'bett', x: -2.65, z: 1.2, seite: 1, stock: 1 },
        { art: 'truhe', x: 2.8, z: 2.0, dreh: -P / 2, stock: 1 },
        { art: 'hocker', x: 1.0, z: 0.4, dreh: 0, stock: 1 },
        { art: 'regal', x: 0.4, z: 2.83, dreh: P },
        { art: 'kienspan', x: 1.3, z: 0.3 },
        { art: 'kraeuter', x: 0.2, z: 0.7, l: 1.0 },        // über dem Tisch
      ],
    },
    {
      id: 'leiterhaus', art: 'haus', name: 'Holzhaus', wand: 'holz', dach: 'schindel', x: -12, z: 2, dreh: P / 2, b: 6, t: 5.5, wandH: 5.05, begehbar: true, tuer: { x: -1.7 },
      ober: { hoehe: 2.55, luke: { x0: 0.9, x1: 2.75, z0: -2.5, z1: -1.4 } },
      leiter: { x0: 1.95, x1: 0.9, z: -1.95, obenX: 0.4 },     // Fuß, Anlehnpunkt an der Luke, Standpunkt oben
      laeden: [{ seite: 'vorn', pos: 1.2, stock: 1 }],
      moebel: [
        { art: 'herd', x: -0.3, z: 0.2 },
        { art: 'tisch', x: -1.9, z: -1.8, b: 1.2, t: 0.7 },
        { art: 'hocker', x: -1.9, z: -1.0, dreh: P, tisch: true },
        { art: 'bank', x: 2.5, z: 1.0, dreh: -P / 2, l: 1.4 },
        { art: 'bett', x: -2.25, z: 1.3, seite: 1, stock: 1 },
        { art: 'truhe', x: -2.4, z: -1.8, dreh: P / 2, stock: 1 },
        { art: 'regal', x: -1.9, z: -2.39, dreh: 0 },
        { art: 'kienspan', x: -1.1, z: -2.1 },
        { art: 'kraeuter', x: 1.2, z: 0.35 },
      ],
    },
    // (Etappe M6: Alle Gebäude sind begehbar. Hausrat nach der Zeit, siehe dorf/hausrat.js und den Kodex-Eintrag
    // „Hausrat“; die Bewohner kommen mit M8.)
    // Haus einer Weberfamilie: Gewichtswebstuhl an der Rückwand, Wiege am Bett, Handmühle, Spinnrocken
    {
      id: 'wohnhaus2', art: 'haus', name: 'Wohnhaus', wand: 'lehm', dach: 'stroh', x: 11, z: -18, dreh: -P / 2, b: 6.5, t: 5, wandH: 2.5, begehbar: true, tuer: { x: 1.2 },
      laeden: [{ seite: 'hinten', pos: -1.2, stock: 0 }, { seite: 'rechts', pos: 0.4, stock: 0 }],
      moebel: [
        { art: 'herd', x: -0.4, z: 0.0 },
        { art: 'hocker', x: -0.4, z: 1.15, dreh: P },
        { art: 'webstuhl', x: 1.45, z: -1.88, b: 1.4 },
        { art: 'bett', x: -2.45, z: -1.0, seite: 1 },
        { art: 'wiege', x: -1.6, z: 0.4, dreh: 0.2 },
        { art: 'truhe', x: -2.72, z: 1.45, dreh: P / 2 },
        { art: 'bank', x: -1.2, z: 1.95, dreh: P, l: 1.4 },
        { art: 'rocken', x: 0.2, z: 1.85 },
        { art: 'muehle', x: 2.35, z: -0.6 },
        { art: 'regal', x: 2.83, z: -0.75, dreh: -P / 2 },
        { art: 'korb', x: 2.5, z: 1.8, inhalt: 'rueben' },
        { art: 'kienspan', x: 0.55, z: -1.0 },
        { art: 'kraeuter', x: -2.45, z: -1.0, dreh: P / 2 },  // über dem Bett
      ],
    },
    // Haus eines Böttchers: Werkbank, Fässer, ein halbfertiges Fass, Hackklotz
    {
      id: 'wohnhaus3', art: 'haus', name: 'Wohnhaus', wand: 'holz', dach: 'stroh', x: 10, z: -30, dreh: 0, b: 6, t: 4.5, wandH: 2.5, begehbar: true, tuer: { x: -1.2 },
      laeden: [{ seite: 'links', pos: 0.6, stock: 0 }, { seite: 'hinten', pos: 0.9, stock: 0 }],
      moebel: [
        { art: 'herd', x: 0.5, z: -0.2 },
        { art: 'bett', x: 2.2, z: -1.0, seite: -1 },
        { art: 'werkbank', x: -1.45, z: -1.72, l: 1.7 },
        { art: 'fass', x: -2.35, z: -1.0, r: 0.3, h: 0.8 },
        { art: 'fass', x: -2.4, z: -0.3, r: 0.26, h: 0.7 },
        { art: 'dauben', x: -1.1, z: 0.45 },
        { art: 'hackklotz', x: -2.2, z: 1.35 },
        { art: 'truhe', x: 1.9, z: 1.68, dreh: P },
        { art: 'hocker', x: 1.1, z: 0.6, dreh: -P / 2 },
        { art: 'regal', x: 0.6, z: -1.83, dreh: 0 },
        { art: 'kienspan', x: 1.3, z: -1.3 },
      ],
    },
    // Haus der Alten: Kräuter, Mörser, Backtrog, Spinnrocken, Tisch mit Hocker
    {
      id: 'wohnhaus4', art: 'haus', name: 'Wohnhaus', wand: 'lehm', dach: 'stroh', x: -9, z: 28, dreh: P, b: 6, t: 4.5, wandH: 2.5, begehbar: true, tuer: { x: 1.0 },
      laeden: [{ seite: 'hinten', pos: -1.0, stock: 0 }, { seite: 'rechts', pos: -1.2, stock: 0 }],
      moebel: [
        { art: 'herd', x: -0.3, z: 0.1 },
        { art: 'hocker', x: -0.3, z: 1.2, dreh: P },
        { art: 'bett', x: -2.2, z: -1.0, seite: 1 },
        { art: 'tisch', x: 1.35, z: -1.4, b: 1.0, t: 0.6 },
        { art: 'hocker', x: 1.35, z: -0.75, dreh: P, tisch: true },
        { art: 'truhe', x: -2.47, z: 1.35, dreh: P / 2 },
        { art: 'rocken', x: -1.0, z: 1.7 },
        { art: 'moerser', x: 2.2, z: 0.0 },
        { art: 'backtrog', x: 2.4, z: 1.0, dreh: P / 2 },
        { art: 'regal', x: -0.6, z: -1.83, dreh: 0 },
        { art: 'kraeuter', x: -2.2, z: -1.0, dreh: P / 2 },   // über dem Bett
        { art: 'kraeuter', x: 1.35, z: -1.4, l: 0.6 },       // über dem Tisch
        { art: 'kienspan', x: 0.9, z: -1.05 },
      ],
    },
    // Pfarrhaus (Mega-Auftrag N3): Wohnung des Pfarrers südlich der Kirche, Tür nach Norden zur Kirche hin. Blockbau mit
    // Schindeldach, etwas besser ausgestattet als die Bauernhäuser (Stuhl, Regal, Truhe); erfunden wie der Weiler
    {
      id: 'pfarrhaus', art: 'haus', name: 'Pfarrhaus', wand: 'holz', dach: 'schindel', x: 9, z: 31.2, dreh: P, b: 6, t: 4.5, wandH: 2.6, begehbar: true, tuer: { x: 1.2 },
      laeden: [{ seite: 'hinten', pos: -1.2, stock: 0 }, { seite: 'links', pos: 0.6, stock: 0 }],
      moebel: [
        { art: 'herd', x: -0.4, z: 0.2 },
        { art: 'hocker', x: -0.4, z: 1.3, dreh: P },
        { art: 'bett', x: -2.2, z: -1.0, seite: 1 },
        { art: 'tisch', x: 1.4, z: -1.35, b: 1.0, t: 0.6 },
        { art: 'stuhl', x: 1.4, z: -0.72, dreh: P, tisch: true },
        { art: 'truhe', x: -2.47, z: 1.35, dreh: P / 2 },
        { art: 'regal', x: 0.7, z: -1.83, dreh: 0 },
        { art: 'kienspan', x: 0.9, z: -1.05 },
      ],
    },
    // Kirche (Etappe M6, statt der kleinen Kapelle; die Kennung bleibt „kapelle“ wegen der Spielstände): romanische
    // Chorturmkirche, Saal 7,6 × 12 m mit 6 m Mauerhöhe, Turm 5,4 m im Geviert und 16 m hoch, Apsis im Osten
    {
      id: 'kapelle', art: 'kirche', name: 'Kirche', wand: 'stein', dach: 'schindel', x: 7.6, z: 22, dreh: -P / 2, b: 7.6, t: 12, wandH: 6.0, begehbar: true,
      tuer: { x: 0, breite: 1.5, hoehe: 2.6, fluegel: 2 }, turm: { seite: 5.4, hoehe: 16 }, apsis: { r: 2.1, hoehe: 4.6 },
    },
    // Schmiede: offen (drei Wände), überdacht; offen: zählt als drinnen (Wetter), Ziele bleiben von draußen anwählbar
    { id: 'schmiede', art: 'schmiede', name: 'Schmiede', wand: 'holz', dach: 'schindel', x: -13, z: 17, dreh: P / 2, b: 5, t: 4, wandH: 2.5, begehbar: true, offen: true },
    // Scheune mit zweiflügeligem Tor: Garben in den Bansen links und rechts, in der Mitte die Tenne zum Dreschen
    {
      id: 'scheune', art: 'scheune', name: 'Scheune', wand: 'holz', dach: 'stroh', x: 15, z: 11, dreh: -P / 2, b: 7, t: 5.5, wandH: 3.0, begehbar: true,
      tuer: { x: 0, breite: 2.0, hoehe: 2.4, fluegel: 2 },
      laeden: [{ seite: 'hinten', pos: -0.6, stock: 0 }],
      moebel: [
        { art: 'garben', x: -2.55, z: -0.35, dreh: P / 2, l: 3.9, t: 1.2, h: 1.65 },
        { art: 'garben', x: 2.6, z: -0.7, dreh: -P / 2, l: 3.1, t: 1.1, h: 1.1 },
        { art: 'saecke', x: 0.7, z: -1.85 },
        { art: 'flegel', x: -1.1, z: -2.37 },
        { art: 'flegel', x: -0.75, z: -2.37, dreh: 0.1 },
        { art: 'geraet', x: 2.0, z: 2.3, dreh: P },
        { art: 'korb', x: -1.5, z: -1.5 },
        { art: 'streu', x: 0, z: 0.3, b: 2.6, t: 3.6 },
      ],
    },
    // Stall mit zweiflügeligem Tor: Krippe und Raufe für die Rinder, Koben für die Schweine, Hühnerstange;
    // nachts liegen die Tiere auf ihren Plätzen (daten/tiere.js, STALL.plaetze)
    {
      id: 'stall', art: 'scheune', name: 'Stall', wand: 'holz', dach: 'stroh', x: -10, z: -28, dreh: 0, b: 6, t: 4.5, wandH: 2.5, begehbar: true,
      tuer: { x: 0, breite: 1.6, hoehe: 2.2, fluegel: 2 },
      laeden: [{ seite: 'links', pos: 1.3, stock: 0 }],
      moebel: [
        { art: 'streu', x: 0, z: 0, b: 5.4, t: 3.9 },
        { art: 'krippe', x: -1.5, z: -1.76, l: 2.4 },
        { art: 'trennwand', x: -1.5, z: -0.75, l: 1.5 },
        { art: 'koben', x: 1.85, z: -1.25, b: 1.7, t: 1.5 },
        { art: 'stange', x: 2.0, z: 1.2, dreh: P, l: 1.4 },
        { art: 'geraet', x: -1.9, z: 1.75, dreh: P },
      ],
    },
  ],
  // Schmiede: Esse, Amboss und Standplatz des Schmieds (relativ zur Gebäudemitte)
  schmiede: { esse: { x: -1.4, z: -1.2 }, amboss: { x: 0.5, z: 0.1 }, stand: { x: 0.5, z: 0.85, gier: P } },

  // Außenanlagen (relativ zur Dorfmitte)
  aussen: [
    { art: 'brunnen', id: 'brunnen', x: 3.5, z: 3 },
    { art: 'feuer', id: 'feuer1', x: -3.5, z: -6 },
    { art: 'stamm', id: 'sitz1', x: -3.5, z: -4.35, dreh: P },
    { art: 'stamm', id: 'sitz2', x: -5.15, z: -6, dreh: P / 2 },
    { art: 'stamm', id: 'sitz3', x: -1.85, z: -6, dreh: -P / 2 },
    { art: 'feuer', id: 'feuer2', x: 7, z: 12.5 },
    { art: 'bank', id: 'bank2', x: 7, z: 14.2, dreh: P, l: 1.5 },
    { art: 'bank', id: 'bank1', x: -7.9, z: -14.2, dreh: P / 2, l: 1.5 },
    { art: 'holzstoss', x: -8.15, z: -19.7, dreh: P / 2 },
    { art: 'holzstoss', x: 8.1, z: -21.6, dreh: P / 2 },
    { art: 'holzstoss', x: -10.6, z: 19.6, dreh: P / 2 },
    { art: 'zaun', x: -15.5, z: -23, l: 5, dreh: 0 },
    { art: 'zaun', x: 17.5, z: -14, l: 6, dreh: P / 2 },
    { art: 'zaun', x: 23.5, z: 16.5, l: 6, dreh: 0 },
    { art: 'zaun', x: -16.5, z: 26, l: 5, dreh: 0 },
    // Hof und Flur (Etappe E5). Krautgarten: b × t, tor: Lage der Lücke an der Südseite, beete von West nach Ost.
    // Erbsen an Reisern statt „Bohnen an Stangen“: Die Stangenbohne kam erst aus Amerika (die Ackerbohne rankt nicht).
    { art: 'garten', x: -18.6, z: -16, b: 7, t: 7.5, tor: 1.6, beete: ['kohl', 'lauch', 'erbsen', 'rueben'] },
    { art: 'bienen', x: -20.3, z: -10.4 },
    { art: 'heuhaufen', x: 21, z: 9.5 },
    { art: 'heuhaufen', x: -17.5, z: -29 },
    { art: 'dung', x: -5.2, z: -28.3, dreh: 0.3 },
    { art: 'backofen', x: 17, z: -24.5, dreh: -P / 2 },
    { art: 'karren', x: 15.3, z: 4.6, dreh: 0.12 },
    { art: 'anbinde', x: -12, z: 11.2 },
    { art: 'trog', x: -12, z: 12.5 },
  ],
  // Einzelbäume (relativ zur Dorfmitte): die Dorflinde am Platz zwischen Brunnen und Schmiede.
  // stamm: Radius der Kollision; groesse: Maßstab gegenüber der Grundform der Art (src/daten/baeume.js)
  baeume: [
    { id: 'dorflinde', sorte: 'linde', x: -5.6, z: 10.2, groesse: 1.25, stamm: 0.5, dreh: 0.6 },
    // Experiment (Etappe E8): zwei Apfelbäume am Dorfrand für den Auftrag „Äpfel auflesen“. Sie sind kleine
    // Bäume der Art „apfel“ (src/daten/baeume.js), die Früchte hängt die Erweiterung „auftraege“ an.
    { id: 'apfelbaum1', sorte: 'apfel', x: 22, z: -3, groesse: 0.5, stamm: 0.22, dreh: 1.9 },
    { id: 'apfelbaum2', sorte: 'apfel', x: -21.5, z: -3.5, groesse: 0.5, stamm: 0.22, dreh: 0.4 },
  ],
  // Wege im Dorf (Weltkoordinaten, wie in den Weltdaten). Mega-Auftrag 8.3: Statt gerader Linien aus zwei Punkten
  // führen sie über viele Stützpunkte [x, z, Breitenanteil] und werden im Gelände zu weichen Kurven geglättet (glatt).
  // Die Dorfstraße schwingt um Feuerstelle, Brunnen und Linde und weitet sich am Brunnen und vor der Kirche; Gasse,
  // Gasthausweg und die kurzen Zuwege münden schräg ein und weiten sich vor den Türen. Grundbreite je Art und
  // Schwankung: CONFIG.dorf.wegBreite, wegSchwankung. (Der Weg zum Gasthaus bleibt bis zu dessen Umzug, Teil S.)
  wege: [
    // Dorfstraße: von Norden (außerhalb wie bisher) durch das Dorf bis an seinen Südrand
    { id: 'dorfweg', art: 'dorfweg', glatt: true, punkte: [[4, 26], [-8, 46], [-20, 60], [-24.0, 66.5], [-25.6, 71.5, 0.9], [-24.6, 77.0, 1.05],
      [-22.6, 82.6, 1.2], [-23.8, 88.2, 0.95], [-23.3, 93.8], [-24.8, 98.8, 1.15], [-25.6, 103.0, 1.5], [-25.0, 107.4, 1.1],
      [-25.9, 112.2, 0.95], [-27.6, 117.0, 1.05], [-27.4, 121.6, 1.6], [-25.8, 126.5], [-26.6, 131.5, 0.9]] },
    // Gasse von der Tür des Holzhauses schräg über die Straße, nördlich am Brunnen vorbei zur Tür des Steinhauses
    { id: 'dorfgasse', art: 'dorfgasse', glatt: true, punkte: [[-32.4, 103.9, 1.45], [-29.6, 104.6], [-26.8, 104.0, 0.85], [-23.4, 100.2, 0.75], [-20.5, 98.8, 0.95], [-17.6, 96.6, 1.45]] },
    // (Etappe M6: Weg zum Gasthaus, von der Dorfstraße nördlich an der Linde vorbei, südlich um Fässer und Anbindebalken
    // des Gasthauses herum bis vor das Vordach)
    { id: 'gasthausweg', art: 'gasthausweg', glatt: true, punkte: [[-25.3, 108.8], [-28.2, 107.0], [-32.0, 106.4, 0.95], [-37.0, 107.2], [-41.2, 109.4], [-44.6, 112.0, 1.05], [-48.2, 113.2, 1.1], [-51.6, 112.7, 1.3], [-52.2, 111.1, 1.15]] },
    // Zuwege zu den Türen (schräg von der Straße, vor der Tür aufgeweitet)
    { id: 'zuweg-stall', art: 'zuweg', glatt: true, punkte: [[-25.0, 69.5], [-28.6, 72.6], [-31.8, 75.4, 1.15], [-35.0, 76.4, 1.7]] },
    { id: 'zuweg-wohnhaus3', art: 'zuweg', glatt: true, punkte: [[-24.9, 73.8], [-21.6, 75.6], [-18.4, 74.9, 1.15], [-16.2, 74.4, 1.7]] },
    { id: 'zuweg-wohnhaus1', art: 'zuweg', glatt: true, punkte: [[-23.6, 87.6], [-26.8, 85.0], [-29.4, 83.0, 1.15], [-31.6, 82.4, 1.7]] },
    { id: 'zuweg-wohnhaus2', art: 'zuweg', glatt: true, punkte: [[-23.2, 79.6], [-20.6, 82.0, 1.15], [-18.4, 83.2, 1.7]] },
    { id: 'zuweg-scheune', art: 'zuweg', glatt: true, punkte: [[-25.2, 109.6], [-21.5, 109.0], [-17.8, 109.6, 1.1], [-14.6, 110.8, 1.7]] },
    { id: 'zuweg-schmiede', art: 'zuweg', glatt: true, punkte: [[-27.1, 114.6], [-30.6, 116.6], [-33.8, 117.2, 1.6]] },
    { id: 'zuweg-wohnhaus4', art: 'zuweg', glatt: true, punkte: [[-26.9, 124.6], [-30.2, 123.6], [-33.2, 123.4, 1.15], [-35.0, 123.6, 1.7]] },
    // (Mega-Auftrag N3: vom Platz vor der Kirche schräg an ihrer Südwand entlang zur Tür des Pfarrhauses)
    { id: 'zuweg-pfarrhaus', art: 'zuweg', glatt: true, punkte: [[-26.6, 124.0], [-24.6, 126.4], [-22.0, 127.3], [-19.6, 127.4, 1.15], [-17.6, 127.3, 1.7]] },
  ],

  // Gegenstände zum Aufheben. haus: im Gebäude (Lage relativ zur Gebäudemitte, y über dem Boden des Geschosses),
  // in: in dieser Truhe; ohne haus: Dorfmitte (x, z) oder freie Natur (wx, wz in Weltkoordinaten).
  sachen: [
    { id: 's-brot1', art: 'brot', haus: 'wohnhaus1', x: -2.05, z: -1.6, y: 0.78 },
    { id: 's-krug1', art: 'krug', haus: 'wohnhaus1', x: -1.5, z: -1.7, y: 0.78 },
    { id: 's-apfel1', art: 'apfel', haus: 'wohnhaus1', in: 0 },
    { id: 's-messer1', art: 'messer', haus: 'steinhaus', x: 0.5, z: 0.6, y: 0.78 },
    { id: 's-brot2', art: 'brot', haus: 'steinhaus', x: -0.1, z: 0.75, y: 0.78 },
    { id: 's-beutel1', art: 'beutel', haus: 'steinhaus', in: 1 },
    { id: 's-apfel2', art: 'apfel', haus: 'steinhaus', in: 0 },
    { id: 's-seil1', art: 'seil', haus: 'leiterhaus', x: -0.6, z: 1.6, y: 0, stock: 1 },
    { id: 's-messer2', art: 'messer', haus: 'leiterhaus', in: 0 },
    { id: 's-krug2', art: 'krug', x: 2.3, z: 3.9 },   // (Etappe M5: auf die andere Seite des Brunnens; an der Kurbel steht jetzt die Figur)
    { id: 's-scheit1', art: 'holzscheit', x: -7.5, z: -20.4 },
    { id: 's-scheit2', art: 'holzscheit', x: -4.6, z: -7.2 },
    { id: 's-apfel3', art: 'apfel', wx: -14, wz: 2 },
    { id: 's-scheit3', art: 'holzscheit', wx: -11.5, wz: 44 },
    { id: 's-seil2', art: 'seil', wx: -95, wz: 73 },
    { id: 's-beutel2', art: 'beutel', wx: 117, wz: 23 },
    // Experiment (Etappe E9): Angeln liegen an der Bank am Dorfplatz und am Ende des Teichwegs
    { id: 's-angel1', art: 'angel', x: 8.4, z: 13.5 },
    { id: 's-angel2', art: 'angel', wx: -96.5, wz: 75 },
    // Etappe M7: ein Silberring im Räuberlager im Westwald (wertvoll; der Schmied nimmt Silber)
    { id: 's-ring1', art: 'silberring', wx: -243.4, wz: -26.4 },
  ],

  // Dorfbewohner. Tracht (Etappe E10): kopf 'bundhaube' | 'strohhut' | 'kapuze' (Männer), Frauen tragen das Kopftuch
  // (haar = Farbe des Tuchs; rise: Tuch auch um Kinn und Hals); bart, schurz (Lederschurz), aermel 'kurz'. routine: 'schmied' | 'sitzt' | 'steht' | 'wasser' | 'geht' (Lage relativ zur Dorfmitte)
  bewohner: [
    { id: 'schmied', rolle: 'schmied', frau: false, kleid: 0x5a4636, haar: 0x3a2a1c, bart: true, schurz: true, aermel: 'kurz', routine: { art: 'schmied' } },
    { id: 'baeuerin1', rolle: 'baeuerin', frau: true, kleid: 0x6f7f5a, haar: 0xd9d2c0, routine: { art: 'wasser', von: [7.4, -13.2], zu: [3.5, 1.75] } },
    { id: 'bauer1', rolle: 'bauer', frau: false, kleid: 0x7a6248, haar: 0x6b5236, kopf: 'strohhut', bart: true, routine: { art: 'sitzt', sitz: 'sitz3' } },
    { id: 'knecht', rolle: 'knecht', frau: false, kleid: 0x58683f, haar: 0x2c2218, kopf: 'bundhaube', routine: { art: 'geht', punkte: [[1, -24], [1, -9], [-1, 8], [-1.6, 25]] } },
    { id: 'alte', rolle: 'alte', frau: true, kleid: 0x4d4a55, haar: 0xe6e0d4, rise: true, routine: { art: 'steht', x: 0.4, z: 19.2, gier: 0.8 } },
    { id: 'magd', rolle: 'magd', frau: true, kleid: 0x8a5a3c, haar: 0xcfc8b4, routine: { art: 'geht', punkte: [[10, 9], [6.3, 6.8], [1.5, 5.5], [0.8, 0], [0.6, -13], [-4.5, -23.6], [-9.5, -24.6]] } },
    { id: 'bauer2', rolle: 'bauer', frau: false, kleid: 0x65553f, haar: 0x8a7a5c, kopf: 'kapuze', routine: { art: 'steht', x: -6.9, z: -21.3, gier: 2.6 } },
    { id: 'baeuerin2', rolle: 'baeuerin', frau: true, kleid: 0x7c4f4a, haar: 0xddd6c4, routine: { art: 'steht', x: 8.35, z: 12.5, gier: -P / 2 } },
    // Pfarrer (Mega-Auftrag N3; Person erfunden, Daten in src/daten/kirche.js): knöchellange Kotte und darüber als
    // Überkleid ein Mantel in gedeckten Farben, Tonsur; immer: auf jeder Grafikstufe im Dorf (er vergibt Aufträge); vorrang: in der Nähe zuerst als
    // volle Figur mit Stoffbewegung. Sein Ablauf: Tagesplan der Erweiterung „alltag“, Messe in der Erweiterung „dorfkirche“
    { id: 'pfarrer', rolle: 'pfarrer', frau: false, lang: true, tonsur: true, haarlaenge: 'kurz', kleid: 0x463c34, mantel: 0x2c2520, haar: 0x7a6a5a, beinling: 0x3a332c,
      statur: 0.22, immer: true, vorrang: true, routine: { art: 'geht', punkte: [[1.2, 27.4], [-1, 16], [-2, 10], [0, 0], [8, -8], [0, -10], [-8, -8], [-6, 16]] } },
  ],
  // Kurze Sätze beim Ansprechen, je Rolle (frei erfunden, schlichtes Deutsch)
  saetze: {
    schmied: ['Das Eisen wartet nicht. Einen Augenblick.', 'Hufeisen, Nägel, Sicheln. Mehr verlangt hier keiner.', 'Vorsicht an der Esse, die Glut ist heiß.', 'Ein gutes Stück braucht seine Zeit.'],
    baeuerin: ['Das Wasser trägt sich nicht von allein.', 'Der Brunnen ist tief, aber das Wasser ist gut.', 'Bei Regen bleibt die Wäsche lange feucht.', 'Am Feuer ist noch Platz.'],
    bauer: ['Am Feuer redet es sich am besten.', 'Die letzte Ernte war ordentlich. Mehr sage ich dazu nicht.', 'Der nächste Winter kommt früh genug.', 'Das Holz dort ist für den Herd gedacht.'],
    knecht: ['Ich muss weiter, der Stall macht sich nicht von selbst.', 'Auf dem Weg nach Norden liegt der Übungsplatz.', 'Viel los ist hier nie.'],
    magd: ['In der Scheune ist noch Vorrat, zum Glück.', 'Ich bin den ganzen Tag auf den Beinen.', 'Das Pferd dort drüben ist ein schönes Tier.'],
    alte: ['Die Kirche steht länger, als ich lebe.', 'Früher standen hier nur drei Höfe.', 'Abends wird es kalt. Das Feuer hilft.', 'Ich sehe den Leuten gern zu.'],
    pfarrer: ['Gott zum Gruß. Die Kirche steht jedem offen.', 'Am Sonntag läutet die Glocke zur Messe. Kommt, wenn Ihr könnt.', 'Wer Sorgen hat, kann mit mir reden. Es bleibt unter uns.', 'Der Zehnt war mager in diesem Jahr. Wir kommen trotzdem durch.'],
    dank: ['Danke. Das kann ich gut brauchen.', 'Das ist freundlich. Danke.', 'Vergelt es Gott.'],
  },
};
