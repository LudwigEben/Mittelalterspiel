# E2 Gelände und Licht

**Neu**
- Boden mit Fototexturen (`src/welt/boden.js`, Erweiterung `boden`, Stellschrauben in `src/config/boden.js`): Wiese,
  Wiese mit Kräutern, Waldboden mit Laub, Erdweg, Matsch, Fels, Sand, Schnee, festgetretener Hof; im Herbst
  zusätzlich Laub auf dem Waldboden (wird erst dann geladen). Gemischt wird im Shader nach Untergrundart (Anteile je
  Eckpunkt aus `gelaende.js`), Hangneigung (Fels) und Rauschen, mit ausgefransten Rändern. Gegen die Kachelung: die
  Wiesentextur ein zweites Mal gedreht und sehr groß als Helligkeit, dazu großflächige Abweichungen in Helligkeit
  und Farbton. Texturabrufe je Bildpunkt hart begrenzt: niedrig 4, mittel 6, hoch 9 (davon 2 Normalen).
- Wege: ein gemeinsames Netz (ein Zeichenaufruf statt je Weg einer) mit Fahrspuren, Grasnarbe in der Mitte und
  unregelmäßigem Rand; schmale Pfade als Trittspur. Ufer und Gewässergrund dunkel und nass.
- Jahreszeit und Wetter (Werte aus `natur.js`): Farbton der Wiesen, Herbstlaub, Nässe dunkelt ab (Erde stärker als
  Bewuchs) und spiegelt bei flachem Blick den Himmel, Pfützen in den Fahrspuren und auf dem Hof, Matsch auf Wegen,
  Schnee mit denselben Flecken wie auf Bäumen (an Felshängen später), Wege verschwinden unter Schnee.
- Licht (Erweiterung `licht`, `src/config/licht.js`, `umwelt/himmel.js`): Tonwertabstimmung (Khronos Neutral; der
  Himmel läuft durch dieselbe Kurve) mit Belichtung nach Tageszeit (Zuschlag in der Dämmerung und unter Wolken,
  nachts keiner); Himmelslicht in der Farbe des Himmels (grau unter Wolken), warmes Bodenlicht am Abend,
  Streiflicht der tief stehenden Sonne auf dem Boden; weichere Schattenkanten; die Schattenkarte rastet auf ganze
  Bildpunkte ein (kein Flimmern beim Gehen); Schatten nur alle `schattenTakt` Bilder neu (mittel: jedes zweite).
- Ferne: Dunst mit Luftperspektive statt linearem Nebel (setzt früher und sanfter ein, schließt an der Sichtweite).
- Grafikstufen: „einfach“ unverändert Vertexfarben ohne Texturen, nur die Belichtung; „niedrig“ Texturen mit
  512 Bildpunkten ohne Normalen und Schatten. Stufenwechsel lädt die passende Größe nach und gibt auf „einfach“
  den Texturspeicher frei.
- Automatik der Grafikstufen: stuft sofort ab, wenn drei Bilder in Folge länger als eine halbe Sekunde brauchen
  (vorher kam die Messung bei sehr langsamen Geräten nie zustande).

**Externe Dateien**: 22 JPG unter `public/medien/texturen/` (10 Farbtexturen in 1024 und 512 Bildpunkten,
2 Normalen), zusammen 4,1 MB; geladen werden je Stufe 0,7 MB (niedrig), 3,1 MB (mittel) bzw. 3,7 MB (hoch). Alle CC0:
Nobiax/yughues und ambientCG, übernommen aus Stunt Rally 3 (Commit `639dcb8`, Dateien byteweise verglichen,
Lizenztext `_terrain.txt` gelesen). Bearbeitung mit `werkzeuge/boden/baue.py` und `rezept.json`. Nachweise:
`quellen/nachweise/boden.json`.

**Abweichungen von der CLAUDE.md**: externe Bilddateien (Auftrag des Experiments).

**Kosten** (Startplatz, 1180 × 820, vorher → nachher; Zeichenaufrufe / Dreiecke / Texturen im Grafikspeicher):
einfach 113 / 300.934 / 2 → 109 / 302.774 / 2; niedrig 115 / 312.596 / 2 → 111 / 314.436 / 11;
mittel 200 / 424.358 / 2 → 199 (in Bildern ohne Schattenberechnung 132) / 404.715 / 11;
hoch 213 / 515.792 / 2 → 209 / 517.632 / 13. Texturspeicher (mit Mip-Stufen): niedrig etwa 13 MB, mittel 50 MB,
hoch 61 MB, im Herbst je eine Textur mehr; einfach 0. Je Bildpunkt des Bodens kommen die Texturabrufe hinzu (meist
zwei bis drei: Wiese, Kräuter, Großabweichung). Im Testbrowser ohne Grafikkarte kostet das viel (Bilddauer
niedrig etwa 250 → 500 ms, mittel 330 → 800 ms, hoch 390 → 1000 ms; „einfach“ unverändert); auf dem iPad ungemessen.

**Angepasste Prüfungen** (nur Wartefristen und Vorbereitung, kein geändertes Verhalten): `stufe1` wartet auf das
Abstufen der Automatik mit Frist statt fester Pause; `x-grundlage` legt vor der Medienprüfung die Stufe fest und
wartet auf den Ladefehler mit Frist.

**Nach dem Abbruch durch das Kontingent nachgearbeitet**: Pfützen trüber und mit unregelmäßigem Umriss (sie wirkten
auf dem Weg wie helle Striche); der Hofboden feiner aufgelegt (Kachel 2,6 statt 3,4 m).

**Weggelassen / Grenzen**: keine Nachbearbeitung (Stufe „hoch“ hat dafür weiter nur den Schalter); Schatten enden
am Rand der Schattenkarte ohne Ausblendung; Fels ist von oben aufgelegt (an sehr steilen Wänden gestreckt); Pfützen
liegen nach Rauschen in den Spuren, nicht nach echten Senken; das Umland jenseits des Netzes bleibt einfarbig.

**Ungetestet**: Bildrate und Speicherbedarf auf dem iPad; Aussehen bei hoher Bildpunktdichte.
