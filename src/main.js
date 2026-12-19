// Zusammenbau des Spiels und Hauptschleife.
import * as THREE from 'three';
import { CONFIG, VERSION } from './config.js';
import { WELT } from './daten/welt.js';
import { HINWEISE, MELDUNGEN } from './daten/hinweise.js';
import { DORF } from './daten/dorf.js';
import { SACHEN, AUSSTATTUNG_KNAPPE, AUSSTATTUNG_STANDARD } from './daten/gegenstaende.js';
import { erzeugeDorf } from './dorf/dorf.js';
import { erzeugeInteraktion } from './dorf/interaktion.js';
import { erzeugeBewohner } from './dorf/bewohner.js';
import { erzeugeDorfton } from './ton/dorfton.js';
import { erzeugeEreignisse } from './kern/ereignisse.js';
import { erzeugeErweiterungen } from './kern/erweiterungen.js';
import { erzeugeMedien } from './kern/medien.js';
import { erzeugeGelaende } from './welt/gelaende.js';
import { erzeugeHindernisse } from './welt/hindernisse.js';
import { erzeugeWald, erzeugeGras } from './welt/vegetation.js';
import { erzeugePhysikwelt } from './physik/physikwelt.js';
import { erzeugeFigurbewegung } from './physik/figurbewegung.js';
import { erzeugeFigur, setzeFigurStufe, stoffKlasseVon } from './figur/figur.js';
import { erzeugeBeinanimation } from './figur/beine.js';
import { erzeugeKamera } from './figur/kamera.js';
import { erzeugeTageslauf } from './umwelt/tageslauf.js';
import { erzeugeHimmel } from './umwelt/himmel.js';
import { erzeugeFackel } from './umwelt/fackel.js';
import { erzeugeEingabe } from './eingabe/eingabe.js';
import { erzeugeOberflaeche } from './oberflaeche/oberflaeche.js';
import { tippe } from './oberflaeche/tippen.js';
import { erzeugeSpeicher } from './speichern/speicher.js';
import { erzeugeQualitaet } from './kern/qualitaet.js';
import { erzeugeDiagnose } from './kern/diagnose.js';
import { erzeugeTon } from './ton/ton.js';
import { erzeugePferdeton } from './ton/pferdeton.js';
import { erzeugePferdmodell } from './pferd/pferdmodell.js';
import { erzeugePferdbewegung } from './pferd/pferdbewegung.js';
import { erzeugePferdanimation } from './pferd/pferdanimation.js';
import { erzeugeReiten } from './pferd/reiten.js';
import { erzeugePferdverhalten } from './pferd/pferdverhalten.js';
import { erzeugeSpuren } from './umwelt/spuren.js';
import { erzeugeSpritzer } from './umwelt/spritzer.js';
import { erzeugeWasserringe } from './umwelt/wasserringe.js';
import { erzeugeJahr } from './umwelt/jahr.js';
import { erzeugeWetter } from './umwelt/wetter.js';
import { erzeugeUmweltwirkung } from './umwelt/wirkung.js';
import { erzeugeNiederschlag } from './umwelt/niederschlag.js';
import { erzeugeUmweltton } from './ton/umweltton.js';
import { NATUR } from './umwelt/natur.js';
import { naturWerte } from './umwelt/laub.js';
import { erzeugeInventar } from './inventar/inventar.js';
import { erzeugeBaukasten } from './oberflaeche/baukasten.js';
import { AUSSEHEN_STANDARD, HAUTTOENE, HAARFARBEN, GESICHTER, HAARLAENGEN, HAARSTILE, BAERTE, GESICHTSREGLER } from './daten/aussehen.js';
import { FELLFARBEN, MAEHNENFARBEN } from './daten/pferde.js';
import { hyp } from './kern/mathe.js';

const leinwand = document.getElementById('leinwand');
// Startzeiten (Etappe M2): Abschnitte des Aufbaus in Sekunden seit dem Aufruf der Seite; die Diagnose zeigt sie,
// damit sich die Ladezeit auf dem iPad ablesen lässt
const startZeit = { modul: performance.now() / 1000, abschnitte: [] };
const zeitmarke = (name) => { startZeit.abschnitte.push([name, performance.now() / 1000]); };
const speicher = erzeugeSpeicher();
const ton = erzeugeTon();

// Einstellungen (bleiben unabhängig vom Spielstand erhalten)
// Mega-Auftrag R1: „Kamera folgt der Blickrichtung“ und „Steuerung nach Blickrichtung der Figur“ sind Standard.
// Ältere Speicher enthalten alle Einstellungen samt dem alten Standard „aus“, ohne Unterschied zur eigenen Wahl; sie
// erhalten einmalig den neuen Standard (stand < 2), danach gilt jede Wahl dauerhaft. Gespeichertes „an“ bleibt an.
const einstellungenGespeichert = speicher.ladeEinstellungen();
const einstellungen = {
  qualitaet: 'auto', lautstaerke: CONFIG.ton.lautstaerke, stumm: false, empfindlichkeit: 1,
  stundenDauer: CONFIG.zeit.echtSekundenProSpielstunde / 60,   // Echtminuten je Spielstunde
  nachtHelligkeit: CONFIG.nacht.helligkeit,
  hinweise: true, gesehen: {}, diagnose: false, kameraFolgt: true, figurSteuerung: true,
  kameraDaempfung: CONFIG.kamera.folgen.daempfung,
  ...einstellungenGespeichert,
};
if ((einstellungenGespeichert.stand || 1) < 2) { einstellungen.kameraFolgt = true; einstellungen.figurSteuerung = true; }
einstellungen.stand = 2;
if (!(einstellungen.kameraDaempfung >= CONFIG.kamera.folgen.daempfungMin && einstellungen.kameraDaempfung <= CONFIG.kamera.folgen.daempfungMax)) einstellungen.kameraDaempfung = CONFIG.kamera.folgen.daempfung;
if (!CONFIG.zeit.stundenDauerWahl.includes(einstellungen.stundenDauer)) einstellungen.stundenDauer = CONFIG.zeit.echtSekundenProSpielstunde / 60;
const sichereEinstellungen = () => speicher.speichereEinstellungen(einstellungen);

const ui = erzeugeOberflaeche(document.getElementById('ui'), aktion);
ui.setzeEinstellungen(einstellungen);

let diagnose = null;
const spiel = { laeuft: false, pausiert: false, spielzeit: 0, seitErinnerung: 0, autoUhr: 0 };

// Ladeanzeige (Etappe M2): Fortschritt des Aufbaus auf dem Startbildschirm. Zwischen den Abschnitten kommt der Browser
// kurz zum Zeichnen (nach dem nächsten Bild, spätestens nach 120 ms, auch wenn die Seite verdeckt ist).
function ladeSchritt(anteil, text) {
  ui.startFortschritt(anteil, text);
  return new Promise((weiter) => {
    let fertig = false;
    const los = () => { if (!fertig) { fertig = true; setTimeout(weiter, 0); } };
    requestAnimationFrame(los); setTimeout(los, 120);
  });
}

async function baue() {
  await ladeSchritt(0.03, 'Das Gelände wird aufgebaut …');
  const renderer = new THREE.WebGLRenderer({
    canvas: leinwand, antialias: devicePixelRatio < 2, powerPreference: 'high-performance',
  });
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  const szene = new THREE.Scene();
  // Experiment: Ereignisbus, Medien (externe Dateien) und Erweiterungen (src/erweiterungen/)
  const ereignisse = erzeugeEreignisse();
  const medien = erzeugeMedien({ ton, ereignisse, renderer });
  let erweiterungen = null, ortAlt = null, wetterAlt = null, stundeAlt = null;
  const lage = { raffer: false, reitet: false, drinnen: null, aktiv: false, pausiert: false };

  // Welt
  const gelaende = erzeugeGelaende(WELT);
  const physik = erzeugePhysikwelt(gelaende);
  const hindernisse = erzeugeHindernisse(WELT, gelaende, physik);
  const wald = erzeugeWald(WELT, gelaende, physik);
  const gras = erzeugeGras(WELT, gelaende);
  szene.add(gelaende.gruppe, hindernisse.gruppe, wald.gruppe, gras.netz);
  zeitmarke('Gelände und Wald');
  await ladeSchritt(0.35, 'Das Dorf wird aufgebaut …');
  // Dorf (erfundener Weiler): Gebäude, Feuerstellen, Gegenstände, Bewohner und ihre Geräusche
  const dorfton = erzeugeDorfton(ton);
  const naeheZu = (p, weite) => Math.max(0, 1 - hyp(p.x - f.pos.x, p.z - f.pos.z) / weite);
  // (Mega-Auftrag N2) Nässe an einer Stelle für Spuren und Klang (die Wirkung entsteht weiter unten)
  const nassStelle = { art: null, nass: 0, matsch: 0, pfuetze: 0, tiefe: 0 };
  const glattNass = (nb) => { const v = Math.max(0, Math.min(1, (Math.max(nb.nass * 0.75, nb.matsch) - CONFIG.naesse.klang.schmatzenAb) / (1 - CONFIG.naesse.klang.schmatzenAb))); return v * v * (3 - 2 * v); };
  let wirkungRef = null;
  const dorf = erzeugeDorf(DORF, gelaende, physik, (art, d) => { dorfton.spiele(art, naeheZu(d, 16), d.auf, d); ereignisse.melde(art, d); });
  const bewohner = erzeugeBewohner(DORF, dorf, gelaende, physik, (art, d) => {
    // (Etappe M3: Schritte der Bewohner hinterlassen im Schnee, Matsch und Sand Spuren, wie die der Figur)
    if (art === 'tritt') { if (naeheZu(d, CONFIG.spuren.leuteWeite) > 0 && !dorf.innen(d.x, d.z)) spuren.melde({ art: 'leute', x: d.x, y: d.y, z: d.z, gier: d.gier, seite: d.seite, untergrund: gelaende.untergrund(d.x, d.z), groesse: d.groesse, zeit: tageslauf.zustand.stunden, nass: wirkungRef ? wirkungRef.boden(d.x, d.z, nassStelle).nass : undefined }); return; }
    dorfton.spiele(art, naeheZu(d, 30), true, d);
  });
  szene.add(dorf.gruppe, bewohner.gruppe);
  zeitmarke('Dorf');
  await ladeSchritt(0.45, 'Figur, Pferd und Umwelt …');

  // Umwelt
  const tageslauf = erzeugeTageslauf();
  const himmel = erzeugeHimmel(szene, tageslauf);
  // Jahreszeiten, Wetter und ihre Wirkung auf die Bewegung
  const jahr = erzeugeJahr(tageslauf);
  const umweltton = erzeugeUmweltton(ton);
  const wetter = erzeugeWetter(tageslauf, jahr, (name, d) => { if (name === 'donner') umweltton.donner(d.naehe); });
  const wz = wetter.zustand;
  const wirkung = erzeugeUmweltwirkung(wetter, tageslauf);
  gelaende.setzeUeberzug((art, x, z) => wirkung.untergrund(art, x, z));
  wirkung.setzeGelaende(gelaende); wirkungRef = wirkung;
  const niederschlag = erzeugeNiederschlag(szene);

  // Figur: Bewegung und Kamera; Modell, Beinanimation, Fackel und Reiten hängen von Aussehen und
  // Ausrüstung ab und werden in baueFigur (weiter unten) erzeugt und bei Änderungen neu gebaut
  const bewegung = erzeugeFigurbewegung(gelaende, physik, wirkung);
  let figurEreignis = () => {};     // Schritte der Figur (Wasser, Spuren, Geräusche)
  const kam = erzeugeKamera(physik, gelaende);
  const f = bewegung.zustand;
  const inventar = erzeugeInventar();
  let merkmale = { ...AUSSEHEN_STANDARD }, traglast = inventar.werte();
  let figur = null, beine = null, fackel = null, reiten = null, rz = { zustand: 'frei', anteil: 0 };
  // Interaktion mit Dingen und Dorfbewohnern (Abläufe mit Ankerpunkten)
  let egoVor = null, drinnen = null, feuerWaerme = 0, feuerAbstand = Infinity;
  let reitAngebot = null;   // Etappe M3: () => { text, symbol, tu } oder null (Aktion beim Reiten)
  const interaktion = erzeugeInteraktion({
    dorf, bewegung, physik, inventar, figur: () => figur, beine: () => beine, fackelAn: () => fackel.zustand.an, fackel: () => fackel, szene: () => szene,
    rufe: (name, d) => interaktionsEreignis(name, d),
  });
  interaktion.setzeZiele(bewohner.ziele);
  function interaktionsEreignis(name, d) {
    // (Beginn und Ende eines Ablaufs sowie die Ergebnisse gehen auch an die Erweiterungen)
    if (name === 'start' || name === 'ende') { ereignisse.melde('interaktion', { phase: name, ...d }); return; }
    if (name === 'aufgehoben') ereignisse.melde('aufgehoben', { art: d.art, id: d.id });
    else if (name === 'gereicht') ereignisse.melde('gereicht', { art: d.art, bewohner: d.bewohner });
    else if (name === 'sprich') ereignisse.melde('gesprochen', { bewohner: d });
    else if (name === 'schlafen') ereignisse.melde('schlafen', { phase: 'beginn' });
    if (name === 'fackel') ui.setzeFackel(fackel.setze(true));
    else if (name === 'schlafen') { if (fackel.zustand.an) ui.setzeFackel(fackel.setze(false)); tageslauf.warteBis(6); }
    else if (name === 'ego') {
      // Blick aus dem Fenster: vorübergehend Ego-Sicht in Richtung der Öffnung
      if (d.an) { egoVor = kam.zustand.modus; kam.zustand.modus = 'ego'; kam.zustand.gier = d.gier; kam.zustand.neigung = -0.05; }
      else if (egoVor) { kam.zustand.modus = egoVor; egoVor = null; }
      figur.setzeEgo(kam.zustand.modus === 'ego');
    } else if (name === 'aufgehoben') ui.meldung(`${SACHEN[d.art].name} aufgenommen.`, 'gut', 2500);
    else if (name === 'halte') bewohner.halte(d);
    else if (name === 'sprich') bewohner.sprich(d);
    else if (name === 'gereicht') { bewohner.danke(d.bewohner); ui.meldung(`${SACHEN[d.art].name} überreicht.`, '', 2500); }
    // (Etappe M5: am Brunnen getrunken: erfrischt wie Wasser am Ufer)
    else if (name === 'getrunken') { f.ausdauer = Math.min(f.ausdauerMax, f.ausdauer + CONFIG.dorf.brunnen.ausdauer); ui.meldung('Das Brunnenwasser ist kalt und frisch.', 'gut', 2500); ereignisse.melde('getrunken', { wo: d.wo }); }
    else if (name === 'ton') dorfton.spiele(d.art, naeheZu(d, 16), true, d);
  }

  // Pferd: Modell, Bewegung, Animation, Töne, Spuren und Wasserspritzer
  const P = CONFIG.pferd;
  const spuren = erzeugeSpuren(szene, gelaende);
  const spritzer = erzeugeSpritzer(szene);
  const ringe = erzeugeWasserringe(szene);
  const WE = CONFIG.wasserEffekte;
  // Schritt im flachen Wasser: Ring und Spritzer an der Fußposition
  figurEreignis = (name, d) => {
    if (name !== 'tritt') return;
    const tiefe = gelaende.wassertiefe(d.x, d.z);
    // Tritt: Geräusch je Untergrund; auf weichem Boden bleibt ein Abdruck
    // (im Haus: Holzboden, keine Abdrücke)
    const imHaus = !!dorf.innen(d.x, d.z);
    const art = tiefe > 0.03 ? 'flachwasser' : imHaus || d.y > gelaende.hoehe(d.x, d.z) + 0.06 ? 'hindernis' : gelaende.untergrund(d.x, d.z);
    // (Mega-Auftrag N2: Auf nassem Boden tritt der trockene Grundklang zurück; Schmatzen und Platschen legt die Erweiterung
    // „nassboden“ darüber)
    const nbT = wirkung.boden(d.x, d.z, nassStelle), nassT = imHaus ? 0 : glattNass(nbT);
    umweltton.schritt(art, (f.schleicht ? 0.12 : d.staerke) * (1 - CONFIG.naesse.klang.grundLeiser * nassT));
    ereignisse.melde('tritt', { x: d.x, y: d.y, z: d.z, seite: d.seite, staerke: d.staerke, untergrund: art, imHaus });
    // (Mega-Auftrag N2: die Nässe an der Stelle bestimmt die Tiefe des Abdrucks)
    if (tiefe <= 0.03 && !imHaus) spuren.melde({ art: 'fuss', x: d.x, y: d.y, z: d.z, gier: d.gier, seite: d.seite, untergrund: art, gewicht: bewegung.last().kg, zeit: tageslauf.zustand.stunden, nass: nbT.nass });
    if (tiefe <= WE.ringAb) return;
    const pegel = gelaende.wasserpegel(d.x, d.z);
    ringe.ring(d.x, pegel, d.z, 0.4 + 0.6 * d.staerke, 0.6 + 0.5 * d.staerke);
    spritzer.spritze(d.x, pegel, d.z, Math.round(WE.tropfenJeTritt * (0.4 + 1.2 * d.staerke)), d.staerke);
  };
  // Schwimmen: Ringe um die Figur, Spritzer bei Armzug und Beinschlag; Landung im Wasser
  const wasserUhr = { ring: 0, bein: 0, zug: 0, pferd: 0 };
  function wasserFigur(dt) {
    if (f.gelandet > 0 && (f.schwimmt || f.wattiefe > 0.25)) {
      const pegel = gelaende.wasserpegel(f.pos.x, f.pos.z);
      ringe.ring(f.pos.x, pegel, f.pos.z, 1, 1.6); ringe.ring(f.pos.x, pegel, f.pos.z, 0.7, 0.9);
      spritzer.spritze(f.pos.x, pegel, f.pos.z, WE.tropfenLandung, 1);
    }
    if (!f.schwimmt) { wasserUhr.zug = Math.floor(beine.schwimmPhase * 2); return; }
    const anteil = Math.min(1, f.tempo / CONFIG.wasser.schwimmTempo), sg = Math.sin(f.gier), cg = Math.cos(f.gier), pegel = f.wasserY;
    wasserUhr.ring -= dt;
    if (wasserUhr.ring <= 0) {
      wasserUhr.ring = WE.ringSekRuhe + (WE.ringSekBewegt - WE.ringSekRuhe) * anteil;
      ringe.ring(f.pos.x + sg * 0.25, pegel, f.pos.z + cg * 0.25, 0.45 + 0.4 * anteil, 1.1);
    }
    // Armzug: Die Hand taucht vor der Figur ein
    const zug = Math.floor(beine.schwimmPhase * 2);
    if (zug !== wasserUhr.zug) {
      wasserUhr.zug = zug;
      const seite = zug % 2 === 0 ? 1 : -1, hx = f.pos.x + sg * 0.65 + cg * seite * 0.2, hz = f.pos.z + cg * 0.65 - sg * seite * 0.2;
      ringe.ring(hx, pegel, hz, 0.35 + 0.5 * anteil, 0.55);
      spritzer.spritze(hx, pegel, hz, Math.round(WE.tropfenArmzug * (0.4 + anteil)), 0.2 + 0.5 * anteil);
    }
    // Beinschlag hinter der Figur
    wasserUhr.bein -= dt * anteil;
    if (wasserUhr.bein <= 0 && anteil > 0.25) {
      wasserUhr.bein = WE.beinschlagSek;
      spritzer.spritze(f.pos.x - sg * 0.85, pegel, f.pos.z - cg * 0.85, WE.tropfenBeinschlag, 0.25 * anteil);
    }
  }
  function wasserPferd(dt) {
    if (!pz.schwimmt) return;
    wasserUhr.pferd -= dt * (0.3 + Math.min(1, pz.tempo / P.wasser.schwimmTempo));
    if (wasserUhr.pferd > 0) return;
    wasserUhr.pferd = WE.pferdRingSek;
    const sg = Math.sin(pz.gier), cg = Math.cos(pz.gier);
    ringe.ring(pz.pos.x + sg * 0.5, pz.wasserY, pz.pos.z + cg * 0.5, 0.8, 1.7);
    spritzer.spritze(pz.pos.x + sg * 0.9, pz.wasserY, pz.pos.z + cg * 0.9, WE.pferdTropfen, 0.35);
  }
  const pferdeton = erzeugePferdeton(ton);
  const pModell = erzeugePferdmodell();
  szene.add(pModell.wurzel, pModell.beinGruppe);
  const pBewegung = erzeugePferdbewegung(gelaende, physik, wirkung);
  const pz = pBewegung.zustand;
  let hufZaehler = 0;
  // Lautstärke nach Abstand zur Kamera
  const naehe = () => Math.max(0, Math.min(1, 1.15 - kam.kamera.position.distanceTo(pz.pos) / 45));
  const pAnimation = erzeugePferdanimation(pModell, physik, gelaende, (name, d) => {
    if (name === 'huf') {
      // Hufschlag: Klang je Untergrund, Abdruck (Daten), Wasserspritzer im flachen Wasser
      const tiefe = gelaende.wassertiefe(d.x, d.z);
      const art = tiefe > 0.03 ? 'flachwasser' : gelaende.untergrund(d.x, d.z);
      const nah = naehe();
      // (Mega-Auftrag N2: auf nassem Boden dumpfer; Schmatzen und Platschen legt die Erweiterung „nassboden“ darüber)
      const nbH = wirkung.boden(d.x, d.z, nassStelle);
      pferdeton.huf(art, d.staerke * (1 - CONFIG.naesse.klang.grundLeiser * glattNass(nbH)), nah);
      ereignisse.melde('huf', { x: d.x, y: d.y, z: d.z, staerke: d.staerke, untergrund: art, bein: d.bein });
      if (tiefe <= 0.03) spuren.melde({ art: 'huf', x: d.x, y: d.y, z: d.z, gier: d.gier, seite: d.bein % 2 === 0 ? 1 : -1, untergrund: art, zeit: tageslauf.zustand.stunden, nass: nbH.nass });
      if (tiefe > P.wasser.spritzerAb && tiefe < P.wasser.schwimmTiefe) {
        const pegel = gelaende.wasserpegel(d.x, d.z);
        spritzer.spritze(d.x, pegel, d.z, Math.round(P.wasser.spritzerJeHuf * (0.5 + d.staerke)), d.staerke);
        ringe.ring(d.x, pegel, d.z, 0.5 + 0.5 * d.staerke, 0.8 + 0.6 * d.staerke);
      }
      // Zaumzeug, Sattel und Atem im Takt des Gangs
      hufZaehler++;
      if (rz.zustand === 'reitet') {
        if (hufZaehler % 2 === 0) pferdeton.zaumzeug(d.staerke, nah);
        if (hufZaehler % 4 === 1) pferdeton.sattel(d.staerke, nah);
      }
      if (pAnimation.galoppAnteil > 0.4 && hufZaehler % 4 === 3) pferdeton.atem(0.5 + 0.5 * pAnimation.galoppAnteil, nah);
    } else if (name === 'schnauben') pferdeton.schnauben(naehe());
  });
  const verhalten = erzeugePferdverhalten({ bewegung: pBewegung, gelaende, physik, maul: () => pAnimation.maul, trog: { wasser: (x, z, r) => dorf.trogWasser(x, z, r), nah: (x, z, r) => dorf.trogNah(x, z, r) } });
  let mitteOffen = false;           // nach dem Abspringen: Areal festlegen, sobald das Pferd steht
  const pferd = { daten: WELT.pferde[0], modell: pModell, bewegung: pBewegung, animation: pAnimation, verhalten, zustand: pz, farbe: { fell: WELT.pferde[0].fell, maehne: WELT.pferde[0].maehne } };
  // Figur aus Aussehen, Kleidung und Ausrüstung (neu) bauen
  let figurNeu = false;
  function baueFigur() {
    const fackelAn = fackel ? fackel.zustand.an : false, ego = kam.zustand.modus === 'ego';
    if (figur) { szene.remove(figur.wurzel, figur.beinGruppe); figur.entsorge(); }
    figur = erzeugeFigur(merkmale, inventar.zustand.kleidung, inventar.zustand.ausruestung);
    szene.add(figur.wurzel, figur.beinGruppe);
    CONFIG.figur.groesse = figur.masse.groesse;
    beine = erzeugeBeinanimation(figur, physik, gelaende, (name, d) => figurEreignis(name, d));
    fackel = erzeugeFackel(figur); fackel.setze(fackelAn);
    reiten = erzeugeReiten({ figur, beine, figurbewegung: bewegung, pferd, gelaende, physik });
    rz = reiten.zustand;
    traglast = inventar.werte(); f.lastKg = traglast.kg;
    figur.setzeEgo(ego);
    beine.setzeZurueck(f);
  }
  // Aussehen prüfen (unbekannte oder fehlende Angaben erhalten Standardwerte)
  function pruefeMerkmale(d = {}) {
    const m = { ...AUSSEHEN_STANDARD }, F = CONFIG.figur, zahl = (v, a, b, ersatz) => (Number.isFinite(Number(v)) && v !== null && v !== undefined && v !== '' ? Math.max(a, Math.min(b, Number(v))) : ersatz);
    m.groesse = zahl(d.groesse, F.groesseMin, F.groesseMax, m.groesse); m.statur = zahl(d.statur, 0, 1, m.statur);
    for (const [k, t] of [['haut', HAUTTOENE], ['gesicht', GESICHTER], ['haarfarbe', HAARFARBEN], ['haarlaenge', HAARLAENGEN], ['haarstil', HAARSTILE], ['bart', BAERTE]]) if (t[d[k]]) m[k] = d[k];
    // Feinregler des Gesichts (Etappe F2): −1 … +1, fehlend oder ungültig 0
    for (const k of Object.keys(GESICHTSREGLER)) m[k] = zahl(d[k], -1, 1, 0);
    return m;
  }
  baueFigur();
  const pferdEingabe = { x: 0, y: 0, trab: false, galopp: false, springen: false };
  let pferdZurueck = false;   // (Mega-Auftrag 7.3: Zurücktreten mit Hysterese)
  function faerbePferd(fell, maehne) {
    if (FELLFARBEN[fell]) pferd.farbe.fell = fell;
    if (MAEHNENFARBEN[maehne]) pferd.farbe.maehne = maehne;
    pModell.setzeFarben(pferd.farbe.fell, pferd.farbe.maehne);
  }
  ui.setzePferdFarbeQuelle(() => pferd.farbe);
  ui.setzeWetterQuelle(() => wz.fest);

  const eingabe = erzeugeEingabe(leinwand, (name, wert) => {
    if (name === 'geraet') ui.setzeGeraet(wert);
    else if (name === 'stick') ui.setzeStick(wert);
    else if (name === 'schalter') ui.setzeSchalter(eingabe.schleichSchalter, eingabe.sprintSchalter, eingabe.sprintSperre);
    else if (name === 'sprintGesperrt') zeigeHinweis('sprintGesperrt');
    else if (name === 'zeigerFrei') { if (spiel.laeuft && !spiel.pausiert) aktion('menue'); }
    else aktion(name, wert);
  });
  ui.setzeGeraet(eingabe.zustand.geraet);
  eingabe.taste(ui.tasten.springen, () => eingabe.springe());
  eingabe.taste(ui.tasten.sprint, () => eingabe.schalteSprint());
  eingabe.bindeStick(ui.stick);
  eingabe.taste(ui.tasten.pferd, () => aktion('pferd', 'taste'));
  eingabe.taste(ui.tasten.aktion, () => aktion('aktion'));
  eingabe.taste(ui.tasten.fackel, () => aktion('fackel'));
  eingabe.taste(ui.tasten.sicht, () => aktion('perspektive'));
  eingabe.taste(ui.tasten.schleichen, () => eingabe.schalteSchleichen());

  // Qualität
  let stufe = null;
  const qualitaet = erzeugeQualitaet((q) => {
    stufe = q;
    renderer.setPixelRatio(Math.min(devicePixelRatio, q.pixelRetina && devicePixelRatio >= 1.8 ? q.pixelRetina : q.pixel));
    passeGroesseAn();
    kam.setzeSichtweite(q.sichtweite);
    himmel.setzeQualitaet(q);
    niederschlag.setzeQualitaet(q);
    gras.setzeAnzahl(q.pflanzen, q.name);
    dorf.setzeQualitaet(q.name); bewohner.setzeQualitaet(dorf.stufe);
    medien.setzeStufe(q);
    // Gesicht und Haar der Figur je Stufe (Etappe F2): nur Kopf und Haar werden neu gebaut
    // (Etappe F2: Gesicht und Haar je Stufe; Mega-Auftrag R2: Wechselt die Feinheit der Stoffnetze, wird die Figur neu
    // gebaut, zu Fuß und außerhalb eines Ablaufs sofort, sonst sobald es geht)
    setzeFigurStufe(q.name);
    if (figur && figur.stoffKlasse !== stoffKlasseVon(q.name)) { if (rz && rz.zustand === 'frei' && !interaktion.aktiv) baueFigur(); else figurNeu = true; } else if (figur) figur.setzeStufe(q.name);
    if (erweiterungen) erweiterungen.qualitaet(q, q.name);
    ereignisse.melde('qualitaet', q);
    // Die von der Automatik erreichte Stufe merken: Die nächste Sitzung beginnt dort statt wieder auf dem Startwert
    if (qualitaet.zustand.modus === 'auto' && einstellungen.autoStufe !== q.name) { einstellungen.autoStufe = q.name; sichereEinstellungen(); }
  }, () => eingabe.zustand.geraet === 'touch',
  einstellungen.autoStufe || (eingabe.zustand.geraet === 'touch' ? CONFIG.qualitaet.startTablet : CONFIG.qualitaet.start));

  function passeGroesseAn() {
    const b = innerWidth, h = innerHeight;
    renderer.setSize(b, h, false);
    kam.setzeGroesse(b, h);
    if (erweiterungen) erweiterungen.groesse(b, h);
  }
  addEventListener('resize', passeGroesseAn);
  if (window.visualViewport) visualViewport.addEventListener('resize', passeGroesseAn);
  addEventListener('orientationchange', () => setTimeout(passeGroesseAn, 250));

  // Diagnose
  let grafik = 'unbekannt';
  try {
    const gl = renderer.getContext(), ext = gl.getExtension('WEBGL_debug_renderer_info');
    grafik = ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER);
  } catch { /* ohne Belang */ }
  diagnose = erzeugeDiagnose(ui.diagnoseElement, () => ({
    fps: qualitaet.zustand.fps, frameMs: qualitaet.zustand.frameMs, ziel: qualitaet.zustand.ziel,
    stufe: qualitaet.zustand.stufe, modus: qualitaet.zustand.modus,
    aufrufe: renderer.info.render.calls, dreiecke: renderer.info.render.triangles, speicherGpu: renderer.info.memory, medien: medien.zustand,
    pos: f.pos, untergrund: rz.zustand === 'reitet' ? pz.untergrund : f.untergrund, tempo: f.tempo, gang: f.gang,
    pferd: { gang: pz.gang, tempo: pz.tempo, ausdauer: pz.ausdauer, reitet: rz.zustand === 'reitet', abstand: hyp(f.pos.x - pz.pos.x, f.pos.z - pz.pos.z), spuren: spuren.anzahl },
    ausdauer: f.ausdauer, amBoden: f.amBoden, schwimmt: f.schwimmt, zeit: tageslauf.text(),
    umwelt: { jahreszeit: jahr.werte.name, wetter: wz.name, temperatur: wz.temperatur, wind: wz.windStaerke, nass: wz.bodenNass, matsch: wz.matsch, schnee: wz.schneedecke, eis: wz.eis,
      figurNass: wirkung.zustand.nass, kaelte: wirkung.zustand.kaelte, griff: rz.zustand === 'reitet' ? pz.griff : f.griff, spuren: spuren.sichtbar, sterne: himmel.sternzahl },
    lastKg: f.lastKg, fackel: fackel.zustand.an, stundenDauer: einstellungen.stundenDauer,
    perspektive: kam.zustand.modus, geraet: eingabe.zustand.geraet,
    speicher: speicher.status, grafik, startZeit,
  }));
  tippe(diagnose.knopfZu, () => aktion('diagnose'));
  tippe(diagnose.knopfKopieren, async () => {
    const ok = await diagnose.kopiere();
    ui.meldung(ok ? 'Fehlerbericht kopiert.' : 'Kopieren nicht möglich. Bitte den Text im Feld von Hand kopieren.', ok ? 'gut' : 'schlecht');
  });
  // Verlorener Grafikkontext (Etappe M2; etwa nach App-Wechsel oder Sperre auf dem iPad): Das Spiel ruht und sichert
  // sich; kehrt der Kontext zurück, zeichnen die Erweiterungen ihre Zwischenbilder neu (Ereignis „grafik“), sonst
  // erscheint nach kurzer Zeit eine Meldung mit „Neu laden“ statt eines stehenden Bildes.
  const kontext = { verloren: false, seit: 0, warPause: false, meldung: null };
  renderer.domElement.addEventListener('webglcontextlost', (e) => {
    e.preventDefault();
    diagnose.merke('Grafik', 'WebGL-Kontext verloren');
    kontext.verloren = true; kontext.seit = performance.now();
    kontext.warPause = !spiel.laeuft || spiel.pausiert;
    if (spiel.laeuft) { try { speichere('auto'); } catch { /* ohne Belang */ } }
    if (spiel.laeuft && !spiel.pausiert) { spiel.pausiert = true; eingabe.setzeAktiv(false); }
    ereignisse.melde('grafik', { art: 'verloren' });
  });
  renderer.domElement.addEventListener('webglcontextrestored', () => {
    diagnose.merke('Grafik', 'WebGL-Kontext wiederhergestellt');
    kontext.verloren = false;
    if (kontext.meldung) { kontext.meldung.remove(); kontext.meldung = null; }
    // (Netze, Texturen und Schattenkarten legt three.js von selbst neu an; nur einmal gezeichnete Zwischenbilder fehlen)
    if (spiel.laeuft && !kontext.warPause && !ui.menueOffen) { spiel.pausiert = false; eingabe.setzeAktiv(true); }
    ereignisse.melde('grafik', { art: 'wiederhergestellt' });
  });
  function pruefeGrafik() {
    if (!kontext.verloren || kontext.meldung || document.hidden || performance.now() - kontext.seit < CONFIG.grafikKontext.meldungNachMs) return;
    const el = document.createElement('div');
    el.id = 'grafik-weg';
    el.innerHTML = '<div class="tafel"><h2>Grafik angehalten</h2><p>Das Gerät hat die Grafik des Spiels angehalten. Der Spielstand ist gesichert.</p><div class="knoepfe"><button type="button" class="haupt">Neu laden</button></div></div>';
    el.className = 'schleier';
    tippe(el.querySelector('button'), () => location.reload());
    document.getElementById('ui').appendChild(el);
    kontext.meldung = el;
  }

  // Einstellungen anwenden
  function wendeEinstellungenAn() {
    // Die Grafikstufe nur anwenden, wenn sich die Wahl geändert hat: Sonst baut jede Einstellung (auch die Lautstärke)
    // Pflanzenfelder und Texturen neu
    if (!stufe || qualitaet.zustand.modus !== einstellungen.qualitaet) {
      qualitaet.setzeModus(einstellungen.qualitaet);
      if (einstellungen.qualitaet === 'auto') qualitaet.setzeStufe(qualitaet.zustand.stufe);
    }
    ton.setzeLautstaerke(einstellungen.lautstaerke);
    ton.setzeStumm(einstellungen.stumm);
    eingabe.zustand.empfindlichkeit = einstellungen.empfindlichkeit;
    CONFIG.zeit.echtSekundenProSpielstunde = 60 * einstellungen.stundenDauer;
    himmel.setzeNachthelligkeit(einstellungen.nachtHelligkeit);
    diagnose.zeige(!!einstellungen.diagnose);
  }
  wendeEinstellungenAn();

  // --- Spielstand ---
  function standDaten() {
    return {
      welt: WELT.id,
      spieler: { x: f.pos.x, y: f.pos.y, z: f.pos.z, gier: f.gier, ausdauer: f.ausdauer, ausdauerMax: f.ausdauerMax, fackel: fackel.zustand.an },
      figur: { ...merkmale }, inventar: inventar.lies(),
      pferd: {
        vorhanden: true, x: pz.pos.x, z: pz.pos.z, gier: pz.gier, aufgesessen: rz.zustand === 'reitet',
        ausdauer: pz.ausdauer, ausdauerMax: pz.ausdauerMax, fell: pferd.farbe.fell, maehne: pferd.farbe.maehne,
      },
      dorf: dorf.lies(),
      kamera: { modus: egoVor || kam.zustand.modus, gier: kam.zustand.gier, neigung: kam.zustand.neigung },
      zeit: { stunden: tageslauf.zustand.stunden, versatz: tageslauf.zustand.versatz },
      wetter: wetter.lies(), umwelt: wirkung.lies(), spuren: spuren.lies(),
      erweiterungen: erweiterungen.lies(),
      spielzeit: spiel.spielzeit,
    };
  }
  // y (optional): Höhe des Standorts (Obergeschoss)
  function setzeFigur(x, z, gier, y = null) {
    interaktion.abbrechen();
    if (rz.zustand !== 'frei') { reiten.setze(false); ui.setzeReiten(false); }
    bewegung.setze(x, z, gier, y);
    beine.setzeZurueck(f);
    figur.setzeEgo(kam.zustand.modus === 'ego');
  }
  // Pferd an einen Ort stellen, wahlweise mit der Figur im Sattel (Spielstand, Tests)
  function setzePferd(x, z, gier, aufgesessen = false) {
    const g = WELT.begehbar - P.kreisAbstand;
    pBewegung.setze(Math.max(-g, Math.min(g, x)), Math.max(-g, Math.min(g, z)), gier);
    pAnimation.setzeZurueck(pz);
    verhalten.setzeMitte(pz.pos.x, pz.pos.z);    // das Areal des Pferdes liegt um diese Stelle
    reiten.setze(aufgesessen);
    ui.setzeReiten(aufgesessen);
    if (aufgesessen) { eingabe.beendeSchleichen(); f.erschoepft = false; }
  }
  // Fehlende Angaben (Spielstände älterer Versionen) erhalten Standardwerte
  function wendePferdAn(p = {}) {
    const d = WELT.pferde[0], zahl = (v, ersatz) => (Number.isFinite(Number(v)) && v !== null && v !== undefined ? Number(v) : ersatz);
    faerbePferd(FELLFARBEN[p.fell] ? p.fell : d.fell, MAEHNENFARBEN[p.maehne] ? p.maehne : d.maehne);
    pz.ausdauerMax = Math.max(1, zahl(p.ausdauerMax, P.ausdauer.max));
    pz.ausdauer = Math.max(0, Math.min(pz.ausdauerMax, zahl(p.ausdauer, pz.ausdauerMax)));
    pz.erschoepft = false;
    setzePferd(zahl(p.x, d.x), zahl(p.z, d.z), zahl(p.gier, d.gier), !!p.aufgesessen);
  }
  function wendeStandAn(s) {
    if (s.welt && s.welt !== WELT.id) throw new Error('Der Spielstand gehört zu einem anderen Gelände.');
    const sp = s.spieler || {};
    interaktion.abbrechen();
    // Dorf: geöffnete Türen, Läden und Truhen, aufgehobene und abgelegte Gegenstände (fehlen in älteren Ständen)
    dorf.wende(s.dorf || {});
    kam.zustand.modus = s.kamera && s.kamera.modus === 'ego' ? 'ego' : 'schulter';
    kam.zustand.gier = (s.kamera && Number(s.kamera.gier)) || 0;
    kam.zustand.neigung = (s.kamera && Number(s.kamera.neigung)) || 0;
    // Aussehen und Inventar (fehlen sie in älteren Ständen: der Knappe in seiner Grundausstattung)
    if (rz.zustand !== 'frei') { reiten.setze(false); ui.setzeReiten(false); }
    merkmale = pruefeMerkmale(s.figur || {}); inventar.wende(s.inventar || {});
    baueFigur();
    const g = WELT.begehbar;
    setzeFigur(Math.max(-g, Math.min(g, Number(sp.x) || 0)), Math.max(-g, Math.min(g, Number(sp.z) || 0)), Number(sp.gier) || 0, sp.y !== null && sp.y !== undefined && Number.isFinite(Number(sp.y)) ? Number(sp.y) : null);
    f.ausdauerMax = Math.max(1, Number(sp.ausdauerMax) || CONFIG.ausdauer.max);
    // (ein Stand mit leerer Ausdauer bleibt leer; fehlt die Angabe, ist sie voll)
    f.ausdauer = Math.max(0, Math.min(f.ausdauerMax, Number.isFinite(Number(sp.ausdauer)) && sp.ausdauer !== null && sp.ausdauer !== undefined ? Number(sp.ausdauer) : f.ausdauerMax));
    f.erschoepft = f.ausdauer <= 0;
    ui.setzeFackel(fackel.setze(!!sp.fackel));
    wendePferdAn(s.pferd || {});
    tageslauf.zustand.versatz = (s.zeit && Number.isFinite(Number(s.zeit.versatz)) && s.zeit.versatz !== null) ? Number(s.zeit.versatz) : 0;
    tageslauf.setzeStunden((s.zeit && Number(s.zeit.stunden)) || CONFIG.zeit.startStunde);
    // Wetter, Zustand der Figur und Spuren (fehlen sie in älteren Ständen, gelten Standardwerte)
    jahr.aktualisiere(); wetter.wende(s.wetter || {}); wirkung.wende(s.umwelt || {}); spuren.wende(s.spuren);
    setzeUmweltSofort();
    spiel.spielzeit = Number(s.spielzeit) || 0;
    stundeAlt = null;
    erweiterungen.wende(s.erweiterungen || {});
    ereignisse.melde('spiel', { art: 'geladen', hauptspiel: !!s.hauptspiel });
  }
  // d (optional): { merkmale, kleidung } aus dem Figurenbaukasten
  function neuesSpiel(d = null) {
    interaktion.abbrechen(); dorf.wende({});
    kam.zustand.modus = 'schulter';
    kam.zustand.gier = WELT.start.blick; kam.zustand.neigung = -0.1;
    if (rz.zustand !== 'frei') { reiten.setze(false); ui.setzeReiten(false); }
    // (Etappe F4: Ein neues Spiel beginnt mit der Standardausstattung; der Baukasten überschreibt nur seine Wahl. In den
    // älteren Browsertests gilt weiter die Ausstattung des Knappen, siehe tests/hilfe.mjs)
    const grund = window.__testAusstattung === 'knappe' ? AUSSTATTUNG_KNAPPE : AUSSTATTUNG_STANDARD;
    merkmale = pruefeMerkmale(d && d.merkmale ? d.merkmale : {}); inventar.wende(d && d.kleidung ? { kleidung: d.kleidung } : {}, grund);
    baueFigur();
    setzeFigur(WELT.start.x, WELT.start.z, WELT.start.blick);
    f.ausdauerMax = CONFIG.ausdauer.max; f.ausdauer = f.ausdauerMax; f.erschoepft = false;
    ui.setzeFackel(fackel.setze(false));
    wendePferdAn({});
    spuren.leere();
    tageslauf.zustand.versatz = 0;
    tageslauf.setzeStunden(CONFIG.zeit.startStunde);
    jahr.aktualisiere(); wetter.wende({}); wirkung.wende({});
    setzeUmweltSofort();
    spiel.spielzeit = 0;
    stundeAlt = null;
    if (erweiterungen) { erweiterungen.neu(); ereignisse.melde('spiel', { art: 'neu' }); }
  }
  function speichere(art) {
    const ok = speicher.speichere(art, standDaten());
    if (art === 'manuell') ui.meldung(ok ? 'Gespeichert.' : 'Speichern im Browser nicht möglich. Bitte den Spielstand-Code sichern.', ok ? 'gut' : 'schlecht');
    else if (!ok && !spiel.speicherWarnung) {
      spiel.speicherWarnung = true;
      ui.meldung('Automatisches Speichern ist im Browser nicht möglich. Bitte den Spielstand-Code sichern.', 'schlecht', 8000);
    }
    return ok;
  }
  const sichereBeimVerlassen = () => { if (spiel.laeuft) speicher.speichere('auto', standDaten()); };
  document.addEventListener('visibilitychange', () => { if (document.hidden) sichereBeimVerlassen(); });
  addEventListener('pagehide', sichereBeimVerlassen);

  // --- Umwelt: Jahreszeit, Wetter, Wirkung auf Boden und Figur ---
  let stundenAlt = tageslauf.zustand.stunden, ueberzugAlt = -1, jahreszeitAlt = null, wasserNaehe = 0, wasserUhrTon = 0;
  const UM = CONFIG.umwelt;
  // Eis und Schnee auf den Untergrund anwenden; danach Untergrund und Gras neu bestimmen
  function wendeBodenAn() {
    const eisNeu = gelaende.setzeEis(wirkung.zustand.an ? wz.eis : 0, CONFIG.wetter.eisTraegtAb);
    const stand = (wz.schneedecke >= UM.schneeAb ? 1 : 0) + (wz.matsch >= UM.matschAb ? 2 : 0);
    if (eisNeu || stand !== ueberzugAlt) { ueberzugAlt = stand; bewegung.pruefeUntergrund(); pBewegung.pruefeUntergrund(); gras.erneuere(); }
  }
  function setzeUmweltSofort() { stundenAlt = tageslauf.zustand.stunden; jahreszeitAlt = jahr.werte.jahreszeit; ueberzugAlt = -1; wendeBodenAn(); }
  function umweltSchritt(dt, raffer) {
    const dStunden = Math.max(0, tageslauf.zustand.stunden - stundenAlt);
    stundenAlt = tageslauf.zustand.stunden;
    jahr.aktualisiere();
    wetter.aktualisiere(dStunden, dt);
    wendeBodenAn();
    const reitet = rz.zustand === 'reitet';
    // Im Haus weder Regen noch Wind; ein Feuer in der Nähe wärmt und trocknet
    drinnen = reitet ? null : dorf.innen(f.pos.x, f.pos.z);
    const ortNeu = drinnen ? drinnen.id : null;
    if (ortNeu !== ortAlt) { ereignisse.melde('ort', { haus: ortNeu, vorher: ortAlt }); ortAlt = ortNeu; }
    if (wz.art !== wetterAlt) { wetterAlt = wz.art; ereignisse.melde('wetter', { art: wz.art, name: wz.name }); }
    const fn = dorf.feuerBei(f.pos.x, f.pos.y, f.pos.z);
    feuerWaerme = reitet ? 0 : fn.waerme; feuerAbstand = fn.abstand;
    wirkung.aktualisiere(dt, f, { kleidungWaerme: traglast.waerme, regenschutz: traglast.regenschutz, fackel: fackel.zustand.an, reitet, rastet: raffer, innen: !!drinnen, feuer: feuerWaerme });
    spuren.aktualisiere(dt, wz);
    if (jahr.werte.jahreszeit !== jahreszeitAlt) {
      if (jahreszeitAlt !== null) ui.meldung(`Der ${jahr.werte.name} beginnt.`, '', 5000);
      jahreszeitAlt = jahr.werte.jahreszeit;
      ereignisse.melde('jahreszeit', { jahreszeit: jahr.werte.jahreszeit, name: jahr.werte.name });
    }
    if (!raffer) {
      if (wirkung.zustand.kaelte > UM.kaelteMeldungAb) zeigeHinweis('kalt');
      else if ((reitet ? pz.griff : f.griff) < 0.62 && (reitet ? pz.tempo : f.tempo) > 1) zeigeHinweis('rutschig');
    }
  }
  // Anzeige und Darstellung je Bild: Himmel, Pflanzen, Schnee, Niederschlag, Geräusche
  const TON_FRUEH = new THREE.Color(1.02, 1.1, 0.88), TON_SOMMER = new THREE.Color(1, 1, 1), TON_FAHL = new THREE.Color(1.28, 1.0, 0.62), tonFarbe = new THREE.Color();
  function umweltBild(dt) {
    himmel.setzeWetter(wz);
    const j = jahr.werte;
    // Farbton der Wiesen: frisch im Frühling, satt im Sommer, fahl in Herbst und Winter
    tonFarbe.copy(TON_FAHL).lerp(j.jahreszeit === 'fruehling' ? TON_FRUEH : TON_SOMMER, j.gruen);
    if (j.jahreszeit === 'sommer') tonFarbe.lerp(TON_SOMMER, 1); else if (j.jahreszeit === 'fruehling') tonFarbe.lerp(TON_SOMMER, j.fortschritt * 0.7);
    NATUR.uTon.value.copy(tonFarbe);
    NATUR.uSchnee.value = wz.schneedecke; NATUR.uNass.value = Math.max(wz.bodenNass, wz.matsch);
    // (Mega-Auftrag N1: Färbung und Laubfall aus dem gemeinsamen Laubmodell, src/umwelt/laub.js; das Laub fällt über den
    // ganzen Herbst, am Herbstende sind alle Laubbäume kahl)
    { const nw = naturWerte(j); NATUR.uHerbst.value = nw.herbst; NATUR.uKahl.value = nw.kahl; }
    NATUR.uWind.value.set(Math.sin(wz.windRichtung), wz.windStaerke, Math.cos(wz.windRichtung));
    NATUR.uZeit.value += dt;
    const frei = dorf.innen(kam.kamera.position.x, kam.kamera.position.z) ? 0 : 1, daempf = drinnen ? CONFIG.dorf.innenTon : 1;
    niederschlag.aktualisiere(dt, kam.kamera, wz.regenfall * frei, wz.schneefall * frei, wz.windStaerke, wz.windRichtung, himmel.werte.tag);
    // Wasserrauschen: Nähe zum offenen Wasser (gelegentlich neu bestimmt)
    wasserUhrTon -= dt;
    if (wasserUhrTon <= 0) {
      wasserUhrTon = 0.4;
      let naechst = Infinity;
      if (!gelaende.eisTraegt) {
        const weite = CONFIG.umweltton.bachWeite;
        for (let r = 0; r <= weite && naechst === Infinity; r += weite / 5) {
          for (let i = 0; i < (r ? 8 : 1); i++) { const w = (i / 8) * Math.PI * 2; if (gelaende.wassertiefe(f.pos.x + Math.sin(w) * r, f.pos.z + Math.cos(w) * r) > 0.05) { naechst = r; break; } }
        }
        wasserNaehe = naechst === Infinity ? 0 : 1 - naechst / weite;
      } else wasserNaehe = 0;
    }
    const voegel = himmel.werte.tag * (j.jahreszeit === 'fruehling' || j.jahreszeit === 'sommer' ? 1 : j.jahreszeit === 'herbst' ? 0.3 : 0.05) * (1 - wz.niederschlag) * (1 - 0.5 * wz.nebel);
    umweltton.aktualisiere(dt, { wind: wz.windStaerke * daempf, regen: wz.regenfall * daempf, wasserNaehe, voegel: spiel.laeuft && !spiel.pausiert ? voegel * daempf : 0 });
    dorfton.knistern(dt, spiel.laeuft && !spiel.pausiert ? Math.max(0, 1 - feuerAbstand / CONFIG.dorf.feuer.knisternWeite) : 0);
  }

  // Aktionsknopf und Auswahlleiste (Etappe M1): das beste Angebot auf dem Knopf, weitere in der Leiste
  const weitere = [{ text: '', symbol: '' }, { text: '', symbol: '' }, { text: '', symbol: '' }], weitereListe = [];
  function zeigeAngebote(an) {
    const iz = interaktion.zustand;
    if (!an || !iz.text) { ui.setzeAktionTaste(null); return; }
    if (interaktion.aktiv) { ui.setzeAktionTaste(iz.text, iz.symbol); return; }
    weitereListe.length = 0;
    // (keine Leiste, solange ein Gespräch läuft: Dann gelten die Ziffern den Antworten)
    const af = erweiterungen && erweiterungen.nach.auftraege, gespraech = af && af.gespraech && af.gespraech.b;
    if (!gespraech) {
      for (let i = 1; i < interaktion.angebote.length && weitereListe.length < weitere.length; i++) {
        const t = interaktion.angebote[i], text = interaktion.beschrifte(t);
        if (!text) continue;
        const w = weitere[weitereListe.length];
        w.text = text; w.symbol = interaktion.symbolVon(t); w.nr = i;
        weitereListe.push(w);
      }
    }
    ui.setzeAktionTaste(iz.text, interaktion.symbolVon(iz.kandidat), weitereListe);
  }

  // --- Hinweise ---
  let hinweisSperre = 0;
  function zeigeHinweis(id) {
    const hw = HINWEISE[id];
    if (!hw || !einstellungen.hinweise) return;
    const einmalig = hw.einmalig !== false;
    if (einmalig && einstellungen.gesehen[id]) return;
    if (!einmalig && hinweisSperre > 0) return;
    ui.hinweis(hw.text || hw[eingabe.zustand.geraet] || hw.tastatur);
    hinweisSperre = einmalig ? 3 : 9;
    if (einmalig) { einstellungen.gesehen[id] = true; sichereEinstellungen(); }
  }
  function pruefeHinweise(dt) {
    hinweisSperre = Math.max(0, hinweisSperre - dt);
    if (f.gesperrt) zeigeHinweis(f.gesperrt);
    else if (f.sprintLeer) zeigeHinweis('erschoepft');
    if (hinweisSperre > 0) return;
    if (rz.zustand === 'reitet') { if (!einstellungen.gesehen.reiten) zeigeHinweis('reiten'); return; }
    if (rz.zustand === 'frei' && !einstellungen.gesehen.pferd && hyp(f.pos.x - pz.pos.x, f.pos.z - pz.pos.z) < P.aufsitzen.abstand) { zeigeHinweis('pferd'); return; }
    if (f.schwimmt && !einstellungen.gesehen.schwimmen) { zeigeHinweis('schwimmen'); return; }
    if (!einstellungen.gesehen.nacht && !fackel.zustand.an && himmel.werte.tag < CONFIG.nacht.dunkelAb && !tageslauf.imZeitraffer) { zeigeHinweis('nacht'); return; }
    if (spiel.spielzeit > 1.5 && !einstellungen.gesehen.bewegen) zeigeHinweis('bewegen');
    else if (f.strecke > 8 && !einstellungen.gesehen.gangarten) zeigeHinweis('gangarten');
    else if (!einstellungen.gesehen.hindernis && f.tempo > 0.3
      && physik.hindernisNahe(f.pos.x + f.rx * 1.2, f.pos.z + f.rz * 1.2, 0.6) > 0.2) zeigeHinweis('hindernis');
    else if (spiel.spielzeit > 45 && !einstellungen.gesehen.sicht) zeigeHinweis('sicht');
    else if (spiel.spielzeit > 80 && !einstellungen.gesehen.menue) zeigeHinweis('menue');
  }

  // --- Hauptschleife ---
  const leer = { x: 0, y: 0, laufen: false, sprint: false, schleichen: false, springen: false, tempoMax: 0 };
  let seitBlick = 9, stillSeit = 0, folgeGewicht = 0;
  // Mega-Auftrag R1: kamFrei – die Kamera wurde von Hand gedreht und bleibt so, bis die Figur (oder das Pferd) eine
  // Weile am Stück in Bewegung ist; bewegtSeit zählt diese Zeit, ein echtes Stehenbleiben setzt sie zurück
  let kamFrei = false, bewegtSeit = 0;
  // Bezugsrichtung der Steuerung (Etappe M1): Schwenkt die Kamera von selbst nach („Kamera folgt der Blickrichtung“),
  // bleibt die Richtung, in die der Stick die Figur schickt, so lange fest. So kann das Nachschwenken die Richtung der
  // Figur nicht verstellen (keine Rückkopplung). Ohne Nachschwenken gilt die Blickrichtung der Kamera.
  let folgeFest = null;
  const steuerRichtung = () => (folgeGewicht > 0 && folgeFest !== null ? folgeFest : kam.zustand.gier);
  // Kameraführung je Bild (Mega-Auftrag R1, auch für Tests über simuliere mit e.kamera): Wischen dreht die Kamera frei.
  // Bei „Kamera folgt der Blickrichtung“ bleibt sie danach, wohin sie gedreht wurde, solange die Figur steht oder nur
  // einzelne Schritte macht; erst nach rueckNachSek Bewegung am Stück schwenkt sie zügig hinter die Figur bzw. das
  // Pferd zurück (ein Wisch bricht das ab). Ohne freies Drehen folgt sie gedämpft: bei figurbezogener Steuerung immer
  // (die Richtung der Figur hängt nicht an der Kamera), sonst nur bei Stick nach vorn; Stick zur Seite oder nach
  // hinten dreht sie nicht (keine Rückkopplung). Die Dämpfung ist als Einstellung regelbar (kameraDaempfung).
  function fuehreKamera(echtDt, e) {
    const KF = CONFIG.kamera.folgen, reitet = rz.zustand === 'reitet', st = hyp(e.x, e.y), tempo = reitet ? pz.tempo : f.tempo;
    const bx = e.blickX || 0, by = e.blickY || 0;
    if (bx !== 0 || by !== 0) { seitBlick = 0; kamFrei = true; bewegtSeit = 0; } else seitBlick += echtDt;
    // Bewegung am Stück: Stehen heißt Tempo unter tempoStill für mindestens stillSek
    stillSeit = tempo < KF.tempoStill ? stillSeit + echtDt : 0;
    if (stillSeit >= KF.stillSek) bewegtSeit = 0; else if (tempo >= KF.tempoStill) bewegtSeit += echtDt;
    const kannFolgen = !tageslauf.imZeitraffer && (rz.zustand === 'frei' || reitet) && !(kam.zustand.modus === 'ego' && !reitet);
    const vorn = st >= 0.01 ? Math.max(0, Math.min(1, (e.y / st - KF.vornAb) / (1 - KF.vornAb))) : 0;
    let gewicht = 0;
    if (kannFolgen && einstellungen.kameraFolgt) {
      if (kamFrei) {
        // zurück erst nach Bewegung am Stück, und nur mit Stick nach vorn oder losgelassen (Stick zur Seite oder
        // nach hinten dreht die Kamera nicht, auch nicht bei figurbezogener Steuerung)
        if (bewegtSeit >= KF.rueckNachSek) gewicht = KF.rueckGewicht * (st < 0.01 ? 1 : vorn);
      } else gewicht = einstellungen.figurSteuerung ? CONFIG.steuerung.kameraRate / KF.rate : vorn;
      if (seitBlick < KF.pauseSek) gewicht = 0;
    } else if (kannFolgen && einstellungen.figurSteuerung) {
      if (seitBlick >= CONFIG.steuerung.kameraPauseSek) gewicht = CONFIG.steuerung.kameraRate / KF.rate;
    }
    // (die Bezugsrichtung bleibt fest, solange die Kamera bei gehaltenem Stick nachschwenkt)
    if (gewicht > 0 && st >= 0.01 && !einstellungen.figurSteuerung) { if (folgeFest === null) folgeFest = kam.zustand.gier; } else folgeFest = null;
    const zielGier = reitet ? pz.gier : f.gier;
    if (gewicht > 0) kam.folge(echtDt, zielGier, gewicht / (einstellungen.kameraDaempfung || 1));
    // wieder hinter der Figur: frei gedreht endet
    if (kamFrei && gewicht > 0 && Math.abs(Math.atan2(Math.sin(zielGier - kam.zustand.gier), Math.cos(zielGier - kam.zustand.gier))) < KF.hinterRad) kamFrei = false;
    folgeGewicht = gewicht;
    const fein = 1 / Math.max(1, kam.zustand.bildZoom || 1);
    kam.drehe(bx * fein, by * fein);
    e.blickX = 0; e.blickY = 0;
  }
  // Figurbezogene Steuerung (Einstellung, Etappe M1): Stick hoch vorwärts, runter rückwärts, links und rechts drehen
  const figurEin = { x: 0, y: 0, laufen: false, sprint: false, schleichen: false, springen: false, tempoMax: 0 };
  function figurEingabe(dt, ein, ego) {
    const ST = CONFIG.steuerung, ax = Math.abs(ein.x);
    const dreh = ax > ST.seitAb ? -Math.sign(ein.x) * (ax - ST.seitAb) / (1 - ST.seitAb) : 0;
    if (ego) kam.zustand.gier += dreh * ST.drehRateEgo * dt; else f.gier += dreh * ST.drehRate * dt;
    const vor = Math.abs(ein.y) > ST.vorAb ? Math.sign(ein.y) : 0;
    figurEin.x = 0; figurEin.y = vor; figurEin.laufen = ein.laufen; figurEin.schleichen = ein.schleichen; figurEin.springen = ein.springen;
    figurEin.sprint = vor > 0 && ein.sprint; figurEin.tempoMax = vor < 0 ? Math.min(ST.rueckwaerts, ein.tempoMax || Infinity) : ein.tempoMax || 0;
    figurEin.bremsenMax = ein.bremsenMax || 0;
    return figurEin;
  }
  let letzte = performance.now(), warRaffer = false;

  // Ein Simulationsschritt: Bewegung von Figur und Pferd, Animation, Zeit, Hinweise, Speichern
  function simSchritt(dt, e) {
    if (figurNeu && rz.zustand === 'frei' && !interaktion.aktiv) { figurNeu = false; baueFigur(); }
    const raffer = tageslauf.imZeitraffer;
    const ego = kam.zustand.modus === 'ego';
    if (raffer) e.springen = false;
    const ein = raffer ? leer : e;

    if (rz.zustand === 'reitet') {
      // Reiten: dieselbe Eingabe steuert das Pferd. Leichte Auslenkung: Schritt, volle: Trab
      // (Tastatur: Umschalt), Sprint-Knopf: Galopp.
      const pe = pferdEingabe, st = hyp(ein.x, ein.y), figurBezug = !!einstellungen.figurSteuerung;
      pe.x = rz.willAbsteigen ? 0 : ein.x; pe.y = rz.willAbsteigen ? 0 : ein.y; pe.zurueck = false;
      // (figurbezogen: Stick runter lässt das Pferd zurücktreten, zur Seite lenkt es im Bogen. Mega-Auftrag 7.3: mit
      // Hysterese und nur in einem Kegel nach hinten, damit es an der Schwelle nicht zwischen Zurücktreten und Antreten
      // wechselt)
      if (figurBezug) {
        const SG = CONFIG.steuerung, quer = Math.abs(pe.x);
        const hinten = pferdZurueck ? pe.y < -SG.vorAb * SG.pferdRueckHalten && quer < -pe.y * SG.pferdRueckKegelHalten : pe.y < -SG.vorAb && quer < -pe.y * SG.pferdRueckKegel;
        pferdZurueck = hinten && !rz.willAbsteigen;
        if (hinten) { pe.x = 0; pe.y = 0; pe.zurueck = pferdZurueck; } else pe.y = Math.max(0, pe.y);
      } else pferdZurueck = false;
      pe.trab = ein.trab !== undefined ? !!ein.trab : eingabe.zustand.geraet === 'touch' ? st >= P.trabAbAuslenkung : !!ein.laufen;
      pe.galopp = ein.galopp !== undefined ? !!ein.galopp : !!ein.sprint;
      pe.springen = !!ein.springen;
      pz.anhalten = rz.willAbsteigen;
      pBewegung.aktualisiere(dt, pe, figurBezug ? pz.gier : steuerRichtung());
      e.springen = false;
      if (pz.galoppLeer) { eingabe.sprintErschoepft(); zeigeHinweis('pferdErschoepft'); }
      // Die Figur verbraucht im Sattel keine eigene Ausdauer
      f.ausdauer = Math.min(f.ausdauerMax, f.ausdauer + CONFIG.ausdauer.erholungStehen * dt);
      if (f.erschoepft && f.ausdauer >= CONFIG.ausdauer.sprintAb) f.erschoepft = false;
      f.sprintLeer = false; f.gerettet = false;
    } else {
      // Ohne Reiter verhält sich das Pferd von selbst (grasen, trinken, umsehen, wandern im Areal);
      // beim Auf- und Absitzen und im Zeitraffer bleibt es stehen
      pz.anhalten = false;
      if (mitteOffen && pz.tempo === 0) { mitteOffen = false; verhalten.setzeMitte(pz.pos.x, pz.pos.z); }
      pBewegung.aktualisiere(dt, mitteOffen ? null : verhalten.aktualisiere(dt, f.pos, rz.zustand === 'frei' && !raffer, f.tempo), 0);
      if (rz.zustand === 'frei') {
        // Während eines Ablaufs (hinsetzen, aufheben, Tür …) führt die Interaktion die Figur
        if (interaktion.aktiv) {
          interaktion.schritt(dt, ein, raffer); e.springen = false;
          // Während eines Ablaufs (Sitzen, Liegen, Trinken …) erholt sich die Ausdauer wie im Stehen; nur auf der Leiter
          // nicht (Etappe M3: am Feuer sitzend stieg sie vorher nicht), und nicht bei schwerer Arbeit (Etappe M9: Hacken)
          if (f.erholungPause > 0) f.erholungPause = Math.max(0, f.erholungPause - dt);
          else if (interaktion.zustand.ablauf !== 'leiter') {
            f.ausdauer = Math.min(f.ausdauerMax, f.ausdauer + CONFIG.ausdauer.erholungStehen * (interaktion.zustand.ablauf === 'sitz' || interaktion.zustand.ablauf === 'bett' ? CONFIG.ausdauer.erholungSitzenFaktor : 1) * dt);
            if (f.erschoepft && f.ausdauer >= CONFIG.ausdauer.sprintAb) f.erschoepft = false;
          }
        }
        else {
          // (Etappe M3: Wer das Pferd am Zügel führt, geht im Schritt; Mega-Auftrag 7.1: mit dem Sprint-Knopf läuft sie
          // langsam, das Pferd trabt daneben; das kostet keine Ausdauer)
          const fuehrt = erweiterungen && erweiterungen.nach.fuehren && erweiterungen.nach.fuehren.fuehrt;
          if (fuehrt) { ein.tempoMax = ein.sprint ? CONFIG.fuehren.figurTempoSprint : CONFIG.fuehren.figurTempo; ein.sprint = false; ein.bremsenMax = CONFIG.fuehren.figurBremsen; }
          if (einstellungen.figurSteuerung) bewegung.aktualisiere(dt, figurEingabe(dt, ein, ego), ego ? kam.zustand.gier : f.gier, true);
          else bewegung.aktualisiere(dt, ein, steuerRichtung(), ego);
          if (fuehrt) { ein.tempoMax = 0; ein.bremsenMax = 0; }
          // (Mega-Auftrag 4.2: weiches Hinausschieben aus dem Pferd, nicht beim Führen; 4.4: Abstand zu Personen)
          bewohner.stosse(f.pos, f.pos.y); if (!fuehrt) reiten.stossAb();
        }
        if (f.sprintLeer) eingabe.sprintErschoepft();
        if (f.gerettet) {
          // Im tiefen Wasser untergegangen: zurück am letzten sicheren Uferpunkt
          beine.setzeZurueck(f);
          ui.meldung(f.lastKg >= CONFIG.last.schwerAb ? MELDUNGEN.untergegangenSchwer : MELDUNGEN.untergegangen, 'schlecht', 7000);
        }
        if (f.schwimmt && fackel.zustand.an) { ui.setzeFackel(fackel.setze(false)); ui.meldung(MELDUNGEN.fackelNass); }
      }
    }
    pAnimation.aktualisiere(dt, pz, rz.zustand !== 'frei', rz.zustand === 'frei' && verhalten.zustand.aktiv ? verhalten.zustand : null);
    // Auf- und Absitzen sowie der Sitz im Sattel
    const ereignis = reiten.aktualisiere(dt);
    if (ereignis === 'aufgesessen' || ereignis === 'abgestiegen' || ereignis === 'absprung') ereignisse.melde('reiten', { art: ereignis });
    if (ereignis === 'aufgesessen') { ui.setzeReiten(true); eingabe.beendeSchleichen(); eingabe.beendeSprint(); pferdeton.schnauben(naehe()); pAnimation.schlageSchweif(); }
    else if (ereignis === 'abgestiegen') { ui.setzeReiten(false); eingabe.beendeSprint(); verhalten.setzeMitte(pz.pos.x, pz.pos.z); }
    // Abspringen: Das Pferd läuft aus und bleibt stehen; dort liegt danach sein Areal
    else if (ereignis === 'absprung') { ui.setzeReiten(false); eingabe.beendeSprint(); mitteOffen = true; }
    else if (ereignis === 'absteigen-eng') ui.meldung(MELDUNGEN.absteigenEng, 'schlecht');
    else if (ereignis === 'absteigen-wasser') ui.meldung(MELDUNGEN.absteigenWasser, 'schlecht');
    if (rz.zustand === 'frei' && !interaktion.zustand.pose) beine.aktualisiere(dt, f);
    fackel.aktualisiere(dt, ego);
    if (rz.zustand === 'frei') wasserFigur(dt);
    wasserPferd(dt);
    spritzer.aktualisiere(dt);
    ringe.aktualisiere(dt, 0.12 + 0.88 * himmel.werte.tag);
    // Bedienelement zum Auf- und Absitzen
    const auf = reiten.pruefeAufsitzen();
    ui.setzePferdTaste(rz.zustand === 'reitet' ? 'ab' : auf.nah && auf.ok && !interaktion.aktiv ? 'auf' : null);
    // Dorf: Türen, Feuer und Bewohner; Bedienelement der Interaktion
    dorf.aktualisiere(dt, { kamera: f.pos, figur: f.pos, windRichtung: wz.windRichtung, windStaerke: wz.windStaerke });
    bewohner.aktualisiere(dt, f.pos, f.pos);
    if (rz.zustand === 'frei' && !raffer) interaktion.suche();
    // (Etappe M3: Beim Reiten können Erweiterungen eine Aktion anbieten, etwa „Ansprechen“ vom Pferd aus)
    if (rz.zustand === 'reitet' && !raffer && reitAngebot) { const a = reitAngebot(); ui.setzeAktionTaste(a ? a.text : null, a ? a.symbol : null); }
    else zeigeAngebote(rz.zustand === 'frei' && (!raffer || interaktion.aktiv));
    if (rz.zustand === 'frei' && interaktion.zustand.kandidat && !raffer) zeigeHinweis('interaktion');
    if (auf.nah && !auf.ok && auf.grund) zeigeHinweis(auf.grund === 'wasser' ? 'aufsitzenWasser' : 'aufsitzenSteil');

    tageslauf.aktualisiere(dt);
    // Wechsel der vollen Spielstunde melden (auch im Zeitraffer; nach einem Zeitsprung ohne Nachholen)
    const stundeJetzt = Math.floor(tageslauf.zustand.stunden);
    if (stundeAlt === null || stundeJetzt < stundeAlt || stundeJetzt - stundeAlt > 30) stundeAlt = stundeJetzt;
    while (stundeAlt < stundeJetzt) { stundeAlt++; ereignisse.melde('stunde', { stunde: stundeAlt % 24, tag: Math.floor(stundeAlt / 24) + 1, raffer }); }
    umweltSchritt(dt, raffer);
    if (raffer) { f.ausdauer = Math.min(f.ausdauerMax, f.ausdauer + 40 * dt); pz.ausdauer = Math.min(pz.ausdauerMax, pz.ausdauer + 40 * dt); }
    if (raffer !== warRaffer) { ui.zeigeZeitraffer(raffer); warRaffer = raffer; }

    spiel.spielzeit += dt;
    pruefeHinweise(dt);

    // Automatisch speichern und an den Code erinnern
    spiel.autoUhr += dt;
    if (spiel.autoUhr >= CONFIG.speichern.autoIntervallSek && (f.amBoden || rz.zustand === 'reitet') && !raffer && (rz.zustand === 'frei' || rz.zustand === 'reitet')) {
      spiel.autoUhr = 0;
      speichere('auto');
    }
    spiel.seitErinnerung += dt;
    if (spiel.seitErinnerung >= CONFIG.speichern.erinnerungMinuten * 60) {
      spiel.seitErinnerung = 0;
      const kuerzlich = speicher.status.letzterExport && Date.now() - speicher.status.letzterExport < CONFIG.speichern.erinnerungMinuten * 60000;
      if (!kuerzlich) ui.meldung('Erinnerung: Sichern Sie Ihren Spielstand-Code (Menü). Safari kann Browserdaten löschen.', '', 9000);
    }
    // Beim Reiten gelten Sprintsperre und zweiter Balken für die Ausdauer des Pferdes
    const reitet = rz.zustand === 'reitet';
    eingabe.setzeSprintSperre(reitet ? pz.erschoepft : f.erschoepft);
    ui.setzeHud(tageslauf.text(), f.ausdauer / f.ausdauerMax, f.erschoepft || f.ausdauer < 15,
      reitet ? { anteil: pz.ausdauer / pz.ausdauerMax, knapp: pz.erschoepft || pz.ausdauer < 15 } : null);
    const wu = wirkung.zustand;
    ui.setzeUmwelt(jahr.werte.name, wz.art === 'schnee' || wz.schneefall > 0.2 ? 'Schneefall' : wz.name,
      wu.nass > 0.6 ? 'durchnässt' : null, wu.kaelte > UM.kaelteMeldungAb ? 'friert' : null);
    lage.raffer = raffer; lage.reitet = reitet; lage.drinnen = drinnen; lage.aktiv = true; lage.pausiert = false;
    erweiterungen.schritt(dt, lage);
  }

  // Für Tests: die Simulation mit festem Zeitschritt und vorgegebener Eingabe vorspulen.
  // rueckruf(f, beine) wird nach jedem Schritt aufgerufen. schritt: Zeitschritt (Grundwert 1/60 s; Tests einer
  // niedrigeren Bildrate setzen etwa 1/30 s, höchstens 0,05 s wie die Spielschleife)
  function simuliere(sekunden, e = {}, rueckruf, schritt = 1 / 60) {
    const dt = Math.min(0.05, schritt);
    for (let t = 0; t < sekunden; t += dt) {
      const ein = { ...leer, ...e, springen: !!e.springen && t === 0 };
      if (typeof e.springenBei === 'function') ein.springen = !!e.springenBei(f, t);
      if (e.kamera) fuehreKamera(dt, ein);
      simSchritt(dt, ein);
      if (rueckruf) rueckruf(f, beine, t);
    }
  }

  const blase = new THREE.Vector3();
  let ersterBildRuf = null;
  function bild(jetzt) {
    requestAnimationFrame(bild);
    const rohDt = Math.max(0.0001, (jetzt - letzte) / 1000), echtDt = Math.min(0.25, rohDt);
    letzte = jetzt;
    const dt = Math.min(echtDt, 0.05);
    const aktiv = spiel.laeuft && !spiel.pausiert;
    qualitaet.messe(rohDt, !aktiv || document.hidden || kontext.verloren, medien.zustand.offen > 0);   // (ungekappt: sehr langsame Bilder zählen als solche)
    if (kontext.verloren) { pruefeGrafik(); return; }

    if (aktiv) {
      const e = eingabe.lies();
      // Zoom (zwei Finger, Mausrad); gezoomt dreht die Kamera entsprechend feiner
      if (e.zoomFaktor !== 1) { kam.zoome(e.zoomFaktor); e.zoomFaktor = 1; }
      fuehreKamera(echtDt, e);
      simSchritt(dt, e);
    }
    // Fernblick beim starken Heranzoomen: Der Kopf der Figur wird wie in der Ego-Sicht ausgeblendet
    const egoSicht = kam.zustand.modus === 'ego' || kam.zustand.fernblick;
    if (figur.kopf.visible === egoSicht) figur.setzeEgo(egoSicht);

    const reit = rz.anteil > 0 ? {
      anteil: rz.anteil, basisY: pz.pos.y + pz.sprungY + pModell.masse.mitteHoch + pModell.masse.sattel.y,
      augen: figur.masse.augen - figur.masse.huefte, wippen: pAnimation.wippen, galopp: pAnimation.galoppAnteil,
    } : null;
    kam.aktualisiere(dt, f, figur.masse.groesse, figur.masse.augen, reit);
    umweltBild(echtDt);
    lage.aktiv = aktiv; lage.pausiert = spiel.pausiert;
    erweiterungen.bild(echtDt, lage);
    himmel.aktualisiere(kam.kamera, f.pos);
    gras.aktualisiere(dt, f.pos);
    wald.aktualisiere(kam.kamera.position, stufe.sichtweite);
    // Rock und Mantel folgen den Beinen; Handformen des Greifsystems (Etappe M3: beim Reiten halten beide Hände die Zügel)
    figur.stoff.aktualisiere(echtDt);
    // (Etappe F3: Zügelgriff, die Faust mit dem Daumen oben; die Zügel enden wie bisher am Haltepunkt)
    if (rz.zustand === 'reitet') { figur.greifeMit('rechts', 'zuegel'); figur.greifeMit('links', 'zuegel'); }
    figur.wendeGriffAn(aktiv, dt);   // (in der Pause bleiben die Handformen, wie sie sind)
    renderer.render(szene, kam.kamera);
    if (!startZeit.erstesBild) { startZeit.erstesBild = performance.now() / 1000; zeitmarke('erstes Bild'); }
    if (ersterBildRuf) { const r = ersterBildRuf; ersterBildRuf = null; r(); }
    // Sprechblase über dem Dorfbewohner, der gerade spricht
    const sp = bewohner.sprech;
    if (aktiv && sp.bewohner) {
      blase.copy(sp.bewohner.pos); blase.y += sp.bewohner.blasenHoehe ?? 1.95; blase.project(kam.kamera);
      ui.setzeSprechblase(blase.z < 1 ? sp.text : null, (blase.x * 0.5 + 0.5) * innerWidth, (0.5 - blase.y * 0.5) * innerHeight);
    } else ui.setzeSprechblase(null);
    diagnose.aktualisiere(echtDt);
  }

  // Kontext für die Erweiterungen (zugleich der Zugriff für Tests): alle Systeme des Spiels
  const K = {
    renderer, szene, gelaende, physik, hindernisse, wald, gras, tageslauf, himmel, bewegung, inventar, aendereInventar, dorf, bewohner, interaktion, dorfton,
    get figur() { return figur; }, get beine() { return beine; }, get fackel() { return fackel; }, get reiten() { return reiten; }, get merkmale() { return merkmale; },
    pferd, pferdeton, spuren, spritzer, ringe, jahr, wetter, wirkung, niederschlag, umweltton, natur: NATUR, setzeUmweltSofort, umweltBild, grafikKontext: kontext,
    // Zeitsprung der Testhilfen (Etappe M1): Umwelt sofort anpassen, keine nachgeholten Stundenwechsel
    zeitSprung() {
      const vor = jahreszeitAlt;
      jahr.aktualisiere(); setzeUmweltSofort(); stundeAlt = null;
      if (vor !== null && vor !== jahr.werte.jahreszeit) ereignisse.melde('jahreszeit', { jahreszeit: jahr.werte.jahreszeit, name: jahr.werte.name });
    }, get folgeGewicht() { return folgeGewicht; }, setzePferd, faerbePferd, zeigeHinweis,
    absprung() { ui.setzeReiten(false); eingabe.beendeSprint(); mitteOffen = true; },
    kam, eingabe, qualitaet, f, standDaten, wendeStandAn, neuesSpiel, speichere, wendeEinstellungenAn, simuliere, setzeFigur, weitereAngebote: weitereListe,
    ereignisse, medien, ui, ton, speicher, einstellungen, spiel, CONFIG, WELT, DORF, aktion,
    get erweiterungen() { return erweiterungen ? erweiterungen.nach : {}; }, get stufe() { return stufe; },
    setzeReitAngebot(fn) { reitAngebot = fn; }, get reitAngebot() { return reitAngebot; },
    erweiterungen_aktion: (name, wert) => (erweiterungen ? erweiterungen.aktion(name, wert) : false),
    erweiterungHinzu: (d) => erweiterungen.fuegeHinzu(d),
  };
  zeitmarke('Figur, Pferd, Umwelt');
  await ladeSchritt(0.55, 'Tiere, Wald und Dorfleben …');
  erweiterungen = erzeugeErweiterungen(K);
  if (stufe) erweiterungen.qualitaet(stufe, stufe.name);
  zeitmarke('Erweiterungen');
  await ladeSchritt(0.75, 'Die Grafik wird vorbereitet …');

  // Startzustand für den Hintergrund des Startbildschirms
  neuesSpiel();
  beine.aktualisiere(0.016, f);
  pAnimation.aktualisiere(0.016, pz, false);
  // Erstes Bild noch unter der Ladeanzeige (Etappe M2): Das Übersetzen der Shader hält es auf. Erst danach erscheinen
  // die Startknöpfe, die sonst so lange eingefroren dastünden. (Ein Vorab-Übersetzen aller Shader mit compileAsync
  // verlängerte den Start im Testbrowser: Es übersetzt auch alles, was noch nicht zu sehen ist.)
  await new Promise((r) => { ersterBildRuf = r; requestAnimationFrame(bild); setTimeout(r, CONFIG.ladung.erstesBildHoechstMs); });

  // Ausrüstung im Spiel ändern (Inventar): nur zu Fuß; die Figur wird neu gebaut
  function aendereInventar(d) {
    if (rz.zustand !== 'frei') return 'reitet';
    if (d.art === 'kleidung') inventar.setzeKleidung(d.id, d.wert); else inventar.lege(d.id, !!d.wert);
    baueFigur();
    beine.aktualisiere(0.016, f);
    return 'ok';
  }
  ui.setzeInventarQuelle(() => ({ kleidung: inventar.zustand.kleidung, ausruestung: inventar.zustand.ausruestung, sachen: inventar.zustand.sachen, werte: inventar.werte(), last: bewegung.last() }));

  return K;
}

let S = null; // Spielsysteme nach dem Aufbau
// Figurenbaukasten vor Spielbeginn
const baukasten = erzeugeBaukasten(document.getElementById('ui'), (merkmale, kleidung) => aktion('neu', { merkmale, kleidung }), () => {});

function starteSpiel() {
  spiel.laeuft = true; spiel.pausiert = false;
  spiel.autoUhr = 0; spiel.seitErinnerung = 0;
  ui.schliesseMenue();
  ui.zeigeSpiel();
  S.eingabe.setzeAktiv(true);
}
function pausiere(an) {
  spiel.pausiert = an;
  S.eingabe.setzeAktiv(!an);
}

// Aktionen aus Oberfläche und Eingabe
function aktion(name, wert) {
  if (!S) return;
  switch (name) {
    case 'fortsetzen': {
      const stand = speicher.ladeNeuesten();
      if (!stand) { ui.meldung('Kein Spielstand gefunden.', 'schlecht'); break; }
      try { S.wendeStandAn(stand); starteSpiel(); }
      catch (f) { ui.meldung(f.message, 'schlecht'); }
      break;
    }
    case 'neu': S.neuesSpiel(wert || null); starteSpiel(); break;
    case 'baukasten': baukasten.oeffne(); break;
    case 'inventar': {
      const e = S.aendereInventar(wert);
      if (e === 'reitet') ui.meldung('Die Ausrüstung lässt sich nur zu Fuß ändern.', 'schlecht');
      S.speichere('auto');
      ui.aktualisiereInventar();
      break;
    }
    case 'menue':
      if (!spiel.laeuft) { if (ui.menueOffen) ui.schliesseMenue(); break; }
      if (S.tageslauf.imZeitraffer) break;
      if (ui.menueOffen) { ui.schliesseMenue(); pausiere(false); }
      else { pausiere(true); ui.zeigeMenue('haupt'); }
      break;
    case 'weiter': ui.schliesseMenue(); pausiere(false); break;
    case 'perspektive':
      if (!spiel.laeuft || spiel.pausiert) break;
      S.figur.setzeEgo(S.kam.wechsle() === 'ego');
      break;
    case 'speichern': S.speichere('manuell'); break;
    case 'laden': {
      const stand = speicher.lade('manuell');
      if (!stand) { ui.meldung('Es gibt noch keinen eigenen Spielstand.', 'schlecht'); break; }
      try { S.wendeStandAn(stand); ui.schliesseMenue(); pausiere(false); ui.meldung('Spielstand geladen.', 'gut'); }
      catch (f) { ui.meldung(f.message, 'schlecht'); }
      break;
    }
    case 'rasten':
    case 'warten':
      if (S.f.schwimmt || S.f.sinkt || (S.reiten.zustand.zustand === 'reitet' && S.pferd.zustand.schwimmt)) { ui.meldung('Im tiefen Wasser können Sie nicht rasten.', 'schlecht'); break; }
      if (S.reiten.zustand.zustand !== 'frei' && S.reiten.zustand.zustand !== 'reitet') break;
      ui.schliesseMenue(); pausiere(false);
      if (name === 'rasten') S.tageslauf.vergehen(Number(wert) || 1); else S.tageslauf.warteBis(Number(wert) || 0);
      break;
    case 'pferd': {
      // Aufsitzen am Pferd, Absteigen im Sattel (das Pferd hält dafür zuerst an)
      if (!spiel.laeuft || spiel.pausiert || S.tageslauf.imZeitraffer) break;
      const r = S.reiten;
      // Taste E: Liegt ein Ziel der Interaktion in Reichweite, gilt sie diesem (das Pferd hat seine eigene Bildschirmtaste)
      if (r.zustand.zustand === 'frei' && (S.interaktion.aktiv || (wert !== 'taste' && S.interaktion.zustand.kandidat))) { if (wert !== 'taste') aktion('aktion'); break; }
      if (r.zustand.zustand === 'frei') {
        const p = r.pruefeAufsitzen();
        if (p.nah && !p.ok && p.grund) S.zeigeHinweis(p.grund === 'wasser' ? 'aufsitzenWasser' : 'aufsitzenSteil');
        else if (r.sitzeAuf() === 'eng') ui.meldung(MELDUNGEN.aufsitzenEng, 'schlecht');
      } else if (r.zustand.zustand === 'reitet') {
        const e = r.steigeAb();
        if (e === 'wasser') ui.meldung(MELDUNGEN.absteigenWasser, 'schlecht');
        else if (e === 'eng') ui.meldung(MELDUNGEN.absteigenEng, 'schlecht');
        else if (e === 'sprung') S.absprung();
      }
      break;
    }
    case 'aktion':
      // Bedienelement der Interaktion: Ablauf beginnen bzw. im laufenden Ablauf weiterschalten (aufstehen, umkehren)
      // (beim Reiten: die angebotene Aktion der Erweiterungen, Etappe M3)
      if (spiel.laeuft && !spiel.pausiert && S.reiten.zustand.zustand === 'reitet' && S.reitAngebot && !S.tageslauf.imZeitraffer) { const a = S.reitAngebot(); if (a) a.tu(); break; }
      if (!spiel.laeuft || spiel.pausiert || S.reiten.zustand.zustand !== 'frei') break;
      if (S.tageslauf.imZeitraffer && !S.interaktion.aktiv) break;
      S.interaktion.starte();
      break;
    case 'angebot': {
      // Auswahlleiste (Etappe M1): wert = Nummer der angezeigten weiteren Aktion (1 …)
      if (!spiel.laeuft || spiel.pausiert || S.reiten.zustand.zustand !== 'frei' || S.interaktion.aktiv || S.tageslauf.imZeitraffer) break;
      const w = S.weitereAngebote[Number(wert) - 1];
      if (w) S.interaktion.waehle(w.nr);
      break;
    }
    case 'ablegen':
      // (feste Gegenstände wie der Becher bleiben am Gürtel)
      if (SACHEN[wert] && SACHEN[wert].fest) { ui.meldung(`${SACHEN[wert].name}: bleibt am Gürtel.`, '', 2500); break; }
      if (S.reiten.zustand.zustand !== 'frei' || S.interaktion.aktiv || !S.f.amBoden || S.f.schwimmt) { ui.meldung('Ablegen ist nur im Stand zu Fuß möglich.', 'schlecht'); break; }
      if (S.interaktion.lege(String(wert))) { S.ereignisse.melde('abgelegt', { art: String(wert) }); S.speichere('auto'); ui.aktualisiereInventar(); }
      break;
    case 'zumDorf': {
      // Testhilfe: Figur (oder Pferd und Reiter) an den Dorfrand setzen
      const a = S.dorf.ankunft, zr = S.reiten.zustand.zustand;
      if (zr === 'reitet') S.setzePferd(a.x, a.z, a.gier, true); else if (zr === 'frei') S.setzeFigur(a.x, a.z, a.gier); else break;
      S.kam.zustand.gier = a.gier;
      if (ui.menueOffen) { ui.schliesseMenue(); pausiere(false); }
      break;
    }
    case 'fackel':
      if (!spiel.laeuft || spiel.pausiert) break;
      if (S.f.schwimmt || S.f.sinkt) { ui.meldung('Im Wasser lässt sich keine Fackel halten.'); break; }
      ui.setzeFackel(S.fackel.schalte());
      break;
    // (zum Testen: „Zur nächsten Jahreszeit“ und die übrigen Zeit- und Wetterhilfen stehen in der Erweiterung
    // „testhilfen“ (Etappe M1): Die Jahreszeit wechselt dort sofort, die Uhrzeit bleibt)
    case 'zeitrafferAbbrechen': S.tageslauf.abbrechen(); break;
    case 'codeErzeugen': ui.codeFeld().value = speicher.exportiere(S.standDaten()); break;
    case 'codeKopieren': {
      const feld = ui.codeFeld();
      if (!feld.value) feld.value = speicher.exportiere(S.standDaten());
      const fertig = (ok) => ui.meldung(ok ? 'Code kopiert. Bewahren Sie ihn außerhalb des Browsers auf.' : 'Kopieren nicht möglich. Bitte den Code von Hand markieren und kopieren.', ok ? 'gut' : 'schlecht');
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(feld.value).then(() => fertig(true), () => { feld.focus(); feld.select(); fertig(false); });
      } else { feld.focus(); feld.select(); let ok = false; try { ok = document.execCommand('copy'); } catch { ok = false; } fertig(ok); }
      break;
    }
    case 'codeEinlesen': {
      try {
        const stand = speicher.importiere(ui.codeFeld().value);
        S.wendeStandAn(stand);
        S.speichere('auto');
        starteSpiel();
        ui.meldung('Spielstand eingelesen.', 'gut');
      } catch (f) { ui.meldung(f.message, 'schlecht'); }
      break;
    }
    case 'einstellung': {
      const { name: n, wert: w } = wert;
      if (n === 'qualitaet') einstellungen.qualitaet = w;
      else if (n === 'laut') { einstellungen.lautstaerke = Number(w); }
      else if (n === 'stumm') einstellungen.stumm = !!w;
      else if (n === 'empf') einstellungen.empfindlichkeit = Number(w);
      else if (n === 'daempfung') einstellungen.kameraDaempfung = Math.min(CONFIG.kamera.folgen.daempfungMax, Math.max(CONFIG.kamera.folgen.daempfungMin, Number(w) || CONFIG.kamera.folgen.daempfung));
      else if (n === 'tag') einstellungen.stundenDauer = Number(w);
      else if (n === 'nacht') einstellungen.nachtHelligkeit = Number(w);
      else if (n === 'wetter') { S.wetter.halteFest(w === 'auto' ? null : String(w)); break; }
      else if (n === 'fell') { S.faerbePferd(String(w), S.pferd.farbe.maehne); S.speichere('auto'); break; }
      else if (n === 'maehne') { S.faerbePferd(S.pferd.farbe.fell, String(w)); S.speichere('auto'); break; }
      else if (n === 'kamerafolgt') einstellungen.kameraFolgt = !!w;
      else if (n === 'figursteuerung') einstellungen.figurSteuerung = !!w;
      else if (n === 'hinweise') { einstellungen.hinweise = !!w; if (!w) ui.verbergeHinweis(); }
      else einstellungen[n] = w;      // Einstellungen der Erweiterungen
      S.wendeEinstellungenAn();
      S.ereignisse.melde('einstellung', { name: n, wert: w });
      if (n === 'laut' || n === 'stumm') ton.pruefton();
      sichereEinstellungen();
      break;
    }
    case 'diagnose':
      einstellungen.diagnose = diagnose.wechsle();
      sichereEinstellungen();
      break;
    case 'hauptmenue':
      S.speichere('auto');
      spiel.laeuft = false; spiel.pausiert = false;
      S.eingabe.setzeAktiv(false);
      ui.schliesseMenue();
      ui.zeigeStart(true);
      break;
    default:
      // unbekannte Aktionen gehen an die Erweiterungen
      S.erweiterungen_aktion(name, wert);
      break;
  }
}

// Aufbau erst nach dem ersten Bild, damit der Startbildschirm sofort erscheint
requestAnimationFrame(() => setTimeout(async () => {
  try {
    S = await baue();
    // Medien der Gruppe „start“ vorab laden (mit Höchstzeit), dann die Startknöpfe freigeben
    const frei = () => { if (!S.startFrei) { S.startFrei = true; zeitmarke('Medien'); startZeit.bereit = performance.now() / 1000; ui.zeigeStart(!!speicher.ladeNeuesten()); } };
    S.medien.lade('start', (a) => ui.startFortschritt(0.85 + 0.15 * a, 'Klänge und Bilder werden geladen …')).then(frei, frei);
    setTimeout(frei, CONFIG.medien.startHoechstSek * 1000);
    // Zugriff für Tests und Fehlersuche
    // (die Figur wird bei Änderungen neu gebaut: Die Zugriffe darauf bleiben über Getter aktuell)
    window.__spiel = Object.defineProperties({ VERSION, CONFIG, WELT, spiel, einstellungen, speicher, ton, ui, aktion, diagnose, baukasten, startZeit, Raycaster: THREE.Raycaster }, Object.getOwnPropertyDescriptors(S));
  } catch (f) {
    console.error(f);
    ui.startFehler(`Das Spiel konnte nicht gestartet werden: ${f.message}`);
  }
}, 30));
