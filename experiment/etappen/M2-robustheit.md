# M2 Robustheit auf dem iPad

Alle Befunde dieser Etappe stammen aus Code und Messung in Chromium, nicht vom Gerät. Die Abhilfen sind so gebaut, dass
sie auch ohne Gerätetest nichts verschlechtern. **Alles hier ist auf dem iPad ungeprüft.**

**Gebaut** (Version 0.6.0)
- **Verlorener Grafikkontext** (`main.js`): Verliert das Gerät die Grafik (App-Wechsel, Sperre), ruht das Spiel und
  sichert den Stand. Kehrt sie zurück, läuft es weiter; three.js legt Netze, Texturen und Schattenkarten von selbst neu
  an, und die einmal gezeichneten Bilder der fernen Bäume werden neu gezeichnet (Ereignis `grafik`, `wald.js`). Kehrt
  sie bei sichtbarer Seite 4 Sekunden lang nicht zurück, erscheint statt eines stehenden Bildes die Tafel „Grafik
  angehalten“ mit „Neu laden“; kommt sie doch noch, verschwindet die Tafel.
- **Ton nach Unterbrechung** (`ton/ton.js`): Ein angehaltener („suspended“) oder unterbrochener („interrupted“: Anruf,
  Sperre, App-Wechsel) Ton wird bei der Rückkehr in die Seite (sichtbar, `pageshow`, Fokus) und bei der nächsten
  Berührung wieder gestartet.
- **Stummschalter**: In Safari ist Web-Audio stumm, solange das iPad stumm geschaltet ist. Abhilfe: Das Spiel meldet
  eine Wiedergabe-Sitzung an (`navigator.audioSession.type = 'playback'`, Safari ab iPadOS 16.4); der Ton spielt dann
  wie bei Musik- und Spiele-Apps auch stumm geschaltet, leiser oder aus über die eigenen Regler. Ältere Systeme kennen
  das nicht; dort steht in den Einstellungen unter „Ton aus“ ein Hinweis auf den Stummschalter.
- **Home-Bildschirm**: Der Tipp auf dem Startbildschirm sagt, dass das Spiel vom Home-Bildschirm einen eigenen, leeren
  Speicher hat und ein in Safari begonnener Stand nur über den Spielstand-Code hinüberkommt (mit den Schritten).
- **Automatik der Grafikstufe** (`kern/qualitaet.js`, `config.js`):
  - Berührungsgeräte ohne gemerkte Stufe beginnen auf „mittel“ (vorher „niedrig“) und stufen sich bei flüssigem Lauf
    bis „hoch“ hoch.
  - Abgestuft wird erst nach zwei schlechten Messfenstern in Folge (je 3 s); ein einzelner Ruckler, etwa beim Übersetzen
    neuer Shader nach einem Wechsel, stuft ein schnelles Gerät nicht mehr herunter. Nach einem Wechsel ruht die Messung
    6 s (vorher 3 s), nach Spielbeginn 12 s. Sofort abgestuft wird nur bei fünf Bildern in Folge über 0,6 s (vorher
    drei über 0,5 s). Eine abgestufte Stufe wird 90 s lang nicht wieder versucht (vorher 180 s).
  - Stromsparmodus: Safari drosselt dort auf 30 Bilder je Sekunde. Das Ziel auf Berührungsgeräten ist 30; die Automatik
    stuft dann weder ab noch hoch und bleibt, wo sie ist.
  - Kantenglättung auf „einfach“ und „niedrig“: Echte Kantenglättung (MSAA) lässt sich nur beim Anlegen der Grafik
    wählen und gälte dann für alle Stufen, auch für „hoch“ mit doppelter Auflösung; sie bleibt deshalb auf Bildschirmen
    mit doppelter Pixeldichte aus (wie bisher). Stattdessen zeichnet „niedrig“ dort mit 1,25-facher statt einfacher
    Auflösung, damit die Kanten weniger grob wirken. „einfach“ bleibt bei 0,85 (für schwache Geräte).
- **Kleineres**:
  - Sprechblase und Auswahlfeld der Gespräche halten den Sicherheitsabstand (Safe-Area) an allen Rändern ein
    (`ui.sicherRand()` liest die Werte aus dem CSS).
  - Die Breite der Menüseiten hängt nicht mehr an `:has()` (Safari erst ab 15.4), sondern an einem Merkmal der Tafel.
  - Pergament: Körnung und Flecken sind kleine, einmal beim Start gezeichnete Bildkacheln (`oberflaeche/pergament.js`)
    statt eines SVG-Rauschfilters, den Safari beim Rollen immer wieder berechnete. Das Aussehen ist dasselbe.
- **Startzeit**:
  - Eine Ladeanzeige steht schon im Seitenquelltext (`index.html`): Titel, „Das Spiel wird geladen …“ und ein laufender
    Balken, solange das Programm geladen wird (vorher ein leeres Bild).
  - Danach zeigt der Startbildschirm den Fortschritt des Aufbaus in Abschnitten (Gelände, Dorf, Figur und Pferd, Tiere
    und Dorfleben, Grafik) mit Prozent; zwischen den Abschnitten kommt der Browser kurz zum Zeichnen.
  - Das erste Bild wird noch unter der Ladeanzeige gezeichnet (dabei übersetzt das Gerät die Shader); erst danach
    erscheinen die Startknöpfe, die vorher so lange eingefroren dastanden.
  - Kürzer: Der Abstand zu Wegen und Bächen wird beim Aufbau des Geländes etwa siebenmal schneller berechnet (gleiches
    Ergebnis, im Test verglichen); `Math.hypot` ist überall durch eine schnelle Wurzel ersetzt (`kern/mathe.js`).
  - Der Fehlerbericht (Diagnose → „Kopieren“) enthält die Startzeiten je Abschnitt („Start (s): …“), damit sie sich
    auf dem iPad messen lassen.
- **Speicherabfall**: Gemessen (Stichproben der Speicherzuteilung in Chromium, 400 Bilder im Dorf, gehend): etwa 0,5 KB
  je Bild, also unerheblich; `Math.hypot` erzeugt dabei keinen Müll, ist in Safari aber ein langsamer Aufruf und deshalb
  ersetzt. Der Rest stammt aus three.js selbst (Zwischenspeicher der Uniformen); daran wurde nichts geändert.

**Zweck im Spiel**
- Grafikkontext: Nach einem App-Wechsel geht es dort weiter, wo man war; schlimmstenfalls sagt eine Tafel, was los ist.
- Ton: Nach einem Anruf oder der Sperre ist der Ton wieder da, ohne neu zu laden; und er ist auch bei stumm geschaltetem
  iPad zu hören.
- Tipp zum Home-Bildschirm: Niemand verliert seinen Stand beim Wechsel von Safari zum Home-Bildschirm.
- Automatik: Ein schnelles iPad zeigt die schönste Stufe, ohne dass man sie wählen muss.
- Kleineres: Nichts liegt unter der Kamerakerbe oder dem Rand, Menüs sind auch auf älteren iPads breit genug, Tafeln
  rollen flüssig.
- Startzeit: Man sieht vom ersten Augenblick an, dass das Spiel lädt und wie weit es ist.

**Entscheidungen** (änderbar)
- Wiedergabe-Sitzung „playback“: Der Ton spielt trotz Stummschalter. Mögliche Nebenwirkung (ungeprüft): Musik einer
  anderen App kann pausieren, sobald das Spiel Ton abspielt. Umkehrbar über `CONFIG.ton.sitzung` (`'ambient'` mischt
  sich mit anderer Musik und folgt dem Stummschalter; leer = Verhalten des Browsers).
- Keine echte Kantenglättung (siehe oben); stattdessen feinere Auflösung auf „niedrig“ (`pixelRetina` in `config.js`).
- Startstufe auf Berührungsgeräten „mittel“ (`CONFIG.qualitaet.startTablet`).
- Shader werden nicht vorab für die ganze Szene übersetzt: Das verlängerte den Start im Testbrowser (es übersetzt
  auch alles, was noch nicht zu sehen ist; erstes Bild nach 2,8 statt 2,1 s).
- Die Tafel „Grafik angehalten“ erscheint erst nach 4 s bei sichtbarer Seite (`CONFIG.grafikKontext.meldungNachMs`),
  weil Safari die Grafik nach der Rückkehr oft von selbst wiederherstellt.

**Messung im Testbrowser** (Chromium mit Software-Grafik; kein Leistungsnachweis für das iPad)
- Seitenaufruf bis antippbarer Startknopf: 8,2 bis 9,1 s (vorher 9,8 bis 10,4 s, je drei Läufe). Aufbau der Welt bis
  zum ersten Bild: etwa 1,9 bis 2,1 s; der Rest ist das langsame Zeichnen der Software-Grafik (ein Bild etwa 0,4 s).
- Abschnitte (Sekunden): Programm 0,1 · Gelände und Wald +0,5 (vorher +0,8) · Dorf +0,1 · Figur, Pferd, Umwelt +0,1 ·
  Erweiterungen +0,2 · erstes Bild +1,0 (Shader).

**Tests**: neue Datei `tests/x-robustheit.mjs` (31 Prüfungen, Computer und Berührungsgerät mit doppelter Pixeldichte):
Grafikkontext verloren und zurück (über `WEBGL_lose_context`; Ruhe, Sicherung, Weiterlauf, neu gezeichnete ferne Bäume,
Tafel „Neu laden“), Ton „suspended“ und nachgestellt „interrupted“, Wiedergabe-Sitzung (nachgestellt, Chromium kennt
sie nicht), Hinweise, Automatik mit künstlichen Bildraten (Ruhe nach Wechsel, ein und zwei schlechte Fenster, Ruckler,
Hochstufen, sehr langsame Bilder, 30 Bilder im Stromsparmodus, Pixeldichte), Safe-Area (künstliche Ränder), Menübreiten,
Pergament, Ladeanzeige mit Abschnitten, Startzeiten, kein `Math.hypot` und kein `:has()` im Quelltext. Angepasst:
`x-oberflaeche` (Pergament ist jetzt eine PNG-Kachel statt SVG). Vollständiger Testlauf (`npm test`, 23 Läufe,
41 Minuten): 21 bestanden; gescheitert waren `stufe1` (das Diagnosefeld ragte auf dem kleinen Testbildschirm 720 × 450
über den Rand, weil die Startzeiten darin standen; jetzt stehen sie nur im Fehlerbericht, und das Feld rollt) und
`x-bedienung` (ein Echtzeittest des Pferdes mit „Kamera folgt“: Die vorsichtigere Automatik zeichnet im Testbrowser
länger auf „mittel“, das Einlenken dauerte länger als die feste Wartezeit; der Test wartet jetzt, bis das Pferd nicht
mehr dreht). Nach den Korrekturen in einer sauberen Arbeitskopie erneut: `stufe1` 161/161, `x-bedienung` 55/55,
`x-robustheit` 31/31, `x-oberflaeche` 21/21.

**Ungeprüft**: alles auf dem iPad: ob Safari den Grafikkontext nach App-Wechsel oder Sperre überhaupt verliert und
wiederherstellt, ob der Ton nach einem Anruf zurückkommt, ob `playback` den Stummschalter überspielt und andere Musik
anhält, wie sich die Automatik dort verhält (Hochstufen bis „hoch“, Stromsparmodus), wie lange der Start dort dauert
(bitte die Zeile „Start (s)“ aus dem kopierten Fehlerbericht mitschicken), ob die Kanten auf „niedrig“ ruhiger wirken.

**Grenzen**: Eine echte Kantenglättung gibt es auf Retina-Bildschirmen weiterhin nicht. Den Zustand „interrupted“
kennt Chromium nicht; er ist im Test nachgestellt. Kehrt die Grafik zurück, werden Netze und Texturen neu hochgeladen;
das erste Bild danach kann kurz stocken.
