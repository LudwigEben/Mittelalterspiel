// Figurenwerkstatt: eigene Prüfseite für die Spielfigur (werkstatt.html). Sie benutzt dieselben Module wie das Spiel
// (Figur, Beinanimation, Stoff, Bewegung, Physik, Kamera, Eingabe, Sitzen), nur Prüfplatz, Studiolicht und Werkzeuge
// sind eigen. Den Spielstand und die Einstellungen des Spiels liest sie; sie schreibt nichts in den Browserspeicher.
import * as THREE from 'three';
import '../oberflaeche/stil.css';
import './werkstatt.css';
import { CONFIG, VERSION, BAUSTAND, FASSUNG } from '../config.js';
import { AUSSTATTUNG_KNAPPE } from '../daten/gegenstaende.js';
import { GESICHTSREGLER } from '../daten/aussehen.js';
import { erzeugePhysikwelt } from '../physik/physikwelt.js';
import { erzeugeFigurbewegung } from '../physik/figurbewegung.js';
import { erzeugeFigur, setzeFigurStufe } from '../figur/figur.js';
import { erzeugeBeinanimation } from '../figur/beine.js';
import { erzeugeKamera } from '../figur/kamera.js';
import { erzeugeFuehrung, LEERE_EINGABE } from '../figur/fuehrung.js';
import { erzeugeFigurleben } from '../figur/leben.js';
import { pruefeMerkmale } from '../figur/merkmale.js';
import { setzeStoff } from '../figur/gestalt.js';
import { erzeugeEingabe } from '../eingabe/eingabe.js';
import { erzeugeInventar } from '../inventar/inventar.js';
import { erzeugeInteraktion } from '../dorf/interaktion.js';
import { erzeugeSpeicher } from '../speichern/speicher.js';
import { leseEinstellungen } from '../kern/einstellungen.js';
import { erzeugeFehlerliste, kopiereText } from '../kern/fehlerliste.js';
import { STEUERFELD, bindeSteuerfeld } from '../oberflaeche/steuerfeld.js';
import { richteSymboleEin } from '../oberflaeche/symbole.js';
import { beiBeruehrung, tippe } from '../oberflaeche/tippen.js';
import { erzeugePruefgelaende, erzeugePlatz, erzeugeStudiolicht } from './platz.js';
import { erzeugeStudiokamera } from './studiokamera.js';
import { erzeugeFelder } from './felder.js';
import { erzeugeFreienKopf } from './freierkopf.js';
import { PLATZ, ANSICHTEN, KAMERA, TEMPI, WINDE, WINDRICHTUNG } from './einrichtung.js';

const { fehler, merke } = erzeugeFehlerliste();
// Nur die lesenden Zugriffe auf den Speicher des Spiels
const { ladeNeuesten, importiere, ladeEinstellungen } = erzeugeSpeicher();
const einstellungen = leseEinstellungen(ladeEinstellungen());
const STUFE = 'hoch';                          // (die Werkstatt zeigt stets die höchste Grafikstufe)

// --- Oberfläche ---
richteSymboleEin();
const wurzel = document.getElementById('ui');
const gruppe = (id, titel, knoepfe) => `<div class="w-gruppe" id="w-${id}">${titel ? `<span>${titel}</span>` : ''}${knoepfe.map(([w, t]) => `<button type="button" data-w="${w}">${t}</button>`).join('')}</div>`;
wurzel.innerHTML = `<div id="hud">
  <div id="w-oben">
    ${gruppe('ansicht', '', Object.entries(ANSICHTEN).map(([k, a]) => [k, a.name]))}
    ${gruppe('zeit', 'Zeit', TEMPI)}
    ${gruppe('wind', 'Wind', WINDE)}
    ${gruppe('teller', '', [['teller', 'Drehteller']])}
    ${gruppe('sicht', '', [['sicht', 'Ego-Sicht']])}
    ${gruppe('kopf', 'Kopf', [['eigen', 'Spiel'], ['frei', 'MakeHuman']])}
    ${gruppe('figur', '', [['figur', 'Figur']])}
    ${gruppe('kopie', '', [['kopie', 'Stand kopieren']])}
    <div id="w-anzeige"></div>
  </div>
  ${STEUERFELD}
  <button id="k-aktion" class="versteckt" type="button"></button>
  <div id="w-feld" class="rollbar versteckt"></div>
</div><div id="meldungen"></div><textarea id="w-ersatz" class="versteckt" readonly></textarea>`;
const $ = (s) => wurzel.querySelector(s), hud = $('#hud'), steuerfeld = bindeSteuerfeld(hud);
for (const [name, wert] of [['--aktion-rechts', CONFIG.bedienung.aktion.rechts], ['--aktion-hoehe', CONFIG.bedienung.aktion.hoehe], ['--aktion-breite', CONFIG.bedienung.aktion.breiteMin]]) hud.style.setProperty(name, `${wert}px`);
function meldung(text, art = '') {
  const el = document.createElement('div'); el.className = `meldung ${art}`; el.textContent = text;
  $('#meldungen').append(el); setTimeout(() => el.remove(), 4500);
}

// --- Bild, Prüfplatz, Licht ---
const leinwand = document.getElementById('leinwand');
const renderer = new THREE.WebGLRenderer({ canvas: leinwand, antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(2, devicePixelRatio || 1));
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap;
renderer.toneMapping = THREE.NeutralToneMapping;      // (wie die Stufe „hoch“ im Spiel, src/config/licht.js)
const szene = new THREE.Scene();
szene.background = new THREE.Color(PLATZ.hintergrund); szene.fog = new THREE.Fog(PLATZ.hintergrund, 28, 75);
setzeFigurStufe(STUFE); setzeStoff(true);
const gelaende = erzeugePruefgelaende(), physik = erzeugePhysikwelt(gelaende), platz = erzeugePlatz(gelaende, physik), licht = erzeugeStudiolicht();
szene.add(platz.gruppe, licht.himmel, licht.gruppe);

// --- Figur: aus dem Spielstand des Browsers, einem Code oder in Standardausstattung ---
const inventar = erzeugeInventar();
const bewegung = erzeugeFigurbewegung(gelaende, physik), f = bewegung.zustand;
const kam = erzeugeKamera(physik, gelaende), studio = erzeugeStudiokamera(gelaende);
const fuehrung = erzeugeFuehrung({ kam, f, einstellungen });
const leben = erzeugeFigurleben(); leben.setzeStufe(STUFE);
const freierKopf = erzeugeFreienKopf((t) => { merke('Vergleichskopf', t); meldung('Der Vergleichskopf ließ sich nicht laden.', 'schlecht'); });
let merkmale = pruefeMerkmale(), herkunft = 'Standardausstattung (kein Spielstand im Browser gefunden)', figur = null, beine = null;
const zustand = { ansicht: 'ganz', tempo: 1, wind: 0, teller: false, fps: 0 };

function uebernehme(stand, woher) {
  merkmale = pruefeMerkmale(stand.figur || {});
  inventar.wende(stand.inventar || {}, AUSSTATTUNG_KNAPPE);      // (wie beim Laden im Spiel)
  herkunft = woher;
}
const egoSicht = () => zustand.ansicht === 'spiel' && kam.zustand.egoSicht;
function baueFigur() {
  if (figur) { szene.remove(figur.wurzel, figur.beinGruppe); figur.entsorge(); }
  figur = erzeugeFigur(merkmale, inventar.zustand.kleidung, inventar.zustand.ausruestung);
  szene.add(figur.wurzel, figur.beinGruppe);
  CONFIG.figur.groesse = figur.masse.groesse;
  beine = erzeugeBeinanimation(figur, physik, gelaende, () => {});
  f.lastKg = inventar.werte().kg;
  freierKopf.wende(figur, merkmale);
  figur.setzeEgo(egoSicht());
  beine.setzeZurueck(f);
}
try { const s = ladeNeuesten(); if (s) uebernehme(s, 'Aus dem Spielstand dieses Browsers'); } catch (e) { merke('Spielstand', e.message); }
bewegung.setze(0, 0, 0);
kam.zustand.gier = 0;
baueFigur();

const interaktion = erzeugeInteraktion({ dorf: platz.dorf, bewegung, physik, inventar, figur: () => figur, beine: () => beine, fackelAn: () => false, rufe: () => {} });

const felder = erzeugeFelder($('#w-feld'), () => ({ merkmale, kleidung: inventar.zustand.kleidung, ausruestung: inventar.zustand.ausruestung, herkunft }), (art, id, wert) => {
  if (interaktion.aktiv) interaktion.abbrechen();
  if (art === 'merkmal') {
    merkmale = pruefeMerkmale({ ...merkmale, [id]: wert });
    // (ein Feinregler ändert nur das Gesicht: Kopf und Haar genügen)
    if (id in GESICHTSREGLER) { figur.setzeGesicht({ [id]: merkmale[id] }); return; }
  } else if (art === 'kleidung') inventar.setzeKleidung(id, wert); else inventar.lege(id, wert);
  baueFigur(); felder.fuelle();
});
felder.fuelle();
tippe($('#w-code-los'), () => {
  try { uebernehme(importiere($('#w-code').value), 'Aus dem eingefügten Spielstand-Code'); baueFigur(); felder.fuelle(); meldung('Figur aus dem Code übernommen.', 'gut'); }
  catch (e) { meldung(e.message, 'schlecht'); }
});

// --- Eingabe wie im Spiel ---
const eingabe = erzeugeEingabe(leinwand, (name, wert) => {
  if (name === 'geraet') steuerfeld.zeige(wert === 'touch');
  else if (name === 'stick') steuerfeld.setzeStick(wert);
  else if (name === 'schalter') steuerfeld.setzeSchalter(eingabe.schleichSchalter, eingabe.sprintSchalter, eingabe.sprintSperre);
  else if (name === 'perspektive') wechsleSicht();
  else if (name === 'pferd') interaktion.starte();       // (Taste E: Aktion)
});
steuerfeld.zeige(eingabe.zustand.geraet === 'touch');
eingabe.zustand.empfindlichkeit = einstellungen.empfindlichkeit;
eingabe.taste(steuerfeld.tasten.springen, () => eingabe.springe());
eingabe.taste(steuerfeld.tasten.sprint, () => eingabe.schalteSprint());
eingabe.taste(steuerfeld.tasten.schleichen, () => eingabe.schalteSchleichen());
eingabe.bindeStick(steuerfeld.stick);
eingabe.taste($('#k-aktion'), () => interaktion.starte());
eingabe.setzeAktiv(true);

// --- Werkzeuge ---
function zeigeWerkzeuge() {
  const an = (id, w) => { for (const b of $(`#w-${id}`).querySelectorAll('button')) b.classList.toggle('an', b.dataset.w === String(w)); };
  an('ansicht', zustand.ansicht); an('zeit', zustand.tempo); an('wind', zustand.wind);
  an('kopf', freierKopf.an ? 'frei' : 'eigen');
  an('teller', zustand.teller ? 'teller' : ''); an('sicht', kam.zustand.modus === 'ego' ? 'sicht' : ''); an('figur', hud.classList.contains('feld-offen') ? 'figur' : '');
  $('#w-sicht').classList.toggle('versteckt', zustand.ansicht !== 'spiel');
  $('#w-teller').classList.toggle('versteckt', zustand.ansicht === 'spiel');
}
function setzeAnsicht(name) {
  if (name !== 'spiel') studio.waehle(name, f.gier);
  if (name === 'spiel' && zustand.ansicht !== 'spiel') { kam.zustand.gier = f.gier; kam.zustand.neigung = -0.12; }
  zustand.ansicht = name; zeigeWerkzeuge();
}
function wechsleSicht() { if (zustand.ansicht !== 'spiel') setzeAnsicht('spiel'); kam.wechsle(); zeigeWerkzeuge(); }
const WERKZEUG = {
  ansicht: (w) => setzeAnsicht(w), zeit: (w) => { zustand.tempo = Number(w); }, wind: (w) => { zustand.wind = Number(w); },
  kopf: async (w) => { await freierKopf.schalte(w === 'frei', () => figur, () => merkmale); zeigeWerkzeuge(); },
  teller: () => { zustand.teller = !zustand.teller; }, sicht: () => wechsleSicht(),
  figur: () => { const an = $('#w-feld').classList.toggle('versteckt'); hud.classList.toggle('feld-offen', !an); if (!an) felder.fuelle(); passeAn(); },
  kopie: async () => { const ok = await kopiereText(bericht(), $('#w-ersatz')); meldung(ok ? 'Stand kopiert.' : 'Bitte den Text im Feld von Hand kopieren.', ok ? 'gut' : 'schlecht'); },
};
for (const [id, fn] of Object.entries(WERKZEUG)) for (const b of $(`#w-${id}`).querySelectorAll('button')) beiBeruehrung(b, () => { fn(b.dataset.w); zeigeWerkzeuge(); });
beiBeruehrung($('#w-ersatz'), () => $('#w-ersatz').classList.add('versteckt'));

function bericht() {
  const r = (v, n = 2) => Number(v).toFixed(n), S = studio.zustand;
  return [
    '=== Figurenwerkstatt ===',
    `Fassung: ${FASSUNG} ${VERSION} · Stand ${BAUSTAND}`,
    `Bildrate: ${r(zustand.fps, 0)} B/s · Zeichenaufrufe ${renderer.info.render.calls} · Dreiecke ${renderer.info.render.triangles}`,
    `Ansicht: ${ANSICHTEN[zustand.ansicht].name}${zustand.ansicht === 'spiel' ? ` (${kam.zustand.modus})` : ` · Winkel ${r(S.gier - f.gier)} · Neigung ${r(S.neigung)} · Abstand ${r(S.abstand)} m`}`,
    `Zeit: ${zustand.tempo === 0 ? 'Standbild' : zustand.tempo} · Wind: ${zustand.wind} · Drehteller: ${zustand.teller ? 'an' : 'aus'}`,
    `Figur: ${herkunft}`,
    `Aussehen: ${JSON.stringify(merkmale)}`,
    `Kleidung: ${JSON.stringify(inventar.zustand.kleidung)}`,
    `Ausrüstung: ${inventar.zustand.ausruestung.join(', ') || 'keine'}`,
    `Kopf: ${freierKopf.an ? 'Vergleich (MakeHuman)' : 'Spiel'}`,
    `Lage: ${r(f.pos.x)} / ${r(f.pos.y)} / ${r(f.pos.z)} · Blick ${r(f.gier)} · ${interaktion.aktiv ? interaktion.zustand.ablauf : f.schwimmt ? 'schwimmt' : f.amBoden ? f.gang : 'in der Luft'} · ${r(f.tempo, 1)} m/s · Ausdauer ${r(f.ausdauer, 0)}`,
    `Einstellungen des Spiels: Kamera folgt ${einstellungen.kameraFolgt ? 'an' : 'aus'} · Steuerung nach Blickrichtung ${einstellungen.figurSteuerung ? 'an' : 'aus'} · Dämpfung ${einstellungen.kameraDaempfung} · Empfindlichkeit ${einstellungen.empfindlichkeit}`,
    `Gerät: ${navigator.userAgent}`,
    `Bildschirm: ${innerWidth}×${innerHeight} · Pixelverhältnis ${devicePixelRatio}`,
    '--- Fehlermeldungen ---', ...(fehler.length ? fehler : ['keine']),
  ].join('\n');
}

// --- Ablauf je Bild ---
const tuchLage = { reitet: false, amPferd: false, pferd: null, pferdTempo: 0, drinnen: false, windStaerke: 0, windRichtung: WINDRICHTUNG, boden: 0 };
let windZeit = 0;
function schritt(dt, e) {
  const ego = zustand.ansicht === 'spiel' && kam.zustand.modus === 'ego';
  if (interaktion.aktiv) { interaktion.schritt(dt, e, false); e.springen = false; f.ausdauer = Math.min(f.ausdauerMax, f.ausdauer + CONFIG.ausdauer.erholungStehen * dt); }
  else fuehrung.bewegeFigur(bewegung, dt, e, ego);
  if (f.sprintLeer) eingabe.sprintErschoepft();
  if (f.gerettet) beine.setzeZurueck(f);
  if (!interaktion.zustand.pose) beine.aktualisiere(dt, f);
  interaktion.suche();
  eingabe.setzeSprintSperre(f.erschoepft);
  // Wind mit Böen wie im Spiel (src/umwelt/wetter.js liefert dort die Stärke)
  windZeit += dt;
  tuchLage.windStaerke = Math.max(0, Math.min(1, zustand.wind * (1 + 0.25 * Math.sin(windZeit * 0.9) + 0.15 * Math.sin(windZeit * 2.3))));
  tuchLage.boden = f.schwimmt ? -1e3 : gelaende.hoehe(f.pos.x, f.pos.z);
  leben.schritt(dt, figur, f, tuchLage);
  freierKopf.schritt();
}
function zeichne(echtDt, dt) {
  if (figur.kopf.visible === egoSicht()) figur.setzeEgo(egoSicht());
  if (zustand.ansicht === 'spiel') kam.aktualisiere(echtDt, f, figur.masse.groesse, figur.masse.augen, null);
  else {
    if (zustand.teller) studio.drehe(KAMERA.drehteller * echtDt, 0);
    studio.aktualisiere(echtDt, figur, f);
  }
  // Drehteller: Kamera und Licht drehen sich gemeinsam um die Figur; im Bild dreht sich die Figur mit dem Boden
  licht.folge(f.pos, zustand.teller && zustand.ansicht !== 'spiel' ? (licht.gier = (licht.gier || 0) + KAMERA.drehteller * echtDt) : licht.gier || 0);
  figur.stoff.aktualisiere(dt);
  figur.wendeGriffAn(dt > 0, dt);
  renderer.render(szene, zustand.ansicht === 'spiel' ? kam.kamera : studio.kamera);
}
let aktionText = null;
function zeigeAktion() {
  const t = interaktion.zustand.text, text = t ? t + (eingabe.zustand.geraet === 'touch' ? '' : ' (E)') : null;
  if (text === aktionText) return;
  aktionText = text; $('#k-aktion').classList.toggle('versteckt', !text); if (text) $('#k-aktion').textContent = text;
}
let letzte = performance.now(), bilder = 0, bildZeit = 0;
function bild(jetzt) {
  requestAnimationFrame(bild);
  const echtDt = Math.min(0.25, Math.max(0.0001, (jetzt - letzte) / 1000)); letzte = jetzt;
  bilder++; bildZeit += echtDt;
  if (bildZeit >= 0.5) { zustand.fps = bilder / bildZeit; bilder = 0; bildZeit = 0; $('#w-anzeige').textContent = `${zustand.fps.toFixed(0)} B/s · ${f.tempo.toFixed(1)} m/s · Ausdauer ${f.ausdauer.toFixed(0)}${fehler.length ? ` · ${fehler.length} Fehler` : ''}`; }
  if (zustand.haelt) return;                             // (Tests und Aufnahmen führen den Ablauf selbst)
  const e = eingabe.lies(), dt = Math.min(echtDt, 0.05) * zustand.tempo;
  if (zustand.ansicht === 'spiel') {
    if (e.zoomFaktor !== 1) { kam.zoome(e.zoomFaktor); e.zoomFaktor = 1; }
    fuehrung.fuehreKamera(echtDt * (zustand.tempo || 1), e);
  } else {
    studio.zoome(e.zoomFaktor); e.zoomFaktor = 1;
    studio.drehe(e.blickX, e.blickY); e.blickX = 0; e.blickY = 0;
    kam.zustand.gier = einstellungen.figurSteuerung ? f.gier : studio.zustand.gier + Math.PI;   // (Bezug der Steuerung)
  }
  if (dt > 0) schritt(dt, e);
  zeichne(echtDt, dt);
  zeigeAktion();
}
function passeAn() { renderer.setSize(innerWidth, innerHeight, false); kam.setzeGroesse(innerWidth, innerHeight); studio.setzeGroesse(innerWidth, innerHeight, hud.classList.contains('feld-offen') ? 332 : 0); }
kam.setzeSichtweite(120); passeAn();
addEventListener('resize', passeAn); addEventListener('orientationchange', () => setTimeout(passeAn, 250));
setzeAnsicht('ganz'); studio.springe();
renderer.compile(szene, studio.kamera);
requestAnimationFrame(bild);

// Zugriff für Tests und Aufnahmen: mit festem Zeitschritt vorspulen (wie __spiel.simuliere)
window.__werkstatt = {
  freierKopf, zustand, f, kam, studio, bewegung, physik, gelaende, inventar, interaktion, eingabe, einstellungen, leben, fuehrung, renderer, szene, licht, fehler, bericht, setzeAnsicht, baueFigur, uebernehme, zeichne, CONFIG, THREE,
  get figur() { return figur; }, get beine() { return beine; }, get merkmale() { return merkmale; }, get herkunft() { return herkunft; },
  simuliere(sekunden, e = {}, rueckruf = null, dt = 1 / 60) {
    for (let t = 0; t < sekunden - 1e-9; t += dt) {
      const ein = { ...LEERE_EINGABE, ...e, springen: !!e.springen && t === 0 };
      if (typeof e.springenBei === 'function') ein.springen = !!e.springenBei(f, t);
      if (zustand.ansicht === 'spiel') fuehrung.fuehreKamera(dt, ein);
      schritt(dt, ein);
      if (zustand.ansicht === 'spiel') kam.aktualisiere(dt, f, figur.masse.groesse, figur.masse.augen, null); else studio.aktualisiere(dt, figur, f);
      figur.stoff.aktualisiere(dt); figur.wendeGriffAn(true, dt);
      if (rueckruf) rueckruf(f, beine, t);
    }
  },
};
