# E4 Wasser

**Neu**
- Wasser-Shader für Teich und Bach (`src/welt/wasser.js`, Erweiterung `wasser`, `src/config/gewaesser.js`): Die
  Flächen liegen als Netz auf dem Raster des Geländes und tragen je Eckpunkt die Wassertiefe (`aWasser`; neu dafür
  `gelaende.gewaesser()` und `gelaende.wasserNetze`). Farbe und Durchsicht nach Tiefe und Blickweg, zwei
  gegeneinander laufende Wellenlagen, Spiegelung der Himmelsfarbe nach dem Blickwinkel (samt Abendrot und dunklem
  Uferspiegel bei flachem Blick), Glitzern von Sonne und Mond (begrenzt, nahe der Kamera in Lichtpunkte zerlegt, in
  der Ferne auf den Wellenkämmen), weicher Uferrand mit lückigem Schaumsaum. Der Bach fließt entlang seines Laufs,
  über flachem Grund schneller (an den Furten bis 2,6-fach, dort kurze Schaumstreifen).
- Wetter: Tropfenringe bei Regen, glatte Fläche bei Windstille, kabbelig bei Wind (das Muster treibt mit dem Wind);
  Eis wächst vom flachen Ufer zur Mitte und ist geschlossen, bevor es trägt; dünn dunkel, dick hell, verschneit weiß.
- Detailgrad (`wasser` der Grafikstufe): 0 „einfach“ = bisherige Fläche, unverändert; 1 „niedrig“/„mittel“ =
  Shader mit berechneten Wellen, ohne Textur; 2 „hoch“ = Wellen aus einer Normalen-Textur (256 px, beim Start
  berechnet). Stufenwechsel zur Laufzeit geprüft; Textur und Material werden beim Abstufen freigegeben.
- Ufer (`src/welt/uferpflanzen.js`, Erweiterung `ufer`, Abschnitt `ufer` der Konfiguration): Schilf, Rohrkolben und
  Binsen in Beständen nach Wassertiefe am Teich und in Horsten am Bach, Seerosenblätter mit weißer Blüte auf dem
  Teich (später Frühling bis früher Herbst, nie bei Eis). Gekreuzte Karten mit Alpha-Test, Wind, ein Zeichenaufruf;
  das Pflanzenbild wird beim Start gezeichnet. Im Herbst wird das Röhricht strohgelb und bleibt über den Winter
  stehen. Wege und Furten bleiben frei. Auf „einfach“ entfällt alles.
- Kleines Leben: Ringe springender Fische in der Dämmerung (nur nahe der Figur, nicht unter Eis, über die
  vorhandenen Wasserringe); Libellen an Sommertagen (mittel 4, hoch 7; stehen in der Luft, schießen weiter, bleiben
  im Revier am Ufer; nicht bei Regen, Sturm, Nacht).
- Aufnahmewerkzeug: Lagen `eis`, `eisrand`, `wind`, `mond`. **Externe Dateien:** keine (Wellen-Normalen und
  Pflanzenbild entstehen im Browser, kein Nachweis nötig).

**Leistung** (Zeichenaufrufe / Dreiecke; Blick vom Ufer über den Teich)
- „einfach“: 51 / 308 543 vor und nach der Etappe. Wasserflächen ab „niedrig“: 2 Aufrufe wie zuvor, 6408 Dreiecke
  statt rund 500 (Teich 1632, Bach 4776).
- „mittel“: nur Wasser-Shader 81 / 338 980; mit Ufer und Libellen 83 / 344 556. „hoch“: 99 / 403 007 → 102 / 410 733.
- Uferpflanzen: 1 Aufruf; niedrig 420, mittel 900, hoch 1149 Büschel (je 6 Dreiecke). Libellen: 1 Aufruf, 44 Dreiecke je Tier.
- Texturen: +1 Pflanzenbild (512 px, auf „niedrig“ 256), auf „hoch“ +1 Wellen-Normalen (256 px). Das Wassermaterial
  nutzt höchstens 1 eigene Textur (dazu die Schattenkarte).

**Abweichungen und Grenzen**
- Schwimmen, Waten, Furt, Trinken des Pferdes, Ringe und Spritzer sind unverändert; Uferpflanzen haben keine Kollision.
- Kiesel am Ufer entfallen; der feuchte Saum ist der aus E2. Fische sind nur als Ringe zu sehen, ohne Geräusch.
- Keine Spiegelung von Bäumen oder Figuren, nur Himmelsfarbe und ein dunkler Uferton. Die Uferlinie folgt dem
  Geländeraster (aus der Nähe leicht eckig). „einfach“ zeigt weiter den großen weißen Sonnenfleck der alten Fläche.
- Arten heimisch (Schilfrohr, Breitblättriger Rohrkolben, Flatter-Binse, Weiße Seerose); Wuchszonen und Jahreslauf
  nach Augenmaß, botanisch ungeprüft. Die Libelle ist keiner Art zugeordnet.

**Ungetestet:** Leistung und Aussehen auf dem iPad (der Wasser-Shader kostet Füllrate, vor allem bildfüllend beim
Schwimmen); Bewegung von Wellen, Fließen, Schilf und Libellen nur in Standbildern und über Werte. Geprüft:
`tests/x-wasser.mjs` (22 Prüfungen), x-gelaende, x-grundlage, stufe1, stufe1b, stufe2; Aufnahmen Tag, Abendrot,
Mond, Regen, Wind, Eis, Eisrand, Herbst, Furt, flacher Blick und von oben auf „einfach“ bis „hoch“.
