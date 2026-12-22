# Arbeitsweise für Umsetzer und Prüfer im Experiment

3D-Browserspiel (Vite, three.js 0.187, cannon-es), Stauferzeit, Hauptgerät iPad. Gearbeitet wird am Branch
`experiment` des Repositorys; andere Branches werden nicht angefasst (kein Rebase, kein Force-Push).

## Eigenes Arbeitsverzeichnis

Du arbeitest in einem eigenen Arbeitsverzeichnis (git worktree: dein Startverzeichnis, siehe `pwd`), nicht im
Hauptverzeichnis `/home/user/Mittelalterspiel`. Dort änderst du nichts. Erste Schritte:

```bash
git fetch origin experiment && git reset --hard FETCH_HEAD     # auf den neuesten Stand des Branches
ln -sfn /home/user/Mittelalterspiel/node_modules node_modules   # Abhängigkeiten mitbenutzen (nicht neu installieren)
export TEST_PORT=4180                                          # eigener Port für die Tests (bei jedem Testaufruf setzen; nicht 4190: von Browsern gesperrt)
```

Sichern: `git push origin HEAD:experiment`. Wird der Push abgelehnt, weil der Branch weiter ist:
`git pull --no-rebase origin experiment`, bauen, Tests, erneut pushen. Braucht die Etappe ein neues npm-Paket,
installiere es im Hauptverzeichnis (`npm install --prefix /home/user/Mittelalterspiel <paket>`), übernimm
`package.json` und `package-lock.json` in dein Arbeitsverzeichnis und nenne es in der Etappennotiz.

## Grundlagen

Zuerst lesen: `EXPERIMENT.md` (Regeln: Für diesen Branch sind die Freigabe je Stufe, die Sparsamkeit, das Verbot
externer Dateien und der Schutz abgenommener Teile aus der `CLAUDE.md` aufgehoben; es bleiben Unterhaltung statt
Belehrung, historische Strenge, iPad zuerst, flüssig vor schön), `experiment/notizen/erweiterungen.md` (Schnittstellen)
und `experiment/notizen/quellen.md` (erreichbare Quellen, Beschaffungswege). Die `CLAUDE.md` wird nicht geändert.

## Regeln

- Code und Kommentare auf Deutsch wie im Bestand (deutsche Bezeichner, knappe Kommentare, die das Warum erklären).
  Stellschrauben in die Konfiguration (neue Abschnitte als Fragment unter `src/config/`), Inhalte in Datendateien.
- Neue Funktionen als Erweiterung (`src/erweiterungen/`), soweit es geht. Bestehende Module dürfen umgebaut werden,
  wenn die Etappe es verlangt.
- **Grafikstufen:** Jede Verschönerung braucht eine Stufe, auf der sie abgeschaltet oder vereinfacht ist. „einfach“
  kommt ohne Texturen (`K.medien.textur()` liefert dort null), Schatten und Nachbearbeitung aus und muss mindestens so
  schnell bleiben wie vor der Etappe. Ein Wechsel der Stufe zur Laufzeit darf nichts zerbrechen.
- **Externe Dateien:** nur mit klarer freier Lizenz (CC0, CC BY, CC BY-SA, gemeinfrei; nichts mit NC oder ND, nichts
  Unklares). Lizenz in der Quelle selbst lesen. Datei unter `public/medien/` ablegen, Nachweis in
  `quellen/nachweise/` (Urheber, Quelle mit Commit oder genauer Adresse, Lizenz, Abrufdatum, Bearbeitung), dann
  `npm run nachweise`. Zur Laufzeit wird nichts von fremden Servern geladen. Nichts Anachronistisches, nichts mit
  Fantasy-Anmutung. Nenne in Suchanfragen und Abrufen niemals den Namen des Nutzers, des Kontos oder des Repositorys.
- **Historische Strenge:** keine Magie, keine Anachronismen (Pflanzen, Tiere, Geräte, Bauteile, Kleidung, Musik).
  Was du nicht prüfen konntest, kennzeichnest du in der Etappennotiz als ungeprüft. Erfinde keine Quellen.
- Kein Kampf, kein Töten. Kein Lernspiel: Wissen nur freiwillig und kurz.
- Bedienung auf dem iPad: Bedienelemente lösen bei der Berührung aus (`eingabe.taste` bzw. `pointerdown`), genügend
  große Flächen, nichts verdeckt Stick und Tasten, kein Zoomen/Scrollen des Spielbilds.

## Bauen, Testen, Ansehen

- Bauen: `npm run build`. Die Tests laufen gegen `dist`: vor jedem Lauf einer einzelnen Testdatei bauen (`npm test`
  baut selbst).
- Tests: einzelne Datei `TEST_PORT=4180 node tests/<datei>.mjs`; alle `TEST_PORT=4180 npm test` (auf diesem Rechner
  deutlich über eine halbe Stunde: im Hintergrund starten, auf das Ende warten, nicht abbrechen). Die vorhandenen Tests müssen weiter bestehen. Passe eine vorhandene Prüfung nur an,
  wenn die Etappe das geprüfte Verhalten ausdrücklich ändert, und nenne das in der Etappennotiz. Neue Prüfungen in
  `tests/x-<name>.mjs` (Muster: `tests/x-grundlage.mjs`, Hilfen in `tests/hilfe.mjs`).
- Der Headless-Browser dieser Umgebung zeichnet nur etwa vier Bilder pro Sekunde (Software-Grafik). Prüfe Abläufe
  deshalb über `window.__spiel.simuliere(sekunden, eingabe)` (fester Zeitschritt, unabhängig von der Bildrate) und
  bemiss Wartezeiten in echter Zeit großzügig (`waitForFunction` mit langer Frist statt fester Pausen).
- Optik: Bildschirmaufnahmen mit `werkzeuge/aufnahmen.mjs` (Aufruf im Dateikopf: Zielordner, Stufen, Orte, Lagen;
  eigene Standorte mit `@x,z,zuX,zuZ`; schreibt zusätzlich ein Übersichtsblatt `blatt.jpg` und nennt Zeichenaufrufe,
  Dreiecke und Texturen) nach `/tmp/claude-0/s/338938882480/scratchpad/exp/bilder/<Kennung>/`, mit dem Read-Werkzeug
  ansehen (zuerst das Blatt, Einzelbilder nur bei Bedarf) und nachbessern, bis es stimmt: Tag, Abend, Nacht, Regen, Schnee, nah und fern, Ego- und Schulterperspektive, dazu die Stufen „einfach“ und
  „hoch“. Bildraten im Headless-Browser sind kein Leistungsnachweis für das iPad; vergleiche stattdessen
  Zeichenaufrufe, Dreiecke und Texturen (`renderer.info`) vorher und nachher und nenne sie in der Etappennotiz.
- Auf Stufen mit Texturen dauert ein Bild im Headless-Browser 0,5 bis 1 Sekunde, und die Automatik stuft dort binnen
  weniger Bilder bis „einfach“ ab. Wer eine bestimmte Stufe prüft oder aufnimmt, legt sie fest
  (`window.__spiel.qualitaet.setzeModus('hoch')`); Prüfungen ohne Bezug zur Grafik laufen am schnellsten auf „einfach“.
- Grenzen des iPads: je Material höchstens 16 Texturen (der Boden belegt mit Schattenkarte schon 13); Texturen
  höchstens 1024 Bildpunkte Kantenlänge, für „niedrig“ 512; Durchsichtiges mit Alpha-Test statt Alpha-Blending;
  viele gleiche Dinge als Instanzen in einem Zeichenaufruf.
- Ton lässt sich nicht anhören: Dauer, Pegel und Aussteuerung mit ffmpeg/ffprobe messen (`volumedetect`, `loudnorm`),
  Spektrogramme mit `ffmpeg -lavfi showspectrumpic` erzeugen und ansehen (Störgeräusche, Sprache, Motoren, harte
  Schnitte an Schleifenenden erkennen).

## Sichern (das Nutzungskontingent kann die Arbeit jederzeit abbrechen)

- Arbeite in kleinen Schritten. Sobald ein Teil baut und seine Tests bestehen: committen und `git push origin
  HEAD:experiment` (bei Netzfehlern bis zu viermal mit wachsender Pause wiederholen). Lieber drei kleine Commits als ein
  großer. Hinterlasse nie einen Stand, der nicht baut oder dessen Tests scheitern.
- Spätestens nach jeweils etwa 25 Minuten Arbeit liegt ein Zwischenstand auf `origin/experiment`, auch wenn die Etappe
  unfertig ist: Es genügt, dass der Build läuft, das Spiel ohne Konsolenfehler startet und das Neue auf jeder Stufe
  entweder funktioniert oder noch abgeschaltet ist. Ein nur lokaler Commit geht bei einem Abbruch verloren. Halte in
  `experiment/etappen/<Kennung>-<name>.md` von Anfang an fest, was fertig ist und was als Nächstes käme, damit eine
  spätere Bearbeitung dort fortsetzen kann.
- Commit-Nachricht deutsch und sprechend; sie endet mit einer Leerzeile und genau diesen beiden Zeilen:
  `Co-Authored-By: Claude Fable 5.2 <noreply@anthropic.com>`
  `Claude-Session: https://claude.ai/code/session_01GmE7pA85LjA3ExSFXJcbZz`
- Am Ende der Etappe: Etappennotiz `experiment/etappen/<Kennung>-<name>.md` (Neuerungen, externe Dateien, Abweichungen
  von der `CLAUDE.md`, Kosten für die Leistung mit Zahlen, Ungetestetes; höchstens 45 Zeilen), Stand in
  `experiment/PLAN.md` auf „fertig“ setzen, einen kurzen Absatz in `EXPERIMENT.md` unter „Neuerungen und
  Abweichungen“ ergänzen, alle Tests grün, Commit, Push.
- Scheitert derselbe Fehler nach drei Lösungsversuchen: den Teil weglassen oder zurückbauen, in der Etappennotiz
  nennen, den Rest sauber abschließen. Behaupte nichts, was nicht umgesetzt und geprüft ist.
