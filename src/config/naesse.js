// Nässe, Matsch und Pfützen am Boden (Mega-Auftrag N2). Grundlage bleiben die Werte des Wetters aus Stufe 2
// (CONFIG.wetter: Bodennässe und Matsch wachsen mit dem Regen und trocknen nach Zeit, Sonne und Wind). Hier steht nur,
// wie sie sich je Stelle verteilen: nach dem Untergrund, nach Mulde und Kuppe und nach dem Pfützenfeld des Geländes
// (src/umwelt/naesse.js; dieselben Formeln im Boden- und Wegeshader, src/welt/boden.js).
export default {
  naesse: {
    // Örtliche Nässe = Bodennässe × Faktor des Untergrunds × (1 + mulde · Mulde); Wege und Hof werden schneller nass als
    // die Wiese, der Waldboden unter den Kronen langsamer, Sand läuft ab
    nassFaktor: { weg: 1.35, hof: 1.3, ufer: 1.4, matsch: 1.4, gras: 0.95, waldboden: 0.8, sand: 0.6, fels: 0.75 },
    // Örtlicher Matsch = Matsch des Wetters × Faktor × (1 + mulde · Mulde); die durchweichte Wiese ist für Schritt, Klang und
    // Spuren schwerer Boden, sichtbar schlammig wird sie nur an kahlen Stellen (Shader)
    matschFaktor: { weg: 1.3, hof: 1.2, ufer: 1.3, matsch: 1.4, gras: 0.75, waldboden: 0.6, sand: 0, fels: 0 },
    mulde: 0.5,
    muldeTiefe: 0.12,        // m unter dem Mittel der Umgebung (je 4 m in vier Richtungen) für eine volle Mulde
    // Pfützenfeld je Eckpunkt des Geländes (0 … 1): wie leicht sich dort Wasser sammelt
    feld: { mulde: 0.55, fleck: 0.38, fest: 0.12, wald: -0.2, sand: -0.35, fleckMeter: 7.3 },
    // Pfützen: Ab der örtlichen Nässe „ab“ bleibt Wasser stehen; die Schwelle im Pfützenfeld sinkt mit der Nässe um bis zu
    // „reichweite“ (die Pfützen wachsen mit der Regendauer und schrumpfen beim Abtrocknen), bei Starkregen auf Wegen um
    // weitere „starkregen“ (Wegabschnitte stehen flach unter Wasser). Tiefe: m je Einheit über der Schwelle. Bis „flach“ m
    // verlangsamt eine Pfütze nicht; tiefer wirkt sie anteilig wie Flachwasser.
    pfuetze: { ab: 0.55, reichweite: 0.5, starkregen: 0.08, rand: 0.06, tiefe: 0.22, flach: 0.03 },
    // Untergrundwerte nach der Nässe (N2.2 d): die Werte von CONFIG.untergrund.arten.matsch wirken anteilig zwischen diesen
    // Matschwerten der Stelle (0 bis voll); tiefe Pfützen wirken wie Flachwasser ihrer Tiefe
    stufen: { matsch: [0.2, 1.0] },
    // Pfützen und Feinheiten des Matschs (Rillen, Wasserlinsen) im Shader nur in diesem Umkreis um die Kamera (m, N2.4);
    // weiter weg bleibt die Abdunklung und Färbung der Nässe
    pfuetzenWeite: { einfach: 0, niedrig: 30, mittel: 50, hoch: 80 },
    // Traufen und Türen (N2.3): Stellen im Abstand vor den Wänden (alle „schritt“ m), dort steigt das Pfützenfeld um
    // „staerke“ (vor der Tür um „tuer“) im Umkreis „halbmesser“: Dort stehen Pfützen leicht früher
    traufe: { abstand: 0.9, schritt: 2, halbmesser: 2.2, staerke: 0.25, tuer: 0.4, tuerAbstand: 0.9 },
    // Fußspuren: tiefer, je nasser der Boden (Faktor bei voller Nässe auf Matsch; weicher Boden siehe CONFIG.spuren)
    spurMatsch: 1.35,
    // Pfützenflächen auf „einfach“ (N2.4: dort ohne Texturshader nur wenige große Pfützen): an den Stellen mit dem höchsten
    // Pfützenfeld über der Schwelle im Umkreis der Figur, Raster in m, Mindestabstand, Halbmesser von … bis (m), Wachstum
    flaechen: { stufen: { einfach: true }, hoechstens: 6, umkreis: 40, raster: 3, abstand: 7, groesse: [1.2, 3.5], wachsen: 8, takt: 1.5 },
    // Ton (N2.2 e, Erweiterung „nassboden“): Lautstärken, ab welcher Nässe es schmatzt, ab welchem Regen Stein klatscht,
    // Spritzer je Tritt in eine Pfütze und ihre Obergrenze je Grafikstufe; der trockene Grundklang wird auf nassem Boden
    // um bis zu „grundLeiser“ leiser
    klang: { schmatzen: 0.9, schmatzenAb: 0.35, platschen: 1, klatschen: 0.8, klatschenAbRegen: 0.1, grundLeiser: 0.5,
      spritzerJeTritt: 6, spritzer: { einfach: 0, niedrig: 3, mittel: 6, hoch: 10 } },
  },
};
