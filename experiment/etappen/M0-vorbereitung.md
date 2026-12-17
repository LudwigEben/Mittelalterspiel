# M0 Vorbereitung

**Gebaut** (nur Unterlagen, kein Spielcode)
- Der Auftrag vom 17.12.2026 liegt wörtlich unter `experiment/auftraege/M-auftrag.md` (bleibt so bei einer
  Kontextverkürzung erhalten).
- `EXPERIMENT.md`: Der Branch `experiment` ist die Hauptlinie des Spiels, Weiterbau seit 17.12.2026 mit Opus 5.5;
  Regeln des Weiterbaus (Festlegungen des Auftraggebers, aufgehobene Regeln der `CLAUDE.md`, Leitsatz, Versionsnummer je
  Etappe, Leitplanken) und der Abschnitt „Modellwechsel“ wörtlich aus dem Auftrag (Abschnitt 5).
- `experiment/PLAN.md`: Etappen M0 bis M10 mit Stand; der Satz, das Experiment sei beendet, ist entfernt. Die
  Leitplanken bleiben.

**Zweck im Spiel**: keiner unmittelbar; die Unterlagen halten Auftrag, Regeln und Stand fest, damit jede Etappe
nachvollziehbar bleibt.

**Ausgangsstand**
- Commit `14e147a` (letzter Code-Stand `3052d52`), Branch `experiment`.
- `npm test` (baut, prüft die Nachweise, 20 Testdateien): **alle 21 Läufe bestanden**, 833 Einzelprüfungen ohne
  Fehler, Dauer 41 Minuten im Testbrowser (Chromium von Playwright, in der Sitzung vorinstalliert).
- Abhängigkeiten mit `npm ci` eingerichtet; kein neues Paket.

**Entscheidungen**
- Der vollständige Testlauf dauert gut 40 Minuten. Während der Arbeit laufen gezielt die betroffenen Testdateien;
  am Ende jeder Etappe läuft `npm test` vollständig.
- `CLAUDE.md` bleibt unverändert; Abweichungen stehen in `EXPERIMENT.md`.

**Ungeprüft**: nichts (keine Änderung am Spiel).
