# E7 Kodex und Entdeckungen

Ziel: Entdeckerfreude und der historische Hintergrund auf freiwilligem Weg (Vorgabe der `CLAUDE.md`: Kodex als
Nachschlagewerk, dessen Einträge durch Entdecken und Erleben freigeschaltet werden; jeder Eintrag kurz und mit
Quellenstatus gesichert, umstritten, Rekonstruktion, erfunden oder ungeprüft; keine erfundenen Zitate).

## Umfang

1. **Erweiterung `kodex`:** Einträge in `src/daten/kodex.js` (Kennung, Titel, Rubrik: Orte, Bauen und Wohnen,
   Alltag, Kleidung, Pferd und Reiten, Natur und Tiere, Zeit und Wetter, Spielregeln; Text mit höchstens etwa 60
   Wörtern im Ton eines Spiels; Quellenstatus; wahlweise „Abweichung vom Realismus“; Auslöser).
2. **Auslöser** über die Ereignisse und Zustände des Spiels: Ort betreten (Kapelle, Schmiede, Steinhaus …), Ding
   benutzt (Brunnen, Leiter, Bett, Feuer, Fensterladen), Gegenstand aufgehoben, mit einem Bewohner gesprochen, Wetter
   und Jahreszeit erlebt (erster Schnee, Gewitter, Eis trägt), Reiten (Galopp, Furt), Fährte gefunden, Nacht mit
   Fackel. Beim Freischalten eine kurze, unaufdringliche Meldung („Neuer Eintrag im Kodex: …“), abschaltbar.
3. **Seite „Kodex“** im Menü: Rubriken, freigeschaltete Einträge lesbar, noch verborgene als Zahl („7 von 42“),
   neue Einträge markiert; auf dem iPad gut lesbar und scrollbar. Freischaltungen stehen im Spielstand.
4. **Inhalt:** 40 bis 60 Einträge zu dem, was im Experiment tatsächlich vorkommt (Dorf und Bauweise, Herdstelle
   ohne Schornstein, Läden statt Glas, Kugeltopf, Kienspan, Kleidung des Knappen, Waffenrock mit Kreuz, Sattel und
   Zaum, Gangarten, Furt, Jahreszeitentakt als bewusste Raffung, Glockenzeichen, Tiere, Bäume, die verwendete
   Musik …). Jede Angabe mit Websuche prüfen; Quellenadresse in einer Begleitdatei `experiment/notizen/kodex-quellen.md`
   (im Spiel selbst nur der Quellenstatus). Der erfundene Weiler ist als erfunden vermerkt.

## Vorgaben

- Kein Lernspiel: nichts wird abgefragt, nichts muss gelesen werden; keine Belehrung, keine Moral.
- Sachliches, heutiges Deutsch, nicht altertümelnd.

## Abnahme

`tests/x-kodex.mjs`: Auslöser schalten frei (mehrere Arten), Meldung erscheint und ist abschaltbar, Seite zeigt
Rubriken und Zähler, Spielstand behält Freischaltungen, jeder Eintrag hat Status und zulässige Länge, keine
Konsolenfehler. Aufnahme der Kodex-Seite auf Tablet-Größe.
