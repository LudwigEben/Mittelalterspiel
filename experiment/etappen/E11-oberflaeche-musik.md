# E11 Oberfläche und Musik

**Gestaltung** (`src/oberflaeche/stil.css`, CSS der Erweiterungen; alle Kennungen und das Verhalten unverändert)
- Menüs, Startbildschirm mit Ladebalken (`#start-balken`, neu), Einstellungen, Inventar, Journal, Kodex, „Über das
  Spiel“, Wahlseite des Baukastens, Zeitraffer und Mühlebrett als Pergamentblatt: Papierton mit feiner Körnung und
  Flecken (zwei SVG-Rauschkacheln als Daten-Adresse), Tinte, rote Auszeichnung der Überschriften und Hauptknöpfe,
  blaues Absatzzeichen vor Abschnitten, doppelte Linie als Rahmen. Kein Ornament, keine Fantasy-Anmutung.
- Schriften als Dateien (`public/medien/schrift/`, Nachweise `quellen/nachweise/schrift.json`): Vollkorn (Text) und
  Uncial Antiqua (Überschriften, Initialen), SIL OFL 1.1 aus `@fontsource/…` 5.3.1; Systemschrift als Rückfall.
- Hauptmenü auf dem Tablet zweispaltig (14 Punkte ohne Rollen). Meldungen, Ziel, Kurzhinweis, Diagnose und Fotomodus
  bleiben dunkel und halbdurchsichtig; Sprechblase und Antworten im Gespräch sind helle Pergamentstreifen.
- Lesbarkeit (im Test auf 1024×768 und 820×1180 gemessen): Fließtext 17 px, kleinste Schrift 13,5 px, Kontrast
  mindestens 6,3 : 1, Knöpfe mindestens 40 px hoch (meist 46), keine Tafel ragt aus dem Bild.

**Bedienelemente** (`src/oberflaeche/symbole.js`, Erweiterung `anzeigen`, `src/config/anzeigen.js`)
- Zehn gezeichnete Symbole (Fackel, Auge, Buch, Ruf, Sattel, Hand, Sprung, Schleichen, Sprint, Hufeisen im Sattel) als
  SVG-Masken über der Beschriftung (ohne Masken bleibt der Text). Bei der Berührung leuchtet der Knopf 0,19 s auf;
  Größe und Lage von Stick und Tasten unverändert (im Test nachgemessen), ausgelöst wird weiter bei `pointerdown`.
- Uhr 14,5 px, Wetterzeile 13 px, Ausdauerbalken 6 px. Neue Einstellung „Anzeigen ausblenden, wenn nichts zu tun
  ist“ (Standard aus): Nach 4 s ohne Anlass verschwinden Uhr, Wetter und volle Balken, die Knöpfe treten zurück
  (bleiben bedienbar); Ausdauerverbrauch, Warnung, Meldung, Zeitraffer, Knopfdruck, Taste oder Antippen holen sie
  zurück. Aktions- und Pferdetaste, Ziel und Meldungen bleiben immer sichtbar. Kurzhinweis hochkant schmaler.

**Musik** (Erweiterung `musik`, `src/ton/gesang.js`, `src/daten/musik.js`, `src/config/musik.js`)
- Eine einzige Melodie: die Antiphon „Salve Regina“ (227 Töne, 27 Atembögen, knapp zwei Minuten). Am Abend (Fenster
  18:00 bis 18:45, einmal je Tag, 4 s nach dem Läuten) singt sie eine einzelne Männerstimme in der Kapelle; zu hören
  bis 70 m, räumlich, durch die Mauer gedämpft (Tiefpass 1700 Hz). Sonst Stille. Regler „Musik“ und Schalter „Musik
  aus“ in den Einstellungen; Zeitraffer und Ausschalten brechen ab.
- Fundstelle: `github.com/eRgo35/graduale-romanum`, Commit `0d310f83e7dd9eddef34d4f7040a1d958d5b7cf1`, CC0 1.0
  (GregoBase 2715, Umschrift Andrew Hinkley, nach Liber Usualis 1961); beide Dateien byteweise mit dem Commit
  verglichen, erste Zeile von Hand gegen die gabc-Notation gelesen. `werkzeuge/musik/ly-zu-daten.mjs` erzeugt die
  Datendatei, der Test vergleicht sie mit der Quelle. Einzelheiten: `quellen/musik/LIESMICH.md`.
- Die Stimme rechnet das Spiel selbst (Obertonreihe, vier Formanten, gebundene Übergänge, kurzer Nachhall), je
  Atembogen 10 bis 60 ms (in Node gemessen), nur in Hörweite. Probe: −18 dB im Mittel, Spitze −8 dB; Spektrogramm
  angesehen (Teiltöne, Atempausen, Ausklang).

**Weggelassen:** Musik auf dem Startbildschirm und der Spielmann am Feuer (keine weltliche Melodie der Zeit mit
klarer Lizenz erreichbar; nichts aus dem Gedächtnis); das Kyrie XI der Quelle (Fassung laut Dateikopf 14. bis
16. Jahrhundert); ein Kodex-Eintrag zum Gesang (der Kodex ist mit 60 Einträgen an der geprüften Obergrenze).
**Ungeprüft:** das Alter der Melodie in dieser Fassung und ob sie um 1180 abends in einer Dorfkapelle erklang; die
Stimme singt ohne Text und eine Oktave unter der Notation. **Ungetestet:** der Höreindruck der Stimme (nur gemessen),
Schriften, Masken und Abtastrate 22 050 Hz auf dem iPad selbst.

**Externe Dateien:** vier Schriftdateien (98 kB) mit zwei Lizenztexten, `public/medien/musik/salve-regina.gabc`
(1 kB). **Leistung:** Szene unverändert (Zeichenaufrufe, Dreiecke, Texturen); die Oberfläche braucht keine
Bilddateien. **Tests:** `tests/x-oberflaeche.mjs` (21 Prüfungen); keine vorhandene Prüfung angepasst.
