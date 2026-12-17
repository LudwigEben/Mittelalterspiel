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
