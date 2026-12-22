// Führung von Kamera und Figur aus der Eingabe: gemeinsame Bedienung von Spiel (src/main.js) und Figurenwerkstatt
// (src/werkstatt/). Hier steht, wie die Kamera der Figur folgt und wie der Stick die Figur (zu Fuß) lenkt; Trägheit,
// Gangarten und Kollision rechnet src/physik/figurbewegung.js.
import { CONFIG } from '../config.js';
import { hyp } from '../kern/mathe.js';

export const LEERE_EINGABE = { x: 0, y: 0, laufen: false, sprint: false, schleichen: false, springen: false, tempoMax: 0 };

// kam: Kamera (src/figur/kamera.js); f: Zustand der Figurbewegung; einstellungen: kameraFolgt, figurSteuerung,
// kameraDaempfung; pferd (wahlweise): { reitet(), frei(), zustand } ; ruht(): keine Nachführung (Zeitraffer)
export function erzeugeFuehrung({ kam, f, einstellungen, pferd = null, ruht = () => false }) {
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
    const KF = CONFIG.kamera.folgen, reitet = !!pferd && pferd.reitet(), st = hyp(e.x, e.y), tempo = reitet ? pferd.zustand.tempo : f.tempo;
    const bx = e.blickX || 0, by = e.blickY || 0;
    if (bx !== 0 || by !== 0) { seitBlick = 0; kamFrei = true; bewegtSeit = 0; } else seitBlick += echtDt;
    // Bewegung am Stück: Stehen heißt Tempo unter tempoStill für mindestens stillSek
    stillSeit = tempo < KF.tempoStill ? stillSeit + echtDt : 0;
    if (stillSeit >= KF.stillSek) bewegtSeit = 0; else if (tempo >= KF.tempoStill) bewegtSeit += echtDt;
    const kannFolgen = !ruht() && (reitet || !pferd || pferd.frei()) && !(kam.zustand.modus === 'ego' && !reitet);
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
    const zielGier = reitet ? pferd.zustand.gier : f.gier;
    if (gewicht > 0) kam.folge(echtDt, zielGier, gewicht / (einstellungen.kameraDaempfung || 1)); else kam.ruheFolge();
    // wieder hinter der Figur: frei gedreht endet
    if (kamFrei && gewicht > 0 && Math.abs(Math.atan2(Math.sin(zielGier - kam.zustand.gier), Math.cos(zielGier - kam.zustand.gier))) < KF.hinterRad) kamFrei = false;
    folgeGewicht = gewicht;
    const fein = 1 / Math.max(1, kam.zustand.bildZoom || 1);
    kam.drehe(bx * fein, by * fein);
    e.blickX = 0; e.blickY = 0;
  }

  // Figurbezogene Steuerung (Einstellung, Etappe M1): Stick hoch vorwärts, runter rückwärts, links und rechts drehen
  const figurEin = { ...LEERE_EINGABE };
  let drehTempo = 0;               // Anteil der Drehrate, weich nachgeführt
  function figurEingabe(dt, ein, ego) {
    const ST = CONFIG.steuerung, ax = Math.abs(ein.x);
    const soll = ax > ST.seitAb ? -Math.sign(ein.x) * ((ax - ST.seitAb) / (1 - ST.seitAb)) ** ST.drehForm : 0;
    drehTempo += (soll - drehTempo) * (1 - Math.exp(-dt * (Math.abs(soll) > Math.abs(drehTempo) ? ST.drehEinsatz : ST.drehEnde)));
    if (soll === 0 && Math.abs(drehTempo) < 0.004) drehTempo = 0;
    const dreh = drehTempo;
    if (ego) kam.zustand.gier += dreh * ST.drehRateEgo * dt; else f.gier += dreh * ST.drehRate * dt;
    const vor = Math.abs(ein.y) > ST.vorAb ? Math.sign(ein.y) : 0;
    figurEin.x = 0; figurEin.y = vor; figurEin.laufen = ein.laufen; figurEin.schleichen = ein.schleichen; figurEin.springen = ein.springen;
    figurEin.sprint = vor > 0 && ein.sprint; figurEin.tempoMax = vor < 0 ? Math.min(ST.rueckwaerts, ein.tempoMax || Infinity) : ein.tempoMax || 0;
    figurEin.bremsenMax = ein.bremsenMax || 0;
    return figurEin;
  }
  // Ein Schritt zu Fuß: figurbezogen oder nach der Kamera
  function bewegeFigur(bewegung, dt, ein, ego) {
    if (einstellungen.figurSteuerung) bewegung.aktualisiere(dt, figurEingabe(dt, ein, ego), ego ? kam.zustand.gier : f.gier, true);
    else bewegung.aktualisiere(dt, ein, steuerRichtung(), ego);
  }

  return { fuehreKamera, bewegeFigur, steuerRichtung, get folgeGewicht() { return folgeGewicht; } };
}
