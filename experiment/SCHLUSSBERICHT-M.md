# Schlussbericht des Weiterbaus (Etappen M0 bis M10)

Stand 18.12.2026, Zweig `experiment`, Version 0.14.0. Veröffentlicht unter
https://ludwigeben.github.io/Mittelalterspiel/experiment/ (automatisch nach jedem Hochladen).

## Stand je Etappe

| Etappe | Version | Was jetzt geht |
| --- | --- | --- |
| M0 Vorbereitung | – | Ausgangsstand geprüft (21 Testläufe grün), Auftrag abgelegt, Plan ergänzt |
| M1 Bedienung | 0.5.0 | Tasche, Gegenstände in der Hand, Aktionsknopf mit Auswahlleiste, Handschlag und Umarmen, Zoom, figurbezogene Steuerung, Bedienungsfehler der Gegenprüfung behoben |
| M2 Robustheit | 0.6.0 | Grafik und Ton nach App-Wechsel, Ton trotz Stummschalter, Tipp zum Home-Bildschirm, ruhigere Grafik-Automatik, Ladeanzeige |
| M3 Fehler | 0.7.0 | Rock und Mantel bewegen sich mit, Greifen mit drei Handformen, Pferd am Zügel führen, Kinder ansprechen, Tiere schieben sich |
| M4 Licht und Übergänge | 0.8.0 | weiches Feuerlicht, Bachbett aus Kies, Bäume und Gras blenden zur Ferne weich über, runde Ufer |
| M5 Tätigkeiten | 0.9.0 | Lagerfeuer in Handgriffen, Schnee taut ums Feuer, Trinken am Ufer, Brunnen mit Kurbel, drei Wachhunde |
| M6 Häuser und Gasthof | 0.10.0 | alle zehn Gebäude begehbar und eingerichtet, romanische Kirche, Äcker im Jahreslauf, Gasthaus mit Feiern |
| M7 Geld und Ruf | 0.11.0 | Preise, Geldbeutel, Ruf von −10 bis +10 mit Folgen im Dorf, zwei Räuberlager, Wachposten |
| M8 Alltag | 0.12.0 | Tagesablauf aller Bewohner, Feuer nur abends und im Winter, Herde mit Gatter, Andacht nach dem Läuten, Kinderspiele, Bogenschießen, Störche, Katze, Blasebalg |
| M9 Dichter Wald | 0.13.0 | sechs Dickichte, Freihacken mit der Axt, Nachwachsen, Rotwild und Rehe in der Deckung |
| M10 Abschluss | 0.14.0 | Kodex „Die Axt“, Quellenstatus ehrlich, Unterlagen auf dem Endstand, vollständiger Testlauf (alle 30 Läufe, 1069 von 1069 Prüfungen) |

Einzelheiten je Etappe: `experiment/etappen/M<Nr>-<Name>.md`.

## Offene Mängel

- **iPad**: Auf dem Gerät ist nichts geprüft, vor allem nicht die Bildrate (Dorf mit acht Bewohnern, Gastraum,
  Räuberlager, Dickichte), die Mehrfachberührung, das Wiederherstellen nach einem App-Wechsel und die Startzeit.
- **Leistung**: Das Gelände ist ein einziges Netz, das Pferd braucht in jeder Entfernung 29 Zeichenaufrufe; ein
  Leistungsvergleich an den Orten im Dorf fehlt.
- **Bild**: Schaf, Schwein und Hund sind einfache Formen (laut Auftrag später); Mantel und Hand sind vereinfacht;
  Feuerlicht wirft keine Schatten; die Sträucher der Dickichte wirken von oben dünn.
- **Spiel**: Tiere und Räuber finden um große Hindernisse keinen Weg; Bewohner klettern keine Leitern und ihr Zustand
  wird nicht gespeichert; Kinder haben keinen Tagesplan; kein Würfelspiel; keine Jagd, keine Strafen, kein Aufgebot
  (laut Auftrag später).
- **Quellen**: 50 von 81 Kodex-Einträgen sind „ungeprüft“, weil sich die Fundstellen in dieser Sitzung nicht öffnen
  ließen (Rechner zur Freigabe: `experiment/etappen/M10-abschluss.md`).

Die vollständige Liste steht in `EXPERIMENT.md` unter „Stand nach den Etappen M0 bis M10“.

## Entscheidungen, die Sie ändern können

- Ruf: Stufen und Schwellen (−8 verhasst bis +8 hochgeachtet), Wegzoll 2 bzw. 4 Pfennige, Räuber verfolgen erst ab
  „geachtet“ (`src/config/auftraege.js`, `src/config/raeuber.js`).
- Preise sind Spielwerte, viel niedriger als damals (`src/daten/preise.js`).
- Tagesablauf: Uhrzeiten der Pläne (`src/daten/alltag.js`), Dorffeuer 18:30 bis 7 Uhr und im Winter ganztags,
  Andacht 0,6 Spielstunden (`src/config/alltag.js`); Konrad ist der Hirte; Mühle mit Berthold nur abends am Feuer.
- Minispiele: nur das Bogenschießen (1 Pfennig, bis 5 Pfennige Preis); das Würfelspiel ist nicht gebaut.
- Dickicht: vier Hiebe je Strauch, 7 Ausdauer je Hieb, ein Holzscheit je Strauch, Nachwachsen nach 32 Spielstunden
  (`src/config/dickicht.js`); Holunder statt Weißdorn (vorhandenes Strauchbild); Rehe ohne Geweih.
- Quellenstatus: „gesichert“ nur bei einer gelesenen Fundstelle; Suchauszüge allein ergeben „ungeprüft“.

## Lizenzhinweise

Alle externen Dateien liegen unter `public/medien/`, zur Laufzeit wird nichts von fremden Servern geladen; jede Datei
hat einen Nachweis (`CREDITS.md`, Seite „Über das Spiel“). Seit dem Abschluss Z sind keine Dateien hinzugekommen.

**CC BY-SA 3.0** (38 Tondateien): Wildfire Games, aus dem Spiel 0 A.D. (https://www.wildfiregames.com/). Donner,
Hufschlag, Hühner, Regen, Rind, Schaf, Schnauben, Schritte auf Kies, Laub und Sand, Schwein, Wiehern, Wind; alle
bearbeitet (geschnitten, Lautheit angeglichen, in MP3 umgewandelt). Die bearbeiteten Fassungen stehen ebenfalls unter
CC BY-SA 3.0 und dürfen nur unter dieser Lizenz weitergegeben werden (Weitergabe unter gleichen Bedingungen). Die
Dateinamen stehen in `experiment/etappen/M10-abschluss.md`.

Übrige Dateien: CC0 1.0, CC BY 4.0 (Namensnennung, etwa Skelett und Bewegungen des Fuchses), CC BY 3.0 (Farn im
Pflanzenbild), SIL Open Font License 1.1 (Schriften Vollkorn und Uncial Antiqua), eigenes Werk, gemeinfrei.

## Fable-Bedarf

Keiner. Kein Auslöser aus Abschnitt 5 des Auftrags wurde erreicht; eine Datei `FABLE-BEDARF.md` gibt es nicht.

## Was Sie tun können

1. Auf dem iPad die Seite öffnen und die Prüfschritte der Zwischenberichte durchgehen; den Fehlerbericht
   (Diagnose, „Kopieren“) mit der Zeile „Start (s)“ schicken.
2. Wenn die Kodex-Fundstellen geprüft werden sollen: die Rechner aus `experiment/etappen/M10-abschluss.md` in den
   Netzeinstellungen der Umgebung freigeben und eine neue Sitzung damit beauftragen.
3. Der Entwurf Nr. 9 bleibt offen; `main` ist unverändert.
