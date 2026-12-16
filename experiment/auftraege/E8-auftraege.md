# E8 Aufträge, Ruf und kleine Wirtschaft

Ziel: klare Ziele und spürbare Belohnungen ohne Kampf. Die Dorfbewohner geben kleine Aufträge; wer hilft, gewinnt
Ruf und Pfennige, wer sich danebenbenimmt, verliert Ansehen.

## Umfang

1. **Erweiterung `auftraege`** mit Daten in `src/daten/auftraege.js`: 6 bis 8 kleine Aufträge mit zwei bis vier
   Schritten, jeweils aus dem, was das Spiel kann: Holzscheite zur Schmiede bringen; Wasser vom Brunnen zu einer
   Bewohnerin tragen (Eimer als getragener Gegenstand); das entlaufene Schaf über seine Fährte finden und
   zurückführen (falls E6 vorliegt, sonst ein verlorener Beutel am Weg); einen Botengang zum Hirten an der Furt;
   Äpfel im Herbst sammeln; nachts das Feuer hüten; das Pferd tränken; eine Nachricht in der Kapelle überbringen.
   Mehrere Wege zum Ziel, wo es sich anbietet. Vergabe und Abgabe im Gespräch mit zwei bis drei Antwortmöglichkeiten
   (kleines Auswahlfeld über der Sprechblase, auf dem iPad gut zu treffen).
2. **Journal** (Menüseite und kleine Anzeige des laufenden Ziels im Spielbild, abschaltbar): offene, erledigte
   Aufträge, nächster Schritt in einem Satz. Ein Ziel ist ohne Markierungspfeil auffindbar (Beschreibung, Wegweisung
   durch Bewohner); wahlweise eine dezente Richtungsangabe.
3. **Ruf im Dorf** (Zahl mit Stufen wie „fremd, bekannt, geachtet“): steigt durch Hilfe und Gaben, sinkt, wenn die
   Figur vor Zeugen fremde Dinge aus Häusern und Truhen nimmt (Bewohner in Sichtweite; ein kurzer Satz dazu).
   Folgen: freundlichere oder knappe Antworten, ab „bekannt“ darf man im Bett des Holzhauses schlafen usw.
4. **Pfennige:** Lohn für Aufträge; bei zwei Bewohnern lässt sich Einfaches kaufen (Brot, Apfel, Seil) und
   verkaufen (Holz, Fisch falls vorhanden); Preise in den Daten. Essen gibt für einige Minuten schnellere Erholung
   der Ausdauer (kein Hungerzwang).
5. Alles im Spielstand; Kodex-Einträge zu Pfennig und Dorfgemeinschaft, falls E7 vorliegt.

## Vorgaben

- Kurze Texte in heutigem, sachlichem Deutsch; frei erfundene Figuren, typisch für Stand und Ort.
- Kein Zeitdruck, kein Scheitern, das den Spielstand verdirbt; jeder Auftrag lässt sich abbrechen.

## Abnahme

`tests/x-auftraege.mjs`: ein Auftrag von der Vergabe bis zum Lohn; Ruf steigt und sinkt (Diebstahl vor Zeugen, ohne
Zeugen nicht); Kauf und Verkauf; Journal; Spielstand; Bedienung per Berührung bei gehaltenem Stick; keine
Konsolenfehler. Aufnahmen: Gespräch mit Auswahl, Journal.
