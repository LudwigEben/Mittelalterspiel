# E4 Wasser

Ziel: Teich und Bach sehen nach Wasser aus und bleiben billig. Heute sind es halbtransparente Flächen; Ringe und
Spritzer gibt es schon (`src/umwelt/wasserringe.js`, `spritzer.js`), ebenso Eis im Winter.

## Umfang

1. **Wasser-Shader** ohne teure Spiegelung: Farbe und Durchsicht nach Wassertiefe (Tiefe aus den Geländedaten als
   Vertex-Attribut oder kleine Textur, keine Tiefentextur des Bildes), zwei gegeneinander laufende Wellen-Normalen,
   Spiegelung der Himmelsfarbe über den Blickwinkel (Fresnel), Glitzern der Sonne und des Mondes, weicher Uferrand
   mit schmalem Schaumsaum, im Bach Fließrichtung entlang des Laufs, schneller an Furten.
2. **Wetter:** Regentropfen-Ringe auf der Fläche bei Regen, glatter bei Windstille, kabbelig bei Wind; Eis im
   Winter passend zum neuen Wasser (Ränder zuerst).
3. **Ufer:** Schilf und Binsen in Büscheln (Alpha-Test, Wind), einzelne Seerosenblätter auf dem Teich im Sommer,
   Kiesel und feuchter Saum (passend zu E2).
4. Kleines Leben, soweit billig: Ringe springender Fische in der Dämmerung, Libellen im Sommer (wenige Instanzen).

## Vorgaben

- Detailgrad über `wasser` der Grafikstufe: 0 = heutige einfache Fläche, 1 = Shader ohne Normalen-Texturen
  (prozedurale Wellen), 2 = volle Fassung.
- Schwimmen, Waten, Furt, Trinken des Pferdes und die Tests dazu bleiben unverändert.

## Abnahme

`tests/x-wasser.mjs`: Material je Stufe, Tiefe wird übergeben, Regen und Wind ändern die Shader-Werte, Eis, keine
Konsolenfehler. Aufnahmen: Teich bei Tag, Abendrot (Spiegelung der Himmelsfarbe), Nacht mit Mond, Regen; Bach an der
Furt; Blick unter flachem Winkel und von oben; „einfach“ und „hoch“. Etappennotiz mit Zahlen.
