# E6 Tiere

Ziel: Die Welt lebt. Hoftiere im Dorf, Wild in Wald und Flur, Vögel am Himmel, jeweils mit einfachem, glaubwürdigem
Verhalten und Fährten.

## Umfang

1. **Hoftiere** (Erweiterung `tiere`): Hühner (picken, laufen weg), Schafe (kleine Herde auf einer eingezäunten
   Weide), ein oder zwei Rinder, Schweine am Stall, ein Hofhund (liegt, läuft zur Figur, bellt nachts Fremde an).
   Modelle: animierte, naturnahe CC0-Modelle (Quaternius laut `quellen.md`; Stil prüfen, nichts Comichaftes) oder
   eigene einfache Geometrie mit prozeduraler Bewegung, wo kein passendes Modell erreichbar ist (z. B. Huhn).
2. **Wild:** Rehe oder Hirsche am Waldrand (äsen, sichern, fliehen bei Annäherung, weiter weg bei Schleichen erst
   später), Hasen auf der Wiese, ein Fuchs in der Dämmerung; Enten auf dem Teich; Krähen und ein kreisender
   Greifvogel am Himmel, Schwalben im Sommer am Dorf, Vogelschwärme im Herbst (Instanzen, billig).
3. **Fährten:** Tiere hinterlassen Abdrücke in Schnee, Matsch und feuchtem Boden über das vorhandene Spurensystem
   (`src/umwelt/spuren.js`: neue Arten für Paarhufer und Pfote). Einer frischen Fährte zu folgen führt zum Tier.
4. **Verhalten:** Tagesrhythmus (Hühner und Schafe nachts im Stall, Wild in der Dämmerung aktiver), Reaktion auf
   Figur, Pferd, Regen; Tiere bleiben auf begehbarem Gelände, meiden tiefes Wasser, laufen nicht durch Wände.
   Streicheln oder Füttern (Apfel für das Pferd, Brot für den Hund) als kleine Interaktion.
5. Geräusche der Tiere über die Klang-Wiedergabe aus E1 (räumlich, am Tier).

## Vorgaben

- Kein Töten, keine Jagd. Arten, die es um 1200 dort gab (kein Fasan, kein Wildkaninchen: kurz prüfen).
- Berechnung nur in der Nähe der Figur; Obergrenzen je Grafikstufe in der Konfiguration; „einfach“: wenige Tiere,
  einfache Formen. Zustand der Tiere wird nicht gespeichert.

## Abnahme

`tests/x-tiere.mjs`: Tiere stehen auf dem Boden, bleiben in ihren Arealen, fliehen bei Annäherung, hinterlassen
Fährten im Schnee, Obergrenzen je Stufe, keine Konsolenfehler. Aufnahmen: Hof mit Hühnern und Hund, Schafweide, Reh
am Waldrand, Fährte im Schnee, Vögel am Himmel. Etappennotiz mit Zahlen und Nachweisen der Modelle.
