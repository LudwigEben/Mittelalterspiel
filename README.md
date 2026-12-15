# Mittelalterspiel

3D-Abenteuer- und Rollenspiel für den Browser in der Stauferzeit (Einzelspieler).
Das Spiel entsteht in Ausbaustufen; die vollständige Vorgabe steht in [CLAUDE.md](CLAUDE.md).

**Stand: Stufe 1 (Grundlage).** Ein technisches Übungsgelände, noch kein realer Ort:
Gelände mit Hügeln, Wald, Wegen, Bach mit Furt und Teich; Figur mit Ego- und Schulterperspektive;
Gehen, Laufen, Sprint, Schleichen, Springen, Schwimmen, Übersteigen von Hindernissen und Stufen;
Tageslauf mit Zeitraffer, dunkle Nacht mit Fackel; Qualitätsstufen; Speichern im Browser und als Text-Code;
Diagnoseanzeige.

## Spielen

Nach der Veröffentlichung: <https://ludwigeben.github.io/Mittelalterspiel/>

### GitHub Pages einschalten (einmalig)

1. Auf GitHub im Repository **Settings** öffnen, links **Pages** wählen.
2. Unter **Build and deployment** bei **Source** den Eintrag **GitHub Actions** auswählen.
3. Den Pull Request der Stufe zusammenführen (**Merge pull request**). Danach baut und veröffentlicht
   der Ablauf „Veröffentlichung auf GitHub Pages“ das Spiel von selbst (Reiter **Actions**, etwa zwei Minuten).

Falls der Ablauf lief, bevor Pages eingeschaltet war: im Reiter **Actions** den Ablauf öffnen und **Re-run all jobs** wählen.

### Auf dem iPad öffnen

1. Die Adresse oben in **Safari** öffnen.
2. **Teilen** → **Zum Home-Bildschirm**. Vom Home-Bildschirm gestartet läuft das Spiel im Vollbild.
3. Der Ton startet nach der ersten Berührung.

Safari kann Browserdaten löschen. Sichern Sie deshalb gelegentlich den Spielstand-Code
(Menü → „Spielstand-Code sichern oder einlesen“), zum Beispiel in den Notizen.

## Steuerung

| Aktion | iPad / Touch | Tastatur und Maus |
| --- | --- | --- |
| Gehen | linke Bildhälfte ziehen | W A S D oder Pfeiltasten |
| Umsehen | rechte Bildhälfte wischen | Maus (vorher ins Bild klicken) |
| Laufen (kostet auf festem Boden keine Ausdauer) | Taste „Laufen“ (ein/aus) | Umschalt halten |
| Sprint (kostet Ausdauer) | Taste „Sprint“ über „Laufen“ (ein/aus, fällt beim Anhalten ab) | R (ein/aus) |
| Schleichen (geduckt) | Taste „Schleichen“ (ein/aus) | C (ein/aus) |
| Springen, Hochziehen | Taste „Sprung“ | Leertaste |
| Schwimmen | von selbst in tiefem Wasser | von selbst in tiefem Wasser |
| Fackel | Taste „Fackel“ oben rechts | F |
| Perspektive wechseln | Taste „Sicht“ | V |
| Menü | Taste „Menü“ | M oder Esc |
| Diagnoseanzeige | Menü → Diagnoseanzeige | I |

Die Diagnoseanzeige zeigt Bildrate, Qualitätsstufe, Speicherstand und Fehlermeldungen.
„Fehlerbericht kopieren“ legt den Bericht in die Zwischenablage.

In den Einstellungen lassen sich unter anderem die Dauer einer Spielstunde (Standard: 4 Minuten),
die Nachthelligkeit und zum Testen das Gewicht der Ausrüstung (ohne, leicht, schwer) wählen.

## Entwicklung

```bash
npm install
npm run dev      # Entwicklungsserver
npm run build    # statische Seite nach dist/
npm test         # Browsertest (Headless-Chromium über Playwright, vorher bauen)
```

Technik: Vite, three.js, cannon-es. Keine externen Bild-, Modell- oder Tondateien;
alles entsteht aus Geometrie, Shadern und Web-Audio.

| Ordner | Inhalt |
| --- | --- |
| `src/config.js` | alle Stellschrauben (Gangarten, Ausdauer, Untergründe, Wasser, Schrittmaße, Tageslänge, Nacht, Qualitätsstufen …) |
| `src/daten/` | Spielinhalte: Weltdaten, Hinweistexte |
| `src/welt/` | Gelände, Hindernisse, Vegetation |
| `src/physik/` | Kollisionskörper, Bewegung der Figur |
| `src/figur/` | Figurenmodell, Beinanimation, Kamera |
| `src/umwelt/` | Tageslauf, Himmel und Licht, Fackel |
| `src/eingabe/` | Tastatur, Maus, Touch |
| `src/oberflaeche/` | HUD, Menü, Hinweise |
| `src/speichern/` | Spielstand im Browser und als Text-Code |
| `src/kern/` | Qualitätssteuerung, Diagnose, Rauschen |
| `src/ton/` | Ton-Grundlage (Geräusche folgen in Stufe 2) |
| `tests/` | Browsertests |
