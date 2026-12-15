# Mittelalterspiel

3D-Abenteuer- und Rollenspiel für den Browser in der Stauferzeit (Einzelspieler).
Das Spiel entsteht in Ausbaustufen; die vollständige Vorgabe steht in [CLAUDE.md](CLAUDE.md).

**Stand: Stufe 1b (Grundlage und Pferd).** Ein technisches Übungsgelände, noch kein realer Ort:
Gelände mit Hügeln, Wald, Wegen, Bach mit Furten und Teich; Figur mit Ego- und Schulterperspektive;
Laufen, Sprint, Schleichen, Springen, Schwimmen, Übersteigen von Hindernissen und Stufen;
ein Pferd zum Reiten (Schritt, Trab, Galopp, Springen, Schwimmen, Aufsitzen, Absteigen, Abspringen mit Sturzrolle),
das sich ohne Reiter von selbst verhält (grasen, trinken, umsehen), mit Teststrecken; Wasser reagiert auf Figur und Pferd;
Tageslauf mit Zeitraffer, dunkle Nacht mit Fackel; Qualitätsstufen; Speichern im Browser und als Text-Code;
Diagnoseanzeige mit Baustand.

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
| Laufen (Standard, kostet auf festem Boden keine Ausdauer) | Stick unten links (fest verankert), jede Auslenkung | W A S D oder Pfeiltasten |
| Umsehen | übriges Bild wischen | Maus (vorher ins Bild klicken) |
| Sprint (kostet Ausdauer) | Taste „Sprint“ links neben „Sprung“ (ein/aus) | R (ein/aus) |
| Schleichen (geduckt) | Taste „Schleichen“ (ein/aus) | C (ein/aus) |
| Springen, Hochziehen | Taste „Sprung“ | Leertaste |
| Schwimmen | von selbst in tiefem Wasser | von selbst in tiefem Wasser |
| Fackel | Taste „Fackel“ oben rechts | F |
| Aufsitzen, Absteigen (in Bewegung: Abspringen) | Taste rechts über den Bewegungstasten (erscheint am Pferd) | E |
| Reiten: Schritt, Trab | Stick leicht, Stick voll | W, W mit Umschalt |
| Reiten: Galopp (kostet Ausdauer des Pferdes) | Taste „Galopp“ (die Sprint-Taste) | R |
| Reiten: Springen | Taste „Sprung“; niedrige Hindernisse von selbst | Leertaste |
| Perspektive wechseln | Taste „Sicht“ | V |
| Menü | Taste „Menü“ | M oder Esc |
| Diagnoseanzeige | Menü → Diagnoseanzeige | I |

Die Diagnoseanzeige zeigt Bildrate, Qualitätsstufe, Speicherstand und Fehlermeldungen.
„Fehlerbericht kopieren“ legt den Bericht in die Zwischenablage.

Der Sprint-Zustand bleibt nach kurzem Anhalten bestehen (10 Sekunden) und endet bei leerer Ausdauer;
dasselbe gilt für den Galopp des Pferdes.

In den Einstellungen lassen sich unter anderem die Dauer einer Spielstunde (Standard: 4 Minuten),
die Nachthelligkeit, Fell und Mähne des Pferdes und zum Testen das Gewicht der Ausrüstung
(ohne, leicht, schwer; wirkt vorerst nur beim Schwimmen) wählen.

### Teststrecken im Übungsgelände

| Strecke | Lage vom Startplatz aus |
| --- | --- |
| Pferd | steht rechts vorn auf dem Platz |
| Flacher Weg zum Beschleunigen, erste Furt | Weg nach Osten |
| Springbahn mit Baumstamm und Zaun | südlich neben dem Weg nach Osten |
| Hang (Reithang), zweite Furt | hinter der ersten Furt nach Süden |
| See mit tiefem Wasser | Weg nach Südwesten |
| Enger Waldpfad zum Lenken | zweigt vom Weg nach Norden links ab |
| Rundweg (gut 800 m) zum Leerreiten der Ausdauer | beginnt am Südrand des Platzes |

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
| `src/daten/` | Spielinhalte: Weltdaten, Hinweistexte, Fellfarben |
| `src/welt/` | Gelände, Hindernisse, Vegetation |
| `src/physik/` | Kollisionskörper, Bewegung der Figur |
| `src/figur/` | Figurenmodell, Körperanimation, Kamera |
| `src/pferd/` | Pferd: Modell, Bewegung, Animation, Auf- und Absitzen |
| `src/umwelt/` | Tageslauf, Himmel und Licht, Fackel, Spuren (Daten), Wasserspritzer |
| `src/eingabe/` | Tastatur, Maus, Touch |
| `src/oberflaeche/` | HUD, Menü, Hinweise |
| `src/speichern/` | Spielstand im Browser und als Text-Code |
| `src/kern/` | Qualitätssteuerung, Diagnose, Rauschen |
| `src/ton/` | Ton-Grundlage, Geräusche des Pferdes (weitere Geräusche folgen in Stufe 2) |
| `tests/` | Browsertests |
