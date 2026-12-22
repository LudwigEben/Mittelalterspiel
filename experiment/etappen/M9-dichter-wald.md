# M9 Dichter Wald

**Gebaut** (Version 0.13.0)
- **Sechs Dickichte** (`src/daten/dickicht.js`, `src/erweiterungen/dickicht.js`, `src/config/dickicht.js`): tief im
  Wald und abseits der Wege, ausgesucht mit einer Suche über das Gelände (Waldwert, Hangneigung, Abstand zu Wegen und
  Wasser). Lage: nördlich des Hirschreviers, am großen Hügel, zwei im Nordosten, eines im Südosten, eines im Südwesten
  beim Revier der Rehe. Je etwa 110 bis 140 Sträucher im Kern (Hasel, Schlehe, Holunder, Brombeere) mit
  unregelmäßigem Rand, außen niedrige Brombeerranken. Der lichte Wald bleibt, wie er war.
- **Aussehen**: Mit Bildern (ab „niedrig“) zeigen die Sträucher das Strauchbild des Unterwuchses (Hasel, Holunder mit
  weißen Dolden), im Herbst gefärbt, im Winter als kahle Zweige mit Schnee. Ohne Bilder (Stufe „einfach“) sind es
  dunkelgrüne Laubklumpen mit Farben je Jahreszeit (die Schlehe blüht im frühen Frühling weiß).
- **Sperre**: Weder die Figur noch das Pferd kommt hindurch (ein Sperrkreis von 0,8 m je Strauch des Kerns, die Ranken am
  Rand sperren nicht). Ohne Axt erscheint am Rand: „Zu dicht, hier kommt niemand durch. Mit einer Axt ließe sich ein Weg
  schlagen; der Schmied verkauft eine.“ Zu Pferd: „Zu dicht für das Pferd.“
- **Freihacken**: Mit einer Axt (aus der Ausrüstung oder beim Schmied gekauft) steht am Rand „Dickicht hacken“ zur Wahl.
  Die Figur nimmt die Axt in die Hand, holt über den Kopf aus und schlägt viermal schräg ins Gestrüpp: Späne fliegen (im
  Herbst auch Laub), der Strauch wackelt und wird kleiner, jeder Hieb klingt dumpf, beim Fallen knacken die Ruten.
  Jeder Hieb kostet 7 Ausdauer; beim Hacken und 1,2 s danach erholt sie sich nicht. Ist sie zu niedrig, heißt es „Außer
  Atem. Erst kurz verschnaufen.“, und kein Hieb trifft. Jeder gefällte Strauch bringt ein Holzscheit; zurück bleibt ein
  Stock mit frischen Ruten. Strauch für Strauch entsteht ein Gang. Abbrechen: Stick bewegen oder den Knopf noch einmal
  drücken (nach dem laufenden Hieb).
- **Nachwachsen** (Entscheidung zu Punkt 3 des Auftrags): Aus dem Stock treiben Ruten aus und wachsen sichtbar; nach 32
  Spielstunden (einem gerafften Spieljahr aus vier Jahreszeiten) ist der Strauch wieder dicht und sperrt, aber nicht,
  solange die Figur oder das Pferd dort steht. Gefällte Sträucher stehen mit ihrer Zeit im Spielstand.
- **Wild in der Deckung**: Rotwild und Rehe fliehen vor der Figur ins nächste Dickicht (bis 75 m), sofern es nicht auf
  der Seite der Figur liegt. Sie gehen hindurch (die Sperre gilt nur für Figur und Pferd), stehen darin still und
  sichern 45 bis 100 s. Kommt die Figur näher als 11 m, brechen sie auf der anderen Seite aus. Ist sie fort, kehren sie
  ins Revier zurück. Hase und Fuchs verhalten sich wie bisher (Haken, Bau).
- **Rehe** (neue Tierart): drei (auf „einfach“ und „niedrig“ zwei) am Waldrand im Südwesten, deutlich kleiner als die
  Hirschkühe, ohne Geweih, wärmer getönt (dasselbe Modell wie der Hirsch).
- **Behoben (aus M7)**: Die beim Schmied gekaufte Axt erschien nicht in der Tasche und ließ sich nicht in die Hand nehmen;
  eine angelegte Axt der Ausrüstung erschien dort doppelt. „Ablegen“ gibt es nur für eine gekaufte Axt.
- **Kodex**: neu „Dickicht und Niederwald“ und „Das Reh“ (jetzt 80 Einträge).

**Zweck im Spiel**
- Die Axt hat einen Nutzen: Holz für Lagerfeuer und zum Verkauf beim Schmied (1 Pfennig je Scheit), dafür Ausdauer und
  Zeit.
- Wild beobachten und aufstöbern: Es steht in der Deckung, man kann sich nähern oder es herausscheuchen. Das ist die
  Grundlage für die spätere Jagd, die jetzt nicht gebaut ist.
- Erkunden: Wege durch das Dickicht schlagen; das Dickicht wächst nach, die Verstecke bleiben.

**Entscheidungen** (änderbar)
- Nachwachsen statt offen bleiben: nach einem Spieljahr (`CONFIG.dickicht.nachwachsen`, 32 Spielstunden). So bleiben die
  Verstecke des Wilds erhalten, und das Holz wächst nach wie im Niederwald.
- Vier Hiebe je Strauch, 7 Ausdauer je Hieb, ein Holzscheit je Strauch, Sperre 0,8 m bei 1,25 m Abstand der Sträucher
  (alles in `CONFIG.dickicht`).
- Holunder statt Weißdorn: Das vorhandene Strauchbild zeigt weiß blühenden Holunder; so braucht es keine neue Bilddatei.
- Rehe ohne Geweih (Ricken): Das vorhandene Hirschmodell hätte ein viel zu großes Geweih.
- Kein Hacken vom Pferd aus.
- Hase und Fuchs fliehen nicht ins Dickicht.

**Historisches**
- Niederwald und Stockausschlag: Abgehauene Sträucher und Bäume treiben aus dem Stock wieder aus; Niederwälder werden
  seit dem Mittelalter so genutzt, die Hasel hat eine hohe Ausschlagkraft (Spektrum der Wissenschaft, LWL;
  Trefferauszüge). Kodex: ungeprüft.
- Reh: in Europa das am weitesten verbreitete Schalenwild, lebt in Wald und Waldrand, ursprünglich in dichten Wäldern,
  der Körperbau passt dazu (Schutzgemeinschaft Deutscher Wald, NABU; Trefferauszüge). Kodex: ungeprüft.
- Öffnungsversuch: Keine dieser Seiten ließ sich öffnen (außerhalb der Netzfreigabe: `www.nabu.de`, `www.sdw.de`,
  `www.spektrum.de`, `www.lwl.org`, `dewiki.de`). Nach der Kodex-Regel („gesichert“ nur bei gelesener Fundstelle) habe
  ich deshalb auch „Der Pfennig“ (M7) und „Der Weißstorch“ (M8) von „gesichert“ und „Ein Tag im Weiler“,
  „Bogenschießen“, „Kinderspiele“ (M8) von „Rekonstruktion“ auf „ungeprüft“ gesetzt. Die Texte bleiben.
- Die Sträucher (Hasel, Schlehe, Holunder, Brombeere) sind heimisch (nicht eigens nachgeschlagen). Lage und Größe der
  Dickichte sind erfunden. Fundstellen: `experiment/notizen/kodex-quellen.md`.

**Tests**: neue Datei `tests/x-dickicht.mjs` (15 Prüfungen): sechs Dickichte mit Sperren im Wald und abseits der Wege,
Figur und Pferd bleiben am Rand, Hinweis ohne Axt, gekaufte Axt in der Hand, „Dickicht hacken“, vier Hiebe mit Ausdauer,
Strauch fällt mit Holzscheit, Gang schlagen, außer Atem, Nachwachsen (halb und ganz), Rotwild in der Deckung (bleibt,
bricht aus, kehrt zurück), Rehe in der Deckung, Spielstand, Kodex, keine Konsolenfehler.
Angepasst, weil sich das Verhalten bewusst geändert hat: `x-tiere` (die Flucht ins Dickicht zählt als Flucht; das
Rotwild steht danach näher an der Figur, deshalb mindestens 15 statt 25 m mehr Abstand; „frei“ ohne die Sperren des
Dickichts).
Sichtprüfung (Aufnahmen): Dickicht im Sommer, im Winter und auf „einfach“, Ausholen und Treffer von der Seite, Rehe am
Waldrand.
Vollständiger Testlauf (`npm test`, Commit `6eb373a`): alle 30 Läufe bestanden, 1069 von 1069 Prüfungen.

**Ungeprüft**: alles auf dem iPad (Bildrate vor einem Dickicht: sechs Netze mit Bildkarten und Alpha-Test, rund 750
Sperren); wie sich das Hacken auf dem iPad anfühlt; ob 32 Spielstunden zum Nachwachsen passen.

**Grenzen**: Keine Jagd. Das Wild sucht sich den Weg ins Dickicht nur grob (bleibt es an einem Stamm hängen, gilt die
Stelle als Deckung oder es flieht wie bisher). Die Sträucher sind gekreuzte Bildkarten: Von oben wirken sie dünner. Bäume
im Dickicht bleiben stehen. Gezielt in die Deckung geht das Wild nur auf der Flucht.
