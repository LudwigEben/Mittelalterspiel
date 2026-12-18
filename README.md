# Mittelalterspiel

3D-Abenteuer- und Rollenspiel für den Browser in der Stauferzeit (Einzelspieler).
Das Spiel entsteht in Ausbaustufen; die vollständige Vorgabe steht in [CLAUDE.md](CLAUDE.md).

**Stand: Stufe 4a (Grundlage, Pferd, Umwelt, Figurenbaukasten, Dorf und Interaktion).** Ein technisches Übungsgelände, noch kein realer Ort:
Gelände mit Hügeln, Wald, Wegen, Bach mit Furten und Teich; Figur mit Ego- und Schulterperspektive;
Laufen, Sprint, Schleichen, Springen, Schwimmen, Übersteigen von Hindernissen und Stufen;
ein Pferd zum Reiten (Schritt, Trab, Galopp, Springen, Schwimmen, Aufsitzen, Absteigen, Abspringen mit Sturzrolle),
das sich ohne Reiter von selbst verhält (grasen, trinken, umsehen); Wasser reagiert auf Figur und Pferd;
Jahreszeiten (gerafft), Wetter (Sonne, Wolken, Regen, Gewitter, Nebel, Schnee, Wind) mit Wirkung auf die Bewegung,
Schnee, Matsch und Eis, Fußspuren und Hufabdrücke, Abendrot, Sternenhimmel mit Sternschnuppen, Geräusche der Umwelt;
Figurenbaukasten vor Spielbeginn (Aussehen, Kleidung) mit drehbarer Vorschau, Inventar und Ausrüstungswahl im Menü;
Tageslauf mit Zeitraffer, dunkle Nacht mit Fackel; Qualitätsstufen; Speichern im Browser und als Text-Code;
Diagnoseanzeige mit Baustand.

## Experiment (dieser Branch)

Der Branch `experiment` ist eine eigene Fassung neben dem Hauptspiel: ein offener Versuch, das Spiel so schön,
glaubwürdig und spielbar wie möglich zu machen. Er wird nicht nach `main` zusammengeführt. Regeln, Neuerungen und
Abweichungen von der [CLAUDE.md](CLAUDE.md) stehen in [EXPERIMENT.md](EXPERIMENT.md), der Stand der Etappen in
[experiment/PLAN.md](experiment/PLAN.md), die Nachweise aller fremden Dateien in [CREDITS.md](CREDITS.md).

- Adresse: <https://ludwigeben.github.io/Mittelalterspiel/experiment/> (das Hauptspiel bleibt unter der Adresse ohne
  `experiment/`). Beide werden bei jedem Push auf `main` oder `experiment` gemeinsam veröffentlicht.
- Eigener Speicher im Browser: Experiment und Hauptspiel überschreiben sich keine Spielstände. Codes des Experiments
  beginnen mit `MAX`; ein Code des Hauptspiels (`MAS`) lässt sich im Experiment einlesen, umgekehrt nicht.
- Anders als im Hauptspiel gibt es fremde Dateien (Aufnahmen, Texturen, Modelle, Schriften, eine Melodie), alle mit
  freier Lizenz, im Repository abgelegt und im Spiel unter Menü → „Über das Spiel“ genannt. Zur Laufzeit wird nichts
  von fremden Servern geladen.

### Was neu ist

| Bereich | Inhalt |
| --- | --- |
| Klang | echte Aufnahmen für Umgebung, Schritte, Pferd, Dorf und Tiere, räumlich und nach Wetter und Tageszeit; Glocke; abends ein Choral aus der Kapelle |
| Gelände und Licht | Boden mit Fototexturen, Wege mit Fahrspuren, Nässe, Pfützen, Schnee; Tonwertabstimmung, weiche Schatten, Dunst |
| Wald und Wiese | sieben heimische Baumarten mit Rinde und Laub, Jahreszeiten, Büsche, Farn, Blumen, Pilze |
| Wasser | Wellen, Himmelsspiegelung, Fließen, Eis; Schilf, Seerosen, Fischringe, Libellen |
| Dorf | Lehmputz, Strohdächer, Rauchlöcher, Kapelle, Schmiede, Gärten, Äcker im Jahreslauf, eingerichtete Häuser, Lichtschein bei Nacht |
| Tiere | Hoftiere mit Tagesrhythmus, Hofhund, Rotwild, Hasen, Fuchs, Enten, Vögel; Fährten; streicheln und füttern |
| Figuren | Spielfigur in Kettenhemd, weißem Waffenrock und Mantel mit schwarzem Kreuz, mit Gesicht, Fingerhänden, Atmen und Blinzeln; Mantel und Rocksaum bewegen sich als Stoff in Wind, Lauf und Ritt; Pferd und Dorfbewohner mit glatter Gestalt; Kinder am Dorfplatz |
| Aufträge und Ruf | Gespräche mit Antwortauswahl, sieben Aufträge, Journal, Ruf im Dorf, Pfennige, Handel, Essen |
| Tätigkeiten | Lagerfeuer anlegen, Pferd rufen und anbinden, Angeln, Mühlespiel, Glocke läuten |
| Kodex | 60 kurze Einträge, die sich durch Entdecken freischalten, jeder mit Quellenstatus |
| Himmel und Wetter | Talnebel, Regenbogen, Mondhof, Herbstlaub, Glühwürmchen, Atemwolken, Böen |
| Oberfläche | Pergament-Anmutung, zwei freie Schriften, Symbole auf den Tasten, Fotomodus |

Zusätzliche Bedienung: Journal (Menü oder Taste J), Kodex (Menü oder Taste K), Pfiff nach dem Pferd (Taste „Pfiff“
oben rechts oder P), Antworten im Gespräch (antippen oder Tasten 1 bis 4). Alles Weitere erscheint als Taste am Ziel.

### Grafikstufen

„Automatisch“ wählt die Stufe nach der Bildrate (auf dem iPad beginnt sie mit „Niedrig“ und merkt sich die
erreichte Stufe für den nächsten Start). Von Hand: **Einfach** (ohne Texturen und Schatten, für schwache
Geräte), **Niedrig**, **Mittel**, **Hoch**. Ruckelt das Spiel, in den Einstellungen „Einfach (schwache Geräte)“ wählen.
Die Bildrate auf dem iPad ist nicht gemessen; sie lässt sich nur dort prüfen (Menü → Diagnoseanzeige).

### Prüfen auf dem iPad

1. Die Adresse des Experiments in **Safari** öffnen, **Teilen** → **Zum Home-Bildschirm** (eigenes Symbol neben dem
   Hauptspiel). Vom Home-Bildschirm starten, einmal ins Bild tippen (danach läuft der Ton).
2. „Neues Spiel“, Figur zusammenstellen, starten. Menü → **Diagnoseanzeige**: Bildrate und Grafikstufe ablesen.
3. Startplatz: Boden, Licht und Schatten ansehen; das Pferd steht rechts vorn (aufsitzen, reiten, absteigen,
   weggehen und pfeifen).
4. Weg nach Norden: Wald, Unterwuchs, am Waldrand Rotwild (schleichend kommt man näher heran).
5. Weg nach Südwesten: Teich mit Schilf und Enten. Am Ende des Teichwegs liegt eine Angel: aufheben, am Ufer angeln.
6. Dorf im Süden (dem Weg folgen oder Einstellungen → „Zum Dorf“): den Schmied ansprechen und den Auftrag „Holz für
   die Esse“ annehmen; Journal und Kodex öffnen; mit Berthold am Feuer Mühle spielen; am Portal der Kapelle die
   Glocke läuten; die Weide am Nordwestrand des Dorfs besuchen.
7. Zeit und Wetter: Menü → „Rasten und warten“ bis zum Abend (Abendrot; um 18 Uhr Glocke und Gesang an der
   Kapelle) und bis zur Nacht (Sterne, Lichtschein der Häuser). Einstellungen → „Wetter (zum Testen)“ und „Zur
   nächsten Jahreszeit“ zeigen Regen, Nebel, Schnee, Herbst und Winter.
8. Lagerfeuer: ein Holzscheit aufheben, im Inventar „Feuer anlegen“.
9. Ton: Lautstärke sowie die Regler „Umgebung“ und „Musik“ in den Einstellungen.
10. Fehler: Diagnoseanzeige → „Fehlerbericht kopieren“ und den Text weitergeben.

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
| Aktion (aufheben, setzen, Tür öffnen, ansprechen …) | Taste über den Bewegungstasten, erscheint am Ziel | E |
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
die Nachthelligkeit sowie Fell und Mähne des Pferdes wählen. Zum Testen gibt es dort zwei Schalter:
„Wetter (zum Testen)“ hält eine Wetterlage fest, „Zur nächsten Jahreszeit“ spult im Zeitraffer vor.
Der Umschalter „Kamera folgt der Blickrichtung“ lässt die Kamera hinter die Figur schwenken (Standard aus).

Südlich des Übungsplatzes liegt ein erfundener Weiler (dem Weg folgen oder in den Einstellungen „Zum Dorf“):
Häuser zum Betreten, Gegenstände zum Aufheben, Sitze, Türen, Truhen, Fensterläden, Bett, Treppe, Leiter,
Brunnen, Feuerstellen und Dorfbewohner zum Ansprechen. Aufgehobene Gegenstände stehen im Inventar und
lassen sich dort wieder ablegen.

„Neues Spiel“ öffnet den Figurenbaukasten (Aussehen mit sechs Feinreglern für das Gesicht und Kleidung, Vorschau mit
dem Finger drehbar). Ohne eigene Wahl beginnt die Figur in der Standardausstattung: Kettenhemd, weißer Waffenrock
und weißer Mantel mit schwarzem Kreuz, Übungsschwert.
Im Menü steht „Inventar und Ausrüstung“: Kleidung, Rüstung und Waffen mit Gewicht; in dieser Stufe frei wählbar.
Das Gewicht wirkt vorerst nur beim Schwimmen der Figur zu Fuß.

Oben links stehen Tag und Uhrzeit, darunter Jahreszeit, Wetter und der Zustand der Figur (durchnässt, friert, Hitze).
Eine Jahreszeit dauert vorläufig 8 Spielstunden (32 Minuten bei Standardtempo).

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
npm test         # alle Browsertests (Headless-Chromium über Playwright; baut vorher selbst)
```

Technik: Vite, three.js, cannon-es. Im Hauptspiel gibt es keine externen Bild-, Modell- oder Tondateien;
im Experiment liegen sie unter `public/medien/` und sind in `quellen/nachweise/` nachgewiesen (`npm run nachweise`
schreibt daraus `CREDITS.md`). Neue Funktionen des Experiments sind Erweiterungen unter `src/erweiterungen/`,
ihre Stellschrauben stehen unter `src/config/`; Bildschirmaufnahmen erzeugt `werkzeuge/aufnahmen.mjs`.

| Ordner | Inhalt |
| --- | --- |
| `src/config.js` | alle Stellschrauben (Gangarten, Ausdauer, Untergründe, Wasser, Schrittmaße, Tageslänge, Nacht, Qualitätsstufen …) |
| `src/daten/` | Spielinhalte: Weltdaten, Hinweistexte, Fellfarben, Aussehen der Figur, Kleidung, Rüstung und Waffen |
| `src/welt/` | Gelände, Hindernisse, Vegetation |
| `src/physik/` | Kollisionskörper, Bewegung der Figur |
| `src/figur/` | Figurenmodell (Aussehen, Kleidung, Ausrüstung), Körperanimation, Kamera |
| `src/inventar/` | Inventar: Getragenes, Gewicht, Wärme- und Regenschutz, Schutzwert |
| `src/pferd/` | Pferd: Modell, Bewegung, Animation, Verhalten ohne Reiter, Auf- und Absitzen, Abspringen |
| `src/umwelt/` | Tageslauf, Jahreslauf, Wetter, Himmel und Licht, Niederschlag, Wirkung auf die Bewegung, Jahreszeiten an Boden und Pflanzen, Spuren, Fackel, Wasserringe und Spritzer |
| `src/eingabe/` | Tastatur, Maus, Touch |
| `src/oberflaeche/` | HUD, Menü, Hinweise, Figurenbaukasten |
| `src/speichern/` | Spielstand im Browser und als Text-Code |
| `src/kern/` | Qualitätssteuerung, Diagnose, Rauschen |
| `src/ton/` | Ton-Grundlage, Geräusche des Pferdes und der Umwelt (Schritte, Wind, Regen, Donner, Wasser, Vögel) |
| `tests/` | Browsertests |
