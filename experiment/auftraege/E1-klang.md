# E1 Klang: echte Aufnahmen statt reiner Synthese

Ziel: Die Welt klingt glaubwürdig. Heute ist aller Ton prozedural (`src/ton/umweltton.js`, `pferdeton.js`,
`dorfton.js`). Ersetze bzw. ergänze ihn durch echte Aufnahmen aus den Fundstellen in `experiment/notizen/quellen.md`.
Die prozeduralen Klänge bleiben als Rückfall, solange eine Datei noch nicht geladen ist oder fehlt.

## Umfang

1. **Wiedergabe** (`src/ton/klang.js` o. ä., über `K.medien.ton`): Einzelklänge mit kleinen Abweichungen in Tonhöhe und
   Pegel (mehrere Varianten je Klang, nie zweimal dieselbe hintereinander), Schleifen mit weicher Überblendung am
   Schleifenende und weichem Pegelwechsel, räumliche Quellen (Lautstärke nach Entfernung, Links/Rechts nach Richtung
   zur Kamera über StereoPanner; kein HRTF), ein gemeinsamer Tiefpass für Außengeräusche im Haus. Begrenze die Zahl
   gleichzeitiger Stimmen. Alles hängt am bestehenden Gesamtregler und an der Stummschaltung (`src/ton/ton.js`);
   der Ton startet weiter erst nach der ersten Berührung. Dateien werden nach dem Start im Hintergrund in sinnvoller
   Reihenfolge geladen (nicht in der Gruppe `start`).
2. **Umgebung:** Vogelstimmen am Tag (stark im Frühling und Sommer, spärlich im Herbst, fast still im Winter, leiser
   bei Regen und Nebel), Nacht (Grillen im Sommer, sonst Stille mit einzelnen Rufen), Wind (nach Windstärke; im Wald
   Rauschen im Laub, im Winter in kahlen Ästen), Regen in zwei Stärken, Donner als Aufnahme (nach Nähe), Bach und
   Teichufer als räumliche Schleifen nach Nähe zum Wasser.
3. **Schritte** je Untergrund (Gras, Erde/Weg, Kies/Fels, Holz im Haus, Schnee, Sand, Matsch; Wasser bleibt wie
   bisher), leiser beim Schleichen. **Pferd:** Hufschlag je Untergrund im Takt der vorhandenen Hufereignisse,
   Schnauben, Wiehern (beim Aufsitzen gelegentlich), keine Dauerschleife.
4. **Dorf:** Feuerknistern als räumliche Schleife am nächsten Feuer (auch Fackel leise), Hammer auf Amboss, Tür,
   Truhe, Fensterladen, Brunnen; Hoftiere als gelegentliche räumliche Rufe an Stall und Scheune (Hühner, Schafe,
   Rind, Schwein), nur am Tag. Eine kleine Glocke an der Kapelle zu festen Stunden (prozedural erzeugt; welche
   Stunden um 1200 in einem Dorf geläutet wurden, kurz prüfen und in der Notiz mit Quellenstatus vermerken).
5. Einstellungen: eigener Regler „Umgebung“ (Anteil der Dauergeräusche) über `K.ui.registriereEinstellung`.

## Vorgaben

- Format: MP3 oder m4a, mono (Umgebungsschleifen dürfen stereo sein, wenn die Größe es erlaubt), 96–128 kbit/s,
  44,1 kHz; auf einheitliche Lautheit bringen; Schleifen 15–40 s. Gesamtgröße aller Tondateien höchstens etwa 8 MB.
- Jede Aufnahme auf Störendes prüfen (Spektrogramm ansehen): keine Motoren, keine Sprache, keine Musik, keine
  modernen Geräusche, keine exotischen Tiere. Im Zweifel eine andere Aufnahme nehmen.
- Nachweise vollständig (CC BY und CC BY-SA mit Urheber wie in der Quelle verlangt; bei Bearbeitung „geschnitten,
  umgewandelt“ vermerken).
- Die Zähler der bestehenden Tonmodule (`zaehler`) behalten ihre Bedeutung: Die Tests der Stufen 1b, 2 und 4a hängen
  daran.
- Stufe „einfach“: weniger gleichzeitige Stimmen, keine zweite Schleifenebene; der Klang bleibt vollständig.

## Abnahme

`tests/x-klang.mjs`: Dateien laden ohne Fehler; je Untergrund wird der passende Schrittklang gewählt; Schleifen
folgen Wetter, Jahreszeit, Tageszeit und Nähe (Pegel-Sollwerte prüfen); räumliche Quelle: Pegel fällt mit der
Entfernung, Seite stimmt; im Haus greift der Tiefpass; Stummschaltung und Regler wirken; fehlende Datei fällt auf
den prozeduralen Klang zurück; keine Konsolenfehler. Etappennotiz mit Liste der Dateien, Größen und Lizenzen.
