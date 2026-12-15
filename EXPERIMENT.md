# Experiment: getrennte Fassung

Dieser Branch (`experiment`) ist eine eigene Fassung des Spiels neben dem Hauptspiel. Er wird nicht nach `main`
zusammengeführt. Das Hauptspiel bleibt davon unberührt; sein Stand vor dem Experiment ist als Branch
`vor-experiment` gesichert.

- Adresse: `https://ludwigeben.github.io/Mittelalterspiel/experiment/` (Hauptspiel: ohne `experiment/`)
- Eigener Speicherschlüssel im Browser (`mittelalterspiel-experiment.*`): Experiment und Hauptspiel überschreiben
  sich keine Spielstände.
- Spielstand-Codes des Experiments beginnen mit `MAX`. Codes des Hauptspiels (`MAS`) lassen sich im Experiment
  einlesen; umgekehrt weist das Hauptspiel Codes des Experiments ab.

## Regeln des Experiments (Auftrag)

Für diesen Branch gilt die `CLAUDE.md` mit folgenden Abweichungen:

- Aufgehoben: die Freigabe je Ausbaustufe, „abgenommene Teile nur nach Rückfrage ändern“, „keine unaufgeforderten
  Zusatzfunktionen“ und „keine externen Bild-, Modell- oder Tondateien“.
- Es bleiben: Leitprinzip Unterhaltung, historische Strenge (keine Magie, keine Anachronismen, kein Fantasy-Stil,
  auch bei fremdem Material), Bedienbarkeit auf dem iPad, flüssig und spielbar vor schön.
- Externe Dateien liegen im Repository unter `public/medien/`; zur Laufzeit wird nichts von fremden Servern geladen.
  Jede externe Datei steht mit Urheber, Quelle, Lizenz und Abrufdatum in `CREDITS.md`.
- Die Qualitätsanpassung bleibt erhalten; dazu kommt eine einfache Grafikstufe für schwächere Geräte.
- Die `CLAUDE.md` wird nicht geändert. Abweichungen und Neuerungen stehen in dieser Datei.

## Ausgangsstand

Stand von `main` zu Beginn (Commit `927d9ab`), dazu die beiden zu diesem Zeitpunkt noch nicht zusammengeführten
Pull Requests 6 (Korrekturen nach dem vierten Test) und 7 (Stufe 4a: Dorf und Interaktion).

## Neuerungen und Abweichungen

(wird je Etappe ergänzt)
