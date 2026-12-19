# Quelle der Melodie (Etappe E11)

Im Spiel erklingt eine einzige Melodie: die Antiphon „Salve Regina“ (1. Modus). Ihre Tonfolge ist unverändert
übernommen aus dem öffentlichen Repository `https://github.com/eRgo35/graduale-romanum`,
Commit `0d310f83e7dd9eddef34d4f7040a1d958d5b7cf1`, Lizenz CC0 1.0 Universal (Datei `LICENSE` des Repositorys),
abgerufen am 2026-12-17. Die beiden Dateien sind byteweise mit dem Stand dieses Commits verglichen.

| Datei hier | Pfad in der Quelle | Angabe der Quelle (`ATTRIBUTION.md` und Dateikopf) |
| --- | --- | --- |
| `public/medien/musik/salve-regina.gabc` | `shared/gabc/salve-regina.gabc` | GregoBase 2715, Umschrift Andrew Hinkley; The Liber Usualis 1961, S. 276; Liber antiphonarius 1960, S. 68 |
| `quellen/musik/salve-regina.ly` | `shared/scores/salve-regina.ly` | vom Werkzeug der Quelle (`tools/gabc2ly.py`) aus der gabc-Umschrift erzeugt |

Das Spiel übernimmt daraus nur die Tonfolge: je Note Tonhöhe und einfache oder gedehnte Länge, dazu die
Gliederungsstriche als Atempausen. `werkzeuge/musik/ly-zu-daten.mjs` schreibt sie nach `src/daten/musik.js`
(`--pruefe` vergleicht; der Test `tests/x-oberflaeche.mjs` ruft das auf). Es wird nichts ergänzt und nichts aus dem
Gedächtnis notiert. Die Stimme erzeugt das Spiel selbst (`src/ton/gesang.js`); sie singt eine Oktave unter der
Notation (Männerlage; die Choralnotation legt keine absolute Tonhöhe fest) und ohne Text.

Ungeprüft: das Alter der Melodie in genau dieser Fassung. Die Quelle nennt nur die Choralbücher von 1960/61 und
keine Datierung; dass die Antiphon im 12. Jahrhundert gesungen wurde, ist allgemeiner Kenntnisstand und hier nicht
an einer Handschrift nachgeprüft. Ebenso ungeprüft: ob sie um 1180 in einer Dorfkapelle am Abend gesungen wurde.

Nicht verwendet: das Kyrie XI derselben Quelle (ihr Dateikopf datiert die Fassung auf das 14. bis 16. Jahrhundert,
für die Stauferzeit zu spät) und weltliche Lieder: In der Dateiliste des Mutopia-Projekts
(`https://github.com/MutopiaProject/MutopiaProject`, 17 151 Dateien, durchsucht am 2026-12-17 nach Walther, Neidhart,
Hildegard, Carmina, Cantigas, Minne, Estampie) fand sich kein Stück der Zeit; andere Notenarchive sind aus der
Arbeitsumgebung nicht erreichbar. Nichts wurde aus dem Gedächtnis ergänzt.

## Weitere Gesänge (Mega-Auftrag N5)

Aus demselben Repository und Commit (`0d310f83e7dd9eddef34d4f7040a1d958d5b7cf1`, Lizenz CC0 1.0) übernommen, byteweise
unverändert: je Stück die gabc-Umschrift unter `public/medien/musik/` und die daraus erzeugte LilyPond-Datei unter
`quellen/musik/`. Die Umschriften stammen nach `ATTRIBUTION.md` der Quelle aus GregoBase (Umschrift Andrew Hinkley).
Das Alter steht im Dateikopf der Quelle („commentary“, Jahrhundert der ältesten Handschrift nach dem Graduale Romanum)
und ist hier nicht an Handschriften nachgeprüft; Auswahl, Datierung und Quellenstatus je Stück:
`experiment/notizen/choral-recherche.md`.

| Stück | Datei hier (gabc, ly) | Pfad in der Quelle | GregoBase | Vorlage | Alter (Dateikopf) |
| --- | --- | --- | --- | --- | --- |
| Asperges me II | `asperges-ii` | `shared/gabc/asperges-ii.gabc`, `shared/scores/asperges-ii.ly` | 142 | Graduale Romanum 1961, S. 4* | 12. Jh. |
| Vidi aquam | `vidi-aquam` | `shared/gabc/vidi-aquam.gabc`, `shared/scores/vidi-aquam.ly` | 958 | Graduale Romanum 1961, S. 2* | 10. Jh. |
| Kyrie I (Lux et origo) | `kyrie-i` | `missa-i/gabc/kyrie.gabc`, `missa-i/scores/kyrie.ly` | 1143 | Graduale Romanum 1961, S. 4* | 10. Jh. |
| Gloria I | `gloria-i` | `missa-i/gabc/gloria.gabc`, `missa-i/scores/gloria.ly` | 2980 | Graduale Romanum 1961, S. 5* | 10. Jh. |
| Sanctus I | `sanctus-i` | `missa-i/gabc/sanctus.gabc`, `missa-i/scores/sanctus.ly` | 300 | Graduale Romanum 1961, S. 6* | 10. Jh. |
| Agnus Dei I | `agnus-i` | `missa-i/gabc/agnus.gabc`, `missa-i/scores/agnus.ly` | 2977 | Graduale Romanum 1961, S. 7* | 10. Jh. |
| Kyrie IX (Cum jubilo) | `kyrie-ix` | `missa-ix/gabc/kyrie.gabc`, `missa-ix/scores/kyrie.ly` | 2976 | Graduale Romanum 1961, S. 32* | 12. Jh. |
| Gloria IX | `gloria-ix` | `missa-ix/gabc/gloria.gabc`, `missa-ix/scores/gloria.ly` | 2771 | Graduale Romanum 1961, S. 32* | 11. Jh. |
| Gloria XI | `gloria-xi` | `missa-xi/gabc/gloria.gabc`, `missa-xi/scores/gloria.ly` | 303 | Graduale Romanum 1961, S. 39* | 10. Jh. |
| Sanctus XI | `sanctus-xi` | `missa-xi/gabc/sanctus.gabc`, `missa-xi/scores/sanctus.ly` | 1106 | Graduale Romanum 1961, S. 40* | 11. Jh. |
| Alma Redemptoris Mater | `alma` | `shared/gabc/alma.gabc`, `shared/scores/alma.ly` | 2238 | Liber Usualis 1961, S. 273 | – (Recherche: spätes 11. bis 12. Jh.) |
| Ave Regina caelorum | `ave-regina` | `shared/gabc/ave-regina.gabc`, `shared/scores/ave-regina.ly` | 2602 | Liber Usualis 1961, S. 274 | – (Recherche: 12. Jh.) |
| Regina caeli | `regina-caeli` | `shared/gabc/regina-caeli.gabc`, `shared/scores/regina-caeli.ly` | 1976 | Liber Usualis 1961, S. 275 | – (Recherche: um 1200, Text) |

Silben (N5.4): `werkzeuge/musik/ly-zu-daten.mjs` liest jetzt auch den lateinischen Text aus der gabc-Umschrift (dort
steht jede Silbe mit ihren Noten) und ordnet die Silben über die Zahl der Noten den Tönen der LilyPond-Datei zu
(erste Note einer Silbe mit „^“); stimmt die Summe nicht, bricht es ab. Es wird weiterhin nichts ergänzt.
Korrektur: Noten mit erzwungenem Vorzeichen (in LilyPond „b'!4“) fielen bis N5 beim Lesen heraus; dem „Salve Regina“
fehlten dadurch vier Töne (jetzt 231 statt 227, wie in der Umschrift).

Vier weitere Stücke stammen aus dem Datenbankabzug von GregoBase im Repository `https://github.com/bacor/gregobasecorpus`
(Commit `ad5060febd01536d489d68b202bd745025a974cc`, Datei `gregobase_dumps/gregobase_20191024.sql`; Lizenz CC0 1.0 laut
`README.md` des Repositorys, „just like GregoBase itself“). Je Stück sind die Felder `gabc` (bei Hymnen dazu
`gabc_verses`, die weiteren Strophen) unverändert in eine gabc-Datei unter `public/medien/musik/` geschrieben, mit
Kopfzeilen aus den Feldern der Datenbank (Name, Teil, Modus, Bücher, Umschreiber). Eine LilyPond-Datei gibt es dazu
nicht: Das Werkzeug liest die Tonfolge dieser Stücke direkt aus der gabc-Umschrift, mit denselben Regeln wie das
Werkzeug der ersten Quelle (Schlüssel, Vorzeichen, Punkte, Striche); bei allen 14 Stücken mit beiden Dateien ergibt das
dieselbe Tonfolge, sonst bricht es ab. (Das Werkzeug der ersten Quelle, `tools/gabc2ly.py`, wurde nicht ausgeführt.)

| Stück | Datei hier | GregoBase | Vorlage |
| --- | --- | --- | --- |
| Alleluia Pascha nostrum | `alleluia-pascha.gabc` | 761 | Graduale Romanum 1961, S. 242 |
| Terra tremuit (Offertorium) | `terra-tremuit.gabc` | 725 | Graduale Romanum 1961, S. 243 |
| Veni Creator Spiritus (Hymnus, sieben Strophen) | `veni-creator.gabc` | 2923 | Graduale Romanum 1961, S. 150*; Liber Usualis 1961, S. 885 |
| Ave maris stella (Hymnus, sieben Strophen) | `ave-maris-stella.gabc` | 2232 | Liber Usualis 1961, S. 1259 |

Nicht erreichbar aus der Arbeitsumgebung (Netzfreigabe nötig, siehe `experiment/etappen/MEGA-stand.md`): GregoBase
selbst (`gregobase.selapa.net`), Wikimedia Commons und Internet Archive (freie Aufnahmen). Die Stimme bleibt darum
erzeugt.
