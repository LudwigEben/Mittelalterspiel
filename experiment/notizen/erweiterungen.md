# Schnittstellen des Experiments für neue Funktionen

Neue Funktionen kommen als eigene Dateien hinzu und hängen sich über die folgenden Punkte ein. `src/main.js`,
`src/config.js`, `package.json` und die gemeinsamen Dateien der Oberfläche werden nur geändert, wenn es über die
Schnittstelle nicht geht.

## Erweiterung

`src/erweiterungen/<id>.js` (wird automatisch eingebunden; Dateien mit „_“ am Anfang nicht):

```js
import './beispiel.css';                       // eigene CSS-Datei, falls nötig
export default {
  id: 'beispiel', reihenfolge: 100,            // kleinere Zahl = früher
  erzeuge(K) {                                 // K: Kontext mit allen Systemen (siehe unten)
    const C = K.CONFIG.beispiel;               // eigener Abschnitt aus src/config/beispiel.js
    let zaehler = 0;
    K.ereignisse.an('aufgehoben', (d) => { if (d.art === 'apfel') zaehler++; });
    return {
      schritt(dt, lage) {},                    // je Simulationsschritt (fest 1/60 s, auch in simuliere() der Tests)
      bild(dt, lage) {},                       // je gezeichnetem Bild (lage.aktiv: Spiel läuft)
      qualitaet(q, name) {},                   // Grafikstufe angewendet (q = CONFIG.qualitaet.stufen[name])
      groesse(b, h) {},
      neu() { zaehler = 0; },                  // neues Spiel
      lies: () => ({ zaehler }),               // Spielstand (JSON-fähig)
      wende(d) { zaehler = d.zaehler || 0; },  // Laden; {} wenn nichts gespeichert ist (auch bei Codes des Hauptspiels)
      aktion(name, wert) { return false; },    // Aktionen der Oberfläche (data-a), true = behandelt
    };
  },
};
```

`lage`: `{ raffer, reitet, drinnen (Gebäude oder null), aktiv, pausiert }`. Fehler in einer Erweiterung werden
abgefangen und einmal gemeldet (die Tests prüfen auf Konsolenfehler). Zugriff in Tests:
`window.__spiel.erweiterungen.<id>` (das von `erzeuge` gelieferte Objekt), `window.__spiel.erweiterungHinzu(def)`.

Kontext `K` (= `window.__spiel`): `szene, renderer, gelaende, physik, bewegung, f` (Zustand der Figur), `kam,
tageslauf, jahr, wetter, wirkung, himmel, dorf, bewohner, interaktion, inventar, spuren, pferd, eingabe, qualitaet,
stufe, wald, gras, hindernisse, niederschlag, umweltton, dorfton, pferdeton, natur` (gemeinsame Shader-Werte),
`figur, beine, fackel, reiten` (Getter: werden bei Änderungen neu gebaut), `ui, ton, medien, ereignisse, speicher,
einstellungen, spiel, CONFIG, WELT, DORF, aktion, zeigeHinweis, simuliere, setzeFigur, setzePferd, standDaten,
wendeStandAn, neuesSpiel`.

## Ereignisse (`K.ereignisse.an(name, fn)` liefert die Funktion zum Abmelden; `melde(name, daten)`)

| Name | Daten |
| --- | --- |
| `tritt` | Schritt der Figur: `{ x, y, z, seite, staerke, untergrund, imHaus }` |
| `huf` | Etappe E12: Hufschlag des Pferdes: `{ x, y, z, staerke, untergrund, bein }` |
| `stunde` | Wechsel der vollen Spielstunde, auch im Zeitraffer: `{ stunde (0–23), tag, raffer }` |
| `jahreszeit`, `wetter` | `{ jahreszeit, name }` bzw. `{ art, name }` |
| `ort` | Betreten/Verlassen eines Hauses: `{ haus (Kennung oder null), vorher }` |
| `interaktion` | `{ phase: 'start' \| 'ende', art, ziel, fertig }` |
| `aufgehoben`, `abgelegt`, `gereicht` | `{ art, id }`, `{ art }`, `{ art, bewohner }` |
| `gesprochen` | `{ bewohner }` |
| `tuer`, `truhe`, `laden` | `{ x, z, auf }` |
| `reiten` | `{ art: 'aufgesessen' \| 'abgestiegen' \| 'absprung' }` |
| `schlafen` | `{ phase: 'beginn' }` |
| `spiel` | `{ art: 'neu' \| 'geladen', hauptspiel }` |
| `einstellung`, `qualitaet` | `{ name, wert }` bzw. die Stufe |
| `medium`, `texturen` | Datei geladen `{ id, art }`; Texturen an/aus `{ an }` |
| `auftrag` | Etappe E8: `{ art: 'angenommen' \| 'schritt' \| 'erledigt', id }` |
| `ruf`, `handel`, `gegessen` | Etappe E8: `{ ruf, stufe }`, `{ art: 'kauf' \| 'verkauf', sache, preis }`, `{ art }` |
| `tier` | Etappe E6: `{ art: 'gestreichelt' \| 'gefuettert', tier (Kennung oder 'pferd'), gabe }` |
| `lagerfeuer` | Etappe E9: `{ art: 'entzuendet' \| 'genaehrt' \| 'erloschen', id }` |
| `pferd` | Etappe E9: `{ art: 'pfiff', ergebnis: 'ok' \| 'fern' \| 'weg' \| 'nah' \| 'angebunden' }`, `{ art: 'angebunden' \| 'losgebunden' }` |
| `fang`, `gebraten` | Etappe E9: `{ art (Fischart), wo: 'teich' \| 'bach' }`, `{ art: 'fisch' }` |
| `muehle`, `glocke` | Etappe E9: `{ art: 'beginn' \| 'ende', sieger (1 Spieler, 2 Gegner, 3 unentschieden), einsatz }`, `{ art: 'gelaeutet' }` |
| `musik` | Etappe E11: `{ art: 'beginn' \| 'ende' \| 'abbruch', stueck, grund }` (Gesang aus der Kapelle) |
| `kodex` | Etappe E7: Eintrag freigeschaltet `{ id, titel, rubrik }`; Einträge und Auslöser in `src/daten/kodex.js`, von außen `K.erweiterungen.kodex.schalte(id)` |
| `hand` | Etappe M1: Gegenstand in die rechte Hand genommen bzw. weggesteckt `{ art (oder null), vorher }` |
| `geste` | Etappe M1: `{ art: 'handschlag' \| 'umarmen', wer, neu, abgelehnt }` |
| `getrunken` | Etappe M1: `{ wo: 'wasser' }` (am Ufer getrunken) |
| `pferd` (Etappe M3) | zusätzlich `{ art: 'gefuehrt' }` und `{ art: 'losgelassen', grund: 'los' \| 'aufgesessen' \| 'wasser' \| 'weit' }` (am Zügel führen) |
| `gesprochen` (Etappe M3) | zusätzlich `kind: true` (ein Kind, kein Gespräch über Aufträge) bzw. `vomPferd: true` |
| `grafik` | Etappe M2: `{ art: 'verloren' \| 'wiederhergestellt' }` (Grafikkontext; nach der Rückkehr alles neu zeichnen, was nur einmal in eine Bildfläche gezeichnet wurde) |

## Eigene Interaktionen (`K.interaktion`)

```js
K.interaktion.registriere('angeln', {
  text: (ziel) => 'Angeln',                    // Beschriftung des Bedienelements; null = gerade nicht verfügbar
  anker: (ziel, f) => ({ x, z, gier }),        // wahlweise: Standpunkt und Blickrichtung; sonst dreht sich die Figur zum Ziel
  naehe: 0.95,                                 // wahlweise: gewünschter Abstand ohne Anker
  ablauf(c) { … return fertig; },              // je Schritt nach Weg und Ausrichten; erste Phase heißt 'beginn'
  ende(c, abgebrochen) {},                     // wahlweise: aufräumen
});
const ziel = K.interaktion.fuegeZielHinzu({ art: 'angeln', id: 'teich1', x, y, z, r: 1.5 });   // x/y/z dürfen sich ändern
K.interaktion.entferneZiel(ziel);
```

Ein Ziel mit `vorrang: 1` schiebt sich vor benachbarte Ziele (z. B. vor Sitze am selben Feuer). Etappe M1: Ziele in
einem Haus sind nur von drinnen wählbar, Ziele im Freien nur von draußen (Türen ausgenommen; `ueberall: true` hebt das
für ein eigenes Ziel auf). `registriere` nimmt zusätzlich `symbol` (Name aus `src/oberflaeche/symbole.js` oder
Funktion `(ziel) → Name`) für den Aktionsknopf.

**Angebote und Aktionsregister (Etappe M1)**: `K.interaktion.angebote` (bis zu vier Ziele, das beste zuerst; das erste
steht auf dem Aktionsknopf, die übrigen in der Auswahlleiste), `K.interaktion.waehle(i)` startet das Angebot `i`.
`K.interaktion.registriereAktion({ id, fuer: [Arten der Ziele], symbol, text(stellvertreter), naehe, anker, ablauf,
ende })` trägt eine weitere Aktion für Ziele dieser Arten ein (etwa `fuer: ['bewohner']`); der Stellvertreter (`c.ziel`)
kennt sein Ziel als `basis` und reicht `bewohner`, `tier`, `x/y/z` durch. Nur friedliche Aktionen. Gesten der
Gegenfigur: `b.geste = (b, modell, dt) => …` (true: läuft weiter), siehe `erweiterungen/aktionen.js` (`zielArm`).
`K.interaktion.setzeReichQuelle(fn)`: welcher Gegenstand einem Bewohner zuerst gereicht wird. `K.bewohner.sage(b,
text)` zeigt einen eigenen Satz in der Sprechblase; `K.bewohner.baueFigur(daten)` baut eine weitere Platzhalterfigur.
Gegenstände (`src/daten/gegenstaende.js`): `essbar` (Knopf „Essen“ im Inventar), `fest` (lässt sich nicht ablegen),
`nutzen: [aktion, text]` (eigener Knopf im Inventar, löst `aktion(name, art)` der Erweiterungen aus).
Aufträge, Leute, Preise und Rufstufen: `src/daten/auftraege.js`; Zustand über `K.erweiterungen.auftraege.zustand`.

`c`: `ziel, f, dt, t` (Zeit in der Phase), `phase, weiter(name), gedrueckt` (Bedienelement gedrückt), `stick {x, y},
raffer, pose` (Becken `x/y/z`, `gier`, `neigung`, `fuss[2]`, `hand[2]`, `handGewicht[2]`; vor jedem Aufruf steht die
Figur in Grundhaltung), `stehpose(), rechts()` (Index des rechten Arms), `seite(i), figur(), beine(), masse(),
setzeText(text)` (Beschriftung während des Ablaufs, z. B. „Aufhören“), `ego(an, gier), daten` (frei je Ablauf).
Vorbilder für Haltungen: die eingebauten Abläufe in `src/dorf/interaktion.js` (aufheben, sitzen, Brunnen).
Ziele ohne Bewegung (nur Knopfdruck) geben im Ablauf sofort `true` zurück.

Tiere (Etappe E6): Arten, Gruppen und Areale in `src/daten/tiere.js`, Zahl je Grafikstufe in `src/config/tiere.js`;
Zugriff über `K.erweiterungen.tiere` (`tiere`, `verhalten`, `voegel`, `zuwendung`). Fährten: `K.spuren.melde({ art:
'paarhufer' | 'pfote', groesse, tier, … })` schreibt in einen eigenen Ringpuffer (`K.spuren.listeTiere()`).

## Oberfläche (`K.ui`)

- `registriereSeite(id, { titel, hauptmenue, start, baue(), eingerichtet(tafel) })`: eigene Menüseite; `hauptmenue`
  und `start` sind Beschriftungen der Knöpfe im Hauptmenü bzw. auf dem Startbildschirm (oder weglassen). Knöpfe mit
  `data-a="name" data-w="wert"` lösen `aktion(name, wert)` aus, `data-s="seite"` wechselt die Seite
  (`zurueck` = zurück zum Menü bzw. Startbildschirm). `K.ui.zeigeMenue(id)`, `K.ui.seite`, `K.ui.tafel`.
- `registriereMenuepunkt({ text, aktion })`: Knopf im Hauptmenü, der eine Aktion auslöst.
- `registriereEinstellung({ name, zeile, standard })`: Zeile der Einstellungen mit einem Bedienelement `e-<name>`;
  der Wert steht in `K.einstellungen[name]`, wird gespeichert und als Ereignis `einstellung` gemeldet.
- `K.ui.hud` (Element für eigene Anzeigen), `K.ui.meldung(text, art, dauer)`, `K.zeigeHinweis(id)`.
- Etappe M1: `K.ui.meldungen` (Ebene der Meldungen über allem), `K.ui.setzeAktionTaste(text, symbol, weitere)`.
  Knöpfe nie mit `click` anbinden: `beiBeruehrung(el, fn)` (Spielbild, löst bei der Berührung aus) bzw. `tippbar(wurzel,
  finde, fn)` / `tippe(el, fn)` (rollbare Seiten, löst beim Loslassen ohne Wischen aus) aus `src/oberflaeche/tippen.js`.
- Etappe M1: Tasche und Hand: `K.erweiterungen.tasche` (`zustand.hand`, `nimmInHand(art)`, `leereHand()`, `schalte()`);
  Formen und Haltungen der Gegenstände in `src/figur/handgegenstaende.js`; `K.figur.hand` (rechts), `K.figur.handLinks`
  (Fackel). Zeit: `K.tageslauf.setzeJahresanteil(a)`, `setzeUhrzeit(h)`, danach `K.zeitSprung()`; Wetter sofort:
  `K.wetter.setzeSofort(art)`. Kamera: `K.kam.zoome(faktor)`, `K.kam.setzeZoom(wert)`, `K.kam.zustand.fernblick`.
- Etappe M2: `K.ui.sicherRand()` liefert den Sicherheitsabstand der Ränder `{ l, r, o, u }` in Bildpunkten (Safe-Area):
  Felder, die per Skript platziert werden, halten ihn ein. `K.ui.startFortschritt(anteil, text)`. Menüseiten tragen ihre
  Breite über `#menue-tafel[data-inhalt]` (erste passende Klasse aus `menue-haupt, steuerung, kodex, ueber, tasche`);
  kein `:has()` verwenden. `K.grafikKontext.verloren`; `K.ton.wecke()`. Abstände mit `hyp(a, b)` bzw. `hyp3(a, b, c)`
  aus `src/kern/mathe.js`, nicht mit `Math.hypot` (in Safari langsam).
- Etappe M3: Greifsystem: `K.figur.greifeMit('rechts' | 'links', 'offen' | 'faust' | 'hohl')` je Bild, solange etwas
  gehalten wird (vor dem Zeichnen setzt `wendeGriffAn` die Form; ohne Wunsch offen). `K.figur.hand`/`handLinks` ist die
  Mitte der Faust: Gegenstände dort mit dem Griff entlang z ansetzen (`src/figur/handgegenstaende.js`, `HALTEN[art].griff`).
  Arm per IK zu einem Weltpunkt: `K.beine.greife(arm, punkt, gewicht)`. Stoff: `K.figur.stoff` (Rock und Mantel folgen
  den Beinen; weitere Netze mit `stoff.fuegeHinzu(netz, { oben, voll, nurHinten })`).
- Etappe M3: Beim Reiten eine Aktion anbieten: `K.setzeReitAngebot(() => ({ text, symbol, tu }) | null)` (nur eine;
  derzeit „Ansprechen“ aus `vompferd.js`). Personen-Ziele: `K.interaktion.personen()`. Zügel in eine Hand:
  `K.reiten.setzeZuegelHand((i, aus) => punkt | null)`. Pferd führen: `K.pferd.verhalten.fuehre(an)`,
  `K.erweiterungen.fuehren.fuehrt`. Spuren der Leute: `K.spuren.melde({ art: 'leute', …, groesse })` (eigener Puffer).
- Etappe M4: Feuer in `K.dorf.feuer` (auch Lagerfeuer) bekommen weich überblendetes Licht (`CONFIG.dorf.feuerLicht`);
  ein Feuer mit `haus` leuchtet nur, solange die Figur in diesem Haus ist. Lichthof aller Flammen: Erweiterung
  `feuerschein` (liest `K.dorf.feuer`; `flamme`, `kraft`, `flackern`, `innen` je Feuer). Bäume: Übergang zur Fernstufe
  über `BAUM.uWaldBlende` (Kamera x, z, Beginn, Ende; `src/welt/baeume.js`), Muster `baumDither()`. Gras und Unterwuchs
  werden zur Ferne mit einer Grenze je Pflanze lichter (`CONFIG.graswelt.blende`, `unterwuchs.buschBlende/feldBlende`).
  Wassertiefe gekrümmt zwischen den Rasterpunkten: `K.gelaende.tiefeNeigung(x, z, aus)` (Gefälle der Tiefe vor der
  Teilung in Dreiecke); Attribute `boden3` (Gelände) und `aWasserNeig` (Wasser). Wege tragen `wegNass` (Tiefe, im Wasser
  unsichtbar); Gewässergrund im Bodenshader: `bodenKies()`.
- Etappe M5: Schneeschmelze um Feuer: `src/umwelt/schmelze.js` (`SCHMELZE.uSchmelze`, GLSL `schmelzeBei(p)`, in JS
  `schmelzeBei(x, z)`; Kreise setzt die Erweiterung `schmelze` aus `K.dorf.feuer`); eigene Schneeshader dort einhängen.
  Becher bzw. Krug für Abläufe: `K.interaktion.setzeGefaessHilfe({ nimm, kippe, zurueck })` (belegt die Tasche).
  Tür sperren: `K.interaktion.setzeTuerSperre((gebaeude) => true | false)` (belegen die Wachhunde). Brunnen:
  `K.dorf.setzeEimer(y)`, `setzeEimerFrei(x, y, z, kipp, gier)`, `kurbelGriff(aus)`, `K.dorf.brunnen` (winkel, frei,
  fuellung). Pferd: Maulspitze `K.pferd.animation.maul`, Eintauchen über `verhalten.zustand.tauchZiel`.
  Wachhunde: Gruppe mit `haus` (Liegeplatz und Türpunkt aus dem Gebäude), `K.erweiterungen.tiere.verhalten.tuerGesperrt(g)`.
- Etappe M6: Alle Gebäude sind begehbar. Hausrat in `src/dorf/hausrat.js` (`baueHausrat(m, h)`: neue Möbelarten dort
  ergänzen und in `daten/dorf.js` eintragen). Türen: `tuer: { x, breite, hoehe, fluegel: 2 }` für Tore; Läden und übliche
  Türen liegen in je einem gemeinsamen Netz (`dorf-laeden`, `dorf-tueren`), die Lage steht in `o.gruppe` (nicht in der
  Szene). Innenräume sind von draußen nur bei offener Tür oder offenem Laden zu sehen (oder ganz nah, `dorf.innenNah`).
  Weitere Räume eines Gebäudes: `g.raeume` ([x0, x1, z0, z1] lokal); `g.offen`: überdacht, aber für die Auswahl der Ziele
  draußen (Schmiede). Weitere Innenräume von Erweiterungen: `K.dorf.registriereInnen((x, z) => haus | null)` (das
  Gasthaus). Kirche: `g.seil` (Glockenseil im Chor), `g.glockeOrt` (Glocke im Turm), `g.kerzen`. Stalltiere nachts:
  `STALL.plaetze` (daten/tiere.js). Tröge für das Pferd: `K.dorf.trogWasser(x, z, rand)`, `trogNah(x, z, r)`.
  Gasthaus: Modul vom Nebenzweig `gasthaus` (Stand G3, 459e01d) in `src/gasthaus/`, `src/erweiterungen/gasthaus.js`,
  `src/config/gasthaus.js`, `src/daten/gasthaus*.js` (unverändert übernommen, Anleitung `gasthaus/EINBAU.md` auf dem
  Nebenzweig). Feiern: Erweiterung `gasthausfeier` (nur über die Schnittstelle des Gasthauses). Flur: Zaun und Tore in
  `FLUR.zaun`, Ernte `FLUR.ernte` (Zeit im Jahreslauf).
- Etappe M7: Ruf auf der Skala −10 … +10; Abfragen immer über `K.erweiterungen.auftraege.stufeAb(id)` bzw.
  `stufeBis(id)` mit der Kennung einer Stufe (`CONFIG.auftraege.ruf.stufen`), nie über Zahlen. Die Seite einer
  Person steht in `LEUTE[id].seite` ('dorf' (Vorgabe), 'raeuber', 'wache'). Gespräch von außen:
  `auftraege.frage(b, satz, [{ text, tu }])` (Antwort endet das Gespräch, außer tu gibt true zurück),
  `auftraege.sage(b, text)`, `auftraege.schliesse()`. Weitere Leute: Ziel der Art 'leute' mit `bewohner: b`
  (b braucht id, rolle (Satzliste `TEXTE[rolle]`), pos, modell, haelt, angesprochen, satz; wahlweise blasenHoehe).
  Bewohner lenken: `b.lenkung = (b) => ({ x, z }) | null` (src/dorf/bewohner.js; nicht für Sitzende und den Schmied).
  Hunde hetzen: `V.setzeHetze(fn)` in src/tiere/verhalten.js. Ein eigenes Feuer leuchtet über die Feuerliste des Dorfs
  (`K.dorf.feuer`, Eintrag mit `fremd: true`, nur in der Nähe der Kamera eintragen). Lichtung mit festgetretenem Boden:
  `WELT.ebenen` mit `hof` (eigener, unregelmäßiger Radius).
- **Tagesablauf (Etappe M8)**: `K.erweiterungen.alltag` mit `leute` (je Bewohner `P`: `plan`, `art`, `modus`
  'neu' | 'geht' | 'da' | 'eigen', `platz`), `nach[id]`, `woIst(id)` (Satz für Hinweise), `weg(von, nach)` (Wegpunkte
  über das Netz aus Straßen und Türankern), `planArt(P)`, `feuerSoll()`, `brennt`, `frei(a, b)`. Pläne, Wohnungen,
  Plätze in den Häusern und Ortsangaben in `src/daten/alltag.js` (Zusatz `{ winter, nurWenn: 'feuer', sonst }`).
  Bewohner führen: `b.fuehrung = (b, dt, f, gehe) => true` übernimmt die Bewegung ganz (src/dorf/bewohner.js);
  Haltungen `b.pose` 'sitzt' | 'isst' | 'liegt' | 'arbeitet' (mit `b.arbeit` 'hacke' | 'beil' | 'dreschen' | …),
  `b.bodenY` (Fußhöhe im Haus), `b.schlaeft` (dann antwortet `bewohner.sprich` mit `b.schlafSaetze`).
  `bewohner.boden(x, z)` liefert die Bodenhöhe auch in Häusern. Herde führen: `T.verhalten.setzeFuehrung(fn)`
  (src/tiere/verhalten.js; `fn(tier, stallSoll)` erlaubt den Gang in den Stall bzw. hinaus), Gatter der Weide:
  `K.erweiterungen.tiere.gatter` (`setze(0|1)`, `wert`, `mitte`). Kinder lenken: `k.lenkung = (k, dt) =>
  { x, z, tempo } | { blick } | null` (src/erweiterungen/figuren.js). Ereignisse: 'alltag' (art 'da', 'herde',
  'herdeFertig', 'andacht'), 'glocke' (art 'gelaeutet'), 'kinderspiel', 'bogen', 'ueberraschung'.
  Testschalter: `globalThis.__testAlltagAus` (Option `alltag` von `oeffne` in tests/hilfe.mjs, Standard aus) schaltet
  den Plan ab; dann gelten die festen Plätze von Stufe 4a und die Feuer brennen immer.
- **Dichter Wald (Etappe M9)**: `K.erweiterungen.dickicht` mit `dickichte` (je Dickicht `buesche` mit `kern`, `k`
  (Zylinder der Physik, `k.dickicht = true`, `k.aus` bei gefällt), `gefaellt` (Spielstunde oder null), `wuchs`),
  `versteck(t, fx, fz)`, `hatAxt()`, `naechsterStrauch(D)`, `mitBild`. Sperren, die nur für manche gelten: Körper mit
  einer Kennung anlegen und `physik.blockiert(x, z, fussY, rand, 'kennung')` überspringt sie (das Wild geht so durch
  das Dickicht). Deckung des Wilds: `T.verhalten.setzeVersteck(fn)` (src/tiere/verhalten.js; Arten mit `deckung: true`
  fliehen zu dem gelieferten Punkt und stehen dort im Zustand 'deckung'). Schwere Arbeit ohne Erholung der Ausdauer:
  `K.f.erholungPause` (Sekunden; gilt auch während eines Ablaufs). Gegenstand während eines Ablaufs in der Hand zeigen:
  `K.erweiterungen.tasche.zustand.hand` setzen und `zustand.kippen` (rad) für die Neigung; am Ende zurücksetzen.
  Ereignisse: 'dickicht' (art 'nahe', 'start', 'hieb', 'gefaellt', 'nachgewachsen', 'zuDicht'), 'wild' (art 'deckung').

## Konfiguration und Daten

- `src/config/<name>.js`: `export default { abschnitt: { … } }` wird in `CONFIG` eingehängt (doppelte Namen sind ein
  Fehler; nichts aus `src/config.js` importieren). Werte je Grafikstufe als `{ einfach, niedrig, mittel, hoch }`.
- Inhalte (Texte, Orte, Einträge) in eigenen Dateien unter `src/daten/`.

## Medien und Nachweise

1. Datei unter `public/medien/<art>/` ablegen (`texturen`, `modelle`, `ton`, `bilder`, `schrift`); Texturen höchstens
   1024 Bildpunkte Kantenlänge (JPG oder WebP, wahlweise eine kleine Fassung mit 512), Ton als MP3 oder m4a (mono,
   96–128 kbit/s; kein Ogg: Safari), Modelle als GLB.
2. Eintrag im Medien-Verzeichnis `src/daten/medien/<gruppe>.js`:
   `export default { wiese: { art: 'textur', datei: 'texturen/wiese.jpg', klein: 'texturen/wiese_512.jpg', farbraum: 'srgb' | 'linear', wiederholen: true, gruppe: 'start' } }`
3. Nachweis in `quellen/nachweise/<gruppe>.json` (Feld von Einträgen: `datei` (ein `*` am Ende fasst mehrere
   zusammen), `titel`, `urheber`, `quelle`, `lizenz`, `lizenzAdresse`, `abruf`, `nennung`, `bearbeitung`), dann
   `npm run nachweise` (erzeugt `public/medien/nachweise.json` und `CREDITS.md`; beide mit einchecken).
4. Zugriff: `K.medien.textur(id)` (sofort nutzbare `THREE.Texture`, das Bild wird nachgeladen; **null auf der Stufe
   „einfach“**: dann auf Farben zurückfallen), `K.medien.ton(id)` (Promise auf AudioBuffer, erst nach der ersten
   Berührung), `K.medien.tonFertig(id)`, `K.medien.modell(id)` (Promise auf glTF), `K.medien.bild(id)` (Adresse),
   `K.medien.lade(gruppe, fortschritt)`. Die Gruppe `start` wird vor der Freigabe der Startknöpfe geladen.

## Grafikstufen

`einfach < niedrig < mittel < hoch` (`CONFIG.qualitaet.stufen`): `sichtweite, schatten, schattenRadius, pixel, pflanzen,
partikel, texturen` (größte Kantenlänge, 0 = keine), `anisotropie, nachbearbeitung, schattenTakt, wasser, vegetation`
(Detailgrad 0–2). Jede Verschönerung muss auf „einfach“ abgeschaltet oder vereinfacht sein und einen Wechsel der
Stufe zur Laufzeit überstehen (Ereignisse `qualitaet` und `texturen`).

## Tests und Notizen

- Je Etappe eine Testdatei `tests/x-<name>.mjs` (Muster: `tests/x-grundlage.mjs`); `npm test` (`tests/alle.mjs`)
  findet sie von selbst. Vorher bauen (`npm run build`). `TEST_PORT` wählt den Port.
- Je Etappe eine Notiz `experiment/etappen/<Kennung>-<name>.md`; Stand in `experiment/PLAN.md` nachführen.
