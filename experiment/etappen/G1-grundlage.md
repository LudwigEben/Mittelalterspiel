# G1 Grundlage

**Neu**
- Erweiterungs-Schnittstelle: jede Funktion als eigene Datei unter `src/erweiterungen/`, mit Einhängepunkten für
  Simulationsschritt, Bild, Grafikstufe, Spielstand und Aktionen; Ereignisbus; eigene Interaktionsarten und Ziele;
  eigene Menüseiten, Menüpunkte und Einstellungen; Konfigurationsfragmente unter `src/config/`.
  Beschreibung: `experiment/notizen/erweiterungen.md`.
- Medien-Verwaltung (`src/kern/medien.js`): externe Dateien unter `public/medien/`, Laden über den eigenen Pfad,
  Ladeanzeige auf dem Startbildschirm. Nachweise in `quellen/nachweise/`, daraus `CREDITS.md` und die Seite
  „Über das Spiel“ (`npm run nachweise`; der Testlauf prüft die Vollständigkeit).
- Grafikstufe „einfach“ unter „niedrig“: keine Texturen, keine Schatten, Auflösung ×0,85, kleinste Sichtweite und
  Mengen. Die automatische Anpassung stuft bis dorthin ab.
- Fotomodus (Menü): blendet die Oberfläche aus, das Spiel läuft weiter.
- Diagnoseanzeige: zusätzlich Texturen und Geometrien im Speicher, Zustand der Medien, Fassung „Experiment“.
- Testläufer `tests/alle.mjs` (`npm test`): Nachweis-Prüfung, dann alle `stufe*.mjs` und `x-*.mjs`.

**Abweichungen von der CLAUDE.md**
- Konfiguration: zusätzlich zu `src/config.js` Fragmente unter `src/config/` (bleibt ein zentrales `CONFIG`).
- Externe Dateien sind erlaubt (Auftrag des Experiments).

**Leistung**: keine messbaren Kosten (ein leerer Durchlauf über die Erweiterungen je Schritt und Bild).

**Ungetestet**: Fotomodus und Ladeanzeige auf dem iPad.
