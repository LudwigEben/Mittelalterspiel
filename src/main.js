// Zusammenbau des Spiels und Hauptschleife.
import * as THREE from 'three';
import { CONFIG, VERSION } from './config.js';
import { WELT } from './daten/welt.js';
import { HINWEISE, MELDUNGEN } from './daten/hinweise.js';
import { erzeugeGelaende } from './welt/gelaende.js';
import { erzeugeHindernisse } from './welt/hindernisse.js';
import { erzeugeWald, erzeugeGras } from './welt/vegetation.js';
import { erzeugePhysikwelt } from './physik/physikwelt.js';
import { erzeugeFigurbewegung } from './physik/figurbewegung.js';
import { erzeugeFigur } from './figur/figur.js';
import { erzeugeBeinanimation } from './figur/beine.js';
import { erzeugeKamera } from './figur/kamera.js';
import { erzeugeTageslauf } from './umwelt/tageslauf.js';
import { erzeugeHimmel } from './umwelt/himmel.js';
import { erzeugeFackel } from './umwelt/fackel.js';
import { erzeugeEingabe } from './eingabe/eingabe.js';
import { erzeugeOberflaeche } from './oberflaeche/oberflaeche.js';
import { erzeugeSpeicher } from './speichern/speicher.js';
import { erzeugeQualitaet } from './kern/qualitaet.js';
import { erzeugeDiagnose } from './kern/diagnose.js';
import { erzeugeTon } from './ton/ton.js';

const leinwand = document.getElementById('leinwand');
const speicher = erzeugeSpeicher();
const ton = erzeugeTon();

// Einstellungen (bleiben unabhängig vom Spielstand erhalten)
const einstellungen = {
  qualitaet: 'auto', lautstaerke: CONFIG.ton.lautstaerke, stumm: false, empfindlichkeit: 1,
  stundenDauer: CONFIG.zeit.echtSekundenProSpielstunde / 60,   // Echtminuten je Spielstunde
  nachtHelligkeit: CONFIG.nacht.helligkeit,
  ausruestung: CONFIG.ausruestung.start,                       // vorläufige Gewichtsklasse zum Testen
  hinweise: true, gesehen: {}, diagnose: false,
  ...speicher.ladeEinstellungen(),
};
if (!CONFIG.zeit.stundenDauerWahl.includes(einstellungen.stundenDauer)) einstellungen.stundenDauer = CONFIG.zeit.echtSekundenProSpielstunde / 60;
if (!CONFIG.ausruestung.klassen[einstellungen.ausruestung]) einstellungen.ausruestung = CONFIG.ausruestung.start;
const sichereEinstellungen = () => speicher.speichereEinstellungen(einstellungen);

const ui = erzeugeOberflaeche(document.getElementById('ui'), aktion);
ui.setzeEinstellungen(einstellungen);

let diagnose = null;
const spiel = { laeuft: false, pausiert: false, spielzeit: 0, seitErinnerung: 0, autoUhr: 0 };

function baue() {
  const renderer = new THREE.WebGLRenderer({
    canvas: leinwand, antialias: devicePixelRatio < 2, powerPreference: 'high-performance',
  });
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  const szene = new THREE.Scene();

  // Welt
  const gelaende = erzeugeGelaende(WELT);
  const physik = erzeugePhysikwelt(gelaende);
  const hindernisse = erzeugeHindernisse(WELT, gelaende, physik);
  const wald = erzeugeWald(WELT, gelaende, physik);
  const gras = erzeugeGras(WELT, gelaende);
  szene.add(gelaende.gruppe, hindernisse.gruppe, wald.gruppe, gras.netz);

  // Umwelt
  const tageslauf = erzeugeTageslauf();
  const himmel = erzeugeHimmel(szene, tageslauf);

  // Figur
  const figur = erzeugeFigur(CONFIG.figur.groesse);
  szene.add(figur.wurzel, figur.beinGruppe);
  const bewegung = erzeugeFigurbewegung(gelaende, physik);
  const beine = erzeugeBeinanimation(figur, physik, gelaende);
  const fackel = erzeugeFackel(figur);
  const kam = erzeugeKamera(physik);
  const f = bewegung.zustand;

  const eingabe = erzeugeEingabe(leinwand, (name, wert) => {
    if (name === 'geraet') ui.setzeGeraet(wert);
    else if (name === 'stick') ui.setzeStick(wert);
    else if (name === 'schalter') ui.setzeSchalter(eingabe.laufSchalter, eingabe.schleichSchalter, eingabe.sprintSchalter);
    else if (name === 'zeigerFrei') { if (spiel.laeuft && !spiel.pausiert) aktion('menue'); }
    else aktion(name, wert);
  });
  ui.setzeGeraet(eingabe.zustand.geraet);
  eingabe.taste(ui.tasten.springen, () => eingabe.springe());
  eingabe.taste(ui.tasten.laufen, () => eingabe.schalteLaufen());
  eingabe.taste(ui.tasten.sprint, () => eingabe.schalteSprint());
  eingabe.taste(ui.tasten.schleichen, () => eingabe.schalteSchleichen());

  // Qualität
  let stufe = null;
  const qualitaet = erzeugeQualitaet((q) => {
    stufe = q;
    renderer.setPixelRatio(Math.min(devicePixelRatio, q.pixel));
    passeGroesseAn();
    kam.setzeSichtweite(q.sichtweite);
    himmel.setzeQualitaet(q);
    gras.setzeAnzahl(q.pflanzen);
  }, () => eingabe.zustand.geraet === 'touch');

  function passeGroesseAn() {
    const b = innerWidth, h = innerHeight;
    renderer.setSize(b, h, false);
    kam.setzeGroesse(b, h);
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
    aufrufe: renderer.info.render.calls, dreiecke: renderer.info.render.triangles,
    pos: f.pos, untergrund: f.untergrund, tempo: f.tempo, gang: f.gang,
    ausdauer: f.ausdauer, amBoden: f.amBoden, schwimmt: f.schwimmt, zeit: tageslauf.text(),
    ausruestung: f.ausruestung, fackel: fackel.zustand.an, stundenDauer: einstellungen.stundenDauer,
    perspektive: kam.zustand.modus, geraet: eingabe.zustand.geraet,
    speicher: speicher.status, grafik,
  }));
  diagnose.knopfZu.addEventListener('click', () => aktion('diagnose'));
  diagnose.knopfKopieren.addEventListener('click', async () => {
    const ok = await diagnose.kopiere();
    ui.meldung(ok ? 'Fehlerbericht kopiert.' : 'Kopieren nicht möglich. Bitte den Text im Feld von Hand kopieren.', ok ? 'gut' : 'schlecht');
  });
  renderer.domElement.addEventListener('webglcontextlost', (e) => { e.preventDefault(); diagnose.merke('Grafik', 'WebGL-Kontext verloren'); });

  // Einstellungen anwenden
  function wendeEinstellungenAn() {
    qualitaet.setzeModus(einstellungen.qualitaet);
    if (einstellungen.qualitaet === 'auto') qualitaet.setzeStufe(qualitaet.zustand.stufe);
    ton.setzeLautstaerke(einstellungen.lautstaerke);
    ton.setzeStumm(einstellungen.stumm);
    eingabe.zustand.empfindlichkeit = einstellungen.empfindlichkeit;
    CONFIG.zeit.echtSekundenProSpielstunde = 60 * einstellungen.stundenDauer;
    himmel.setzeNachthelligkeit(einstellungen.nachtHelligkeit);
    f.ausruestung = einstellungen.ausruestung;
    diagnose.zeige(!!einstellungen.diagnose);
  }
  wendeEinstellungenAn();

  // --- Spielstand ---
  function standDaten() {
    return {
      welt: WELT.id,
      spieler: { x: f.pos.x, z: f.pos.z, gier: f.gier, ausdauer: f.ausdauer, fackel: fackel.zustand.an },
      kamera: { modus: kam.zustand.modus, gier: kam.zustand.gier, neigung: kam.zustand.neigung },
      zeit: { stunden: tageslauf.zustand.stunden },
      spielzeit: spiel.spielzeit,
    };
  }
  function setzeFigur(x, z, gier) {
    bewegung.setze(x, z, gier);
    beine.setzeZurueck(f);
    figur.setzeEgo(kam.zustand.modus === 'ego');
  }
  function wendeStandAn(s) {
    if (s.welt && s.welt !== WELT.id) throw new Error('Der Spielstand gehört zu einem anderen Gelände.');
    const sp = s.spieler || {};
    kam.zustand.modus = s.kamera && s.kamera.modus === 'ego' ? 'ego' : 'schulter';
    kam.zustand.gier = (s.kamera && Number(s.kamera.gier)) || 0;
    kam.zustand.neigung = (s.kamera && Number(s.kamera.neigung)) || 0;
    const g = WELT.begehbar;
    setzeFigur(Math.max(-g, Math.min(g, Number(sp.x) || 0)), Math.max(-g, Math.min(g, Number(sp.z) || 0)), Number(sp.gier) || 0);
    f.ausdauer = Math.max(0, Math.min(CONFIG.ausdauer.max, Number(sp.ausdauer) || CONFIG.ausdauer.max));
    f.erschoepft = false;
    ui.setzeFackel(fackel.setze(!!sp.fackel));
    tageslauf.setzeStunden((s.zeit && Number(s.zeit.stunden)) || CONFIG.zeit.startStunde);
    spiel.spielzeit = Number(s.spielzeit) || 0;
  }
  function neuesSpiel() {
    kam.zustand.modus = 'schulter';
    kam.zustand.gier = WELT.start.blick; kam.zustand.neigung = -0.1;
    setzeFigur(WELT.start.x, WELT.start.z, WELT.start.blick);
    f.ausdauer = CONFIG.ausdauer.max; f.erschoepft = false;
    ui.setzeFackel(fackel.setze(false));
    tageslauf.setzeStunden(CONFIG.zeit.startStunde);
    spiel.spielzeit = 0;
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
  const leer = { x: 0, y: 0, laufen: false, sprint: false, schleichen: false, springen: false };
  let letzte = performance.now(), warRaffer = false;

  // Ein Simulationsschritt: Bewegung, Beine, Zeit, Hinweise, Speichern
  function simSchritt(dt, e) {
    const raffer = tageslauf.imZeitraffer;
    const ego = kam.zustand.modus === 'ego';
    if (raffer) { e.springen = false; bewegung.aktualisiere(dt, leer, kam.zustand.gier, ego); }
    else bewegung.aktualisiere(dt, e, kam.zustand.gier, ego);
    if (f.sprintLeer) eingabe.sprintErschoepft();
    if (f.gerettet) {
      // Im tiefen Wasser untergegangen: zurück am letzten sicheren Uferpunkt
      beine.setzeZurueck(f);
      ui.meldung(f.ausruestung === 'schwer' ? MELDUNGEN.untergegangenSchwer : MELDUNGEN.untergegangen, 'schlecht', 7000);
    }
    if (f.schwimmt && fackel.zustand.an) { ui.setzeFackel(fackel.setze(false)); ui.meldung(MELDUNGEN.fackelNass); }
    beine.aktualisiere(dt, f);
    fackel.aktualisiere(dt, ego);
    tageslauf.aktualisiere(dt);
    if (raffer) f.ausdauer = Math.min(CONFIG.ausdauer.max, f.ausdauer + 40 * dt);
    if (raffer !== warRaffer) { ui.zeigeZeitraffer(raffer); warRaffer = raffer; }

    spiel.spielzeit += dt;
    pruefeHinweise(dt);

    // Automatisch speichern und an den Code erinnern
    spiel.autoUhr += dt;
    if (spiel.autoUhr >= CONFIG.speichern.autoIntervallSek && f.amBoden && !raffer) {
      spiel.autoUhr = 0;
      speichere('auto');
    }
    spiel.seitErinnerung += dt;
    if (spiel.seitErinnerung >= CONFIG.speichern.erinnerungMinuten * 60) {
      spiel.seitErinnerung = 0;
      const kuerzlich = speicher.status.letzterExport && Date.now() - speicher.status.letzterExport < CONFIG.speichern.erinnerungMinuten * 60000;
      if (!kuerzlich) ui.meldung('Erinnerung: Sichern Sie Ihren Spielstand-Code (Menü). Safari kann Browserdaten löschen.', '', 9000);
    }
    ui.setzeHud(tageslauf.text(), f.ausdauer / CONFIG.ausdauer.max, f.erschoepft || f.ausdauer < 15);
  }

  // Für Tests: die Simulation mit festem Zeitschritt und vorgegebener Eingabe vorspulen.
  // rueckruf(f, beine) wird nach jedem Schritt aufgerufen.
  function simuliere(sekunden, e = {}, rueckruf) {
    const dt = 1 / 60;
    for (let t = 0; t < sekunden; t += dt) {
      const ein = { ...leer, ...e, springen: !!e.springen && t === 0 };
      if (typeof e.springenBei === 'function') ein.springen = !!e.springenBei(f, t);
      simSchritt(dt, ein);
      if (rueckruf) rueckruf(f, beine, t);
    }
  }

  function bild(jetzt) {
    requestAnimationFrame(bild);
    const echtDt = Math.min(0.25, Math.max(0.0001, (jetzt - letzte) / 1000));
    letzte = jetzt;
    const dt = Math.min(echtDt, 0.05);
    const aktiv = spiel.laeuft && !spiel.pausiert;
    qualitaet.messe(echtDt, !aktiv || document.hidden);

    if (aktiv) {
      const e = eingabe.lies();
      kam.drehe(e.blickX, e.blickY);
      e.blickX = 0; e.blickY = 0;
      simSchritt(dt, e);
    }

    kam.aktualisiere(dt, f, figur.masse.groesse, figur.masse.augen);
    himmel.aktualisiere(kam.kamera, f.pos);
    gras.aktualisiere(dt, f.pos);
    wald.aktualisiere(kam.kamera.position, stufe.sichtweite);
    renderer.render(szene, kam.kamera);
    diagnose.aktualisiere(echtDt);
  }

  // Startzustand für den Hintergrund des Startbildschirms
  neuesSpiel();
  beine.aktualisiere(0.016, f);
  requestAnimationFrame(bild);

  return {
    renderer, szene, gelaende, physik, hindernisse, wald, gras, tageslauf, himmel, fackel, figur, bewegung, beine,
    kam, eingabe, qualitaet, f, standDaten, wendeStandAn, neuesSpiel, speichere, wendeEinstellungenAn, simuliere, setzeFigur,
  };
}

let S = null; // Spielsysteme nach dem Aufbau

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
    case 'neu': S.neuesSpiel(); starteSpiel(); break;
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
      if (S.f.schwimmt || S.f.sinkt) { ui.meldung('Im tiefen Wasser können Sie nicht rasten.', 'schlecht'); break; }
      ui.schliesseMenue(); pausiere(false);
      if (name === 'rasten') S.tageslauf.vergehen(Number(wert) || 1); else S.tageslauf.warteBis(Number(wert) || 0);
      break;
    case 'fackel':
      if (!spiel.laeuft || spiel.pausiert) break;
      if (S.f.schwimmt || S.f.sinkt) { ui.meldung('Im Wasser lässt sich keine Fackel halten.'); break; }
      ui.setzeFackel(S.fackel.schalte());
      break;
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
      else if (n === 'tag') einstellungen.stundenDauer = Number(w);
      else if (n === 'nacht') einstellungen.nachtHelligkeit = Number(w);
      else if (n === 'ausruestung') einstellungen.ausruestung = String(w);
      else if (n === 'hinweise') { einstellungen.hinweise = !!w; if (!w) ui.verbergeHinweis(); }
      S.wendeEinstellungenAn();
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
    default: break;
  }
}

// Aufbau erst nach dem ersten Bild, damit der Startbildschirm sofort erscheint
requestAnimationFrame(() => setTimeout(() => {
  try {
    S = baue();
    ui.zeigeStart(!!speicher.ladeNeuesten());
    // Zugriff für Tests und Fehlersuche
    window.__spiel = { VERSION, CONFIG, WELT, spiel, einstellungen, speicher, ton, ui, aktion, diagnose, ...S };
  } catch (f) {
    console.error(f);
    ui.startFehler(`Das Spiel konnte nicht gestartet werden: ${f.message}`);
  }
}, 30));
