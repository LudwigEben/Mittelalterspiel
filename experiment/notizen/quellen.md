# Externe Quellen: Beschaffungswege und Fundstellen

Stand 2026-12-15/16. Ermittelt von zwei Erkundern (Bild, Ton), die vor Abschluss ihrer Notizen abbrachen; die Angaben
stammen aus ihren Protokollen. „geprüft“ heißt: Abruf aus dieser Sitzung ausprobiert bzw. Lizenztext in der Quelle
gelesen. Vor dem Einbinden einer Datei ist ihre Lizenz in der Quelle erneut zu lesen und im Nachweis festzuhalten.

## Beschaffungswege aus der Cloud-Sitzung (geprüft)

Geht:
- einzelne Dateien über `https://raw.githubusercontent.com/<owner>/<repo>/<commit>/<pfad>` (curl)
- öffentliche Repositories klonen: `git clone --depth 1 --filter=blob:none --no-checkout <url>`, dann
  `git ls-tree -r --name-only HEAD` (Dateibaum) und `git sparse-checkout set --no-cone '<muster>'` + `git checkout`
- Git-LFS-Dateien über `https://media.githubusercontent.com/media/<owner>/<repo>/<commit>/<pfad>`
- npm-Pakete (`npm pack <name>` bzw. Tarball von registry.npmjs.org), sourceforge.net (Downloads samt Spiegel), gitlab.com
- Suche über das öffentliche GitHub: `gh api -X GET search/repositories -f q=…` und `search/code` (wenige Anfragen je Minute)

Geht nicht (Proxy bzw. Sitzung): codeload-ZIPs und `gh api repos/…` fremder Repositories, GitHub-Release-Dateien,
dl.polyhaven.org, api.polyhaven.com, ambientcg.com, freesound.org, commons.wikimedia.org, opengameart.org – weder per
curl noch per WebFetch. Poly Haven und ambientCG sind damit nur über Spiegel in GitHub-Repositories erreichbar.

Werkzeuge im Container: ffmpeg/ffprobe, ImageMagick (convert, montage), git-lfs, Python 3 mit PIL und numpy.
Hilfsskripte der Erkunder: `werkzeuge/erkundung/` (Dateibaum eines Repositories, Abruf mit Protokoll, glTF-Kennzahlen,
Vorschaubilder von Modellen ohne Grafikkarte, Kennzahlen von Tondateien; Pfade darin bei Bedarf anpassen).

## Bild: Texturen

| Quelle | Inhalt | Lizenz (laut Quelle) | Stand |
| --- | --- | --- | --- |
| `stuntrally/stuntrally3`, `data/textures/terrain/` | 328 kachelbare Fototexturen 1024² mit Normalen (`*_d.jpg`, `*_n.jpg`, teils `*_h.jpg`): grass_green, grass_ground, grass_mix, grass_rocky, grass_autumn_orn, ground_leaves, ground_ferns, ground_mud/mud2/mud3, ground_dirty, ground_dry, moss_ground, moss_plants, snow1/snow3/snow_bumpy, snow_grass, snow_mud, stones_gray/brown, mntn_gray/dark/brown/forest | CC0 (Originale Nobiax/yughues „Free tiling textures pack“, bearbeitet von CryHam, ebenfalls CC0; `_terrain.txt` im Verzeichnis) | Abruf und Lizenztext geprüft; sehr gut geeignet |
| `stuntrally/stuntrally3`, `data/textures/grass/` | Gras- und Blumenbüschel als PNG mit Alpha (grass2 … grass20, grassForest, grassWinter, flower01–03) | überwiegend CC0 (yughues „Plants textures pack 01–04“); einzelne neuere Dateien CC BY: je Datei in `_grass.txt` nachsehen; `grassForest`/`grassWinter` gehen auf eine Vorlage unklarer Lizenz zurück (nicht verwenden) | Abruf geprüft |
| `stuntrally/stuntrally3`, `data/models/trees/` | Rinde und Laub als Texturen: beech_bark1/2 (+_n), beech_leaves.png, elm_bark, elm_leaves, oak_bark (+_n), oak_leaves.png, oak_branch.png, pine_full.png | Buche, Ulme, Eiche: CC BY 4.0 (LordSamueliSolo/LadyLionStudios, Sketchfab; `_trees.txt`); Kiefern (`pine_*`): in `_trees.txt` ohne Urheber und Lizenz, deshalb nicht verwenden. Modelle liegen im Ogre-Format vor (nicht direkt nutzbar), die Texturen sind nutzbar | Abruf geprüft |
| `stuntrally/stuntrally3`, `data/models/bush/` | Busch- und Farntexturen (bush01–05, fern, fern2, blueberry) | Büsche CC0 (yughues), Farn CC BY 3.0 (yughues) | Abruf geprüft |
| `TokisanGames/Terrain3D`, `project/demo/assets/textures/` | ambientCG Ground037 und Rock023, gepackt als PNG (Farbe+Höhe, Normale+Rauheit) | CC0 (ambientCG) | Abruf geprüft |
| `pmndrs/market-assets`, `pmndrs/assets` | Materialien und HDRIs (teils Poly Haven) | je Datei prüfen | nur Dateibaum gesichtet |

Noch ohne Fundstelle: Strohdach, Lehmputz/Flechtwerk, Schindeln, Bruchsteinmauer, Stoffe. Ersatz: prozedural im Canvas
erzeugen oder aus den Bodentexturen ableiten; `0ad/0ad` (CC BY-SA 3.0) und das OpenMW-Beispielpaket auf gitlab
(`OpenMW/example-suite`, Lizenzen in `AUTHORS.md`) wären weitere Kandidaten (ungeprüft).

## Bild: Modelle (alle stilisiert, wenige Dreiecke)

| Quelle | Inhalt | Lizenz | Stand |
| --- | --- | --- | --- |
| `castle-engine/castle-engine`, `examples/3d_games/walking_adventure/data/quaternius/` | Quaternius: Tiere als glTF mit Skelett und Animationen (Horse, Bull …), Dorfteile (Prop_Crate …), Bäume, Felsen | CC0 (`License.txt`) | Abruf geprüft; Pferd, Stier, Hirsch, Fuchs wirken naturnah, der Hase ist comichaft (nicht verwenden) |
| `castle-engine/demo-models`, `animation/gltf_skinned_animation/animals_from_quaternius/` | weitere animierte Tiere (Stag, Bunny, Fox …) | CC0 | Abruf geprüft |
| `ETdoFresh/kenney.nl` (Spiegel der Kenney-Pakete) | natureKit 2.1 (Felsen, Pflanzen, Baumstümpfe, Stege), fantasy-town-kit, furniturekit, castle-kit als GLB | CC0 (Kenney) | Abruf geprüft; sehr schlicht, eher für Felsen und Kleinteile |
| `KayKit-Game-Assets/KayKit-Dungeon-Remastered-1.0` | Fass, Fässchen, Truhe, Hocker, Tisch, Bett, Regal, Teller | CC0 | Abruf geprüft; Stil kantig, auf Fantasy-Anmutung achten |
| `KhronosGroup/glTF-Sample-Assets`, `Models/Fox/` | Fuchs mit Skelett und drei Bewegungen (Survey, Walk, Run), 163 KB | Modell CC0 (PixelMannen), Skelett und Bewegungen CC BY 4.0 (tomkranis), Umwandlung CC BY 4.0 (`README.md`, `LICENSE.md`) | in E6 verwendet |
| `castle-engine/castle-engine`, `examples/physics/physics_throw_chickens/data/quaternius/Bull.gltf` | Quaternius-Stier mit 13 Bewegungen (in den Fundstellen oben fehlen Schaf, Schwein, Hund, Huhn, Reh: nicht erreichbar) | CC0 (`AUTHORS.md`) | in E6 verwendet, ebenso `Stag.gltf` aus `demo-models` |

## Ton

Safari auf dem iPad spielt Ogg Vorbis nicht verlässlich: Tondateien für das Spiel mit ffmpeg nach MP3 oder AAC (m4a)
wandeln, mono, 96–128 kbit/s; Schleifen mit kurzer Überblendung abspielen.

| Quelle | Inhalt | Lizenz (laut Quelle) | Stand |
| --- | --- | --- | --- |
| `facebookincubator/Meta-open-sound`, `corpora/oculus-audio-pack/` | „Oculus Audio Pack 1“: 289 Klänge (Ogg, 48 kHz), darunter Umgebungsschleifen (AMBForst_Forest, AMBForst_ForestBirds, AMBForst_Night, AMBFarm_FarmGeneric, AMBLake_LakeShore), Schritte auf sechs Untergründen, Türen, Wasser, Wind, Regen; Beschreibungen in `index/*.json` | CC BY 4.0 (Namensnennung) | geklont, Lizenz gelesen |
| `dinamika-games/steppe-rescue`, `assets/sounds/` (LFS) | hoof, hooves_walk/trot/gallop, snort, whinny, sheep_1/2, lark, swallow, meadow, wind (Ogg) | Zuschnitte aus CC0-Aufnahmen von freesound (Herkunft je Datei in `dev/sounds/sources.json` und `THIRD_PARTY_NOTICES.md`); Repository MIT | Abruf über media.githubusercontent.com geprüft |
| `0ad/0ad`, `binaries/data/mods/public/audio/` | Tiere (cattle, chicken, horse, pig, sheep), Reiterschritte, Einzelschritte je Untergrund (grass, gravel, rock, sand, snow, wood), Umgebung (dayscape temperate, rain, wind, windleaves, windstorm, thunder, river), Hof- und Schmiedeklänge, Holzfällen, Hacke, Tor | CC BY-SA 3.0, Wildfire Games (`audio/LICENSE.txt`) | Proben geladen |
| `rafaelmardojai/blanket`, `data/resources/sounds/` | lange Umgebungsschleifen (birds, rain, storm, stream, summer-night, wind, fireplace …) | je Klang CC0 oder CC BY, Tabelle in `SOUNDS_LICENSING.md` | geklont |
| `karolpiczak/ESC-50` | 2000 Fünf-Sekunden-Ausschnitte (Hahn, Henne, Schaf, Kuh, Schwein, Krähe, Frosch, Kirchenglocken, knarrende Holztür, knisterndes Feuer, Regen, Wind …) | je Ausschnitt CC0, CC BY oder CC BY-NC: Tabelle in `LICENSE` (NC-Stücke nicht verwenden) | Abruf geprüft |
| Kenney-Tonpakete (Spiegel z. B. `Boyquotes/kenney-rpg-audio-for-godot`, `…impact-sounds…`) | Schritte, Tür, Stoff, Metall, Buch, Aufschläge, Oberflächenklänge | CC0 | geklont |
| `luanti-org/minetest_game`, `mods/*/sounds/` | Türen, Feuer, Wasser, Schritte | je Datei, meist CC BY-SA 3.0 (README je Mod) | gesichtet |
| `StarKnightt/valley-ride`, `public/assets/audio/` | Umgebung (birds, campfire, forest morning, night crickets, river) | je Datei in dessen `CREDITS.md` nachsehen | nur gesichtet |

ElevenLabs (Geräuscherzeugung über das Konto des Nutzers) ist als Werkzeug vorhanden, wurde aber nicht benutzt: Jede
Erzeugung kostet Guthaben, und die echten Aufnahmen oben decken den Bedarf.

## Musik und Schrift (Etappe E11)

- Choralmelodien als gabc- und LilyPond-Dateien: `eRgo35/graduale-romanum` (CC0 1.0, Umschriften aus GregoBase),
  Abruf über `raw.githubusercontent.com` mit festem Commit; verwendet: `shared/gabc/salve-regina.gabc` und
  `shared/scores/salve-regina.ly` (Commit `0d310f83e7dd9eddef34d4f7040a1d958d5b7cf1`). Der Dateikopf nennt je Stück
  die Choralbücher, teils eine Datierung (Kyrie XI: 14. bis 16. Jahrhundert, deshalb nicht verwendet).
- Weltliche Lieder der Zeit: im Mutopia-Archiv (`MutopiaProject/MutopiaProject`, Dateiliste über einen Klon ohne
  Inhalte) kein Treffer für Walther, Neidhart, Hildegard, Carmina, Cantigas, Estampie. Die GitHub-Suche ist aus der
  Sitzung nicht nutzbar (nur das eigene Repository), andere Notenarchive sind nicht erreichbar.
- Schriften: `@fontsource/vollkorn` und `@fontsource/uncial-antiqua` (SIL OFL 1.1, Lizenztext im Paket).

## Etappe F: Figur (Bewegung, Stoff, Gesicht, Hand, Kleidung)

Nur Suchauszüge, keine Seite geöffnet (außerhalb der Netzfreigabe); Einzelheiten und Verwendung in
`experiment/notizen/figur-recherche.md`.
- Gangbild: `https://medicine.missouri.edu/sites/default/files/pm-r/Normal_Gait.pdf`, `https://pmc.ncbi.nlm.nih.gov/articles/PMC555760/table/T3`,
  `https://pubmed.ncbi.nlm.nih.gov/11840116/`, `https://www.physio-pedia.com/Running_Biomechanics`.
- Sprint: Wikipedia „Biomechanics of sprint running“, `https://eprints.leedsbeckett.ac.uk/id/eprint/7810/1/KinematicFactorsAssociatedWithStartPerformanceInWorldClassMaleAM-WALKER.pdf`.
- Atmen und Blinzeln: `https://www.meddean.luc.edu/lumen/MedEd/medicine/pulmonar/apd/pp.htm`, `https://my.clevelandclinic.org/health/body/blinking`.
- Stoff: `https://www.academia.edu/114764739/Position_based_dynamics`, Arm-Blog „Clothing simulation to mobile“.
- Gesicht: `https://head-face-med.biomedcentral.com/articles/10.1186/s13005-015-0064-y`, `https://lifedrawing.academy/life-drawing-academy-news/51-portrait-drawing-rules`.
- Hand: `https://synapse.koreamed.org/articles/1516087497`, `https://apps.dtic.mil/sti/pdfs/ADA244533.pdf`.
- Deutscher Orden und Waffenrock: `https://www.tu-chemnitz.de/monsax/klosterleben/kl_orden/or_deutsch.html`,
  `https://www.worldhistory.org/trans/de/1-17154/deutschritter/`, `https://www.worldhistory.org/Medieval_Knight/`.
- Reitsitz: `https://kpu.pressbooks.pub/ancientandmedievalworld/chapter/the-pictorial-evidence/`.

## Noch nicht erkundet

Weltliche Musik der Zeit als Notenfolgen (Palästinalied u. a.), gemeinfreier
Bildschmuck aus Handschriften (Wikimedia ist von hier nicht erreichbar), historische Vorlagen für Dorf und Alltag.
