# Einbau des Gasthauses

Stand: Etappe G2. Dieser Abschnitt nennt die Teile des Spielkontexts `K`, die das Modul nutzt; die Vorschau
(`gasthaus/vorschau/vorschau.js`) stellt genau diese Teile bereit. Kopieranweisung, Änderungen an bestehenden Dateien
(als Diffs), Lagevorschlag, Kollision, Ortswechsel „drinnen“, Ereignisse und Tests des Einbaus folgen in Etappe G3.

## Was das Modul von K braucht

Das Modul ist eine Erweiterung (`export default { id: 'gasthaus', reihenfolge: 120, erzeuge(K) }`) und liefert
`schritt(dt)`, `bild(dt)`, `qualitaet(q, name)` und `zustand`. Es spricht nur über `K`.

| Teil von K | wofür | im Spiel | in der Vorschau |
|---|---|---|---|
| `CONFIG` | Abschnitt `gasthaus`; `dorf.feuer` (Licht des Herds), `bewohner.sprechSek`, `qualitaet.stufen`, wahlweise `auftraege.satt` | vorhanden | dasselbe CONFIG (src/config.js) |
| `szene`, `renderer` | Netze einhängen; `renderer.toneMappingExposure` (Augenanpassung im Haus) | vorhanden | eigene Szene und eigener Renderer |
| `physik` | `quader`, `zylinder` (Kollision von Mauern, Möbeln, Tür) | vorhanden | `erzeugePhysikwelt` über ebenem Boden |
| `gelaende` | `hoehe(x, z)` (Boden unter Haus und Außenanlagen) | vorhanden | ebener Boden (`hoehe` = 0) |
| `DORF.mitte` | Lage relativ zur Dorfmitte (wahlweise) | vorhanden | so gesetzt, dass das Haus bei (0, 0) steht |
| `dorf` | wahlweise: `materialien.aussen` (Oberflächen des Dorfs), `feuer` (Herd als Feuer: Licht, Flackern, Wärme, Knistern) | vorhanden | fehlt: Das Modul bringt dann eigenes Material, Herdlicht und Knistern mit |
| `bewohner` | `baueFigur(d)`, `stelleBeine(m, phase, geht, sitzt)`, `sage(b, text)`, `sprech` (Sprechblasen) | vorhanden | `erzeugeBewohner` ohne Bewohner (nur diese Teile) |
| `interaktion` | `registriere(art, def)`, `fuegeZielHinzu(ziel)`, `zustand` (Ablauf, Phase) | vorhanden | `erzeugeInteraktion` mit leerem Dorf |
| `ereignisse` | `melde('gasthaus', …)`, `melde('handel', …)`; `an('tritt')`, `an('interaktion')` | vorhanden | `erzeugeEreignisse` |
| `f` | Lage und Blickrichtung der Figur (`pos`, `gier`) | vorhanden | `erzeugeFigurbewegung` |
| `figur` | `hand`, `kopf`, `armRechts` (`schulter`, `ellbogen`), `masse.groesse` (Trinken und Essen) | vorhanden | `erzeugeFigur` |
| `kam` | `kamera.position` (Sichtbarkeit des Innenraums, Hörer) | vorhanden | `erzeugeKamera` |
| `tageslauf`, `himmel`, `wetter` | `sonne.y`, `werte.tag`, `zustand.windRichtung` / `windStaerke` (Licht, Schein, Rauch) | vorhanden | `erzeugeTageslauf`, `erzeugeHimmel`, festes Wetter |
| `stufe` | Name der Grafikstufe | vorhanden | gewählte Stufe |
| `ton`, `erweiterungen.klang.maschine` | Audio-Kontext; Klangmaschine (`registrierePuffer`, `registriereSatz`, `spiele`, `schleife`, `setzeSchleife`, `bereit`) | vorhanden (Erweiterung „klang“) | `erzeugeTon` und `erzeugeKlang` mit eingebetteten Aufnahmen |
| `erweiterungen.auftraege` | wahlweise: Pfennige (`zustand.pf`) und Sattsein (`zustand.satt`) | vorhanden (Erweiterung „auftraege“) | fehlt: eigene Börse (12 Pfennige) |
| `ui` | wahlweise: `hud` (Auswahlfeld), `meldung(text, art, dauer)` | vorhanden | eigene schlichte Oberfläche |
| `eingabe` | wahlweise: `zustand.geraet` (Ziffern im Auswahlfeld nur bei Tastatur) | vorhanden | `erzeugeEingabe` |

Fehlt ein „wahlweise“ genannter Teil, nimmt das Modul einen Ersatz und meldet keinen Fehler.
